"""V-2 at the edge of space: ballistic coast from burnout over the North Sea to apogee (~86 km) and the dive toward London.
Real-Earth background from lib3d/earth plates (region 'eu': VIIRS NOAA-20 patches), rocket rendered in Cycles over it.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/v2_space.py -- (--t 8.0 --out x.png | --frames f.json) [--res W H] [--spp N]

Clip time c (s) 0..15.5 = CDKG-01 voice 89.3..104.8; flight time tf = TF0 + RATE * c (time-lapse x13.5: label "tua nhanh"; apogee at c ~7.6 = voice 96.9 'bay lên tới rìa vũ trụ', ends ~25 km up).
Trajectory (2-D in the vertical plane of the great circle Wassenaar -> London, constant g, drag ignored above 30 km):
burnout at tf = 65 s, 30 km up, 20 km downrange, v = 1.64 km/s at 40 deg -> apogee ~86 km at tf ~172 s, impact ~320 km
at tf ~304 s (handbook: range ~320 km, apogee 80-90 km, flight ~5 min). After burnout the jet vanes are useless and there
is no air: the rocket keeps its burnout attitude (nose 40 deg up) over the top; below ~50 km on the way down the air
turns it nose-first along the velocity.
Blender world = local East-North-Up at the rocket each frame, metres; the plate camera is the same camera in ECEF km."""
import bpy, math, sys, os, json, time
from mathutils import Vector, Matrix, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(LIB, 'earth')); sys.path.insert(0, os.path.join(LIB, 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=8.0), 'out': arg('--out', default='v2s.png', cast=str)}]
RES = arg('--res', 2, [1280, 720], int); SPP = arg('--spp', default=32, cast=int)
CACHE = arg('--cache', default=os.path.join(HERE, 'cache', 'v2_space'), cast=str)
LENS = arg('--lens', default=35.0)

# ---------------------------------------------------------------- trajectory
R, G = 6371.0, 0.00981                                   # km, km/s^2
def ecef(lat, lon): la, lo = math.radians(lat), math.radians(lon); return Vector((math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)))
A, B = ecef(52.14, 4.40), ecef(51.49, -0.26)             # Wassenaar launch site, Chiswick impact
OMEGA = A.angle(B); NPL = A.cross(B).normalized()       # great-circle angle and plane normal
TB, HB, SB, VB, GB = 65.0, 30.0, 20.0, 1.64, math.radians(40.0)
VX, VZ = VB * math.cos(GB), VB * math.sin(GB)
def state(tf):
    """downrange s (km), altitude h (km), flight-path angle (rad) at flight time tf >= TB."""
    t = tf - TB; s = SB + VX * t; h = HB + VZ * t - 0.5 * G * t * t; vz = VZ - G * t
    return s, h, math.atan2(vz, VX)
T_APO = TB + VZ / G
TF0, RATE = arg('--tf0', default=70.0), arg('--rate', default=13.5)
def tf_of(c): return TF0 + RATE * c

def frame_at(s):
    """position on the ground track (unit), local East, North, Up and the heading (unit, tangent of the track)."""
    ang = s / R; up = (A * math.cos(ang) + NPL.cross(A) * math.sin(ang)).normalized()
    head = NPL.cross(up).normalized()
    east = Vector((0, 0, 1)).cross(up).normalized(); north = up.cross(east)
    return up, east, north, head

# Sun for 8 Sep 1944 16:40 UTC (ECEF unit vector)
def sun_ecef():
    d = (-20203.0) + (16 + 40 / 60 - 12) / 24.0           # days from J2000.0 (1944-09-08 12:00 UT = -20203)
    g = math.radians((357.529 + 0.98560028 * d) % 360); q = (280.459 + 0.98564736 * d) % 360
    L = math.radians(q + 1.915 * math.sin(g) + 0.020 * math.sin(2 * g)); e = math.radians(23.439 - 0.00000036 * d)
    ra = math.atan2(math.cos(e) * math.sin(L), math.cos(L)); dec = math.asin(math.sin(e) * math.sin(L))
    gmst = math.radians(((18.697374558 + 24.06570982441908 * d) % 24) * 15); h = ra - gmst
    return Vector((math.cos(dec) * math.cos(h), math.cos(dec) * math.sin(h), math.sin(dec)))
SUN = sun_ecef()

