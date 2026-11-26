"""Fetch a true-colour satellite patch from NASA GIBS (WMS, EPSG:4326) for the Earth plates.

    python lib3d/earth/gibs.py --bbox 45 60 -12 16 --mpp 1000 --date 2025-06-14 --out lib3d/earth/tex/eu_wide.webp
    python lib3d/earth/gibs.py ... --layer VIIRS_SNPP_CorrectedReflectance_TrueColor

bbox = lat_s lat_n lon_w lon_e (the order plate.html uses). One satellite, one day: mixing passes blurs clouds and shows
seams. Fetched in tiles of at most 2000 px and stitched. Generic User-Agent, no personal data."""
import argparse, io, math, os, urllib.request
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('--bbox', nargs=4, type=float, required=True); ap.add_argument('--mpp', type=float, default=1000)
ap.add_argument('--date', required=True); ap.add_argument('--out', required=True)
ap.add_argument('--layer', default='VIIRS_NOAA20_CorrectedReflectance_TrueColor')
a = ap.parse_args()
s, n, w, e = a.bbox; lat_c = math.radians((s + n) / 2)
W = int(round((e - w) * 111320 * math.cos(lat_c) / a.mpp)); H = int(round((n - s) * 110574 / a.mpp))
T = 2000; out = Image.new('RGB', (W, H))
for ty in range(0, H, T):
    for tx in range(0, W, T):
        tw, th = min(T, W - tx), min(T, H - ty)
        lw = w + (e - w) * tx / W; le = w + (e - w) * (tx + tw) / W; ln = n - (n - s) * ty / H; ls = n - (n - s) * (ty + th) / H
        url = ('https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0'
               f'&LAYERS={a.layer}&CRS=EPSG:4326&BBOX={ls},{lw},{ln},{le}&WIDTH={tw}&HEIGHT={th}&FORMAT=image/jpeg&TIME={a.date}')
        data = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'lib3d-earth-plates/1.0'}), timeout=300).read()
        out.paste(Image.open(io.BytesIO(data)).convert('RGB'), (tx, ty))
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
out.save(a.out, quality=92); print(a.out, W, H)
