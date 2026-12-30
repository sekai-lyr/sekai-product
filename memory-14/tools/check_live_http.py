"""Explicit local HTTP smoke checks; creates an isolated verification account."""
import base64
import concurrent.futures
import json
import re
import secrets
import subprocess
import time
import uuid
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "outputs/full-verification"
OUT.mkdir(parents=True, exist_ok=True)
BASE = "http://127.0.0.1:8094"
RUN = "verify-" + uuid.uuid4().hex[:12]
session = requests.Session()
results = []


def stream_text(raw):
    text = []
    for event in re.split(r"\r?\n\r?\n", raw):
        if re.search(r"^event:\s*(done|error)", event, re.M):
            continue
        text.append("\n".join(line[5:].removeprefix(" ") for line in event.splitlines() if line.startswith("data:")))
    return "".join(text)


def record(name, response, valid, started, detail=None):
    item = dict(name=name, http=response.status_code, passed=bool(valid),
                milliseconds=round((time.monotonic() - started) * 1000),
                detail=detail if detail is not None else response.text[:1000])
    results.append(item)
    (OUT / "http-results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(name, response.status_code, "PASS" if valid else "FAIL", flush=True)
    return response


def check(name, method, path, expected=200, predicate=None, **kwargs):
    started = time.monotonic()
    response = session.request(method, BASE + path, timeout=kwargs.pop("timeout", 90), **kwargs)
    valid = response.status_code == expected and (predicate(response) if predicate else True)
    return record(name, response, valid, started)


def stream_case(assistant):
    client = requests.Session()
    client.cookies.update(session.cookies)
    conversation = RUN + "-" + assistant
    message = {"anime": "请调用本地知识库介绍葬送的芙莉莲，简短回答并引用来源。",
               "plant": "请调用本地知识库说明龟背竹对猫是否安全，简短回答并引用来源。",
               "travel": "请调用 search_knowledge 检索杭州西湖文化背景，简短回答并引用来源，不查酒店交通。"}[assistant]
    path = "/api/travel/chat/stream" if assistant == "travel" else "/api/ai/chat/stream"
    started = time.monotonic()
    try:
        response = client.post(BASE + path, json=dict(assistant=assistant, conversationId=conversation, message=message), timeout=180)
        raw = response.text
        good = response.status_code == 200 and "text/event-stream" in response.headers.get("Content-Type", "")
        good = good and "event:done" in raw and "event:error" not in raw
        good = good and "http" in stream_text(raw) and "请补充" not in stream_text(raw)
        record(assistant + " real SSE + knowledge", response, good, started, raw[:10000])
        followup = client.post(BASE + path, json=dict(assistant=assistant, conversationId=conversation,
                                message="我上一条问了什么？只复述问题，不查询其他内容。"), timeout=180)
        raw = followup.text
        keyword = {"anime": "芙莉莲", "plant": "龟背竹", "travel": "西湖"}[assistant]
        record(assistant + " real follow-up memory", followup,
               followup.status_code == 200 and "event:done" in raw and "event:error" not in raw and keyword in stream_text(raw),
               started, raw[:10000])
    except Exception as error:
        results.append(dict(name=assistant + " real stream", passed=False, detail=str(error)))
        print(assistant, type(error).__name__, flush=True)


def main():
    check("anonymous auth", "GET", "/api/auth/me", predicate=lambda r: "未登录" in r.text)
    check("private page redirects", "GET", "/chat", expected=302, allow_redirects=False)
    account = dict(userName=RUN, password=secrets.token_urlsafe(20), email=RUN + "@example.invalid")
    check("register isolated account", "POST", "/api/auth/register", json=account,
          predicate=lambda r: r.json().get("code") == 200)
    check("duplicate registration rejected", "POST", "/api/auth/register", json=account,
          predicate=lambda r: r.json().get("code") != 200)
    check("login", "POST", "/api/auth/login", json=account, predicate=lambda r: r.json().get("code") == 200)
    check("logged-in identity", "GET", "/api/auth/me", predicate=lambda r: RUN in r.text)
    for path in ["/", "/assistants", "/chat?assistant=anime", "/chat?assistant=plant", "/chat?assistant=travel",
                 "/api/basic/health", "/api/basic/status", "/api/shop/category/list", "/api/shop/list", "/api/shop/all", "/api/shop/stats"]:
        check(path, "GET", path)
    for path in ["/assets/anime-bg.jpg", "/assets/anime-bg.mp4", "/assets/plant-bg.jpg", "/assets/plant-bg.mp4"]:
        check(path, "GET", path, headers={"Range": "bytes=0-127"}, expected=206,
              predicate=lambda r: len(r.content) == 128)
    for assistant in ["anime", "plant"]:
        check(assistant + " tool schema", "GET", "/api/ai/tools/schema", params=dict(assistant=assistant),
              predicate=lambda r: r.json().get("success") and len(r.json().get("data", [])) > 0)
        check(assistant + " tool registration", "GET", "/api/ai/tools/registered", params=dict(assistant=assistant))
    for assistant, query in [("anime", "Sousou no Frieren"), ("plant", "龟背竹")]:
        check(assistant + " independent RAG", "GET", "/api/ai/knowledge/search", params=dict(assistant=assistant, query=query),
              predicate=lambda r: len(r.json()) > 0)
    check("RAG assistant isolation", "GET", "/api/ai/knowledge/search", params=dict(assistant="plant", query="葬送的芙莉莲"),
          predicate=lambda r: r.json() == [])
    check("empty chat rejected", "POST", "/api/ai/chat", expected=400, json=dict(message="", conversationId=RUN))
    check("unknown assistant rejected", "POST", "/api/ai/chat", expected=400, json=dict(assistant="unknown", message="hi"))
    check("missing reminder fields", "POST", "/api/reminders/create", expected=400, json={})
    check("calendar export", "GET", "/api/reminders/movie.ics", params=dict(title="验证电影", date="2026-12-01", time="20:00"),
          predicate=lambda r: "BEGIN:VCALENDAR" in r.text and "验证电影" in r.text)
    check("pending reminders", "GET", "/api/reminders/pending", params=dict(conversationId=RUN, assistant="anime"))
    check("travel pending reminders proxy", "GET", "/api/travel/reminders/pending", params=dict(conversationId=RUN))
    check("file upload empty validation", "POST", "/api/file/process", expected=400, files={"file": ("empty.txt", b"", "text/plain")})
    check("file unsupported extension", "POST", "/api/file/process", expected=400, files={"file": ("test.exe", b"test", "application/octet-stream")})
    check("document question answering", "POST", "/api/file/qa", files={"file": ("check.txt", "校验码是星河蓝。".encode(), "text/plain")},
          data={"question": "文件中的校验码是什么？只返回校验码。"}, predicate=lambda r: "星河蓝" in r.text)
    image = ROOT / "src/main/resources/static/assets/anime-bg.jpg"
    encoded = "data:image/jpeg;base64," + base64.b64encode(image.read_bytes()).decode()
    for assistant in ["anime", "plant", "travel"]:
        endpoint = "/api/travel/analyze-image" if assistant == "travel" else "/api/ai/analyze-image"
        check(assistant + " real vision", "POST", endpoint,
              json=dict(assistant=assistant, conversationId=RUN + "-vision", image=encoded, question="描述图片中可见的场景，不确定请说明。"),
              predicate=lambda r: r.json().get("success") is True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(stream_case, ["anime", "plant", "travel"]))
    check("logout", "POST", "/api/auth/logout")
    check("identity after logout", "GET", "/api/auth/me", predicate=lambda r: "未登录" in r.text)
    (OUT / "test-account.json").write_text(json.dumps(dict(userName=RUN), indent=2), encoding="utf-8")
    (OUT / "http-results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print("HTTP completed:", len(results), "passed:", sum(bool(r["passed"]) for r in results), flush=True)


if __name__ == "__main__":
    main()
