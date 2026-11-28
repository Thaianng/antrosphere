"""Vostok 1 in orbit and on the way down, 12 Apr 1961 (CDKG-02 chapter 5). Real-Earth plates under a Cycles craft.

  O1 366.00-383.68  07:21 UTC over the South Atlantic in morning sun: the craft flies itself ("mọi thứ đều tự động")
  O2 383.68-396.64  07:25:57 retro-fire ends (386.3, "động cơ hãm vừa tắt"); the straps let go (386.9) but the
                    instrument module hangs on by the cable bundle and the pair tumbles (from ~389, up to ~35 deg/s)
  RE 396.64-404.72  the sphere alone in the thickening air (about 60 -> 45 km), shock layer and wake glowing

Geometry: vostok1_path.py (orbit, Sun). World = local East-North-Up at the craft, metres, craft at the origin; plates
in ECEF km. Separation speed, tumble axis/rate and the re-entry descent profile are estimates [E]; time on O2 is
compressed (the real tumbling lasted ~10 min): "tái dựng".

    blender -b -P lib3d/gpu.py -P lib3d/scenes/vostok_orbit.py -- --shot O1|O2|RE (--t T --out x.png | --frames f.json) [--res W H] [--spp N]"""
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
SHOT = arg('--shot', default='O1', cast=str)
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=370.0), 'out': arg('--out', default='vo.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int)
CACHE = arg('--cache', default=os.path.join(HERE, 'cache', 'vostok_orbit_' + SHOT), cast=str)
import vostok1_path as V
from r7_globe_path import R, ecef
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.cycles.volume_bounces = 0; sc.cycles.volume_step_rate = 0.5; sc.cycles.volume_max_steps = 256
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default={'O1': 0.3, 'O2': 0.3, 'RE': -1.0}[SHOT])
sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sunE', default=5.5); sl.angle = math.radians(0.53)
so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so)
LENS = arg('--lens', default={'O1': 30.0, 'O2': 40.0, 'RE': 35.0}[SHOT])
cd = bpy.data.cameras.new('Cam'); cd.lens = LENS; cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'; cd.clip_start = 0.05; cd.clip_end = 50000
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam

# ---- time on the orbit (seconds after insertion) for each shot
T_REF = {'O1': 366.0, 'O2': 383.68, 'RE': 396.64}[SHOT]
def t_sim(T):
    if SHOT == 'O1': return V.t_of_utc(7, 21, 0) + (T - 366.0)
    if SHOT == 'O2': return V.t_of_utc(7, 25, 57) + (T - 386.3)
    return V.t_of_utc(7, 47, 0) + (T - 396.64)

# ---- where the craft is (ECEF km) and how it moves
RE_SUB = ecef(49.6, 43.4); RE_HEAD = math.radians(48.0); RE_GAMMA = math.radians(-24.0)
def re_state(T):
    up = Vector(RE_SUB); east = Vector((0, 0, 1)).cross(up).normalized(); north = up.cross(east)
    v = (north * math.cos(RE_HEAD) + east * math.sin(RE_HEAD)) * math.cos(RE_GAMMA) + up * math.sin(RE_GAMMA)   # unit
    u = T - 396.64; dist = 2.6 * u - 0.06 * u * u                                                                # km/s, slowing [E]
    return up * (R + 60.0) + v * dist, v
def frame_at(T):
    """ECEF position (km) and the local ENU axes there."""
    if SHOT == 'RE': s = re_state(T)[0]
    else: s = Vector(V.sat(t_sim(T)))
    up = s.normalized(); east = Vector((0, 0, 1)).cross(up).normalized(); north = up.cross(east)
    return s, up, east, north
def vel_enu(T):
    s, up, east, north = frame_at(T)
    if SHOT == 'RE': v = re_state(T)[1]
    else: v = (Vector(V.sat(t_sim(T) + 0.5)) - Vector(V.sat(t_sim(T) - 0.5))).normalized()
    return Vector((v.dot(east), v.dot(north), v.dot(up))).normalized()

