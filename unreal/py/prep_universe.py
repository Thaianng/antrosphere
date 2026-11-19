"""Run with system Python: the textures of every Solar System body in Data/bodies.json → source/universe/T_<id>.png,
picking the sharpest map the atlas ships (8k > 4k > the listed one). Run tests/export_bodies.mjs first."""
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
TEX = ROOT / "public" / "textures"
OUT = ROOT / "unreal" / "source" / "universe"
OUT.mkdir(parents=True, exist_ok=True)
SPECIAL = {"moon": "moons/luna-8k.webp", "earth": "earth/11.webp", "titan": "moons/titan-haze.webp"}

def heal_seam(im):
    """Some atlas maps carry a dark or bright first/last column (a stitching border). The textures wrap in U, so that
    column draws a meridian line across the body: replace an edge column that stands out from its inner neighbours."""
    a = np.asarray(im).astype(np.float32)
    for edge, n1, n2 in ((0, 1, 2), (-1, -2, -3)):
        jump = np.abs(a[:, edge] - a[:, n1]).mean()
        if jump > 2.5 * (np.abs(a[:, n1] - a[:, n2]).mean() + 0.5):
            a[:, edge] = a[:, n1]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def best(tex):
    name = Path(tex).name
    for prefix in ("8k_", "4k_"):
        if name.startswith("2k_") and (TEX / (prefix + name[3:])).exists():
            return TEX / (prefix + name[3:])
    return TEX / tex

bodies = json.loads((ROOT / "unreal/Antrosphere/Data/bodies.json").read_text())["bodies"]
SPACECRAFT = set(json.loads((ROOT / "unreal/Antrosphere/Data/maps.json").read_text(encoding="utf-8"))["bodies"])   # py/prep_maps.py
for b in bodies:
    if b["id"] in SPACECRAFT and (OUT / f"T_{b['id']}.png").exists():
        continue
    if b["kind"] not in ("star", "planet", "dwarf", "moon") or not b.get("tex"):
        continue
    src = TEX / SPECIAL[b["id"]] if b["id"] in SPECIAL else best(b["tex"])
    dst = OUT / f"T_{b['id']}.png"
    if dst.exists() and dst.stat().st_mtime > max(src.stat().st_mtime, Path(__file__).stat().st_mtime):
        continue
    im = Image.open(src).convert("RGB")
    if im.width > 8192:
        im = im.resize((8192, 4096), Image.LANCZOS)
    im = heal_seam(im)
    im.save(dst, compress_level=3)
    print("prep", b["id"], src.name, im.size)
ring = TEX / "2k_saturn_ring_alpha.png"
Image.open(ring).save(OUT / "T_saturn_ring.png")
print("prep saturn ring", Image.open(ring).size, Image.open(ring).mode)
