"""Shared math for the Kamchatka night shot (CDKG-01 scene 3.4, second half): terrain height, camera, warhead breakup.
Pure Python. km, x = East, y = North, z = Up, observer at Klyuchi (56.32 N, 160.85 E). Time T = CDKG-01 voice seconds.

Breakup: the first R-7 dummy warhead came apart in the lower atmosphere over Kamchatka (RussianSpaceWeb: ~10 km up).
Here it bursts at T_B on the word "vỡ", 13 km up, ~27 km to the south-west, 12 km up, moving ENE at ~3.5 km/s, 32 deg down [E].
Fragments: own drag (v = v0 / (1 + v0 k t)), own burn-out; glowing trains that fade over ~2 s."""
import math, random
R_E = 6371.0
def ll(lat, lon): return ((lon - 160.85) * 111.32 * math.cos(math.radians(56.32)), (lat - 56.32) * 111.2)
# (name, lat, lon, summit km, cone radius km)
VOLC = [('Klyuchevskaya', 56.056, 160.642, 4.75, 14.0), ('Kamen', 56.02, 160.593, 4.58, 9.0), ('Bezymianny', 55.972, 160.595, 2.88, 7.0),
        ('Ushkovsky', 56.07, 160.47, 3.94, 13.0), ('Krestovsky', 56.10, 160.52, 4.06, 8.0), ('Ostry Tolbachik', 55.937, 160.47, 3.68, 9.0),
        ('Plosky Tolbachik', 55.83, 160.33, 3.09, 14.0)]
VXY = [(ll(la, lo), h, r) for _, la, lo, h, r in VOLC]
MASSIF = ll(56.0, 160.55)
def _n(x, y):                                                     # cheap smooth value noise from sines
    return (math.sin(x * 1.7 + math.sin(y * 1.3)) + math.sin(y * 2.3 + math.sin(x * 0.9) * 1.7) + 0.5 * math.sin((x + y) * 4.1 + math.sin(x * 3.3))) / 2.5
def height(x, y):
    r = math.hypot(x, y)
    dm = math.hypot(x - MASSIF[0], y - MASSIF[1])
    h = 0.03 + 0.012 * _n(x * 3, y * 3) + 1.5 * math.exp(-(dm / 20.0) ** 2)          # valley floor + the shield the group stands on
    for (vx, vy), H, Rc in VXY:
        d = math.hypot(x - vx, y - vy)
        if d < Rc:
            u = d / Rc; a = math.atan2(y - vy, x - vx)
            gully = 1 - 0.07 * (0.5 + 0.5 * math.sin(a * 23 + 3 * _n(x * 0.7, y * 0.7))) * u     # radial gullies, deeper down the flank
            h = max(h, (H * (1 - u) ** 1.5 + 0.6 * u) * gully)
    h += 0.10 * _n(x * 0.6, y * 0.6) * min(1, r / 6)                                  # rolling ground, flat at the observer
    return h - r * r / (2 * R_E)

def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def _pose(bearing, elev, lens):
    b, e = math.radians(bearing), math.radians(elev)
    fw = [math.sin(b) * math.cos(e), math.cos(b) * math.cos(e), math.sin(e)]
    rt = [math.cos(b), -math.sin(b), 0.0]                                              # fw x up(0,0,1)
    up = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]]
    return [0.0, 0.0, height(0.0, 0.0) + 0.0022], rt, up, fw, lens
T_START, T_TILT0, T_TILT1, T_END = 245.9, 251.6, 258.4, 261.45
def cam(T):
    u = ss((T - T_TILT0) / (T_TILT1 - T_TILT0))
    drift = 1.2 * (T - T_START) / (T_END - T_START)
    return _pose(214.0 - 4.0 * u + drift, 14.0 + 40.0 * u, 28.0)

def project(p, pose, W, H):
    pos, rt, up, fw, lens = pose; d = [p[i] - pos[i] for i in range(3)]; z = sum(d[i] * fw[i] for i in range(3))
    if z <= 1e-6: return None
    F = W / 2 * lens / 18.0
    return (W / 2 + F * sum(d[i] * rt[i] for i in range(3)) / z, H / 2 - F * sum(d[i] * up[i] for i in range(3)) / z, z)

# ---------- the breakup
T_B = 244.96
_b = math.radians(236.0); P_B = [27.0 * math.sin(_b), 27.0 * math.cos(_b), 12.0]
_h, _g = math.radians(70.0), math.radians(32.0)
D_B = [math.sin(_h) * math.cos(_g), math.cos(_h) * math.cos(_g), -math.sin(_g)]
V_IN = 3.6
def _rot(d, yaw, pitch):
    b = math.atan2(d[0], d[1]) + yaw; g = math.asin(max(-1, min(1, d[2]))) + pitch
    return [math.sin(b) * math.cos(g), math.cos(b) * math.cos(g), math.sin(g)]
rng = random.Random(1957)
FRAGS = []                                     # (dir, v0, k drag, burn-out s, peak brightness, colour)
FRAGS.append((_rot(D_B, 0.0, 0.0), 3.4, 0.05, 4.6, 1.0, (1.0, 0.82, 0.55)))          # the heavy core
for i in range(8):
    FRAGS.append((_rot(D_B, rng.uniform(-0.38, 0.38), rng.uniform(-0.25, 0.18)), rng.uniform(2.6, 3.4), rng.uniform(0.12, 0.45),
                  rng.uniform(1.6, 4.0), rng.uniform(0.35, 0.75), (1.0, rng.uniform(0.6, 0.8), rng.uniform(0.35, 0.5))))
SPARKS = [(_rot(D_B, rng.uniform(-0.25, 0.25), rng.uniform(-0.2, 0.15)), rng.uniform(1.5, 3.0), rng.uniform(0.8, 2.5), rng.uniform(0.3, 1.4),
           rng.uniform(0.08, 0.22)) for _ in range(70)]
def _pos(d, v0, k, t):
    s = math.log(1 + v0 * k * t) / k; return [P_B[i] + d[i] * s for i in range(3)]
def incoming(t):                               # before the breakup (t < 0): the intact warhead on its way in
    return [P_B[i] + D_B[i] * V_IN * t for i in range(3)]
def bodies(T):
    """list of (kind, position fn(t), t_now, burn-out, peak, colour) for the overlay."""
    t = T - T_B; out = []
    for d, v0, k, tb, pk, col in FRAGS: out.append(('frag', lambda tt, d=d, v0=v0, k=k: _pos(d, v0, k, tt), t, tb, pk, col))
    for d, v0, k, tb, pk in SPARKS: out.append(('spark', lambda tt, d=d, v0=v0, k=k: _pos(d, v0, k, tt), t, tb, pk, (1.0, 0.7, 0.4)))
    return out

if __name__ == '__main__':
    for name, (x, y), H, Rc in [(v[0], ll(v[1], v[2]), v[3], v[4]) for v in VOLC]:
        print('%-17s bearing %5.1f  dist %5.1f km  elev %4.1f deg' % (name, math.degrees(math.atan2(x, y)) % 360, math.hypot(x, y), math.degrees(math.atan2(height(x, y), math.hypot(x, y)))))
    for T in (245.9, 247.0, 249.0, 251.0):
        pose = cam(T); t = T - T_B
        pts = [project(_pos(d, v0, k, t), pose, 1920, 1080) for d, v0, k, *_ in FRAGS]
        print(T, [(round(p[0]), round(p[1])) for p in pts if p][:5], 'alt', round(_pos(*FRAGS[0][:3], t)[2], 1))
