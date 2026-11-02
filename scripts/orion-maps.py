"""Bake the Orion Nebula (M42) maps for its 3D volume (src/orion.ts) from the ESA/Hubble mosaic heic0601a.

Run: python scripts/orion-maps.py heic0601a.jpg public/nebulae   (needs numpy, scipy, pillow)
Source: NASA, ESA, M. Robberto (STScI/ESA) and the Hubble Space Telescope Orion Treasury Project Team, CC BY 4.0.
30.03' x 30.03', north up, centre RA 5h35m09.73s Dec -5d24'50.3" (esahubble.org/images/heic0601a).

Outputs
  m42-gas.webp    the mosaic with point sources removed: emission of the ionized gas, sRGB
  m42-depth.png   depth of the main ionization front (MIF) behind the sky plane, 8-bit (see DEPTH_* below)
  m42-stars.bin   the removed stars: float32 [x, y, z, flux, r, g, b] per star, x/y in image units (-0.5..0.5, y up)

Geometry (illustrative, after Wen & O'Dell 1995, O'Dell 2001): M42 is a blister H II region. The MIF is a concave
bowl on the face of the molecular cloud OMC-1, ~0.2 pc (0.65 ly) behind theta-1 Ori C at the centre and rising
toward us away from it; it turns almost edge-on at the Orion Bar to the south-east. The Trapezium cluster sits in
front of it; its stars are scattered over +-1 ly in depth around the cluster centre.
"""
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

Image.MAX_IMAGE_PIXELS = None
N = 4096  # working resolution
OUT = 2048  # texture resolution
WIDTH_LY = 30.03 / 60 * np.pi / 180 * 1344  # image width at 1,344 ly
DEPTH_NEAR, DEPTH_FAR = -3.0, 1.0  # ly, mapped to 0..255 in m42-depth.png (+ = away from Earth)
ARCSEC = N / (30.03 * 60)  # px per arcsec at N
# theta-1 Ori C (RA 5h35m16.46s, Dec -5d23'22.8"), offset from the image centre; east is to the left
C_X = N / 2 - (16.46 - 9.73) * 15 * np.cos(np.radians(5.4)) * ARCSEC
C_Y = N / 2 - 87.5 * ARCSEC  # north is up: Dec -5d23'22.8" is 87.5" north of -5d24'50.3"


def main(src: Path, out: Path) -> None:
    img = Image.open(src).convert('RGB')
    img.draft('RGB', (N, N))
    rgb = np.asarray(img.resize((N, N), Image.LANCZOS), dtype=np.float32) / 255
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)

    # Point sources: what a morphological opening removes (anything smaller than ~9 px at 4096 = 4") and stands out.
    opened = np.stack([ndimage.grey_opening(rgb[..., k], size=(9, 9)) for k in range(3)], -1)
    back = ndimage.gaussian_filter(opened, (2, 2, 0))
    excess = lum - back @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    mask = excess > 0.06
    mask = ndimage.binary_dilation(mask, iterations=3)
    gas = np.where(mask[..., None], back, rgb)
    # The brightest stars have cores wider than the first window: a 31 px pass, kept to round compact blobs so thin
    # bright filaments (also narrower than 31 px) are left alone.
    wide = ndimage.gaussian_filter(np.stack([ndimage.grey_opening(gas[..., k], size=(31, 31)) for k in range(3)], -1), (6, 6, 0))
    ex2 = gas @ np.array([0.2126, 0.7152, 0.0722], np.float32) - wide @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    lab2, n2 = ndimage.label(ex2 > 0.12)
    big = np.zeros_like(mask)
    for k, sl in enumerate(ndimage.find_objects(lab2), 1):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        area = (lab2[sl] == k).sum()
        if area < 2500 and max(h, w) < 2.2 * min(h, w) and area > 0.35 * h * w:
            big[sl] |= lab2[sl] == k
    big = ndimage.binary_dilation(big, iterations=10)
    gas = np.where(big[..., None], wide, gas)

    labels, n = ndimage.label(excess > 0.06)
    idx = np.arange(1, n + 1)
    flux = ndimage.sum(np.maximum(excess, 0), labels, idx)
    cy, cx = np.array(ndimage.center_of_mass(np.maximum(excess, 0), labels, idx)).T
    col = np.stack([ndimage.mean(rgb[..., k], labels, idx) for k in range(3)], -1)
    keep = flux > 0.5
    flux, cx, cy, col = flux[keep], cx[keep], cy[keep], col[keep]
    rng = np.random.default_rng(42)
    # The cluster is centred on the Trapezium: stars near it in depth, spread ~1 ly; outskirts a little wider.
    r = np.hypot(cx - C_X, cy - C_Y) / N * WIDTH_LY
    z = rng.normal(0, 0.6 + 0.12 * r)
    stars = np.stack([cx / N - 0.5, 0.5 - cy / N, z / WIDTH_LY, flux, *col.T], -1).astype(np.float32)

    # MIF depth (ly, + away from Earth): a bowl centred behind theta-1 Ori C, nearer to us toward its rim and tipped
    # up to edge-on at the Orion Bar (south-east), plus broad relief following the brightest gas (closer to the star).
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    dx, dy = (xx - C_X) / N * WIDTH_LY, (C_Y - yy) / N * WIDTH_LY  # ly, x right (west), y north
    rr = np.hypot(dx, dy)
    se = np.maximum(0, -0.7 * dx - 0.7 * dy)  # distance toward the south-east (east is left, -x; south is -y)
    smooth_l = ndimage.gaussian_filter(gas @ np.array([0.2126, 0.7152, 0.0722], np.float32), 40)
    relief = (smooth_l - smooth_l.mean()) / (smooth_l.std() + 1e-6)
    depth = 0.65 - 0.035 * rr ** 2 - 0.5 * np.clip(se - 0.35, 0, None) - 0.12 * relief
    depth = np.clip(depth, DEPTH_NEAR, DEPTH_FAR)

    out.mkdir(parents=True, exist_ok=True)
    small = lambda a: np.asarray(Image.fromarray(a).resize((OUT, OUT), Image.LANCZOS))
    Image.fromarray(small(np.clip(gas * 255 + 0.5, 0, 255).astype(np.uint8))).save(out / 'm42-gas.webp', quality=92, method=6)
    d8 = ((depth - DEPTH_NEAR) / (DEPTH_FAR - DEPTH_NEAR) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(small(d8)).save(out / 'm42-depth.png', optimize=True)
    (out / 'm42-stars.bin').write_bytes(b'M42S' + struct.pack('<I', len(stars)) + stars.tobytes())
    print(f'{len(stars)} stars; MIF depth {depth.min():.2f}..{depth.max():.2f} ly; width {WIDTH_LY:.2f} ly')


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
