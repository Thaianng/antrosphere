"""Shared helpers for the deep-sky object (DSO) layer: downloads, TAN WCS, star catalogues, photometry,
image filters (numpy only), colour science and 16-bit PNG output.

Conventions
- Cutouts are TAN projections, north up, east LEFT (CD1_1 < 0). Arrays are stored with row 0 = SOUTH (FITS order);
  images written to PNG are flipped so the first PNG row is NORTH.
- Fluxes are kept in nanomaggies (AB: m = 22.5 - 2.5 log10 f) per output pixel after calibration.
"""
import json, math, os, sys, time, urllib.parse, urllib.request, zlib, struct
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DL = os.path.dirname(HERE)                         # source/dso_dl
sys.path.insert(0, HERE)
from fitsio_min import read_fits                   # noqa: E402
import votab                                       # noqa: E402

UA = {"User-Agent": "dso-prep/1.0 (research script)"}


# ---------------------------------------------------------------- downloads
def http_get(url, path, timeout=600, tries=3):
    last = None
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            data = urllib.request.urlopen(req, timeout=timeout).read()
            if data[:6] != b"SIMPLE" and path.endswith(".fits"):
                raise RuntimeError("not FITS: " + data[:200].decode("latin1", "replace"))
            with open(path, "wb") as f:
                f.write(data)
            return path
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(3 + 5 * k)
    raise RuntimeError(f"download failed {url}: {last}")


def legacy_cutout(path, layer, ra, dec, pixscale, w, h, bands=None, force=False):
    """Legacy Surveys viewer FITS cutout (TAN, north up). pixscale in arcsec/pixel, w,h <= 3000."""
    if os.path.exists(path) and not force:
        return path
    q = {"ra": f"{ra:.6f}", "dec": f"{dec:.6f}", "layer": layer, "pixscale": f"{pixscale:.4f}",
         "width": int(w), "height": int(h)}
    if bands:
        q["bands"] = bands
    return http_get("https://www.legacysurvey.org/viewer/fits-cutout?" + urllib.parse.urlencode(q), path)


def skyview(path, survey, ra, dec, size_deg_w, size_deg_h, npx_w, npx_h, force=False):
    if os.path.exists(path) and not force:
        return path
    q = {"Survey": survey, "position": f"{ra:.6f},{dec:.6f}", "Pixels": f"{npx_w},{npx_h}",
         "Size": f"{size_deg_w:.5f},{size_deg_h:.5f}", "Projection": "Tan", "Coordinates": "J2000",
         "Sampler": "Clip", "Return": "FITS"}
    return http_get("https://skyview.gsfc.nasa.gov/current/cgi/runquery.pl?" + urllib.parse.urlencode(q), path)


def load_cube(path):
    h, a = read_fits(path)[0]
    a = np.nan_to_num(a)
    if a.ndim == 2:
        a = a[None]
    return h, a


