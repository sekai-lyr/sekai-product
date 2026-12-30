# -*- coding: utf-8 -*-
"""
Sekai Data Object - uploads 资源分发脚本

uploads/ 不进入 Git（体积过大）。新环境可用本脚本准备图片：

1) 从已有数据目录复制（推荐，离线、最快）：
       python build-data/provision_uploads.py --source "B:\\Sekai\\...\\memory-1\\uploads\\images"

2) 直接从 AniList 下载缺失封面与角色立绘（需要外网）：
       python build-data/provision_uploads.py

脚本只补齐缺失文件，不覆盖已存在资源。封面文件名以 init.sql 中引用的
/uploads/images/s_<aid>.<ext> 为准；若源图是 PNG 而目标名为 .jpg，会用 Pillow 转换。
"""
import argparse
import io
import json
import os
import re
import shutil
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
DATA_DIR = os.path.join(BASE, 'data')
IMG_DIR = os.path.join(ROOT, 'uploads', 'images')
INIT_SQL = os.path.join(BASE, 'init.sql')
UA = 'Mozilla/5.0 (SekaiDataObject ProvisionTool)'


def ensure_dir():
    os.makedirs(IMG_DIR, exist_ok=True)


def load_json(name):
    with open(os.path.join(DATA_DIR, name), encoding='utf-8') as f:
        return json.load(f)


def cover_manifest():
    """从 init.sql 读取 s_<aid>.<ext>，返回 {aid: filename}。"""
    manifest = {}
    if not os.path.exists(INIT_SQL):
        return manifest
    text = open(INIT_SQL, encoding='utf-8').read()
    for match in re.finditer(r's_(\d+)\.(jpg|jpeg|png|webp)', text):
        manifest[int(match.group(1))] = match.group(0)
    return manifest


def fetch(url, timeout=45):
    request = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read()


def save_image(data, target):
    ext = os.path.splitext(target)[1].lower()
    if ext in ('.jpg', '.jpeg'):
        try:
            from PIL import Image
            with Image.open(io.BytesIO(data)) as image:
                image = image.convert('RGB')
                image.save(target, 'JPEG', quality=92)
            return
        except Exception:
            pass
    with open(target, 'wb') as f:
        f.write(data)


def copy_source(source):
    copied = 0
    for name in os.listdir(source):
        if not (name.startswith('s_') or name.startswith('c_')):
            continue
        target = os.path.join(IMG_DIR, name)
        if os.path.exists(target):
            continue
        shutil.copy2(os.path.join(source, name), target)
        copied += 1
    print('[copy] 新增 %d 个文件 -> %s' % (copied, IMG_DIR))


def download_covers(top, manifest, workers):
    tasks = []
    for series in top:
        aid = int(series['id'])
        filename = manifest.get(aid)
        if not filename:
            continue
        target = os.path.join(IMG_DIR, filename)
        if os.path.exists(target):
            continue
        url = (series.get('coverImage') or {}).get('extraLarge')
        if url:
            tasks.append((url, target))

    ok = [0]

    def one(url, target):
        try:
            save_image(fetch(url), target)
            ok[0] += 1
        except Exception as exc:
            print('[cover] FAIL %s: %s' % (os.path.basename(target), exc))

    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(one, url, target) for url, target in tasks]
        for _ in as_completed(futures):
            pass
    print('[cover] 下载 %d / %d' % (ok[0], len(tasks)))


def download_characters(full, workers):
    pending = []
    characters = full.get('characters') or {}
    for group in characters.values():
        for character in group:
            image_path = character.get('img')
            url = character.get('img_url')
            if not url:
                continue
            if image_path:
                filename = os.path.basename(image_path)
            else:
                ext = os.path.splitext(url.split('?')[0])[1] or '.jpg'
                filename = 'c_%s%s' % (character.get('id'), ext)
            target = os.path.join(IMG_DIR, filename)
            if not os.path.exists(target):
                pending.append((url, target))

    ok = [0]

    def one(url, target):
        try:
            save_image(fetch(url), target)
            ok[0] += 1
        except Exception as exc:
            print('[char] FAIL %s: %s' % (os.path.basename(target), exc))

    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(one, url, target) for url, target in pending]
        for _ in as_completed(futures):
            pass
    print('[char] 下载 %d / %d' % (ok[0], len(pending)))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', help='已有 uploads/images 目录，优先复制而不是下载')
    parser.add_argument('--workers', type=int, default=8)
    args = parser.parse_args()

    ensure_dir()
    if args.source:
        copy_source(args.source)
        return

    top = load_json('anilist_top200.json')
    full = load_json('full_data.json')
    manifest = cover_manifest()
    print('[plan] 封面引用 %d 个，角色数据 %d 部番剧' % (len(manifest), len(full.get('characters') or {})))
    download_covers(top, manifest, args.workers)
    download_characters(full, args.workers)

    total = len(os.listdir(IMG_DIR))
    print('[done] uploads/images 现有 %d 个文件' % total)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