# ---- craft
import vostok, common as C
piv = bpy.data.objects.new('Pivot', None); sc.collection.objects.link(piv); piv.rotation_mode = 'QUATERNION'
sa, pao = vostok.build(split=True)
root = sa.parent; root.parent = piv
COM_Z = 2.35                                                        # [E] combined centre of mass, local z
root.location = (0, 0, -COM_Z)
if SHOT == 'RE':
    for o in [pao] + list(pao.children_recursive): o.hide_render = True
    root.location = (0, 0, -vostok.SPHERE_C.z)                       # sphere centre at the pivot
    m = bpy.data.materials['VK_Sphere']; mx = next(n for n in m.node_tree.nodes if n.type == 'MIX')
    mx.inputs['A'].default_value = (0.07, 0.06, 0.05, 1); mx.inputs['B'].default_value = (0.03, 0.025, 0.02, 1)   # charred ablator
    for o in sa.children_recursive:
        if 'AntTop' in o.name: o.hide_render = True                  # burnt off
    b_ = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b_.inputs['Metallic'].default_value = 0.05
    mr_ = [n for n in m.node_tree.nodes if n.type == 'MAP_RANGE'][0]; mr_.inputs['To Min'].default_value = 0.7; mr_.inputs['To Max'].default_value = 0.9
SEP_T, TUMBLE_T0, TUMBLE_T1, W_MAX = 386.9, 389.0, 391.6, math.radians(35.0)
def sep(T): return 0.0 if SHOT != 'O2' else min(0.75, max(0.0, T - SEP_T) * 0.3)
def tumble_angle(T):
    if T < TUMBLE_T0: return 0.0
    a = T - TUMBLE_T0; r = TUMBLE_T1 - TUMBLE_T0
    return W_MAX * (a * a / (2 * r) if a < r else r / 2 + (a - r))
def attitude(T):
    vd = vel_enu(T)
    if SHOT == 'O1':                                                # free drift, nose roughly across the track
        base = (vd.cross(Vector((0, 0, 1))).normalized() * 0.6 + vd * 0.5 + Vector((0, 0, 0.4))).normalized().to_track_quat('Z', 'Y')
        return Quaternion((0.3, 1.0, 0.2), math.radians(1.6) * (T - T_REF)) @ base
    if SHOT == 'O2':                                                # oriented for the burn: nozzle forward (+z backward)
        base = (-vd).to_track_quat('Z', 'Y')
        ax = vd.cross(Vector((0, 0, 1))).normalized() * 0.85 + vd * 0.3 + Vector((0, 0, 0.42))
        return Quaternion(ax.normalized(), tumble_angle(T)) @ Quaternion(vd, 0.35 * tumble_angle(T)) @ base
    return vd.to_track_quat('Z', 'Y') @ Quaternion((1, 0, 0), math.radians(180)) @ Quaternion((1, 0.4, 0), math.radians(8) * math.sin(1.3 * (T - T_REF)))   # heat shield (sphere base, -z) into the flow, small wobble

