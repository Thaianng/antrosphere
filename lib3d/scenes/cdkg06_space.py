"""CDKG-06 space shots: Venus, Mars, Neptune with the craft that reached them (tái dựng / minh hoạ).

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg06_space.py -- --shot VENUS_SPACE|MARINER2|MARINER4|VENUS_APP|M3_ARR|M9_ORBIT|VOY_NEP|PLANETS
            (--t T --out x.png | --frames f.json) [--res W H] [--spp N] [--ev E]

Planets are spheres textured with Solar System Scope maps (CC BY 4.0) sampled by our own equirectangular lookup from object
coordinates, so a longitude/latitude on Mars is a known direction (the Tharsis volcano tops poke through the 1971 dust).
Scale trick: planets are shrunk by 1/100 together with their distance, so the angular size seen from the craft is true
(Mariner 2 at 34 773 km from Venus' centre -> Venus 20 deg across) while the craft stay in metres.
"""
import math, sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE); ROOT = os.path.dirname(LIB)
import bpy
from mathutils import Vector, Matrix, Quaternion, Euler
sys.path.insert(0, HERE)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='VENUS_SPACE', cast=str)
GLB = os.path.join(ROOT, 'out', 'glb'); MOD = os.path.join(ROOT, 'public', 'models'); TEX = os.path.join(ROOT, 'public', 'textures')
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=0.0), 'out': arg('--out', default='cdkg06s.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int)
KM = 10.0            # scene metres per km for planets and their distances (1/100 scale)
EV = {'VENUS_SPACE': -0.6, 'MARINER2': -0.6, 'MARINER4': 0.0, 'VENUS_APP': 0.1, 'M3_ARR': -0.2, 'M9_ORBIT': -0.1, 'VOY_NEP': 0.7, 'PLANETS': -0.3}

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100; sc.render.fps = 24
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; # brighter-than-real look (channel style, 11/12): exposure lift, a neutral fill on the dark sides, brighter stars
BRIGHT = arg('--bright', default=0.6); FILL = arg('--fill', default=0.3); STARS = arg('--stars', default=2.2)
sc.view_settings.exposure = arg('--ev', default=EV.get(SHOT, 0.0) + BRIGHT)
cd = bpy.data.cameras.new('Cam'); cd.sensor_width = 36; cd.clip_start = 0.05; cd.clip_end = 5e7
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam


def aim(pos, tgt, roll=0.0):
    up = Vector((0, 0, 1)); vd = (Vector(tgt) - Vector(pos)).normalized(); rt = vd.cross(up).normalized(); cu = rt.cross(vd)
    q = Matrix((rt, cu, -vd)).transposed().to_quaternion()
    if roll: q = q @ Quaternion((0, 0, 1), roll)
    cam.location = pos; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = q


def ease(u):
    u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)


def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt


def lonlat(lon, lat):
    lo, la = math.radians(lon), math.radians(lat); return Vector((math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)))


# ---------------------------------------------------------------- sky + Sun
SUN_DIR = Vector((-0.75, -0.55, 0.35)).normalized()     # direction TOWARD the Sun (per shot below)
def world(strength=0.05):
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    tc = wn.nodes.new('ShaderNodeTexCoord'); ev = wn.nodes.new('ShaderNodeTexEnvironment')
    ev.image = bpy.data.images.load(os.path.join(TEX, '8k_stars_milky_way.webp'), check_existing=True)
    wn.links.new(tc.outputs['Generated'], ev.inputs['Vector'])
    gm = wn.nodes.new('ShaderNodeGamma'); gm.inputs['Gamma'].default_value = 1.6; wn.links.new(ev.outputs['Color'], gm.inputs['Color'])
    bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = strength * STARS; wn.links.new(gm.outputs[0], bg.inputs['Color'])
    # craft get a faint neutral fill (planet shine is added per shot with an area light)
    lp = wn.nodes.new('ShaderNodeLightPath'); mix = wn.nodes.new('ShaderNodeMixShader'); fill = wn.nodes.new('ShaderNodeBackground')
    fill.inputs['Color'].default_value = (0.5, 0.52, 0.6, 1); fill.inputs['Strength'].default_value = FILL
    wn.links.new(lp.outputs['Is Camera Ray'], mix.inputs[0]); wn.links.new(fill.outputs[0], mix.inputs[1]); wn.links.new(bg.outputs[0], mix.inputs[2])
    o = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(mix.outputs[0], o.inputs['Surface'])


