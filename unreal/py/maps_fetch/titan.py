"""Titan: Cassini ISS 938 nm surface maps.
base  = PIA19658 global 4 km mosaic (JPL/Space Science Institute, 4040x2020, 0..360 E left->right, clon 180,
        positive-west label but image runs east-increasing to the right; verified with Menrva).
detail= USGS Titan ISS Globe 65S-45N 450 m average mosaic, 8-bit, dd0 (-180..180 E, 0.01 deg/px), nodata 0.
Output 8192x4096: base Lanczos-upsampled 2.03x, detail area-averaged (4.39x down), matched by a linear
fit on the overlap and feathered over ~1.5 deg at the detail mask edge.  Detail is not used south of 48 S
between 60 E and 180 E (bright south-polar tropospheric clouds baked into that mosaic)."""
import sys
sys.path.insert(0, "c:/space_web/unreal/source/maps_dl/_scripts")
from common import *

D = "c:/space_web/unreal/source/maps_dl/titan/"
W, H = 8192, 4096

base = read_tif(D + "Titan_ISS_P19658_Mosaic_Global_4km.tif").astype(np.float32)
bmask = base > 0
base = roll_lon(base, 0.0)            # left edge 0 E -> -180 E
bmask = roll_lon(bmask, 0.0)
# fill the few nodata pixels in base (0.02 %) with the mean before upsampling
base[~bmask] = base[bmask].mean()
B = lanczos_resize(base, W, H)

det = read_tif(D + "Titan_ISS_Globe_65Sto45N_450M_AvgMsg_8bit_dd0.tif")   # (11001, 36000)
# rows: top = 45.00778 N, 0.01 deg/px.  Place into a full-globe 18000x36000 canvas (0.01 deg) then area-resize.
top = 45.00778175149021
r0 = int(round((90 - top) / 0.01))      # 4499
full = np.zeros((18000, 36000), np.uint8)
n = min(det.shape[0], 18000 - r0)
full[r0:r0 + n] = det[:n]
del det
dm = full > 0
# exclude south-polar cloud region
lat_c = 90 - (np.arange(18000) + 0.5) * 0.01
lon_c = -180 + (np.arange(36000) + 0.5) * 0.01
cloud = (lat_c[:, None] < -48) & (lon_c[None, :] > 60) & (lon_c[None, :] < 180)
dm &= ~cloud
Dv, cov = area_resize(full.astype(np.float32), W, H, dm)
del full
valid = cov > 0.95
# linear match detail -> base on the overlap (robust: drop 2% tails)
x = Dv[valid][::7]; y = B[valid][::7]
k = (x > np.percentile(x, 2)) & (x < np.percentile(x, 98))
A = np.vstack([x[k], np.ones(k.sum())]).T
g, o = np.linalg.lstsq(A, y[k], rcond=None)[0]
print("match gain/offset", g, o)
Dm = Dv * g + o
# keep the base's large-scale tone (consistent global stretch); take only detail finer than ~2.8 deg from the
# 450 m mosaic: lowpass by area-averaging to 1/64 scale (masked) and bilinear upsampling.
def lowpass(img, m):
    small, c = area_resize(img, W // 64, H // 64, m)
    small = np.where(c > 0.05, small, 0); c = np.where(c > 0.05, c, 0)
    up = lambda z: np.asarray(Image.fromarray(z.astype(np.float32), "F").resize((W, H), Image.BILINEAR))
    num = up(small * c); den = up(c)
    return np.where(den > 1e-3, num / np.maximum(den, 1e-3), 0)
Dm = lowpass(B, valid) + (Dm - lowpass(Dm, valid))
# feather: weight = smoothed valid mask (box blur ~ 1.5 deg = 34 px)
from PIL import ImageFilter
wim = Image.fromarray((valid * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(31)).filter(ImageFilter.BoxBlur(34))
wgt = np.asarray(wim, np.float32) / 255.0
wgt = np.where(valid, wgt, 0)
out = B * (1 - wgt) + Dm * wgt
out8 = to_u8(out, 0, 255)
save_png(out8, D + "T_titan.png")
print("detail weight area fraction", coverage_fraction(wgt > 0.5))
print("base valid fraction", coverage_fraction(bmask))
# flat fill inside the base mosaic: local 7x7 range == 0
bb = read_tif(D + "Titan_ISS_P19658_Mosaic_Global_4km.tif"); bb = roll_lon(bb, 0.0)
from PIL import ImageFilter as IF
im = Image.fromarray(bb)
rng = np.asarray(im.filter(IF.MaxFilter(7)), np.int16) - np.asarray(im.filter(IF.MinFilter(7)), np.int16)
flat = rng <= 1
print("base flat-fill fraction", coverage_fraction(flat))
preview(out8, "c:/space_web/unreal/source/maps_dl/_preview/titan_out.jpg", 2048)
# meridian checks: Menrva 87.3 W 20.1 N; Ontario Lacus 179.6 W (=180.4 E) 72 S; Sinlap 16 W 11.3 N; Selk 199 W 7 N
mark(out8, [(-87.3, 20.1, "Menrva"), (180.4, -72.0, "Ontario L"), (-16.0, 11.3, "Sinlap"), (-199.0, 7.0, "Selk"),
            (-310.0, 68.0, "Kraken")], "c:/space_web/unreal/source/maps_dl/_preview/titan_check.jpg")
