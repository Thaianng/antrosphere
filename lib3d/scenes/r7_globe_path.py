"""Shared math for the R-7 globe shot (CDKG-01 scene 3.3): trajectory arcs, Sun, camera path. Pure Python (no bpy, no numpy)
so Blender (r7_globe.py, Earth plates) and the overlay (r7_globe_overlay.py, arcs + labels drawn in 2-D) use the same camera.

Units: km, Earth-centred ECEF (z = north pole). Time T = CDKG-01 voice seconds, shot 225.5-239.7.
First R-7 flight 21 Aug 1957 ~12:25 UTC, Tyuratam (45.92 N, 63.34 E) -> Kura range, Kamchatka (~57.3 N, 160.9 E [E]).
Great circle 6,260 km ("khoảng sáu nghìn"). Arc drawn as a minimum-energy ellipse for that range (apogee computed below);
V-2 arc 320 km / ~88 km apogee laid from the same pad on the same heading, for scale. Both are illustrations ("minh hoạ")."""
import math
R, MU = 6371.0, 398600.0

def v3(x, y, z): return [x, y, z]
def add(a, b): return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
def sub(a, b): return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
def mul(a, k): return [a[0] * k, a[1] * k, a[2] * k]
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def cross(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
def norm(a): l = math.sqrt(dot(a, a)); return [a[0] / l, a[1] / l, a[2] / l]
def ecef(lat, lon): la, lo = math.radians(lat), math.radians(lon); return [math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)]
def slerp(a, b, t):
    om = math.acos(max(-1, min(1, dot(a, b))))
    if om < 1e-9: return a
    return add(mul(a, math.sin((1 - t) * om) / math.sin(om)), mul(b, math.sin(t * om) / math.sin(om)))

PAD, KURA = ecef(45.92, 63.34), ecef(57.3, 160.9)
PSI = math.acos(dot(PAD, KURA))                      # range angle (rad), 0.983 -> 6,260 km
NPL = norm(cross(PAD, KURA))

# minimum-energy ballistic ellipse for range angle PSI from r = R (burnout height ignored): flight-path angle and speed
GAM = (math.pi - PSI) / 4
V0 = math.sqrt(MU / R * 2 * math.sin(PSI / 2) / (1 + math.sin(PSI / 2)))
def _ellipse():
    h = R * V0 * math.cos(GAM); en = V0 * V0 / 2 - MU / R; a = -MU / (2 * en); e = math.sqrt(max(0.0, 1 - h * h / (MU * a)))
    p = h * h / MU; return a, e, p
A_ELL, E_ELL, P_ELL = _ellipse()
APOGEE = A_ELL * (1 + E_ELL) - R                     # ~1,190 km
def r7_alt(s):
    """altitude (km) at fraction s of the range: conic r(theta) with the apse at mid-range."""
    th = (s - 0.5) * PSI                              # angle from apogee
    return P_ELL / (1 - E_ELL * math.cos(th)) - R
def r7_point(s): return mul(norm(slerp(PAD, KURA, s)), R + max(0.0, r7_alt(s)))

V2_RANGE, V2_APO = 320.0, 88.0
HEAD = norm(cross(NPL, PAD))                          # initial heading of the R-7 arc (tangent at the pad)
def v2_point(s):
    ang = s * V2_RANGE / R; g = add(mul(PAD, math.cos(ang)), mul(HEAD, math.sin(ang)))
    return mul(norm(g), R + V2_APO * 4 * s * (1 - s))

# the flight: warhead position along the arc in screen time (illustration: ~25 min of flight in ~6 s)
T0, T_ARR, T_V2A, T_V2B, T_END = 225.5, 231.9, 233.0, 234.2, 239.7
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def r7_s(T): return ss((T - 225.7) / (T_ARR - 225.7)) if T < T_ARR else 1.0
def v2_s(T): return ss((T - T_V2A) / (T_V2B - T_V2A))

# Sun: 21 Aug 1957 12:40 UTC (mid-flight)
def sun_ecef():
    d = -15472.983 + 15 / 1440.0
    g = math.radians((357.529 + 0.98560028 * d) % 360); q = (280.459 + 0.98564736 * d) % 360
    L = math.radians(q + 1.915 * math.sin(g) + 0.020 * math.sin(2 * g)); e = math.radians(23.439 - 0.00000036 * d)
    ra = math.atan2(math.cos(e) * math.sin(L), math.cos(L)); dec = math.asin(math.sin(e) * math.sin(L))
    gmst = math.radians(((18.697374558 + 24.06570982441908 * d) % 24) * 15); h = ra - gmst
    return [math.cos(dec) * math.cos(h), math.cos(dec) * math.sin(h), math.sin(dec)]
