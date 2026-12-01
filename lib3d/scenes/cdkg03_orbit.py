"""CDKG-03 orbital shots (Space Race ep. 3): Mercury, Voskhod 2, Gemini/Agena, Soyuz 1. Real-Earth plates under Cycles craft.

  F7     188.8-205.0  Friendship 7 over the Gulf/Florida, 20 Feb 1962 16:20 UTC (2nd orbit, when the segment-51 signal
                      came up), retro attitude: heat shield forward-up 34 deg, retropack strapped on. Real speed.
  F7RE   205.0-212.7  from Glenn's couch through the trapezoid window: shock-layer plasma and burning retropack pieces
                      streaming aft past the window, glow dies, drogue (210.55) then the main canopy (211.45) in a blue
                      sky. Time compressed ("tái dựng": ~5 min of the real descent in 7.7 s).
  V2EVA  265.0-274.5  Voskhod 2 with the Volga airlock deployed over the Black Sea, 18 Mar 1965 08:40 UTC [E place].
  GEM    356.8-381.0  "minh hoạ": two dots on one circular orbit seen from above the South Pole (no Vietnam in view).
                      Altitudes exaggerated (r0 = 1.35 R) and time compressed, but every position is a real two-body
                      Kepler propagation: prograde burn (362.3) -> higher ellipse, longer period, falls behind;
                      retrograde burn (375.35) -> inner orbit, shorter period, catches up. Thin orbit lines.
  GA     392.6-409.4  Gemini 8 + Agena, 16 Mar 1966, over the Pacific [E place/time]: contact 395.0, roll from 397.4
                      building to ~1 rev/s (motion blur), undock 403.5, Gemini's spin stopped 405.9-407.2 ("tái dựng").
  SOY    513.3-527.2  Soyuz 1 (7K-OK), 23 Apr 1967 ~03:00 UTC over Siberia [E]: right wing deployed, left wing stuck
                      folded, APAS replaced by a probe, slow drift then a tumble starting.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg03_orbit.py -- --shot F7 (--t T --out x.png | --frames f.json) [--res W H] [--spp N]

World: local East-North-Up metres at the orbit reference point (craft at the origin), plates in ECEF km (earthplate.py).
GEM works directly in ECEF km. Single Sun lamp; only other light = the env plate (earthshine) or the plasma/fragments."""
import bpy, bmesh, math, sys, os, json, random
from mathutils import Vector, Matrix, Quaternion, Euler
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE); ROOT = os.path.dirname(LIB)
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(LIB, 'earth')); sys.path.insert(0, os.path.join(LIB, 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='F7', cast=str)
SPAN = {'F7': (188.8, 205.0), 'F7RE': (205.0, 212.7), 'V2EVA': (265.0, 274.5), 'GEM': (356.8, 381.0), 'GA': (392.6, 409.4), 'SOY': (513.3, 527.2)}
T0, T1 = SPAN[SHOT]
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=T0), 'out': arg('--out', default='c3.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int)
CACHE = arg('--cache', default=os.path.join(HERE, 'cache', 'cdkg03_' + SHOT), cast=str)
GLB = os.path.join(ROOT, 'out', 'glb')
from r7_globe_path import R, MU, ecef
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def lerp(a, b, k): return a + (b - a) * k

# ---------------- Sun for any date (low-precision solar ephemeris, ~0.01 deg), ECEF unit vector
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

# ---------------- orbit reference point for the craft shots: great circle from (lat, lon) on azimuth AZ at circular speed
ORB = {   # lat, lon, azimuth (deg from N), altitude km, UTC at T0
    'F7':    (27.6, -84.6, 72.0, 165.0, (1962, 2, 20, 16, 20, 0)),     # Gulf of Mexico -> Florida, 2nd orbit (MA-6: 32.5 deg, 159 x 265 km)
    'F7RE':  (24.0, -72.0, 100.0, 60.0, (1962, 2, 20, 19, 40, 0)),
    'V2EVA': (42.0, 37.5, 35.0, 240.0, (1965, 3, 18, 8, 40, 0)),        # Black Sea, heading NE (64.8 deg, 167 x 475 km)
    'GA':    (20.0, 160.0, 68.7, 298.0, (1966, 3, 16, 23, 41, 0)),     # NW Pacific (Agena 298 km circular, 28.9 deg)
    'SOY':   (48.0, 85.0, 67.9, 210.0, (1967, 4, 23, 3, 0, 0)),        # Altai/Siberia (51.7 deg, 201 x 223 km)
    'GEM':   (-90.0, 0.0, 0.0, 0.0, (1965, 12, 15, 12, 0, 0)),         # southern summer: the polar view is sunlit
}
LAT0, LON0, AZ0, ALT0, UTC = ORB[SHOT]
J0 = jd(*UTC)
P0 = Vector(ecef(LAT0, LON0)); _e0 = Vector((0, 0, 1)).cross(P0).normalized() if abs(LAT0) < 89 else Vector((0, 1, 0)); _n0 = P0.cross(_e0)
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
sc.cycles.volume_bounces = 0; sc.cycles.volume_step_rate = 0.5; sc.cycles.volume_max_steps = 256; sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100; sc.render.fps = 24
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
sc.view_settings.exposure = arg('--ev', default={'F7': 0.3, 'F7RE': -0.6, 'V2EVA': 0.3, 'GEM': 0.0, 'GA': 0.3, 'SOY': 0.3}[SHOT])
sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sunE', default=5.5); sl.angle = math.radians(0.53)
so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so)
LENS = arg('--lens', default={'F7': 40.0, 'F7RE': 12.0, 'V2EVA': 35.0, 'GEM': 35.0, 'GA': 40.0, 'SOY': 35.0}[SHOT])
cd = bpy.data.cameras.new('Cam'); cd.lens = LENS; cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'; cd.clip_start = 0.02; cd.clip_end = 1e6
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
BLUR = []                                     # objects whose transforms are keyframed around each frame for motion blur

def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt
def Mth(nt, op, a, b=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: nt.links.new(v, n.inputs[k])
    return n.outputs[0]
TV = []
def tval(nt, fn): n = nt.nodes.new('ShaderNodeValue'); TV.append((n, fn)); return n.outputs[0]
def emis_mat(name, col, k, see_through=True):
    m, nt = node_mat(name)
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (*col, 1); e.inputs['Strength'].default_value = k
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    if see_through:
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); ad = nt.nodes.new('ShaderNodeAddShader')
        nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(e.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], out.inputs['Surface'])
    else: nt.links.new(e.outputs[0], out.inputs['Surface'])
    return m, e

def load_glb(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, name + '.glb'))
    new = [o for o in bpy.data.objects if o not in before]
    root = next(o for o in new if o.parent is None and o.type == 'EMPTY')
    for o in new:                                                    # the importer links into the active collection: keep
        if o.name not in sc.collection.objects and not any(o.name in c.objects for c in sc.collection.children_recursive): sc.collection.objects.link(o)
    return root, new
def find(objs, prefix):
    c = [o for o in objs if o.name == prefix] or [o for o in objs if o.name.startswith(prefix)]
    return c[0] if c else None
