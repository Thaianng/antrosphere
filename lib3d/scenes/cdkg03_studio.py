"""CDKG-03 Blender shots (Space Race ep. 3): one script, one --shot per film beat. Film seconds = CDKG-03 voice time.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg03_studio.py -- --shot <SHOT> (--frames f.json | --t <s> --out x.png) [--res W H] [--spp N]

frames JSON = [{"T": film_seconds, "out": path}]; frames already on disk are skipped (re-runnable).
Full sequences: python lib3d/scenes/cdkg03_frames.py <SHOT> <t0> <t1> <out_dir> (frames.json, frame k = t0 + (k-1)/24).

Shots (film seconds):
  RACE   0.6-10.3    two light streaks on a glowing track in dark space (red USSR far ahead, amber USA); tilt up to a
                     second, straight track rising to the Moon with both lights on one start line ("minh hoa").
  RACE2  544.2-557.4 the same set: track, tilt up, both lights at the Moon track's start, the amber one launches.
  PAD    85.2-98.6   R-7 (8K71, 29.2 m) on the Tyuratam pad at dusk, a Saturn V (110.65 m) standing beside it at the same
                     scale: the "x 10" rocket neither side had. Uses lib3d/scenes/r7_pad.py for the pad + steppe.
  MERC   172.7-179.9 Mercury capsule (base 1.89 m, out/glb/mercury.glb) beside a 1.80 m figure in a dark studio.
  VSK    250.6-265.0 Vostok descent sphere cut open: the ejection seat dissolves into three cramped Elbrus couches with
                     three men in wool flight overalls, no suits ("tai dung", Voskhod 1, 12 Oct 1964).
  VSK3   296.4-309.2 same camera, three dissolves: Vostok -> three-seat Voskhod -> Voskhod 2 with the Volga airlock.
  CM1    477.0-496.8 Apollo CM-012 (Block I) cut open on the pad at night: the inward-opening plug hatch in section, an
                     orange glow growing in the cabin (light only, no flames, no people).
  HATCH  496.8-508.6 same camera: Block I dissolves into the Block II CM, whose one-piece hatch swings OUT in ~3 s.
  END    570.1-585.7 Saturn V on LC-39A at sunset -> dissolve to an N1 silhouette on its Baikonur pad at dusk.

Crafts: out/glb/*.glb (scripts/export-glb.mjs: "pivot_*" nodes = hinges/separation planes, "_cutaway_*" = parts seen
only in section) and lib3d/craft (saturn_v.py, r7.py). Cutaways: every material of the cut craft gets a clip test
(world-space plane, or the hatch's own frame for a hatch that swings) -> transparent beyond the plane; section faces
are rebuilt by ray casting the hull from the cabin centre (section_cap). Dissolves are rendered as two passes at the
same frame and mixed in display space."""
import bpy, bmesh, math, sys, os, json, random
from mathutils import Vector, Matrix, Quaternion, Euler
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'lib3d', 'craft'))
GLB = os.path.join(ROOT, 'out', 'glb')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='VSK', cast=str).upper()
SPANS = {'RACE': (0.6, 10.3), 'RACE2': (544.2, 557.4), 'PAD': (85.2, 98.6), 'MERC': (172.7, 179.9), 'VSK': (250.6, 265.0),
         'VSK3': (296.4, 309.2), 'CM1': (477.0, 496.8), 'HATCH': (496.8, 508.6), 'END': (570.1, 585.7)}
T0, T1 = SPANS[SHOT]
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else \
    [{'T': arg('--t', default=(T0 + T1) / 2), 'out': arg('--out', default=os.path.join(ROOT, 'out', f'cdkg03_{SHOT}.png'), cast=str)}]
RES = arg('--res', 2, [1920, 1080], int)
SPP_DEFAULT = {'RACE': 96, 'RACE2': 96, 'PAD': 64, 'MERC': 128, 'VSK': 128, 'VSK3': 128, 'CM1': 128, 'HATCH': 128, 'END': 64}
SPP = arg('--spp', default=SPP_DEFAULT[SHOT], cast=int)

def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def ramp(T, a, b): return ss((T - a) / (b - a))

# ------------------------------------------------------------------ scene setup
if SHOT == 'PAD':
    # the R-7 pad, steppe, booms and crew come from r7_pad.py (shot C geometry); it renders nothing with an empty frame list
    _ef = os.path.join(bpy.app.tempdir, 'cdkg03_empty.json'); json.dump([], open(_ef, 'w'))
    _save = sys.argv; sys.argv = ['blender', '--', '--frames', _ef, '--shot', 'C', '--variant', 'icbm', '--grass', '9000']
    _ns = {'__file__': os.path.join(HERE, 'r7_pad.py'), '__name__': 'r7_pad_exec'}
    exec(compile(open(os.path.join(HERE, 'r7_pad.py'), encoding='utf-8').read(), os.path.join(HERE, 'r7_pad.py'), 'exec'), _ns)
    sys.argv = _save
else:
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 8; sc.cycles.transparent_max_bounces = 24; sc.cycles.transmission_bounces = 8
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
sc.render.fps = 24
try: sc.cycles.use_light_tree = True
except Exception: pass

def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt
def M(nt, op, a, b=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: nt.links.new(v, n.inputs[k])
    return n.outputs[0]
def principled(name, col, rough=0.5, metal=0.0, emit=None, estr=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = estr
    return m
def bsdf(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
def link(o, col=None):
    (col or sc.collection).objects.link(o); return o

def world_color(col, strength=1.0):
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    bg = wn.nodes.new('ShaderNodeBackground'); out = wn.nodes.new('ShaderNodeOutputWorld')
    bg.inputs[0].default_value = (*col, 1); bg.inputs[1].default_value = strength; wn.links.new(bg.outputs[0], out.inputs[0])
    return w, wn, bg

def area(name, loc, aim, size, energy, col=(1, 1, 1), shape='RECTANGLE', size_y=None, spread=None):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.color = col; l.shape = shape; l.size = size
    if size_y: l.size_y = size_y
    if spread: l.spread = math.radians(spread)
    o = bpy.data.objects.new(name, l); link(o); o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def point(name, loc, energy, col=(1, 1, 1), r=0.1):
    l = bpy.data.lights.new(name, 'POINT'); l.energy = energy; l.color = col; l.shadow_soft_size = r
    o = bpy.data.objects.new(name, l); link(o); o.location = loc; return o
def spot(name, loc, aim, energy, col=(1, 1, 1), angle=40, blend=0.5, r=0.1):
    l = bpy.data.lights.new(name, 'SPOT'); l.energy = energy; l.color = col; l.spot_size = math.radians(angle); l.spot_blend = blend; l.shadow_soft_size = r
    o = bpy.data.objects.new(name, l); link(o); o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

# ------------------------------------------------------------------ GLB crafts
def import_glb(fname, name=None):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, fname))
    new = [o for o in bpy.data.objects if o not in before]
    root = next(o for o in new if o.parent is None)
    if name: root.name = name
    for o in new:                                    # glTF lights/cameras never wanted
        if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o, do_unlink=True)
    return root
def tree(o): return [o] + list(o.children_recursive)
def find(root, prefix):
    return [o for o in tree(root) if o.name.startswith(prefix)]
def one(root, prefix):
    r = find(root, prefix)
    if not r: raise KeyError(prefix)
    return r[0]
HIDDEN = set()                                       # objects that stay hidden whatever show() says
def show(objs, on=True):
    for o in objs:
        for x in tree(o):
            v = on and x.name not in HIDDEN; x.hide_render = not v; x.hide_viewport = not v
def hide_forever(objs):
    for o in objs:
        for x in tree(o): HIDDEN.add(x.name)
    show(objs, False)
def meshes(o): return [x for x in tree(o) if x.type == 'MESH']
def bbox(objs):
    pts = [m.matrix_world @ Vector(c) for o in objs for m in meshes(o) for c in m.bound_box]
    return Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])
def hide_cutaway(root, on=False):
    for o in tree(root):
        if o.name.startswith('_cutaway'): (show([o], True) if on else hide_forever([o]))

