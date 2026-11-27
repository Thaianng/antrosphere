"""Kamchatka night shot, overlay: the warhead's incoming train, the burst, fragments and sparks with their glowing trains,
drawn over kamchatka_night.py frames with the same camera (kamchatka_path.py). Ends with a fade to black.

    python lib3d/scenes/kamchatka_overlay.py frames.json in_dir out_dir --font F.ttf"""
import sys, os, json, math, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kamchatka_path as K
ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
a = ap.parse_args(); SS = 2

def frame(T, img):
    W, H = img.size; pose = K.cam(T); t = T - K.T_B
    core = np.zeros((H * SS, W * SS, 3), np.float32); glow = np.zeros_like(core)
    ci = Image.new('RGB', (W * SS, H * SS)); gi = Image.new('RGB', (W * SS, H * SS)); cd, gd = ImageDraw.Draw(ci), ImageDraw.Draw(gi)
    def P(p):
        q = K.project(p, pose, W, H); return None if q is None else (q[0] * SS, q[1] * SS)
    def seg(p0, p1, inten, col, wc, wg):
        a_, b_ = P(p0), P(p1)
        if a_ is None or b_ is None or inten < 0.004: return
        c = tuple(int(min(255, 255 * inten * k)) for k in col)
        cd.line([a_, b_], fill=c, width=max(1, int(wc * SS))); gd.line([a_, b_], fill=c, width=max(1, int(wg * SS)))
    def train(pos, b_of, tnow, t0, dt=0.03, fresh=1.0, keep=5.0, keep_k=0.22, col=(1, 0.8, 0.55), wc=2.0, wg=10.0):
        ts = np.arange(max(t0, tnow - 6.0), tnow, dt)
        for s0 in ts:
            s1 = min(s0 + dt, tnow); b = b_of(s0)
            if b <= 0: continue
            age = tnow - s0; inten = b * (math.exp(-age / fresh) + keep_k * math.exp(-age / keep))
            fade_col = (col[0], col[1] * (0.6 + 0.4 * math.exp(-age / 0.8)), col[2] * (0.4 + 0.6 * math.exp(-age / 0.8)))   # trains cool to red
            seg(pos(s0), pos(s1), inten, fade_col, wc * (1 + 0.5 * min(age, 3)), wg)
    # incoming train (intact warhead, t < 0)
    train(K.incoming, lambda s: 1.0 if s < 0 else 0.0, min(t, 0.0) if t < 0 else t, -4.0, col=(1, 0.85, 0.6), wc=2.4, wg=14)
    # burst flash
    if t > 0:
        q = P(K.P_B); f = math.exp(-t / 0.3)
        if q and f > 0.01:
            r = (40 + 30 * t) * SS; gd.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=tuple(int(255 * f * k) for k in (1, 0.85, 0.65)))
    for kind, pos, tn, tb, pk, col in K.bodies(T):
        if tn <= 0: continue
        def b_of(s, tb=tb, pk=pk): return 0.0 if s < 0 or s > tb else pk * (1 - (s / tb) ** 3) * (0.75 + 0.25 * math.sin(s * 37 + pk * 11) ** 2)
        if kind == 'frag': train(pos, b_of, tn, 0.0, col=col, wc=2.0, wg=11)
        else: train(pos, b_of, tn, 0.0, fresh=0.25, keep_k=0.0, col=col, wc=1.2, wg=5)
        bh = b_of(tn)
        if bh > 0:                                          # glowing head
            q = P(pos(tn)); r = (3 + 5 * bh) * SS
            if q:
                cd.ellipse([q[0] - r * 0.5, q[1] - r * 0.5, q[0] + r * 0.5, q[1] + r * 0.5], fill=(255, 250, 235))
                gd.ellipse([q[0] - r * 3, q[1] - r * 3, q[0] + r * 3, q[1] + r * 3], fill=tuple(int(255 * bh * k) for k in col))
    c = np.asarray(ci.filter(ImageFilter.GaussianBlur(0.8 * SS)).resize((W, H), Image.LANCZOS)).astype(np.float32)
    g = np.asarray(gi.filter(ImageFilter.GaussianBlur(14 * SS)).resize((W, H), Image.LANCZOS)).astype(np.float32)
    g2 = np.asarray(gi.filter(ImageFilter.GaussianBlur(60 * SS)).resize((W, H), Image.LANCZOS)).astype(np.float32)
    base = np.asarray(img.convert('RGB')).astype(np.float32)
    add = c * 1.0 + g * 1.1 + g2 * 0.6
    out = 255 - (255 - base) * (1 - np.clip(add / 255, 0, 1))
    k = min(1.0, max(0.0, (K.T_END - 0.05 - T) / 0.8))      # fade to black for the chapter card
    out = out * k
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    if T < 251.0:                                            # reconstruction tag while the event is on screen
        d = ImageDraw.Draw(img); f = ImageFont.truetype(a.font, 20); d.text((W - 28, H - 26), 'tái dựng', font=f, fill=(200, 200, 200), anchor='rs')
    return img

os.makedirs(a.dst, exist_ok=True)
for fr in json.load(open(a.frames)):
    name = os.path.basename(fr['out']); src = os.path.join(a.src, name); dst = os.path.join(a.dst, name)
    if os.path.exists(dst) or not os.path.exists(src): continue
    frame(fr['T'], Image.open(src)).save(dst); print('OVL', dst, flush=True)