SUN = sun_ecef()

# camera: from the +NPL side of the arc plane (Europe/Arctic side, sunlit; Vietnam stays on the far side), tilted 38 deg off
# the plane so the ground track lies on the visible face and the arc's height still reads. Starts close over the pad, eases
# back to the full view while the warhead flies, then drifts slowly toward Kamchatka for the re-entry in scene 3.4.
LENS = 35.0
SIDE, TILT = -1.0, 22.0                              # -1: south side of the arc plane (map-like: Kazakhstan left, Kamchatka right)
MID = norm(add(PAD, KURA))
def _pose(dirv, dist, look):
    pos = mul(dirv, dist); fw = norm(sub(look, pos)); rt = norm(cross(fw, [0, 0, 1])); up = cross(rt, fw)
    return pos, rt, up, fw
def cam(T):
    a = math.radians(TILT); N_ = mul(NPL, SIDE)
    far_dir = norm(add(mul(MID, math.cos(a)), mul(N_, math.sin(a))))
    far_look = mul(norm(add(MID, mul(PAD, 0.0))), R + 450.0)
    near_dir = norm(add(mul(norm(add(PAD, mul(MID, 0.25))), math.cos(a)), mul(N_, math.sin(a))))
    near_look = mul(norm(slerp(PAD, KURA, 0.18)), R + 300.0)
    u = ss((T - T0) / 4.8)
    d_near, d_far = R + 2600.0, R + 9600.0
    dist = math.exp(math.log(d_near) + (math.log(d_far) - math.log(d_near)) * u)
    dirv = norm(slerp(near_dir, far_dir, u)); look = add(mul(near_look, 1 - u), mul(far_look, u))
    w = ss((T - 234.5) / (T_END - 234.5))            # end: slow push toward the impact end
    if w > 0:
        k_dir = norm(add(mul(norm(add(KURA, mul(MID, 0.6))), math.cos(a)), mul(N_, math.sin(a))))
        dirv = norm(slerp(dirv, k_dir, 0.35 * w)); dist = dist * (1 - 0.22 * w)
        look = add(mul(look, 1 - 0.45 * w), mul(mul(KURA, R + 200.0), 0.45 * w))
    return _pose(dirv, dist, look)

def project(p, pose, W, H):
    """pixel (x, y) and depth of ECEF point p, or None behind the camera. Pinhole, 36 mm horizontal sensor."""
    pos, rt, up, fw = pose; d = sub(p, pos); z = dot(d, fw)
    if z <= 1e-6: return None
    F = W / 2 * LENS / 18.0
    return (W / 2 + F * dot(d, rt) / z, H / 2 - F * dot(d, up) / z, z)

def hidden(p, pose):
    """True if the Earth (sphere R) blocks the line of sight from the camera to p."""
    o = pose[0]; d = sub(p, o); L = math.sqrt(dot(d, d)); u = mul(d, 1 / L)
    b = dot(o, u); c = dot(o, o) - R * R; disc = b * b - c
    if disc <= 0: return False
    t1 = -b - math.sqrt(disc)
    return 0 < t1 < L - 1.0

if __name__ == '__main__':
    print('range km %.0f  apogee km %.0f  v0 %.2f km/s  gamma %.1f deg' % (PSI * R, APOGEE, V0, math.degrees(GAM)))
    print('mid alt', r7_alt(0.5), 'end alts', r7_alt(0.0), r7_alt(1.0))
    VN = [ecef(16.5, 112.0), ecef(10.0, 114.0), ecef(21.0, 105.8), ecef(10.8, 106.7)]
    for T in (225.5, 227.0, 229.0, 231.0, 233.0, 236.0, 239.7):
        pose = cam(T); W, H = 1920, 1080
        pa = project(mul(PAD, R), pose, W, H); pk = project(mul(KURA, R), pose, W, H)
        vn = [(project(mul(v, R), pose, W, H), hidden(mul(v, R), pose)) for v in VN]
        print(T, 'alt %.0f' % (math.sqrt(dot(pose[0], pose[0])) - R), 'pad', pa and tuple(round(x) for x in pa[:2]), 'kura', pk and tuple(round(x) for x in pk[:2]),
              'VN', [(v[0] and tuple(round(x) for x in v[0][:2]), v[1]) for v in vn])
