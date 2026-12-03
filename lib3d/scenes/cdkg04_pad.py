"""CDKG-04 (Saturn V vs N1) Blender shots at Baikonur Site 110: the four N1 launches, reconstructed ("tai dung").

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg04_pad.py -- --shot L3L|L5L|GLOW|PAD71|ROLL|L7L|STEPPE (--t T --out x.png | --frames f.json) [--res W H] [--spp N] [--ev E]

T = CDKG-04 film seconds (voice time); spans and the frames JSON: lib3d/scenes/cdkg04_frames.py. Every frame is a pure function of T.
World: metres, +X east, +Y north, +Z up. Pad 110P (3L, 5L) at the origin, 110L (6L, 7L) 500 m west [S: SITE110-FACTS.md].
build_pad110() follows scripts/crafts/SITE110-FACTS.md / site110.mjs: round apron (R 130 m [E]), trifoil flame pit (r 10.5 m,
22 m deep, three 16 m channels at 120 deg running 190 m out [3 channels S, sizes E]) with gratings to r 34 m, launch table
ring 12/9 m [S] with 24 footholds [S count] holding the N1 nozzle exits 5 m above the deck, the 145 m service tower [S] on
circular rails (outer dia 60 m [S]) turned away to az downrange+240 for launch [E], two 180 m lightning masts [S], four 40 m
floodlight masts [E], the erector's two tracks 18 m apart [S], low service blocks [E]. Downrange azimuth 62.8 deg.
Sun/Moon from skyfield DE440s for 45.965 N 63.305 E at the real times (see SUNMOON); night skies: lib3d/sky/sky_pano.py.

Shots (film seconds) and how they compress real time:
  L3L    301.4-325.8 21 Feb 1969 09:18 UTC, snow, Sun el 30.8 az 202. Set-ups (cuts on sentence starts): A 301.4 pad, venting;
                     B 307.5 ignition 307.5, lift-off 308.6 (T/W ~1.4 with engines 0 and 12 shut down at lift-off: 200 m in ~10 s),
                     ground cloud out of the three channels; C 313.1 tracking telescope, T+62 s, tail fire from 313.7;
                     D 317.6 closer, all engines off at T+68.3 (318.9); E 321.2 far view, escape tower fires at 321.5 and pulls
                     the shroud nose away while the dead rocket coasts. Real time 1:1 inside each set-up.
  L5L    325.8-345.5 3 Jul 1969 20:18 UTC, night, Moon 78 % el 17 az 127, floodlit. a 325.8 wide; b 332.0 close on the base:
                     ignition 331.0, engine 8 bursts at 333.5 (0.25 s before release, as flown), release 333.75; c 334.8 wide:
                     engines shut down in pairs, climb to ~200 m, stall ~341.8, tilt, fall; black from 344.8 (no impact shown).
                     Flight time runs 1.5x film time after release (12 s climb in 8 s).
  GLOW   345.5-356.6 the same night from 10 km SSW (100 mm): flash at 345.7, fireball rising and cooling, cloud undersides lit,
                     the site's power fails (floodlights out at 346.0, as reported). First 3.4 s reused at 30.4-33.8.
  PAD71  356.6-363.0 same camera, summer evening 26 Jun 1971 (Sun el 8 az 295): N1 6L on 110L; 110P with one lightning mast
                     gone (it fell in 1969 [S]).
  ROLL   363.0-375.2 6L, 26 Jun 1971 23:15 UTC (Sun -6.5 az 46: last of the twilight), tracking telescope 4 km off the track.
                     Flight time T+8 s (363.0) -> T+50.1 s (372.5), 4.4x; roll grows to ~60 deg/s; break-up at the B/V joint.
  L7L    375.2-400.2 7L, 23 Nov 1972 06:11 UTC, Sun el 21 az 160. Tele 375.2 (T+88.9 real time), six inner engines off at
                     380.9 (T+94.6); chase cam below the base 383.8, sky at ~35 km; engine 4 fails 392.5 and fire spreads;
                     far tele 397.5, the stack explodes at 398.0.
  STEPPE 400.2-409.9 dusk (Sun 0.4 az 239), from 3.5 km ENE: empty pads as silhouettes, a wind-sheared smoke trail drifting.
Assets (Poly Haven CC0, lib3d/polyhaven.py): CDKG-01 dl (concrete_floor_worn_001, withered_grass, dry_ground_01,
grass_medium_01/02), CDKG-03 dl (snow_02)."""
import bpy, bmesh, math, sys, os, json, random, subprocess
import numpy as np
from mathutils import Vector, Matrix, Quaternion, Euler

HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE); ROOT = os.path.dirname(LIB)
sys.path.insert(0, os.path.join(LIB, 'craft')); sys.path.insert(0, HERE)
from cdkg04_frames import SPAN as SPANS
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='L3L', cast=str).upper()
T0, T1 = SPANS[SHOT]
KEY = {'L3L': 310.2, 'L5L': 340.4, 'GLOW': 350.0, 'PAD71': 360.0, 'ROLL': 369.6, 'L7L': 394.5, 'STEPPE': 405.0}
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else \
    [{'T': arg('--t', default=KEY[SHOT]), 'out': arg('--out', default=os.path.join(ROOT, 'out', f'cdkg04_{SHOT}.png'), cast=str)}]
RES = arg('--res', 2, [1920, 1080], int)
SPP = arg('--spp', default=24, cast=int)
CACHE = os.path.join(HERE, 'cache', 'cdkg04')
DL1 = os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-01', 'assets', 'dl'); DL3 = os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-03', 'assets', 'dl')
def asset(aid):
    for d in (DL3, DL1):
        if os.path.isdir(os.path.join(d, aid)): return os.path.join(d, aid)
    raise SystemExit('missing asset ' + aid + ': python lib3d/polyhaven.py --dest ' + DL1 + ' ' + aid)

G = 9.81
DR = 62.8                                   # launch (downrange) azimuth, deg [S FACTS]
PAD_P = Vector((0.0, 0.0, 0.0)); PAD_L = Vector((-500.0, 0.0, 0.0))
VEH_Z = 5.0                                 # N1 nozzle exits above the deck [E]
SUNMOON = {  # skyfield DE440s, 45.965 N 63.305 E: (sun el, sun az, moon el, moon az, moon illuminated fraction)
    '3L': (30.84, 202.38, 46.76, 126.6, 0.24), '5L': (-20.82, 6.81, 17.28, 127.15, 0.78),
    '6L': (-6.49, 46.23, -31.6, 1.6, 0.17), '7L': (21.14, 159.57, -4.4, 311.6, 0.92),
    'PAD71': (8.37, 295.13, 33.0, 255.8, 0.14), 'STEPPE': (0.4, 239.39, -16.3, 26.4, 0.91)}

def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def ramp(T, a, b): return ss((T - a) / (b - a))
def clamp(x, a=0.0, b=1.0): return min(max(x, a), b)
def hdir(az): a = math.radians(az); return Vector((math.sin(a), math.cos(a), 0.0))
def enu(az, el):
    a, e = math.radians(az), math.radians(el); return Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
DRV = hdir(DR)

# ------------------------------------------------------------------ scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.cycles.volume_bounces = int(arg('--vb', default=1)); sc.cycles.volume_step_rate = arg('--vstep', default=1.0); sc.cycles.volume_max_steps = int(arg('--vmax', default=768))
try: sc.cycles.volume_biased = bool(int(arg('--vbiased', default=1)))
except AttributeError: pass
T_START = __import__('time').time()
sc.cycles.sample_clamp_indirect = 10.0
try: sc.cycles.use_light_tree = False                          # volumes: the light tree costs more than it saves here
except AttributeError: pass
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100; sc.render.fps = 24
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
cd = bpy.data.cameras.new('Cam'); cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'; cd.clip_start = 0.5; cd.clip_end = 2.0e5
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
def aim(pos, tgt, lens, roll=0.0):
    pos = Vector(pos); vd = (Vector(tgt) - pos).normalized(); up = Vector((0, 0, 1))
    rt = vd.cross(up); rt = rt.normalized() if rt.length > 1e-6 else Vector((1, 0, 0)); cu = rt.cross(vd)
    q = Matrix((rt, cu, -vd)).transposed().to_quaternion()
    if roll: q = q @ Quaternion((0, 0, 1), roll)
    cam.location = pos; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = q; cd.lens = lens

def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt
def M(nt, op, a, b=None, c=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((a, b, c)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: nt.links.new(v, n.inputs[k])
    return n.outputs[0]
TV = []                                       # (value node, fn(T)): every time-dependent shader number
def tval(nt, fn):
    n = nt.nodes.new('ShaderNodeValue'); TV.append((n, fn)); return n.outputs[0]
def emit_mat(name, col, strength):
    m, nt = node_mat(name); e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (*col, 1)
    e.inputs['Strength'].default_value = strength; o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs['Surface'])
    return m, e
def scan_mat(name, folder, size, tint=(1, 1, 1), rough_min=0.0):
    """Poly Haven texture set (Diffuse/Rough/nor_gl) on object coordinates, box-projected."""
    m, nt = node_mat(name); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size,) * 3
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    def img(fn, col):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(folder, fn), check_existing=True)
        t.projection = 'BOX'; t.projection_blend = 0.2
        if not col: t.image.colorspace_settings.name = 'Non-Color'
        nt.links.new(mp.outputs[0], t.inputs[0]); return t
    d = img('Diffuse.jpg', True); r = img('Rough.jpg', False); n = img('nor_gl.jpg', False)
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    nt.links.new(d.outputs['Color'], mix.inputs['A']); mix.inputs['B'].default_value = (*tint, 1)
    nt.links.new(mix.outputs['Result'], b.inputs['Base Color']); nt.links.new(M(nt, 'MAXIMUM', r.outputs['Color'], rough_min), b.inputs['Roughness'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    nt.links.new(b.outputs[0], o.inputs['Surface']); return m, nt, b, mix

import common as C
import n1
_b, _s, _t, _d = n1.SCHEMES['3l']; n1.SCHEMES['3l'] = (_b, (0.50, 0.50, 0.43), _t, _d)   # 3L: khaki-grey shroud too (1969 pad photos)

class MB:
    """mesh accumulator: square-section bars and boxes, one object per material (fast lattices)."""
    def __init__(s): s.v = []; s.f = []
    def bar(s, a, b, w, w2=None):
        a, b = Vector(a), Vector(b); d = b - a; L = d.length
        if L < 1e-6: return
        d /= L; u = d.cross(Vector((0, 0, 1)))
        if u.length < 1e-3: u = d.cross(Vector((1, 0, 0)))
        u.normalize(); v = d.cross(u); h = w / 2; h2 = (w2 if w2 is not None else w) / 2; n0 = len(s.v)
        for p, hh in ((a, h), (b, h2)):
            for i, j in ((1, 1), (1, -1), (-1, -1), (-1, 1)): s.v.append(p + u * i * hh + v * j * hh)
        for k in range(4):
            k2 = (k + 1) % 4; s.f.append((n0 + k, n0 + k2, n0 + 4 + k2, n0 + 4 + k))
        s.f.append((n0 + 3, n0 + 2, n0 + 1, n0)); s.f.append((n0 + 4, n0 + 5, n0 + 6, n0 + 7))
    def box(s, c, size, rz=0.0):
        c = Vector(c); sx, sy, sz = size[0] / 2, size[1] / 2, size[2] / 2; ca, sa = math.cos(rz), math.sin(rz); n0 = len(s.v)
        for z in (-sz, sz):
            for x, y in ((-sx, -sy), (sx, -sy), (sx, sy), (-sx, sy)): s.v.append(c + Vector((x * ca - y * sa, x * sa + y * ca, z)))
        for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): s.f.append(tuple(n0 + i for i in f))
    def obj(s, name, mat, col=None, smooth=False):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in s.v], [], s.f); me.update()
        o = bpy.data.objects.new(name, me); (col or sc.collection).objects.link(o); o.data.materials.append(mat); return o

# ------------------------------------------------------------------ sky + light
def sky_day(sun_el, sun_az, sunE=4.5, altitude=0.0, aerosol=1.2, strength=1.0):
    w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    bg = wn.nodes.new('ShaderNodeBackground'); out = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(bg.outputs[0], out.inputs[0])
    sky = wn.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'MULTIPLE_SCATTERING'; sky.sun_disc = False
    sky.sun_elevation = math.radians(sun_el); sky.sun_rotation = math.radians(sun_az); sky.sun_intensity = 0.6
    sky.aerosol_density = aerosol; sky.altitude = altitude
    wn.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs['Strength'].default_value = strength
    sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = sunE; sl.angle = math.radians(0.55)
    el = math.radians(sun_el); sl.color = (1.0, 0.86 + 0.1 * min(1, el / 0.5), 0.70 + 0.2 * min(1, el / 0.5))
    so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so); so.rotation_mode = 'QUATERNION'
    so.rotation_quaternion = (-enu(sun_az, sun_el)).to_track_quat('-Z', 'Y'); return w, wn, bg, so
