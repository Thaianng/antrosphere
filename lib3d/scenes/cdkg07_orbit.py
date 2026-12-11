"""CDKG-07 orbital shots (Space Race ep. 7): Apollo-Soyuz, Salyut 6 + Soyuz 36/37, Mir, ISS over real-Earth plates.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg07_orbit.py -- --shot SHOT (--t T --out x.png | --frames f.json) [--res W H] [--spp N]

Spans and the frame writer: cdkg07_frames.py. Every frame also writes <out>.json: screen positions of the shot's labels
(craft points projected by Blender, places on Earth projected from the plate camera, hidden when behind the planet), burnt
in afterwards by videos/CDKG/CDKG-07/tools/labels.py (so a wording change never needs a re-render).

World: local East-North-Up metres at the orbit reference point (craft at the origin), plates in ECEF km (earthplate.py),
as in cdkg03_orbit.py. Orbits are circular great circles at the real altitude/inclination; places and times marked [E]
are chosen for light and framing, not the documented ground track.

  ASTP_TWO  Soyuz 19 and Apollo + docking module 20-30 m apart, closing (July 1975, over Europe [E])
  STACK_A/B the docked stack Apollo - DM - Soyuz; labels for the two cabin atmospheres (B: the DM and Soyuz at ~0.68 atm)
  APAS      the two androgynous APAS-75 halves alone, closing and touching (the rest of both ships hidden: illustration)
  ASTP_SEP  19 July 1975: Apollo + DM backs away from Soyuz 19
  SAL_O / SAL6  Salyut 6 with a Soyuz 7K-T at each port over South-East Asia
  SAL_DOCK  24 Jul 1980: Soyuz 37 closes on the aft port, Soyuz 36 at the front port
  VN_ORBIT  looking past Salyut 6 down at Viet Nam; VN_WIN: Viet Nam through a porthole (round mask added in labels.py)
  SAL_TWO   both Soyuz labelled 36 / 37;  SWAP: Soyuz 36 undocks and backs away (the visitors' ride home)
  MIR       Mir 1995 over the Gulf of Mexico [E]
  ISS_ORBIT / ISS_VN / ISS_SET  ISS 2025 over the Gulf / over Viet Nam / into Earth's shadow
  ASIA      no craft: Asia from ~3 000 km, country labels for the cold open
  ISS_RE    illustration of the planned deorbit (early 2030s): a Dragon-like tug at the forward port burns, the station
            heats in a plasma sheath at ~120 km, the arrays tear off and the pieces trail away (over the South Pacific)
"""
import bpy, math, sys, os, json
from mathutils import Vector, Matrix, Quaternion
from bpy_extras.object_utils import world_to_camera_view
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE); ROOT = os.path.dirname(LIB)
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(LIB, 'earth')); sys.path.insert(0, os.path.join(LIB, 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
from cdkg07_frames import SPAN
SHOT = arg('--shot', default='ISS_VN', cast=str)
T0, T1 = SPAN[SHOT]
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=T0), 'out': arg('--out', default='c7.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=48, cast=int)
CACHE = arg('--cache', default=os.path.join(HERE, 'cache', 'cdkg07_' + SHOT), cast=str)
GLB = os.path.join(ROOT, 'out', 'glb')
from r7_globe_path import R, MU, ecef
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def lerp(a, b, k): return a + (b - a) * k

# ---------------- Sun (low-precision ephemeris, ECEF unit vector)
def jd(Y, M, D, h=0, mi=0, s=0.0):
    if M <= 2: Y -= 1; M += 12
    A = Y // 100; B = 2 - A + A // 4
    return int(365.25 * (Y + 4716)) + int(30.6001 * (M + 1)) + D + B - 1524.5 + (h + mi / 60 + s / 3600) / 24
def sun_ecef(j):
    d = j - 2451545.0
    g = math.radians((357.529 + 0.98560028 * d) % 360); q = (280.459 + 0.98564736 * d) % 360
    L = math.radians(q + 1.915 * math.sin(g) + 0.020 * math.sin(2 * g)); e = math.radians(23.439 - 0.00000036 * d)
    ra = math.atan2(math.cos(e) * math.sin(L), math.cos(L)); dec = math.asin(math.sin(e) * math.sin(L))
    gmst = math.radians(((18.697374558 + 24.06570982441908 * d) % 24) * 15); h = ra - gmst
    return Vector((math.cos(dec) * math.cos(h), math.cos(dec) * math.sin(h), math.sin(dec)))

def az_for(lat, inc, asc=True):
    """heading (deg from north) of a prograde orbit of inclination inc crossing latitude lat"""
    s = min(1.0, math.cos(math.radians(inc)) / math.cos(math.radians(lat))); a = math.degrees(math.asin(s))
    return a if asc else 180 - a

# ---------------- per shot: orbit point (lat, lon, heading, alt km, UTC at T0), plate region, lens, exposure
ASTP = (51.8, 225.0); SAL = (51.6, 345.0); MIRO = (51.6, 395.0); ISSO = (51.64, 420.0)
def orb(lat, lon, o, utc, asc=True): return (lat, lon, az_for(lat, o[0], asc), o[1], utc)
CFG = {
    'ASTP_TWO': dict(orb=orb(47.0, -6.0, ASTP, (1975, 7, 17, 15, 40, 0)), region='eu7b', lens=35, ev=0.5),
    'STACK_A':  dict(orb=orb(50.0, 2.0, ASTP, (1975, 7, 17, 16, 20, 0)), region='eu7', lens=32, ev=0.5),
    'STACK_B':  dict(orb=orb(50.5, 4.0, ASTP, (1975, 7, 18, 16, 0, 0)), region='eu7', lens=32, ev=0.5),
    'APAS':     dict(orb=orb(48.0, -3.0, ASTP, (1975, 7, 17, 15, 50, 0)), region='eu7b', lens=40, ev=0.6),
    'ASTP_SEP': dict(orb=orb(49.0, 0.0, ASTP, (1975, 7, 19, 15, 30, 0)), region='eu7b', lens=30, ev=0.5),
    'SAL_O':    dict(orb=orb(47.0, 2.0, SAL, (1980, 7, 26, 12, 0, 0)), region='eu7', lens=32, ev=0.5),
    'SAL6':     dict(orb=orb(50.0, 6.0, SAL, (1980, 7, 22, 11, 30, 0)), region='eu7', lens=30, ev=0.5),
    'SAL_DOCK': dict(orb=orb(45.0, 66.0, SAL, (1980, 7, 24, 8, 0, 0)), region='none', lens=32, ev=0.5),
    'VN_ORBIT': dict(orb=orb(13.0, 104.5, SAL, (1980, 7, 27, 4, 10, 0)), region='vn', lens=24, ev=0.45),
    'VN_WIN':   dict(orb=orb(14.5, 105.5, SAL, (1980, 7, 28, 4, 10, 0)), region='vn', lens=20, ev=0.45),
    'SAL_TWO':  dict(orb=orb(-20.0, 60.0, SAL, (1980, 7, 29, 8, 0, 0)), region='none', lens=30, ev=0.5),
    'SWAP':     dict(orb=orb(-25.0, 65.0, SAL, (1980, 7, 31, 8, 0, 0)), region='none', lens=30, ev=0.5),
    'MIR':      dict(orb=orb(24.0, -86.0, MIRO, (1995, 7, 1, 17, 0, 0)), region='gulf', lens=30, ev=0.5),
    'ISS_ORBIT': dict(orb=orb(25.0, -84.0, ISSO, (2025, 6, 20, 17, 0, 0)), region='gulf', lens=24, ev=0.5),
    'ISS_VN':   dict(orb=orb(12.5, 105.0, ISSO, (2025, 3, 25, 4, 0, 0)), region='vn', lens=26, ev=0.5),
    'ISS_SET':  dict(orb=orb(30.0, 137.0, ISSO, (2025, 3, 25, 9, 5, 0)), region='vn', lens=26, ev=0.6),
    'ISS_RE':   dict(orb=orb(-47.0, -128.0, (51.64, 120.0), (2031, 1, 16, 3, 20, 0), asc=False), region='none', lens=28, ev=0.5),
    'ASIA':     dict(orb=(15.0, 104.0, 0.0, 0.0, (2025, 3, 25, 4, 30, 0)), region='vn', lens=32, ev=0.4),
}
C = CFG[SHOT]
LAT0, LON0, AZ0, ALT0, UTC = C['orb']
J0 = jd(*UTC)
P0 = Vector(ecef(LAT0, LON0)); _e0 = Vector((0, 0, 1)).cross(P0).normalized(); _n0 = P0.cross(_e0).normalized()
H0 = (_n0 * math.cos(math.radians(AZ0)) + _e0 * math.sin(math.radians(AZ0))).normalized()
V_ORB = math.sqrt(MU / (R + ALT0)) if ALT0 > 0 else 0.0
def ref_ecef(T):
    th = V_ORB * (T - T0) / (R + ALT0)
    return (P0 * math.cos(th) + H0 * math.sin(th)) * (R + ALT0)
def frame_at(T):
    s = ref_ecef(T); up = s.normalized(); east = Vector((0, 0, 1)).cross(up).normalized(); north = up.cross(east)
    return s, up, east, north
def vel_enu(T):
    s, up, east, north = frame_at(T); v = (ref_ecef(T + 0.5) - ref_ecef(T - 0.5)).normalized()
    return Vector((v.dot(east), v.dot(north), v.dot(up))).normalized()
SUN = sun_ecef(J0)

# ---------------- scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100; sc.render.fps = 24
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
sc.view_settings.exposure = arg('--ev', default=C['ev'])
sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sunE', default=5.0); sl.angle = math.radians(0.53)
so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so)
LENS = arg('--lens', default=C['lens'])
cd = bpy.data.cameras.new('Cam'); cd.lens = LENS; cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'; cd.clip_start = 0.05; cd.clip_end = 1e6
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam

def load_glb(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, name + '.glb'))
    new = [o for o in bpy.data.objects if o not in before]
    root = next(o for o in new if o.parent is None and o.type == 'EMPTY')
    for o in new:
        if o.name not in sc.collection.objects and not any(o.name in c.objects for c in sc.collection.children_recursive): sc.collection.objects.link(o)
    for o in new:                                   # cutaway helpers and lights off
        if o.type in ('LIGHT', 'CAMERA') or o.name.startswith('_cutaway'): o.hide_render = True
    root.rotation_mode = 'QUATERNION'
    return root, new
