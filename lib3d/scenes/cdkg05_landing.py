"""CDKG-05 Apollo 11 landing (20 Jul 1969, 20:17:40 UTC) on the REAL Tranquility Base terrain.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg05_landing.py -- --shot DESC|WIN|TOUCH|SHADOW (--t T --out x.png | --frames f.json)
            [--res W H] [--spp N] [--ev E]

Terrain: LROC NAC_DTM_APOLLO11 (2 m/px, 4 x 4 km crop) + orthophoto M150361817 (0.5 m/px) de-shaded into albedo
(videos/CDKG/CDKG-05/assets/moon, a11_crop.json). Origin = Eagle's descent stage as seen in the orthophoto; x east, y north, z up.
Beyond the 4 km tile: a curved ring out to 40 km (true lunar curvature) with an illustrative mare microrelief.
Sun at landing: elevation ~10.8 deg, from the east (az ~90); Eagle flew west, Sun behind. Earth high in the west (el ~66).
"""
import math, sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE); ROOT = os.path.dirname(LIB)
import bpy
import numpy as np
from mathutils import Vector, Matrix, Quaternion
sys.path.insert(0, os.path.join(LIB, 'craft')); sys.path.insert(0, HERE)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='DESC', cast=str)
MOON = os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-05', 'assets', 'moon')
DL3 = os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-03', 'assets', 'dl')
GLB = os.path.join(ROOT, 'out', 'glb')
R_MOON = 1737400.0
SUN_EL, SUN_AZ = 10.8, 90.0
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=0.0), 'out': arg('--out', default='cdkg05.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int)

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100; sc.render.fps = 24
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=0.0)
cd = bpy.data.cameras.new('Cam'); cd.sensor_width = 36; cd.clip_start = 0.05; cd.clip_end = 2e5
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam


def aim(pos, tgt, roll=0.0, up=Vector((0, 0, 1))):
    vd = (Vector(tgt) - Vector(pos)).normalized(); rt = vd.cross(up).normalized(); cu = rt.cross(vd)
    q = Matrix((rt, cu, -vd)).transposed().to_quaternion()
    if roll: q = q @ Quaternion((0, 0, 1), roll)
    cam.location = pos; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = q


def enu(az, el):
    a, e = math.radians(az), math.radians(el); return Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))


def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt


def grid_mesh(name, X, Y, Z, U=None, V=None):
    n, m = X.shape; me = bpy.data.meshes.new(name)
    co = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(np.float32)
    i = np.arange(n * m).reshape(n, m); a = i[:-1, :-1].ravel(); b = i[:-1, 1:].ravel(); c = i[1:, 1:].ravel(); d = i[1:, :-1].ravel()
    quads = np.stack([a, d, c, b], -1).ravel(); nf = len(a)
    me.vertices.add(n * m); me.vertices.foreach_set('co', co.ravel())
    me.loops.add(nf * 4); me.loops.foreach_set('vertex_index', quads.astype(np.int32))
    me.polygons.add(nf); me.polygons.foreach_set('loop_start', (np.arange(nf) * 4).astype(np.int32))
    if U is not None:
        uv = me.uv_layers.new(name='UVMap'); uvc = np.stack([U, V], -1).reshape(-1, 2)[quads]
        uv.data.foreach_set('uv', uvc.astype(np.float32).ravel())
    me.update(calc_edges=True); me.validate()
    me.polygons.foreach_set('use_smooth', np.ones(nf, bool))
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob


# ---------------- terrain
J = json.load(open(os.path.join(MOON, 'a11_crop.json')))


def load_height():
    img = bpy.data.images.load(os.path.join(MOON, 'a11_height_2m.png')); img.colorspace_settings.name = 'Non-Color'
    w, h = img.size; px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px)
    a = px.reshape(h, w, 4)[::-1, :, 0]          # Blender pixels start bottom-left -> flip to row 0 = north
    return a * J['height_range_m'], img


