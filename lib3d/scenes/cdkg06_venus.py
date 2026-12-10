"""CDKG-06 Venus surface: Venera landers on the slabby basalt plains (tái dựng).

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg06_venus.py -- --shot V13|V7|TEST (--t T --out x.png | --frames f.json)
            [--res W H] [--spp N] [--ev E]

Ground after the real Venera 13/14 panoramas: flat platy basalt slabs (layered, cm-thick, cracked edges) with dark fine
soil filling the lows; numpy height field 24 x 24 m at 2.5 cm + a widening ring of gentle plain to ~4 km.
Light after the Venera measurements: overcast-like, almost shadowless, orange-yellow (the clouds and ~92 bar CO2 strip
the blue); a soft Sun term from high up; a homogeneous orange haze (visibility a few km).
Lander: out/glb/venera13.glb, only the 'lander' group (ring, drag plate, pressure sphere, camera ports).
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
SHOT = arg('--shot', default='V13', cast=str)
GLB = os.path.join(ROOT, 'out', 'glb')
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=0.0), 'out': arg('--out', default='cdkg06.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int)

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100; sc.render.fps = 24
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=0.7 if '--realhaze' in argv else -0.35)
cd = bpy.data.cameras.new('Cam'); cd.sensor_width = 36; cd.clip_start = 0.02; cd.clip_end = 2e4
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
rng = np.random.default_rng(13)


def aim(pos, tgt, up=Vector((0, 0, 1))):
    vd = (Vector(tgt) - Vector(pos)).normalized(); rt = vd.cross(up).normalized(); cu = rt.cross(vd)
    cam.location = pos; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = Matrix((rt, cu, -vd)).transposed().to_quaternion()


def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt


def grid_mesh(name, X, Y, Z, attrs={}):
    n, m = X.shape; me = bpy.data.meshes.new(name)
    co = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(np.float32)
    i = np.arange(n * m).reshape(n, m); a = i[:-1, :-1].ravel(); b = i[:-1, 1:].ravel(); c = i[1:, 1:].ravel(); d = i[1:, :-1].ravel()
    quads = np.stack([a, d, c, b], -1).ravel(); nf = len(a)
    me.vertices.add(n * m); me.vertices.foreach_set('co', co.ravel())
    me.loops.add(nf * 4); me.loops.foreach_set('vertex_index', quads.astype(np.int32))
    me.polygons.add(nf); me.polygons.foreach_set('loop_start', (np.arange(nf) * 4).astype(np.int32))
    me.update(calc_edges=True); me.validate()
    me.polygons.foreach_set('use_smooth', np.ones(nf, bool))
    for k, v in attrs.items():
        at = me.attributes.new(k, 'FLOAT', 'POINT'); at.data.foreach_set('value', v.astype(np.float32).ravel())
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob


# ---------------- ground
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


def plates(X, Y, cell=0.75, seed=3):
    """Voronoi slabs: per-cell height + tilt, cracks along cell borders (F2 - F1 small)."""
    cx, cy = np.floor(X / cell).astype(np.int64), np.floor(Y / cell).astype(np.int64)
    best = np.full(X.shape, 9e9); second = np.full(X.shape, 9e9); bi = np.zeros(X.shape, np.int64); bj = np.zeros(X.shape, np.int64)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            i, j = cx + di, cy + dj
            px = (i + 0.15 + 0.7 * hash2(i, j, seed)) * cell; py = (j + 0.15 + 0.7 * hash2(i, j, seed + 1)) * cell
            # anisotropic metric: slabs a bit elongated, like the layered plates in the Venera 13 panorama
            dd = np.hypot((X - px) * 1.0, (Y - py) * 1.35)
            nb = dd < best
            second = np.where(nb, best, np.minimum(second, dd)); best = np.where(nb, dd, best)
            bi = np.where(nb, i, bi); bj = np.where(nb, j, bj)
    e = second - best
    h0 = 0.02 + 0.10 * hash2(bi, bj, seed + 5) ** 1.2
    ang = 6.2832 * hash2(bi, bj, seed + 7); sl = 0.035 * hash2(bi, bj, seed + 9)
    h = h0 + sl * ((X - bi * cell) * np.cos(ang) + (Y - bj * cell) * np.sin(ang))
    crack = -0.07 * (1 - np.clip(e / 0.06, 0, 1)) ** 1.5           # broken, slightly rounded edges
    h = h + fbm(X, Y, 7.0, seed + 13, 4) * 0.018 * np.clip(e / 0.06, 0, 1)   # pitted, rough slab tops
    # thin layering: a second, finer set of cracks inside big slabs
    return h + crack, hash2(bi, bj, seed + 11)


def ground():
    n = 961; L = 24.0
    ax = np.linspace(-L / 2, L / 2, n)
    X, Y = np.meshgrid(ax, ax)
    big = fbm(X, Y, 0.06, 21, 4) * 1.4                          # gentle undulation, metres
    P, pid = plates(X, Y)
    P2, _ = plates(X + 31.7, Y - 12.3, cell=0.32, seed=41)        # small flakes on top of some slabs
    P = P + np.where(pid > 0.55, np.maximum(P2 - 0.02, 0) * 0.5, 0)
    soil = 0.018 + fbm(X, Y, 0.9, 51, 4) * 0.05
    Z = np.maximum(P, soil)
    soilmask = (soil > P - 0.002).astype(np.float32)
    # under the lander: soil-filled, level ring footprint
    r = np.hypot(X, Y); w = np.clip((r - 1.12) / 0.25, 0, 1); w = w * w * (3 - 2 * w)
    Z = Z * w + np.minimum(Z, 0.04) * (1 - w)
    Z = Z + big
    # far ring: widening grid out to ~4 km, low relief that fades into the haze
    far = np.concatenate([-np.geomspace(L / 2 + 0.6, 4000, 70)[::-1], ax, np.geomspace(L / 2 + 0.6, 4000, 70)])
    FX, FY = np.meshgrid(far, far)
    FZ = fbm(FX, FY, 0.06, 21, 4) * 1.4 + fbm(FX, FY, 0.002, 61, 4) * 60 * np.clip((np.hypot(FX, FY) - 300) / 2000, 0, 1)
    inner = (np.abs(FX) <= L / 2) & (np.abs(FY) <= L / 2)
    FZ = FZ - 0.05 + 0.0 * inner                                    # inner tile sits on top; the far grid hides just below it
    g = grid_mesh('Near', X, Y, Z, {'soil': soilmask, 'plate': pid})
    f = grid_mesh('Far', FX, FY, FZ, {'soil': np.full(FX.shape, 0.4), 'plate': np.full(FX.shape, 0.5)})
    m = ground_mat(); g.data.materials.append(m); f.data.materials.append(m)
    global HF
    HF = (ax, Z)


def ground_z(x, y):
    ax, Z = HF; n = len(ax); s = (ax[-1] - ax[0]) / (n - 1)
    c = min(max((x - ax[0]) / s, 0), n - 1.001); r = min(max((y - ax[0]) / s, 0), n - 1.001)
    c0, r0 = int(c), int(r); fc, fr = c - c0, r - r0
    return (Z[r0, c0] * (1 - fc) + Z[r0, c0 + 1] * fc) * (1 - fr) + (Z[r0 + 1, c0] * (1 - fc) + Z[r0 + 1, c0 + 1] * fc) * fr


def ground_mat():
    m, nt = node_mat('venus_ground'); Lk = nt.links
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    def attr(nm):
        a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = nm; return a.outputs['Fac']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 9.0; nz.inputs['Detail'].default_value = 14; nz.inputs['Roughness'].default_value = 0.62
    Lk.new(tc.outputs['Object'], nz.inputs['Vector'])
    grit = nt.nodes.new('ShaderNodeTexVoronoi'); grit.inputs['Scale'].default_value = 140.0; Lk.new(tc.outputs['Object'], grit.inputs['Vector'])
    # basalt slab: grey-brown (albedo ~0.12-0.2); soil: darker, finer
    rock = nt.nodes.new('ShaderNodeValToRGB'); rock.color_ramp.elements[0].color = (0.10, 0.085, 0.07, 1); rock.color_ramp.elements[1].color = (0.36, 0.30, 0.23, 1)
    Lk.new(nz.outputs['Fac'], rock.inputs[0])
    pv = nt.nodes.new('ShaderNodeMath'); pv.operation = 'MULTIPLY_ADD'; Lk.new(attr('plate'), pv.inputs[0]); pv.inputs[1].default_value = 0.35; pv.inputs[2].default_value = 0.8
    rk = nt.nodes.new('ShaderNodeMix'); rk.data_type = 'RGBA'; rk.blend_type = 'MULTIPLY'; rk.inputs['Factor'].default_value = 1.0
    Lk.new(rock.outputs[0], rk.inputs[6]); Lk.new(pv.outputs[0], rk.inputs[7])
    soilc = nt.nodes.new('ShaderNodeValToRGB'); soilc.color_ramp.elements[0].color = (0.08, 0.066, 0.052, 1); soilc.color_ramp.elements[1].color = (0.18, 0.15, 0.12, 1)
    Lk.new(grit.outputs['Distance'], soilc.inputs[0])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; Lk.new(attr('soil'), mix.inputs['Factor'])
    Lk.new(rk.outputs[2], mix.inputs[6]); Lk.new(soilc.outputs[0], mix.inputs[7]); Lk.new(mix.outputs[2], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.88
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = 0.004; bp.inputs['Strength'].default_value = 0.8
    Lk.new(nz.outputs['Fac'], bp.inputs['Height']); Lk.new(bp.outputs[0], b.inputs['Normal'])
    Lk.new(b.outputs[0], out.inputs[0])
    return m


def stones(n=2500, seed=5):
    import bmesh
    r = np.random.default_rng(seed); col = bpy.data.collections.new('StoneV'); vars_ = []
    m = bpy.data.materials['venus_ground']
    for i in range(6):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=0.5)
        cuts = [Vector(r.normal(size=3)).normalized() for _ in range(8)]
        for v in bm.verts:
            p = v.co.copy(); d = 1.0
            for c in cuts:
                t = p.dot(c); d = min(d, 1.0 if t < 0.3 else 0.3 / max(t, 1e-3))
            v.co = Vector((p.x * r.uniform(.8, 1.3), p.y * r.uniform(.8, 1.2), p.z * r.uniform(.25, .5))) * d
        me = bpy.data.meshes.new(f'st{i}'); bm.to_mesh(me); bm.free(); me.materials.append(m)
        at = me.attributes.new('plate', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.full(len(me.vertices), 0.6, np.float32))
        ob = bpy.data.objects.new(f'st{i}', me); col.objects.link(ob); vars_.append(ob)
    pts = []
    while len(pts) < n:
        x, y = r.uniform(-11.5, 11.5, 2)
        if math.hypot(x, y) < 1.6: continue
        pts.append((x, y, ground_z(x, y), min(0.03 * (1 + r.pareto(2.2)), 0.35)))
    me = bpy.data.meshes.new('stonepts'); me.vertices.add(len(pts)); me.vertices.foreach_set('co', np.array([p[:3] for p in pts], np.float32).ravel())
    for nm, typ, vals in (('D', 'FLOAT', [p[3] for p in pts]), ('vi', 'INT', r.integers(0, 6, len(pts)))):
        a = me.attributes.new(nm, typ, 'POINT'); a.data.foreach_set('value', np.array(vals, np.float32 if typ == 'FLOAT' else np.int32))
    a = me.attributes.new('rot', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.stack([r.uniform(-.2, .2, len(pts)), r.uniform(-.2, .2, len(pts)), r.uniform(0, 6.28, len(pts))], -1).astype(np.float32).ravel())
    ob = bpy.data.objects.new('Stones', me); sc.collection.objects.link(ob)
    gn = ob.modifiers.new('inst', 'NODES'); tree = bpy.data.node_groups.new('stones', 'GeometryNodeTree'); gn.node_group = tree
    tree.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); tree.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N = tree.nodes; Lk = tree.links; gi = N.new('NodeGroupInput'); go = N.new('NodeGroupOutput')
    ci = N.new('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value = col; ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True
    ip = N.new('GeometryNodeInstanceOnPoints'); ip.inputs['Pick Instance'].default_value = True
    def at(nm, dt):
        x = N.new('GeometryNodeInputNamedAttribute'); x.data_type = dt; x.inputs['Name'].default_value = nm; return x.outputs['Attribute']
    Lk.new(gi.outputs[0], ip.inputs['Points']); Lk.new(ci.outputs[0], ip.inputs['Instance'])
    Lk.new(at('vi', 'INT'), ip.inputs['Instance Index']); Lk.new(at('rot', 'FLOAT_VECTOR'), ip.inputs['Rotation']); Lk.new(at('D', 'FLOAT'), ip.inputs['Scale'])
    rz = N.new('GeometryNodeRealizeInstances'); Lk.new(ip.outputs[0], rz.inputs[0]); Lk.new(rz.outputs[0], go.inputs[0])


# ---------------- light and air
def world():
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    tc = wn.nodes.new('ShaderNodeTexCoord'); sep = wn.nodes.new('ShaderNodeSeparateXYZ'); wn.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = wn.nodes.new('ShaderNodeValToRGB'); E = ramp.color_ramp.elements
    E[0].position = 0.0; E[0].color = (1.0, 0.42, 0.05, 1); E[1].position = 0.6; E[1].color = (1.0, 0.60, 0.16, 1)   # horizon -> zenith, orange-yellow
    wn.links.new(sep.outputs['Z'], ramp.inputs[0])
    bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = arg('--sky', default=3.2)
    wn.links.new(ramp.outputs[0], bg.inputs[0])
    o = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(bg.outputs[0], o.inputs['Surface'])
    # haze in a bounded box (a world volume swallows every ray that leaves to infinity -> black sky)
    if '--realhaze' not in argv: return _sun()   # fakehaze.apply() before rendering instead
    bpy.ops.mesh.primitive_cube_add(size=8000, location=(0, 0, 1000)); hz = bpy.context.active_object; hz.name = 'Haze'
    hm, hn = node_mat('haze'); vol = hn.nodes.new('ShaderNodeVolumePrincipled'); ho = hn.nodes.new('ShaderNodeOutputMaterial')
    vol.inputs['Color'].default_value = (1.0, 0.50, 0.14, 1); vol.inputs['Density'].default_value = arg('--haze', default=2.5e-4)
    hn.links.new(vol.outputs[0], ho.inputs['Volume']); hz.data.materials.append(hm)
    _sun()


def _sun():
    sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sun', default=2.6 if '--realhaze' in argv else 2.1); sl.angle = math.radians(35.0); sl.color = (1.0, 0.55, 0.20) if '--realhaze' in argv else (1.0, 0.40, 0.10)
    so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so)
    s = Vector((-0.35, -0.75, 0.95)).normalized(); so.rotation_mode = 'QUATERNION'; so.rotation_quaternion = (-s).to_track_quat('-Z', 'Y')   # soft key from behind the camera side


def import_part(glb, groups):
    """import a glb and keep only the subtree under the first node whose name (before '.') is in groups (None = all)"""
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
        if not under(o) or o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o, do_unlink=True); new.remove(o)
    root = bpy.data.objects.new(glb, None); sc.collection.objects.link(root)
    for o in [o for o in bpy.data.objects if o.parent is None and o in new or o == keep]:
        if o != root: o.parent = root
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == 'MESH' for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    print('PART', glb, [round(x, 2) for x in lo], [round(x, 2) for x in hi], flush=True)
    return root, lo, hi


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
    nt.links.new(mth.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.7
    b.inputs['Transmission Weight'].default_value = 0.0
    try: b.inputs['Subsurface Weight'].default_value = 0.0
    except Exception: pass
    nt.links.new(b.outputs[0], o.inputs[0]); me.materials.append(m)
    can = bpy.data.objects.new('Canopy', me); sc.collection.objects.link(can)
    can.modifiers.new('sol', 'SOLIDIFY').thickness = 0.004
    lm_, ln = node_mat('lines'); lb = ln.nodes.new('ShaderNodeBsdfPrincipled'); lo_ = ln.nodes.new('ShaderNodeOutputMaterial'); lb.inputs['Base Color'].default_value = (0.8, 0.75, 0.65, 1); ln.links.new(lb.outputs[0], lo_.inputs[0])
    rim_z = drop
    objs = [can]
    for k in range(gores):
        a = 2 * math.pi * k / gores; p = Vector((r * 0.968 * math.cos(a), r * 0.968 * math.sin(a), rim_z))
        cu = bpy.data.curves.new(f'l{k}', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.003
        sp = cu.splines.new('POLY'); sp.points.add(1); sp.points[0].co = (*p, 1); sp.points[1].co = (0, 0, 0, 1)
        lo = bpy.data.objects.new(f'line{k}', cu); cu.materials.append(lm_); sc.collection.objects.link(lo); objs.append(lo)
    root = bpy.data.objects.new('Chute', None); sc.collection.objects.link(root)
    for o in objs: o.parent = root
    return root


def cloud_deck():
    """inside the Venus cloud deck (~50-60 km): pale yellow-white, bright and diffuse; streaming wisps"""
    w = bpy.data.worlds.new('WC'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    tc = wn.nodes.new('ShaderNodeTexCoord'); sep = wn.nodes.new('ShaderNodeSeparateXYZ'); wn.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = wn.nodes.new('ShaderNodeValToRGB'); E = ramp.color_ramp.elements
    E[0].position = 0.3; E[0].color = (1.0, 0.70, 0.30, 1); E[1].position = 0.7; E[1].color = (1.0, 0.92, 0.70, 1)
    wn.links.new(sep.outputs['Z'], ramp.inputs[0])
    bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = 3.2; wn.links.new(ramp.outputs[0], bg.inputs[0])
    o = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(bg.outputs[0], o.inputs['Surface'])
    if '--realclouds' not in argv:
        bg.inputs['Strength'].default_value = 1.6; E[0].color = (0.9, 0.45, 0.12, 1); E[1].color = (1.0, 0.70, 0.35, 1)
        return cloud_layers()
    bpy.ops.mesh.primitive_cube_add(size=400, location=(0, 0, 0)); cl = bpy.context.active_object; cl.name = 'Clouds'
    m, nt = node_mat('clouds'); L = nt.links
    tc2 = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); L.new(tc2.outputs['Object'], mp.inputs[0])
    mp.inputs['Scale'].default_value = (0.035, 0.035, 0.08)
    global CLOUD_MAP
    CLOUD_MAP = mp
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.0; nz.inputs['Detail'].default_value = 8; nz.inputs['Roughness'].default_value = 0.6
    L.new(mp.outputs[0], nz.inputs['Vector'])
    rp = nt.nodes.new('ShaderNodeMapRange'); rp.inputs['From Min'].default_value = 0.5; rp.inputs['From Max'].default_value = 0.72; rp.inputs['To Min'].default_value = 0.0; rp.inputs['To Max'].default_value = 0.12
    L.new(nz.outputs['Fac'], rp.inputs['Value'])
    vol = nt.nodes.new('ShaderNodeVolumePrincipled'); vol.inputs['Color'].default_value = (1.0, 0.84, 0.52, 1); vol.inputs['Anisotropy'].default_value = 0.3
    L.new(rp.outputs['Result'], vol.inputs['Density'])
    out = nt.nodes.new('ShaderNodeOutputMaterial'); L.new(vol.outputs[0], out.inputs['Volume']); cl.data.materials.append(m)
    sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = 4.0; sl.angle = math.radians(20.0); sl.color = (1.0, 0.85, 0.6)
    so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so); so.rotation_euler = (math.radians(25), 0, math.radians(30))
    sc.cycles.volume_step_rate = 4.0; sc.cycles.volume_bounces = 3



def cloud_layers():
    """cheap cloud deck: concentric open cylinders (r 12..160 m) of self-lit cream cloud with noise holes, all sliding upward
    at the same world speed (the probe sinks) -> natural parallax. A 400 m noise volume cost ~95 s per frame; this ~3 s."""
    global CLOUD_MAP
    maps = []
    for i, (r, a_max) in enumerate(((12, 0.55), (22, 0.8), (40, 0.9), (75, 0.95), (160, 1.0))):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=r * 3.2, end_fill_type='NOTHING', location=(0, 0, 0))
        ob = bpy.context.active_object; ob.name = f'CloudL{i}'
        for p in ob.data.polygons: p.use_smooth = True
        m, nt = node_mat(f'cloudL{i}'); L = nt.links; N = nt.nodes
        tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); L.new(tc.outputs['Object'], mp.inputs[0])
        mp.inputs['Scale'].default_value = (1 / 18.0, 1 / 18.0, 1 / 9.0); maps.append(mp)
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.0; nz.inputs['Detail'].default_value = 7; nz.inputs['Roughness'].default_value = 0.62
        try: nz.noise_dimensions = '4D'
        except Exception: pass
        if 'W' in nz.inputs: nz.inputs['W'].default_value = i * 3.7
        else: mp.inputs['Location'].default_value = (i * 37.0, i * 11.0, 0)
        L.new(mp.outputs[0], nz.inputs['Vector'])
        al = N.new('ShaderNodeMapRange'); al.inputs['From Min'].default_value = 0.47; al.inputs['From Max'].default_value = 0.62
        al.inputs['To Min'].default_value = 0.0; al.inputs['To Max'].default_value = a_max; L.new(nz.outputs['Fac'], al.inputs['Value'])
        # brighter tops of the billows, warmer shadows
        cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = 0.45; cr.color_ramp.elements[0].color = (0.80, 0.42, 0.12, 1); cr.color_ramp.elements[1].position = 0.75; cr.color_ramp.elements[1].color = (1.0, 0.90, 0.66, 1)
        L.new(nz.outputs['Fac'], cr.inputs[0])
        em = N.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 2.2; L.new(cr.outputs[0], em.inputs['Color'])
        tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader')
        L.new(al.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2])
        o = N.new('ShaderNodeOutputMaterial'); L.new(mx.outputs[0], o.inputs[0]); ob.data.materials.append(m)
        ob.visible_shadow = False; ob.visible_diffuse = False; ob.visible_glossy = False
    CLOUD_MAP = maps
    sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = 4.0; sl.angle = math.radians(20.0); sl.color = (1.0, 0.85, 0.6)
    so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so); so.rotation_euler = (math.radians(25), 0, math.radians(30))


GROUND_SHOTS = ('VSURF_O', 'V13_O', 'V13', 'VWIDE', 'V7_TOUCH', 'V7_SINK', 'TEST', 'WIDE')
CLOUD_MAP = None
if SHOT in GROUND_SHOTS:
    ground(); world(); stones()
if SHOT in ('VSURF_O', 'V13_O', 'V13', 'VWIDE', 'TEST', 'WIDE'):
    lander, lo, hi = import_part('venera13.glb', ('lander', 'pivot_lander_release'))
    lander.location.z = ground_z(0, 0) - lo.z - 0.02           # ring rests on the soil
elif SHOT in ('V7_TOUCH', 'V7_SINK'):
    lander, lo, hi = import_part('venera-v-70.glb', None); chute = parachute(r=0.95, drop=2.8); LH = hi.z
elif SHOT == 'V4_DESC':
    cloud_deck(); lander, lo, hi = import_part('venera-v-67.glb', None); chute = parachute(r=1.1, drop=3.0, col=(0.95, 0.7, 0.45)); LH = hi.z


def ease(u):
    u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)


def hang(base, sway, t):
    """lander at base (Vector), chute confluence above it, gentle pendulum sway (rad)"""
    lander.location = base
    q = Quaternion((1, 0, 0), sway * math.sin(t * 1.3)) @ Quaternion((0, 1, 0), sway * 0.6 * math.sin(t * 0.9 + 1))
    lander.rotation_mode = 'QUATERNION'; lander.rotation_quaternion = q
    chute.location = base + q @ Vector((0, 0, LH + 0.15)); chute.rotation_mode = 'QUATERNION'; chute.rotation_quaternion = q


def pose(T):
    try:
        from cdkg06_frames import SPAN
        u = T - SPAN[SHOT][0] if SHOT in SPAN else T
    except Exception:
        u = T
    if SHOT == 'V4_DESC':                 # Venera 4 under its parachute in the cloud deck; clouds stream upward past it
        base = Vector((0, 0, 0)); hang(base, 0.06, u)
        if isinstance(CLOUD_MAP, list):
            for mp in CLOUD_MAP: mp.inputs['Location'].default_value = (0.0, 0.0, -2.2 * u)   # object-space metres: clouds rise past
        else: CLOUD_MAP.inputs['Location'].default_value = (0.0, 0.0, -0.9 * u)   # descent ~ clouds rising
        a = math.radians(30 + 2.0 * u); d = 7.5
        aim(Vector((d * math.sin(a), -d * math.cos(a), 0.6)), Vector((0, 0, 2.3))); cd.lens = 22
        return
    g0 = ground_z(0, 0)
    if SHOT in ('V13', 'V13_O', 'TEST'):   # low three-quarter view, slow push-in and drift; horizon in the upper third
        k = ease(u / (SPAN[SHOT][1] - SPAN[SHOT][0]) if SHOT in SPAN else u / 10.0)
        d = 4.6 - 1.0 * k; a = math.radians((205 if SHOT != 'V13_O' else 150) + 8 * k)
        c = Vector((d * math.sin(a), d * math.cos(a), 0)); c.z = ground_z(c.x, c.y) + 1.05
        aim(c, Vector((0, 0, g0 + 0.55))); cd.lens = 26
    elif SHOT == 'VSURF_O':               # skim low over the slabs toward the hazy horizon, lander far off
        x = -14.0 + 0.0 * u; y = -11.0 + 0.55 * u
        c = Vector((x * 0.0 + 3.0, y, ground_z(3.0, y) + 0.45)); aim(c, c + Vector((-0.25, 1.0, -0.06))); cd.lens = 22
    elif SHOT == 'VWIDE':                 # rising wide shot: the lander small on the endless plain
        k = ease(u / 8.8); c = Vector((7.5 + 2 * k, -8.0 - 2 * k, g0 + 1.5 + 2.5 * k))
        aim(c, Vector((0, 0, g0 + 0.5 + 0.4 * k))); cd.lens = 28
    elif SHOT == 'V7_TOUCH':              # under the chute at ~16 m/s ... no: slowed for reading; touches down at u=5, tips onto its side
        td = 5.0
        if u < td:
            z = g0 + (td - u) * 3.2 - lo.z; hang(Vector((0, 0, z)), 0.05, u)
        else:
            v = u - td; tip = ease(v / 1.1) * math.radians(80)
            lander.location = Vector((0.25 * ease(v / 1.1), 0, g0 - lo.z + 0.02 + 0.35 * ease(v / 1.1)))
            lander.rotation_mode = 'QUATERNION'; lander.rotation_quaternion = Quaternion((0, 1, 0), tip)
            ch = ease((v - 0.3) / 4.0)
            chute.location = Vector((1.8 * ch, 0.4 * ch, g0 + (LH + 0.15) * (1 - ch) - 0.22 * ch)); chute.rotation_mode = 'XYZ'; chute.rotation_euler = (0, math.radians(15) * ch, 0); chute.scale = (1 + 0.3 * ch, 1 + 0.3 * ch, 1 - 0.9 * ch)
        k = ease(u / 20.0); a = math.radians(200 + 10 * k); d = 7.0 - 2.5 * ease((u - 8) / 12)
        d = 11.0 - 5.0 * ease((u - 7) / 13)
        tgt = Vector((0, 0, g0 + 0.5 + max(0.0, (td - u)) * 1.15 + 1.2 * (1 - ease((u - td) / 3))))
        c = Vector((d * math.sin(a), d * math.cos(a), 0)); c.z = ground_z(c.x, c.y) + 0.9
        aim(c, tgt); cd.lens = 18 + 8 * ease((u - 7) / 13)
    elif SHOT == 'V7_SINK':               # high above the plain, slow fall through the dense air (marble in honey)
        # near-level camera that barely sinks: the capsule drifts down through the frame past the hazy horizon
        z = g0 + 60.0 - 1.4 * u; hang(Vector((0, 0, z)), 0.07, u)
        a = math.radians(140 + 3 * u); cz = g0 + 55.5 - 0.3 * u
        aim(Vector((8.5 * math.sin(a), 8.5 * math.cos(a), cz)), Vector((0, 0, 0.7 * (z + 1.2) + 0.3 * cz))); cd.lens = 24
    elif SHOT == 'WIDE':
        aim(Vector((9.0, -6.0, g0 + 1.6)), Vector((0, 0, g0 + 0.7))); cd.lens = 30


if SHOT in GROUND_SHOTS and '--realhaze' not in argv:
    import fakehaze; fakehaze.apply((1.0, 0.36, 0.06), arg('--hs', default=1.9), arg('--haze', default=3.5e-4))
if SHOT == 'V4_DESC' and '--realclouds' in argv: sc.cycles.volume_bounces = int(arg('--vb', default=1)); sc.cycles.volume_step_rate = arg('--vsr', default=6.0)

# render-cost knobs (same look at lower cost: single-scatter volumes, coarser volume steps, fewer bounces)
if '--vb' in argv: sc.cycles.volume_bounces = int(arg('--vb'))
if '--vsr' in argv: sc.cycles.volume_step_rate = arg('--vsr')
if '--mb' in argv: sc.cycles.max_bounces = int(arg('--mb'))
sc.render.use_persistent_data = True     # keep BVH + textures between frames: static ground/rocks are not re-synced

for fr in FRAMES:
    pose(fr['T']); sc.render.filepath = fr['out']; bpy.ops.render.render(write_still=True)
    print('WROTE', fr['out'], 'T', fr['T'], flush=True)
