"""V-2 launch from a woodland road (Wassenaar near The Hague, first London attack 8 Sep 1944 ~18:37 local).
World: metres, +X east, +Y north, +Z up; firing table (Brennstand) at the origin on a gravel road running east-west.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/v2_launch.py -- (--t 4.0 --out x.png | --frames f.json) [--res W H] [--spp N] [--shot A]

Time T (s): 0 ignition of the 8 t preliminary stage (rocket stays on the table, orange flame, smoke and dust),
T_MAIN main stage (25 t), lift-off when thrust > weight; then constant ~9.4 m/s^2 vertical climb (12.8 t, 25 t thrust).
Sun at the computed position for 16:37 UTC, 52.14 N 4.40 E: elevation 15.5 deg, azimuth 255 deg.
Trees: Poly Haven CC0 scans (pine_tree_01, fir_tree_01, fir_sapling_medium, fern, grass) instanced, cleared round the
table and along the road. Assets: --assets (default videos/CDKG/CDKG-01/assets/dl)."""
import bpy, math, sys, os, json, random
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'lib3d', 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=4.0), 'out': arg('--out', default='v2.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int); SHOT = arg('--shot', default='A', cast=str)
ASSETS = arg('--assets', default=os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-01', 'assets', 'dl'), cast=str)
TREES = arg('--trees', default=1.0)

# ---------- kinematics (A-4 handbook: preliminary stage ~8 t, main stage 25 t, lift-off mass 12.8 t)
T_MAIN, M0, F_MAIN, G = 2.6, 12.8e3, 25.0e3 * 9.81, 9.81
T_LIFT = T_MAIN + 0.6                                  # chamber pressure build-up
A_UP = F_MAIN / M0 - G
def height(t): return 0.0 if t < T_LIFT else 0.5 * A_UP * (t - T_LIFT) ** 2
def thrust(t):                                          # 0..1 flame strength
    if t < 0: return 0.0
    if t < T_MAIN: return 0.32 * min(1.0, t / 0.4)
    return 0.32 + 0.68 * min(1.0, (t - T_MAIN) / 0.6)

# ---------- scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.volume_bounces = 2
sc.cycles.volume_step_rate = 1.0; sc.cycles.volume_max_steps = 256
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=-3.0)
sc.render.film_transparent = False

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
TV = []
def tval(nt, fn):
    n = nt.nodes.new('ShaderNodeValue'); TV.append((n, fn)); return n.outputs[0]

# sky: Nishita with the computed Sun
SUN_EL, SUN_AZ = math.radians(15.5), math.radians(255.0)
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; wn = w.node_tree
for n in list(wn.nodes): wn.nodes.remove(n)
sky = wn.nodes.new('ShaderNodeTexSky')
types = [i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]
sky.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in types else 'NISHITA'
sky.sun_elevation = SUN_EL; sky.sun_rotation = SUN_AZ   # same convention as saturn-launch/launch.py (checked against the lamp shadows)
sky.sun_intensity = 0.6; sky.aerosol_density = 1.6
bg = wn.nodes.new('ShaderNodeBackground'); out = wn.nodes.new('ShaderNodeOutputWorld')
wn.links.new(sky.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], out.inputs[0])
# explicit sun lamp at the same direction (the sky's disc is not a light in every Blender build)
sun_dir = Vector((math.sin(SUN_AZ) * math.cos(SUN_EL), math.cos(SUN_AZ) * math.cos(SUN_EL), math.sin(SUN_EL)))   # toward the Sun
sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sunE', default=4.0); sl.angle = math.radians(0.6); sl.color = (1.0, 0.86, 0.70)
so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so); so.rotation_euler = (-sun_dir).to_track_quat('-Z', 'Y').to_euler()

# ---------- ground: forest floor with a gravel road along X, slight undulation
def tex_mat(name, folder, scale):
    m, nt = node_mat(name); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / scale,) * 3
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    def img(fn, col):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(ASSETS, folder, fn))
        if not col: t.image.colorspace_settings.name = 'Non-Color'
        nt.links.new(mp.outputs[0], t.inputs[0]); return t
    return m, nt, b, o, img, tc
