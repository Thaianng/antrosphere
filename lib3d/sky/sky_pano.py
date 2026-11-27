"""Real night sky for a place and time, as a Blender world panorama (equirect .hdr, Blender world axes x = East, y = North (Cycles: u = 0.5 - atan2(y, x)/2pi; checked on Pleiades/Andromeda),
z = Up). Stars + Milky Way from public/textures/8k_stars_milky_way.webp (Solar System Scope, CC BY 4.0; galactic
equirect: u = 0.5 - l/2pi, v = 0.5 - b/pi), rotated through equatorial coordinates by local sidereal time, dimmed by
airmass toward the horizon, plus a faint green airglow band. Below the horizon: black (terrain covers it).

    python lib3d/sky/sky_pano.py --lat 56.3 --lon 160.85 --utc 1957-08-21T12:52 --out sky.hdr [--w 8192] [--gain 1.0]"""
import argparse, math, os, datetime as dt
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
GAL_TO_EQ = np.array([[-0.0548755604, 0.4941094279, -0.867666149], [-0.8734370902, -0.44482963, -0.1980763734], [-0.4838350155, 0.7469822445, 0.4559837762]])

def write_hdr(path, rgb):
    """flat (uncompressed) Radiance RGBE, top row first."""
    h, w, _ = rgb.shape; v = np.maximum(rgb.max(2), 1e-32); m, e = np.frexp(v); sc = m * 256.0 / v
    out = np.zeros((h, w, 4), np.uint8); good = v > 1e-32
    out[..., :3] = np.where(good[..., None], np.clip(rgb * sc[..., None], 0, 255), 0).astype(np.uint8); out[..., 3] = np.where(good, e + 128, 0).astype(np.uint8)
    with open(path, 'wb') as f:
        f.write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n' + ('-Y %d +X %d\n' % (h, w)).encode()); f.write(out.tobytes())

def lst_rad(utc, lon):
    d = (utc - dt.datetime(2000, 1, 1, 12)).total_seconds() / 86400.0
    return math.radians(((18.697374558 + 24.06570982441908 * d) % 24) * 15 + lon)

def pano(lat, lon, utc, W=8192, gain=1.0, heading=None):
    """heading (deg from north): space mode. World x = flight direction, y = left, z = up over (lat, lon); no air, no horizon cut."""
    H = W // 2; tex = np.asarray(Image.open(os.path.join(ROOT, 'public', 'textures', '8k_stars_milky_way.webp')).convert('RGB')).astype(np.float32) / 255
    tex = np.where(tex <= 0.04045, tex / 12.92, ((tex + 0.055) / 1.055) ** 2.4)          # sRGB -> linear
    def blur(img, sig):                                                                   # separable Gaussian, wraps in longitude
        r = int(3 * sig); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sig) ** 2); k /= k.sum(); out = img
        for ax in (0, 1):
            acc = np.zeros_like(out)
            for i, w in enumerate(k): acc += w * np.roll(out, i - r, axis=ax)
            out = acc
        return out
    bgd = blur(tex, 3.0); stars = np.maximum(tex - bgd * 1.15, 0)                           # webp 8x8 blocks live in the diffuse glow: smooth it, keep the stars sharp
    tex = blur(np.minimum(tex, bgd * 1.15), 2.0) + stars
    u = (np.arange(W) + 0.5) / W; v = 1 - (np.arange(H) + 0.5) / H                       # Blender: v = 0 at the nadir
    az = (u - 0.5) * 2 * math.pi; el = (v - 0.5) * math.pi
    AZ, EL = np.meshgrid(az, el)
    x = np.cos(EL) * np.cos(AZ); y = -np.cos(EL) * np.sin(AZ); z = np.sin(EL)              # Cycles equirect: u = 0.5 - atan2(y, x)/2pi
    L, ph = lst_rad(utc, lon), math.radians(lat)
    zen = np.array([math.cos(ph) * math.cos(L), math.cos(ph) * math.sin(L), math.sin(ph)])
    east = np.array([-math.sin(L), math.cos(L), 0.0]); north = np.cross(zen, east)
    if heading is not None:                                                                # x = heading, y = left: rotate into east/north
        h = math.radians(heading); x, y = x * math.sin(h) - y * math.cos(h), x * math.cos(h) + y * math.sin(h)
    eq = x[..., None] * east + y[..., None] * north + z[..., None] * zen
    g = eq @ GAL_TO_EQ                                                                        # gal = G^T eq (row vectors: eq @ G)
    l = np.arctan2(g[..., 1], g[..., 0]); b = np.arcsin(np.clip(g[..., 2], -1, 1))
    tu = ((0.5 - l / (2 * math.pi)) % 1.0) * tex.shape[1]; tv = np.clip((0.5 - b / math.pi) * tex.shape[0], 0, tex.shape[0] - 1)
    col = tex[tv.astype(int), tu.astype(int) % tex.shape[1]]
    alt = np.degrees(EL); airmass = 1 / np.maximum(np.sin(np.radians(np.maximum(alt, 0) + 244 / (165 + 47 * np.maximum(alt, 0) ** 1.1))), 0.03)
    ext = np.exp(-0.28 * (airmass - 1))[..., None]
    glow = np.exp(-np.maximum(alt, 0) / 6.0)[..., None] * np.array([0.0045, 0.0060, 0.0048])
    if heading is not None: return (col * gain).astype(np.float32)
    sky = (col * ext * gain + glow) * (alt > -0.5)[..., None]
    return sky.astype(np.float32)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--lat', type=float); ap.add_argument('--lon', type=float); ap.add_argument('--utc'); ap.add_argument('--out')
    ap.add_argument('--w', type=int, default=8192); ap.add_argument('--gain', type=float, default=1.0); ap.add_argument('--heading', type=float)
    a = ap.parse_args(); s = pano(a.lat, a.lon, dt.datetime.fromisoformat(a.utc), a.w, a.gain, a.heading)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True); write_hdr(a.out, s); print(a.out, s.shape, float(s.max()))
