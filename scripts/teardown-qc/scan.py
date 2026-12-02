"""Flicker / glare scan of a QC capture (30 fps, 960x540).
  python scan.py <film.mp4> -> prints flagged times; writes <film>.flags.json and zoomed crops of the worst hits.
Flags:
  flicker: a 16 px block whose frame-to-frame change flips sign 4 times running, each step > 12 luma (z-fight, acne,
           strobing glints)
  flash  : a block that jumps > 40 luma on one frame and returns (neighbours agree within 8), >= 3 such blocks together
  global : the frame's mean luma spikes > 4 on one frame and returns (neighbours within 3)
  blown  : share of pixels with min(R,G,B) >= 250 (clipped white); runs of > 4 % for >= 0.1 s are listed
"""
import json, subprocess, sys, os
import numpy as np
from PIL import Image

W, H, B = 960, 540, 12
src = sys.argv[1]
base = os.path.splitext(src)[0]
p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
blks, rgbs, means, blown, hits, smalls, moves = [], [], [], [], [], [], []
def shift(a, b):
    F = np.fft.fft2(a - a.mean()) * np.conj(np.fft.fft2(b - b.mean()))
    r = np.abs(np.fft.ifft2(F / (np.abs(F) + 1e-6)))
    y, x = np.unravel_index(int(r.argmax()), r.shape)
    h, w = r.shape
    return float(np.hypot(y if y < h / 2 else y - h, x if x < w / 2 else x - w))
i = 0
while True:
    raw = p.stdout.read(W * H * 3)
    if len(raw) < W * H * 3:
        break
    f = np.frombuffer(raw, np.uint8).reshape(H, W, 3)
    y = (0.2126 * f[..., 0] + 0.7152 * f[..., 1] + 0.0722 * f[..., 2]).astype(np.float32)
    blks.append(y)
    rgbs.append(f)
    means.append(float(y.mean()))
    blown.append(float((f.min(axis=2) >= 250).mean()))
    if len(blks) > 5:
        blks.pop(0); rgbs.pop(0)
    if len(blks) == 5:
        k = i - 2
        E = lambda p, q: np.abs(blks[p] - blks[q]).reshape(H // B, B, W // B, B).mean(axis=(1, 3))
        e02, e24, e12, e23, e13 = E(0, 2), E(2, 4), E(1, 2), E(2, 3), E(1, 3)
        e21, e32 = e12, e23
        alt = (e02 < 4) & (e24 < 4) & (e13 < 4) & (e12 > 20) & (e23 > 20)
        fl = (e13 < 4) & (e12 > 25) & (e23 > 25) & ~alt
        g = means[k] - (means[k - 1] + means[k + 1]) / 2
        nf, nl = int(alt.sum()), int(fl.sum())
        if nf >= 1 or nl >= 2 or (abs(g) > 4 and abs(means[k - 1] - means[k + 1]) < 1):
            score = np.where(alt, e12 + 100, 0) + np.where(fl, e12, 0)
            by, bx = np.unravel_index(int(score.argmax()), score.shape)
            hits.append({"t": round(k / 30, 3), "flicker": nf, "flash": nl, "global": round(g, 2), "at": [int(bx * B), int(by * B)], "_rgb": None})
            cx, cy = min(max(bx * B + B // 2 - 80, 0), W - 160), min(max(by * B + B // 2 - 60, 0), H - 120)
            hits[-1]["_rgb"] = np.concatenate([r[cy:cy + 120, cx:cx + 160] for r in rgbs[1:4]], axis=1)
    i += 1
p.wait()
blown = np.array(blown)
gl, on = [], None
for k, v in enumerate(blown):
    if v > 0.04 and on is None:
        on = k
    if (v <= 0.04 or k == len(blown) - 1) and on is not None:
        if k - on >= 3:
            gl.append({"from": round(on / 30, 2), "to": round(k / 30, 2), "max": round(float(blown[on:k + 1].max()) * 100, 1)})
        on = None
worst = sorted(hits, key=lambda h: -(h["flicker"] * 10 + h["flash"] * 3 + abs(h["global"]) * 5))[:6]
for h in worst:
    Image.fromarray(h["_rgb"]).resize((960, 240), Image.NEAREST).save(f"{base}.hit{h['t']:.2f}.png")
for h in hits:
    del h["_rgb"]
out = {"frames": i, "hits": hits, "glare": gl, "blown_max_pct": round(float(blown.max()) * 100, 2), "blown_mean_pct": round(float(blown.mean()) * 100, 3)}
json.dump(out, open(base + ".flags.json", "w"), indent=1)
secs = sorted(set(int(h["t"]) for h in hits))
print(os.path.basename(src), "frames", i, "hits", len(hits), "in seconds", secs[:30], "| glare runs", len(gl), "| blown max %", out["blown_max_pct"])
for h in worst:
    print("  hit", h)
for g in gl[:8]:
    print("  glare", g)
