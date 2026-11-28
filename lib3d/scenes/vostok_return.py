"""Gagarin's way home, 12 Apr 1961 (CDKG-02): the sphere's hatch blows at ~7 km, the seat fires him out, and he comes
down on his own parachute onto a field near the Volga (Smelovka, ~26 km SW of Engels, 51.27 N 45.99 E; ~08:05 UTC,
landing ~10:55 local time, Sun ~38 deg up in the south-south-east).

  S   0.00-  6.44  from below: the orange suit under the canopy against the morning sky
  F1  6.44- 17.16  what the farm woman and her granddaughter saw: a figure under a parachute over the field (their eye height)
  E1 404.72-410.90 the charred sphere at ~7 km: hatch off (408.3), seat out (409.8)
  E2 410.90-413.92 under the main canopy, ~4 km up, the steppe below
  F2 413.92-417.56 the field again, lower and closer

Field shots: Poly Haven HDRI "ludwikowice_farmland" (CC0; dry early-spring grass, partly cloudy) as sky + ground from
eye height. E shots: real-Earth plates (lib3d/earth) at the true place. Descent rate ~6 m/s under the main canopy,
seat-ejection speed and timings compressed to the narration [E]: "tái dựng".

    blender -b -P lib3d/gpu.py -P lib3d/scenes/vostok_return.py -- --shot S|F1|E1|E2|F2 (--t T --out x.png | --frames f.json) [--res W H] [--spp N]"""
