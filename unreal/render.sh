#!/bin/sh
# Render a shot with Movie Render Queue (needs make_render.py first). Usage: ./render.sh <Shot>
# Frames land in unreal/renders/<Shot>/SEQ_<Shot>.NNNN.png. The game window renders offscreen and quits when done.
export MSYS_NO_PATHCONV=1 MSYS2_ARG_CONV_EXCL="*"
UE="/c/Program Files/Epic Games/UE_5.8/Engine/Binaries/Win64/UnrealEditor.exe"
HERE="$(cd "$(dirname "$0")" && pwd -W)"
SHOT="$1"
mkdir -p "$HERE/renders/$SHOT"
"$UE" "$HERE/Antrosphere/Antrosphere.uproject" "/Game/Shots/$SHOT/$SHOT" -game \
  -LevelSequence="/Game/Shots/$SHOT/SEQ_$SHOT" -MoviePipelineConfig="/Game/Shots/$SHOT/MRQ_$SHOT" \
  -windowed -resx=1280 -resy=720 -RenderOffscreen -NoLoadingScreen -unattended -nosplash -log -stdout -FullStdOutLogOutput 2>&1 \
  | grep -E "LogMovieRenderPipeline|Error|Fatal|Shader" | grep -vE "LogWindows" | tail -n 40
ls -la "$HERE/renders/$SHOT"
