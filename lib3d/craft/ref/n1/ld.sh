#!/bin/sh
# look-dev renders for n1.py: ld.sh <tag> [views...]   (views: side base lit cmp roll)
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; R=C:/space_web/lib3d; O=$R/craft/ref/n1/lookdev; T=$1; shift
r() { "$B" -b -P $R/gpu.py -P $R/lookdev.py -- --craft n1 "$@" 2>&1 | grep -E "Error|Traceback|rror:|N1 built|built" ; }
for v in "$@"; do case $v in
 side) r --out $O/${T}_side.png --az 200 --el 2 --dist 700 --lens 190 --target 0 0 52.5 --res 640 1280 --spp 64 --bg 0.3 ;;
 side3l) r --kw scheme=3l --out $O/${T}_side3l.png --az 200 --el 2 --dist 700 --lens 190 --target 0 0 52.5 --res 640 1280 --spp 64 --bg 0.55 ;;
 low) r --out $O/${T}_low.png --az 205 --el 8 --dist 58 --lens 24 --target 0 0 30 --res 900 1280 --spp 64 --bg 0.45 ;;
 base) r --out $O/${T}_base.png --az 200 --el -62 --dist 34 --lens 28 --target 0 0 1 --res 1280 960 --spp 96 --bg 0.0 --ev 2.5 ;;
 lit) r --kw engines_lit=outer --out $O/${T}_lit.png --az 200 --el -50 --dist 44 --lens 24 --target 0 0 -2 --res 1280 960 --spp 96 --bg 0.0 --ev 0 ;;
 cmp) r --kw only=nk15+f1 --out $O/${T}_nk15_f1.png --az 270 --el 4 --dist 22 --lens 50 --target 0.6 0 2.9 --res 1280 960 --spp 96 --bg 0.0 --ev 1.2 ;;
 nk15) r --kw only=nk15 --out $O/${T}_nk15.png --az 215 --el 12 --dist 7 --lens 50 --target 0 0 1.35 --res 960 1280 --spp 96 --bg 0.0 --ev 1.2 ;;
esac; done
