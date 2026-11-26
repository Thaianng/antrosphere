"""Apollo 11 (AS-506) Saturn V livery as a cylindrical map: u = azimuth/360 (0 = +X, counter-clockwise seen from above),
v = height above the F-1 nozzle exits / 110.65 m (v = 0 at the bottom row of the image's bottom).
Writes tex/livery.png (paint colour) and tex/aux.png (R = corrugated skin, G = frost on the LOX tank, B = bare metal).
Paint read off ref/a11_on_pad_paint_scheme_KSC-69PC-443.jpg and the LUT close-up S69-39959 (see research/summary.md 5):
black sectors face azimuth 0 and 180, the white ones carry red "USA"; "UNITED STATES" faces azimuth 0 on the S-II."""
import math, os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
H_TOT = 110.65
W, H = 4096, 8192
PXM = H / H_TOT
WHITE, BLACK, RED = (226, 226, 222), (14, 14, 15), (176, 28, 22)
R = [(5.8, 66.91, 5.03), (66.91, 72.63, None), (72.63, 85.70, 3.30), (85.70, 94.23, None)]

def radius(z):
    if z < 66.91: return 5.03
    if z < 72.63: return 5.03 + (3.30 - 5.03) * (z - 66.91) / 5.72
    if z < 85.70: return 3.30
    if z < 94.23: return 3.30 + (1.955 - 3.30) * (z - 85.70) / 8.53
    return 1.955

def y(z): return int(round(H - z * PXM))
def x(az): return int(round((az % 360) / 360 * W))

img = Image.new('RGB', (W, H), WHITE); d = ImageDraw.Draw(img)
aux = Image.new('RGB', (W, H), (0, 0, 0)); a = ImageDraw.Draw(aux)

def band(z0, z1, col, sectors=None):
    """paint z0..z1; sectors = list of (az0, az1) or None for the full circle"""
    for s0, s1 in (sectors or [(0, 360)]):
        for lo, hi in ((s0, s1),) if 0 <= s0 and s1 <= 360 else (((s0 % 360), 360), (0, s1 % 360 or 360)):
            d.rectangle([x(lo), y(z1), x(hi) - 1 if hi < 360 else W - 1, y(z0)], fill=col)

BLACK_SECTORS = [(-45, 45), (135, 225)]
# S-IC lower: black / white quarters (z read off the on-pad photo)
band(5.8, 17.8, BLACK, BLACK_SECTORS)
# S-IC forward skirt and the S-IC/S-II interstage: black quarters split by the white seam band
band(39.0, 42.07, BLACK, BLACK_SECTORS)
band(43.0, 47.63, BLACK, BLACK_SECTORS)
# S-II forward skirt: one black quarter facing azimuth 0
band(64.6, 66.91, BLACK, [(-45, 45)])
# conical S-II/S-IVB interstage: one black quarter
band(66.91, 69.2, BLACK, [(135, 225)])
# black band under the SLA (S-IVB forward skirt + IU)
band(84.0, 85.70, BLACK)
# SLA: white; service module bare aluminium (aux B), CM boost cover white
d.rectangle([0, y(98.17), W - 1, y(94.23)], fill=(168, 170, 172))

def vertical_text(text, az, zc, letter_h, colour, font_path='C:/Windows/Fonts/arialbd.ttf'):
    """upright letters stacked top-to-bottom, centred on azimuth az, centre height zc; widths in true metres at that z."""
    font = ImageFont.truetype(font_path, 400)
    step = letter_h * 1.18
    z_top = zc + step * (len(text) - 1) / 2
    for i, ch in enumerate(text):
        if ch == ' ':
            continue
        zc_i = z_top - i * step
        m = Image.new('L', (520, 520), 0); ImageDraw.Draw(m).text((260, 260), ch, font=font, fill=255, anchor='mm')
        bb = m.getbbox(); m = m.crop(bb)
        hpx = letter_h * PXM
        wm = m.width / m.height * letter_h                       # letter width in metres
        wpx = wm / (2 * math.pi * radius(zc_i)) * W               # metres -> azimuth pixels at this radius
        m = m.resize((max(1, int(wpx)), max(1, int(hpx))), Image.LANCZOS)
        for off in (-W, 0, W):   # wrap across the u seam
            img.paste(Image.new('RGB', m.size, colour), (x(az) - m.width // 2 + off, y(zc_i) - m.height // 2), m)

for az in (90, 270):
    vertical_text('USA', az, 11.8, 2.3, RED)
vertical_text('UNITED STATES', 0, 56.5, 0.95, RED)

# US flag on the S-IC LOX tank above the USA sector is on AS-506 (uncertain: small, facing azimuth 90/270 omitted)

# aux: corrugated skins (R), LOX-tank frost (G), bare metal (B)
def aband(z0, z1, ch, val=255):
    box = [0, y(z1), W - 1, y(z0)]
    im = Image.new('L', (W, y(z0) - y(z1) + 1), val)
    r, g, b = aux.split(); chans = [r, g, b]; chans[ch].paste(im, (0, y(z1)))
    return Image.merge('RGB', chans)
for z0, z1 in [(5.8, 12.0), (18.9, 25.4), (39.0, 47.63), (64.6, 66.91), (66.91, 72.63), (72.63, 74.6), (83.9, 85.70)]:
    aux = aband(z0, z1, 0)
aux = aband(25.6, 38.8, 1)       # LOX tank frost (RP-1 tank below is not frosted)
aux = aband(94.23, 98.17, 2)     # service module bare aluminium

os.makedirs(os.path.join(HERE, 'tex'), exist_ok=True)
img.save(os.path.join(HERE, 'tex', 'livery.png')); aux.save(os.path.join(HERE, 'tex', 'aux.png'))
img.resize((512, 1024)).save(os.path.join(HERE, 'out', 'livery_small.png'))
print('livery written')
