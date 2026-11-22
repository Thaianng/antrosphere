"""Real terrain under a surface site, from a polar-stereographic DEM: Antrosphere/Data/terrain/<site>.bin, read by
AUniverse::BuildGround (Spacecraft.cpp) in place of the smooth ground disc.

Kandinsky (Mercury, 87.90°N 79.90°E, 60 km, the radar-bright ice crater; see tests/mercury_polar_dem.md) from the PGDA
north-polar MLA DEM (Barker et al. 2021, PSS 203, 105119): 8600² float32 heights (m) on R = 2439.4 km, 250 m/px,
polar stereographic true at the pole, upper-left corner (−1,075,000, +1,075,000) m.
  inner: 641² vertices at 250 m (160 km square) around the crater, on the pixel corners (mean of the 4 pixels)
  outer: 538² vertices at 4 km (the 16 × 16 pixel mean) over the whole map (to ~65°N), so the horizon is real terrain
         from any height; its cells under the inner square are left out. The inner square's last 4 km blend into the
         outer surface, so along the seam both are the same straight line between outer vertices (no cracks).

Format (little-endian): "TRN1", f64 datum radius m, f64 site lat, lon; i32 grids; per grid: i32 nx, ny; f64 x0, y0,
dx, dy (stereographic metres of vertex (0, 0) and the steps along i and j; y is up, rows go down); i32 hole i0, j0, i1, j1
(cells left out, i0 = −1 for none); nx·ny i16 heights in half metres, row-major (j, then i).
    python py/prep_terrain.py   (needs source/mercury_dl/pgda_barker2021/HDEM_65N250M.tif; not in git)"""
import json, math, struct
from pathlib import Path
import numpy as np
import tifffile

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "source/mercury_dl/pgda_barker2021/HDEM_65N250M.tif"
R, PX, HALF = 2439400.0, 250.0, 1075000.0
LAT, LON = 87.90, 79.90           # USGS Gazetteer feature 15022
BLOCK = 16                         # outer step: 16 px = 4 km
I0, J0, CELLS = 271, 253, 40       # inner square in outer cells: pixel columns 4336–4976, rows 4048–4688


def stereo(lat, lon):
    rho = 2 * R * math.tan(math.radians(90 - lat) / 2)
    return rho * math.sin(math.radians(lon)), -rho * math.cos(math.radians(lon))


a = tifffile.imread(SRC).astype(np.float64)
n = a.shape[0]
assert not np.isnan(a).any()

# outer vertices on pixel corners 16 i, 16 j: the mean of the 16 × 16 pixels around each
no = n // BLOCK + 1                 # 538 (corner 537 · 16 = 8592)
pad = np.pad(a, BLOCK // 2, mode="edge")
cs = pad.cumsum(0).cumsum(1)
cs = np.pad(cs, ((1, 0), (1, 0)))
k = np.arange(no) * BLOCK           # corner c in the padded array spans [c, c + 16)
S = cs[np.ix_(k + BLOCK, k + BLOCK)] - cs[np.ix_(k, k + BLOCK)] - cs[np.ix_(k + BLOCK, k)] + cs[np.ix_(k, k)]
outer = S / BLOCK ** 2

# inner vertices on pixel corners px = 4336…4976, py = 4048…4688: the mean of the 4 pixels around each
px0, py0, ni = I0 * BLOCK, J0 * BLOCK, CELLS * BLOCK + 1
win = np.pad(a, 1, mode="edge")[py0:py0 + ni + 1, px0:px0 + ni + 1]
fine = (win[:-1, :-1] + win[1:, :-1] + win[:-1, 1:] + win[1:, 1:]) / 4

# the outer surface under the inner square (bilinear in its cells = the straight seam), blended in over the last 4 km
u = np.arange(ni) / BLOCK
iu = np.minimum(u.astype(int), CELLS - 1)
fu = u - iu
oc = outer[J0:J0 + CELLS + 1, I0:I0 + CELLS + 1]
def bil(jv, fj, iv, fi):
    return ((oc[jv][:, iv] * (1 - fi) + oc[jv][:, iv + 1] * fi) * (1 - fj)[:, None]
            + (oc[jv + 1][:, iv] * (1 - fi) + oc[jv + 1][:, iv + 1] * fi) * fj[:, None])
coarse = bil(iu, fu, iu, fu)
d = np.minimum.outer(np.minimum(np.arange(ni), ni - 1 - np.arange(ni)), np.minimum(np.arange(ni), ni - 1 - np.arange(ni)))
w = np.clip(d / BLOCK, 0, 1)
w = w * w * (3 - 2 * w)
inner = coarse + (fine - coarse) * w

# the site: the crater floor at its catalogue centre (the focus point the camera orbits)
sx, sy = stereo(LAT, LON)
c, r = (sx + HALF) / PX - 0.5, (HALF - sy) / PX - 0.5
floor = float(np.median(a[int(r) - 20:int(r) + 21, int(c) - 20:int(c) + 21]))
deepest = float(a[int(r) - 120:int(r) + 121, int(c) - 120:int(c) + 121].min())

def q(h):
    return np.clip(np.round(h * 2), -32768, 32767).astype("<i2")

out = ROOT / "Antrosphere/Data/terrain"
out.mkdir(parents=True, exist_ok=True)
with open(out / "kandinsky.bin", "wb") as f:
    f.write(b"TRN1" + struct.pack("<3d", R, LAT, LON) + struct.pack("<i", 2))
    f.write(struct.pack("<2i4d4i", ni, ni, -HALF + px0 * PX, HALF - py0 * PX, PX, -PX, -1, -1, -1, -1))
    f.write(q(inner).tobytes())
    f.write(struct.pack("<2i4d4i", no, no, -HALF, HALF, BLOCK * PX, -BLOCK * PX, I0, J0, I0 + CELLS, J0 + CELLS))
    f.write(q(outer).tobytes())
meta = {"_about": "py/prep_terrain.py ← PGDA HDEM_65N250M (Barker et al. 2021)", "site": "kandinsky", "lat": LAT, "lon": LON,
        "datum_m": R, "floor_centre_m": round(floor, 1), "deepest_m": round(deepest, 1),
        "inner": {"n": ni, "step_m": PX}, "outer": {"n": no, "step_m": BLOCK * PX}}
(out / "kandinsky.json").write_text(json.dumps(meta, indent=1), encoding="utf-8")
print(f"kandinsky.bin: inner {ni}² at {PX:g} m, outer {no}² at {BLOCK * PX:g} m; floor at the centre {floor:.0f} m, "
      f"deepest {deepest:.0f} m; seam max |inner − coarse| {np.abs(inner - coarse)[w == 0].max():.2f} m")
