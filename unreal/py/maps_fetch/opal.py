"""Giant planets from Hubble OPAL global maps (Simon, Wong et al.; HLSP DOI 10.17909/T9G593; CC BY 4.0).

For each planet: three FITS maps (R, G, B filters) -> calibrated I/F via the README scale factors
(Minnaert limb-darkening correction already applied by OPAL) -> linear RGB reflectance -> one global exposure
factor (no per-channel stretch, no white balance beyond I/F, i.e. sunlight-normalised) -> sRGB-encoded 8-bit.

Geometry (from each cycle README):
  Jupiter/Saturn/Neptune: left edge = 0 (=360) deg W, W longitude decreasing to the right -> east increasing
      to the right, left edge = 0 E.  -> roll so left edge = -180 E.
  Uranus (cycle 34): right edge = 0 deg E, E longitude increasing to the LEFT -> mirror horizontally, then
      left edge = 0 E.
  Latitude: planetographic in the source -> resampled to planetocentric rows (tan(gc) = (b/a)^2 tan(gd)).
  FITS row 0 = NORTH, same row order as the OPAL TIF (checked: Great Red Spot at -22 deg in Jupiter's map;
  an earlier flip put it in the north).
Pixels with no data (0 or NaN) -> coverage mask; filled with the zonal (latitude-row) mean where the row has
data, interpolated between rows across interior gaps, else (polar caps) the mean of the 3 deg next to the
coverage edge (no invented longitude structure).  The data are faded into the fill over `feather` deg inside
the coverage edge (no hard jagged step).  Uranus/Neptune: the filters were exposed minutes apart, so small
bright clouds near the limb come out as green/purple fringes (channel misregistration); for them the colour
ratio (RGB / luminance) is smoothed over `chroma` deg while luminance stays per pixel.
"""
import sys, json
sys.path.insert(0, "c:/space_web/unreal/source/maps_dl/_scripts")
from common import *

ROOT = "c:/space_web/unreal/source/maps_dl/"


def read_fits(path):
    raw = open(path, "rb").read()
    hdr = {}
    off = 0
    while True:
        blk = raw[off:off + 2880]; off += 2880
        done = False
        for i in range(0, 2880, 80):
            card = blk[i:i + 80].decode("ascii", "replace")
            if card.startswith("END"):
                done = True; break
            if "=" in card[:10]:
                k = card[:8].strip(); v = card[10:].split("/")[0].strip().strip("'").strip()
                hdr[k] = v
        if done: break
    n1, n2, bp = int(hdr["NAXIS1"]), int(hdr["NAXIS2"]), int(hdr["BITPIX"])
    assert bp == -32
    a = np.frombuffer(raw[off:off + n1 * n2 * 4], dtype=">f4").reshape(n2, n1).astype(np.float32)
    return a, hdr


P = {
    "jupiter": dict(dir="jupiter", stem="hlsp_opal_hst_wfc3-uvis_jupiter-2025a_{}_v1_globalmap.fits",
                    filt=("f631n", "f502n", "f467m"), scale=(0.00383, 0.00386, 0.00376), a=71492.0, b=66854.0, g_interp=(631, 502),
                    mirror=False, out=4096, date="2025-12-11"),
    "saturn": dict(dir="saturn", stem="hlsp_opal_hst_wfc3-uvis_saturn-2026a_{}_v1_globalmap.fits",
                   filt=("f631n", "f502n", "f467m"), scale=(0.00378, 0.00278, 0.00496), a=60268.0, b=54364.0, g_interp=(631, 502),
                   mirror=False, out=2048, date="2026-09-14", erode=5.0),
    "uranus": dict(dir="uranus", stem="hlsp_opal_hst_wfc3-uvis_uranus-2026a_{}_v1_globalmap.fits",
                   filt=("f657n", "f547m", "f467m"), scale=(0.00437, 0.00280, 0.00315), a=25559.0, b=24973.0,
                   mirror=True, out=1024, date="2026-10-19", erode=10.0, feather=4.0, chroma=4.0),
    "neptune": dict(dir="neptune", stem="hlsp_opal_hst_wfc3-uvis_neptune-2026a_{}_v1_globalmap.fits",
                    filt=("f657n", "f547m", "f467m"), scale=(0.00413, 0.00257, 0.00495), a=24764.0, b=24341.0,
                    mirror=False, out=1024, date="2026-08-31", erode=10.0, feather=4.0, chroma=4.0),
}


