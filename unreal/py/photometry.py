"""Run with system Python after prep_universe.py: the numbers that calibrate the explorer's light.
→ source/universe/photometry.json
- mean[id]: area-weighted mean linear (sRGB-decoded) luminance of each body texture, so a material can rescale the
  map to the body's measured albedo while keeping its contrast and colour;
- mean_rgb[id]: the same per channel, normalised to luminance 1 (the map's disc colour), so a measured true colour
  can be put on the map by a per-channel gain (Data/true_colors.json);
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


def mean_rgb(path, max_w=1024):
    im = Image.open(path).convert("RGB")
    if im.width > max_w:
        im = im.resize((max_w, max_w // 2), Image.BOX)
    a = np.asarray(im, dtype=np.float64) / 255.0
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    h = lin.shape[0]
    w = np.cos((np.arange(h) + 0.5) / h * math.pi - math.pi / 2)[:, None, None]
    m = (lin * w).sum((0, 1)) / (w.sum() * lin.shape[1])
    return [round(float(v), 5) for v in m / (m @ np.array([0.2126, 0.7152, 0.0722]))]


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


out = {"mean": {}, "mean_rgb": {}, "sky_mean": mean_luminance(SRC / "T_Sky_Stars.png", 4096), "sun_rgb": blackbody_rgb(5772)}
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
    out["mean_rgb"][p.stem[2:]] = mean_rgb(p)
# ── Earth's clouds and lights (see Data/photometry.json "earth") ──
DATA = ROOT / "Antrosphere" / "Data"
E = json.loads((DATA / "photometry.json").read_text(encoding="utf-8"))["earth"]


def grid(path, w, mode):
    im = Image.open(path).convert(mode).resize((w, w // 2), Image.BOX)
    return np.asarray(im, dtype=np.float64) / 255.0


def srgb_lum(a):
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    return lin @ np.array([0.2126, 0.7152, 0.0722])


W = 1024
cloud_raw = grid(SRC / "T_Earth_Clouds.png", W, "L")      # imported with sRGB off: the material reads the raw value
ground = srgb_lum(grid(SRC / "universe" / "T_earth.png", W, "RGB"))
night = srgb_lum(grid(SRC / "T_Earth_Night.png", W, "RGB"))
rows = np.cos((np.arange(W // 2) + 0.5) / (W // 2) * math.pi - math.pi / 2)[:, None] * np.ones((1, W))
area_mean = lambda x: float((x * rows).sum() / rows.sum())
At = E["cloud_thick_albedo"]


def disc_albedo(k):
    a = np.clip(k * cloud_raw / At, 0, 1)
    # ground seen through the gaps, lit through the cloud above it (diffuse transmission 1 - At of a thick deck), plus cloud
    return area_mean(ground * (1 - a) * (1 - a * At) + At * a)


lo, hi = 0.0, 5.0
for _ in range(60):
    mid = 0.5 * (lo + hi)
    lo, hi = (mid, hi) if disc_albedo(mid) < E["bond_albedo"] else (lo, mid)
k = 0.5 * (lo + hi)
alpha = np.clip(k * cloud_raw / At, 0, 1)
out["earth"] = {"cloud_k": round(k, 4), "cloud_cover_mean": round(area_mean(alpha), 4),
                "cloud_thick_frac": round(area_mean(alpha >= 1.0), 4), "disc_albedo": round(disc_albedo(k), 4),
                "ground_mean": round(area_mean(ground), 4)}

# Coarse maps for the exposure meter (2° cells, rows north → south, columns 180°W → 180°E, as the textures):
# day = disc reflectance (ground through the cloud gaps + cloud), night = city-light luminance seen through the clouds, cd/m².
city = np.maximum(night - E["night_floor"], 0) ** E["night_gamma"] * E["night_cd_m2"] * (1 - alpha)
day = ground * (1 - alpha) + At * alpha
cell = lambda x: np.asarray(Image.fromarray(x.astype(np.float32)).resize((180, 90), Image.BOX), dtype=np.float64)
# The meter keys night views on the brightest lights, so each cell keeps its brightest texel (full-resolution maps).
full_cloud = np.asarray(Image.open(SRC / "T_Earth_Clouds.png").convert("L"), dtype=np.float32) / 255.0
full_night = np.asarray(Image.open(SRC / "T_Earth_Night.png").convert("RGB"), dtype=np.float32) / 255.0
full_night = np.where(full_night <= 0.04045, full_night / 12.92, ((full_night + 0.055) / 1.055) ** 2.4) @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
full_city = np.maximum(full_night - E["night_floor"], 0) ** E["night_gamma"] * E["night_cd_m2"] * (1 - np.clip(k * full_cloud / At, 0, 1))
H, Wf = full_city.shape
rmax = np.maximum.reduceat(full_city, (np.arange(90) * H) // 90, axis=0)
cmax = np.maximum.reduceat(rmax, (np.arange(180) * Wf) // 180, axis=1)
(DATA / "earth_grid.json").write_text(json.dumps({
    "_doc": "photometry.py: 180x90 cells of 2 deg, rows from 90N, columns from 180W. day: mean reflectance (Lambert albedo) of ground + clouds; night: mean city-light luminance through clouds, cd/m2 (before the twilight fade); night_max: the brightest texel of the 8k map in the cell, cd/m2.",
    "day": [round(float(v), 4) for v in cell(day).ravel()],
    "night": [float(f"{v:.3g}") for v in cell(city).ravel()],
    "night_max": [float(f"{v:.3g}") for v in cmax.ravel()]}, separators=(",", ":")))
(SRC / "universe" / "photometry.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out))
