# -*- coding: utf-8 -*-
"""图片供应商探测：实测各候选免费视觉/生图模型在本机的可用性与耗时。

不写代码、不改配置，只发真实请求，用于决定默认供应商。
密钥从 local-secret.properties 读取，绝不打印。
产出：outputs/full-audit/provider-probe.json
"""
import base64
import json
import ssl
import sys
import time
import urllib.error
import urllib.request
import zlib
import struct
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "outputs" / "full-audit"
OUT.mkdir(parents=True, exist_ok=True)


def secrets():
    result = {}
    for line in (ROOT / "local-secret.properties").read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        result[k.strip()] = v.strip()
    return result


def tiny_png():
    def chunk(tag, payload):
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", zlib.crc32(tag + payload) & 0xFFFFFFFF)
    w = h = 32
    raw = b"".join(b"\x00" + bytes([70, 130, 200]) * w for _ in range(h))
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


def post(url, key, payload, timeout=90):
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=body, method="POST", headers={
        "Authorization": "Bearer " + key,
        "Content-Type": "application/json",
    })
    start = time.time()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace"), round((time.time() - start) * 1000)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", errors="replace"), round((time.time() - start) * 1000)
    except Exception as e:
        return 0, f"{type(e).__name__}: {e}", round((time.time() - start) * 1000)


def main():
    cfg = secrets()
    vision_key = cfg.get("VISION_API_KEY", "")
    image_key = cfg.get("IMAGE_API_KEY", "") or vision_key
    vision_base = cfg.get("VISION_BASE_URL", "https://open.bigmodel.cn/api/paas/v4").rstrip("/")
    image_url = cfg.get("IMAGE_BASE_URL", vision_base + "/images/generations")
    b64 = base64.b64encode(tiny_png()).decode()
    results = []

    for model in ["glm-4v-flash", "glm-4.6v-flash"]:
        payload = {
            "model": model,
            "messages": [{"role": "user", "content": [
                {"type": "image_url", "image_url": {"url": "data:image/png;base64," + b64}},
                {"type": "text", "text": "用一个词说出这张图的主色调"},
            ]}],
            "max_tokens": 40,
        }
        if model.startswith("glm-4.6v"):
            payload["thinking"] = {"type": "disabled"}
        status, body, ms = post(vision_base + "/chat/completions", vision_key, payload)
        try:
            parsed = json.loads(body)
            answer = parsed.get("choices", [{}])[0].get("message", {}).get("content", "")
            code = parsed.get("error", {}).get("code", "")
            msg = parsed.get("error", {}).get("message", "")
        except Exception:
            answer, code, msg = "", "", body[:160]
        rec = {"kind": "vision", "model": model, "status": status, "ms": ms,
               "answer": answer[:120], "error_code": code, "error_message": msg[:160],
               "ok": status == 200 and bool(answer)}
        results.append(rec)
        print(f"vision {model:22s} HTTP {status:3d} {ms:6d}ms  ok={rec['ok']}  {answer[:60] or (code + ' ' + msg)[:60]}")

    payload = {"model": cfg.get("IMAGE_MODEL", "cogview-3-flash"),
               "prompt": "简洁的蓝色天空与一朵白云，无文字", "size": "1024x1024", "n": 1,
               "watermark_enabled": True}
    status, body, ms = post(image_url, image_key, payload, timeout=120)
    try:
        parsed = json.loads(body)
        has_url = bool(parsed.get("data", [{}])[0].get("url") or parsed.get("data", [{}])[0].get("b64_json"))
        code = parsed.get("error", {}).get("code", "")
        msg = parsed.get("error", {}).get("message", "")
    except Exception:
        has_url, code, msg = False, "", body[:160]
    rec = {"kind": "image", "model": payload["model"], "status": status, "ms": ms,
           "has_image": has_url, "error_code": code, "error_message": msg[:160],
           "ok": status == 200 and has_url}
    results.append(rec)
    print(f"image  {payload['model']:22s} HTTP {status:3d} {ms:6d}ms  ok={rec['ok']}  {(code + ' ' + msg)[:80]}")

    (OUT / "provider-probe.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
