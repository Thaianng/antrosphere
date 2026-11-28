"""CDKG-01 scene 1.1 overlay: the Paris arc (from Gouvy) and the London arc (from Wassenaar), impact flashes, the 320 km
ground distance and the ~90 km apogee, then one more warhead diving on London. Earth frames: r7_globe.py --path v2_europe_path.

    python lib3d/scenes/v2_europe_overlay.py frames.json in_dir out_dir --font F.ttf"""
import sys, os, json, math, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import v2_europe_path as P
ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
a = ap.parse_args(); SS = 2
CYAN, AMBER, RED, WHITE = (120, 215, 255), (255, 196, 120), (255, 120, 90), (240, 240, 240)
def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))

def frame(T, img):
    W, H = img.size; pose = P.cam(T)
    glow = Image.new('RGB', (W * SS, H * SS), 0); gd = ImageDraw.Draw(glow)
    sharp = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); sd = ImageDraw.Draw(sharp)
    def q(p):
        if P.hidden(p, pose): return None
        r = P.project(p, pose, W, H); return None if r is None else (r[0] * SS, r[1] * SS)
    def path(pts, col, k, wc=3.0, wg=12):
        run = [x for x in (q(p) for p in pts) if x]
        if k <= 0 or len(run) < 2: return
        gd.line(run, fill=tuple(int(c * k * 0.8) for c in col), width=int(wg * SS)); sd.line(run, fill=(*col, int(255 * k)), width=int(wc * SS))
    def dot_(p, col, k, r=6):
        x = q(p)
        if k <= 0 or not x: return
        rr = r * SS; gd.ellipse([x[0] - 3 * rr, x[1] - 3 * rr, x[0] + 3 * rr, x[1] + 3 * rr], fill=tuple(int(c * k) for c in col))
        sd.ellipse([x[0] - rr * 0.7, x[1] - rr * 0.7, x[0] + rr * 0.7, x[1] + rr * 0.7], fill=(255, 255, 250, int(255 * k)))
    def flash(p, t0):
        x = q(p); u = (T - t0) / 1.2
        if not x or not (0 <= u <= 1): return
        r = (14 + 70 * u) * SS; k = (1 - u) ** 1.5
        gd.ellipse([x[0] - r, x[1] - r, x[0] + r, x[1] + r], fill=tuple(int(c * k) for c in (255, 170, 90)))
        sd.ellipse([x[0] - r, x[1] - r, x[0] + r, x[1] + r], outline=(255, 220, 170, int(255 * k)), width=int(2 * SS))
    def arc(A, B, u, col, k):
        if u <= 0: return
        n = max(2, int(120 * u)); path([P.arc_point(A, B, u * i / (n - 1)) for i in range(n)], col, k)
        if u < 1: dot_(P.arc_point(A, B, u), col, 1.0)
    lk = 1.0 - 0.6 * P.range_k(T) * 0
    late = 1 - 0.55 * fade(T, 50.3, 999, 0.6)                          # earlier arcs dim once the numbers start
    arc(P.GOUVY, P.PARIS, P.paris_u(T), AMBER, 0.95 * late)
    arc(P.HAGUE, P.LONDON, P.london_u(T), RED, 1.0)
    flash(P.mul(P.PARIS, P.R), 46.7); flash(P.mul(P.LONDON, P.R), 48.1)
    dot_(P.mul(P.GOUVY, P.R), WHITE, fade(T, 45.5, 999) * late, r=4); dot_(P.mul(P.HAGUE, P.R), WHITE, fade(T, 46.7, 999), r=4)
    # 320 km on the ground, the 90 km apogee
    rk = P.range_k(T)
    if rk > 0: path([P.mul(P.norm(P.slerp(P.HAGUE, P.LONDON, i / 59)), P.R + 1.0) for i in range(60)], CYAN, rk, wc=2.6, wg=9)
    tk = P.top_k(T)
    if tk > 0:
        g = P.mul(P.norm(P.slerp(P.HAGUE, P.LONDON, 0.5)), P.R); top = P.arc_point(P.HAGUE, P.LONDON, 0.5)
        path([P.add(g, P.mul(P.sub(top, g), i / 20)) for i in range(21)], CYAN, tk, wc=2.2, wg=8); dot_(top, CYAN, tk, r=5)
    # one more, diving on London
    du = P.dive_u(T)
    if 0 < du < 1:
        uu = 0.55 + 0.45 * du; dot_(P.arc_point(P.HAGUE, P.LONDON, uu), (255, 230, 200), 1.0, r=5)
        path([P.arc_point(P.HAGUE, P.LONDON, uu - 0.12 * i / 9) for i in range(10)], (255, 230, 200), 0.8, wc=2.0, wg=8)
    flash(P.mul(P.LONDON, P.R), 57.2)
    g_ = glow.filter(ImageFilter.GaussianBlur(7 * SS)).resize((W, H), Image.LANCZOS)
    base = np.asarray(img.convert('RGB')).astype(np.float32); ga = np.asarray(g_).astype(np.float32)
    sk = fade(T, 50.3, 56.0, 0.5)                                       # darken the left third under the cards
    if sk > 0:
        gr = np.clip(1 - np.linspace(0, 1, W) / 0.42, 0, 1)[None, :, None]; base *= 1 - 0.6 * sk * gr
    img = Image.fromarray(np.clip(255 - (255 - base) * (1 - ga / 255 * 0.8), 0, 255).astype(np.uint8)).convert('RGBA')
    def st(x, y, s, f_, col, al, anchor='la'):
        if al <= 0.004 or not s: return
        bb = sd.textbbox((x, y), s, font=f_, anchor=anchor); p = 8 * SS
        x0_, y0_ = max(0, int(bb[0] - p)), max(0, int(bb[1] - p))
        L = Image.new('RGBA', (int(bb[2] + p) - x0_, int(bb[3] + p) - y0_), (0, 0, 0, 0)); ld = ImageDraw.Draw(L)
        for ox, oy in ((0, 2), (2, 2), (-2, 2), (0, 3)): ld.text((x - x0_ + ox * SS, y - y0_ + oy * SS), s, font=f_, fill=(0, 0, 0, int(210 * al)), anchor=anchor)
        ld.text((x - x0_, y - y0_), s, font=f_, fill=(*col, int(255 * al)), anchor=anchor)
        sharp.alpha_composite(L, (x0_, y0_))
    def label(p, s, al, dx=0, dy=-18, anchor='ms', size=26):
        x = q(p)
        if x and al > 0: st(x[0] + dx * SS, x[1] + dy * SS, s, font(size), WHITE, al, anchor)
    label(P.mul(P.PARIS, P.R), 'Paris', fade(T, 46.6, 50.3), dy=30, anchor='ma')
    label(P.mul(P.LONDON, P.R), 'London', fade(T, 47.9, 999), dx=-14, dy=10, anchor='ra')
    label(P.arc_point(P.HAGUE, P.LONDON, 0.5), 'V-2', fade(T, 48.6, 50.4), dy=-22, size=30)
    al = fade(T, 50.6, 55.4)
    if al > 0: st(80 * SS, 430 * SS, '≈ 320 km', font(70, 700), CYAN, al); st(80 * SS, 512 * SS, 'tầm bay', font(28), WHITE, al)
    al = fade(T, 53.7, 55.9)
    if al > 0: st(80 * SS, 580 * SS, '≈ 90 km', font(56, 700), CYAN, al); st(80 * SS, 648 * SS, 'độ cao đỉnh', font(26), WHITE, al)
    img = Image.alpha_composite(img, sharp.resize((W, H), Image.LANCZOS))
    ImageDraw.Draw(img).text((W - 28, H - 26), 'minh hoạ', font=ImageFont.truetype(a.font, 20), fill=(255, 255, 255, 150), anchor='rs')
    return img.convert('RGB')

os.makedirs(a.dst, exist_ok=True)
for fr in json.load(open(a.frames)):
    name = os.path.basename(fr['out']); src = os.path.join(a.src, name); dst = os.path.join(a.dst, name)
    if os.path.exists(dst) or not os.path.exists(src): continue
    frame(fr['T'], Image.open(src)).save(dst); print('OVL', dst, flush=True)
