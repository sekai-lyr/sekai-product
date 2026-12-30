# -*- coding: utf-8 -*-
"""
Sekai Data Object - init SQL 规范化工具

修复内容：
1. 兼容历史 GB18030 文件，统一输出 UTF-8（无 BOM）。
2. 把 DELETE / ALTER 语句移动到 CREATE TABLE 之后，保证全新库首次导入不报错。
3. 补充常用索引（series.score / character.series_id / quote.series_id / quote.character_id）。
4. 追加 SET NAMES utf8mb4，避免客户端默认字符集导致中文乱码。
5. 把默认 admin 的旧 sha256 口令替换为 BCrypt（明文仍为 sekai123）。

用法：
    python build-data/fix_init_sql.py build-data/init.sql build-data/init_full.sql
"""
import os
import re
import sys

BCRYPT_ADMIN = '$2b$10$6IqG2.0kj70elGWJF/ubV.RGHw7jTjz0b7TME2ZydubC.yOsM3V9m'
OLD_ADMIN_SHA = 'sha256$bbiuDBPMhws8LGQFMQuvnw==$jha2kYc5w2L9ZYkcHVn/MsxD0DfBTPb9ZE28tcnqf8E='

INDEXES = {
    'sekai_dataobject_anime_series': ['KEY idx_series_score (score)'],
    'sekai_dataobject_anime_character': ['KEY idx_character_series (series_id)'],
    'sekai_dataobject_anime_quote': [
        'KEY idx_quote_series (series_id)',
        'KEY idx_quote_character (character_id)',
    ],
}


def read_text(path):
    data = open(path, 'rb').read()
    for encoding in ('utf-8', 'gb18030'):
        try:
            return data.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise RuntimeError('无法识别文件编码: %s' % path)


def add_indexes(lines, table, keys):
    start = None
    for i, line in enumerate(lines):
        if line.strip().startswith('CREATE TABLE IF NOT EXISTS ' + table):
            start = i
            break
    if start is None:
        return
    end = None
    for i in range(start + 1, len(lines)):
        if lines[i].lstrip().startswith(')'):
            end = i
            break
    if end is None:
        return

    lines[start + 1:end] = [
        line for line in lines[start + 1:end]
        if not line.strip().startswith('KEY idx_')
    ]
    end = start + 1
    while end < len(lines) and not lines[end].lstrip().startswith(')'):
        end += 1
    if end >= len(lines):
        return

    prev = end - 1
    while prev > start and not lines[prev].strip():
        prev -= 1
    if not lines[prev].rstrip().endswith(','):
        lines[prev] = lines[prev].rstrip() + ','
    lines[end:end] = [
        '    ' + key + (',' if index < len(keys) - 1 else '')
        for index, key in enumerate(keys)
    ]


def join_broken_strings(lines):
    """部分声优/简介字段含换行，导致 SQL 字符串被拆到两行；这里合并回一行。"""
    index = 0
    while index < len(lines):
        line = lines[index]
        if line.count("'") % 2 == 1 and index + 1 < len(lines) and not line.strip().startswith('--'):
            lines[index] = line.rstrip() + ' ' + lines[index + 1].lstrip()
            del lines[index + 1]
            continue
        index += 1


def repeat_batch_headers(lines):
    """gen_final_sql.py 每 400 行只写一次 INSERT 头，后续批次缺少 INSERT 头；这里补齐。"""
    header = None
    index = 0
    while index < len(lines):
        stripped = lines[index].strip()
        if stripped.upper().startswith('INSERT INTO '):
            header = lines[index]
            index += 1
            continue
        if header and stripped.endswith(';'):
            lookahead = index + 1
            while lookahead < len(lines) and not lines[lookahead].strip():
                lookahead += 1
            if lookahead < len(lines) and lines[lookahead].lstrip().startswith('('):
                lines.insert(lookahead, header)
                index = lookahead + 1
                continue
        index += 1


def fix(path):
    text = read_text(path).replace('\r\n', '\n').replace('\r', '\n')
    lines = text.split('\n')

    hoisted = []
    kept = []
    for line in lines:
        stripped = line.strip()
        if stripped.startswith('-- 先建表，再清空业务数据'):
            continue
        if re.match(r'^(DELETE FROM|ALTER TABLE)\s', stripped):
            hoisted.append(line)
        else:
            kept.append(line)
    lines = kept

    if 'SET NAMES utf8mb4;' not in text:
        for i, line in enumerate(lines):
            if line.strip().upper().startswith('USE '):
                lines.insert(i + 1, '')
                lines.insert(i + 2, 'SET NAMES utf8mb4;')
                break

    for table, keys in INDEXES.items():
        add_indexes(lines, table, keys)

    if hoisted:
        insert_at = None
        for i, line in enumerate(lines):
            if line.strip().upper().startswith('INSERT INTO '):
                insert_at = i
                break
        if insert_at is None:
            insert_at = len(lines)
        block = ['-- 先建表，再清空业务数据（全新库首次导入也能执行）'] + hoisted + ['']
        lines[insert_at:insert_at] = block

    join_broken_strings(lines)
    repeat_batch_headers(lines)

    text = '\n'.join(lines)
    text = text.replace(OLD_ADMIN_SHA, BCRYPT_ADMIN)
    if not text.endswith('\n'):
        text += '\n'

    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    print('[fixed] %s (%d bytes, utf-8)' % (path, os.path.getsize(path)))


if __name__ == '__main__':
    targets = sys.argv[1:]
    if not targets:
        base = os.path.dirname(os.path.abspath(__file__))
        targets = [os.path.join(base, 'init.sql'), os.path.join(base, 'init_full.sql')]
    for target in targets:
        if os.path.exists(target):
            fix(target)
        else:
            print('[skip] not found: %s' % target)
