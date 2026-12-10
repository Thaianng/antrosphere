"""CDKG-06 Mars surface: Mars 3 in the 1971 global dust storm, Viking 1 at Chryse Planitia (tái dựng).

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg06_mars.py -- --shot M3_LAND|M3_STORM_O|M3_DESC|MARS_THIN|VK_LAND|VK_SURF|VK_ARM|TEST
            (--t T --out x.png | --frames f.json) [--res W H] [--spp N] [--ev E]

Ground: rocky plain (height field 40 x 40 m at 4 cm + widening ring to ~5 km), Poly Haven gravelly_sand scan tinted to
Mars soil (albedo ~0.25, red), angular rocks with a power-law size spread (Chryse is rock-strewn; Viking 1's 'Big Joe' ~2 m).
Clear sky: thin air -> hard Sun shadows, butterscotch sky. Storm (Mars 3, 2 Dec 1971): dense moving dust haze, dim diffuse light.
Craft: out/glb/mars3-station.glb (petals open after landing), out/glb/viking-lander.glb.
"""
import math, sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE); ROOT = os.path.dirname(LIB)
import bpy
import numpy as np
from mathutils import Vector, Matrix, Quaternion
sys.path.insert(0, HERE)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='M3_LAND', cast=str)
GLB = os.path.join(ROOT, 'out', 'glb'); TEX = os.path.join(ROOT, 'public', 'textures', 'mars-ground')
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=0.0), 'out': arg('--out', default='cdkg06m.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int)
STORM = SHOT in ('M3_LAND', 'M3_STORM_O', 'M3_DESC')

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100; sc.render.fps = 24
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=0.6 if STORM else 0.0)
cd = bpy.data.cameras.new('Cam'); cd.sensor_width = 36; cd.clip_start = 0.02; cd.clip_end = 2e4
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam


def aim(pos, tgt, up=Vector((0, 0, 1))):
    vd = (Vector(tgt) - Vector(pos)).normalized(); rt = vd.cross(up).normalized(); cu = rt.cross(vd)
    cam.location = pos; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = Matrix((rt, cu, -vd)).transposed().to_quaternion()


def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt


def grid_mesh(name, X, Y, Z):
    n, m = X.shape; me = bpy.data.meshes.new(name)
    co = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(np.float32)
    i = np.arange(n * m).reshape(n, m); a = i[:-1, :-1].ravel(); b = i[:-1, 1:].ravel(); c = i[1:, 1:].ravel(); d = i[1:, :-1].ravel()
    quads = np.stack([a, d, c, b], -1).ravel(); nf = len(a)
    me.vertices.add(n * m); me.vertices.foreach_set('co', co.ravel())
    me.loops.add(nf * 4); me.loops.foreach_set('vertex_index', quads.astype(np.int32))
    me.polygons.add(nf); me.polygons.foreach_set('loop_start', (np.arange(nf) * 4).astype(np.int32))
    me.update(calc_edges=True); me.validate(); me.polygons.foreach_set('use_smooth', np.ones(nf, bool))
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob


def hash2(i, j, s):
    h = (i * 374761393 + j * 668265263 + s * 2246822519) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFFFF) / float(0xFFFFFF)


def value_noise(X, Y, f, seed):
    x, y = X * f, Y * f; i, j = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); u, v = x - i, y - j
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    a, b, c, d = hash2(i, j, seed), hash2(i + 1, j, seed), hash2(i, j + 1, seed), hash2(i + 1, j + 1, seed)
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v


def fbm(X, Y, f, seed, oct=5):
    s = 0.0; a = 0.5
    for k in range(oct): s = s + a * (value_noise(X, Y, f, seed + k) - 0.5); f *= 2.03; a *= 0.5
    return s


