"""CDKG-01 scene 4.1 — Newton's mountain: four stones thrown horizontally from a 200 km 'mountain', the last one at
circular speed (7.78 km/s) never lands. Illustration (label 'minh hoa'): the mountain is impossible, the stones are
drawn oversized and the clock is compressed; the paths are real two-body trajectories (mu, R, h exact).
blender -b -P lib3d/gpu.py -P lib3d/scenes/newton_mountain.py -- (--frames f.json | --t 270 --out x.png) [--res W H] [--spp N]
World = Earth-centred ECEF, kilometres. Film time t = seconds on the CDKG-01 voice timeline (scene 262.4-289.5)."""
import bpy, math, sys, os, json, subprocess, time
from mathutils import Vector, Matrix, noise
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(LIB, 'earth'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else None
T = FRAMES[0]['T'] if FRAMES else arg('--t', default=270.0)
RES = arg('--res', 2, [960, 540], int); SPP = arg('--spp', default=32, cast=int)
OUT = arg('--out', default=os.path.join(HERE, 'cache', 'newton.png'), cast=str)
CACHE = arg('--cache', default=os.path.join(HERE, 'cache', 'newton'), cast=str)
LENS = 35.0

# ---------------------------------------------------------------- geometry of the thought experiment
R, H, MU = 6371.0, 200.0, 398600.4418
LAT, LON = math.radians(30.0), math.radians(-84.0)          # mountain in the south-east US (inside the VIIRS patch)
RH = Vector((math.cos(LAT) * math.cos(LON), math.cos(LAT) * math.sin(LON), math.sin(LAT)))
EAST = Vector((-math.sin(LON), math.cos(LON), 0.0))
THROW = -EAST                                              # throw west: camera then sits over the South Pacific (Asia stays on the far side)
NRM = RH.cross(THROW).normalized()                         # orbit-plane normal = viewing direction
SUN = (0.62 * NRM + 0.70 * RH + 0.35 * THROW).normalized()
VC = math.sqrt(MU / (R + H))
STONES = [  # speed km/s, film window (start, end), colour, emission
    (2.0, 270.6, 272.6, (1.0, 0.72, 0.38), 6.0),
    (5.0, 273.3, 275.7, (1.0, 0.72, 0.38), 6.0),
    (7.0, 276.1, 280.6, (1.0, 0.72, 0.38), 6.0),
    (VC, 280.6, 288.6, (0.55, 0.85, 1.0), 9.0)]

def trajectory(v):
    """RK4 two-body from the summit, horizontal throw; stops at impact or after one revolution."""
    r = (R + H) * RH; u = v * THROW; dt = 2.0; pts = [(0.0, r.copy())]; ang = 0.0; t = 0.0
    def acc(p): return -MU / p.length ** 3 * p
    while True:
        k1v, k1r = acc(r), u
        k2v, k2r = acc(r + 0.5 * dt * k1r), u + 0.5 * dt * k1v
        k3v, k3r = acc(r + 0.5 * dt * k2r), u + 0.5 * dt * k2v
        k4v, k4r = acc(r + dt * k3r), u + dt * k3v
        rn = r + dt / 6 * (k1r + 2 * k2r + 2 * k3r + k4r); u = u + dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v)
        ang += r.angle(rn); r = rn; t += dt
        if r.length <= R: pts.append((t, r.normalized() * R)); break
        pts.append((t, r.copy()))
        if ang >= 2 * math.pi: break
    return pts
PATHS = [trajectory(s[0]) for s in STONES]
for s, p in zip(STONES, PATHS):
    print('STONE v=%.3f km/s  flight %.0f s  range %.0f km' % (s[0], p[-1][0], R * RH.angle(p[-1][1].normalized())), flush=True)

