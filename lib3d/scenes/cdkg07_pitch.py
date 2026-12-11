"""CDKG-07 ISS_PITCH (illustration, true scale): the ISS hovering over a FIFA football pitch (105 x 68 m).
ISS: 109 m end to end along the truss, solar arrays 73 m (NASA Facts and Figures); the arrays are turned flat (SARJs at
90 deg) so its footprint reads against the pitch. Station ~25 m above the grass [E: it orbits at ~420 km].

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg07_pitch.py -- (--t 350 --out x.png | --frames f.json) [--res W H] [--spp N]

World: metres, pitch centre at the origin, long axis = +Y, +Z up. Writes <out>.json (labels + dimension lines, screen px)
for videos/CDKG/CDKG-07/tools/labels.py. Assets (Poly Haven CC0): leafy_grass, kloofendal_28d_misty_puresky."""
import bpy, math, sys, os, json
from mathutils import Vector, Matrix, Quaternion
from bpy_extras.object_utils import world_to_camera_view
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(ROOT, 'lib3d', 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
from cdkg07_frames import SPAN
T0, T1 = SPAN['ISS_PITCH']
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=350.0), 'out': arg('--out', default='pitch.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=48, cast=int)
ASSETS = arg('--assets', default=os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-07', 'assets', 'dl'), cast=str)
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=0.0)

# ---------- sky + sun (morning, sun from the east-south-east behind the camera)
SUN_EL, SUN_AZ = math.radians(arg('--sel', default=46.0)), math.radians(arg('--saz', default=112.0))
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; wn = w.node_tree
for n in list(wn.nodes): wn.nodes.remove(n)
env = wn.nodes.new('ShaderNodeTexSky'); types = [i.identifier for i in env.bl_rna.properties['sky_type'].enum_items]
env.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in types else 'NISHITA'
env.sun_elevation = math.radians(arg('--sel', default=46.0)); env.sun_rotation = math.radians(arg('--saz', default=112.0)); env.sun_disc = False
bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = arg('--sky', default=0.12)
out = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(env.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], out.inputs[0])
sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sunE', default=4.5); sl.angle = math.radians(0.53); sl.color = (1.0, 0.97, 0.92)
so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so)
d = Vector((math.cos(SUN_EL) * math.sin(SUN_AZ), math.cos(SUN_EL) * math.cos(SUN_AZ), math.sin(SUN_EL)))
so.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()

# ---------- ground: grass texture, mowing stripes on the pitch, darker rough outside
def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt
gm, nt = node_mat('Grass')
tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 3.0, 1 / 3.0, 1)
nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
def tex(f, non_color=False):
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(ASSETS, 'leafy_grass', f))
    if non_color: t.image.colorspace_settings.name = 'Non-Color'
    nt.links.new(mp.outputs[0], t.inputs['Vector']); return t
dif = tex('Diffuse.jpg'); rou = tex('Rough.jpg', True); nor = tex('nor_gl.jpg', True)
sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
def M(op, a, b=None, clamp=False):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
    for i, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: nt.links.new(v, n.inputs[i])
    return n.outputs[0]