def sun(strength=4.5, col=(1.0, 0.97, 0.92)):
    sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = strength; sl.angle = math.radians(0.53); sl.color = col
    so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so)
    so.rotation_mode = 'QUATERNION'; so.rotation_quaternion = (-SUN_DIR).to_track_quat('-Z', 'Y'); return so


# ---------------------------------------------------------------- planets
def planet(name, tex, R_km, center, spin=0.0, rim=(0.9, 0.8, 0.6), rim_k=1.0, dust=0.0, volcano=False, gain=1.0, tilt=(0, 0, 0), sat=1.0):
    R = R_km * KM
    bpy.ops.mesh.primitive_uv_sphere_add(segments=256, ring_count=128, radius=R, location=center); ob = bpy.context.active_object; ob.name = name
    for p in ob.data.polygons: p.use_smooth = True
    ob.rotation_mode = 'XYZ'; ob.rotation_euler = Euler((tilt[0], tilt[1], spin))
    m, nt = node_mat(name); L = nt.links; N = nt.nodes
    tc = N.new('ShaderNodeTexCoord'); nrm = N.new('ShaderNodeVectorMath'); nrm.operation = 'NORMALIZE'; L.new(tc.outputs['Object'], nrm.inputs[0])
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(nrm.outputs[0], sep.inputs[0])
    at = N.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; L.new(sep.outputs['Y'], at.inputs[0]); L.new(sep.outputs['X'], at.inputs[1])
    uu = N.new('ShaderNodeMath'); uu.operation = 'MULTIPLY_ADD'; uu.inputs[1].default_value = 1 / (2 * math.pi); uu.inputs[2].default_value = 0.5; L.new(at.outputs[0], uu.inputs[0])
    asn = N.new('ShaderNodeMath'); asn.operation = 'ARCSINE'; L.new(sep.outputs['Z'], asn.inputs[0])
    vv = N.new('ShaderNodeMath'); vv.operation = 'MULTIPLY_ADD'; vv.inputs[1].default_value = 1 / math.pi; vv.inputs[2].default_value = 0.5; L.new(asn.outputs[0], vv.inputs[0])
    cmb = N.new('ShaderNodeCombineXYZ'); L.new(uu.outputs[0], cmb.inputs[0]); L.new(vv.outputs[0], cmb.inputs[1])
    im = N.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(TEX, tex), check_existing=True); im.interpolation = 'Cubic'
    L.new(cmb.outputs[0], im.inputs['Vector'])
    col = im.outputs['Color']
    if sat != 1.0:
        hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = sat; L.new(col, hs.inputs['Color']); col = hs.outputs[0]
    if gain != 1.0:
        g = N.new('ShaderNodeMix'); g.data_type = 'RGBA'; g.blend_type = 'MULTIPLY'; g.inputs['Factor'].default_value = 1.0
        g.inputs[7].default_value = (gain, gain, gain, 1); L.new(col, g.inputs[6]); col = g.outputs[2]
    if dust > 0:   # 1971 global storm: a near-uniform ochre veil, a hint of the albedo map, the four Tharsis summits stay dark
        dm = N.new('ShaderNodeMix'); dm.data_type = 'RGBA'; dm.inputs['Factor'].default_value = dust
        dm.inputs[7].default_value = (0.78, 0.36, 0.15, 1); L.new(col, dm.inputs[6]); col = dm.outputs[2]
        if volcano:
            acc = None
            for lon, lat, r in ((-133.8, 18.65, 4.0), (-120.1, -8.26, 2.4), (-113.0, 1.48, 2.0), (-104.5, 11.92, 2.0)):
                if r <= 0: continue
                d = N.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; d.inputs[1].default_value = lonlat(lon, lat); L.new(nrm.outputs[0], d.inputs[0])
                mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = math.cos(math.radians(r)); mr.inputs['From Max'].default_value = math.cos(math.radians(r * 0.1))
                L.new(d.outputs['Value'], mr.inputs['Value'])
                if acc is None: acc = mr.outputs[0]
                else:
                    mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; L.new(acc, mx.inputs[0]); L.new(mr.outputs[0], mx.inputs[1]); acc = mx.outputs[0]
            vm = N.new('ShaderNodeMix'); vm.data_type = 'RGBA'; L.new(acc, vm.inputs['Factor']); L.new(col, vm.inputs[6])
            vm.inputs[7].default_value = (0.42, 0.24, 0.14, 1); col = vm.outputs[2]
    b = N.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = 1.0; b.inputs['Specular IOR Level'].default_value = 0.0
    L.new(col, b.inputs['Base Color'])
    # limb haze: emission rim that only shows on the sunlit side
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.25
    geo = N.new('ShaderNodeNewGeometry'); dt = N.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; dt.inputs[1].default_value = SUN_DIR
    L.new(geo.outputs['Normal'], dt.inputs[0])
    lit = N.new('ShaderNodeMapRange'); lit.inputs['From Min'].default_value = -0.15; lit.inputs['From Max'].default_value = 0.4; L.new(dt.outputs['Value'], lit.inputs['Value'])
    pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.5; L.new(lw.outputs['Facing'], pw.inputs[0])
    k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; L.new(pw.outputs[0], k.inputs[0]); L.new(lit.outputs[0], k.inputs[1])
    ks = N.new('ShaderNodeMath'); ks.operation = 'MULTIPLY'; ks.inputs[1].default_value = 3.0 * rim_k; L.new(k.outputs[0], ks.inputs[0])
    em = N.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*rim, 1); L.new(ks.outputs[0], em.inputs['Strength'])
    add = N.new('ShaderNodeAddShader'); L.new(b.outputs[0], add.inputs[0]); L.new(em.outputs[0], add.inputs[1])
    out = N.new('ShaderNodeOutputMaterial'); L.new(add.outputs[0], out.inputs[0]); ob.data.materials.append(m)
    return ob


