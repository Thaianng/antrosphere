"""CDKG-01 scene 4.3 shot C overlay: Sputnik's orbit (one lap with a running minute clock), then its first day of ground
tracks sliding west; the passes over the US light up amber. Earth frames from r7_globe.py --path sputnik_orbit_path.

    python lib3d/scenes/sputnik_orbit_overlay.py frames.json in_dir out_dir --font F.ttf"""
import sys, os, json, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sputnik_orbit_path as P
ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
a = ap.parse_args(); SS = 2
CYAN, AMBER, PALE = (120, 215, 255), (255, 196, 120), (190, 215, 235)
def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))
TRACKS = [P.track(k, 480) for k in range(16)]
LAP_REV = 13                                                  # the lap shown: revolution 13, seen 35 deg off its plane (an open ellipse) and crossing the western US
LAP_ROT = -P.W_E * (LAP_REV + 0.5) * P.PERIOD
def lap_point(f): return P.rotz(P.inertial(P.PERIOD * f), LAP_ROT)
LAP = [lap_point(i / 599) for i in range(600)]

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
    def path(pts, col, k, wc=2.2, wg=8, head=False):
        n = len(pts)
        for run in runs(pts):
            for i in range(len(run) - 1):
                f = (0.45 + 0.55 * (i / max(1, len(run) - 1)) ** 2) if head else 1.0
                gd.line([run[i], run[i + 1]], fill=tuple(int(c * f * k * 0.8) for c in col), width=int(wg * SS))
                sd.line([run[i], run[i + 1]], fill=(*col, int(255 * f * k)), width=int(wc * SS))
    def dot(p, col, k, r=6):
        if P.hidden(p, pose): return
        q = P.project(p, pose, W, H)
        if not q: return
        x, y = q[0] * SS, q[1] * SS; rr = r * SS
        gd.ellipse([x - 3 * rr, y - 3 * rr, x + 3 * rr, y + 3 * rr], fill=tuple(int(c * k) for c in col))
        sd.ellipse([x - rr * 0.7, y - rr * 0.7, x + rr * 0.7, y + rr * 0.7], fill=(255, 255, 250, int(255 * k)))
    def ghost(pts, col, k):
        """the part behind the Earth: thin and faint, so the loop reads as closed (illustration)"""
        cur = []
        for p in pts + [None]:
            q = P.project(p, pose, W, H) if (p is not None and P.hidden(p, pose)) else None
            if q: cur.append((q[0] * SS, q[1] * SS)); continue
            if len(cur) > 1: sd.line(cur, fill=(*col, int(255 * 0.38 * k)), width=int(1.8 * SS))
            cur = []
    # 1) one lap of the (inertial) orbit with the satellite
    f = P.lap_f(T); rk = P.ring_fade(T)
    if f > 0 and rk > 0:
        n = max(2, int(600 * f)); ghost(LAP[:n], CYAN, rk)
        sp = lap_point(f)
        if f < 1 and P.hidden(sp, pose):
            q = P.project(sp, pose, W, H)
            if q: sd.ellipse([q[0] * SS - 4 * SS, q[1] * SS - 4 * SS, q[0] * SS + 4 * SS, q[1] * SS + 4 * SS], fill=(*CYAN, int(255 * 0.6 * rk)))
        n = max(2, int(600 * f)); path(LAP[:n], CYAN, 0.9 * rk, head=f < 1)
        if f < 1: dot(lap_point(f), CYAN, rk)
    # 2) a day of ground tracks, each one further west; US passes amber
    for k, tr in enumerate(TRACKS):
        u = P.track_u(T, k)
        if u <= 0: continue
        us = k in P.US_REVS; n = max(2, int(len(tr) * u))
        col, kk, wc = (AMBER, 1.0, 2.4) if us else (PALE, 0.42, 1.5)
        path(tr[:n], col, kk, wc=wc, wg=8 if us else 5, head=u < 1)
        if u < 1: dot(tr[n - 1], col, 1.0 if us else 0.6, r=5 if us else 3.5)
        if us and u < 1 and P.over_us(tr[n - 1]): dot(tr[n - 1], AMBER, 1.0, r=9)     # flash while it crosses the US
    g = glow.filter(ImageFilter.GaussianBlur(8 * SS)).resize((W, H), Image.LANCZOS)
    base = np.asarray(img.convert('RGB')).astype(np.float32); ga = np.asarray(g).astype(np.float32)
    img = Image.fromarray(np.clip(255 - (255 - base) * (1 - ga / 255 * 0.8), 0, 255).astype(np.uint8)).convert('RGBA')
    td = ImageDraw.Draw(sharp)
    def shadow_text(x, y, s, f_, col, al, anchor):
        for ox, oy in ((0, 2), (2, 2), (-2, 2), (0, 3)): td.text((x + ox * SS, y + oy * SS), s, font=f_, fill=(0, 0, 0, int(200 * al)), anchor=anchor)
        td.text((x, y), s, font=f_, fill=(*col, int(255 * al)), anchor=anchor)
    def label(p, s, al, dx, dy, size=26, col=(255, 255, 255), anchor='ls'):
        if al <= 0 or P.hidden(p, pose): return
        q = P.project(p, pose, W, H)
        if not q: return
        shadow_text(q[0] * SS + dx * SS, q[1] * SS + dy * SS, s, font(size), col, al, anchor)
    label(P.mul(P.ecef(39.5, -99.0), P.R), 'Mỹ', fade(T, 328.0, 999), 0, 0, size=30, anchor='mm')
    # the clock: minutes of the first lap, then it holds at 96
    al = fade(T, 324.9, 999)
    if al > 0:
        m = int(round(96 * P.lap_f(T)))
        shadow_text(80 * SS, 430 * SS, f'{m} phút', font(70, 700), CYAN, al, 'la')
        shadow_text(80 * SS, 512 * SS, 'một vòng Trái Đất', font(28), (230, 230, 230), al, 'la')
    img = Image.alpha_composite(img, sharp.resize((W, H), Image.LANCZOS))
    d = ImageDraw.Draw(img); d.text((W - 28, H - 26), 'minh hoạ · quỹ đạo thật ngày đầu', font=ImageFont.truetype(a.font, 20), fill=(255, 255, 255, 150), anchor='rs')
    return img.convert('RGB')

os.makedirs(a.dst, exist_ok=True)
for fr in json.load(open(a.frames)):
    name = os.path.basename(fr['out']); src = os.path.join(a.src, name); dst = os.path.join(a.dst, name)
    if os.path.exists(dst) or not os.path.exists(src): continue
    frame(fr['T'], Image.open(src)).save(dst); print('OVL', dst, flush=True)
