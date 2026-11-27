"""Sputnik 1 (PS-1), 4 Oct 1957 — procedural Blender model from lib3d/craft/REFERENCES.md section 1.
Local frame (metres): sphere centre at origin, +X = front pole (antenna hemisphere, flight direction), antennas swept
aft at 35 deg from the axis. Pair 1 (2.4 m) in the XY plane, pair 2 (2.9 m) in the XZ plane.
    import sputnik1; root = sputnik1.build()          # Empty parenting everything; root.scale for illustration only
    sputnik1.fold(0.0..1.0)                           # antennas: 0 = deployed 35 deg aft, 1 = stowed (folded forward, as under the fairing)
Estimated parts [E]: root polar angle, hinge blocks, rod diameters, plug positions, rear boss."""
import bpy, math
from mathutils import Vector, Matrix

R_S = 0.29                       # sphere radius (0.580 m diameter)
SWEEP = math.radians(35.0)       # antenna angle from the axis, swept aft
ROOT_POLAR = math.radians(52.0)  # [E] root position from the front pole
PAIRS = [(2.4, 0.0), (2.4, 180.0), (2.9, 90.0), (2.9, 270.0)]   # (length, azimuth deg about +X)
STOW = math.radians(8.0)         # [E] stowed: folded forward, 8 deg off the axis (spring-deployed after separation, RSW)
HINGES = []                      # (empty at the hinge, rotation axis, fold angle) per antenna, filled by build()

