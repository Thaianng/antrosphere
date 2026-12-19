"""Shared Blender helpers for the game's asset builds. Game frame: x east, y up, z south (metres) -> Blender (x, -z, y)."""
import bpy, bmesh, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); SRC = os.path.join(ROOT, 'game', 'out', 'src'); PUB = os.path.join(ROOT, 'game', 'public', 'models')
def B(x, y, z): return Vector((x, -z, y))
def clean():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for c in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves):
        for d in list(c): c.remove(d)
def sel(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
def img(path, size=1024, data=False):
    im = bpy.data.images.load(path, check_existing=True)
    if max(im.size) > size: im.scale(size, size)
    if data: im.colorspace_settings.name = 'Non-Color'
    return im
def mat(name, color=(1, 1, 1), rough=.6, metal=0, tex=None, size=1024, emit=None, double=False, nstr=1.0, alpha=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; p = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); m.use_backface_culling = not double
    p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if emit: p.inputs['Emission Color'].default_value = (*emit[:3], 1); p.inputs['Emission Strength'].default_value = emit[3]
    if tex:
        d = os.path.join(SRC, 'ph', tex) if not os.path.isdir(tex) else tex
        def n(f, data):
            i = t.nodes.new('ShaderNodeTexImage'); i.image = img(os.path.join(d, f), size, data); return i
        t.links.new(n('Diffuse.jpg', False).outputs[0], p.inputs['Base Color'])
        if os.path.exists(os.path.join(d, 'nor_gl.jpg')):
            nm = t.nodes.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = nstr; t.links.new(n('nor_gl.jpg', True).outputs[0], nm.inputs[1]); t.links.new(nm.outputs[0], p.inputs['Normal'])
        if os.path.exists(os.path.join(d, 'Rough.jpg')):
            s = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(n('Rough.jpg', True).outputs[0], s.inputs[0]); t.links.new(s.outputs[1], p.inputs['Roughness'])
    return m
def boxuv(me, tile=2.0):
    """Box-projected UVs, metres / tile."""
    uv = me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]
    for f in me.polygons:
        n = f.normal; a = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loop_indices:
            v = me.vertices[me.loops[l].vertex_index].co; uv.data[l].uv = ((v.y, v.z) if a == 0 else (v.x, v.z) if a == 1 else (v.x, v.y)) if tile == 1 else ((v.y / tile, v.z / tile) if a == 0 else (v.x / tile, v.z / tile) if a == 1 else (v.x / tile, v.y / tile))
