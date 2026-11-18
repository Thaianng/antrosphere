"""Run with system Python after prep_universe.py: the numbers that calibrate the explorer's light.
→ source/universe/photometry.json
- mean[id]: area-weighted mean linear (sRGB-decoded) luminance of each body texture, so a material can rescale the
  map to the body's measured albedo while keeping its contrast and colour;
- sky_mean: the same for the Milky Way map (galactic equirectangular);
- sun_rgb: colour of a 5772 K blackbody in linear sRGB, normalised to luminance 1 (CIE 1931 2° observer, Wyman-Sloan-
  Shirley 2013 analytic fit of the colour-matching functions)."""
import json, math
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "source"
Image.MAX_IMAGE_PIXELS = None


def mean_luminance(path, max_w=1024):
    im = Image.open(path).convert("RGB")
    if im.width > max_w:
        im = im.resize((max_w, max_w // 2), Image.BOX)
    a = np.asarray(im, dtype=np.float64) / 255.0
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    y = lin @ np.array([0.2126, 0.7152, 0.0722])
    h = y.shape[0]
    w = np.cos((np.arange(h) + 0.5) / h * math.pi - math.pi / 2)[:, None]   # equirectangular rows shrink towards the poles
    return float((y * w).sum() / (w.sum() * y.shape[1]))


def cmf(lam):
    g = lambda x, mu, s1, s2: math.exp(-0.5 * ((x - mu) / (s1 if x < mu else s2)) ** 2)
    x = 1.056 * g(lam, 599.8, 37.9, 31.0) + 0.362 * g(lam, 442.0, 16.0, 26.7) - 0.065 * g(lam, 501.1, 20.4, 26.2)
    y = 0.821 * g(lam, 568.8, 46.9, 40.5) + 0.286 * g(lam, 530.9, 16.3, 31.1)
    z = 1.217 * g(lam, 437.0, 11.8, 36.0) + 0.681 * g(lam, 459.0, 26.0, 13.8)
    return x, y, z


def blackbody_rgb(T):
    h, c, k = 6.62607015e-34, 2.99792458e8, 1.380649e-23
    X = Y = Z = 0.0
    for lam in range(360, 831):
        l = lam * 1e-9
        b = 1 / (l ** 5 * (math.exp(h * c / (l * k * T)) - 1))
        x, y, z = cmf(lam)
        X, Y, Z = X + b * x, Y + b * y, Z + b * z
    X, Y, Z = X / Y, 1.0, Z / Y
    m = np.array([[3.2404542, -1.5371385, -0.4985314], [-0.9692660, 1.8760108, 0.0415560], [0.0556434, -0.2040259, 1.0572252]])
    rgb = m @ np.array([X, Y, Z])
    return [round(float(v), 4) for v in rgb / (rgb @ np.array([0.2126, 0.7152, 0.0722]))]


out = {"mean": {}, "sky_mean": mean_luminance(SRC / "T_Sky_Stars.png", 4096), "sun_rgb": blackbody_rgb(5772)}
def ring_mean(path):
    a = np.asarray(Image.open(path).convert("RGBA"), dtype=np.float64) / 255.0
    rgb = np.where(a[..., :3] <= 0.04045, a[..., :3] / 12.92, ((a[..., :3] + 0.055) / 1.055) ** 2.4)
    y, w = rgb @ np.array([0.2126, 0.7152, 0.0722]), a[..., 3]
    return float((y * w).sum() / w.sum())


out["ring_mean"] = {p.stem[2:-5]: round(ring_mean(p), 5) for p in (SRC / "universe").glob("T_*_ring.png")}
for p in sorted((SRC / "universe").glob("T_*.png")):
    if p.stem.endswith("_ring"):
        continue
    out["mean"][p.stem[2:]] = round(mean_luminance(p), 5)
(SRC / "universe" / "photometry.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out))
