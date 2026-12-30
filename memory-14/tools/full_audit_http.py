# -*- coding: utf-8 -*-
"""全功能 HTTP 检测：逐个真实请求所有端点，记录状态码/耗时/响应摘要与期待判定。

用法：python tools/full_audit_http.py
产出：outputs/full-audit/http-results.json + outputs/full-audit/http-summary.md
不跟随 302，用两个独立会话分别模拟未登录/已登录。
"""
import base64
import http.cookiejar
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
import zlib
import struct
from datetime import date, timedelta
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE = os.environ.get("AUDIT_BASE", "http://127.0.0.1:8094")
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "outputs" / "full-audit"
OUT.mkdir(parents=True, exist_ok=True)
RESULTS = []


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def session():
    jar = http.cookiejar.CookieJar()
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar), NoRedirect())


ANON = session()
AUTH = session()
CURRENT_NAME = ""


def body_summary(body, content_type=""):
    if body is None:
        return ""
    if isinstance(body, bytes):
        text = body.decode("utf-8", errors="replace")
    else:
        text = str(body)
    text = text.replace("\r", " ").replace("\n", " ")
    if "json" in content_type or text.lstrip().startswith(("{", "[")):
        try:
            obj = json.loads(text)
            text = json.dumps(obj, ensure_ascii=False)
        except Exception:
            pass
    return text[:420] + ("…" if len(text) > 420 else "")


def check(group, name, method, path, *, data=None, headers=None, op=None,
          expect=(200,), expect_body=None, reject_body=None, expect_location=None, timeout=70):
    """发一个真实请求；expect 为可接受的状态码集合，expect_body/reject_body 为响应正文判据。"""
    global CURRENT_NAME
    url = path if path.startswith("http") else BASE + path
    if isinstance(data, (dict, list)):
        data = json.dumps(data, ensure_ascii=False).encode("utf-8")
        headers = dict(headers or {})
        headers.setdefault("Content-Type", "application/json;charset=UTF-8")
    elif isinstance(data, str):
        data = data.encode("utf-8")
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    client = op if op is not None else AUTH
    start = time.time()
    status, raw, hdrs = 0, b"", {}
    error = ""
    try:
        with client.open(req, timeout=timeout) as resp:
            status = resp.status
            hdrs = {k.lower(): v for k, v in resp.headers.items()}
            raw = resp.read()
    except urllib.error.HTTPError as e:
        status = e.code
        hdrs = {k.lower(): v for k, v in e.headers.items()}
        raw = e.read()
    except Exception as e:
        error = f"{type(e).__name__}: {e}"
    elapsed = round((time.time() - start) * 1000)
    text = raw.decode("utf-8", errors="replace")
    ok = status in expect and not error
    if ok and expect_body:
        ok = all(x in text for x in expect_body)
    if ok and reject_body:
        ok = not any(x in text for x in reject_body)
    if ok and expect_location:
        ok = expect_location in hdrs.get("location", "")
    record = {
        "group": group, "name": name, "method": method, "path": path,
        "status": status, "ms": elapsed, "ok": ok,
        "expect": list(expect), "expect_body": expect_body or [],
        "location": hdrs.get("location", ""),
        "content_type": hdrs.get("content-type", ""),
        "body": body_summary(raw, hdrs.get("content-type", "")),
        "error": error,
    }
    RESULTS.append(record)
    flag = "PASS" if ok else "FAIL"
    print(f"[{flag}] {group:12s} {name:38s} {status:3d} {elapsed:6d}ms  {record['body'][:110]}")
    return record, text


def multipart(fields, files):
    boundary = "----audit" + uuid.uuid4().hex
    buf = bytearray()
    for key, value in fields.items():
        buf += f"--{boundary}\r\nContent-Disposition: form-data; name=\"{key}\"\r\n\r\n{value}\r\n".encode()
    for key, (filename, content, mime) in files.items():
        buf += (f"--{boundary}\r\nContent-Disposition: form-data; name=\"{key}\"; filename=\"{filename}\"\r\n"
                f"Content-Type: {mime}\r\n\r\n").encode()
        buf += content if isinstance(content, bytes) else content.encode()
        buf += b"\r\n"
    buf += f"--{boundary}--\r\n".encode()
    return bytes(buf), {"Content-Type": f"multipart/form-data; boundary={boundary}"}


