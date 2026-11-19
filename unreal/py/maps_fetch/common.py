"""Shared helpers for converting global planetary mosaics to the app's map convention.

App convention (every delivered T_<id>.png):
  equirectangular, planetocentric latitude, EAST-positive longitude,
  left edge = -180 (180 W), centre = 0 (prime meridian), right edge = +180, top = +90.

Pixel-centre convention used here: column i of a W-wide output covers
  lon in [-180 + 360*i/W, -180 + 360*(i+1)/W), row j covers lat in [90 - 180*j/H, 90 - 180*(j+1)/H).
"""
import json, math, os, sys
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None


def read_tif(path, page=0):
    import tifffile
    with tifffile.TiffFile(path) as t:
        return t.pages[page].asarray()


def area_resize(a, w, h, mask=None):
    """Area-average resample a 2-D (or HxWxC) float array to (h, w) with PIL BOX (true area weighting).
    If mask (bool, True=valid) is given, invalid pixels are excluded (normalised convolution).
    Returns (out, coverage) where coverage is the valid fraction of each output pixel (or None)."""
    def rs(x):
        im = Image.fromarray(np.ascontiguousarray(x, dtype=np.float32), mode="F")
        return np.asarray(im.resize((w, h), Image.BOX), dtype=np.float32)
    if a.ndim == 3:
        chans = [area_resize(a[..., c], w, h, mask) for c in range(a.shape[2])]
        return np.stack([c[0] for c in chans], -1), chans[0][1]
    if mask is None:
        return rs(a), None
    m = mask.astype(np.float32)
    num = rs(np.where(mask, a, 0).astype(np.float32))
    den = rs(m)
    out = np.where(den > 1e-6, num / np.maximum(den, 1e-6), 0)
    return out.astype(np.float32), den


def lanczos_resize(a, w, h):
    """Up-sampling (<=2x) with Lanczos, float, per channel."""
    if a.ndim == 3:
        return np.stack([lanczos_resize(a[..., c], w, h) for c in range(a.shape[2])], -1)
    im = Image.fromarray(np.ascontiguousarray(a, dtype=np.float32), mode="F")
    return np.asarray(im.resize((w, h), Image.LANCZOS), dtype=np.float32)


def roll_lon(a, west_edge_lon_east):
    """Roll columns so that the left edge is -180 E. `west_edge_lon_east` is the EAST longitude of the
    left edge of the input (e.g. 0 for a 0..360E map, -180 for an already-correct map, 180 for a map whose
    left edge is 180E).  Input must already have east longitude increasing to the right."""
    W = a.shape[1]
    shift_deg = (west_edge_lon_east - (-180.0)) % 360.0   # how far east the input's left edge sits
    shift_px = shift_deg / 360.0 * W
    if abs(shift_px - round(shift_px)) > 1e-6:
        raise ValueError(f"non-integer roll {shift_px}")
    return np.roll(a, int(round(shift_px)), axis=1)


def cos_lat_weights(h):
    lat = 90 - (np.arange(h) + 0.5) * 180.0 / h
    return np.cos(np.radians(lat))


def coverage_fraction(valid):
    """Area-weighted fraction (sphere) of valid pixels; valid is HxW bool or float in [0,1]."""
    wts = cos_lat_weights(valid.shape[0])
    v = valid.astype(np.float64).mean(axis=1)
    return float((v * wts).sum() / wts.sum())


def to_u8(a, lo=0.0, hi=255.0):
    return np.clip(np.round((a - lo) / (hi - lo) * 255.0), 0, 255).astype(np.uint8)


