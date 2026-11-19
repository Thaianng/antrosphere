"""Contact sheet of every delivered T_*.png (for a final visual check)."""
import glob, sys
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None
R = "c:/space_web/unreal/source/maps_dl/"
fs = sorted(glob.glob(R + "*/T_*.png"))
w, h, cols = 480, 240, 4
rows = (len(fs) + cols - 1) // cols
sheet = Image.new("RGB", (w * cols, (h + 14) * rows))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    im = Image.open(f); im.draft("RGB", (w, h))
    t = im.convert("RGB").resize((w, h), Image.BOX)
    x, y = (i % cols) * w, (i // cols) * (h + 14)
    sheet.paste(t, (x, y + 14)); d.text((x + 2, y + 1), f.split("/")[-1].split("\\")[-1] + " " + str(im.size), fill=(255, 255, 0))
sheet.save(R + "_preview/sheet_delivered.jpg", quality=85)