def face(ob, lon, lat, toward, spin=0.0):
    """orient a planet so the surface point (lon, lat) looks at `toward`, its north pole as close to world-up as possible;
    `spin` then turns it about its own axis (east-positive radians)"""
    d = lonlat(lon, lat); n = Vector((0, 0, 1)); e = n.cross(d).normalized(); nn = d.cross(e)
    w = (Vector(toward) - ob.location).normalized(); up = Vector((0, 0, 1)); we = up.cross(w).normalized(); wn = w.cross(we)
    Fo = Matrix((d, e, nn)).transposed(); Fw = Matrix((w, we, wn)).transposed()
    R = Fw @ Fo.transposed()
    ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = R.to_quaternion() @ Quaternion((0, 0, 1), spin)


# ---------------------------------------------------------------- craft
def craft(path, keep_cut=True, drop=()):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    def gone(o):
        n = o.name.split('.')[0]
        return o.type in ('CAMERA', 'LIGHT') or (not keep_cut and n.startswith('_cutaway')) or any(n.startswith(d) for d in drop)
    for o in list(new):
        if o.name in bpy.data.objects and gone(o):
            stack = [o]
            while stack:
                x = stack.pop(); stack.extend(x.children)
                if x.name in bpy.data.objects: bpy.data.objects.remove(x, do_unlink=True)
    new = [o for o in new if o.name in bpy.data.objects]
    root = bpy.data.objects.new(os.path.basename(path), None); sc.collection.objects.link(root)
    for o in new:
        if o.parent is None: o.parent = root
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == 'MESH' and o.visible_get() for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    ctr = (lo + hi) / 2
    for o in new:
        if o.parent == root: o.location -= ctr        # root origin = bbox centre
    print('CRAFT', os.path.basename(path), [round(x, 2) for x in lo], [round(x, 2) for x in hi], flush=True)
    piv = {o.name.split('.')[0]: o for o in new}
    root.rotation_mode = 'QUATERNION'
    return root, (hi - lo), piv


