"""Two big numbers on a star field, then a dive between them (CDKG-01 scene 0.3: "Câu trả lời nằm trong đúng một
con số"). The numbers appear, slide a little toward each other (they are close), and the camera pushes in between them
until they leave the frame and the stars streak; it ends on near-black for the cut to chapter 1.

    python lib3d/post/number_dive.py out_dir --font F.ttf --t0 24.6 --t1 36.45 [--a 7,8 --b 7,2] [--ta 25.4 --tb 26.0 --dive 27.2 --dark 33.6]"""
import os, math, argparse, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
ap = argparse.ArgumentParser(); ap.add_argument('dst'); ap.add_argument('--font', required=True)
ap.add_argument('--t0', type=float, default=24.6); ap.add_argument('--t1', type=float, default=36.45)
ap.add_argument('--a', default='7,8'); ap.add_argument('--b', default='7,2'); ap.add_argument('--unit', default='km/s')
ap.add_argument('--ta', type=float, default=25.4); ap.add_argument('--tb', type=float, default=26.0)
ap.add_argument('--dive', type=float, default=27.2); ap.add_argument('--dark', type=float, default=33.6)
ap.add_argument('--fps', type=int, default=24)
a = ap.parse_args(); W, H = 1920, 1080
CYAN, AMBER = (120, 215, 255), (255, 196, 120)
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def font(px, wt=700):
    f = ImageFont.truetype(a.font, max(4, int(px)))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
rnd = random.Random(7)
STARS = [(rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0.15, 1.0), rnd.random() ** 3) for _ in range(1400)]   # x, y, depth, brightness

def zoom(T):
    """camera push: 1 before the dive, accelerating to ~14x."""
    u = max(0.0, (T - a.dive) / (a.dark - a.dive)); return math.exp(2.65 * u ** 2.2)
def frame(T):
    z = zoom(T); zp = zoom(T - 1.0 / a.fps)
    img = Image.new('RGB', (W, H), 0); d = ImageDraw.Draw(img)
    # stars: each depth layer zooms by z**(1/depth-ish); streak from the previous frame's position
    for x, y, dep, br in STARS:
        k = z ** (0.35 / dep); kp = zp ** (0.35 / dep)
        px, py = W / 2 + x * W * 0.62 * k, H / 2 + y * W * 0.62 * k
        qx, qy = W / 2 + x * W * 0.62 * kp, H / 2 + y * W * 0.62 * kp
        if not (-50 < px < W + 50 and -50 < py < H + 50): continue
        v = int(60 + 195 * br); c = (v, v, min(255, v + 12))
        if abs(px - qx) + abs(py - qy) > 1.5: d.line([(qx, qy), (px, py)], fill=c, width=1 + int(br * 2))
        else: d.point((px, py), fill=c) if br < 0.5 else d.ellipse([px - 1, py - 1, px + 1, py + 1], fill=c)
    # numbers: drift toward the centre a little, then scale with the push
    al_a = ss((T - a.ta) / 0.6); al_b = ss((T - a.tb) / 0.6); near = ss((T - a.tb - 0.4) / 1.6)
    gap = 400 - 120 * near
    txt = Image.new('RGBA', (W, H), (0, 0, 0, 0)); td = ImageDraw.Draw(txt)
    for s, col, al, sx in ((a.a, CYAN, al_a, -1), (a.b, AMBER, al_b, 1)):
        if al <= 0: continue
        cx = W / 2 + sx * gap * z; cy = H / 2
        if not (-W < cx < 2 * W): continue
        f = font(230 * z); td.text((cx, cy), s, font=f, fill=(*col, int(255 * al)), anchor='mm')
        fu = font(34 * z, 500); td.text((cx, cy + 150 * z), a.unit, font=fu, fill=(220, 220, 220, int(200 * al)), anchor='mm')
    glow = txt.filter(ImageFilter.GaussianBlur(18)); img = Image.alpha_composite(img.convert('RGBA'), glow)
    img = Image.alpha_composite(img, txt).convert('RGB')
    if z > 1.05:                                                  # motion blur: radial smear growing with the push
        k = min(1.0, (z - 1.05) / 4); img = Image.blend(img, img.filter(ImageFilter.GaussianBlur(2 + 6 * k)), 0.5 * k)
    x = np.asarray(img).astype(np.float32)
    x *= min(1.0, (T - a.t0) / 0.25) * (1 - 0.85 * ss((T - a.dark + 0.8) / 1.2))       # in from the cut; down to near-black
    return Image.fromarray(np.clip(x, 0, 255).astype(np.uint8))

os.makedirs(a.dst, exist_ok=True); N = int(round((a.t1 - a.t0) * a.fps))
for i in range(N):
    out = os.path.join(a.dst, f'f{i:04d}.png')
    if not os.path.exists(out): frame(a.t0 + i / a.fps).save(out)
print('frames', N)
