"""A farm on the Nebraska plains at dawn, 15 Oct 1957 ~11:59:56 UTC (05:59 local): someone looks up and sees a moving
light, the R-7 core stage in sunlight 420 km up (CDKG-01 scene 4.4 shot A, 331.65-335.1; geometry in us_pass_path.py).
Sun -10.1 deg below the eastern horizon (nautical twilight), Moon 62 % high in the south (out of frame, lights the
ground faintly), real stars for the place and time (lib3d/sky/sky_pano.py). The light moves at its real angular speed.
Farm buildings, windmill, poles and the windbreak are silhouettes against the dawn [E: a typical 1950s Plains farm].

World: metres, x = east, y = north, z = up; camera at the origin, eye height.
    blender -b -P lib3d/gpu.py -P lib3d/scenes/us_dawn.py -- (--t 333 --out x.png | --frames f.json) [--res W H] [--spp N]"""
import bpy, bmesh, math, sys, os, json, random
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(ROOT, 'lib3d', 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=333.0), 'out': arg('--out', default='dawn.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int)
ASSETS = arg('--assets', default=os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-01', 'assets', 'dl'), cast=str)
import us_pass_path as U
import common as C

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=4.0)
def enu(az, el, r=1.0):
    a, e = math.radians(az), math.radians(el); return Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))) * r

# ---- sky: physical twilight (sun below the horizon) + the real stars, Blender equirect: x = east
w = bpy.data.worlds.new('Dawn'); sc.world = w; w.use_nodes = True; wn = w.node_tree
for n in list(wn.nodes): wn.nodes.remove(n)
sky = wn.nodes.new('ShaderNodeTexSky'); types = [i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]
sky.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in types else 'NISHITA'
sky.sun_elevation = math.radians(U.SUN_ALT); sky.sun_rotation = math.radians(U.SUN_AZ); sky.sun_disc = False
sky.air_density = 1.0; sky.aerosol_density = 1.2
sk = wn.nodes.new('ShaderNodeMath'); sk.operation = 'MULTIPLY'
env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(HERE, 'cache', 'us_dawn', 'sky.hdr')); env.interpolation = 'Cubic'
mx = wn.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'ADD'; mx.inputs['Factor'].default_value = 1.0
sg = wn.nodes.new('ShaderNodeMix'); sg.data_type = 'RGBA'; sg.blend_type = 'MULTIPLY'; sg.inputs['Factor'].default_value = 1.0
sg.inputs['B'].default_value = (arg('--skyk', default=1.0),) * 3 + (1,); wn.links.new(sky.outputs[0], sg.inputs['A'])
st = wn.nodes.new('ShaderNodeMix'); st.data_type = 'RGBA'; st.blend_type = 'MULTIPLY'; st.inputs['Factor'].default_value = 1.0
st.inputs['B'].default_value = (arg('--stars', default=0.012),) * 3 + (1,); wn.links.new(env.outputs[0], st.inputs['A'])
# dawn band toward the Sun's azimuth (the physical sky model has almost no warm band at -10 deg): cache/us_dawn/glow.hdr, built from
# the Sun azimuth (warm band e^-el/5, peach e^-el/16, faint anti-twilight arch in the west)
gl = wn.nodes.new('ShaderNodeTexEnvironment'); gl.image = bpy.data.images.load(os.path.join(HERE, 'cache', 'us_dawn', 'glow.hdr')); gl.interpolation = 'Cubic'
gk = wn.nodes.new('ShaderNodeMix'); gk.data_type = 'RGBA'; gk.blend_type = 'MULTIPLY'; gk.inputs['Factor'].default_value = 1.0
gk.inputs['B'].default_value = (arg('--glow', default=0.045),) * 3 + (1,); wn.links.new(gl.outputs[0], gk.inputs['A'])
m2 = wn.nodes.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'ADD'; m2.inputs['Factor'].default_value = 1.0
wn.links.new(sg.outputs['Result'], m2.inputs['A']); wn.links.new(gk.outputs['Result'], m2.inputs['B'])
wn.links.new(m2.outputs['Result'], mx.inputs['A']); wn.links.new(st.outputs['Result'], mx.inputs['B'])
bg = wn.nodes.new('ShaderNodeBackground'); ou = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(mx.outputs['Result'], bg.inputs[0]); wn.links.new(bg.outputs[0], ou.inputs[0])
ml = bpy.data.lights.new('Moon', 'SUN'); ml.energy = arg('--moonE', default=0.0004); ml.color = (0.75, 0.85, 1.0); ml.angle = math.radians(0.5)
mo = bpy.data.objects.new('Moon', ml); sc.collection.objects.link(mo); mo.rotation_euler = (-enu(U.MOON_AZ, U.MOON_ALT)).to_track_quat('-Z', 'Y').to_euler()

