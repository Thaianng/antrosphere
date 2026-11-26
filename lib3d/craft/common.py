"""Shared mesh/material helpers for lib3d crafts (metres, z up, parts parented to a root Empty at the origin)."""
import bpy, bmesh, math
from mathutils import Vector

def lathe(name, prof, segs=128, centre=None, axis_dir=None):
    """prof: [(r, z), ...] bottom->top. centre(z) -> (x, y) lets the ring centres drift (skewed bodies such as R-7 strap-ons)."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    for r, z in prof:
        cx, cy = centre(z) if centre else (0.0, 0.0)
        rings.append([bm.verts.new((cx + r * math.cos(2 * math.pi * i / segs), cy + r * math.sin(2 * math.pi * i / segs), z)) for i in range(segs)])
    for k in range(len(rings) - 1):
        for i in range(segs):
            j = (i + 1) % segs; bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me)
    for p in me.polygons: p.use_smooth = True
    return ob

def mat(name, col, rough=0.5, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m

def weather(m, scale=2.0, amount=0.25, dark=(0.3, 0.3, 0.28), soot_z=None, soot=(0.04, 0.035, 0.03)):
    """Add low-frequency grime (and optional soot rising from z=0 up to soot_z) on top of a mat()."""
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); L = nt.links
    base = tuple(b.inputs['Base Color'].default_value)
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 8
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs['A'].default_value = base; mx.inputs['B'].default_value = (*dark, 1)
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.45; mr.inputs['To Max'].default_value = amount
    L.new(nz.outputs['Fac'], mr.inputs['Value']); L.new(mr.outputs[0], mx.inputs['Factor']); out = mx.outputs['Result']
    if soot_z:
        sep = nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
        sr = nt.nodes.new('ShaderNodeMapRange'); sr.inputs['From Min'].default_value = soot_z; sr.inputs['From Max'].default_value = 0.0
        L.new(sep.outputs['Z'], sr.inputs['Value'])
        mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(sr.outputs[0], mu.inputs[0]); L.new(nz.outputs['Fac'], mu.inputs[1])
        m2 = nt.nodes.new('ShaderNodeMix'); m2.data_type = 'RGBA'; L.new(out, m2.inputs['A']); m2.inputs['B'].default_value = (*soot, 1)
        L.new(mu.outputs[0], m2.inputs['Factor']); out = m2.outputs['Result']
    L.new(out, b.inputs['Base Color'])
    return m

def cyl(name, a, b, r, material, verts=24, r2=None):
    """Cylinder (or cone frustum when r2 is given) from point a to point b."""
    a, b = Vector(a), Vector(b); d = b - a
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(a + b) / 2)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=d.length, location=(a + b) / 2)
    o = bpy.context.active_object; o.name = name
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(material)
    for c in list(o.users_collection): c.objects.unlink(o)
    return o

def nozzle(name, exit_z, r_exit, length, material, r_throat=None, segs=48):
    """Bell nozzle hanging down: exit at exit_z, throat above it. Returns an object at the origin (move/parent it)."""
    rt = r_throat or r_exit * 0.42
    prof = []
    for k in range(13):
        u = k / 12; z = exit_z + length * u
        prof.append((rt + (r_exit - rt) * (1 - u) ** 1.6, z))
    o = lathe(name, prof, segs); o.data.materials.append(material)
    sol = o.modifiers.new('Wall', 'SOLIDIFY'); sol.thickness = max(0.006, r_exit * 0.03)
    return o
