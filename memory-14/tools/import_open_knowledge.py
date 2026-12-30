"""Build local, attributed reference catalogs from public data snapshots.

Run with Python 3: python tools/import_open_knowledge.py [--refresh]
Only generated-open-data.json files are replaced; hand-written references remain.
Travel text is folded to Simplified Chinese (pip install zhconv) so that a
Simplified query can match a page written in Traditional characters.
"""
import argparse
import bz2
import hashlib
import html
import json
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "data/knowledge-downloads"
TODAY = date.today().isoformat()
REFRESH = False
SOURCES = {
    "anime.json": "https://github.com/manami-project/anime-offline-database/releases/download/2026-27/anime-offline-database-minified.json",
    "plants.json": "https://raw.githubusercontent.com/Luminoid/plantfolio-common-plants/main/dist/common_plants_zh-Hans.json",
    "zhwikivoyage.xml.bz2": "https://dumps.wikimedia.org/zhwikivoyage/latest/zhwikivoyage-latest-pages-articles.xml.bz2",
}

try:  # 简繁折叠；缺失时退化为不转换，并在收尾时提示
    import zhconv
except ImportError:  # pragma: no cover - 依赖缺失的降级路径
    zhconv = None


def to_simplified(text):
    return zhconv.convert(text, "zh-cn") if zhconv else text


def snapshot(name):
    path = CACHE / name
    if not path.exists() or REFRESH:
        CACHE.mkdir(parents=True, exist_ok=True)
        request = urllib.request.Request(SOURCES[name], headers={"User-Agent": "SekaiAI-local-knowledge-import/1.0"})
        temporary = path.with_suffix(path.suffix + ".part")
        with urllib.request.urlopen(request, timeout=60) as response, temporary.open("wb") as output:
            while block := response.read(1024 * 1024):
                output.write(block)
        temporary.replace(path)
    return path


def document(identifier, title, keywords, content, source, license_name):
    return dict(id=identifier, title=title, keywords=list(dict.fromkeys(k for k in keywords if k)),
                content=content, source=source, verifiedOn=TODAY, reviewStatus="community-import",
                license=license_name)



def anime_documents():
    data = json.loads(snapshot("anime.json").read_text(encoding="utf-8"))
    genre_names = dict(fantasy="奇幻", adventure="冒险", drama="剧情", comedy="喜剧", romance="恋爱",
                       action="动作", mystery="悬疑", music="音乐", sports="运动", supernatural="超自然",
                       iyashikei="治愈", **{"sci-fi": "科幻", "slice of life": "日常", "coming of age": "成长"})
    result = []
    for entry in data["data"]:
        source = next((s for s in entry["sources"] if "myanimelist.net" in s), entry["sources"][0])
        tags = entry.get("tags", [])
        aliases = [name for name in entry.get("synonyms", []) if 1 < len(name) <= 150][:40]
        keywords = [entry["title"], *aliases, *tags[:20], *[genre_names[t] for t in tags if t in genre_names]]
        content = (f"作品：{entry['title']}；别名：{'、'.join(aliases)}。\n"
                   f"类型：{entry.get('type')}；集数：{entry.get('episodes')}；单集时长：{entry.get('duration')}；"
                   f"季度：{entry.get('animeSeason')}；状态：{entry.get('status')}。\n"
                   f"标签：{'、'.join(tags)}；制作公司：{'、'.join(entry.get('studios', []))}。\n"
                   f"这是元数据，不含剧情全文；缺失或0值表示未知，不能推定无血腥或适龄。"
                   f"快照日期：{data.get('lastUpdate')}；当前排期与播放渠道另查。\n"
                   "数据：manami-project/anime-offline-database，已筛选、重排字段；ODbL 1.0 + DbCL 1.0。"
                   "许可：https://github.com/manami-project/anime-offline-database/blob/2026-27/LICENSE")
        result.append(document("aod-" + hashlib.sha256(source.encode()).hexdigest()[:16],
                               entry["title"], keywords, content, source, "ODbL-1.0"))
    return result


def plant_documents():
    result = []
    for plant in json.loads(snapshot("plants.json").read_text(encoding="utf-8")):
        if "id" not in plant:
            continue
        examples = plant.get("commonExamples", "")
        keywords = [plant["typeName"], plant["id"], *re.split(r"[,，、()]", examples)]
        content = (f"植物：{plant['typeName']}；名称示例：{examples}；产地：{plant.get('origin', '')}。\n"
                   f"简介：{plant.get('description', '')}\n护理建议：{plant.get('careTips', '')}\n"
                   f"社区数据的宠物毒性标签：{plant.get('plantToxicity', 'unknown')}。"
                   "毒性和误食处理必须向 ASPCA 等可靠来源重新核验，不能视为兽医诊断。"
                   "浇水、施肥应结合物种与实际环境，不机械照搬天数或浓度。\n"
                   "来源：Luminoid/Plantfolio，社区整理，未逐条核验；已筛选重排字段。"
                   "CC BY-NC-SA 4.0，仅非商业使用，衍生数据同许可共享。"
                   "许可：https://creativecommons.org/licenses/by-nc-sa/4.0/")
        result.append(document("plantfolio-" + plant["id"], plant["typeName"],
                               [k.strip() for k in keywords if k.strip()], content,
                               "https://github.com/Luminoid/plantfolio-common-plants/blob/main/dist/common_plants_zh-Hans.json#" + plant["id"],
                               "CC-BY-NC-SA-4.0"))
    return result


