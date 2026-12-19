"""Neutral weathered-paint texture set for the site (system Python: needs numpy + Pillow). Run before site.py."""
import os
import numpy as np
from PIL import Image
T = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'out', 'src', 'paint'))
def paint_tex():
    """neutral weathered paint (tinted by material or instance colour): soft dirt, chips, rust runs"""
    os.makedirs(T, exist_ok=True); n = 1024; R = np.random.default_rng(5)
    def noise(f, ax=(1, 1)):
        a = R.random((max(2, int(f * ax[1])), max(2, int(f * ax[0])))); a = np.pad(a, 1, mode='wrap'); im = Image.fromarray((a * 255).astype('uint8')).resize((n + 2 * n // max(1, int(f * ax[0])), n + 2 * n // max(1, int(f * ax[1]))), Image.BICUBIC); o = np.asarray(im, float) / 255; x, y = (o.shape[1] - n) // 2, (o.shape[0] - n) // 2; return o[y:y + n, x:x + n]
    big = noise(5) * .5 + noise(13) * .3 + noise(40) * .2; fine = noise(160) * .5 + noise(400) * .5; runs = noise(70, (1, .06)) * .6 + noise(150, (1, .05)) * .4
    chip = np.clip((fine * .55 + big * .6 - .74) * 14, 0, 1) * .8; rr = np.clip((runs - .64) * 5, 0, 1) * np.clip((big - .46) * 4, 0, 1) * .4; v = .88 - (big - .5) * .12 - np.clip(.5 - fine, 0, 1) * .05
    c = np.stack([v, v * .985, v * .955], -1); rust = np.array([.36, .2, .12]); m = np.clip(chip * .8 + rr, 0, 1)[..., None]; c = c * (1 - m) + rust * m * (.7 + .6 * fine[..., None]); Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')).save(os.path.join(T, 'Diffuse.jpg'), quality=94)
    r = np.clip(.42 + (big - .5) * .3 + m[..., 0] * .4, .2, .95); Image.fromarray((r * 255).astype('uint8')).convert('RGB').save(os.path.join(T, 'Rough.jpg'), quality=92)
    h = fine * .25 - chip * .9; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .8; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .8; l = np.sqrt(gx ** 2 + gy ** 2 + 1); Image.fromarray((np.stack([-gx / l, gy / l, 1 / l], -1) * 127.5 + 127.5).astype('uint8')).save(os.path.join(T, 'nor_gl.jpg'), quality=94)
paint_tex()
# clean coat for tanks and pipes: the same relief, hardly any wear; and the profiled sheet without its own colour
import shutil
for n in ('clean', 'sheet'): os.makedirs(os.path.join(T, '..', n), exist_ok=True)
a = np.asarray(Image.open(os.path.join(T, 'Diffuse.jpg')), float); g = np.clip(a.mean(2, keepdims=True), 170, 240); Image.fromarray(np.clip(g * .55 + 100 + (a - a.mean(2, keepdims=True)) * .12, 0, 255).astype('uint8')).save(os.path.join(T, '..', 'clean', 'Diffuse.jpg'), quality=94)
P = os.path.join(T, '..', 'ph', 'box_profile_metal_sheet'); b = np.asarray(Image.open(os.path.join(P, 'Diffuse.jpg')).convert('L'), float); Image.fromarray(np.clip(205 + (b - b.mean()) * .9, 0, 255).astype('uint8')).convert('RGB').save(os.path.join(T, '..', 'sheet', 'Diffuse.jpg'), quality=94)
for f in ('nor_gl.jpg', 'Rough.jpg'): shutil.copy(os.path.join(P, f), os.path.join(T, '..', 'sheet', f))
Image.fromarray(np.full((64, 64, 3), 105, 'uint8')).save(os.path.join(T, '..', 'clean', 'Rough.jpg'))
print('paint ok')
