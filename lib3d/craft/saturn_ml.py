"""Mobile Launcher + Launch Umbilical Tower on Pad 39A (research/summary.md 5): grey steel ML box 49 x 41 x 7.6 m with the
13.7 m square exhaust hole, red-orange LUT truss 12.2 m square rising 116 m above the deck with a hammerhead crane,
9 swing arms (swung away at liftoff), the sloped concrete hardstand. Frame: pad local, z = 0 at the ML deck (the
rocket's nozzle exits sit ~ at deck height), +X toward `lut_dir` puts the LUT on that side.
    import saturn_ml; root = saturn_ml.build(col, lut_az_deg)    # root['ground_z'] = foot of the hardstand slope
(lib3d copy of videos/_lab/saturn-launch/pad.py, the Apollo 11 launch study.) Rocket: lib3d/craft/saturn_v.py with its
z = 0 (F-1 exits) at the pad root. To stand the ML on flat ground, hide 'Hardstand' and 'HoleShadow' and put the root
13.6 m (ML 7.6 m + pedestals 6 m) above the ground."""
import bpy, bmesh, math
from mathutils import Vector, Matrix

def mat(name, base, rough=0.6, metal=0.0, bump=0.0, scale=8.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*base, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if bump:
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 8
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
        nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
        # grime: darken by noise
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.4; mr.inputs['From Max'].default_value = 0.7
        mr.inputs['To Max'].default_value = 0.35
        nz2 = nt.nodes.new('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = scale * 0.15; nz2.inputs['Detail'].default_value = 6
        nt.links.new(nz2.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs[0], mx.inputs[0])
        mx.inputs[6].default_value = (*base, 1); mx.inputs[7].default_value = (0.35, 0.3, 0.25, 1)
        nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    return m

import os
# Poly Haven CC0 sets (concrete_floor_worn_001, aerial_grass_rock: <id>_diff|rough|nor_gl.jpg), not committed
TEXDIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'videos', '_lab', 'saturn-launch', 'tex', 'ph')
def pbr(name, prefix, tile_m, tint=(1, 1, 1), scorch=0.0, macro=0.25):
    """Poly Haven CC0 PBR set, tiled every tile_m metres in world space (box projected), with large-scale variation
    to hide the repeat; scorch darkens it near the pad centre (exhaust soot)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
    b = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / tile_m,) * 3
    L.new(tc.outputs['Object'], mp.inputs[0])
    def img(k, nonc=False):
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(TEXDIR, f'{prefix}_{k}.jpg'))
        t.projection = 'BOX'; t.projection_blend = 0.3
        if nonc: t.image.colorspace_settings.name = 'Non-Color'
        L.new(mp.outputs[0], t.inputs[0]); return t
    d, r, n = img('diff'), img('rough', True), img('nor_gl', True)
    var = N.new('ShaderNodeTexNoise'); var.inputs['Scale'].default_value = 1.0; var.inputs['Detail'].default_value = 4
    mp2 = N.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (1 / (tile_m * 9),) * 3
    L.new(tc.outputs['Object'], mp2.inputs[0]); L.new(mp2.outputs[0], var.inputs[0])
    mv = N.new('ShaderNodeMix'); mv.data_type = 'RGBA'; mv.blend_type = 'MULTIPLY'
    mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 0.0; mr.inputs['To Max'].default_value = macro
    L.new(var.outputs['Fac'], mr.inputs['Value']); L.new(mr.outputs[0], mv.inputs[0])
    L.new(d.outputs[0], mv.inputs[6]); mv.inputs[7].default_value = (0.45, 0.42, 0.36, 1)
    tn = N.new('ShaderNodeMix'); tn.data_type = 'RGBA'; tn.blend_type = 'MULTIPLY'; tn.inputs[0].default_value = 1.0
    L.new(mv.outputs[2], tn.inputs[6]); tn.inputs[7].default_value = (*tint, 1)
    last = tn.outputs[2]
    if scorch:
        gp = N.new('ShaderNodeNewGeometry'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(gp.outputs['Position'], sep.inputs[0])
        ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'
        cx = N.new('ShaderNodeCombineXYZ'); L.new(sep.outputs[0], cx.inputs[0]); L.new(sep.outputs[1], cx.inputs[1])
        L.new(cx.outputs[0], ln.inputs[0])
        sr = N.new('ShaderNodeMapRange'); sr.inputs['From Min'].default_value = 25; sr.inputs['From Max'].default_value = scorch
        sr.inputs['To Min'].default_value = 0.75; sr.inputs['To Max'].default_value = 0.0
        L.new(ln.outputs['Value'], sr.inputs['Value'])
        sm = N.new('ShaderNodeMix'); sm.data_type = 'RGBA'; L.new(sr.outputs[0], sm.inputs[0])
        L.new(last, sm.inputs[6]); sm.inputs[7].default_value = (0.05, 0.045, 0.04, 1); last = sm.outputs[2]
    L.new(last, b.inputs['Base Color']); L.new(r.outputs[0], b.inputs['Roughness'])
    nm = N.new('ShaderNodeNormalMap'); L.new(n.outputs[0], nm.inputs['Color']); L.new(nm.outputs[0], b.inputs['Normal'])
    return m

class Builder:
    """accumulates boxes into one bmesh (fast for thousands of beams)"""
    def __init__(self): self.bm = bmesh.new()
    def box(self, a, b, w, h=None):
        """beam from a to b with square-ish section w x h"""
        a, b = Vector(a), Vector(b); h = h or w
        d = b - a; L = d.length
        if L < 1e-6: return
        rot = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        M = Matrix.Translation((a + b) / 2) @ rot @ Matrix.Diagonal((w, h, L, 1))
        r = bmesh.ops.create_cube(self.bm, size=1.0, matrix=M)
    def block(self, c, size):
        M = Matrix.Translation(Vector(c)) @ Matrix.Diagonal((*size, 1))
        bmesh.ops.create_cube(self.bm, size=1.0, matrix=M)
    def obj(self, name, col, material, parent=None):
        me = bpy.data.meshes.new(name); self.bm.to_mesh(me); self.bm.free()
        o = bpy.data.objects.new(name, me); col.objects.link(o); o.parent = parent; o.data.materials.append(material)
        return o

def build(col, lut_az_deg, rocket_r=5.03):
    root = bpy.data.objects.new('Pad', None); col.objects.link(root)
    red = mat('LUTRed', (0.42, 0.075, 0.025), 0.55, bump=0.25, scale=3)
    grey = mat('MLGrey', (0.30, 0.31, 0.32), 0.7, bump=0.2, scale=1.5)
    conc = pbr('Concrete', 'concrete_floor_worn_001', 4.0, tint=(1.7, 1.65, 1.55), scorch=55.0)
    yellow = mat('Crane', (0.55, 0.38, 0.05), 0.5, bump=0.2, scale=3)
    dark = mat('Shadow', (0.04, 0.04, 0.04), 0.9)
    u = Vector((math.cos(math.radians(lut_az_deg)), math.sin(math.radians(lut_az_deg)), 0))   # toward the LUT
    v = Vector((-u.y, u.x, 0))
    def P(a, b, z): return tuple(u * a + v * b + Vector((0, 0, z)))

    # --- Mobile Launcher: 49 x 41 x 7.6 m, hole 13.7 m square under the rocket; the LUT stands on one end
    ml = Builder()
    ML_L, ML_W, ML_H = 49.0, 41.0, 7.6
    cx = 9.0                                    # the rocket sits off-centre, LUT end at +u
    # deck as four slabs around the hole
    hole = 13.7 / 2
    for (a0, a1, b0, b1) in [(-ML_L / 2 + cx, -hole, -ML_W / 2, ML_W / 2), (hole, ML_L / 2 + cx, -ML_W / 2, ML_W / 2),
                             (-hole, hole, -ML_W / 2, -hole), (-hole, hole, hole, ML_W / 2)]:
        ml.block(P((a0 + a1) / 2, (b0 + b1) / 2, -ML_H / 2), (a1 - a0, b1 - b0, ML_H))
    # pedestals the ML sits on (6 steel legs) + hold-down arm housings round the hole
    for a in (-ML_L / 2 + cx + 4, ML_L / 2 + cx - 4):
        for b in (-ML_W / 2 + 4, 0, ML_W / 2 - 4):
            ml.block(P(a, b, -ML_H - 3.0), (3.0, 3.0, 6.0))
    for k in range(4):
        t = math.radians(45 + 90 * k)
        ml.block(P(6.2 * math.cos(t), 6.2 * math.sin(t), 0.9), (1.6, 1.6, 1.8))
    # deck clutter: service masts (tail service masts x3), boxes
    for k, (a, b) in enumerate([(-8.5, 6.5), (-8.5, -6.5), (6.5, -9.0)]):
        ml.block(P(a, b, 2.5), (1.8, 1.8, 5.0))
    for a, b, s in [(-12, 14, 3), (-12.5, -12, 4), (25, 15, 3), (28, -13, 2.5), (-11, -17, 2)]:     # all on the deck (-15.5..33.5)
        ml.block(P(a, b, s / 2), (s, s * 1.4, s))
    mlo = ml.obj('MobileLauncher', col, grey, root)
    holeb = Builder(); holeb.block(P(0, 0, -ML_H - 6), (13.6, 13.6, 0.5)); holeb.obj('HoleShadow', col, dark, root)

    # --- LUT: 12.2 m square truss from the deck to 116 m, hammerhead crane on top
    t = Builder()
    S = 12.2; base_a = 13.7 / 2 + 6.0 + S / 2        # tower centre distance from the rocket axis along +u
    corners = [(base_a - S / 2, -S / 2), (base_a + S / 2, -S / 2), (base_a + S / 2, S / 2), (base_a - S / 2, S / 2)]
    TOP = 116.0; lvl = [i * 6.1 for i in range(int(TOP / 6.1) + 1)]   # 20 ft floors
    for a, b in corners:
        t.box(P(a, b, 0), P(a, b, TOP), 0.9)
    for z in lvl:
        for k in range(4):
            a0, b0 = corners[k]; a1, b1 = corners[(k + 1) % 4]
            t.box(P(a0, b0, z), P(a1, b1, z), 0.55, 0.7)
    for i in range(len(lvl) - 1):
        z0, z1 = lvl[i], lvl[i + 1]
        for k in range(4):
            a0, b0 = corners[k]; a1, b1 = corners[(k + 1) % 4]
            if i % 2: t.box(P(a0, b0, z0), P(a1, b1, z1), 0.32)
            else: t.box(P(a1, b1, z0), P(a0, b0, z1), 0.32)
        # floor grating diagonals inside
        t.box(P(corners[0][0], corners[0][1], z1), P(corners[2][0], corners[2][1], z1), 0.25)
    # elevator shaft and stair core (solid-ish inner boxes)
    t.block(P(base_a, 0, TOP / 2), (3.0, 3.0, TOP))
    # utility piping running up one face
    for off in (-3.5, -2.5, 2.8):
        t.box(P(base_a - S / 2 - 0.4, off, 0), P(base_a - S / 2 - 0.4, off, TOP - 4), 0.35)
    # hammerhead crane: a horizontal boom across the top, overhanging the rocket side
    t.box(P(base_a + 8, 0, TOP + 3.5), P(base_a - 26, 0, TOP + 3.5), 2.2, 3.0)
    t.box(P(base_a, 0, TOP), P(base_a, 0, TOP + 5), 3.0)
    # mast with lightning rod
    t.box(P(base_a + 4, 0, TOP + 5), P(base_a + 4, 0, TOP + 21), 0.35)
    lut = t.obj('LUT', col, red, root)
    crane = Builder(); crane.box(P(base_a + 8.2, 0, TOP + 3.5), P(base_a - 26.2, 0, TOP + 3.5), 2.3, 3.1)
    crane.obj('CraneBoom', col, yellow, root)

    # --- swing arms: truss boxes from the tower face toward the rocket, swung ~ 90-135 deg away at liftoff
    arm_z = [(12.8, 'aft'), (20.5, 'ic_int'), (33.5, 'ic_fwd'), (46.9, 'ii_aft'), (57.0, 'ii_int'), (64.8, 'ii_fwd'),
             (77.4, 'ivb_aft'), (84.6, 'ivb_fwd'), (98.5, 'cm')]
    face_a = base_a - S / 2
    for i, (z, tag) in enumerate(arm_z):
        reach = face_a - (rocket_r + 0.8)
        swing = math.radians(100 + 10 * (i % 3))           # retracted against the tower side
        ab = Builder()
        L_ = reach; W_ = 2.6 if tag != 'cm' else 3.2
        # local arm along -u from hinge at (face_a, side) ; build in hinge frame then rotate about z
        hinge = Vector(P(face_a, -S / 2 + 1.5, z))
        ax = -u * math.cos(swing) - v * math.sin(swing)
        ay = Vector((-ax.y, ax.x, 0))
        for side in (-1, 1):
            for zz in (0.0, 3.0):
                a = hinge + ay * (side * W_ / 2) + Vector((0, 0, zz)); b = a + ax * L_
                ab.box(a, b, 0.35)
        nseg = max(2, int(L_ / 2.2))
        for k in range(nseg + 1):
            p = hinge + ax * (L_ * k / nseg)
            for side in (-1, 1):
                ab.box(p + ay * (side * W_ / 2), p + ay * (side * W_ / 2) + Vector((0, 0, 3.0)), 0.25)
            ab.box(p + ay * (-W_ / 2) + Vector((0, 0, 3.0)), p + ay * (W_ / 2) + Vector((0, 0, 3.0)), 0.22)
            if k < nseg:
                q = hinge + ax * (L_ * (k + 1) / nseg)
                ab.box(p + ay * (-W_ / 2), q + ay * (-W_ / 2) + Vector((0, 0, 3.0)), 0.18)
                ab.box(p + ay * (W_ / 2), q + ay * (W_ / 2) + Vector((0, 0, 3.0)), 0.18)
        ab.obj(f'Arm_{tag}', col, red, root)

    # --- hardstand: octagonal concrete plateau with sloped sides, top at ML pedestal foot
    base_z = -ML_H - 6.0
    me = bpy.data.meshes.new('Hardstand'); bm = bmesh.new()
    top_r, bot_r, depth = 120.0, 200.0, 13.0
    tv = [bm.verts.new((top_r * math.cos(math.radians(22.5 + 45 * k)), top_r * math.sin(math.radians(22.5 + 45 * k)), base_z)) for k in range(8)]
    bv = [bm.verts.new((bot_r * math.cos(math.radians(22.5 + 45 * k)), bot_r * math.sin(math.radians(22.5 + 45 * k)), base_z - depth)) for k in range(8)]
    bm.faces.new(tv)
    for k in range(8):   # the berm slopes are sodded (concrete only on the deck), as in the 1969 aerials
        f = bm.faces.new((bv[k], bv[(k + 1) % 8], tv[(k + 1) % 8], tv[k])); f.material_index = 1
    bm.to_mesh(me); bm.free()
    hs = bpy.data.objects.new('Hardstand', me); col.objects.link(hs); hs.parent = root; hs.data.materials.append(conc)
    hs.data.materials.append(pbr('Sod', 'aerial_grass_rock', 22.0, tint=(0.85, 0.95, 0.7), scorch=0.0, macro=0.6))
    sub = hs.modifiers.new('sub', 'SUBSURF'); sub.subdivision_type = 'SIMPLE'; sub.levels = sub.render_levels = 4
    root['ground_z'] = base_z - depth
    print('PAD built')
    return root