# ---------------------------------------------------------------- TAN WCS
class Tan:
    def __init__(self, h):
        self.crval = np.radians([h["CRVAL1"], h["CRVAL2"]])
        self.crpix = np.array([h["CRPIX1"], h["CRPIX2"]], float)
        if "CD1_1" in h:
            self.cd = np.array([[h["CD1_1"], h.get("CD1_2", 0.0)], [h.get("CD2_1", 0.0), h["CD2_2"]]])
        else:
            c1, c2 = h["CDELT1"], h["CDELT2"]
            rot = math.radians(h.get("CROTA2", 0.0))
            self.cd = np.array([[c1 * math.cos(rot), -c2 * math.sin(rot)], [c1 * math.sin(rot), c2 * math.cos(rot)]])
        self.icd = np.linalg.inv(self.cd)
        self.nx, self.ny = h["NAXIS1"], h["NAXIS2"]

    @property
    def scale_deg(self):
        return math.sqrt(abs(np.linalg.det(self.cd)))

    def world2pix(self, ra, dec):
        """-> 0-based (x, y) with y = FITS row index (0 = bottom)."""
        ra, dec = np.radians(ra), np.radians(dec)
        a0, d0 = self.crval
        cosc = np.sin(d0) * np.sin(dec) + np.cos(d0) * np.cos(dec) * np.cos(ra - a0)
        xi = np.cos(dec) * np.sin(ra - a0) / cosc
        eta = (np.cos(d0) * np.sin(dec) - np.sin(d0) * np.cos(dec) * np.cos(ra - a0)) / cosc
        # intermediate world coords in degrees: (-xi?) FITS: x_iwc = -xi for RA increasing to the left handled by CD
        iw = np.degrees(np.array([xi, eta]))
        # FITS TAN: native (x,y) = (phi,theta) projected; for standard orientation iwc1 = xi (east positive) with CD1_1<0
        p = self.icd @ iw.reshape(2, -1)
        x = p[0] + self.crpix[0] - 1
        y = p[1] + self.crpix[1] - 1
        return x.reshape(np.shape(ra)), y.reshape(np.shape(ra))

    def pix2world(self, x, y):
        x = np.asarray(x, float); y = np.asarray(y, float)
        iw = self.cd @ np.array([x.ravel() + 1 - self.crpix[0], y.ravel() + 1 - self.crpix[1]])
        xi, eta = np.radians(iw)
        a0, d0 = self.crval
        rho = np.hypot(xi, eta)
        c = np.arctan(rho)
        with np.errstate(invalid="ignore", divide="ignore"):
            dec = np.arcsin(np.cos(c) * np.sin(d0) + np.where(rho > 0, eta * np.sin(c) * np.cos(d0) / rho, 0))
            ra = a0 + np.arctan2(xi * np.sin(c), rho * np.cos(d0) * np.cos(c) - eta * np.sin(d0) * np.sin(c))
        return np.degrees(ra).reshape(x.shape) % 360, np.degrees(dec).reshape(x.shape)


def tan_project(ra, dec, ra0, dec0):
    """Standard coordinates (xi east, eta north) in degrees."""
    ra, dec, ra0, dec0 = map(np.radians, (ra, dec, ra0, dec0))
    cosc = np.sin(dec0) * np.sin(dec) + np.cos(dec0) * np.cos(dec) * np.cos(ra - ra0)
    xi = np.cos(dec) * np.sin(ra - ra0) / cosc
    eta = (np.cos(dec0) * np.sin(dec) - np.sin(dec0) * np.cos(dec) * np.cos(ra - ra0)) / cosc
    return np.degrees(xi), np.degrees(eta)


def tan_deproject(xi, eta, ra0, dec0):
    xi, eta = np.radians(xi), np.radians(eta)
    a0, d0 = math.radians(ra0), math.radians(dec0)
    rho = np.hypot(xi, eta); c = np.arctan(rho)
    with np.errstate(invalid="ignore", divide="ignore"):
        dec = np.arcsin(np.cos(c) * np.sin(d0) + np.where(rho > 0, eta * np.sin(c) * np.cos(d0) / np.maximum(rho, 1e-30), 0))
        ra = a0 + np.arctan2(xi * np.sin(c), rho * np.cos(d0) * np.cos(c) - eta * np.sin(d0) * np.sin(c))
    return np.degrees(ra) % 360, np.degrees(dec)


# ---------------------------------------------------------------- star catalogues (Gaia DR3, ESA archive)
def gaia_field(cache, ra, dec, radius_deg, gmax=19.0, force=False):
    if os.path.exists(cache) and not force:
        return json.load(open(cache))
    q = ("SELECT source_id, ra, dec, phot_g_mean_mag AS g, bp_rp, parallax, parallax_over_error AS plx_snr, "
         "pmra, pmdec, pmra_error, pmdec_error, ruwe FROM gaiadr3.gaia_source "
         f"WHERE CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS', {ra:.6f}, {dec:.6f}, {radius_deg:.5f})) = 1 "
         f"AND phot_g_mean_mag < {gmax}")
    try:
        rows = votab.query(votab.GAIA, q, timeout=900)
    except Exception as e:  # noqa: BLE001  (sync TAP times out on dense fields: retry brighter)
        if gmax <= 11.0:
            raise
        return gaia_field(cache, ra, dec, radius_deg, gmax - 2.0, force)
    out = [{k: (None if (isinstance(v, float) and v != v) else v) for k, v in r.items()} for r in rows]
    json.dump(out, open(cache, "w"))
    json.dump({"gmax": gmax, "n": len(out)}, open(cache + ".meta", "w"))
    return out