def find(objs, prefix):
    c = [o for o in objs if o.name == prefix] or [o for o in objs if o.name.startswith(prefix)]
    return c[0] if c else None
def hide_tree(o):
    for x in [o] + list(o.children_recursive): x.hide_render = True; x.hide_viewport = True
def node(name):
    o = bpy.data.objects.new(name, None); sc.collection.objects.link(o); o.rotation_mode = 'QUATERNION'; return o
def q_axes(zdir, ydir):
    """quaternion taking local +z to zdir and local +y as close as possible to ydir"""
    z = zdir.normalized(); x = ydir.cross(z).normalized(); y = z.cross(x)
    return Matrix((x, y, z)).transposed().to_quaternion()
FLIP = Quaternion((1, 0, 0), math.pi)               # 180 deg about x: a craft's +z port turned to face -z

# ================================================================ craft
piv = node('Pivot')                                  # the stack; its +z = the craft long axis
LAB = []                                             # (text, kind, fn(T) -> world point or ('ll', lat, lon), t0, t1)
MOVE = {}

# --- ASTP stack, all in DM coordinates: DM base (drogue, Apollo side) z = 0, DM APAS face z = 3.15
def astp(soyuz=True, apollo=True, dm=True):
    out = {}
    if apollo:
        r, o = load_glb('apollo-csm'); r.parent = piv; r.location = (0, 0, -3.23); out['csm'] = (r, o)   # docking ring face on the DM base
    if dm:
        r, o = load_glb('astp-dm'); r.parent = piv; out['dm'] = (r, o)
    if soyuz:
        r, o = load_glb('soyuz7ktm'); r.parent = piv; r.rotation_quaternion = FLIP; r.location = (0, 0, 3.15 + 7.48); out['soy'] = (r, o)
    return out
