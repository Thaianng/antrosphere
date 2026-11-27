"""What the Americans actually saw: the R-7 core stage (Block A, ~26 m) tumbling in sunlight 420 km over Nebraska at
dawn, 15 Oct 1957 (geometry: us_pass_path.py), and Sputnik (58 cm) on its own (by mid-October the two were thousands of
km apart: never shown together). CDKG-01 scene 4.4 shots B1 335.1-341.75 (stage), B2 341.75-348.3 (sphere),
B3 348.3-353.9 (the engine end of the rocket that carried it, ending on a whip pan; the smear is added in the edit).

Real-Earth background from lib3d/earth plates (no regional patch), craft in Cycles over it. Blender world = local
East-North-Up at the object's sub-point, metres, origin at the object; the plate camera is the same camera in ECEF km.
Tumble rate and axis are estimates [E] (the stage was not stabilised; its brightness swung as it turned): "tái dựng".

    blender -b -P lib3d/gpu.py -P lib3d/scenes/orbit_stage.py -- --shot B1|B2|B3 (--t T --out x.png | --frames f.json) [--res W H] [--spp N]"""
import bpy, math, sys, os, json
from mathutils import Vector, Matrix, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE)
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(LIB, 'earth')); sys.path.insert(0, os.path.join(LIB, 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='B1', cast=str)
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=338.0), 'out': arg('--out', default='st.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int)
CACHE = arg('--cache', default=os.path.join(HERE, 'cache', 'orbit_stage_' + SHOT), cast=str)
import us_pass_path as U
R = U.R

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=0.5)
SUN = Vector(U.SUN).normalized()
sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sunE', default=6.0); sl.angle = math.radians(0.53)
so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so)
LENS = arg('--lens', default={'B1': 35.0, 'B2': 85.0, 'B3': 24.0}[SHOT])
cd = bpy.data.cameras.new('Cam'); cd.lens = LENS; cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'; cd.clip_start = 0.05; cd.clip_end = 20000
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam

# ---- craft
import r7, sputnik1, common as C
if SHOT in ('B1', 'B3'):
    obj = r7.build(variant='ps')
    for o in list(obj.children_recursive):
        if any(k in o.name for k in ('_SO', '_Fin', '_Waist', '_Fairing')): bpy.data.objects.remove(o, do_unlink=True)
    cone = C.lathe('Adapter', [(r7.R_CORE_HI, 0.0), (1.30, 0.12), (0.85, 0.42), (0.42, 0.74), (0.24, 0.84), (0.0, 0.86)], 128)
    sc.collection.objects.link(cone); cone.parent = obj; cone.location = (0, 0, r7.Z_TOP_TANK + 0.27)
    cone.data.materials.append(C.weather(C.mat('Adapter', (0.70, 0.70, 0.66), 0.42, 0.15), scale=1.2, amount=0.22, dark=(0.45, 0.45, 0.42)))
    ZC = 13.5                                                  # [E] centre of mass of the empty core
    piv = bpy.data.objects.new('Tumble', None); sc.collection.objects.link(piv); piv.rotation_mode = 'QUATERNION'
    obj.parent = piv; obj.location = (0, 0, -ZC)
else:
    obj = sputnik1.build()
    _sb = next(n for n in bpy.data.materials['SP_Shell'].node_tree.nodes if n.type == 'MAP_RANGE'); _sb.inputs['To Min'].default_value = 0.16; _sb.inputs['To Max'].default_value = 0.30
    piv = bpy.data.objects.new('Tumble', None); sc.collection.objects.link(piv); piv.rotation_mode = 'QUATERNION'; obj.parent = piv
T_REF = {'B1': 335.1, 'B2': 341.75, 'B3': 348.3}[SHOT]
def tumble(T):
    if SHOT == 'B2':                                            # the sphere: slow spin, antennas sweeping
        return Quaternion((0.3, 0.2, 1.0), math.radians(9.0) * (T - T_REF) + 1.0) @ Quaternion((0, 1, 0), math.radians(-70))
    if SHOT == 'B3':                                            # engine end turned toward the low Sun (east), slowly rolling and pitching
        d = Vector((-0.80, 0.30, 0.52)).normalized(); d = Quaternion((0, 1, 0), math.radians(2.5) * (T - T_REF)) @ d
        return d.to_track_quat('Z', 'Y') @ Quaternion((0, 0, 1), math.radians(6.0) * (T - T_REF))
    ax = Vector((0.25, 1.0, 0.15)).normalized()                 # end-over-end, a little roll
    return Quaternion(ax, math.radians(40) + math.radians(7.0) * (T - T_REF)) @ Quaternion((0, 0, 1), math.radians(4.0) * (T - T_REF))

# ---- local frame and cameras. tp = seconds after culmination over the observer: the shots run on from the dawn shot
def frame_at(tp):
    s = Vector(U.sat(U.T_CULM + tp)); up = s.normalized(); east = Vector((0, 0, 1)).cross(up).normalized(); north = up.cross(east)
    return s, up, east, north