def gaia_gspc(cache, ra, dec, radius_deg, gmin=12.5, gmax=17.0, force=False):
    """Gaia DR3 synthetic photometry (GSPC) of unflagged stars: SDSS ugriz and Johnson BV, for flux calibration."""
    if os.path.exists(cache) and not force:
        return json.load(open(cache))
    q = ("SELECT g.source_id, g.ra, g.dec, g.phot_g_mean_mag AS gg, s.g_sdss_mag, s.r_sdss_mag, s.i_sdss_mag, "
         "s.z_sdss_mag, s.v_jkc_mag, s.b_jkc_mag, s.g_sdss_flag, s.r_sdss_flag, s.i_sdss_flag, s.z_sdss_flag "
         "FROM gaiadr3.gaia_source AS g JOIN gaiadr3.synthetic_photometry_gspc AS s ON g.source_id = s.source_id "
         f"WHERE CONTAINS(POINT('ICRS', g.ra, g.dec), CIRCLE('ICRS', {ra:.6f}, {dec:.6f}, {radius_deg:.5f})) = 1 "
         f"AND g.phot_g_mean_mag BETWEEN {gmin} AND {gmax} AND g.ruwe < 1.4")
    rows = votab.query(votab.GAIA, q, timeout=900)
    out = [{k: (None if (isinstance(v, float) and v != v) else v) for k, v in r.items()} for r in rows]
    json.dump(out, open(cache, "w"))
    return out


# ---------------------------------------------------------------- image filters (numpy only)
def box_mean(a, r, axis):
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode="reflect" if a.shape[axis] > r + 1 else "edge"), axis=axis, dtype=np.float64)
    n = a.shape[axis]
    hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
    lo = np.take(c, np.arange(0, n), axis=axis)
    return (hi - lo) / (2 * r + 1)


def blur(a, sigma):
    """Gaussian blur (3 box passes)."""
    if sigma < 0.5:
        return a.astype(np.float64)
    r = max(1, int(round((math.sqrt(12 * sigma * sigma / 3 + 1) - 1) / 2)))
    x = a.astype(np.float64)
    for _ in range(3):
        x = box_mean(box_mean(x, r, 0), r, 1)
    return x


def norm_blur(a, w, sigma):
    """Normalised convolution: blur(a*w)/blur(w) (fills masked pixels with the local weighted mean)."""
    num = blur(a * w, sigma)
    den = blur(w.astype(np.float64), sigma)
    return np.where(den > 1e-6, num / np.maximum(den, 1e-12), 0.0), den


def block_reduce(a, k, fn=np.median):
    h, w = a.shape
    H, W = h // k, w // k
    v = a[:H * k, :W * k].reshape(H, k, W, k).transpose(0, 2, 1, 3).reshape(H, W, k * k)
    return fn(v, axis=2)


