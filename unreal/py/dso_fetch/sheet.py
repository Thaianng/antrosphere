"""Contact sheet: asinh-stretched sRGB previews of T_dso PNGs. python -I sheet.py out.jpg file1.png[:label] ..."""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dsolib as D, colour as C
from PIL import Image, ImageDraw


def stretch(q, rel=0.003):
    Y = q @ C.LUMA
    pos = Y[Y > 0]
    if pos.size == 0:
        return np.zeros(q.shape, np.uint8)
    hi = np.percentile(pos, 99.95)
    s = hi * rel
    k = np.arcsinh(Y / s) / np.arcsinh(hi / s)
    lin = np.clip(q * (k / np.maximum(Y, 1e-9))[..., None], 0, 1)
    srgb = np.where(lin <= 0.0031308, 12.92 * lin, 1.055 * lin ** (1 / 2.4) - 0.055)
    return (srgb * 255 + 0.5).astype(np.uint8)


def tile(path, label, size=256, rel=0.003):
    q = D.read_png16(path)
    im = Image.fromarray(stretch(q, rel))
    im.thumbnail((size, size), Image.LANCZOS)
    t = Image.new("RGB", (size, size + 14))
    t.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
    ImageDraw.Draw(t).text((3, size), label, fill=(220, 220, 220))
    return t


if __name__ == "__main__":
    out = sys.argv[1]
    items = sys.argv[2:]
    rel = 0.003
    size = 256
    tiles = []
    for it in items:
        p, _, lab = it.partition("::")
        if os.path.exists(p):
            tiles.append(tile(p, lab or os.path.basename(p), size, rel))
    ncol = min(8, len(tiles))
    nrow = (len(tiles) + ncol - 1) // ncol
    sheet = Image.new("RGB", (ncol * size, nrow * (size + 14)))
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % ncol) * size, (i // ncol) * (size + 14)))
    sheet.save(out, quality=88)