def smooth(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def pchip(ts, ys, t):
    if t <= ts[0]: return ys[0]
    if t >= ts[-1]: return ys[-1]
    n = len(ts); h = [ts[i + 1] - ts[i] for i in range(n - 1)]; d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [0.0] * n
    for i in range(1, n - 1):
        m[i] = 0.0 if d[i - 1] * d[i] <= 0 else 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])
    i = max(k for k in range(n - 1) if ts[k] <= t); s = (t - ts[i]) / h[i]
    h00, h10, h01, h11 = 2 * s ** 3 - 3 * s ** 2 + 1, s ** 3 - 2 * s ** 2 + s, -2 * s ** 3 + 3 * s ** 2, s ** 3 - s ** 2
    return h00 * ys[i] + h10 * h[i] * m[i] + h01 * ys[i + 1] + h11 * h[i] * m[i + 1]

# camera: distance along the plane normal, one monotone curve in log D (close on the summit -> whole Earth)
CK_T = [262.4, 270.6, 273.3, 276.4, 279.5, 283.0, 289.5]
CK_D = [1350.0, 1100.0, 1750.0, 5200.0, 15000.0, 34000.0, 35500.0]
TAN_M, TILT = math.tan(math.radians(9.0)), math.radians(arg('--tilt', default=35.0))
def camera(t):
    D = math.exp(pchip(CK_T, [math.log(d) for d in CK_D], t))
    w = smooth((math.log(D) - math.log(1100.0)) / (math.log(34000.0) - math.log(1100.0)))
    i = TILT * smooth((math.log(D) - math.log(2500.0)) / (math.log(20000.0) - math.log(2500.0)))
    V = math.cos(i) * NRM + math.sin(i) * RH                      # tilt about the throw axis: the orbit opens into an ellipse
    c = max(0.0, R + 0.5 * H - D * TAN_M)                          # keep the summit ~9 deg above frame centre
    tgt = c * RH + (1 - w) * 260.0 * THROW
    p = tgt + D * V
    f = (tgt - p).normalized(); r = f.cross(RH).normalized(); u = r.cross(f)
    return p, r, u, f, D

# ---------------------------------------------------------------- scene
sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.render.film_transparent = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = arg('--look', default='AgX - Punchy', cast=str)
sc.view_settings.exposure = arg('--ev', default=-1.0)

def emis(name, col, k):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (*col, 1); e.inputs['Strength'].default_value = k
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs['Surface'])
    return m, e