# separation: sphere drifts out along +z of the stack; cable bundle stays hooked between mast top and sphere
MAST_TOP = vostok.SPHERE_C + Vector((0, -1, 0)) * (vostok.R_SA + 0.06)
cab_mat = C.mat('VK_Cable', (0.12, 0.11, 0.09), 0.6, 0.1)
CABLES = []
for k in range(5):
    cu = bpy.data.curves.new(f'Cable{k}', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.006 + 0.003 * (k % 2); cu.bevel_resolution = 2
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(1)
    o = bpy.data.objects.new(f'Cable{k}', cu); sc.collection.objects.link(o); o.data.materials.append(cab_mat); CABLES.append((o, sp, k))
def place_cables(T):
    d = sep(T); show = SHOT == 'O2' and d > 0.01
    for o, sp, k in CABLES:
        o.hide_render = not show
        if not show: continue
        off = Vector(((k - 2) * 0.035, 0.0, (k % 3) * 0.02))
        a = root.matrix_world @ (MAST_TOP + off)                                # module side (pao is fixed in root)
        b = sa.matrix_world @ (MAST_TOP + off + Vector((0.05, 0.06, -0.04)))
        sag = (b - a).length * 0.12 * (1 - min(1, d / 0.75) ** 4)
        p0, p1 = sp.bezier_points
        p0.co = a; p1.co = b; mid = (a + b) / 2 + Vector((0, 0, -sag))
        for p, h in ((p0, mid), (p1, mid)): p.handle_left = p.handle_right = p.co.lerp(h, 0.6)

# TDU plume (vacuum, faint), pyro flashes
def emis_mat(name, col, k):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (*col, 1); e.inputs['Strength'].default_value = k
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); ad = nt.nodes.new('ShaderNodeAddShader')     # see-through glow, adds light only
    nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(e.outputs[0], ad.inputs[1])
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(ad.outputs[0], out.inputs['Surface']); return m, e
bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.16, radius2=1.1, depth=3.2, location=(0, 0, -1.6)); plume = bpy.context.object
plume.rotation_euler = (math.pi, 0, 0); bpy.ops.object.transform_apply(rotation=True)
for c_ in list(plume.users_collection): c_.objects.unlink(plume)
sc.collection.objects.link(plume); plume.parent = pao
pm, pe = emis_mat('Plume', (1.0, 0.55, 0.3), 0.25); plume.data.materials.append(pm); plume.visible_shadow = False
FLASH = []
for k in range(4):
    a = math.radians(45 + 90 * k); p = vostok.SPHERE_C + Vector((math.cos(a) * math.sin(math.radians(150)), math.sin(a) * math.sin(math.radians(150)), math.cos(math.radians(150)))) * (vostok.R_SA + 0.03)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=p); f = bpy.context.object
    for c_ in list(f.users_collection): c_.objects.unlink(f)
    sc.collection.objects.link(f); f.parent = pao; fm, fe = emis_mat(f'Flash{k}', (1.0, 0.85, 0.6), 0); f.data.materials.append(fm); FLASH.append((f, fe))