# --- Salyut 6 with Soyuz 7K-T ferries: station axis z 0 (aft port face) .. 14.4 (forward port face)
def salyut(aft=True, fwd=True):
    out = {}
    r, o = load_glb('salyut6'); r.parent = piv; r.location = (0, 0, -7.2); out['sal'] = (r, o)                 # station centred
    if aft:
        a = node('AftSoyuz'); a.parent = piv; a.location = (0, 0, -7.2)
        r, o = load_glb('soyuz7kt'); r.parent = a; r.location = (0, 0, -6.98); out['aft'] = (r, o, a)        # probe collar on the aft port
    if fwd:
        f = node('FwdSoyuz'); f.parent = piv; f.location = (0, 0, 7.2)
        r, o = load_glb('soyuz7kt'); r.parent = f; r.rotation_quaternion = FLIP; r.location = (0, 0, 6.98); out['fwd'] = (r, o, f)
    return out

CR = {}
if SHOT in ('ASTP_TWO', 'STACK_A', 'STACK_B', 'APAS', 'ASTP_SEP'):
    CR = astp()
    if SHOT in ('ASTP_TWO', 'ASTP_SEP', 'APAS'):                     # Soyuz rides its own node so it can move apart
        sn = node('SoyNode'); sn.parent = piv; r = CR['soy'][0]; r.parent = sn; MOVE['soy'] = sn
    if SHOT == 'APAS':                                               # only the two docking mechanisms
        for k in ('csm', 'dm', 'soy'):
            for o in CR[k][1]:
                anc, x = [], o
                while x is not None: anc.append(x.name); x = x.parent
                if o.type == 'MESH' and not any(n.startswith('APAS') for n in anc): o.hide_render = True
    print('APAS visible meshes', sum(1 for k in ('csm', 'dm', 'soy') for o in CR[k][1] if o.type == 'MESH' and not o.hide_render), flush=True)