# ------------------------------------------------------------------ cutaway: clip plane in shaders + section caps
CLIP = {}                                            # key -> (point CombineXYZ, normal CombineXYZ) inside a node group
def clip_group(key, p0, nrm):
    g = bpy.data.node_groups.new('Clip_' + key, 'ShaderNodeTree')
    g.interface.new_socket('Vector', in_out='INPUT', socket_type='NodeSocketVector')
    g.interface.new_socket('Cut', in_out='OUTPUT', socket_type='NodeSocketFloat')
    gi = g.nodes.new('NodeGroupInput'); go = g.nodes.new('NodeGroupOutput')
    cp = g.nodes.new('ShaderNodeCombineXYZ'); cn = g.nodes.new('ShaderNodeCombineXYZ')
    sub = g.nodes.new('ShaderNodeVectorMath'); sub.operation = 'SUBTRACT'; g.links.new(gi.outputs[0], sub.inputs[0]); g.links.new(cp.outputs[0], sub.inputs[1])
    dot = g.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; g.links.new(sub.outputs[0], dot.inputs[0]); g.links.new(cn.outputs[0], dot.inputs[1])
    gt = g.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.0
    g.links.new(dot.outputs['Value'], gt.inputs[0]); g.links.new(gt.outputs[0], go.inputs[0])
    CLIP[key] = (g, cp, cn); set_clip(key, p0, nrm); return g
def set_clip(key, p0, nrm):
    g, cp, cn = CLIP[key]
    for i in range(3): cp.inputs[i].default_value = p0[i]; cn.inputs[i].default_value = nrm[i]
def clip_material(m, key, ref=None):
    """m: transparent where (coords - p0) . n > 0; coords = world position, or `ref` object's local space."""
    nt = m.node_tree; out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None)
    if out is None or not out.inputs['Surface'].is_linked: return
    src = out.inputs['Surface'].links[0].from_socket
    if ref is None:
        geo = nt.nodes.new('ShaderNodeNewGeometry'); co = geo.outputs['Position']
    else:
        tc = nt.nodes.new('ShaderNodeTexCoord'); tc.object = ref; co = tc.outputs['Object']
    gn = nt.nodes.new('ShaderNodeGroup'); gn.node_tree = CLIP[key][0]; nt.links.new(co, gn.inputs[0])
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(gn.outputs[0], mx.inputs[0]); nt.links.new(src, mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs['Surface'])
def clip_objects(objs, key, ref=None, suffix=None):
    """give every mesh in objs a clipped copy of its materials (copies are cached per suffix)."""
    cache = {}
    for o in objs:
        for x in meshes(o):
            for s in x.material_slots:
                if not s.material: continue
                k = s.material.name
                if k not in cache:
                    c = s.material.copy(); c.name = k + '|' + (suffix or key); clip_material(c, key, ref); cache[k] = c
                s.material = cache[k]

def section_cap(name, outer, inner, centre, p_no, up, mat, n=900, off=0.0015, rmax=6.0):
    """flat face in the clip plane between the inner and outer hull, found by casting rays from `centre` in the plane."""
    def tree_of(objs):
        dg = bpy.context.evaluated_depsgraph_get(); vs, fs = [], []
        for o in objs:
            for x in meshes(o):
                if x.hide_render: continue
                me = x.evaluated_get(dg).to_mesh(); mw = x.matrix_world; b = len(vs)
                vs += [mw @ v.co for v in me.vertices]; fs += [[b + i for i in p.vertices] for p in me.polygons]
                x.evaluated_get(dg).to_mesh_clear()
        return BVHTree.FromPolygons(vs, fs, all_triangles=False)
    to, ti = tree_of(outer), tree_of(inner)
    p_no = Vector(p_no).normalized(); u = (Vector(up) - p_no * Vector(up).dot(p_no)).normalized(); v = p_no.cross(u)
    c = Vector(centre) - p_no * off
    bm = bmesh.new(); prev = None
    for k in range(n + 1):
        a = 2 * math.pi * k / n; d = u * math.cos(a) + v * math.sin(a)
        hi = ti.ray_cast(c, d, rmax); ho = to.ray_cast(c, d, rmax)
        cur = None
        if hi[0] is not None and ho[0] is not None and ho[3] > hi[3] + 0.003 and ho[3] - hi[3] < 0.6:
            cur = (bm.verts.new(c + d * hi[3]), bm.verts.new(c + d * ho[3]))
        if prev and cur: bm.faces.new((prev[0], prev[1], cur[1], cur[0]))
        prev = cur
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); link(o); o.data.materials.append(mat); return o

def cut_mat(name, col, rough=0.8, cells=0.0):
    """section face: matte, optional honeycomb-ish cell texture (ablator over honeycomb)."""
    m = principled(name, col, rough)
    if cells:
        nt = m.node_tree; b = bsdf(m); tc = nt.nodes.new('ShaderNodeTexCoord')
        vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = cells
        nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Max'].default_value = 0.06; mr.inputs['To Min'].default_value = 0.55; mr.inputs['To Max'].default_value = 1.0
        nt.links.new(vo.outputs['Distance'], mr.inputs['Value'])
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
        mx.inputs['A'].default_value = (*col, 1); nt.links.new(mr.outputs[0], mx.inputs['B']) if False else None
        cm = nt.nodes.new('ShaderNodeCombineColor'); [nt.links.new(mr.outputs[0], cm.inputs[i]) for i in range(3)]
        nt.links.new(cm.outputs[0], mx.inputs['B']); nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    return m

# ------------------------------------------------------------------ studio (dark cyclorama, soft key, cool rim)
def studio(floor_col=(0.018, 0.019, 0.021), bg=(0.004, 0.0045, 0.006), key=900.0, rim=500.0, centre=(0, 0, 1.5), scale=1.0):
    world_color(bg, 1.0)
    bm = bmesh.new()                                             # floor curving up into a back wall (no visible horizon)
    W, R, D, H = 60 * scale, 6.0 * scale, 22 * scale, 30 * scale
    prof = [(-D, 0.0)] + [(R * math.sin(a), R - R * math.cos(a)) for a in [i * math.pi / 2 / 16 for i in range(17)]]
    prof = [(y + 10 * scale, z) for y, z in prof] + [(10 * scale + R, H)]
    rows = [[bm.verts.new((x, y, z)) for (y, z) in prof] for x in (-W / 2, W / 2)]
    for i in range(len(prof) - 1): bm.faces.new((rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]))
    me = bpy.data.meshes.new('Cyc'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    cyc = link(bpy.data.objects.new('Cyc', me))
    m, nt = node_mat('CycFloor'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    b.inputs['Base Color'].default_value = (*floor_col, 1); b.inputs['Roughness'].default_value = 0.42
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.6; nz.inputs['Detail'].default_value = 6
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 0.32; mr.inputs['To Max'].default_value = 0.55
    nt.links.new(nz.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs[0], b.inputs['Roughness'])
    nt.links.new(b.outputs[0], o.inputs['Surface']); cyc.data.materials.append(m)
    c = Vector(centre)
    L = {'key': area('Key', c + Vector((-4.5, -5.5, 4.5)) * scale, c, 3.0 * scale, key * scale ** 2, (1.0, 0.96, 0.9)),
         'fill': area('Fill', c + Vector((6.0, -3.0, 1.0)) * scale, c, 4.0 * scale, key * 0.12 * scale ** 2, (0.85, 0.9, 1.0)),
         'rim': area('Rim', c + Vector((3.5, 6.0, 3.5)) * scale, c, 1.5 * scale, rim * scale ** 2, (0.75, 0.85, 1.0)),
         'top': area('Top', c + Vector((0, 0, 7.0)) * scale, c, 5.0 * scale, key * 0.25 * scale ** 2, (1.0, 0.98, 0.95))}
    return cyc, L

# ------------------------------------------------------------------ camera
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); link(cam); sc.camera = cam
cam.data.sensor_width = 36; cam.data.clip_start = 0.05; cam.data.clip_end = 20000
def set_cam(pos, aim, lens, roll=0.0, dof=None, fstop=4.0):
    cam.location = pos; q = (Vector(aim) - Vector(pos)).to_track_quat('-Z', 'Y')
    if roll: q = q @ Quaternion((0, 0, 1), math.radians(roll))
    cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = q; cam.data.lens = lens
    cam.data.dof.use_dof = dof is not None
    if dof is not None: cam.data.dof.focus_distance = dof; cam.data.dof.aperture_fstop = fstop
def orbit(centre, dist, az, el):
    a, e = math.radians(az), math.radians(el)
    return Vector(centre) + Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e))) * dist

