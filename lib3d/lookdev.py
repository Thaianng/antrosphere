"""Look-dev turntable still for a lib3d craft: HDRI reflections, black (or grey) backdrop for camera rays.
blender -b -P lib3d/gpu.py -P lib3d/lookdev.py -- --craft sputnik1 --out x.png [--kw scheme=test,... --az 200 --el 15 --dist 3 --lens 50
       --target x y z --res 960 720 --spp 64 --hdri path.hdr --bg 0.0 --rot 0]"""
import bpy, math, os, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
craft = __import__(arg('--craft', default='sputnik1', cast=str))
kw = dict(x.split('=', 1) for x in (arg('--kw', default='', cast=str) or '').split(',') if '=' in x)
root = craft.build(**kw)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = arg('--spp', default=64, cast=int); sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = arg('--res', 2, [960, 720], int)
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=0.0)
w = bpy.data.worlds.new('LD'); sc.world = w; w.use_nodes = True; nt = w.node_tree
for n in list(nt.nodes): nt.nodes.remove(n)
env = nt.nodes.new('ShaderNodeTexEnvironment')
env.image = bpy.data.images.load(arg('--hdri', default=os.path.join(HERE, '..', 'videos', '_lab', 'saturn-launch', 'hdri', 'kloof38_8k.hdr'), cast=str))
mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = math.radians(arg('--rot', default=0.0))
nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs[0], env.inputs['Vector'])
bg = nt.nodes.new('ShaderNodeBackground'); bk = nt.nodes.new('ShaderNodeBackground'); g = arg('--bg', default=0.0); bk.inputs['Color'].default_value = (g, g, g, 1)
lp = nt.nodes.new('ShaderNodeLightPath'); mx = nt.nodes.new('ShaderNodeMixShader'); out = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(env.outputs[0], bg.inputs[0]); nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0])
nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(bk.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
tgt = Vector(arg('--target', 3, [0.0, 0.0, 0.0])); az, el, D = math.radians(arg('--az', default=200.0)), math.radians(arg('--el', default=15.0)), arg('--dist', default=3.0)
cd = bpy.data.cameras.new('C'); cd.lens = arg('--lens', default=50.0); cd.clip_start = 0.01; cd.clip_end = 5000
cam = bpy.data.objects.new('C', cd); sc.collection.objects.link(cam); sc.camera = cam
cam.location = tgt + D * Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))
cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.filepath = arg('--out', default=os.path.join(HERE, 'lookdev.png'), cast=str); bpy.ops.render.render(write_still=True)
