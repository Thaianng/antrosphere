"""R-7 8K71 on the Tyuratam pad (Site 1, "tulip" launcher) with a V-2 beside it for scale; Kazakh steppe, 21 Aug 1957.
World: metres, +X east, +Y north, +Z up; rocket axis at the origin, pad deck at z = 0, flame pit opening under the rocket
running down to the south (the real trench is ~45 m deep and opens to one side; here 20 m, [E]).

    blender -b -P lib3d/gpu.py -P lib3d/scenes/r7_pad.py -- (--t 205 --out x.png | --frames f.json) [--shot A|B|C|L|N|S] [--variant ps|icbm|soyuz] [--res W H] [--spp N]

Time T = CDKG-01 voice seconds. Shots: N 315.9-320.3 night lift-off of the 8K71PS with Sputnik, 4 Oct 1957 19:28:34 UTC, moonlit (scene 4.3);
L 219.9-225.6 lift-off (scene 3.3); A 202.5-207.5 low angle, tilt up the stack; B 207.6-213.6 from the pit, the
20 main chambers + 12 verniers overhead; C 213.6-219.9 wide, R-7 (29.2 m, ~280 t) beside a V-2 (14 m, 12.8 t).
The rocket hangs from four support booms that grip the strap-ons near their tops (the booms swing back at lift-off);
boom geometry and pit size are estimates [E]. Sun for 12:25 UTC: elevation 23.4 deg, azimuth 263 deg.
Assets (Poly Haven CC0, lib3d/polyhaven.py): withered_grass, dry_ground_01, concrete_floor_worn_001, grass_medium_02."""
import bpy, bmesh, math, sys, os, json, random
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'lib3d', 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=205.0), 'out': arg('--out', default='r7.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int); SHOT = arg('--shot', default='A', cast=str)
ASSETS = arg('--assets', default=os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-01', 'assets', 'dl'), cast=str)

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=-3.0)

def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt
def M(nt, op, a, b=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: nt.links.new(v, n.inputs[k])
    return n.outputs[0]

NIGHT = SHOT == 'N'
SUN_EL, SUN_AZ = (math.radians(23.78), math.radians(226.33)) if NIGHT else (math.radians(23.4), math.radians(263.0))
if SHOT in ('V', 'VL', 'W'): SUN_EL, SUN_AZ = math.radians(46.9), math.radians(142.0)   # 12 Apr 1961 06:07 UTC, Tyuratam (CDKG-02 ch.5)   # N: the Moon (85 % lit; skyfield DE440s)
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; wn = w.node_tree
for n in list(wn.nodes): wn.nodes.remove(n)
bg = wn.nodes.new('ShaderNodeBackground'); out = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(bg.outputs[0], out.inputs[0])
if NIGHT:                                          # real stars for Tyuratam at launch time (lib3d/sky/sky_pano.py), plus a faint moonlit sky glow
    env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(HERE, 'cache', 'r7_pad', 'sky_night.hdr')); env.interpolation = 'Cubic'
    add_ = wn.nodes.new('ShaderNodeMix'); add_.data_type = 'RGBA'; add_.blend_type = 'ADD'; add_.inputs['Factor'].default_value = 1.0
    add_.inputs['B'].default_value = (0.0016, 0.0024, 0.0042, 1); wn.links.new(env.outputs[0], add_.inputs['A'])
    wn.links.new(add_.outputs['Result'], bg.inputs[0]); bg.inputs['Strength'].default_value = arg('--stars', default=12.0)
else:
    sky = wn.nodes.new('ShaderNodeTexSky'); types = [i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]
    sky.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in types else 'NISHITA'
    sky.sun_elevation = SUN_EL; sky.sun_rotation = SUN_AZ; sky.sun_intensity = 0.6; sky.aerosol_density = 2.0
    wn.links.new(sky.outputs[0], bg.inputs[0])
sun_dir = Vector((math.sin(SUN_AZ) * math.cos(SUN_EL), math.cos(SUN_AZ) * math.cos(SUN_EL), math.sin(SUN_EL)))
sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sunE', default=0.07 if NIGHT else 4.5); sl.angle = math.radians(0.6)
sl.color = (0.75, 0.85, 1.0) if NIGHT else (1.0, 0.9, 0.78)
so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so); so.rotation_euler = (-sun_dir).to_track_quat('-Z', 'Y').to_euler()