def planet_shine(col, power, loc, size=40.0):
    """light bounced off a big nearby planet onto the craft"""
    al = bpy.data.lights.new('Shine', 'AREA'); al.energy = power; al.color = col; al.size = size
    ao = bpy.data.objects.new('Shine', al); sc.collection.objects.link(ao); ao.location = loc
    ao.rotation_mode = 'QUATERNION'; ao.rotation_quaternion = (-Vector(loc)).normalized().to_track_quat('-Z', 'Y'); return ao


def spin_q(axis, ang):
    return Quaternion(Vector(axis).normalized(), ang)


# ---------------------------------------------------------------- shots
R_VEN, R_MAR, R_NEP = 6051.8, 3389.5, 24764.0
S = {}
if SHOT == 'VENUS_SPACE':           # a Venera-class craft (Venera 7 stack; bus = Venera 4 analogue) heading for a huge Venus
    SUN_DIR = Vector((-0.8, -0.2, 0.35)).normalized()
    world(0.06); sun(4.0)
    P = planet('Venus', '4k_venus_atmosphere.webp', R_VEN, Vector((9e3, 18.5e3 * KM, -2.5e3 * KM)), spin=1.0, rim=(1.0, 0.85, 0.55), rim_k=1.2, gain=1.45, sat=1.12)
    C, size, piv = craft(os.path.join(GLB, 'venera7.glb'))
    planet_shine((1.0, 0.85, 0.6), 400, (60, 300, -80), 120)
elif SHOT == 'MARINER2':            # 14 Dec 1962: Mariner 2 passes 34 773 km from Venus' centre (Venus ~20 deg across)
    SUN_DIR = Vector((-0.9, 0.25, 0.3)).normalized()
    world(0.06); sun(4.2)
    P = planet('Venus', '4k_venus_atmosphere.webp', R_VEN, Vector((0, 34773 * KM, 0)), spin=2.2, rim=(1.0, 0.85, 0.55), rim_k=1.2, gain=1.45, sat=1.12)
    C, size, piv = craft(os.path.join(MOD, 'mariner2.glb'))
    planet_shine((1.0, 0.85, 0.6), 250, (0, 200, 0), 120)
elif SHOT == 'MARINER4':            # 15 Jul 1965: Mariner 4 nears Mars (closest 9 846 km above the surface)
    SUN_DIR = Vector((-0.7, -0.45, 0.4)).normalized()
    world(0.06); sun(5.0)
    P = planet('Mars', '8k_mars.webp', R_MAR, Vector((0, 18000 * KM, -2200 * KM)), spin=math.radians(200), rim=(1.0, 0.7, 0.5), rim_k=0.5, gain=1.2)
    C, size, piv = craft(os.path.join(GLB, 'mariner4.glb'))
    planet_shine((1.0, 0.6, 0.4), 150, (0, 200, -30), 120)
elif SHOT == 'VENUS_APP':           # the early Venera probes died on the way: the craft drifts, tumbling, Venus a small crescent ahead
    SUN_DIR = Vector((-0.85, 0.4, 0.35)).normalized()   # Sun to the left and a little behind: Venus a fat crescent, the craft side-lit
    world(0.08); sun(4.5)
    P = planet('Venus', '4k_venus_atmosphere.webp', R_VEN, Vector((0, 70000 * KM, 2500 * KM)), spin=1.0, rim=(1.0, 0.85, 0.55), rim_k=2.0, gain=1.45, sat=1.12)
    C, size, piv = craft(os.path.join(GLB, 'venera7.glb'))
    planet_shine((1.0, 0.85, 0.6), 160, (20, 200, 20), 120)
