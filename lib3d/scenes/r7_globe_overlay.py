"""R-7 globe shot, overlay: draws the illustrative arcs, the warhead, labels and the Hoang Sa / Truong Sa marks (whenever
Vietnam faces the camera) over the Earth frames from r7_globe.py, using the same camera (r7_globe_path.py).

    python lib3d/scenes/r7_globe_overlay.py frames.json in_dir out_dir --font F.ttf [--side 1|-1] [--tilt deg]
frames.json: [{T, out}] as rendered by r7_globe.py; reads <in_dir>/<basename>, writes <out_dir>/<basename>."""
import sys, os, json, math, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import r7_globe_path as G

ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
ap.add_argument('--side', type=float, default=G.SIDE); ap.add_argument('--tilt', type=float, default=G.TILT)
a = ap.parse_args(); G.SIDE, G.TILT = a.side, a.tilt
SS = 2                                                    # supersampling for anti-aliased lines

def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))

def polyline(pts, pose, W, H):
    """screen runs of visible points (split where hidden or behind)."""
    runs, cur = [], []
    for p in pts:
        q = None if G.hidden(p, pose) else G.project(p, pose, W, H)
        if q is None:
            if len(cur) > 1: runs.append(cur)
            cur = []
        else: cur.append((q[0] * SS, q[1] * SS))
    if len(cur) > 1: runs.append(cur)
    return runs

TEX = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'earth', 'tex')
BM = np.asarray(Image.open(os.path.join(TEX, 'earth07.webp')).convert('RGB')).astype(np.float32) / 255
CL = np.asarray(Image.open(os.path.join(TEX, 'clouds8k.webp')).convert('L').resize((BM.shape[1], BM.shape[0]), Image.BILINEAR)).astype(np.float32) / 255
def night(pose, W, H):
    """moonlit night side (dim, blue): the real night is black and Kamchatka would float in empty space. An aid, not
    physics: only where the plate is in shadow. Returns RGB float (0..255) to add."""
    pos, rt, up, fw = [np.array(v) for v in pose]; F = W / 2 * G.LENS / 18.0
    xs = (np.arange(W) + 0.5 - W / 2) / F; ys = (np.arange(H) + 0.5 - H / 2) / F
    d = fw[None, None, :] + xs[None, :, None] * rt[None, None, :] - ys[:, None, None] * up[None, None, :]
    d /= np.linalg.norm(d, axis=2, keepdims=True)
    b = d @ pos; c = pos @ pos - G.R ** 2; disc = b * b - c; hit = disc > 0
    t = -b - np.sqrt(np.maximum(disc, 0)); p = pos[None, None, :] + t[..., None] * d; n = p / G.R
    lat = np.arcsin(np.clip(n[..., 2], -1, 1)); lon = np.arctan2(n[..., 1], n[..., 0])
    u = ((lon / (2 * np.pi) + 0.5) * BM.shape[1]).astype(int) % BM.shape[1]; v = np.clip(((0.5 - lat / np.pi) * BM.shape[0]).astype(int), 0, BM.shape[0] - 1)
    col = BM[v, u] * 0.7 + CL[v, u][..., None] * 0.6
    mu = n @ np.array(G.SUN); w = np.clip((0.02 - mu) / 0.18, 0, 1); w = w * w * (3 - 2 * w)
    view = np.clip(-(n * d).sum(2), 0, 1); rim = np.exp(-view / 0.08) * 0.9
    lum = (col.mean(2, keepdims=True) * 0.5 + col * 0.5) * np.array([0.55, 0.68, 1.0]) * 0.10 + rim[..., None] * np.array([0.10, 0.16, 0.32])
    return np.where(hit[..., None], lum * w[..., None] * 255, 0)

