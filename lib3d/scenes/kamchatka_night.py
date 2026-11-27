"""Night over the Kura range, Kamchatka, 21 Aug 1957 ~12:52 UTC (23:40 local, Moon down): the Klyuchevskaya group of
volcanoes black against the real sky (lib3d/sky/sky_pano.py: Milky Way rising out of the south-west), seen from the
Kamchatka River valley near Klyuchi. Fragment streaks are drawn afterwards (kamchatka_overlay.py) with the same camera.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/kamchatka_night.py -- (--t 247 --out x.png | --frames f.json) [--res W H] [--spp N]

World: km, x = East, y = North, z = Up, observer at the origin (Klyuchi 56.32 N, 160.85 E). Volcano positions and summit
heights are real (1957: Bezymianny after its 1956 blast); shapes are code-built cones with gullies [E]."""
import bpy, bmesh, math, sys, os, json
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
import kamchatka_path as K
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=247.0), 'out': arg('--out', default='k.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=48, cast=int)
SKY = arg('--sky', default=os.path.join(HERE, 'cache', 'kamchatka', 'sky.hdr'), cast=str)

sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=4.0)
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; wn = w.node_tree
for n in list(wn.nodes): wn.nodes.remove(n)
env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(SKY); env.interpolation = 'Cubic'
bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = arg('--sky_k', default=1.0)
wo = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(env.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], wo.inputs[0])

# ---------- terrain: polar grid around the observer, rings log-spaced 30 m .. 95 km, wedge of bearings 120..320 deg
NR, NA = 420, 900; B0, B1 = math.radians(120), math.radians(320)
bm = bmesh.new(); vs = []
for i in range(NR):
    r = 0.03 * (95 / 0.03) ** (i / (NR - 1))
    row = []
    for j in range(NA):
        b = B0 + (B1 - B0) * j / (NA - 1); x, y = r * math.sin(b), r * math.cos(b)
        row.append(bm.verts.new((x, y, K.height(x, y))))
    vs.append(row)
for i in range(NR - 1):
    for j in range(NA - 1): bm.faces.new((vs[i][j], vs[i][j + 1], vs[i + 1][j + 1], vs[i + 1][j]))
me = bpy.data.meshes.new('Terrain'); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
ter = bpy.data.objects.new('Terrain', me); sc.collection.objects.link(ter)
m = bpy.data.materials.new('Terrain'); m.use_nodes = True; nt = m.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
geo = nt.nodes.new('ShaderNodeNewGeometry'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Position'], sep.inputs[0])
nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 8; nt.links.new(geo.outputs['Position'], nz.inputs[0])
sepn = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Normal'], sepn.inputs[0])
def M(op, a, b=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: nt.links.new(v, n.inputs[k])
    return n.outputs[0]
snow = M('MULTIPLY', M('MINIMUM', 1, M('MAXIMUM', 0, M('MULTIPLY', M('SUBTRACT', M('ADD', sep.outputs['Z'], M('MULTIPLY', nz.outputs['Fac'], 0.8)), 2.6), 1.6))),
         M('MINIMUM', 1, M('MAXIMUM', 0, M('MULTIPLY', M('SUBTRACT', sepn.outputs['Z'], 0.45), 4))))   # snow on the upper slopes, not on steep gullies
mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; nt.links.new(snow, mix.inputs['Factor'])
mix.inputs['A'].default_value = (0.045, 0.042, 0.04, 1); mix.inputs['B'].default_value = (0.75, 0.77, 0.8, 1); nt.links.new(mix.outputs['Result'], bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value = 0.9; ter.data.materials.append(m)

cd = bpy.data.cameras.new('Cam'); cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'; cd.clip_start = 0.001; cd.clip_end = 400
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam

for fr in FRAMES:
    if os.path.exists(fr['out']): continue
    pos, rt, up, fw, lens = K.cam(fr['T'])
    from mathutils import Matrix
    cam.location = pos; cam.rotation_euler = Matrix((rt, up, [-c for c in fw])).transposed().to_euler(); cd.lens = lens
    os.makedirs(os.path.dirname(os.path.abspath(fr['out'])), exist_ok=True)
    tmp = fr['out'] + '.part.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, fr['out'])
    print('WROTE', fr['out'], flush=True)