# ================================================================== shots
STATE = {}          # per-shot state functions
def vostok_family():
    """Vostok, Voskhod (airlock off), Voskhod 2: same instrument module + sphere frame, so one camera fits all three."""
    vk = import_glb('vostok.glb', 'VK'); v2 = import_glb('voskhod2.glb', 'V2')
    return vk, v2

# ------------------------------------------------------------------ VSK3: Vostok -> Voskhod -> Voskhod 2 (outside)
if SHOT == 'VSK3':
    cyc, LT = studio(centre=(1.0, 0, 2.6), key=1100, rim=1300, scale=1.3)
    vk, v2 = vostok_family()
    hide_cutaway(vk); hide_cutaway(v2)
    v1 = import_glb('voskhod2.glb', 'V1'); hide_cutaway(v1)
    hide_forever([one(v1, 'Airlock mount')])
    SETS = {'A': vk, 'B': v1, 'C': v2}
    def state(T, s):
        for k, r in SETS.items(): show([r], k == s)
    # three looks of ~4 s: Vostok to 299.8 ("cung mot con tau cu"), Voskhod 299.8-303.4, Voskhod 2 after (each 0.9 s dissolve)
    DIS = [(299.6, 300.5, 'A', 'B'), (303.3, 304.2, 'B', 'C')]
    def layers(T):
        cur = 'A' if T < DIS[0][0] else ('B' if T < DIS[1][0] else 'C')
        for a, b, s0, s1 in DIS:
            if a <= T < b: return [(1 - ss((T - a) / (b - a)), s0), (ss((T - a) / (b - a)), s1)]
        return [(1.0, cur)]
    def camera(T):
        u = (T - T0) / (T1 - T0)
        set_cam(orbit((1.15, 0, 2.75), 13.4 - 1.6 * ss(u), -104 + 22 * u, 10 + 3 * u), (1.15, 0, 2.8), 40)
    sc.view_settings.exposure = arg('--ev', default=0.0)

# ------------------------------------------------------------------ people (lib3d/craft/cosmonaut.py, rigged Meshy figure)
HIP = Vector((0.0, -0.123, 0.95))                    # pelvis (between the hip joints) of the figure, seat pose
def figure(name, look='sk1', arms=None, head=1.0):
    """returns an Empty whose origin is the pelvis; figure faces -y, up +z (seat pose: thighs along -y).
    look: 'sk1' orange SK-1 + white helmet | 'wool' grey-blue wool overalls + dark leather headset cap | 'silver' Mercury suit."""
    import cosmonaut
    arm, body = cosmonaut.build(pose='seat' if look != 'silver' else 'none', name=name)
    hold = bpy.data.objects.new(name + '_Hold', None); link(hold)
    arm.parent = hold; arm.location = -HIP
    if head != 1.0: pb = arm.pose.bones['Head']; pb.scale = (head, head, head)
    for bone, d in (arms or []): cosmonaut._aim(arm, bone, Vector(d))
    cols = {'sk1': None, 'wool': ((0.15, 0.18, 0.23), (0.075, 0.05, 0.035)), 'silver': ((0.80, 0.82, 0.85), (0.9, 0.9, 0.88))}[look]
    for m in body.data.materials:
        nt = m.node_tree; b = bsdf(m)
        for n in nt.nodes:
            if n.type == 'MIX' and n.data_type == 'RGBA' and not n.inputs[7].is_linked and cols:
                c = tuple(n.inputs[7].default_value)[:3]                                  # inputs[7] = colour B
                if abs(c[1] - 0.30) < 0.01: n.inputs[7].default_value = (*cols[0], 1)     # suit body
                elif c[0] > 1.0: n.inputs[7].default_value = (*cols[1], 1)                # helmet region
        if look == 'wool':                            # cloth: rough, faint sheen, fine weave bump, suit stripes washed out
            b.inputs['Roughness'].default_value = 0.92; b.inputs['Metallic'].default_value = 0.0
            try: b.inputs['Sheen Weight'].default_value = 0.12; b.inputs['Sheen Tint'].default_value = (*cols[0], 1)
            except KeyError: pass
            for n in list(nt.nodes):
                if n.type == 'MIX' and n.blend_type == 'MULTIPLY' and n.inputs[6].is_linked:
                    src = n.inputs[6].links[0].from_socket; hs = nt.nodes.new('ShaderNodeHueSaturation')
                    hs.inputs['Saturation'].default_value = 0.0; hs.inputs['Value'].default_value = 0.9
                    nt.links.new(src, hs.inputs['Color']); nt.links.new(hs.outputs['Color'], n.inputs[6])
            tc = nt.nodes.new('ShaderNodeTexCoord'); wv = nt.nodes.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 900
            wv.wave_type = 'BANDS'; nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
            bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.15; nt.links.new(wv.outputs['Fac'], bp.inputs['Height'])
            nt.links.new(bp.outputs[0], b.inputs['Normal'])
        if look == 'silver':
            b.inputs['Metallic'].default_value = 0.75; b.inputs['Roughness'].default_value = 0.32
    if look == 'wool': bare_head(arm, name)
    return hold, arm, body

SKIN = None
def bare_head(arm, name):
    """no pressure helmet: shrink the suit helmet into the collar and give the man a head in a leather headset cap."""
    global SKIN
    if SKIN is None:
        SKIN = principled('Skin', (0.52, 0.36, 0.28), 0.55); bs = bsdf(SKIN)
        try: bs.inputs['Subsurface Weight'].default_value = 0.25; bs.inputs['Subsurface Radius'].default_value = (0.01, 0.004, 0.002)
        except KeyError: pass
    cap = bpy.data.materials.get('Leather cap') or principled('Leather cap', (0.06, 0.04, 0.03), 0.45)
    pb = arm.pose.bones['Head']; pb.scale = (0.3, 0.3, 0.3); bpy.context.view_layer.update()
    base = arm.matrix_world @ arm.pose.bones['neck'].head
    hc = base + Vector((0, -0.01, 0.16))                    # head centre in the figure frame (faces -y)
    parts = []
    def ell(nm, c, r, mat, seg=32):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=1, location=c); o = bpy.context.object
        o.name = name + nm; o.scale = r; o.data.materials.append(mat)
        for p in o.data.polygons: p.use_smooth = True
        parts.append(o); return o
    ell('_Head', hc, (0.078, 0.095, 0.112), SKIN)
    ell('_Nose', hc + Vector((0, -0.092, -0.012)), (0.014, 0.02, 0.026), SKIN, 16)
    ell('_Cap', hc + Vector((0, 0.012, 0.018)), (0.088, 0.102, 0.105), cap)
    for sx in (-1, 1): ell('_Ear', hc + Vector((sx * 0.083, 0.005, -0.012)), (0.018, 0.034, 0.04), cap, 16)
    for o in parts: o.parent = arm.parent                  # the pose is fixed: ride on the figure's holder (still at identity)

