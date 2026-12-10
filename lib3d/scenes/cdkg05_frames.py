"""Shot spans (film seconds) for CDKG-05 "Apollo 11: mã lỗi 1202" Blender shots, and the frame list writer.
Frame k (1-based) of a shot = film time t0 + (k-1)/24, written to videos/CDKG/CDKG-05/assets/blender/<SHOT>/n%05d.png.

    python lib3d/scenes/cdkg05_frames.py DSKY_A                 # whole shot -> .../DSKY_A/frames.json
    python lib3d/scenes/cdkg05_frames.py DSKY_A 18.0 19.0       # part of it
    python lib3d/scenes/cdkg05_frames.py DSKY_A --every 12 --json x.json

Scene modules: cdkg05_dsky.py (DSKY in the dim LM cabin), cdkg05_landing.py (real Tranquility Base terrain + LM).
Times follow videos/CDKG/CDKG-05/research/sentences.txt (voice of 10/12/2026)."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPAN = {
    # cdkg05_dsky.py
    'DSKY_O': (0.0, 7.8), 'DSKY_A': (17.4, 26.2), 'DSKY_B': (239.0, 245.2), 'DSKY_C': (273.5, 287.0), 'DSKY_K': (489.5, 506.3),
    # cdkg05_landing.py
    # (window view, dust and touchdown = the real 16 mm DAC film from Eagle's right window)
    'DESC_O': (7.8, 17.4), 'SHADOW': (37.6, 45.7), 'WIN_A': (319.6, 327.1), 'LANDED': (341.5, 350.4),
}
SCENE = {s: ('cdkg05_dsky' if s.startswith('DSKY') else 'cdkg05_landing') for s in SPAN}

if __name__ == '__main__':
    a = sys.argv[1:]
    def opt(name, default):
        if name in a: i = a.index(name); v = a[i + 1]; del a[i:i + 2]; return v
        return default
    every = int(opt('--every', 1)); d = opt('--dir', None); js = opt('--json', None)
    shot = a[0]; s0 = SPAN[shot][0]; t0, t1 = (float(a[1]), float(a[2])) if len(a) >= 3 else SPAN[shot]
    d = d or os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-05', 'assets', 'blender', shot)
    js = js or os.path.join(d, 'frames.json')
    k0 = int(round((t0 - s0) * 24)) + 1; n = int(round((t1 - t0) * 24))
    fr = [{'T': round(s0 + (k - 1) / 24, 5), 'out': os.path.join(d, 'n%05d.png' % k).replace(os.sep, '/')} for k in range(k0, k0 + n, every)]
    os.makedirs(os.path.dirname(os.path.abspath(js)), exist_ok=True); json.dump(fr, open(js, 'w'), indent=0)
    print(f'{shot}: {len(fr)} frames  {t0}..{t1}  -> {js}')