m_ground, nt, b, o, img, tc = tex_mat('Ground', 'forest_ground_04', 3.0)
d1 = img('Diffuse.jpg', True); r1 = img('Rough.jpg', False); n1 = img('nor_gl.jpg', False)
g_road = nt.nodes.new('ShaderNodeTexImage'); g_road.image = bpy.data.images.load(os.path.join(ASSETS, 'gravel_floor_02', 'Diffuse.jpg'))
mp2 = nt.nodes.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (1 / 2.5,) * 3; nt.links.new(tc.outputs['Object'], mp2.inputs[0]); nt.links.new(mp2.outputs[0], g_road.inputs[0])
sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.4; nt.links.new(tc.outputs['Object'], nz.inputs[0])
# road mask: |y| < 3.2 m, wavy edge; plus the cleared pad (r < 9 m) gravel
ry = M(nt, 'ABSOLUTE', sep.outputs['Y']); rr = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', sep.outputs['X'], sep.outputs['X']), M(nt, 'MULTIPLY', sep.outputs['Y'], sep.outputs['Y'])))
edge = M(nt, 'MULTIPLY', nz.outputs['Fac'], 1.6)
road = M(nt, 'MAXIMUM', M(nt, 'LESS_THAN', M(nt, 'ADD', ry, edge), 3.9), M(nt, 'LESS_THAN', M(nt, 'ADD', rr, edge), 9.5))
mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; nt.links.new(road, mx.inputs['Factor'])
gm = nt.nodes.new('ShaderNodeMix'); gm.data_type = 'RGBA'; gm.blend_type = 'MULTIPLY'; gm.inputs['Factor'].default_value = 1.0
nt.links.new(g_road.outputs['Color'], gm.inputs['A']); gm.inputs['B'].default_value = (0.42, 0.40, 0.36, 1)   # packed sandy gravel, damp: darker than the scan
nt.links.new(d1.outputs['Color'], mx.inputs['A']); nt.links.new(gm.outputs['Result'], mx.inputs['B'])
nt.links.new(mx.outputs['Result'], b.inputs['Base Color']); nt.links.new(M(nt, 'MAXIMUM', r1.outputs['Color'], 0.88), b.inputs['Roughness'])
nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n1.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
nt.links.new(b.outputs[0], o.inputs['Surface'])
bpy.ops.mesh.primitive_grid_add(x_subdivisions=200, y_subdivisions=200, size=1400)
ground = bpy.context.object; ground.name = 'Ground'; ground.data.materials.append(m_ground)
for v in ground.data.vertices:   # gentle dune-sand undulation away from the road (Wassenaar lies in old dunes)
    x, y = v.co.x, v.co.y; k = min(1.0, max(0.0, (abs(y) - 8) / 30)) * min(1.0, max(0.0, (math.hypot(x, y) - 14) / 30))
    v.co.z = k * (1.2 * math.sin(x * 0.031 + 1.3) * math.sin(y * 0.027) + 0.6 * math.sin(x * 0.083 + y * 0.061))
for p in ground.data.polygons: p.use_smooth = True
def ground_z(x, y):
    k = min(1.0, max(0.0, (abs(y) - 8) / 30)) * min(1.0, max(0.0, (math.hypot(x, y) - 14) / 30))
    return k * (1.2 * math.sin(x * 0.031 + 1.3) * math.sin(y * 0.027) + 0.6 * math.sin(x * 0.083 + y * 0.061))

# ---------- firing table (Brennstand): ring on four splayed legs, blast-deflector cone, base plate
import common as C
steel = C.weather(C.mat('Table', (0.22, 0.23, 0.21), 0.55, 0.6), scale=3, amount=0.4, dark=(0.08, 0.08, 0.07))
TABLE_TOP = 1.35
tab = bpy.data.objects.new('Brennstand', None); sc.collection.objects.link(tab)
def link(o):
    sc.collection.objects.link(o); o.parent = tab; return o