# ---- ground: stubble field (withered grass scan), a dirt road running east
def scan_mat(name, folder, size, tint=(1, 1, 1)):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size,) * 3; nt.links.new(tc.outputs['Object'], mp.inputs[0])
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(ASSETS, folder, 'Diffuse.jpg'), check_existing=True); nt.links.new(mp.outputs[0], t.inputs[0])
    h = nt.nodes.new('ShaderNodeMix'); h.data_type = 'RGBA'; h.blend_type = 'MULTIPLY'; h.inputs['Factor'].default_value = 1; nt.links.new(t.outputs['Color'], h.inputs['A']); h.inputs['B'].default_value = (*tint, 1)
    nt.links.new(h.outputs['Result'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.9; return m
bpy.ops.mesh.primitive_plane_add(size=12000); g = bpy.context.object; g.data.materials.append(scan_mat('Field', 'withered_grass', 3.0, (0.85, 0.78, 0.62)))
road = C.cyl('Road', (-40, -14, -0.0), (4000, -60, 0.0), 3.0, scan_mat('Dirt', 'dry_ground_01', 3.5, (0.8, 0.75, 0.68)), 8); road.scale.z = 0.01; sc.collection.objects.link(road)

PAINT = C.mat('Paint', (0.34, 0.32, 0.30), 0.8); RED = C.mat('Barn', (0.32, 0.09, 0.07), 0.85); ROOF = C.mat('Roof', (0.12, 0.12, 0.13), 0.7)
WOOD = C.mat('Pole', (0.18, 0.14, 0.10), 0.9); STEEL = C.mat('Steel', (0.25, 0.25, 0.26), 0.5, 0.6)
def box(name, c, s, mat, rz=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.object; o.name = name; o.scale = s; o.rotation_euler = (0, 0, math.radians(rz))
    o.data.materials.append(mat); return o
def gable(name, c, w_, d, h0, h1, mat, rz=0.0):
    """ridge roof prism: footprint w_ (x) by d (y), eaves at h0, ridge at h1."""
    bm = bmesh.new(); x, y = w_ / 2, d / 2
    v = [bm.verts.new(p) for p in ((-x, -y, h0), (x, -y, h0), (0, -y, h1), (-x, y, h0), (x, y, h0), (0, y, h1))]
    for f in ((0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)): bm.faces.new([v[i] for i in f])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    o.location = c; o.rotation_euler = (0, 0, math.radians(rz)); o.data.materials.append(mat); return o
# farmhouse, 70 m east-south-east, one lit kitchen window (people are up at dawn)
HX, HY = 66.0, -26.0
box('House', (HX, HY, 3.4), (11, 8, 6.8), PAINT, 18); gable('HouseRoof', (HX, HY, 0), 12.2, 9.2, 6.8, 10.2, ROOF, 18)
box('Chimney', (HX + 2, HY + 1.5, 10.6), (0.8, 0.8, 2.4), RED, 18); box('Porch', (HX - 6.2, HY - 1.0, 1.4), (1.6, 6, 2.8), PAINT, 18)
win = C.mat('Window', (0, 0, 0), 1.0); wb = next(n for n in win.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
wb.inputs['Emission Color'].default_value = (1.0, 0.62, 0.30, 1); wb.inputs['Emission Strength'].default_value = arg('--winE', default=6.0)
wv = box('Window', (HX - 5.56, HY + 1.8, 3.6), (0.05, 1.2, 1.3), win, 18)
# red barn with a gambrel roof, 125 m east
BX, BY = 124.0, -2.0
box('Barn', (BX, BY, 4.0), (14, 22, 8.0), RED, -6)
bm = bmesh.new(); pr = [(-7.6, 8.0), (-6.4, 12.0), (0, 14.6), (6.4, 12.0), (7.6, 8.0)]
for s_ in (-11.6, 11.6): [bm.verts.new((x, s_, z)) for x, z in pr]
bm.verts.ensure_lookup_table(); V = bm.verts
bm.faces.new([V[i] for i in range(5)][::-1]); bm.faces.new([V[5 + i] for i in range(5)])
for i in range(4): bm.faces.new((V[i], V[i + 1], V[6 + i], V[5 + i]))
me = bpy.data.meshes.new('BarnRoof'); bm.to_mesh(me); bm.free(); br = bpy.data.objects.new('BarnRoof', me); sc.collection.objects.link(br)
br.location = (BX, BY, 0); br.rotation_euler = (0, 0, math.radians(-6)); br.data.materials.append(ROOF)
for k in range(2):
    sc.collection.objects.link(C.cyl('Silo', (BX + 11 + 4.6 * k, BY + 14, 0), (BX + 11 + 4.6 * k, BY + 14, 15 - 2 * k), 2.2, STEEL, 32))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=2.2, location=(BX + 11 + 4.6 * k, BY + 14, 15 - 2 * k)); bpy.context.object.data.materials.append(STEEL)
# windmill: 4-leg lattice tower 10 m, 12-blade wheel, tail vane
WX, WY = 36.0, -28.0
objs = []
for k in range(4):
    a = math.radians(45 + 90 * k); objs.append(C.cyl('WLeg', (WX + 1.6 * math.cos(a), WY + 1.6 * math.sin(a), 0), (WX + 0.35 * math.cos(a), WY + 0.35 * math.sin(a), 10.0), 0.06, STEEL, 6))
for z in (2.5, 5.0, 7.5):
    r = 1.6 - 1.25 * z / 10
    for k in range(4):
        a0, a1 = math.radians(45 + 90 * k), math.radians(135 + 90 * k)
        objs.append(C.cyl('WRing', (WX + r * math.cos(a0), WY + r * math.sin(a0), z), (WX + r * math.cos(a1), WY + r * math.sin(a1), z), 0.035, STEEL, 6))
hub = Vector((WX - 0.4, WY, 10.4))
for k in range(12):
    a = 2 * math.pi * k / 12; d = Vector((0, math.cos(a), math.sin(a)))
    objs.append(C.cyl('WBlade', hub + d * 0.3, hub + d * 1.8, 0.10, STEEL, 4, 0.22))
objs.append(C.cyl('WTail', hub, hub + Vector((2.6, 0, 0.1)), 0.04, STEEL, 6)); objs.append(box('WVane', hub + Vector((2.5, 0, 0.2)), (1.2, 0.03, 0.8), STEEL))
for o in objs:
    if not o.users_collection: sc.collection.objects.link(o)
# telephone poles along the road with three sagging wires
poles = [(-20 + 55 * k, -18 - 0.012 * (55 * k)) for k in range(14)]
for x, y in poles:
    o = C.cyl('Pole', (x, y, 0), (x, y, 9.0), 0.13, WOOD, 8); sc.collection.objects.link(o)
    o = C.cyl('Arm', (x, y - 1.1, 8.4), (x, y + 1.1, 8.4), 0.07, WOOD, 6); sc.collection.objects.link(o)
for (x0, y0), (x1, y1) in zip(poles[:-1], poles[1:]):
    for s_ in (-0.9, 0.0, 0.9):
        pts = [Vector((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + s_, 8.45 - 0.55 * 4 * t * (1 - t))) for t in [i / 10 for i in range(11)]]
        for a_, b_ in zip(pts[:-1], pts[1:]): sc.collection.objects.link(C.cyl('Wire', a_, b_, 0.012, STEEL, 4))
# windbreak: a row of pines north of the house (scans, instanced)
lib = bpy.data.collections.new('TreeLib'); sc.collection.children.link(lib); lib.hide_render = True; lib.hide_viewport = True
before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, 'pine_tree_01', 'pine_tree_01.gltf'))
new = [o for o in bpy.data.objects if o not in before]; tc_ = bpy.data.collections.new('Pine'); lib.children.link(tc_)
for o in new:
    for uc in list(o.users_collection): uc.objects.unlink(o)
    tc_.objects.link(o)
bpy.context.view_layer.update()
zs = [(o.matrix_world @ Vector(c)).z for o in new if o.type == 'MESH' for c in o.bound_box]; th = max(zs) - min(zs)
rng = random.Random(1015)
for k in range(26):
    x = 30 + 8.0 * k + rng.uniform(-2, 2); y = 30 + rng.uniform(-2, 2); h = rng.uniform(11, 16)
    e = bpy.data.objects.new('pine', None); e.instance_type = 'COLLECTION'; e.instance_collection = tc_
    e.location = (x, y, -min(zs) * h / th); e.scale = (h / th,) * 3; e.rotation_euler = (0, 0, rng.uniform(0, 6.3)); sc.collection.objects.link(e)

# ---- the moving light: the core stage, sunlit, tumbling (brightness swings), at its real angular rate
LIGHT_D = 1500.0
lm = bpy.data.materials.new('Stage'); lm.use_nodes = True; lt = lm.node_tree
for n in list(lt.nodes): lt.nodes.remove(n)
em = lt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1.0, 0.97, 0.92, 1); lo_ = lt.nodes.new('ShaderNodeOutputMaterial'); lt.links.new(em.outputs[0], lo_.inputs['Surface'])
bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1.0); LT = bpy.context.object; LT.name = 'StageLight'; LT.data.materials.append(lm)
LT.visible_shadow = False; LT.visible_diffuse = False; LT.visible_glossy = False
T_TP0 = 331.65; TP0 = 6.0                     # shot time -> seconds after culmination (real speed)
def stage(T):
    tp = TP0 + (T - T_TP0); e, n, u = U.enu_dir(tp); LT.location = Vector((e, n, u)) * LIGHT_D + Vector((0, 0, 1.7))
    k = 0.55 + 0.45 * math.sin(2 * math.pi * T / 3.1) ** 2      # [E] tumble: brightness swings over a few seconds
    em.inputs['Strength'].default_value = arg('--lightE', default=900.0) * k; LT.scale = (arg('--lightR', default=2.4),) * 3

# ---- camera: eye height, looking east-south-east at the farm, then up at the light ("ngước lên")
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_width = 36; cam.data.lens = arg('--lens', default=28.0); cam.data.clip_end = 20000
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def shot(T):
    u = ss((T - 331.95) / 2.2)                                  # from the farm up to the light, then follow it
    e, n, w = U.enu_dir(TP0 + (T - T_TP0)); tgt = Vector((e, n, w - 0.12)).normalized()   # light a little above centre
    d = enu(112.0, 7.0).lerp(tgt, u).normalized()
    return Vector((0, 0, 1.7)), d.to_track_quat('-Z', 'Y').to_euler()

for f in FRAMES:
    if os.path.exists(f['out']): continue
    T = f['T']; stage(T); p, e = shot(T); cam.location = p; cam.rotation_euler = e
    sc.render.filepath = f['out']; bpy.ops.render.render(write_still=True); print('WROTE', f['out'], flush=True)
