"""Round personal parachute, inflated: 28 gores in alternating orange and white nylon with a vent at the top, scalloped
skirt, suspension lines converging on two risers above the harness. Local frame: harness at the origin, canopy up +z.

    import parachute; root = parachute.build(D=7.2, lines=6.5)    # D = inflated diameter (m)
    parachute.RISERS                                               # the two riser ends (local) for the hands

Reconstruction [E]: gore count, colours and line length are typical of the period's personal parachutes, not
documented for Gagarin's (nominal area ~83 m^2 -> ~10.3 m flat, ~7 m inflated)."""
import bpy, bmesh, math
from mathutils import Vector
import common as C

RISERS = [Vector((0.22, 0.0, 0.62)), Vector((-0.22, 0.0, 0.62))]

def _nylon(name, col):
    m = C.mat(name, col, 0.55, 0.0); nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    for k, v in (('Subsurface Weight', 0.0), ('Transmission Weight', 0.0)):
        if k in b.inputs: b.inputs[k].default_value = v
    tr = nt.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs['Color'].default_value = (*col, 1)
    mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.35            # sunlight shows through the cloth
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    return m

def build(col=None, name='Chute', D=7.2, lines=6.5, gores=28):
    col = col or bpy.context.scene.collection
    root = bpy.data.objects.new(name, None); col.objects.link(root)
    Rc = D / 2; z_skirt = lines + 0.62; H = 0.62 * Rc                 # canopy height above the skirt
    bm = bmesh.new(); NR, NS = 24, gores * 8
    rows = []
    for i in range(NR + 1):
        v = i / NR                                                    # 0 = vent, 1 = skirt
        ph = 0.09 + v * (math.pi / 2 - 0.09) * 1.05
        r_ = Rc * math.sin(ph) / math.sin(math.pi / 2 * 1.0); z_ = z_skirt + H * math.cos(ph) / math.cos(0.09)
        row = []
        for j in range(NS):
            a = 2 * math.pi * j / NS; g = (j % 8) / 8.0
            bulge = 1.0 + 0.045 * math.sin(math.pi * g) * min(1, v * 3)                  # each gore bellies out between its seams
            scal = -0.22 * (1 - math.sin(math.pi * g)) * max(0.0, v - 0.9) * 10           # scalloped skirt
            row.append(bm.verts.new((r_ * bulge * math.cos(a), r_ * bulge * math.sin(a), z_ + scal)))
        rows.append(row)
    for i in range(NR):
        for j in range(NS):
            f = bm.faces.new((rows[i][j], rows[i][(j + 1) % NS], rows[i + 1][(j + 1) % NS], rows[i + 1][j]))
            f.material_index = (j // 8) % 2; f.smooth = True
    me = bpy.data.meshes.new(name + '_Canopy'); bm.to_mesh(me); bm.free()
    can = bpy.data.objects.new(name + '_Canopy', me); col.objects.link(can); can.parent = root
    me.materials.append(_nylon('Chute_Orange', (0.95, 0.32, 0.06))); me.materials.append(_nylon('Chute_White', (0.92, 0.9, 0.86)))
    sol = can.modifiers.new('thick', 'SOLIDIFY'); sol.thickness = 0.01
    line = C.mat('Chute_Line', (0.85, 0.83, 0.78), 0.7, 0.0)
    for j in range(gores):                                            # one line per seam, to the nearer riser
        a = 2 * math.pi * j / gores; top = Vector((Rc * math.cos(a), Rc * math.sin(a), z_skirt - 0.05))
        r = RISERS[0] if math.cos(a) >= 0 else RISERS[1]
        o = C.cyl(f'{name}_Line{j}', top, r, 0.006, line, 4); col.objects.link(o); o.parent = root
    web = C.mat('Chute_Riser', (0.55, 0.5, 0.38), 0.8, 0.0)
    for k, r in enumerate(RISERS):
        o = C.cyl(f'{name}_Riser{k}', Vector((r.x * 0.6, 0.0, 0.05)), r, 0.018, web, 6); col.objects.link(o); o.parent = root
    return root
