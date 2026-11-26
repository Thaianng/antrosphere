"""R-7 8K71PS (Sputnik launcher, 4 Oct 1957) — procedural Blender model from lib3d/craft/REFERENCES.md section 3,
profiles scaled from the period drawing Sputnik_rocket.jpg (0.0308 m/px). Variant 'icbm' swaps the PS fairing for the
8K71 warhead cone (used for the 21 Aug 1957 flight).
Local frame (metres): z = height above the engine-skirt base plane, tip at 29.17; strap-ons (Blocks B, V, G, D) at
azimuth 0/90/180/270 deg; their pointed tops bear on the core's waist at z ~ 19.2.
    import r7; root = r7.build(variant='ps')
Estimated parts [E]: strap-on cone break points, core lower radius, nozzle sizes/positions, fin planform, rings."""
import bpy, math
from mathutils import Vector
import common as C

H_TOT = 29.167
R_CORE_LO, R_CORE_HI = 1.075, 1.475        # waist 2.15 m, upper tank 2.95 m
Z_WAIST, Z_SHOULDER, Z_TOP_TANK = 19.2, 20.6, 25.9
R_SO, Z_SO = 1.34, 19.2                    # strap-on base radius (2.68 m), length

def so_r(z):                               # strap-on cross-section radius (drawing)
    if z <= 7.4: return R_SO
    if z <= 14.9: return R_SO - (R_SO - 0.80) * (z - 7.4) / 7.5
    if z <= 18.6: return 0.80 - (0.80 - 0.16) * ((z - 14.9) / 3.7) ** 0.85
    return max(0.0, 0.16 * (1 - (z - 18.6) / (Z_SO - 18.6)))

def core_r(z):
    if z <= Z_WAIST - 0.3: return R_CORE_LO
    if z <= Z_SHOULDER:
        u = (z - Z_WAIST + 0.3) / (Z_SHOULDER - Z_WAIST + 0.3); return R_CORE_LO + (R_CORE_HI - R_CORE_LO) * (u * u * (3 - 2 * u))
    return R_CORE_HI