# ------------------------------------------------------------------ VSK: Vostok sphere cutaway, 1 seat -> 3 couches
if SHOT == 'VSK':
    cyc, LT = studio(centre=(0, 0, 3.0), key=650, rim=900)
    vk = import_glb('vostok.glb', 'VK')
    v2 = import_glb('voskhod2.glb', 'V2lib')
    bpy.context.view_layer.update()
    sa = one(vk, 'pivot_sa_pa_separation'); C_SPH = Vector((0, 0, 3.25))
    # --- state A: Gagarin's seat with an SK-1 figure (the GLB's capsule-shaped figure is replaced)
    seatp = one(vk, 'pivot_ejection_seat')
    for o in tree(seatp):
        if o.name.startswith(('SK-1', 'Boot')): hide_forever([o])
    gag, _, _ = figure('Gagarin', 'sk1')
    gag.parent = vk; gag.location = (-0.27, 0.0, 2.99)
    gag.rotation_mode = 'QUATERNION'; gag.rotation_quaternion = Quaternion((0, 1, 0), math.radians(58)) @ Quaternion((0, 0, 1), math.radians(-90))
    seat = [one(vk, 'Seat frame'), gag]
    # --- state B: three Elbrus couches (Voskhod) side by side across the sphere, heads to +x like the Vostok seat
    lib = bpy.data.collections.new('CouchLib'); sc.collection.children.link(lib)
    keep = ('Couch back liner', 'Couch headrest', 'Couch leg rest', 'Couch leg-rest strut', 'Couch seat hinge', 'Elbrus couch back', 'Elbrus couch seat')
    P = Vector((0.32, -0.0, 2.60))
    for o in tree(v2):
        if o.type == 'MESH' and '(Leonov)' in o.name and o.name.startswith(keep):
            mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
            for c in list(o.users_collection): c.objects.unlink(o)
            lib.objects.link(o)
    lib.instance_offset = P
    show([v2], False)
    bpy.context.view_layer.layer_collection.children['CouchLib'].exclude = True
    Rz = Quaternion((0, 0, 1), math.radians(90))
    SLOTS = [((0.10, 0.0, 0.00), 0), ((-0.02, -0.54, 0.30), -1), ((-0.02, 0.54, 0.30), 1)]
    crew_b = []
    poses = [[('LeftForeArm', (-0.9, -0.35, 0.25)), ('RightForeArm', (0.9, -0.35, 0.25))], [('LeftForeArm', (-0.8, -0.5, 0.3)), ('RightForeArm', (0.6, -0.6, 0.1))], [('LeftForeArm', (-0.5, -0.8, 0.0)), ('RightForeArm', (0.9, -0.3, 0.3))]]
    for k, (off, side) in enumerate(SLOTS):
        S = Vector(off) + Vector((0.0, 0.0, 2.60))
        e = bpy.data.objects.new(f'Couch{k}', None); e.instance_type = 'COLLECTION'; e.instance_collection = lib
        e.parent = vk; e.location = S; e.rotation_mode = 'QUATERNION'; e.rotation_quaternion = Rz @ Quaternion((1, 0, 0), math.radians(-6 * side)); link(e)
        h, _, _ = figure(f'Crew{k}', 'wool', arms=poses[k], head=0.68)
        h.parent = vk; hip = Vector((0.32, 0.27, 2.86))
        h.location = S + Rz @ (hip - P); h.rotation_mode = 'QUATERNION'
        h.rotation_quaternion = Rz @ Quaternion((1, 0, 0), math.radians(-6 * side)) @ Quaternion((1, 0, 0), math.radians(72)) @ Quaternion((0, 0, 1), math.radians(180))
        crew_b += [e, h]
    # --- cut: only the descent sphere's hull (people, seats and the instrument module stay whole)
    CUTN = Vector((0.35, -1.0, 0.0)).normalized()
    clip_group('vsk', C_SPH + CUTN * 0.0, CUTN)
    shell = [o for o in sa.children if o.name not in ('Seat frame',)] + find(vk, 'pivot_strap') + find(vk, 'pivot_cable_mast')
    clip_objects(shell, 'vsk')
    capm = cut_mat('VSK cut (heat shield)', (0.20, 0.15, 0.11), 0.85, cells=0.0)
    hull = [o for o in tree(sa) if o.name.startswith(('Pressure hull', 'Cabin lining'))]
    skin = [o for o in tree(sa) if o.name.startswith('SA outer skin')]
    cap = section_cap('VSKCap', skin, hull, C_SPH, CUTN, (0, 0, 1), capm)
    inner = area('Inner', C_SPH + CUTN * 2.2 + Vector((0, 0, 1.4)), C_SPH, 1.2, 120, (1.0, 0.95, 0.88))
    def state(T, s):
        show(seat, s == 'A'); show(crew_b, s == 'B')
    DIS = [(255.4, 256.6, 'A', 'B')]
    def layers(T):
        for a, b, s0, s1 in DIS:
            if a <= T < b: return [(1 - ss((T - a) / (b - a)), s0), (ss((T - a) / (b - a)), s1)]
        return [(1.0, 'A' if T < DIS[0][0] else 'B')]
    CAZ = math.degrees(math.atan2(CUTN.y, CUTN.x))
    def camera(T):
        u = (T - T0) / (T1 - T0)
        set_cam(orbit(C_SPH, 7.8 - 1.5 * ss(u), CAZ - 10 + 16 * u, 22 - 3 * u), C_SPH + Vector((0, 0, 0.1)), 45)
    sc.view_settings.exposure = arg('--ev', default=0.0)

# ------------------------------------------------------------------ MERC: Mercury capsule beside a 1.80 m man
if SHOT == 'MERC':
    cyc, LT = studio(centre=(0.6, 0, 1.5), key=700, rim=900, scale=0.8)
    area('CapKey', (-3.0, -4.0, 3.2), (0, 0, 1.6), 2.0, 380, (1.0, 0.95, 0.88))
    mc = import_glb('mercury.glb', 'Mercury')
    hide_forever([one(mc, 'pivot_escape_tower')]); hide_cutaway(mc)
    bpy.context.view_layer.update()
    lo, hi = bbox([mc]); print('MERC bbox', lo, hi)
    mc.location.z -= lo.z
    mc.rotation_euler = (0, 0, math.radians(200))            # window and "Friendship 7" toward the camera side
    STAND = [('LeftArm', (0.18, 0.02, -1.0)), ('LeftForeArm', (0.08, -0.12, -1.0)), ('RightArm', (-0.18, 0.02, -1.0)), ('RightForeArm', (-0.08, -0.12, -1.0)),
             ('LeftUpLeg', (0.03, 0.0, -1.0)), ('LeftLeg', (0.0, 0.03, -1.0)), ('RightUpLeg', (-0.03, 0.0, -1.0)), ('RightLeg', (0.0, 0.03, -1.0))]
    man, arm, body = figure('Man', 'silver', arms=STAND)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    me = body.evaluated_get(dg).to_mesh(); zs = [(body.matrix_world @ v.co).z for v in me.vertices]; body.evaluated_get(dg).to_mesh_clear()
    h = max(zs) - min(zs); k = 1.80 / h; print('MAN height', h, 'scale', k)
    man.scale = (k, k, k); man.location = (1.65, 0.0, -min(zs) * k); man.rotation_euler = (0, 0, math.radians(-25))
    def state(T, s): pass
    def layers(T): return [(1.0, 'A')]
    def camera(T):
        u = (T - T0) / (T1 - T0)
        c = Vector((0.7, 0, 1.55))
        set_cam(orbit(c, 8.6 - 0.7 * u, -112 + 26 * u, 6 + 2 * u), c, 38)
    sc.view_settings.exposure = arg('--ev', default=0.3)

# ------------------------------------------------------------------ CM1 / HATCH: Apollo CM on the pad at night, cut open
def night_pad():
    world_color((0.0016, 0.0022, 0.0042), 1.0)
    rng = random.Random(1967)                         # distant pad / complex lights far below and around (bokeh)
    em = principled('PadLamp', (0, 0, 0), 1.0, emit=(1.0, 0.78, 0.5), estr=60.0)
    em2 = principled('PadLampXe', (0, 0, 0), 1.0, emit=(0.8, 0.9, 1.0), estr=80.0)
    for k in range(60):
        a = rng.uniform(math.radians(120), math.radians(260)); r = rng.uniform(250, 1400); z = rng.uniform(-62, -40) if k % 4 else rng.uniform(-40, 10)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=rng.uniform(0.5, 1.4), location=(r * math.cos(a), r * math.sin(a), z))
        bpy.context.object.data.materials.append(em if k % 3 else em2)
    # xenon floodlights from the ground and the tower: cool, hard, from below
    spot('FloodA', (-40, -70, -45), (0, 0, 1.5), 1.2e6, (0.80, 0.88, 1.0), 6, 0.3, 1.0)
    spot('FloodB', (-70, 30, -50), (0, 0, 1.5), 0.5e6, (0.85, 0.9, 1.0), 6, 0.3, 1.0)
    area('TowerLamp', (-9, 6, 4), (0, 0, 1.4), 1.0, 500, (1.0, 0.85, 0.65))

def build_cm(kind):
    """kind 'I': out/glb/apollo1.glb (CM-012 on the Saturn IB, BPC/LES off), 'II': out/glb/apollo-csm.glb (Block II CSM).
    returns root, cut objects, hatch pivot (II)"""
    if kind == 'I':
        r = import_glb('apollo1.glb', 'CM012')
        hide_forever([one(r, 'pivot_stage_LES_and_BPC')] + find(r, 'pivot_hatch_BPC'))
        for o in tree(r):
            if o.name.startswith(('Command Pilot (', 'Senior Pilot (', 'Pilot (')): hide_forever([o])
        bpy.context.view_layer.update()
        cut = [one(r, 'cabin'), one(r, 'shell'), one(r, 'hatch')]
        outer = [o for o in tree(one(r, 'shell')) if o.name.startswith(('Aft heat shield', 'Crew-compartment heat shield', 'Forward heat shield'))]
        inner = [o for o in tree(one(r, 'cabin')) if o.name.startswith(('Pressure vessel wall', 'Aft bulkhead', 'Forward bulkhead'))]
        piv = None
    else:
        r = import_glb('apollo-csm.glb', 'CM2'); bpy.context.view_layer.update()
        cmr = one(r, 'Command module')
        piv = one(r, 'pivot_crew_hatch')
        cut = [o for o in cmr.children if o is not piv]
        outer = [o for o in tree(cmr) if o.name.startswith(('CM aft heat shield', 'CM crew compartment heat shield'))]
        inner = [o for o in tree(cmr) if o.name.startswith(('Cabin wall', 'Cabin aft bulkhead', 'Cabin forward bulkhead'))]
        hide_forever(find(r, 'pivot_docking_probe'))
    return r, cut, outer, inner, piv