elif SHOT == 'M3_ARR':              # Nov-Dec 1971: Mars 2/3 arrive at a planet hidden by its global dust storm
    SUN_DIR = Vector((-0.7, -0.5, 0.45)).normalized()
    world(0.06); sun(5.0)
    P = planet('Mars', '8k_mars.webp', R_MAR, Vector((0, 11000 * KM, -4200 * KM)), spin=math.radians(20), rim=(1.0, 0.65, 0.4), rim_k=0.8, dust=0.8, volcano=True, gain=1.1, sat=1.2)
    C, size, piv = craft(os.path.join(GLB, 'mars3.glb'))
    planet_shine((1.0, 0.6, 0.4), 200, (0, 150, -90), 120)
elif SHOT == 'M9_ORBIT':            # 14 Nov 1971: Mariner 9 in orbit; only the four Tharsis volcano tops show through the dust
    SUN_DIR = Vector((-0.65, -0.45, 0.6)).normalized()
    world(0.06); sun(5.0)
    # Tharsis (lon ~ -115, lat ~ 5) turned toward the camera (-y side seen from the craft looking +y, down)
    P = planet('Mars', '8k_mars.webp', R_MAR, Vector((0, 7000 * KM, -5600 * KM)), spin=0.0, rim=(1.0, 0.65, 0.4), rim_k=0.8, dust=0.8, volcano=True, gain=1.1, sat=1.2)
    C, size, piv = craft(os.path.join(MOD, 'mariner9.glb'))
    planet_shine((1.0, 0.6, 0.4), 220, (0, 60, -150), 160)
elif SHOT == 'VOY_NEP':             # Aug 1989: Voyager 2 leaves Neptune (Sun 30 AU away: light ~1/900 of Earth's -> exposure up)
    SUN_DIR = Vector((-0.95, -0.05, 0.3)).normalized()
    world(0.05); sun(2.2)
    P = planet('Neptune', '2k_neptune.webp', R_NEP, Vector((0, 70000 * KM, -6000 * KM)), spin=1.3, rim=(0.45, 0.7, 1.0), rim_k=0.8, gain=1.3, sat=1.3)
    C, size, piv = craft(os.path.join(MOD, 'voyager-detail.glb'))
    planet_shine((0.4, 0.6, 1.0), 60, (0, 220, -20), 160)
elif SHOT == 'PLANETS':             # Venus (left) and Mars (right), true relative size, side by side (minh hoạ)
    SUN_DIR = Vector((-0.55, -0.75, 0.35)).normalized()
    world(0.07); sun(4.5)
    PV = planet('Venus', '4k_venus_atmosphere.webp', R_VEN, Vector((-8000 * KM, 32000 * KM, 0)), spin=1.0, rim=(1.0, 0.85, 0.55), rim_k=1.2, gain=1.45, sat=1.12)
    PM = planet('Mars', '8k_mars.webp', R_MAR, Vector((7600 * KM, 32000 * KM, -600 * KM)), spin=math.radians(110), rim=(1.0, 0.65, 0.4), rim_k=0.6, gain=1.2)
    C = None


