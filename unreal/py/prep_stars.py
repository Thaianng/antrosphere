"""Run with system Python: the star catalog for the explorer → Antrosphere/Data/stars.bin (gitignored, ~3 MB),
the star-free Milky Way → source/T_Sky_Diffuse.png, and source/universe/stars_meta.json.

Catalog: HYG v4.1 (Hipparcos + Yale Bright Star + Gliese; astronexus, CC BY-SA 4.0): 119 626 stars, complete to about
V = 8, with distances (Hipparcos parallaxes), V magnitude and B−V. It is downloaded into source/stars_dl/.
Each star becomes 8 float32: x, y, z (parsecs, ecliptic J2000 from the Sun, epoch 2000 moved by its space velocity to
2026), V (as seen from the Sun), r, g, b (linear sRGB of a blackbody at the star's temperature, luminance 1), distance.
Temperature from B−V: Ballesteros 2012 (EPL 97, 34008), T = 4600 (1/(0.92 BV + 1.7) + 1/(0.92 BV + 0.62)).
A star's illuminance at the Sun: E = 2.54e-6 · 10^(−0.4 V) lux (V = 0 → 2.54 µlux; the Sun at −26.74 → 1.27e5 lux).

The Milky Way map (ESO panorama via Solar System Scope) has the bright stars baked in; drawn under the catalog they
would count twice. Point sources are masked against a smooth background and filled with it (see diffuse()); the
result is the sky's unresolved light: fainter stars, the Milky Way's diffuse glow. The build scales it so the whole sky keeps
the measured mean (photometry.json sky_mean_cd_m2) once the catalog's own light is taken out."""
import csv, json, math, struct, sys, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "source"
DL = SRC / "stars_dl"
URL = "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv"
EPOCH = 2026.0
OBL = math.radians(23.4392911)
LUX_V0 = 2.54e-6
Image.MAX_IMAGE_PIXELS = None


def cmf(lam):
    g = lambda x, mu, s1, s2: math.exp(-0.5 * ((x - mu) / (s1 if x < mu else s2)) ** 2)
    x = 1.056 * g(lam, 599.8, 37.9, 31.0) + 0.362 * g(lam, 442.0, 16.0, 26.7) - 0.065 * g(lam, 501.1, 20.4, 26.2)
    y = 0.821 * g(lam, 568.8, 46.9, 40.5) + 0.286 * g(lam, 530.9, 16.3, 31.1)
    z = 1.217 * g(lam, 437.0, 11.8, 36.0) + 0.681 * g(lam, 459.0, 26.0, 13.8)
    return x, y, z


def blackbody_rgb(T):
    """Linear sRGB of a blackbody, luminance 1 (CIE 1931 2°, Wyman–Sloan–Shirley fit; as photometry.py)."""
    h, c, k = 6.62607015e-34, 2.99792458e8, 1.380649e-23
    X = Y = Z = 0.0
    for lam in range(360, 831, 2):
        l = lam * 1e-9
        b = 1 / (l ** 5 * math.expm1(h * c / (l * k * T)))
        x, y, z = cmf(lam)
        X, Y, Z = X + b * x, Y + b * y, Z + b * z
    m = np.array([[3.2404542, -1.5371385, -0.4985314], [-0.9692660, 1.8760108, 0.0415560], [0.0556434, -0.2040259, 1.0572252]])
    rgb = np.maximum(m @ np.array([X / Y, 1.0, Z / Y]), 0)
    return rgb / (rgb @ np.array([0.2126, 0.7152, 0.0722]))


def mean_luminance(im):
    a = np.asarray(im, dtype=np.float64) / 255.0
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    y = lin @ np.array([0.2126, 0.7152, 0.0722])
    h = y.shape[0]
    w = np.cos((np.arange(h) + 0.5) / h * math.pi - math.pi / 2)[:, None]
    return float((y * w).sum() / (w.sum() * y.shape[1]))