elif SHOT in ('SAL_O', 'SAL6', 'SAL_DOCK', 'VN_ORBIT', 'VN_WIN', 'SAL_TWO', 'SWAP'):
    CR = salyut(aft=SHOT != 'SAL6' or True, fwd=SHOT not in ('SAL6',))
    if SHOT in ('SAL_DOCK', 'SWAP'): MOVE['aft' if SHOT == 'SAL_DOCK' else 'fwd'] = CR['aft' if SHOT == 'SAL_DOCK' else 'fwd'][2]
elif SHOT == 'MIR':
    r, o = load_glb('mir-1995'); r.parent = piv; CR['mir'] = (r, o)
elif SHOT.startswith('ISS'):
    import iss
    r, o = iss.build(visitors=('Cargo Dragon CRS-33',) if SHOT == 'ISS_RE' else iss.VISITORS); r.parent = piv; CR['iss'] = (r, o)
    bpy.context.view_layer.update()
    SARJ = []                                                  # the two SARJs turn everything outboard about the truss axis
    for nm in ('Port SARJ', 'Starboard SARJ'):
        x = find(o, nm)
        if x and x.parent:
            ax = (x.parent.matrix_world.to_3x3().inverted() @ (piv.matrix_world.to_3x3() @ Vector((0, 1, 0)))).normalized()
            SARJ.append((x, x.matrix_basis.copy(), ax))
    def track_sun(T):
        s_, up, east, north = frame_at(T); sl_ = Matrix((east, north, up)) @ SUN          # Sun in ENU
        sp = piv.rotation_quaternion.inverted() @ sl_                                    # ... in the station frame
        a = math.atan2(-sp.z, sp.x) * arg('--sarjsign', default=1.0)
        for x, B0, ax in SARJ:
            t0, r0, s0_ = B0.decompose()
            x.matrix_basis = Matrix.LocRotScale(t0, Quaternion(ax, a) @ r0, s0_)
if '--nocraft' in argv or SHOT in ('ASIA', 'VN_WIN'):
    for o in list(piv.children_recursive): o.hide_render = True

# ================================================================ attitude + camera per shot (local ENU metres at the craft)
def look_rot(pos, tg, upv=Vector((0, 0, 1))):
    vd = (tg - pos).normalized(); rt = vd.cross(upv).normalized(); cu = rt.cross(vd); return vd, rt, cu
