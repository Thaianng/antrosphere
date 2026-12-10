"""Shot spans (film seconds) for CDKG-06 "Cuộc đua sang các hành tinh" Blender shots, and the frame list writer.
Frame k (1-based) of a shot = film time t0 + (k-1)/24, written to videos/CDKG/CDKG-06/assets/blender/<SHOT>/n%05d.png.

    python lib3d/scenes/cdkg06_frames.py V13                 # whole shot -> .../V13/frames.json
    python lib3d/scenes/cdkg06_frames.py V13 190.0 191.0     # part of it
    python lib3d/scenes/cdkg06_frames.py V13 --every 24 --json x.json

Scene modules: cdkg06_venus.py (Venus surface + cloud deck), cdkg06_mars.py (Mars surface), cdkg06_space.py (planets from space).
Times follow videos/CDKG/CDKG-06/research/sentences.txt (voice of 10/12/2026, 8:11)."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPAN = {
    # cdkg06_venus.py
    'VSURF_O': (0.0, 10.5), 'V13_O': (10.5, 18.6), 'V4_DESC': (103.6, 119.3), 'V7_TOUCH': (135.2, 155.2),
    'V7_SINK': (155.2, 166.0), 'V13': (187.4, 200.6), 'VWIDE': (200.6, 209.4),
    # cdkg06_mars.py
    'M3_STORM_O': (18.6, 27.2), 'MARS_THIN': (214.2, 226.0), 'M3_DESC': (226.0, 239.8), 'M3_LAND': (249.5, 260.7),
    'VK_LAND': (309.2, 318.9), 'VK_SURF': (328.5, 334.1), 'VK_ARM': (334.1, 351.6),
    # cdkg06_space.py
    'VENUS_SPACE': (31.9, 46.0), 'MARINER2': (52.6, 67.4), 'MARINER4': (67.6, 73.6), 'VENUS_APP': (97.1, 103.6),
    'M3_ARR': (239.8, 249.5), 'M9_ORBIT': (266.6, 274.0), 'VOY_NEP': (414.8, 420.6), 'PLANETS': (434.4, 467.6),
}
MOD = {'cdkg06_venus': ('VSURF_O', 'V13_O', 'V4_DESC', 'V7_TOUCH', 'V7_SINK', 'V13', 'VWIDE'),
       'cdkg06_mars': ('M3_STORM_O', 'MARS_THIN', 'M3_DESC', 'M3_LAND', 'VK_LAND', 'VK_SURF', 'VK_ARM')}
SCENE = {s: next((m for m, v in MOD.items() if s in v), 'cdkg06_space') for s in SPAN}

if __name__ == '__main__':
    a = sys.argv[1:]
    def opt(name, default):
        if name in a: i = a.index(name); v = a[i + 1]; del a[i:i + 2]; return v
        return default
    every = int(opt('--every', 1)); d = opt('--dir', None); js = opt('--json', None)
    shot = a[0]; s0 = SPAN[shot][0]; t0, t1 = (float(a[1]), float(a[2])) if len(a) >= 3 else SPAN[shot]
    d = d or os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-06', 'assets', 'blender', shot)
    js = js or os.path.join(d, 'frames.json')
    k0 = int(round((t0 - s0) * 24)) + 1; n = int(round((t1 - t0) * 24))
    fr = [{'T': round(s0 + (k - 1) / 24, 5), 'out': os.path.join(d, 'n%05d.png' % k).replace(os.sep, '/')} for k in range(k0, k0 + n, every)]
    os.makedirs(os.path.dirname(os.path.abspath(js)), exist_ok=True); json.dump(fr, open(js, 'w'), indent=0)
    print(f'{shot}: {len(fr)} frames  {t0}..{t1}  -> {js}')