def catalog():
    DL.mkdir(parents=True, exist_ok=True)
    f = DL / "hygdata_v41.csv"
    if not f.exists():
        urllib.request.urlretrieve(URL, f)
    temps = np.geomspace(1800, 50000, 400)
    table = np.array([blackbody_rgb(t) for t in temps])
    out, lux = [], 0.0
    with open(f, newline="", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["id"] == "0" or not r["mag"]:
                continue
            V = float(r["mag"])
            x, y, z = float(r["x"]), float(r["y"]), float(r["z"])
            vx, vy, vz = (float(r[k] or 0) for k in ("vx", "vy", "vz"))
            dt = EPOCH - 2000.0
            x, y, z = x + vx * dt, y + vy * dt, z + vz * dt
            ye, ze = y * math.cos(OBL) + z * math.sin(OBL), -y * math.sin(OBL) + z * math.cos(OBL)
            d = math.sqrt(x * x + ye * ye + ze * ze)
            if d <= 0:
                continue
            bv = float(r["ci"]) if r["ci"] else 0.65
            bv = min(max(bv, -0.4), 2.0)
            T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62))
            i = min(max(np.searchsorted(temps, T), 1), len(temps) - 1)
            t = (T - temps[i - 1]) / (temps[i] - temps[i - 1])
            rgb = table[i - 1] * (1 - t) + table[i] * t
            out.append((x, ye, ze, V, *rgb, d))
            lux += LUX_V0 * 10 ** (-0.4 * V)
    out.sort(key=lambda s: s[3])            # brightest first
    data = ROOT / "Antrosphere" / "Data" / "stars.bin"
    with open(data, "wb") as fh:
        fh.write(b"STAR" + struct.pack("<I", len(out)))
        fh.write(np.array(out, dtype=np.float32).tobytes())
    mags = np.array([s[3] for s in out])
    print(f"stars: {len(out)}  V<6: {(mags < 6).sum()}  V<8: {(mags < 8).sum()}  faintest {mags.max():.1f}")
    print(f"catalog light at the Sun: {lux:.3e} lux = V {-2.5 * math.log10(lux / LUX_V0):.2f}; "
          f"sky-mean equivalent {lux / (4 * math.pi):.3e} cd/m2")
    sirius = out[0]
    print("brightest:", [round(v, 3) for v in sirius])
    return len(out), lux


def write_png16(path, rgb):
    """Linear RGB in [0, 1] → 16-bit PNG (written directly: Pillow has no 16-bit RGB)."""
    import zlib
    h, w, _ = rgb.shape
    q = np.round(np.clip(rgb, 0, 1) * 65535).astype(">u2").reshape(h, w * 3)
    raw = np.zeros((h, 1 + w * 6), dtype=np.uint8)
    raw[:, 1:] = q.view(np.uint8).reshape(h, w * 6)
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 16, 2, 0, 0, 0))
                + chunk(b"IDAT", zlib.compress(raw.tobytes(), 6)) + chunk(b"IEND", b""))


EQ_TO_GAL = np.array([[-0.0548755604, -0.8734370902, -0.4838350155],
                      [0.4941094279, -0.4448296300, 0.7469822445],
                      [-0.8676661490, -0.1980763734, 0.4559837762]])


def dso_mask(w, h):
    """Map pixels inside the deep-sky objects' mask ellipses (Data/dso.json "mask": ra, dec, semi-axes a ≥ b and
    position angle east of north, degrees). The map is galactic equirectangular: u = 0.5 − l/360°, v = 0.5 + b/180°."""
    m = np.zeros((h, w), dtype=bool)
    f = ROOT / "Antrosphere" / "Data" / "dso.json"
    if not f.exists():
        return m
    for o in json.loads(f.read_text(encoding="utf-8"))["objects"].values():
        for e in o.get("mask", []):
            a0, d0 = math.radians(e["ra"]), math.radians(e["dec"])
            n0 = np.array([math.cos(d0) * math.cos(a0), math.cos(d0) * math.sin(a0), math.sin(d0)])
            east = np.array([-math.sin(a0), math.cos(a0), 0.0])
            north = np.cross(n0, east)
            g0 = EQ_TO_GAL @ n0
            l0, b0 = math.atan2(g0[1], g0[0]), math.asin(g0[2])
            r = math.radians(e["a"]) * 1.02
            rows = np.arange(max(0, int((0.5 + (b0 - r) / math.pi) * h) - 1), min(h, int((0.5 + (b0 + r) / math.pi) * h) + 2))
            span = math.pi if abs(b0) + r >= math.pi / 2 - 1e-3 else math.asin(min(1.0, math.sin(r) / math.cos(b0)))
            c0 = (0.5 - l0 / (2 * math.pi)) * w
            cols = np.arange(int(c0 - span / (2 * math.pi) * w) - 1, int(c0 + span / (2 * math.pi) * w) + 2) % w
            cols = np.unique(cols)
            bb = (rows[:, None] + 0.5) / h * math.pi - math.pi / 2
            ll = (0.5 - (cols[None, :] + 0.5) / w) * 2 * math.pi
            g = np.stack(np.broadcast_arrays(np.cos(bb) * np.cos(ll), np.cos(bb) * np.sin(ll), np.sin(bb)), axis=-1)
            p = g @ EQ_TO_GAL                    # galactic → equatorial (the matrix is orthogonal)
            z = p @ n0
            xi, eta = (p @ east) / np.maximum(z, 1e-9), (p @ north) / np.maximum(z, 1e-9)
            pa = math.radians(e.get("pa", 0.0))
            u, v = xi * math.sin(pa) + eta * math.cos(pa), xi * math.cos(pa) - eta * math.sin(pa)
            inside = (z > 0) & ((u / math.tan(math.radians(e["a"]))) ** 2 + (v / math.tan(math.radians(e.get("b", e["a"])))) ** 2 <= 1)
            m[np.ix_(rows, cols)] |= inside
    return m


