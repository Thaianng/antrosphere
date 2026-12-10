"""CDKG-05: the LM's DSKY in the dim cabin during powered descent (tái dựng).

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg05_dsky.py -- --shot DSKY_O|DSKY_A|DSKY_B|DSKY_C|DSKY_K (--t T --out x.png | --frames f.json)
            [--res W H] [--spp N]

Display logic (Apollo 11, Luminary 99): P63 braking phase with V06 N63 (R1 delta-h, R2 altitude rate, R3 altitude, feet);
at the alarm the crew keyed V05 N09 and R1 showed the octal code 01202; the PROG lamp lit. DSKY_C illustrates the software
restart (COMP ACTY flicker, display returns to the landing numbers) — labelled "minh hoạ" in the film.
"""
import math, sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE); ROOT = os.path.dirname(LIB)
sys.path.insert(0, os.path.join(LIB, 'craft')); sys.path.insert(0, HERE)
import bpy
from mathutils import Vector, Matrix, Quaternion
import dsky
from cdkg05_frames import SPAN
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='DSKY_A', cast=str); T0, T1 = SPAN[SHOT]
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=T0 + 1.0), 'out': arg('--out', default='dsky.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=96, cast=int)
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def lerp(a, b, k): return a + (b - a) * k

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100; sc.render.fps = 24
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=0.3)
cd = bpy.data.cameras.new('Cam'); cd.sensor_width = 36; cd.clip_start = 0.01; cd.clip_end = 50
cd.dof.use_dof = True; cd.dof.aperture_fstop = 2.0
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam


def aim(pos, tgt):
    vd = (Vector(tgt) - Vector(pos)).normalized(); up = Vector((0, 0, 1)); rt = vd.cross(up).normalized(); cu = rt.cross(vd)
    cam.location = pos; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = Matrix((rt, cu, -vd)).transposed().to_quaternion()
    cd.dof.focus_distance = (Vector(tgt) - Vector(pos)).length


def mat(name, col, rough=0.6, metal=0.0):
    return dsky.mat(name, col, rough=rough, metal=metal)


def box(name, cx, cz, w, h, d, m, y0=0.0, bevel=0.0015):
    o = dsky.box(name, cx, cz, w, h, d, m, y0=y0, bevel=bevel); sc.collection.objects.link(o); return o


# ---- static cabin: LM main panel around the DSKY (dark grey, rows of toggles, circuit-breaker field, struts)
panel = mat('lm_panel', (0.10, 0.105, 0.11), rough=0.55)
bezel = mat('lm_bezel', (0.03, 0.03, 0.032), rough=0.45)
metal = mat('lm_metal', (0.55, 0.55, 0.56), rough=0.3, metal=1.0)
whiteink = mat('lm_ink', (0.75, 0.75, 0.72), rough=0.6)
box('panel', 0.0, 0.0, 1.4, 1.0, 0.02, panel, y0=0.012, bevel=0.004)
import random
rnd = random.Random(5)
for row in range(6):     # toggle switches with guards and engraved labels (left and right of the DSKY)
    for col in range(14):
        x = -0.62 + col * 0.09
        if -0.16 < x < 0.16: continue
        z = 0.38 - row * 0.12
        if abs(z) < 0.2 and abs(x) < 0.3: continue
        box('swplate', x, z, 0.07, 0.05, 0.003, bezel, y0=0.009, bevel=0.0008)
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.0035, depth=0.03, location=(x, -0.006, z + 0.004), rotation=(math.radians(90 - rnd.uniform(25, 40) * rnd.choice((1, -1))), 0, 0))
        o = bpy.context.active_object; o.data.materials.append(metal)
        t = dsky.text(rnd.choice(['MODE', 'ON', 'OFF', 'AUTO', 'ATT', 'RCS', 'GYRO', 'PWR', 'SLEW', 'LGC', 'PNGS', 'AGS', 'XPNDR']), x, z - 0.022, 0.009, whiteink, y=0.0085)
        sc.collection.objects.link(t)
# circuit breaker field (lower band): rows of small black knobs
for row in range(3):
    for col in range(30):
        x, z = -0.62 + col * 0.043, -0.40 - row * 0.035
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.0065, depth=0.012, location=(x, 0.004, z), rotation=(math.radians(90), 0, 0))
        o = bpy.context.active_object; o.data.materials.append(bezel)
# DSKY recess
box('recess', 0, 0, 0.25, 0.25, 0.012, bezel, y0=0.0045, bevel=0.002)

