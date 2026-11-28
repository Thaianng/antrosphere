"""CDKG-02 scene 2.2 overlay: Explorer 1's orbit and dot, the Geiger counter card (illustrative reading that jams to 0
inside the inner belt), then the two Van Allen belts as a projected particle cloud (numpy, occluded by the Earth),
labelled with the name. Earth frames from r7_globe.py --path van_allen_path.

    python lib3d/scenes/van_allen_overlay.py frames.json in_dir out_dir --font F.ttf"""
import sys, os, json, math, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import van_allen_path as P
from r7_globe_path import R, mul, project, hidden, ss
ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
a = ap.parse_args(); SS = 2
CYAN, AMBER, RED, WHITE = (120, 215, 255), (255, 196, 120), (255, 105, 90), (240, 240, 240)
INNER, OUTER = (255, 150, 80), (110, 170, 255)
def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))

# ---- belt particles (magnetic frame -> ECEF), fixed seed
rng = np.random.default_rng(7)
def cloud(n, Lm, Ls, lam_max, Lmin, Lmax):
    L = np.clip(rng.normal(Lm, Ls, n), Lmin, Lmax)
    lam_mirror = np.minimum(lam_max, np.arccos(np.sqrt(np.clip(1.02 / L, 0, 1))))    # stay above the surface
    lam = rng.uniform(-1, 1, n) * lam_mirror * np.sqrt(rng.uniform(0, 1, n))         # concentrated at the equator
    phi = rng.uniform(0, 2 * np.pi, n); r = R * L * np.cos(lam) ** 2
    MX, MY, MZ = (np.array(v) for v in (P.MX, P.MY, P.MZ))
    e = np.cos(phi)[:, None] * np.cos(lam)[:, None] * MX + np.sin(phi)[:, None] * np.cos(lam)[:, None] * MY + np.sin(lam)[:, None] * MZ
    return e * r[:, None]
IN_P = cloud(45000, 1.55, 0.32, math.radians(38), 1.15, 2.6)
OUT_P = cloud(70000, 4.6, 1.0, math.radians(58), 2.9, 7.5)

def splat(pts, pose, W, H):
    pos, rt, up, fw = (np.array(v) for v in pose)
    d = pts - pos; z = d @ fw; F = W / 2 * P.LENS / 18.0
    ok = z > 1.0
    x = W / 2 + F * (d @ rt) / np.where(ok, z, 1); y = H / 2 - F * (d @ up) / np.where(ok, z, 1)
    # Earth occlusion: ray from camera to point hits the sphere before the point
    Ln = np.linalg.norm(d, axis=1); u = d / Ln[:, None]; b = u @ pos; c = pos @ pos - R * R
    disc = b * b - c; t1 = -b - np.sqrt(np.maximum(disc, 0))
    occ = (disc > 0) & (t1 > 0) & (t1 < Ln - 1.0)
    keep = ok & ~occ & (x > -20) & (x < W + 20) & (y > -20) & (y < H + 20)
    return x[keep], y[keep]

def gaussian_filter(a, sig):
    """FFT Gaussian blur of a 2-D float array (no scipy here)."""
    H, W = a.shape; fy = np.fft.fftfreq(H)[:, None]; fx = np.fft.rfftfreq(W)[None, :]
    k = np.exp(-2 * (np.pi * sig) ** 2 * (fx * fx + fy * fy))
    return np.fft.irfft2(np.fft.rfft2(a) * k, s=(H, W)).astype(np.float32)

def accumulate(xs, ys, W, H, col, k):
    acc = np.zeros((H, W), np.float32)
    xi = np.clip(xs.astype(int), 0, W - 1); yi = np.clip(ys.astype(int), 0, H - 1)
    np.add.at(acc, (yi, xi), 1.0)
    return acc

