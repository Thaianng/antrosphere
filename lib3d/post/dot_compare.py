"""Two columns of people-dots on one baseline (CDKG-01 scene 1.3: at least 10,000 prisoners died building the V-2, about
5,000 people were killed by it). Each dot is a fixed number of people; the columns share a width so their heights compare
directly; the accent column fills first, then the grey one, then a level line from the short column's top runs across
to the tall one with a "× 2" mark. Optional background image (blurred, darkened) to stay with the photo before it.

    python lib3d/post/dot_compare.py out_dir --font F.ttf --t0 76.4 --t1 89.3 [--bg photo.jpg]
        [--a 10000 --b 5000 --per 50 --ta 77.0 --tb 80.6 --tx 84.5]
        [--la "≥ 10.000" --sa "chết khi làm ra nó" --lb "≈ 5.000" --sb "bị nó giết" --note "1 chấm = 50 người"]"""
import os, math, argparse, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
ap = argparse.ArgumentParser(); ap.add_argument('dst'); ap.add_argument('--font', required=True)
ap.add_argument('--t0', type=float, default=76.4); ap.add_argument('--t1', type=float, default=89.3); ap.add_argument('--bg')
ap.add_argument('--a', type=int, default=10000); ap.add_argument('--b', type=int, default=5000); ap.add_argument('--per', type=int, default=50)
ap.add_argument('--ta', type=float, default=77.0); ap.add_argument('--tb', type=float, default=80.6); ap.add_argument('--tx', type=float, default=84.5)
ap.add_argument('--la', default='≥ 10.000'); ap.add_argument('--sa', default='chết khi làm ra nó')
ap.add_argument('--lb', default='≈ 5.000'); ap.add_argument('--sb', default='bị nó giết')
ap.add_argument('--note', default='1 chấm = 50 người'); ap.add_argument('--fps', type=int, default=24)
ap.add_argument('--fade_in', type=float, default=0.6); ap.add_argument('--fade_out', type=float, default=0.0)
a = ap.parse_args(); W, H, SS = 1920, 1080, 2
CYAN, AMBER, GREY, WHITE = (120, 215, 255), (255, 196, 120), (150, 156, 166), (240, 240, 240)
def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))

