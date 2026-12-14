"""Archive-photo shots for the films: slow push/pan over a real photo (portrait photos sit on a blurred, darkened copy of
themselves), photo credit, size/date cards in the house style, an optional chapter card and whip-pan smears in/out.

A shot list is a JSON file: [{"t0":..,"t1":.., "layers":[{"img":path,"box":[x,y,w,h] (frame px, optional = fit full),
"z0":1.0,"z1":1.08,"c0":[0.5,0.5],"c1":[0.5,0.45],"fade":[a,b] (optional),"dim":0.4 (optional)}], "credit":str, "cards":[[t0,t1,big,small,x,y,box]] (box=1: dark backing),
"labels":[[t0,t1,text,x,y,anchor]], "chapter":[t0,t1,"CHƯƠNG 5","Cú lật…"], "whip_in":0.3, "whip_out":0.4}]
A layer may instead be a frame sequence: {"vid":"dir/n%05d.png","vt0":32.4,"at":415.1,"aspect":1.333,"trim":6} (see vframe).

    python lib3d/post/photo_shots.py shots.json out_dir --font F.ttf [--fps 24] [--res 1920 1080] [--shard k/n]"""
import os, json, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
ap = argparse.ArgumentParser(); ap.add_argument('shots'); ap.add_argument('dst'); ap.add_argument('--font', required=True)
ap.add_argument('--fps', type=int, default=24); ap.add_argument('--res', type=int, nargs=2, default=[1920, 1080]); ap.add_argument('--at', type=float, nargs='+', help='only these film times (test stills t<T>.png)')
ap.add_argument('--shard', default='0/1', help='k/n: render only frames with i %% n == k (run n processes in parallel)')
a = ap.parse_args(); W, H = a.res; SS = 2
CYAN = (120, 215, 255)
def font(px, wt=600):
    f = ImageFont.truetype(a.font, int(px * SS))
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def fade(T, t0, t1, d=0.35): return max(0.0, min(1.0, (T - t0) / d, (t1 - T) / d))
_cache = {}
def load(p):
    if p not in _cache:
        im = ImageOps.exif_transpose(Image.open(p))
        if im.mode in ('I;16', 'I;16B', 'I;16L', 'I'):                 # 16-bit scans: scale to 8 bit (a plain convert clips to white)
            a = np.asarray(im, dtype=np.float32); im = Image.fromarray((np.clip(a / max(a.max(), 1) * 255, 0, 255)).astype(np.uint8))
        _cache[p] = im.convert('RGB')
    return _cache[p]

_T = [0.0]
def vframe(L):
    """a layer from a frame sequence (archive film): 'vid' = printf pattern (1-based), 'vt0' = clip seconds at 'at',
    'vfps' = sequence rate, 'rate' = playback speed (0.5 = half speed), 'aspect' = display aspect for non-square pixels,
    'trim' = px cut from each edge."""
    k = int(round((L['vt0'] + (_T[0] - L['at']) * L.get('rate', 1.0)) * L.get('vfps', 24))) + 1
    k = max(1, k)
    while k > 1 and not os.path.exists(L['vid'] % k): k -= 1                 # past the end: hold the last frame
    im = Image.open(L['vid'] % k).convert('RGB'); t = L.get('trim', 0)
    if t: im = im.crop((t, t, im.width - t, im.height - t))
    if L.get('aspect'): im = im.resize((int(im.height * L['aspect']), im.height), Image.BICUBIC)
    return im
def grade(im, g):
    """'grade': {'curve': [[x,y],...] tone curve 0-1 (S-curve = contrast), 'sat': saturation x, 'rgb': per-channel gain}"""
    a = np.asarray(im.convert('RGB'), dtype=np.float32) / 255
    if g.get('curve'):
        xs, ys = zip(*g['curve']); a = np.interp(a, xs, ys)
    if g.get('sat', 1.0) != 1.0:
        y = (a * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True); a = y + (a - y) * g['sat']
    if g.get('rgb'): a = a * np.array(g['rgb'], dtype=np.float32)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