def ground():
    n = 1001; L = 40.0; ax = np.linspace(-L / 2, L / 2, n); X, Y = np.meshgrid(ax, ax)
    Z = fbm(X, Y, 0.05, 3, 5) * 1.6 + fbm(X, Y, 0.6, 9, 4) * 0.12
    drift = np.clip(np.sin((X * 0.8 + Y * 0.35) * 1.7 + fbm(X, Y, 0.3, 17, 3) * 4) * 0.5 + 0.1, 0, None) * 0.08   # small wind drifts
    Z = Z + drift
    r = np.hypot(X, Y); w = np.clip((r - 2.2) / 1.5, 0, 1); w = w * w * (3 - 2 * w); Z = Z * w + Z[n // 2, n // 2] * (1 - w)
    far = np.concatenate([-np.geomspace(L / 2 + 0.8, 5000, 70)[::-1], ax[::4], np.geomspace(L / 2 + 0.8, 5000, 70)])
    FX, FY = np.meshgrid(far, far)
    FZ = fbm(FX, FY, 0.05, 3, 5) * 1.6 + fbm(FX, FY, 0.0012, 61, 4) * 140 * np.clip((np.hypot(FX, FY) - 400) / 2500, 0, 1) - 0.06
    g = grid_mesh('Near', X, Y, Z); f = grid_mesh('Far', FX, FY, FZ)
    m = ground_mat(); g.data.materials.append(m); f.data.materials.append(m)
    global HF
    HF = (ax, Z)


def ground_z(x, y):
    ax, Z = HF; n = len(ax); s = (ax[-1] - ax[0]) / (n - 1)
    c = min(max((x - ax[0]) / s, 0), n - 1.001); r = min(max((y - ax[0]) / s, 0), n - 1.001)
    c0, r0 = int(c), int(r); fc, fr = c - c0, r - r0
    return (Z[r0, c0] * (1 - fc) + Z[r0, c0 + 1] * fc) * (1 - fr) + (Z[r0 + 1, c0] * (1 - fc) + Z[r0 + 1, c0 + 1] * fc) * fr


def ground_mat():
    m, nt = node_mat('mars_ground'); Lk = nt.links
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 2.5,) * 3
    Lk.new(tc.outputs['Object'], mp.inputs[0])
    def tex(fn, col=False):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(TEX, fn), check_existing=True)
        if not col: t.image.colorspace_settings.name = 'Non-Color'
        Lk.new(mp.outputs[0], t.inputs[0]); return t
    dif = tex('gravelly_sand_diff_2k.jpg', True); nor = tex('gravelly_sand_nor_gl_2k.jpg'); rou = tex('gravelly_sand_rough_2k.jpg')
    bw = nt.nodes.new('ShaderNodeRGBToBW'); Lk.new(dif.outputs['Color'], bw.inputs[0])
    # large-scale albedo variation (dust vs darker gravel)
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.08; nz.inputs['Detail'].default_value = 4; Lk.new(tc.outputs['Object'], nz.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (0.36, 0.15, 0.06, 1); ramp.color_ramp.elements[1].color = (0.62, 0.30, 0.14, 1)
    Lk.new(nz.outputs['Fac'], ramp.inputs[0])
    mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1.0
    k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = 2.0; Lk.new(bw.outputs[0], k.inputs[0])
    Lk.new(ramp.outputs[0], mul.inputs[6]); Lk.new(k.outputs[0], mul.inputs[7]); Lk.new(mul.outputs[2], b.inputs['Base Color'])
    Lk.new(rou.outputs['Color'], b.inputs['Roughness'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 1.0; Lk.new(nor.outputs['Color'], nm.inputs['Color']); Lk.new(nm.outputs[0], b.inputs['Normal'])
    Lk.new(b.outputs[0], out.inputs[0])
    return m


def rocks(n=3500, seed=8, keep_clear=2.6):
    import bmesh
    r = np.random.default_rng(seed); col = bpy.data.collections.new('RockV'); vars_ = []
    m, nt = node_mat('mars_rock'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 7.0; nz.inputs['Detail'].default_value = 12
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (0.07, 0.05, 0.04, 1); rp.color_ramp.elements[1].color = (0.32, 0.17, 0.09, 1)
    nt.links.new(nz.outputs['Fac'], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = 0.03; nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.85; nt.links.new(b.outputs[0], o.inputs[0])
    for i in range(8):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=0.5)
        cuts = [Vector(r.normal(size=3)).normalized() for _ in range(10)]
        for v in bm.verts:
            p = v.co.copy(); d = 1.0
            for c in cuts:
                t = p.dot(c); d = min(d, 1.0 if t < 0.27 else 0.27 / max(t, 1e-3))
            nn = math.sin(p.x * 11 + i) * math.sin(p.y * 9 + 2 * i) * math.sin(p.z * 8) * 0.04
            v.co = Vector((p.x * r.uniform(.8, 1.3), p.y * r.uniform(.7, 1.2), p.z * r.uniform(.45, .8))) * (d + nn)
        me = bpy.data.meshes.new(f'rk{i}'); bm.to_mesh(me); bm.free(); me.materials.append(m)
        for pl in me.polygons: pl.use_smooth = True
        ob = bpy.data.objects.new(f'rk{i}', me); col.objects.link(ob); vars_.append(ob)
    pts = []
    while len(pts) < n:
        x, y = r.uniform(-19.5, 19.5, 2)
        if math.hypot(x, y) < keep_clear: continue
        D = min(0.09 * (1 + r.pareto(1.5)), 1.8)
        pts.append((x, y, ground_z(x, y) - 0.15 * D, D))
    pts.append((-7.5, 9.0, ground_z(-7.5, 9.0) - 0.4, 2.0))   # a 'Big Joe'
    me = bpy.data.meshes.new('rockpts'); me.vertices.add(len(pts)); me.vertices.foreach_set('co', np.array([p[:3] for p in pts], np.float32).ravel())
    a = me.attributes.new('D', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.array([p[3] for p in pts], np.float32))
    a = me.attributes.new('vi', 'INT', 'POINT'); a.data.foreach_set('value', r.integers(0, 8, len(pts)).astype(np.int32))
    a = me.attributes.new('rot', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.stack([r.uniform(-.3, .3, len(pts)), r.uniform(-.3, .3, len(pts)), r.uniform(0, 6.28, len(pts))], -1).astype(np.float32).ravel())
    ob = bpy.data.objects.new('Rocks', me); sc.collection.objects.link(ob)
    gn = ob.modifiers.new('inst', 'NODES'); tree = bpy.data.node_groups.new('rocks', 'GeometryNodeTree'); gn.node_group = tree
    tree.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); tree.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N = tree.nodes; Lk = tree.links; gi = N.new('NodeGroupInput'); go = N.new('NodeGroupOutput')
    ci = N.new('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value = col; ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True
    ip = N.new('GeometryNodeInstanceOnPoints'); ip.inputs['Pick Instance'].default_value = True
    def at(nm, dt):
        x = N.new('GeometryNodeInputNamedAttribute'); x.data_type = dt; x.inputs['Name'].default_value = nm; return x.outputs['Attribute']
    Lk.new(gi.outputs[0], ip.inputs['Points']); Lk.new(ci.outputs[0], ip.inputs['Instance'])
    Lk.new(at('vi', 'INT'), ip.inputs['Instance Index']); Lk.new(at('rot', 'FLOAT_VECTOR'), ip.inputs['Rotation']); Lk.new(at('D', 'FLOAT'), ip.inputs['Scale'])
    rz = N.new('GeometryNodeRealizeInstances'); Lk.new(ip.outputs[0], rz.inputs[0]); Lk.new(rz.outputs[0], go.inputs[0])


def sky():
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    tc = wn.nodes.new('ShaderNodeTexCoord'); sep = wn.nodes.new('ShaderNodeSeparateXYZ'); wn.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = wn.nodes.new('ShaderNodeValToRGB'); E = ramp.color_ramp.elements
    if STORM:
        E[0].position = 0.45; E[0].color = (0.62, 0.32, 0.15, 1); E[1].position = 0.8; E[1].color = (0.75, 0.45, 0.25, 1)
    else:   # butterscotch, a little paler near the horizon
        E[0].position = 0.45; E[0].color = (1.0, 0.66, 0.42, 1); E[1].position = 0.9; E[1].color = (0.80, 0.50, 0.32, 1)
    wn.links.new(sep.outputs['Z'], ramp.inputs[0])
    bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = 1.6 if STORM else 1.1; wn.links.new(ramp.outputs[0], bg.inputs[0])
    o = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(bg.outputs[0], o.inputs['Surface'])
    sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = 1.0 if STORM else 4.5; sl.angle = math.radians(25.0 if STORM else 0.35); sl.color = (1.0, 0.8, 0.62) if STORM else (1.0, 0.95, 0.88)
    so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so)
    s = Vector((-0.55, -0.6, 0.55)).normalized(); so.rotation_mode = 'QUATERNION'; so.rotation_quaternion = (-s).to_track_quat('-Z', 'Y')
    # dust: thin uniform haze when clear; dense, wind-blown streaks in the storm
    if STORM:   # a 60 m deep dust layer: ~50 m horizontal visibility, light still reaches down from above
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 25)); hz = bpy.context.active_object; hz.scale = (500, 500, 60)
    else:
        if '--realhaze' not in argv: return        # fakehaze.apply() below instead (same look, ~12 s/frame cheaper)
        bpy.ops.mesh.primitive_cube_add(size=6000, location=(0, 0, 0)); hz = bpy.context.active_object
    hz.name = 'Dust'
    m, nt = node_mat('dust'); L = nt.links; vol = nt.nodes.new('ShaderNodeVolumePrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    vol.inputs['Color'].default_value = (0.85, 0.55, 0.32, 1) if STORM else (0.95, 0.7, 0.5, 1)
    if STORM:
        tc2 = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.06, 0.15, 0.12)
        L.new(tc2.outputs['Object'], mp.inputs[0])
        global DUST_MAP
        DUST_MAP = mp
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Detail'].default_value = 6; L.new(mp.outputs[0], nz.inputs['Vector'])
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.35; mr.inputs['From Max'].default_value = 0.75
        mr.inputs['To Min'].default_value = 0.006; mr.inputs['To Max'].default_value = 0.035; L.new(nz.outputs['Fac'], mr.inputs['Value'])
        L.new(mr.outputs['Result'], vol.inputs['Density'])
    else:
        vol.inputs['Density'].default_value = 1.2e-4
    L.new(vol.outputs[0], out.inputs['Volume']); hz.data.materials.append(m)
    sc.cycles.volume_bounces = 2


def import_part(glb, groups=None):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, glb))
    new = [o for o in bpy.data.objects if o not in before]
    keep = next(o for o in new if o.name.split('.')[0] in groups) if groups else None
    def under(o):
        if keep is None: return True
        while o is not None:
            if o == keep: return True
            o = o.parent
        return False
    for o in list(new):
        if not under(o) or o.type in ('CAMERA', 'LIGHT') or (o.name.split('.')[0].startswith('_cutaway') and arg('--nocut', default=0) > 0):
            bpy.data.objects.remove(o, do_unlink=True); new.remove(o)
    new = [o for o in new if o.name in bpy.data.objects]
    root = bpy.data.objects.new(glb, None); sc.collection.objects.link(root)
    for o in new:
        if o.parent is None or o == keep: o.parent = root
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == 'MESH' and o.visible_get() for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    print('PART', glb, [round(x, 2) for x in lo], [round(x, 2) for x in hi], flush=True)
    return root, lo, hi, {o.name.split('.')[0]: o for o in new}