COLS, PITCH, R0 = 10, 25, 8.4
NA, NB = a.a // a.per, a.b // a.per
BASE = 880; XA, XB = 650, 1070                                    # left edges of the two columns
def cell(x0, i): r, c = divmod(i, COLS); return x0 + c * PITCH + PITCH / 2, BASE - r * PITCH - PITCH / 2
rnd = random.Random(3)
ORDER_A = sorted(range(NA), key=lambda i: i // COLS + rnd.random() * 1.5)   # fills bottom-up, a little ragged
ORDER_B = sorted(range(NB), key=lambda i: i // COLS + rnd.random() * 1.5)
FILL = 1.8
bg = None
if a.bg:
    im = ImageOps.fit(ImageOps.exif_transpose(Image.open(a.bg)).convert('RGB'), (W, H))
    bg = np.asarray(im.filter(ImageFilter.GaussianBlur(14))).astype(np.float32) * 0.22

def frame(T):
    img = Image.new('RGB', (W * SS, H * SS), 0) if bg is None else Image.fromarray(bg.astype(np.uint8)).resize((W * SS, H * SS))
    glow = Image.new('RGB', (W * SS, H * SS), 0); gd = ImageDraw.Draw(glow)
    sharp = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); sd = ImageDraw.Draw(sharp)
    def st(x, y, s, f_, col, al, anchor='la'):
        if al <= 0.004 or not s: return
        bb = sd.textbbox((x, y), s, font=f_, anchor=anchor); p = 8 * SS
        x0_, y0_ = max(0, int(bb[0] - p)), max(0, int(bb[1] - p))
        L = Image.new('RGBA', (int(bb[2] + p) - x0_, int(bb[3] + p) - y0_), (0, 0, 0, 0)); ld = ImageDraw.Draw(L)
        ld.text((x - x0_, y - y0_ + 2 * SS), s, font=f_, fill=(0, 0, 0, int(200 * al)), anchor=anchor)
        ld.text((x - x0_, y - y0_), s, font=f_, fill=(*col, int(255 * al)), anchor=anchor)
        sharp.alpha_composite(L, (x0_, y0_))
    def dots(x0, order, n, t0, col, k_glow):
        for j, i in enumerate(order):
            k = ss((T - t0 - FILL * j / n) / 0.25)
            if k <= 0: continue
            x, y = cell(x0, i); r = R0 * (0.6 + 0.4 * k) * SS; x *= SS; y *= SS
            sd.ellipse([x - r, y - r, x + r, y + r], fill=(*col, int(255 * k)))
            if k_glow: gd.ellipse([x - 2 * r, y - 2 * r, x + 2 * r, y + 2 * r], fill=tuple(int(c * 0.35 * k * k_glow) for c in col))
    # baseline
    bk = ss((T - a.t0 - 0.2) / 0.5)
    sd.line([(XA - 30) * SS, (BASE + 6) * SS, (XB + COLS * PITCH + 30) * SS, (BASE + 6) * SS], fill=(200, 200, 200, int(120 * bk)), width=2 * SS)
    dots(XA, ORDER_A, NA, a.ta, AMBER, 1.0); dots(XB, ORDER_B, NB, a.tb, GREY, 0.0)
    rows_a, rows_b = math.ceil(NA / COLS), math.ceil(NB / COLS)
    cxA, cxB = XA + COLS * PITCH / 2, XB + COLS * PITCH / 2
    ya, yb = BASE - rows_a * PITCH, BASE - rows_b * PITCH
    st(cxA * SS, (ya - 26) * SS, a.la, font(62, 700), AMBER, ss((T - a.ta - 0.6) / 0.5), 'ms')
    st(cxA * SS, (BASE + 30) * SS, a.sa, font(28), WHITE, ss((T - a.ta - 0.6) / 0.5), 'ma')
    st(cxB * SS, (yb - 26) * SS, a.lb, font(62, 700), (225, 228, 235), ss((T - a.tb - 0.6) / 0.5), 'ms')
    st(cxB * SS, (BASE + 30) * SS, a.sb, font(28), WHITE, ss((T - a.tb - 0.6) / 0.5), 'ma')
    # level line from the short column's top across the tall one, then "× 2"
    xk = ss((T - a.tx) / 0.8)
    if xk > 0:
        x1 = XB + COLS * PITCH + 10; x0 = x1 - (x1 - (XA - 14)) * xk
        sd.line([x0 * SS, (yb - 2) * SS, x1 * SS, (yb - 2) * SS], fill=(*CYAN, 230), width=2 * SS)
        bx = XA - 34; bk2 = ss((T - a.tx - 0.7) / 0.5)
        if bk2 > 0:                                               # bracket on the left: base -> level, level -> top
            for y0, y1 in ((BASE, yb), (yb, ya)):
                sd.line([bx * SS, (y0 - 3) * SS, bx * SS, (y1 + 3) * SS], fill=(*CYAN, int(230 * bk2)), width=2 * SS)
                for y in (y0 - 3, y1 + 3): sd.line([bx * SS, y * SS, (bx + 10) * SS, y * SS], fill=(*CYAN, int(230 * bk2)), width=2 * SS)
            st((bx - 22) * SS, (ya + yb) / 2 * SS, '× 2', font(64, 700), CYAN, bk2, 'rm')
    st(80 * SS, (H - 60) * SS, a.note, font(22, 500), (200, 200, 200), 0.8 * ss((T - a.ta) / 0.5), 'ls')
    g = glow.filter(ImageFilter.GaussianBlur(5 * SS))
    base = np.asarray(img).astype(np.float32); ga = np.asarray(g).astype(np.float32)
    img = Image.fromarray(np.clip(255 - (255 - base) * (1 - ga / 255 * 0.8), 0, 255).astype(np.uint8)).convert('RGBA')
    img = Image.alpha_composite(img, sharp).resize((W, H), Image.LANCZOS).convert('RGB')
    x = np.asarray(img).astype(np.float32)
    k = min(1.0, (T - a.t0) / a.fade_in) if a.fade_in > 0 else 1.0
    if a.fade_out > 0: k *= min(1.0, (a.t1 - T) / a.fade_out)
    return Image.fromarray(np.clip(x * max(0.0, k), 0, 255).astype(np.uint8))

os.makedirs(a.dst, exist_ok=True); N = int(round((a.t1 - a.t0) * a.fps))
for i in range(N):
    out = os.path.join(a.dst, f'f{i:04d}.png')
    if not os.path.exists(out): frame(a.t0 + i / a.fps).save(out)
print('frames', N)
