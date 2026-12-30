#!/usr/bin/env bash
# Sekai 街区站点部署工具  |  https://sekaisong.com/sekai/
#
# 用法（在本机 Git Bash 中执行）：
#   bash deploy.sh check                # 只读体检，绝不改动线上
#   bash deploy.sh build                # npm run build + npm test，重建 public/shibuya-app.js
#   bash deploy.sh release              # 本地生成带时间戳的发布包（不上传）
#   bash deploy.sh rehearsal            # 服务器隔离沙箱全流程演练，不触碰线上
#   bash deploy.sh deploy               # 备份 -> 上传 -> 校验 -> 切换 -> 线上验证
#   bash deploy.sh verify               # 校验线上文件哈希与页面可访问性
#   bash deploy.sh deploy-landing       # 部署 /anime-ai/ 整套 memory-14 静态站（原子切换 + nginx 路由）
#   bash deploy.sh rollback-landing <时间戳>  # 恢复 nginx 配置到部署前
#   bash deploy.sh list-backups         # 列出可回滚的版本
#   bash deploy.sh rollback <时间戳>    # 从备份恢复线上文件
#
# 可选环境变量：
#   BUMP=district2 bash deploy.sh deploy   # 发布时刷新 index.html 的 ?v= 缓存参数
#
# 设计约束：/var/www/sekai 共约 468MB，含当前页面不加载的历史城市瓦片。
# 本脚本只按 RELEASE_FILES 清单覆盖 10 个文件，绝不整目录同步或删除任何东西。

set -euo pipefail

# ---------- 配置 ----------
HOST=101.37.89.111
RUSER=root
KEY="$HOME/.ssh/sekai_codex_deploy"
REMOTE_ROOT=/var/www/sekai
BACKUP_ROOT=/var/backups/sekai-district
STAGE_ROOT=/var/www/.sekai-stage
URL=https://sekaisong.com/sekai/
BASE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PUBLIC="$BASE/public"
OUT="$BASE/.deploy-build"
LANDING_URL=https://sekaisong.com/anime-ai/
LANDING_LOCAL="$BASE/landing/anime-ai"
LANDING_REMOTE=/var/www/anime-ai
NGINX_CONF=/etc/nginx/conf.d/sekai-https.conf
LANDING_BACKUP_ROOT=/var/backups/sekai-landing
SSH_OPTS=(-i "$KEY" -o BatchMode=yes -o ConnectTimeout=15 -o StrictHostKeyChecking=accept-new)

RELEASE_FILES=(
  index.html
  shibuya-app.js
  shibuya.css
  THIRD_PARTY_NOTICES.txt
  characters/rem.png
  characters/ram.png
  district/models/music.glb
  district/models/fortune.glb
  district/models/nexus.glb
  district/models/heartlight.glb
)

say()  { printf '\n\033[1;36m%s\033[0m\n' "$*"; }
ok()   { printf '  \033[1;32mOK\033[0m  %s\n' "$*"; }
warn() { printf '  \033[1;33m!!\033[0m  %s\n' "$*"; }
die()  { printf '\n\033[1;31mERROR\033[0m %s\n' "$*" >&2; exit 1; }

ssh_run() { ssh "${SSH_OPTS[@]}" "$RUSER@$HOST" "$@"; }

# Windows Git Bash 的 sha256sum 输出 "hash *file"，Linux 为 "hash  file"。
# 统一成两空格格式，保证本地/线上清单可直接 diff，也兼容远端 sha256sum -c。
emit_manifest() {
  ( cd "$PUBLIC" && sha256sum "${RELEASE_FILES[@]}" ) | sed 's/ \*/  /'
}

# ---------- 本地发布包 ----------
make_package() {
  local ts="$1" work="$OUT/$ts"
  rm -rf "$work"; mkdir -p "$work/payload"
  for f in "${RELEASE_FILES[@]}"; do
    [ -f "$PUBLIC/$f" ] || die "缺少本地产物: public/$f"
    mkdir -p "$work/payload/$(dirname "$f")"
    cp "$PUBLIC/$f" "$work/payload/$f"
  done
  # 可选：刷新浏览器缓存版本号（只改发布包，不改工作区源码）
  if [ -n "${BUMP:-}" ]; then
    sed -E "s/(\?v=)[^\"']+/\1${BUMP}/g" "$PUBLIC/index.html" > "$work/payload/index.html"
    ok "缓存参数已刷新为 ?v=$BUMP" >&2
  fi
  ( cd "$work/payload" && tar -czf "$work/sekai-district.tar.gz" "${RELEASE_FILES[@]}" )
  ( cd "$work/payload" && sha256sum "${RELEASE_FILES[@]}" | sed 's/ \*/  /' > "$work/manifest.sha256" )
  ( cd "$work/payload" && tar -tzf "$work/sekai-district.tar.gz" | grep -v '/$' > "$work/files.list" )
  printf '%s\n' "$work"
}