def save_png(a, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if a.dtype != np.uint8 and a.dtype != np.uint16:
        raise ValueError("convert first")
    mode = None
    if a.ndim == 2:
        mode = "L" if a.dtype == np.uint8 else "I;16"
    Image.fromarray(a, mode=mode) if mode else Image.fromarray(a)
    (Image.fromarray(a, mode=mode) if mode else Image.fromarray(a)).save(path, optimize=False, compress_level=6)


def lonlat_to_px(lon_e, lat, W, H):
    """Pixel (x, y) in the app convention for an east longitude (any range) and latitude."""
    lon = ((lon_e + 180.0) % 360.0) - 180.0
    return (lon + 180.0) / 360.0 * W, (90.0 - lat) / 180.0 * H


def preview(a, path, w=1024):
    """Write a small JPEG preview with a 30-degree graticule and the prime meridian marked."""
    a = np.asarray(a)
    h = w // 2
    if a.dtype != np.uint8:
        a = to_u8(a, float(np.nanmin(a)), float(np.nanmax(a)))
    im = Image.fromarray(a).resize((w, h), Image.BOX).convert("RGB")
    px = im.load()
    for k in range(0, 13):
        x = min(int(k * w / 12), w - 1)
        for y in range(0, h, 3):
            px[x, y] = (255, 0, 0) if k == 6 else (0, 160, 255)
    for k in range(0, 7):
        y = min(int(k * h / 6), h - 1)
        for x in range(0, w, 3):
            px[x, y] = (0, 160, 255)
    im.save(path, quality=88)


def mark(a, pts, path, w=2048, box=None):
    """Preview with expected feature positions circled (pts: list of (lon_e, lat, label))."""
    from PIL import ImageDraw
    a = np.asarray(a)
    if a.dtype != np.uint8:
        a = to_u8(a, float(np.nanmin(a)), float(np.nanmax(a)))
    H, W = a.shape[:2]
    h = w // 2
    im = Image.fromarray(a).resize((w, h), Image.BOX).convert("RGB")
    d = ImageDraw.Draw(im)
    for lon, lat, lab in pts:
        x, y = lonlat_to_px(lon, lat, w, h)
        r = 10
        d.ellipse([x - r, y - r, x + r, y + r], outline=(255, 40, 40), width=2)
        d.text((x + r + 2, y - 6), lab, fill=(255, 255, 0))
    if box:
        im = im.crop(box)
    im.save(path, quality=90)


def update_manifest(body, entry, manifest="c:/space_web/unreal/tests/maps_manifest.json"):
    try:
        with open(manifest, encoding="utf-8") as f:
            m = json.load(f)
    except FileNotFoundError:
        m = {"convention": "equirectangular, planetocentric latitude, east-positive longitude, left edge -180, centre 0, right edge +180, top +90N; 8-bit PNG unless noted",
             "bodies": {}}
    m["bodies"][body] = entry
    with open(manifest, "w", encoding="utf-8") as f:
        json.dump(m, f, indent=1, ensure_ascii=False)


def clean_edges(a, depth=8, tol=20.0):
    """Replace defective border lines (first/last `depth` rows and columns whose mean differs from the line
    `depth` pixels inside by more than `tol` DN) with the nearest good interior line.  Used for mosaics that
    carry 1-3 px black/dark frame lines (e.g. the PIA184xx Schenk maps)."""
    a = a.copy()
    for axis in (0, 1):
        m = a.mean(axis=1 - axis) if a.ndim == 2 else a.mean(axis=(1 - axis, 2))
        n = m.shape[0]
        ref0, ref1 = m[depth], m[n - 1 - depth]
        bad0 = [i for i in range(depth) if abs(m[i] - ref0) > tol]
        bad1 = [n - 1 - i for i in range(depth) if abs(m[n - 1 - i] - ref1) > tol]
        if bad0:
            g = max(bad0) + 1
            for i in bad0:
                if axis == 0: a[i] = a[g]
                else: a[:, i] = a[:, g]
        if bad1:
            g = min(bad1) - 1
            for i in bad1:
                if axis == 0: a[i] = a[g]
                else: a[:, i] = a[:, g]
    return a


def fix_seam(out, x0, half=96, vsmooth=33):
    """Cross-fade a brightness step at column x0 (where a source map's two edges meet after rolling):
    per-row step = mean of 4 columns right minus 4 columns left (vertically smoothed); half of it is
    removed on each side with a linear ramp over `half` columns.  Only removes the step, no detail added."""
    W = out.shape[1]
    idx = lambda k: (x0 + k) % W
    R = out[:, [idx(k) for k in range(0, 4)]].mean(1)
    L = out[:, [idx(k) for k in range(-4, 0)]].mean(1)
    d = R - L
    if vsmooth > 1:
        k = np.ones(vsmooth) / vsmooth
        d = np.convolve(np.pad(d, vsmooth // 2, mode="edge"), k, mode="valid")
    out = out.copy()
    for j in range(half):
        w = 1.0 - j / half
        out[:, idx(j)] -= d * 0.5 * w
        out[:, idx(-1 - j)] += d * 0.5 * w
    return out
