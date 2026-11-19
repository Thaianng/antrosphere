"""Run with system Python after prep_universe.py: the spacecraft maps chosen in Data/maps.json replace the atlas maps
→ source/universe/T_<id>.png (prep_universe.py leaves these ids alone).

The candidates were fetched and converted by a research pass (tests/maps_research.md, tests/maps_manifest.json;
downloads and scripts in source/maps_dl, not in git): equirectangular, planetocentric, east-positive, left edge 180°W.
Each entry of Data/maps.json says how its values are encoded:
- "linear": USGS/DLR/Schenk greyscale mosaics are linear stretches of reflectance. Read as sRGB they would exaggerate
  the albedo contrast many times (Pluto's 5–95 % range 40× instead of ~7×, Iapetus's two faces 32× instead of ~6–12×),
  so their values are taken as linear and encoded to sRGB here (the material decodes sRGB back to linear).
- "srgb": already sRGB-encoded (NASA SVS Moon, Ames Mars, Hubble OPAL colour).
- "flat": no texture, one uniform value (Venus: from space in visible light the cloud deck is nearly featureless; the
  UV markings of the atlas map are invisible to the eye).
"chroma" names a colour map whose colour (linear RGB over luminance, smoothed) is laid on the sharper greyscale map;
the disc-mean colour is set afterwards anyway by Data/true_colors.json, so only the colour variations come from it."""
import json
import math
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
UNREAL = Path(__file__).resolve().parent.parent
SRC = UNREAL / "source"
OUT = SRC / "universe"
LUMA = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)


def decode(a):
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def encode(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def chroma_map(path, w, h, blur_w=1024):
    """Colour of a map as linear RGB / luminance, smoothed at blur_w columns, resampled to w × h (float32 HxWx3)."""
    im = Image.open(path).convert("RGB").resize((blur_w, blur_w // 2), Image.BOX)
    lin = decode(np.asarray(im, dtype=np.float32) / 255.0)
    y = np.maximum(lin @ LUMA, 1e-4)[..., None]
    c = np.clip(lin / y, 0.0, 4.0)
    return np.stack([np.asarray(Image.fromarray(c[..., k].astype(np.float32), "F").resize((w, h), Image.BILINEAR))
                     for k in range(3)], axis=-1)


def heal_seam(dst):
    """As prep_universe.heal_seam: an edge column that stands out from its neighbours draws a meridian line."""
    im = Image.open(dst)
    a = np.asarray(im).astype(np.float32)
    changed = False
    for side in (1, -1):                      # up to three border columns (some mosaics carry two)
        col = (lambda i: i) if side == 1 else (lambda i: -1 - i)
        for i in range(2, -1, -1):
            if np.abs(a[:, col(i)] - a[:, col(i + 1)]).mean() > 2.0 * (np.abs(a[:, col(i + 1)] - a[:, col(i + 2)]).mean() + 0.5):
                for j in range(i + 1):
                    a[:, col(j)] = a[:, col(i + 1)]
                changed = True
                break
    if changed:
        Image.fromarray(a.astype(np.uint8), im.mode).save(dst, compress_level=3)
        print("  healed a seam column")


def main():
    spec = json.loads((UNREAL / "Antrosphere/Data/maps.json").read_text(encoding="utf-8"))["bodies"]
    only = set(sys.argv[1:])
    for bid, e in spec.items():
        if only and bid not in only:
            continue
        dst = OUT / f"T_{bid}.png"
        if e["encoding"] == "flat":
            Image.new("RGB", (1024, 512), (188, 188, 188)).save(dst)
            print(bid, "flat")
            continue
        src = SRC / e["file"]
        im = Image.open(src)
        w, h = im.size
        if e["encoding"] == "srgb" and im.mode == "RGB" and not e.get("chroma"):
            shutil.copyfile(src, dst)
            print(bid, "copied", im.size)
            continue
        g = np.asarray(im.convert("L"), dtype=np.float32) / 255.0
        y = g if e["encoding"] == "linear" else decode(g)
        if e.get("chroma"):
            cpath = SRC / e["chroma"]
            if e["chroma"].endswith(f"atlas_T_{bid}.png") and not cpath.exists():
                shutil.copyfile(OUT / f"T_{bid}.png", cpath)      # keep the atlas map's colours before replacing it
            c = chroma_map(cpath, w, h)
            out = np.empty((h, w, 3), dtype=np.uint8)
            for r0 in range(0, h, 1024):                               # row blocks: 16k maps are 0.5 G pixels
                out[r0:r0 + 1024] = (encode(y[r0:r0 + 1024, :, None] * c[r0:r0 + 1024]) * 255 + 0.5).astype(np.uint8)
            Image.fromarray(out, "RGB").save(dst, compress_level=3)
        else:
            Image.fromarray((encode(y) * 255 + 0.5).astype(np.uint8), "L").convert("RGB").save(dst, compress_level=3)
        heal_seam(dst)
        print(bid, e["encoding"], "chroma" if e.get("chroma") else "grey", (w, h))


if __name__ == "__main__":
    main()