def hide_tree(o):
    for x in [o] + list(o.children_recursive): x.hide_render = True; x.hide_viewport = True

def tame_metal(objs, keys, mk=0.35, rmin=0.45, dark=1.0):
    """dark oxidised skins exported as near-mirror metal read silver against the bright Earth: scale metallic, floor roughness"""
    done = set()
    for o in objs:
        if o.type != 'MESH': continue
        for m in o.data.materials:
            if not m or m.name in done or not any(k in m.name.lower() for k in keys): continue
            done.add(m.name); nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if b is None: continue
            bc = b.inputs['Base Color']
            if dark != 1.0 and bc.is_linked:
                src = bc.links[0].from_socket; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
                ca = next(x for x in mx.inputs if x.name == 'A' and x.type == 'RGBA'); cb = next(x for x in mx.inputs if x.name == 'B' and x.type == 'RGBA')
                ro = next(x for x in mx.outputs if x.name == 'Result' and x.type == 'RGBA')
                mx.inputs['Factor'].default_value = 1.0; cb.default_value = (dark, dark, dark * 1.02, 1)
                nt.links.new(src, ca); nt.links.new(ro, bc); print('DARKEN', m.name, src.node.type, flush=True)
            elif dark != 1.0: bc.default_value = tuple(x * dark for x in bc.default_value[:3]) + (1,)
            for inp, op, k in (('Metallic', 'MULTIPLY', mk), ('Roughness', 'MAXIMUM', rmin)):
                i = b.inputs[inp]
                if i.is_linked:
                    src = i.links[0].from_socket; mth = nt.nodes.new('ShaderNodeMath'); mth.operation = op; mth.inputs[1].default_value = k
                    nt.links.new(src, mth.inputs[0]); nt.links.new(mth.outputs[0], i)
                else: i.default_value = i.default_value * k if op == 'MULTIPLY' else max(i.default_value, k)

# ================================================================ craft
piv = bpy.data.objects.new('Pivot', None); sc.collection.objects.link(piv); piv.rotation_mode = 'QUATERNION'
CRAFT = {}
if SHOT in ('F7', 'F7RE'):
    root, objs = load_glb('mercury'); CRAFT['merc'] = (root, objs)
    hide_tree(find(objs, 'pivot_escape_tower'))
    root.parent = piv; root.location = (0, 0, -1.0)                  # [E] centre of mass ~1 m above the shield
    tame_metal(objs, ('shingles', 'hatch cover', 'antenna canister'), arg('--mk', default=0.3), arg('--rmin', default=0.5), arg('--dark', default=0.45))
    if SHOT == 'F7RE':
        for o in objs:
            nm = o.name.lower()
            if any(k in nm for k in ('suit', 'helmet', 'visor', 'glove', 'boot', 'astronaut', 'glenn')): o.hide_render = True
        for o in objs:
            if o.name.startswith('Cut wall') or o.name.startswith('Cylinder inside'): o.hide_render = True     # cutaway-only faces
        # the GLB keeps the cone shell solid behind the pane: open the trapezoid (faces inside the window prism removed;
        # the titanium frame covers the ragged edge). Window plane: centre (0.675, 0, 1.45), normal (1, 0, 0.36).
        WN = Vector((1, 0, 0.36)).normalized(); WU = Vector((-0.36, 0, 1)).normalized(); WC = Vector((0.675, 0, 1.45))
        CORN = [(-0.27, -0.212), (-0.27, 0.212), (0.27, 0.113), (0.27, -0.113)]                 # (along WU, y) [E] clear opening
        P3 = [WC + WU * a_ + Vector((0, b_, 0)) for a_, b_ in CORN]
        def in_window(p):
            d = p - WC; sx = d.dot(WU); dn = d.dot(WN)
            hw = 0.212 + (0.113 - 0.212) * (sx + 0.27) / 0.54
            return abs(dn) < 0.25 and abs(sx) < 0.27 and abs(d.y) < hw
        for o in objs:
            if o.type != 'MESH' or not (o.name.startswith('Cabin wall') or o.name.startswith('Afterbody shingles') or o.name.startswith('Cut wall')): continue
            if o.data.users > 1: o.data = o.data.copy()
            Mi = (root.matrix_world.inverted() @ o.matrix_world)           # mesh -> GLB coordinates
            bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(Mi)
            for i in range(4):
                pa, pb = P3[i], P3[(i + 1) % 4]; nrm = (pb - pa).cross(WN).normalized()
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=pa, plane_no=nrm)
            kill = [f for f in bm.faces if in_window(f.calc_center_median())]
            bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.transform(Mi.inverted()); bm.to_mesh(o.data); bm.free()
            print('WINDOW CUT', o.name, len(kill), flush=True)
        for m in bpy.data.materials:
            if m.name.startswith('Window glass'):                       # exported opaque: make it a real pane
                b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
                for inp in ('Base Color', 'Metallic', 'Roughness'):
                    for l in list(b.inputs[inp].links): m.node_tree.links.remove(l)
                b.inputs['Base Color'].default_value = (0.92, 0.95, 0.93, 1); b.inputs['Metallic'].default_value = 0.0
                b.inputs['Roughness'].default_value = 0.03; b.inputs['Transmission Weight'].default_value = 1.0; b.inputs['IOR'].default_value = 1.5
        for o in objs:
            if o.name.startswith('Trapezoidal window'): o.visible_shadow = False         # light passes the pane (no caustics)
        for o in objs:
            if o.type == 'MESH' and any((m and ('suit' in m.name.lower() or 'helmet' in m.name.lower() or 'visor' in m.name.lower() or 'gloves' in m.name.lower() or 'boots' in m.name.lower())) for m in o.data.materials):
                o.hide_render = True
elif SHOT == 'V2EVA':
    root, objs = load_glb('voskhod2'); CRAFT['vsk'] = (root, objs)
    root.parent = piv; root.location = (0, 0, -2.9)
elif SHOT == 'GA':
    groot, gobjs = load_glb('gemini'); aroot, aobjs = load_glb('agena'); CRAFT['gem'] = (groot, gobjs); CRAFT['age'] = (aroot, aobjs)
    for nm in ('pivot_nose_fairing',):
        x = find(gobjs, nm)
        if x: hide_tree(x)                                              # nose fairing jettisoned before docking
    SPIN = bpy.data.objects.new('Spin', None); sc.collection.objects.link(SPIN); SPIN.parent = piv; SPIN.rotation_mode = 'QUATERNION'
    GPIV = bpy.data.objects.new('GemPiv', None); sc.collection.objects.link(GPIV); GPIV.rotation_mode = 'QUATERNION'
    APIV = bpy.data.objects.new('AgePiv', None); sc.collection.objects.link(APIV); APIV.rotation_mode = 'QUATERNION'
    GPIV.parent = SPIN; APIV.parent = SPIN
    aroot.parent = APIV; groot.parent = GPIV
    groot.rotation_mode = 'XYZ'; groot.rotation_euler = (math.pi, 0, 0)   # Gemini nose (+z) toward the Agena cone (+z top)
    BLUR += [SPIN, GPIV, APIV]
