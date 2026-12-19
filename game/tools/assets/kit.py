"""Engines, fins and small props from the channel's own craft models and Poly Haven scans -> game/public/models/kit.glb.
Each engine: nozzle exit plane at y = 0, thrust axis +y, exit radius 1 (userData h = height)."""
import os, sys; sys.path.insert(0, os.path.dirname(__file__))
from bl import *
import glob
clean(); K = os.path.join(SRC, 'kit'); out = []
def load(f):
    b = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); new = [o for o in bpy.data.objects if o not in b]; ms = [o for o in new if o.type == 'MESH']
    for o in ms: w = o.matrix_world.copy(); o.parent = None; o.matrix_world = w
    for o in new:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    for o in ms: o.data = o.data.copy()
    sel(ms); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return ms
def join(ms, name):
    sel(ms); bpy.ops.object.join(); o = bpy.context.object; o.name = o.data.name = name; bpy.ops.object.material_slot_remove_unused(); return o
def deci(o, n):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(o.data); bm.free(); t = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if t > n:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = n / t; sel([o]); bpy.ops.object.modifier_apply(modifier='d')
def engine(name, tris, nozzle, size=1024):
    ms = load(os.path.join(K, name + '.glb')); nz = [o for o in ms if re.search(nozzle, o.name + ' ' + (o.active_material.name if o.active_material else ''), re.I)]
    P = np.array([o.matrix_world @ v.co for o in nz for v in o.data.vertices]); c = P.mean(0); w, v = np.linalg.eigh(np.cov((P - c).T)); ax = v[:, np.argmax([abs(w[i] - np.delete(w, i).mean()) / w.max() for i in range(3)])]
    h = (P - c) @ ax; r = np.linalg.norm((P - c) - np.outer(h, ax), axis=1); lo, hi = h < h.min() + .1 * np.ptp(h), h > h.max() - .1 * np.ptp(h)
    if r[hi].mean() > r[lo].mean(): ax = -ax; h = -h; lo = hi
    ctr = (P[lo].min(0) + P[lo].max(0)) / 2; R = r[lo].max(); M = Vector(ax).rotation_difference(Vector((0, 0, 1))).to_matrix().to_4x4() @ Matrix.Translation(-Vector(ctr)); o = join(ms, 'eng_' + name); o.data.transform(M); z0 = min(v.co.z for v in o.data.vertices) if name != 'ssme' else ((np.array([M @ Vector(p) for p in P]))[:, 2].min())
    o.data.transform(Matrix.Scale(1 / R, 4) @ Matrix.Translation((0, 0, -z0))); deci(o, tris)
    for i in bpy.data.images:
        if max(i.size) > size: i.scale(min(size, i.size[0]), min(size, i.size[1]))
    z = [v.co.z for v in o.data.vertices]; print('ENG', name, 'R', round(R, 3), 'h', round(max(z), 2), 'zmin', round(min(z), 2), 'tris', sum(len(p.vertices) - 2 for p in o.data.polygons), 'mats', len(o.data.materials), flush=True); out.append(o)
import re
for a in (('a7', 12000, 'A-7 nozzle'), ('nk33', 26000, 'Thrust chamber and nozzle'), ('mvac', 4000, 'niobium|nozzle'), ('agena', 9000, 'Nozzle extension'), ('ssme', 16000, r'nozzle \((outer|inner)'), ('j2', 14000, 'bell|nozzle')):
    try: engine(*a)
    except Exception as e: print('ENG FAIL', a[0], repr(e)[:300], flush=True)
# Redstone fin: radial direction +x, root on x = 0, unit body radius
ms = load(os.path.join(K, 'redfin.glb')); C = [(o, sum((o.matrix_world @ Vector(b) for b in o.bound_box), Vector()) / 8) for o in ms]; A = [math.atan2(c.y, c.x) for _, c in C]; a0 = A[0]; g = [o for (o, _), a in zip(C, A) if abs(math.remainder(a - a0, 2 * math.pi)) < .6]
for o, _ in C:
    if o not in g: bpy.data.objects.remove(o)
for o in g: o.data.transform(Matrix.Rotation(-a0, 4, 'Z'))
o = join(g, 'fin_red'); o.data.transform(Matrix.Scale(1 / .889, 4)); z = [v.co for v in o.data.vertices]; print('FIN', [round(min(v[i] for v in z), 2) for i in range(3)], [round(max(v[i] for v in z), 2) for i in range(3)], flush=True); out.append(o)
export(os.path.join(PUB, 'kit.glb'), out)
