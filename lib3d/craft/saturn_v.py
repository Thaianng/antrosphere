"""Hero Saturn V (Apollo 11, AS-506) built in Blender from the 1967 Boeing configuration drawing (research/facts.json).
Local frame: z = height above the F-1 nozzle exits (m), azimuth 0 = +X faces the camera's side with the black S-IC
quarter; outboard engines, fairings and fins at 45/135/225/315 deg.
    import saturn_v; root = saturn_v.build()      # returns an Empty parenting everything"""
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
H_TOT = 110.65
R1, R3, RSM = 5.03, 3.30, 1.955
OUTBOARD_R = 4.5          # uncertain (research): radius of the outboard engine axes
SEG = 192

# ------------------------------------------------------------------ helpers
def lathe(name, prof, segs=SEG, uv_full=True, cap_top=False, cap_bot=False, smooth=True):
    """prof: list of (r, z) bottom->top. UV: u = azimuth/360, v = z/H_TOT (matches livery.py)."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    rings = []
    for r, z in prof:
        ring = []
        for i in range(segs + 1):            # duplicate seam column so UVs wrap cleanly
            t = 2 * math.pi * i / segs
            ring.append(bm.verts.new((r * math.cos(t), r * math.sin(t), z)))
        rings.append(ring)
    uv = bm.loops.layers.uv.new('UVMap')
    for k in range(len(rings) - 1):
        for i in range(segs):
            f = bm.faces.new((rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i]))
            for lp, (ii, kk) in zip(f.loops, ((i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1))):
                lp[uv].uv = (ii / segs, prof[kk][1] / H_TOT)
    for cap, idx in ((cap_bot, 0), (cap_top, -1)):
        if cap and prof[idx][0] > 1e-4:
            f = bm.faces.new(rings[idx][:-1] if idx == -1 else list(reversed(rings[idx][:-1])))
            for lp in f.loops: lp[uv].uv = (0.5, prof[idx][1] / H_TOT)
    bmesh.ops.remove_doubles(bm, verts=[v for r in rings for v in (r[0], r[-1])], dist=1e-6) if False else None
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    for p in me.polygons: p.use_smooth = smooth
    return ob

def link(ob, parent, col):
    col.objects.link(ob); ob.parent = parent; return ob

def mat_nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    return m, nt, out

def principled(nt, out, base=(0.8, 0.8, 0.8), rough=0.5, metal=0.0):
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    nt.links.new(b.outputs[0], out.inputs['Surface']); return b

def simple_mat(name, base, rough=0.5, metal=0.0, bump=0.0, bump_scale=30.0):
    m, nt, out = mat_nodes(name); b = principled(nt, out, base, rough, metal)
    if bump:
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = bump_scale; nz.inputs['Detail'].default_value = 6
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
        nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    return m

# ------------------------------------------------------------------ materials
def skin_material():
    """painted skin from the livery map; corrugation bump, LOX frost and bare metal from the aux map"""
    m, nt, out = mat_nodes('Skin'); N, L = nt.nodes, nt.links
    b = principled(nt, out, rough=0.42)
    uvn = N.new('ShaderNodeUVMap'); uvn.uv_map = 'UVMap'
    tex = N.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(os.path.join(HERE, 'tex', 'livery.png'))
    tex.interpolation = 'Cubic'
    aux = N.new('ShaderNodeTexImage'); aux.image = bpy.data.images.load(os.path.join(HERE, 'tex', 'aux.png'))
    aux.image.colorspace_settings.name = 'Non-Color'; aux.interpolation = 'Closest'
    for t in (tex, aux): L.new(uvn.outputs[0], t.inputs[0])
    sep = N.new('ShaderNodeSeparateColor'); L.new(aux.outputs[0], sep.inputs[0])
    corr, frost, metal = sep.outputs[0], sep.outputs[1], sep.outputs[2]
    # weathering: faint streaks running down the skin
    st = N.new('ShaderNodeTexNoise'); st.inputs['Scale'].default_value = 1.0; st.inputs['Detail'].default_value = 8
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (900, 6, 1)
    L.new(uvn.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], st.inputs[0])
    dirt = N.new('ShaderNodeMix'); dirt.data_type = 'RGBA'; dirt.blend_type = 'MULTIPLY'
    fr = N.new('ShaderNodeMapRange'); fr.inputs['From Min'].default_value = 0.35; fr.inputs['From Max'].default_value = 0.75
    fr.inputs['To Min'].default_value = 0.0; fr.inputs['To Max'].default_value = 0.10
    L.new(st.outputs['Fac'], fr.inputs['Value']); L.new(fr.outputs[0], dirt.inputs[0])
    L.new(tex.outputs[0], dirt.inputs[6]); dirt.inputs[7].default_value = (0.55, 0.52, 0.48, 1)
    # frost: thick white rime, bluish, very rough
    fz = N.new('ShaderNodeMix'); fz.data_type = 'RGBA'; L.new(frost, fz.inputs[0])
    L.new(dirt.outputs[2], fz.inputs[6]); fz.inputs[7].default_value = (0.86, 0.89, 0.93, 1)
    mz = N.new('ShaderNodeMix'); mz.data_type = 'RGBA'; L.new(metal, mz.inputs[0])
    L.new(fz.outputs[2], mz.inputs[6]); mz.inputs[7].default_value = (0.75, 0.76, 0.78, 1)
    L.new(mz.outputs[2], b.inputs['Base Color'])
    rr = N.new('ShaderNodeMath'); rr.operation = 'MULTIPLY_ADD'; L.new(frost, rr.inputs[0]); rr.inputs[1].default_value = 0.5; rr.inputs[2].default_value = 0.42
    rr2 = N.new('ShaderNodeMath'); rr2.operation = 'MULTIPLY_ADD'; L.new(metal, rr2.inputs[0]); rr2.inputs[1].default_value = -0.12; L.new(rr.outputs[0], rr2.inputs[2])
    L.new(rr2.outputs[0], b.inputs['Roughness']); L.new(metal, b.inputs['Metallic'])
    # corrugations: 216 hat-section ribs round the S-IC skirts (sine in u), stringer lines elsewhere, frost lumps
    wav = N.new('ShaderNodeTexWave'); wav.wave_type = 'BANDS'; wav.bands_direction = 'X'
    wav.inputs['Scale'].default_value = 1.0
    mp2 = N.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (216 * 1.0, 1, 1)
    L.new(uvn.outputs[0], mp2.inputs[0]); L.new(mp2.outputs[0], wav.inputs[0])
    hc = N.new('ShaderNodeMath'); hc.operation = 'MULTIPLY'; L.new(wav.outputs['Fac'], hc.inputs[0]); L.new(corr, hc.inputs[1])
    fn = N.new('ShaderNodeTexNoise'); fn.inputs['Scale'].default_value = 2.5; fn.inputs['Detail'].default_value = 10
    fn.inputs['Roughness'].default_value = 0.7
    pos = N.new('ShaderNodeNewGeometry'); L.new(pos.outputs['Position'], fn.inputs[0])
    hf = N.new('ShaderNodeMath'); hf.operation = 'MULTIPLY'; L.new(fn.outputs['Fac'], hf.inputs[0]); L.new(frost, hf.inputs[1])
    hs = N.new('ShaderNodeMath'); hs.operation = 'ADD'; L.new(hc.outputs[0], hs.inputs[0]); L.new(hf.outputs[0], hs.inputs[1])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.55; bp.inputs['Distance'].default_value = 0.03
    L.new(hs.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m

def bell_material():
    """F-1 thrust chamber: brazed Inconel tube bundle (dark, ribbed) - ribs along the bell"""
    m, nt, out = mat_nodes('F1Bell'); N, L = nt.nodes, nt.links
    b = principled(nt, out, (0.10, 0.085, 0.075), 0.45, 0.85)
    uvn = N.new('ShaderNodeUVMap')
    wav = N.new('ShaderNodeTexWave'); wav.wave_type = 'BANDS'; wav.bands_direction = 'X'
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (178, 1, 1)
    L.new(uvn.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], wav.inputs[0])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.6; bp.inputs['Distance'].default_value = 0.02
    L.new(wav.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 8
    cr = N.new('ShaderNodeMapRange'); cr.inputs['To Min'].default_value = 0.3; cr.inputs['To Max'].default_value = 0.6
    L.new(nz.outputs['Fac'], cr.inputs['Value']); L.new(cr.outputs[0], b.inputs['Roughness'])
    return m

# ------------------------------------------------------------------ build
def build(col=None, split=False):
    """split=True: the body is cut at the two staging planes (z 42.07 S-IC/interstage, 47.63 interstage/S-II) and every part
    is re-parented to one of three empties Stage_SIC / Stage_IST / Stage_UP (all at the root's origin); the cut faces get
    their insides: S-IC forward skirt + LOX forward dome, open interstage ring, S-II aft heat shield + five J-2s."""
    col = col or bpy.context.scene.collection
    root = bpy.data.objects.new('SaturnV', None); col.objects.link(root)
    skin = skin_material()
    white = simple_mat('WhitePaint', (0.78, 0.78, 0.76), 0.45, bump=0.05, bump_scale=6)
    darkmetal = simple_mat('DarkMetal', (0.06, 0.06, 0.065), 0.55, 0.6)
    heatsh = simple_mat('HeatShield', (0.05, 0.045, 0.04), 0.9, bump=0.3, bump_scale=4)
    curtain = simple_mat('FlameCurtain', (0.16, 0.14, 0.12), 0.95, bump=0.5, bump_scale=10)
    extn = simple_mat('NozzleExt', (0.07, 0.06, 0.055), 0.6, 0.7, bump=0.15, bump_scale=3)
    alu = simple_mat('Aluminium', (0.8, 0.81, 0.83), 0.25, 1.0, bump=0.02, bump_scale=40)
    les_red = simple_mat('LESTower', (0.55, 0.06, 0.03), 0.5)
    cork = simple_mat('BoostCover', (0.82, 0.82, 0.80), 0.55, bump=0.08, bump_scale=12)
    bell = bell_material()

    # main body: one lathe, profile from the 1967 drawing (z above the nozzle exits)
    prof = [(0.0, 5.80), (R1 - 0.05, 5.80), (R1, 5.85), (R1, 42.07), (R1, 47.63), (R1, 66.91), (R3, 72.63), (R3, 85.70),
            (RSM, 94.23), (RSM, 98.17)]
    if not split:
        body = link(lathe('Body', prof), root, col); body.data.materials.append(skin)
    else:
        inner = simple_mat('StageInner', (0.42, 0.42, 0.41), 0.6, 0.3, bump=0.08, bump_scale=3)
        for nm, pr in (('Body_SIC', prof[:4] + [(R1, 42.65)]), ('Body_IST', [(R1, 42.65), (R1, 47.63)]), ('Body_UP', prof[4:])):
            b_ = link(lathe(nm, pr), root, col); b_.data.materials.append(skin)
    # command module under the boost protective cover, then the LES tower and motor
    cm = link(lathe('BoostCover', [(RSM + 0.01, 98.17), (1.80, 98.6), (0.42, 101.6), (0.30, 101.95)], cap_top=True), root, col)
    cm.data.materials.append(cork)
    motor = link(lathe('LESMotor', [(0.33, 105.6), (0.33, 108.6), (0.30, 109.3), (0.18, 110.1), (0.03, 110.65)], cap_bot=True, segs=48), root, col)
    motor.data.materials.append(white)
    q = link(lathe('LESSkirt', [(0.45, 105.0), (0.45, 105.6), (0.33, 105.8)], segs=48), root, col); q.data.materials.append(white)
    # LES truss: four legs + cross bracing (square truss, 1.15 m at the base to 0.55 m at the top)
    def strut(a, b_, r=0.045):
        v = Vector(b_) - Vector(a); L_ = v.length
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=r, depth=L_)
        o = bpy.context.object; bpy.context.scene.collection.objects.unlink(o) if o.name in bpy.context.scene.collection.objects else None
        for c in list(o.users_collection): c.objects.unlink(o)
        col.objects.link(o); o.parent = root
        o.location = (Vector(a) + Vector(b_)) / 2; o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
        o.data.materials.append(les_red); return o
    if split:
        # S-IC forward skirt: inner wall, cut lip, LOX tank forward dome (shallow ellipsoid) below the open top
        for nm, pr, mt in (('SIC_lip', [(R1 - 0.07, 42.65), (R1, 42.65)], darkmetal),
                           ('SIC_skirtIn', [(R1 - 0.07, 39.6), (R1 - 0.07, 42.65)], inner),
                           ('SIC_dome', [(R1 - 0.07, 39.6), (4.75, 40.25), (4.1, 40.85), (3.0, 41.35), (1.6, 41.65), (0.0, 41.75)], inner),
                           ('IST_in', [(R1 - 0.06, 42.65), (R1 - 0.06, 47.5)], inner),
                           ('IST_lip', [(R1 - 0.06, 42.65), (R1, 42.65)], darkmetal),
                           ('SII_heatshield', [(0.0, 47.35), (R1 - 0.06, 47.35)], heatsh)):
            o_ = link(lathe(nm, pr, segs=128), root, col); o_.data.materials.append(mt)
        # dome hardware: LOX vent line + 4 suction-line stubs ring (small, reads as plumbing in the open skirt)
        for k in range(4):
            t = math.radians(45 + 90 * k)
            strut((2.2 * math.cos(t), 2.2 * math.sin(t), 41.38), (2.2 * math.cos(t), 2.2 * math.sin(t), 41.95), 0.16).data.materials[0] = alu
        pre_up = set(col.objects)
        # five J-2s under the S-II heat shield (outboard at 45/135/225/315 like the F-1s; 17.5 ft circle, MAN-504)
        def j2(cx, cy, tag):
            z0j = 47.35 - 3.38
            pb = [(0.99, 0.0), (0.93, 0.55), (0.82, 1.15), (0.66, 1.75), (0.47, 2.3), (0.30, 2.75), (0.20, 2.98), (0.24, 3.12), (0.36, 3.30), (0.30, 3.38)]
            e = link(lathe(f'J2bell_{tag}', [(r, z + z0j) for r, z in pb], segs=96), root, col); e.data.materials.append(bell); e.location = (cx, cy, 0)
            i_ = link(lathe(f'J2in_{tag}', [(0.97, z0j + 0.01), (0.46, z0j + 2.3), (0.19, z0j + 2.97)], segs=96), root, col)
            i_.data.materials.append(darkmetal); i_.location = (cx, cy, 0)
            a = math.atan2(cy, cx) if (cx or cy) else 0.6
            for s_, rr_ in ((1, 0.62), (-1, 0.55)):   # LOX and fuel turbopumps beside the chamber
                px, py = cx + 0.62 * math.cos(a + s_ * 1.7), cy + 0.62 * math.sin(a + s_ * 1.7)
                strut((px, py, z0j + 2.35), (px, py, z0j + 3.3), rr_ * 0.45).data.materials[0] = darkmetal
            strut((cx, cy, z0j + 3.3), (cx, cy, 47.35), 0.22).data.materials[0] = alu    # gimbal / thrust frame
        j2(0, 0, 'C')
        for i, az in enumerate((45, 135, 225, 315)):
            t = math.radians(az); j2(2.667 * math.cos(t), 2.667 * math.sin(t), str(i))
        up_parts = set(col.objects) - pre_up
    # S-IC/S-II and S-II/S-IVB separation seams: thin proud rings
    for z, r in [(42.07, R1), (47.63, R1), (66.91, R1), (72.63, R3), (84.78, R3), (85.70, R3)]:
        ring = link(lathe('Seam', [(r, z - 0.05), (r + 0.035, z - 0.04), (r + 0.035, z + 0.04), (r, z + 0.05)]), root, col)
        ring.data.materials.append(darkmetal if z in (84.78, 85.70) else white)
    z0, z1 = 101.9, 105.0
    def corner(i, z):
        s = 0.62 + (0.28 - 0.62) * (z - z0) / (z1 - z0); t = math.radians(45 + 90 * i)
        return (s * math.cos(t) * 1.414, s * math.sin(t) * 1.414, z)
    levels = [z0, z0 + 1.0, z0 + 2.0, z1]
    for i in range(4):
        strut(corner(i, z0), corner(i, z1), 0.06)
        for k in range(len(levels) - 1):
            strut(corner(i, levels[k]), corner((i + 1) % 4, levels[k + 1]), 0.035)
            strut(corner(i, levels[k + 1]), corner((i + 1) % 4, levels[k + 1]), 0.035)

    # base heat shield and the five F-1 engines
    hs = link(lathe('HeatShield', [(0.0, 5.78), (R1 - 0.02, 5.78)], segs=96, cap_bot=False), root, col)
    hs.data.materials.append(heatsh)
    def f1(cx, cy, tag):
        # bell profile: throat r 0.46 m at z 4.55; tube bundle to area ratio 10 (r 1.40 m) at z 2.35; extension to r 1.775 at z 0
        prof_b = [(1.775, 0.0), (1.70, 0.6), (1.60, 1.3), (1.49, 1.95), (1.40, 2.35)]
        prof_t = [(1.40, 2.35), (1.22, 2.9), (0.98, 3.45), (0.74, 3.95), (0.52, 4.40), (0.46, 4.55), (0.50, 4.75), (0.62, 5.05), (0.60, 5.35)]
        e = link(lathe(f'F1ext_{tag}', prof_b, segs=96), root, col); e.data.materials.append(extn); e.location = (cx, cy, 0)
        t = link(lathe(f'F1bell_{tag}', prof_t, segs=96), root, col); t.data.materials.append(bell); t.location = (cx, cy, 0)
        # inner wall (so the dark nozzle interior is seen from below)
        inner = link(lathe(f'F1in_{tag}', [(1.75, 0.02), (1.38, 2.35), (0.44, 4.55)], segs=96), root, col)
        inner.data.materials.append(darkmetal); inner.location = (cx, cy, 0)
        # turbine exhaust manifold torus at the extension joint + the duct running up to the turbopump
        bpy.ops.mesh.primitive_torus_add(major_radius=1.52, minor_radius=0.17, major_segments=96, minor_segments=16)
        tor = bpy.context.object
        for c in list(tor.users_collection): c.objects.unlink(tor)
        col.objects.link(tor); tor.parent = root; tor.location = (cx, cy, 2.38); tor.data.materials.append(darkmetal)
        for p in tor.data.polygons: p.use_smooth = True
        a = math.atan2(cy, cx) if (cx or cy) else 0.0
        p0 = Vector((cx + 1.55 * math.cos(a + 2.4), cy + 1.55 * math.sin(a + 2.4), 2.45))
        p1 = Vector((cx + 0.95 * math.cos(a + 2.4), cy + 0.95 * math.sin(a + 2.4), 5.4))
        strut(tuple(p0), tuple(p1), 0.2).data.materials[0] = darkmetal
        # flexible flame curtain where the engine meets the heat shield
        cu = link(lathe(f'Curtain_{tag}', [(0.66, 5.3), (1.05, 5.55), (1.25, 5.78)], segs=48), root, col)
        cu.location = (cx, cy, 0); cu.data.materials.append(curtain)
    f1(0, 0, 'C')
    for i, az in enumerate((45, 135, 225, 315)):
        t = math.radians(az); f1(OUTBOARD_R * math.cos(t), OUTBOARD_R * math.sin(t), str(i))

    # engine fairings (conical shrouds round the outboard engines, z 4.16-12.12) and fins
    for az in (45, 135, 225, 315):
        t = math.radians(az); u = Vector((math.cos(t), math.sin(t), 0))
        fair = link(lathe('Fairing', [(2.15, 4.16), (2.10, 4.5), (1.75, 7.2), (1.15, 9.8), (0.55, 11.6), (0.05, 12.12)], segs=64, cap_bot=False), root, col)
        fair.data.materials.append(white)
        # axis leans in so the top meets the skin
        bottom = u * OUTBOARD_R; top = u * (R1 - 0.2) + Vector((0, 0, 0))
        fair.location = (bottom.x, bottom.y, 0)
        lean = math.atan2((R1 - 0.2) - OUTBOARD_R, 12.12 - 4.16)
        fair.rotation_euler = (0, 0, 0)
        fair.matrix_basis = Matrix.Translation(Vector((bottom.x, bottom.y, 4.16))) @ Matrix.Rotation(lean, 4, Vector((-u.y, u.x, 0))) @ Matrix.Translation(Vector((0, 0, -4.16)))
        # retro-rocket nose at the fairing top
        # fin: swept trapezoid, root along the fairing's outer generatrix, tip chord parallel to the axis at r = 9.6 m
        me = bpy.data.meshes.new('Fin'); bm = bmesh.new()
        r_root = OUTBOARD_R + 1.9
        pts2d = [(r_root, 4.35), (r_root - 0.9, 10.6), (9.6, 6.9), (9.6, 4.35)]   # (radial, z): root bottom, root top, tip top, tip bottom
        th = [(0.42), (0.20), (0.12), (0.16)]
        vs = []
        for side in (-1, 1):
            for (rr, z), w in zip(pts2d, th):
                p = u * rr + Vector((-u.y, u.x, 0)) * (side * w / 2) + Vector((0, 0, z))
                vs.append(bm.verts.new(p))
        bm.faces.new(vs[0:4]); bm.faces.new(list(reversed(vs[4:8])))
        for k in range(4):
            a_, b_ = k, (k + 1) % 4
            bm.faces.new((vs[a_], vs[b_], vs[4 + b_], vs[4 + a_]))
        bm.normal_update(); bm.to_mesh(me); bm.free()
        fin = bpy.data.objects.new('Fin', me); link(fin, root, col); fin.data.materials.append(white)

    # cable tunnels: half-round fairings running up the S-IC and S-II at azimuth 160 (visible silhouette detail)
    for z0_, z1_ in ((6.0, 41.8), (47.9, 66.6)):
        t = math.radians(160)
        p0 = (R1 * math.cos(t), R1 * math.sin(t), z0_); p1 = (R1 * math.cos(t), R1 * math.sin(t), z1_)
        strut(p0, p1, 0.32).data.materials[0] = white
    # S-IVB aft APS modules at azimuth 90 and 270
    for az in (90, 270):
        t = math.radians(az); u = Vector((math.cos(t), math.sin(t), 0))
        bpy.ops.mesh.primitive_cube_add(size=1); bx = bpy.context.object
        for c in list(bx.users_collection): c.objects.unlink(bx)
        col.objects.link(bx); bx.parent = root
        bx.scale = (0.9, 1.6, 2.4); bx.location = tuple(u * (R3 + 0.3) + Vector((0, 0, 73.9)))
        bx.rotation_euler = (0, 0, t)
        bv = bx.modifiers.new('bev', 'BEVEL'); bv.width = 0.18; bv.segments = 4
        bx.data.materials.append(white)
    # S-II/S-IVB interstage ullage motors (4 small cylinders)
    for az in (0, 90, 180, 270):
        t = math.radians(az + 20); rr_ = 4.35
        strut((rr_ * math.cos(t), rr_ * math.sin(t), 67.6), (rr_ * 0.93 * math.cos(t), rr_ * 0.93 * math.sin(t), 70.3), 0.22).data.materials[0] = white
    # S-IC/S-II interstage: 8 S-II ullage motor fairings
    for k in range(4):   # MAN-504: 4 motors, 90 deg apart, 89 x 12.5 in, nozzles just above the first separation plane
        t = math.radians(90 * k); rr_ = R1 + 0.16
        strut((rr_ * math.cos(t), rr_ * math.sin(t), 42.95), (rr_ * math.cos(t), rr_ * math.sin(t), 45.21), 0.16).data.materials[0] = white
        strut((rr_ * math.cos(t), rr_ * math.sin(t), 42.80), (rr_ * math.cos(t), rr_ * math.sin(t), 42.97), 0.09).data.materials[0] = darkmetal
    # S-IC: 8 retro rockets in the fairing noses are inside; 4 umbilical plates near the top of the LOX tank
    if split:
        st = {}
        for nm in ('SIC', 'IST', 'UP'):
            e = bpy.data.objects.new('Stage_' + nm, None); col.objects.link(e); e.parent = root; st[nm] = e
        for c in [c for c in root.children if not c.name.startswith('Stage_')]:
            if c.type != 'MESH': continue
            zc = sum((c.matrix_basis @ Vector(v)).z for v in c.bound_box) / 8.0
            c.parent = st['SIC'] if zc < 42.6 else st['IST'] if zc < 47.5 else st['UP']
            if c.name.startswith('IST_'): c.parent = st['IST']
            if c in up_parts or c.name.startswith('SII_'): c.parent = st['UP']
        # exhaust anchors (empties; +Z of each = exhaust direction). S-IC retros: 8, two per engine fairing, near the fairing
        # tops, firing forward and canted out; S-II ullage motors: 8 on the interstage, firing aft
        for i, az in enumerate((45, 135, 225, 315)):
            t = math.radians(az); u = Vector((math.cos(t), math.sin(t), 0)); s = Vector((-u.y, u.x, 0))
            for k, side in enumerate((-1, 1)):
                e = bpy.data.objects.new(f'Retro_{i}{k}', None); col.objects.link(e); e.parent = st['SIC']
                p = u * (R1 + 0.55) + s * (side * 0.55) + Vector((0, 0, 10.6))
                d = (Vector((0, 0, 1)) + u * math.tan(math.radians(7.5))).normalized()
                e.matrix_basis = Matrix.Translation(p) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        for k in range(4):
            t = math.radians(90 * k); u = Vector((math.cos(t), math.sin(t), 0))
            e = bpy.data.objects.new(f'Ullage_{k}', None); col.objects.link(e); e.parent = st['IST']
            p = u * (R1 + 0.16) + Vector((0, 0, 42.95)); d = (Vector((0, 0, -1)) + u * math.tan(math.radians(10))).normalized()
            e.matrix_basis = Matrix.Translation(p) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    print('SATURN V built:', len([o for o in col.objects if o.parent == root]), 'parts')
    return root