def look(pos, target, roll_up=Vector((0, 0, 1))):
    vd = (target - pos).normalized(); rt = vd.cross(roll_up).normalized(); cu = rt.cross(vd); return vd, rt, cu
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
_CAM = {'B1': (15.0, -18.0, 42.0), 'B2': (25.0, -16.0, 5.0), 'B3': (None, 0.0, 0.0)}[SHOT]   # heading, pitch, distance: sun from the right, dawn limb behind
VAZ = arg('--vaz', default=_CAM[0]); VPI = arg('--vpitch', default=_CAM[1]); VD = arg('--vd', default=_CAM[2])
ARC = arg('--arc', 5, None)        # az1 pitch1 dist1 Ta Tb: the camera swings from (vaz, vpitch, vd) to these between Ta and Tb
def orbit_cam(tgt, az, pitch, dist):
    vd = Vector((math.sin(math.radians(az)) * math.cos(math.radians(pitch)), math.cos(math.radians(az)) * math.cos(math.radians(pitch)), math.sin(math.radians(pitch))))
    return tgt - vd * dist, tgt
def camera(T):
    """camera position and axes in the local ENU frame (metres)."""
    u = (T - T_REF)
    if VAZ is not None and ARC:
        k = ss((T - ARC[3]) / (ARC[4] - ARC[3])); L_ = lambda a_, b_: a_ + (b_ - a_) * k
        pos, tg = orbit_cam(Vector((0, 0, 0)), L_(VAZ, ARC[0]), L_(VPI, ARC[1]), L_(VD, ARC[2])); vd, rt, cu = look(pos, tg); return pos, vd, rt, cu
    if VAZ is not None:
        pos, tg = orbit_cam(Vector((0, 0, 0)), VAZ + 0.4 * u, VPI, VD); vd, rt, cu = look(pos, tg); return pos, vd, rt, cu
    if SHOT == 'B1':     # 70 m out, looking roughly south along the track, a touch down: sun from the left, dawn on the left horizon
        pos = Vector((-18.0 + 1.2 * u, 62.0 - 0.6 * u, 12.0)); vd, rt, cu = look(pos, Vector((0, 0, -4.0)))
    elif SHOT == 'B2':   # 2.6 m from the sphere, slow drift; Earth's limb under it
        pos = Vector((-1.2 + 0.05 * u, 2.4 - 0.04 * u, 0.62)); vd, rt, cu = look(pos, Vector((0.0, 0.0, 0.38)))    # sphere sits on the bright limb
    else:                # under the engine end, wide lens, slow push; then a whip pan to the right (353.45 ->)
        nz = tumble(T) @ Vector((0, 0, -ZC))                   # engine end, followed as the stage turns
        pos = nz + Vector((7.5 - 0.5 * u, 8.0 - 0.6 * u, -1.0)); vd, rt, cu = look(pos, nz * 0.55)
        w = ss((T - 353.45) / 0.45) * math.radians(75)
        if w > 0: q = Quaternion(cu, -w); vd = q @ vd; rt = q @ rt
    return pos, vd, rt, cu
TP0 = {'B1': 20.0, 'B2': 26.65, 'B3': 33.2}[SHOT]
def tp_of(T): return TP0 + (T - T_REF)
def cam_ecef(T):
    s, up, east, north = frame_at(tp_of(T)); E = Matrix((east, north, up)).transposed()
    pos, vd, rt, cu = camera(T); return (tuple(s + E @ pos / 1000.0), tuple(E @ rt), tuple(E @ cu), tuple(E @ vd))

import earthplate as EP
ep = EP.EarthPlates(os.path.join(CACHE, 'plates'), RES, LENS, list(SUN), cam_ecef, region='none')
s0, up0, e0, n0 = frame_at(tp_of(T_REF)); E0 = Matrix((e0, n0, up0)).transposed()
ep.prepare([fr['T'] for fr in FRAMES], tuple(s0), tuple(-(E0 @ Vector((1, 0, 0)))), tuple(E0 @ Vector((0, 1, 0))), tuple(up0))
ep.setup(sc, arg('--envk', default=4.0))     # earthshine fill from the dawn-lit Earth (plate itself is composited, unaffected)

def at(T):
    s, up, east, north = frame_at(tp_of(T)); toL = Matrix((east, north, up))
    piv.rotation_quaternion = tumble(T)
    pos, vd, rt, cu = camera(T); cam.location = pos; cam.rotation_euler = Matrix((rt, cu, -vd)).transposed().to_euler()
    so.rotation_euler = (-(toL @ SUN)).to_track_quat('-Z', 'Y').to_euler()
    ep.at(T)

for fr in FRAMES:
    if os.path.exists(fr['out']): continue
    at(fr['T']); os.makedirs(os.path.dirname(os.path.abspath(fr['out'])), exist_ok=True)
    tmp = fr['out'] + '.part.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, fr['out']); print('WROTE', fr['out'], flush=True)
