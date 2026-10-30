#!/usr/bin/env bash
# Upload built packs (.tiles/out) to a Cloudflare R2 bucket. Re-runnable: only files missing from .tiles/uploaded.txt go up, $JOBS (8) at a time.
#   scripts/tiles/upload.sh <bucket> [body ...]
# One-time bucket setup (Cloudflare account required):
#   npx wrangler@4 r2 bucket create <bucket>
#   npx wrangler@4 r2 bucket cors set <bucket> --file scripts/tiles/r2-cors.json
#   then give it a public URL (custom domain, or the r2.dev URL) and build with VITE_TILE_BASE=<that URL>.
set -euo pipefail
bucket=$1; shift
cd "$(dirname "$0")/../../.tiles/out"
done_list=../uploaded.txt; touch "$done_list"
export bucket done_list
put() {
  type=application/octet-stream; [[ $1 == *.json ]] && type=application/json
  npx --yes wrangler@4 r2 object put "$bucket/$1" --file "$1" --content-type "$type" --cache-control "public, max-age=31536000, immutable" --remote >/dev/null \
    && echo "$bucket/$1" >> "$done_list" || echo "FAILED $1" >&2
}
export -f put
find "${@:-.}" -type f \( -name '*.atp' -o -name meta.json \) | sed 's|^\./||' | sort \
  | grep -vxFf <(sed "s|^$bucket/||" "$done_list") | xargs -P "${JOBS:-8}" -I{} bash -c 'put "$1"' _ {}