def srgb_encode(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def blur_wrap(a, r):
    """Separable Gaussian blur (sigma r px) that wraps in longitude and clamps (edge-pads) in latitude."""
    p = int(3 * r) + 1
    k = np.exp(-0.5 * (np.arange(-p, p + 1) / r) ** 2); k /= k.sum()
    x = np.concatenate([a[:, -p:], a, a[:, :p]], 1).astype(np.float64)
    x = np.pad(x, ((p, p), (0, 0)), mode="edge")
    from numpy.lib.stride_tricks import sliding_window_view as sw
    x = (sw(x, 2 * p + 1, axis=1) @ k)                  # along longitude
    x = (sw(x, 2 * p + 1, axis=0) @ k)                  # along latitude
    return x.astype(np.float32)


def run(body, flip_rows=False, erode_deg=3.0):
    c = P[body]
    chans = []
    for f, s in zip(c["filt"], c["scale"]):
        a, h = read_fits(ROOT + c["dir"] + "/" + c["stem"].format(f))
        a = np.where(np.isfinite(a), a, 0) * s          # I/F
        chans.append(a)
    rgb = np.stack(chans, -1)
    if flip_rows:
        rgb = rgb[::-1]
    if c.get("g_interp"):                                # reflectance at ~550 nm interpolated in wavelength
        lr, lg = c["g_interp"]                           # between the green (502 nm) and red (631 nm) filters
        wgt = (550.0 - lg) / (lr - lg)
        rgb[..., 1] = (1 - wgt) * rgb[..., 1] + wgt * rgb[..., 0]
    if c["mirror"]:
        rgb = rgb[:, ::-1]
    valid = np.all(rgb > 1e-5, axis=-1)
    H0, W0 = valid.shape
    # drop the limb-most data (Minnaert blow-up / colour fringes): erode the mask by erode_deg
    from PIL import ImageFilter
    erode_deg = c.get("erode", erode_deg)
    n = int(round(erode_deg * W0 / 360.0)) * 2 + 1
    if n > 1:
        valid = np.asarray(Image.fromarray(valid.astype(np.uint8) * 255).filter(ImageFilter.MinFilter(n))) > 127
    for m in c.get("mask_lat", []):                     # e.g. Saturn ring band (planetographic deg)
        latg = 90 - (np.arange(H0) + 0.5) * 180.0 / H0
        valid[(latg <= m[0]) & (latg >= m[1])] = False
    # planetographic -> planetocentric rows (source rows span +90..-90 planetographic, pixel centred)
    W, H = c["out"], c["out"] // 2
    lat_c = 90 - (np.arange(H) + 0.5) * 180.0 / H
    k = (c["a"] / c["b"]) ** 2
    lat_g = np.degrees(np.arctan(np.tan(np.radians(lat_c)) * k))
    src_row = (90 - lat_g) / 180.0 * H0 - 0.5
    # first resample longitude (area) at source rows, then interpolate rows linearly
    tmp, cov = area_resize(rgb, W, H0, valid)
    r0 = np.clip(np.floor(src_row).astype(int), 0, H0 - 1); r1 = np.clip(r0 + 1, 0, H0 - 1)
    t = np.clip(src_row - r0, 0, 1)[:, None]
    out = tmp[r0] * (1 - t[..., None]) + tmp[r1] * t[..., None]
    cv = cov[r0] * (1 - t) + cov[r1] * t
    out = roll_lon(out, 0.0); cv = roll_lon(cv, 0.0)
    real = coverage_fraction(np.clip(cv, 0, 1))
    # feathered weight: the data fade in over `feather` deg inside the coverage edge (limb rows get ~0 weight)
    cc = np.clip(cv, 0, 1)
    fe = c.get("feather", 2.0)
    if fe > 0:
        r = fe * W / 360.0
        b = blur_wrap(cc, r)
        cc = cc * np.clip((b - 0.5) * 2.0, 0, 1)
    # fill: weighted zonal mean per row where the row has >=20 % (weighted) coverage
    rowcov = cc.mean(1)
    zonal = np.zeros((H, 3), np.float32)
    ok = rowcov >= 0.2
    for j in range(H):
        if ok[j]:
            zonal[j] = (out[j] * cc[j][:, None]).sum(0) / cc[j].sum()
    idx = np.where(ok)[0]
    cap = max(1, int(round(3.0 * H / 180.0)))           # 3 deg of rows used for polar caps
    for j in range(H):
        if ok[j]:
            continue
        lo = idx[idx < j]; hi = idx[idx > j]
        if len(lo) and len(hi):                          # interior gap (e.g. Saturn ring band): interpolate
            j0, j1 = lo.max(), hi.min(); t_ = (j - j0) / (j1 - j0)
            zonal[j] = zonal[j0] * (1 - t_) + zonal[j1] * t_
        else:                                            # polar cap: mean of the 3 deg next to the coverage edge
            band = hi[:cap] if len(hi) else lo[-cap:]
            zonal[j] = zonal[band].mean(0)
    cc = cc[..., None]
    filled = out * cc + zonal[:, None, :] * (1 - cc)
    if c.get("chroma"):                                  # smooth colour ratio, keep per-pixel luminance
        lumw = np.array([0.2126, 0.7152, 0.0722], np.float32)
        lum = filled @ lumw
        ratio = filled / np.maximum(lum, 1e-6)[..., None]
        r = c["chroma"] * W / 360.0
        ratio = np.stack([blur_wrap(ratio[..., k], r) for k in range(3)], -1)
        ratio /= np.maximum(ratio @ lumw, 1e-6)[..., None]
        filled = ratio * lum[..., None]
    # one global exposure: 99.8th percentile of the brightest channel -> 1.0 (linear)
    expo = float(np.percentile(filled.max(-1), 99.8))
    lin = filled / expo
    out8 = (srgb_encode(lin) * 255 + 0.5).astype(np.uint8)
    save_png(out8, ROOT + body + "/T_" + body + ".png")
    preview(out8, ROOT + "_preview/" + body + "_out.jpg", 1024)
    info = dict(body=body, in_shape=[H0, W0], out=[W, H], coverage_real=round(real, 4),
                white_IF=round(expo, 4), mean_IF=[round(float(x), 4) for x in filled[cv > 0.5].mean(0)],
                lat_rows_with_data=[round(float(lat_c[ok].max()), 1), round(float(lat_c[ok].min()), 1)])
    print(json.dumps(info))
    return info


if __name__ == "__main__":
    for b in sys.argv[1:]:
        run(b)
