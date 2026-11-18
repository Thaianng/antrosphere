"""Run with system Python: the textures of every Solar System body in Data/bodies.json → source/universe/T_<id>.png,
picking the sharpest map the atlas ships (8k > 4k > the listed one). Run tests/export_bodies.mjs first."""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
TEX = ROOT / "public" / "textures"
OUT = ROOT / "unreal" / "source" / "universe"
OUT.mkdir(parents=True, exist_ok=True)
SPECIAL = {"moon": "moons/luna-8k.webp", "earth": "earth/11.webp", "titan": "moons/titan-haze.webp"}

def best(tex):
    name = Path(tex).name
    for prefix in ("8k_", "4k_"):
        if name.startswith("2k_") and (TEX / (prefix + name[3:])).exists():
            return TEX / (prefix + name[3:])
    return TEX / tex

bodies = json.loads((ROOT / "unreal/Antrosphere/Data/bodies.json").read_text())["bodies"]
for b in bodies:
    if b["kind"] not in ("star", "planet", "dwarf", "moon") or not b.get("tex"):
        continue
    src = TEX / SPECIAL[b["id"]] if b["id"] in SPECIAL else best(b["tex"])
    dst = OUT / f"T_{b['id']}.png"
    if dst.exists() and dst.stat().st_mtime > src.stat().st_mtime:
        continue
    im = Image.open(src).convert("RGB")
    if im.width > 8192:
        im = im.resize((8192, 4096), Image.LANCZOS)
    im.save(dst, compress_level=3)
    print("prep", b["id"], src.name, im.size)
ring = TEX / "2k_saturn_ring_alpha.png"
Image.open(ring).save(OUT / "T_saturn_ring.png")
print("prep saturn ring", Image.open(ring).size, Image.open(ring).mode)
