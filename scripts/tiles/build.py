"""Build self-hosted tile packs for the atlas (CRS84 grid: level z = 2^(z+1) x 2^z tiles of 256 px, row 0 north).

  .tiles/venv/bin/python scripts/tiles/build.py dem    <body> <source.tif> <maxLevel>
  .tiles/venv/bin/python scripts/tiles/build.py image  <body> <source.tif> <maxLevel> [--colour public/textures/x.webp] [--west]
  .tiles/venv/bin/python scripts/tiles/build.py orientation <body> <source.tif> <app texture>   (east vs west longitude fit)
  .tiles/venv/bin/python scripts/tiles/build.py mirror <body> <layer> <url template with {z}/{r}/{c}> <maxLevel> [--viking]
  .tiles/venv/bin/python scripts/tiles/build.py sky    <name> <release.tif> <ESA image page .html>   (Hubble/Webb deep zoom + AVM placement)

Output: .tiles/out/<body>/<layer>/{meta.json, root.atp, <P>/<row>/<col>.atp}. A pack holds one level-P tile and
all its descendants, so a whole body is a few hundred files (cheap to upload) read with HTTP range requests.

Pack layout (little-endian, 20-byte header): b'ATP1', u8 z0, u8 maxLevel, u8 w0 (tiles across at z0: 2 for the root pack, else 1),
u8 0, u32 r0, u32 c0, u32 index bytes; index = (u32 offset, u32 length) per tile, levels z0..max, row-major within
the pack's footprint, length 0 = no tile; then the tile bytes. Elevation tiles are gzip'd int16 residuals of a planar predictor (whole metres), see encode().
"""
import gzip, io, json, math, os, struct, sys, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
import numpy as np

OUT = os.path.join(os.path.dirname(__file__), '..', '..', '.tiles', 'out')
P = 3  # pack root level: 128 packs per layer


def bounds(z, r, c):
    d_lat, d_lon = 180 / 2 ** z, 360 / 2 ** (z + 1)
    return -180 + c * d_lon, 90 - (r + 1) * d_lat, -180 + (c + 1) * d_lon, 90 - r * d_lat  # W S E N, degrees


def footprints(level, z0, r0, c0, w0):
    d = level - z0
    return [(level, r, c) for r in range(r0 << d, (r0 + 1) << d) for c in range(c0 << d, (c0 + w0) << d)]


def write_pack(path, z0, top, r0, c0, w0, get):
    """get(z, r, c) -> bytes | None, called for every tile in the pack in index order."""
    keys = [k for z in range(z0, top + 1) for k in footprints(z, z0, r0, c0, w0)]
    index, blobs, offset = [], [], 20 + 8 * len(keys)
    for k in keys:
        b = get(*k) or b''
        index.append((offset if b else 0, len(b))); blobs.append(b); offset += len(b)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + '.part', 'wb') as f:
        f.write(b'ATP1' + struct.pack('<BBBBIII', z0, top, w0, 0, r0, c0, 8 * len(keys)))
        f.write(b''.join(struct.pack('<II', *e) for e in index))
        for b in blobs: f.write(b)
    os.replace(path + '.part', path)


def packs(top):
    yield 'root.atp', 0, 0, 0, 2, min(P - 1, top)
    for r in range(2 ** P):
        for c in range(2 ** (P + 1)):
            yield f'{P}/{r}/{c}.atp', P, r, c, 1, top


def save_meta(dir, meta):
    os.makedirs(dir, exist_ok=True)
    with open(os.path.join(dir, 'meta.json'), 'w') as f: json.dump({'packLevel': P, **meta}, f)


# ── Global GeoTIFF mosaics -> pyramids (elevation, or imagery) ─────────────────
def planar_encode(a):
    # Whole metres, stored as residuals of the planar predictor left + up − up-left (0 outside the tile), gzip'd.
    v = np.rint(a[..., 0]).astype(np.int32)
    p = np.zeros_like(v)
    p[:, 1:] += v[:, :-1]; p[1:, :] += v[:-1, :]; p[1:, 1:] -= v[:-1, :-1]
    d = v - p
    assert np.abs(d).max() < 32768
    return gzip.compress(d.astype('<i2').tobytes(), 6)  # level 9 is ~18× slower on these near-constant residuals for 7% less