# ---- light: dim cool cabin fill + warm sun shaft from the overhead window + display/lamp glow (emissive)
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (0.01, 0.012, 0.016, 1); bg.inputs[1].default_value = 1.0
def area(name, loc, rot, size, energy, col):
    ld = bpy.data.lights.new(name, 'AREA'); ld.size = size; ld.energy = energy; ld.color = col
    o = bpy.data.objects.new(name, ld); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; return o
area('fill', (0.6, -1.2, 0.8), (math.radians(60), 0, math.radians(30)), 1.5, 45, (0.6, 0.7, 1.0))
sun = bpy.data.lights.new('sun', 'SPOT'); sun.energy = 180; sun.spot_size = math.radians(18); sun.spot_blend = 0.6; sun.color = (1.0, 0.92, 0.8); sun.shadow_soft_size = 0.05
so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so); so.location = (-0.9, -1.4, 1.6)
so.rotation_mode = 'QUATERNION'; so.rotation_quaternion = (Vector((0.1, 0.05, 0.05)) - so.location).to_track_quat('-Z', 'Y')


# ---- DSKY state over film time
def state(T):
    """-> kwargs for dsky.build"""
    def landing(t):     # V06 N63 numbers counting (feet): R1 delta-h, R2 altitude rate, R3 altitude
        alt = max(100, int(33500 - (t % 400) * 70)); rate = -int(120 + (t * 37) % 40)
        return dict(state='run', prog='63', verb='06', noun='63', r=(f'+{(int(t * 53) % 3000):05d}', f'-{abs(rate):05d}', f'+{alt:05d}'),
                    prog_lamp=False, comp_acty=(int(t * 5) % 3 == 0))
    def alarm(t, blink=False):
        lamp = True if not blink else (int(t * 1.6) % 2 == 0)
        return dict(state='1202', prog='63', verb='05', noun='09', r=(' 01202', '', ''), prog_lamp=lamp, comp_acty=(int(t * 7) % 2 == 0))
    if SHOT == 'DSKY_O': return landing(T)
    if SHOT == 'DSKY_A':
        if T < 17.56: return landing(T)
        return alarm(T, blink=T > 22.7)
    if SHOT == 'DSKY_B':
        return landing(T) if T < 241.56 else alarm(T)
    if SHOT == 'DSKY_C':
        if T < 276.0: return alarm(T)
        if T < 277.2: return dict(state='run', prog='  ', verb='  ', noun='  ', r=('', '', ''), prog_lamp=False, comp_acty=True)   # restart: blank
        return landing(T)
    if SHOT == 'DSKY_K':
        if T < 503.7: return alarm(T)
        if T < 505.0: return landing(T)
        k = ss((T - 505.0) / 1.2); return dict(landing(T), glow=1.0 - k)
    return landing(T)


def camera(T):
    u = (T - T0) / (T1 - T0)
    if SHOT == 'DSKY_O':        # slow push from the panel to the DSKY
        aim(Vector((lerp(0.25, 0.06, ss(u)), lerp(-1.25, -0.48, ss(u)), lerp(0.12, 0.03, ss(u)))), Vector((0, 0, 0.02)))
        cd.lens = 50
    elif SHOT in ('DSKY_A', 'DSKY_B'):   # close on the display, drifting toward the R1 register / PROG lamp
        aim(Vector((lerp(0.10, 0.05, u), -0.34 + 0.03 * u, 0.07)), Vector((lerp(0.03, 0.045, u), 0, 0.045)))
        cd.lens = 60
    elif SHOT == 'DSKY_C':
        aim(Vector((-0.05 + 0.08 * u, -0.40, 0.02)), Vector((0.0, 0, 0.0))); cd.lens = 55
    elif SHOT == 'DSKY_K':      # pull back out of the display, ends on the whole DSKY
        aim(Vector((lerp(0.04, 0.12, ss(u)), lerp(-0.26, -0.62, ss(u)), lerp(0.06, 0.05, ss(u)))), Vector((lerp(0.045, 0.0, ss(u)), 0, lerp(0.05, 0.0, ss(u)))))
        cd.lens = 55


cur = None
for fr in FRAMES:
    T = fr['T']
    if cur:
        for o in list(cur.children_recursive) + [cur]: bpy.data.objects.remove(o, do_unlink=True)
        for c in list(bpy.data.collections):
            if c.name.startswith('DSKY') and not c.objects: bpy.data.collections.remove(c)
    kw = state(T); cur = dsky.build(**kw)
    camera(T); sc.render.filepath = fr['out']; bpy.ops.render.render(write_still=True)
    print('WROTE', fr['out'], 'T', round(T, 3), flush=True)