def diffuse():
    """Star-free sky, linear, 16-bit → source/T_Sky_Diffuse.png.
    1. Stars: a smooth background (median of 4 × 4-pixel blocks over 5 × 5 blocks, about 50′, upsampled); every pixel
       brighter than 1.25 × that background + a small floor is a star (plus a 2-pixel halo) and takes the background.
    2. The source is an 8-bit lossy map: in the dark sky it holds only a few grey levels in compression blocks, which an
       astrophotography exposure turns into visible squares. Where the sky is dark (below ~10/255) it is replaced by a
       wide blur (σ ≈ 12 px = 30′); the bright Milky Way keeps its detail. No real structure is lost: the dark sky's
       diffuse light is smooth on these scales."""
    im = Image.open(SRC / "T_Sky_Stars.png").convert("RGB")
    mean_all = mean_luminance(im.resize((4096, 2048), Image.BOX))
    w, h = im.size
    bg = im.resize((w // 4, h // 4), Image.BOX).filter(ImageFilter.MedianFilter(5)).resize((w, h), Image.BICUBIC)
    a = np.asarray(im, dtype=np.float32)
    g = np.asarray(bg, dtype=np.float32)
    lw = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    star = (a @ lw) > (g @ lw) * 1.25 + 6.0
    star = np.asarray(Image.fromarray((star * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    filled = np.where(star[..., None], g, a) / 255.0
    lin = np.where(filled <= 0.04045, filled / 12.92, ((filled + 0.055) / 1.055) ** 2.4).astype(np.float32)

    def box(x, r, axis):
        # running mean of width 2r+1 (edge-padded), along one axis
        pad = [(0, 0)] * x.ndim
        pad[axis] = (r + 1, r)
        c = np.cumsum(np.pad(x, pad, mode="wrap" if axis == 1 else "edge"), axis=axis, dtype=np.float64)
        n = x.shape[axis]
        hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
        lo = np.take(c, np.arange(0, n), axis=axis)
        return ((hi - lo) / (2 * r + 1)).astype(np.float32)

    def blur(x, sigma):
        # three box passes ≈ a Gaussian of this sigma (longitude wraps around)
        r = max(1, int(round(math.sqrt(sigma * sigma * 4 + 1) - 1) // 2 + 1)) if sigma >= 1.5 else 1
        for _ in range(3):
            x = box(box(x, r, 0), r, 1)
        return x

    dso = dso_mask(w, h)
    if dso.any():
        # 3. The deep-sky objects drawn as their own calibrated images (Data/dso.json) are in the map too: their footprints
        #    are filled from the surrounding sky (normalised convolution, finest scale that reaches in), so their light is
        #    counted once.
        keep = (~dso).astype(np.float32)
        todo = dso.copy()
        for sigma in (4, 12, 36, 108):
            num, den = blur(lin * keep[..., None], sigma), blur(keep, sigma)
            ok = todo & (den > 0.2)
            lin[ok] = num[ok] / den[ok][:, None]
            todo &= ~ok
        print(f"deep-sky footprints filled: {dso.mean():.2%} of the map, {todo.sum()} pixels left unfilled")
    wide, fine = blur(lin, 12), blur(lin, 1.0)
    lum8 = ((np.clip(wide @ lw, 0, 1) ** (1 / 2.4)) * 1.055 - 0.055) * 255      # wide-blurred brightness, sRGB levels
    k = np.clip((lum8 - 5.0) / 8.0, 0, 1)[..., None]
    out = wide * (1 - k) + fine * k
    write_png16(SRC / "T_Sky_Diffuse.png", out)
    rows = np.cos((np.arange(h) + 0.5) / h * math.pi - math.pi / 2)[:, None]
    mean_d = float(((out @ lw) * rows).sum() / (rows.sum() * w))
    print(f"map mean (linear): with stars {mean_all:.5f}, star-free {mean_d:.5f} ({mean_d / mean_all:.0%}); "
          f"star pixels {star.mean():.1%}; detail kept on {(k > 0.5).mean():.1%} of the sky")
    return mean_all, mean_d


if __name__ == "__main__":
    n, lux = catalog()
    mean_all, mean_d = (None, None) if "--no-map" in sys.argv else diffuse()
    meta = {"count": n, "catalog_lux": lux, "map_mean": mean_all, "diffuse_map_mean": mean_d}
    old = SRC / "universe" / "stars_meta.json"
    if mean_d is None and old.exists():
        prev = json.loads(old.read_text())
        meta["map_mean"], meta["diffuse_map_mean"] = prev.get("map_mean"), prev.get("diffuse_map_mean")
    old.write_text(json.dumps(meta, indent=1))
