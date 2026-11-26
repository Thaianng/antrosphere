"""Vanguard TV-3 (6 Dec 1957) + its 16.3 cm test satellite — procedural Blender model from REFERENCES.md section 4,
paint bands traced from Vanguard_tv-3_launchpad.jpg (0.0179 m/px).
Local frame (metres): z = height above the first-stage base, tip at 21.95. No fins (gimballed engines).
    import vanguard; root = vanguard.build(); sat = vanguard.build_satellite()
Estimated parts [E]: transition skirt, fairing ogive, band heights, bar azimuths, engine bell, satellite antenna angles."""
import bpy, math
from mathutils import Vector
import common as C

H_TOT, R1, R2 = 21.95, 0.5715, 0.42
Z1, Z_TR, Z_NOSE = 11.9, 12.45, 20.0

def radius(z):
    if z <= Z1: return R1
    if z <= Z_TR: u = (z - Z1) / (Z_TR - Z1); return R1 + (R2 - R1) * (u * u * (3 - 2 * u))
    if z <= Z_NOSE: return R2
    L = H_TOT - Z_NOSE; x = H_TOT - z; rho = (R2 ** 2 + L ** 2) / (2 * R2)
    return max(0.0, math.sqrt(max(rho ** 2 - (L - x) ** 2, 0)) + R2 - rho)

def _paint(m):
    """White gloss; black bands/bars (1st stage), roll stripes (2nd stage); bare metal lower 1st stage."""
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); L = nt.links
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    def M(op, a, bb=None):
        n = nt.nodes.new('ShaderNodeMath'); n.operation = op
        for k, v in enumerate((a, bb)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[k].default_value = v
            else: L.new(v, n.inputs[k])
        return n.outputs[0]
    z = sep.outputs['Z']; az = M('ARCTAN2', sep.outputs['Y'], sep.outputs['X'])
    def band(z0, z1): return M('MULTIPLY', M('GREATER_THAN', z, z0), M('LESS_THAN', z, z1))
    def bars(phase, half_width, n=4):      # n bars, angular half-width in radians
        s = M('ABSOLUTE', M('SINE', M('MULTIPLY', M('SUBTRACT', az, phase), n / 2.0)))
        return M('LESS_THAN', s, math.sin(half_width * n / 2.0))
    black = M('MAXIMUM', M('MAXIMUM', band(4.15, 4.36), band(5.85, 6.06)), M('MULTIPLY', band(4.15, 6.06), bars(math.pi / 4, 0.11)))
    black = M('MAXIMUM', black, M('MULTIPLY', band(13.4, 18.6), bars(0.0, 0.07)))
    black = M('MAXIMUM', black, M('MULTIPLY', band(15.6, 16.4), bars(math.pi / 4, 0.16)))
    metal = M('LESS_THAN', z, 3.4)
    tip = M('GREATER_THAN', z, H_TOT - 0.35)
    col = nt.nodes.new('ShaderNodeMix'); col.data_type = 'RGBA'; L.new(black, col.inputs['Factor'])
    col.inputs['A'].default_value = (0.86, 0.86, 0.84, 1); col.inputs['B'].default_value = (0.02, 0.02, 0.025, 1)
    c2 = nt.nodes.new('ShaderNodeMix'); c2.data_type = 'RGBA'; L.new(M('MAXIMUM', metal, tip), c2.inputs['Factor'])
    L.new(col.outputs['Result'], c2.inputs['A']); c2.inputs['B'].default_value = (0.70, 0.70, 0.69, 1)
    L.new(c2.outputs['Result'], b.inputs['Base Color'])
    L.new(M('MULTIPLY', M('MAXIMUM', M('MULTIPLY', metal, 0.4), tip), 0.85), b.inputs['Metallic'])
    L.new(M('ADD', 0.22, M('MULTIPLY', metal, 0.1)), b.inputs['Roughness'])

def build(col=None, name='Vanguard'):
    col = col or bpy.context.scene.collection
    root = bpy.data.objects.new(name, None); col.objects.link(root)
    def add(o):
        col.objects.link(o); o.parent = root; return o
    m = bpy.data.materials.new('VG_Paint'); m.use_nodes = True; _paint(m)
    ring = C.mat('VG_Ring', (0.5, 0.5, 0.5), 0.35, 0.8); noz = C.mat('VG_Nozzle', (0.12, 0.11, 0.1), 0.4, 0.85)
    zs = [k * 0.1 for k in range(int(Z1 / 0.1))] + [Z1 + (Z_TR - Z1) * k / 12 for k in range(13)] + \
         [Z_TR + (Z_NOSE - Z_TR) * k / 30 for k in range(1, 31)] + [Z_NOSE + (H_TOT - 0.02 - Z_NOSE) * (1 - (1 - k / 40) ** 1.4) for k in range(1, 41)] + [H_TOT]
    body = add(C.lathe(name + '_Body', [(radius(z), z) for z in zs[:-1]] + [(0.0, H_TOT)], 128)); body.data.materials.append(m)
    for z in (3.4, Z1 - 0.02, Z_TR + 0.05, 17.5, Z_NOSE):
        r = radius(z); add(C.lathe(name + '_Ring', [(r + 0.002, z - 0.02), (r + 0.007, z - 0.01), (r + 0.007, z + 0.01), (r + 0.002, z + 0.02)])).data.materials.append(ring)
    add(C.nozzle(name + '_Engine', -0.55, 0.36, 0.8, noz))
    add(C.lathe(name + '_Skirt', [(R1 * 0.96, -0.04), (R1 + 0.004, 0.0), (R1 + 0.004, 0.25)])).data.materials.append(ring)
    for k in range(4):                         # small access doors on the bare-metal lower stage
        a = math.radians(20 + 90 * k)
        add(C.cyl(f'{name}_Door{k}', (R1 * math.cos(a), R1 * math.sin(a), 1.6), ((R1 + 0.006) * math.cos(a), (R1 + 0.006) * math.sin(a), 1.6), 0.13, ring, 24))
    return root

def build_satellite(col=None, name='Vanguard1'):
    """Vanguard test sphere: 0.163 m aluminium sphere, 6 x 0.30 m antennas, 6 square solar-cell mounts."""
    col = col or bpy.context.scene.collection
    root = bpy.data.objects.new(name, None); col.objects.link(root)
    al = C.mat('VG1_Al', (0.85, 0.85, 0.86), 0.12, 1.0); cell = C.mat('VG1_Cell', (0.03, 0.04, 0.09), 0.15, 0.3)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=0.0815)
    s = bpy.context.active_object; s.name = name + '_Sphere'
    for c in list(s.users_collection): c.objects.unlink(s)
    for p in s.data.polygons: p.use_smooth = True
    s.data.materials.append(al); col.objects.link(s); s.parent = root
    dirs = [Vector(v).normalized() for v in ((1, 0.15, 0.1), (-1, 0.1, -0.15), (0.1, 1, 0.2), (-0.15, -1, 0.1), (0.2, 0.1, 1), (-0.1, -0.2, -1))]
    for k, d in enumerate(dirs):
        o = C.cyl(f'{name}_Ant{k}', d * 0.078, d * (0.0815 + 0.30), 0.004, al, 12); col.objects.link(o); o.parent = root
    cells = [Vector(v).normalized() for v in ((1, 1, 1), (-1, 1, -1), (1, -1, -1), (-1, -1, 1), (1, -1, 1), (-1, 1, 1))]
    for k, d in enumerate(cells):
        o = C.cyl(f'{name}_Cell{k}', d * 0.072, d * 0.088, 0.022, cell, 4); col.objects.link(o); o.parent = root
    return root