def parachute(r=0.95, drop=2.6, gores=16, col=(0.95, 0.55, 0.25)):
    """canopy (shallow dome with gore seams) + suspension lines converging `drop` m below the skirt; origin = confluence"""
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=gores * 4, v_segments=24, radius=r)
    for v in list(bm.verts):
        if v.co.z < r * 0.25: bm.verts.remove(v)
    for v in bm.verts: v.co.z = (v.co.z - r * 0.25) * 0.9 + drop
    me = bpy.data.meshes.new('canopy'); bm.to_mesh(me); bm.free()
    for pl in me.polygons: pl.use_smooth = True
    m, nt = node_mat('chute'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); g = nt.nodes.new('ShaderNodeTexGradient'); g.gradient_type = 'RADIAL'
    nt.links.new(tc.outputs['Object'], g.inputs[0])
    mth = nt.nodes.new('ShaderNodeMath'); mth.operation = 'PINGPONG'; mth.inputs[1].default_value = 0.5 / gores; nt.links.new(g.outputs['Fac'], mth.inputs[0])
    rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (*[c * 0.55 for c in col], 1); rp.color_ramp.elements[1].position = 0.06; rp.color_ramp.elements[1].color = (*col, 1)
    nt.links.new(mth.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.7
    nt.links.new(b.outputs[0], o.inputs[0]); me.materials.append(m)
    can = bpy.data.objects.new('Canopy', me); sc.collection.objects.link(can); can.modifiers.new('sol', 'SOLIDIFY').thickness = 0.006
    lm_, ln = node_mat('lines'); lb = ln.nodes.new('ShaderNodeBsdfPrincipled'); lo_ = ln.nodes.new('ShaderNodeOutputMaterial'); lb.inputs['Base Color'].default_value = (0.8, 0.75, 0.65, 1); ln.links.new(lb.outputs[0], lo_.inputs[0])
    objs = [can]
    for k in range(gores):
        a = 2 * math.pi * k / gores; p = Vector((r * 0.968 * math.cos(a), r * 0.968 * math.sin(a), drop))
        cu = bpy.data.curves.new(f'l{k}', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.006
        sp = cu.splines.new('POLY'); sp.points.add(1); sp.points[0].co = (*p, 1); sp.points[1].co = (0, 0, 0, 1)
        lo = bpy.data.objects.new(f'line{k}', cu); cu.materials.append(lm_); sc.collection.objects.link(lo); objs.append(lo)
    root = bpy.data.objects.new('Chute', None); sc.collection.objects.link(root)
    for o in objs: o.parent = root
    return root


def plume(length=6.0, r0=0.12, r1=0.9, col=(1.0, 0.62, 0.25), name='Plume', gain=40.0):
    """retro-rocket exhaust: open cone pointing -Z from the origin, emission fading along its length and at the rim"""
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=32, radius1=r0, radius2=r1, depth=length)
    for v in bm.verts: v.co.z -= length / 2
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for v in me.vertices: v.co.z = -(v.co.z + length)          # nozzle at 0, widening downward
    m, nt = node_mat(name); L = nt.links; o = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*col, 1); tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader'); tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0; mr.inputs['From Max'].default_value = -length; mr.inputs['To Min'].default_value = 1; mr.inputs['To Max'].default_value = 0
    L.new(sep.outputs['Z'], mr.inputs['Value'])
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.35
    inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0; L.new(lw.outputs['Facing'], inv.inputs[1])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; L.new(mr.outputs[0], mul.inputs[0]); L.new(inv.outputs[0], mul.inputs[1])
    st = nt.nodes.new('ShaderNodeMath'); st.operation = 'MULTIPLY'; st.inputs[1].default_value = gain; L.new(mul.outputs[0], st.inputs[0]); L.new(st.outputs[0], em.inputs['Strength'])
    al = nt.nodes.new('ShaderNodeMath'); al.operation = 'MULTIPLY'; al.inputs[1].default_value = min(1.0, gain / 40.0); L.new(mul.outputs[0], al.inputs[0])
    L.new(al.outputs[0], mix.inputs[0]); L.new(tr.outputs[0], mix.inputs[1]); L.new(em.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], o.inputs[0])
    me.materials.append(m); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    ob.visible_shadow = False
    pl = bpy.data.lights.new(name + 'L', 'POINT'); pl.color = col; pl.shadow_soft_size = 0.4; plo = bpy.data.objects.new(name + 'L', pl); sc.collection.objects.link(plo)
    plo.parent = ob; plo.location = (0, 0, -0.8)
    return ob, em, pl