# re-entry shock layer and wake (emission volumes around the sphere, sphere frame: +z = into the flow)
TV = []
if SHOT == 'RE':
    def node_mat(name):
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
        for n in list(nt.nodes): nt.nodes.remove(n)
        return m, nt
    def Mth(nt, op, a, b=None):
        n = nt.nodes.new('ShaderNodeMath'); n.operation = op
        for k, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[k].default_value = v
            else: nt.links.new(v, n.inputs[k])
        return n.outputs[0]
    def tval(nt, fn): n = nt.nodes.new('ShaderNodeValue'); TV.append((n, fn)); return n.outputs[0]
    FLOW = bpy.data.objects.new('Flow', None); sc.collection.objects.link(FLOW); FLOW.rotation_mode = 'QUATERNION'
    def box(name, lo, hi):
        bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = name
        o.scale = [hi[i] - lo[i] for i in range(3)]; o.location = [(hi[i] + lo[i]) / 2 for i in range(3)]
        bpy.ops.object.transform_apply(scale=True, location=True); o.parent = FLOW; return o
    def vol_out(nt, emis, col_a, col_b, mixf):
        e = nt.nodes.new('ShaderNodeEmission'); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        mx.inputs['A'].default_value = (*col_a, 1); mx.inputs['B'].default_value = (*col_b, 1); nt.links.new(mixf, mx.inputs['Factor'])
        nt.links.new(mx.outputs['Result'], e.inputs['Color']); nt.links.new(emis, e.inputs['Strength'])
        o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs['Volume'])
    def heat(T): return 1.0 - 0.55 * ss((T - 398.5) / 6.0)          # peak heating already past at 60 km; fading as it slows [E]
    sh = box('Sheath', (-2.4, -2.4, -0.6), (2.4, 2.4, 1.75)); m, nt = node_mat('SheathVol'); sh.data.materials.append(m)
    tco = nt.nodes.new('ShaderNodeTexCoord'); s_ = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tco.outputs['Object'], s_.inputs[0])
    rho2 = Mth(nt, 'ADD', Mth(nt, 'MULTIPLY', s_.outputs['X'], s_.outputs['X']), Mth(nt, 'MULTIPLY', s_.outputs['Y'], s_.outputs['Y']))
    zsh = Mth(nt, 'SUBTRACT', 1.42, Mth(nt, 'DIVIDE', rho2, 2.6))      # bow shock ~0.27 m ahead of the 1.15 m sphere
    q = Mth(nt, 'SUBTRACT', zsh, s_.outputs['Z'])
    r3 = Mth(nt, 'SQRT', Mth(nt, 'ADD', rho2, Mth(nt, 'MULTIPLY', s_.outputs['Z'], s_.outputs['Z'])))
    outside = Mth(nt, 'GREATER_THAN', r3, 1.16)
    n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 3.0; n4.inputs['Detail'].default_value = 4
    nt.links.new(tco.outputs['Object'], n4.inputs['Vector']); nt.links.new(tval(nt, lambda T: T * 7.0), n4.inputs['W'])
    lay = Mth(nt, 'MULTIPLY', Mth(nt, 'GREATER_THAN', q, 0), Mth(nt, 'EXPONENT', Mth(nt, 'DIVIDE', q, -0.1)))
    lay = Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', lay, outside), Mth(nt, 'ADD', 0.7, Mth(nt, 'MULTIPLY', n4.outputs['Fac'], 0.6)))
    lay = Mth(nt, 'MULTIPLY', lay, Mth(nt, 'EXPONENT', Mth(nt, 'DIVIDE', Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', 1.25, s_.outputs['Z'])), -0.32)))
    vol_out(nt, Mth(nt, 'MULTIPLY', lay, tval(nt, lambda T: 22.0 * heat(T))), (1.0, 0.36, 0.08), (1.0, 0.78, 0.5), Mth(nt, 'MINIMUM', 1, Mth(nt, 'MULTIPLY', lay, 1.2)))
    WL = 60.0
    wk = box('Wake', (-6, -6, -WL), (6, 6, 0.4)); m, nt = node_mat('WakeVol'); wk.data.materials.append(m)
    tco = nt.nodes.new('ShaderNodeTexCoord'); s_ = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tco.outputs['Object'], s_.inputs[0])
    sd = Mth(nt, 'MAXIMUM', 0, Mth(nt, 'MULTIPLY', s_.outputs['Z'], -1.0))
    rho = Mth(nt, 'SQRT', Mth(nt, 'ADD', Mth(nt, 'MULTIPLY', s_.outputs['X'], s_.outputs['X']), Mth(nt, 'MULTIPLY', s_.outputs['Y'], s_.outputs['Y'])))
    wid = Mth(nt, 'ADD', 0.6, Mth(nt, 'MULTIPLY', sd, 0.025))
    cx = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(s_.outputs['X'], cx.inputs[0]); nt.links.new(s_.outputs['Y'], cx.inputs[1])
    nt.links.new(Mth(nt, 'ADD', s_.outputs['Z'], tval(nt, lambda T: T * 140.0)), cx.inputs[2])
    n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 0.5; n4.inputs['Detail'].default_value = 6; n4.inputs['Roughness'].default_value = 0.6
    nt.links.new(cx.outputs[0], n4.inputs['Vector']); nt.links.new(tval(nt, lambda T: T * 1.2), n4.inputs['W'])
    core = Mth(nt, 'EXPONENT', Mth(nt, 'MULTIPLY', Mth(nt, 'DIVIDE', Mth(nt, 'MULTIPLY', rho, rho), Mth(nt, 'MULTIPLY', wid, wid)), -1.0))
    fall = Mth(nt, 'EXPONENT', Mth(nt, 'DIVIDE', sd, -14.0))
    trail = Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', core, fall), Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', Mth(nt, 'MULTIPLY', n4.outputs['Fac'], 1.8), 0.45)))
    vol_out(nt, Mth(nt, 'MULTIPLY', trail, tval(nt, lambda T: 2.0 * heat(T))), (0.95, 0.25, 0.05), (1.0, 0.55, 0.2), Mth(nt, 'MINIMUM', 1, core))
    pl = bpy.data.lights.new('Glow', 'POINT'); pl.color = (1.0, 0.55, 0.25); pl.shadow_soft_size = 0.8
    plo = bpy.data.objects.new('Glow', pl); sc.collection.objects.link(plo); plo.parent = FLOW; plo.location = (0, 0, 1.35)
    TV.append((None, lambda T: setattr(pl, 'energy', 9000.0 * heat(T))))