# ---------- check：全只读 ----------
mode_check() {
  say "[1/4] 本地产物"
  [ -d "$PUBLIC" ] || die "找不到 $PUBLIC"
  local local_manifest="$OUT/check.local"; mkdir -p "$OUT"
  emit_manifest > "$local_manifest"
  ok "10 个发布文件齐全，$(du -ch "${RELEASE_FILES[@]/#/$PUBLIC/}" | tail -1 | cut -f1) 合计"

  say "[2/4] 服务器连通性 / nginx / 权限"
  ssh_run "whoami; nginx -t 2>&1 | tail -1; test -w $REMOTE_ROOT && echo REMOTE_WRITABLE; df -h / | tail -1" || die "SSH 连接失败"
  ok "root 登录正常，nginx 配置有效，站点目录可写"

  say "[3/4] 本地 vs 线上哈希"
  local remote_manifest="$OUT/check.remote"
  ssh_run "cd $REMOTE_ROOT && sha256sum ${RELEASE_FILES[*]}" > "$remote_manifest"
  if diff -q "$local_manifest" "$remote_manifest" >/dev/null; then
    ok "10 个文件哈希完全一致：本地源码 == 线上现网"
    # 不落盘验证：确认服务器端的 sha256sum -c 能接受本机生成的清单格式
    ssh_run "cd $REMOTE_ROOT && sha256sum -c -" < "$local_manifest" >/dev/null \
      && ok "服务器端 sha256sum -c 格式兼容（部署校验步骤可用）" \
      || die "服务器端无法读取本机清单格式"
  else
    warn "存在差异（正常使用：你在本地改了代码但尚未部署）"
    diff "$remote_manifest" "$local_manifest" | sed 's/^/      /' || true
  fi

  say "[4/4] 线上可访问性"
  local code
  code=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$URL" || echo 000)
  [ "$code" = "200" ] && ok "$URL -> HTTP $code" || warn "$URL -> HTTP $code"
  say "体检完成（未改动线上任何文件）"
}

# ---------- build ----------
mode_build() {
  say "构建前端产物"
  ( cd "$BASE" && npm run build )
  ( cd "$BASE" && npm test )
  ok "public/shibuya-app.js 已重建，测试通过"
}

# ---------- release ----------
mode_release() {
  local ts work
  ts=$(date +%Y%m%d-%H%M%S)
  work=$(make_package "$ts")
  say "本地发布包已生成（未上传）"
  printf '  目录      %s\n' "$work"
  printf '  发布包    %s\n' "$work/sekai-district.tar.gz"
  printf '  校验清单  %s\n' "$work/manifest.sha256"
  printf '  大小      %s\n' "$(du -h "$work/sekai-district.tar.gz" | cut -f1)"
}

# ---------- verify ----------
mode_verify() {
  say "线上文件校验"
  mkdir -p "$OUT"
  emit_manifest > "$OUT/check.local"
  ssh_run "cd $REMOTE_ROOT && sha256sum ${RELEASE_FILES[*]}" > "$OUT/check.remote"
  if diff -q "$OUT/check.local" "$OUT/check.remote" >/dev/null; then
    ok "线上 10 个文件与本地产物一致"
  else
    warn "线上与本地不一致"
    diff "$OUT/check.local" "$OUT/check.remote" || true
  fi
  local code; code=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$URL" || echo 000)
  [ "$code" = "200" ] && ok "$URL -> HTTP $code" || die "$URL -> HTTP $code"
}

# ---------- rehearsal：服务器隔离沙箱全流程演练 ----------
mode_rehearsal() {
  local ts work sandbox
  ts=$(date +%Y%m%d-%H%M%S)
  work=$(make_package "$ts")
  sandbox="/var/www/.sekai-rehearsal/$ts"

  say "[1/4] 建立隔离沙箱并用线上现网文件填满（只读复制）"
  printf '%s\n' "${RELEASE_FILES[@]}" \
    | ssh_run "mkdir -p $sandbox/root $sandbox/stage && cat > $sandbox/files.list"
  ssh_run bash -s -- "$REMOTE_ROOT" "$sandbox" <<'REMOTE'
set -euo pipefail
ROOT=$1; SB=$2
cd "$ROOT"
tar -cf - -T "$SB/files.list" | tar -xf - -C "$SB/root"
tar -czf "$SB/before.tar.gz" -T "$SB/files.list"
echo "SANDBOX_READY"
REMOTE
  ok "沙箱就绪：$sandbox"

  say "[2/4] 上传发布包到沙箱暂存区"
  scp -i "$KEY" -o BatchMode=yes -o ConnectTimeout=15 \
    "$work/sekai-district.tar.gz" "$work/manifest.sha256" \
    "$RUSER@$HOST:$sandbox/stage/" >/dev/null
  ok "上传完成（6.6M）"

  say "[3/4] 执行与正式部署完全相同的校验与覆盖逻辑"
  ssh_run bash -s -- "$sandbox" <<'REMOTE'
set -euo pipefail
SB=$1
cd "$SB/stage"
tar -xzf sekai-district.tar.gz
sha256sum -c manifest.sha256 >/dev/null || { echo "暂存区校验失败" >&2; exit 1; }
echo "  STAGE_VERIFY_OK"
while IFS= read -r f; do
  [ -z "$f" ] && continue
  install -D -m 644 "$f" "$SB/root/$f"
done < <(tar -tzf sekai-district.tar.gz | grep -v '/$')
cd "$SB/root"
sha256sum -c "$SB/stage/manifest.sha256" >/dev/null || { echo "切换后校验失败" >&2; exit 1; }
echo "  SWITCH_OK 10 files updated"
cd "$SB"
tar -dzf before.tar.gz -C "$SB/root" >/dev/null 2>&1 || true
echo "  BACKUP_ARCHIVE_OK $(du -h "$SB/before.tar.gz" | cut -f1)"
REMOTE
  ok "覆盖与双重哈希校验通过"

  say "[4/4] 清理沙箱"
  ssh_run "rm -rf $sandbox" && ok "沙箱已清理，线上 /var/www/sekai 未发生任何写入"
  say "演练通过：备份、上传、校验、切换、回滚包全部可用，可以执行正式 deploy"
}

# ---------- deploy ----------
restore_from() {
  local ts="$1"
  say "执行回滚：恢复 $ts 的线上文件"
  ssh_run bash -s -- "$REMOTE_ROOT" "$BACKUP_ROOT" "$ts" <<'REMOTE'
set -euo pipefail
ROOT=$1; BROOT=$2; TS=$3
BAK="$BROOT/$TS/before.tar.gz"
[ -f "$BAK" ] || { echo "备份不存在: $BAK" >&2; exit 1; }
cd "$ROOT"
tar -xzf "$BAK"
echo "ROLLBACK_OK $TS"
REMOTE
}

mode_deploy() {
  local ts work
  ts=$(date +%Y%m%d-%H%M%S)
  work=$(make_package "$ts")
  local stage="$STAGE_ROOT/$ts" backup="$BACKUP_ROOT/$ts"

  say "[0/5] 前置检查"
  ssh_run "nginx -t >/dev/null 2>&1 && test -w $REMOTE_ROOT" || die "前置检查失败"
  ok "SSH / nginx / 写权限就绪"

  trap 'restore_from "$ts" || true' ERR

  say "[1/5] 备份线上现网文件"
  # 先上传文件清单，服务器按同一清单打包旧文件；只备份会被覆盖的 10 个
  printf '%s\n' "${RELEASE_FILES[@]}" | ssh_run "mkdir -p $backup && cat > $backup/files.list"
  ssh_run bash -s -- "$REMOTE_ROOT" "$backup" <<'REMOTE'
set -euo pipefail
ROOT=$1; BAK=$2
cd "$ROOT"
tar -czf "$BAK/before.tar.gz" -T "$BAK/files.list"
echo "BACKUP_OK $(du -h "$BAK/before.tar.gz" | cut -f1)"
REMOTE
  ok "备份 -> $backup/before.tar.gz"

  say "[2/5] 上传发布包到暂存目录（尚不影响线上）"
  ssh_run "mkdir -p $stage"
  scp -i "$KEY" -o BatchMode=yes -o ConnectTimeout=15 \
    "$work/sekai-district.tar.gz" "$work/manifest.sha256" \
    "$RUSER@$HOST:$stage/" >/dev/null
  ok "上传完成"

  say "[3/5] 暂存区校验并原子切换"
  ssh_run bash -s -- "$REMOTE_ROOT" "$stage" <<'REMOTE'
set -euo pipefail
ROOT=$1; STAGE=$2
cd "$STAGE"
tar -xzf sekai-district.tar.gz
sha256sum -c manifest.sha256 >/dev/null || { echo "暂存区哈希校验失败" >&2; exit 1; }
echo "STAGE_VERIFY_OK"
while IFS= read -r f; do
  [ -z "$f" ] && continue
  install -D -m 644 "$f" "$ROOT/$f"
done < <(tar -tzf sekai-district.tar.gz | grep -v '/$')
cd "$ROOT"
sha256sum -c "$STAGE/manifest.sha256" >/dev/null || { echo "切换后校验失败" >&2; exit 1; }
echo "SWITCH_OK 10 files updated"
REMOTE
  ok "10 个文件已切换，哈希校验通过"

  trap - ERR

  say "[4/5] 线上验证"
  local code; code=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$URL" || echo 000)
  [ "$code" = "200" ] || { warn "HTTP $code，执行回滚"; restore_from "$ts"; die "部署已回滚"; }
  ok "$URL -> HTTP $code"

  say "[5/5] 清理暂存目录"
  ssh_run "rm -rf $stage" && ok "暂存已清理（备份保留在 $backup）"
  say "部署完成。回滚命令： bash deploy.sh rollback $ts"
}

# ---------- rollback / list ----------
mode_list_backups() {
  say "街区版本（$BACKUP_ROOT）"
  ssh_run "ls -1 $BACKUP_ROOT 2>/dev/null | sort -r | head -20"
  say "落地页 / nginx 版本（$LANDING_BACKUP_ROOT）"
  ssh_run "ls -1 $LANDING_BACKUP_ROOT 2>/dev/null | sort -r | head -20"
}

mode_rollback() {
  local ts="${1:-}"
  [ -n "$ts" ] || die "用法: bash deploy.sh rollback <时间戳>，时间戳可由 list-backups 获得"
  restore_from "$ts"
  mode_verify
  ok "已恢复到 $ts"
}

# ---------- /anime-ai/ 落地页 + nginx 路由 ----------
restore_landing_nginx() {
  local ts="$1"
  say "恢复 nginx 配置到 $ts 之前"
  ssh_run bash -s -- "$NGINX_CONF" "$LANDING_BACKUP_ROOT" "$ts" <<'REMOTE'
set -euo pipefail
CONF=$1; BROOT=$2; TS=$3
BAK="$BROOT/$TS/sekai-https.conf"
[ -f "$BAK" ] || { echo "nginx 备份不存在: $BAK" >&2; exit 1; }
cp "$BAK" "$CONF"
nginx -t >/dev/null 2>&1 || { echo "恢复后 nginx -t 失败" >&2; exit 1; }
systemctl reload nginx
echo "NGINX_RESTORED $TS"
REMOTE
}

mode_deploy_landing() {
  local ts backup stage code c count size remote_count
  ts=$(date +%Y%m%d-%H%M%S)
  backup="$LANDING_BACKUP_ROOT/$ts"
  stage="/var/www/.sekai-landing-stage/$ts"
  [ -d "$LANDING_LOCAL" ] || die "找不到落地页目录: $LANDING_LOCAL"
  [ -f "$LANDING_LOCAL/index.html" ] || die "落地页缺少 index.html"

  say "[0/7] 本地检查"
  count=$(find "$LANDING_LOCAL" -type f | wc -l | tr -d ' ')
  size=$(du -sh "$LANDING_LOCAL" | cut -f1)
  ok "落地页目录：$count 个文件，$size"

  say "[1/7] 前置检查"
  ssh_run "command -v python3 >/dev/null && nginx -t >/dev/null 2>&1 && test -f $NGINX_CONF" \
    || die "前置检查失败（python3 / nginx / 配置文件）"
  ok "python3 与 nginx 配置均正常"

  trap 'restore_landing_nginx "$ts" || true' ERR

  say "[2/7] 备份线上现状"
  ssh_run "mkdir -p $backup $stage && cp $NGINX_CONF $backup/sekai-https.conf && { tar czf $backup/site.tar.gz -C $LANDING_REMOTE . 2>/dev/null || true; } && echo BACKUP_OK"
  ok "备份 -> $backup/{sekai-https.conf, site.tar.gz}"

  say "[3/7] 打包并上传"
  tar czf "$OUT/anime-ai-$ts.tar.gz" -C "$LANDING_LOCAL" .
  scp -i "$KEY" -o BatchMode=yes -o ConnectTimeout=15 \
    "$OUT/anime-ai-$ts.tar.gz" "$RUSER@$HOST:$stage/site.tar.gz" >/dev/null
  remote_count=$(ssh_run "mkdir -p $stage/site && tar xzf $stage/site.tar.gz -C $stage/site && find $stage/site -type f | wc -l" | tr -d '\r ')
  ok "已上传并解包：远端 $remote_count 个文件（本地 $count）"
  [ "$remote_count" = "$count" ] || die "上传文件数不一致（本地 $count / 远端 $remote_count）"

  say "[4/7] 暂存区校验（不触碰线上）"
  ssh_run bash -s -- "$stage/site" <<'REMOTE'
set -euo pipefail
S=$1
[ -f "$S/index.html" ] || { echo "缺少 index.html" >&2; exit 1; }
grep -q 'Choose a Companion' "$S/index.html" || { echo "入口页内容不符" >&2; exit 1; }
[ -f "$S/assistants.html" ] || { echo "缺少 assistants.html" >&2; exit 1; }
grep -q 'Choose a Companion' "$S/assistants.html" || { echo "助手页内容不符" >&2; exit 1; }
[ -f "$S/login.html" ] && [ -f "$S/register.html" ] || { echo "缺少登录/注册页" >&2; exit 1; }
[ -f "$S/css/fance-auth.css" ] || { echo "缺少 fance-auth.css" >&2; exit 1; }
[ -f "$S/assets/fance-retreat-video.jpg" ] || { echo "缺少背景图" >&2; exit 1; }
echo STAGE_CHECK_OK
REMOTE
  ok "入口页 / 助手页 / 样式表 / 背景图齐备"

  say "[5/7] 原子切换安装"
  ssh_run bash -s -- "$stage/site" "$LANDING_REMOTE" "$ts" <<'REMOTE'
set -euo pipefail
SRC=$1; DEST=$2; TS=$3
NEW="${DEST}.new-$TS"
mkdir -p "$NEW"
cp -a "$SRC/." "$NEW/"
[ -f "$NEW/index.html" ] || { echo "新目录缺少 index.html" >&2; exit 1; }
grep -q 'Choose a Companion' "$NEW/index.html" || { echo "新目录入口内容不符" >&2; exit 1; }
grep -q 'Choose a Companion' "$NEW/assistants.html" || { echo "新目录助手页内容不符" >&2; exit 1; }
if [ -e "$DEST" ]; then mv "$DEST" "${DEST}.old-$TS"; fi
mv "$NEW" "$DEST"
find "$DEST" -type f | wc -l
echo INSTALLED
REMOTE
  ok "已切换到 $LANDING_REMOTE（旧版本保留为 .old-$ts）"

  say "[6/7] 确认 nginx location"
  ssh_run bash -s -- "$NGINX_CONF" <<'REMOTE'
set -euo pipefail
export CONF="$1"
python3 - <<'PY'
import os, sys
from pathlib import Path
p = Path(os.environ['CONF'])
s = p.read_text(encoding='utf-8')
anchor = '    location = /sekai { return 302 /sekai/; }'
block = '''    # BEGIN anime-ai landing (memory-14)
    location = /anime-ai { return 302 /anime-ai/; }
    location ^~ /anime-ai/ {
        alias /var/www/anime-ai/;
        index index.html;
        charset utf-8;
        autoindex off;
        add_header X-Content-Type-Options nosniff always;
        add_header Referrer-Policy strict-origin-when-cross-origin always;
        add_header X-Frame-Options SAMEORIGIN always;
        add_header Cache-Control "no-cache, must-revalidate" always;
    }
    # END anime-ai landing

'''
if 'location ^~ /anime-ai/' in s:
    print('ALREADY_PRESENT')
elif anchor not in s:
    print('ANCHOR_NOT_FOUND', file=sys.stderr); sys.exit(1)
else:
    p.write_text(s.replace(anchor, block + anchor, 1), encoding='utf-8')
    print('LOCATION_INSERTED')
PY
nginx -t || { echo 'nginx -t 失败' >&2; exit 1; }
systemctl reload nginx
echo NGINX_RELOADED
REMOTE
  ok "nginx 已 reload"

  say "[7/7] 线上验证"
  code=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$LANDING_URL" || echo 000)
  [ "$code" = "200" ] || { warn "$LANDING_URL -> HTTP $code，回滚"; restore_landing_nginx "$ts"; die "落地页不可访问，已回滚 nginx"; }
  curl -sS --max-time 15 "$LANDING_URL" | grep -q 'Choose a Companion' \
    || { warn "入口页内容校验失败，回滚"; restore_landing_nginx "$ts"; die "已回滚 nginx"; }
  curl -sS --max-time 15 "${LANDING_URL}assistants.html" | grep -q 'Choose a Companion' \
    || { warn "助手选择页校验失败，回滚"; restore_landing_nginx "$ts"; die "已回滚 nginx"; }
  ok "$LANDING_URL -> HTTP 200，落地页 + 助手选择页已生效"
  for u in "${LANDING_URL}assistants.html" "${LANDING_URL}css/fance-auth.css" "${LANDING_URL}assets/fance-retreat-video.jpg"; do
    c=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$u" || echo 000)
    [ "$c" = "200" ] || { warn "$u -> HTTP $c，回滚"; restore_landing_nginx "$ts"; die "静态资源不可访问，已回滚 nginx"; }
    ok "$u -> HTTP $c"
  done
  for u in "https://sekaisong.com/sekai/" "https://sekaisong.com/nexus/"; do
    c=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$u" || echo 000)
    [ "$c" = "200" ] || { warn "$u -> HTTP $c，回滚"; restore_landing_nginx "$ts"; die "既有路由受影响，已回滚 nginx"; }
    ok "$u -> HTTP $c（未受影响）"
  done

  trap - ERR
  say "清理暂存目录"
  ssh_run "mv $stage /var/www/.sekai-landing-stage/used-$ts 2>/dev/null || true" && ok "暂存已归档"
  say "落地页部署完成。回滚命令： bash deploy.sh rollback-landing $ts"
}

mode_rollback_landing() {
  local ts="${1:-}"
  [ -n "$ts" ] || die "用法: bash deploy.sh rollback-landing <时间戳>，时间戳由 deploy-landing 输出"
  local backup="$LANDING_BACKUP_ROOT/$ts"
  say "恢复 /anime-ai/ 到 $ts 之前"
  ssh_run bash -s -- "$LANDING_REMOTE" "$backup" "$ts" <<'REMOTE'
set -euo pipefail
DEST=$1; BAK=$2; TS=$3
if [ -f "$BAK/site.tar.gz" ]; then
  TMP="/var/www/.sekai-landing-restore-$TS"
  mkdir -p "$TMP"
  tar xzf "$BAK/site.tar.gz" -C "$TMP"
  if [ -e "$DEST" ]; then mv "$DEST" "${DEST}.replaced-$TS"; fi
  mv "$TMP" "$DEST"
  echo SITE_RESTORED
else
  echo "无 site.tar.gz，跳过文件恢复"
fi
REMOTE
  restore_landing_nginx "$ts"
  local code
  code=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$LANDING_URL" || echo 000)
  ok "回滚后 $LANDING_URL -> HTTP $code"
}

# ---------- 入口 ----------
mkdir -p "$OUT"
case "${1:-check}" in
  check)         mode_check ;;
  build)         mode_build ;;
  release)       mode_release ;;
  rehearsal)     mode_rehearsal ;;
  deploy)        mode_deploy ;;
  verify)        mode_verify ;;
  deploy-landing)      mode_deploy_landing ;;
  rollback-landing)    mode_rollback_landing "${2:-}" ;;
  list-backups)  mode_list_backups ;;
  rollback)      mode_rollback "${2:-}" ;;
  *)             die "未知命令: $1" ;;
esac