def pose(T):
    try:
        from cdkg06_frames import SPAN
        u = T - SPAN[SHOT][0]; dur = SPAN[SHOT][1] - SPAN[SHOT][0]
    except Exception:
        u, dur = T, 10.0
    k = ease(u / dur)
    if SHOT == 'VENUS_SPACE':
        C.location = (0, 0.25 * u, 0); C.rotation_quaternion = spin_q((1, 0.2, 0), math.radians(-70)) @ spin_q((0, 0, 1), 0.04 * u)
        c = Vector((-6.5 + 1.2 * k, -9.0 + 2.5 * k, 1.6 - 0.4 * k)); aim(c, Vector((2.0, 30, -3)) * (0.6 + 0.4 * k) + Vector(C.location) * 0); cd.lens = 30
        P.rotation_euler.z = 1.0 + 0.002 * u
    elif SHOT == 'MARINER2':        # camera rides with the craft; Venus sweeps from right to left behind it
        a = math.radians(32 - 44 * k); d = 34773 * KM
        P.location = (d * math.sin(a), d * math.cos(a), -1800 * KM)
        C.location = (0, 0, 0); C.rotation_quaternion = spin_q((0, 0, 1), math.radians(-20 + 10 * k)) @ spin_q((1, 0, 0), math.radians(-12))
        c = Vector((-4.5, -9.5, 1.4)); aim(c, Vector((1.0, 30, -2.5))); cd.lens = 28
    elif SHOT == 'MARINER4':
        C.location = (0, 0.6 * u, 0); C.rotation_quaternion = spin_q((1, 0, 0), math.radians(-15)) @ spin_q((0, 0, 1), math.radians(30 + 2 * u))
        c = Vector((-3.0 + 0.6 * k, -10.5 + 2.0 * k, 2.2)); aim(c, Vector((0.6, 25, -3.2))); cd.lens = 30
    elif SHOT == 'VENUS_APP':       # slow tumble
        C.location = (0, 0, 0); C.rotation_quaternion = spin_q((0.3, 0.2, 1), 0.10 * u) @ spin_q((1, 0, 0.3), 0.6 + 0.07 * u)
        c = Vector((-2.8, -10.0 + 1.0 * k, 1.0)); aim(c, Vector((0.8, 30, 0.8))); cd.lens = 32
    elif SHOT == 'M3_ARR':          # the stack coasts in; the descent module separates and drifts away (Mars 3 released it 4.5 h out)
        C.location = (0, 0.5 * u, 0); C.rotation_quaternion = spin_q((1, 0, 0), math.radians(-55)) @ spin_q((0, 0, 1), math.radians(20))
        sep = piv.get('pivot_lander_separation')
        if sep:
            if not hasattr(pose, 'sep0'): pose.sep0 = sep.location.copy()
            w = max(u - 4.0, 0.0); sep.location = pose.sep0 + Vector((0, 0.12 * w + 0.03 * w * w, 0))   # glTF +y (up the stack) -> Blender local
        c = Vector((-7.0 + 1.0 * k, -9.0 + 2.5 * k, 3.0)); aim(c, Vector((0.5, 12 + 0.5 * u, -6))); cd.lens = 28
        face(P, -100 + 0.2 * u, 12, c)
    elif SHOT == 'M9_ORBIT':
        C.location = (0, 0.4 * u, 0); C.rotation_quaternion = spin_q((1, 0, 0), math.radians(-35)) @ spin_q((0, 0, 1), math.radians(-25 + 2 * u))
        c = Vector((-2.5 + 0.8 * k, -9.5 + 1.5 * k, 2.6)); aim(c, c + Vector((0.22, 1.0, -0.5)) * 30); cd.lens = 26
        face(P, -118 + 0.25 * u, 6, c)
    elif SHOT == 'VOY_NEP':
        C.location = (0, 0, 0); C.rotation_quaternion = spin_q((0, 0, 1), math.radians(160 + 3 * u)) @ spin_q((1, 0, 0), math.radians(10))
        c = Vector((-14.0 + 2.0 * k, -26.0 + 4.0 * k, 4.0)); aim(c, Vector((2.0, 40, -3.5))); cd.lens = 30
    elif SHOT == 'PLANETS':         # 33 s: a slow drift across the pair
        c = Vector((-900 * KM + 1800 * KM * k, 0, 1200 * KM - 600 * KM * k)); aim(c, Vector((0, 32000 * KM, 0))); cd.lens = 32
        PV.rotation_euler.z = 1.0 + 0.004 * u; PM.rotation_euler.z = math.radians(110) + 0.01 * u


# render-cost knobs (same look at lower cost: single-scatter volumes, coarser volume steps, fewer bounces)
if '--vb' in argv: sc.cycles.volume_bounces = int(arg('--vb'))
if '--vsr' in argv: sc.cycles.volume_step_rate = arg('--vsr')
if '--mb' in argv: sc.cycles.max_bounces = int(arg('--mb'))
sc.render.use_persistent_data = True     # keep BVH + textures between frames: static ground/rocks are not re-synced

for fr in FRAMES:
    pose(fr['T']); sc.render.filepath = fr['out']; bpy.ops.render.render(write_still=True)
    print('WROTE', fr['out'], 'T', fr['T'], flush=True)
