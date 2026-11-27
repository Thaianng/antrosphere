"""CDKG-01 scene 4.4 overlay for every shot: bloom on bright points (the moving light at dawn), the place/date line,
the size cards (26 m core stage, 58 cm Sputnik), the "tái dựng" tag and the whip-pan smear at the end of B3.

    python lib3d/scenes/us_pass_overlay.py frames.json in_dir out_dir --font F.ttf"""
import os, json, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
ap.add_argument('--lift', type=float, default=1.0, help='gamma lift (>1 brighter shadows)')
a = ap.parse_args(); SS = 2
CYAN = (120, 215, 255)
def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))
CARDS = [(338.55, 341.65, '26 m', 'tầng lõi R-7'), (342.0, 345.6, '58 cm', 'Sputnik')]
WHIP0, WHIP1 = 353.45, 353.9

def frame(T, img):
    W, H = img.size
    x = np.asarray(img.convert('RGB')).astype(np.float32) / 255
    if a.lift != 1.0: x = x ** (1 / a.lift)
    # bloom: only the brightest points (the light in the dawn sky, sun glints)
    hi = np.clip((x.max(axis=2, keepdims=True) - 0.82) / 0.18, 0, 1) * x
    hb = np.asarray(Image.fromarray((hi * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))).astype(np.float32) / 255
    hw = np.asarray(Image.fromarray((hi * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(28))).astype(np.float32) / 255
    x = 1 - (1 - x) * (1 - hb * 0.9) * (1 - hw * 0.6)
    # whip pan: horizontal smear growing then gone at the cut
    w = max(0.0, min(1.0, (T - WHIP0) / (WHIP1 - WHIP0)))
    if w > 0:
        n = int(2 + 90 * w * w); acc = np.zeros_like(x)
        for k in range(n): acc += np.roll(x, -int(k * 3 * (1 + 2 * w)), axis=1)
        x = acc / n
    img = Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8)).convert('RGBA')
    sharp = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); td = ImageDraw.Draw(sharp)
    def shadow_text(px, py, s, f_, col, al, anchor):
        for ox, oy in ((0, 2), (2, 2), (-2, 2), (0, 3)): td.text((px + ox * SS, py + oy * SS), s, font=f_, fill=(0, 0, 0, int(200 * al)), anchor=anchor)
        td.text((px, py), s, font=f_, fill=(*col, int(255 * al)), anchor=anchor)
    al = fade(T, 332.1, 335.05, 0.5)
    if al > 0: shadow_text(80 * SS, 90 * SS, 'Mỹ · rạng sáng, tháng 10/1957', font(30), (235, 235, 235), al, 'la')
    for t0, t1, big, small in CARDS:
        al = fade(T, t0, t1)
        if al > 0:
            shadow_text(80 * SS, 430 * SS * H / 1080, big, font(70, 700), CYAN, al, 'la')
            shadow_text(80 * SS, 512 * SS * H / 1080, small, font(28), (230, 230, 230), al, 'la')
    img = Image.alpha_composite(img, sharp.resize((W, H), Image.LANCZOS))
    if w < 0.5:
        d = ImageDraw.Draw(img); d.text((W - 28, H - 26), 'tái dựng', font=ImageFont.truetype(a.font, 20), fill=(255, 255, 255, int(150 * (1 - 2 * w))), anchor='rs')
    return img.convert('RGB')

os.makedirs(a.dst, exist_ok=True)
for fr in json.load(open(a.frames)):
    name = os.path.basename(fr['out']); src = os.path.join(a.src, name); dst = os.path.join(a.dst, name)
    if os.path.exists(dst) or not os.path.exists(src): continue
    frame(fr['T'], Image.open(src)).save(dst); print('OVL', dst, flush=True)
