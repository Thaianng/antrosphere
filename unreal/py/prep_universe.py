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
def ring_true_colour(im, spec, inner_km, outer_km):
    """The atlas strip's colours are an artist's; Data/true_colors.json "rings" gives the measured colour of the A and B
    rings (Cassini VIMS). Each texel keeps its luminance; its colour is moved by the per-channel gain that takes the
    region's mean onto the measured one (the C ring and the Cassini division take the B ring's gain, the A ring's beyond)."""
    a = np.asarray(im.convert("RGBA"), dtype=np.float64) / 255.0
    lin = np.where(a[..., :3] <= 0.04045, a[..., :3] / 12.92, ((a[..., :3] + 0.055) / 1.055) ** 2.4)
    luma = np.array([0.2126, 0.7152, 0.0722])
    r = inner_km + (np.arange(a.shape[1]) + 0.5) / a.shape[1] * (outer_km - inner_km)
    gains = {}
    for k in ("a", "b"):
        lo, hi = spec[k]["km"]
        m = (r >= lo) & (r < hi)
        w = a[:, m, 3:4]
        c = (lin[:, m] * w).sum((0, 1)) / w.sum((0, 1))
        gains[k] = np.array(spec[k]["rgb"]) / (c / (c @ luma))
    t = np.clip((r - spec["b"]["km"][1]) / (spec["a"]["km"][0] - spec["b"]["km"][1]), 0, 1)[:, None]
    g = gains["b"] * (1 - t) + gains["a"] * t
    out = lin * g[None]
    out *= ((lin @ luma) / np.maximum(out @ luma, 1e-9))[..., None]
    enc = np.where(out <= 0.0031308, out * 12.92, 1.055 * np.clip(out, 0, 1) ** (1 / 2.4) - 0.055)
    a[..., :3] = np.clip(enc, 0, 1)
    return Image.fromarray((a * 255 + 0.5).astype(np.uint8), "RGBA")


ring = TEX / "2k_saturn_ring_alpha.png"
RINGS = json.loads((ROOT / "unreal/Antrosphere/Data/true_colors.json").read_text(encoding="utf-8")).get("rings", {})
saturn = next(b for b in bodies if b["id"] == "saturn")
im = Image.open(ring)
if "saturn" in RINGS:
    im = ring_true_colour(im, RINGS["saturn"], *saturn["rings"])
im.save(OUT / "T_saturn_ring.png")
print("prep saturn ring", im.size, im.mode, "true colour" if "saturn" in RINGS else "atlas colour")
