"""Shot spans (film seconds) for CDKG-07 "Từ đối thủ thành đồng đội" Blender shots, and the frame list writer.
Frame k (1-based) of a shot = film time t0 + (k-1)/24. Raw renders go to videos/CDKG/CDKG-07/assets/blender_raw/<SHOT>/
(n%05d.png + n%05d.json label positions); tools/labels.py burns the labels into assets/blender/<SHOT>/.

    python lib3d/scenes/cdkg07_frames.py ISS_VN                 # whole shot -> .../ISS_VN/frames.json
    python lib3d/scenes/cdkg07_frames.py ISS_VN 430 431 --every 6

Scene modules: cdkg07_orbit.py (everything in orbit, ISS_RE effects in re_fx.py), cdkg07_pitch.py (ISS over a football pitch).
SOY37_L (the Soyuz 37 night launch) is archive film (NASA TV, Soyuz TMA-17M, July 2015), not a render.
Times follow videos/CDKG/CDKG-07/research/sentences.txt (voice of 11/12/2026, 7:41)."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPAN = {
    'ASIA': (0.0, 9.5), 'SAL_O': (9.5, 14.5),
    'ASTP_TWO': (63.7, 69.3), 'STACK_A': (69.3, 77.8), 'STACK_B': (87.1, 96.9), 'APAS': (101.8, 110.2), 'ASTP_SEP': (154.8, 163.25),
    'SAL6': (163.25, 175.0), 'SAL_DOCK': (233.4, 240.1), 'VN_ORBIT': (240.1, 247.3), 'VN_WIN': (257.8, 265.8),
    'SAL_TWO': (265.8, 282.9), 'SWAP': (282.9, 291.6),
    'MIR': (315.0, 322.8), 'ISS_PITCH': (347.3, 355.3), 'ISS_ORBIT': (355.3, 364.4),
    'ISS_VN': (427.7, 440.0), 'ISS_RE': (440.0, 451.0), 'ISS_SET': (451.0, 460.6),
}
SCENE = {s: ('cdkg07_pitch' if s == 'ISS_PITCH' else 'cdkg07_orbit') for s in SPAN}

if __name__ == '__main__':
    a = sys.argv[1:]
    def opt(name, default):
        if name in a: i = a.index(name); v = a[i + 1]; del a[i:i + 2]; return v
        return default
    every = int(opt('--every', 1)); d = opt('--dir', None); js = opt('--json', None)
    shot = a[0]; s0 = SPAN[shot][0]; t0, t1 = (float(a[1]), float(a[2])) if len(a) >= 3 else SPAN[shot]
    d = d or os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-07', 'assets', 'blender_raw', shot)
    js = js or os.path.join(d, 'frames.json')
    k0 = int(round((t0 - s0) * 24)) + 1; n = int(round((t1 - t0) * 24))
    fr = [{'T': round(s0 + (k - 1) / 24, 5), 'out': os.path.join(d, 'n%05d.png' % k).replace(os.sep, '/')} for k in range(k0, k0 + n, every)]
    os.makedirs(os.path.dirname(os.path.abspath(js)), exist_ok=True); json.dump(fr, open(js, 'w'), indent=0)
    print(f'{shot}: {len(fr)} frames  {t0}..{t1}  -> {js}')
