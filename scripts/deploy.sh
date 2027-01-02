#!/usr/bin/env bash
# scripts/deploy.sh — 一条命令完成：构建 → 部署 → 清 KV → 预热
#
# 用法：
#   export CLOUDFLARE_EMAIL="jaydzm@163.com"
#   export CLOUDFLARE_API_KEY="<Global API Key>"
#   export CLOUDFLARE_ACCOUNT_ID="7473e4206ee449d3366ceef170f37a0b"
#   bash scripts/deploy.sh
#
# 关键：第三步不能省。Nitro 的 swr 把 HTML 也缓存在 KV 里，
# 部署后 chunk 名变了，旧 HTML 会引用已删除的旧 chunk → 用户侧 JS 404 / 白屏。
set -euo pipefail

export PATH="/opt/nodejs/22/bin:/opt/vm/preinstall/npm-global/bin:$PATH"
cd "$(dirname "$0")/.."

: "${CLOUDFLARE_EMAIL:?需要 CLOUDFLARE_EMAIL}"
: "${CLOUDFLARE_API_KEY:?需要 CLOUDFLARE_API_KEY（Global API Key，不是 Bearer Token）}"
: "${CLOUDFLARE_ACCOUNT_ID:?需要 CLOUDFLARE_ACCOUNT_ID}"

echo "== 1/4 构建"
npx nuxt build
CHUNK=$(basename "$(ls dist/_nuxt/*.js | head -1)")
echo "   入口 chunk: $CHUNK"

echo "== 2/4 部署 Pages"
npx wrangler pages deploy dist --project-name commerce --branch master --commit-dirty=true

echo "== 3/4 清理 KV 页面缓存（不清会返回旧 HTML + 旧 chunk 404）"
node scripts/clean-kv-cache.mjs

echo "== 4/4 预热热点页"
for u in \
  "https://gushu.fun/" \
  "https://gushu.fun/categories" \
  "https://gushu.fun/api/products?all=1&order=DESC" \
  "https://gushu.fun/api/products" \
  "https://gushu.fun/product/129" \
  "https://gushu.fun/product/129/_payload.json"
do
  printf "   %s %s\n" "$(curl --noproxy '*' -s -o /dev/null -w '%{http_code}' "$u")" "$u"
done

echo "== 校验线上 HTML 引用的 chunk 是否可访问"
LIVE=$(curl --noproxy '*' -s https://gushu.fun/ | grep -o '/_nuxt/[A-Za-z0-9_.-]*\.js' | head -1)
printf "   引用 %s -> %s\n" "$LIVE" "$(curl --noproxy '*' -s -o /dev/null -w '%{http_code}' "https://gushu.fun$LIVE")"
