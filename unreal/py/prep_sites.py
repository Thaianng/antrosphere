"""Real terrain sites anywhere on Mercury from the USGS global DEM and the MDIS MD3 colour mosaic (both 64 px/deg,
665 m, equirectangular, left edge 180Â°W): Antrosphere/Data/terrain/<site>.bin + .json + source/universe/T_Site_<site>.png
(true albedo, grey) and T_Site_<site>_md3.png (MESSENGER enhanced colour), read by AUniverse::BuildTerrain.

Format "TRN2" (little-endian): f64 datum radius m, site lat, lon; i32 projection (1 = gnomonic about the site: x metres
east, y metres north on the tangent plane, a vertex at d = normalize(N + x/R E + y/R No)); i32 grids; per grid as TRN1:
i32 nx, ny; f64 x0, y0, dx, dy; i32 hole i0, j0, i1, j1; nxÂ·ny i16 heights in half metres (row-major).
The outer grid's heights fade to 0 (the datum, where the globe carries on) over its last 15 %, so the globe, with a hole
cut over the site's cap, meets it without a step. The drape covers the inner grid on the same tangent plane.
    python py/prep_sites.py [site ...]
Sources: USGS Astrogeology Mercury MESSENGER Global DEM 665 m v2 (Becker et al. 2016); MDIS MD3 colour basemap 64 ppd
(NASA/JHUAPL/CIW, USGS). Coordinates: Enterprise Rupes, USGS Gazetteer (36.54Â°S, 283.46Â°W); Caloris centre read off the
DEM (smooth floor inside the knobby ring)."""
import json, math, struct, sys
from pathlib import Path
import numpy as np
import tifffile
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DEM = ROOT / "source/mercury_dl/usgs_dem/Mercury_Messenger_USGS_DEM_Global_665m_v2.tif"
MD3 = ROOT / "source/maps_dl/mercury/Mercury_MESSENGER_MDIS_Basemap_MD3Color_Mosaic_Global_64ppd.tif"
GLOBE = ROOT / "source/maps_dl/mercury/T_mercury.png"    # the globe's linear grey (749 nm), 8192 Ã— 4096
R = 2439400.0
PPD = 64

# id: centre, inner (step m, half-width m), outer (step m, half-width m), drape px (inner square)
SITES = {
    "caloris":    dict(lat=31.5, lon=162.7, inner=(2000.0, 950e3), outer=(8000.0, 2400e3), drape=4096,
                       name="Caloris", kind_vi="Bá»“n Ä‘á»‹a va cháº¡m Â· Sao Thá»§y"),
    "enterprise": dict(lat=-36.54, lon=76.54, inner=(665.0, 330e3), outer=(4000.0, 1800e3), drape=4096,
                       name="Enterprise Rupes", kind_vi="VÃ¡ch Ä‘á»©t gÃ£y Â· Sao Thá»§y"),
    "warm90":     dict(lat=0.0, lon=90.0, inner=(665.0, 200e3), outer=(4000.0, 1500e3), drape=2048,
                       name="Kinh tuyáº¿n 90Â°Ä", kind_vi="XÃ­ch Ä‘áº¡o Â· Sao Thá»§y"),
    "warm270":    dict(lat=-1.65, lon=-90.0, inner=(665.0, 200e3), outer=(4000.0, 1500e3), drape=2048,
                       name="Kinh tuyáº¿n 90Â°T", kind_vi="XÃ­ch Ä‘áº¡o Â· Sao Thá»§y"),
}

dem = tifffile.memmap(DEM)          # int16, half metres, -32768 = none
H, W = dem.shape


def frame(lat, lon):
    la, lo = math.radians(lat), math.radians(lon)
    N = np.array([math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)])
    E = np.array([-math.sin(lo), math.cos(lo), 0.0])
    return N, E, np.cross(N, E)


def latlon(N, E, No, x, y):
    d = N[None, None] + (x[None, :, None] * E + y[:, None, None] * No) / R
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    return np.degrees(np.arcsin(np.clip(d[..., 2], -1, 1))), np.degrees(np.arctan2(d[..., 1], d[..., 0]))


