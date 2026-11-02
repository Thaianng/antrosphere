#!/usr/bin/env bash
# Move a finished video's renders (out/) to drive E, keep src/assets/research here so the project still builds.
# Usage: scripts/archive_video.sh videos/HERA/HS-02 [...]
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
DEST=${ARCHIVE_ROOT:-/mnt/e/MotChutVuTru}
for p in "$@"; do
  rel=$(realpath --relative-to="$ROOT" "$p")
  dst="$DEST/$rel"
  mkdir -p "$dst"
  rsync -a "$ROOT/$rel/" "$dst/"
  # Verify by size before deleting anything: a dry run must list no files left to copy.
  if rsync -an --size-only --out-format='%n' "$ROOT/$rel/" "$dst/" | grep -qv '/$'; then
    echo "verify failed: $rel" >&2; exit 1
  fi
  rm -rf "$ROOT/$rel/out"
  echo "$dst ($(date +%F))" > "$ROOT/$rel/ARCHIVED.txt"
  echo "archived $rel -> $dst"
done
