"""V-2 (A-4) — procedural Blender model from lib3d/craft/REFERENCES.md section 2 (German A-4 handbook stations).
Local frame (metres): z = height above the tail base ring (nozzle exit plane), nose tip at z = 14.036; fins at azimuth
0/90/180/270 deg ('+' layout). Paint: 'olive' (late 1944-45 operational), 'test' (1942-43 black/white quadrants that
flip at each section joint).
    import v2; root = v2.build(scheme='olive')
Estimated parts [E]: boat-tail curve, base radius, fin planform curve, rudders, jet vanes, hatch panels."""
import bpy, bmesh, math
from mathutils import Vector

L_TOT, R_B = 14.036, 0.8255
Z_TAIL, Z_MID, Z_INS = 4.396, 10.401, 12.026   # joints: tail/mid (nose dist 9.640), mid/instrument (3.420 -> z 10.616)
Z_OGIVE = L_TOT - 5.2                          # ogive base: the taper runs back into the tank section (teardown/v2-shared/FACTS.md 0)
JOINTS = [L_TOT - 9.640, L_TOT - 3.420, L_TOT - 2.010]   # 4.396, 10.616, 12.026
R_BASE = 0.559                                 # tail base ring, 3 ft 8 in (Perring Fig. 21)
FIN_ROOT, FIN_TIP_R = 3.935, 1.782
SEG = 160

def radius(z):
    if z <= Z_TAIL:                            # convex boat-tail
        x = z / Z_TAIL; return R_BASE + (R_B - R_BASE) * math.sin(x * math.pi / 2) ** 0.9
    if z <= Z_OGIVE: return R_B
    L = L_TOT - Z_OGIVE; x = L_TOT - z          # distance from the tip
    rho = (R_B ** 2 + L ** 2) / (2 * R_B)
    return max(0.0, math.sqrt(max(rho ** 2 - (L - x) ** 2, 0)) + R_B - rho)

def lathe(name, prof, segs=SEG):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    for r, z in prof:
        rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / segs), r * math.sin(2 * math.pi * i / segs), z)) for i in range(segs)])
    for k in range(len(rings) - 1):
        for i in range(segs):
            j = (i + 1) % segs; bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me)
    for p in me.polygons: p.use_smooth = True
    return ob

