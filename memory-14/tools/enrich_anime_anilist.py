"""Fetch AniList synopsis + score for the most popular anime and store them as local references.

    python tools/enrich_anime_anilist.py --limit 1000

Why this exists: the offline anime catalog is metadata only (title/episodes/studios), so questions like
"这部讲什么 / 值不值得看" have nothing to ground on. AniList supplies a short synopsis and an average score.
The output file is optional: delete knowledge/anime/synopsis.json and retrieval falls back to metadata only.

Only the first --limit works by popularity are fetched (default 1000 = 20 requests). Set --limit 0 to skip.
Data source: https://graphql.anilist.co (community-contributed, free for non-commercial use).
"""
import argparse
import http.client
import html
import json
import re
import time
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "knowledge/anime/synopsis.json"
ENDPOINT = "https://graphql.anilist.co"
PAGE_SIZE = 10
GENRES = {"Action": "动作", "Adventure": "冒险", "Comedy": "喜剧", "Drama": "剧情", "Ecchi": "擦边",
          "Fantasy": "奇幻", "Horror": "恐怖", "Mahou Shoujo": "魔法少女", "Mecha": "机甲",
          "Music": "音乐", "Mystery": "悬疑", "Psychological": "心理", "Romance": "恋爱",
          "Sci-Fi": "科幻", "Slice of Life": "日常", "Sports": "运动", "Supernatural": "超自然",
          "Thriller": "惊悚"}

QUERY = """
query($page: Int, $perPage: Int) {
  Page(page: $page, perPage: $perPage) {
    media(type: ANIME, sort: POPULARITY_DESC) {
      id
      title { native romaji english }
      synonyms
      averageScore
      description(asHtml: false)
      genres
      seasonYear
      format
      episodes
      status
      siteUrl
    }
  }
}
"""


def fetch(page):
    body = json.dumps({"query": QUERY, "variables": {"page": page, "perPage": PAGE_SIZE}}).encode()
    request = urllib.request.Request(ENDPOINT, data=body,
                                     headers={"Content-Type": "application/json",
                                              "Accept": "application/json",
                                              "User-Agent": "SekaiAI-local-knowledge-enrich/1.0"})
    # AniList 偶发读超时与限流（429）；各退让一次，仍失败则交给调用方保留已有进度。
    for attempt in range(2):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.loads(response.read().decode())["data"]["Page"]["media"]
        except urllib.error.HTTPError as error:
            if error.code != 429 or attempt == 1:
                raise
            print(f"page {page} 被限流，等待 60 秒后重试", flush=True)
            time.sleep(60)
        except (TimeoutError, OSError) as error:
            if attempt == 1:
                raise
            print(f"page {page} 超时，重试：{error}", flush=True)
            time.sleep(5)


def clean(text):
    text = html.unescape(re.sub(r"<br\s*/?>", "\n", text or ""))
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    return text[:700]


def document(entry):
    title = entry["title"].get("romaji") or entry["title"].get("native") or f"AniList {entry['id']}"
    native = entry["title"].get("native") or ""
    english = entry["title"].get("english") or ""
    aliases = [name for name in (entry.get("synonyms") or []) if 1 < len(name) <= 120][:12]
    genres = [GENRES.get(g, g) for g in entry.get("genres") or []]
    score = entry.get("averageScore")
    synopsis = clean(entry.get("description"))
    lines = [f"作品：{title}" + (f"（{native}）" if native else "") + "。",
             f"类型：{entry.get('format') or '未知'}；季度：{entry.get('seasonYear') or '未知'}；"
             f"集数：{entry.get('episodes') or '未知'}；状态：{entry.get('status') or '未知'}。",
             "标签：" + "、".join(genres) + ("。" if genres else ""),
             f"AniList 用户评分：{score}/100（社区评分，非专业评价）。" if score else "AniList 无公开评分。"]
    if synopsis:
        lines.append("简介（AniList 英文原文，回答时自行转述为中文）：\n" + synopsis)
    lines.append(f"来源：AniList 社区数据，抓取于 {date.today().isoformat()}，未逐条核验；"
                 "与上方元数据合并使用，上映与引进信息另查。")
    keywords = [title, native, english, *aliases, *genres, "评分", "简介", "剧情"]
    return {
        "id": f"anilist-{entry['id']}",
        "title": title,
        "keywords": [k for k in dict.fromkeys(keywords) if k],
        "content": "\n".join(lines),
        "source": entry.get("siteUrl") or f"https://anilist.co/anime/{entry['id']}",
        "verifiedOn": date.today().isoformat(),
        "reviewStatus": "community-import",
        "license": "AniList-API-TOS",
    }


def main():
    parser = argparse.ArgumentParser(description="Enrich anime references with AniList synopsis and score.")
    parser.add_argument("--limit", type=int, default=1000, help="目标总条数（按热度排序），0 表示不抓")
    parser.add_argument("--sleep", type=float, default=3.0, help="每页之间的间隔秒数，遵守限流")
    parser.add_argument("--page-size", type=int, default=10, help="每页条数，过大容易读超时")
    options = parser.parse_args()
    if options.limit <= 0:
        print("limit=0，跳过抓取")
        return
    global PAGE_SIZE
    PAGE_SIZE = options.page_size
    existing = {}
    if OUTPUT.exists():
        existing = {doc["id"]: doc for doc in json.loads(OUTPUT.read_text(encoding="utf-8"))}
        print(f"已有 {len(existing)} 条，继续补齐到 {options.limit}", flush=True)

    # 按已有条数推算续抓页号，否则每次都从第 1 页开始，只能反复拿到同一批。
    page = max(1, len(existing) // PAGE_SIZE + 1)
    while len(existing) < options.limit:
        try:
            entries = fetch(page)
        except (TimeoutError, OSError) as error:
            # 网络抖动不丢已抓到的进度：落盘后正常结束，下次再续。
            print(f"page {page} 重试后仍失败，保留已有 {len(existing)} 条：{error}", flush=True)
            break
        if not entries:
            break
        for entry in entries:
            doc = document(entry)
            existing.setdefault(doc["id"], doc)
        documents = list(existing.values())[:options.limit]
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        temporary = OUTPUT.with_suffix(".json.tmp")
        temporary.write_text(json.dumps(documents, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        temporary.replace(OUTPUT)
        print(f"page {page}: 累计 {len(documents)}", flush=True)
        page += 1
        if page * PAGE_SIZE > options.limit + PAGE_SIZE:
            break
        time.sleep(options.sleep)

    documents = list(existing.values())[:options.limit]
    print(f"{OUTPUT.relative_to(ROOT)} {len(documents)} 条 {OUTPUT.stat().st_size} 字节")


if __name__ == "__main__":
    main()