def orbit_cam(T, vaz, vel, dist, tg, drift=(0, 0, 0)):
    """camera on a sphere round the craft: vaz from the velocity toward the right (starboard), vel above the local
    horizontal (negative = below the craft, looking up/along); drift deg/s, deg/s, m/s"""
    u = T - T0; vd = vel_enu(T); side = vd.cross(Vector((0, 0, 1))).normalized(); upv = Vector((0, 0, 1))
    a = math.radians(arg('--vaz', default=vaz) + drift[0] * u); e = math.radians(arg('--vel', default=vel) + drift[1] * u)
    d = arg('--vd', default=dist) + drift[2] * u
    tgw = att(T) @ Vector(tg)                                   # target given in the craft frame
    pos = tgw + (vd * math.cos(a) + side * math.sin(a)) * math.cos(e) * d + upv * math.sin(e) * d
    return pos, tgw
def cam_ll(T, la, lo, dist, lift, side=0.0, drift=(0, 0, 0)):
    """camera behind the craft on the line to a place on Earth (la, lo): the place sits mid-frame, the craft below it
    by `lift` m of camera height; side = metres to the right of that line; drift = (lift m/s, side m/s, dist m/s)"""
    u = T - T0; s_, up, east, north = frame_at(T)
    g = Vector(ecef(la, lo)) * R - s_; g = Vector((g.dot(east), g.dot(north), g.dot(up))) * 1000.0
    d = g.normalized(); rt = d.cross(Vector((0, 0, 1))).normalized()
    pos = -d * (dist + drift[2] * u) + Vector((0, 0, 1)) * (lift + drift[0] * u) + rt * (side + drift[1] * u)
    return pos, g
def along_vel(T, tilt=0.0, roll=0.0):
    """long axis (+z) along the velocity, tilted toward the zenith by `tilt` deg, rolled about itself"""
    vd = vel_enu(T); up = Vector((0, 0, 1)); z = (vd * math.cos(math.radians(tilt)) + up * math.sin(math.radians(tilt))).normalized()
    return Quaternion(z, math.radians(roll)) @ q_axes(z, up)
def iss_att(T):
    """ISS flies +X forward, +Z to the zenith (LVLH)"""
    vd = vel_enu(T); up = Vector((0, 0, 1)); y = up.cross(vd).normalized()
    return Matrix((vd, y, up)).transposed().to_quaternion()

u_ = lambda T: T - T0
if SHOT == 'ASTP_TWO':      # the gap closes from ~26 m to ~6 m: Apollo (with the DM) is the active ship
    att = lambda T: along_vel(T, 0, 30)
    def pose(T):
        k = ss((T - T0) / (T1 - T0)); MOVE['soy'].location = (0, 0, lerp(24.0, 6.0, k))
    cam_f = lambda T: orbit_cam(T, 75, 30, 58, (0, 0, 12.0), (0.5, 0.1, -0.6))
    LAB += [('Apollo', 'craft', lambda T: piv.matrix_world @ Vector((0, 0, -6.0)), T0 + 0.3, T1),
            ('Soyuz', 'craft', lambda T: MOVE['soy'].matrix_world @ Vector((0, 0, 10.6 - 3.7)), T0 + 0.3, T1)]
elif SHOT in ('STACK_A', 'STACK_B'):
    att = lambda T: along_vel(T, 0, 30)
    pose = lambda T: None
    if SHOT == 'STACK_A':
        cam_f = lambda T: orbit_cam(T, 82, 26, 30, (0, 0, 3.5), (0.8, 0.0, -0.2))
        LAB += [('Apollo · ôxy tinh khiết · ≈ 1/3 atm', 'cyan', lambda T: piv.matrix_world @ Vector((0, 0, -1.6)), 69.6, T1),
                ('Soyuz · không khí · 1 atm', 'gold', lambda T: piv.matrix_world @ Vector((0, 0, 6.8)), 74.9, T1)]
    else:
        cam_f = lambda T: orbit_cam(T, 100, 30, 20, (0, 0, 3.0), (-0.6, 0.0, -0.1))
        LAB += [('khoang nối · buồng chuyển khí', 'white', lambda T: piv.matrix_world @ Vector((0, 0, 1.6)), 87.5, 91.4),
                ('Soyuz · hạ còn ≈ 2/3 atm', 'gold', lambda T: piv.matrix_world @ Vector((0, 0, 6.8)), 91.6, T1)]