def layer(canvas, L, u):
    im = vframe(L) if 'vid' in L else load(L['img']); bx, by, bw, bh = L.get('box', [0, 0, W, H])
    z = L.get('z0', 1.0) + (L.get('z1', L.get('z0', 1.0)) - L.get('z0', 1.0)) * ss(u)
    c0, c1 = L.get('c0', [0.5, 0.5]), L.get('c1', L.get('c0', [0.5, 0.5])); k = ss(u)
    cx, cy = c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k
    fit = L.get('fit', 'contain'); iw, ih = im.size
    s = (min if fit == 'contain' else max)(bw / iw, bh / ih) * z
    if fit == 'contain' and L.get('backdrop', True):          # blurred copy of the photo behind the box
        sb = max(bw / iw, bh / ih) * 1.15; bg = im.resize((max(1, int(iw * sb / 8)), max(1, int(ih * sb / 8))), Image.BILINEAR)
        bg = bg.filter(ImageFilter.GaussianBlur(6)).resize((int(iw * sb), int(ih * sb)), Image.BILINEAR)
        bg = Image.eval(bg, lambda v: int(v * 0.32)); canvas.paste(bg.crop(((bg.width - bw) // 2, (bg.height - bh) // 2, (bg.width - bw) // 2 + bw, (bg.height - bh) // 2 + bh)), (bx, by))
    # crop window in source pixels around the moving centre, then resize into the box
    vw, vh = bw / s, bh / s
    x0 = cx * iw - vw / 2; y0 = cy * ih - vh / 2
    if fit != 'contain': x0 = min(max(x0, 0), iw - vw); y0 = min(max(y0, 0), ih - vh)
    crop = im.transform((bw, bh), Image.AFFINE, (vw / bw, 0, x0, 0, vh / bh, y0), resample=Image.BICUBIC, fillcolor=None)
    if L.get('dim'): crop = Image.eval(crop, lambda v, k=L['dim']: int(v * k))   # 'dim': darken this layer (0-1)
    if L.get('grade'): crop = grade(crop, L['grade'])
    if fit == 'contain':                                        # only the photo itself, not the black padding
        m = Image.new('L', im.size, 255).transform((bw, bh), Image.AFFINE, (vw / bw, 0, x0, 0, vh / bh, y0), resample=Image.BILINEAR, fillcolor=0)
        canvas.paste(crop, (bx, by), m)
    else: canvas.paste(crop, (bx, by))

def frame(sh, T):
    u = (T - sh['t0']) / (sh['t1'] - sh['t0'])
    cv = Image.new('RGB', (W, H), (0, 0, 0))
    for L in sh['layers']:
        f0, f1 = L.get('fade', [sh['t0'] - 1, sh['t1'] + 1]); al = fade(T, f0, f1, L.get('fd', 0.35))
        if al <= 0: continue
        lu = (T - L.get('u0', sh['t0'])) / (L.get('u1', sh['t1']) - L.get('u0', sh['t0']))
        if al >= 1: layer(cv, L, lu)
        else: tmp = cv.copy(); layer(tmp, L, lu); cv = Image.blend(cv, tmp, al)
    x = np.asarray(cv).astype(np.float32) / 255
    if sh.get('shade'):                                         # darken the left for cards / chapter title
        g = np.clip(1 - np.linspace(0, 1, W) / sh['shade'], 0, 1)[None, :, None]; x = x * (1 - 0.55 * g)
    for t0, t1, d in ((sh['t0'], sh['t0'] + sh.get('whip_in', 0), -1), (sh['t1'] - sh.get('whip_out', 0), sh['t1'], 1)):
        if t1 <= t0 or not (t0 <= T <= t1): continue
        w = (T - t0) / (t1 - t0); w = 1 - w if d < 0 else w; w = w * w
        n = int(2 + 90 * w); acc = np.zeros_like(x)
        for k in range(n): acc += np.roll(x, -int(k * 3 * (1 + 2 * w)), axis=1)
        x = acc / n
    img = Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8)).convert('RGBA')
    sharp = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); td = ImageDraw.Draw(sharp)
    def st(px, py, s, f_, col, al, anchor):
        for ox, oy in ((0, 2), (2, 2), (-2, 2), (0, 3)): td.text((px + ox * SS, py + oy * SS), s, font=f_, fill=(0, 0, 0, int(200 * al)), anchor=anchor)
        td.text((px, py), s, font=f_, fill=(*col, int(255 * al)), anchor=anchor)
    if sh.get('chapter'):
        t0, t1, k, title = sh['chapter']; al = fade(T, t0, t1, 0.5)
        if al > 0: st(80 * SS, 470 * SS, k, font(30, 700), CYAN, al, 'la'); st(80 * SS, 512 * SS, title, font(58, 700), (245, 245, 245), al, 'la')
    for c in sh.get('cards', []):
        t0, t1, big, small = c[:4]; cx, cy = (c[4], c[5]) if len(c) > 5 else (80, 430); al = fade(T, t0, t1)
        if al > 0:
            if len(c) > 6 and c[6]:                             # optional dark rounded backing (card over a bright subject)
                bx = [td.textbbox((cx * SS, cy * SS), big, font=font(70, 700), anchor='la')]
                if small: bx.append(td.textbbox((cx * SS, (cy + 82) * SS), small, font=font(28), anchor='la'))
                p = 22 * SS; td.rounded_rectangle((min(b[0] for b in bx) - p, min(b[1] for b in bx) - p, max(b[2] for b in bx) + p, max(b[3] for b in bx) + p), radius=18 * SS, fill=(6, 8, 16, int(175 * al)))
            st(cx * SS, cy * SS, big, font(70, 700), CYAN, al, 'la')
            if small: st(cx * SS, (cy + 82) * SS, small, font(28), (230, 230, 230), al, 'la')
    for t0, t1, s, lx, ly, anc in sh.get('labels', []):
        al = fade(T, t0, t1)
        if al > 0: st(lx * SS, ly * SS, s, font(30), (240, 240, 240), al, anc)
    img = Image.alpha_composite(img, sharp.resize((W, H), Image.LANCZOS))
    if sh.get('credit'):
        f_ = ImageFont.truetype(a.font, 20); d = ImageDraw.Draw(img); bb = d.textbbox((W - 28, H - 26), sh['credit'], font=f_, anchor='rs')
        pad = Image.new('RGBA', img.size, (0, 0, 0, 0)); ImageDraw.Draw(pad).rounded_rectangle((bb[0] - 10, bb[1] - 6, bb[2] + 10, bb[3] + 6), 6, fill=(0, 0, 0, 175))
        img = Image.alpha_composite(img, pad); ImageDraw.Draw(img).text((W - 28, H - 26), sh['credit'], font=f_, fill=(255, 255, 255, 170), anchor='rs')
    return img.convert('RGB')

os.makedirs(a.dst, exist_ok=True); i = 0
_SK, _SN = map(int, a.shard.split('/'))
shots = json.load(open(a.shots, encoding='utf-8'))
T0 = shots[0]['t0']; N = int(round((shots[-1]['t1'] - T0) * a.fps))
for i, T in (enumerate(a.at) if a.at else ((i, T0 + i / a.fps) for i in range(N))):
    out = os.path.join(a.dst, f't{T:.2f}.png' if a.at else f'f{i:04d}.png')
    if not a.at and i % _SN != _SK: continue
    if os.path.exists(out): continue
    sh = next((s for s in shots if s['t0'] <= T < s['t1']), shots[-1]); _T[0] = T
    frame(sh, T).save(out)
print('frames', N)