def dust_puff(r=12.0, h=3.0):
    """ground dust blown out by engines: a flat volume whose density rises with `k` and whose noise slides outward"""
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r, depth=h, location=(0, 0, 0)); ob = bpy.context.active_object; ob.name = 'Puff'
    m, nt = node_mat('puff'); L = nt.links; vol = nt.nodes.new('ShaderNodeVolumePrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    vol.inputs['Color'].default_value = (0.8, 0.5, 0.3, 1)
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); L.new(tc.outputs['Object'], mp.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.9; nz.inputs['Detail'].default_value = 5; L.new(mp.outputs[0], nz.inputs['Vector'])
    # radial + vertical falloff (dust hugs the ground, thins out at the rim)
    gr = nt.nodes.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'; sm = nt.nodes.new('ShaderNodeMapping'); sm.inputs['Scale'].default_value = (1 / r, 1 / r, 1 / h * 0.9)
    L.new(tc.outputs['Object'], sm.inputs[0]); L.new(sm.outputs[0], gr.inputs[0])
    a = nt.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; L.new(nz.outputs['Fac'], a.inputs[0]); L.new(gr.outputs['Fac'], a.inputs[1])
    k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = 0.0; L.new(a.outputs[0], k.inputs[0]); L.new(k.outputs[0], vol.inputs['Density'])
    L.new(vol.outputs[0], out.inputs['Volume']); ob.data.materials.append(m)
    return ob, mp, k


DUST_MAP = None
ground(); sky()
if '--norocks' not in argv: rocks(keep_clear=3.0 if SHOT.startswith('VK') else 2.6)
PUFF = None
if SHOT == 'M3_DESC':      # descent module under the main chute (aeroshell already gone), retro rocket fires near the ground
    craft, lo, hi, P = import_part('mars3-lander.glb')
    def drop_tree(o):
        for c in list(o.children): drop_tree(c)
        bpy.data.objects.remove(o, do_unlink=True)
    if P.get('pivot_aeroshell'): drop_tree(P['pivot_aeroshell'])
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == 'MESH' and o.name not in ('Near', 'Far', 'Dust', 'Rocks') and not o.name.startswith('rk') for c in o.bound_box]
    lo = Vector([min(q[i] for q in pts) for i in range(3)]); hi = Vector([max(q[i] for q in pts) for i in range(3)])
    CH = parachute(r=4.2, drop=9.0, gores=24, col=(0.92, 0.88, 0.80))
    PL, PLE, PLL = plume(length=7.0, r0=0.18, r1=1.3)
    PUFF, PUFF_MAP, PUFF_K = dust_puff(r=10, h=3)
    PET = []