def scan_mat(name, folder, size, tint=(1, 1, 1), rough_min=0.0):
    m, nt = node_mat(name); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size,) * 3
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    def img(fn, col):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(ASSETS, folder, fn), check_existing=True)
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
CONC, cnt, cb, cmix = scan_mat('Concrete', 'concrete_floor_worn_001', 4.0, (0.86, 0.84, 0.80), 0.6)
# used pad: blotchy grime + soot fanning out from the opening edge (object coords = world, slabs have scale applied)
_tc = next(n for n in cnt.nodes if n.type == 'TEX_COORD'); _sp = cnt.nodes.new('ShaderNodeSeparateXYZ'); cnt.links.new(_tc.outputs['Object'], _sp.inputs[0])
_nz = cnt.nodes.new('ShaderNodeTexNoise'); _nz.inputs['Scale'].default_value = 0.08; _nz.inputs['Detail'].default_value = 6; cnt.links.new(_tc.outputs['Object'], _nz.inputs[0])
_dx = M(cnt, 'MAXIMUM', 0, M(cnt, 'SUBTRACT', M(cnt, 'ABSOLUTE', _sp.outputs['X']), 9.0)); _dy = M(cnt, 'MAXIMUM', 0, M(cnt, 'SUBTRACT', _sp.outputs['Y'], 9.0))
_de = M(cnt, 'SQRT', M(cnt, 'ADD', M(cnt, 'MULTIPLY', _dx, _dx), M(cnt, 'MULTIPLY', _dy, _dy)))
_soot = M(cnt, 'MULTIPLY', M(cnt, 'MAXIMUM', 0, M(cnt, 'SUBTRACT', 1, M(cnt, 'DIVIDE', M(cnt, 'ADD', _de, M(cnt, 'MULTIPLY', _nz.outputs['Fac'], 8)), 14))), 0.75)
_grime = M(cnt, 'MULTIPLY', M(cnt, 'MAXIMUM', 0, M(cnt, 'SUBTRACT', _nz.outputs['Fac'], 0.42)), 1.3)
_k = M(cnt, 'MINIMUM', 0.85, M(cnt, 'ADD', _soot, _grime))
_mx = cnt.nodes.new('ShaderNodeMix'); _mx.data_type = 'RGBA'; cnt.links.new(_k, _mx.inputs['Factor'])
cnt.links.new(cmix.outputs['Result'], _mx.inputs['A']); _mx.inputs['B'].default_value = (0.10, 0.09, 0.085, 1); cnt.links.new(_mx.outputs['Result'], cb.inputs['Base Color'])
STEEL = C.weather(C.mat('PadSteel', (0.30, 0.31, 0.29), 0.5, 0.6), scale=2, amount=0.35, dark=(0.10, 0.10, 0.09))
RED = C.weather(C.mat('BoomPaint', (0.42, 0.40, 0.36), 0.55, 0.3), scale=2, amount=0.3, dark=(0.15, 0.14, 0.12))

# ---------- steppe: withered grass texture far, dry ground near the pad, blended by distance with noise
m_g, nt, b, mix = scan_mat('Steppe', 'withered_grass', 3.0, (0.95, 0.9, 0.8), 0.8)
d2 = nt.nodes.new('ShaderNodeTexImage'); d2.image = bpy.data.images.load(os.path.join(ASSETS, 'dry_ground_01', 'Diffuse.jpg')); d2.projection = 'BOX'
tc = next(n for n in nt.nodes if n.type == 'TEX_COORD'); mp2 = nt.nodes.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (1 / 3.5,) * 3
nt.links.new(tc.outputs['Object'], mp2.inputs[0]); nt.links.new(mp2.outputs[0], d2.inputs[0])
sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.05; nt.links.new(tc.outputs['Object'], nz.inputs[0])
rr = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', sep.outputs['X'], sep.outputs['X']), M(nt, 'MULTIPLY', sep.outputs['Y'], sep.outputs['Y'])))
k = M(nt, 'MINIMUM', 1, M(nt, 'MAXIMUM', 0, M(nt, 'DIVIDE', M(nt, 'SUBTRACT', M(nt, 'ADD', rr, M(nt, 'MULTIPLY', nz.outputs['Fac'], 30)), 55), 30)))
mx2 = nt.nodes.new('ShaderNodeMix'); mx2.data_type = 'RGBA'; nt.links.new(k, mx2.inputs['Factor'])
nt.links.new(d2.outputs['Color'], mx2.inputs['A']); nt.links.new(mix.outputs['Result'], mx2.inputs['B']); nt.links.new(mx2.outputs['Result'], b.inputs['Base Color'])
bm = bmesh.new()                                   # steppe ground: a big square with the pad cut out (a solid plane would roof the pit)
o4 = [bm.verts.new(p) for p in ((-4000, -4000, -0.02), (4000, -4000, -0.02), (4000, 4000, -0.02), (-4000, 4000, -0.02))]
i4 = [bm.verts.new(p) for p in ((-44, -44, -0.02), (44, -44, -0.02), (44, 44, -0.02), (-44, 44, -0.02))]
for i in range(4): j = (i + 1) % 4; bm.faces.new((o4[i], o4[j], i4[j], i4[i]))
me = bpy.data.meshes.new('Ground'); bm.to_mesh(me); bm.free(); gp = bpy.data.objects.new('Ground', me); sc.collection.objects.link(gp); gp.data.materials.append(m_g)

