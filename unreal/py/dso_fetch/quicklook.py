"""quicklook.py in.fits out.jpg [band_index or 'rgb'] [soft] : asinh preview, north up (FITS row 0 at bottom)."""
import sys, numpy as np
sys.path.insert(0, r"c:\space_web\unreal\source\dso_dl\_scripts")
from fitsio_min import read_fits
from PIL import Image
h, a = read_fits(sys.argv[1])[0]
a = np.nan_to_num(a)
if a.ndim == 2: a = a[None]
mode = sys.argv[3] if len(sys.argv) > 3 else "rgb"
if mode == "rgb" and a.shape[0] >= 3:
    img = np.stack([a[2], a[1], a[0]], -1)
else:
    k = int(mode) if mode != "rgb" else 0
    img = np.stack([a[k]] * 3, -1)
img = img[::-1]
med = np.median(img); s = np.percentile(img, 99.5) - med
soft = float(sys.argv[4]) if len(sys.argv) > 4 else 0.05
x = np.arcsinh((img - med) / (soft * s)) / np.arcsinh(1 / soft)
Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8)).save(sys.argv[2], quality=90)