# mountain: polar grid on the sphere, ridged noise; snow above ~55 % height
def mountain():
    RB, NR, NA = 330.0, 90, 180
    T1 = RH.cross(Vector((0, 0, 1))).normalized(); T2 = RH.cross(T1)
    verts, faces = [], []
    for i in range(NR + 1):
        rho = RB * (i / NR) ** 1.15
        for j in range(NA):
            a = 2 * math.pi * j / NA
            q = math.cos(a) * T1 + math.sin(a) * T2
            base = max(0.0, 1 - rho / RB)
            hh = H * base ** 1.7
            nz = noise.noise(Vector((math.cos(a) * rho / 60, math.sin(a) * rho / 60, 3.1)))
            rg = 1 - abs(noise.noise(Vector((math.cos(a) * rho / 22, math.sin(a) * rho / 22, 7.7))))
            hh *= 1 + 0.22 * nz + 0.25 * (rg - 0.5) * min(1.0, rho / 25)
            hh = max(hh, 0.0) * smooth(base * 4) if i else H
            dirn = (RH + q * (rho / R)).normalized()
            verts.append(dirn * (R + hh - 2.0))
            if i == 0: break
    # ring 0 is a single apex vertex
    for i in range(1, NR + 1):
        for j in range(NA):
            j2 = (j + 1) % NA
            if i == 1: faces.append((0, 1 + j, 1 + j2))
            else:
                a0 = 1 + (i - 2) * NA; a1 = 1 + (i - 1) * NA
                faces.append((a0 + j, a1 + j, a1 + j2, a0 + j2))
    me = bpy.data.meshes.new('Mountain'); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new('Mountain', me); sc.collection.objects.link(ob)
    m = bpy.data.materials.new('Rock'); m.use_nodes = True; nt = m.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    geo = nt.nodes.new('ShaderNodeNewGeometry'); vl = nt.nodes.new('ShaderNodeVectorMath'); vl.operation = 'LENGTH'
    nt.links.new(geo.outputs['Position'], vl.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = R + 0.50 * H; mr.inputs['From Max'].default_value = R + 0.62 * H
    nt.links.new(vl.outputs['Value'], mr.inputs['Value'])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.025; nz.inputs['Detail'].default_value = 8
    nt.links.new(geo.outputs['Position'], nz.inputs['Vector'])
    add = nt.nodes.new('ShaderNodeMath'); add.operation = 'ADD'; nt.links.new(mr.outputs[0], add.inputs[0])
    sub = nt.nodes.new('ShaderNodeMath'); sub.operation = 'SUBTRACT'; nt.links.new(nz.outputs['Fac'], sub.inputs[0]); sub.inputs[1].default_value = 0.5
    nt.links.new(sub.outputs[0], add.inputs[1]); cl = nt.nodes.new('ShaderNodeClamp'); nt.links.new(add.outputs[0], cl.inputs[0])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
    nt.links.new(cl.outputs[0], mx.inputs['Factor'])
    rk = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(nz.outputs['Fac'], rk.inputs[0])
    rk.color_ramp.elements[0].color = (0.10, 0.085, 0.07, 1); rk.color_ramp.elements[1].color = (0.30, 0.25, 0.20, 1)
    nt.links.new(rk.outputs[0], mx.inputs['A']); mx.inputs['B'].default_value = (0.85, 0.87, 0.9, 1)
    nt.links.new(mx.outputs['Result'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = 0.9
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.6; bump.inputs['Distance'].default_value = 2.0
    nz2 = nt.nodes.new('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = 0.9; nz2.inputs['Detail'].default_value = 10
    nt.links.new(geo.outputs['Position'], nz2.inputs['Vector']); nt.links.new(nz2.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs[0], bs.inputs['Normal'])
    # the low skirt dissolves into the plate's ground (no visible base disc); slight blue haze on the lower slopes
    fr = nt.nodes.new('ShaderNodeMapRange'); fr.inputs['From Min'].default_value = R + 1.0; fr.inputs['From Max'].default_value = R + 18.0
    nt.links.new(vl.outputs['Value'], fr.inputs['Value'])
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mix = nt.nodes.new('ShaderNodeMixShader')
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    hz = nt.nodes.new('ShaderNodeMapRange'); hz.inputs['From Min'].default_value = R; hz.inputs['From Max'].default_value = R + 60.0
    nt.links.new(vl.outputs['Value'], hz.inputs['Value'])
    hm = nt.nodes.new('ShaderNodeMix'); hm.data_type = 'RGBA'; hm.inputs['B'].default_value = (0.45, 0.6, 0.85, 1)
    inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0; nt.links.new(hz.outputs[0], inv.inputs[1])
    sc_ = nt.nodes.new('ShaderNodeMath'); sc_.operation = 'MULTIPLY'; nt.links.new(inv.outputs[0], sc_.inputs[0]); sc_.inputs[1].default_value = 0.6
    nt.links.new(sc_.outputs[0], hm.inputs['Factor']); nt.links.new(mx.outputs['Result'], hm.inputs['A'])
    nt.links.new(hm.outputs['Result'], bs.inputs['Base Color'])
    nt.links.new(fr.outputs[0], mix.inputs['Fac']); nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(bs.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    ob.data.materials.append(m)
mountain()

# trails (curves) + stones (emissive balls), resized each frame to stay a few pixels wide
TRAILS, BALLS, TMATS = [], [], []
for k, s in enumerate(STONES):
    cu = bpy.data.curves.new(f'Trail{k}', 'CURVE'); cu.dimensions = '3D'; cu.bevel_resolution = 2
    sp = cu.splines.new('POLY'); ob = bpy.data.objects.new(f'Trail{k}', cu); sc.collection.objects.link(ob)
    m, e = emis(f'TrailM{k}', s[3], s[4]); cu.materials.append(m); TRAILS.append(ob); TMATS.append(e)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1.0); b = bpy.context.active_object; b.name = f'Stone{k}'
    for p in b.data.polygons: p.use_smooth = True
    mb, _ = emis(f'StoneM{k}', tuple(min(1, c * 0.5 + 0.5) for c in s[3]), s[4] * 2.5); b.data.materials.append(mb); BALLS.append(b)

def stone_state(k, t):
    v, a, b, col, em = STONES[k]; P = PATHS[k]; tf = P[-1][0]
    if t < a: return None, []
    x = min(1.0, (t - a) / (b - a)); tau = x * tf
    if k == 3 and t > b: tau = ((t - a) / (b - a)) * tf % tf; x = 1.0   # keeps circling
    pts = [p for (tt, p) in P if tt <= tau]
    i = len(pts) - 1
    head = P[min(i + 1, len(P) - 1)][1] if i + 1 < len(P) else P[-1][1]
    if i + 1 < len(P):
        t0, p0 = P[i]; t1, p1 = P[i + 1]; f = (tau - t0) / max(t1 - t0, 1e-9); head = p0.lerp(p1, f)
    if k == 3 and t > b: pts = [p for (_, p) in P]
    return head, pts + [head]

def set_scene(t):
    p, r, u, f, D = camera(t)
    cam.matrix_world = Matrix(((r[0], u[0], -f[0], p[0]), (r[1], u[1], -f[1], p[1]), (r[2], u[2], -f[2], p[2]), (0, 0, 0, 1)))
    for k in range(len(STONES)):
        head, pts = stone_state(k, t); tr, ball = TRAILS[k], BALLS[k]
        if head is None:
            tr.hide_render = ball.hide_render = True; continue
        tr.hide_render = False; ball.hide_render = False
        px = (head - p).length * (36.0 / LENS) / RES[0]          # km per pixel at the stone
        sp = tr.data.splines[0]; n = len(pts)
        if len(sp.points) != n:
            tr.data.splines.remove(sp); sp = tr.data.splines.new('POLY'); sp.points.add(n - 1)
        for i, q in enumerate(pts): sp.points[i].co = (q.x, q.y, q.z, 1.0)
        tr.data.bevel_depth = (1.4 if k == 3 else 0.9) * px * RES[0] / 1920
        ball.location = head; ball.scale = (2.6 * px * RES[0] / 1920,) * 3
        nxt = STONES[k + 1][1] if k + 1 < len(STONES) else 1e9
        TMATS[k].inputs['Strength'].default_value = STONES[k][4] * (1 - 0.55 * smooth((t - nxt) / 1.0))
        landed = k < 3 and t >= STONES[k][2]
        ball.scale = tuple(c * (0.7 if landed else 1.0) for c in ball.scale)

so = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN')); sc.collection.objects.link(so)
so.data.energy = arg('--sun', default=22.0); so.data.angle = math.radians(0.53)
so.rotation_euler = (-SUN).to_track_quat('-Z', 'Y').to_euler()
cd = bpy.data.cameras.new('Cam'); cd.lens = LENS; cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'
cd.clip_start = 5.0; cd.clip_end = 200000
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam

# ---------------------------------------------------------------- Earth plates (lib3d/earth) + comp
import earthplate as EP
def cam4(t): p, r, u, f, D = camera(t); return p, r, u, f
ep = EP.EarthPlates(os.path.join(CACHE, 'plates'), RES, LENS, SUN, cam4)
ep.prepare([fr['T'] for fr in FRAMES] if FRAMES else [T], (R + 400) * RH, -THROW, NRM, RH)
ep.setup(sc, arg('--envk', default=1.0))
ep.holdout(sc)
def set_plate(t): ep.at(t)

def render(out):
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    tmp = out + '.part.png'; sc.render.filepath = tmp
    bpy.ops.render.render(write_still=True); os.replace(tmp, out); print('WROTE', out, flush=True)
def at(t): set_scene(t); set_plate(t)
if FRAMES:
    for fr in FRAMES:
        if os.path.exists(fr['out']): continue
        t0 = time.time(); at(fr['T']); render(fr['out']); print('frame %.1fs' % (time.time() - t0), flush=True)
else:
    at(T); render(OUT)