def frame(T, img):
    W, H = img.size; pose = P.cam(T)
    base = np.asarray(img.convert('RGB')).astype(np.float32)
    # ---- belts
    kb, ko = P.belt_f(T), P.outer_f(T)
    light = np.zeros((H, W, 3), np.float32)
    for pts, col, k, sig in ((IN_P, INNER, kb, 1.2), (OUT_P, OUTER, ko, 1.6)):
        if k <= 0: continue
        xs, ys = splat(pts, pose, W, H); acc = accumulate(xs, ys, W, H, col, k)
        g = gaussian_filter(acc, sig * 2.5); g /= max(1e-6, np.percentile(g[g > 0], 99.7))   # exposure follows the zoom
        g2 = gaussian_filter(acc, sig * 9); g2 /= max(1e-6, np.percentile(g2[g2 > 0], 99.7))
        s = np.clip(acc / max(1.0, np.percentile(acc[acc > 0], 99)), 0, 1)                  # fine grain on top of the glow
        for i in range(3): light[..., i] += (np.clip(g, 0, 1.2) ** 1.6 * 0.75 + np.clip(g2, 0, 1.0) ** 1.3 * 0.3 + s * 0.35) * col[i] * k
    base = 255 - (255 - base) * np.exp(-light / 255 * 1.1)    # screen-like add, never clips hard
    img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).convert('RGBA')
    glow = Image.new('RGB', (W * SS, H * SS), 0); gd = ImageDraw.Draw(glow)
    sharp = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); sd = ImageDraw.Draw(sharp)
    def q(p):
        if hidden(p, pose): return None
        r = project(p, pose, W, H); return None if r is None else (r[0] * SS, r[1] * SS)
    def st(x, y, s, f_, col, al, anchor='la'):
        if al <= 0.004 or not s: return
        bb = sd.textbbox((x, y), s, font=f_, anchor=anchor); p = 8 * SS
        x0_, y0_ = max(0, int(bb[0] - p)), max(0, int(bb[1] - p))
        L = Image.new('RGBA', (int(bb[2] + p) - x0_, int(bb[3] + p) - y0_), (0, 0, 0, 0)); ld = ImageDraw.Draw(L)
        for ox, oy in ((0, 2), (2, 2), (-2, 2), (0, 3)): ld.text((x - x0_ + ox * SS, y - y0_ + oy * SS), s, font=f_, fill=(0, 0, 0, int(210 * al)), anchor=anchor)
        ld.text((x - x0_, y - y0_), s, font=f_, fill=(*col, int(255 * al)), anchor=anchor)
        sharp.alpha_composite(L, (x0_, y0_))
    # ---- orbit + Explorer 1
    ko_ = P.orbit_f(T) * (1 - 0.6 * P.belt_f(T))
    if ko_ > 0:
        n = 360; run = []
        for i in range(n + 1):
            p = P.orbit_at(2 * math.pi * i / n * ko_ if ko_ < 1 else 2 * math.pi * i / n); x = q(p)
            if x is None:
                if len(run) > 1: sd.line(run, fill=(*CYAN, int(200 * ko_)), width=2 * SS); gd.line(run, fill=tuple(int(c * 0.5 * ko_) for c in CYAN), width=7 * SS)
                run = []
            else: run.append(x)
        if len(run) > 1: sd.line(run, fill=(*CYAN, int(200 * ko_)), width=2 * SS); gd.line(run, fill=tuple(int(c * 0.5 * ko_) for c in CYAN), width=7 * SS)
    x = q(P.sat(T)); ks = fade(T, 157.6, 999, 0.5) * (1 - P.belt_f(T))
    if x and ks > 0:
        r = 6 * SS; zero = P.counts(T) == 0 and T < 174.0
        col = RED if zero else WHITE
        gd.ellipse([x[0] - 3 * r, x[1] - 3 * r, x[0] + 3 * r, x[1] + 3 * r], fill=tuple(int(c * ks) for c in col))
        sd.ellipse([x[0] - r * 0.7, x[1] - r * 0.7, x[0] + r * 0.7, x[1] + r * 0.7], fill=(255, 255, 250, int(255 * ks)))
        st(x[0] + 18 * SS, x[1] - 14 * SS, 'Explorer 1', font(24), WHITE, ks * fade(T, 157.8, 166.0, 0.6), 'ls')
    # ---- counter card (right)
    kc = fade(T, 158.0, 173.9, 0.5)
    if kc > 0:
        c = P.counts(T); zero = c == 0
        st(1300 * SS, 360 * SS, 'ống đếm hạt', font(28), WHITE, kc)
        st(1300 * SS, 400 * SS, str(c), font(150, 700), RED if zero else CYAN, kc)
        st(1300 * SS, 600 * SS, 'lượt đếm / giây', font(26), (200, 200, 200), kc)
        st(1300 * SS, 642 * SS, 'độ cao %s km' % f'{int(round(P.alt(T), -1)):,}'.replace(',', '.'), font(26), (200, 200, 200), kc)
    # ---- belt names
    kn = P.name_f(T)
    if kn > 0:
        st(80 * SS, 430 * SS, 'Vành đai Van Allen', font(64, 700), CYAN, kn)
        st(80 * SS, 512 * SS, 'trong: proton  ·  ngoài: electron', font(28), WHITE, kn)
    g = glow.filter(ImageFilter.GaussianBlur(7 * SS)).resize((W, H), Image.LANCZOS)
    b2 = np.asarray(img.convert('RGB')).astype(np.float32); ga = np.asarray(g).astype(np.float32)
    img = Image.fromarray(np.clip(255 - (255 - b2) * (1 - ga / 255 * 0.8), 0, 255).astype(np.uint8)).convert('RGBA')
    img = Image.alpha_composite(img, sharp.resize((W, H), Image.LANCZOS))
    ImageDraw.Draw(img).text((W - 28, H - 26), 'minh hoạ', font=ImageFont.truetype(a.font, 20), fill=(255, 255, 255, 150), anchor='rs')
    return img.convert('RGB')

os.makedirs(a.dst, exist_ok=True)
for fr in json.load(open(a.frames)):
    name = os.path.basename(fr['out']); src = os.path.join(a.src, name); dst = os.path.join(a.dst, name)
    if os.path.exists(dst) or not os.path.exists(src): continue
    frame(fr['T'], Image.open(src)).save(dst); print('OVL', dst, flush=True)