class Node:
    """Collects geometry per material, becomes one object per material under an empty with the node's name."""
    def __init__(s, name): s.name = name; s.p = {}
    def _b(s, m): return s.p.setdefault(m, ([], [], []))
    def raw(s, m, vs, fs, smooth=False):
        V, F, S = s._b(m); o = len(V); V += [tuple(v) for v in vs]; F += [tuple(i + o for i in f) for f in fs]; S += [smooth] * len(fs)
    def box(s, m, c, d, yaw=0, bev=0):
        """centre (game frame), size (x, y, z), yaw about up"""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(d[0], d[2], d[1]), verts=bm.verts)
        if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=1, affect='EDGES')
        M = Matrix.Translation(B(*c)) @ Matrix.Rotation(yaw, 4, 'Z'); bm.verts.index_update(); s.raw(m, [M @ v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]); bm.free()
    def prof(s, m, a, b, pts, up=(0, 1, 0)):
        """extrude a closed 2D profile from a to b (game frame)"""
        A, E = B(*a), B(*b); d = (E - A).normalized(); u = B(*up); u = (u if abs(d.dot(u)) < .95 else Vector((1, 0, 0))); r = d.cross(u).normalized(); u = r.cross(d); n = len(pts)
        s.raw(m, [P + r * x + u * y for P in (A, E) for x, y in pts], [[i, n + i, n + (i + 1) % n, (i + 1) % n] for i in range(n)] + [list(range(n)), list(range(n, 2 * n))[::-1]])
    def H(s, m, a, b, w=.2, h=.2, t=.02, up=(0, 1, 0)): x, y = w / 2, h / 2; s.prof(m, a, b, [(-x, -y), (x, -y), (x, -y + t), (t / 2, -y + t), (t / 2, y - t), (x, y - t), (x, y), (-x, y), (-x, y - t), (-t / 2, y - t), (-t / 2, -y + t), (-x, -y + t)], up)
    def L(s, m, a, b, w=.09, t=.012, up=(0, 1, 0)): s.prof(m, a, b, [(0, 0), (w, 0), (w, t), (t, t), (t, w), (0, w)], up)
    def C(s, m, a, b, w=.16, h=.08, t=.012, up=(0, 1, 0)): x = w / 2; s.prof(m, a, b, [(-x, 0), (x, 0), (x, h), (x - t, h), (x - t, t), (-x + t, t), (-x + t, h), (-x, h)], up)
    def cyl(s, m, a, b, r, r2=None, n=12, cap=True, smooth=True):
        A, E = B(*a), B(*b); d = (E - A).normalized(); u = Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0)); p = d.cross(u).normalized(); q = d.cross(p); r2 = r if r2 is None else r2
        V = [P + (p * math.cos(i * 2 * math.pi / n) + q * math.sin(i * 2 * math.pi / n)) * R for P, R in ((A, r), (E, r2)) for i in range(n)]
        s.raw(m, V, [[i, i + n, n + (i + 1) % n, (i + 1) % n] for i in range(n)], smooth)
        if cap: s.raw(m, V, [list(range(n)), list(range(n, 2 * n))[::-1]])
    def pipe(s, m, pts, r, n=12, bend=3, seg=6, flange=None):
        """round pipe through points with real elbows"""
        P = [B(*p) for p in pts]; path = [P[0]]
        for i in range(1, len(P) - 1):
            a, c, e = P[i - 1], P[i], P[i + 1]; k = min(bend * r, (a - c).length * .45, (e - c).length * .45); x = c + (a - c).normalized() * k; y = c + (e - c).normalized() * k
            for j in range(seg + 1): t = j / seg; path.append(x * (1 - t) ** 2 + c * 2 * t * (1 - t) + y * t * t)
        path.append(P[-1]); u = None; V = []
        for i, c in enumerate(path):
            d = ((path[i + 1] if i + 1 < len(path) else c) - (path[i - 1] if i else c)).normalized()
            if u is None: u = (Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0)))
            u = (u - d * u.dot(d)).normalized(); w = d.cross(u); V += [c + (u * math.cos(k * 2 * math.pi / n) + w * math.sin(k * 2 * math.pi / n)) * r for k in range(n)]
        s.raw(m, V, [[i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k] for i in range(len(path) - 1) for k in range(n)], True)
        if flange:
            for a, b in zip(pts, pts[1:]):
                L = math.dist(a, b); q = max(1, int(L // flange))
                for j in range(1, q + 1):
                    t = (j - .5) / q; c = [a[i] + (b[i] - a[i]) * t for i in range(3)]; d = [(b[i] - a[i]) / L * r * .28 for i in range(3)]; s.cyl(m, [c[i] - d[i] for i in range(3)], [c[i] + d[i] for i in range(3)], r * 1.5, n=n, smooth=False)
    def lathe(s, m, c, prof, n=48, axis=(0, 1, 0), smooth=True):
        """revolve (radius, along) about axis through c"""
        o, d = B(*c), B(*axis).normalized(); u = Vector((1, 0, 0)) if abs(d.x) < .9 else Vector((0, 1, 0)); p = (u - d * u.dot(d)).normalized(); q = d.cross(p)
        V = [o + d * h + (p * math.cos(i * 2 * math.pi / n) + q * math.sin(i * 2 * math.pi / n)) * max(r, 1e-4) for r, h in prof for i in range(n)]
        s.raw(m, V, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(prof) - 1) for i in range(n)], smooth)
    def rail(s, m, pts, h=1.05, r=.02, post=1.0):
        """handrail with two bars, toe board and posts along a polyline"""
        for a, b in zip(pts, pts[1:]):
            for k in (h, h * .52): s.cyl(m, (a[0], a[1] + k, a[2]), (b[0], b[1] + k, b[2]), r, n=6, cap=False)
            n = max(1, round(math.dist(a, b) / post))
            for i in range(n + 1): t = i / n; x, y, z = (a[j] + (b[j] - a[j]) * t for j in range(3)); s.cyl(m, (x, y, z), (x, y + h, z), r * 1.1, n=6, cap=False)
    def build(s, tiles={}, at=(0, 0, 0)):
        e = bpy.data.objects.new(s.name, None); bpy.context.collection.objects.link(e); out = []
        for m, (V, F, S) in s.p.items():
            me = bpy.data.meshes.new(s.name + '_' + m.name); me.from_pydata(V, [], F); me.validate(); me.polygons.foreach_set('use_smooth', S[:len(me.polygons)]); me.materials.append(m); boxuv(me, tiles.get(m.name, 2.0))
            o = bpy.data.objects.new(me.name, me); bpy.context.collection.objects.link(o); o.parent = e; out.append(o)
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if not any(S) else None; bm.to_mesh(me); bm.free()
        e.location = B(*at); s.e = e; s.o = out; return e
def ao(obs, dist=2.5, samples=48, floor=True, extra=()):
    """bake ambient occlusion into vertex colours (hides everything else)"""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = dist; keep = set(obs) | set(extra); hid = [o for o in bpy.data.objects if o.type == 'MESH' and o not in keep and not o.hide_render]
    for o in hid: o.hide_render = True
    f = None
    if floor: bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -.01)); f = bpy.context.object
    for o in obs:
        me = o.data
        if not me.color_attributes: me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
    sel(obs); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    if f: bpy.data.objects.remove(f)
    for o in obs:   # vertex colours cannot describe a soft corner on a large face: ease those towards white, and never go black
        me = o.data; c = me.color_attributes[0].data
        for p in me.polygons:
            L = max((me.vertices[me.loops[a].vertex_index].co - me.vertices[me.loops[b].vertex_index].co).length for a, b in zip(p.loop_indices, list(p.loop_indices)[1:] + [p.loop_indices[0]])); lo = min(.92, .3 + L * .25)
            for i in p.loop_indices: v = lo + (1 - lo) * c[i].color[0]; c[i].color = (v, v, v, 1)
    for o in hid: o.hide_render = False
def export(path, obs=None, q=85):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if obs: sel(obs)
    kw = dict(filepath=path, export_format='GLB', use_selection=bool(obs), export_image_format='WEBP', export_image_quality=q, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_yup=True, export_apply=True, export_animations=False)
    have = {p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties}
    if 'export_vertex_color' in have: kw['export_vertex_color'] = 'ACTIVE'
    bpy.ops.export_scene.gltf(**{k: v for k, v in kw.items() if k in have}); print('EXPORT', os.path.basename(path), round(os.path.getsize(path) / 1e6, 2), 'MB', sum(len(o.data.loop_triangles) or len(o.data.polygons) for o in (obs or bpy.data.objects) if o.type == 'MESH'), 'faces', flush=True)