import bpy, math, sys, os, json
import numpy as np
from mathutils import Vector, Matrix, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE); ROOT = os.path.dirname(LIB)
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(LIB, 'earth')); sys.path.insert(0, os.path.join(LIB, 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='F1', cast=str)
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=12.0), 'out': arg('--out', default='vr.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int)
HDRI = arg('--hdri', default=os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-02', 'assets', 'dl', 'ludwikowice_farmland', 'ludwikowice_farmland.hdr'), cast=str)
CACHE = arg('--cache', default=os.path.join(HERE, 'cache', 'vostok_return_' + SHOT), cast=str)
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=0.0)
sc.render.use_motion_blur = SHOT in ('E1',); sc.render.motion_blur_shutter = 0.5
LENS0 = {'S': 24.0, 'F1': 35.0, 'E1': 30.0, 'E2': 28.0, 'F2': 55.0}[SHOT]
cd = bpy.data.cameras.new('Cam'); cd.lens = LENS0; cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'; cd.clip_start = 0.05; cd.clip_end = 60000
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam

import cosmonaut, parachute, vostok, common as C
FIELD = SHOT in ('S', 'F1', 'F2')
SKY = True                                                          # every shot lights from the HDRI; E shots look up into its sky

# ---------------- world
SUN_DIR = None
if SKY:
    img = bpy.data.images.load(HDRI)
    w = bpy.data.worlds.new('Field'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    tc = wn.nodes.new('ShaderNodeTexCoord'); mp = wn.nodes.new('ShaderNodeMapping'); env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = img
    bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = arg('--envk', default=1.0); wo = wn.nodes.new('ShaderNodeOutputWorld')
    wn.links.new(tc.outputs['Generated'], mp.inputs['Vector']); wn.links.new(mp.outputs[0], env.inputs['Vector'])
    wn.links.new(env.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], wo.inputs[0])
    # brightest pixel = the Sun: its direction in Blender's equirect convention (u = 0.5 -> -y ... ) via the lookup below
    W_, H_ = img.size; px = np.empty(W_ * H_ * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(H_, W_, 4)[..., :3].sum(-1)
    small = px[::8, ::8]; j, i = np.unravel_index(np.argmax(small), small.shape); u = (i * 8 + 4) / W_; v = (j * 8 + 4) / H_   # v from the bottom
    az = (u - 0.5) * 2 * math.pi; el = (v - 0.5) * math.pi
    SUN_DIR = Vector((-math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))     # Blender: u = atan2(y, -x)/2pi + 0.5
    print('SUN', round(math.degrees(az), 1), round(math.degrees(el), 1), flush=True)
    del px, small

# ---------------- the cosmonaut under his canopy
rig = bpy.data.objects.new('Rig', None); sc.collection.objects.link(rig); rig.rotation_mode = 'QUATERNION'
arm, body = cosmonaut.build(pose='hang' if SHOT != 'E1' else 'seat')
arm.parent = rig; arm.location = (0, 0, -cosmonaut.HARNESS.z)
chute = None
if SHOT != 'E1':
    chute = parachute.build(D=7.0, lines=6.2); chute.parent = rig
    chute.location = (0, 0, 0.0)

# ---------------- field shots: eye-height camera at the HDRI origin; the figure placed in the sky
def sway(T):
    return Quaternion((1, 0, 0), math.radians(4.0) * math.sin(0.9 * T)) @ Quaternion((0, 1, 0), math.radians(3.0) * math.sin(0.7 * T + 1.0)) @ Quaternion((0, 0, 1), math.radians(9.0) * math.sin(0.12 * T))
if FIELD:
    s_az = math.atan2(SUN_DIR.y, SUN_DIR.x)
    A = s_az + math.radians(arg('--offaz', default=115.0))          # where the figure hangs: side-lit, clouds behind
    HD = Vector((math.cos(A), math.sin(A), 0.0))
    def place(T):
        if SHOT == 'F1': d, z = 300.0 - 1.5 * (T - 6.44), 150.0 - 6.0 * (T - 6.44)
        elif SHOT == 'F2': d, z = 120.0 - 1.2 * (T - 413.92), 48.0 - 6.0 * (T - 413.92)
        else: d, z = 0.0, 900.0 - 6.0 * T
        return HD * d + Vector((0, 0, z))
    def camera(T):
        if SHOT == 'S':                                               # under him, looking up past his boots at the canopy, Sun behind the cloth
            # three-quarter view from below and to the side: the whole figure hanging under the canopy against the sky,
            # slow push in (the straight-up view made him a pair of boots at the canopy's rim)
            p = place(T); k = ss(T / 6.44); side = Vector((-HD.y, HD.x, 0))
            pos = p + side * (14.0 - 2.5 * k) - HD * 4.0 + Vector((0, 0, -4.5))
            tg = p + Vector((0, 0, 2.9))
            vd = (tg - pos).normalized(); rt = vd.cross(Vector((0, 0, 1))).normalized(); cu = rt.cross(vd); return pos, vd, rt, cu, 25.0
        pos = Vector((0, 0, 1.6)); p = place(T)
        if SHOT == 'F1':
            k = ss((T - 11.6) / 4.6); lens = 35.0 + 45.0 * k
            tg = p * (0.55 + 0.45 * k) + Vector((0, 0, 1.6)) * (1 - (0.55 + 0.45 * k)) + Vector((0, 0, 3.0 * k))
        else:
            lens = LENS0; tg = p + Vector((0, 0, 2.0))
        vd = (tg - pos).normalized(); rt = vd.cross(Vector((0, 0, 1))).normalized(); cu = rt.cross(vd); return pos, vd, rt, cu, lens
    sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sunE', default=4.0); sl.angle = math.radians(1.0)
    so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so); so.rotation_euler = (-SUN_DIR).to_track_quat('-Z', 'Y').to_euler()
    for o in (sl,): pass
    sc.world.cycles_visibility.diffuse = True
    def at(T):
        rig.location = place(T); rig.rotation_quaternion = Quaternion((0, 0, 1), A + math.pi / 2) @ sway(T)
        pos, vd, rt, cu, lens = camera(T); cam.location = pos; cam.rotation_euler = Matrix((rt, cu, -vd)).transposed().to_euler(); cd.lens = lens

# ---------------- E shots: real Earth below (plates), the place and the Sun of 08:0x UTC
else:
    from r7_globe_path import R, ecef
    LAND = Vector(ecef(51.27, 45.99)); E_ = Vector((0, 0, 1)).cross(LAND).normalized(); N_ = LAND.cross(E_)
    SUN_E = Vector(ecef(8.6, (12.0 - 8.05) * 15.0 + 0.25)).normalized()
    SUN_L = Vector((SUN_E.dot(E_), SUN_E.dot(N_), SUN_E.dot(LAND)))
    sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sunE', default=4.5); sl.angle = math.radians(0.53)
    so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so); so.rotation_euler = (-SUN_L).to_track_quat('-Z', 'Y').to_euler()
    ALT = {'E1': 7000.0, 'E2': 4000.0}[SHOT]
    # local ENU at the landing point; positions in metres. The sphere / the man drift toward the landing point from the SW
    BASE = Vector((-2600.0, -1900.0, ALT)) if SHOT == 'E1' else Vector((-1200.0, -800.0, ALT))
    if SHOT == 'E1':
        sa, pao = vostok.build(split=True); rootv = sa.parent
        for o in [pao] + list(pao.children_recursive): o.hide_render = True
        m = bpy.data.materials['VK_Sphere']; mx = next(n for n in m.node_tree.nodes if n.type == 'MIX')
        mx.inputs['A'].default_value = (0.08, 0.07, 0.06, 1); mx.inputs['B'].default_value = (0.035, 0.03, 0.025, 1)
        b_ = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b_.inputs['Metallic'].default_value = 0.05
        for o in sa.children_recursive:
            if 'AntTop' in o.name: o.hide_render = True
        cap = bpy.data.objects.new('Capsule', None); sc.collection.objects.link(cap); cap.rotation_mode = 'QUATERNION'
        rootv.parent = cap; rootv.location = -vostok.SPHERE_C
        # the ejection hatch lid (a spherical cap over the hatch ring) and the seat
        th, a0 = math.radians(62), 0.0; HN = Vector((math.sin(th) * math.cos(a0), math.sin(th) * math.sin(a0), math.cos(th)))
        rr = 0.50; hgt = vostok.R_SA - math.sqrt(vostok.R_SA ** 2 - rr ** 2)
        lid = C.lathe('Lid', [(0.0, hgt + 0.012), (rr * 0.5, hgt * 0.78 + 0.012), (rr, 0.012), (rr, -0.02), (0.0, -0.02)], 64)
        sc.collection.objects.link(lid); lid.data.materials.append(m); lid.rotation_mode = 'QUATERNION'
        HQ = HN.to_track_quat('Z', 'Y'); HP = HN * (vostok.R_SA - hgt)
        seat = bpy.data.objects.new('Seat', None); sc.collection.objects.link(seat); seat.rotation_mode = 'QUATERNION'
        metal = C.mat('SeatMetal', (0.25, 0.26, 0.24), 0.5, 0.6); pad = C.mat('SeatPad', (0.10, 0.10, 0.09), 0.8, 0.0)
        for nm, a_, b_, r_, mt in (('RailL', (0.24, 0.1, -0.1), (0.24, 0.12, 1.2), 0.03, metal), ('RailR', (-0.24, 0.1, -0.1), (-0.24, 0.12, 1.2), 0.03, metal),
                                   ('Back', (0.0, 0.14, 0.15), (0.0, 0.14, 1.05), 0.2, pad), ('Head', (0.0, 0.12, 1.12), (0.0, 0.12, 1.32), 0.13, pad),
                                   ('Pan', (0.0, 0.1, 0.05), (0.0, -0.42, 0.08), 0.2, pad), ('Rocket', (0.0, 0.22, -0.25), (0.0, 0.22, 0.4), 0.07, metal)):
            o = C.cyl('Seat' + nm, Vector(a_), Vector(b_), r_, mt, 16); sc.collection.objects.link(o); o.parent = seat
        arm.parent = seat; arm.location = (0, -0.12, -0.95)
        fl, fe = None, None
        fm = bpy.data.materials.new('SeatFlame'); fm.use_nodes = True; fnt = fm.node_tree
        for n in list(fnt.nodes): fnt.nodes.remove(n)
        fe = fnt.nodes.new('ShaderNodeEmission'); fe.inputs['Color'].default_value = (1.0, 0.45, 0.12, 1); ftr = fnt.nodes.new('ShaderNodeBsdfTransparent'); fad = fnt.nodes.new('ShaderNodeAddShader')
        fnt.links.new(ftr.outputs[0], fad.inputs[0]); fnt.links.new(fe.outputs[0], fad.inputs[1]); fo = fnt.nodes.new('ShaderNodeOutputMaterial'); fnt.links.new(fad.outputs[0], fo.inputs['Surface'])
        fl = C.cyl('SeatFlame', Vector((0.0, 0.22, -0.25)), Vector((0.0, 0.22, -0.95)), 0.07, fm, 16, 0.16); sc.collection.objects.link(fl); fl.parent = seat
        T_HATCH, T_SEAT = 408.3, 409.8
    def place(T):
        u = T - {'E1': 404.72, 'E2': 410.9}[SHOT]
        v = Vector((25.0, 18.0, -140.0)) if SHOT == 'E1' else Vector((3.0, 2.0, -6.0))     # sphere at terminal speed ~140 m/s at 7 km (2.46 t, 4.2 m^2) [E]
        return BASE + v * u
    if SHOT == 'E1':                                                 # the ejection hatch turned toward camera-right and up
        _c = Vector((9.0, -14.0, -4.0)).normalized(); _vd = -_c; _rt = _vd.cross(Vector((0, 0, 1))).normalized()
        N_T = (_c * 0.35 + _rt * 0.75 + Vector((0, 0, 0.55))).normalized(); Q0 = HN.rotation_difference(N_T)
    def cap_q(T): return Quaternion(N_T, math.radians(10.0) * (T - 404.72)) @ Quaternion(_rt, math.radians(6.0) * math.sin(0.8 * (T - 404.72))) @ Q0
    def camera(T):
        p = place(T)
        if SHOT == 'E1':      # falling alongside and a little below, looking up: the sphere against the sky, the seat leaves upward
            pos = p + Vector((9.0, -14.0, -4.0)); tg = p + Vector((0, 0, 3.8)) + _rt * 3.2; lens = LENS0
        else:                 # a little below him, looking up past the boots to the canopy
            pos = p + Vector((9.0, -11.0, -3.0)); tg = p + Vector((0, 0, 4.6)); lens = LENS0
        vd = (tg - pos).normalized(); rt = vd.cross(Vector((0, 0, 1))).normalized(); cu = rt.cross(vd); return pos, vd, rt, cu, lens
    def cam_ecef(T):
        pos, vd, rt, cu, lens = camera(T)
        M = Matrix((E_, N_, LAND)).transposed(); o = LAND * R + M @ pos / 1000.0
        return (tuple(o), tuple(M @ rt), tuple(M @ cu), tuple(M @ vd))
    so.rotation_euler = (-SUN_DIR).to_track_quat('-Z', 'Y').to_euler()    # the HDRI's own Sun
    def at(T):
        p = place(T)
        if SHOT == 'E1':
            cap.location = p; cap.rotation_quaternion = cap_q(T); bpy.context.view_layer.update()
            Mw = cap.matrix_world @ Matrix.Translation(-vostok.SPHERE_C)
            hp_w = Mw @ (vostok.SPHERE_C + HP); hn_w = (Mw.to_3x3() @ HN).normalized()
            if T < T_HATCH: lid.location = hp_w; lid.rotation_quaternion = cap.rotation_quaternion @ HQ
            else:
                a = T - T_HATCH; lid.location = hp_w + hn_w * (12.0 * a) + Vector((0, 0, 30.0 * a * a));   # the light lid is braked by the air: it falls behind (rises relative to the sphere)
                lid.rotation_quaternion = cap.rotation_quaternion @ HQ @ Quaternion((1, 0.3, 0), 9.0 * a)
            if T < T_SEAT:
                seat.hide_render = True; seat.location = Mw @ vostok.SPHERE_C
                for o in seat.children_recursive: o.hide_render = True
                arm.hide_render = body.hide_render = True
            else:
                a = T - T_SEAT
                for o in seat.children_recursive: o.hide_render = False
                body.hide_render = False
                rel = 59.0 * (a - 1.5 * (1 - math.exp(-a / 1.5)))           # seat + man fall slower (terminal ~80 m/s): they drop behind the sphere
                seat.location = hp_w + hn_w * (0.6 + 13.0 * 1.4 * (1 - math.exp(-a / 1.4))) + Vector((0, 0, rel))
                seat.rotation_quaternion = hn_w.to_track_quat('Z', 'Y') @ Quaternion((1, 0, 0), math.radians(40) * a)
                fl.hide_render = a > 0.35; fe.inputs['Strength'].default_value = 6.0 * max(0.0, 1 - a / 0.35)
        else:
            rig.location = p; rig.rotation_quaternion = Quaternion((0, 0, 1), 0.8) @ sway(T)
        pos, vd, rt, cu, lens = camera(T); cam.location = pos; cam.rotation_euler = Matrix((rt, cu, -vd)).transposed().to_euler(); cd.lens = lens

for fr in FRAMES:
    if os.path.exists(fr['out']): continue
    at(fr['T']); os.makedirs(os.path.dirname(os.path.abspath(fr['out'])), exist_ok=True)
    tmp = fr['out'] + '.part.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, fr['out']); print('WROTE', fr['out'], flush=True)