link(C.lathe('TableRing', [(1.0, TABLE_TOP - 0.14), (1.42, TABLE_TOP - 0.14), (1.42, TABLE_TOP), (1.0, TABLE_TOP)], 96)).data.materials.append(steel)
link(C.lathe('Deflector', [(1.05, 0.03), (0.75, 0.25), (0.25, 0.75), (0.0, 0.95)], 64)).data.materials.append(steel)
link(C.lathe('BasePlate', [(0.0, 0.0), (2.2, 0.0), (2.2, 0.04), (0.0, 0.04)], 4)).data.materials.append(steel)
for k in range(4):
    a = math.radians(45 + 90 * k); ca, sa = math.cos(a), math.sin(a)
    link(C.cyl(f'Leg{k}', (2.0 * ca, 2.0 * sa, 0.04), (1.25 * ca, 1.25 * sa, TABLE_TOP - 0.1), 0.09, steel, 16))
    link(C.cyl(f'Foot{k}', (2.0 * ca, 2.0 * sa, 0.0), (2.0 * ca, 2.0 * sa, 0.08), 0.22, steel, 16))
    link(C.cyl(f'Jack{k}', (1.28 * ca, 1.28 * sa, TABLE_TOP - 0.1), (1.28 * ca, 1.28 * sa, TABLE_TOP + 0.02), 0.07, steel, 12))

# ---------- rocket
import v2
rocket = v2.build(scheme='olive')
bpy.context.view_layer.update()
zmin = min((o.matrix_world @ Vector(c)).z for o in rocket.children_recursive if o.type == 'MESH' for c in o.bound_box)
REST = TABLE_TOP - zmin + 0.01          # tail ring sits on the table jacks
rocket.rotation_euler = (0, 0, math.radians(45))  # fins between the legs

