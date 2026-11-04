#!/usr/bin/env python3
"""Build the two maps src/moon-history.ts needs, from NASA's CGI Moon Kit (https://svs.gsfc.nasa.gov/4720/).

Usage: python scripts/moon-history-map.py <ldem_16_uint.tif> <luna_colour_map> <out_dir>
Writes luna-height.webp (LOLA height, 8 bits from HEIGHT_MIN to HEIGHT_MAX km, 4096 x 2048) and luna-mare.webp (where the dark basalt lies today, from the map's own brightness, 2048 x 1024).
Needs numpy, scipy, pillow. Prints the height range and spot checks, since the uint encoding is the kit's own.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

Image.MAX_IMAGE_PIXELS = None
HEIGHT_MIN, HEIGHT_MAX = -10.0, 11.0  # km around 1737.4 km
dem_path, colour_path, out = sys.argv[1], sys.argv[2], Path(sys.argv[3])

raw = np.asarray(Image.open(dem_path), dtype=np.float64)
print('raw range', raw.min(), raw.max(), 'half-metre span km', (raw.max() - raw.min()) * .0005)
# The kit stores half metres with an offset of 20000: the Moon's known extremes, about -9.1 and +10.8 km, must come back out.
km = (raw - 20000) * .0005
print(f'km {km.min():.2f} .. {km.max():.2f}')
H, W = km.shape


def at(lat, lon):
    return km[int((90 - lat) / 180 * H), int(((lon + 180) % 360) / 360 * W)]


for name, lat, lon in [('Mare Imbrium', 33, -16), ('Mare Crisium', 17, 59), ('Oceanus Procellarum', 18, -57), ('Mare Orientale', -19, -93), ('Highlands near Tycho', -30, -5), ('South Pole-Aitken', -50, 180)]:
    print(f'  {name}: {at(lat, lon):.2f} km')

scaled = np.clip((km - HEIGHT_MIN) / (HEIGHT_MAX - HEIGHT_MIN), 0, 1).astype(np.float32)
small = Image.fromarray(scaled, 'F').resize((4096, 2048), Image.BOX)
out.mkdir(parents=True, exist_ok=True)
Image.fromarray((np.asarray(small) * 255 + .5).astype(np.uint8)).save(out / 'luna-height.webp', quality=92, method=6)

# Maria: large and dark. Brightness alone also catches dark crater floors, so tiny patches go.
colour = np.asarray(Image.open(colour_path).convert('L').resize((2048, 1024), Image.BOX), dtype=np.float32) / 255
soft = ndi.gaussian_filter(colour, (2, 2), mode=('nearest', 'wrap'))
hist, edges = np.histogram(soft, 128); centre = (edges[:-1] + edges[1:]) / 2
w = hist / hist.sum(); best, thr = -1, .3
for i in range(1, 127):  # Otsu
    a, b = w[:i].sum(), w[i:].sum()
    if a > 0 and b > 0:
        s = a * b * ((w[:i] * centre[:i]).sum() / a - (w[i:] * centre[i:]).sum() / b) ** 2
        if s > best:
            best, thr = s, centre[i]
print('brightness threshold', round(float(thr), 3))
# The far side's South Pole-Aitken basin is dark for another reason, its exposed deep material: it needs a stricter test, or it reads as one vast sea.
lon = (np.arange(2048) + .5) / 2048 * 360 - 180
mask = soft < thr * np.where(np.abs(lon) > 105, .74, 1.)[None, :]
labels, n = ndi.label(mask)
sizes = ndi.sum(mask, labels, range(1, n + 1))
big = np.isin(labels, np.where(sizes > 300)[0] + 1)
result = ndi.gaussian_filter(big.astype(np.float32), (1.5, 1.5), mode=('nearest', 'wrap'))
Image.fromarray((result * 255 + .5).astype(np.uint8)).save(out / 'luna-mare.webp', quality=90, method=6)
print('mare share of the map', round(float(big.mean()), 3))
for name in ('luna-height.webp', 'luna-mare.webp'):
    print(name, (out / name).stat().st_size // 1024, 'KB')