X, Y = sep.outputs['X'], sep.outputs['Y']
inside = M('MULTIPLY', M('LESS_THAN', M('ABSOLUTE', X), 38.0), M('LESS_THAN', M('ABSOLUTE', Y), 58.5))      # pitch + run-off
stripe = M('LESS_THAN', M('FRACT', M('DIVIDE', M('ADD', Y, 52.5), 10.5)), 0.5)                               # 10 mowing bands
k = M('ADD', 0.80, M('MULTIPLY', stripe, 0.22))
shade = M('ADD', M('MULTIPLY', inside, M('SUBTRACT', k, 0.62)), 0.62)                                        # outside the pitch: duller
bw = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(dif.outputs['Color'], bw.inputs[0])       # texture detail, colour our own
lum = M('MULTIPLY', M('ADD', M('MULTIPLY', bw.outputs[0], 1.6), 0.35), shade)
gc = nt.nodes.new('ShaderNodeMix'); gc.data_type = 'RGBA'; gc.blend_type = 'MULTIPLY'; gc.inputs['Factor'].default_value = 1.0
ga = next(x for x in gc.inputs if x.name == 'A' and x.type == 'RGBA'); gb = next(x for x in gc.inputs if x.name == 'B' and x.type == 'RGBA')
ga.default_value = (0.11, 0.30, 0.055, 1); cv = nt.nodes.new('ShaderNodeCombineColor'); nt.links.new(lum, cv.inputs[0]); nt.links.new(lum, cv.inputs[1]); nt.links.new(lum, cv.inputs[2])
nt.links.new(cv.outputs[0], gb)
# athletics track round the pitch (400 m: straights 84.39 m, inner radius 36.5 m, 8 lanes ~9.8 m), concrete apron beyond
dy = M('MAXIMUM', M('SUBTRACT', M('ABSOLUTE', Y), 42.2), 0.0)
dcap = M('SQRT', M('ADD', M('MULTIPLY', X, X), M('MULTIPLY', dy, dy)))
trk = M('MULTIPLY', M('GREATER_THAN', dcap, 36.5), M('LESS_THAN', dcap, 46.3))
apr = M('MULTIPLY', M('GREATER_THAN', dcap, 46.3), M('LESS_THAN', dcap, 52.0))
lane = M('MULTIPLY', trk, M('LESS_THAN', M('ABSOLUTE', M('SUBTRACT', M('FRACT', M('DIVIDE', M('SUBTRACT', dcap, 36.5), 1.22)), 0.5)), 0.03))
tm = nt.nodes.new('ShaderNodeMix'); tm.data_type = 'RGBA'; nt.links.new(trk, tm.inputs['Factor'])
nt.links.new(next(x for x in gc.outputs if x.name == 'Result' and x.type == 'RGBA'), next(x for x in tm.inputs if x.name == 'A' and x.type == 'RGBA'))
tcol = nt.nodes.new('ShaderNodeMix'); tcol.data_type = 'RGBA'; nt.links.new(lane, tcol.inputs['Factor'])
next(x for x in tcol.inputs if x.name == 'A' and x.type == 'RGBA').default_value = (0.42, 0.12, 0.07, 1)
next(x for x in tcol.inputs if x.name == 'B' and x.type == 'RGBA').default_value = (0.8, 0.8, 0.78, 1)
nt.links.new(next(x for x in tcol.outputs if x.name == 'Result' and x.type == 'RGBA'), next(x for x in tm.inputs if x.name == 'B' and x.type == 'RGBA'))
am = nt.nodes.new('ShaderNodeMix'); am.data_type = 'RGBA'; nt.links.new(apr, am.inputs['Factor'])
nt.links.new(next(x for x in tm.outputs if x.name == 'Result' and x.type == 'RGBA'), next(x for x in am.inputs if x.name == 'A' and x.type == 'RGBA'))
next(x for x in am.inputs if x.name == 'B' and x.type == 'RGBA').default_value = (0.36, 0.36, 0.34, 1)
GROUND = next(x for x in am.outputs if x.name == 'Result' and x.type == 'RGBA')
cdat = nt.nodes.new('ShaderNodeCameraData')                                                      # aerial haze with distance
hz = M('SUBTRACT', 1.0, M('EXPONENT', M('MULTIPLY', cdat.outputs['View Distance'], -1.0 / 9000.0)))
hm = nt.nodes.new('ShaderNodeMix'); hm.data_type = 'RGBA'; nt.links.new(hz, hm.inputs['Factor'])
ha = next(x for x in hm.inputs if x.name == 'A' and x.type == 'RGBA'); hb = next(x for x in hm.inputs if x.name == 'B' and x.type == 'RGBA')
nt.links.new(GROUND, ha); hb.default_value = (0.42, 0.55, 0.70, 1)
b = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(next(x for x in hm.outputs if x.name == 'Result' and x.type == 'RGBA'), b.inputs['Base Color']); nt.links.new(rou.outputs['Color'], b.inputs['Roughness'])
nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 0.6; nt.links.new(nor.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
o_ = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(b.outputs[0], o_.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=40000); ground = bpy.context.object; ground.data.materials.append(gm)

# ---------- pitch lines (FIFA: 105 x 68, 0.12 m wide) as thin meshes 1 cm above the grass
lm, nt = node_mat('Line'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (0.82, 0.83, 0.80, 1)
b.inputs['Roughness'].default_value = 0.8; o_ = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(b.outputs[0], o_.inputs['Surface'])
V, F = [], []
W2 = 0.06
def seg(p, q):
    p, q = Vector((p[0], p[1], 0.01)), Vector((q[0], q[1], 0.01)); t = (q - p).normalized(); n = Vector((-t.y, t.x, 0)) * W2
    i = len(V); V.extend([p - n, p + n, q + n, q - n]); F.append((i, i + 1, i + 2, i + 3))
def poly(pts, closed=False):
    for a_, b_ in zip(pts, pts[1:] + (pts[:1] if closed else [])): seg(a_, b_)
def arc(c, r, a0, a1, n=48):
    poly([(c[0] + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), c[1] + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)])
L2, Wd2 = 52.5, 34.0
poly([(-Wd2, -L2), (Wd2, -L2), (Wd2, L2), (-Wd2, L2)], True); seg((-Wd2, 0), (Wd2, 0)); arc((0, 0), 9.15, 0, 360, 96)
for s in (-1, 1):
    poly([(-20.16, s * L2), (-20.16, s * (L2 - 16.5)), (20.16, s * (L2 - 16.5)), (20.16, s * L2)])
    poly([(-9.16, s * L2), (-9.16, s * (L2 - 5.5)), (9.16, s * (L2 - 5.5)), (9.16, s * L2)])
    a = math.degrees(math.acos(5.5 / 9.15)); c = (0, s * (L2 - 11.0))
    arc(c, 9.15, (-90 if s > 0 else 90) - a, (-90 if s > 0 else 90) + a, 24)
    arc(c, 0.11, 0, 360, 12)
    for cx in (-Wd2, Wd2):                                                       # corner arcs, r = 1 m
        a0 = (0 if cx < 0 else 90) if s < 0 else (270 if cx < 0 else 180)
        arc((cx, s * L2), 1.0, a0, a0 + 90, 8)
arc((0, 0), 0.11, 0, 360, 12)
me = bpy.data.meshes.new('Lines'); me.from_pydata(V, [], F); me.update(); me.materials.append(lm)
lines_o = bpy.data.objects.new('Lines', me); sc.collection.objects.link(lines_o)
# goals: 7.32 x 2.44, white posts 0.12 m
for s in (-1, 1):
    for x in (-3.66, 3.66):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=2.44, location=(x, s * L2, 1.22)); bpy.context.object.data.materials.append(lm)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=7.44, location=(0, s * L2, 2.44), rotation=(0, math.pi / 2, 0)); bpy.context.object.data.materials.append(lm)