# ---------- pad: concrete deck with a square opening over the pit; pit walls and a floor sloping down to the south trench
PAD, HOLE, PIT_D = 90.0, 9.0, 20.0                 # deck size, half-width of the opening, pit depth at the rocket
def slab(name, x0, x1, y0, y1, z0, z1, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object
    o.name = name; o.scale = (x1 - x0, y1 - y0, z1 - z0); bpy.ops.object.transform_apply(scale=True); o.data.materials.append(mat); return o
slab('DeckW', -PAD / 2, -HOLE, -PAD / 2, PAD / 2, -1.0, 0.0, CONC); slab('DeckE', HOLE, PAD / 2, -PAD / 2, PAD / 2, -1.0, 0.0, CONC)
slab('DeckN', -HOLE, HOLE, HOLE, PAD / 2, -1.0, 0.0, CONC)
slab('DeckS', -HOLE, HOLE, -PAD / 2, -HOLE - 26, -1.0, 0.0, CONC)          # the opening runs 26 m south: the trench mouth
slab('PitWallW', -HOLE - 1, -HOLE, -HOLE - 26, HOLE, -PIT_D, -1.0, CONC); slab('PitWallE', HOLE, HOLE + 1, -HOLE - 26, HOLE, -PIT_D, -1.0, CONC)
slab('PitWallN', -HOLE, HOLE, HOLE, HOLE + 1, -PIT_D, -1.0, CONC)
bm = bmesh.new()                                   # pit floor: deflector slope down toward the south
vs = [bm.verts.new(p) for p in ((-HOLE, HOLE, -PIT_D + 6), (HOLE, HOLE, -PIT_D + 6), (HOLE, -HOLE - 26, -PIT_D), (-HOLE, -HOLE - 26, -PIT_D))]
bm.faces.new(vs[::-1]); me = bpy.data.meshes.new('PitFloor'); bm.to_mesh(me); bm.free(); pf = bpy.data.objects.new('PitFloor', me); sc.collection.objects.link(pf); pf.data.materials.append(CONC)
for s in (-1, 1):                                  # deck edge railings along the opening
    for x in [i * 2.0 - HOLE for i in range(10)]:
        o = C.cyl('Post', (s * (HOLE + 0.3), x, 0), (s * (HOLE + 0.3), x, 1.1), 0.03, STEEL, 8); sc.collection.objects.link(o)
    o = C.cyl('Rail', (s * (HOLE + 0.3), -HOLE, 1.1), (s * (HOLE + 0.3), HOLE, 1.1), 0.03, STEEL, 8); sc.collection.objects.link(o)

# ---------- rocket (8K71 warhead variant), nozzles hanging into the opening
import r7
rocket = r7.build(variant=arg('--variant', default='ps' if SHOT in ('N', 'S') else ('vostok' if SHOT in ('V', 'VL') else 'icbm'), cast=str)); rocket.location = (0, 0, 0.6)
nm_ = bpy.data.materials.get('R7_Nozzle')             # shot B: bells read as metal, not black discs
if nm_:
    bs = next(n for n in nm_.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); bs.inputs['Base Color'].default_value = (0.34, 0.32, 0.29, 1); bs.inputs['Roughness'].default_value = 0.35
fl = bpy.data.lights.new('PitBounce', 'AREA'); fl.size = 14; fl.energy = arg('--pitE', default=0.0 if SHOT == 'N' else 9000.0); fl.color = (1.0, 0.92, 0.82)
flo = bpy.data.objects.new('PitBounce', fl); sc.collection.objects.link(flo); flo.location = (0, -4, -13.5)   # sunlit pit floor bouncing up (faces +Z)
flo.rotation_euler = (math.pi, 0, 0)
bpy.context.view_layer.update()

# ---------- four support booms ("tulip"): truss from a hinge at the deck edge, gripping each strap-on near its top
def truss(name, a, b_, w0, w1, mat, n=10):
    """square lattice boom from a to b_, width tapering w0 -> w1: four chords + zig-zag diagonals."""
    a, b_ = Vector(a), Vector(b_); d = (b_ - a).normalized(); s1 = d.cross(Vector((0, 0, 1))).normalized(); s2 = s1.cross(d)
    corners = [(1, 1), (1, -1), (-1, -1), (-1, 1)]
    def pt(t, c): w = w0 + (w1 - w0) * t; return a + (b_ - a) * t + (s1 * c[0] + s2 * c[1]) * w / 2
    objs = []
    for c in corners: objs.append(C.cyl(name + 'Ch', pt(0, c), pt(1, c), 0.09, mat, 10))
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        for j in range(4):
            c0, c1 = corners[j], corners[(j + 1) % 4]
            objs.append(C.cyl(name + 'Dg', pt(t0, c0 if i % 2 == 0 else c1), pt(t1, c1 if i % 2 == 0 else c0), 0.045, mat, 6))
            objs.append(C.cyl(name + 'Rg', pt(t1, c0), pt(t1, c1), 0.04, mat, 6))
    for o in objs: sc.collection.objects.link(o)
    return objs
CW_MAT = C.weather(C.mat('CWSteel', (0.36, 0.37, 0.35), 0.55, 0.6), scale=2.5, amount=0.35, dark=(0.22, 0.2, 0.17))
PIVOTS = []                                          # one empty per boom at its hinge: at lift-off the booms swing out
for k, az in enumerate((0, 90, 180, 270)):
    a = math.radians(az); u = Vector((math.cos(a), math.sin(a), 0))
    grip = u * (r7.R_CORE_LO + 0.03 + 2 * r7.so_r(15.0) + 0.05) + Vector((0, 0, 0.6 + 15.0))
    hinge = u * (HOLE + 3.5) + Vector((0, 0, 0.9))
    objs = truss(f'Boom{k}', hinge, grip - u * 0.3, 1.6, 0.7, RED)
    pad_ = C.cyl(f'Grip{k}', grip - u * 0.35, grip + u * 0.02, 0.32, STEEL, 16); sc.collection.objects.link(pad_)
    pv_ = bpy.data.objects.new(f'BoomPivot{k}', None); sc.collection.objects.link(pv_); pv_.location = hinge; pv_.rotation_mode = 'QUATERNION'
    bpy.context.view_layer.update()
    for o in objs + [pad_]: mw = o.matrix_world.copy(); o.parent = pv_; o.matrix_world = mw
    PIVOTS.append((pv_, Vector((-u.y, u.x, 0))))       # axis z x u: a positive angle tips the top outward
    cw = slab(f'Counterweight{k}', 0, 1, 0, 1, 0, 1, STEEL); cw.scale = (1, 1, 1)
    cw.location = u * (HOLE + 5.2) - Vector((0.0, 0.0, 0.0)); cw.dimensions = (2.2, 2.2, 1.8); cw.location.z = 0.9
    cw.rotation_euler = (0, 0, a)
    bv = cw.modifiers.new('bevel', 'BEVEL'); bv.width = 0.07; bv.segments = 3                    # cast-steel block, rounded edges
    cw.data.materials.clear(); cw.data.materials.append(CW_MAT)
    for sx in (-1, 1):                                   # tie bolts on the outer face
        for sz in (-1, 1):
            off = u * 1.11 + Vector((-u.y, u.x, 0)) * sx * 0.75 + Vector((0, 0, 0.9 + sz * 0.6))
            bo = C.cyl(f'CWBolt{k}', u * (HOLE + 5.2) + off - u * 0.02, u * (HOLE + 5.2) + off + u * 0.06, 0.07, STEEL, 12); sc.collection.objects.link(bo)
    for s in (-1, 1):                                # hinge brackets
        t = Vector((-u.y, u.x, 0)) * s * 0.9
        br = C.cyl(f'Hinge{k}', hinge + t - u * 0.6 - Vector((0, 0, 0.9)), hinge + t, 0.18, STEEL, 12); sc.collection.objects.link(br)

# ---------- V-2 on its firing table, east of the pad, for scale
import v2
v = v2.build(scheme='olive'); bpy.context.view_layer.update()
zmin = min((o.matrix_world @ Vector(c)).z for o in v.children_recursive if o.type == 'MESH' for c in o.bound_box)
V2_AT = Vector((arg('--v2x', default=-17.0), arg('--v2y', default=-6.0), 0.0))
v.location = V2_AT + Vector((0, 0, 1.35 - zmin)); v.rotation_euler = (0, 0, math.radians(45))
tab = C.lathe('V2Table', [(1.0, 1.21), (1.42, 1.21), (1.42, 1.35), (1.0, 1.35)], 64); sc.collection.objects.link(tab); tab.location = V2_AT; tab.data.materials.append(STEEL)
for k in range(4):
    a = math.radians(45 + 90 * k); ca, sa = math.cos(a), math.sin(a)
    o = C.cyl('V2Leg', V2_AT + Vector((2.0 * ca, 2.0 * sa, 0)), V2_AT + Vector((1.25 * ca, 1.25 * sa, 1.25)), 0.09, STEEL, 12); sc.collection.objects.link(o)

# ---------- dry steppe grass around the pad (scan, tinted straw)
lib = bpy.data.collections.new('VegLib'); sc.collection.children.link(lib); lib.hide_render = True; lib.hide_viewport = True
before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, 'grass_medium_02', 'grass_medium_02.gltf'))
kinds = []
for o in [o for o in bpy.data.objects if o not in before and o.type == 'MESH']:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    pts = [mw @ Vector(c) for c in o.bound_box]; lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    cl = bpy.data.collections.new(o.name); lib.children.link(cl)
    for uc in list(o.users_collection): uc.objects.unlink(o)
    cl.objects.link(o); o.location -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)); kinds.append((cl, hi.z - lo.z))
    for mt in o.data.materials:                       # summer steppe: straw, not lawn green
        nt = mt.node_tree; bs = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if bs and bs.inputs['Base Color'].links:
            src = bs.inputs['Base Color'].links[0].from_socket; hs = nt.nodes.new('ShaderNodeHueSaturation')
            hs.inputs['Saturation'].default_value = 0.35; hs.inputs['Hue'].default_value = 0.46; hs.inputs['Value'].default_value = 1.25
            nt.links.new(src, hs.inputs['Color']); nt.links.new(hs.outputs['Color'], bs.inputs['Base Color'])