if SHOT in ('CM1', 'HATCH'):
    night_pad()
    CUTN = Vector((-1.0, 0.0, 0.0)); CUTP = Vector((-0.14, 0, 0)); clip_group('cm', CUTP, CUTN)
    capm = cut_mat('CM section (ablator over steel honeycomb)', (0.20, 0.13, 0.075), 0.8, cells=90.0)
    capi = cut_mat('CM section (pressure vessel)', (0.42, 0.43, 0.44), 0.5, cells=60.0)
    rI, cutI, outI, inI, _ = build_cm('I')
    clip_objects(cutI, 'cm'); capI = section_cap('CapI', outI, inI, CUTP + Vector((0, 0, 1.25)), CUTN, (0, 0, 1), capm)
    glow = point('FireGlow', (0.35, -0.2, 0.75), 0.0, (1.0, 0.33, 0.06), 0.35)
    glow2 = point('FireGlow2', (0.6, 0.3, 1.1), 0.0, (1.0, 0.55, 0.18), 0.5)
    cabin_lamp = point('CabinLamp', (0.4, 0.0, 1.9), 8.0, (1.0, 0.93, 0.82), 0.3)
    setI = [rI, capI]; setII = []
    WIN = set()                                        # window panes of CM-012 glow from the cabin side (light only)
    for o in meshes(rI):
        if 'window' in o.name.lower() and o.name.startswith(('Inner hatch', 'Outer hatch', 'Side window', 'Forward')):
            for sl in o.material_slots:
                if sl.material: WIN.add(sl.material)
    if SHOT == 'HATCH':
        rII, cutII, outII, inII, piv = build_cm('II')
        clip_objects(cutII, 'cm')
        capII = section_cap('CapII', outII, inII, CUTP + Vector((0, 0, 1.25)), CUTN, (0, 0, 1), capm)
        bpy.context.view_layer.update()
        Rp = piv.matrix_world.inverted()
        clip_group('hatch', Rp @ CUTP, (Rp.to_3x3() @ CUTN).normalized())
        clip_objects([o for o in tree(piv) if o is not piv], 'hatch', ref=piv)
        piv.rotation_mode = 'QUATERNION'; Q0 = piv.rotation_quaternion.copy()
        setII = [rII, capII]
    def glow_level(T):
        if T < 479.3: return 0.0
        u = ramp(T, 479.3, 488.5); k = u ** 1.6
        if T > 493.0: k *= 1.0 - 0.45 * ramp(T, 493.0, 496.8)
        if T > 496.8: k *= 1.0 - ramp(T, 496.8, 497.9)
        fl = 1.0 + 0.12 * math.sin(T * 23.0) + 0.08 * math.sin(T * 37.0 + 1.3) + 0.05 * math.sin(T * 61.0 + 0.4)
        return k * fl
    def state(T, s):
        show(setI, s == 'I'); show(setII, s == 'II')
        g = glow_level(T) if s == 'I' else 0.0
        glow.data.energy = 260.0 * g; glow2.data.energy = 90.0 * g
        for m in WIN:
            b = bsdf(m)
            if b: b.inputs['Emission Color'].default_value = (1.0, 0.38, 0.08, 1); b.inputs['Emission Strength'].default_value = 6.0 * g
        cabin_lamp.data.energy = 45.0 if s == 'II' else 8.0 * (1 - min(1.0, g * 3))
        if s == 'II':
            a = math.radians(98.0) * ss((T - 499.7) / 3.0)        # one-piece hatch swings out in ~3 s ("vai giay")
            piv.rotation_quaternion = Q0 @ Quaternion((0, 0, 1), a)
    def layers(T):
        if SHOT == 'CM1': return [(1.0, 'I')]
        a, b = 497.5, 499.0
        if T < a: return [(1.0, 'I')]
        if T >= b: return [(1.0, 'II')]
        w = ss((T - a) / (b - a)); return [(1 - w, 'I'), (w, 'II')]
    C_CM = Vector((0.0, -0.35, 1.45))
    def camera(T):
        if SHOT == 'CM1':                              # slow push toward the hatch section, 477 -> 496.8
            u = ss((T - 477.0) / 19.8); d = 10.0 - 2.6 * u; az = -128 + 8 * u; el = 19 - 3 * u
            aim = C_CM + Vector((0, -0.25 * u, 0.0))
        else:                                          # holds the end framing of CM1, drifts a little as the hatch opens
            u = ss((T - 496.8) / 11.8); d = 7.4 - 0.5 * u; az = -120 - 5 * u; el = 16 + 1 * u
            aim = C_CM + Vector((0, -0.25 - 0.15 * u, 0.0))
        set_cam(orbit(aim, d, az, el), aim, 50)
    sc.view_settings.exposure = arg('--ev', default=0.0)

# ------------------------------------------------------------------ RACE / RACE2: light streaks on a running track
RED, AMBER = (1.0, 0.10, 0.06), (1.0, 0.55, 0.12)
def glow_mat(name, col, strength):
    """emissive ribbon/tube: bright at the head (uv.x = 0), fading to the tail (uv.x = 1); additive over transparent."""
    m, nt = node_mat(name); out = nt.nodes.new('ShaderNodeOutputMaterial')
    uv = nt.nodes.new('ShaderNodeUVMap'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(uv.outputs[0], sep.inputs[0])
    fade = M(nt, 'POWER', M(nt, 'MAXIMUM', 0.0, M(nt, 'SUBTRACT', 1.0, sep.outputs['X'])), 2.2)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*col, 1)
    k = nt.nodes.new('ShaderNodeValue'); k.outputs[0].default_value = strength
    nt.links.new(M(nt, 'MULTIPLY', fade, k.outputs[0]), em.inputs['Strength'])
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); ad = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(em.outputs[0], ad.inputs[0]); nt.links.new(tr.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], out.inputs['Surface'])
    m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    return m, k
def tube_mesh(me, pts, r0, r1, seg=12):
    """rebuild `me` as a tube through pts (head first); radius r0 at the head -> r1 at the tail; uv.x = 0 head .. 1 tail."""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); rings = []; n = len(pts)
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        a = t.orthogonal().normalized(); b = t.cross(a); r = r0 + (r1 - r0) * i / (n - 1)
        rings.append([bm.verts.new(p + (a * math.cos(2 * math.pi * k / seg) + b * math.sin(2 * math.pi * k / seg)) * r) for k in range(seg)])
    for i in range(n - 1):
        for k in range(seg):
            f = bm.faces.new((rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]))
            for lp, ii in zip(f.loops, (i, i, i + 1, i + 1)): lp[uvl].uv = (ii / (n - 1), 0.5)
    for p in bm.faces: p.smooth = True
    bm.to_mesh(me); bm.free()

