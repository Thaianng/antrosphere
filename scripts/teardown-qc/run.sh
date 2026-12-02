#!/bin/bash
cd /c/space_web && mkdir -p teardown-out/qc
export CHROMIUM="$(cygpath -w ~/AppData/Local/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe)"
S=~/.claude/skills/teardown/sims
for f in teardown/*-film; do
  n=$(basename $f)
  [ -f teardown-out/qc/$n.mp4 ] && continue
  node $S/build.mjs ./$f > teardown-out/qc/$n.build.log 2>&1
  d=$(python -c "import json;print(json.load(open('$f/timeline.json'))['duration'])")
  node $S/capture.mjs $n --size 1600x900 --dpr 0.6 --fps 30 --crf 12 --to $d --out teardown-out/qc/$n.mp4 > teardown-out/qc/$n.cap.log 2>&1
  echo "$n done $(date +%T)"
done
for f in teardown/*-lab; do
  n=$(basename $f)
  [ -f teardown-out/qc/$n.png ] && continue
  node $S/build.mjs ./$f > teardown-out/qc/$n.build.log 2>&1
  node $S/capture.mjs $n --size 1600x900 --dpr 0.6 --stills every:1 --cols 4 --out teardown-out/qc/$n.png > teardown-out/qc/$n.cap.log 2>&1
  echo "$n done $(date +%T)"
done
echo ALLDONE
