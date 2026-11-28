"""Vostok 3KA (Vostok 1, Gagarin, 12 Apr 1961) — procedural Blender model from lib3d/craft/REFERENCES.md section 5
and the museum photos in craft/ref/vostok/ (Energia museum flight article, CC0 replica).
Local frame (metres): z up along the axis, z = 0 at the TDU-1 nozzle exit; instrument module (biconic, 2.43 m max,
2.25 m long) below, descent sphere (2.30 m) on top, overall 4.40 m without antennas.
    import vostok; root = vostok.build()                  # Empty parenting everything
    root_sa, root_pao = vostok.build(split=True)          # two Empties: descent sphere / instrument module (separation)
    vostok.SPHERE_C                                        # sphere centre in the local frame
Estimated parts [E]: cone break heights, bottle count (14, from the replica photo), louvre count, hatch azimuths,
strap path, antenna lengths, cable-mast route."""
import bpy, bmesh, math
from mathutils import Vector
import common as C

R_SA = 1.15                       # descent sphere radius (2.30 m)
Z_PAO_TOP = 2.25
SPHERE_C = Vector((0.0, 0.0, 3.25))   # top of sphere at 4.40
R_MAX = 1.215                     # instrument module max radius (2.43 m)
N_BOTTLE = 14

def _pao_prof():
    """instrument module: TDU niche -> louvred aft cone -> waist band -> short forward cone carrying the bottle ring."""
    p = [(0.22, 0.28), (0.30, 0.30)]
    for k in range(13):                                          # aft cone (louvres) 0.30 -> 1.35
        u = k / 12; p.append((0.30 + (R_MAX - 0.30) * u, 0.30 + 1.05 * u))
    p += [(R_MAX, 1.42), (R_MAX + 0.01, 1.45), (R_MAX + 0.01, 1.62), (R_MAX, 1.65),   # equipment band
          (1.17, 1.75), (1.05, 1.95), (0.92, 2.12), (0.80, Z_PAO_TOP - 0.02), (0.60, Z_PAO_TOP)]
    return p