def planar_decode(b):
    return np.frombuffer(gzip.decompress(b), '<i2').reshape(256, 256, 1).astype(np.float64).cumsum(0).cumsum(1)


def webp_encode(a):
    from PIL import Image
    rgb = np.repeat(a, 3, axis=2) if a.shape[2] == 1 else a[..., :3]
    buf = io.BytesIO(); Image.fromarray(np.clip(rgb * 255 + 0.5, 0, 255).astype(np.uint8)).save(buf, 'WEBP', quality=90, method=4)
    return buf.getvalue()


def webp_decode(b):
    from PIL import Image
    return np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(np.float32) / 255


def app_texture(path):
    """An app base map (equirectangular, column 0 at 180° W) as float RGB."""
    from PIL import Image
    return np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255


def sample(img, lat, lon, lon_left=-180):
    """Bilinear samples of a global 2:1 image at pixel-centre lat (rows) × lon (columns), degrees."""
    h, w = img.shape[:2]; k = w / 360
    y = np.clip((90 - lat) * k - 0.5, 0, h - 1.001); y0 = y.astype(int); fy = (y - y0)[:, None, None]
    x = ((lon - lon_left) % 360) * k - 0.5; x0 = np.floor(x).astype(int); fx = (x - x0)[None, :, None]
    a = img if img.ndim == 3 else img[..., None]
    rows = a[y0] * (1 - fy) + a[y0 + 1] * fy
    return rows[:, x0 % w] * (1 - fx) + rows[:, (x0 + 1) % w] * fx


def left_longitude(src):
    """Longitude of the mosaic's west edge. Projected mosaics differ in central meridian (0 or 180, the latter
    common for USGS outer-planet and Mercury products), and some start at x = 0."""
    import re
    if src.crs and src.crs.is_geographic: return src.bounds.left
    m = re.search(r'central_meridian\",?\s*([-0-9.]+)', src.crs.to_wkt() if src.crs else '', re.I)
    cm = float(m.group(1)) if m else 0.0
    lon = cm + src.bounds.left / (src.bounds.right - src.bounds.left) * 360
    return (lon + 180) % 360 - 180