# ---------- the ISS, arrays flat, truss along the pitch
import iss
root, objs = iss.build()
root.rotation_mode = 'QUATERNION'
root.rotation_quaternion = Quaternion((0, 0, 1), math.radians(arg('--yaw', default=0.0)))   # truss (Y) along the pitch (Y)
ZISS = arg('--z', default=30.0); root.location = (-7.3, 0, ZISS)
bpy.context.view_layer.update()
for nm_ in ('Port SARJ', 'Starboard SARJ'):
    x = next((o for o in objs if o.name == nm_), None)
    if x is None or x.parent is None: continue
    ax = (x.parent.matrix_world.to_3x3().inverted() @ (root.matrix_world.to_3x3() @ Vector((0, 1, 0)))).normalized()
    t0, r0, s0 = x.matrix_basis.decompose()
    x.matrix_basis = Matrix.LocRotScale(t0, Quaternion(ax, math.radians(90.0)) @ r0, s0)
bpy.context.view_layer.update()

# ---------- camera: high three-quarter view from the south-east, slow arc + push
cd = bpy.data.cameras.new('Cam'); cd.sensor_width = 36; cd.clip_start = 0.1; cd.clip_end = 20000
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
def shot(T):
    u = ss((T - T0) / (T1 - T0)); a = math.radians(arg('--az', default=72.0) + 8.0 * u)
    dist = arg('--dist', default=185.0) - 15.0 * u; h = arg('--h', default=80.0) - 6.0 * u
    pos = Vector((math.sin(a) * dist, -math.cos(a) * dist, h)); aim = Vector((0, 0, arg('--aimz', default=10.0)))
    return pos, (aim - pos).to_track_quat('-Z', 'Y').to_euler(), arg('--lens', default=24.0)

LAB = [('ISS · 109 m', 'gold', Vector((0, 30.0, ZISS + 6.2)), 348.0, 351.3),
       ('sân bóng · 105 m', 'white', Vector((Wd2 + 1.0, 30.0, 0.05)), 348.6, 351.3)]
DIM = [('gold', [Vector((x_, y_, ZISS + 6.2)) for x_, y_ in ((0.0, -54.5), (0.0, 54.5))], 348.0, 351.3),
       ('white', [Vector((Wd2 + 1.0, -L2, 0.05)), Vector((Wd2 + 1.0, L2, 0.05))], 348.6, 351.3)]
def px(p):
    v = world_to_camera_view(sc, cam, p)
    return None if v.z <= 0 else (round(v.x * RES[0], 1), round((1 - v.y) * RES[1], 1))
for f in FRAMES:
    f['out'] = os.path.abspath(f['out'])
    if os.path.exists(f['out']): continue
    T = f['T']; p, e, L = shot(T); cam.location = p; cam.rotation_euler = e; cd.lens = L; bpy.context.view_layer.update()
    labs = []
    for text, kind, w_, t0, t1 in LAB:
        q = px(w_)
        if q and t0 - 0.5 <= T <= t1 + 0.5: labs.append(dict(text=text, kind=kind, x=q[0], y=q[1], t0=t0, t1=t1))
    lns = []
    for kind, pts, t0, t1 in DIM:
        q = [px(x_) for x_ in pts]
        if all(q) and t0 - 0.5 <= T <= t1 + 0.5: lns.append(dict(kind=kind, pts=[list(x_) for x_ in q], t0=t0, t1=t1))
    os.makedirs(os.path.dirname(f['out']), exist_ok=True)
    json.dump(dict(T=T, labels=labs, lines=lns), open(os.path.splitext(f['out'])[0] + '.json', 'w'), ensure_ascii=False)
    tmp = f['out'] + '.part.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, f['out']); print('WROTE', f['out'], flush=True)