elif SHOT == 'APAS':        # 101.8-110.2: the halves meet at 107.0 ("hai nửa giống hệt nhau")
    att = lambda T: along_vel(T, 0, 0)
    def pose(T):
        k = ss((T - T0) / (107.0 - T0)); MOVE['soy'].location = (0, 0, lerp(2.6, 0.0, k))
    cam_f = lambda T: orbit_cam(T, 90, 32, 5.5, (0, 0, 3.3), (1.2, 0.2, -0.03))
elif SHOT == 'ASTP_SEP':    # undocking: Apollo + DM back away ~0.6 m/s, Soyuz holds
    att = lambda T: along_vel(T, 0, 30)
    def pose(T):
        u = max(0.0, T - (T0 + 1.0)); MOVE['soy'].location = (0, 0, 0.35 * u + 0.02 * u * u)
    cam_f = lambda T: orbit_cam(T, 60, 30, 40, (0, 0, 8.0), (0.4, 0.1, 0.3))
elif SHOT in ('SAL_O', 'SAL6', 'SAL_TWO'):
    att = lambda T: along_vel(T, 0, 90)                         # arrays edge-on to the velocity, flat to the Sun-ish side
    pose = lambda T: None
    cam_f = {'SAL_O': lambda T: orbit_cam(T, 65, 28, 48, (0, 0, 0), (0.5, 0.05, -0.4)),
             'SAL6': lambda T: orbit_cam(T, 120, 30, 45, (0, 0, 0), (0.7, 0.1, -0.3)),
             'SAL_TWO': lambda T: orbit_cam(T, 95, 30, 46, (0, 0, 0), (0.3, 0.0, -0.2))}[SHOT]
    if SHOT == 'SAL_TWO':     # station forward = +z of the pivot: velocity direction
        LAB += [('Soyuz 36', 'cyan', lambda T: piv.matrix_world @ Vector((0, 0, 7.2 + 4.0)), 269.3, 282.9),
                ('Soyuz 37', 'gold', lambda T: piv.matrix_world @ Vector((0, 0, -7.2 - 4.0)), 271.0, 282.9)]
elif SHOT == 'SAL_DOCK':    # Soyuz 37 closes from ~30 m to contact at ~239.4 on the aft port
    att = lambda T: along_vel(T, 0, 90)
    def pose(T):
        k = ss((T - T0) / (239.4 - T0)); MOVE['aft'].location = (0, 0, -7.2 - lerp(30.0, 0.0, k))
    cam_f = lambda T: orbit_cam(T, 150, 28, 52, (0, 0, -14.0), (0.4, 0.05, -0.4))
    LAB += [('Soyuz 37', 'gold', lambda T: MOVE['aft'].matrix_world @ Vector((0, 0, -3.5)), 234.0, 239.6)]
elif SHOT == 'SWAP':        # Soyuz 36 leaves the forward port with the visitors (backs away along +z)
    att = lambda T: along_vel(T, 0, 90)
    def pose(T):
        u = max(0.0, T - 284.0); MOVE['fwd'].location = (0, 0, 7.2 + 0.25 * u + 0.05 * u * u)
    cam_f = lambda T: orbit_cam(T, 70, 30, 52, (0, 0, 6.0), (0.3, 0.05, -0.3))
    LAB += [('Soyuz 36 · về Trái Đất', 'cyan', lambda T: MOVE['fwd'].matrix_world @ Vector((0, 0, 4.0)), 284.5, T1),
            ('Soyuz 37 · ở lại trạm', 'gold', lambda T: piv.matrix_world @ Vector((0, 0, -7.2 - 4.0)), 286.0, T1)]
elif SHOT == 'VN_ORBIT':    # past the station's aft end down at the coast
    att = lambda T: along_vel(T, -8, 90)
    pose = lambda T: None
    cam_f = lambda T: cam_ll(T, 13.4, 110.6, 44, 10, -12, (0.15, 0.6, -0.5))
elif SHOT == 'VN_WIN':      # a cosmonaut's eye: straight down-ish, no craft
    att = lambda T: along_vel(T, 0, 90)
    pose = lambda T: None
    cam_f = lambda T: cam_ll(T, 13.6, 110.4, 0.0, 0.0, 0.0, (0.0, 0.0, 0.0))