if SHOT in ('RACE', 'RACE2'):
    LS, R0, LW, NL = 84.39, 36.5, 1.22, 8                  # IAAF track: straight, inner radius, lane width, lanes
    PER = 2 * LS + 2 * math.pi * R0
    def oval(sv, off):
        sv %= PER; Lr = R0 + off
        if sv < LS: return Vector((-LS / 2 + sv, -Lr, 0))
        sv -= LS
        if sv < math.pi * R0: a = sv / R0 - math.pi / 2; return Vector((LS / 2 + Lr * math.cos(a), Lr * math.sin(a), 0))
        sv -= math.pi * R0
        if sv < LS: return Vector((LS / 2 - sv, Lr, 0))
        sv -= LS; a = sv / R0 + math.pi / 2; return Vector((-LS / 2 + Lr * math.cos(a), Lr * math.sin(a), 0))
    # world: deep space with a real (dimmed) Milky Way panorama
    w, wn, bgn = world_color((0, 0, 0), 1.0)
    env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(ROOT, 'public', 'textures', '8k_stars_milky_way.webp'))
    mp = wn.nodes.new('ShaderNodeMapping'); tcw = wn.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value = (math.radians(18), math.radians(-30), math.radians(140))
    wn.links.new(tcw.outputs['Generated'], mp.inputs[0]); wn.links.new(mp.outputs[0], env.inputs[0]); wn.links.new(env.outputs[0], bgn.inputs[0])
    bgn.inputs[1].default_value = 0.35
    # track surface: black glass with glowing lane lines (uv: x = metres across from the inner edge, y = metres along)
    def track_mat(name, lanes, line_col=(0.55, 0.75, 1.0), line_k=2.2, start_v=None, lw=1.22):
        m, nt = node_mat(name); out = nt.nodes.new('ShaderNodeOutputMaterial')
        b = nt.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (0.006, 0.008, 0.014, 1); b.inputs['Roughness'].default_value = 0.16
        uv = nt.nodes.new('ShaderNodeUVMap'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(uv.outputs[0], sep.inputs[0])
        x = sep.outputs['X']; y = sep.outputs['Y']
        fr = M(nt, 'FLOORED_MODULO', M(nt, 'ADD', x, 0.03 * lw / 1.22), lw)
        line = M(nt, 'LESS_THAN', fr, 0.045 * lw / 1.22)
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.02; nt.links.new(uv.outputs[0], nz.inputs[0])
        lk = M(nt, 'MULTIPLY', line, M(nt, 'ADD', 0.6, nz.outputs['Fac']))
        if start_v is not None:
            st = M(nt, 'MULTIPLY', M(nt, 'GREATER_THAN', y, start_v), M(nt, 'LESS_THAN', y, start_v + 0.35))
            lk = M(nt, 'MAXIMUM', lk, M(nt, 'MULTIPLY', st, 2.5))
        b.inputs['Emission Color'].default_value = (*line_col, 1); rv = nt.nodes.new('ShaderNodeValue'); rv.name = 'Reveal'; rv.outputs[0].default_value = 1.0
        nt.links.new(M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', lk, line_k), rv.outputs[0]), b.inputs['Emission Strength'])
        # faint grid haze in the black surface so it reads as a floor, not a hole
        gz = nt.nodes.new('ShaderNodeTexNoise'); gz.inputs['Scale'].default_value = 0.6; gz.inputs['Detail'].default_value = 8; nt.links.new(uv.outputs[0], gz.inputs[0])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.04; nt.links.new(gz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
        nt.links.new(b.outputs[0], out.inputs['Surface']); return m
    def ribbon(name, P, mat, n_along, width, edge=0.0):
        """P(v, x) -> point; v in [0, n_along] metres, x in [0, width]"""
        bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); step = 1.0 if n_along < 2000 else 4.0
        vs = [k * step for k in range(int(n_along / step) + 1)]; xs = [-edge, width + edge]
        grid = [[bm.verts.new(P(v, x)) for x in xs] for v in vs]
        for i in range(len(vs) - 1):
            f = bm.faces.new((grid[i][0], grid[i][1], grid[i + 1][1], grid[i + 1][0]))
            for lp, (ii, jj) in zip(f.loops, ((i, 0), (i, 1), (i + 1, 1), (i + 1, 0))): lp[uvl].uv = (xs[jj], vs[ii])
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me)); o.data.materials.append(mat); return o
    ribbon('Oval', lambda v, x: oval(v, x), track_mat('OvalTrack', NL), PER, NL * LW, 0.4)
    # the Moon track: straight on from the end of the near straight, two lanes, rising at 24 deg to the Moon
    LW2 = 3.0; YC = -(R0 + 4.5 * LW); B = Vector((LS / 2 + R0 + 34.0, YC - LW2, 0.0)); EL = math.radians(24.0)
    D2 = Vector((math.cos(EL), 0, math.sin(EL))); FLAT = 26.0              # flat run-up with the start line, then the climb
    def mtrack(v, x):
        base = B + Vector((0, x, 0))
        if v <= FLAT: return base + Vector((v, 0, 0))
        k = v - FLAT; bend = 30.0
        if k < bend:                                                         # smooth bend into the climb
            a = EL * k / bend; R = bend / EL; return base + Vector((FLAT + R * math.sin(a), 0, R * (1 - math.cos(a))))
        R = bend / EL; p = base + Vector((FLAT + R * math.sin(EL), 0, R * (1 - math.cos(EL)))); return p + D2 * (k - bend)
    MLEN = 2900.0
    MTM = track_mat('MoonTrackMat', 2, (0.75, 0.85, 1.0), 3.5, start_v=8.0, lw=LW2); ribbon('MoonTrack', mtrack, MTM, MLEN, 2 * LW2, 0.8)
    # the Moon (2k map), lit from the right
    mtop = mtrack(MLEN, LW2); MOON = mtop + D2 * 700.0
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=620.0, location=MOON); moon = bpy.context.object
    for p_ in moon.data.polygons: p_.use_smooth = True
    mm = principled('Moon', (0.5, 0.5, 0.5), 0.95); nt = mm.node_tree
    ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = bpy.data.images.load(os.path.join(ROOT, 'public', 'textures', '2k_moon.webp')); nt.links.new(ti.outputs[0], bsdf(mm).inputs['Base Color'])
    moon.data.materials.append(mm); moon.rotation_euler = (0, 0, math.radians(200))
    sun = bpy.data.lights.new('Sun', 'SUN'); sun.energy = 3.0; sun.angle = math.radians(0.5); so = link(bpy.data.objects.new('Sun', sun))
    so.rotation_euler = Vector((0.55, 0.75, -0.3)).to_track_quat('-Z', 'Y').to_euler()
    sun.color = (1.0, 0.97, 0.92)
    # light streaks: tube + head + point light
    STREAK = {}
    for key, col in (('red', RED), ('amber', AMBER)):
        mt, k = glow_mat('Streak_' + key, col, 9.0)
        me = bpy.data.meshes.new('Trail_' + key); tr = link(bpy.data.objects.new('Trail_' + key, me)); tr.data.materials.append(mt)
        hm = principled('Head_' + key, (0, 0, 0), 1.0, emit=tuple(0.3 + 0.7 * c for c in col), estr=35.0)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.22); hd = bpy.context.object; hd.data.materials.append(hm)
        pl = point('Light_' + key, (0, 0, 0), 900.0, col, 0.3)
        STREAK[key] = (tr, hd, pl)
    WAIT = {}
    for key, col, lane in (('red', RED, 1), ('amber', AMBER, 0)):            # the two lights waiting on the Moon track's start line
        hm = principled('Wait_' + key, (0, 0, 0), 1.0, emit=tuple(0.3 + 0.7 * c for c in col), estr=35.0)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.5); hd = bpy.context.object; hd.data.materials.append(hm)
        p0 = mtrack(8.0 - 0.7, (lane + 0.5) * LW2) + Vector((0, 0, 0.55)); hd.location = p0
        pl = point('WaitL_' + key, p0 + Vector((0, 0, 0.3)), 600.0, col, 0.3)
        mt, kk = glow_mat('WaitTrail_' + key, col, 9.0); me = bpy.data.meshes.new('WaitTrail_' + key)
        trw = link(bpy.data.objects.new('WaitTrail_' + key, me)); trw.data.materials.append(mt)
        WAIT[key] = (hd, pl, p0, lane, trw)
    AMB_LANE, RED_LANE, V = 3, 2, 11.0
    def lane_pt(sv, lane, h=0.3): return oval(sv, (lane + 0.5) * LW) + Vector((0, 0, h))
    TS = T0
    def s_amber(T): return LS * 0.12 + V * (T - TS)
    GAP = 62.0
    def set_streak(key, sv, lane, length):
        tr, hd, pl = STREAK[key]
        pts = [lane_pt(sv - length * i / 40.0, lane) for i in range(41)]
        tube_mesh(tr.data, pts, 0.16, 0.03); hd.location = pts[0]; pl.location = pts[0] + Vector((0, 0, 0.4))
    LAUNCH = 555.3
    TT = (6.0, 9.4) if SHOT == 'RACE' else (547.6, 551.2)
    def reveal(T): return 0.04 + 0.96 * ramp(T, TT[0] + 0.3, TT[0] + 2.6)
    def state(T, s_):
        rv_ = reveal(T); MTM.node_tree.nodes['Reveal'].outputs[0].default_value = rv_
        set_streak('amber', s_amber(T), AMB_LANE, 16.0); set_streak('red', s_amber(T) + GAP, RED_LANE, 16.0)
        for key, (hd, pl, p0, lane, trw) in WAIT.items():
            pulse = 1.0 + 0.15 * math.sin(T * 3.1 + lane)
            bsdf(hd.data.materials[0]).inputs['Emission Strength'].default_value = 35.0 * pulse * rv_; pl.data.energy = 600.0 * pulse * rv_
            if SHOT == 'RACE2' and key == 'amber' and T > LAUNCH:
                t = T - LAUNCH; d = 0.5 * 160.0 * t * t
                hd.location = mtrack(8.0 - 0.7 + d, (lane + 0.5) * LW2) + Vector((0, 0, 0.55)); pl.location = hd.location + Vector((0, 0, 0.3))
                L = min(d, 6.0 + 30.0 * t)
                pts = [mtrack(8.0 - 0.7 + d - L * i / 40.0, (lane + 0.5) * LW2) + Vector((0, 0, 0.55)) for i in range(41)]
                tube_mesh(trw.data, pts, 0.4, 0.06); trw.hide_render = False
            else:
                trw.hide_render = True
    def layers(T): return [(1.0, 'A')]
    # camera: low chase behind the amber light along the near straight, then it slows, rises and tilts up the Moon track
    FIN_POS = Vector((16.0, -25.0, 7.0)); _dd = (B - FIN_POS); _az = math.atan2(_dd.y, _dd.x) + math.radians(6)
    FIN_AIM = FIN_POS + Vector((math.cos(_az), math.sin(_az), math.tan(math.radians(8.0)))) * 100.0
    def camera(T):
        sv = s_amber(min(T, TT[0] + 0.5 * (TT[1] - TT[0])))
        ch_pos = lane_pt(sv - 10.0, AMB_LANE + 2.2, 1.7); ch_aim = lane_pt(sv + 16.0, AMB_LANE, -2.6)
        u = ss((T - TT[0]) / (TT[1] - TT[0]))
        pos = ch_pos.lerp(FIN_POS, u)
        d0 = (ch_aim - ch_pos).normalized(); d1 = (FIN_AIM - FIN_POS).normalized()
        d = d0.slerp(d1, u) if hasattr(d0, 'slerp') else d0.lerp(d1, u).normalized()
        if SHOT == 'RACE2' and T > TT[1]:                                   # slow push toward the start line, follows the launch
            k = ss((T - TT[1]) / (LAUNCH - TT[1])); pos = FIN_POS + (B + Vector((8, LW2, 2.0)) - FIN_POS) * 0.25 * k
        set_cam(pos, pos + d * 50.0, 24.0 + 4.0 * u)
    sc.view_settings.exposure = arg('--ev', default=0.0)