def build(col=None, name='R7', variant='ps'):
    col = col or bpy.context.scene.collection
    root = bpy.data.objects.new(name, None); col.objects.link(root)
    def add(o):
        col.objects.link(o); o.parent = root; return o
    skin = C.weather(C.mat('R7_Skin', (0.70, 0.70, 0.66), 0.42, 0.15), scale=1.2, amount=0.22, dark=(0.45, 0.45, 0.42), soot_z=3.0)
    ring = C.mat('R7_Ring', (0.30, 0.30, 0.29), 0.5, 0.4)
    dark = C.mat('R7_Dark', (0.06, 0.06, 0.06), 0.55, 0.3)
    noz = C.mat('R7_Nozzle', (0.12, 0.11, 0.10), 0.4, 0.85)
    # ---- core (Block A)
    zs = [k * 0.25 for k in range(int((Z_WAIST - 0.3) / 0.25))] + [Z_WAIST - 0.3 + (Z_SHOULDER - Z_WAIST + 0.3) * k / 16 for k in range(17)] + \
         [Z_SHOULDER + (Z_TOP_TANK - Z_SHOULDER) * k / 10 for k in range(1, 11)]
    core = add(C.lathe(name + '_Core', [(core_r(z), z) for z in zs])); core.data.materials.append(skin)
    nose_z0 = Z_TOP_TANK + 0.27
    neck = add(C.lathe(name + '_Neck', [(R_CORE_HI, Z_TOP_TANK), (R_CORE_HI + 0.02, Z_TOP_TANK + 0.03), (R_CORE_HI + 0.02, nose_z0 - 0.03), (R_CORE_HI, nose_z0)]))
    neck.data.materials.append(ring)
    if variant == 'ps':                        # PS-1 fairing: plain cone, blunt tip
        cone = [(R_CORE_HI * (1 - k / 20) + 0.06 * (k / 20), nose_z0 + (H_TOT - 0.08 - nose_z0) * k / 20) for k in range(21)] + [(0.0, H_TOT)]
    else:                                      # 8K71 warhead: long blunted cone + skirt
        cone = [(R_CORE_HI - 0.25 * (k / 4), nose_z0 + 0.6 * k / 4) for k in range(5)] + \
               [(1.225 * (1 - k / 20) + 0.15 * (k / 20), nose_z0 + 0.6 + (H_TOT - 0.75 - nose_z0) * k / 20) for k in range(1, 21)] + [(0.0, H_TOT - 0.5)]
    fair = add(C.lathe(name + '_Fairing', cone)); fair.data.materials.append(skin)
    for z in (Z_SHOULDER + 0.1, 23.2, Z_TOP_TANK - 0.02):
        r = core_r(z); add(C.lathe(name + '_CRing', [(r + 0.004, z - 0.04), (r + 0.014, z - 0.02), (r + 0.014, z + 0.02), (r + 0.004, z + 0.04)])).data.materials.append(ring)
    # waist ring with the four strap-on thrust balls
    add(C.lathe(name + '_Waist', [(R_CORE_LO + 0.01, Z_WAIST - 0.35), (R_CORE_LO + 0.06, Z_WAIST - 0.3), (R_CORE_LO + 0.06, Z_WAIST + 0.1), (R_CORE_LO + 0.01, Z_WAIST + 0.15)])).data.materials.append(ring)
    # core engine (RD-108): 4 main chambers in a square + 4 verniers between the strap-ons
    for i, (sx, sy) in enumerate(((1, 1), (1, -1), (-1, 1), (-1, -1))):
        n = add(C.nozzle(f'{name}_A_Main{i}', -0.55, 0.36, 1.05, noz)); n.location = (0.42 * sx, 0.42 * sy, 0)
    for i, az in enumerate((45, 135, 225, 315)):
        a = math.radians(az); n = add(C.nozzle(f'{name}_A_Vern{i}', -0.45, 0.14, 0.7, noz)); n.location = (0.92 * math.cos(a), 0.92 * math.sin(a), 0)
    add(C.lathe(name + '_ASkirt', [(R_CORE_LO * 0.98, -0.05), (R_CORE_LO, 0.0), (R_CORE_LO, 0.4)])).data.materials.append(dark)
    # ---- strap-ons
    for k, az in enumerate((0, 90, 180, 270)):
        a = math.radians(az); ux, uy = math.cos(a), math.sin(a)
        def centre(z, ux=ux, uy=uy):
            c = R_CORE_LO + 0.03 + so_r(z) if z < Z_WAIST - 0.6 else R_CORE_LO + 0.03 + so_r(z) + (z - Z_WAIST + 0.6) * 0.15
            return (c * ux, c * uy)
        zs = [i * 0.2 for i in range(int(18.6 / 0.2))] + [18.6 + (Z_SO - 18.6) * i / 8 for i in range(9)]
        b = add(C.lathe(f'{name}_SO{k}', [(so_r(z), z) for z in zs], 96, centre)); b.data.materials.append(skin)
        for z in (2.75, 3.55, 6.3, 7.1):       # joint rings (drawing)
            r = so_r(z); rr = add(C.lathe(f'{name}_SORing{k}', [(r + 0.003, z - 0.035), (r + 0.012, z - 0.015), (r + 0.012, z + 0.015), (r + 0.003, z + 0.035)], 96, centre))
            rr.data.materials.append(ring)
        cx, cy = centre(0.0)
        tx, ty = -uy, ux                        # tangential direction
        for i, (s1, s2) in enumerate(((1, 1), (1, -1), (-1, 1), (-1, -1))):   # RD-107: 2x2 main
            n = add(C.nozzle(f'{name}_SO{k}_Main{i}', -0.55, 0.34, 1.0, noz))
            n.location = (cx + 0.40 * (s1 * ux + s2 * tx), cy + 0.40 * (s1 * uy + s2 * ty), 0)
        for i, s in enumerate((1, -1)):          # 2 verniers, outboard, left/right
            n = add(C.nozzle(f'{name}_SO{k}_Vern{i}', -0.45, 0.13, 0.65, noz))
            n.location = (cx + 1.05 * ux + 0.75 * s * tx, cy + 1.05 * uy + 0.75 * s * ty, 0)
            f = add(C.cyl(f'{name}_SO{k}_VFair{i}', (n.location.x, n.location.y, 0.0), (n.location.x, n.location.y, 0.9), 0.2, skin, 24, 0.05))
        add(C.lathe(f'{name}_SO{k}_Skirt', [(R_SO * 0.97, -0.05), (R_SO, 0.0), (R_SO, 0.35)], 96, centre)).data.materials.append(dark)
        # outboard stabiliser fin (triangle) with an air rudder trailing edge
        import bmesh
        bm = bmesh.new(); th = 0.05; pts = [(R_SO - 0.05, 0.25), (R_SO + 1.37, 0.25), (R_SO + 1.37, 0.55), (R_SO - 0.05, 2.1)]
        vs = [bm.verts.new((cx + r * ux + s * th * tx, cy + r * uy + s * th * ty, z)) for s in (-1, 1) for r, z in pts]
        bm.faces.new(vs[:4][::-1]); bm.faces.new(vs[4:])
        for i in range(4): j = (i + 1) % 4; bm.faces.new((vs[i], vs[j], vs[4 + j], vs[4 + i]))
        me = bpy.data.meshes.new(f'{name}_Fin{k}'); bm.to_mesh(me); bm.free()
        fo = add(bpy.data.objects.new(f'{name}_Fin{k}', me)); fo.data.materials.append(skin)
        # cable raceway down the outboard side
        add(C.cyl(f'{name}_SO{k}_Race', (cx + (R_SO + 0.06) * ux, cy + (R_SO + 0.06) * uy, 0.5), (cx + (R_SO + 0.06) * ux, cy + (R_SO + 0.06) * uy, 7.3), 0.07, ring, 12))
    return root
