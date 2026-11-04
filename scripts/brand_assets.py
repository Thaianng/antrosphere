#!/usr/bin/env python3
"""Channel identity, drawn from one diamond-ring eclipse: avatar, logo for burn-in and the YouTube watermark, YouTube banner, Facebook cover.

Usage: python scripts/brand_assets.py   (needs numpy and pillow; writes brand/)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'brand'
FONT = ROOT / 'videos/NEU/NEU-01/assets/fonts/SpaceGrotesk.ttf'
BEAD_ANGLE = np.radians(38)


def eclipse(w, h, cx, cy, radius, seed=5, supersample=2):
    """Linear-light eclipse on a dark starfield, with the Moon's disc of the given radius in output pixels."""
    W, H = w * supersample, h * supersample
    y, x = np.mgrid[0:H, 0:W]
    X, Y = (x + .5) / supersample - cx, cy - (y + .5) / supersample
    r, a = np.hypot(X, Y), np.arctan2(Y, X)
    img = np.zeros((H, W, 3), np.float32)
    img[..., 0], img[..., 1], img[..., 2] = .0006, .001, .0028
    g = np.random.default_rng(seed)
    for _ in range(int(w * h / 6000)):
        px, py, s = g.integers(0, W - 8), g.integers(0, H - 8), g.integers(1, 3) * supersample
        img[py:py + s, px:px + s] += g.uniform(.05, .6)
    q = np.clip(r / radius, 1, None)
    streams = .5 + .5 * np.sin(a * 7 + np.sin(a * 3) * 2) * np.sin(a * 13 + 1) + .5 * np.abs(np.sin(a)) ** 6
    corona = (q ** -10 * 1.9 + q ** -5 * .42 * streams) * np.clip((2.3 - q) / 1.1, 0, 1)
    img += corona[..., None] * np.array([.82, .9, 1.])
    bx, by = radius * 1.05 * np.cos(BEAD_ANGLE), radius * 1.05 * np.sin(BEAD_ANGLE)
    dx, dy = X - bx, Y - by
    d = np.hypot(dx, dy) / radius
    lx, ly = np.abs(dx) / radius, np.abs(dy) / radius
    flare = np.exp(-(d / .1) ** 1.3) * 6 + np.exp(-d / .3) * .5 + np.exp(-ly / .009) * np.exp(-lx / .55) * .9 + np.exp(-lx / .009) * np.exp(-ly / .4) * .7
    img += flare[..., None] * np.array([1, .9, .72])
    img *= np.clip((radius - r) * .9 / supersample * supersample, 0, 1)[..., None] * -1 + 1
    img = np.clip(img, 0, 1) ** (1 / 2.2)
    return Image.fromarray((img * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)


def logo():
    """White ring with the bead on transparent ground: reads at 40 px and leaves the frame clear."""
    W = 1200
    a = Image.new('L', (W, W), 0)
    g = ImageDraw.Draw(a)
    g.ellipse((230, 230, 970, 970), outline=255, width=46)
    cx, cy = 600 + 370 * np.cos(BEAD_ANGLE), 600 - 370 * np.sin(BEAD_ANGLE)
    g.ellipse((cx - 92, cy - 92, cx + 92, cy + 92), fill=255)
    return Image.merge('RGBA', (*[Image.new('L', (300, 300), 255)] * 3, a.resize((300, 300), Image.LANCZOS)))


def titled(w, h, cx, cy, radius, tx, ty, size):
    im = eclipse(w, h, cx, cy, radius)
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(str(FONT), size)
    try:
        f.set_variation_by_axes([700])
    except OSError:
        pass
    d.text((tx, ty), 'MỘT CHÚT VŨ TRỤ', font=f, fill=(242, 245, 250), anchor='lm')
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    eclipse(1024, 1024, 512, 512, 255).save(OUT / 'avatar.png')
    logo().save(OUT / 'logo.png')
    # YouTube: 2560x1440, everything inside the 1546x423 band that every device shows.
    titled(2560, 1440, 960, 720, 120, 1140, 720, 92).convert('RGB').save(OUT / 'youtube-banner.jpg', quality=92)
    # Facebook: 1640x624; phones crop the sides, so the pair stays near the middle.
    titled(1640, 624, 410, 312, 110, 590, 312, 92).convert('RGB').save(OUT / 'facebook-cover.jpg', quality=92)
    print('wrote', OUT)


if __name__ == '__main__':
    main()