# ------------------------------------------------------------------ PAD: R-7 at dusk with a Saturn V beside it, same scale
if SHOT == 'PAD':
    g = _ns
    for o in [g['v']] + list(g['v'].children_recursive) + [o for o in sc.objects if o.name.startswith(('V2Table', 'V2Leg'))]: hide_forever([o])
    SUN_EL, SUN_AZ = math.radians(0.6), math.radians(292.0)                   # late-summer sunset, WNW
    g['sky'].sun_elevation = SUN_EL; g['sky'].sun_rotation = SUN_AZ; g['sky'].sun_intensity = 0.55; g['sky'].aerosol_density = 3.0
    sd = Vector((math.sin(SUN_AZ) * math.cos(SUN_EL), math.cos(SUN_AZ) * math.cos(SUN_EL), math.sin(SUN_EL)))
    g['so'].rotation_euler = (-sd).to_track_quat('-Z', 'Y').to_euler(); g['sl'].energy = 2.2; g['sl'].color = (1.0, 0.55, 0.30); g['sl'].angle = math.radians(0.8)
    g['flo'].data.energy = 0.0
    # Saturn V on a concrete launch mount north-east of the R-7, both broadside to the camera
    import saturn_v
    VIEW = Vector((-math.cos(math.radians(18)), math.sin(math.radians(18)), 0))     # camera looks west-north-west
    SIDE = Vector((-VIEW.y, VIEW.x, 0)) * -1.0
    SV_AT = SIDE * 62.0
    sv = saturn_v.build(); sv.location = SV_AT + Vector((0, 0, 7.0)); sv.rotation_euler = (0, 0, math.atan2(-VIEW.y, -VIEW.x))
    bpy.ops.mesh.primitive_cube_add(size=1, location=SV_AT + Vector((0, 0, 3.0))); mnt = bpy.context.object; mnt.name = 'SVMount'
    mnt.scale = (24, 24, 6.0); bpy.ops.object.transform_apply(scale=True); mnt.data.materials.append(g['CONC'])
    bv = mnt.modifiers.new('bv', 'BEVEL'); bv.width = 0.25; bv.segments = 3
    hole = mnt.modifiers.new('hole', 'BOOLEAN')
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=7.5, depth=10, location=SV_AT + Vector((0, 0, 3.0))); hc = bpy.context.object; hc.hide_render = True; hc.hide_viewport = True
    hole.object = hc; hole.operation = 'DIFFERENCE'
    for k in range(4):                                                        # hold-down arms round the opening
        a = math.radians(45 + 90 * k); u = Vector((math.cos(a), math.sin(a), 0))
        o = __import__('common').cyl('HoldDown', SV_AT + u * 7.6 + Vector((0, 0, 6.0)), SV_AT + u * 5.3 + Vector((0, 0, 7.6)), 0.55, g['STEEL'], 16); link(o)
    # foreground steppe grass near the camera (the r7_pad scatter stops at 220 m)
    rng = random.Random(85)
    CAMP = lambda d: (SV_AT * 0.5) - VIEW * d
    for i in range(16000):
        d = 3.0 + 240.0 * rng.random() ** 1.6; lat = rng.uniform(-1, 1) * (6.0 + d * 0.62)
        p = CAMP(225.0) + VIEW * d + SIDE * lat
        cl, h0 = rng.choice(g['kinds']); h = rng.uniform(0.3, 0.75)
        e = bpy.data.objects.new('g2', None); e.instance_type = 'COLLECTION'; e.instance_collection = cl
        e.location = (p.x, p.y, 0); e.rotation_euler = (0, 0, rng.uniform(0, 6.28)); e.scale = (h / h0,) * 3; link(e)
    def state(T, s): pass
    def layers(T): return [(1.0, 'A')]
    def camera(T):
        u = ss((T - T0) / (T1 - T0)); mid = SV_AT * 0.5
        d = 222.0 - 40.0 * u
        pos = mid - VIEW * d + Vector((0, 0, 1.6)); aim = mid + Vector((0, 0, 44.0 - 4.0 * u))
        set_cam(pos, aim, 28.0)
    sc.view_settings.exposure = arg('--ev', default=-2.2)

# ------------------------------------------------------------------ END: Saturn V on LC-39A at sunset -> N1 at Baikonur
def nishita(name, el, az, intensity=0.6, aerosol=2.0, strength=1.0):
    w = bpy.data.worlds.new(name); w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    sky = wn.nodes.new('ShaderNodeTexSky'); types = [i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]
    sky.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in types else 'NISHITA'
    sky.sun_elevation = el; sky.sun_rotation = az; sky.sun_intensity = intensity; sky.aerosol_density = aerosol
    bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs[1].default_value = strength; out = wn.nodes.new('ShaderNodeOutputWorld')
    wn.links.new(sky.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], out.inputs[0]); return w