def raster(body, layer, source, top, colour=None, west=False):
    """layer 'dem': heights in metres. Otherwise imagery; a single-band mosaic takes its hue from the app texture
    `colour` (brightness and detail from the mosaic). west: the source counts longitude positive west."""
    import rasterio
    from rasterio.windows import Window
    out, is_dem = os.path.join(OUT, body, layer), layer == 'dem'
    encode, decode = (planar_encode, planar_decode) if is_dem else (webp_encode, webp_decode)
    with rasterio.open(source) as src:
        scale, offset, nodata = src.scales[0], src.offsets[0], src.nodata
        # Global equirectangular mosaics (metres or degrees): pixel columns span 360°, rows 180°.
        assert abs(src.width - 2 * src.height) <= 1, 'expected a global 2:1 mosaic'
        lon_left = left_longitude(src)
        W, k, n, C = src.width, src.width / 360, 256 << (top - P), (1 if is_dem or src.count < 3 else 3)
        print(source, W, 'x', src.height, src.count, src.dtypes[0], 'scale', scale, 'west edge', round(lon_left, 3), flush=True)
        if not is_dem:  # one brightness stretch for the whole body: 0.2 / 99.8 percentiles of an overview
            ov = src.read(list(range(1, C + 1)), out_shape=(C, 512, 1024)).astype(np.float32)
            valid = ov[(ov != nodata) & (ov > 0)] if nodata is not None else ov[ov > 0]
            lo, hi = np.percentile(valid, [0.2, 99.8]) if valid.size else (0, 1)
        tint = app_texture(colour) if colour else None

        def pyramid(base, z0, r0, c0, w0, levels):
            tiles, a = {}, base
            for z in range(z0 + levels, z0 - 1, -1):  # finest level first, then 2×2 means
                d = z - z0
                for (zz, r, c) in footprints(z, z0, r0, c0, w0):
                    y, x = (r - (r0 << d)) * 256, (c - (c0 << d)) * 256
                    tiles[(zz, r, c)] = encode(a[y:y + 256, x:x + 256])
                if z > z0: a = a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, a.shape[2]).mean(axis=(1, 3))
            return tiles, a

        def first_tile(path):  # a finished pack's level-P tile, for the root pack
            f = open(path, 'rb').read(); off, ln = struct.unpack('<II', f[20:28])
            return decode(f[off:off + ln])

        level_p = {}
        for r in range(2 ** P):
            paths = {c: os.path.join(out, f'{P}/{r}/{c}.atp') for c in range(2 ** (P + 1))}
            todo = [c for c, path in paths.items() if not os.path.exists(path)]
            for c in set(paths) - set(todo): level_p[(r, c)] = first_tile(paths[c])
            if not todo: continue
            # Untiled sources are stored in full-width rows: read each 22.5° band once, at native resolution.
            north, south = 90 - r * 180 / 2 ** P, 90 - (r + 1) * 180 / 2 ** P
            y_a, y_b = max(0, int((90 - north) * k) - 1), min(src.height, int(math.ceil((90 - south) * k)) + 1)
            band = np.moveaxis(src.read(list(range(1, C + 1)), window=Window(0, y_a, W, y_b - y_a)), 0, -1).astype(np.float32)
            if nodata is not None: band[band == nodata] = np.nan
            band = band * scale + offset if is_dem else (band - lo) / (hi - lo)
            lat = north - (np.arange(n) + 0.5) * (north - south) / n
            y = np.clip((90 - lat) * k - 0.5 - y_a, 0, band.shape[0] - 1.001)
            y0 = y.astype(int); fy = (y - y0)[:, None, None].astype(np.float32)
            for c in todo:
                west_edge = -180 + c * 360 / 2 ** (P + 1)
                lon = west_edge + (np.arange(n) + 0.5) * (360 / 2 ** (P + 1)) / n
                x = (((-lon if west else lon) - lon_left) % 360) * k - 0.5
                xa = int(math.floor(x.min())); cols = np.arange(xa, int(x.max()) + 2) % W
                sub = band[:, cols]
                rows = sub[y0] * (1 - fy) + sub[y0 + 1] * fy
                xr = x - xa; x0 = xr.astype(int); fx = (xr - x0)[None, :, None].astype(np.float32)
                base = rows[:, x0] * (1 - fx) + rows[:, x0 + 1] * fx
                holes = np.isnan(base).any(axis=-1)
                # unmapped ground: datum height; imagery takes the app texture there (else the tile's mean)
                if holes.any(): base[holes] = 0 if is_dem or holes.all() else np.nanmean(base[~holes], axis=0)
                if tint is not None:  # hue from the app texture, brightness from the mosaic
                    t = sample(tint, lat, lon)
                    luma = t @ np.array([0.2126, 0.7152, 0.0722], np.float32)
                    base = np.clip(base, 0, 1) * np.clip(t / np.maximum(luma, 1e-3)[..., None], 0.4, 2.0)
                    base[holes] = t[holes]
                tiles, level_p[(r, c)] = pyramid(base, P, r, c, 1, top - P)
                write_pack(paths[c], P, top, r, c, 1, lambda z, rr, cc: tiles.get((z, rr, cc)))
                print(layer, body, f'{P}/{r}/{c}.atp', flush=True)
            del band
        # Root pack (levels 0..P-1) from the level-P tiles.
        mosaic = np.concatenate([np.concatenate([level_p[(r, c)] for c in range(2 ** (P + 1))], axis=1) for r in range(2 ** P)], axis=0)
        mosaic = mosaic.reshape(mosaic.shape[0] // 2, 2, mosaic.shape[1] // 2, 2, mosaic.shape[2]).mean(axis=(1, 3))
        tiles, _ = pyramid(mosaic, 0, 0, 0, 2, P - 1)
        write_pack(os.path.join(out, 'root.atp'), 0, P - 1, 0, 0, 2, lambda z, rr, cc: tiles.get((z, rr, cc)))
    save_meta(out, {'maxLevel': top, 'format': 'i16-planar' if is_dem else 'webp'})


def orientation(source, colour):
    """Correlate a mosaic's overview with the app texture: east-positive vs west-positive longitudes."""
    import rasterio
    with rasterio.open(source) as src:
        ov = src.read(1, out_shape=(256, 512)).astype(np.float32)
        lon_left = left_longitude(src)
    lat, lon = 90 - (np.arange(256) + 0.5) * 180 / 256, -180 + (np.arange(512) + 0.5) * 360 / 512
    t = sample(app_texture(colour), lat, lon)[..., 1]
    def corr(west):
        x = (((-lon if west else lon) - lon_left) % 360) / 360 * 512
        m = ov[:, x.astype(int) % 512]
        v = (m > 0); return np.corrcoef(m[v], t[v])[0, 1]
    return corr(False), corr(True)


# ── Imagery: mirror a WMTS layer on the same grid ─────────────────────────────
def viking(data):
    """Viking MDIM 2.1 bakes saturated sunlit slopes in; compress highlights toward a Mars tint, keep the rest."""
    from PIL import Image
    im = np.asarray(Image.open(io.BytesIO(data)).convert('RGB')).astype(np.float32) / 255
    luma = im @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    k, knee = 0.55, np.empty_like(luma)
    knee[:] = luma
    hi = luma > k
    knee[hi] = k + (1 - k) * np.tanh((luma[hi] - k) / (1 - k)) * 0.75
    tint = np.array([0.70, 0.47, 0.33], np.float32); tint /= tint @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    w = np.clip((luma - 0.5) / 0.35, 0, 1)[..., None] * 0.6
    out = im * (knee / np.maximum(luma, 1e-4))[..., None] * (1 - w) + (knee[..., None] * tint) * w
    buf = io.BytesIO()
    Image.fromarray(np.clip(out * 255 + 0.5, 0, 255).astype(np.uint8)).save(buf, 'WEBP', quality=92, method=5)
    return buf.getvalue()


def fetch(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return r.read() if 'image' in r.headers.get('content-type', '') else None
        except urllib.error.HTTPError as e:
            if e.code in (404, 400): return None
        except Exception:
            pass
    raise RuntimeError('failed: ' + url)


def mirror(body, layer, template, top, fix=None):
    out = os.path.join(OUT, body, layer)
    fmt = 'webp' if fix else template.rsplit('.', 1)[-1]
    tiles = ThreadPoolExecutor(48)  # small tiles: latency-bound, so many in flight

    def one(pack):
        name, z0, r0, c0, w0, last = pack
        path = os.path.join(out, name)
        if os.path.exists(path): return
        keys = [k for z in range(z0, last + 1) for k in footprints(z, z0, r0, c0, w0)]
        got = dict(zip(keys, tiles.map(lambda k: fetch(template.format(z=k[0], r=k[1], c=k[2])), keys)))
        if fix: got = {k: fix(v) if v else None for k, v in got.items()}
        write_pack(path, z0, last, r0, c0, w0, lambda z, r, c: got[(z, r, c)])
        print(layer, body, name, sum(map(bool, got.values())), 'tiles', flush=True)

    with ThreadPoolExecutor(4) as pool: list(pool.map(one, packs(top)))
    tiles.shutdown()
    save_meta(out, {'maxLevel': top, 'format': fmt})


# ── Hubble/Webb release images -> square deep-zoom pyramids placed on the sky ───
def avm(page):
    """Sky placement from an ESA/Hubble or ESA/Webb image page (its AVM fields)."""
    import html, re
    t = html.unescape(open(page, encoding='utf-8').read())
    cell = lambda k: re.sub(r'<[^>]+>', '', re.search(re.escape(k) + r':</th><td>(.*?)</td>', t, re.S).group(1)).strip()
    h, m, s = map(float, cell('Position (RA)').split())
    d = re.findall(r'-?[\d.]+', cell('Position (Dec)'))
    dec = abs(float(d[0])) + float(d[1]) / 60 + float(d[2]) / 3600
    fov = cell('Field of view').split()
    unit = {'arcminutes': 1 / 60, 'arcseconds': 1 / 3600, 'degrees': 1}[fov[3]]
    credit = re.search(r'<div class="credit">(.*?)</div>', t, re.S)
    return {'title': re.sub(r'<[^>]+>', '', re.search(r'<h1[^>]*>(.*?)</h1>', t, re.S).group(1)).strip(),
            'ra': 15 * (h + m / 60 + s / 3600), 'dec': -dec if cell('Position (Dec)').lstrip().startswith('-') else dec,
            'fov': [float(fov[0]) * unit, float(fov[2]) * unit],  # degrees across the image width, height
            'rotation': float(re.search(r'spatial_rotation = (-?[\d.]+)', t).group(1)),  # north is this far left of up
            'credit': re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', credit.group(1))).strip() if credit else ''}


def sky(name, tif, page):
    """The image sits at the top-left of a 256·2^Z square canvas; tiles wholly outside it are not stored."""
    import rasterio
    from PIL import Image
    out = os.path.join(OUT, 'sky', name)
    with rasterio.open(tif) as src:
        H, W, bands = src.height, src.width, min(src.count, 3)
        img = np.empty((H, W, 3), np.uint8)
        for i in range(3):
            b = src.read(min(i, bands - 1) + 1)
            img[..., i] = b >> 8 if b.dtype == np.uint16 else b
            del b
    top = max(0, math.ceil(math.log2(max(H, W) / 256)))

    def encode(a):
        t = np.zeros((256, 256, 3), np.uint8); t[:a.shape[0], :a.shape[1]] = a
        buf = io.BytesIO(); Image.fromarray(t).save(buf, 'WEBP', quality=90, method=4)
        return buf.getvalue()

    tiles = {}
    with ThreadPoolExecutor(os.cpu_count()) as pool:
        for z in range(top, -1, -1):
            h, w = img.shape[:2]
            keys = [(z, r, c) for r in range(-(-h // 256)) for c in range(-(-w // 256))]
            for k, b in zip(keys, pool.map(lambda k: encode(img[k[1] * 256:(k[1] + 1) * 256, k[2] * 256:(k[2] + 1) * 256]), keys)): tiles[k] = b
            print('sky', name, 'level', z, len(keys), 'tiles', flush=True)
            if z:  # 2×2 mean, odd edges repeated; in bands so a 40k-px image never needs a second full-size copy
                half = np.empty((-(-h // 2), -(-w // 2), 3), np.uint8)
                for y in range(0, half.shape[0], 512):
                    a = np.pad(img[2 * y:2 * y + 1024], ((0, h % 2 if 2 * y + 1024 >= h else 0), (0, w % 2), (0, 0)), mode='edge').astype(np.uint16)
                    half[y:y + a.shape[0] // 2] = (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2] + 2) >> 2
                img = half
    get = lambda z, r, c: tiles.get((z, r, c))
    write_pack(os.path.join(out, 'root.atp'), 0, min(P - 1, top), 0, 0, 1, get)
    for r in range(2 ** P):
        for c in range(2 ** P):
            if top >= P and (P, r, c) in tiles: write_pack(os.path.join(out, f'{P}/{r}/{c}.atp'), P, top, r, c, 1, get)
    save_meta(out, {'maxLevel': top, 'format': 'webp', 'width': W, 'height': H, **avm(page)})


if __name__ == '__main__':
    cmd, body = sys.argv[1], sys.argv[2]
    if cmd == 'sky': sky(body, sys.argv[3], sys.argv[4]); sys.exit()
    if cmd == 'dem': raster(body, 'dem', sys.argv[3], int(sys.argv[4]))
    elif cmd == 'image':  # image <body> <source.tif> <maxLevel> [--colour app-texture] [--west]
        args = sys.argv[3:]; colour = args[args.index('--colour') + 1] if '--colour' in args else None
        raster(body, 'imagery', args[0], int(args[1]), colour, '--west' in args)
    elif cmd == 'orientation': print('east %.3f  west %.3f' % orientation(sys.argv[3], sys.argv[4]))
    elif cmd == 'mirror': mirror(body, sys.argv[3], sys.argv[4], int(sys.argv[5]), viking if '--viking' in sys.argv else None)