def _mat(name, col, rough, metal=1.0, aniso=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if aniso and 'Anisotropic' in b.inputs: b.inputs['Anisotropic'].default_value = aniso
    return m

def _polish(m):
    """Mirror polish with faint waviness + haze: low-frequency normal bump and a roughness breakup."""
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.0; nz.inputs['Detail'].default_value = 3
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.04; bp.inputs['Distance'].default_value = 0.02
    nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    hz = nt.nodes.new('ShaderNodeTexNoise'); hz.inputs['Scale'].default_value = 25.0; hz.inputs['Detail'].default_value = 6
    nt.links.new(tc.outputs['Object'], hz.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 0.03; mr.inputs['To Max'].default_value = 0.12
    nt.links.new(hz.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs[0], b.inputs['Roughness'])

def _cyl(name, a, b, r, mat, col, parent, verts=24):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.active_object; o.name = name
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(mat); _relink(o, col, parent); return o

def _relink(o, col, parent):
    for c in list(o.users_collection): c.objects.unlink(o)
    col.objects.link(o); o.parent = parent          # root sits at the origin with identity transform at build time

def build(col=None, name='Sputnik1'):
    col = col or bpy.context.scene.collection
    root = bpy.data.objects.new(name, None); col.objects.link(root)
    shell = _mat('SP_Shell', (0.80, 0.81, 0.82), 0.05); _polish(shell)
    steel = _mat('SP_Rod', (0.72, 0.72, 0.74), 0.16)
    dark = _mat('SP_Fitting', (0.08, 0.08, 0.09), 0.35, 0.6)
    # sphere
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=R_S)
    s = bpy.context.active_object; s.name = name + '_Shell'; s.rotation_euler = (0, math.pi / 2, 0)   # poles on X
    for p in s.data.polygons: p.use_smooth = True
    s.data.materials.append(shell); _relink(s, col, root)
    # equatorial joint lip + 36 bolt heads (plane x = 0)
    bpy.ops.mesh.primitive_torus_add(major_radius=R_S + 0.001, minor_radius=0.0035, major_segments=192, minor_segments=12)
    t = bpy.context.active_object; t.name = name + '_Joint'; t.rotation_euler = (0, math.pi / 2, 0)
    for p in t.data.polygons: p.use_smooth = True
    t.data.materials.append(shell); _relink(t, col, root)
    for k in range(36):
        a = 2 * math.pi * k / 36; n = Vector((0, math.cos(a), math.sin(a)))
        _cyl(f'{name}_Bolt{k}', n * (R_S + 0.002) + Vector((0.004, 0, 0)), n * (R_S + 0.002) + Vector((0.0075, 0, 0)), 0.0032, shell, col, root, 10)
    # front-hemisphere shield gore seams (4 meridians, very faint lips)
    for k in range(4):
        a = math.radians(45 + 90 * k)
        bpy.ops.mesh.primitive_torus_add(major_radius=R_S + 0.0004, minor_radius=0.0009, major_segments=192, minor_segments=6)
        g = bpy.context.active_object; g.name = f'{name}_Gore{k}'
        g.rotation_mode = 'QUATERNION'; g.rotation_quaternion = Vector((0, math.cos(a), math.sin(a))).to_track_quat('Z', 'Y')
        g.data.materials.append(shell); _relink(g, col, root)
    # bosses: two flush plugs on the side + rear separation boss
    for nrm, rr in ((Vector((0.25, 0.8, -0.55)).normalized(), 0.018), (Vector((-0.1, 0.55, -0.83)).normalized(), 0.014), (Vector((-1, 0, 0)), 0.03)):
        _cyl(f'{name}_Plug', nrm * (R_S - 0.002), nrm * (R_S + 0.004), rr, shell, col, root, 32)
        _cyl(f'{name}_PlugC', nrm * (R_S + 0.004), nrm * (R_S + 0.0055), rr * 0.45, dark, col, root, 16)
    # antennas: saddle + hinge block on the shell, base tube, then two telescoping sections
    HINGES.clear()
    for L, az in PAIRS:
        a = math.radians(az); radial = Vector((0, math.cos(a), math.sin(a)))
        before = set(col.objects)
        root_p = (math.cos(ROOT_POLAR) * Vector((1, 0, 0)) + math.sin(ROOT_POLAR) * radial) * R_S
        d = (-math.cos(SWEEP) * Vector((1, 0, 0)) + math.sin(SWEEP) * radial).normalized()
        nrm = root_p.normalized()
        _cyl(f'{name}_Saddle', root_p - nrm * 0.004, root_p + nrm * 0.010, 0.016, dark, col, root, 24)
        h0 = root_p + nrm * 0.016 - d * 0.02
        _cyl(f'{name}_Hinge', h0, h0 + d * 0.14, 0.0085, steel, col, root, 20)
        p0 = h0 + d * 0.14
        _cyl(f'{name}_Clevis', h0 + d * 0.01, h0 + d * 0.05, 0.011, dark, col, root, 16)
        _cyl(f'{name}_Tube', p0, p0 + d * 0.6, 0.0055, steel, col, root, 16)
        _cyl(f'{name}_Rod1', p0 + d * 0.6, p0 + d * 1.5, 0.0042, steel, col, root, 12)
        _cyl(f'{name}_Rod2', p0 + d * 1.5, root_p + d * L, 0.0032, steel, col, root, 12)
        _cyl(f'{name}_Sleeve', p0 + d * 0.57, p0 + d * 0.63, 0.0068, steel, col, root, 16)
        _cyl(f'{name}_Sleeve2', p0 + d * 1.47, p0 + d * 1.53, 0.0052, steel, col, root, 16)
        hv = bpy.data.objects.new(f'{name}_HingeAxis', None); col.objects.link(hv); hv.parent = root; hv.location = h0; hv.rotation_mode = 'QUATERNION'
        for o in set(col.objects) - before:
            if o is hv or o.name.split('.')[0] in (f'{name}_Saddle', f'{name}_Clevis'): continue      # stay on the shell
            o.parent = hv; o.location -= h0
        stow = (math.cos(STOW) * Vector((1, 0, 0)) + math.sin(STOW) * radial).normalized()
        ax = d.cross(stow).normalized(); HINGES.append((hv, ax, d.angle(stow)))
    return root

def fold(k):
    """k = 0 deployed (35 deg aft) .. 1 stowed forward; rotates each antenna about its hinge."""
    from mathutils import Quaternion
    for hv, ax, ang in HINGES: hv.rotation_quaternion = Quaternion(ax, ang * k)
