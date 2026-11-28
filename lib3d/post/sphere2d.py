"""Textured, lit spheres for 2-D explainer frames (numpy only): orthographic view of an equirectangular map
(longitude 0 at the map centre), Lambert light with a soft terminator, anti-aliased alpha.

    from sphere2d import Globe
    g = Globe('public/textures/moons/luna-8k.webp', maxw=4096)
    rgba = g.render(r=300, lat0=0, lon0=180, light=(0.5, 0.2, 0.84))   # HxWx4 float 0..1

light is in view coordinates: x right, y up, z towards the viewer."""
import math
import numpy as np
from PIL import Image


class Globe:
    def __init__(self, path, maxw=4096, gamma=2.2):
        im = Image.open(path).convert('RGB')
        if im.width > maxw: im = im.resize((maxw, maxw // 2), Image.LANCZOS)
        self.tex = (np.asarray(im).astype(np.float32) / 255.0) ** gamma      # linear
        self.gamma = gamma

    def render(self, r, lat0=0.0, lon0=0.0, light=(0.0, 0.0, 1.0), ambient=0.03, roll=0.0, gain=1.0, rim=0.0):
        n = int(math.ceil(r)) * 2 + 2; c = n / 2.0
        yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
        x = (xx + 0.5 - c) / r; y = -(yy + 0.5 - c) / r
        if roll:
            cr, sr = math.cos(roll), math.sin(roll); x, y = cr * x - sr * y, sr * x + cr * y
        d2 = x * x + y * y; inside = d2 < 1.0
        z = np.sqrt(np.clip(1 - d2, 0, 1))
        la, lo = math.radians(lat0), math.radians(lon0)
        f = np.array([math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)])
        e = np.array([-math.sin(lo), math.cos(lo), 0.0])
        nn = np.cross(f, e)
        bx = x * e[0] + y * nn[0] + z * f[0]; by = x * e[1] + y * nn[1] + z * f[1]; bz = x * e[2] + y * nn[2] + z * f[2]
        lat = np.arcsin(np.clip(bz, -1, 1)); lon = np.arctan2(by, bx)
        H, W, _ = self.tex.shape
        u = (lon / (2 * np.pi) + 0.5) * W - 0.5; v = (0.5 - lat / np.pi) * H - 0.5
        u0 = np.floor(u).astype(int); v0 = np.floor(v).astype(int); fu = (u - u0)[..., None]; fv = (v - v0)[..., None]
        u0 %= W; u1 = (u0 + 1) % W; v0 = np.clip(v0, 0, H - 1); v1 = np.clip(v0 + 1, 0, H - 1)
        t = self.tex
        col = (t[v0, u0] * (1 - fu) * (1 - fv) + t[v0, u1] * fu * (1 - fv) + t[v1, u0] * (1 - fu) * fv + t[v1, u1] * fu * fv)
        L = np.array(light, np.float32); L /= np.linalg.norm(L)
        ndl = x * L[0] + y * L[1] + z * L[2]
        shade = np.clip(ndl, 0, 1) ** 0.9 * gain + ambient
        out = col * shade[..., None]
        if rim: out += rim * (1 - z)[..., None] ** 3 * np.clip(ndl + 0.3, 0, 1)[..., None] * np.array([0.35, 0.55, 1.0])
        out = np.clip(out, 0, 1) ** (1 / self.gamma)
        a = np.clip((1 - np.sqrt(d2)) * r + 0.5, 0, 1)
        return np.dstack([out, a]).astype(np.float32)


def paste(canvas, rgba, cx, cy):
    """alpha-over an HxWx4 float sprite onto an HxWx3 float canvas, centred at (cx, cy)."""
    h, w = rgba.shape[:2]; x0 = int(round(cx - w / 2)); y0 = int(round(cy - h / 2))
    H, W = canvas.shape[:2]
    sx0, sy0 = max(0, -x0), max(0, -y0); dx0, dy0 = max(0, x0), max(0, y0)
    dx1, dy1 = min(W, x0 + w), min(H, y0 + h)
    if dx1 <= dx0 or dy1 <= dy0: return
    s = rgba[sy0:sy0 + dy1 - dy0, sx0:sx0 + dx1 - dx0]
    al = s[..., 3:4]; canvas[dy0:dy1, dx0:dx1] = canvas[dy0:dy1, dx0:dx1] * (1 - al) + s[..., :3] * al


def stars(W, H, n=1400, seed=3):
    rng = np.random.default_rng(seed); c = np.zeros((H, W, 3), np.float32)
    xs = rng.integers(0, W, n); ys = rng.integers(0, H, n); b = rng.power(6, n) * 0.0 + rng.uniform(0.05, 1, n) ** 3
    tint = np.stack([np.ones(n), 0.95 + 0.05 * rng.uniform(size=n), 0.85 + 0.15 * rng.uniform(size=n)], 1)
    for k in range(n): c[ys[k], xs[k]] += tint[k] * b[k] * 0.8
    return np.clip(c, 0, 1)