def median_filter(a, size, step=None):
    """Approximate large median filter: medians of blocks (size/3) then a 3x3-block median, upsampled bilinearly."""
    k = max(1, size // 3)
    h, w = a.shape
    ph, pw = (-h) % k, (-w) % k
    ap = np.pad(a, ((0, ph), (0, pw)), mode="reflect")
    b = block_reduce(ap, k, np.median)
    bp = np.pad(b, 1, mode="edge")
    from numpy.lib.stride_tricks import sliding_window_view
    m = np.median(sliding_window_view(bp, (3, 3)), axis=(2, 3))
    return upsample(m, k, h, w)


def upsample(m, k, h, w):
    H, W = m.shape
    ys = (np.arange(h) + 0.5) / k - 0.5
    xs = (np.arange(w) + 0.5) / k - 0.5
    y0 = np.clip(np.floor(ys).astype(int), 0, H - 1); y1 = np.clip(y0 + 1, 0, H - 1)
    x0 = np.clip(np.floor(xs).astype(int), 0, W - 1); x1 = np.clip(x0 + 1, 0, W - 1)
    fy = np.clip(ys - np.floor(ys), 0, 1)[:, None]; fx = np.clip(xs - np.floor(xs), 0, 1)[None, :]
    return (m[y0][:, x0] * (1 - fy) * (1 - fx) + m[y0][:, x1] * (1 - fy) * fx
            + m[y1][:, x0] * fy * (1 - fx) + m[y1][:, x1] * fy * fx)


def small_median(a, r):
    """Exact median filter of (2r+1)^2 window, chunked."""
    from numpy.lib.stride_tricks import sliding_window_view
    ap = np.pad(a, r, mode="reflect")
    out = np.empty_like(a, dtype=np.float64)
    step = max(1, 2_000_000 // (a.shape[1] * (2 * r + 1) ** 2))
    for y in range(0, a.shape[0], step):
        sl = ap[y:y + step + 2 * r]
        out[y:y + step] = np.median(sliding_window_view(sl, (2 * r + 1, 2 * r + 1)), axis=(2, 3))
    return out


def dilate(mask, r):
    m = mask.astype(np.float64)
    return box_mean(box_mean(m, r, 0), r, 1) > 1e-9


def mad_sigma(x):
    x = x[np.isfinite(x)]
    return 1.4826 * np.median(np.abs(x - np.median(x)))


def resize_flux(a, H, W):
    """Area-weighted resample of a 2-D map to (H, W) conserving total flux (box integration)."""
    h, w = a.shape
    def mat(n_in, n_out):
        M = np.zeros((n_out, n_in))
        e_in = np.arange(n_in + 1) / n_in
        e_out = np.arange(n_out + 1) / n_out
        for i in range(n_out):
            lo, hi = e_out[i], e_out[i + 1]
            j0, j1 = int(lo * n_in), min(n_in - 1, int(math.ceil(hi * n_in)) - 1)
            for j in range(j0, j1 + 1):
                ov = min(hi, e_in[j + 1]) - max(lo, e_in[j])
                if ov > 0:
                    M[i, j] = ov * n_in
        return M
    My, Mx = mat(h, H), mat(w, W)
    return (My @ a @ Mx.T) * (h / H) * (w / W)


# ---------------------------------------------------------------- output
def write_png16(path, rgb):
    """rgb: H x W x 3 float in [0,1], first row = top (north). Linear 16-bit PNG, no gamma chunk."""
    h, w, _ = rgb.shape
    q = np.round(np.clip(rgb, 0, 1) * 65535).astype(">u2").reshape(h, w * 3)
    raw = np.zeros((h, 1 + w * 6), dtype=np.uint8)
    raw[:, 1:] = q.view(np.uint8).reshape(h, w * 6)

    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 16, 2, 0, 0, 0))
                + chunk(b"IDAT", zlib.compress(raw.tobytes(), 9)) + chunk(b"IEND", b""))
    return q.reshape(h, w, 3).astype(np.float64)


def read_png16(path):
    """Minimal reader for 8/16-bit RGB(A)/grey non-interlaced PNG -> float array in raw units."""
    data = open(path, "rb").read()
    o = 8; idat = b""; ihdr = None
    while o < len(data):
        n = struct.unpack(">I", data[o:o + 4])[0]; t = data[o + 4:o + 8]; d = data[o + 8:o + 8 + n]
        if t == b"IHDR": ihdr = struct.unpack(">IIBBBBB", d)
        elif t == b"IDAT": idat += d
        o += 12 + n
    w, h, bd, ct = ihdr[:4]
    ch = {0: 1, 2: 3, 4: 2, 6: 4}[ct]
    bpp = ch * bd // 8
    raw = zlib.decompress(idat)
    stride = w * bpp
    out = np.zeros((h, stride), dtype=np.uint8)
    prev = np.zeros(stride, dtype=np.int32)
    pos = 0
    for y in range(h):
        ft = raw[pos]; line = np.frombuffer(raw[pos + 1:pos + 1 + stride], dtype=np.uint8).astype(np.int32); pos += 1 + stride
        if ft == 0: cur = line
        elif ft == 2: cur = (line + prev) & 255
        else:
            cur = np.zeros(stride, dtype=np.int32)
            for i in range(stride):
                a = cur[i - bpp] if i >= bpp else 0
                b = prev[i]; c = prev[i - bpp] if i >= bpp else 0
                if ft == 1: p = a
                elif ft == 3: p = (a + b) // 2
                else:
                    pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                    p = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                cur[i] = (line[i] + p) & 255
        out[y] = cur; prev = cur
    if bd == 16:
        return out.view(">u2").reshape(h, w, ch).astype(np.float64)
    return out.reshape(h, w, ch).astype(np.float64)


def save_json(path, obj):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=1, ensure_ascii=False)
