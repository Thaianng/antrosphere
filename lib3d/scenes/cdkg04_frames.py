"""Shot spans (film seconds) for CDKG-04 "Saturn V và N1" Blender shots, and the frame list writer.
Frame k (1-based) of a shot = film time t0 + (k-1)/24, written to videos/CDKG/CDKG-04/assets/blender/<SHOT>/n%05d.png.

    python lib3d/scenes/cdkg04_frames.py BASE_L                 # whole shot -> .../BASE_L/frames.json
    python lib3d/scenes/cdkg04_frames.py BASE_L 22.0 23.0       # part of it (k still counts from the shot's own t0)
    python lib3d/scenes/cdkg04_frames.py BASE_L --every 12 --json x.json

Scene modules: cdkg04_base.py (rockets/engines studio), cdkg04_props.py (everyday props), cdkg04_pad.py (Baikonur launches).
SCENE[shot] says which module renders it."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPAN = {
    # cdkg04_props.py
    'PLANE': (0.0, 7.0), 'MATCH': (38.6, 47.6), 'BOAT': (191.0, 196.8), 'MATCH6': (240.4, 252.4), 'WARE': (499.4, 517.2),
    # cdkg04_base.py
    'BASE_O': (7.0, 11.4), 'RACE': (11.4, 18.6), 'BASE_L': (21.8, 26.2), 'RACE_N': (26.2, 30.4), 'SCALE': (59.6, 67.4),
    'ENGPAIR': (150.2, 158.0), 'BASE_R': (158.0, 164.8), 'BASE_P': (172.6, 184.8), 'BASE_X': (184.8, 191.0), 'BASE_D': (252.4, 260.8),
    # cdkg04_pad.py
    'L3L': (301.4, 325.8), 'L5L': (325.8, 345.5), 'GLOW': (345.5, 356.6), 'PAD71': (356.6, 363.0), 'ROLL': (363.0, 375.2),
    'L7L': (375.2, 400.2), 'STEPPE': (400.2, 409.9),
}
SCENE = {s: ('cdkg04_props' if s in ('PLANE', 'MATCH', 'BOAT', 'MATCH6', 'WARE') else
             'cdkg04_pad' if s in ('L3L', 'L5L', 'GLOW', 'PAD71', 'ROLL', 'L7L', 'STEPPE') else 'cdkg04_base') for s in SPAN}

if __name__ == '__main__':
    a = sys.argv[1:]
    def opt(name, default):
        if name in a: i = a.index(name); v = a[i + 1]; del a[i:i + 2]; return v
        return default
    every = int(opt('--every', 1)); d = opt('--dir', None); js = opt('--json', None)
    shot = a[0]; s0 = SPAN[shot][0]; t0, t1 = (float(a[1]), float(a[2])) if len(a) >= 3 else SPAN[shot]
    d = d or os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-04', 'assets', 'blender', shot)
    js = js or os.path.join(d, 'frames.json')
    k0 = int(round((t0 - s0) * 24)) + 1; n = int(round((t1 - t0) * 24))
    fr = [{'T': round(s0 + (k - 1) / 24, 5), 'out': os.path.join(d, 'n%05d.png' % k).replace(os.sep, '/')} for k in range(k0, k0 + n, every)]
    os.makedirs(os.path.dirname(os.path.abspath(js)), exist_ok=True); json.dump(fr, open(js, 'w'), indent=0)
    print(f'{shot}: {len(fr)} frames  {t0}..{t1}  -> {js}')