if SHOT == 'END':
    LAB = os.path.join(ROOT, 'videos', '_lab', 'saturn-launch'); sys.path.insert(0, LAB)
    import shutil
    TX = os.path.join(bpy.app.tempdir, 'cdkg03_ph'); os.makedirs(TX, exist_ok=True)
    DL = os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-01', 'assets', 'dl')
    for src, dst in (('concrete_floor_worn_001/Diffuse.jpg', 'concrete_floor_worn_001_diff.jpg'), ('concrete_floor_worn_001/Rough.jpg', 'concrete_floor_worn_001_rough.jpg'),
                     ('concrete_floor_worn_001/nor_gl.jpg', 'concrete_floor_worn_001_nor_gl.jpg')):
        if not os.path.exists(os.path.join(TX, dst)): shutil.copy(os.path.join(DL, src), os.path.join(TX, dst))
    for fn in os.listdir(os.path.join(LAB, 'tex', 'ph')):
        if not os.path.exists(os.path.join(TX, fn)): shutil.copy(os.path.join(LAB, 'tex', 'ph', fn), os.path.join(TX, fn))
    for k in ('aerial_grass_rock_rough.jpg',):
        if not os.path.exists(os.path.join(TX, k)): shutil.copy(os.path.join(TX, 'aerial_grass_rock_diff.jpg'), os.path.join(TX, k))
    import pad as padmod, veg as vegmod
    padmod.TEXDIR = TX
    # ---- set A: LC-39A, sun just down in the west-south-west, xenon floods on, camera east-south-east of the pad
    SUN_A = (math.radians(0.8), math.radians(248.0))
    WA = nishita('SunsetKSC', *SUN_A, intensity=0.5, aerosol=2.5)
    colA = bpy.data.collections.new('SetA'); sc.collection.children.link(colA)
    CAMAZ = 98.0                                                    # compass bearing pad -> camera
    def comp(az): return math.radians(90.0 - az)
    import saturn_v
    rk = saturn_v.build(colA); rk.rotation_euler = (0, 0, comp(CAMAZ))
    pad = padmod.build(colA, math.degrees(comp(CAMAZ - 90.0)))
    GZ = pad['ground_z']
    bpy.ops.mesh.primitive_plane_add(size=16000, location=(0, 0, GZ)); gp = bpy.context.object; gp.name = 'GroundA'
    for c in list(gp.users_collection): c.objects.unlink(gp)
    colA.objects.link(gp); gp.data.materials.append(padmod.pbr('Sod2', 'aerial_grass_rock', 22.0, tint=(0.7, 0.8, 0.55), macro=0.6))
    CAMD = 1150.0; cxy = (CAMD * math.cos(comp(CAMAZ)), CAMD * math.sin(comp(CAMAZ)))
    vc = vegmod.build(cxy, GZ, clear_r=330.0, density=0.6)
    for o in list(vc.objects): pass
    sdA = Vector((math.sin(SUN_A[1]) * math.cos(SUN_A[0]), math.cos(SUN_A[1]) * math.cos(SUN_A[0]), math.sin(SUN_A[0])))
    sunA = bpy.data.lights.new('SunA', 'SUN'); sunA.energy = 1.2; sunA.color = (1.0, 0.5, 0.25); sunA.angle = math.radians(0.6)
    soA = bpy.data.objects.new('SunA', sunA); colA.objects.link(soA); soA.rotation_euler = (-sdA).to_track_quat('-Z', 'Y').to_euler()
    camdir = Vector((math.cos(comp(CAMAZ)), math.sin(comp(CAMAZ)), 0))
    for k, (side, h) in enumerate(((-1, 0.0), (1, 0.0), (-0.4, 40.0))):    # xenon floods from the pad perimeter, camera side
        p = camdir * 260.0 + Vector((-camdir.y, camdir.x, 0)) * side * 180.0 + Vector((0, 0, GZ + 6 + h))
        l = spot(f'Xenon{k}', p, (0, 0, 55.0), 2.2e7, (0.82, 0.9, 1.0), 9, 0.4, 2.0); l.users_collection[0].objects.unlink(l); colA.objects.link(l)
    # ---- set B: N1 on its pad at Site 110 (dusk), dark against the afterglow; tall lightning masts round the pad
    SUN_B = (math.radians(-1.5), math.radians(282.0))
    WB = nishita('DuskBaikonur', *SUN_B, intensity=0.6, aerosol=1.6)
    colB = bpy.data.collections.new('SetB'); sc.collection.children.link(colB)
    OFFB = Vector((40000.0, 0, 0))
    n1 = import_glb('n1.glb', 'N1'); hide_cutaway(n1)
    for o in tree(n1):
        for c in list(o.users_collection): c.objects.unlink(o)
        colB.objects.link(o)
    n1.location = OFFB + Vector((0, 0, 9.0))
    bpy.ops.mesh.primitive_plane_add(size=16000, location=OFFB); gb = bpy.context.object; gb.name = 'GroundB'
    for c in list(gb.users_collection): c.objects.unlink(gb)
    colB.objects.link(gb); gb.data.materials.append(principled('SteppeDusk', (0.09, 0.075, 0.055), 0.95))
    import common as CM
    dark = principled('PadSteel', (0.05, 0.05, 0.05), 0.6, 0.5); conc = principled('PadConc', (0.25, 0.24, 0.22), 0.85)
    for o in (CM.cyl('N1Table', OFFB + Vector((0, 0, 0)), OFFB + Vector((0, 0, 9.0)), 12.0, conc, 64),):
        colB.objects.link(o)
    for k in range(4):                                                         # four ~145 m lightning masts on the pad corners
        a = math.radians(45 + 90 * k + 12); p = OFFB + Vector((math.cos(a), math.sin(a), 0)) * 110.0
        for j, (z0, z1, r) in enumerate(((0, 90, 1.6), (90, 130, 0.9), (130, 148, 0.35))):
            colB.objects.link(CM.cyl(f'Mast{k}_{j}', p + Vector((0, 0, z0)), p + Vector((0, 0, z1)), r, dark, 12, r * 0.8))
    sdB = Vector((math.sin(SUN_B[1]) * math.cos(SUN_B[0]), math.cos(SUN_B[1]) * math.cos(SUN_B[0]), max(0.02, math.sin(SUN_B[0]))))
    def state(T, s_):
        on = s_ == 'A'; colA.hide_render = not on; colB.hide_render = on; sc.world = WA if on else WB
    DIS = (578.5, 579.6)
    def layers(T):
        if T < DIS[0]: return [(1.0, 'A')]
        if T >= DIS[1]: return [(1.0, 'B')]
        w_ = ss((T - DIS[0]) / (DIS[1] - DIS[0])); return [(1 - w_, 'A'), (w_, 'B')]
    def cam_for(T, s_):
        if s_ == 'A':
            u = ss((T - T0) / (DIS[1] - T0)); d = CAMD - 120.0 * u
            set_cam(camdir * d + Vector((0, 0, GZ + 1.8)), Vector((0, 0, 46.0)), 118.0)
        else:
            u = ss((T - DIS[0]) / (T1 - DIS[0]))
            pos = OFFB - Vector((math.sin(SUN_B[1]), math.cos(SUN_B[1]), 0)) * (980.0 - 60.0 * u) + Vector((0, 0, 1.8))
            set_cam(pos, OFFB + Vector((0, 0, 50.0)), 118.0)
    _state = state
    def state(T, s_): _state(T, s_); cam_for(T, s_)
    def camera(T): pass
    sc.view_settings.exposure = arg('--ev', default=-1.5)

# ================================================================== render loop
def render_to(path):
    sc.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
def mix_png(parts, out):
    import numpy as np
    acc = None
    for w, p in parts:
        im = bpy.data.images.load(p); a = np.empty(im.size[0] * im.size[1] * im.channels, np.float32); im.pixels.foreach_get(a)
        a = a.reshape(-1, im.channels)[:, :3]; acc = a * w if acc is None else acc + a * w
        size = tuple(im.size); bpy.data.images.remove(im)
    img = bpy.data.images.new('mix', size[0], size[1], alpha=False)
    rgba = np.ones((acc.shape[0], 4), np.float32); rgba[:, :3] = np.clip(acc, 0, 1)
    img.pixels.foreach_set(rgba.ravel()); img.filepath_raw = out; img.file_format = 'PNG'; img.save(); bpy.data.images.remove(img)

import time
for f in FRAMES:
    if os.path.exists(f['out']): continue
    os.makedirs(os.path.dirname(os.path.abspath(f['out'])), exist_ok=True)
    T = f['T']; t_start = time.time()
    camera(T); parts = [(w, s) for w, s in layers(T) if w > 1e-4]
    if len(parts) == 1:
        state(T, parts[0][1]); render_to(f['out'])
    else:
        tmp = []
        for k, (w, s) in enumerate(parts):
            state(T, s); p = os.path.join(bpy.app.tempdir, f'cdkg03_{SHOT}_{k}.png'); render_to(p); tmp.append((w, p))
        mix_png(tmp, os.path.abspath(f['out']))
    print('WROTE', f['out'], 'T', round(T, 3), 'sec', round(time.time() - t_start, 1), flush=True)
