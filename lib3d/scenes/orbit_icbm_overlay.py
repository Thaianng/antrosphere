"""CDKG-01 scene 4.2 overlay: orbit ring (cyan) and ICBM arcs (amber) over the Earth frames from r7_globe.py --path
orbit_icbm_path, with the two speed cards, the "< 10%" line, the city fan and the half-hour card.

    python lib3d/scenes/orbit_icbm_overlay.py frames.json in_dir out_dir --font F.ttf"""
import sys, os, json, math, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import orbit_icbm_path as P
ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
a = ap.parse_args(); SS = 2
CYAN, AMBER = (120, 215, 255), (255, 196, 120)
def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))
def runs(pts, pose, W, H):
    out, cur = [], []
    for p in pts:
        q = None if P.hidden(p, pose) else P.project(p, pose, W, H)
        if q is None:
            if len(cur) > 1: out.append(cur)
            cur = []
        else: cur.append((q[0] * SS, q[1] * SS))
    if len(cur) > 1: out.append(cur)
    return out

def frame(T, img):
    W, H = img.size; pose = P.cam(T)
    glow = Image.new('RGB', (W * SS, H * SS), 0); gd = ImageDraw.Draw(glow)
    sharp = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); sd = ImageDraw.Draw(sharp)
    def path(pts, col, k, wc=2.6, wg=9, head=False):
        for run in runs(pts, pose, W, H):
            for i in range(len(run) - 1):
                f = (0.5 + 0.5 * (i / max(1, len(run) - 1)) ** 2) if head else 1.0
                gd.line([run[i], run[i + 1]], fill=tuple(int(c * f * k * 0.8) for c in col), width=int(wg * SS))
                sd.line([run[i], run[i + 1]], fill=(*col, int(255 * f * k)), width=int(wc * SS))
    def dot(p, col, k, r=6):
        if P.hidden(p, pose): return
        q = P.project(p, pose, W, H)
        if not q: return
        x, y = q[0] * SS, q[1] * SS; rr = r * SS
        gd.ellipse([x - 3 * rr, y - 3 * rr, x + 3 * rr, y + 3 * rr], fill=tuple(int(c * k) for c in col))
        sd.ellipse([x - rr * 0.7, y - rr * 0.7, x + rr * 0.7, y + rr * 0.7], fill=(255, 255, 250, int(255 * k)))
    # orbit: one lap drawn by a moving satellite, then the ring stays
    f = P.orbit_f(T)
    if f > 0:
        n = max(2, int(360 * f)); path([P.orbit_point(f * i / (n - 1)) for i in range(n)], CYAN, 0.9, wc=2.2, head=f < 1)
        if f < 1: dot(P.orbit_point(f), CYAN, 1.0)
    # the 10,000 km arc
    u = P.main_u(T)
    if u > 0:
        n = max(2, int(300 * u)); path([P.MAIN.point(u * i / (n - 1)) for i in range(n)], AMBER, 1.0, head=u < 1)
        if u < 1: dot(P.MAIN.point(u), AMBER, 1.0)
    for k, arc in enumerate(P.FAN):
        v = P.fan_u(T, k)
        if v <= 0: continue
        n = max(2, int(200 * v)); path([arc.point(v * i / (n - 1)) for i in range(n)], AMBER, 0.75, wc=1.8, wg=7, head=v < 1)
        if v >= 1: dot(P.mul(arc.B, P.R), AMBER, 0.8, r=4)
    g = glow.filter(ImageFilter.GaussianBlur(8 * SS)).resize((W, H), Image.LANCZOS)
    base = np.asarray(img.convert('RGB')).astype(np.float32); ga = np.asarray(g).astype(np.float32)
    img = Image.fromarray(np.clip(255 - (255 - base) * (1 - ga / 255 * 0.8), 0, 255).astype(np.uint8)).convert('RGBA')
    td = ImageDraw.Draw(sharp)
    def shadow_text(x, y, s, f, col, al, anchor):
        for ox, oy in ((0, 2), (2, 2), (-2, 2), (0, 3)): td.text((x + ox * SS, y + oy * SS), s, font=f, fill=(0, 0, 0, int(200 * al)), anchor=anchor)
        td.text((x, y), s, font=f, fill=(*col, int(255 * al)), anchor=anchor)
    def label(p, s, al, dx, dy, size=26, col=(255, 255, 255), anchor='ls', mark=True):
        if al <= 0 or P.hidden(p, pose): return
        q = P.project(p, pose, W, H)
        if not q: return
        x, y = q[0] * SS, q[1] * SS
        if mark: td.ellipse([x - 4 * SS, y - 4 * SS, x + 4 * SS, y + 4 * SS], fill=(*col, int(255 * al)))
        shadow_text(x + dx * SS, y + dy * SS, s, font(size), col, al, anchor)
    label(P.mul(P.PAD, P.R), 'Kazakhstan', fade(T, 289.8, 999), 14, 8, anchor='lm')
    label(P.orbit_point(0.62), 'quỹ đạo · 200 km', fade(T, 291.2, 305.3), 12, -10, size=22, col=CYAN, mark=False)
    label(P.mul(P.MAIN.B, P.R), 'Washington', fade(T, 300.4, 999), -14, -12, anchor='rs')
    # cards: two speeds side by side, then the gap, then half an hour
    def card(x, y, big, small, col, al, anchor='la'):
        if al <= 0: return
        shadow_text(x * SS, y * SS, big, font(64, 700), col, al, anchor); shadow_text(x * SS, (y + 74) * SS, small, font(26), (230, 230, 230), al, anchor)
    card(80, 380, '7,8 km/s', 'bay quanh quỹ đạo', CYAN, fade(T, 292.8, 305.3))
    card(80, 560, '7,2 km/s', 'đầu đạn 10.000 km', AMBER, fade(T, 299.8, 305.3))
    if fade(T, 302.4, 305.3) > 0: shadow_text(80 * SS, 700 * SS, 'chênh nhau chưa tới 10%', font(30, 600), (255, 255, 255), fade(T, 302.4, 305.3), 'la')
    card(80, 470, '≈ 30 phút', 'tới bất cứ đâu', AMBER, fade(T, 313.6, 999))
    img = Image.alpha_composite(img, sharp.resize((W, H), Image.LANCZOS))
    d = ImageDraw.Draw(img); d.text((W - 28, H - 26), 'minh hoạ', font=ImageFont.truetype(a.font, 20), fill=(255, 255, 255, 150), anchor='rs')
    return img.convert('RGB')

os.makedirs(a.dst, exist_ok=True)
for fr in json.load(open(a.frames)):
    name = os.path.basename(fr['out']); src = os.path.join(a.src, name); dst = os.path.join(a.dst, name)
    if os.path.exists(dst) or not os.path.exists(src): continue
    frame(fr['T'], Image.open(src)).save(dst); print('OVL', dst, flush=True)
