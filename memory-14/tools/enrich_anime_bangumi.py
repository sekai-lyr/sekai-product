"""可选：用 Bangumi（bgm.tv）给动漫库补中文条目——中文名、评分、放送日期、中文简介。

AniList 的剧情简介是英文的，中文用户问「XX 讲什么」时得不到中文简介；
Bangumi 搜索接口按 rank 排序可以拿到最热门的动画条目（含 name_cn 与中文简介）。

注意：api.bgm.tv 在部分网络环境下不可用（代理 502 / 直连超时）。
脚本默认走系统代理；加 --no-proxy 则强制直连。网络不可用会保留已有进度退出，下次续抓。

运行（1 req/s，约 50 页 / 1000 条，几分钟内完成）：
    python tools/enrich_anime_bangumi.py --limit 1000
产出 knowledge/anime/bangumi.json，与 AniList 简介一样作为可选补充文档装载。
"""
import argparse
import json
import time
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "knowledge/anime/bangumi.json"
API = "https://api.bgm.tv/v0/search/subjects"
PAGE_LIMIT = 20


def document(entry):
    rating = entry.get("rating") or {}
    name_cn = (entry.get("name_cn") or "").strip()
    name = (entry.get("name") or "").strip()
    aliases = [a for a in (entry.get("name_cn"), name) if a and a != name_cn]
    lines = [f"中文名：{name_cn or name}",
             f"原名：{name}",
             f"放送开始：{entry.get('date') or '未知'}",
             f"评分：{rating.get('score', 0)}（{rating.get('total', 0)} 人评分，Bangumi 社区）",
             f"简介：{(entry.get('summary') or '暂无简介').strip()}",
             f"来源：Bangumi 社区数据（bgm.tv），抓取于 {date.today().isoformat()}，未逐条核验。"]
    keywords = list(dict.fromkeys([name_cn, name] + [k.strip() for k in aliases if k.strip()]))
    return dict(
        id=f"bgm-{entry['id']}",
        title=name_cn or name,
        keywords=keywords,
        content="\n".join(lines),
        source=f"https://bgm.tv/subject/{entry['id']}",
        verifiedOn=date.today().isoformat(),
        reviewStatus="community-import",
    )


def fetch(offset, no_proxy):
    body = json.dumps({"keyword": "", "filter": {"type": [2]}, "sort": "rank",
                       "limit": PAGE_LIMIT, "offset": offset}).encode()
    headers = {"Content-Type": "application/json", "Accept": "application/json",
               "User-Agent": "SekaiAI-local-knowledge/1.0"}
    request = urllib.request.Request(API, data=body, headers=headers)
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({})) if no_proxy \
        else urllib.request.build_opener()
    for attempt in range(2):
        try:
            with opener.open(request, timeout=30) as response:
                return json.loads(response.read().decode())["data"]
        except urllib.error.HTTPError as error:
            if error.code == 429 and attempt == 0:
                print(f"offset {offset} 被限流，等待 60 秒重试", flush=True)
                time.sleep(60)
            else:
                raise
        except (TimeoutError, OSError, ValueError) as error:
            if attempt == 1:
                raise
            print(f"offset {offset} 传输中断，重试：{error}", flush=True)
            time.sleep(5)


def save(entries):
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    documents = [document(e) for e in entries]
    temporary = OUTPUT.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(documents, ensure_ascii=False, separators=(",", ":")),
                         encoding="utf-8")
    temporary.replace(OUTPUT)


def main():
    parser = argparse.ArgumentParser(description="Fetch top-ranked anime from Bangumi (Chinese metadata).")
    parser.add_argument("--limit", type=int, default=1000, help="目标总条数（按 rank 排序），0 表示不抓")
    parser.add_argument("--no-proxy", action="store_true", help="不走系统代理，强制直连")
    parser.add_argument("--sleep", type=float, default=1.0, help="每次请求间隔秒数（Bangumi 限 1 req/s）")
    options = parser.parse_args()
    if options.limit <= 0:
        print("limit=0，跳过抓取")
        return

    existing_ids, entries = set(), []
    if OUTPUT.exists():
        existing = json.loads(OUTPUT.read_text(encoding="utf-8"))
        entries = existing
        existing_ids = {doc["id"] for doc in existing}
        print(f"已有 {len(existing)} 条，继续补齐到 {options.limit}", flush=True)

    offset = len(entries)  # rank 排序稳定，按已有条数续抓
    while len(entries) < options.limit:
        try:
            data = fetch(offset, options.no_proxy)
        except (TimeoutError, OSError, ValueError, urllib.error.HTTPError) as error:
            print(f"offset {offset} 重试后仍失败，保留已有 {len(entries)} 条：{error}", flush=True)
            break
        if not data:
            break
        fresh = 0
        for entry in data:
            if f"bgm-{entry['id']}" not in existing_ids:
                entries.append(entry)
                existing_ids.add(f"bgm-{entry['id']}")
                fresh += 1
        save(entries)  # 每页落盘，中断不丢进度
        print(f"offset {offset}: 累计 {len(entries)}（+{fresh}）", flush=True)
        if fresh == 0:
            break  # rank 之外没有新条目了
        offset += PAGE_LIMIT
        time.sleep(options.sleep)

    if OUTPUT.exists():
        print(f"{OUTPUT.relative_to(ROOT)} {len(entries)} 条 {OUTPUT.stat().st_size} 字节")
    else:
        print("网络不可用，未产出任何条目；请检查代理或稍后重试（已有进度不受影响）")


if __name__ == "__main__":
    main()
