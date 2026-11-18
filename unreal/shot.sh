#!/bin/sh
# Build + render setup + render in one go: ./shot.sh EarthOrbit [frames w h temporal]. Shot parameters via env (see the build script).
set -e
cd "$(dirname "$0")"
SHOT="$1"; shift
script="py/build_$(echo "$SHOT" | sed -E 's/([a-z])([A-Z])/\1_\2/g' | tr 'A-Z' 'a-z').py"
./run_py.sh "$script"
./run_py.sh py/make_render.py "$SHOT" "${@:-1}"
rm -f renders/"$SHOT"/*.png
./render.sh "$SHOT" | grep -E "completed|Error" | grep -vE "LogTemp|Error test"