for o in [o for o in bpy.data.objects if o not in before and o.type != 'MESH']: bpy.data.objects.remove(o, do_unlink=True)
rng = random.Random(1957)
for i in range(int(arg('--grass', default=7000))):
    r = math.sqrt(rng.uniform(47 ** 2, 220 ** 2)); a = rng.uniform(0, 2 * math.pi); x, y = r * math.cos(a), r * math.sin(a)
    if abs(x) < PAD / 2 + 1 and abs(y) < PAD / 2 + 1: continue
    cl, h0 = rng.choice(kinds); h = rng.uniform(0.25, 0.6)
    e = bpy.data.objects.new('g', None); e.instance_type = 'COLLECTION'; e.instance_collection = cl
    e.location = (x, y, 0); e.rotation_euler = (0, 0, rng.uniform(0, 6.28)); e.scale = (h / h0,) * 3; sc.collection.objects.link(e)

# ---------- people for scale: launch crew in dark work suits and caps (simple figures, ~25-60 px tall on screen)
SUIT = C.mat('Suit', (0.10, 0.11, 0.12), 0.85); SUIT2 = C.mat('Suit2', (0.20, 0.21, 0.19), 0.85); SKIN = C.mat('Skin', (0.55, 0.38, 0.30), 0.6)
plib = bpy.data.collections.new('PeopleLib'); sc.collection.children.link(plib); plib.hide_render = True; plib.hide_viewport = True
def figure(name, suit, arm_up=0.0, step=0.0):
    col = bpy.data.collections.new(name); plib.children.link(col)
    def put(o):
        for uc in list(o.users_collection): uc.objects.unlink(o)
        col.objects.link(o); return o
    for sx, ph in ((-1, step), (1, -step)):                       # legs
        put(C.cyl('Leg', (sx * 0.10, ph * 0.18, 0.0), (sx * 0.10, 0, 0.86), 0.075, suit, 10, 0.085))
        put(C.cyl('Boot', (sx * 0.10, ph * 0.18 + 0.05, 0.0), (sx * 0.10, ph * 0.18 - 0.06, 0.0), 0.06, SUIT, 8))
    put(C.cyl('Torso', (0, 0, 0.84), (0, 0, 1.42), 0.17, suit, 14, 0.2))
    put(C.cyl('Neck', (0, 0, 1.42), (0, 0, 1.50), 0.05, SKIN, 8))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.105, location=(0, 0, 1.6)); put(bpy.context.object).data.materials.append(SKIN)
    put(C.cyl('Cap', (0, 0, 1.65), (0, 0.02, 1.72), 0.112, suit, 12, 0.1))
    for sx in (-1, 1):                                            # arms (one raised = pointing / checking)
        up = arm_up if sx > 0 else 0.0
        put(C.cyl('Arm', (sx * 0.22, 0, 1.40), (sx * (0.26 + 0.25 * up), -0.35 * up, 1.40 - 0.58 * (1 - up) + 0.35 * up), 0.05, suit, 8))
    return col