def sky_night(utc, name, stars=10.0, glow=(0.0016, 0.0024, 0.0042), extra=None):
    """real stars (lib3d/sky/sky_pano.py, generated on first use with the system Python) + faint sky glow."""
    path = os.path.join(CACHE, name + '.hdr')
    if not os.path.exists(path):
        os.makedirs(CACHE, exist_ok=True)
        subprocess.run(['python', os.path.join(LIB, 'sky', 'sky_pano.py'), '--lat', '45.965', '--lon', '63.305', '--utc', utc, '--out', path], check=True)
    w = bpy.data.worlds.new('Night'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(path); env.interpolation = 'Cubic'
    em = wn.nodes.new('ShaderNodeMix'); em.data_type = 'RGBA'; em.blend_type = 'MULTIPLY'; em.inputs['Factor'].default_value = 1
    wn.links.new(env.outputs[0], em.inputs['A']); em.inputs['B'].default_value = (stars, stars, stars, 1)
    add = wn.nodes.new('ShaderNodeMix'); add.data_type = 'RGBA'; add.blend_type = 'ADD'; add.inputs['Factor'].default_value = 1
    wn.links.new(em.outputs['Result'], add.inputs['A'])
    src = add.inputs['B']
    if extra is not None: wn.links.new(extra(wn), src)
    else: src.default_value = (*glow, 1)
    bg = wn.nodes.new('ShaderNodeBackground'); out = wn.nodes.new('ShaderNodeOutputWorld')
    wn.links.new(add.outputs['Result'], bg.inputs[0]); wn.links.new(bg.outputs[0], out.inputs[0]); return w, wn, bg
def moon(el, az, energy):
    sl = bpy.data.lights.new('Moon', 'SUN'); sl.energy = energy; sl.angle = math.radians(0.52); sl.color = (0.78, 0.86, 1.0)
    so = bpy.data.objects.new('Moon', sl); sc.collection.objects.link(so); so.rotation_mode = 'QUATERNION'
    so.rotation_quaternion = (-enu(az, el)).to_track_quat('-Z', 'Y'); return so
def point(name, loc, energy, col=(1.0, 0.62, 0.32), size=4.0, parent=None):
    ld = bpy.data.lights.new(name, 'POINT'); ld.energy = energy; ld.color = col; ld.shadow_soft_size = size
    o = bpy.data.objects.new(name, ld); sc.collection.objects.link(o); o.location = loc
    if parent: o.parent = parent
    return o

# ------------------------------------------------------------------ ground: one big grid, see-through over the aprons/channels
PADS = []                                      # pad origins, for the ground mask
_SW = [(f, a_, *np.random.default_rng(1969 + i).uniform(0, 6.28, 2)) for i, (f, a_) in enumerate(((0.00025, 9.0), (0.0009, 3.0), (0.003, 0.8)))]
def gh(x, y):
    """ground height (numpy or float): long low swells beyond ~1.5 km, flat at the site, Earth curvature."""
    rr = np.hypot(x, y); z = 0.0
    for f, a_, p0, p1 in _SW: z = z + a_ * np.sin(x * f + p0) * np.sin(y * f * 1.3 + p1)
    return z * np.clip((rr - 1500) / 4000, 0, 1) - rr ** 2 / (2 * 6371000.0) - 0.03
def on_ground(p, up=2.0): p = Vector(p); return Vector((p.x, p.y, float(gh(p.x, p.y)) + up))
def build_ground(season, R=30000.0, n=241, seed=1969):
    u = np.linspace(-1, 1, n); xs = np.sign(u) * (np.abs(u) ** 3) * R + np.sign(u) * np.abs(u) * 260.0
    GX, GY = np.meshgrid(xs, xs); GZ = gh(GX, GY)
    me = bpy.data.meshes.new('Ground'); co = np.stack([GX, GY, GZ], -1).reshape(-1, 3).astype(np.float32)
    i = np.arange(n * n).reshape(n, n); q = np.stack([i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()], -1)
    me.vertices.add(n * n); me.vertices.foreach_set('co', co.ravel()); nf = len(q)
    me.loops.add(nf * 4); me.loops.foreach_set('vertex_index', q.ravel().astype(np.int32))
    me.polygons.add(nf); me.polygons.foreach_set('loop_start', (np.arange(nf) * 4).astype(np.int32))
    me.update(calc_edges=True); me.validate(); me.polygons.foreach_set('use_smooth', np.ones(nf, bool))
    g = bpy.data.objects.new('Ground', me); sc.collection.objects.link(g)
    # material: scanned steppe / bare earth / wind-packed snow (several Poly Haven sets blended by large noise), drifts, ruts,
    # tonal variation; transparent over the pad pits
    m, nt, b, mix = scan_mat('Steppe', asset('withered_grass'), 3.0, (0.62, 0.57, 0.44) if season != 'summer' else (0.86, 0.72, 0.48), 0.75)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.0025; nz.inputs['Detail'].default_value = 8; nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    nz2 = nt.nodes.new('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = 0.06; nz2.inputs['Detail'].default_value = 6; nt.links.new(tc.outputs['Object'], nz2.inputs['Vector'])
    nz3 = nt.nodes.new('ShaderNodeTexNoise'); nz3.inputs['Scale'].default_value = 0.012; nz3.inputs['Detail'].default_value = 6; nt.links.new(tc.outputs['Object'], nz3.inputs['Vector'])
    def texset(aid, size, tint=(1, 1, 1)):
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size,) * 3; nt.links.new(tc.outputs['Object'], mp.inputs[0])
        im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(asset(aid), 'Diffuse.jpg'), check_existing=True)
        nt.links.new(mp.outputs[0], im.inputs[0]); mx_ = nt.nodes.new('ShaderNodeMix'); mx_.data_type = 'RGBA'; mx_.blend_type = 'MULTIPLY'; mx_.inputs['Factor'].default_value = 1
        nt.links.new(im.outputs['Color'], mx_.inputs['A']); mx_.inputs['B'].default_value = (*tint, 1); return mx_.outputs['Result']
    def blend(A, B, fac):
        x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; nt.links.new(fac, x.inputs['Factor']); nt.links.new(A, x.inputs['A']); nt.links.new(B, x.inputs['B']); return x.outputs['Result']
    def band(v, lo, hi): return M(nt, 'MINIMUM', 1.0, M(nt, 'MAXIMUM', 0.0, M(nt, 'DIVIDE', M(nt, 'SUBTRACT', v, lo), hi - lo)))
    base = mix.outputs['Result']
    # bare patches: dry cracked ground and aerial dirt (large scale) in the hollows
    dirt = blend(texset('dry_ground_01', 4.0, (0.80, 0.72, 0.58)), texset('dirt_aerial_02', 30.0, (0.85, 0.78, 0.66)), band(nz.outputs['Fac'], 0.42, 0.6))
    base = blend(base, dirt, M(nt, 'MULTIPLY', band(M(nt, 'ADD', M(nt, 'MULTIPLY', nz3.outputs['Fac'], 0.7), M(nt, 'MULTIPLY', nz2.outputs['Fac'], 0.3)), 0.50, 0.62), 0.85 if season == 'summer' else 0.6))
    rough_s = None; bump_h = None
    if season in ('snow', 'light_snow'):
        # wind-packed snow: two scanned sets + an aerial snowfield for the large scale; drift streaks along the wind (NE wind 1969)
        sn = blend(texset('snow_02', 2.5, (0.93, 0.95, 1.0)), texset('snow_03', 3.5, (0.95, 0.96, 1.0)), band(nz2.outputs['Fac'], 0.4, 0.6))
        sn = blend(sn, texset('snow_field_aerial', 40.0, (0.98, 0.99, 1.0)), M(nt, 'MULTIPLY', band(nz3.outputs['Fac'], 0.35, 0.65), 0.6))
        wdir = math.radians(60.0); ca_, sa_ = math.cos(wdir), math.sin(wdir)
        al = M(nt, 'ADD', M(nt, 'MULTIPLY', sp.outputs['X'], sa_), M(nt, 'MULTIPLY', sp.outputs['Y'], ca_)); la = M(nt, 'SUBTRACT', M(nt, 'MULTIPLY', sp.outputs['X'], ca_), M(nt, 'MULTIPLY', sp.outputs['Y'], sa_))
        dv = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(M(nt, 'MULTIPLY', al, 0.04), dv.inputs[0]); nt.links.new(M(nt, 'MULTIPLY', la, 0.45), dv.inputs[1])
        dn = nt.nodes.new('ShaderNodeTexNoise'); dn.inputs['Scale'].default_value = 1.0; dn.inputs['Detail'].default_value = 7; dn.inputs['Roughness'].default_value = 0.65; nt.links.new(dv.outputs[0], dn.inputs['Vector'])
        drift = dn.outputs['Fac']; bump_h = M(nt, 'ADD', M(nt, 'MULTIPLY', drift, 1.0), M(nt, 'MULTIPLY', nz2.outputs['Fac'], 0.5))
        cover = 0.80 if season == 'snow' else 0.38                            # snow fraction: dense in Feb 1969 (-44 C [S]), patchy in late Nov
        k = M(nt, 'MINIMUM', 1.0, M(nt, 'MAXIMUM', 0.0, M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', M(nt, 'ADD', M(nt, 'ADD', M(nt, 'MULTIPLY', nz2.outputs['Fac'], 0.5), M(nt, 'MULTIPLY', nz.outputs['Fac'], 0.5)), M(nt, 'MULTIPLY', drift, 0.35)), 1.17 - cover * 1.05), 4.0)))
        sn = blend(sn, texset('snow_02', 2.5, (0.72, 0.76, 0.86)), M(nt, 'MULTIPLY', band(drift, 0.52, 0.7), 0.45))   # blue-grey wind scours
        base = blend(base, sn, k); rough_s = M(nt, 'ADD', M(nt, 'MULTIPLY', k, -0.30), 0.92)
    def strip(dist, w):                                                   # 1 inside a road of half-width w, soft edge
        return M(nt, 'SUBTRACT', 1.0, M(nt, 'MINIMUM', 1.0, M(nt, 'MAXIMUM', 0.0, M(nt, 'DIVIDE', M(nt, 'SUBTRACT', M(nt, 'ABSOLUTE', dist), w), 1.5))))
    road = None; rut = None
    def ruts(la, w_):                                                       # two wheel ruts 2.6 m apart, 0.5 m wide, broken by noise
        r_ = None
        for off in (-1.3, 1.3):
            for k_, sh in ((0, -w_ * 0.45), (1, w_ * 0.45)):
                v_ = M(nt, 'SUBTRACT', 1.0, M(nt, 'MINIMUM', 1.0, M(nt, 'DIVIDE', M(nt, 'ABSOLUTE', M(nt, 'SUBTRACT', la, sh + off)), 0.3)))
                r_ = v_ if r_ is None else M(nt, 'MAXIMUM', r_, v_)
        return M(nt, 'MULTIPLY', r_, band(nz2.outputs['Fac'], 0.35, 0.5))
    for P in PADS:
        dx = M(nt, 'SUBTRACT', sp.outputs['X'], P.x); dy = M(nt, 'SUBTRACT', sp.outputs['Y'], P.y)
        rr_ = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', dx, dx), M(nt, 'MULTIPLY', dy, dy)))
        r1 = strip(M(nt, 'SUBTRACT', rr_, 255.0), 4.0)                    # ring road round the pad
        u1 = ruts(M(nt, 'SUBTRACT', rr_, 255.0), 4.0)
        for az_, w_ in ((DR + 120, 13.0), (DR + 205, 3.5), (DR + 15, 3.5), (DR + 250, 3.0), (DR - 40, 3.0)):     # erector bed, service roads, tracks
            ux, uy = math.sin(math.radians(az_)), math.cos(math.radians(az_))
            al = M(nt, 'ADD', M(nt, 'MULTIPLY', dx, ux), M(nt, 'MULTIPLY', dy, uy)); la = M(nt, 'SUBTRACT', M(nt, 'MULTIPLY', dx, uy), M(nt, 'MULTIPLY', dy, ux))
            # gentle meander so the tracks don't read as ruler lines
            la = M(nt, 'ADD', la, M(nt, 'MULTIPLY', M(nt, 'SINE', M(nt, 'MULTIPLY', al, 0.011 + 0.002 * (az_ % 7))), 6.0 if w_ < 10 else 0.0))
            gate = M(nt, 'GREATER_THAN', al, 120.0 if w_ > 10 else 135.0)
            r1 = M(nt, 'MAXIMUM', r1, M(nt, 'MULTIPLY', strip(la, w_), gate)); u1 = M(nt, 'MAXIMUM', u1, M(nt, 'MULTIPLY', ruts(la, w_), gate))
        road = r1 if road is None else M(nt, 'MAXIMUM', road, r1); rut = u1 if rut is None else M(nt, 'MAXIMUM', rut, u1)
    if road is not None:
        if season in ('snow', 'light_snow'):                                # packed, dirty snow on the roads, dark slush in the ruts
            base = blend(base, texset('snow_03', 3.0, (0.62, 0.62, 0.62)), M(nt, 'MULTIPLY', road, 0.9))
            base = blend(base, texset('dirt_aerial_02', 8.0, (0.28, 0.27, 0.26)), M(nt, 'MULTIPLY', rut, 0.85))
        else:
            base = blend(base, texset('dry_ground_01', 3.0, (0.55, 0.50, 0.42)), M(nt, 'MULTIPLY', road, 0.9))
            base = blend(base, texset('dirt_aerial_02', 8.0, (0.40, 0.36, 0.30)), M(nt, 'MULTIPLY', rut, 0.7))
        rd_ = road
        bump_h = M(nt, 'SUBTRACT', bump_h if bump_h is not None else 0.0, M(nt, 'ADD', M(nt, 'MULTIPLY', rd_, 0.4), M(nt, 'MULTIPLY', rut, 0.5)))
    tone = nt.nodes.new('ShaderNodeMix'); tone.data_type = 'RGBA'; tone.blend_type = 'MULTIPLY'
    nt.links.new(M(nt, 'MINIMUM', 1.0, M(nt, 'MULTIPLY', M(nt, 'ABSOLUTE', M(nt, 'SUBTRACT', nz.outputs['Fac'], 0.5)), 2.2)), tone.inputs['Factor'])
    nt.links.new(base, tone.inputs['A']); tone.inputs['B'].default_value = (0.78, 0.76, 0.72, 1) if season != 'summer' else (0.72, 0.68, 0.60, 1); nt.links.new(tone.outputs['Result'], b.inputs['Base Color'])
    if rough_s is not None: nt.links.new(rough_s, b.inputs['Roughness'])
    if bump_h is not None:
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.6; bp.inputs['Distance'].default_value = 1.0
        nt.links.new(bump_h, bp.inputs['Height'])
        nm_ = next((n for n in nt.nodes if n.type == 'NORMAL_MAP'), None)
        if nm_: nt.links.new(nm_.outputs[0], bp.inputs['Normal'])
        nt.links.new(bp.outputs[0], b.inputs['Normal'])
    # see-through mask: inside an apron disc (r 130) or a channel strip (to 190 m) of any pad -> transparent
    hole = None
    for P in PADS:
        dx = M(nt, 'SUBTRACT', sp.outputs['X'], P.x); dy = M(nt, 'SUBTRACT', sp.outputs['Y'], P.y)
        h = M(nt, 'LESS_THAN', M(nt, 'ADD', M(nt, 'MULTIPLY', dx, dx), M(nt, 'MULTIPLY', dy, dy)), 129.6 ** 2)
        for caz in (DR + 60, DR + 180, DR + 300):
            ux, uy = math.sin(math.radians(caz)), math.cos(math.radians(caz))
            al = M(nt, 'ADD', M(nt, 'MULTIPLY', dx, ux), M(nt, 'MULTIPLY', dy, uy)); la = M(nt, 'ABSOLUTE', M(nt, 'SUBTRACT', M(nt, 'MULTIPLY', dx, uy), M(nt, 'MULTIPLY', dy, ux)))
            h = M(nt, 'MAXIMUM', h, M(nt, 'MULTIPLY', M(nt, 'LESS_THAN', la, 7.95), M(nt, 'MULTIPLY', M(nt, 'GREATER_THAN', al, 0.0), M(nt, 'LESS_THAN', al, 190.0))))
        hole = h if hole is None else M(nt, 'MAXIMUM', hole, h)
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    if hole is not None:
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(hole, mx.inputs[0])
        nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    g.data.materials.append(m); return g

def haze(density, H=600.0, size=40000.0, col=(0.85, 0.9, 1.0), centre=(0, 0)):
    """aerial perspective: one volume box, density falling off exponentially with height."""
    bpy.ops.mesh.primitive_cube_add(size=1); hz = bpy.context.object; hz.name = 'Haze'; hz.scale = (size, size, 5 * H); hz.location = (centre[0], centre[1], 2.5 * H - 5)
    hm, hnt = node_mat('Haze'); pv = hnt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (*col, 1); pv.inputs['Anisotropy'].default_value = 0.5
    tc = hnt.nodes.new('ShaderNodeTexCoord'); sp = hnt.nodes.new('ShaderNodeSeparateXYZ'); hnt.links.new(tc.outputs['Object'], sp.inputs[0])
    zz = M(hnt, 'ADD', M(hnt, 'MULTIPLY', sp.outputs['Z'], 5 * H), 2.5 * H - 5)
    hnt.links.new(M(hnt, 'MULTIPLY', M(hnt, 'EXPONENT', M(hnt, 'MULTIPLY', M(hnt, 'MAXIMUM', zz, 0.0), -1.0 / H)), density), pv.inputs['Density'])
    o = hnt.nodes.new('ShaderNodeOutputMaterial'); hnt.links.new(pv.outputs[0], o.inputs['Volume']); hz.data.materials.append(hm)
    hm.cycles.volume_step_rate = arg('--hzstep', default=25.0)       # smooth exponential haze: big steps are fine
    hz.visible_shadow = False; return hz

def cirrus(z=8000.0, cover=0.35, size=400000.0, col=(1.0, 1.0, 1.0), scale=(1 / 9000.0, 1 / 2200.0), rot=35.0, k=0.8):
    """thin high cloud: one big plane, alpha from wind-stretched noise (cheap: no volume). k = max opacity."""
    me = bpy.data.meshes.new('Cirrus'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size / 2); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('Cirrus', me); sc.collection.objects.link(o); o.location = (0, 0, z); o.rotation_euler = (0, 0, math.radians(rot))
    m, nt = node_mat('Cirrus'); o.data.materials.append(m); o.visible_shadow = False
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale[0], scale[1], 1.0); nt.links.new(tc.outputs['Object'], mp.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.0; nz.inputs['Detail'].default_value = 8; nz.inputs['Roughness'].default_value = 0.65; nt.links.new(mp.outputs[0], nz.inputs['Vector'])
    a = M(nt, 'MULTIPLY', M(nt, 'MINIMUM', 1.0, M(nt, 'MAXIMUM', 0.0, M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', nz.outputs['Fac'], 1.0 - cover), 3.0))), k)
    so = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], so.inputs[0])           # fade out well before the edge (no horizon line)
    rr = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', so.outputs['X'], so.outputs['X']), M(nt, 'MULTIPLY', so.outputs['Y'], so.outputs['Y'])))
    a = M(nt, 'MULTIPLY', a, M(nt, 'MINIMUM', 1.0, M(nt, 'MAXIMUM', 0.0, M(nt, 'DIVIDE', M(nt, 'SUBTRACT', 0.45 * size, rr), 0.3 * size))))
    df = nt.nodes.new('ShaderNodeBsdfDiffuse'); df.inputs['Color'].default_value = (*col, 1); tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(a, mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(df.outputs[0], mx.inputs[2])
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(mx.outputs[0], out.inputs['Surface']); return o

_LIB = None
def grass_kinds():
    """Poly Haven grass_medium_01/02 meshes as instancable collections, tinted to dry steppe straw. [(collection, height)]"""
    global _LIB
    if _LIB is not None: return _LIB
    lib = bpy.data.collections.new('GrassLib'); sc.collection.children.link(lib); lib.hide_render = True; lib.hide_viewport = True; out = []
    for aid in ('grass_medium_01', 'grass_medium_02'):
        d = asset(aid); before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(d, aid + '.gltf'))
        new = [o for o in bpy.data.objects if o not in before]
        for o in [o for o in new if o.type == 'MESH']:
            mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
            pts = [mw @ Vector(c) for c in o.bound_box]; lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
            cl = bpy.data.collections.new(o.name); lib.children.link(cl)
            for uc in list(o.users_collection): uc.objects.unlink(o)
            cl.objects.link(o); o.location -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)); out.append((cl, hi.z - lo.z))
            for ms in o.material_slots:
                mm = ms.material; bb = next((n for n in mm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if mm else None
                if bb and bb.inputs['Base Color'].links and not mm.get('straw'):
                    mm['straw'] = 1; src = bb.inputs['Base Color'].links[0].from_socket; hs = mm.node_tree.nodes.new('ShaderNodeHueSaturation')
                    hs.inputs['Hue'].default_value = 0.44; hs.inputs['Saturation'].default_value = 0.4; hs.inputs['Value'].default_value = 1.3
                    mm.node_tree.links.new(src, hs.inputs['Color']); mm.node_tree.links.new(hs.outputs['Color'], bb.inputs['Base Color'])
        for o in new:
            if o.type != 'MESH' and o.name in bpy.data.objects: bpy.data.objects.remove(o, do_unlink=True)
    _LIB = out; return out

def grass_field(cam_pos, look_az, n, r0=3.0, r1=250.0, spread=0.5, hmin=0.15, hmax=0.45, seed=7):
    """n tufts in a wedge in front of a ground camera (denser near it)."""
    kinds = grass_kinds(); rng = random.Random(seed)
    for i in range(n):
        r = r0 + (r1 - r0) * rng.random() ** 1.8; a = math.radians(look_az) + rng.gauss(0, spread)
        x, y = cam_pos.x + r * math.sin(a), cam_pos.y + r * math.cos(a)
        if any((Vector((x, y, 0)) - P).length < 200 for P in PADS): continue
        cl, h0 = kinds[rng.randrange(len(kinds))]; h = rng.uniform(hmin, hmax)
        e = bpy.data.objects.new('g', None); e.instance_type = 'COLLECTION'; e.instance_collection = cl
        e.location = (x, y, float(gh(x, y)) + 0.02); e.rotation_euler = (0, 0, rng.uniform(0, 6.28)); e.scale = (h / h0,) * 3; sc.collection.objects.link(e)

# ------------------------------------------------------------------ pad 110
MAT = {}
def pad_mats():
    if MAT: return MAT
    m, nt, b, mix = scan_mat('Apron', asset('concrete_floor_worn_001'), 4.0, (0.84, 0.82, 0.78), 0.6)
    tc = next(n for n in nt.nodes if n.type == 'TEX_COORD'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.05; nz.inputs['Detail'].default_value = 6; nt.links.new(tc.outputs['Object'], nz.inputs[0])
    r = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', sp.outputs['X'], sp.outputs['X']), M(nt, 'MULTIPLY', sp.outputs['Y'], sp.outputs['Y'])))
    rs = nt.nodes.new('ShaderNodeValue'); rs.outputs[0].default_value = 45.0; rs.name = 'SootR'          # soot radius (per pad state)
    soot = M(nt, 'MULTIPLY', M(nt, 'MAXIMUM', 0, M(nt, 'SUBTRACT', 1, M(nt, 'DIVIDE', M(nt, 'ADD', r, M(nt, 'MULTIPLY', nz.outputs['Fac'], 25)), rs.outputs[0]))), 1.4)
    grime = M(nt, 'MULTIPLY', M(nt, 'MAXIMUM', 0, M(nt, 'SUBTRACT', nz.outputs['Fac'], 0.45)), 1.2)
    k = M(nt, 'MINIMUM', 0.92, M(nt, 'ADD', soot, grime))
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; nt.links.new(k, mx.inputs['Factor'])
    nt.links.new(mix.outputs['Result'], mx.inputs['A']); mx.inputs['B'].default_value = (0.07, 0.065, 0.06, 1); nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    MAT['apron'] = m
    MAT['channel'] = C.weather(C.mat('ChannelConcrete', (0.20, 0.19, 0.18), 0.95), scale=0.08, amount=0.5, dark=(0.06, 0.055, 0.05))
    MAT['steel'] = C.weather(C.mat('TableSteel', (0.30, 0.31, 0.32), 0.6, 0.45), scale=1.5, amount=0.4, dark=(0.08, 0.075, 0.07))
    MAT['grate'] = C.mat('GrateSteel', (0.16, 0.16, 0.16), 0.6, 0.6)
    MAT['tower'] = C.weather(C.mat('TowerAlu', (0.55, 0.55, 0.53), 0.5, 0.45), scale=0.3, amount=0.25, dark=(0.35, 0.35, 0.33))
    MAT['clad'] = C.weather(C.mat('TowerClad', (0.62, 0.62, 0.60), 0.55, 0.2), scale=0.5, amount=0.3, dark=(0.38, 0.38, 0.36))
    MAT['deck'] = C.mat('TowerDeck', (0.22, 0.23, 0.23), 0.6, 0.4)
    MAT['red'] = C.mat('WarnRed', (0.45, 0.06, 0.035), 0.6, 0.1); MAT['white'] = C.mat('WarnWhite', (0.70, 0.69, 0.66), 0.6, 0.1)
    MAT['rail'] = C.mat('Rail', (0.25, 0.25, 0.25), 0.35, 0.85); MAT['ballast'] = C.mat('Ballast', (0.20, 0.19, 0.17), 1.0)
    MAT['bldg'] = C.weather(C.mat('Building', (0.48, 0.46, 0.42), 0.9), scale=0.2, amount=0.3, dark=(0.3, 0.28, 0.25))
    MAT['roof'] = C.mat('Roof', (0.05, 0.05, 0.05), 0.95)
    MAT['lampglass'], MAT['lampE'] = emit_mat('FloodLamp', (1.0, 0.86, 0.62), 0.0)
    MAT['window'], MAT['windowE'] = emit_mat('Window', (1.0, 0.78, 0.45), 0.0)
    return MAT

GLB_DIR = os.path.join(os.path.dirname(LIB), 'out', 'glb')
def _variant(mat, key, fn):
    """per-pad copy of a library material (snow, soot radius...)."""
    k = mat.name + '|' + key
    if k in MAT: return MAT[k]
    m = mat.copy(); m.name = k; fn(m); MAT[k] = m; return m
def _snowify(m, cover=0.7):
    """lying snow on a horizontal concrete surface: white (cool) patches from noise, rougher."""
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); src = b.inputs['Base Color'].links[0].from_socket
    tc = next((n for n in nt.nodes if n.type == 'TEX_COORD'), None) or nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.06; nz.inputs['Detail'].default_value = 8; nz.inputs['Roughness'].default_value = 0.7
    nt.links.new(tc.outputs['Object'], nz.inputs[0])
    f = M(nt, 'MINIMUM', 0.92, M(nt, 'MAXIMUM', 0.0, M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', nz.outputs['Fac'], 0.62 - 0.4 * cover), 3.0)))
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; nt.links.new(f, mx.inputs['Factor']); nt.links.new(src, mx.inputs['A'])
    mx.inputs['B'].default_value = (0.80, 0.82, 0.86, 1); nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
def _soot(m, R):
    n = m.node_tree.nodes.get('SootR')
    if n: n.outputs[0].default_value = R
SITE_GLB = {'launch': 'site110-launch.glb', 'service': 'site110-service.glb', 'night': 'site110-night.glb', 'wrecked': 'site110-wrecked.glb', '110L': 'site110L.glb'}
def load_site(variant, origin, season='summer', night=False):
    """the user's Site 110 model (scripts/crafts/site110.mjs -> out/glb, FACTS in SITE110-FACTS.md): glTF metres, +x down range,
    origin on the vehicle axis at deck level; imported Z-up and turned so model +x = azimuth DR (model azimuth a -> compass DR + a).
    Each file holds its pad plus the twin 500 m away ('110L': 110L launch + wrecked 110P to the east). three.js materials are
    re-skinned with the look-dev library (weathered concrete, snow on the apron in winter, soot on the wrecked pad). Returns
    dict(root, floods = spot lights at the 4 lamp banks of each pad (night only), objs)."""
    Mt = pad_mats(); O = Vector(origin)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB_DIR, SITE_GLB[variant]))
    new = [o for o in bpy.data.objects if o not in before]
    root = next(o for o in new if o.parent is None and o.type == 'EMPTY')
    for o in new:                                                     # import puts them in the active collection; keep in the scene
        if not o.users_collection: sc.collection.objects.link(o)
    root.location = O; root.rotation_mode = 'XYZ'; root.rotation_euler = (0, 0, math.radians(90.0 - DR))
    twin_wrecked = variant == '110L'; this_wrecked = variant == 'wrecked'
    other = O + hdir(DR + (27.2 if variant == '110L' else 207.2)) * 500.0
    PADS.extend([O, other])
    bpy.context.view_layer.update()
    def is_twin(o):
        return any(a.name.startswith('Twin pad') for a in [o] + list(_ancestors(o)))
    snow = season in ('snow', 'light_snow'); cover = 0.75 if season == 'snow' else 0.45
    for o in new:
        if o.type != 'MESH': continue
        nm = o.name.split('.')[0]
        if nm.startswith('Steppe ground'): bpy.data.objects.remove(o); continue
        tw = is_twin(o); wreck = (tw and twin_wrecked) or (not tw and this_wrecked)
        for i, ms in enumerate(o.material_slots):
            mn = (ms.material.name if ms.material else '').split('.')[0]
            m = None
            if mn.startswith('Concrete apron'):
                m = Mt['apron']
                if wreck: m = _variant(m, 'wreck', lambda x: _soot(x, 120.0))
                if snow: m = _variant(m, 'snow' + ('w' if wreck else ''), lambda x: _snowify(x, cover))
            elif mn.startswith('Flame'): m = Mt['channel']
            elif mn.startswith('Launch table'): m = Mt['steel']
            elif mn.startswith('Grating'): m = Mt['grate']
            elif mn.startswith('Service tower steel'): m = Mt['tower']
            elif mn.startswith('Service tower deck'): m = Mt['deck']
            elif mn.startswith('Warning paint red'): m = Mt['red']
            elif mn.startswith('Warning paint white'): m = Mt['white']
            elif mn.startswith('Rail'): m = Mt['rail']
            elif mn.startswith('Ballast'): m = Mt['ballast']
            elif mn.startswith('Service building'): m = Mt['bldg']
            elif mn.startswith('Building roof'): m = Mt['roof']
            elif mn.startswith('Floodlamp'): m = Mt['lampglass']
            elif mn.startswith('Burnt'): m = Mt.get('burnt') or Mt.setdefault('burnt', C.weather(C.mat('Burnt', (0.035, 0.032, 0.03), 0.85, 0.4), scale=0.5, amount=0.5, dark=(0.01, 0.01, 0.01)))
            elif mn.startswith('Scorched'): m = Mt.get('scorched') or Mt.setdefault('scorched', C.weather(C.mat('Scorched', (0.16, 0.15, 0.14), 0.85, 0.2), scale=0.8, amount=0.6, dark=(0.03, 0.03, 0.03)))
            if m is not None: ms.material = m
    floods = []
    if night:
        for P0 in (O, other):
            for az in (90, 150, 210, 345):                               # SITE110.floods: r 95, H 40 [E]
                ld = bpy.data.lights.new('Flood', 'SPOT'); ld.energy = 2.5e6; ld.spot_size = math.radians(34); ld.spot_blend = 0.6; ld.color = (1.0, 0.84, 0.62); ld.shadow_soft_size = 2.0
                lo = bpy.data.objects.new('Flood', ld); sc.collection.objects.link(lo)
                lo.location = P0 + hdir(DR + az) * 93.8 + Vector((0, 0, 40.5)); lo.rotation_mode = 'QUATERNION'
                lo.rotation_quaternion = (P0 + Vector((0, 0, 45)) - lo.location).to_track_quat('-Z', 'Y'); floods.append(lo)
    return {'root': root, 'floods': floods[:4], 'floods_all': floods, 'objs': new}
def _ancestors(o):
    while o.parent is not None: o = o.parent; yield o

def build_pad110(origin=PAD_P, state='launch', night=False, lod=0, name='110P', tower_az=None, tower_r=0.0):
    """Site 110 pad at true scale (see module doc). state 'launch' | 'service' | 'wrecked' (after 5L: soot, gratings gone,
    one lightning mast gone, tower knocked off its rail). Returns dict: col, floods (spot lights), lamp material, mast tops."""
    Mt = pad_mats(); O = Vector(origin); PADS.append(O)
    col = bpy.data.collections.new('Pad' + name); sc.collection.children.link(col)
    def P(r, az, z=0.0): a = math.radians(az); return O + Vector((r * math.sin(a), r * math.cos(a), z))
    pit_r, depth, chw, chlen, apron = 10.5, 22.0, 16.0, 190.0, 130.0; w2 = chw / 2
    ch_az = [DR + 60, DR + 180, DR + 300]
    def link(o):
        for c in list(o.users_collection): c.objects.unlink(o)
        col.objects.link(o); return o
    # apron: three slabs between the channels (top z = 0, 0.4 thick)
    bm = bmesh.new()
    ai = math.degrees(math.asin(w2 / pit_r)); ao = math.degrees(math.asin(w2 / apron))
    for i in range(3):
        a0 = ch_az[i]; a1 = ch_az[(i + 1) % 3]
        if a1 < a0: a1 += 360
        pts = [P(pit_r, a0 + ai + (a1 - a0 - 2 * ai) * k / 24) for k in range(25)] + [P(apron, a1 - ao - (a1 - a0 - 2 * ao) * k / 128) for k in range(129)]
        vs = [bm.verts.new(p - O) for p in pts]; f = bm.faces.new(vs)
        f.normal_update()
        if f.normal.z < 0: f.normal_flip()
    me = bpy.data.meshes.new('Apron'); bm.to_mesh(me); bm.free()
    ap = link(bpy.data.objects.new('Apron' + name, me)); ap.location = O; ap.data.materials.append(Mt['apron'])
    so = ap.modifiers.new('t', 'SOLIDIFY'); so.thickness = 0.4; so.offset = -1
    # pit wall (between channel mouths), pit floor, channel floors ramping up to grade, channel walls
    mb = MB(); s0 = math.sqrt(pit_r ** 2 - w2 ** 2)
    pw = bmesh.new()
    for i in range(3):
        a0 = ch_az[i] + ai; a1 = ch_az[(i + 1) % 3] - ai
        if a1 < a0: a1 += 360
        prev = None
        for k in range(17):
            a = a0 + (a1 - a0) * k / 16; top = pw.verts.new(P(pit_r, a, 0) - O); bot = pw.verts.new(P(pit_r, a, -depth) - O)
            if prev: pw.faces.new((prev[0], prev[1], bot, top))
            prev = (top, bot)
    bpy_me = bpy.data.meshes.new('PitWall'); pw.to_mesh(bpy_me); pw.free()
    pwo = link(bpy.data.objects.new('PitWall' + name, bpy_me)); pwo.location = O; pwo.data.materials.append(Mt['channel'])
    fl = C.lathe('PitFloor' + name, [(0.0, -depth), (pit_r + 0.5, -depth)], 64); link(fl); fl.location = O; fl.data.materials.append(Mt['channel'])
    cb = bmesh.new()
    for caz in ch_az:
        u = hdir(caz); v = Vector((u.y, -u.x, 0)); prevf = None
        for k in range(25):
            s = s0 + (chlen - s0) * k / 24; z = -depth * (1 - (s - s0) / (chlen - s0))
            row = [cb.verts.new(u * s + v * (sd * (w2 + 0.3)) + Vector((0, 0, zz))) for sd, zz in ((-1, 0.0), (-1, z), (1, z), (1, 0.0))]
            if prevf:
                for j in range(3): cb.faces.new((prevf[j], prevf[j + 1], row[j + 1], row[j]))
            prevf = row
    me = bpy.data.meshes.new('Channels'); cb.to_mesh(me); cb.free(); me.flip_normals() if False else None
    cho = link(bpy.data.objects.new('Channels' + name, me)); cho.location = O; cho.data.materials.append(Mt['channel'])
    # gratings over the channels near the pit [S; layout E]
    gm = MB()
    if state != 'wrecked':
        for caz in ch_az:
            u = hdir(caz); v = Vector((u.y, -u.x, 0))
            for sd in (-1, 1): gm.bar(O + u * s0 + v * sd * (w2 - 0.15) + Vector((0, 0, -0.15)), O + u * 34 + v * sd * (w2 - 0.15) + Vector((0, 0, -0.15)), 0.3)
            s = s0 + 0.8
            while s < 34:
                gm.bar(O + u * s + v * -(w2 - 0.3) + Vector((0, 0, -0.1)), O + u * s + v * (w2 - 0.3) + Vector((0, 0, -0.1)), 0.18); s += 0.6
        gm.obj('Gratings' + name, Mt['grate'], col)
    # launch table: ring 12/9 m on six legs, 24 footholds between the outer engines [S count; shape E]
    rg = C.lathe('TableRing' + name, [(4.5, -1.5), (6.0, -1.5), (6.0, 0.0), (4.5, 0.0), (4.5, -1.5)], 96); link(rg); rg.location = O; rg.data.materials.append(Mt['steel'])
    tm = MB(); yTop = VEH_Z + 1.0 - 0.3; rc = 7.75; rnd = random.Random(hash(name) & 0xffff)
    for a in (30, 150, 270): tm.bar(P(5.4, DR + a, -1.5), P(pit_r - 0.8, DR + a, -depth), 1.2)
    for a in (90, 210, 330): tm.bar(P(5.1, DR + a, -1.5), P(5.1, DR + a, -depth), 1.0)
    for k in range(24):
        a = DR + 15 * k
        tm.bar(P(5.5, a, -0.3), P(rc + 0.6, a, -0.3), 0.6)
        if state == 'wrecked' and rnd.random() < 0.35: continue
        top = P(rc, a, yTop)
        if state == 'wrecked' and rnd.random() < 0.5: top = P(rc + 2.2, a + 5, yTop - 1.6)
        tm.bar(P(rc, a, 0), top, 0.45); tm.bar(P(6.0, a, 0), P(rc, a, 2.6), 0.26); tm.box(top + Vector((0, 0, 0.15)), (0.8, 0.6, 0.3), -math.radians(a))
    tm.obj('Table' + name, Mt['steel'], col)
    # tower rails (two circles, r 16 and 30, gauge 1.52)
    for r in (16.0, 30.0):
        for d in (-0.76, 0.76):
            rl = C.lathe('TowerRail', [(r + d - 0.04, 0.0), (r + d + 0.04, 0.0), (r + d + 0.04, 0.16), (r + d - 0.04, 0.16), (r + d - 0.04, 0.0)], 256); link(rl); rl.location = O; rl.data.materials.append(Mt['rail'])
    # service tower: 145 m lattice box between the rails, turned away for launch [H S; the rest E]
    taz = tower_az if tower_az is not None else (DR + (0 if state == 'service' else 240))
    tw = bpy.data.objects.new('Tower' + name, None); col.objects.link(tw); tw.location = O + hdir(taz) * tower_r; tw.rotation_euler = (0, 0, -math.radians(taz))
    if state == 'wrecked':
        tw.location = O + hdir(taz) * 3.0; tw.rotation_euler = (math.radians(3.0), 0, -math.radians(taz))
    H, W, x0, x1 = 145.0, 22.0, 16.0, 30.0                         # local frame: +Y radial (toward the tower), X tangential
    tl, tr_, td, tc_ = MB(), MB(), MB(), MB()
    cols = [(xx, yy) for yy in (x0, x1) for xx in (-W / 2, 0.0, W / 2)]
    for xx, yy in cols: tl.bar((xx, yy, 1.6), (xx, yy, H - 9), 0.9); tr_.bar((xx, yy, H - 9), (xx, yy, H), 0.9)
    y = 1.6; step = 7.0
    while y < H - 1:
        y1 = min(H, y + step); lat = tr_ if y1 > H - 9 else tl
        for yy in (x0, x1): lat.bar((-W / 2, yy, y1), (W / 2, yy, y1), 0.4)
        for xx in (-W / 2, 0, W / 2): lat.bar((xx, x0, y1), (xx, x1, y1), 0.4)
        for a_, b_ in (((-W / 2, x1, y), (0, x1, y1)), ((-W / 2, x1, y1), (0, x1, y)), ((0, x1, y), (W / 2, x1, y1)), ((0, x1, y1), (W / 2, x1, y))): lat.bar(a_, b_, 0.28)
        for xx in (-W / 2, W / 2): lat.bar((xx, x0, y), (xx, x1, y1), 0.28); lat.bar((xx, x0, y1), (xx, x1, y), 0.28)
        y = y1
    for yy in (x0, x1):
        for xx in (-W / 2 + 2, W / 2 - 2): td.box((xx, yy, 0.8), (5.0, 3.2, 1.2))
        td.box((0, yy, 1.4), (W + 1, 1.4, 0.5))
    levels = [14, 26, 33, 46, 52, 63, 70, 79, 88, 97, 106, 118, 130]
    for i, lv in enumerate(levels):
        td.box((0, (x0 + x1) / 2, lv), (W, x1 - x0, 0.5))
        if lod == 0 and i % 2 == 0: tc_.box((rnd.uniform(-4, 4), x0 + 0.8, lv + 3.0), (rnd.uniform(9, 16), 1.6, 5.6))   # clad work rooms on the rocket face
    td.box((0, x1 - 2, H + 1.5), (8, 4, 3)); tr_.bar((0, x1 - 2, H + 3), (0, x0 - 12, H + 6), 0.7)                   # crane cab + jib
    for o in (tl.obj('TowerLattice' + name, Mt['tower'], col), tr_.obj('TowerTop' + name, Mt['red'], col), td.obj('TowerDecks' + name, Mt['deck'], col), tc_.obj('TowerClad' + name, Mt['clad'], col)):
        o.parent = tw
    # lightning masts: 180 m, red/white bands [S height; position E]
    tops = []
    for j, (r, a) in enumerate(((150.0, DR + 30), (150.0, DR + 270))):
        base = P(r, a); Hm = 180.0
        if state == 'wrecked' and j == 0: Hm = 22.0                    # the mast that fell, twisted, in 1969 [S]
        mr, mw = MB(), MB(); seg = 6.0; z = 0.0
        def hw(z): return 3.0 - 2.3 * z / 180.0
        while z < Hm - 0.1:
            z1 = min(Hm, z + seg); band = mr if int(z // 18) % 2 == 0 else mw
            for (sx, sy), (tx, ty) in (((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1)), ((-1, 1), (1, 1))):
                band.bar(base + Vector((sx * hw(z), sy * hw(z), z)), base + Vector((sx * hw(z1), sy * hw(z1), z1)), 0.35)
                band.bar(base + Vector((sx * hw(z), sy * hw(z), z)), base + Vector((tx * hw(z1), ty * hw(z1), z1)), 0.16)
                band.bar(base + Vector((sx * hw(z1), sy * hw(z1), z1)), base + Vector((tx * hw(z1), ty * hw(z1), z1)), 0.16)
            z = z1
        if Hm > 100: mr.bar(base + Vector((0, 0, Hm)), base + Vector((0, 0, Hm + 8)), 0.25, 0.05); tops.append(base + Vector((0, 0, Hm + 8)))
        mr.obj('MastR' + name, Mt['red'], col); mw.obj('MastW' + name, Mt['white'], col)
    # floodlight masts (40 m) with lamp banks aimed at the rocket [E]
    floods = []; fm = MB(); fl_lamps = MB()
    for a in (DR + 90, DR + 150, DR + 210, DR + 345):
        base = P(95.0, a)
        for (sx, sy) in ((1, 1), (1, -1), (-1, -1), (-1, 1)): fm.bar(base + Vector((sx * 0.9, sy * 0.9, 0)), base + Vector((sx * 0.4, sy * 0.4, 40)), 0.18)
        for z in range(4, 40, 4): fm.bar(base + Vector((-0.8, -0.8, z)), base + Vector((0.8, 0.8, z)), 0.1)
        to = (O + Vector((0, 0, 40)) - base); hd = Vector((to.x, to.y, 0)).normalized()
        fm.box(base + Vector((0, 0, 40.5)), (4.6, 1.0, 3.2), math.atan2(hd.y, hd.x) + math.pi / 2)
        fl_lamps.box(base + Vector((0, 0, 40.5)) + hd * 0.55, (4.2, 0.12, 2.8), math.atan2(hd.y, hd.x) + math.pi / 2)
        if night:
            ld = bpy.data.lights.new('Flood', 'SPOT'); ld.energy = 2.5e6; ld.spot_size = math.radians(34); ld.spot_blend = 0.6; ld.color = (1.0, 0.84, 0.62); ld.shadow_soft_size = 2.0
            lo = bpy.data.objects.new('Flood', ld); col.objects.link(lo); lo.location = base + Vector((0, 0, 40.5)) + hd * 1.2
            lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = (O + Vector((0, 0, 45)) - lo.location).to_track_quat('-Z', 'Y'); floods.append(lo)
    fm.obj('FloodMasts' + name, Mt['steel'], col); fl_lamps.obj('FloodLamps' + name, Mt['lampglass'], col)
    # erector tracks: two pairs of rails 18 m apart on ballast, running out between the channels [gap S; direction E]
    ta = DR + 120; u = hdir(ta); v = Vector((u.y, -u.x, 0)); rm, bb = MB(), MB()
    for sd in (-9.0, 9.0):
        for g in (-0.76, 0.76): rm.bar(O + u * 12 + v * (sd + g) + Vector((0, 0, 0.12)), O + u * 900 + v * (sd + g) + Vector((0, 0, 0.12)), 0.14)
        bb.bar(O + u * 125 + v * sd + Vector((0, 0, -0.1)), O + u * 900 + v * sd + Vector((0, 0, -0.1)), 4.0, 4.0)
    rm.obj('ErectorRails' + name, Mt['rail'], col); bb.obj('Ballast' + name, Mt['ballast'], col)
    # low service blocks [E]
    bl, rf, wn = MB(), MB(), MB()
    for (r, a, sx, sy, h) in ((165, DR + 200, 34, 14, 7), (190, DR + 330, 22, 12, 5), (215, DR + 160, 40, 16, 8), (180, DR + 20, 18, 10, 4)):
        c = P(r, a, h / 2); rz = -math.radians(a); bl.box(c, (sx, sy, h), rz); rf.box(c + Vector((0, 0, h / 2 + 0.15)), (sx + 0.4, sy + 0.4, 0.3), rz)
        for k in range(int(sx // 5)):
            off = (-sx / 2 + 2.5 + 5 * k); p_ = c + Vector((off * math.cos(rz) - (-sy / 2 - 0.02) * math.sin(rz), off * math.sin(rz) + (-sy / 2 - 0.02) * math.cos(rz), 0.6))
            wn.box(p_, (1.4, 0.05, 1.2), rz)
    bl.obj('Blocks' + name, Mt['bldg'], col); rf.obj('Roofs' + name, Mt['roof'], col); wn.obj('Windows' + name, Mt['window'], col)
    if state == 'wrecked':
        dm = MB(); rr = random.Random(5)
        for i in range(60):
            r = 15 + 300 * rr.random() ** 1.7; a = rr.uniform(0, 360); s = rr.uniform(0.4, 3.0)
            dm.box(P(r, a, s * 0.15), (s, s * rr.uniform(0.3, 1), s * 0.3), rr.uniform(0, 6.28))
        dm.obj('Debris' + name, C.mat('Burnt', (0.04, 0.04, 0.035), 0.9), col)
    return {'col': col, 'floods': floods, 'tops': tops, 'origin': O}

# ------------------------------------------------------------------ the N1, engine control
class Rocket:
    """n1.build(scheme='3l') under a rig Empty (pitch/roll/position). near=True builds the 30 per-engine plumes (close shots)."""
    def __init__(s, near=False, split=False, lit=True, egain=30.0, elen=18.0):
        s.root = n1.build(scheme='3l', engines_lit='all' if lit else None, plumes=False, split=split, fins='deployed')
        s.ep = EnginePlumes(s.root, egain, elen) if near else None
        s.rig = bpy.data.objects.new('N1Rig', None); sc.collection.objects.link(s.rig); s.rig.rotation_mode = 'QUATERNION'
        s.root.parent = s.rig; s.eng = []
        for i in range(30):
            a = n1.engine_anchor(s.root, i); pl = lt = None
            for c in a.children:
                if c.name.startswith(a.name + '_Plume'): pl = c
                if c.name.startswith(a.name + '_Light'): lt = c
            g = bpy.data.materials.get(f'N1_EngA_{i:02d}_Glow'); gn = next(n for n in g.node_tree.nodes if n.type == 'EMISSION') if g else None
            mul = None
            if pl is not None:                                           # insert a multiplier before the plume's emission strength
                nt = pl.data.materials[0].node_tree; em = next(n for n in nt.nodes if n.type == 'EMISSION')
                src = em.inputs['Strength'].links[0].from_socket; mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'
                nt.links.new(src, mm.inputs[0]); nt.links.new(mm.outputs[0], em.inputs['Strength']); mul = mm.inputs[1]
            s.eng.append(dict(anchor=a, plume=pl, light=lt, glow=gn, mul=mul, e0=lt.data.energy if lt else 0.0))
        s.up = None
    def set_engines(s, lv, plume_gain=1.0, light_gain=1.0, T=0.0, length=1.0):
        """lv: list of 30 levels 0..1 (0 = shut down)."""
        if s.ep is not None: s.ep.set([k * plume_gain for k in lv], T, length)
        for i, e in enumerate(s.eng):
            k = lv[i]
            if e['glow']: e['glow'].inputs['Strength'].default_value = 40.0 * k
            if e['plume'] is not None:
                e['plume'].hide_render = k < 0.02; e['mul'].default_value = k * plume_gain
                e['plume'].scale = (1.0, 1.0, 0.25 + 0.75 * k)
            if e['light'] is not None: e['light'].data.energy = e['e0'] * k * light_gain
    def place(s, pos, pitch=0.0, roll=0.0, az=DR, extra=None):
        """pos = world position of the nozzle-exit plane centre; pitch from vertical toward azimuth az; roll about the axis."""
        ax = Vector((0, 0, 1)).cross(hdir(az)); q = Quaternion(ax.normalized(), pitch) @ Quaternion((0, 0, 1), roll)
        if extra: q = q @ extra
        s.rig.location = pos; s.rig.rotation_quaternion = q
    def axis(s): return s.rig.rotation_quaternion @ Vector((0, 0, 1))
    def world(s, local): return s.rig.location + s.rig.rotation_quaternion @ Vector(local)

def lv_all(k=1.0, off=(), scale=None):
    l = [k] * 30
    for i in off: l[i] = 0.0
    if scale:
        for i, v in scale.items(): l[i] = v
    return l

# ------------------------------------------------------------------ volumes
def vol_box(name, lo, hi, parent=None):
    lo, hi = Vector(lo), Vector(hi)
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bm.to_mesh(me); bm.free()
    for v in me.vertices: v.co = Vector((lo.x + (v.co.x + 0.5) * (hi.x - lo.x), lo.y + (v.co.y + 0.5) * (hi.y - lo.y), lo.z + (v.co.z + 0.5) * (hi.z - lo.z)))
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if parent: o.parent = parent
    o.visible_shadow = True; return o

def lobes_vol(name, lo, hi, lobes, dens_fn, col=(0.8, 0.8, 0.8), noise=0.03, turb=1.2, aniso=0.3, emit=None, temp_fn=None,
              parent=None, flow=None, absorb=None, sharp=3.0, detail=7, step=1.0, hot_pow=2.0, warp=None, glow=None, floor=None, ecol=None):
    """Volume made of moving ellipsoid 'lobes' (cx, cy, cz, rh, rz) = fn(T) in the box's coordinates, merged with MAXIMUM and
    broken up by 4-D noise; dens_fn(T) scales it. emit=fn(T): blackbody emission (temperature temp_fn(T)) for fire.
    warp=(scale, amp): domain warp (low-frequency vector noise displaces the lookup) -> billowing cauliflower masses instead of
    smooth ellipsoids. glow=(fn(T), radius, colour, centre): light scattered inside the cloud from a source (the plume at the
    pit), emission = density x fn(T) x exp(-distance / radius). floor=z: no density below that box z (cloud sits on the ground)."""
    o = vol_box(name, lo, hi, parent); m, nt = node_mat(name + 'M'); o.data.materials.append(m)
    m.cycles.volume_step_rate = step
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    X, Y, Z = sp.outputs['X'], sp.outputs['Y'], sp.outputs['Z']
    if warp:
        wn_ = nt.nodes.new('ShaderNodeTexNoise'); wn_.noise_dimensions = '4D'; wn_.inputs['Scale'].default_value = warp[0]; wn_.inputs['Detail'].default_value = 3.0
        wv = tc.outputs['Object']
        if flow:
            cmw = nt.nodes.new('ShaderNodeCombineXYZ')
            for k, ax in enumerate((X, Y, Z)): nt.links.new(M(nt, 'SUBTRACT', ax, tval(nt, lambda T, k=k: flow(T)[k] * 0.5)), cmw.inputs[k])
            wv = cmw.outputs[0]
        nt.links.new(wv, wn_.inputs['Vector']); nt.links.new(tval(nt, lambda T: 0.05 * T), wn_.inputs['W'])
        vs = nt.nodes.new('ShaderNodeVectorMath'); vs.operation = 'SUBTRACT'; nt.links.new(wn_.outputs['Color'], vs.inputs[0]); vs.inputs[1].default_value = (0.5, 0.5, 0.5)
        va = nt.nodes.new('ShaderNodeVectorMath'); va.operation = 'MULTIPLY_ADD'; nt.links.new(vs.outputs[0], va.inputs[0]); va.inputs[1].default_value = (warp[1], warp[1], warp[1] * 0.6)
        nt.links.new(tc.outputs['Object'], va.inputs[2]); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(va.outputs[0], sp.inputs[0])
        X, Y, Z = sp.outputs['X'], sp.outputs['Y'], sp.outputs['Z']
    d = None
    for li, fn in enumerate(lobes):
        cx = tval(nt, lambda T, fn=fn: fn(T)[0]); cy = tval(nt, lambda T, fn=fn: fn(T)[1]); cz = tval(nt, lambda T, fn=fn: fn(T)[2])
        rh = tval(nt, lambda T, fn=fn: max(fn(T)[3], 1e-3)); rz = tval(nt, lambda T, fn=fn: max(fn(T)[4], 1e-3))
        dx = M(nt, 'DIVIDE', M(nt, 'SUBTRACT', X, cx), rh); dy = M(nt, 'DIVIDE', M(nt, 'SUBTRACT', Y, cy), rh); dz = M(nt, 'DIVIDE', M(nt, 'SUBTRACT', Z, cz), rz)
        q = M(nt, 'SUBTRACT', 1.0, M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'ADD', M(nt, 'MULTIPLY', dx, dx), M(nt, 'MULTIPLY', dy, dy)), M(nt, 'MULTIPLY', dz, dz))))
        d = q if d is None else M(nt, 'MAXIMUM', d, q)
    n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = noise; n4.inputs['Detail'].default_value = detail
    n4.inputs['Roughness'].default_value = 0.62
    vec = tc.outputs['Object'] if not warp else va.outputs[0]
    if flow:                                                           # noise field advected: offset = flow(T) (x, y, z)
        cm = nt.nodes.new('ShaderNodeCombineXYZ')
        for k, ax in enumerate((X, Y, Z)): nt.links.new(M(nt, 'SUBTRACT', ax, tval(nt, lambda T, k=k: flow(T)[k])), cm.inputs[k])
        vec = cm.outputs[0]
    nt.links.new(vec, n4.inputs['Vector']); nt.links.new(tval(nt, lambda T: 0.08 * T), n4.inputs['W'])
    den = M(nt, 'MAXIMUM', 0.0, M(nt, 'ADD', d, M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', n4.outputs['Fac'], 0.5), turb)))
    den = M(nt, 'MINIMUM', 1.0, M(nt, 'MULTIPLY', den, sharp))
    if floor is not None:
        s0 = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], s0.inputs[0])
        den = M(nt, 'MULTIPLY', den, M(nt, 'MINIMUM', 1.0, M(nt, 'MAXIMUM', 0.0, M(nt, 'DIVIDE', M(nt, 'SUBTRACT', s0.outputs['Z'], floor), 3.0))))
    pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (*col, 1); pv.inputs['Anisotropy'].default_value = aniso
    if absorb: pv.inputs['Absorption Color'].default_value = (*absorb, 1)
    dd = M(nt, 'MULTIPLY', den, tval(nt, dens_fn)); nt.links.new(dd, pv.inputs['Density'])
    if emit and ecol:                                                  # explicit flame colours (dim edge -> hot core) instead of blackbody
        hot = M(nt, 'POWER', den, hot_pow)
        ec = nt.nodes.new('ShaderNodeMix'); ec.data_type = 'RGBA'; ec.inputs['A'].default_value = (*ecol[0], 1); ec.inputs['B'].default_value = (*ecol[1], 1)
        nt.links.new(M(nt, 'POWER', den, 1.5), ec.inputs['Factor']); nt.links.new(ec.outputs['Result'], pv.inputs['Emission Color'])
        nt.links.new(M(nt, 'MULTIPLY', hot, tval(nt, emit)), pv.inputs['Emission Strength'])
    elif emit:
        hot = M(nt, 'POWER', den, hot_pow)
        nt.links.new(M(nt, 'MULTIPLY', hot, tval(nt, emit)), pv.inputs['Blackbody Intensity'])
        nt.links.new(tval(nt, temp_fn or (lambda T: 1500.0)), pv.inputs['Temperature'])
    if glow:
        gfn, grad, gcol = glow[0], glow[1], glow[2]; gc = glow[3] if len(glow) > 3 else (lambda T: (0.0, 0.0, 0.0))
        s1 = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], s1.inputs[0])
        dx_ = M(nt, 'SUBTRACT', s1.outputs['X'], tval(nt, lambda T: gc(T)[0])); dy_ = M(nt, 'SUBTRACT', s1.outputs['Y'], tval(nt, lambda T: gc(T)[1]))
        dz_ = M(nt, 'SUBTRACT', s1.outputs['Z'], tval(nt, lambda T: gc(T)[2]))
        dist = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'ADD', M(nt, 'MULTIPLY', dx_, dx_), M(nt, 'MULTIPLY', dy_, dy_)), M(nt, 'MULTIPLY', dz_, dz_)))
        g_ = M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', den, M(nt, 'EXPONENT', M(nt, 'DIVIDE', dist, -grad))), tval(nt, gfn))
        pv.inputs['Emission Color'].default_value = (*gcol, 1); nt.links.new(g_, pv.inputs['Emission Strength'])
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs[0], out.inputs['Volume'])
    return o