# ---------- flame: emissive volume below the nozzle exit (local -Z), alcohol/LOX: yellow-white core, little soot
def flame():
    LF = 16.0
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=1, depth=1); f = bpy.context.object; f.name = 'Flame'
    f.scale = (2.2, 2.2, LF); f.location = (0, 0, -LF / 2 + 0.05); f.parent = rocket
    m, nt = node_mat('FlameVol'); f.data.materials.append(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2.2, 2.2, LF)
    nt.links.new(tc.outputs['Object'], mp.inputs[0]); s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(mp.outputs[0], s.inputs[0])
    d = M(nt, 'SUBTRACT', LF / 2, s.outputs['Z'])                    # metres below the exit
    r = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', s.outputs['X'], s.outputs['X']), M(nt, 'MULTIPLY', s.outputs['Y'], s.outputs['Y'])))
    k = tval(nt, thrust)
    n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 1.3; n4.inputs['Detail'].default_value = 5
    cx = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(s.outputs['X'], cx.inputs[0]); nt.links.new(s.outputs['Y'], cx.inputs[1])
    nt.links.new(M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', d, tval(nt, lambda t: t * 40)), 0.35), cx.inputs[2])
    nt.links.new(cx.outputs[0], n4.inputs['Vector']); nt.links.new(tval(nt, lambda t: t * 3.0), n4.inputs['W'])
    turb = M(nt, 'SUBTRACT', n4.outputs['Fac'], 0.5)
    length = M(nt, 'MULTIPLY', k, LF * 0.95)                          # flame length grows with thrust
    taper = M(nt, 'MAXIMUM', 0.25, M(nt, 'SUBTRACT', 1.0, M(nt, 'MULTIPLY', M(nt, 'DIVIDE', d, M(nt, 'ADD', length, 0.5)), 0.75)))
    rad = M(nt, 'ADD', M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', 0.5, M(nt, 'ADD', 1.0, M(nt, 'MULTIPLY', d, 0.10))), taper), M(nt, 'MULTIPLY', turb, 0.3))
    core = M(nt, 'MAXIMUM', 0, M(nt, 'SUBTRACT', 1, M(nt, 'DIVIDE', r, M(nt, 'MULTIPLY', rad, M(nt, 'ADD', 0.6, k)))))
    along = M(nt, 'MAXIMUM', 0, M(nt, 'SUBTRACT', 1, M(nt, 'DIVIDE', d, M(nt, 'ADD', length, M(nt, 'MULTIPLY', turb, 4.0)))))
    diam = M(nt, 'ADD', 0.72, M(nt, 'MULTIPLY', M(nt, 'COSINE', M(nt, 'MULTIPLY', d, 2 * math.pi / 1.7)), M(nt, 'MULTIPLY', 0.28, M(nt, 'MAXIMUM', 0, M(nt, 'SUBTRACT', 1, M(nt, 'DIVIDE', d, 7.0))))))   # faint shock diamonds near the exit
    heat = M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', M(nt, 'POWER', core, 1.3), M(nt, 'POWER', along, 1.1)), diam)
    pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (0.4, 0.38, 0.35, 1)
    nt.links.new(M(nt, 'MULTIPLY', heat, 0.15), pv.inputs['Density'])
    ec = nt.nodes.new('ShaderNodeMix'); ec.data_type = 'RGBA'; ec.inputs['A'].default_value = (1.0, 0.45, 0.12, 1); ec.inputs['B'].default_value = (1.0, 0.86, 0.62, 1)
    nt.links.new(M(nt, 'POWER', heat, 0.6), ec.inputs['Factor']); nt.links.new(ec.outputs['Result'], pv.inputs['Emission Color'])
    nt.links.new(M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', heat, k), arg('--fgain', default=180.0)), pv.inputs['Emission Strength'])
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs[0], o.inputs['Volume'])
    pl = bpy.data.lights.new('FlameLight', 'POINT'); pl.color = (1.0, 0.7, 0.4); pl.shadow_soft_size = 2.0
    lo = bpy.data.objects.new('FlameLight', pl); sc.collection.objects.link(lo); lo.parent = rocket; lo.location = (0, 0, -3)
    return pl
flame_light = flame()

# ---------- ground cloud: dust + steam thrown sideways by the deflector, grows and drifts east with the wind
def cloud():
    R = 40.0
    bpy.ops.mesh.primitive_cube_add(size=1); c = bpy.context.object; c.name = 'GroundCloud'
    c.scale = (2 * R, 2 * R, 27); c.location = (6, 0, 12.5)   # bottom 1 m below ground: a face coplanar with the ground shows a dark see-through patch
    m, nt = node_mat('CloudVol'); c.data.materials.append(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2 * R, 2 * R, 27)
    mp.inputs['Location'].default_value = (6, 0, 12.5); nt.links.new(tc.outputs['Object'], mp.inputs[0])
    s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(mp.outputs[0], s.inputs[0])
    x = M(nt, 'SUBTRACT', s.outputs['X'], tval(nt, lambda t: 1.5 * max(0, t))); y = s.outputs['Y']; z = s.outputs['Z']
    age = tval(nt, lambda t: max(0.0, t))
    rad = M(nt, 'MULTIPLY', M(nt, 'POWER', M(nt, 'ADD', age, 0.05), 0.55), M(nt, 'MULTIPLY', tval(nt, lambda t: 0.45 + 0.55 * min(1, max(0, (t - T_MAIN) / 2))), 9.0))
    rr = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', x, x), M(nt, 'MULTIPLY', y, y)))
    hgt = M(nt, 'ADD', 1.0, M(nt, 'MULTIPLY', rad, 0.32))
    n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 0.16; n4.inputs['Detail'].default_value = 6; n4.inputs['Roughness'].default_value = 0.6
    nt.links.new(mp.outputs[0], n4.inputs['Vector']); nt.links.new(tval(nt, lambda t: 0.25 * t), n4.inputs['W'])
    turb = M(nt, 'SUBTRACT', n4.outputs['Fac'], 0.5)
    # torus-ish skirt: densest near the ground ring that runs outward, billowing upward
    shape = M(nt, 'SUBTRACT', 1.0, M(nt, 'ADD', M(nt, 'DIVIDE', rr, rad), M(nt, 'DIVIDE', z, hgt)))
    dens = M(nt, 'MAXIMUM', 0, M(nt, 'ADD', shape, M(nt, 'MULTIPLY', turb, 1.4)))
    dens = M(nt, 'MULTIPLY', M(nt, 'MINIMUM', 1.0, M(nt, 'MULTIPLY', dens, 3.0)), tval(nt, lambda t: 0.0 if t <= 0 else min(1.0, t / 0.8) * arg('--cdens', default=1.6)))
    pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (0.78, 0.74, 0.68, 1); pv.inputs['Anisotropy'].default_value = 0.3
    nt.links.new(dens, pv.inputs['Density'])
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs[0], o.inputs['Volume'])
cloud()

# ---------- trees and undergrowth (instances of the scans, each variant normalised to its own collection)
lib = bpy.data.collections.new('VegLib'); sc.collection.children.link(lib); lib.hide_render = True; lib.hide_viewport = True
def variants(aid):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, aid, aid + '.gltf'))
    new = [o for o in bpy.data.objects if o not in before]
    out = []
    for o in [o for o in new if o.type == 'MESH']:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
        pts = [mw @ Vector(c) for c in o.bound_box]
        lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
        cl = bpy.data.collections.new(o.name); lib.children.link(cl)
        for u in list(o.users_collection): u.objects.unlink(o)
        cl.objects.link(o); o.location -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
        out.append((cl, hi.z - lo.z))
    for o in new:
        if o.type != 'MESH' and o.name in bpy.data.objects: bpy.data.objects.remove(o, do_unlink=True)
    return out