# ---- cameras (local ENU, metres, relative to the pivot)
def look(pos, target, roll_up=Vector((0, 0, 1))):
    vd = (target - pos).normalized(); rt = vd.cross(roll_up).normalized(); cu = rt.cross(vd); return vd, rt, cu
def camera(T):
    u = T - T_REF; vd = vel_enu(T); side = vd.cross(Vector((0, 0, 1))).normalized()
    if SHOT == 'O1':     # trailing a little behind and to the sunward side, Earth's limb across the upper frame
        pos = -vd * (9.5 - 0.08 * u) + side * (6.0 + 0.06 * u) + Vector((0, 0, 3.4)); tg = Vector((0, 0, -1.2)) + vd * 0.6
    elif SHOT == 'O2':   # side-on to the stack, slow push
        pos = side * (8.4 - 0.07 * u) - vd * 2.0 + Vector((0, 0, 1.6)); tg = Vector((0, 0, -0.3))
    else:                # abeam and a little ahead: the glowing heat shield in profile, the wake streaming back across the frame
        pos = vd * 2.5 + side * (7.5 - 0.1 * u) + Vector((0, 0, 1.8)); tg = -vd * 2.0
    vd_, rt, cu = look(pos, tg); return pos, vd_, rt, cu
def cam_ecef(T):
    s, up, east, north = frame_at(T); E = Matrix((east, north, up)).transposed()
    pos, vd, rt, cu = camera(T); return (tuple(s + E @ pos / 1000.0), tuple(E @ rt), tuple(E @ cu), tuple(E @ vd))
def sun_ecef(T): return Vector(V.sun(t_sim(T))).normalized()

import earthplate as EP
SUN0 = sun_ecef(T_REF)
STRAPS = [o for o in pao.children_recursive if '_Strap' in o.name or '_Whip' in o.name]
ep = EP.EarthPlates(os.path.join(CACHE, 'plates'), RES, LENS, list(SUN0), cam_ecef, region='none')
s0, up0, e0, n0 = frame_at(T_REF); E0 = Matrix((e0, n0, up0)).transposed()
ep.prepare([fr['T'] for fr in FRAMES], tuple(s0), tuple(-(E0 @ Vector((1, 0, 0)))), tuple(E0 @ Vector((0, 1, 0))), tuple(up0))
ep.setup(sc, arg('--envk', default=2.5))

def at(T):
    s, up, east, north = frame_at(T); toL = Matrix((east, north, up))
    piv.rotation_quaternion = attitude(T)
    if SHOT == 'O2':
        sa.location = (0, 0, sep(T))
        for o in STRAPS: o.hide_render = T > SEP_T + 0.08           # pyro-cut straps fall away under the flash
    bpy.context.view_layer.update(); place_cables(T)
    k = 0.0 if SHOT != 'O2' else (1.0 - ss((T - 386.0) / 0.5))
    plume.hide_render = True;     # TDU exhaust in vacuum and daylight: practically invisible
    _ = k; pe.inputs['Strength'].default_value = 0.25 * k
    for f, fe in FLASH:
        a = T - SEP_T; fl = 0.0 if SHOT != 'O2' or a < 0 or a > 0.4 else (1 - a / 0.4) ** 2
        f.hide_render = fl <= 0.01; fe.inputs['Strength'].default_value = 60 * fl
    if SHOT == 'RE':
        FLOW.rotation_quaternion = vel_enu(T).to_track_quat('Z', 'Y')
        for n, fn in TV:
            if n is None: fn(T)
            else: n.outputs[0].default_value = fn(T)
    pos, vd, rt, cu = camera(T); cam.location = pos; cam.rotation_euler = Matrix((rt, cu, -vd)).transposed().to_euler()
    so.rotation_euler = (-(toL @ SUN0)).to_track_quat('-Z', 'Y').to_euler()
    ep.at(T)

for fr in FRAMES:
    if os.path.exists(fr['out']): continue
    at(fr['T']); os.makedirs(os.path.dirname(os.path.abspath(fr['out'])), exist_ok=True)
    tmp = fr['out'] + '.part.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, fr['out']); print('WROTE', fr['out'], flush=True)
