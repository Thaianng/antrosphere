"""CDKG-01 scenes 2.4 + 3.1 overlay: chapter card, US / USSR outlines, US bases ringing the USSR, the polar arc from Tyuratam to
Washington with its length, then the warhead mass card. Earth frames from r7_globe.py --path cold_war_path.

    python lib3d/scenes/cold_war_overlay.py frames.json in_dir out_dir --font F.ttf"""
import sys, os, json, math, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cold_war_path as P
from r7_globe_path import R, mul, ecef, project, hidden
ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
a = ap.parse_args(); SS = 2
CYAN, AMBER, RED, WHITE = (120, 215, 255), (255, 196, 120), (255, 105, 90), (240, 240, 240)
def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))
USSR = [P.pts(l) for l in P.USSR_LINES]; USA = [P.pts(l) for l in P.USA_LINES]

def frame(T, img):
    W, H = img.size; pose = P.cam(T)
    glow = Image.new('RGB', (W * SS, H * SS), 0); gd = ImageDraw.Draw(glow)
    sharp = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); sd = ImageDraw.Draw(sharp)
    def runs(pts):
        out, cur = [], []
        for p in pts:
            q = None if hidden(p, pose) else project(p, pose, W, H)
            if q is None:
                if len(cur) > 1: out.append(cur)
                cur = []
            else: cur.append((q[0] * SS, q[1] * SS))
        if len(cur) > 1: out.append(cur)
        return out
    def path(pts, col, k, wc=2.0, wg=7):
        if k <= 0: return
        for run in runs(pts):
            if wg: gd.line(run, fill=tuple(int(c * k * 0.8) for c in col), width=int(wg * SS))
            sd.line(run, fill=(*col, int(255 * k)), width=max(1, int(wc * SS)))
    def dot_(p, col, k, r=6, core=(255, 255, 250)):
        if k <= 0 or hidden(p, pose): return
        q = project(p, pose, W, H)
        if not q: return
        x, y, rr = q[0] * SS, q[1] * SS, r * SS
        gd.ellipse([x - 3 * rr, y - 3 * rr, x + 3 * rr, y + 3 * rr], fill=tuple(int(c * k) for c in col))
        sd.ellipse([x - rr * 0.7, y - rr * 0.7, x + rr * 0.7, y + rr * 0.7], fill=(*core, int(255 * k)))
    def st(x, y, s, f_, col, al, anchor='la'):
        if al <= 0.004 or not s: return
        bb = sd.textbbox((x, y), s, font=f_, anchor=anchor); p = 8 * SS
        x0_, y0_ = max(0, int(bb[0] - p)), max(0, int(bb[1] - p))
        L = Image.new('RGBA', (int(bb[2] + p) - x0_, int(bb[3] + p) - y0_), (0, 0, 0, 0)); ld = ImageDraw.Draw(L)
        for ox, oy in ((0, 2), (2, 2), (-2, 2), (0, 3)): ld.text((x - x0_ + ox * SS, y - y0_ + oy * SS), s, font=f_, fill=(0, 0, 0, int(210 * al)), anchor=anchor)
        ld.text((x - x0_, y - y0_), s, font=f_, fill=(*col, int(255 * al)), anchor=anchor)
        sharp.alpha_composite(L, (x0_, y0_))
    def label(p, s, al, size=28, col=WHITE, dx=0, dy=0, anchor='mm'):
        if al <= 0 or hidden(p, pose): return
        q = project(p, pose, W, H)
        if q: st(q[0] * SS + dx * SS, q[1] * SS + dy * SS, s, font(size), col, al, anchor)
    al = fade(T, 167.5, 999, 0.8)                                 # "Thế là hai bên" (scene 2.4)
    for l in USSR: path(l, RED, al * 0.9, wc=1.8, wg=6)
    for l in USA: path(l, AMBER, al * 0.9, wc=1.8, wg=6)
    label(mul(ecef(60.0, 60.0), R), 'Liên Xô', fade(T, 168.0, 999), size=30)
    label(mul(ecef(40.0, -98.0), R), 'Mỹ', fade(T, 168.4, 999), size=30)
    for i, (la, lo) in enumerate(P.BASES):
        k = P.bases_k(T, i)
        if k > 0: dot_(mul(ecef(la, lo), R), AMBER, k * (0.85 + 0.15 * math.sin(T * 5 + i)), r=8, core=(255, 235, 200))
    label(mul(ecef(43.0, -8.0), R), 'căn cứ Mỹ', fade(T, 182.6, 189.4), size=28, col=AMBER, dy=26)
    u = P.arc_u(T)
    if u > 0:
        n = max(2, int(300 * u)); path([P.MAIN.point(u * i / (n - 1)) for i in range(n)], RED, 1.0, wc=3.2, wg=12)
        if u < 1: dot_(P.MAIN.point(u), RED, 1.0)
    dot_(mul(P.PAD, R), WHITE, fade(T, 189.6, 999), r=5)
    label(mul(P.PAD, R), 'Tyuratam', fade(T, 189.8, 196.0), size=24, dy=24, anchor='ma')
    label(mul(ecef(38.9, -77.0), R), 'Washington', fade(T, 193.2, 199.0), size=24, dy=24, anchor='ma')
    g = glow.filter(ImageFilter.GaussianBlur(7 * SS)).resize((W, H), Image.LANCZOS)
    base = np.asarray(img.convert('RGB')).astype(np.float32); ga = np.asarray(g).astype(np.float32)
    img = Image.fromarray(np.clip(255 - (255 - base) * (1 - ga / 255 * 0.8), 0, 255).astype(np.uint8)).convert('RGBA')
    al = fade(T, 177.1, 180.0, 0.5)
    if al > 0: st(80 * SS, 470 * SS, 'CHƯƠNG 3', font(30, 700), CYAN, al); st(80 * SS, 512 * SS, 'Bài toán sáu nghìn km', font(58, 700), (245, 245, 245), al)
    al = fade(T, 191.6, 196.2)
    if al > 0: st(80 * SS, 430 * SS, '≈ 9.800 km', font(70, 700), CYAN, al); st(80 * SS, 512 * SS, 'Tyuratam → Washington', font(28), WHITE, al)
    al = fade(T, 198.7, 202.3)
    if al > 0: st(80 * SS, 430 * SS, '> 5 tấn', font(70, 700), CYAN, al); st(80 * SS, 512 * SS, 'bom nhiệt hạch · V-2 chỉ mang 1 tấn', font(28), WHITE, al)
    img = Image.alpha_composite(img, sharp.resize((W, H), Image.LANCZOS))
    ImageDraw.Draw(img).text((W - 28, H - 26), 'minh hoạ', font=ImageFont.truetype(a.font, 20), fill=(255, 255, 255, 150), anchor='rs')
    return img.convert('RGB')

os.makedirs(a.dst, exist_ok=True)
for fr in json.load(open(a.frames)):
    name = os.path.basename(fr['out']); src = os.path.join(a.src, name); dst = os.path.join(a.dst, name)
    if os.path.exists(dst) or not os.path.exists(src): continue
    frame(fr['T'], Image.open(src)).save(dst); print('OVL', dst, flush=True)