def clean_wikitext(text):
    text = re.sub(r"<!--.*?-->|<ref\b[^>]*>.*?</ref>|<ref\b[^>]*/>", "", text, flags=re.S)
    # Keep listing names/descriptions but discard template syntax and navigation.
    def listing(match):
        fields = re.findall(r"(?:^|\|)\s*(name|alt|content|address|directions)\s*=\s*([^|]*)", match[1], flags=re.I)
        return " ".join(value.strip() for _, value in fields)
    text = re.sub(r"\{\{(?:see|do|buy|eat|drink|sleep|listing)\b(.*?)\}\}", listing, text, flags=re.S | re.I)
    previous = None
    while previous != text:
        previous = text
        text = re.sub(r"\{\{[^{}]*\}\}", "", text, flags=re.S)
    text = re.sub(r"\[\[(?:File|Image|文件|檔案|Category|分类|分類):[^\]]*\]\]", "", text, flags=re.I)
    text = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]+)\]\]", r"\1", text)
    text = re.sub(r"\[https?://[^\s\]]+(?:\s+([^\]]+))?\]", lambda m: m[1] or "", text)
    text = re.sub(r"<[^>]+>|'{2,}|^\s*=+|=+\s*$", "", text, flags=re.M)
    return re.sub(r"\n\s*\n\s*\n", "\n\n", html.unescape(text)).strip()


def page_keywords(raw, title):
    """标题之外再收小节标题与列表项名称，否则「大三巴牌坊」这类实体只能靠正文片段碰运气。"""
    headings = [h.strip() for h in re.findall(r"^={2,}\s*([^=\n]{2,30})\s*={2,}\s*$", raw, flags=re.M)]
    names = [n.strip() for n in re.findall(r"(?:^|\|)\s*name\s*=\s*([^|\n}]{2,30})", raw)]
    keywords = [title, title.replace("市", ""), *headings, *names]
    return [to_simplified(k) for k in keywords if k][:40]


def travel_documents():
    result = []
    with bz2.open(snapshot("zhwikivoyage.xml.bz2"), "rb") as stream:
        for _, page in ET.iterparse(stream, events=["end"]):
            if not page.tag.endswith("}page"):
                continue
            fields = {child.tag.split("}")[-1]: child for child in page}
            if fields["ns"].text == "0" and "redirect" not in fields:
                raw = fields["title"].text
                revision = {child.tag.split("}")[-1]: child for child in fields["revision"]}
                wikitext = revision["text"].text or ""
                text = clean_wikitext(wikitext)
                # 只剩小节标题、几乎没有正文的页面（大纲页 / 占位页）不再入库，
                # 但保留正文虽短却成句的小目的地（如「千葉縣」），只丢掉真正空壳的那几十篇。
                body = [line for line in text.split("\n") if len(line.strip()) >= 15]
                if raw != "首页" and len(text) >= 120 and sum(len(line) for line in body) >= 60:
                    title = to_simplified(raw)
                    text = to_simplified(text)
                    source = "https://zh.wikivoyage.org/w/index.php?oldid=" + revision["id"].text
                    attribution = (f"维基导游贡献者，《{title}》，修订时间：{revision['timestamp'].text}。"
                                   f"原修订：{source}；作者历史：https://zh.wikivoyage.org/w/index.php?title="
                                   + urllib.parse.quote(raw, safe="") + "&action=history。"
                                   "已清理维基标记，正文统一转为简体；CC BY-SA 4.0，https://creativecommons.org/licenses/by-sa/4.0/。"
                                   "离线社区旅游指南，未经逐条核验；票价、营业、交通、安全和政策必须实时复核。\n\n")
                    result.append(document("wikivoyage-" + fields["id"].text, title,
                                           page_keywords(wikitext, raw), attribution + text, source,
                                           "CC-BY-SA-4.0"))
            page.clear()
    return result


def main():
    global REFRESH
    parser = argparse.ArgumentParser(description="Build local reference catalogs from public snapshots.")
    parser.add_argument("--refresh", action="store_true", help="忽略本地缓存，重新下载快照（升级数据时用）")
    parser.add_argument("--only", default="anime,plant,travel", help="只重建部分目录，逗号分隔")
    options = parser.parse_args()
    REFRESH = options.refresh
    selected = {name.strip() for name in options.only.split(",") if name.strip()}
    builders = {"anime": (ROOT / "knowledge/anime", anime_documents),
                "plant": (ROOT / "knowledge/plant", plant_documents),
                "travel": (ROOT / "knowledge/travel", travel_documents)}
    if zhconv is None and "travel" in selected:
        print("警告：未安装 zhconv，旅行正文不会转简体（pip install zhconv）", file=sys.stderr)
    stats = {}
    for name in ("anime", "plant", "travel"):
        if name not in selected:
            continue
        directory, build = builders[name]
        documents = build()
        directory.mkdir(parents=True, exist_ok=True)
        path = directory / "generated-open-data.json"
        temporary = path.with_suffix(".json.tmp")
        temporary.write_text(json.dumps(documents, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        temporary.replace(path)
        stats[str(directory.relative_to(ROOT))] = dict(documents=len(documents), bytes=path.stat().st_size,
                                                       sha256=hashlib.sha256(path.read_bytes()).hexdigest())
        print(directory.relative_to(ROOT), len(documents), path.stat().st_size, flush=True)

    manifest_path = ROOT / "knowledge/import-manifest.json"
    previous = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    catalogs = {**previous.get("catalogs", {}), **stats}
    snapshots = dict(previous.get("snapshots", {}))
    for name, url in SOURCES.items():
        path = CACHE / name
        if path.exists():
            snapshots[name] = dict(url=url, sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    manifest = {"importedOn": TODAY, "individualFactsVerified": False, "catalogs": catalogs,
                "snapshots": snapshots}
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