# ---------------------------------------------------------------- attitude and camera (local ENU, metres)
def attitude(tf):
    s, h, fpa = state(tf)
    pitch = GB                                           # frozen burnout attitude
    if tf > T_APO and h < 52.0:                          # aerodynamic weathervaning as the air thickens
        k = min(1.0, (52.0 - h) / 14.0); k = k * k * (3 - 2 * k); pitch = GB + (fpa - GB) * k
    return pitch
VIEW_AZ = math.radians(arg('--vaz', default=-105.0))     # view direction relative to the heading (deg, + = to the left): across the track, slightly back
VIEW_EL = math.radians(arg('--vel', default=-9.0))
DIST = arg('--dist', default=36.0)

# ---------------------------------------------------------------- scene
sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=-1.0)

import v2
rocket = v2.build(scheme='olive')
bpy.context.view_layer.update()
pts = [(o.matrix_world @ Vector(c)) for o in rocket.children_recursive if o.type == 'MESH' for c in o.bound_box]
ZMID = (min(p.z for p in pts) + max(p.z for p in pts)) / 2
rocket.rotation_mode = 'QUATERNION'

sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sunE', default=22.0); sl.angle = math.radians(0.53)
so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so)
cd = bpy.data.cameras.new('Cam'); cd.lens = LENS; cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'; cd.clip_start = 0.5; cd.clip_end = 5000
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam

def local(c):
    """everything at clip time c: local basis (ECEF), rocket quaternion, camera pose (local), camera ECEF km."""
    tf = tf_of(c); s, h, fpa = state(tf); up, east, north, head = frame_at(s)
    to_local = Matrix((east, north, up))                 # rows: ECEF -> ENU
    hd = to_local @ head; hd.z = 0; hd.normalize(); upl = Vector((0, 0, 1)); left = upl.cross(hd)
    p = attitude(tf); axis = (hd * math.cos(p) + upl * math.sin(p)).normalized()
    roll = math.radians(2.0) * tf                       # slow residual roll
    q = axis.to_track_quat('Z', 'Y') @ Quaternion((0, 0, 1), roll)
    centre = axis * ZMID
    az = VIEW_AZ - math.radians(22.0) * c / 15.5            # slow drift round the rocket
    vd = (hd * math.cos(az) + left * math.sin(az)) * math.cos(VIEW_EL) + upl * math.sin(VIEW_EL)
    vd.normalize(); cpos = centre - vd * DIST
    rt = vd.cross(upl).normalized(); cu = rt.cross(vd)
    pos_ecef = up * (R + h) + (Matrix((east, north, up)).transposed() @ cpos) / 1000.0
    E = Matrix((east, north, up)).transposed()           # ENU -> ECEF
    return dict(tf=tf, h=h, q=q, cpos=cpos, vd=vd, rt=rt, cu=cu, sun=(to_local @ SUN).normalized(), cam_ecef=(pos_ecef, E @ rt, E @ cu, E @ vd), up=up, east=east, north=north)

import earthplate as EP
def cam4(c): return local(c)['cam_ecef']
ep = EP.EarthPlates(os.path.join(CACHE, 'plates'), RES, LENS, list(SUN), cam4, region='eu')
mid = local(7.5); E = Matrix((mid['east'], mid['north'], mid['up'])).transposed()
ep.prepare([fr['T'] for fr in FRAMES], tuple(mid['up'] * (R + mid['h'])), tuple(-(E @ Vector((1, 0, 0)))), tuple(E @ Vector((0, 1, 0))), tuple(mid['up']))
ep.setup(sc, arg('--envk', default=1.0))

def at(c):
    L = local(c)
    rocket.rotation_quaternion = L['q']; rocket.location = (0, 0, 0)
    cam.location = L['cpos']; cam.rotation_euler = Matrix((L['rt'], L['cu'], -L['vd'])).transposed().to_euler()
    so.rotation_euler = (-L['sun']).to_track_quat('-Z', 'Y').to_euler()
    ep.at(c)
    print('c=%.2f tf=%.1f h=%.1f km' % (c, L['tf'], L['h']), flush=True)

for fr in FRAMES:
    if os.path.exists(fr['out']): continue
    t0 = time.time(); at(fr['T'])
    os.makedirs(os.path.dirname(os.path.abspath(fr['out'])), exist_ok=True)
    tmp = fr['out'] + '.part.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, fr['out'])
    print('WROTE', fr['out'], '%.1fs' % (time.time() - t0), flush=True)
