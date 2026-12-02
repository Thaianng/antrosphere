"""python sheet.py <film>  -> <film>.sheet.png: the 5 strongest hit clusters (>= 1.5 s apart), each as 3 consecutive
frames side by side (480 px wide each), with a red box at the hottest block."""
import json, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

n = sys.argv[1]
fl = json.load(open(f"{n}.flags.json"))
hits = sorted(fl["hits"], key=lambda h: -(h["flicker"] * 10 + h["flash"] * 3 + abs(h["global"]) * 5))
pick = []
for h in hits:
    if all(abs(h["t"] - p["t"]) > 1.5 for p in pick):
        pick.append(h)
    if len(pick) == 5:
        break
rows = []
for h in pick:
    t0 = h["t"] - 1 / 30
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t0:.4f}", "-i", f"{n}.mp4", "-frames:v", "3", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    S = 960 * 540 * 3
    fr = [Image.fromarray(np.frombuffer(raw[k * S:(k + 1) * S], np.uint8).reshape(540, 960, 3)) for k in range(len(raw) // S)]
    row = Image.new("RGB", (1440, 290), "black")
    x, y = h["at"][0] + 6, h["at"][1] + 6
    cx, cy = min(max(x - 90, 0), 960 - 180), min(max(y - 67, 0), 540 - 135)
    th = fr[1].copy(); ImageDraw.Draw(th).rectangle([cx, cy, cx + 180, cy + 135], outline=(255, 0, 0), width=4)
    row.paste(th.resize((480, 270)), (0, 20))
    for k, im in enumerate(fr):
        row.paste(im.crop((cx, cy, cx + 180, cy + 135)).resize((320, 240), Image.NEAREST), (480 + 320 * k, 20))
    ImageDraw.Draw(row).text((4, 4), f"{n} t={h['t']} flicker={h['flicker']} flash={h['flash']} global={h['global']}", fill=(255, 255, 0))
    rows.append(row)
if rows:
    out = Image.new("RGB", (1440, 290 * len(rows)))
    for k, r in enumerate(rows):
        out.paste(r, (0, 290 * k))
    out.save(f"{n}.sheet.png")
print(n, [p["t"] for p in pick])
