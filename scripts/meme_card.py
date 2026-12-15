#!/usr/bin/env python3
"""Photo-post card for the Facebook page (4:5, 1080x1350): a real photo full-bleed, a big meme headline on top,
one fact number at the bottom, credit + channel logo. Text sits on soft dark gradients, never on a flat box.

    python scripts/meme_card.py spec.json            # spec = one card {...} or a list of cards
Card keys: img, out, top (headline, '\\n' allowed), num (big number), sub (one line under it), credit,
           focus [fx, fy] (0..1 crop centre, default .5 .5), zoom (default 1), note (small "minh hoạ"-type tag, optional),
           top_size (px, default auto), grade (saturation boost, default 1.15)
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
FONT = 'C:/space_web/videos/SAO-THO/TT-09/assets/fonts/SpaceGrotesk.ttf'
LOGO = ROOT / 'brand/logo.png'
W, H = 1080, 1350
CYAN, YEL = (120, 215, 255), (255, 214, 90)
_f = {}


def font(px, wt=700):
    if (px, wt) not in _f:
        f = ImageFont.truetype(FONT, px)
        try: f.set_variation_by_axes([wt])
        except Exception: pass
        _f[(px, wt)] = f
    return _f[(px, wt)]


def wrap(d, text, f, maxw):
    out = []
    for para in text.split('\n'):
        line = ''
        for w in para.split():
            t = (line + ' ' + w).strip()
            if d.textlength(t, font=f) <= maxw or not line: line = t
            else: out.append(line); line = w
        out.append(line)
    return out


def cover(im, fx, fy, zoom):
    s = max(W / im.width, H / im.height) * zoom
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = min(max(0, round(im.width * fx - W / 2)), im.width - W); y = min(max(0, round(im.height * fy - H / 2)), im.height - H)
    return im.crop((x, y, x + W, y + H))


def gradient(h, top=True, a=210):
    g = Image.new('L', (1, h))
    for i in range(h):
        u = i / (h - 1); u = 1 - u if top else u
        g.putpixel((0, i), int(a * (u ** 1.6)))
    return g.resize((W, h))


def card(c):
    im = Image.open(c['img']).convert('RGB')
    im = cover(im, *c.get('focus', [.5, .5]), c.get('zoom', 1.0))
    im = ImageEnhance.Color(im).enhance(c.get('grade', 1.15)); im = ImageEnhance.Contrast(im).enhance(1.05)
    img = im.convert('RGBA'); d0 = ImageDraw.Draw(img)
    # headline
    ts = c.get('top_size') or 0
    lines = []
    for px in ([ts] if ts else [84, 78, 72, 68, 64, 60, 56, 52]):   # largest size with <= 4 lines and no orphan word
        lines = wrap(d0, c['top'], font(px), W - 120)
        if len(lines) <= 4 and all(len(l) > 6 for l in lines): ts = px; break
    else:
        ts = ts or 52; lines = wrap(d0, c['top'], font(ts), W - 120)
    th = len(lines) * int(ts * 1.18)
    shade = Image.new('RGBA', (W, th + 260), (4, 6, 14, 255)); shade.putalpha(gradient(th + 260, True, 225)); img.alpha_composite(shade, (0, 0))
    bh = 420 if c.get('num') else 200
    shade = Image.new('RGBA', (W, bh), (4, 6, 14, 255)); shade.putalpha(gradient(bh, False, 235)); img.alpha_composite(shade, (0, H - bh))
    L = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    y = 64
    for ln in lines:
        d.text((60, y), ln, font=font(ts), fill=(255, 255, 255, 255), stroke_width=3, stroke_fill=(0, 0, 0, 200)); y += int(ts * 1.18)
    if c.get('num'):
        nf = font(118 if len(c['num']) < 10 else 92)
        d.text((60, H - 330), c['num'], font=nf, fill=(*CYAN, 255), stroke_width=2, stroke_fill=(0, 0, 0, 160))
        if c.get('sub'):
            for i, ln in enumerate(wrap(d, c['sub'], font(38, 500), W - 120)[:2]):
                d.text((62, H - 182 + i * 48), ln, font=font(38, 500), fill=(240, 240, 240, 255))
    # footer: logo + name left, credit right
    lg = Image.open(LOGO).convert('RGBA').resize((54, 54), Image.LANCZOS); L.alpha_composite(lg, (60, H - 78))
    d.text((126, H - 66), 'Một Chút Vũ Trụ', font=font(26, 600), fill=(255, 255, 255, 230))
    cr = c.get('credit', '')
    if cr: d.text((W - 50, H - 60), cr, font=font(20, 500), fill=(230, 230, 230, 200), anchor='ra')
    if c.get('note'): d.text((W - 50, H - 92), c['note'], font=font(20, 500), fill=(*YEL, 220), anchor='ra')
    out = Image.alpha_composite(img, L).convert('RGB')
    Path(c['out']).parent.mkdir(parents=True, exist_ok=True); out.save(c['out'], quality=92)
    print('wrote', c['out'])


if __name__ == '__main__':
    spec = json.load(open(sys.argv[1], encoding='utf-8'))
    for c in (spec if isinstance(spec, list) else [spec]): card(c)