elif SHOT == 'SOY':
    root, objs = load_glb('soyuz7ktm'); CRAFT['soy'] = (root, objs)
    root.parent = piv; root.location = (0, 0, -3.4)
    apas = find(objs, 'APAS-75 (Soyuz side)')
    if apas: hide_tree(apas)
    tame_metal(objs, ('astp green',), 1.0, 0.0, dark=arg('--dark', default=0.62))   # 7K-OK blankets: duller grey-green than ASTP [E]
    for nm in ('Node_367', 'Node_368'):
        x = find(objs, nm)
        if x: hide_tree(x)
    # 7K-OK active ship: pin probe on a short frustum where the APAS was [E dimensions]
    pm = bpy.data.materials.new('ProbeMetal'); pm.use_nodes = True
    pb = next(n for n in pm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    pb.inputs['Base Color'].default_value = (0.55, 0.55, 0.53, 1); pb.inputs['Metallic'].default_value = 0.9; pb.inputs['Roughness'].default_value = 0.35
    dk = bpy.data.materials.new('ProbeDark'); dk.use_nodes = True
    db = next(n for n in dk.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); db.inputs['Base Color'].default_value = (0.04, 0.04, 0.04, 1); db.inputs['Roughness'].default_value = 0.5
    bo = find(objs, 'pivot_BO_separation')
    def prim(fn, mat, **kw):
        fn(**kw); o = bpy.context.object
        for c_ in list(o.users_collection): c_.objects.unlink(o)
        sc.collection.objects.link(o); o.data.materials.append(mat); o.parent = bo; o.matrix_parent_inverse = Matrix.Identity(4)
        for p in o.data.polygons: p.use_smooth = True
        return o
    zt = 6.86 - 4.5                                                     # top of the orbital module, BO-local
    prim(bpy.ops.mesh.primitive_cone_add, dk, vertices=48, radius1=0.42, radius2=0.30, depth=0.16, location=(0, 0, zt + 0.08))
    prim(bpy.ops.mesh.primitive_cylinder_add, pm, vertices=32, radius=0.12, depth=0.22, location=(0, 0, zt + 0.27))
    prim(bpy.ops.mesh.primitive_cylinder_add, pm, vertices=24, radius=0.045, depth=0.42, location=(0, 0, zt + 0.59))
    prim(bpy.ops.mesh.primitive_cone_add, pm, vertices=24, radius1=0.07, radius2=0.02, depth=0.09, location=(0, 0, zt + 0.84))
    for k in range(2):                                                  # Igla dish stubs [E]
        a = math.radians(40 + 180 * k)
        prim(bpy.ops.mesh.primitive_cylinder_add, pm, vertices=12, radius=0.012, depth=0.5, location=(0.33 * math.cos(a), 0.33 * math.sin(a), zt + 0.3))

# ================================================================ cameras (local ENU metres at the craft)
def look_rot(pos, tg, upv=Vector((0, 0, 1))):
    vd = (tg - pos).normalized(); rt = vd.cross(upv).normalized(); cu = rt.cross(vd); return vd, rt, cu
VAZ = arg('--vaz'); VEL = arg('--vel'); VD = arg('--vd')
def orbit_cam(T, vaz, vel, dist, tg, drift=(0, 0, 0)):
    """camera on a sphere around the craft: vaz from the velocity direction toward the right-hand side, vel above the
    local horizontal; drift = (dvaz deg/s, dvel deg/s, ddist m/s)."""
    u = T - T0; vd = vel_enu(T); side = vd.cross(Vector((0, 0, 1))).normalized(); upv = Vector((0, 0, 1))
    a = math.radians((VAZ if VAZ is not None else vaz) + drift[0] * u); e = math.radians((VEL if VEL is not None else vel) + drift[1] * u)
    d = (VD if VD is not None else dist) + drift[2] * u
    pos = (vd * math.cos(a) + side * math.sin(a)) * math.cos(e) * d + upv * math.sin(e) * d
    return pos, tg

# ================================================================ per-shot animation
def q_axes(zdir, ydir):
    """quaternion that takes local +z to zdir and local +y as close as possible to ydir"""
    z = zdir.normalized(); x = ydir.cross(z).normalized(); y = z.cross(x)
    return Matrix((x, y, z)).transposed().to_quaternion()

if SHOT == 'F7':
    def attitude(T):
        vd = vel_enu(T); up = Vector((0, 0, 1)); a = math.radians(34)
        zdir = -vd * math.cos(a) - up * math.sin(a)                        # small end aft and down 34 deg: shield forward-up
        side = vd.cross(up)
        return Quaternion(zdir, math.radians(-15) + math.radians(0.8) * (T - T0)) @ q_axes(zdir, side)
    def camera(T):
        return orbit_cam(T, 72.0, 12.0, 7.6, Vector((0, 0, 0.1)), drift=(0.5, 0.15, -0.03))

elif SHOT == 'V2EVA':
    def attitude(T):
        vd = vel_enu(T); up = Vector((0, 0, 1)); side = vd.cross(up)
        zdir = (vd * 0.9 + up * 0.25).normalized()
        return Quaternion(up, math.radians(0.9) * (T - T0)) @ Quaternion(zdir, math.radians(arg('--roll', default=150.0))) @ q_axes(zdir, -side)
    def camera(T):
        return orbit_cam(T, 100.0, 20.0, 14.0, Vector((0.6, 0, 0.9)), drift=(0.5, 0.1, -0.03))

elif SHOT == 'SOY':
    WING_FOLD = True
    def attitude(T):
        vd = vel_enu(T); up = Vector((0, 0, 1)); side = vd.cross(up)
        zdir = (vd * 0.95 + up * 0.12).normalized()
        u = T - T0; tum = math.radians(0.25) * max(0, T - 521.5) ** 2      # slow tumble starting (attitude control lost) [E]
        return Quaternion((side + up * 0.4).normalized(), tum) @ Quaternion(up, math.radians(0.6) * u) @ Quaternion(zdir, math.radians(arg('--sroll', default=20.0))) @ q_axes(zdir, -side)
    def camera(T):
        return orbit_cam(T, 62.0, 18.0, 17.0, Vector((0, 0, 0.0)), drift=(0.4, 0.05, -0.08))
    # left wing stuck folded: accordion back against the service module
    wl = find(objs, 'pivot_solar_wing_L'); l2 = find(objs, 'pivot_solar_panel_L2'); l3 = find(objs, 'pivot_solar_panel_L3')
    FOLD = [arg('--fw', default=90.0), arg('--f2', default=-178.0), arg('--f3', default=178.0)]
    for o, a in ((wl, FOLD[0]), (l2, FOLD[1]), (l3, FOLD[2])):
        o.rotation_mode = 'XYZ'; o.rotation_euler = Euler((0, 0, 0)); o.rotation_euler.rotate_axis('Z', math.radians(a))

elif SHOT == 'GA':
    # Gemini frame: after the 180 deg flip its nose is at -z; GemPiv origin = Gemini docking face. Agena cone mouth at z=8.0
    G_NOSE = arg('--gnose', default=5.55)                               # Gemini local z that sits at the Agena cone mouth when docked
    A_MOUTH = arg('--amouth', default=7.98)
    T_CONTACT, T_SPIN, T_UNDOCK, T_STOP0, T_STOP1 = 395.0, 397.4, 403.5, 405.9, 407.2
    def gap(T):                                                          # metres between docking faces
        if T < T_CONTACT: return 0.32 * (T_CONTACT - T) + 0.06 * (T_CONTACT - T) ** 2
        if T < T_UNDOCK: return 0.0
        u = T - T_UNDOCK; return 0.35 * u * u / (2 * 0.8) if u < 0.8 else 0.35 * 0.4 + 0.35 * (u - 0.8)
    W_MAX = 2 * math.pi * 0.95                                           # ~1 rev/s
    def roll_rate(T):
        if T < T_SPIN: return 0.0
        return W_MAX * min(1.0, (math.exp((T - T_SPIN) / 1.25) - 1) / (math.exp(4.1 / 1.25) - 1))   # 1 rev/s at 401.5
    def _int(f, a, b, n=200):
        if b <= a: return 0.0
        h = (b - a) / n; return sum(f(a + (i + 0.5) * h) for i in range(n)) * h
    def roll(T): return _int(roll_rate, T_SPIN, T)
    def g_rate(T):                                                       # Gemini alone after undocking: spin stopped with the re-entry RCS
        return W_MAX * (1 - ss((T - T_STOP0) / (T_STOP1 - T_STOP0)))
    def a_rate(T): return W_MAX * math.exp(-(T - T_UNDOCK) / 2.5)      # Agena slows down on its own ACS [E]
    def attitude(T):
        vd = vel_enu(T); up = Vector((0, 0, 1)); side = vd.cross(up)
        zdir = (-vd * 0.97 + side * 0.25).normalized()                   # Agena nose (cone) aft, Gemini behind it
        return Quaternion(up, math.radians(0.5) * (T - T0)) @ q_axes(zdir, up)
    def camera(T):
        tg = attitude(T) @ Vector((0, 0, -1.0 + 0.5 * (gap(T) if T > T_UNDOCK else 0)))   # stack middle
        return orbit_cam(T, 75.0, 12.0, 25.0, tg, drift=(0.3, 0.0, -0.12))
    def place_ga(T):
        A = APIV; G = GPIV; ax = Vector((0, 0, 1))
        A.location = (0, 0, -A_MOUTH); G.location = (0, 0, gap(T))
        G.location = (0, 0, gap(T)); groot.location = (0, 0, G_NOSE)     # flipped: local z -> -z, nose at G origin
        if T < T_UNDOCK:
            SPIN.rotation_quaternion = Quaternion(ax, roll(T)) @ Quaternion((1, 0, 0), math.radians(11) * min(1, roll(T) / 40) * math.sin(roll(T) * 0.13))
            A.rotation_quaternion = Quaternion(); G.rotation_quaternion = Quaternion()
        else:
            r0 = roll(T_UNDOCK)
            SPIN.rotation_quaternion = Quaternion(ax, r0) @ Quaternion((1, 0, 0), math.radians(11) * min(1, r0 / 40) * math.sin(r0 * 0.13))
            A.rotation_quaternion = Quaternion(ax, _int(a_rate, T_UNDOCK, T))
            G.rotation_quaternion = Quaternion(ax, _int(g_rate, T_UNDOCK, T)) @ Quaternion((1, 0, 0), math.radians(3) * ss((T - T_UNDOCK) / 3))
    # Agena running/acquisition lights on (status panel faces the Gemini)
    for o in aobjs:
        if o.type != 'MESH': continue
        for m in o.data.materials:
            if m and ('Acquisition light' in m.name or 'Status lamp' in m.name or 'Running light' in m.name):
                b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
                if b and 'Emission Strength' in b.inputs and b.inputs['Emission Strength'].default_value < 1: b.inputs['Emission Strength'].default_value = 4.0

# ================================================================ F7RE: inside the capsule, plasma + fragments + chutes
if SHOT == 'F7RE':
    T_HEAT0, T_FADE0, T_FADE1, T_DROGUE, T_MAIN, T_FULL = 205.0, 209.3, 210.4, 210.55, 211.45, 212.2
    def heat(T): return (0.75 + 0.25 * ss((T - T_HEAT0) / 1.5)) * (1 - ss((T - T_FADE0) / (T_FADE1 - T_FADE0)))
    def skyk(T): return ss((T - 209.8) / 1.3)
    sc.cycles.volume_bounces = 1; sc.cycles.volume_step_rate = 1.0
    # world: black upper air -> blue day sky (Poly Haven HDRI, looking up only)
    HDRI = arg('--hdri', default=os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-02', 'assets', 'dl', 'ludwikowice_farmland', 'ludwikowice_farmland.hdr'), cast=str)
    w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    tc = wn.nodes.new('ShaderNodeTexCoord'); mp = wn.nodes.new('ShaderNodeMapping'); MPW = mp
    env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(HDRI)
    wn.links.new(tc.outputs['Generated'], mp.inputs[0]); wn.links.new(mp.outputs[0], env.inputs[0])
    bg = wn.nodes.new('ShaderNodeBackground'); wo = wn.nodes.new('ShaderNodeOutputWorld')
    wn.links.new(env.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], wo.inputs[0])
    TV.append((None, lambda T: setattr(bg.inputs['Strength'], 'default_value', 0.002 + 1.0 * skyk(T))))
    TV.append((None, lambda T: setattr(sc.view_settings, 'exposure', arg('--ev', default=-0.6) + 1.3 * skyk(T))))   # eye adapts to the dim cabin
    sl.energy = 0.0
    TV.append((None, lambda T: setattr(sl, 'energy', 4.0 * skyk(T))))
    # capsule frame: flight along local -z (shield first), wake streams toward +z. root (merc) sits in piv.
    WAKE = bpy.data.objects.new('WakeFrame', None); sc.collection.objects.link(WAKE); WAKE.parent = piv
    def box(name, lo, hi, parent):
        bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = name
        o.scale = [hi[i] - lo[i] for i in range(3)]; o.location = [(hi[i] + lo[i]) / 2 for i in range(3)]
        bpy.ops.object.transform_apply(scale=True, location=True)
        for c_ in list(o.users_collection): c_.objects.unlink(o)
        sc.collection.objects.link(o); o.parent = parent; return o
    def vol_out(nt, emis, col_a, col_b, mixf):
        e = nt.nodes.new('ShaderNodeEmission'); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        mx.inputs['A'].default_value = (*col_a, 1); mx.inputs['B'].default_value = (*col_b, 1); nt.links.new(mixf, mx.inputs['Factor'])
        nt.links.new(mx.outputs['Result'], e.inputs['Color']); nt.links.new(emis, e.inputs['Strength'])
        o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs['Volume'])
    # shear layer: hot gas leaving the shield rim (r 0.95 m at z ~ -0.6 in piv frame) and closing into a neck ~4 m aft,
    # then a turbulent trail. Box in piv frame; camera sits inside the box (Cycles handles camera-in-volume).
    WL = 45.0
    wk = box('Wake', (-7, -7, -1.2), (7, 7, WL), WAKE); m, nt = node_mat('WakeVol'); wk.data.materials.append(m)
    tco = nt.nodes.new('ShaderNodeTexCoord'); s_ = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tco.outputs['Object'], s_.inputs[0])
    X, Y, Z = s_.outputs['X'], s_.outputs['Y'], s_.outputs['Z']
    rho = Mth(nt, 'SQRT', Mth(nt, 'ADD', Mth(nt, 'MULTIPLY', X, X), Mth(nt, 'MULTIPLY', Y, Y)))
    zz = Mth(nt, 'MAXIMUM', 0, Mth(nt, 'ADD', Z, 0.6))                    # 0 at the shield rim
    rs = Mth(nt, 'ADD', 0.98, Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', zz, 0.55), Mth(nt, 'EXPONENT', Mth(nt, 'DIVIDE', zz, -2.2))))
    rs = Mth(nt, 'ADD', rs, Mth(nt, 'MULTIPLY', zz, 0.035))
    wid = Mth(nt, 'ADD', 0.10, Mth(nt, 'MULTIPLY', zz, 0.09))
    dr = Mth(nt, 'DIVIDE', Mth(nt, 'SUBTRACT', rho, rs), wid)
    shell = Mth(nt, 'EXPONENT', Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', dr, dr), -1.0))
    cx = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(Mth(nt, 'MULTIPLY', X, 2.2), cx.inputs[0]); nt.links.new(Mth(nt, 'MULTIPLY', Y, 2.2), cx.inputs[1])
    nt.links.new(Mth(nt, 'MULTIPLY', Mth(nt, 'SUBTRACT', Z, tval(nt, lambda T: T * 55.0)), 0.35), cx.inputs[2])
    n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 2.4; n4.inputs['Detail'].default_value = 8; n4.inputs['Roughness'].default_value = 0.68
    nt.links.new(cx.outputs[0], n4.inputs['Vector']); nt.links.new(tval(nt, lambda T: T * 2.5), n4.inputs['W'])
    turb = Mth(nt, 'POWER', Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', Mth(nt, 'MULTIPLY', n4.outputs['Fac'], 2.3), 0.80)), 3.0)
    fall = Mth(nt, 'EXPONENT', Mth(nt, 'DIVIDE', zz, -7.0))
    ends = Mth(nt, 'MULTIPLY', ss_ := Mth(nt, 'MINIMUM', 1, Mth(nt, 'MULTIPLY', Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', WL, Z)), 0.15)),
               Mth(nt, 'MINIMUM', 1, Mth(nt, 'MULTIPLY', Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', 6.8, rho)), 0.6)))
    hull_out = Mth(nt, 'MINIMUM', 1, Mth(nt, 'MULTIPLY', Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', rho, Mth(nt, 'SUBTRACT', 0.96, Mth(nt, 'MULTIPLY', zz, 0.30)))), 8.0))
    dens = Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', shell, turb), Mth(nt, 'MULTIPLY', fall, ends)), hull_out)
    dens = Mth(nt, 'ADD', dens, Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', turb, 0.05), Mth(nt, 'EXPONENT', Mth(nt, 'DIVIDE', Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', rho, 1.0)), -2.5))), Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', fall, ends), hull_out)))
    vol_out(nt, Mth(nt, 'MULTIPLY', dens, tval(nt, lambda T: arg('--plasma', default=14.0) * heat(T))), (1.0, 0.22, 0.03), (1.0, 0.62, 0.28), Mth(nt, 'MINIMUM', 1, Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', shell, turb), 0.8)))
    gl = bpy.data.lights.new('Glow', 'AREA'); gl.color = (1.0, 0.45, 0.15); gl.shape = 'RECTANGLE'; gl.size = 0.45; gl.size_y = 0.5
    glo = bpy.data.objects.new('Glow', gl); sc.collection.objects.link(glo); glo.parent = piv; glo.visible_camera = False; glo.visible_glossy = False; glo.visible_transmission = False
    TV.append((None, lambda T: setattr(gl, 'energy', arg('--glowE', default=80.0) * heat(T) * (0.85 + 0.15 * math.sin(T * 37) * math.sin(T * 23)))))
    # burning retropack fragments: hot chunks peel off the shield rim and race aft (decelerate faster than the capsule)
    rng = random.Random(62)
    frag_mat, nt = node_mat('Frag'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); ou = nt.nodes.new('ShaderNodeOutputMaterial')
    bs.inputs['Base Color'].default_value = (0.08, 0.07, 0.06, 1); bs.inputs['Roughness'].default_value = 0.6
    bb = nt.nodes.new('ShaderNodeBlackbody'); bb.inputs[0].default_value = 1700; nt.links.new(bb.outputs[0], bs.inputs['Emission Color'])
    ob = nt.nodes.new('ShaderNodeObjectInfo'); nt.links.new(Mth(nt, 'MULTIPLY', ob.outputs['Random'], 1.0), bs.inputs['Coat Weight'])
    nt.links.new(Mth(nt, 'MULTIPLY', ob.outputs['Alpha'], 45.0), bs.inputs['Emission Strength'])   # object colour alpha drives the glow
    nt.links.new(bs.outputs[0], ou.inputs['Surface'])
    FRAGS = []
    for i in range(int(arg('--nfrag', default=70))):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0); o = bpy.context.object; o.name = f'Frag{i}'
        for v in o.data.vertices: v.co = Vector((v.co.x * rng.uniform(0.5, 1.3), v.co.y * rng.uniform(0.3, 1.0), v.co.z * rng.uniform(0.4, 1.4)))
        for c_ in list(o.users_collection): c_.objects.unlink(o)
        sc.collection.objects.link(o); o.parent = piv; o.data.materials.append(frag_mat); o.rotation_mode = 'XYZ'
        s = rng.uniform(0.01, 0.03) if i > 30 else (rng.uniform(0.03, 0.06) if i > 3 else rng.uniform(0.06, 0.09)); o.scale = (s, s, s)
        ang = math.radians(rng.gauss(0, 22))                             # mostly on the window side (+x)
        FRAGS.append(dict(o=o, t=rng.uniform(205.3, 208.9) if i % 3 else rng.uniform(205.0, 210.0), ang=ang, acc=rng.uniform(6, 30), v0=rng.uniform(0.5, 3.0),
                          out=rng.uniform(0.05, 0.5), spin=Vector((rng.uniform(-9, 9), rng.uniform(-9, 9), rng.uniform(-9, 9))), hot=rng.uniform(0.5, 1.0)))
        BLUR.append(o)
    def place_frags(T):
        for f in FRAGS:
            u = T - f['t']; o = f['o']
            if u < 0 or u > 3.0: o.hide_render = True; o.location = (0, 0, -50); continue
            o.hide_render = False
            z = -0.55 + f['v0'] * u + 0.5 * f['acc'] * u * u; r = 1.2 + f['out'] * (z + 0.6) * 0.45
            o.location = (r * math.cos(f['ang']), r * math.sin(f['ang']), z)
            o.rotation_euler = Euler(tuple(f['spin'] * u))
            o.color = (1, 1, 1, f['hot'] * math.exp(-u / 1.6) * (1.0 if T < T_FADE1 else 0.3))
    # chutes: drogue, then the main canopy (orange/white, ~19 m flat ringsail -> ~13 m inflated [E])
    import parachute
    DRO = parachute.build(name='Drogue', D=1.8, lines=7.0, gores=16); MAIN = parachute.build(name='Main', D=13.0, lines=16.0)
    for c in (DRO, MAIN): c.parent = piv; c.rotation_mode = 'QUATERNION'; BLUR.append(c)
    NOSE = Vector((0, 0, 3.15 - 1.0))
    def place_chutes(T):
        kd = ss((T - T_DROGUE) / 0.35) * (1 - ss((T - T_MAIN) / 0.25))
        km = ss((T - T_MAIN) / (T_FULL - T_MAIN))
        DRO.hide_render = kd < 0.02; MAIN.hide_render = km < 0.02
        for x in DRO.children_recursive: x.hide_render = DRO.hide_render
        for x in MAIN.children_recursive: x.hide_render = MAIN.hide_render
        DRO.location = NOSE + Vector((0, 0, 3.0 * (1 - kd))); DRO.scale = (max(0.05, kd),) * 3
        DRO.rotation_quaternion = Quaternion((0, 1, 0), math.radians(arg('--chtilt', default=28.0) - 4)) @ Quaternion((1, 0.3, 0), math.radians(8) * math.sin(9 * T))
        DRO.location = NOSE + DRO.rotation_quaternion @ Vector((0, 0, 3.0 * (1 - kd)))
        MAIN.location = NOSE + Vector((0, 0, 0.0)); MAIN.scale = (0.25 + 0.75 * km, 0.25 + 0.75 * km, 0.6 + 0.4 * km)
        MAIN.rotation_quaternion = Quaternion((0, 1, 0), math.radians(arg('--chtilt', default=28.0))) @ Quaternion((1, -0.2, 0), math.radians(3) * math.sin(1.7 * T))   # capsule hangs tilted [E]
    def attitude(T):                                                     # capsule wobble in the flow, then hanging under the chute
        k = 1 - ss((T - T_FADE1) / 1.0)
        w = Quaternion((1, 0, 0), math.radians(4) * k * math.sin(2.3 * (T - T0))) @ Quaternion((0, 1, 0), math.radians(3) * k * math.sin(1.7 * (T - T0) + 1))
        jolt = math.radians(5) * math.exp(-max(0, T - T_MAIN) / 0.35) * math.sin(14 * max(0, T - T_MAIN)) if T > T_MAIN else 0
        jolt += math.radians(3) * math.exp(-max(0, T - T_DROGUE) / 0.25) * math.sin(18 * max(0, T - T_DROGUE)) if T > T_DROGUE else 0
        return Quaternion((0, 1, 0), jolt) @ w
    # camera: Glenn's eye on the couch, looking up through the trapezoid window toward the narrow end
    EYE = Vector(arg('--eye', 3, [0.42, 0.0, 1.0])); LOOK = Vector(arg('--lookat', 3, [1.05, 0.0, 2.2])); CAMUP = Vector(arg('--camup', 3, [1.0, 0.0, 0.0]))
    def camera(T): return EYE, LOOK
    cd.shift_y = arg('--shifty', default=0.0)
    glo.location = (0.95, 0.0, 0.62); glo.rotation_mode = 'QUATERNION'; glo.rotation_quaternion = Vector((1, 0, 0.36)).normalized().to_track_quat('Z', 'Y')   # light through the window

# ================================================================ GEM: orbital mechanics from above the South Pole (ECEF km)
if SHOT == 'GEM':
    sc.view_settings.look = 'AgX - Base Contrast'
    # Design (all Kepler, one sim clock for both craft): r0 = 1.35 R [illustrative]. Burn 1 (prograde, at TB1) puts Gemini
    # on an ellipse with apoapsis RA_K * r0; it comes back to the burn point exactly one ellipse period later = TB2, where
    # burn 2 (retrograde) drops it onto an inner ellipse with apoapsis r0 and periapsis RP_K * r0. The target's starting
    # lead PH0 is solved so that one inner period later both arrive at the burn point together (TB3) -> final match burn.
    # The sim clock runs at rate 1 until 373.0 and speeds up smoothly to K by 375.0; P0 (screen s per target orbit) and K
    # are solved so TB2 and TB3 land on the narration beats.
    RS = R * 1.35; RA_K = arg('--ra', default=1.12); RP_K = arg('--rp', default=0.80)
    TB1, TB2, TB3 = 362.3, 375.35, arg('--tb3', default=380.3)
    W0 = math.sqrt(MU / RS ** 3); P0_SIM = 2 * math.pi / W0
    A1 = RS * (1 + RA_K) / 2; E1 = (RA_K - 1) / (RA_K + 1); PE_SIM = 2 * math.pi * math.sqrt(A1 ** 3 / MU)
    A2 = RS * (1 + RP_K) / 2; E2 = (1 - RP_K) / (1 + RP_K); PI_SIM = 2 * math.pi * math.sqrt(A2 ** 3 / MU)
    RA0, RA1 = 373.0, 375.0
    def clock_units(T, K):                                               # integral of the clock rate (screen-s at rate 1)
        if T <= RA0: return T - T0
        if T <= RA1: u = T - RA0; return RA0 - T0 + u + (K - 1) * u * u / (2 * (RA1 - RA0))
        return RA0 - T0 + (RA1 - RA0) * (1 + K) / 2 + K * (T - RA1)
    # unknowns: S (sim s per clock unit), K. (1) S*(clock(TB2)-clock(TB1)) = PE_SIM ; (2) S*(clock(TB3)-clock(TB2)) = PI_SIM
    def _solveK():
        lo, hi = 0.3, 6.0
        for _ in range(80):
            K = (lo + hi) / 2; S = PE_SIM / (clock_units(TB2, K) - clock_units(TB1, K))
            if S * (clock_units(TB3, K) - clock_units(TB2, K)) > PI_SIM: hi = K
            else: lo = K
        return K, S
    KW, SW = _solveK()
    def sim(T): return SW * clock_units(T, KW)
    S1, S2, S3 = sim(TB1), sim(TB2), sim(TB3)
    TH_G0 = math.radians(arg('--thg0', default=-110.0))                    # Gemini's start angle (ECEF, z = north)
    TH_B = TH_G0 + W0 * S1                                               # burn point (periapsis 1 / apoapsis 2)
    PH0 = (TH_B - W0 * S3) - TH_G0                                       # target lead solved for the meeting
    PH0 = (PH0 + math.pi) % (2 * math.pi) - math.pi
    print('GEM K %.3f  screen s/orbit at rate1 %.2f  target lead %.1f deg  ra %.2f R  rp %.2f R' % (KW, P0_SIM / SW, math.degrees(PH0), RA_K * 1.35, RP_K * 1.35), flush=True)
    def _kep(M, e):
        E_ = M
        for _ in range(30): E_ -= (E_ - e * math.sin(E_) - M) / (1 - e * math.cos(E_))
        nu = 2 * math.atan2(math.sqrt(1 + e) * math.sin(E_ / 2), math.sqrt(1 - e) * math.cos(E_ / 2)); return nu, 1 - e * math.cos(E_)
    def g_conic(T):
        """(a, e, argument of periapsis) of Gemini's current orbit"""
        s = sim(T)
        if s < S1 or s >= S3: return RS, 0.0, 0.0
        if s < S2: return A1, E1, TH_B
        return A2, E2, TH_B + math.pi
    def g_pos(T):
        s = sim(T)
        if s < S1: a = TH_G0 + W0 * s; return Vector((RS * math.cos(a), RS * math.sin(a), 0))
        if s >= S3: a = TH_B + W0 * (s - S3); return Vector((RS * math.cos(a), RS * math.sin(a), 0))
        if s < S2: a_, e_, w_, tp = A1, E1, TH_B, S1                       # time since periapsis
        else: a_, e_, w_, tp = A2, E2, TH_B + math.pi, S2 - PI_SIM / 2     # periapsis half an orbit before the apoapsis burn
        n_ = math.sqrt(MU / a_ ** 3); nu, rr = _kep(n_ * (s - tp), e_)
        r_ = a_ * rr; return Vector((r_ * math.cos(w_ + nu), r_ * math.sin(w_ + nu), 0))
    def t_angle(T): return TH_G0 + PH0 + W0 * sim(T)
    def t_pos(T): a = t_angle(T); return Vector((RS * math.cos(a), RS * math.sin(a), 0))
    def g_state(T):
        p = g_pos(T); v = (g_pos(T + 1e-3) - g_pos(T - 1e-3)); return (p.x, p.y, v.x, v.y)
    def conic_pts(a_, e_, w_, n=360):
        p_ = a_ * (1 - e_ * e_)
        return [Vector((math.cos(w_ + t), math.sin(w_ + t), 0)) * (p_ / (1 + e_ * math.cos(t))) for t in [2 * math.pi * i / n for i in range(n + 1)]]
    # ribbon geometry (flat in the orbit plane, camera looks straight down at it), colour + alpha per vertex
    def ribbon(name, mat):
        me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.data.materials.append(mat); return o
    def set_ribbon(o, pts, width, cols):
        me = o.data; bm = bmesh.new(); vs = []
        lay = None
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]); t.z = 0
            nrm = Vector((-t.y, t.x, 0)).normalized() * (width[i] if isinstance(width, list) else width) / 2
            vs.append((bm.verts.new(p + nrm), bm.verts.new(p - nrm)))
        for a, b in zip(vs, vs[1:]): bm.faces.new((a[0], b[0], b[1], a[1]))
        bm.to_mesh(me); bm.free()
        if 'col' not in me.color_attributes: me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
        ca = me.color_attributes['col']
        for i, c in enumerate(cols): ca.data[2 * i].color = c; ca.data[2 * i + 1].color = c
        me.update()
    def line_mat(name, k):
        m, nt = node_mat(name); at_ = nt.nodes.new('ShaderNodeAttribute'); at_.attribute_name = 'col'
        e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(at_.outputs['Color'], e.inputs['Color']); e.inputs['Strength'].default_value = k
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(at_.outputs['Alpha'], mx.inputs[0])
        nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2])
        out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(mx.outputs[0], out.inputs['Surface']); return m
    LM = line_mat('Line', 3.0)
    AMBER, WHITE = (1.0, 0.5, 0.08), (0.85, 0.9, 1.0)
    O_T = ribbon('TOrbit', LM); O_G = ribbon('GOrbit', LM); O_GH = ribbon('GGhost', LM); TR_T = ribbon('TTrail', LM); TR_G = ribbon('GTrail', LM)
    LW = arg('--lw', default=42.0)
    circ = [Vector((math.cos(t), math.sin(t), 0)) * RS for t in [2 * math.pi * i / 360 for i in range(361)]]
    set_ribbon(O_T, circ, LW * 1.0, [(*WHITE, 0.42)] * len(circ)); O_T.location.z = 40.0          # under-layer (camera looks from -z)
    O_GH.location.z = 20.0; TR_T.location.z = -20.0; TR_G.location.z = -25.0
    def dot(name, col, rad):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=rad); o = bpy.context.object; o.name = name
        m, e = emis_mat(name + 'M', col, 12.0, see_through=False); o.data.materials.append(m)
        bpy.ops.mesh.primitive_circle_add(vertices=48, radius=rad * 3.2, fill_type='TRIFAN'); h = bpy.context.object; h.name = name + 'Halo'
        hm, nt = node_mat(name + 'HaloM'); tc_ = nt.nodes.new('ShaderNodeTexCoord'); g_ = nt.nodes.new('ShaderNodeTexGradient'); g_.gradient_type = 'SPHERICAL'
        nt.links.new(tc_.outputs['Object'], g_.inputs[0])
        mp_ = nt.nodes.new('ShaderNodeMapping'); mp_.inputs['Scale'].default_value = (1 / (rad * 3.2),) * 3; nt.links.new(tc_.outputs['Object'], mp_.inputs[0]); nt.links.new(mp_.outputs[0], g_.inputs[0])
        a_ = Mth(nt, 'POWER', g_.outputs['Fac'], 2.2)
        e2 = nt.nodes.new('ShaderNodeEmission'); e2.inputs['Color'].default_value = (*col, 1); e2.inputs['Strength'].default_value = 2.0
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(a_, mx.inputs[0])
        nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(e2.outputs[0], mx.inputs[2]); out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(mx.outputs[0], out.inputs['Surface'])
        h.data.materials.append(hm); h.parent = o; h.location = (0, 0, -rad * 0.5)
        return o
    DOT_T = dot('Target', WHITE, arg('--dotr', default=140.0)); DOT_G = dot('Gemini', AMBER, arg('--dotr', default=140.0))
    # burn flame: short cone of light pointing against the thrust
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=110, radius2=0, depth=900, location=(0, 0, 0)); FL = bpy.context.object
    fm, fe = emis_mat('FlameM', (1.0, 0.8, 0.45), 0.0); FL.data.materials.append(fm); FL.rotation_mode = 'QUATERNION'
    GHOST = {'pts': None, 'until': -1, 'from': -1}
    def burning(T):
        for tb, sgn in ((TB1, 1), (TB2, -1), (TB3, -1)):
            if tb - 0.05 <= T <= tb + 0.55: return sgn, 1 - ss((T - tb - 0.15) / 0.4)
        return 0, 0.0
    def sgn_k(T): return abs(T - TB3) > 0.6
    def place_gem(T):
        DOT_T.location = t_pos(T); DOT_G.location = g_pos(T)
        st = g_state(T)
        pts = conic_pts(*g_conic(T))
        k_in = ss((T - (T0 + 0.3)) / 1.0)
        set_ribbon(O_G, pts, LW * 1.25, [(*AMBER, 1.0 * k_in)] * len(pts))
        # ghost of the previous orbit after each burn, fading
        for tb in (TB1, TB2):
            if tb + 0.02 < T < tb + 4.5:
                pp = conic_pts(*g_conic(tb - 0.03)); a = 0.45 * (1 - ss((T - tb - 1.0) / 3.5))
                set_ribbon(O_GH, pp, LW * 0.8, [(*AMBER, a)] * len(pp)); O_GH.hide_render = False; break
        else: O_GH.hide_render = True
        for tr, fn, col in ((TR_T, t_pos, WHITE), (TR_G, g_pos, AMBER)):                 # 1.2 s trails: length = angular speed
            n = 30; ts_ = [T - 1.2 * i / n for i in range(n + 1)]; ps = [fn(max(T0, t)) for t in ts_]
            set_ribbon(tr, ps, [LW * 2.4 * (1 - i / n) + 4 for i in range(n + 1)], [(*col, 0.9 * (1 - i / n) ** 1.5 * k_in) for i in range(n + 1)])
        sgn, kf = burning(T)
        FL.hide_render = kf <= 0.01
        if kf > 0.01:
            v = Vector((st[2], st[3], 0)).normalized(); d = -v * sgn
            FL.location = g_pos(T) + d * 520; FL.rotation_quaternion = (-d).to_track_quat('Z', 'Y')
            fe.inputs['Strength'].default_value = (8.0 if sgn_k(T) else 3.0) * kf
    def camera_gem(T):
        d = (R * arg('--camd', default=5.3)) * (1 - 0.03 * (T - T0) / (T1 - T0))
        pos = Vector((0, 0, -d)); fw = Vector((0, 0, 1)); upv = Vector((0, 1, 0))
        rt = fw.cross(upv).normalized(); cu = rt.cross(fw)
        rot = Quaternion(Vector((0, 0, 1)), math.radians(arg('--camrot', default=0.0)) + math.radians(1.2) * (T - T0) / (T1 - T0))
        return pos, rot @ rt, rot @ cu, fw
    def cam_ecef(T):
        p, r, u, f = camera_gem(T); return (tuple(p), tuple(r), tuple(u), tuple(f))

# ================================================================ plates + per-frame driver
import earthplate as EP
if SHOT not in ('F7RE', 'GEM'):
    def cam_ecef(T):
        s, up, east, north = frame_at(T); E = Matrix((east, north, up)).transposed()
        pos, tg = camera(T); vd, rt, cu = look_rot(pos, tg)
        return (tuple(s + E @ pos / 1000.0), tuple(E @ rt), tuple(E @ cu), tuple(E @ vd))
ep = None
if SHOT != 'F7RE':
    region = None if SHOT == 'F7' else 'none'
    ep = EP.EarthPlates(os.path.join(CACHE, 'plates'), RES, LENS, list(SUN), cam_ecef, region=region)
    if SHOT == 'GEM':
        ep.prepare([fr['T'] for fr in FRAMES], (0.0, 0.0, -(R + 400.0)), (1, 0, 0), (0, 1, 0), (0, 0, -1))
        ep.setup(sc, 0.0)
    else:
        s0, up0, e0, n0 = frame_at(T0); E0 = Matrix((e0, n0, up0)).transposed()
        ep.prepare([fr['T'] for fr in FRAMES], tuple(s0), tuple(-(E0 @ Vector((1, 0, 0)))), tuple(E0 @ Vector((0, 1, 0))), tuple(up0))
        ep.setup(sc, arg('--envk', default=2.5))
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
if BLUR:
    sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5; sc.render.motion_blur_position = 'CENTER' if hasattr(sc.render, 'motion_blur_position') else None

def pose(T):
    """transforms only (called at T - 1/24, T + 1/24 and T for motion blur)"""
    if SHOT == 'GEM': place_gem(T); return
    piv.rotation_quaternion = attitude(T)
    if SHOT == 'GA': place_ga(T)
    if SHOT == 'F7RE': place_frags(T); place_chutes(T)

def at(T):
    if SHOT == 'GEM':
        pose(T); p, r, u, f = camera_gem(T)
        cam.location = p; cam.rotation_euler = Matrix((Vector(r), Vector(u), -Vector(f))).transposed().to_euler()
        so.rotation_euler = (-SUN).to_track_quat('-Z', 'Y').to_euler(); ep.at(T); return
    if BLUR:
        for o in BLUR:
            if o.animation_data: o.animation_data_clear()
        for fr_, tt in ((0, T - 1 / 24), (2, T + 1 / 24), (1, T)):
            pose(tt); bpy.context.view_layer.update()
            for o in BLUR:
                o.keyframe_insert('location', frame=fr_); o.keyframe_insert('scale', frame=fr_)
                o.keyframe_insert('rotation_quaternion' if o.rotation_mode == 'QUATERNION' else 'rotation_euler', frame=fr_)
        sc.frame_set(1)
    else: pose(T)
    for n, fn in TV:
        if n is None: fn(T)
        else: n.outputs[0].default_value = fn(T)
    pos, tg = camera(T)
    if SHOT == 'F7RE':                                                   # EYE/LOOK are Mercury GLB coordinates; up = toward the nose
        q = piv.rotation_quaternion; off = root.location
        p = q @ (pos + off); t_ = q @ (tg + off)
        if '--ext' in argv: p = Vector(arg('--ext', 3, [6, 0, 3])); t_ = Vector((0, 0, 2))
        vd, rt, cu = look_rot(p, t_, q @ CAMUP)
        cam.location = p; cam.rotation_euler = Matrix((rt, cu, -vd)).transposed().to_euler()
        return
    vd, rt, cu = look_rot(pos, tg); cam.location = pos; cam.rotation_euler = Matrix((rt, cu, -vd)).transposed().to_euler()
    s, up, east, north = frame_at(T); toL = Matrix((east, north, up))
    so.rotation_euler = (-(toL @ SUN)).to_track_quat('-Z', 'Y').to_euler()
    ep.at(T)

if '--probe' in argv:                                                    # debug: what does the camera see first
    at(FRAMES[0]['T']); dg = bpy.context.evaluated_depsgraph_get(); M = cam.matrix_world
    for sx, sy in ((0, 0), (-0.3, 0), (0.3, 0), (0, 0.2), (0, -0.2)):
        d = (M.to_3x3() @ Vector((sx, sy, -1))).normalized(); o_ = M.translation.copy(); hits = []
        for _ in range(6):
            r = sc.ray_cast(dg, o_, d)
            if not r[0]: break
            hits.append((r[4].name, round((r[1] - M.translation).length, 3), r[4].hide_render)); o_ = r[1] + d * 1e-3
        print('PROBE', sx, sy, hits, flush=True)
    sys.exit(0)
for fr in FRAMES:
    fr['out'] = os.path.abspath(fr['out'])
    if os.path.exists(fr['out']): continue
    at(fr['T']); os.makedirs(os.path.dirname(os.path.abspath(fr['out'])), exist_ok=True)
    tmp = fr['out'] + '.part.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, fr['out']); print('WROTE', fr['out'], flush=True)
