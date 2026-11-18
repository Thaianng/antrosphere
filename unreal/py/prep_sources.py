"""Run with system Python (not inside Unreal): copy the atlas textures Unreal needs into unreal/source as PNG.
Unreal does not import WebP. Sources stay those of the web app (public/textures), so both look the same."""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
TEX = ROOT / "public" / "textures"
OUT = ROOT / "unreal" / "source"
MONTH = sys.argv[1] if len(sys.argv) > 1 else "11"  # Blue Marble month, as the atlas picks by date

JOBS = {
    f"earth/{MONTH}.webp": "T_Earth_Day.png",
    "8k_earth_clouds.webp": "T_Earth_Clouds.png",
    "8k_earth_nightmap.webp": "T_Earth_Night.png",
    "earth_specular.webp": "T_Earth_Ocean.png",
    "earth_normal.webp": "T_Earth_Normal.png",
    "8k_stars_milky_way.webp": "T_Sky_Stars.png",
}
OUT.mkdir(parents=True, exist_ok=True)
for src, dst in JOBS.items():
    target = OUT / dst
    if target.exists() and target.stat().st_mtime > (TEX / src).stat().st_mtime:
        continue
    im = Image.open(TEX / src)
    if dst in ("T_Earth_Clouds.png", "T_Earth_Ocean.png"):
        im = im.convert("L")
    im.save(target, optimize=False, compress_level=3)
    print("prep", dst, im.size)
