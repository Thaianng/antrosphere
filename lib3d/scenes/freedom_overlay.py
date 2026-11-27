"""CDKG-01 scene 5.2 overlay: US / USSR outlines (Natural Earth 110m), the illustrative spy orbit that turns into a calm
science orbit above the edge of the atmosphere, then Sputnik's passes over the US piling up with a counter.
Earth frames from r7_globe.py --path freedom_path.

    python lib3d/scenes/freedom_overlay.py frames.json in_dir out_dir --font F.ttf"""
import sys, os, json, math, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import freedom_path as P
from r7_globe_path import R, add, sub, mul, dot, cross, norm, ecef, project, hidden
ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
a = ap.parse_args(); SS = 2
CYAN, AMBER, RED, PALE = (120, 215, 255), (255, 196, 120), (255, 105, 90), (215, 220, 230)
def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))
def mix(c0, c1, k): return tuple(int(x + (y - x) * k) for x, y in zip(c0, c1))
USSR = [P.pts(l) for l in P.USSR_LINES]; USA = [P.pts(l) for l in P.USA_LINES]
SPY = [P.spy_point(i / 719) for i in range(720)]

def frame(T, img):
    W, H = img.size; pose = P.cam(T); shotA = T < P.T_CUT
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
    def path(pts, col, k, wc=2.0, wg=7, gk=0.8):
        if k <= 0: return
        for run in runs(pts):
            if wg: gd.line(run, fill=tuple(int(c * k * gk) for c in col), width=int(wg * SS))
            sd.line(run, fill=(*col, int(255 * k)), width=max(1, int(wc * SS)))
    def dot_(p, col, k, r=6):
        if k <= 0 or hidden(p, pose): return
        q = project(p, pose, W, H)
        if not q: return
        x, y, rr = q[0] * SS, q[1] * SS, r * SS
        gd.ellipse([x - 3 * rr, y - 3 * rr, x + 3 * rr, y + 3 * rr], fill=tuple(int(c * k) for c in col))
        sd.ellipse([x - rr * 0.7, y - rr * 0.7, x + rr * 0.7, y + rr * 0.7], fill=(255, 255, 250, int(255 * k)))
    td = sd
    def st(x, y, s, f_, col, al, anchor):
        for ox, oy in ((0, 2), (2, 2), (-2, 2), (0, 3)): td.text((x + ox * SS, y + oy * SS), s, font=f_, fill=(0, 0, 0, int(200 * al)), anchor=anchor)
        td.text((x, y), s, font=f_, fill=(*col, int(255 * al)), anchor=anchor)
    def label(p, s, al, dx=0, dy=0, size=28, col=(255, 255, 255), anchor='mm'):
        if al <= 0 or hidden(p, pose): return
        q = project(p, pose, W, H)
        if q: st(q[0] * SS + dx * SS, q[1] * SS + dy * SS, s, font(size), col, al, anchor)
    if shotA:
        al = fade(T, 381.3, 999, 0.8); alarm = P.alarm(T); calm = P.calm(T)
        bcol = mix(RED, PALE, calm); acol = mix(AMBER, PALE, calm)
        kb = al * (1.0 - 0.55 * calm) * (1 + 0.6 * alarm * (0.5 + 0.5 * math.sin(T * 9)))
        for l in USSR: path(l, bcol, min(1, kb), wc=1.8, wg=6)
        for l in USA: path(l, acol, min(1, al * (1.0 - 0.55 * calm)), wc=1.8, wg=6)
        label(mul(ecef(52.0, 42.0), R), 'Liên Xô', al * (1 - 0.6 * calm), size=30)
        label(mul(ecef(40.0, -100.0), R), 'Mỹ', al * (1 - 0.6 * calm), size=30)
        # the edge of the atmosphere (~100 km) as a thin line on the limb
        ak = P.atm_k(T)
        if ak > 0:
            C = pose[0]; d = math.sqrt(dot(C, C)); n = mul(C, 1 / d); r = R + P.H_ATM
            u = norm(cross(n, [0, 0, 1])); v = cross(n, u); c0 = mul(n, r * r / d); rad = math.sqrt(r * r - r ** 4 / d ** 2)
            sil = [add(c0, add(mul(u, rad * math.cos(t)), mul(v, rad * math.sin(t)))) for t in np.linspace(0, 2 * math.pi, 721)]
            qs = [project(p, pose, W, H) for p in sil]
            line = [(q[0] * SS, q[1] * SS) for q in qs if q]
            gd.line(line, fill=tuple(int(c * ak * 0.5) for c in CYAN), width=int(6 * SS)); sd.line(line, fill=(*CYAN, int(150 * ak)), width=int(1.2 * SS))
        # the orbit: neutral -> red while "legal?" -> calm cyan
        f = P.ring_f(T); rcol = mix(mix(PALE, RED, alarm), CYAN, calm)
        if f > 0:
            n = max(2, int(720 * f)); path(SPY[:n], rcol, 0.95, wc=2.4, wg=9)
            dot_(P.spy_point(P.sat_f(T)), rcol, fade(T, 386.3, 999, 0.4))
        lab = 'vệ tinh do thám (dự kiến)' if calm < 0.5 else 'vệ tinh khoa học'
        lk = fade(T, 384.4, 393.4) if calm < 0.5 else fade(T, 394.6, 401.7)
        label(P.spy_point(P.sat_f(T)), lab, lk, dx=24, dy=-10, size=26, col=rcol, anchor='ls')
        label(P.spy_point(0.43, P.H_SPY + 900), 'rìa khí quyển · ~100 km', P.atm_k(T) * fade(T, 396.8, 401.7), size=24, col=CYAN)
        note = 'minh hoạ'
    else:
        for l in USA: path(l, AMBER, 0.55, wc=1.6, wg=0)
        RU = P.runs(); n = P.runs_shown(T)
        for i, (t, run) in enumerate(RU[:n]):
            recent = i >= n - 6
            path(run, AMBER, 0.95 if recent else 0.22, wc=2.0 if recent else 1.1, wg=6 if recent else 0, gk=0.6)
        if 0 < n < len(RU): dot_(RU[n - 1][1][-1], AMBER, 1.0, r=5)
        al = fade(T, 402.1, 999, 0.4)
        if al > 0:
            shown = n if n < len(RU) else 560
            st(80 * SS, 410 * SS, f'≈ {shown} lần' if n >= len(RU) else f'{shown} lần', font(70, 700), CYAN, al, 'la')
            st(80 * SS, 492 * SS, 'Sputnik bay qua nước Mỹ', font(28), (230, 230, 230), al, 'la')
            st(80 * SS, 530 * SS, 'trong 92 ngày trên quỹ đạo', font(28), (230, 230, 230), al, 'la')
        note = 'minh hoạ · ước tính từ quỹ đạo, bỏ qua lực cản'
    g = glow.filter(ImageFilter.GaussianBlur(7 * SS)).resize((W, H), Image.LANCZOS)
    base = np.asarray(img.convert('RGB')).astype(np.float32); ga = np.asarray(g).astype(np.float32)
    img = Image.fromarray(np.clip(255 - (255 - base) * (1 - ga / 255 * 0.8), 0, 255).astype(np.uint8)).convert('RGBA')
    img = Image.alpha_composite(img, sharp.resize((W, H), Image.LANCZOS))
    d = ImageDraw.Draw(img); d.text((W - 28, H - 26), note, font=ImageFont.truetype(a.font, 20), fill=(255, 255, 255, 150), anchor='rs')
    return img.convert('RGB')

os.makedirs(a.dst, exist_ok=True)
for fr in json.load(open(a.frames)):
    name = os.path.basename(fr['out']); src = os.path.join(a.src, name); dst = os.path.join(a.dst, name)
    if os.path.exists(dst) or not os.path.exists(src): continue
    frame(fr['T'], Image.open(src)).save(dst); print('OVL', dst, flush=True)
