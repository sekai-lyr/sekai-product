#!/usr/bin/env bash
# 重新按序生成 作品介绍PPT.pptx（upsert-dsl 对已存在页会追加，所以改动页面后必须整体重建）
set -e
cd "$(dirname "$0")"
rm -f 作品介绍PPT.pptx
slidep create "作品介绍PPT.pptx" >/dev/null 2>&1
for i in $(seq -w 1 12); do
  out=$(slidep upsert-dsl "作品介绍PPT.pptx" --dsl-file "slides/$i.slide" 2>&1 | tail -1)
  echo "p$i -> $(echo "$out" | grep -oE '"slideCount":[0-9]+|"ok":false')"
done