POSES = [figure('P0', SUIT), figure('P1', SUIT2, step=1.0), figure('P2', SUIT, arm_up=0.9), figure('P3', SUIT2), figure('P4', SUIT, step=-0.7)]
CREW = [(-13.5, -9.5, 200), (-14.6, -8.2, 160), (-12.4, -3.8, 250, 2), (-11.0, 11.5, 300), (11.5, -11.2, 20, 1), (12.8, -12.4, 95),
        (14.2, 2.0, 270, 2), (10.6, 12.4, 140, 4), (-20.0, -9.0, 30), (-19.2, -10.2, 300, 1), (3.0, 14.5, 180)]   # keep >= ~12 m from the cameras: up close the simple figures read as mannequins
for i, c in enumerate(CREW):
    x, y, az = c[0], c[1], c[2]; pz = POSES[c[3]] if len(c) > 3 else POSES[i % 2 * 3]
    e = bpy.data.objects.new('man', None); e.instance_type = 'COLLECTION'; e.instance_collection = pz
    e.location = (x, y, 0.0); e.rotation_euler = (0, 0, math.radians(az)); s_ = rng.uniform(0.95, 1.05); e.scale = (s_, s_, s_); sc.collection.objects.link(e)

# ---------- launch (shot L, scene 3.3): 21 Aug 1957 lift-off. The V-2 and the crew were scale props: gone.
# Kinematics: thrust at sea level ~398 tf (core 75 + 4 x 81) on ~270 t -> a = g (398/270 - 1) ~ 4.6 m/s^2 [E].
# Ignition (preliminary) T_IGN, main stage T_MAIN, booms released when the rocket lifts at T_LIFT, swing out ~40 deg.
T_IGN, T_MAIN, T_LIFT, A_UP = (316.25, 317.0, 317.75, 4.6) if SHOT == 'N' else (219.9, 220.9, 221.8, 4.6)
if SHOT == 'VL': T_IGN, T_MAIN, T_LIFT, A_UP = 359.4, 360.0, 360.8, 4.0     # Vostok-K ~287 t, 'Poyekhali' at lift-off [E]   # N: 8K71PS ~267 t, same engines [E]
def rise(T): return 0.0 if T < T_LIFT else 0.5 * A_UP * (T - T_LIFT) ** 2
def thrust(T):
    if T < T_IGN: return 0.0
    if T < T_MAIN: return 0.35 * min(1.0, (T - T_IGN) / 0.35)
    return 0.35 + 0.65 * min(1.0, (T - T_MAIN) / 0.7)