elif SHOT.startswith('M3') or SHOT == 'TEST':
    craft, lo, hi, P = import_part('mars3-station.glb')
    PET = [P.get(f'pivot_{n}_{k}') for n in ('petal', 'antenna') for k in range(1, 5)]   # the glb is the landed pose (open)
    QOPEN = {}
    for p in PET:
        if p: p.rotation_mode = 'QUATERNION'; QOPEN[p.name] = p.rotation_quaternion.copy()
elif SHOT.startswith('VK'):
    craft, lo, hi, P = import_part('viking-lander.glb')
    craft.rotation_euler.z = math.radians(100)       # sampler face toward -x: the low afternoon Sun rakes it from the side
    PET = []
    if SHOT == 'VK_LAND':
        PUFF, PUFF_MAP, PUFF_K = dust_puff(r=9, h=2.5)
        ENG = []
        for k in (1, 2, 3):
            e = P.get(f'Terminal descent engine {k}')
            if e:
                pe = plume(length=1.6, r0=0.05, r1=0.3, col=(0.75, 0.82, 1.0), name=f'TDE{k}', gain=4.0)
                pe[0].parent = e; pe[0].location = (0, 0, 0); ENG.append(pe)
    # sampler boom: find its long axis inside the elevation group so we can telescope it
    BOOM = P.get('Sampler boom (furlable steel tube)'); ELG = P.get('Sampler elevation'); AZG = P.get('Sampler azimuth'); HEAD = P.get('Collector head')
    if BOOM:
        vs = np.array([v.co[:] for v in BOOM.data.vertices]); ext = vs.max(0) - vs.min(0); BAX = int(np.argmax(ext)); BL0 = float(ext[BAX])
        bpy.context.view_layer.update()
        wdir = (BOOM.matrix_world.to_3x3() @ Vector([1.0 if i == BAX else 0.0 for i in range(3)])).normalized()
        out_dir = (ELG.matrix_world.translation - craft.matrix_world.translation); out_dir.z = 0
        BSIGN = 1.0 if wdir.dot(out_dir) > 0 else -1.0
        for o in (ELG, AZG): o.rotation_mode = 'QUATERNION'
        Q_EL0 = ELG.rotation_quaternion.copy(); Q_AZ0 = AZG.rotation_quaternion.copy()
        print('BOOM axis', BAX, 'len', round(BL0, 3), 'sign', BSIGN, flush=True)