VN_MARKS = [('Hoàng Sa (Việt Nam)', 16.5, 112.0), ('Trường Sa (Việt Nam)', 10.0, 114.0)]
def frame(T, img):
    W, H = img.size; pose = G.cam(T)
    glow = Image.new('RGB', (W * SS, H * SS), 0); gd = ImageDraw.Draw(glow)
    sharp = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); sd = ImageDraw.Draw(sharp)
    k = fade(T, G.T0, 999, 0.5)
    # ground track (faint dashes on the surface under the R-7 arc)
    s1 = G.r7_s(T)
    if s1 > 0:
        n = max(2, int(200 * s1)); gt = [G.mul(G.norm(G.slerp(G.PAD, G.KURA, s1 * i / (n - 1))), G.R) for i in range(n)]
        for run in polyline(gt, pose, W, H):
            for i in range(0, len(run) - 1, 2): sd.line([run[i], run[i + 1]], fill=(255, 255, 255, int(70 * k)), width=2 * SS)
        # the arc, brighter toward the warhead
        n = max(2, int(400 * s1)); arc = [G.r7_point(s1 * i / (n - 1)) for i in range(n)]
        for run in polyline(arc, pose, W, H):
            for i in range(len(run) - 1):
                f = 0.45 + 0.55 * (i / max(1, len(run) - 1)) ** 2
                col = (int(255 * f * k), int(214 * f * k), int(150 * f * k))
                gd.line([run[i], run[i + 1]], fill=col, width=9 * SS); sd.line([run[i], run[i + 1]], fill=(255, 236, 205, int(255 * f * k)), width=int(2.6 * SS))
        if T < G.T_ARR + 0.6:                              # warhead
            q = G.project(G.r7_point(s1), pose, W, H)
            if q and not G.hidden(G.r7_point(s1), pose):
                x, y = q[0] * SS, q[1] * SS; r = 7 * SS; gd.ellipse([x - 3 * r, y - 3 * r, x + 3 * r, y + 3 * r], fill=(255, 200, 130))
                sd.ellipse([x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7], fill=(255, 255, 245, 255))
    if T > G.T_ARR:                                       # arrival: a ring at the target
        u = (T - G.T_ARR) / 1.4
        if u < 1:
            q = G.project(G.mul(G.KURA, G.R), pose, W, H)
            if q: x, y = q[0] * SS, q[1] * SS; r = (8 + 60 * u) * SS; sd.ellipse([x - r, y - r, x + r, y + r], outline=(255, 230, 190, int(230 * (1 - u))), width=3 * SS)
    s2 = G.v2_s(T)
    if s2 > 0:                                            # V-2, same pad, same heading, for scale
        n = 60; arc = [G.v2_point(s2 * i / (n - 1)) for i in range(n)]
        for run in polyline(arc, pose, W, H):
            gd.line(run, fill=(255, 90, 40), width=9 * SS); sd.line(run, fill=(255, 120, 70, 255), width=int(3 * SS))
    # glow pass
    g = glow.filter(ImageFilter.GaussianBlur(9 * SS)).resize((W, H), Image.LANCZOS)
    base = np.asarray(img.convert('RGB')).astype(np.float32) + night(pose, W, H); ga = np.asarray(g).astype(np.float32)
    out = 255 - (255 - base) * (1 - ga / 255 * 0.75)
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).convert('RGBA')
    # labels
    td = ImageDraw.Draw(sharp)
    def label(p, text, al, dx=14, dy=-14, size=26, col=(255, 255, 255), dot=True, anchor='ls'):
        if al <= 0 or G.hidden(p, pose): return
        q = G.project(p, pose, W, H)
        if not q: return
        x, y = q[0] * SS, q[1] * SS
        if dot: td.ellipse([x - 4 * SS, y - 4 * SS, x + 4 * SS, y + 4 * SS], fill=(*col, int(255 * al)))
        f = font(size)
        for ox, oy in ((0, 2), (2, 2), (-2, 2), (0, 3)): td.text((x + dx * SS + ox * SS, y + dy * SS + oy * SS), text, font=f, fill=(0, 0, 0, int(200 * al)), anchor=anchor)
        td.text((x + dx * SS, y + dy * SS), text, font=f, fill=(*col, int(255 * al)), anchor=anchor)
    label(G.mul(G.PAD, G.R), 'Kazakhstan', fade(T, 225.9, 999), dx=-16, dy=8, anchor='rm')
    label(G.mul(G.KURA, G.R), 'Kamchatka', fade(T, 230.0, 999), dx=-16, dy=-16, anchor='rs')
    label(G.r7_point(0.5), '≈ 6.000 km', fade(T, 227.0, 999) * (1 if s1 >= 0.5 else 0), dx=0, dy=-22, size=40, dot=False, anchor='ms')
    label(G.v2_point(0.5), 'V-2 · 320 km', fade(T, 233.2, 237.0), dx=6, dy=26, size=24, col=(255, 150, 110), dot=False, anchor='lt')
    for name, la, lo in VN_MARKS:
        label(G.mul(G.ecef(la, lo), G.R), name, k, dx=10, dy=6, size=18, col=(235, 235, 235), anchor='lm')
    img = Image.alpha_composite(img, sharp.resize((W, H), Image.LANCZOS))
    d = ImageDraw.Draw(img); f = ImageFont.truetype(a.font, 20)
    d.text((W - 28, H - 26), 'minh hoạ', font=f, fill=(255, 255, 255, 150), anchor='rs')
    return img.convert('RGB')

os.makedirs(a.dst, exist_ok=True)
for fr in json.load(open(a.frames)):
    name = os.path.basename(fr['out']); src = os.path.join(a.src, name); dst = os.path.join(a.dst, name)
    if os.path.exists(dst) or not os.path.exists(src): continue
    frame(fr['T'], Image.open(src)).save(dst); print('OVL', dst, flush=True)
