"""R-7 globe shot (CDKG-01 scene 3.3), Earth layer: real-Earth plates (lib3d/earth) for the camera path in r7_globe_path.py,
tone-mapped by Cycles/AgX like the other Earth shots. Arcs, labels and the warhead are drawn afterwards by r7_globe_overlay.py.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/r7_globe.py -- (--t 233 --out x.png | --frames f.json) [--res W H] [--side 1|-1] [--tilt deg]"""
import bpy, math, sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE)
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(LIB, 'earth'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
import importlib
G = importlib.import_module(arg('--path', default='r7_globe_path', cast=str))   # any module with LENS, SUN, MID, R, cam(T) + vector helpers
if hasattr(G, 'SIDE'): G.SIDE = arg('--side', default=G.SIDE); G.TILT = arg('--tilt', default=G.TILT)
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=233.0), 'out': arg('--out', default='g.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int)
CACHE = arg('--cache', default=os.path.join(HERE, 'cache', G.__name__.replace('_path', '')), cast=str)

sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = 1; sc.cycles.use_denoising = False
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=-1.0)
cd = bpy.data.cameras.new('Cam'); cd.lens = G.LENS; cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam

import earthplate as EP
ep = EP.EarthPlates(os.path.join(CACHE, 'plates'), RES, G.LENS, list(G.SUN), G.cam, region=getattr(G, 'REGION', None))
o = G.mul(G.MID, G.R + 3000.0); e = G.MID; east = G.norm(G.cross([0, 0, 1], e)); north = G.cross(e, east)
ep.prepare([fr['T'] for fr in FRAMES], tuple(o), tuple(G.mul(e, -1)), tuple(east), tuple(north))
ep.setup(sc)
for fr in FRAMES:
    if os.path.exists(fr['out']): continue
    ep.at(fr['T'])
    os.makedirs(os.path.dirname(os.path.abspath(fr['out'])), exist_ok=True)
    tmp = fr['out'] + '.part.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, fr['out'])
    print('WROTE', fr['out'], flush=True)
