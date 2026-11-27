"""CDKG-01 scene 6.1 overlay: orbit (cyan) + Washington arc (amber) from one pad, the two speed cards sliding into one
line, the fan of arcs, then "12 năm · 1957 → 1969" while the camera backs away. Earth frames: r7_globe.py --path answer_path.

    python lib3d/scenes/answer_overlay.py frames.json in_dir out_dir --font F.ttf"""
import sys, os, json, math, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import answer_path as P
ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
a = ap.parse_args(); SS = 2
CYAN, AMBER, WHITE = (120, 215, 255), (255, 196, 120), (240, 240, 240)
def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))
def lerp(a_, b, k): return a_ + (b - a_) * k

def frame(T, img):
    W, H = img.size; pose = P.cam(T)
    glow = Image.new('RGB', (W * SS, H * SS), 0); gd = ImageDraw.Draw(glow)
    sharp = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); sd = ImageDraw.Draw(sharp)
    def runs(pts):
        out, cur = [], []
        for p in pts:
            q = None if P.hidden(p, pose) else P.project(p, pose, W, H)
            if q is None:
                if len(cur) > 1: out.append(cur)
                cur = []
            else: cur.append((q[0] * SS, q[1] * SS))
        if len(cur) > 1: out.append(cur)
        return out
    def path(pts, col, k, wc=3.4, wg=13):
        if k <= 0: return
        for run in runs(pts):
            gd.line(run, fill=tuple(int(c * k * 0.8) for c in col), width=int(wg * SS)); sd.line(run, fill=(*col, int(255 * k)), width=int(wc * SS))
    def dot_(p, col, k, r=6):
        if k <= 0 or P.hidden(p, pose): return
        q = P.project(p, pose, W, H)
        if not q: return
        x, y, rr = q[0] * SS, q[1] * SS, r * SS
        gd.ellipse([x - 3 * rr, y - 3 * rr, x + 3 * rr, y + 3 * rr], fill=tuple(int(c * k) for c in col))
        sd.ellipse([x - rr * 0.7, y - rr * 0.7, x + rr * 0.7, y + rr * 0.7], fill=(255, 255, 250, int(255 * k)))
    lk = 1.0 - 0.5 * P.back(T)
    f = P.orbit_f(T)
    if f > 0:
        n = max(2, int(360 * f)); path([P.orbit_point(f * i / (n - 1)) for i in range(n)], CYAN, 0.9 * lk)
        if f < 1: dot_(P.orbit_point(f), CYAN, 1.0)
    u = P.main_u(T)
    if u > 0:
        n = max(2, int(300 * u)); path([P.MAIN.point(u * i / (n - 1)) for i in range(n)], AMBER, lk)
        if u < 1: dot_(P.MAIN.point(u), AMBER, 1.0)
    for k, arc in enumerate(P.FAN):
        v = P.fan_u(T, k)
        if v > 0:
            n = max(2, int(200 * v)); path([arc.point(v * i / (n - 1)) for i in range(n)], AMBER, 0.7 * lk, wc=1.7, wg=6)
    dot_(P.mul(P.PAD, P.R), WHITE, fade(T, 440.8, 999), r=5)
    dot_(P.mul(P.MAIN.B, P.R), AMBER, fade(T, 446.2, 999) * lk, r=5)
    g = glow.filter(ImageFilter.GaussianBlur(7 * SS)).resize((W, H), Image.LANCZOS)
    base = np.asarray(img.convert('RGB')).astype(np.float32); ga = np.asarray(g).astype(np.float32)
    base *= min(1.0, max(0.0, (T - P.T_START) / 1.0))           # opens out of black
    img = Image.fromarray(np.clip(255 - (255 - base) * (1 - ga / 255 * 0.8), 0, 255).astype(np.uint8)).convert('RGBA')
    def st(x, y, s, f_, col, al, anchor='la'):
        # each text on its own small layer, composited: ImageDraw replaces RGBA pixels, so a faded (alpha ~0) line drawn
        # over another would punch holes in it
        if al <= 0.004 or not s: return
        bb = sd.textbbox((x, y), s, font=f_, anchor=anchor); p = 8 * SS
        x0_, y0_ = max(0, int(bb[0] - p)), max(0, int(bb[1] - p))
        L = Image.new('RGBA', (int(bb[2] + p) - x0_, int(bb[3] + p) - y0_), (0, 0, 0, 0)); ld = ImageDraw.Draw(L)
        for ox, oy in ((0, 2), (2, 2), (-2, 2), (0, 3)): ld.text((x - x0_ + ox * SS, y - y0_ + oy * SS), s, font=f_, fill=(0, 0, 0, int(200 * al)), anchor=anchor)
        ld.text((x - x0_, y - y0_), s, font=f_, fill=(*col, int(255 * al)), anchor=anchor)
        sharp.alpha_composite(L, (x0_, y0_))
    # the two speeds: stacked, then they slide into one line "7,8 ≈ 7,2 km/s"
    m = P.merge(T); out_al = fade(T, 0, 451.6, 0.5)
    a1 = fade(T, 441.4, 999) * out_al; a2 = fade(T, 444.0, 999) * out_al
    x0 = 80 * SS
    if a1 > 0:
        st(x0, lerp(330, 420, m) * SS, '7,8', font(84, 700), CYAN, a1)
        st(x0 + 150 * SS, lerp(352, 442, m) * SS, '' if m > 0.5 else 'km/s · vào quỹ đạo', font(26), WHITE, a1 * (1 - 2 * m) if m < 0.5 else 0)
    if a2 > 0:
        xx = lerp(x0, x0 + 230 * SS, m); yy = lerp(470, 420, m) * SS
        st(xx, yy, '7,2', font(84, 700), AMBER, a2)
        st(x0 + 150 * SS, lerp(492, 442, m) * SS, 'km/s · tên lửa hạt nhân', font(26), WHITE, a2 * max(0, 1 - 2 * m))
    if m > 0:
        st(x0 + 150 * SS, 420 * SS, '≈', font(84, 700), WHITE, max(0.0, (m - 0.6) / 0.4) * out_al)
        st(x0, 520 * SS, 'km/s · không còn ranh giới', font(28), WHITE, max(0, 2 * m - 1) * out_al)
    def label(v, s, al, dx, dy, anchor):
        if al <= 0 or P.hidden(P.mul(v, P.R), pose): return
        q = P.project(P.mul(v, P.R), pose, W, H)
        if q: st(q[0] * SS + dx * SS, q[1] * SS + dy * SS, s, font(26), WHITE, al, anchor)
    label(P.PAD, 'bệ phóng Tyuratam', fade(T, 441.0, 451.8), 0, 22, 'ma')
    label(P.MAIN.B, 'Washington', fade(T, 446.3, 451.8), 0, 22, 'ma')
    al = fade(T, 455.2, 999, 0.5)
    if al > 0:
        st(80 * SS, 410 * SS, '12 năm', font(84, 700), CYAN, al)
        st(80 * SS, 512 * SS, '1957 → 1969 · cuộc đua vào không gian', font(28), WHITE, al)
    img = Image.alpha_composite(img, sharp.resize((W, H), Image.LANCZOS))
    d = ImageDraw.Draw(img); d.text((W - 28, H - 26), 'minh hoạ', font=ImageFont.truetype(a.font, 20), fill=(255, 255, 255, 150), anchor='rs')
    return img.convert('RGB')

os.makedirs(a.dst, exist_ok=True)
for fr in json.load(open(a.frames)):
    name = os.path.basename(fr['out']); src = os.path.join(a.src, name); dst = os.path.join(a.dst, name)
    if os.path.exists(dst) or not os.path.exists(src): continue
    frame(fr['T'], Image.open(src)).save(dst); print('OVL', dst, flush=True)