elif SHOT == 'MIR':
    att = lambda T: along_vel(T, 0, 0)
    pose = lambda T: None
    cam_f = lambda T: orbit_cam(T, 55, 28, 95, (0, 0, 2.0), (0.5, 0.05, -0.6))
elif SHOT in ('ISS_ORBIT', 'ISS_VN', 'ISS_SET'):
    att = iss_att
    pose = lambda T: None
    cam_f = {'ISS_ORBIT': lambda T: orbit_cam(T, 25, 30, 200, (0, 0, -25), (0.4, 0.05, -0.8)),
             'ISS_VN': lambda T: cam_ll(T, 13.3, 110.8, arg('--dist', default=240.0), arg('--lift', default=62.0), arg('--side', default=-40.0), (1.2, 1.5, -1.5)),
             'ISS_SET': lambda T: orbit_cam(T, 20, 26, 180, (0, 0, -20), (0.3, 0.0, -0.5))}[SHOT]
elif SHOT == 'ISS_RE':
    import re_fx
    FX = re_fx.build(piv, CR['iss'][1], sc)
    def att(T):
        p = math.radians(14.0) * ss((T - 446.0) / 5.0)                  # aerodynamic torque pitches it as it breaks
        return iss_att(T) @ Quaternion((0, 1, 0), p) @ Quaternion((1, 0, 0), p * 0.4)
    def pose(T):
        bpy.context.view_layer.update(); FX.at(T, piv)
    cam_f = lambda T: orbit_cam(T, 95, 24, 330, (-60, 0, -20), (0.8, 0.1, 18.0))
    sl.color = (1.0, 0.72, 0.52)                                       # dusk: the Sun through the limb
    LAB += [('tàu kéo', 'craft', lambda T: piv.matrix_world @ Vector((27.0, 0, 2.0)), 440.4, 443.6)]
elif SHOT == 'ASIA':        # no craft: camera 3 000 km above Indochina, drifting
    att = lambda T: Quaternion(); pose = lambda T: None
    cam_f = None

LINES = []                                           # (kind, [(lat, lon)...], t0, t1): outlines on Earth
if SHOT == 'ASIA':
    LAB += [('Nhật Bản', 'guess', ('ll', 36.5, 138.5), 3.9, 6.5), ('Trung Quốc', 'guess', ('ll', 33.0, 104.0), 4.7, 6.5),
            ('Ấn Độ', 'guess', ('ll', 22.0, 79.0), 5.5, 6.5)]
    import borders
    for ln in borders.outline(['Vietnam']): LINES.append(('gold', ln, 7.3, T1))
# places on Earth that get a label when in view (rule: Hoàng Sa + Trường Sa always shown with Viet Nam)
VN_LABELS = [('Hoàng Sa', 16.5, 112.0), ('Trường Sa', 10.0, 114.3)]
if C['region'] == 'vn' and SHOT not in ('ISS_SET',):
    for name, la, lo in VN_LABELS: LAB.append((name, 'place', ('ll', la, lo), T0, T1))
    if SHOT in ('VN_ORBIT', 'VN_WIN', 'ISS_VN'): LAB.append(('Việt Nam', 'country', ('ll', 14.2, 108.2), T0, T1))
    if SHOT == 'ASIA': LAB.append(('Việt Nam', 'country', ('ll', 16.2, 106.0), 7.3, T1))

# ================================================================ plates + per-frame driver
import earthplate as EP
if SHOT == 'ASIA':
    def cam_ecef(T):                                            # slow push from ~9 000 km toward Indochina
        u = T - T0; k = ss(u / (T1 - T0)); alt = lerp(9000.0, 6200.0, k)
        c = Vector(ecef(lerp(18.0, 15.0, k), lerp(100.0, 104.0, k))) * (R + alt)
        tgt = Vector(ecef(lerp(24.0, 18.0, k), lerp(108.0, 107.0, k))) * R; f = (tgt - c).normalized(); rt = f.cross(Vector((0, 0, 1))).normalized(); up = rt.cross(f)
        return (tuple(c), tuple(rt), tuple(up), tuple(f))
