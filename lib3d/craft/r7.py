"""R-7 8K71PS (Sputnik launcher, 4 Oct 1957) — procedural Blender model from lib3d/craft/REFERENCES.md section 3,
profiles scaled from the period drawing Sputnik_rocket.jpg (0.0308 m/px). Variant 'icbm' swaps the PS fairing for the
8K71 warhead cone (used for the 21 Aug 1957 flight). Variant 'soyuz' = its descendant Soyuz-2.1a with a crewed Soyuz MS
(see _soyuz_top: lattice interstage, Block I, fairing, grid fins, escape tower; ~46 m).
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
    if variant == 'soyuz':                     # Soyuz-2.1a crewed (Soyuz MS): truss, Block I, fairing with grid fins, SAS tower
        _soyuz_top(add, nose_z0, ring, dark, name)
        cone = None
    elif variant == 'vostok':                  # Vostok-K 8K72K (12 Apr 1961): truss, Block E, adapter, Vostok fairing (~38.4 m)
        _vostok_top(add, nose_z0, ring, dark, name)
        cone = None
    elif variant == 'ps':                      # PS-1 fairing: plain cone, blunt tip
        cone = [(R_CORE_HI * (1 - k / 20) + 0.06 * (k / 20), nose_z0 + (H_TOT - 0.08 - nose_z0) * k / 20) for k in range(21)] + [(0.0, H_TOT)]
    else:                                      # 8K71 warhead: long blunted cone + skirt
        cone = [(R_CORE_HI - 0.25 * (k / 4), nose_z0 + 0.6 * k / 4) for k in range(5)] + \
               [(1.225 * (1 - k / 20) + 0.15 * (k / 20), nose_z0 + 0.6 + (H_TOT - 0.75 - nose_z0) * k / 20) for k in range(1, 21)] + [(0.0, H_TOT - 0.5)]
    if cone: fair = add(C.lathe(name + '_Fairing', cone)); fair.data.materials.append(skin)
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


# ---- Soyuz-2.1a / Soyuz MS upper part [E from public dimensions: Block I 2.66 m x 6.7 m, fairing 2.96 m, total ~46 m;
#      the core and strap-ons keep the R-7 shapes (the real Soyuz core is ~1.2 m longer: not modelled)]
Z_TRUSS, R_BI, L_BI = 1.05, 1.33, 6.7
def _soyuz_top(add, z0, ring, dark, name):
    white = C.weather(C.mat('Soyuz_White', (0.86, 0.86, 0.84), 0.38, 0.05), scale=1.5, amount=0.12, dark=(0.70, 0.70, 0.68))
    grey = C.weather(C.mat('Soyuz_Grey', (0.62, 0.63, 0.62), 0.45, 0.1), scale=1.2, amount=0.18, dark=(0.42, 0.42, 0.41))
    truss = C.mat('Soyuz_Truss', (0.10, 0.10, 0.10), 0.5, 0.6)
    # lattice interstage: 12 struts in a zig-zag between two rings (Block I fires through it)
    zt0, zt1 = z0, z0 + Z_TRUSS
    add(C.lathe(name + '_TrussRing0', [(R_CORE_HI - 0.05, zt0), (R_CORE_HI, zt0), (R_CORE_HI, zt0 + 0.12), (R_CORE_HI - 0.05, zt0 + 0.12)])).data.materials.append(truss)
    add(C.lathe(name + '_TrussRing1', [(R_BI - 0.05, zt1 - 0.12), (R_BI, zt1 - 0.12), (R_BI, zt1), (R_BI - 0.05, zt1)])).data.materials.append(truss)
    for k in range(12):
        a0 = 2 * math.pi * k / 12; a1 = a0 + math.pi / 12 * (1 if k % 2 else -1)
        p0 = (R_CORE_HI * 0.97 * math.cos(a0), R_CORE_HI * 0.97 * math.sin(a0), zt0 + 0.1); p1 = (R_BI * 0.97 * math.cos(a1), R_BI * 0.97 * math.sin(a1), zt1 - 0.1)
        add(C.cyl(f'{name}_Strut{k}', p0, p1, 0.045, truss, 8))
    add(C.nozzle(name + '_BI_Engine', zt0 + 0.25, 0.42, 0.75, bpy.data.materials['R7_Nozzle']))
    # Block I (third stage)
    zb0, zb1 = zt1, zt1 + L_BI
    bi = add(C.lathe(name + '_BlockI', [(R_BI, zb0), (R_BI, zb1)])); bi.data.materials.append(grey)
    for z in (zb0 + 0.05, zb0 + 2.6, zb1 - 0.05):
        add(C.lathe(name + '_BIRing', [(R_BI + 0.004, z - 0.04), (R_BI + 0.014, z - 0.02), (R_BI + 0.014, z + 0.02), (R_BI + 0.004, z + 0.04)])).data.materials.append(ring)
    # payload fairing: adapter flare, cylinder, two-angle cone, SAS tower with its nozzle ring and tip
    RF = 1.48; zf0 = zb1; zf1 = zf0 + 0.45; zf2 = zf1 + 5.2; zf3 = zf2 + 2.4
    prof = [(R_BI, zf0), (RF, zf1), (RF, zf2)] + [(RF - (RF - 0.62) * (k / 8), zf2 + (zf3 - zf2) * k / 8) for k in range(1, 9)]
    fz = add(C.lathe(name + '_SoyuzFairing', prof)); fz.data.materials.append(white)
    add(C.lathe(name + '_FSeam', [(RF + 0.004, zf1 + 0.8 - 0.03), (RF + 0.012, zf1 + 0.8), (RF + 0.004, zf1 + 0.8 + 0.03)])).data.materials.append(ring)
    for k in range(4):                         # grid fins, folded flat against the fairing
        a = math.radians(45 + 90 * k); ux, uy = math.cos(a), math.sin(a); tx, ty = -uy, ux
        import bmesh
        bm = bmesh.new(); w, h, t = 0.55, 1.25, 0.08; zc = zf1 + 0.35
        vs = [bm.verts.new(((RF + d) * ux + s * w * tx, (RF + d) * uy + s * w * ty, zc + e * h)) for d in (0.0, t) for s in (-1, 1) for e in (0, 1)]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): bm.faces.new([vs[i] for i in f])
        me = bpy.data.meshes.new(f'{name}_GridFin{k}'); bm.to_mesh(me); bm.free(); fo = add(bpy.data.objects.new(f'{name}_GridFin{k}', me)); fo.data.materials.append(grey)
    zs0 = zf3; zs1 = zs0 + 4.6; zt = zs1 + 1.4
    tower = add(C.lathe(name + '_SAS', [(0.62, zs0), (0.42, zs0 + 0.5), (0.36, zs1 - 1.2), (0.42, zs1 - 1.0), (0.42, zs1 - 0.4), (0.30, zs1), (0.16, zs1 + 0.6), (0.10, zt - 0.3), (0.0, zt)]))
    tower.data.materials.append(white)
    for k in range(6):                         # escape-motor nozzles canted out
        a = 2 * math.pi * k / 6; n = add(C.nozzle(f'{name}_SASNoz{k}', 0.0, 0.08, 0.22, dark)); n.location = (0.40 * math.cos(a), 0.40 * math.sin(a), zs1 - 0.95)
    return zt


# ---- Vostok-K (8K72K) upper part, REFERENCES.md section 6 [E: truss height + strut count from photos; fairing profile
#      from the VDNKh replica; core kept at the 8K71PS length, so the total is ~37.9 m against 38.36 m real]
def _vostok_top(add, z0, ring, dark, name):
    white = C.weather(C.mat('VKK_White', (0.84, 0.84, 0.82), 0.4, 0.05), scale=1.5, amount=0.14, dark=(0.66, 0.66, 0.64))
    grey = C.weather(C.mat('VKK_Grey', (0.64, 0.65, 0.63), 0.45, 0.12), scale=1.2, amount=0.18, dark=(0.44, 0.44, 0.43))
    truss = C.mat('VKK_Truss', (0.12, 0.12, 0.12), 0.5, 0.6)
    RE, LE, HT = 1.28, 2.84, 1.35                  # Block E radius (2.56 m), length; truss height
    zt0, zt1 = z0, z0 + HT
    add(C.lathe(name + '_VTRing0', [(R_CORE_HI - 0.06, zt0), (R_CORE_HI - 0.01, zt0), (R_CORE_HI - 0.01, zt0 + 0.1), (R_CORE_HI - 0.06, zt0 + 0.1)])).data.materials.append(truss)
    add(C.lathe(name + '_VTRing1', [(RE - 0.05, zt1 - 0.1), (RE, zt1 - 0.1), (RE, zt1), (RE - 0.05, zt1)])).data.materials.append(truss)
    for k in range(16):                            # open tube lattice: the third stage lights inside it before core cutoff
        a0 = 2 * math.pi * k / 16; a1 = a0 + math.pi / 16 * (1 if k % 2 else -1)
        p0 = ((R_CORE_HI - 0.04) * math.cos(a0), (R_CORE_HI - 0.04) * math.sin(a0), zt0 + 0.08); p1 = ((RE - 0.03) * math.cos(a1), (RE - 0.03) * math.sin(a1), zt1 - 0.08)
        add(C.cyl(f'{name}_VStrut{k}', p0, p1, 0.04, truss, 8))
    add(C.nozzle(name + '_RD0109', zt0 + 0.12, 0.37, 0.95, bpy.data.materials['R7_Nozzle']))
    for k in range(4):                             # 4 steering nozzles
        a = math.radians(45 + 90 * k); n = add(C.nozzle(f'{name}_VSteer{k}', zt0 + 0.45, 0.07, 0.3, bpy.data.materials['R7_Nozzle']))
        n.location = (0.78 * math.cos(a), 0.78 * math.sin(a), 0)
    zb0, zb1 = zt1, zt1 + LE
    add(C.lathe(name + '_BlockE', [(RE, zb0), (RE, zb1)])).data.materials.append(grey)
    for z in (zb0 + 0.05, zb0 + 1.3, zb1 - 0.05):
        add(C.lathe(name + '_BERing', [(RE + 0.004, z - 0.04), (RE + 0.014, z - 0.02), (RE + 0.014, z + 0.02), (RE + 0.004, z + 0.04)])).data.materials.append(ring)
    RF = 1.35; za = zb1 + 0.55; zc = za + 2.9; ztip = zc + 3.7
    prof = [(RE, zb1), (RF, za), (RF, zc)] + [(RF * math.cos(math.pi / 2 * k / 14) ** 0.9 * (1 - 0.12 * k / 14) + 0.0, zc + (ztip - zc) * math.sin(math.pi / 2 * k / 14)) for k in range(1, 15)]
    prof[-1] = (0.0, ztip)
    f = add(C.lathe(name + '_VFairing', prof)); f.data.materials.append(white)
    add(C.lathe(name + '_VFSeam', [(RF + 0.004, za - 0.03), (RF + 0.012, za), (RF + 0.004, za + 0.03)])).data.materials.append(ring)
    # round window in the fairing over the ejection hatch (closed by a cover; dark disc)
    import bmesh
    from mathutils import Vector
    zc0 = za + 1.9
    w = add(C.lathe(name + '_VFWin', [(0.0, 0.0), (0.45, 0.0), (0.48, -0.01)], 64)); w.data.materials.append(dark)
    w.location = (RF + 0.006, 0, zc0); w.rotation_mode = 'QUATERNION'; w.rotation_quaternion = Vector((1, 0, 0)).to_track_quat('Z', 'Y')
    return ztip