def flame(name, parent, R0, LF, k_fn, spread_fn, gain, t_fn=lambda T: T, smoke=0.10, rmax=None, core_white=1.0):
    """merged exhaust of the whole cluster below the exit plane (local -Z of parent): kerosene/LOX, yellow-white core,
    orange turbulent edges, a little soot; spread_fn(T) = half-angle tangent (grows with altitude as the plume balloons)."""
    rmax = rmax or (R0 + LF * 0.6)
    o = C.lathe(name, [(0.0, -LF * 1.15), (rmax, -LF * 1.15), (rmax, 0.3), (0.0, 0.3)], 32); sc.collection.objects.link(o); o.parent = parent
    o.visible_shadow = False
    m, nt = node_mat(name + 'M'); o.data.materials.append(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    d = M(nt, 'MAXIMUM', 0.0, M(nt, 'MULTIPLY', sp.outputs['Z'], -1.0))
    r = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', sp.outputs['X'], sp.outputs['X']), M(nt, 'MULTIPLY', sp.outputs['Y'], sp.outputs['Y'])))
    k = tval(nt, k_fn); spr = tval(nt, spread_fn); tt = tval(nt, t_fn)
    n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 1.0; n4.inputs['Detail'].default_value = 6; n4.inputs['Roughness'].default_value = 0.6
    cm = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(M(nt, 'DIVIDE', sp.outputs['X'], R0 * 0.9), cm.inputs[0]); nt.links.new(M(nt, 'DIVIDE', sp.outputs['Y'], R0 * 0.9), cm.inputs[1])
    nt.links.new(M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', d, M(nt, 'MULTIPLY', tt, 80.0)), 0.6 / R0), cm.inputs[2])
    nt.links.new(cm.outputs[0], n4.inputs['Vector']); nt.links.new(M(nt, 'MULTIPLY', tt, 2.5), n4.inputs['W'])
    turb = M(nt, 'SUBTRACT', n4.outputs['Fac'], 0.5)
    rad = M(nt, 'ADD', M(nt, 'ADD', R0, M(nt, 'MULTIPLY', d, spr)), M(nt, 'MULTIPLY', turb, R0 * 0.55))
    length = M(nt, 'MULTIPLY', k, LF)
    core = M(nt, 'MAXIMUM', 0.0, M(nt, 'SUBTRACT', 1.0, M(nt, 'DIVIDE', r, M(nt, 'MULTIPLY', rad, M(nt, 'ADD', 0.45, M(nt, 'MULTIPLY', k, 0.55))))))
    along = M(nt, 'MAXIMUM', 0.0, M(nt, 'SUBTRACT', 1.0, M(nt, 'DIVIDE', d, M(nt, 'MAXIMUM', 0.05, M(nt, 'ADD', length, M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', turb, k), LF * 0.25))))))
    heat = M(nt, 'MULTIPLY', M(nt, 'POWER', core, 1.2), M(nt, 'POWER', along, 0.9))
    pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (0.35, 0.32, 0.30, 1)
    nt.links.new(M(nt, 'MULTIPLY', heat, smoke), pv.inputs['Density'])
    ec = nt.nodes.new('ShaderNodeMix'); ec.data_type = 'RGBA'; ec.inputs['A'].default_value = (1.0, 0.40, 0.09, 1); ec.inputs['B'].default_value = (1.0, 0.86 * core_white + 0.5 * (1 - core_white), 0.62 * core_white + 0.2 * (1 - core_white), 1)
    nt.links.new(M(nt, 'POWER', heat, 0.6), ec.inputs['Factor']); nt.links.new(ec.outputs['Result'], pv.inputs['Emission Color'])
    nt.links.new(M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', heat, k), tval(nt, gain if callable(gain) else (lambda T, g=gain: g))), pv.inputs['Emission Strength'])
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs[0], out.inputs['Volume'])
    return o

# ------------------------------------------------------------------ exhaust as emissive noise shells (the approved cdkg04_base BASE_P look)
def _oattr(nt, nm):
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'OBJECT'; a.attribute_name = nm; return a.outputs['Fac']
PMAT = {}
PLUME_STRETCH = 0.22                         # axial squash of the mantle noise (smaller = longer streaks); per shot
PLUME_STYLE = 'fil'                          # 'fil': thresholded filaments (close, sea level); 'smooth': soft turbulence (far, high altitude)
def plume_mat(kind, L, r, gain, flow=60.0):
    """additive shell (transparent + emission) in object coordinates. Exhaust runs along local Z x S (S = object property: -1 for
    the merged plume under the rig, +1 on an engine anchor). K = brightness, W = time (object properties, set per frame).
    'core': blinding white-yellow, short; 'mantle': yellow at the exit -> orange -> dull red, turbulent filaments moving downstream;
    'outer': faint broad orange-red glow of the mixing layer. Kerosene/LOX at sea level: luminous, sooty edges (soot_mat)."""
    key = (kind, round(L, 2), round(r, 3), round(gain, 3), flow, PLUME_STRETCH, PLUME_STYLE)
    if key in PMAT: return PMAT[key]
    m, nt = node_mat('Plume_' + kind); N, Lk = nt.nodes, nt.links
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); Lk.new(tc.outputs['Object'], sp.inputs[0])
    K, Wt, S = _oattr(nt, 'K'), _oattr(nt, 'W'), _oattr(nt, 'S')
    Z = M(nt, 'MULTIPLY', sp.outputs['Z'], S)
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5
    cen = M(nt, 'SUBTRACT', 1.0, lw.outputs['Facing'])                        # 1 looking through the axis, 0 at the silhouette
    t = M(nt, 'MINIMUM', 1.0, M(nt, 'MAXIMUM', 0.0, M(nt, 'DIVIDE', Z, L)))
    head = M(nt, 'MINIMUM', 1.0, M(nt, 'MAXIMUM', 0.0, M(nt, 'DIVIDE', Z, 0.2 * r)))
    def noise(scale, stretch, det, wk, rough=0.62):
        cm = N.new('ShaderNodeCombineXYZ'); Lk.new(sp.outputs['X'], cm.inputs[0]); Lk.new(sp.outputs['Y'], cm.inputs[1])
        Lk.new(M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', Z, M(nt, 'MULTIPLY', Wt, flow)), stretch), cm.inputs[2])
        nz = N.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = det
        nz.inputs['Roughness'].default_value = rough; Lk.new(cm.outputs[0], nz.inputs['Vector']); Lk.new(M(nt, 'MULTIPLY', Wt, wk), nz.inputs['W']); return nz.outputs['Fac']
    rp = N.new('ShaderNodeValToRGB'); cr = rp.color_ramp
    def stops(pairs):
        cr.elements[0].position = pairs[0][0]; cr.elements[0].color = (*pairs[0][1], 1)
        cr.elements[1].position = pairs[-1][0]; cr.elements[1].color = (*pairs[-1][1], 1)
        for p_, c_ in pairs[1:-1]: cr.elements.new(p_).color = (*c_, 1)
    if kind == 'core':
        n = noise(1.1 / r, 0.3, 2.0, 2.0)
        f = M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', M(nt, 'POWER', cen, 3.2), M(nt, 'POWER', M(nt, 'SUBTRACT', 1.0, t), 1.6)), M(nt, 'MULTIPLY', head, M(nt, 'ADD', 0.7, M(nt, 'MULTIPLY', n, 0.6))))
        Lk.new(t, rp.inputs['Fac']); stops([(0.0, (1.0, 0.95, 0.84)), (0.5, (1.0, 0.86, 0.60)), (1.0, (1.0, 0.70, 0.36))])
    elif kind == 'mantle':
        n = noise(1.5 / r, PLUME_STRETCH, 5.0, 1.6); nb = noise(0.45 / r, max(0.35, PLUME_STRETCH), 2.0, 0.7)
        fil = M(nt, 'MINIMUM', 1.8, M(nt, 'MAXIMUM', 0.0, M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', n, 0.36), 3.0)))
        blob = M(nt, 'MAXIMUM', 0.12, M(nt, 'ADD', M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', nb, 0.5), 2.6), 1.0))
        if PLUME_STYLE == 'smooth':                                         # soft multiplicative turbulence (as the BASE shells)
            fil = M(nt, 'MAXIMUM', 0.05, M(nt, 'ADD', M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', n, 0.5), 2.4), 1.0)); blob = M(nt, 'MAXIMUM', 0.4, M(nt, 'ADD', M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', nb, 0.5), 1.2), 1.0))
        f = M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', M(nt, 'POWER', cen, 1.5), M(nt, 'POWER', M(nt, 'SUBTRACT', 1.0, t), 1.25)), M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', fil, blob), head))
        Lk.new(M(nt, 'ADD', M(nt, 'MULTIPLY', t, 0.85), M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', 1.0, cen), 0.4)), rp.inputs['Fac'])
        stops([(0.0, (1.0, 0.86, 0.58)), (0.16, (1.0, 0.64, 0.24)), (0.42, (0.96, 0.36, 0.08)), (0.72, (0.62, 0.15, 0.03)), (1.0, (0.22, 0.05, 0.01))])
    else:                                                                   # outer mixing layer
        n = noise(0.8 / r, 0.3, 4.0, 1.0)
        f = M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', M(nt, 'POWER', cen, 1.2), M(nt, 'MULTIPLY', M(nt, 'POWER', t, 0.5), M(nt, 'POWER', M(nt, 'SUBTRACT', 1.0, t), 1.6))),
              M(nt, 'MULTIPLY', M(nt, 'MAXIMUM', 0.0, M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', n, 0.40), 2.5)), head))
        Lk.new(t, rp.inputs['Fac']); stops([(0.0, (1.0, 0.45, 0.12)), (1.0, (0.55, 0.10, 0.02))])
    em = N.new('ShaderNodeEmission'); Lk.new(rp.outputs['Color'], em.inputs['Color'])
    Lk.new(M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', f, K), gain), em.inputs['Strength'])
    tr = N.new('ShaderNodeBsdfTransparent'); ad = N.new('ShaderNodeAddShader'); out = N.new('ShaderNodeOutputMaterial')
    Lk.new(tr.outputs[0], ad.inputs[0]); Lk.new(em.outputs[0], ad.inputs[1]); Lk.new(ad.outputs[0], out.inputs['Surface'])
    PMAT[key] = m; return m

def soot_mat(L, r0, r1, flow=60.0, col=(0.05, 0.045, 0.04)):
    """thin sooty sheath round the lower plume (kerosene): dark turbulent volume in the outer part of the radius, from ~15 % of
    the length on. Density x object property K (0 = off)."""
    m, nt = node_mat('PlumeSoot'); N, Lk = nt.nodes, nt.links; m.cycles.volume_step_rate = 2.0
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); Lk.new(tc.outputs['Object'], sp.inputs[0])
    K, Wt = _oattr(nt, 'K'), _oattr(nt, 'W')
    Z = M(nt, 'MULTIPLY', sp.outputs['Z'], -1.0); t = M(nt, 'MINIMUM', 1.0, M(nt, 'MAXIMUM', 0.0, M(nt, 'DIVIDE', Z, L)))
    rho = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', sp.outputs['X'], sp.outputs['X']), M(nt, 'MULTIPLY', sp.outputs['Y'], sp.outputs['Y'])))
    q = M(nt, 'DIVIDE', rho, M(nt, 'ADD', r0, M(nt, 'MULTIPLY', t, r1 - r0)))
    shell = M(nt, 'MAXIMUM', 0.0, M(nt, 'SUBTRACT', 1.0, M(nt, 'DIVIDE', M(nt, 'ABSOLUTE', M(nt, 'SUBTRACT', q, 0.78)), 0.24)))
    cm = N.new('ShaderNodeCombineXYZ'); Lk.new(sp.outputs['X'], cm.inputs[0]); Lk.new(sp.outputs['Y'], cm.inputs[1]); Lk.new(M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', Z, M(nt, 'MULTIPLY', Wt, flow)), 0.4), cm.inputs[2])
    nz = N.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Scale'].default_value = 1.2 / r0; nz.inputs['Detail'].default_value = 5
    Lk.new(cm.outputs[0], nz.inputs['Vector']); Lk.new(M(nt, 'MULTIPLY', Wt, 1.2), nz.inputs['W'])
    d = M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', M(nt, 'MAXIMUM', 0.0, M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', nz.outputs['Fac'], 0.42), 4.0)), shell),
          M(nt, 'MULTIPLY', M(nt, 'MINIMUM', 1.0, M(nt, 'MAXIMUM', 0.0, M(nt, 'DIVIDE', M(nt, 'SUBTRACT', t, 0.12), 0.3))), K))
    pv = N.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (*col, 1); Lk.new(d, pv.inputs['Density'])
    out = N.new('ShaderNodeOutputMaterial'); Lk.new(pv.outputs[0], out.inputs['Volume']); return m

def _shell(name, prof, mat, parent, S):
    o = C.lathe(name, prof, 64); sc.collection.objects.link(o); o.parent = parent; o.data.materials.append(mat); o['S'] = S; o['K'] = 0.0; o['W'] = 0.0
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.update()   # smooth normals: the facing falloff has no facets
    o.visible_shadow = False; o.visible_diffuse = False; o.visible_glossy = False; o.visible_transmission = False
    try: o.visible_volume_scatter = False
    except AttributeError: pass
    return o

class Plume:
    """merged first-stage exhaust below the rig's exit plane (local -Z): white-yellow core, turbulent orange mantle, faint outer
    mixing glow, optional soot sheath. R0 = cluster radius, L = luminous length, spread = growth of the radius per metre.
    set(k, T, length, width) every frame (k = brightness 0..1, e.g. fraction of engines burning)."""
    def __init__(s, parent, R0=7.6, L=120.0, spread=0.10, gain=30.0, soot=0.0, flow=80.0, core_len=0.30, name='Plume', outer=0.09):
        s.objs = []
        def prof(r_fn, L_):
            return [(r_fn(0.0), 0.3)] + [(r_fn(u), -L_ * u) for u in [k / 28 for k in range(29)]]
        Lc = L * core_len
        s.core = _shell(name + 'Core', prof(lambda u: R0 * 0.92 * (1 - 0.75 * u ** 0.8) + 0.2, Lc), plume_mat('core', Lc, R0, gain, flow), parent, -1.0)
        s.mantle = _shell(name + 'Mantle', prof(lambda u: R0 * (1.0 + 0.30 * math.sqrt(u)) + spread * L * u, L), plume_mat('mantle', L, R0, gain * 0.32, flow), parent, -1.0)
        s.outer = _shell(name + 'Outer', prof(lambda u: R0 * (1.15 + 0.5 * math.sqrt(u)) + 1.7 * spread * L * u, 1.3 * L), plume_mat('outer', 1.3 * L, R0, gain * outer, flow), parent, -1.0)
        s.objs = [s.core, s.mantle, s.outer]; s.soot = None
        if soot > 0:
            r1 = R0 * 1.6 + 2.0 * spread * L
            o = C.lathe(name + 'Soot', [(0.0, 0.0)] + [(R0 * 1.25 + (r1 - R0 * 1.25) * u, -1.3 * L * u) for u in [k / 12 for k in range(13)]] + [(0.0, -1.3 * L)], 32)
            sc.collection.objects.link(o); o.parent = parent; o.data.materials.append(soot_mat(1.3 * L, R0 * 1.25, r1, flow)); o.visible_shadow = False
            s.soot = o; s.soot_k = soot
    def set(s, k, T, length=1.0, width=1.0):
        on = k > 0.01
        for o in s.objs:
            o.hide_render = not on; o['K'] = float(k); o['W'] = float(T); o.scale = (width, width, max(0.05, length))
        if s.soot is not None:
            s.soot.hide_render = not on; s.soot['K'] = float(s.soot_k * min(1.0, k * 1.5)); s.soot['W'] = float(T); s.soot.scale = (width, width, max(0.05, length))

class EnginePlumes:
    """one core + mantle shell per Block A engine (close shots), on the n1 engine anchors (+Z = exhaust)."""
    def __init__(s, root, gain=30.0, length=18.0):
        s.E = []
        for i in range(30):
            a = n1.engine_anchor(root, i); r = a.get('r_exit', n1.NK15_EXIT); L = length
            prof = lambda r_fn, L_: [(r_fn(0.0), -0.02)] + [(r_fn(u), L_ * u) for u in [k / 20 for k in range(21)]]
            c = _shell(f'EngCore{i:02d}', prof(lambda u: r * 0.8 * (1 - 0.85 * u ** 0.7) + 0.03, L * 0.22), plume_mat('core', L * 0.22, r, gain * 0.6, 90.0), a, 1.0)
            p = _shell(f'EngMantle{i:02d}', prof(lambda u: r * (0.95 + 0.9 * math.sqrt(u) + 0.6 * u * u), L), plume_mat('mantle', L, r, gain * 0.35, 90.0), a, 1.0)
            s.E.append((c, p))
    def set(s, lv, T, length=1.0):
        for i, (c, p) in enumerate(s.E):
            k = lv[i]
            for o in (c, p):
                o.hide_render = k < 0.02; o['K'] = float(k); o['W'] = float(T + 0.37 * i); o.scale = (1.0, 1.0, max(0.05, length * (0.3 + 0.7 * k)))

class Sparks:
    """burning debris: short emissive streaks on drag-damped ballistic paths (pure function of T). Streak length = speed x 1/48 s."""
    def __init__(s, name, n, seed, col=(1.0, 0.55, 0.2), strength=60.0, width=0.15, dark=0.0, streak=1 / 48.0):
        s.rng = random.Random(seed); s.items = []; s.m, s.e = emit_mat(name + 'M', col, strength); s.s0 = strength; s.streak = streak
        dm = C.mat(name + 'Dark', (0.03, 0.028, 0.025), 0.8)
        for i in range(n):
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=width, depth=1.0); o = bpy.context.object; o.name = name
            for c in list(o.users_collection): c.objects.unlink(o)
            sc.collection.objects.link(o); o.rotation_mode = 'QUATERNION'
            is_dark = s.rng.random() < dark
            o.data.materials.append(dm if is_dark else s.m); o.visible_shadow = False; o.hide_render = True
            s.items.append(dict(o=o, u=Vector((s.rng.gauss(0, 1), s.rng.gauss(0, 1), s.rng.gauss(0, 1))).normalized(),
                                sp=s.rng.uniform(0.3, 1.0), life=s.rng.uniform(0.5, 1.0), dark=is_dark, ws=s.rng.uniform(0.6, 1.6)))
    def set(s, T, t0, p0, v0=Vector(), speed=60.0, tau=1.2, life=4.0, g=G, bias=Vector(), width_scale=1.0):
        age = T - t0
        for it in s.items:
            o = it['o']
            if age < 0 or age > life * it['life']: o.hide_render = True; continue
            v = (it['u'] + bias) * speed * it['sp']; e = math.exp(-age / tau)
            p = Vector(p0) + Vector(v0) * age + v * tau * (1 - e) - Vector((0, 0, g)) * (tau * age - tau * tau * (1 - e))
            vel = Vector(v0) + v * e - Vector((0, 0, g)) * tau * (1 - e)
            L = max(0.3, vel.length * s.streak); o.location = p; o.rotation_quaternion = vel.normalized().to_track_quat('Z', 'Y') if vel.length > 1e-3 else Quaternion()
            o.scale = (it['ws'] * width_scale, it['ws'] * width_scale, L); o.hide_render = False
        s.e.inputs['Strength'].default_value = s.s0 * max(0.0, 1 - age / life) ** 1.5 if age >= 0 else 0.0

# ------------------------------------------------------------------ ascent: N1 without drag, T/W tw0 at lift-off, Block A 1,780 t over ~115 s
def make_flight(tw0=1.5, inner_off=None, dt=0.05, tmax=130.0):
    m0, mdot = 2735e3, 15.5e3; F0 = tw0 * m0 * G
    t, s, h, vs, vh = 0.0, 0.0, 0.0, 0.0, 0.0; tab = [(0.0, 0.0, 0.0, 0.0, 0.0)]
    while t < tmax:
        th = 0.0 if t < 12 else min(math.radians(58), math.radians(0.62 * (t - 12)))
        F = F0 * (24 / 30 if inner_off and t > inner_off else 1.0); mdot_ = mdot * (24 / 30 if inner_off and t > inner_off else 1.0)
        m = m0 - mdot * min(t, inner_off or 1e9) - mdot_ * max(0.0, t - (inner_off or 1e9))
        a = F / m; vs += a * math.sin(th) * dt; vh += (a * math.cos(th) - G) * dt; vh = max(vh, 0.0) if t < 2 else vh
        s += vs * dt; h += vh * dt; t += dt; tab.append((t, s, h, th, math.hypot(vs, vh)))
    def at(tau):
        if tau <= 0: return 0.0, 0.0, 0.0, 0.0
        i = min(int(tau / dt), len(tab) - 2); a, b = tab[i], tab[i + 1]; u = (tau - a[0]) / dt
        return tuple(lerp(a[k], b[k], u) for k in range(1, 5))
    return at

# ------------------------------------------------------------------ shared launch effects
def ground_cloud(O, T_IGN, T_LIFT, h_fn, col, dens=0.9, wind=Vector((3.0, 0.8, 0.0)), name='GroundCloud', noise=None, glow=3.0):
    noise = noise or arg('--gcn', default=0.05)
    """exhaust + steam/dust boiling out of the three channel mouths (190 m out) and the open gratings, then, once the
    rocket climbs, the jet spreading over the deck and a column wrapped round the plume. Box coordinates = world - O."""
    """v2: few big masses with domain-warped (billowing) surfaces instead of many small puffs. Each channel mouth pushes out a
    low, wide wall that rolls along the ground (radius ~100 m after 6 s, height ~0.5 R), the main (downrange-opposite) channel
    carrying most; the gratings breathe near the pit; once the rocket is up, the jet flattens over the apron into a skirt.
    Inside, the cloud is lit by the plume (glow term + the pit light). Box coordinates = world - O."""
    def age(T): return max(0.0, T - T_IGN - 0.25)
    lobes = []
    for j, caz in enumerate((DR + 180, DR + 60, DR + 300)):
        u = hdir(caz); v = Vector((u.y, -u.x, 0)); w = (1.25, 0.85, 0.85)[j]
        def mouth(T, u=u, w=w):                                          # wall of cloud rolling out of the channel mouth, hugging the ground
            a = age(T); R = (5.0 + 30.0 * a ** 0.6) * w; c = u * (178.0 + 24.0 * a ** 0.75) + wind * a
            return (c.x, c.y, R * 0.22 - 3.0, R, R * 0.48)
        def crest(T, u=u, v=v, w=w):                                     # the rolling front, higher, a bit further out
            a = max(0.0, age(T) - 0.6); R = (3.0 + 24.0 * a ** 0.62) * w; c = u * (192.0 + 40.0 * a ** 0.7) + v * 0.3 * R + wind * a * 1.2
            return (c.x, c.y, R * 0.55, R * 0.8, R * 0.6)
        def grate(T, u=u):                                               # out through the gratings near the pit
            a = age(T); R = 2.0 + 6.0 * a ** 0.5; c = u * 30.0 + wind * a
            return (c.x, c.y, 1.0 + 1.5 * a ** 0.8, R, R * 0.6)
        lobes += [mouth, crest, grate]
    def deck(T):                                                         # jet flattening over the apron once the rocket is ~20 m up
        h = h_fn(T); a = max(0.0, T - T_LIFT - 1.2) if h > 20 else 0.0
        R = 0.0 if a <= 0 else 20.0 + 45.0 * a ** 0.75
        return (wind.x * a, wind.y * a, 0.0, R, max(R * 0.16, 0.01))
    def column(T):                                                       # smoke climbing round the lower plume, well below the rocket
        h = h_fn(T)
        if h < 45: return (0, 0, 0, 0.001, 0.001)
        hh = min(h - 30.0, 140.0); a = max(0.0, T - T_LIFT)
        return (wind.x * a * 0.5, wind.y * a * 0.5, hh * 0.4, 22.0 + 0.15 * hh, hh * 0.4 + 6)
    lobes += [deck, column]
    def glow_k(T):
        h = h_fn(T); return 0.0 if T < T_IGN else glow * ramp(T, T_IGN, T_IGN + 1.0) * max(0.0, 1.0 - h / 160.0)
    o = lobes_vol(name, (-480, -480, -24), (480, 480, 300), lobes, lambda T: dens * ramp(T, T_IGN + 0.2, T_IGN + 1.0), col=col, noise=noise, turb=arg('--gcturb', default=1.2), aniso=0.25,
                  flow=lambda T: (-wind.x * T, -wind.y * T, -2.0 * T), sharp=arg('--gcsharp', default=8.0), detail=6, step=arg('--gcstep', default=0.8),
                  warp=(1 / 45.0, arg('--gcwarp', default=100.0)), glow=(glow_k, 70.0, (1.0, 0.52, 0.22), lambda T: (0.0, 0.0, 0.0)), floor=-0.5)
    o.location = O; return o

def black_png(path, res):
    img = bpy.data.images.new('black', res[0], res[1]); img.pixels.foreach_set(np.tile(np.array([0, 0, 0, 1], np.float32), res[0] * res[1]))
    img.filepath_raw = path; img.file_format = 'PNG'; img.save(); bpy.data.images.remove(img)

def tele(dist, frame_h):
    """focal length (36 mm wide sensor, 16:9) that shows frame_h metres vertically at dist."""
    return (36.0 * 9 / 16) * dist / frame_h

SET = None
# =====================================================================================================================
# L3L: 21 Feb 1969, pad 110P, snow
# =====================================================================================================================
if SHOT == 'L3L':
    sel, saz, *_ = SUNMOON['3L']
    sky_day(sel, saz, sunE=5.2, aerosol=arg('--aer', default=0.5)); sc.view_settings.exposure = arg('--ev', default=-2.5)
    cirrus(8500.0, arg('--cic', default=0.45), k=0.8); cirrus(6200.0, 0.28, rot=50.0, k=0.6, scale=(1 / 6000.0, 1 / 1500.0))
    CA_AZ = DR - arg('--caz', default=37.0)                                                    # set-ups A/B on the bisector of the two lightning masts (into the low sun)
    CB_AZ = arg('--cbaz', default=DR)                                  # B looks up the main channel: side channels spill left + right
    # tower rolled back to its parking spot for launch (round 3 direction: ~200 m clear of the rocket; the FACTS file only
    # sources a 60 m circular track [S], the parking distance is a direction call [E]); placed out of frame of A and B
    pad = load_site('launch', PAD_P, season='snow')                     # the user's Site 110 model: tower turned to the launch azimuth (240)
    build_ground('snow'); haze(arg('--haze', default=2.5e-5), H=900)
    if int(arg('--grass', default=1)):
        grass_field(on_ground(PAD_P + hdir(CA_AZ) * 400), CA_AZ + 180.0, 7000, r0=2.0, r1=140, hmin=0.12, hmax=0.35, seed=3)
        grass_field(on_ground(PAD_P + hdir(CB_AZ) * 480), CB_AZ + 180.0, 6000, r1=240, hmin=0.12, hmax=0.35, seed=4)
    R = Rocket(near=False)
    T_IGN, T_LIFT = 307.5, 308.6
    fly = make_flight(tw0=1.4)
    def tau(T):
        if T < 313.1: return T - T_LIFT
        if T < 317.6: return T - 313.1 + 62.0
        if T < 321.2: return T - 318.6 + 68.0
        return T - 321.2 + 70.5
    T_CUT = 318.9                                                         # all engines off at T+68.3 [S: 68.7]
    def thrust(T):
        if T < T_IGN: return 0.0
        if T < T_LIFT: return 0.25 + 0.75 * ramp(T, T_IGN, T_LIFT - 0.1)
        if T >= 317.6: return 1.0 - ramp(T, T_CUT, T_CUT + 0.35)
        return 1.0
    def state(T):
        tu = tau(T); s, h, th, v = fly(tu); return tu, s, h, th, v
    def h_of(T): return state(T)[2] if T < 313.1 else 999.0
    PL = Plume(R.rig, 7.6, 110.0, 0.09, arg('--pg', default=150.0), soot=arg('--soot', default=0.0), flow=90.0, outer=0.05, core_len=0.22)
    def plume_wl(T):                                                  # the plume balloons with altitude (lower ambient pressure)
        h = state(T)[2] if T >= 313.1 else 0.0; return 1.0 + h / 5000.0, 1.0 + h / 9000.0
    FLL = point('FlameLight', (0, 0, -12), 0.0, size=6.0, parent=R.rig)
    PIT = point('PitFire', (0, 0, -14), 0.0, size=9.0)
    GC = ground_cloud(PAD_P, T_IGN, T_LIFT, h_of, (0.97, 0.97, 0.975), dens=arg('--gcd', default=3.0), glow=arg('--gglow', default=8.0))
    # LOX venting before ignition (-44 C air: heavy white plumes falling away downwind) [look E]
    wind = Vector((3.0, 0.8, 0.0))
    vents = []
    for zv, az0 in ((22.0, 150.0), (44.0, 330.0), (60.0, 165.0), (12.0, 315.0), (34.0, 140.0)):   # math angles: both flanks seen from set-up A
        for k in range(5):
            def vent(T, zv=zv, az0=az0, k=k):
                ph = ((T * 0.16 + k / 5.0) % 1.0); r0 = (n1.a_radius(zv) if zv < 24 else n1.b_radius(zv) if zv < 47 else n1.v_radius(zv)) + 0.5
                a = math.radians(az0); out_ = Vector((math.cos(a), math.sin(a), 0))
                p = Vector((r0 * math.cos(a), r0 * math.sin(a), VEH_Z + zv)) + out_ * (2.0 + 6.0 * ph) + wind * ph * 6 + Vector((0, 0, -16.0 * ph ** 1.5))
                R_ = (1.8 + 7.0 * ph) * (1 - ss((ph - 0.7) / 0.3))
                return (p.x, p.y, p.z, R_, R_ * 1.6)
            vents.append(vent)
    for k in range(4):                                                  # cold vapour pouring off the deck edge downwind, hugging the ground
        def pour(T, k=k):
            ph = ((T * 0.12 + k / 4.0) % 1.0); a = math.radians((120.0, 160.0, 340.0, 15.0)[k])
            p = Vector((13.0 * math.cos(a), 13.0 * math.sin(a), 5.0)) + wind * ph * 8 + Vector((math.cos(a), math.sin(a), 0)) * 14.0 * ph
            p.z = max(0.8, 5.0 - 6.0 * ph); R_ = 3.0 + 9.0 * ph; return (p.x, p.y, p.z, R_, R_ * 0.35)
        vents.append(pour)
    VENT = lobes_vol('Vent', (-60, -60, 0), (60, 60, 80), vents, lambda T: arg('--vden', default=0.55) * (1 - ramp(T, T_IGN - 1.0, T_IGN + 0.5)), col=(0.99, 0.99, 1.0),
                     noise=0.45, turb=1.8, sharp=0.9, aniso=arg('--vani', default=0.6), warp=(1 / 3.0, 4.0), floor=0.3,
                     glow=(lambda T: arg('--vglow', default=2.5) * (1 - ramp(T, T_IGN - 1.0, T_IGN + 0.5)), 1.0e5, (0.82, 0.88, 1.0)))   # thin white LOX condensation; glow = its multiple scattering (white, cool shadows)
    # tail fire: a ruptured line burning on the skirt (313.7 on), smoke streaming down the plume [look E]
    FAZ = math.radians(-100.0)
    def fire_lobe(k):
        def f(T):
            g = ramp(T, 313.7, 316.5); a = FAZ + math.radians(28 * (k - 1)) * (0.4 + 0.6 * g)
            r = 8.6 + 0.6 * (k % 2); R_ = (1.0 + 2.2 * g) * (0.0 if T < 313.7 else 1.0) * (0.85 + 0.15 * math.sin(T * 17 + k))
            return (r * math.cos(a), r * math.sin(a), 1.0 + 2.0 * k, R_, R_ * 2.4)
        return f
    TF = lobes_vol('TailFire', (-16, -16, -40), (16, 16, 16), [fire_lobe(k) for k in range(3)] +
                   [lambda T: (9.5 * math.cos(FAZ), 9.5 * math.sin(FAZ), -14.0, 4.0 * ramp(T, 314.0, 317.0) + 0.001, 16.0 * ramp(T, 314.0, 317.0) + 0.001)],
                   lambda T: 0.5, col=(0.10, 0.09, 0.08), noise=0.6, turb=1.3, emit=lambda T: 160.0 * ramp(T, 313.7, 314.5) * (1 - 0.6 * ramp(T, T_CUT, T_CUT + 2.0)),
                   temp_fn=lambda T: 1650.0, parent=R.rig, flow=lambda T: (0, 0, 40.0 * T), sharp=2.2)
    TFL = point('TailFireLight', (9.5 * math.cos(FAZ), 9.5 * math.sin(FAZ), 4.0), 0.0, (1.0, 0.5, 0.2), 3.0, R.rig)
    # contrail behind the climbing rocket (sky set-ups): stationary in the air, so the noise is advected by the climb
    TRIG = bpy.data.objects.new('TrailRig', None); sc.collection.objects.link(TRIG); TRIG.rotation_mode = 'QUATERNION'
    TRAIL = lobes_vol('Trail', (-60, -60, -1700), (60, 60, -10), [lambda T: (0, 0, -850, 26.0, 840.0), lambda T: (0, 0, -130, 16.0, 125.0), lambda T: (0, 0, -40, 10.0, 34.0)],
                      lambda T: (0.05 if T < 321.2 else 0.14) * (1.0 if T >= 313.1 else 0.0), col=(0.95, 0.95, 0.96), noise=0.012, turb=1.4, aniso=0.6, parent=TRIG,
                      flow=lambda T: (0, 0, -(state(T)[2] + state(T)[1])), sharp=2.0)
    # escape: SAS + shroud nose (proxy copy) pulled off at 321.5 [S: SAS fired at T+70.5]
    T_SAS = 321.5
    head = bpy.data.objects.new('Head', None); sc.collection.objects.link(head); head.rotation_mode = 'QUATERNION'
    sas_src = [o for o in R.root.children_recursive if o.name.startswith(('N1_SAS', 'N1_SASNoz', 'N1_SAS_Red'))]
    for o in sas_src:
        c = o.copy(); c.data = o.data; sc.collection.objects.link(c); c.parent = head; c.matrix_parent_inverse = Matrix(); c.location = o.location; c.rotation_euler = o.rotation_euler
    nose = C.lathe('HeadNose', [(n1.R_SHR_K, 86.0), (n1.R_SHR_K - (n1.R_SHR_K - 0.55) * 0.5, 92.6), (0.55, 94.0), (0.0, 94.05)], 48)
    sc.collection.objects.link(nose); nose.parent = head; nose.data.materials.append(bpy.data.materials['N1_Shroud'])
    # SAS motor: four canted nozzles just under the tower's tip -> one bright solid-motor flare + a thick white smoke trail
    SASE = bpy.data.objects.new('SASExh', None); sc.collection.objects.link(SASE); SASE.parent = head; SASE.location = (0, 0, 97.0)
    SASP = Plume(SASE, 2.2, 75.0, 0.16, arg('--sasg', default=420.0), flow=260.0, core_len=0.35, name='SASPlume')
    SASL = point('SASLight', (0, 0, -4), 0.0, (1.0, 0.75, 0.5), 2.0, SASE)
    SAST = lobes_vol('SASTrail', (-40, -40, -900), (40, 40, 0), [lambda T: (0, 0, -450.0, 7.0 + 9.0 * clamp((T - T_SAS) / 3.0), 450.0 * clamp((T - T_SAS) / 2.2) + 0.001)],
                     lambda T: 0.9 if T >= T_SAS else 0.0, col=(0.95, 0.95, 0.95), noise=0.06, turb=1.1, parent=SASE, sharp=2.5, warp=(1 / 12.0, 5.0))
    SAST.location = (0, 0, -6.0)
    CAM_C = on_ground(PAD_P + hdir(DR + 95) * 9000.0 + hdir(DR) * 4000, 3.0)
    # SAS set-up: a second ground camera looking up toward the sun side (rocket ~25 deg from the sun) -> circumsolar sky gradient
    _s, _h, _th, _v = fly(tau(T_SAS)); _rp = PAD_P + DRV * _s + Vector((0, 0, _h))
    _el = math.radians(arg('--sel', default=36.0)); CAM_S = on_ground(_rp - hdir(arg('--saz', default=185.0)) * (_h / math.tan(_el)), 3.0)
    def set_time(T):
        tu, s, h, th, v = state(T); sc.view_settings.exposure = arg('--ev', default=-2.5)
        if T < 313.1: pos = PAD_P + Vector((0, 0, VEH_Z + h)); pitch = 0.0
        else: pos = PAD_P + DRV * s + Vector((0, 0, VEH_Z + h)); pitch = th
        dead = T >= T_CUT
        if T >= 321.2:                                                    # unguided after cut-off: slow tumble
            pitch = th + math.radians(6.0) * (T - 321.2)
        R.place(pos, pitch, roll=math.radians(5.0))
        TRIG.location = PAD_P + DRV * s + Vector((0, 0, VEH_Z + h)) if T >= 313.1 else pos; TRIG.rotation_quaternion = Quaternion(Vector((0, 0, 1)).cross(DRV).normalized(), th)
        lit = 0.0 if T < T_IGN else thrust(T)
        R.set_engines(lv_all(lit, off=(0, 12) if T >= T_LIFT + 0.15 else ()))
        Lw, Ww = plume_wl(T); PL.set(thrust(T) * (28 / 30 if T >= T_LIFT + 0.15 else 1.0), T, Lw * (0.35 + 0.65 * thrust(T)), Ww)
        k = thrust(T); FLL.data.energy = 2.6e6 * k if T < 313.1 else 2.0e6 * k
        PIT.data.energy = 3.0e6 * k * max(0.0, 1 - h / 40.0) if T < 313.1 else 0.0
        TFL.data.energy = 4.0e5 * ramp(T, 313.7, 315.0) * (1 - 0.5 * ramp(T, T_CUT, T_CUT + 2)) * (0.8 + 0.2 * math.sin(T * 23.0))
        GC.hide_render = T >= 313.1 or T < T_IGN; VENT.hide_render = T >= 309.0; TRAIL.hide_render = T < 313.1; TF.hide_render = T < 313.7
        # escape head: SAS ~100 m/s^2 for 1.2 s, canted out of the axis; afterwards coasting, drag-damped
        hv = head
        a_ = max(0.0, T - T_SAS)
        if a_ <= 0: hv.hide_render = True; rel = 0.0
        else:
            hv.hide_render = False; t1 = min(a_, 1.2); rel = 0.5 * 100 * t1 * t1 + (120.0 * 2.0 * (1 - math.exp(-(a_ - 1.2) / 2.0)) if a_ > 1.2 else 0.0)
        for o in sas_src: o.hide_render = a_ > 0
        for c in head.children_recursive: c.hide_render = a_ <= 0
        burn = 1.0 if 0 < a_ < 1.2 else (max(0.0, 1.0 - (a_ - 1.2) / 0.5) if a_ >= 1.2 else 0.0)
        SASP.set(burn, T, 0.6 + 0.4 * burn, 1.0 + 0.3 * burn); SASL.data.energy = 1.2e7 * burn
        if a_ <= 0: SASP.set(0.0, T)
        ax = R.axis(); side = (ax.cross(Vector((0, 0, 1))).normalized() if ax.cross(Vector((0, 0, 1))).length > 1e-4 else Vector((1, 0, 0)))
        head.location = R.rig.location + ax * rel + side * rel * 0.22 - Vector((0, 0, 9.81)) * 0.5 * a_ * a_ * 0.0
        head.rotation_quaternion = R.rig.rotation_quaternion @ Quaternion((1, 0, 0), math.radians(12.0) * clamp(a_ / 3.0))
        # cameras
        if T < 307.5:
            u = ramp(T, 301.4, 307.5); p = on_ground(PAD_P + hdir(CA_AZ) * (400 - 12 * u), 1.6); aim(p, (0, 0, 57 + 1.0 * u), arg('--lensA', default=42.0))
        elif T < 313.1:
            p = on_ground(PAD_P + hdir(CB_AZ) * 480, 4.0); aim(p, (0, 0, 52 + 0.6 * h), arg('--lensB', default=48.0))
        elif T < 321.2:
            tgt = R.world((0, 0, 40.0 if T < 317.6 else 25.0)); D = (tgt - CAM_C).length
            aim(CAM_C, tgt, tele(D, 300.0 if T < 317.6 else 170.0))
        else:
            hp = head.location + R.rig.rotation_quaternion @ Vector((0, 0, 92.0))
            tgt = R.world((0, 0, 70.0)).lerp(hp, 0.5 * clamp(a_ / 1.5)) if T >= T_SAS else R.world((0, 0, 60.0)); D = (tgt - CAM_S).length
            aim(CAM_S, tgt, tele(D, arg('--sfh', default=320.0) + 1.5 * rel)); sc.view_settings.exposure = arg('--evs', default=-2.8)
    SET = set_time

# =====================================================================================================================
# L5L: 3 Jul 1969 23:18 MSK, pad 110P, night, floodlit; engine 8's LOX pump bursts 0.25 s before release
# =====================================================================================================================
if SHOT in ('L5L',):
    sel, saz, mel, maz, mfr = SUNMOON['5L']
    sky_night('1969-07-03T20:18', 'sky_5l', stars=arg('--stars', default=1.0), glow=(0.0016, 0.0030, 0.0080))
    moon(mel, maz, arg('--moonE', default=0.05) * mfr); sc.view_settings.exposure = arg('--ev', default=0.0)
    pad = load_site('night', PAD_P, night=True)                          # 110P, floodlamps lit; 110L 500 m west
    for j, lo in enumerate(pad['floods']):                              # sodium + mercury-vapour banks [colour E]
        lo.data.energy = arg('--floodE', default=2.5e6); lo.data.color = (1.0, 0.62, 0.30) if j in (1, 2) else (0.80, 0.90, 1.0)
        lo.data.spot_size = math.radians(26); lo.data.spot_blend = 0.4
        lo.rotation_quaternion = (PAD_P + Vector((0, 0, arg('--faim', default=62.0))) - lo.location).to_track_quat('-Z', 'Y')   # up the body from below
    MAT['lampE'].inputs['Strength'].default_value = 300.0; MAT['windowE'].inputs['Strength'].default_value = 4.0
    build_ground('summer'); HZ = haze(arg('--haze', default=9.0e-5), H=arg('--hzH', default=90.0), col=(0.90, 0.90, 0.92))   # damp night air near the ground: the flood beams show
    R = Rocket(near=True, egain=arg('--eg', default=60.0), elen=16.0)
    T_IGN, T_BOOM, T_REL, TS = 331.0, 333.5, 333.75, 1.5
    def tau(T): return max(0.0, (T - T_REL) * TS)
    def alt(tu):                                                     # climb at 5 m/s^2, engines failing -> -5.9, apex ~195 m at tau 12, then falls
        if tu < 6.5: return 2.5 * tu * tu
        if tu < 12.0: x = tu - 6.5; return 105.6 + 32.5 * x - 2.95 * x * x
        return 195.0 - 4.25 * (tu - 12.0) ** 2
    OFF = [(0.0, (8,)), (0.15, (20,)), (1.5, (7, 19)), (3.0, (9, 21)), (6.5, (24, 27, 6, 18)), (7.5, (10, 22, 5, 17)), (8.5, (11, 23, 25, 28, 4, 16)),
           (9.5, (3, 15, 12, 0, 26, 29)), (10.5, (2, 14, 13, 1))]                                   # engines 3, 12 (dimmed), 15 keep burning: it cannot hold itself up
    KEEP = {3: 0.8, 15: 0.8, 12: 0.5}
    def levels(T):
        if T < T_IGN: return [0.0] * 30
        k = ramp(T, T_IGN, T_IGN + 1.6) * 0.6 + 0.4 * ramp(T, T_IGN + 1.2, T_IGN + 2.2)
        l = [k] * 30
        if T >= T_BOOM:
            tu = (T - T_BOOM) * TS
            for t_, idx in OFF:
                for i in idx: l[i] = l[i] * (1 - clamp((tu - t_) / 0.4))
            if tu > 12.0:
                for i, v in KEEP.items(): l[i] = min(l[i], v)
        return l
    def frac(T): return sum(levels(T)) / 30.0
    def h_of(T): return alt(tau(T))
    def tilt(T): tu = tau(T); return math.radians(0.5 * max(0.0, tu - 8.0) ** 2)
    PL = Plume(R.rig, 7.6, 100.0, 0.09, arg('--pg', default=24.0), soot=arg('--soot', default=0.0), flow=90.0, outer=0.12, core_len=0.16)
    FLL = point('FlameLight', (0, 0, -12), 0.0, size=6.0, parent=R.rig); PIT = point('PitFire', (0, 0, -14), 0.0, size=9.0)
    GC = ground_cloud(PAD_P, T_IGN, T_REL, h_of, (0.78, 0.78, 0.80), dens=2.0, wind=Vector((2.0, -1.0, 0)), glow=arg('--gglow', default=0.8))
    ROLL0 = math.radians(-90.0 + 120.0)                               # engine 8 (local -120 deg) faces the close camera (bearing 180)
    # the burst: flash, fire ball under the skirt, burning fragments
    def e8(): return R.world((*n1.engine_xy(8), -0.8))
    BOOM = lobes_vol('Burst', (-12, -12, -12), (12, 12, 12), [lambda T: (0, 0, 0, 0.001 + (2.0 + 8.0 * ramp(T, T_BOOM, T_BOOM + 0.5)) * (T_BOOM <= T < T_BOOM + 2.5), 0.001 + (2.0 + 6.0 * ramp(T, T_BOOM, T_BOOM + 0.5)) * (T >= T_BOOM))],
                     lambda T: 1.0 * (1 - ramp(T, T_BOOM + 0.6, T_BOOM + 2.2)), col=(0.1, 0.09, 0.08), noise=0.5, turb=1.0,
                     emit=lambda T: 400.0 * (1 - ramp(T, T_BOOM + 0.05, T_BOOM + 1.2)) if T >= T_BOOM else 0.0, temp_fn=lambda T: 2400.0 - 900.0 * ramp(T, T_BOOM, T_BOOM + 1.2), sharp=2.0)
    BL = point('BurstLight', (0, 0, 0), 0.0, (1.0, 0.7, 0.4), 2.0)
    SP = Sparks('E8Spark', 70, 8, strength=80.0, width=0.06, dark=0.35)
    def set_time(T):
        if T >= 344.8: return True
        tu = tau(T); h = alt(tu); lv = levels(T); k = frac(T)
        tl = tilt(T); R.place(PAD_P + Vector((0, 0, VEH_Z + h)) + hdir(300) * (0.15 * max(0.0, tu - 9.0) ** 2), tl, roll=ROLL0, az=300.0)
        R.set_engines(lv, plume_gain=1.0, T=T)
        PL.set(k, T, 0.35 + 0.65 * math.sqrt(k), 0.55 + 0.45 * math.sqrt(k))
        FLL.data.energy = arg('--fll', default=3.0e6) * k; PIT.data.energy = 4.0e6 * k * max(0.0, 1 - h / 60.0)
        BOOM.hide_render = not (T_BOOM <= T < T_BOOM + 2.6); GC.hide_render = T < T_IGN
        p8 = e8(); BOOM.location = p8; BL.location = p8 + Vector((0, 0, -1.0))
        BL.data.energy = 6.0e7 * math.exp(-(T - T_BOOM) / 0.25) if T >= T_BOOM else 0.0
        out_ = (p8 - R.rig.location); out_.z = 0; out_.normalize()
        SP.set(T, T_BOOM, p8, Vector(), speed=45.0, tau=0.9, life=3.0, bias=out_ * 1.2)
        HZ.hide_render = False
        sc.view_settings.use_white_balance = False
        for j, lo in enumerate(pad['floods']): lo.data.color = (1.0, 0.62, 0.30) if j in (1, 2) else (0.80, 0.90, 1.0)
        if T < 332.0:
            u = ramp(T, 325.8, 332.0); p = on_ground(PAD_P + hdir(205) * (900 - 60 * u), 4.0); aim(p, (0, 0, 72), 70.0); sc.view_settings.exposure = arg('--ev', default=0.0)
        elif T < 334.8:
            p = on_ground(PAD_P + hdir(180) * 235, 28.0); aim(p, (0, 0, 14.0 + 0.6 * h), 60.0); sc.view_settings.exposure = arg('--evb', default=-2.4)
            HZ.hide_render = True                                         # close: clear blue-black night, the only warm light is the fire
            sc.view_settings.use_white_balance = True; sc.view_settings.white_balance_temperature = arg('--wbt', default=5000.0)   # camera balanced for the floods
            for j, lo in enumerate(pad['floods']): lo.data.color = (1.0, 0.62, 0.30) if j == 1 else (0.74, 0.86, 1.0)
        else:
            p = on_ground(PAD_P + hdir(207) * 1150, 4.0); aim(p, (0, 0, 150.0), arg('--lens', default=70.0)); sc.view_settings.exposure = arg('--evc', default=0.4)
        return False
    SET = set_time

# =====================================================================================================================
# GLOW / PAD71: one camera 8 km SSW of pad 110P, 120 mm. GLOW: the 5L explosion at night; PAD71: the same view, summer
# evening 1971, N1 6L on the other pad (110L, 500 m west [S]); 110P still wrecked, one lightning mast gone [S].
# =====================================================================================================================
CAM_G = on_ground(PAD_P + hdir(200) * 10000.0, 3.0)
AIM_G = Vector((-300.0, 0.0, 470.0)); LENS_G = 135.0                 # 110P sits right of centre: the left third stays calm for the card
def cloud_deck(z0, z1, cover, dens, lo=(-11000, -3000), hi=(24000, 60000), col=(0.9, 0.9, 0.92), scale=0.00045):
    """a broken stratocumulus deck (noise thresholded, thick in the middle of the layer)."""
    o = vol_box('CloudDeck', (lo[0], lo[1], z0), (hi[0], hi[1], z1)); m, nt = node_mat('CloudDeckM'); o.data.materials.append(m); m.cycles.volume_step_rate = arg('--cdstep', default=10.0)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.0, 1.0, 2.5); nt.links.new(tc.outputs['Object'], mp.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 7; nz.inputs['Roughness'].default_value = 0.6
    nt.links.new(mp.outputs[0], nz.inputs['Vector'])
    zc = (z0 + z1) / 2; hz = (z1 - z0) / 2
    prof = M(nt, 'MAXIMUM', 0.0, M(nt, 'SUBTRACT', 1.0, M(nt, 'ABSOLUTE', M(nt, 'DIVIDE', M(nt, 'SUBTRACT', sp.outputs['Z'], zc), hz))))
    d = M(nt, 'MULTIPLY', M(nt, 'MAXIMUM', 0.0, M(nt, 'SUBTRACT', M(nt, 'ADD', nz.outputs['Fac'], M(nt, 'MULTIPLY', prof, 0.25)), 1.0 - cover)), dens * 6.0)
    pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (*col, 1); pv.inputs['Anisotropy'].default_value = 0.5
    nt.links.new(M(nt, 'MULTIPLY', d, prof), pv.inputs['Density'])
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs[0], out.inputs['Volume']); return o

if SHOT == 'GLOW':
    sel, saz, mel, maz, mfr = SUNMOON['5L']
    sky_night('1969-07-03T20:18', 'sky_5l', stars=arg('--stars', default=6.0), glow=(0.0010, 0.0014, 0.0026))
    moon(mel, maz, arg('--moonE', default=0.035) * mfr); sc.view_settings.exposure = arg('--ev', default=0.0)
    pP = load_site('night', PAD_P, night=True); pL = {'floods': pP['floods_all'][4:]}; pP['floods'] = pP['floods_all'][:4]
    for lo in pP['floods'] + pL['floods']: lo.data.energy = 1.4e5
    build_ground('summer'); haze(arg('--haze', default=2.5e-6), H=700, col=(0.92, 0.90, 0.88))
    cloud_deck(900.0, 1500.0, arg('--cdcov', default=0.30), arg('--cdens', default=0.12))
    TB = 345.62                                                      # the impact flash (the rocket hit the pad at T+23 s)
    def tb(T): return max(0.0, T - TB)
    # ~2,300 t of kerosene/LOX [S mass] burning on and around the pad, seen from 10 km: a broad, low, turbulent fire with flame
    # tongues, under a huge mass of black-brown smoke that boils up (~20 m/s) and leans downwind; the smoke is lit from below.
    WIND = hdir(110.0) * 11.0                                         # drifts screen-right [E]
    def Rb(T): t = tb(T); return 0.001 if T < TB else 90.0 + 230.0 * (1 - math.exp(-t / 0.9)) + 6.0 * t
    rnd_ = random.Random(55)
    fire = [lambda T: (0, 0, 10.0, Rb(T) * 0.6, 20.0 + 25.0 * (1 - math.exp(-tb(T) / 0.6)))]
    for k in range(7):                                               # burning pools / lumps across the apron
        a, rr, ph = rnd_.uniform(0, 6.28), rnd_.uniform(0.3, 0.8), rnd_.uniform(0, 6.28)
        fire.append(lambda T, a=a, rr=rr, ph=ph: (Rb(T) * rr * math.cos(a), Rb(T) * rr * math.sin(a), 25.0, Rb(T) * 0.38, 45.0 + 15.0 * math.sin(T * 2.3 + ph)))
    for k in range(9):                                               # flame tongues licking up, each on a ~1.5 s cycle
        a, rr, ph, hh = rnd_.uniform(0, 6.28), rnd_.uniform(0.0, 0.75), rnd_.uniform(0, 1), rnd_.uniform(0.7, 1.3)
        def tongue(T, a=a, rr=rr, ph=ph, hh=hh):
            if T < TB + 0.3: return (0, 0, 0, 0.001, 0.001)
            u = (T * 0.65 + ph) % 1.0; g = ramp(T, TB + 0.3, TB + 1.5)
            return (Rb(T) * rr * math.cos(a) + WIND.x * u * 3, Rb(T) * rr * math.sin(a) + WIND.y * u * 3, 60.0 + 150.0 * u * hh * g,
                    (55.0 - 25.0 * u) * g + 0.001, (55.0 + 35.0 * u) * hh * g + 0.001)
        fire.append(tongue)
    FIRE = lobes_vol('Fire', (-650, -650, -5), (650, 650, 420), fire, lambda T: arg('--fid', default=0.02) if T >= TB else 0.0,
                     col=(0.05, 0.04, 0.03), noise=0.02, turb=arg('--fturb', default=3.0), aniso=0.1, sharp=arg('--fsharp', default=1.3), step=arg('--fistep', default=2.0), detail=5, hot_pow=2.2,
                     emit=lambda T: (arg('--fire', default=0.35) * (1 + 5.0 * math.exp(-tb(T) / 0.4))) if T >= TB else 0.0,
                     ecol=((1.0, 0.20, 0.02), (1.0, 0.50, 0.07)), warp=(1 / 60.0, 40.0), flow=lambda T: (0.0, 0.0, -30.0 * T))
    smoke = []
    def Hs(T): t = tb(T); return 0.0 if T < TB + 0.3 else 75.0 * (t - 0.3) ** 0.85
    for k in range(14):                                              # billows boiling up the column, older ones higher and further downwind
        a, rr, ph, sz = rnd_.uniform(0, 6.28), rnd_.uniform(0.0, 0.9), k / 14.0, rnd_.uniform(0.55, 1.35)
        def billow(T, a=a, rr=rr, ph=ph, sz=sz):
            H = Hs(T)
            if H < 5: return (0, 0, 0, 0.001, 0.001)
            z = 90.0 + H * (0.15 + 0.85 * ph); f = z / max(H + 90.0, 1.0); R_ = (0.40 * Rb(T) + 0.30 * z) * sz * (0.7 + 0.3 * f)
            return (WIND.x * tb(T) * f * 4.0 + Rb(T) * rr * math.cos(a) * (1 - f), WIND.y * tb(T) * f * 4.0 + Rb(T) * rr * math.sin(a) * (1 - f), z, R_, R_ * 0.75)
        smoke.append(billow)
    SMK = lobes_vol('Smoke', (-1000, -800, 40), (1100, 800, 1400), smoke, lambda T: arg('--smd', default=0.35) * ramp(T, TB + 0.5, TB + 2.5),
                    col=(0.03, 0.022, 0.016), noise=0.012, turb=1.3, aniso=0.3, sharp=4.0, step=arg('--smstep', default=3.0), detail=5,
                    warp=(1 / 110.0, 120.0), flow=lambda T: (-WIND.x * T, -WIND.y * T, -16.0 * T), floor=55.0,
                    glow=(lambda T: arg('--sglow', default=0.10) * ramp(T, TB, TB + 1.0), 150.0, (1.0, 0.40, 0.08), lambda T: (0.0, 0.0, 30.0)))
    FBL = point('FireballLight', (0, 0, 100), 0.0, (1.0, 0.55, 0.2), 150.0)
    FL0 = point('Flash', (0, 0, 60), 0.0, (1.0, 0.78, 0.50), 60.0)
    def set_time(T):
        t = tb(T); FIRE.hide_render = SMK.hide_render = T < TB
        SMK.hide_render = T < TB + 0.5
        FBL.location = (0, 0, 80.0); FBL.data.energy = (arg('--fbl', default=2.5e6) * (1 + 3.0 * math.exp(-t / 0.5))) if T >= TB else 0.0
        FL0.data.energy = arg('--flash', default=4.0e8) * math.exp(-t / 0.12) if T >= TB else 0.0
        pw = 0.0 if T >= TB + 0.4 else 1.0                              # the whole site lost power [S]
        for lo in pP['floods'] + pL['floods']: lo.data.energy = 1.4e5 * pw
        MAT['lampE'].inputs['Strength'].default_value = 400.0 * pw; MAT['windowE'].inputs['Strength'].default_value = 6.0 * pw
        aim(CAM_G, AIM_G, LENS_G)
    SET = set_time

if SHOT == 'PAD71':
    sel, saz, *_ = SUNMOON['PAD71']
    sel = arg('--psel', default=3.5); saz = 300.0                     # ~35 min later than the table time: golden hour [E]
    w_, wn_, bg_, so_ = sky_day(sel, saz, sunE=arg('--sunE', default=9.0), aerosol=1.0); so_.data.color = (1.0, 0.70, 0.44); sc.view_settings.exposure = arg('--ev', default=-1.6)
    # from 2 km west of 110L, the low Sun (az 295) behind the camera: 6L lit warm on its pad, wrecked 110P 500 m behind it
    PCB = arg('--pcb', default=247.8)                                 # camera bearing from 110L: own tower beside the N1, wrecked 110P (leaning scorched tower, fallen mast) right of frame
    load_site('110L', PAD_L)                                          # 110L in launch config + the wrecked 110P 500 m east (fallen, twisted mast)
    build_ground('summer'); haze(arg('--haze', default=1.0e-5), H=700, col=(0.95, 0.9, 0.82))
    cloud_deck(2600.0, 3000.0, 0.16, 0.006, col=(0.95, 0.92, 0.88))
    R = Rocket(near=False, lit=False); R.place(PAD_L + Vector((0, 0, VEH_Z)), 0.0, roll=math.radians(5.0))
    CAM_P = on_ground(PAD_L + hdir(PCB) * 2000.0, 2.2)
    if int(arg('--grass', default=1)): grass_field(CAM_P, PCB - 180.0, int(arg('--ngrass', default=9000)), r0=4.0, r1=260.0, spread=0.35, hmin=0.15, hmax=0.5, seed=21)
    def set_time(T):
        u = ramp(T, 356.6, 363.0); aim(CAM_P + hdir(PCB - 180.0) * 12.0 * u, PAD_L + Vector((0, 0, 50.0)), arg('--lens', default=165.0))
    SET = set_time

# =====================================================================================================================
# ROLL: 6L, 26/27 Jun 1971, from 110L at night (Sun -6.5 az 46: the last twilight in the north-east). Tracking telescope 4 km
# off the track. Flight time T+8 (363.0) -> T+50.1 (372.5) at 4.4x, then 1:1; roll rate grows to ~60 deg/s [6L: roll from lift-off,
# loss of control; break-up at the B/V joint at T+50.1 S]. The first stage keeps burning after the upper stack tears off.
# =====================================================================================================================
def stage_up(R):
    """re-parent Blocks V + L3 (split build) under one Empty so the upper stack can tear away."""
    up = bpy.data.objects.new('Upper', None); sc.collection.objects.link(up); up.parent = R.root; up.rotation_mode = 'QUATERNION'
    up.location = (0, 0, n1.Z_B)
    for nm in ('N1_Stage_V', 'N1_Stage_L3'):
        e = next(o for o in R.root.children if o.name.startswith(nm)); e.parent = up; e.location = (0, 0, -n1.Z_B)
    return up

if SHOT == 'ROLL':
    sel, saz, *_ = SUNMOON['6L']
    def twi(wn):
        sk = wn.nodes.new('ShaderNodeTexSky'); sk.sky_type = 'MULTIPLE_SCATTERING'; sk.sun_disc = False
        sk.sun_elevation = math.radians(sel); sk.sun_rotation = math.radians(saz); sk.sun_intensity = 0.6
        mm = wn.nodes.new('ShaderNodeMix'); mm.data_type = 'RGBA'; mm.blend_type = 'MULTIPLY'; mm.inputs['Factor'].default_value = 1
        wn.links.new(sk.outputs[0], mm.inputs['A']); mm.inputs['B'].default_value = (arg('--twi', default=1.6),) * 3 + (1,); return mm.outputs['Result']
    sky_night('1971-06-26T23:15', 'sky_6l', stars=arg('--stars', default=1.2), extra=twi); sc.view_settings.exposure = arg('--ev', default=-1.0)
    R = Rocket(near=False, split=True); UP = stage_up(R)
    fly = make_flight(tw0=1.5)
    T_BU = 372.5; KT = 42.1 / 9.5
    def tau(T): return 8.0 + (T - 363.0) * KT if T < T_BU else 50.1 + (T - T_BU)
    def roll(tu):
        tu = min(tu, 50.1); return math.radians(0.0125 * max(0.0, tu - 10.0) ** 3)
    def spread(T): h = fly(tau(T))[1]; return 0.07 + 0.12 * clamp(h / 12000.0)
    PL = Plume(R.rig, 7.8, 130.0, 0.10, arg('--pg', default=9.0), soot=0.0, flow=160.0, core_len=0.16)
    FLL = point('FlameLight', (0, 0, -20), arg('--fll', default=3.0e7), size=12.0, parent=R.rig)
    TRIG = bpy.data.objects.new('TrailRig', None); sc.collection.objects.link(TRIG); TRIG.rotation_mode = 'QUATERNION'
    TRAIL = lobes_vol('Trail', (-70, -70, -1500), (70, 70, -60), [lambda T: (0, 0, -780, 30.0, 720.0)], lambda T: 0.02, col=(0.8, 0.8, 0.8), noise=0.012, turb=1.4,
                      parent=TRIG, flow=lambda T: (0, 0, -(fly(tau(T))[0] + fly(tau(T))[1])), sharp=2.0)
    BU = lobes_vol('BreakUp', (-200, -200, -200), (200, 200, 200), [lambda T: (0, 0, 0, 0.001 + (arg('--bur', default=75.0) * (1 - math.exp(-max(0, T - T_BU) / 0.35))) * (T >= T_BU), 0.001 + arg('--bur', default=75.0) * 0.8 * (1 - math.exp(-max(0, T - T_BU) / 0.35)) * (T >= T_BU))],
                   lambda T: arg('--bud', default=0.08) if T >= T_BU else 0.0, col=(0.05, 0.045, 0.04), noise=0.03, turb=1.6,
                   emit=lambda T: arg('--bue', default=7.0) * (math.exp(-max(0, T - T_BU) / 0.6) + 0.25 * math.exp(-max(0, T - T_BU) / 2.5)) if T >= T_BU else 0.0,
                   ecol=((0.9, 0.14, 0.01), (1.0, 0.42, 0.05)), hot_pow=3.0, sharp=1.6, warp=(1 / 40.0, 25.0))
    BUL = point('BreakUpLight', (0, 0, 0), 0.0, (1.0, 0.6, 0.3), 20.0)
    SP = Sparks('BUSpark', 160, 50, strength=arg('--sps', default=90.0), width=0.5, dark=0.35, streak=1 / 8.0)   # burning bits: long streaks
    DB = Sparks('BUChunk', 30, 51, strength=1.0, width=2.2, dark=1.0, streak=1 / 60.0)                          # tank skin / engine chunks
    FLX = point('BUFlash', (0, 0, 0), 0.0, (1.0, 0.85, 0.65), 30.0)
    UPL = [point('UpperFire', (sx * 9.0, 0, -4.0), 0.0, (1.0, 0.45, 0.12), 4.0, UP) for sx in (-1, 1)]   # torn joint burning: lights the upper stack
    CAM_R = on_ground(PAD_L + hdir(DR - 90) * 4000.0 + DRV * 1500.0, 2.0)
    BU_AT = {}
    def set_time(T):
        tu = tau(T); s_, h, th, v = fly(tu)
        pos = PAD_L + DRV * s_ + Vector((0, 0, VEH_Z + h)); R.place(pos, th, roll=roll(tu) + math.radians(5))
        TRIG.location = pos; TRIG.rotation_quaternion = Quaternion(Vector((0, 0, 1)).cross(DRV).normalized(), th)
        R.set_engines(lv_all(1.0)); hk = clamp(h / 12000.0)
        PL.set(1.0, T, 1.0 + 1.6 * hk, 1.0 + 1.2 * hk)
        a = max(0.0, T - T_BU); BU.hide_render = T < T_BU
        if 'p' not in BU_AT:                                              # where the joint is at break-up (fixed in the air afterwards)
            tb_ = 50.1; s0, h0, th0, _ = fly(tb_); q0 = Quaternion(Vector((0, 0, 1)).cross(DRV).normalized(), th0)
            BU_AT['p'] = PAD_L + DRV * s0 + Vector((0, 0, VEH_Z + h0)) + q0 @ Vector((0, 0, n1.Z_B)); BU_AT['v'] = (q0 @ Vector((0, 0, 1))) * v
        UP.location = (14.0 * a * a + 8.0 * a, 0.0, n1.Z_B - 0.5 * 26.0 * a * a); UP.rotation_quaternion = Quaternion((1, 0, 0), math.radians(60.0) * a * a)
        BU.location = BU_AT['p'] + BU_AT['v'] * a * 0.85; BUL.location = BU.location
        BUL.data.energy = (arg('--bul', default=2.5e7) * (math.exp(-a / 0.4) + 0.3 * math.exp(-a / 2.0))) if T >= T_BU else 0.0
        SP.set(T, T_BU, BU_AT['p'], BU_AT['v'] * 0.7, speed=170.0, tau=1.2, life=3.5); DB.set(T, T_BU, BU_AT['p'], BU_AT['v'] * 0.85, speed=45.0, tau=3.0, life=6.0)
        FLX.location = BU_AT['p'] + BU_AT['v'] * a * 0.85; FLX.data.energy = arg('--flx', default=1.0e8) * math.exp(-a / 0.15) if T >= T_BU else 0.0
        sc.view_settings.exposure = arg('--ev', default=-1.0) if T < T_BU else arg('--evbu', default=-1.8)
        for l_ in UPL: l_.data.energy = arg('--upl', default=6.0e6) * ramp(T, T_BU, T_BU + 0.2) * (0.8 + 0.2 * math.sin(T * 19.0 + l_.location.x))
        mid = R.world((0, 0, 40.0))
        if T >= T_BU: mid = mid.lerp(BU.location, 0.5 * ramp(T, T_BU, T_BU + 1.0))
        D = (mid - CAM_R).length; fh = arg('--fh', default=170.0) + arg('--fhz', default=200.0) * ramp(T, T_BU - 0.2, T_BU + 1.4)
        aim(CAM_R, mid, tele(D, fh))
    SET = set_time

# =====================================================================================================================
# L7L: 7L, 23 Nov 1972 06:11 UTC from 110L, Sun el 21 az 160. Real time inside each set-up: tele T+88.9 (375.2), six inner engines
# off at T+94.6 (380.9) [S]; chase cam below the base from 383.8 (T+97.5), sky at the rocket's height; engine 4's pump fails at
# 392.5 and the tail burns [S: fire at T+107]; far tele 397.5; the stack blows apart at 398.0 (explosion from afar only).
# =====================================================================================================================
if SHOT == 'L7L':
    sel, saz, *_ = SUNMOON['7L']
    w_, wn_, bg_, so_ = sky_day(sel, saz, sunE=4.6, aerosol=arg('--aer', default=1.0)); SKY = next(n for n in wn_.nodes if n.type == 'TEX_SKY')
    sc.view_settings.exposure = arg('--ev', default=-2.6)
    PLUME_STRETCH = arg('--pst', default=0.35); PLUME_STYLE = 'smooth'    # smooth, BASE-like flow structure (no shards)
    build_ground('light_snow')
    R = Rocket(near=True, split=True, egain=arg('--eg', default=14.0), elen=30.0); UP = stage_up(R)
    fly = make_flight(tw0=1.5, inner_off=94.6)
    T_IN, T_E4, T_X = 380.9, 392.5, 398.0
    def tau(T):
        if T < 383.8: return 94.6 + (T - T_IN)
        if T < 397.5: return 97.5 + (T - 383.8)
        return 111.2 + (T - 397.5)
    def levels(T):
        l = [1.0] * 30
        for i in range(24, 30): l[i] = 1.0 - ramp(T, T_IN, T_IN + 0.25)
        for i in (4, 16): l[i] = l[i] * (1.0 - ramp(T, T_E4 + (0.0 if i == 4 else 0.12), T_E4 + (0.15 if i == 4 else 0.4)))
        return l
    PL = Plume(R.rig, 8.5, 240.0, 0.30, arg('--pg', default=40.0), flow=300.0, core_len=0.12, outer=0.12)
    FLL = point('FlameLight', (0, 0, -15), 2.0e6, size=10.0, parent=R.rig)
    # fire at the tail, from engine 4 spreading round the skirt (rocket frame)
    a4 = math.atan2(n1.engine_xy(4)[1], n1.engine_xy(4)[0])
    def tail_lobe(k):
        def f(T):
            g = T - T_E4 - 0.45 * k
            if g <= 0 or T >= T_X: return (0, 0, 0, 0.001, 0.001)
            a = a4 + (k // 2 + 1) * math.radians(18) * (1 if k % 2 else -1) * (k > 0); r = 7.6 + 0.8 * math.sin(k)
            R_ = min(3.8, 1.0 + 1.6 * g) * (0.85 + 0.15 * math.sin(T * 19 + k)); return (r * math.cos(a), r * math.sin(a), 0.5 + 1.5 * (k % 3), R_, R_ * 2.0)
        return f
    def tongue(k):                                                      # flame tongues licking back from the skirt round engine 4
        def f(T):
            g = T - T_E4 - 0.3 * k
            if g <= 0 or T >= T_X: return (0, 0, 0, 0.001, 0.001)
            sp_ = math.radians(10 + 40 * min(1.0, g / 4.0)); a = a4 + sp_ * ((k % 5) - 2) / 2.0; gr = min(1.0, g / 1.5)
            return (8.4 * math.cos(a), 8.4 * math.sin(a), -2.0 - 5.0 * gr - 2.0 * (k % 2), 1.6 + 1.4 * gr, (3.0 + 6.0 * gr) * (0.85 + 0.15 * math.sin(T * 13 + k)))
        return f
    TF = lobes_vol('TailFire', (-20, -20, -30), (20, 20, 8), [tongue(k) for k in range(10)], lambda T: 1.2, col=(0.03, 0.028, 0.026), noise=0.35, turb=0.9,
                   emit=lambda T: 60.0 if T >= T_E4 else 0.0, temp_fn=lambda T: 1450.0, parent=R.rig, flow=lambda T: (0, 0, 45.0 * T), sharp=4.0, hot_pow=3.0,
                   warp=(1 / 3.0, 3.0), step=arg('--tfstep', default=1.0))
    def smoke(k):                                                       # black smoke streaming back along the plume's edge
        def f(T):
            g = T - T_E4 - 0.6 - 0.25 * k
            if g <= 0 or T >= T_X: return (0, 0, 0, 0.001, 0.001)
            gr = min(1.0, g / 3.0); a = a4 + math.radians(25) * ((k % 4) - 1.5) / 1.5 * gr; z = -8.0 - 9.0 * k * gr
            r = 9.0 + 0.25 * abs(z); return (r * math.cos(a), r * math.sin(a), z, (2.5 + 0.12 * abs(z)) * (0.4 + 0.6 * gr), 6.0 + 2.0 * gr)
        return f
    TS = lobes_vol('TailSmoke', (-40, -40, -90), (40, 40, 0), [smoke(k) for k in range(8)], lambda T: 0.9, col=(0.025, 0.023, 0.022), noise=0.12, turb=1.0,
                   parent=R.rig, flow=lambda T: (0, 0, 70.0 * T), sharp=3.0, warp=(1 / 6.0, 5.0), step=arg('--tfstep', default=1.0))
    TFL = point('TailFireLight', (7.0 * math.cos(a4), 7.0 * math.sin(a4), 2.0), 0.0, (1.0, 0.5, 0.2), 3.0, R.rig)
    SPE = Sparks('E4Spark', 50, 4, strength=90.0, width=0.06, dark=0.3)
    # the explosion, far: a fireball expanding fast in thin air, burning fragments on ballistic arcs
    XA = {}
    XB = lobes_vol('Blast', (-400, -400, -400), (400, 400, 400), [lambda T: (0, 0, 0, 0.001 + 260.0 * (1 - math.exp(-max(0, T - T_X) / 0.5)) * (T >= T_X), 0.001 + 220.0 * (1 - math.exp(-max(0, T - T_X) / 0.5)) * (T >= T_X))],
                   lambda T: 0.03 if T >= T_X else 0.0, col=(0.42, 0.40, 0.38), noise=0.008, turb=1.7,
                   emit=lambda T: (40.0 * math.exp(-max(0, T - T_X) / 0.3) + 3.0 * math.exp(-max(0, T - T_X) / 1.5)) if T >= T_X else 0.0,
                   temp_fn=lambda T: 1250.0 + 1300.0 * math.exp(-max(0, T - T_X) / 0.5), sharp=1.8, hot_pow=3.0)
    XL = point('BlastLight', (0, 0, 0), 0.0, (1.0, 0.65, 0.35), 50.0)
    SPX = Sparks('XSpark', 160, 107, strength=400.0, width=2.0, dark=0.35)
    CAM_7 = on_ground(PAD_L + hdir(DR + 90) * 14000.0 + DRV * 15000.0, 2.0)
    # tele set-up: further off to the side so the rocket is ~25 deg up -> brighter sky with its gradient toward the horizon
    _s7, _h7, _t7, _v7 = fly(tau(378.0)); _r7 = PAD_L + DRV * _s7 + Vector((0, 0, _h7))
    CAM_T = on_ground(_r7 + hdir(DR + 90) * (_h7 / math.tan(math.radians(arg('--tel', default=24.0)))), 2.0)
    TRIG = bpy.data.objects.new('TrailRig', None); sc.collection.objects.link(TRIG); TRIG.rotation_mode = 'QUATERNION'
    TRAIL = lobes_vol('Trail', (-90, -90, -3200), (90, 90, -40), [lambda T: (0, 0, -1650, 34.0, 1600.0), lambda T: (0, 0, -260, 22.0, 220.0)],
                      lambda T: arg('--trd', default=0.05), col=(0.95, 0.95, 0.96), noise=0.01, turb=1.3, aniso=0.6, parent=TRIG,
                      flow=lambda T: (0, 0, -(fly(tau(T))[0] + fly(tau(T))[1])), sharp=2.0, step=2.0)
    def set_time(T):
        tu = tau(T); s_, h, th, v = fly(tu)
        pos = PAD_L + DRV * s_ + Vector((0, 0, VEH_Z + h))
        sh = 0.0
        if 383.8 <= T < 397.5:                                            # water-hammer shudder: faint, high frequency
            sh = 0.05 * ramp(T, 384.2, 385.0) * (1 - 0.6 * ramp(T, 389.5, 391.0)) + 0.04 * ramp(T, T_E4, T_E4 + 1.0)
        jit = Vector((math.sin(T * 61.0), math.sin(T * 47.0 + 1.0), 0)) * sh
        R.place(pos + jit, th, roll=math.radians(5.0))
        R.set_engines(levels(T) if T < T_X else [0.0] * 30, plume_gain=1.0, light_gain=1.0, T=T)
        chase = 383.8 <= T < 397.5; kk = 0.0 if T >= T_X + 0.05 else (0.9 - 0.1 * ramp(T, T_IN, T_IN + 0.3))
        PL.set(kk * (arg('--chk', default=0.45) if chase else 1.0), T, 0.7 if chase else 1.0, 1.0)   # one merged smooth plume (no per-engine shards)
        TS.hide_render = T < T_E4 + 0.6 or T >= T_X
        FLL.data.energy = (2.0e6 if chase else arg('--fll7', default=6.0e5)) if T < T_X else 0.0
        TFL.data.energy = 6.0e5 * ramp(T, T_E4, T_E4 + 1.5) * (0.8 + 0.2 * math.sin(T * 23.0)) if T < T_X else 0.0
        SPE.set(T, T_E4, R.world((*n1.engine_xy(4), 1.0)), Vector(), speed=25.0, tau=0.7, life=2.5)
        if 'p' not in XA:
            s0, h0, th0, v0 = fly(111.2 + (T_X - 397.5)); q0 = Quaternion(Vector((0, 0, 1)).cross(DRV).normalized(), th0)
            XA['p'] = PAD_L + DRV * s0 + Vector((0, 0, VEH_Z + h0)) + q0 @ Vector((0, 0, 30.0)); XA['v'] = (q0 @ Vector((0, 0, 1))) * v0
        a = max(0.0, T - T_X); XB.hide_render = T < T_X; TF.hide_render = T < T_E4 or T >= T_X
        XB.location = XA['p'] + XA['v'] * a * 0.6; XL.location = XB.location
        XL.data.energy = (6.0e8 * math.exp(-a / 0.35) + 2.0e7 * math.exp(-a / 1.5)) if T >= T_X else 0.0
        SPX.set(T, T_X, XA['p'], XA['v'] * 0.6, speed=220.0, tau=1.6, life=2.4, g=G)
        R.root.hide_render = T >= T_X + 0.08
        for o in R.root.children_recursive: o.hide_render = T >= T_X + 0.08
        if R.ep is not None:                                              # after the loop above (it would re-show them)
            for i_, (c_, p_) in enumerate(R.ep.E):
                lv_ = levels(T)[i_] if T < T_X else 0.0; c_.hide_render = True; p_.hide_render = not (chase and int(arg('--emant', default=0)) and lv_ > 0.02)
        TRIG.location = pos; TRIG.rotation_quaternion = Quaternion(Vector((0, 0, 1)).cross(DRV).normalized(), th); TRAIL.hide_render = T >= 383.8
        if T < 383.8:
            tgt = R.world((0, 0, 0.0)); D = (tgt - CAM_T).length; aim(CAM_T, tgt, tele(D, arg('--tfh', default=380.0))); SKY.altitude = 0.0
        elif T < 397.5:                                                   # chase: rocket frame, below and beside the base, engine 4's side
            ca = a4 + math.radians(28.0); cl = Vector((34.0 * math.cos(ca), 34.0 * math.sin(ca), -30.0))
            cj = Vector((math.sin(T * 13.0), math.sin(T * 11.0 + 2), math.sin(T * 9.0)))* sh * 2.0
            cp = R.world(cl) + cj; tg = R.world((0, 0, 9.0)); aim(cp, tg, 26.0, roll=0.0); SKY.altitude = min(59000.0, h)
        else:
            tgt = XA['p'] + XA['v'] * max(0.0, T - T_X) * 0.3; D = (tgt - CAM_7).length; aim(CAM_7, tgt, tele(D, 1500.0)); SKY.altitude = 0.0
    SET = set_time

# =====================================================================================================================
# STEPPE: dusk 23 Nov 1972 (Sun 0.4 deg, az 239), 3.5 km down range of the two empty pads, looking into the afterglow; a high
# smoke trail, sheared by the winds aloft, drifting far off. Very slow push-in.
# =====================================================================================================================
if SHOT == 'STEPPE':
    sel, saz, *_ = SUNMOON['STEPPE']
    w_, wn_, bg_, so_ = sky_day(sel, saz, sunE=arg('--sunE', default=1.6), aerosol=1.4); so_.data.color = (1.0, 0.55, 0.28)
    sc.view_settings.exposure = arg('--ev', default=-2.0)
    load_site('110L', PAD_L, season='light_snow')
    MAT['windowE'].inputs['Strength'].default_value = 4.0
    build_ground('light_snow'); haze(arg('--haze', default=6e-5), H=600, col=(0.95, 0.85, 0.78))
    MID = (PAD_P + PAD_L) * 0.5; CAM_S = on_ground(MID + hdir(DR) * 3500.0, 1.7); LOOK = DR + 180.0
    if int(arg('--grass', default=1)): grass_field(CAM_S, LOOK, int(arg('--ngrass', default=9000)), r0=2.0, r1=220.0, spread=0.45, hmin=0.15, hmax=0.5, seed=11)
    base = MID + hdir(saz - 9.0) * 14000.0; wind = Vector((7.0, 1.5, 0.0))
    tl = []
    for k in range(40):
        u = k / 39.0
        def f(T, u=u):
            z = 700.0 + 9000.0 * u; c = base + Vector((3800.0 * math.sin(3.4 * u + 0.4) * u, 2400.0 * math.sin(2.2 * u) * u, 0)) + wind * (T - 400.0) * (0.5 + u)
            R_ = 110.0 + 380.0 * u; return (c.x, c.y, z, R_, R_ * 1.1)
        tl.append(f)
    TR = lobes_vol('SmokeTrail', (base.x - 5000, base.y - 5000, 0), (base.x + 5000, base.y + 5000, 14000), tl, lambda T: 0.012, col=(0.97, 0.95, 0.94),
                   noise=0.0025, turb=1.0, aniso=0.55, sharp=2.5, step=arg('--trstep', default=1.0))
    def set_time(T):
        u = ramp(T, 400.2, 409.9); p = CAM_S + hdir(LOOK) * 30.0 * u
        aim(p, MID + Vector((0, 0, 300.0 + 15.0 * u)), 50.0 + 4.0 * u)
    SET = set_time

# =====================================================================================================================
if SET is None: raise SystemExit('unknown shot ' + SHOT)
import time
print('SETUP %.1f s' % (time.time() - T_START), flush=True)
for f in FRAMES:
    if os.path.exists(f['out']): continue
    T = f['T']; t0 = time.time(); os.makedirs(os.path.dirname(os.path.abspath(f['out'])), exist_ok=True)
    black = SET(T)
    for n, fn in TV: n.outputs[0].default_value = fn(T)
    for pre in (arg('--hide', default='', cast=str) or '').split(','):
        if pre:
            for o in sc.objects:
                if o.name.startswith(pre): o.hide_render = True
    if black: black_png(os.path.abspath(f['out']), RES); print('BLACK', f['out'], flush=True); continue
    sc.render.filepath = os.path.abspath(f['out']); bpy.ops.render.render(write_still=True)
    print('WROTE', f['out'], 'T=%.3f' % T, '%.1f s' % (time.time() - t0), flush=True)