def ease(u):
    u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)


def petals(k):
    """k 0 closed .. 1 open (each petal hinges outward ~ 100 deg about its local X)"""
    for p in PET:
        if p:
            kk = k if 'petal' in p.name else ease((k - 0.4) / 0.6)     # antennas swing up after the petals
            p.rotation_quaternion = Quaternion().slerp(QOPEN[p.name], kk)


def pose(T):
    try:
        from cdkg06_frames import SPAN
        u = T - SPAN[SHOT][0] if SHOT in SPAN else T
    except Exception:
        u = T
    g0 = ground_z(0, 0)
    # wind drives the dust. Object coords of the 500 m box span -0.5..0.5, so 1 unit = 500 m: ~25 m/s = 0.05 units/s, times the
    # mapping scale (0.06). The first version used 1.6 units/s (~800 m/s): the whole noise field swept past in a few frames = strobing sky
    if DUST_MAP: DUST_MAP.inputs['Location'].default_value = (0.05 * 0.06 * u, 0.01 * 0.15 * u, 0.0)
    if SHOT in ('M3_LAND', 'M3_STORM_O', 'TEST'):
        craft.location = (0, 0, g0 - lo.z - 0.03)
        petals(ease((u - 1.0) / 4.0) if SHOT == 'M3_LAND' else 1.0)
        k = ease(u / (SPAN.get(SHOT, (0, 10))[1] - SPAN.get(SHOT, (0, 10))[0]) if SHOT in SPAN else 0.3)
        a = math.radians(215 + 12 * k); d = 6.0 - 1.4 * k
        c = Vector((d * math.sin(a), d * math.cos(a), 0)); c.z = ground_z(c.x, c.y) + 1.2
        aim(c, Vector((0, 0, g0 + 0.55))); cd.lens = 26
    elif SHOT == 'M3_DESC':               # 13.8 s: hangs under the chute in the storm, radar fires the retro rocket, chute pulled away
        tf = 8.6                                     # retro ignition
        zc = 42.0 - 3.2 * u if u < tf else 42.0 - 3.2 * tf - 3.2 * (u - tf) + 0.9 * (u - tf) ** 2 * 0.5 * 0   # descent (camera follows until ignition)
        zi = 42.0 - 3.2 * tf; g_top = g0 - 0.0
        zl = zc if u < tf else zi - (zi - g_top) * (1 - (1 - min((u - tf) / 4.6, 1.0)) ** 1.6)   # retro: brakes down to touchdown at tf + 4.6
        craft.location = (0, 0, zl - lo.z)
        top = zl + (hi.z - lo.z)
        sw = math.sin(u * 0.9) * 0.05
        craft.rotation_euler = (sw, sw * 0.6, 0.15 * u)
        if u < tf + 0.2:
            CH.location = (0, 0, top + 0.1); CH.rotation_euler = (sw * 0.5, 0, 0); CH.scale = (1, 1, 1)
        else:                                        # chute released: pulled up and sideways by its own small rocket
            w = u - tf - 0.2; CH.location = (2.5 * w, 1.0 * w, top + 0.1 + 6.0 * w + 2.0 * w * w); CH.rotation_euler = (0.25 * w, -0.35 * w, 0)
            CH.scale = (1 + 0.1 * w, 1 + 0.1 * w, max(0.4, 1 - 0.15 * w))
        on = ease((u - tf) / 0.25) * (1 - ease((u - tf - 4.4) / 0.3))
        hgt = zl - g0; PUFF.location = (0, 0, g0 + 0.5); PUFF_K.inputs[1].default_value = 0.05 * on * ease(1 - hgt / 9.0) + 0.02 * ease((u - tf - 4.4) / 0.4) * (1 - ease((u - tf - 5.0) / 3))
        PUFF_MAP.inputs['Location'].default_value = (0, 0, -0.8 * u); s_ = 1.0 / (1 + 0.25 * max(u - tf, 0)); PUFF_MAP.inputs['Scale'].default_value = (s_, s_, 1)
        PL.location = (0, 0, zl - 0.05); PL.scale = (1, 1, max(on * min(1.0, max(zl - g0 - 0.3, 0.3) / 7.0), 0.02)); PL.hide_render = on < 0.01
        PLE.inputs['Color'].default_value = (1.0, 0.62, 0.25, 1); PLL.energy = 9000 * on
        kk = ease((u - tf + 0.5) / 3.0)
        cz = (zc if u < tf else zi) + 2.0 - (zi - g0 - 1.0) * kk * 0.85
        a = math.radians(205 + 2.2 * u); d = 12.0 + 4.0 * kk
        c = Vector((d * math.sin(a), d * math.cos(a), 0)); c.z = max(cz - 4.5, ground_z(c.x, c.y) + 2.8)
        look = Vector((0, 0, (zl + 5.5) * (1 - kk) + (zl + 0.8) * kk))
        aim(c, look); cd.lens = 24
    elif SHOT in ('VK_LAND', 'VK_SURF', 'VK_ARM'):
        face = Vector((math.cos(math.radians(190)), math.sin(math.radians(190)), 0))   # +y rotated by 100 deg
        side = Vector((-face.y, face.x, 0))
        if SHOT == 'VK_LAND':                        # 9.7 s: last ~25 m on three engines, touchdown at u = 7
            td = 7.0; v = max(td - u, 0); z = g0 + 2.4 * v + 0.15 * v * v
            craft.location = (0, 0, z - lo.z)
            on = 1.0 - ease((u - td) / 0.25)
            for pe, em, li in ENG:
                pe.hide_render = on < 0.01; pe.scale = (1, 1, max(on, 0.02)) ; li.energy = 60 * on
                em.inputs['Color'].default_value = (0.75, 0.82, 1.0, 1)
            near = ease(1 - (z - g0) / 14.0) * (1 if u < td + 0.3 else 1)       # dust lifts as the engines near the ground
            fade = 1 - ease((u - td - 0.5) / 4.0) * 0.7
            PUFF_K.inputs[1].default_value = 0.12 * near * fade
            PUFF.location = (0, 0, g0 + 0.4); PUFF_MAP.inputs['Location'].default_value = (0, 0, -0.6 * u)
            s_ = 1.0 / (1 + 0.12 * max(u - 3, 0)); PUFF_MAP.inputs['Scale'].default_value = (s_, s_, 1)
            c = face * 20.0 + side * 9.0; c.z = ground_z(c.x, c.y) + 1.1
            aim(c, Vector((0, 0, g0 + 1.0 + 0.92 * max(z - g0, 0)))); cd.lens = 40 + 35 * min(max(z - g0, 0) / 22.0, 1.0)
        else:
            craft.location = (0, 0, g0 - lo.z - 0.02)
            if SHOT == 'VK_SURF':                    # 5.6 s: slow push in from behind a rock, the lander at rest on Chryse
                k = ease(u / 5.6); c = face * (9.5 - 2.0 * k) - side * (4.0 - 0.8 * k); c.z = ground_z(c.x, c.y) + 0.7 + 0.2 * k
                aim(c, Vector((0, 0, g0 + 0.9))); cd.lens = 28
            else:                                    # 17.5 s: boom out, scoop the soil, swing back, tip it into the hopper
                def lerp(a, b, t): return a + (b - a) * t
                keys = [(0, 0.15, 0, 0), (1.0, 0.15, 0, -5), (4.5, 1.9, 0, -5), (6.5, 1.9, 0, -12), (8.0, 1.95, 0, -14.5),
                        (9.5, 1.85, 0, 25), (12.5, 0.45, 0, 40), (14.5, 0.45, 172, 40), (17.5, 0.45, 172, 40)]
                for (t0, e0, a0, l0), (t1, e1, a1, l1) in zip(keys, keys[1:]):
                    if t0 <= u <= t1 or u > keys[-1][0]:
                        w = ease((u - t0) / (t1 - t0)); E, AZ, EL = lerp(e0, e1, w), lerp(a0, a1, w), lerp(l0, l1, w)
                        if t0 <= u <= t1: break
                if BOOM:
                    BOOM.scale = tuple(E / BL0 if i == BAX else 1.0 for i in range(3))
                    loc = [0.0, 0.0, 0.0]; loc[BAX] = BSIGN * E / 2; BOOM.location = loc
                    if HEAD: hl = [0.0, 0.0, 0.0]; hl[BAX] = BSIGN * E; HEAD.location = hl
                    AZG.rotation_quaternion = Q_AZ0 @ Quaternion((0, 0, 1), math.radians(AZ))
                    ELG.rotation_quaternion = Q_EL0 @ Quaternion((1, 0, 0), math.radians(EL))
                k = ease(u / 17.5); h = ease((u - 9.5) / 5.0); c = face * (4.2 - 1.2 * k) + side * (2.6 - 1.0 * k); c.z = ground_z(c.x, c.y) + 1.25 + 1.3 * h
                aim(c, face * (1.1 - 0.8 * h) + Vector((0, 0, g0 + 0.45 + 0.3 * h))); cd.lens = 28
    elif SHOT == 'MARS_THIN':             # clear day, empty rocky plain; camera rises slowly, sky fills the top
        k = ease(u / 11.8); c = Vector((-2.0, -12.0 + 1.5 * k, 0)); c.z = ground_z(c.x, c.y) + 1.3 + 1.8 * k
        aim(c, Vector((0.0, 8.0, ground_z(0, 8) + 0.4 + 1.5 * k))); cd.lens = 24


if not STORM and '--realhaze' not in argv:
    import fakehaze; fakehaze.apply((1.0, 0.66, 0.42), 1.1, 1.2e-4)

# render-cost knobs (same look at lower cost: single-scatter volumes, coarser volume steps, fewer bounces)
if '--vb' in argv: sc.cycles.volume_bounces = int(arg('--vb'))
if '--vsr' in argv: sc.cycles.volume_step_rate = arg('--vsr')
if '--mb' in argv: sc.cycles.max_bounces = int(arg('--mb'))
sc.render.use_persistent_data = True     # keep BVH + textures between frames: static ground/rocks are not re-synced

for fr in FRAMES:
    pose(fr['T']); sc.render.filepath = fr['out']; bpy.ops.render.render(write_still=True)
    print('WROTE', fr['out'], 'T', fr['T'], flush=True)
