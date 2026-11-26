"""Export a lib3d craft to glTF for Antrosphere (public/models/<id>.glb), baking procedural paint into one texture atlas.

    blender -b -P lib3d/gpu.py -P lib3d/export_glb.py -- --craft v2 --kw scheme=olive --out public/models/v2.glb [--res 4096]

Steps: build -> apply modifiers -> join every mesh (material slots kept) -> one smart-UV atlas -> Cycles bake of the
diffuse colour of every material into it -> replace each material by Principled(base = atlas, constant metal/rough)
-> glTF binary, +Y up, metres, origin = the craft's own origin (base of the vehicle)."""
import bpy, sys, os, argparse, importlib
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'craft'))

a = argparse.ArgumentParser()
a.add_argument('--craft', required=True); a.add_argument('--kw', default=''); a.add_argument('--out', required=True)
a.add_argument('--res', type=int, default=4096); a.add_argument('--fn', default='build')
args = a.parse_args(sys.argv[sys.argv.index('--') + 1:])

def val(v):
    for t in (int, float):
        try: return t(v)
        except ValueError: pass
    return v
kw = {k: val(v) for k, v in (p.split('=', 1) for p in args.kw.split(',') if p)}

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
mod = importlib.import_module(args.craft)
root = getattr(mod, args.fn)(**kw)
bpy.context.view_layer.update()

meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in meshes:                                   # bake transforms + modifiers into the mesh data
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
for o in meshes:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active; ob.name = args.craft
bpy.data.objects.remove(root, do_unlink=True) if root.name in bpy.data.objects and root != ob else None

bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.004, scale_to_bounds=False)
bpy.ops.object.mode_set(mode='OBJECT')

img = bpy.data.images.new(args.craft + '_paint', args.res, args.res)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 16
sc.render.bake.use_pass_direct = False; sc.render.bake.use_pass_indirect = False; sc.render.bake.margin = 8
consts = {}
for m in ob.data.materials:
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    consts[m.name] = (b.inputs['Metallic'].default_value, b.inputs['Roughness'].default_value)
    for k in ('Metallic', 'Transmission Weight'):   # diffuse-colour bake is (1 - metallic) * base: bake it as a dielectric
        if k in b.inputs:
            for l in list(b.inputs[k].links): nt.links.remove(l)
            b.inputs[k].default_value = 0.0
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.nodes.active = t
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'})

for m in ob.data.materials:                         # flatten: atlas colour + constant PBR values
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type not in ('OUTPUT_MATERIAL',): nt.nodes.remove(n)
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
    nt.links.new(t.outputs['Color'], b.inputs['Base Color']); nt.links.new(b.outputs[0], out.inputs['Surface'])
    b.inputs['Metallic'].default_value, b.inputs['Roughness'].default_value = consts[m.name]

img.file_format = 'PNG'
os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(args.out), export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
v = sum(len(o.data.vertices) for o in [ob]); print(f'EXPORTED {args.out} verts={v} mats={len(ob.data.materials)}')
