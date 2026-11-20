#!/bin/sh
# Render a camera path (unreal/paths/<name>.json, keys P / R in the explorer) with Movie Render Queue:
#   ./path_render.sh <name> [width=1920] [height=1080] [temporal=8] [fps=30] [ev=0]
# Frames → renders/Path_<name>/Path_<name>.NNNN.png, then renders/Path_<name>.mp4 (H.264, CRF 16).
set -e
cd "$(dirname "$0")"
NAME="$1"; shift
FPS="${4:-30}"
SHOT="Path_$(basename "$NAME" .json | sed 's/[^A-Za-z0-9_]/_/g')"
./run_py.sh py/make_path_render.py "$NAME" "$@"
rm -f renders/"$SHOT"/*.png
./render.sh "$SHOT" | grep -E "completed|Error|ShotCamera" | grep -vE "LogTemp: Display: ShotCamera t " | tail -n 5
ffmpeg -y -loglevel error -framerate "$FPS" -i "renders/$SHOT/$SHOT.%04d.png" -c:v libx264 -pix_fmt yuv420p -crf 16 "renders/$SHOT.mp4"
echo "renders/$SHOT.mp4: $(ls renders/"$SHOT" | wc -l) frames"