def tiny_png():
    def chunk(tag, payload):
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", zlib.crc32(tag + payload) & 0xFFFFFFFF)
    w = h = 8
    raw = b"".join(b"\x00" + bytes([230, 90, 90]) * w for _ in range(h))
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


def main():
    today = date.today()
    tomorrow = (today + timedelta(days=1)).isoformat()
    stamp = str(int(time.time()))
    user = "audit_" + stamp

    # ---------- 1. 基础设施 ----------
    check("infra", "/api/health", "GET", "/api/health", expect_body=['"status":"UP"', '"mysql"', '"redis"'])
    check("infra", "/api/basic/health", "GET", "/api/basic/health", expect_body=["running"])
    check("infra", "/api/basic/status", "GET", "/api/basic/status", expect_body=["healthy"])
    check("infra", "静态首页 /", "GET", "/", op=ANON, expect_body=["<html"])

    # ---------- 2. 页面路由（未登录应 302） ----------
    for path in ["/login", "/register"]:
        check("page-anon", path, "GET", path, op=ANON, expect_body=["<html"])
    for path, expect in [("/home", (302,)), ("/assistants", (302,)), ("/chat", (302,)),
                         ("/shop", (302,)), ("/shop-publish", (302,))]:
        check("page-anon", path + " 未登录拦截", "GET", path, op=ANON, expect=expect)

    # ---------- 3. 认证 ----------
    check("auth", "注册", "POST", "/api/auth/register",
          data={"userName": user, "password": "Audit@12345", "email": user + "@example.com", "phone": "13800000000"},
          expect_body=['"code":200'])
    check("auth", "重复注册应拒绝", "POST", "/api/auth/register",
          data={"userName": user, "password": "Audit@12345"}, expect=(200,), reject_body=['"code":200'])
    check("auth", "错误密码应拒绝", "POST", "/api/auth/login",
          data={"userName": user, "password": "wrong-pass"}, reject_body=['"code":200'])
    check("auth", "登录", "POST", "/api/auth/login",
          data={"userName": user, "password": "Audit@12345"}, expect_body=['"code":200'])
    check("auth", "/me 已登录", "GET", "/api/auth/me", expect_body=[user])
    check("auth", "/me 未登录", "GET", "/api/auth/me", op=ANON, expect_body=["未登录"])

    # ---------- 4. 登录后页面 ----------
    # 登录后 / 与 /home 按设计是 302 跳到 /assistants（空响应体），判 Location 而不是判正文
    check("page-auth", "/ 登录后跳转", "GET", "/", expect=(302,), expect_location="/assistants")
    check("page-auth", "/home 登录后跳转", "GET", "/home", expect=(302,), expect_location="/assistants")
    for path in ["/assistants", "/chat", "/shop", "/shop-publish"]:
        check("page-auth", path + " 登录后", "GET", path, expect_body=["<html"])

    # ---------- 5. AI 工具面与知识库 ----------
    for assistant, count in [("anime", 32), ("plant", 6), ("travel", 8)]:
        check("ai", f"工具白名单 {assistant}", "GET", f"/api/ai/tools/registered?assistant={assistant}",
              expect_body=[f'"total":{count}'])
    check("ai", "工具 schema", "GET", "/api/ai/tools/schema?assistant=travel",
          expect_body=['"type":"function"', '"parameters"'])
    check("ai", "知识库计数", "GET", "/api/ai/knowledge", expect_body=['"anime"', '"plant"', '"travel"'])
    check("ai", "知识库检索 anime", "GET", "/api/ai/knowledge/search?assistant=anime&query=" + urllib.parse.quote("芙莉莲"),
          timeout=90)
    check("ai", "知识库检索 travel", "GET", "/api/ai/knowledge/search?assistant=travel&query=" + urllib.parse.quote("杭州"),
          timeout=90)

    # ---------- 6. 文件能力 ----------
    doc = "AUDIT 检测文档\n指标一：可用率 99.9%\n指标二：平均响应 18 毫秒\n".encode("utf-8")
    mp, hdr = multipart({}, {"file": ("audit.txt", doc, "text/plain")})
    rec, txt = check("file", "上传 txt", "POST", "/api/file/upload", data=mp, headers=hdr,
                     expect_body=['"success":true', '"url"'])
    stored = ""
    try:
        stored = json.loads(txt).get("url", "").split("/")[-1]
        stored_name = json.loads(txt).get("storedName", "")
    except Exception:
        stored_name = ""
    mp_bad, hdr_bad = multipart({}, {"file": ("audit.exe", b"MZ", "application/octet-stream")})
    check("file", "上传不支持类型应 400", "POST", "/api/file/upload", data=mp_bad, headers=hdr_bad,
          expect=(400,), expect_body=["supported_types"])
    mp2, hdr2 = multipart({"question": "这份文档的指标是什么？"}, {"file": ("audit.txt", doc, "text/plain")})
    check("file", "文档问答 /qa", "POST", "/api/file/qa", data=mp2, headers=hdr2, timeout=120)
    mp3, hdr3 = multipart({}, {"file": ("audit.txt", doc, "text/plain")})
    check("file", "文本处理 /process（含生图）", "POST", "/api/file/process", data=mp3, headers=hdr3, timeout=150)
    img = tiny_png()
    mp4, hdr4 = multipart({}, {"file": ("audit.png", img, "image/png")})
    check("file", "图片处理 /process（含识图）", "POST", "/api/file/process", data=mp4, headers=hdr4, timeout=150)
    if stored_name:
        check("file", "上传文件可访问", "GET", "/uploads/" + stored_name, expect_body=["99.9%"])

    # ---------- 7. 图片识别 / 生成 主链路 ----------
    b64 = base64.b64encode(img).decode()
    for assistant in ["plant", "travel"]:
        check("vision", f"识图 {assistant}", "POST", "/api/ai/analyze-image",
              data={"assistant": assistant, "image": b64, "question": "这张图片是什么颜色？一句话回答"},
              timeout=150, reject_body=['"success":false'])

    # ---------- 8. 商城 ----------
    check("shop", "分类列表", "GET", "/api/shop/category/list")
    check("shop", "初始化分类", "GET", "/api/shop/category/init", expect_body=['"code":200'])
    check("shop", "新增分类", "POST", "/api/shop/category/add",
          data={"name": "AUDIT" + stamp, "description": "检测用"}, expect_body=['"code":200'])
    check("shop", "分类空名应拒绝", "POST", "/api/shop/category/add", data={"name": ""},
          reject_body=['"code":200'])
    check("shop", "商品列表", "GET", "/api/shop/list?pageNum=1&pageSize=5", expect_body=['"code":200'])
    check("shop", "全部商品", "GET", "/api/shop/all")
    check("shop", "统计", "GET", "/api/shop/stats", expect_body=['"total"'])
    rec, txt = check("shop", "发布商品", "POST", "/api/shop/publish",
                     data={"name": "AUDIT-测试徽章", "price": 9.9, "stock": 3, "status": "ON"},
                     expect_body=['"code":200'])
    pid = None
    try:
        pid = json.loads(txt).get("data", {}).get("id")
    except Exception:
        pass
    check("shop", "缺少价格应拒绝", "POST", "/api/shop/publish", data={"name": "no-price"},
          reject_body=['"code":200'])
    if pid:
        check("shop", "商品详情", "GET", f"/api/shop/detail/{pid}", expect_body=["AUDIT-测试徽章"])
        check("shop", "删除商品", "DELETE", f"/api/shop/delete/{pid}", expect_body=['"code":200'])
    check("shop", "不存在的商品", "GET", "/api/shop/detail/99999999", expect_body=["商品不存在"])

    # ---------- 9. 提醒 / 日历 ----------
    check("reminder", "日历导出 movie.ics", "GET",
          "/api/reminders/movie.ics?title=" + urllib.parse.quote("检测电影") + f"&date={tomorrow}&time=20:00",
          expect_body=["BEGIN:VCALENDAR", "SUMMARY:"])
    conv = "anime:audit-" + stamp
    check("reminder", "创建提醒", "POST", "/api/reminders/create",
          data={"conversationId": conv, "assistant": "anime", "title": "AUDIT 提醒",
                "date": tomorrow, "time": "12:00"}, expect_body=['"success":true'])
    check("reminder", "创建提醒缺字段应 400", "POST", "/api/reminders/create",
          data={"title": "x"}, expect=(400,), expect_body=['"success":false'])
    check("reminder", "待办按助手隔离", "GET",
          f"/api/reminders/pending?conversationId={conv}&assistant=anime", expect_body=['"success":true'])
    check("reminder", "其他助手查不到", "GET",
          f"/api/reminders/pending?conversationId={conv}&assistant=plant",
          expect_body=['"messages":[]'])

    # ---------- 10. 对话主链路（非流式 / 工具 / SSE） ----------
    check("chat", "纯对话 /api/ai/chat", "POST", "/api/ai/chat",
          data={"assistant": "plant", "message": "用一句话说明多肉植物多久浇一次水", "conversationId": "audit" + stamp},
          timeout=150)
    check("chat", "空消息应 400", "POST", "/api/ai/chat",
          data={"assistant": "anime", "message": ""}, expect=(400,))
    check("chat", "工具对话 /chat-with-tools", "POST", "/api/ai/chat-with-tools",
          data={"assistant": "anime", "message": "现在几点了？请调用 getCurrentTime 工具",
                "conversationId": "audit" + stamp, "allowedTools": ["getCurrentTime"]},
          timeout=150)
    check("chat", "流式对话 /chat/stream", "POST", "/api/ai/chat/stream",
          data={"assistant": "plant", "message": "只回复两个字：收到", "conversationId": "auditstream" + stamp},
          timeout=150)

    # ---------- 11. 登出 ----------
    check("auth", "登出", "POST", "/api/auth/logout", expect_body=['"code":200'])
    check("auth", "登出后 /me", "GET", "/api/auth/me", expect_body=["未登录"])
    check("page", "页面登出路由", "GET", "/logout", expect=(302,))

    # ---------- 汇总 ----------
    total = len(RESULTS)
    passed = sum(1 for r in RESULTS if r["ok"])
    failed = [r for r in RESULTS if not r["ok"]]
    (OUT / "http-results.json").write_text(json.dumps(RESULTS, ensure_ascii=False, indent=2), encoding="utf-8")
    lines = ["# 全功能 HTTP 检测报告", "",
             f"- 时间：{time.strftime('%Y-%m-%d %H:%M:%S')}",
             f"- 目标：`{BASE}`",
             f"- 用例：{total}，通过 {passed}，未通过 {len(failed)}", "",
             "## 未通过明细", ""]
    if failed:
        lines += ["| 分组 | 用例 | 状态 | 响应摘要 |", "|---|---|---|---|"]
        lines += [f"| {r['group']} | {r['name']} | {r['status']} | {r['body'][:150]} |" for r in failed]
    else:
        lines.append("全部通过。")
    lines += ["", "## 分组统计", "", "| 分组 | 通过/总数 |", "|---|---|"]
    groups = []
    for r in RESULTS:
        if r["group"] not in groups:
            groups.append(r["group"])
    for g in groups:
        sub = [r for r in RESULTS if r["group"] == g]
        lines.append(f"| {g} | {sum(1 for r in sub if r['ok'])}/{len(sub)} |")
    (OUT / "http-summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"\n===== 总计 {passed}/{total} 通过；未通过 {len(failed)} =====")
    for r in failed:
        print(f"  FAIL {r['group']}/{r['name']}: HTTP {r['status']} {r['body'][:200]} {r['error']}")


if __name__ == "__main__":
    main()
