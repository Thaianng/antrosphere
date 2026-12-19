"""Coastal scrub and stones from Poly Haven scans (CC0), thinned for real time -> game/public/models/veg.glb.
Leaves are kept at random and enlarged by the same total area, so a bush keeps its density from a distance."""
import os, sys, glob; sys.path.insert(0, os.path.dirname(__file__))
from bl import *
clean(); out = []
def find(i): return (glob.glob(os.path.join(SRC, 'ph', i, i + '.gltf')) + glob.glob(os.path.join(ROOT, 'videos', '**', i, i + '.gltf'), recursive=True))[0]
def load(i):
    b = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=find(i)); return {o.name.split('.')[0]: o for o in bpy.data.objects if o not in b and o.type == 'MESH'}
def islands(nv, F):
    import numpy as np
    lab = np.arange(nv)
    while True:
        m = np.minimum.reduce([lab[F[:, k]] for k in range(F.shape[1])]); n = lab.copy()
        for k in range(F.shape[1]): np.minimum.at(n, F[:, k], m)
        n = n[n]
        if (n == lab).all(): return lab
        lab = n
def thin(o, keep, name, wood=1500, seed=1, grow=1.0):
    """leaf-like islands: keep a share, enlarge; bark: decimate"""
    me = o.data; me.calc_loop_triangles(); R = np.random.default_rng(seed); mats = [m.name if m else '' for m in me.materials]; parts = []
    nt = len(me.loop_triangles); T = np.empty(nt * 3, int); me.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3); Lp = np.empty(nt * 3, int); me.loop_triangles.foreach_get('loops', Lp); Lp = Lp.reshape(-1, 3); Mi = np.empty(nt, int); me.loop_triangles.foreach_get('material_index', Mi)
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); uv = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); _, inv = np.unique(np.round(co, 5), axis=0, return_inverse=True); inv = inv.ravel()
    solid = [len(mats) > 1 and not any(w in m for w in ('leaves', 'twigs')) for m in mats]
    for mi in range(len(mats)):
        s = Mi == mi
        if not s.any(): continue
        t, lp = T[s], Lp[s]
        if solid[mi]: V, F, U = co[t].reshape(-1, 3), np.arange(len(t) * 3).reshape(-1, 3), uv[lp].reshape(-1, 2)
        else:
            lab = islands(inv.max() + 1, inv[t])[inv[t][:, 0]]; ids, ix = np.unique(lab, return_inverse=True); pick = R.random(len(ids)) < keep; k = pick[ix]; t, lp, ix = t[k], lp[k], ix[k]; V = co[t]; cen = np.zeros((len(ids), 3)); cnt = np.zeros(len(ids)); np.add.at(cen, ix, V.mean(1)); np.add.at(cnt, ix, 1); cen /= np.maximum(cnt, 1)[:, None]; c = cen[ix][:, None]; V = (c + (V - c) * min(3.2, keep ** -.5) * grow).reshape(-1, 3); F = np.arange(len(t) * 3).reshape(-1, 3); U = uv[lp].reshape(-1, 2)
        n = bpy.data.meshes.new(name); n.from_pydata(V.tolist(), [], F.tolist()); n.materials.append(me.materials[mi]); n.uv_layers.new(name='UVMap').data.foreach_set('uv', U.ravel()); q = bpy.data.objects.new(name, n); bpy.context.collection.objects.link(q); bm = bmesh.new(); bm.from_mesh(n); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(n); bm.free()
        for p in n.polygons: p.use_smooth = True
        tr = len(n.polygons); lim = wood if solid[mi] else 10 ** 9
        if tr > lim: m = q.modifiers.new('d', 'DECIMATE'); m.ratio = lim / tr; sel([q]); bpy.ops.object.modifier_apply(modifier='d')
        parts.append(q)
    sel(parts); bpy.ops.object.join(); q = bpy.context.object; q.name = q.data.name = name; print('VEG', name, len(me.loop_triangles), '->', len(q.data.polygons), [round(v, 2) for v in q.dimensions], flush=True); out.append(q); return q
def shrink(ob, size):
    for i in bpy.data.images:
        if max(i.size) > size: i.scale(size, size)
s2 = load('shrub_02')
for k, n in zip('abcd', ('bush_a', 'bush_b', 'bush_c', 'bush_d')): thin(s2['shrub_02_' + k], .45, n, 1500, 3)
sl = load('searsia_lucida')
for k, n, p in (('a', 'bush_e', .05), ('c', 'bush_f', .07), ('e', 'bush_g', .18)): thin(sl[f'searsia_lucida_{k}_LOD0'], p, n, 1400, 5)
sb = load('searsia_burchellii'); thin(sb['searsia_burchellii_large_LOD0'], .035, 'bush_h', 2200, 7); thin(sb['searsia_burchellii_medium_LOD0'], .05, 'bush_i', 1800, 8)
# grass: a 1.6 m patch made of scanned tufts
gr = load('grass_medium_02'); R = random.Random(4); ks = sorted(gr)
for nm, cnt in (('grass_a', 26), ('grass_b', 20)):
    ps = []
    for i in range(cnt):
        o = gr[R.choice(ks)].copy(); o.data = o.data.copy(); bpy.context.collection.objects.link(o); a, r = R.random() * 6.28, R.random() ** .6 * .95; s = 1.0 + R.random() * .9; o.matrix_world = Matrix.Translation((math.cos(a) * r, math.sin(a) * r, 0)) @ Matrix.Rotation(R.random() * 6.28, 4, 'Z') @ Matrix.Scale(s, 4); sel([o]); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); ps.append(o)
    sel(ps); bpy.ops.object.join(); t = bpy.context.object; thin(t, .16, nm, 900, 9, 1.15); bpy.data.objects.remove(t)
for i, n, k, t in (('namaqualand_boulder_04', 'rock_a', 'boulder_04', 2500), ('namaqualand_stones_01', 'rock_b', 'namaqualand_stones_01_a', 900), ('namaqualand_stones_01', 'rock_c', 'namaqualand_stones_01_c', 900)):
    o = load(i)[k]; b = [o.matrix_world @ Vector(v) for v in o.bound_box]; c = sum(b, Vector()) / 8; o.data = o.data.copy(); o.data.transform(Matrix.Translation((-c.x, -c.y, -min(v.z for v in b))) @ o.matrix_world); o.matrix_world = Matrix(); o.name = o.data.name = n; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, t / len(o.data.polygons)); sel([o]); bpy.ops.object.modifier_apply(modifier='d'); out.append(o); print('VEG', n, len(o.data.polygons), [round(v, 2) for v in o.dimensions], flush=True)
tr = load('island_tree_01'); thin(tr['island_tree_01_LOD0'], .022, 'tree_a', 6000, 11)
shrink(None, 1024)
for m in bpy.data.materials:
    for n in (m.node_tree.nodes if m.use_nodes else []):
        if n.type == 'BSDF_PRINCIPLED' and n.inputs['Alpha'].is_linked:
            m.surface_render_method = 'DITHERED'
export(os.path.join(PUB, 'veg.glb'), out, 80)
