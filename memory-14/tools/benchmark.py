#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
参赛作品量化指标采集脚本（可复跑）

用途：为初赛【模板1】作品信息收集表 / 答辩 PPT 提供可核验、可复现的量化数据。
输出：docs/参赛材料/量化指标-实测.json

用法：
    python tools/benchmark.py              # 使用已有 jar，只做冒烟与指标采集（默认）
    python tools/benchmark.py --build      # 额外先跑一次离线打包并记录耗时
    python tools/benchmark.py --no-app    # 只统计静态代码指标，不启动应用

依赖：Python 3.9+ 标准库；运行应用需要 JDK 21 与本机 MySQL（Redis 可选）。
注意：本项目端口为 8094，不是 8080；必须使用 JDK 21，不要用系统默认的 JDK 25。
"""

import argparse
import json
import os
import re
import statistics
import subprocess
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "参赛材料" / "量化指标-实测.json"
JAR = ROOT / "target" / "anime-ai-1.0.0-SNAPSHOT.jar"
JDK21 = Path(r"F:\Sekai_Development_Tools\JDK_3")
BASE = "http://127.0.0.1:8094"
PROBES = ["/", "/login.html", "/index.html", "/api/health"]
REPEAT = 20


def count_files(pattern, base):
    return len(list((ROOT / base).rglob(pattern)))


def count_matches(regex, base, suffix="*.java"):
    total = 0
    for p in (ROOT / base).rglob(suffix):
        try:
            total += len(re.findall(regex, p.read_text(encoding="utf-8", errors="ignore")))
        except OSError:
            pass
    return total


def static_metrics():
    return {
        "java_main_files": count_files("*.java", "src/main/java"),
        "java_test_files": count_files("*.java", "src/test"),
        "test_methods": count_matches(r"@Test\b", "src/test"),
        "tool_annotations": count_matches(r"@Tool\b", "src/main/java"),
        "controllers": count_matches(r"@(?:Rest)?Controller\b", "src/main/java"),
        "service_classes": count_files("*Service.java", "src/main/java"),
        "repository_classes": count_files("*Repository.java", "src/main/java"),
        "static_pages": count_files("*.html", "src/main/resources/static"),
        "spring_profiles": count_files("application-*.properties", "src/main/resources"),
        "maven_dependencies": len(re.findall(r"<dependency>",
                                 (ROOT / "pom.xml").read_text(encoding="utf-8", errors="ignore"))),
    }


def run_build():
    """离线打包并计时；使用项目自带 mvnw，避免系统 mvn 写死 JDK25。"""
    env = os.environ.copy()
    env["JAVA_HOME"] = str(JDK21)
    cmd = [str(ROOT / "mvnw.cmd"), "-o", "-DskipTests", "package"]
    t0 = time.perf_counter()
    # Maven 在中文 Windows 上会输出 GBK 字节，必须容错解码，否则捕获线程会抛 UnicodeDecodeError
    proc = subprocess.run(cmd, cwd=str(ROOT), env=env, capture_output=True, text=True,
                          encoding="utf-8", errors="ignore", timeout=300)
    elapsed = round(time.perf_counter() - t0, 2)
    return {"command": " ".join(cmd[1:]), "seconds": elapsed, "returncode": proc.returncode,
            "success": proc.returncode == 0,
            "tail": (proc.stdout or "")[-400:]}


def port_busy():
    try:
        with urllib.request.urlopen(BASE + "/", timeout=2) as r:
            return r.status == 200
    except Exception:
        return False


def start_app():
    if not JAR.exists():
        return None, "jar 不存在，请先执行 .\\mvnw.cmd -o -DskipTests package"
    if port_busy():
        # 复用已有实例采集指标，但不要终止不属于本脚本的进程
        return ("external", None, 0), None
    java = JDK21 / "bin" / "java.exe"
    if not java.exists():
        java = Path("java")
    env = os.environ.copy()
    env["JAVA_HOME"] = str(JDK21)
    log = open(ROOT / "target" / "benchmark-app.log", "w", encoding="utf-8", errors="ignore")
    proc = subprocess.Popen([str(java), "-jar", str(JAR)], cwd=str(ROOT), env=env,
                            stdout=log, stderr=subprocess.STDOUT)
    t0 = time.perf_counter()
    deadline = t0 + 120
    while time.perf_counter() < deadline:
        if proc.poll() is not None:
            log.close()
            return None, "应用启动失败，详见 target/benchmark-app.log"
        try:
            with urllib.request.urlopen(BASE + "/", timeout=3) as r:
                if r.status == 200:
                    return (proc, log, round(time.perf_counter() - t0, 2)), None
        except Exception:
            time.sleep(1)
    proc.terminate()
    log.close()
    return None, "等待首页 200 超时（120s）"


def http_get(path, timeout=10):
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(BASE + path, timeout=timeout) as r:
            body = r.read()
            return {"status": r.status, "ms": round((time.perf_counter() - t0) * 1000, 2),
                    "bytes": len(body), "body": body[:512].decode("utf-8", errors="ignore")}
    except urllib.error.HTTPError as e:
        return {"status": e.code, "ms": round((time.perf_counter() - t0) * 1000, 2),
                "bytes": 0, "body": ""}
    except Exception as e:
        return {"status": 0, "ms": round((time.perf_counter() - t0) * 1000, 2),
                "bytes": 0, "body": str(e)}


def percentile(values, p):
    if not values:
        return None
    s = sorted(values)
    k = (len(s) - 1) * p / 100
    lo, hi = int(k), min(int(k) + 1, len(s) - 1)
    return round(s[lo] + (s[hi] - s[lo]) * (k - lo), 2)


def runtime_metrics():
    result = {}
    for path in PROBES:
        samples = [http_get(path) for _ in range(REPEAT)]
        ok = [s["ms"] for s in samples if 200 <= s["status"] < 400]
        result[path] = {
            "requests": len(samples),
            "success": len(ok),
            "success_rate_pct": round(100 * len(ok) / len(samples), 1),
            "p50_ms": percentile(ok, 50),
            "p95_ms": percentile(ok, 95),
            "avg_ms": round(statistics.mean(ok), 2) if ok else None,
            "max_ms": max(ok) if ok else None,
            "status_codes": sorted({s["status"] for s in samples}),
        }
    health = http_get("/api/health")
    result["health_snapshot"] = health["body"]
    return result


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--build", action="store_true", help="先离线打包并计时")
    ap.add_argument("--no-app", action="store_true", help="只统计静态指标，不启动应用")
    args = ap.parse_args()

    report = {
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "project": "动漫 AI 助手平台（memory-14）",
        "competition": "第十一届华为 ICT 大赛 · 中国创新赛 · 赛题 1",
        "note": "数据由 tools/benchmark.py 在本机实测生成；云上/生产环境数值会不同，答辩时请注明测试环境。",
        "environment": {
            "os": "Windows", "jdk": "JDK 21 (F:/Sekai_Development_Tools/JDK_3)",
            "app_port": 8094, "mysql": "localhost:3306", "redis": "未启动（健康检查将返回 DEGRADED）",
            "profile": "默认 profile（native-http）",
        },
        "static": static_metrics(),
    }

    if args.build:
        report["build"] = run_build()
        print("构建:", report["build"]["success"], report["build"]["seconds"], "s")

    proc_info = None
    if not args.no_app:
        proc_info, err = start_app()
        if err:
            report["runtime_error"] = err
            print("运行时采集跳过:", err)
        else:
            proc, log, startup = proc_info
            report["startup_seconds"] = startup
            print("启动耗时:", startup, "s")
            try:
                report["runtime"] = runtime_metrics()
            finally:
                if proc != "external":
                    proc.terminate()
                    try:
                        proc.wait(timeout=15)
                    except subprocess.TimeoutExpired:
                        proc.kill()
                    log.close()

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("静态指标:", json.dumps(report["static"], ensure_ascii=False))
    if "runtime" in report:
        for path, m in report["runtime"].items():
            if isinstance(m, dict) and "p95_ms" in m:
                print(f"  {path}: 成功率 {m['success_rate_pct']}%  P50 {m['p50_ms']}ms  P95 {m['p95_ms']}ms")
    print("已写出:", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