else:
    def cam_ecef(T):
        s, up, east, north = frame_at(T); E = Matrix((east, north, up)).transposed()
        pos, tg = cam_f(T); vd, rt, cu = look_rot(pos, tg)
        return (tuple(s + E @ pos / 1000.0), tuple(E @ rt), tuple(E @ cu), tuple(E @ vd))
ep = EP.EarthPlates(os.path.join(CACHE, 'plates'), RES, LENS, list(SUN), cam_ecef, region=C['region'])
s0, up0, e0, n0 = frame_at(T0); E0 = Matrix((e0, n0, up0)).transposed()
ep.prepare([fr['T'] for fr in FRAMES], tuple(s0), tuple(-(E0 @ Vector((1, 0, 0)))), tuple(E0 @ Vector((0, 1, 0))), tuple(up0))
ep.setup(sc, arg('--envk', default=2.0))

def project_ll(T, la, lo):
    p, r, u, f = [Vector(x) for x in cam_ecef(T)]
    q = Vector(ecef(la, lo)) * R; d = q - p
    if d.dot(q) > 0: return None                              # far side of the planet
    z = d.dot(f)
    if z <= 0: return None
    F = RES[0] / 2 * LENS / 18.0
    return (RES[0] / 2 + F * d.dot(r) / z, RES[1] / 2 - F * d.dot(u) / z)

def at(T):
    piv.rotation_quaternion = att(T)
    if SHOT.startswith('ISS'): track_sun(T0 if SHOT == 'ISS_RE' else T)
    pose(T)
    if SHOT == 'ISS_SET':                                       # into Earth's shadow: the light reddens, then goes out
        k = ss((T - (T0 + 2.0)) / (T1 - 1.5 - (T0 + 2.0)))
        sl.color = (1.0, lerp(0.95, 0.42, k), lerp(0.9, 0.2, k)); sl.energy = arg('--sunE', default=5.0) * (1 - k) ** 1.5
    if SHOT != 'ASIA':
        pos, tg = cam_f(T); vd, rt, cu = look_rot(pos, tg); cam.location = pos; cam.rotation_euler = Matrix((rt, cu, -vd)).transposed().to_euler()
        s, up, east, north = frame_at(T); toL = Matrix((east, north, up))
        so.rotation_euler = (-(toL @ SUN)).to_track_quat('-Z', 'Y').to_euler()
    ep.at(T); bpy.context.view_layer.update()

def labels(T):
    out = []
    for text, kind, fn, t0, t1 in LAB:
        if not (t0 - 0.5 <= T <= t1 + 0.5): continue
        if isinstance(fn, tuple):
            xy = project_ll(T, fn[1], fn[2])
            if xy is None: continue
        else:
            v = world_to_camera_view(sc, cam, fn(T))
            if v.z <= 0: continue
            xy = (v.x * RES[0], (1 - v.y) * RES[1])
        out.append(dict(text=text, kind=kind, x=round(xy[0], 1), y=round(xy[1], 1), t0=t0, t1=t1))
    return out
def lines(T):
    out = []
    for kind, ln, t0, t1 in LINES:
        if not (t0 - 0.5 <= T <= t1 + 0.5): continue
        pts = [project_ll(T, la, lo) for la, lo in ln]
        run = []
        for q in pts + [None]:
            if q is None:
                if len(run) > 1: out.append(dict(kind=kind, pts=[[round(x, 1), round(y, 1)] for x, y in run], t0=t0, t1=t1))
                run = []
            else: run.append(q)
    return out

for fr in FRAMES:
    fr['out'] = os.path.abspath(fr['out'])
    if os.path.exists(fr['out']): continue
    at(fr['T']); os.makedirs(os.path.dirname(fr['out']), exist_ok=True)
    json.dump(dict(T=fr['T'], labels=labels(fr['T']), lines=lines(fr['T'])), open(os.path.splitext(fr['out'])[0] + '.json', 'w'), ensure_ascii=False)
    if SHOT == 'ASIA':                                          # plate only: nothing for Cycles to draw
        for o in piv.children_recursive: o.hide_render = True
    tmp = fr['out'] + '.part.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, fr['out']); print('WROTE', fr['out'], flush=True)
