"""Sky and ground textures (system Python: numpy + Pillow). kloofendal_38d_partly_cloudy + ground scans, Poly Haven, CC0.
sky.webp = upper hemisphere, value = (c / 4) ^ (1 / 2.4) with the sun disc removed (the game draws its own sun)."""
import os, sys
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); OUT = os.path.join(ROOT, 'game', 'public', 'tex'); SRC = os.path.join(ROOT, 'game', 'out', 'src', 'ph')
def rgbe(f):
    b = open(f, 'rb').read(); p = b.index(b'\n\n') + 2; e = b.index(b'\n', p); h, w = int(b[p:e].split()[1]), int(b[p:e].split()[3]); d = np.frombuffer(b, np.uint8, offset=e + 1); out = np.empty((h, 4, w), np.uint8); i = 0
    for y in range(h):
        assert d[i] == 2 and d[i + 1] == 2; i += 4
        for c in range(4):
            x = 0; row = out[y, c]
            while x < w:
                n = int(d[i])
                if n > 128: n -= 128; row[x:x + n] = d[i + 1]; i += 2
                else: row[x:x + n] = d[i + 1:i + 1 + n]; i += 1 + n
                x += n
    o = out.transpose(0, 2, 1).astype(np.float32); return o[..., :3] * np.exp2(o[..., 3:] - 136.)
if len(sys.argv) < 2 or sys.argv[1] == 'sky':
    im = rgbe(os.path.join(ROOT, 'videos', '_lab', 'saturn-launch', 'hdri', 'kloof38_8k.hdr')); h, w, _ = im.shape; print(w, h, 'max', im.max())
    up = im[:h // 2]; lat = (0.5 - (np.arange(h // 2) + .5) / h) * np.pi
    for a, b in ((3, 8), (8, 20), (20, 45), (45, 90)): s = (np.degrees(lat) >= a) & (np.degrees(lat) < b); print('elev', a, b, 'mean', up[s].reshape(-1, 3).mean(0).round(3), 'median', np.median(up[s].reshape(-1, 3), 0).round(3))
    print('ground mean', im[h // 2 + 300:].reshape(-1, 3).mean(0).round(3))
    v = np.clip(up / 4, 0, 1) ** (1 / 2.4); Image.fromarray((v * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, 'sky.webp'), quality=97, method=6)
def tex(i, f, name, q=82, size=1024):
    d = os.path.join(SRC, i, f); Image.open(d).convert('RGB').resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), quality=q, method=6)
tex('coast_sand_rocks_02', 'Diffuse.jpg', 'g_sand.webp'); tex('coast_sand_rocks_02', 'nor_gl.jpg', 'g_sand_n.webp', 88); tex('gravelly_sand', 'Diffuse.jpg', 'g_grav.webp'); tex('gravelly_sand', 'nor_gl.jpg', 'g_grav_n.webp', 88)
tex('concrete_pavement_02', 'Diffuse.jpg', 'g_conc.webp'); tex('concrete_pavement_02', 'nor_gl.jpg', 'g_conc_n.webp', 88); tex('concrete_pavement_02', 'Rough.jpg', 'g_conc_r.webp')