rng = random.Random(1944)
def scatter(kinds, n, rmin, rmax, road_clear, hrange, cam_bias=None):
    placed = 0; tries = 0
    while placed < n and tries < n * 20:
        tries += 1
        r = math.sqrt(rng.uniform(rmin ** 2, rmax ** 2)); a = rng.uniform(0, 2 * math.pi); x, y = r * math.cos(a), r * math.sin(a)
        if abs(y) < road_clear or math.hypot(x, y) < rmin: continue
        if cam_bias and math.hypot(x - cam_bias[0], y - cam_bias[1]) > cam_bias[2]: continue
        cl, h0 = rng.choice(kinds); h = rng.uniform(*hrange)
        e = bpy.data.objects.new('i', None); e.instance_type = 'COLLECTION'; e.instance_collection = cl
        e.location = (x, y, ground_z(x, y) - 0.05); e.rotation_euler = (0, 0, rng.uniform(0, 2 * math.pi)); e.scale = (h / h0,) * 3
        sc.collection.objects.link(e); placed += 1

SHOTS = {   # camera position, lens (mm) and look-at height as functions of T
    'A': dict(pos=(-52.0, -1.6, 1.7), lens=30.0),      # on the road west of the table, Sun behind the camera, wood both sides
    'B': dict(pos=(-260.0, -140.0, 2.0), lens=85.0),   # long lens across the wood: rocket rises above the treetops
}
CAM = SHOTS[SHOT]
if TREES > 0:
    pines = variants('pine_tree_01'); firs = variants('fir_tree_01'); saps = variants('fir_sapling_medium')
    ferns = variants('fern_02'); grass = variants('grass_medium_01')
    tall = pines + pines + firs
    scatter(tall, int(1400 * TREES), 13, 120, 5.5, (16, 25))          # dense wood enclosing the clearing
    scatter(tall, int(2600 * TREES), 120, 600, 5.5, (16, 25))
    scatter(saps, int(700 * TREES), 11, 160, 4.5, (2.5, 7))
    cx, cy = CAM['pos'][0], CAM['pos'][1]
    scatter(ferns, int(500 * TREES), 12, 120, 4.5, (0.3, 0.6), (cx, cy, 45))
    scatter(grass, int(9000 * TREES), 5, 120, 0.0, (0.25, 0.55), (cx, cy, 45))
    # clear a sight-line: drop tall instances between the camera and the table
    v = Vector((-cx, -cy, 0)).normalized(); L = Vector((cx, cy, 0)).length
    for e in [o for o in sc.collection.objects if o.instance_type == 'COLLECTION']:
        p = Vector((e.location.x - cx, e.location.y - cy, 0)); t = p.dot(v)
        if 3 < t < L - 4 and (p - v * t).length < 2.0 + 0.10 * t and e.scale.x * 20 > 2: bpy.data.objects.remove(e, do_unlink=True)

cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = CAM['lens']; cam.data.sensor_width = 36; cam.data.clip_end = 5000
cam.location = (CAM['pos'][0], CAM['pos'][1], ground_z(*CAM['pos'][:2]) + CAM['pos'][2])

def set_time(T):
    for n, fn in TV: n.outputs[0].default_value = fn(T)
    h = height(T); rocket.location = (0, 0, REST + h)
    flame_light.energy = 2.0e5 * thrust(T)
    aim = Vector((0, 0, REST + h + 5.0 if SHOT == 'A' else REST + h + 7))
    if SHOT == 'A': aim.z = max(9.0, aim.z * 0.85)
    d = aim - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

for f in FRAMES:
    if os.path.exists(f['out']): continue
    set_time(f['T']); sc.render.filepath = f['out']
    bpy.ops.render.render(write_still=True); print('WROTE', f['out'], flush=True)