def boom_ang(T): u = min(1.0, max(0.0, (T - T_LIFT + 0.15) / 1.6)); return math.radians(42.0) * u * u * (3 - 2 * u)
TV = []
def tval(nt, fn):
    n = nt.nodes.new('ShaderNodeValue'); TV.append((n, fn)); return n.outputs[0]
if SHOT in ('V', 'W'):
    for o in [v] + list(v.children_recursive) + [o for o in sc.objects if o.name.startswith(('V2Table', 'V2Leg', 'Counterweight', 'CWBolt') + (('man',) if SHOT == 'W' else ()))]: o.hide_render = True
if SHOT in ('L', 'N', 'S', 'VL'):
    for o in [v] + list(v.children_recursive) + [o for o in sc.objects if o.name.startswith(('V2', 'man'))]: o.hide_render = True
    sc.cycles.volume_bounces = 2; sc.cycles.volume_step_rate = 1.0; sc.cycles.volume_max_steps = 256
    bpy.context.view_layer.update()
    blocks = {}                                          # nozzle clusters: core '_A_' and strap-ons '_SO{k}_'
    for o in rocket.children_recursive:
        if '_Main' not in o.name: continue
        key = o.name.split('_Main')[0]
        blocks.setdefault(key, []).extend([o.matrix_world @ Vector(c) for c in o.bound_box])
    def flame(name, cx, cy, z0, R0, LF):
        """kerosene/LOX: long yellow-white luminous jet, orange edges, a little soot; down from the nozzle plane."""
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=1, depth=1); f = bpy.context.object; f.name = name
        f.scale = (R0 * 3.2, R0 * 3.2, LF); f.location = (cx, cy, z0 - LF / 2 + 0.05)
        bpy.context.view_layer.update()
        mw = f.matrix_world.copy(); f.parent = rocket; f.matrix_world = mw
        m, nt = node_mat(name + 'Vol'); f.data.materials.append(m)
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (R0 * 3.2, R0 * 3.2, LF)
        nt.links.new(tc.outputs['Object'], mp.inputs[0]); s_ = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(mp.outputs[0], s_.inputs[0])
        d = M(nt, 'SUBTRACT', LF / 2, s_.outputs['Z'])
        r = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', s_.outputs['X'], s_.outputs['X']), M(nt, 'MULTIPLY', s_.outputs['Y'], s_.outputs['Y'])))
        k = tval(nt, thrust)
        n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 0.9; n4.inputs['Detail'].default_value = 5
        cx_ = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(s_.outputs['X'], cx_.inputs[0]); nt.links.new(s_.outputs['Y'], cx_.inputs[1])
        nt.links.new(M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', d, tval(nt, lambda t: t * 45)), 0.3), cx_.inputs[2])
        nt.links.new(cx_.outputs[0], n4.inputs['Vector']); nt.links.new(tval(nt, lambda t: t * 3.0), n4.inputs['W'])
        turb = M(nt, 'SUBTRACT', n4.outputs['Fac'], 0.5)
        length = M(nt, 'MULTIPLY', k, LF * 0.9)
        rad = M(nt, 'ADD', M(nt, 'MULTIPLY', R0, M(nt, 'ADD', 1.0, M(nt, 'MULTIPLY', d, 0.06))), M(nt, 'MULTIPLY', turb, 0.6))
        core = M(nt, 'MAXIMUM', 0, M(nt, 'SUBTRACT', 1, M(nt, 'DIVIDE', r, M(nt, 'MULTIPLY', rad, M(nt, 'ADD', 0.5, k)))))
        along = M(nt, 'MAXIMUM', 0, M(nt, 'SUBTRACT', 1, M(nt, 'DIVIDE', d, M(nt, 'ADD', length, M(nt, 'MULTIPLY', turb, 6.0)))))
        heat = M(nt, 'MULTIPLY', M(nt, 'POWER', core, 1.2), M(nt, 'POWER', along, 0.9))
        pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (0.3, 0.28, 0.26, 1)
        nt.links.new(M(nt, 'MULTIPLY', heat, 0.12), pv.inputs['Density'])
        ec = nt.nodes.new('ShaderNodeMix'); ec.data_type = 'RGBA'; ec.inputs['A'].default_value = (1.0, 0.42, 0.10, 1); ec.inputs['B'].default_value = (1.0, 0.88, 0.66, 1)
        nt.links.new(M(nt, 'POWER', heat, 0.6), ec.inputs['Factor']); nt.links.new(ec.outputs['Result'], pv.inputs['Emission Color'])
        nt.links.new(M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', heat, k), arg('--fgain', default=160.0)), pv.inputs['Emission Strength'])
        o_ = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs[0], o_.inputs['Volume'])
    for key, pts in blocks.items():
        cx = sum(p.x for p in pts) / len(pts); cy = sum(p.y for p in pts) / len(pts); z0 = min(p.z for p in pts)
        R0 = max(math.hypot(p.x - cx, p.y - cy) for p in pts) * 0.55
        print('BLOCK', key, round(cx, 2), round(cy, 2), round(z0, 2), round(R0, 2), flush=True)
        flame('Flame' + key.split('_')[-1], cx, cy, z0, R0, 42.0)
    fl_ = bpy.data.lights.new('FlameLight', 'POINT'); fl_.color = (1.0, 0.66, 0.35); fl_.shadow_soft_size = 4.0
    FL = bpy.data.objects.new('FlameLight', fl_); sc.collection.objects.link(FL); FL.parent = rocket; FL.location = (0, 0, -5)
    pl_ = bpy.data.lights.new('PitFire', 'POINT'); pl_.color = (1.0, 0.6, 0.3); pl_.shadow_soft_size = 8.0
    PF = bpy.data.objects.new('PitFire', pl_); sc.collection.objects.link(PF); PF.location = (0, -14, -12)
    # exhaust cloud: the jet hits the deflector, gas + dust boil out of the open trench to the south and climb
    CB = (-90.0, 90.0, -170.0, 40.0, -3.0, 85.0)
    bpy.ops.mesh.primitive_cube_add(size=1); c_ = bpy.context.object; c_.name = 'ExhaustCloud'
    c_.location = ((CB[0] + CB[1]) / 2, (CB[2] + CB[3]) / 2, (CB[4] + CB[5]) / 2); c_.scale = (CB[1] - CB[0], CB[3] - CB[2], CB[5] - CB[4])
    m, nt = node_mat('ExhaustVol'); c_.data.materials.append(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = c_.scale; mp.inputs['Location'].default_value = c_.location
    nt.links.new(tc.outputs['Object'], mp.inputs[0]); s_ = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(mp.outputs[0], s_.inputs[0])
    age = tval(nt, lambda t: max(0.0, t - T_IGN - 0.3))
    x = M(nt, 'SUBTRACT', s_.outputs['X'], M(nt, 'MULTIPLY', age, 2.0))                                # light westerly: drifts east
    y = M(nt, 'SUBTRACT', s_.outputs['Y'], M(nt, 'SUBTRACT', -26.0, M(nt, 'MULTIPLY', age, 9.0)))     # source walks south out of the trench
    z = s_.outputs['Z']
    n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 0.05; n4.inputs['Detail'].default_value = 7; n4.inputs['Roughness'].default_value = 0.62
    nt.links.new(mp.outputs[0], n4.inputs['Vector']); nt.links.new(tval(nt, lambda t: 0.18 * t), n4.inputs['W'])
    turb = M(nt, 'SUBTRACT', n4.outputs['Fac'], 0.5)
    R_ = M(nt, 'ADD', 4.0, M(nt, 'MULTIPLY', M(nt, 'POWER', M(nt, 'ADD', age, 0.01), 0.8), 11.0))
    Hc = M(nt, 'ADD', 2.0, M(nt, 'MULTIPLY', R_, 0.75))
    yy = M(nt, 'MULTIPLY', y, 0.7)
    rr = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', x, x), M(nt, 'MULTIPLY', yy, yy)))
    shape = M(nt, 'SUBTRACT', 1.0, M(nt, 'ADD', M(nt, 'DIVIDE', rr, R_), M(nt, 'POWER', M(nt, 'DIVIDE', M(nt, 'MAXIMUM', 0, z), Hc), 1.5)))
    dens = M(nt, 'MAXIMUM', 0, M(nt, 'ADD', shape, M(nt, 'MULTIPLY', turb, 1.5)))
    dens = M(nt, 'MULTIPLY', M(nt, 'MINIMUM', 1.0, M(nt, 'MULTIPLY', dens, 3.0)), tval(nt, lambda t: min(1.0, max(0.0, t - T_IGN - 0.3) / 0.6) * arg('--cdens', default=0.9)))
    pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (0.70, 0.66, 0.60, 1); pv.inputs['Anisotropy'].default_value = 0.3
    nt.links.new(dens, pv.inputs['Density'])
    o_ = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs[0], o_.inputs['Volume'])

# ---------- cameras
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_width = 36; cam.data.clip_start = 0.1; cam.data.clip_end = 9000
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def shot(T):
    if SHOT == 'A':                                   # low, south-west of the pad; tilt from the engines to the nose
        u = ss((T - 202.8) / 4.4); pos = Vector((19.5 - 1.5 * u, -23.0 + 1.0 * u, 0.9)); aim = Vector((0, 0, 4.5 + 22.5 * u)); lens = 24
    elif SHOT == 'B':                                 # pit floor, looking up at the engine cluster, slow turn
        u = (T - 207.6) / 6.0; pos = Vector((1.5, -10.5, -14.5)); aim = Vector((0, 0, 0.5)); lens = 22
        d = aim - pos; q = d.to_track_quat('-Z', 'Y') @ __import__('mathutils').Quaternion((0, 0, 1), math.radians(-12 * u))
        return pos, q.to_euler(), lens
    elif SHOT == 'N':                                 # night, 320 m south-west with the Moon behind the camera; the climb and the lit cloud
        u = ss((T - 315.9) / 4.4); pos = Vector((-185.0, -262.0, 3.0)); aim = Vector((0, 0, 15.5 + 0.8 * rise(T) + 1.5 * u)); lens = 105
    elif SHOT == 'L':                                 # 600 m north-west, long lens like the newsreel cameras, slow tilt with the climb
        pos = Vector((-430.0, 415.0, 4.0)); aim = Vector((0, -8.0, 26.0 + 0.85 * rise(T))); lens = 135
    elif SHOT == 'V':                                 # CDKG-02 5.1: morning of 12 Apr 1961, low from the south-east (sun behind the camera), slow push in
        u = ss((T - 337.0) / 19.2); pos = Vector((48.0 - 9.0 * u, -78.0 + 14.0 * u, 1.8)); aim = Vector((0, 0, 19.5 + 1.0 * u)); lens = 32
    elif SHOT == 'W':                                 # CDKG-02 6.2: the ICBM with its 5.5 t warhead: from the foot of the rocket up to the nose cone
        u = ss((T - 479.4) / 13.3); pos = Vector((10.0 - 2.0 * u, -26.0 + 5.0 * u, 1.6)); aim = Vector((0, 0, 9.0 + 15.0 * u)); lens = 26.0 + 4.0 * u
    elif SHOT == 'VL':                                # CDKG-02 5.1: lift-off, long lens from the south-east like the 1961 film cameras
        pos = Vector((330.0, -470.0, 4.0)); aim = Vector((0, -6.0, 21.0 + 0.9 * rise(T))); lens = 175
    elif SHOT == 'S':                                 # scene 6.2: the same pad, R-7 then its descendant Soyuz (two renders, same camera, dissolve)
        u = ss((T - 458.64) / 19.3); pos = Vector((70.0 - 6.0 * u, -100.0 + 8.0 * u, 2.2)); aim = Vector((0, 0, 21.0 + 1.5 * u)); lens = 40
    else:                                             # wide from the east-south-east, slow pull back: both rockets at one distance
        u = ss((T - 213.6) / 6.3); mid = (Vector((0, 0, 0)) + V2_AT) / 2
        pos = mid + Vector((-6.0, -44.0 - 10.0 * u, 1.7)); aim = mid + Vector((0, 0, 11.0)); lens = 35
    d = aim - pos; return pos, d.to_track_quat('-Z', 'Y').to_euler(), lens

for f in FRAMES:
    if os.path.exists(f['out']): continue
    if SHOT in ('L', 'N', 'VL'):
        T = f['T']; rocket.location = (0, 0, 0.6 + rise(T))
        for n_, fn in TV: n_.outputs[0].default_value = fn(T)
        for pv_, ax in PIVOTS: pv_.rotation_quaternion = __import__('mathutils').Quaternion(ax, boom_ang(T))
        k_ = thrust(T); FL.data.energy = arg('--flE', default=2.5e6) * k_; PF.data.energy = arg('--pfE', default=4.0e6) * k_ * max(0.2, 1 - rise(T) / 40)
    p, e, L = shot(f['T']); cam.location = p; cam.rotation_euler = e; cam.data.lens = L
    sc.render.filepath = f['out']; bpy.ops.render.render(write_still=True); print('WROTE', f['out'], flush=True)
