"""CDKG-01 scene 2.3b overlay: USSR outline, a red exile arc Moscow -> Kolyma (gold mines), then a cyan arc back to the
engineers' prison in Moscow. Earth frames from r7_globe.py --path kolyma_path.

    python lib3d/scenes/kolyma_overlay.py frames.json in_dir out_dir --font F.ttf"""
import sys, os, json, math, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kolyma_path as P
from r7_globe_path import R, mul, ecef, project, hidden, ss
ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
a = ap.parse_args(); SS = 2
CYAN, AMBER, RED, WHITE = (120, 215, 255), (255, 196, 120), (255, 105, 90), (240, 240, 240)
def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))
USSR = [P.pts(l) for l in P.USSR_LINES]

def frame(T, img):
    W, H = img.size; pose = P.cam(T)
    glow = Image.new('RGB', (W * SS, H * SS), 0); gd = ImageDraw.Draw(glow)
    sharp = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); sd = ImageDraw.Draw(sharp)
    def q(p):
        if hidden(p, pose): return None
        r = project(p, pose, W, H); return None if r is None else (r[0] * SS, r[1] * SS)
    def runs(pts):
        out, cur = [], []
        for p in pts:
            x = q(p)
            if x is None:
                if len(cur) > 1: out.append(cur)
                cur = []
            else: cur.append(x)
        if len(cur) > 1: out.append(cur)
        return out
    def path(pts, col, k, wc=2.0, wg=7):
        if k <= 0: return
        for run in runs(pts):
            if wg: gd.line(run, fill=tuple(int(c * k * 0.8) for c in col), width=int(wg * SS))
            sd.line(run, fill=(*col, int(255 * k)), width=max(1, int(wc * SS)))
    def dot_(p, col, k, r=6, core=(255, 255, 250)):
        x = q(p)
        if k <= 0 or not x: return
        rr = r * SS
        gd.ellipse([x[0] - 3 * rr, x[1] - 3 * rr, x[0] + 3 * rr, x[1] + 3 * rr], fill=tuple(int(c * k) for c in col))
        sd.ellipse([x[0] - rr * 0.7, x[1] - rr * 0.7, x[0] + rr * 0.7, x[1] + rr * 0.7], fill=(*core, int(255 * k)))
    def st(x, y, s, f_, col, al, anchor='la'):
        if al <= 0.004 or not s: return
        bb = sd.textbbox((x, y), s, font=f_, anchor=anchor); p = 8 * SS
        x0_, y0_ = max(0, int(bb[0] - p)), max(0, int(bb[1] - p))
        L = Image.new('RGBA', (int(bb[2] + p) - x0_, int(bb[3] + p) - y0_), (0, 0, 0, 0)); ld = ImageDraw.Draw(L)
        for ox, oy in ((0, 2), (2, 2), (-2, 2), (0, 3)): ld.text((x - x0_ + ox * SS, y - y0_ + oy * SS), s, font=f_, fill=(0, 0, 0, int(210 * al)), anchor=anchor)
        ld.text((x - x0_, y - y0_), s, font=f_, fill=(*col, int(255 * al)), anchor=anchor)
        sharp.alpha_composite(L, (x0_, y0_))
    def label(p, s, al, size=28, col=WHITE, dx=0, dy=0, anchor='mm'):
        x = q(p)
        if x and al > 0: st(x[0] + dx * SS, x[1] + dy * SS, s, font(size), col, al, anchor)
    al = fade(T, 141.4, 999, 0.6)
    for l in USSR: path(l, RED, al * 0.7, wc=1.6, wg=5)
    label(mul(ecef(60.0, 95.0), R), 'Liên Xô', fade(T, 141.6, 999), size=30)
    dot_(mul(P.MOSCOW, R), WHITE, fade(T, 141.5, 999), r=5)
    label(mul(P.MOSCOW, R), 'Moscow', fade(T, 141.6, 999), size=26, dy=22, anchor='ma')
    u = P.out_u(T)
    if u > 0:
        kk = 1.0 - 0.55 * ss((T - 145.4) / 0.8)
        n = max(2, int(240 * u)); path([P.arc_point(P.MOSCOW, P.KOLYMA, u * i / (n - 1), P.H_ARC) for i in range(n)], RED, 0.95 * kk, wc=2.6, wg=10)
        if u < 1: dot_(P.arc_point(P.MOSCOW, P.KOLYMA, u, P.H_ARC), RED, 1.0)
        else: dot_(mul(P.KOLYMA, R), RED, 1.0, r=6)
    label(mul(P.KOLYMA, R), 'Kolyma', fade(T, 144.0, 999), size=30, dy=24, anchor='ma')
    label(mul(P.KOLYMA, R), 'mỏ vàng', fade(T, 144.4, 999), size=22, col=AMBER, dy=60, anchor='ma')
    u = P.back_u(T)
    if u > 0:
        n = max(2, int(240 * u)); path([P.arc_point(P.KOLYMA, P.MOSCOW, u * i / (n - 1), P.H_ARC * 0.7) for i in range(n)], CYAN, 0.95, wc=2.6, wg=10)
        if u < 1: dot_(P.arc_point(P.KOLYMA, P.MOSCOW, u, P.H_ARC * 0.7), CYAN, 1.0)
    label(mul(P.MOSCOW, R), 'nhà tù kỹ sư', fade(T, 147.2, 999), size=24, col=CYAN, dy=56, anchor='ma')
    g = glow.filter(ImageFilter.GaussianBlur(7 * SS)).resize((W, H), Image.LANCZOS)
    base = np.asarray(img.convert('RGB')).astype(np.float32); ga = np.asarray(g).astype(np.float32)
    img = Image.fromarray(np.clip(255 - (255 - base) * (1 - ga / 255 * 0.8), 0, 255).astype(np.uint8)).convert('RGBA')
    img = Image.alpha_composite(img, sharp.resize((W, H), Image.LANCZOS))
    ImageDraw.Draw(img).text((W - 28, H - 26), 'minh hoạ', font=ImageFont.truetype(a.font, 20), fill=(255, 255, 255, 150), anchor='rs')
    return img.convert('RGB')

os.makedirs(a.dst, exist_ok=True)
for fr in json.load(open(a.frames)):
    name = os.path.basename(fr['out']); src = os.path.join(a.src, name); dst = os.path.join(a.dst, name)
    if os.path.exists(dst) or not os.path.exists(src): continue
    frame(fr['T'], Image.open(src)).save(dst); print('OVL', dst, flush=True)
