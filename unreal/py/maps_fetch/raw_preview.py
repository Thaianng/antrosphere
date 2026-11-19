import sys, glob; sys.path.insert(0, "c:/space_web/unreal/source/maps_dl/_scripts")
from common import *
import tifffile
for p in sys.argv[1:]:
    with tifffile.TiffFile(p) as t:
        pg = t.pages[0]
        a = pg.asarray(out="memmap") if not pg.is_tiled else pg.asarray()
    print(p, a.shape, a.dtype)
    step = max(1, a.shape[1] // 2048)
    s = np.asarray(a[::step, ::step])
    if s.ndim == 3 and s.shape[2] > 3: s = s[..., :3]
    print("  zero frac", float((s == 0).mean() if s.ndim == 2 else (s.max(-1) == 0).mean()), "min/max", s.min(), s.max())
    name = p.split("/")[0] + "_" + os.path.basename(p)[:20]
    preview(s, "_preview/raw_" + name + ".jpg", 1024)