def sample(arr, lat, lon, block=None):
    """Bilinear sample of an equirectangular global array (rows from 90Â°N, columns from 180Â°W), wrapping in longitude.
    block: read a box-filtered copy first (a coarse grid must not alias)."""
    a, ppd = arr, PPD
    if block and block > 1:
        hh, ww = (arr.shape[0] // block) * block, (arr.shape[1] // block) * block
        a = np.asarray(arr[:hh, :ww], dtype=np.float32).reshape(hh // block, block, ww // block, block, *arr.shape[2:]).mean((1, 3))
        ppd = PPD / block
    r = (90.0 - lat) * ppd - 0.5
    c = ((lon + 180.0) % 360.0) * ppd - 0.5
    r = np.clip(r, 0, a.shape[0] - 1.001)
    r0 = np.floor(r).astype(int); fr = r - r0
    c0 = np.floor(c).astype(int); fc = c - c0
    c0 %= a.shape[1]; c1 = (c0 + 1) % a.shape[1]
    if a.ndim == 3:
        fr, fc = fr[..., None], fc[..., None]
    g = lambda rr, cc: np.asarray(a[rr, cc], dtype=np.float32)
    return (g(r0, c0) * (1 - fc) + g(r0, c1) * fc) * (1 - fr) + (g(r0 + 1, c0) * (1 - fc) + g(r0 + 1, c1) * fc) * fr


def heights(lat, lon, block):
    h = sample(dem, lat, lon, block)
    return h * 0.5        # metres (no-data holes are absent from this product)


def q(h):
    return np.clip(np.round(h * 2), -32768, 32767).astype("<i2")


def encode(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def build(sid, s, md3, fit):
    N, E, No = frame(s["lat"], s["lon"])
    (si, hi), (so, ho) = s["inner"], s["outer"]
    ni = int(round(2 * hi / si)) + 1
    xi = -hi + np.arange(ni) * si
    lai, loi = latlon(N, E, No, xi, xi[::-1])          # rows go down: y from +hi to âˆ’hi
    inner = heights(lai, loi, max(1, int(si / 665.0 + 0.5)))
    no = int(round(2 * ho / so)) + 1
    xo = -ho + np.arange(no) * so
    lao, loo = latlon(N, E, No, xo, xo[::-1])
    outer = heights(lao, loo, max(1, int(so / 665.0 + 0.5)))
    # fade to the datum over the outer grid's last 15 % (the globe carries on there)
    rr = np.maximum(np.abs(xo)[None, :], np.abs(xo)[:, None]) / ho
    w = np.clip((1.0 - rr) / 0.15, 0, 1)
    outer *= w * w * (3 - 2 * w)
    # hole: outer cells inside the inner square; the inner square's edge blends into the outer surface (bilinear)
    i0 = int(math.ceil((-hi + ho) / so)); i1 = int(math.floor((hi + ho) / so))
    hole = (i0, i0, i1, i1)                            # symmetric: x and (flipped) y the same
    # the outer surface at inner vertices, blended in over the inner square's outermost 3 outer cells
    ui = (xi + ho) / so
    iu = np.clip(ui.astype(int), 0, no - 2); fu = ui - iu
    vj = (ho - xi[::-1]) / so
    jv = np.clip(vj.astype(int), 0, no - 2); fv = vj - jv
    coarse = ((outer[jv][:, iu] * (1 - fu) + outer[jv][:, iu + 1] * fu) * (1 - fv)[:, None]
              + (outer[jv + 1][:, iu] * (1 - fu) + outer[jv + 1][:, iu + 1] * fu) * fv[:, None])
    # the blend must finish inside the hole's edge: hole edge at outer cell i0 â†’ x = i0Â·so âˆ’ ho â‰¥ âˆ’hi
    edge = np.minimum(np.minimum(xi + hi, hi - xi)[None, :], np.minimum(xi + hi, hi - xi)[:, None])
    wb = np.clip(edge / (3 * so), 0, 1)
    wb = wb * wb * (3 - 2 * wb)
    inner = coarse + (inner - coarse) * wb
    centre = float(heights(np.array([[s["lat"]]]), np.array([[s["lon"]]]), 1)[0, 0])

    out = ROOT / "Antrosphere/Data/terrain"
    out.mkdir(parents=True, exist_ok=True)
    with open(out / f"{sid}.bin", "wb") as f:
        f.write(b"TRN2" + struct.pack("<3d", R, s["lat"], s["lon"]) + struct.pack("<ii", 1, 2))
        f.write(struct.pack("<2i4d4i", ni, ni, -hi, hi, si, -si, -1, -1, -1, -1))
        f.write(q(inner).tobytes())
        f.write(struct.pack("<2i4d4i", no, no, -ho, ho, so, -so, *hole))
        f.write(q(outer).tobytes())

    # drape over the inner square on the tangent plane: true grey (the globe's calibration) and MD3 enhanced colour
    nd = s["drape"]
    xd = -hi + (np.arange(nd) + 0.5) * (2 * hi / nd)
    lad, lod = latlon(N, E, No, xd, xd[::-1])
    block = max(1, int(2 * hi / nd / 665.0 + 0.5))
    col = sample(md3, lad, lod, block) / 255.0
    grey = np.clip(fit[0] * col[..., 1] + fit[1], 0, 1)
    src = ROOT / "source/universe"
    Image.fromarray((encode(grey) * 255 + 0.5).astype(np.uint8), "L").convert("RGB").save(src / f"T_Site_{sid}.png", compress_level=3)
    Image.fromarray((col * 255 + 0.5).astype(np.uint8), "RGB").save(src / f"T_Site_{sid}_md3.png", compress_level=3)

    # DEM normals at the drape's resolution, in the coarse mesh's tangent frame (x east, y north, z its normal): what the
    # mesh's 2 km facets cannot show (a 10 km crater is a few facets), shaded per pixel; the mesh still casts the shadows
    hd = heights(lad, lod, 1)
    step = 2 * hi / nd
    def nrm(h, st):
        gy, gx = np.gradient(h, st)          # rows go south: d/dy(north) = −gy
        n = np.stack([-gx, gy, np.ones_like(h)], -1)
        return n / np.linalg.norm(n, axis=-1, keepdims=True)
    k = max(1, int(round(si / step)))
    def box(h, k):
        if k <= 1:
            return h
        pd = np.pad(h, ((k // 2, k - k // 2), (k // 2, k - k // 2)), mode="edge")
        c = np.pad(pd.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
        n0, n1 = h.shape
        return (c[k:k + n0, k:k + n1] - c[:n0, k:k + n1] - c[k:k + n0, :n1] + c[:n0, :n1]) / (k * k)
    nf, nc = nrm(hd, step), nrm(box(hd, k), step)
    # rotate nf by the rotation taking nc to +z (Rodrigues)
    ax = np.stack([nc[..., 1], -nc[..., 0], np.zeros_like(nc[..., 0])], -1)   # nc × z
    sn = np.linalg.norm(ax, axis=-1, keepdims=True); c = nc[..., 2:3]
    u = np.where(sn > 1e-9, ax / np.maximum(sn, 1e-9), 0)
    ts = nf * c + np.cross(u, nf) * sn + u * (u * nf).sum(-1, keepdims=True) * (1 - c)
    rg = np.clip(ts[..., :2] * 0.5 + 0.5, 0, 1)
    Image.fromarray((np.dstack([rg, np.full(rg.shape[:2] + (1,), 1.0)]) * 255 + 0.5).astype(np.uint8), "RGB").save(src / f"T_SiteN_{sid}.png", compress_level=3)

    meta = {"_about": "py/prep_sites.py â† USGS Mercury DEM 665 m v2 + MDIS MD3 64 ppd", "site": sid, "projection": "gnomonic",
            "lat": s["lat"], "lon": s["lon"], "datum_m": R, "floor_centre_m": round(centre, 1),
            "inner": {"n": ni, "step_m": si, "half_m": hi}, "outer": {"n": no, "step_m": so, "half_m": ho},
            "drape": {"texture": f"T_Site_{sid}", "colour": f"T_Site_{sid}_md3", "half_m": hi, "px": nd},
            "cap_deg": round(math.degrees(math.atan(ho * 0.85 / R)), 3)}
    (out / f"{sid}.json").write_text(json.dumps(meta, indent=1), encoding="utf-8")
    print(f"{sid}: inner {ni}Â² at {si:g} m, outer {no}Â² at {so:g} m ({ni * ni + no * no:,} vertices); centre {centre:.0f} m, "
          f"heights {inner.min():.0f}â€¦{inner.max():.0f} m; drape {nd}Â² at {2 * hi / nd:.0f} m")


def main():
    want = sys.argv[1:] or list(SITES)
    md3 = tifffile.imread(MD3)
    # the drape's grey = the globe map's linear grey: fit it against the MD3 749 nm band on the globe's grid
    # the drape's grey = the globe map's linear grey; the globe map IS the MD3 749 nm band (fit: 0.9997·band + 0.0007)
    Image.MAX_IMAGE_PIXELS = None
    g = np.asarray(Image.open(GLOBE).convert("L").resize((1024, 512), Image.BOX), dtype=np.float32) / 255.0
    band = np.asarray(Image.fromarray(md3[:, :, 1]).resize((1024, 512), Image.BOX), dtype=np.float32) / 255.0
    m = (np.abs(np.arange(512) - 256) < 170)[:, None] & (band > 0.02)
    A = np.vstack([band[m], np.ones(m.sum())]).T
    fit = np.linalg.lstsq(A, g[m], rcond=None)[0]
    print(f"grey = {fit[0]:.4f} · MD3[749 nm] + {fit[1]:.4f}  (rms {np.sqrt(np.mean((A @ fit - g[m]) ** 2)):.4f})")
    for sid in want:
        build(sid, SITES[sid], md3, fit)


if __name__ == "__main__":
    main()