def _sphere_mat():
    """ablative coating under a thin aluminised skin: silver, mottled by panel-wise roughness/brightness (Voronoi)."""
    m = C.mat('VK_Sphere', (0.62, 0.62, 0.60), 0.32, 0.85); nt = m.node_tree; L = nt.links
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 5.5; L.new(tc.outputs['Object'], vo.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 0.22; mr.inputs['To Max'].default_value = 0.5
    L.new(vo.outputs['Distance'], mr.inputs['Value']); L.new(mr.outputs[0], b.inputs['Roughness'])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs['A'].default_value = (0.66, 0.66, 0.64, 1); mx.inputs['B'].default_value = (0.54, 0.54, 0.52, 1)
    L.new(vo.outputs['Color'], mx.inputs['Factor']); L.new(mx.outputs['Result'], b.inputs['Base Color'])
    ed = nt.nodes.new('ShaderNodeTexVoronoi'); ed.feature = 'DISTANCE_TO_EDGE'; ed.inputs['Scale'].default_value = 5.5
    L.new(tc.outputs['Object'], ed.inputs['Vector'])
    sr = nt.nodes.new('ShaderNodeMapRange'); sr.inputs['From Max'].default_value = 0.03; sr.inputs['To Min'].default_value = 1.0; sr.inputs['To Max'].default_value = 0.0
    L.new(ed.outputs['Distance'], sr.inputs['Value'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.08; bp.inputs['Distance'].default_value = 0.004
    L.new(sr.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m

def _louvre_mat():
    """aft cone radiator: bright metal with horizontal shutter slats (stripes along z) and dark gaps."""
    m = C.mat('VK_Louvre', (0.75, 0.75, 0.74), 0.25, 0.9); nt = m.node_tree; L = nt.links
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    wv = nt.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'Z'; wv.inputs['Scale'].default_value = 9.0
    L.new(tc.outputs['Object'], wv.inputs['Vector'])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs['A'].default_value = (0.08, 0.08, 0.08, 1); mx.inputs['B'].default_value = (0.78, 0.78, 0.76, 1)
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.15; mr.inputs['From Max'].default_value = 0.3
    L.new(wv.outputs['Fac'], mr.inputs['Value']); L.new(mr.outputs[0], mx.inputs['Factor']); L.new(mx.outputs['Result'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.6; bp.inputs['Distance'].default_value = 0.01
    L.new(wv.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m

def _strap(name, az, mat):
    """steel band from the sphere's base ring up over the shoulder, hugging the sphere (meridian at azimuth az)."""
    bm = bmesh.new(); a = math.radians(az); rad = Vector((math.cos(a), math.sin(a), 0)); tan = Vector((-math.sin(a), math.cos(a), 0))
    w, t, rr = 0.05, 0.012, R_SA + 0.012; rows = []
    for k in range(33):
        th = math.radians(150 - 115 * k / 32)                      # polar angle from +z: 150 deg (base) -> 35 deg
        n = rad * math.sin(th) + Vector((0, 0, math.cos(th)))
        c = SPHERE_C + n * rr
        rows.append([bm.verts.new(c + s * w * tan + d * t * n) for s in (-1, 1) for d in (0, 1)])
    for k in range(32):
        A, B = rows[k], rows[k + 1]
        for i, j in ((0, 1), (1, 3), (3, 2), (2, 0)): bm.faces.new((A[i], A[j], B[j], B[i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); o.data.materials.append(mat)
    for p in me.polygons: p.use_smooth = True
    return o

def build(col=None, name='Vostok', split=False):
    col = col or bpy.context.scene.collection
    root = bpy.data.objects.new(name, None); col.objects.link(root)
    sa = bpy.data.objects.new(name + '_SA', None); col.objects.link(sa); sa.parent = root
    pao = bpy.data.objects.new(name + '_PAO', None); col.objects.link(pao); pao.parent = root
    def add(o, parent):
        col.objects.link(o); o.parent = parent; return o
    sph = _sphere_mat(); lou = _louvre_mat()
    khaki = C.weather(C.mat('VK_Khaki', (0.42, 0.42, 0.36), 0.55, 0.2), scale=3, amount=0.2, dark=(0.3, 0.3, 0.26))
    green = C.mat('VK_Bottle', (0.20, 0.25, 0.16), 0.38, 0.35)
    steel = C.mat('VK_Steel', (0.55, 0.55, 0.56), 0.3, 0.9)
    dark = C.mat('VK_Dark', (0.05, 0.05, 0.05), 0.5, 0.4)
    glass = C.mat('VK_Glass', (0.02, 0.025, 0.03), 0.05, 0.0)
    noz = C.mat('VK_Nozzle', (0.12, 0.11, 0.10), 0.4, 0.85)
    # ---- instrument module
    prof = _pao_prof()
    aft = add(C.lathe(name + '_Aft', [q for q in prof if q[1] <= 1.351]), pao); aft.data.materials.append(lou)
    fwd = add(C.lathe(name + '_Fwd', [q for q in prof if q[1] >= 1.35]), pao); fwd.data.materials.append(khaki)
    for k in range(16):                                           # louvre frame ribs
        a = 2 * math.pi * k / 16; c, s = math.cos(a), math.sin(a)
        add(C.cyl(f'{name}_Rib{k}', (0.31 * c, 0.31 * s, 0.31), ((R_MAX + 0.005) * c, (R_MAX + 0.005) * s, 1.355), 0.012, steel, 8), pao)
    add(C.lathe(name + '_Band', [(R_MAX + 0.012, 1.48), (R_MAX + 0.022, 1.49), (R_MAX + 0.022, 1.58), (R_MAX + 0.012, 1.59)]), pao).data.materials.append(steel)
    n = add(C.nozzle(name + '_TDU', 0.0, 0.16, 0.34, noz), pao)
    for k in range(8):                                           # attitude-control nozzle pairs on the band
        a = 2 * math.pi * (k + 0.5) / 8; c, s = math.cos(a), math.sin(a)
        add(C.cyl(f'{name}_Jet{k}', ((R_MAX + 0.02) * c, (R_MAX + 0.02) * s, 1.53), ((R_MAX + 0.09) * c, (R_MAX + 0.09) * s, 1.53), 0.03, dark, 12, 0.045), pao)
    for k in range(N_BOTTLE):                                    # O2/N2 bottle ring around the forward cone
        a = 2 * math.pi * k / N_BOTTLE; c, s = math.cos(a), math.sin(a)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.2, location=(0.98 * c, 0.98 * s, 2.06))
        o = bpy.context.active_object; o.name = f'{name}_Bottle{k}'
        for p in o.data.polygons: p.use_smooth = True
        o.data.materials.append(green)
        for cc in list(o.users_collection): cc.objects.unlink(o)
        add(o, pao)
        add(C.lathe(f'{name}_BBand{k}', [(0.203, -0.02), (0.212, -0.012), (0.212, 0.012), (0.203, 0.02)], 32), pao).location = (0.98 * c, 0.98 * s, 2.06)
        bpy.data.objects[f'{name}_BBand{k}'].data.materials.append(steel)
    add(C.lathe(name + '_Seat', [(0.62, Z_PAO_TOP - 0.05), (0.70, Z_PAO_TOP), (0.70, Z_PAO_TOP + 0.06), (0.55, Z_PAO_TOP + 0.12)]), pao).data.materials.append(steel)
    # ---- descent sphere
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=80, radius=R_SA, location=SPHERE_C)
    s = bpy.context.active_object; s.name = name + '_Sphere'
    for p in s.data.polygons: p.use_smooth = True
    s.data.materials.append(sph)
    for cc in list(s.users_collection): cc.objects.unlink(s)
    add(s, sa)
    # three 1 m hatches in the upper hemisphere: technological (feet), entry/ejection (opposite), parachute (top)
    for nm, pol, az, rr, port in (('HatchEject', 62, 0, 0.50, True), ('HatchTech', 62, 180, 0.50, True), ('HatchChute', 12, 90, 0.42, False)):
        th, a = math.radians(pol), math.radians(az)
        nrm = Vector((math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), math.cos(th)))
        ring = add(C.lathe(f'{name}_{nm}', [(rr - 0.03, -0.004), (rr, 0.006), (rr + 0.012, 0.0), (rr + 0.03, -0.012)], 96), sa); ring.data.materials.append(dark)
        ring.location = SPHERE_C + nrm * (R_SA * math.cos(math.asin(rr / R_SA)) + 0.004); ring.rotation_mode = 'QUATERNION'; ring.rotation_quaternion = nrm.to_track_quat('Z', 'Y')
        if port:                                                  # porthole in the hatch lid
            pw = add(C.lathe(f'{name}_{nm}Port', [(0.0, 0.006), (0.09, 0.006), (0.12, 0.0), (0.12, -0.01)], 48), sa); pw.data.materials.append(glass)
            off = nrm.cross(Vector((0, 0, 1))).normalized() * 0.18 if nm == 'HatchEject' else Vector((0, 0, 0))
            pw.location = SPHERE_C + (nrm * R_SA + off).normalized() * (R_SA + 0.004); pw.rotation_mode = 'QUATERNION'; pw.rotation_quaternion = (nrm * R_SA + off).normalized().to_track_quat('Z', 'Y')
    # Vzor optical port on the lower front (glass ring)
    vz = Vector((math.sin(math.radians(118)), 0.0, math.cos(math.radians(118))))
    v = add(C.lathe(name + '_Vzor', [(0.0, 0.015), (0.07, 0.015), (0.09, 0.0), (0.09, -0.02)], 48), sa); v.data.materials.append(glass)
    v.location = SPHERE_C + vz * R_SA; v.rotation_mode = 'QUATERNION'; v.rotation_quaternion = vz.to_track_quat('Z', 'Y')
    # four steel straps (pyro-released) holding the sphere to the module; command-radio whips ride on two of them
    for k in range(4):
        add(_strap(f'{name}_Strap{k}', 45 + 90 * k, steel), pao)
    for k in (0, 2):
        a = math.radians(45 + 90 * k); d = Vector((math.cos(a), math.sin(a), 0))
        base = SPHERE_C + (d * math.sin(math.radians(40)) + Vector((0, 0, math.cos(math.radians(40))))) * (R_SA + 0.03)
        add(C.cyl(f'{name}_Whip{k}', base, base + (d * 0.25 + Vector((0, 0, 1))).normalized() * 1.6, 0.008, steel, 8), pao)
    # cable mast: umbilical bundle from the module up the side of the sphere
    a = math.radians(-90); d = Vector((math.cos(a), math.sin(a), 0)); pts = []
    for k in range(9):
        th = math.radians(165 - 75 * k / 8); pts.append(SPHERE_C + (d * math.sin(th) + Vector((0, 0, math.cos(th)))) * (R_SA + 0.06))
    for k in range(8): add(C.cyl(f'{name}_Mast{k}', pts[k], pts[k + 1], 0.045, khaki, 12), pao)
    add(C.cyl(name + '_MastFoot', pts[0], pts[0] + Vector((0, 0, -0.35)) + d * 0.1, 0.05, khaki, 12), pao)
    # sphere-side antennas (two short stubs) + mast-top antenna
    add(C.cyl(name + '_AntTop', pts[-1], pts[-1] + (d * 0.3 + Vector((0, 0, 1))).normalized() * 0.9, 0.007, steel, 8), sa)
    if split: return sa, pao
    return root