def _nodes_paint(m, scheme):
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); L = nt.links
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    def M(op, a, bb=None):
        n = nt.nodes.new('ShaderNodeMath'); n.operation = op
        for k, v in enumerate((a, bb)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[k].default_value = v
            else: L.new(v, n.inputs[k])
        return n.outputs[0]
    grime = nt.nodes.new('ShaderNodeTexNoise'); grime.inputs['Scale'].default_value = 2.5; grime.inputs['Detail'].default_value = 8
    L.new(tc.outputs['Object'], grime.inputs['Vector'])
    if scheme == 'test':
        q = M('FLOOR', M('DIVIDE', M('ADD', M('ARCTAN2', sep.outputs['Y'], sep.outputs['X']), math.pi + math.pi / 4), math.pi / 2))
        s = M('ADD', M('ADD', M('GREATER_THAN', sep.outputs['Z'], JOINTS[0]), M('GREATER_THAN', sep.outputs['Z'], JOINTS[1])), M('GREATER_THAN', sep.outputs['Z'], JOINTS[2]))
        k = M('MODULO', M('ADD', q, s), 2.0)
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; L.new(k, mix.inputs['Factor'])
        mix.inputs['A'].default_value = (0.78, 0.77, 0.72, 1); mix.inputs['B'].default_value = (0.025, 0.025, 0.025, 1)
        col = mix.outputs['Result']
    else:
        ramp = nt.nodes.new('ShaderNodeValToRGB'); L.new(grime.outputs['Fac'], ramp.inputs[0])
        ramp.color_ramp.elements[0].color = (0.13, 0.15, 0.085, 1); ramp.color_ramp.elements[1].color = (0.20, 0.22, 0.13, 1)
        col = ramp.outputs[0]
    # weathering: soot streaks low on the tail, dust everywhere
    dirt = nt.nodes.new('ShaderNodeMix'); dirt.data_type = 'RGBA'; dirt.inputs['B'].default_value = (0.05, 0.045, 0.04, 1)
    L.new(col, dirt.inputs['A'])
    soot = M('MULTIPLY', M('SUBTRACT', 1.0, M('MINIMUM', M('DIVIDE', sep.outputs['Z'], 2.2), 1.0)), 0.55)
    L.new(M('MULTIPLY', soot, grime.outputs['Fac']), dirt.inputs['Factor'])
    L.new(dirt.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.62
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.08; bump.inputs['Distance'].default_value = 0.004
    fine = nt.nodes.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 60; fine.inputs['Detail'].default_value = 6
    L.new(tc.outputs['Object'], fine.inputs['Vector']); L.new(fine.outputs['Fac'], bump.inputs['Height']); L.new(bump.outputs[0], b.inputs['Normal'])

def _mat(name, col, rough, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m

def _fin(name, az, mat):
    """Planform in (r, z): trailing edge square at z=0, outer edge parallel to the axis for 1.4 m, curved swept leading edge."""
    pts = [(radius(0.0) - 0.02, 0.0), (FIN_TIP_R, 0.0), (FIN_TIP_R, 1.40)]
    for k in range(1, 17):                     # leading edge: quarter-ellipse sweep back to the root
        u = k / 16; z = 1.40 + (FIN_ROOT - 1.40) * u
        r = FIN_TIP_R - (FIN_TIP_R - radius(FIN_ROOT)) * (1 - math.cos(u * math.pi / 2)) ** 0.7
        pts.append((max(r, radius(z) - 0.02), z))
    pts += [(radius(z) - 0.02, z) for z in [FIN_ROOT * (1 - k / 12) for k in range(1, 12)]]
    bm = bmesh.new(); vs = []
    for side in (-1, 1):
        for r, z in pts:
            th = 0.045 * (1 - 0.6 * (r - radius(z)) / (FIN_TIP_R - radius(0)))   # thinner towards the tip
            vs.append(bm.verts.new((r, side * th, z)))
    n = len(pts); bm.faces.new(vs[:n][::-1]); bm.faces.new(vs[n:])
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((vs[i], vs[j], vs[n + j], vs[n + i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); ob.rotation_euler = (0, 0, math.radians(az)); ob.data.materials.append(mat)
    return ob

def _box(name, size, loc, az, mat):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.active_object; o.name = name; o.scale = size
    a = math.radians(az); o.location = (loc[0] * math.cos(a) - loc[1] * math.sin(a), loc[0] * math.sin(a) + loc[1] * math.cos(a), loc[2])
    o.rotation_euler = (0, 0, a); o.data.materials.append(mat)
    for c in list(o.users_collection): c.objects.unlink(o)
    return o

def build(col=None, name='V2', scheme='olive'):
    col = col or bpy.context.scene.collection
    root = bpy.data.objects.new(name, None); col.objects.link(root)
    def add(o):
        col.objects.link(o); o.parent = root; return o
    paint = bpy.data.materials.new('V2_Paint_' + scheme); paint.use_nodes = True; _nodes_paint(paint, scheme)
    steel = _mat('V2_Steel', (0.22, 0.21, 0.20), 0.45, 0.8)
    graphite = _mat('V2_Graphite', (0.03, 0.03, 0.03), 0.7)
    seam = _mat('V2_Seam', (0.02, 0.02, 0.02), 0.6)
    zs = [k * 0.05 for k in range(int(Z_TAIL / 0.05) + 1)] + [Z_TAIL + k * 0.25 for k in range(1, int((Z_OGIVE - Z_TAIL) / 0.25))] + \
         [Z_OGIVE + (L_TOT - 0.06 - Z_OGIVE) * (1 - (1 - k / 60) ** 1.5) for k in range(61)]
    body = add(lathe(name + '_Body', [(radius(z), z) for z in zs]))
    body.data.materials.append(paint)
    tip = add(lathe(name + '_Fuze', [(radius(L_TOT - 0.06), L_TOT - 0.06), (0.035, L_TOT - 0.03), (0.02, L_TOT - 0.005), (0.0, L_TOT)], 48))
    tip.data.materials.append(steel)
    for z in JOINTS:                           # section joint rings
        r = radius(z); j = add(lathe(name + '_Joint', [(r + 0.0015, z - 0.012), (r + 0.006, z - 0.006), (r + 0.006, z + 0.006), (r + 0.0015, z + 0.012)]))
        j.data.materials.append(seam)
    ring = add(lathe(name + '_TailRing', [(R_BASE - 0.05, -0.02), (R_BASE + 0.012, -0.02), (R_BASE + 0.012, 0.06), (R_BASE - 0.002, 0.08)]))
    ring.data.materials.append(steel)
    noz = add(lathe(name + '_Nozzle', [(0.3675, 0.36), (0.33, 0.55), (0.26, 0.82), (0.201, 0.98)], 64)); noz.data.materials.append(steel)   # exit 0.735 recessed 0.36 in the ring
    for az in (0, 90, 180, 270):
        add(_fin(f'{name}_Fin{az}', az, paint))
        add(_box(f'{name}_Rudder{az}', (0.28, 0.05, 0.42), (FIN_TIP_R - 0.16, 0, 0.23), az, paint))   # air rudder 0.42 x 0.28 (Perring Fig. 21)
        add(_box(f'{name}_Vane{az}', (0.20, 0.05, 0.35), (0.27, 0, 0.17), az, graphite))             # graphite jet vane, inside the tail ring under the exit
    return root