def terrain():
    """One height-field mesh: the real 4 km tile at 4 m spacing in the middle, mirrored copies of it outward on a
    geometrically widening grid to 40 km (seamless: a mirror repeats the tile's own edge heights), true lunar curvature."""
    H, himg = load_height(); n = H.shape[0]          # 2000 x 2000, 2 m
    lr, lc = J['lm_px_ortho'][0] / 4.0, J['lm_px_ortho'][1] / 4.0     # LM in 2 m pixels
    z0 = H[int(lr), int(lc)]
    def axis(p0):   # pixel coordinates along one axis: inside 0..n-1 every 2 px, outside widening steps to ~ +-40 km
        inner = np.arange(0, n, 2, dtype=np.float64)
        out = np.geomspace(8.0, 40000.0 / 2.0, 90)     # pixels (2 m each) beyond the edge
        return np.concatenate([-out[::-1], inner, (n - 1) + out])
    C = axis(lc); Rw = axis(lr)
    cc, rr = np.meshgrid(C, Rw)
    def mirror(t):
        t = np.abs(t) % (2 * (n - 1)); return np.where(t > n - 1, 2 * (n - 1) - t, t)
    mc, mr = mirror(cc), mirror(rr)
    Hs = H[np.clip(np.round(mr).astype(int), 0, n - 1), np.clip(np.round(mc).astype(int), 0, n - 1)]
    X = (cc - lc) * 2.0; Y = (lr - rr) * 2.0
    Z = Hs - z0 - (X ** 2 + Y ** 2) / (2 * R_MOON)
    Z *= flat_w(np.hypot(X, Y))              # Eagle's footprint: the 4 m DTM samples a 2 m slope there; level it
    U = cc / (n - 1); V = 1.0 - rr / (n - 1)
    ob = grid_mesh('Terrain', X, Y, Z, U, V)
    global HFIELD
    HFIELD = (H, z0, lr, lc)
    m, nt = node_mat('regolith'); L = nt.links
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    b.inputs['Roughness'].default_value = 0.95; b.inputs['Specular IOR Level'].default_value = 0.2
    uvn = nt.nodes.new('ShaderNodeUVMap')
    alb = nt.nodes.new('ShaderNodeTexImage'); alb.image = bpy.data.images.load(os.path.join(MOON, 'a11_albedo_2m.png')); alb.image.colorspace_settings.name = 'Non-Color'
    alb.interpolation = 'Cubic'; alb.extension = 'MIRROR'; L.new(uvn.outputs[0], alb.inputs[0])
    # Poly Haven moon scan for sub-2 m detail (object coords, 6 m tile)
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 6.0,) * 3
    L.new(tc.outputs['Object'], mp.inputs[0])
    def ph(fn, col=False):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(DL3, 'moon_02', fn), check_existing=True)
        if not col: t.image.colorspace_settings.name = 'Non-Color'
        L.new(mp.outputs[0], t.inputs[0]); return t
    det = ph('Diffuse.jpg', True); nor = ph('nor_gl.jpg')
    # base colour = (albedo map, mean 0.5) * 0.24 * (detail / its mean); lunar mare normal albedo ~0.07-0.1, AgX lifts it
    g1 = nt.nodes.new('ShaderNodeMath'); g1.operation = 'MULTIPLY'; L.new(alb.outputs['Color'], g1.inputs[0]); g1.inputs[1].default_value = 0.30
    bw = nt.nodes.new('ShaderNodeRGBToBW'); L.new(det.outputs['Color'], bw.inputs[0])
    g2 = nt.nodes.new('ShaderNodeMath'); g2.operation = 'MULTIPLY'; L.new(bw.outputs[0], g2.inputs[0]); g2.inputs[1].default_value = 2.2
    g3 = nt.nodes.new('ShaderNodeMath'); g3.operation = 'MULTIPLY'; L.new(g1.outputs[0], g3.inputs[0]); L.new(g2.outputs[0], g3.inputs[1])
    tint = nt.nodes.new('ShaderNodeCombineColor')
    for k, f in enumerate((1.0, 0.97, 0.92)):
        mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; L.new(g3.outputs[0], mm.inputs[0]); mm.inputs[1].default_value = f
        L.new(mm.outputs[0], tint.inputs[k])
    L.new(tint.outputs[0], b.inputs['Base Color'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 0.8; L.new(nor.outputs['Color'], nm.inputs['Color'])
    # 2 m height texture as bump (mesh carries 4 m geometry)
    ht = nt.nodes.new('ShaderNodeTexImage'); ht.image = himg; ht.interpolation = 'Cubic'; ht.extension = 'MIRROR'; L.new(uvn.outputs[0], ht.inputs[0])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = J['height_range_m'] * 0.5; bp.inputs['Strength'].default_value = 1.0
    L.new(ht.outputs['Color'], bp.inputs['Height']); L.new(nm.outputs[0], bp.inputs['Normal'])
    L.new(bp.outputs[0], b.inputs['Normal']); L.new(b.outputs[0], out.inputs[0])
    ob.data.materials.append(m)
    return ob


HFIELD = None


def flat_w(r):
    t = np.clip((r - 7.0) / 14.0, 0.0, 1.0); return t * t * (3 - 2 * t)


WEST = Vector((521.0, -100.0, 0.0)); WEST_R = 92.0          # West crater (orthophoto), ~185 m across, blocky rim


def ground_z(x, y):
    H, z0, lr, lc = HFIELD; n = H.shape[0]
    c = min(max(x / 2.0 + lc, 0), n - 1.001); r = min(max(lr - y / 2.0, 0), n - 1.001)
    c0, r0 = int(c), int(r); fc, fr = c - c0, r - r0
    h = (H[r0, c0] * (1 - fc) + H[r0, c0 + 1] * fc) * (1 - fr) + (H[r0 + 1, c0] * (1 - fc) + H[r0 + 1, c0 + 1] * fc) * fr
    return (h - z0 - (x * x + y * y) / (2 * R_MOON)) * float(flat_w(math.hypot(x, y)))


def rock_variants(k=8, seed=7):
    import bmesh
    rng = np.random.default_rng(seed); col = bpy.data.collections.new('RockV'); out = []
    m, nt = node_mat('rock'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 6.0; nz.inputs['Detail'].default_value = 12
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (0.045, 0.044, 0.042, 1); ramp.color_ramp.elements[1].color = (0.13, 0.125, 0.118, 1)
    nt.links.new(nz.outputs['Fac'], ramp.inputs[0]); nt.links.new(ramp.outputs[0], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = 0.04; nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.9; nt.links.new(b.outputs[0], o.inputs[0])
    for i in range(k):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=0.5)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        sx, sy, sz = rng.uniform(0.7, 1.3), rng.uniform(0.6, 1.2), rng.uniform(0.6, 1.0)
        cuts = [Vector(rng.normal(size=3)).normalized() for _ in range(9)]
        for v in bm.verts:
            p = v.co.copy(); d = 1.0
            for c in cuts:   # planar facets: blocky, fractured look
                t = p.dot(c); d = min(d, 1.0 if t < 0.26 else 0.26 / max(t, 1e-3))
            n = math.sin(p.x * 9 + i) * math.sin(p.y * 8 + 2 * i) * math.sin(p.z * 7) * 0.05
            v.co = Vector((p.x * sx, p.y * sy, p.z * sz)) * (d + n)
        me = bpy.data.meshes.new(f'rockv{i}'); bm.to_mesh(me); bm.free()
        for pl in me.polygons: pl.use_smooth = True
        me.materials.append(m); ob = bpy.data.objects.new(f'rockv{i}', me); col.objects.link(ob); out.append(ob)
    return col, out


def boulders(seed=11):
    rng = np.random.default_rng(seed); col, vars_ = rock_variants()
    pts = []
    # West crater blocky ejecta: density falls off outside the rim, sizes power law (D ~ 0.3 .. 4 m)
    for _ in range(9000):
        r = WEST_R * (0.55 + rng.pareto(2.2) * 0.45); th = rng.uniform(0, 2 * math.pi)
        x, y = WEST.x + r * math.cos(th), WEST.y + r * math.sin(th)
        D = min(0.25 * (1 + rng.pareto(1.8)), 4.5) * (1.4 if r < WEST_R * 1.2 else 1.0)
        pts.append((x, y, D))
    # sparse background blocks along the approach path and around the landing site
    for _ in range(9000):
        x, y = rng.uniform(-400, 1100), rng.uniform(-450, 450)
        pts.append((x, y, min(0.12 * (1 + rng.pareto(2.6)), 1.6)))
    me = bpy.data.meshes.new('rockpts'); co = []; sc_ = []; rot = []; idx = []
    for x, y, D in pts:
        z = ground_z(x, y) - 0.12 * D
        co.append((x, y, z)); sc_.append(D); rot.append(tuple(rng.uniform(0, 2 * math.pi, 3))); idx.append(int(rng.integers(0, len(vars_))))
    me.vertices.add(len(co)); me.vertices.foreach_set('co', np.array(co, np.float32).ravel())
    a = me.attributes.new('D', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.array(sc_, np.float32))
    a = me.attributes.new('rot', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.array(rot, np.float32).ravel())
    a = me.attributes.new('vi', 'INT', 'POINT'); a.data.foreach_set('value', np.array(idx, np.int32))
    ob = bpy.data.objects.new('Boulders', me); sc.collection.objects.link(ob)
    gn = ob.modifiers.new('inst', 'NODES'); tree = bpy.data.node_groups.new('rocks', 'GeometryNodeTree'); gn.node_group = tree
    tree.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); tree.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N = tree.nodes; Lk = tree.links
    gi = N.new('NodeGroupInput'); go = N.new('NodeGroupOutput')
    ci = N.new('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value = col; ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True
    ip = N.new('GeometryNodeInstanceOnPoints'); ip.inputs['Pick Instance'].default_value = True
    def attr(name, dt):
        n_ = N.new('GeometryNodeInputNamedAttribute'); n_.data_type = dt; n_.inputs['Name'].default_value = name; return n_.outputs['Attribute']
    Lk.new(gi.outputs[0], ip.inputs['Points']); Lk.new(ci.outputs[0], ip.inputs['Instance'])
    Lk.new(attr('vi', 'INT'), ip.inputs['Instance Index']); Lk.new(attr('rot', 'FLOAT_VECTOR'), ip.inputs['Rotation'])
    Lk.new(attr('D', 'FLOAT'), ip.inputs['Scale'])
    Lk.new(ip.outputs[0], go.inputs[0])
    return ob


def world():
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (0, 0, 0, 1)
    o = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(bg.outputs[0], o.inputs[0])
    sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = 20.0; sl.angle = math.radians(0.53); sl.color = (1.0, 0.98, 0.95)
    so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so)
    so.rotation_mode = 'QUATERNION'; so.rotation_quaternion = (-enu(SUN_AZ, SUN_EL)).to_track_quat('-Z', 'Y')
    # earthshine is negligible in daylight; faint fill from the sunlit ground is handled by bounces


def import_glb(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]; roots = [o for o in new if o.parent is None]
    root = bpy.data.objects.new(os.path.basename(path), None); sc.collection.objects.link(root)
    for r in roots: r.parent = root
    return root, new


terrain(); world(); boulders()
lm, lm_objs = import_glb(os.path.join(GLB, 'apollo-lm.glb'))
for o in lm_objs:
    for s in getattr(o, 'material_slots', []):
        if s.material and s.material.node_tree:
            b = next((n for n in s.material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if b and b.inputs['Metallic'].default_value > 0.5: b.inputs['Roughness'].default_value = max(0.3, b.inputs['Roughness'].default_value)


def attitude(fwd, tilt_deg):
    """LM attitude: front (glb -Y, the windows) faces horizontal heading fwd (unit 2-D, e.g. (-1,0) = west);
    tilt_deg = pitch back (engine swung toward the direction of travel to brake), windows tilting up."""
    f = Vector((fwd[0], fwd[1], 0)).normalized(); t = math.radians(tilt_deg)
    up = Vector((0, 0, 1)) * math.cos(t) - f * math.sin(t)          # local +Z (top of the LM) leans back
    face = (f * math.cos(t) + Vector((0, 0, 1)) * math.sin(t))        # local -Y (windows) tilt up
    y = -face; x = y.cross(up)
    M = Matrix((x, y, up)).transposed().to_4x4()
    lm.rotation_mode = 'QUATERNION'; lm.rotation_quaternion = M.to_quaternion()


def ease(u):
    u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)


def pose(T):
    """Shot choreography; T = film seconds (cdkg05_frames.py), u = seconds inside the shot."""
    from cdkg05_frames import SPAN
    u = T - SPAN.get(SHOT, (0.0, 0.0))[0] if SHOT in SPAN else T
    W = (-1.0, 0.0)                                   # Eagle flew west
    for o in lm_objs:
        if 'sensing probe' in o.name: o.hide_render = (SHOT == 'LANDED')   # probes fold under the pads at touchdown
    if SHOT == 'DESC_O':        # high in the braking phase, pitched far back, windows up (tái dựng; altitude compressed)
        x = 1500.0 - 45.0 * u; alt = 1500.0 - 12.0 * u
        lm.location = (x, 0.0, ground_z(x, 0.0) + alt); attitude(W, 62.0)
        c = Vector((x + 19.0 + 0.8 * u, 24.0 - 0.5 * u, lm.location.z + 5.0))
        aim(c, Vector((x - 10.0, -8.0, lm.location.z - 7.0))); cd.lens = 30
    elif SHOT == 'SHADOW':      # low over the West crater field, Sun behind; shadow runs far ahead to the west
        x = 760.0 - 15.0 * u; alt = 150.0 - 2.0 * u
        lm.location = (x, -60.0, ground_z(x, -60.0) + alt); attitude(W, 14.0)
        c = Vector((x + 26.0, -72.0, lm.location.z + 10.0))
        aim(c, Vector((x - 260.0, -55.0, ground_z(x - 260.0, -55.0)))); cd.lens = 24
    elif SHOT == 'WIN_A':       # side view: manual flight across the boulder field of West crater
        x = 590.0 - 16.0 * u; y = -60.0 + 0.8 * u; alt = 95.0 - 3.0 * u
        lm.location = (x, y, ground_z(x, y) + alt); attitude(W, 10.0 - 4.0 * ease(u / 7.5))
        c = Vector((x + 6.0 - 1.5 * u, y - 34.0, lm.location.z + 12.0))
        aim(c, Vector((x - 4.0, y + 10.0, lm.location.z - 7.5))); cd.lens = 26   # LM in the upper third, boulders below
    elif SHOT == 'LANDED':      # Tranquility Base: Eagle on the ground, long shadow to the west, slow push-in
        lm.location = (0.0, 0.0, ground_z(0.0, 0.0) - 0.05); attitude(W, 0.0)
        k = ease(u / 8.9); d = 34.0 - 10.0 * k
        a = math.radians(168.0)
        c = Vector((d * math.sin(a), d * math.cos(a), 0.0)); c.z = ground_z(c.x, c.y) + 2.2 + 0.3 * k
        aim(c, Vector((-9.0, 0.0, ground_z(0, 0) - 0.8))); cd.lens = 26; sc.view_settings.exposure = 0.35
    elif SHOT == 'TEST':
        alt = arg('--alt', default=150.0)
        lm.location = (300.0, 0.0, alt); lm.rotation_euler = (0, 0, math.radians(90))
        aim(Vector((380.0, -60.0, alt + 25.0)), Vector((250.0, 0.0, alt - 15.0)))
        cd.lens = 35
    elif SHOT == 'TOP':
        lm.location = (0, 0, -500)
        cam.location = (-800.0, 0.0, 9000.0); cam.rotation_mode = 'XYZ'; cam.rotation_euler = (0, 0, 0); cd.lens = 50


for fr in FRAMES:
    pose(fr['T']); sc.render.filepath = fr['out']; bpy.ops.render.render(write_still=True)
    print('WROTE', fr['out'], 'T', fr['T'], flush=True)
