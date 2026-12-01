"""Frame list for lib3d/scenes/cdkg03_orbit.py: frame k (1-based) = film time t0 + (k-1)/24, written to
videos/CDKG/CDKG-03/assets/blender/<SHOT>/n%05d.png (or --dir). Default span = the shot's span in cdkg03_orbit.SPAN.

    python lib3d/scenes/cdkg03_frames.py GA                    # whole shot -> videos/CDKG/CDKG-03/assets/blender/GA/frames.json
    python lib3d/scenes/cdkg03_frames.py GA 392.6 400.0        # part of it (same numbering scheme, k counts from the given t0)
    python lib3d/scenes/cdkg03_frames.py GA --every 12 --json x.json   # every 12th frame (preview)"""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPAN = {'F7': (188.8, 205.0), 'F7RE': (205.0, 212.7), 'V2EVA': (265.0, 274.5), 'GEM': (356.8, 381.0), 'GA': (392.6, 409.4), 'SOY': (513.3, 527.2)}
a = sys.argv[1:]
def opt(name, default):
    if name in a: i = a.index(name); v = a[i + 1]; del a[i:i + 2]; return v
    return default
every = int(opt('--every', 1)); fps = float(opt('--fps', 24)); d = opt('--dir', None); js = opt('--json', None)
shot = a[0]; t0, t1 = (float(a[1]), float(a[2])) if len(a) >= 3 else SPAN[shot]
d = d or os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-03', 'assets', 'blender', shot)
js = js or os.path.join(d, 'frames.json')
n = int(round((t1 - t0) * fps))
fr = [{'T': round(t0 + (k - 1) / fps, 5), 'out': os.path.join(d, 'n%05d.png' % k).replace(os.sep, '/')} for k in range(1, n + 1, every)]
os.makedirs(os.path.dirname(os.path.abspath(js)), exist_ok=True); json.dump(fr, open(js, 'w'), indent=0)
print(f'{shot}: {len(fr)} frames  {t0}..{t1}  -> {js}')
