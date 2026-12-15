"""side-by-side: compose.py out.png H img1 img2 ... (each scaled to height H)"""
import sys
from PIL import Image
out, H = sys.argv[1], int(sys.argv[2]); ims = []
for f in sys.argv[3:]:
    im = Image.open(f).convert('RGB'); ims.append(im.resize((int(im.size[0] * H / im.size[1]), H), Image.LANCZOS))
W = sum(i.size[0] for i in ims) + 10 * (len(ims) - 1); s = Image.new('RGB', (W, H), (0, 0, 0)); x = 0
for i in ims: s.paste(i, (x, 0)); x += i.size[0] + 10
s.save(out)
