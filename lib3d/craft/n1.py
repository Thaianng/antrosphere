"""N1-L3 (11A52) Soviet moon rocket, 1969 flight configuration (vehicles 3L, 21 Feb 1969, and 5L, 3 Jul 1969).
Procedural Blender model; numbers and sources in lib3d/craft/REFERENCES.md section 10, reference photos in craft/ref/n1/.
Local frame (metres): z up the axis, z = 0 at the bottom lip of the Block A aft skirt (outer NK-15 nozzle exits),
escape-tower tip at 105.3. Azimuth 0 = +X.

    import n1
    root = n1.build()                                   # Empty parenting everything (stack ~105.3 m, base 16.9 m)
    root = n1.build(engines_lit='all')                  # or [0, 1, 2], 'outer', 'inner', {idx: strength}, '0;1;24'
    root = n1.build(split=True)                         # parts under Empties N1_Stage_A / _B / _V / _L3 (staging)
    root = n1.build(scheme='3l')                        # '5l' (default, light grey) | '3l' (khaki-grey) | '7l' (1972 white)
    eng  = n1.build_engine('nk15')                      # one engine at true scale, exit plane z = 0 (also 'nk15v', 'nk21', 'f1')
    n1.add_plume(n1.engine_anchor(root, 7), strength=1) # light one engine later (per-engine exhaust helper)

Engine indexing (Block A, 30 x NK-15): outer ring 0-23 at radius 6.67 m, engine i at azimuth -15*i deg, i.e. starting
at +X and running CLOCKWISE seen from above (counter-clockwise when you look up at the base from below); inner ring
24-29 at radius 2.33 m, engine 24+k at azimuth -60*k deg (engine 24 also on +X). Every engine has an Empty
'N1_EngA_NN' at the centre of its nozzle exit whose local +Z points down the exhaust; Block B: 'N1_EngB_N' (8 x NK-15V),
Block V: 'N1_EngV_N' (4 x NK-21). engine_xy(i) gives the (x, y) of engine i.
Estimated parts [E]: ring radii and the skirt/body cone breaks (scaled from photos), truss heights and bay counts,
fairing (air-duct) count and size, grid-fin size and azimuths, NK-15V/NK-21 nozzle sizes, shroud/SAS profile."""
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path: sys.path.insert(0, HERE)
import common as C

SEG = 192
H_TOT = 105.3
# stations (z) and radii (REFERENCES.md section 10)
R_BASE, Z_SKIRT, R_SKIRT_TOP = 8.44, 3.2, 7.25          # 16.875 m lip; skirt flare up to the grid-fin hinge line
Z_A_TOP, R_A_TOP = 24.0, 5.22                            # Block A shell top (LOX tank dome rises into the truss)
Z_A, R_B0 = 30.1, 5.15                                   # Block A incl. its truss = 30.1 m; Block B base 10.3 m
Z_B_TOP, R_B1 = 46.2, 3.70                               # Block B shell top (7.3-7.4 m)
Z_B, R_V0 = 50.6, 3.75                                   # Block B incl. truss = 20.5 m; Block V base (7.5 m)
Z_V, R_V1 = 61.7, 2.95                                   # Block V top = L3 shroud base, 5.9 m
Z_SHR_CYL, Z_SHR_K, R_SHR_K, Z_SHR_TOP = 81.1, 91.3, 1.70, 94.0
Z_L3_PAINT = 65.0                                        # white paint starts here (3L/1M1 photos) [E]
R_OUT, R_IN = 6.67, 2.33                                 # NK-15 ring radii (base photo, nozzle exit as the scale)
NK15_EXIT = 0.745                                        # 1.49 m exit (NK-33 / NK-15 casing diameter)

def engine_xy(i):
    """(x, y) of Block A engine i (0-23 outer, 24-29 inner)."""
    if i < 24: a = math.radians(-15.0 * i); r = R_OUT
    else: a = math.radians(-60.0 * (i - 24)); r = R_IN
    return r * math.cos(a), r * math.sin(a)

def a_radius(z):
    """outer radius of Block A's shell (skirt flare + cone)."""
    if z <= Z_SKIRT:
        u = z / Z_SKIRT; return R_BASE + (R_SKIRT_TOP - R_BASE) * (u + 0.08 * math.sin(math.pi * u))
    return R_SKIRT_TOP + (R_A_TOP - R_SKIRT_TOP) * (z - Z_SKIRT) / (Z_A_TOP - Z_SKIRT)

def b_radius(z): return R_B0 + (R_B1 - R_B0) * (z - Z_A) / (Z_B_TOP - Z_A)
def v_radius(z): return R_V0 + (R_V1 - R_V0) * (z - Z_B) / (Z_V - Z_B)

# ------------------------------------------------------------------ materials
SCHEMES = {   # body, L3 shroud, truss, dark bands  (REFERENCES.md 10, "Paint")
    '5l': ((0.60, 0.61, 0.58), (0.80, 0.80, 0.78), (0.40, 0.41, 0.39), (0.34, 0.35, 0.33)),
    '3l': ((0.33, 0.33, 0.25), (0.80, 0.80, 0.77), (0.26, 0.26, 0.21), (0.24, 0.24, 0.19)),
    '7l': ((0.74, 0.76, 0.74), (0.80, 0.81, 0.79), (0.30, 0.31, 0.30), (0.52, 0.53, 0.51)),
}

def _skin(name, col, stringers=240, panel=1.6, rough=0.5, soot_z=None, dark=None):
    """painted aluminium: grime + optional soot near the base, bump of longitudinal stringers (count round the axis)
    and circumferential panel seams every `panel` metres. Object coordinates, so it works on any lathe."""
    m = C.weather(C.mat(name, col, rough, 0.1), scale=0.25, amount=0.22,
                  dark=dark or tuple(c * 0.72 for c in col), soot_z=soot_z)
    nt = m.node_tree; N, L = nt.nodes, nt.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    at = N.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; L.new(sep.outputs['Y'], at.inputs[0]); L.new(sep.outputs['X'], at.inputs[1])
    mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = stringers; L.new(at.outputs[0], mu.inputs[0])
    sn = N.new('ShaderNodeMath'); sn.operation = 'SINE'; L.new(mu.outputs[0], sn.inputs[0])
    sq = N.new('ShaderNodeMath'); sq.operation = 'POWER'; sq.inputs[1].default_value = 6.0
    ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(sn.outputs[0], ab.inputs[0]); L.new(ab.outputs[0], sq.inputs[0])
    sz = N.new('ShaderNodeMath'); sz.operation = 'MULTIPLY'; sz.inputs[1].default_value = math.pi / panel; L.new(sep.outputs['Z'], sz.inputs[0])
    cz = N.new('ShaderNodeMath'); cz.operation = 'SINE'; L.new(sz.outputs[0], cz.inputs[0])
    az = N.new('ShaderNodeMath'); az.operation = 'ABSOLUTE'; L.new(cz.outputs[0], az.inputs[0])
    sm = N.new('ShaderNodeMath'); sm.operation = 'LESS_THAN'; sm.inputs[1].default_value = 0.04; L.new(az.outputs[0], sm.inputs[0])
    ad = N.new('ShaderNodeMath'); ad.operation = 'SUBTRACT'; L.new(sq.outputs[0], ad.inputs[0]); L.new(sm.outputs[0], ad.inputs[1])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35; bp.inputs['Distance'].default_value = 0.01
    L.new(ad.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m

def _mats(scheme):
    body, shroud, truss, band = SCHEMES.get(scheme, SCHEMES['5l'])
    M = {}
    M['skinA'] = _skin('N1_SkinA', body, 300, 1.6, soot_z=6.0)
    M['skinB'] = _skin('N1_SkinB', body, 220, 1.6)
    M['skinV'] = _skin('N1_SkinV', body, 160, 1.4)
    M['band'] = _skin('N1_Band', band, 300, 0.8)
    M['shroud'] = _skin('N1_Shroud', shroud, 180, 2.2, rough=0.42)
    M['truss'] = C.mat('N1_Truss', truss, 0.5, 0.55)
    M['dome'] = C.weather(C.mat('N1_Dome', (0.82, 0.83, 0.82), 0.35, 0.3), scale=1.0, amount=0.2, dark=(0.5, 0.5, 0.5))
    M['heat'] = C.weather(C.mat('N1_HeatShield', (0.06, 0.055, 0.05), 0.85, 0.0), scale=0.6, amount=0.3, dark=(0.12, 0.11, 0.1))
    M['frame'] = C.mat('N1_BaseFrame', (0.42, 0.42, 0.40), 0.55, 0.5)
    M['noz'] = C.mat('N1_Nozzle', (0.11, 0.10, 0.09), 0.42, 0.85)
    M['nozin'] = C.mat('N1_NozzleIn', (0.03, 0.028, 0.025), 0.7, 0.3)
    M['grid'] = C.mat('N1_GridFin', (0.30, 0.31, 0.30), 0.45, 0.7)
    M['red'] = C.mat('N1_Red', (0.45, 0.05, 0.03), 0.5)
    return M

def _glow_mat(name, strength=40.0):
    """nozzle throat glow for a lit engine."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (1.0, 0.62, 0.28, 1); e.inputs['Strength'].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs['Surface'])
    return m

def _plume_mat(name, length, r_exit, strength):
    """kerolox sea-level plume as an emissive VOLUME (no surface, so no tube edges): hot yellow-white core at the exit,
    orange further down, brightness falling along the local +Z and outward from the axis."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
    for n in list(N): N.remove(n)
    out = N.new('ShaderNodeOutputMaterial'); tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ')
    L.new(tc.outputs['Object'], sep.inputs[0])
    def op(kind, a, b=None, va=None, vb=None):
        n = N.new('ShaderNodeMath'); n.operation = kind
        if a is not None: L.new(a, n.inputs[0])
        else: n.inputs[0].default_value = va
        if b is not None: L.new(b, n.inputs[1])
        elif vb is not None: n.inputs[1].default_value = vb
        return n.outputs[0]
    t = N.new('ShaderNodeMapRange'); t.inputs['From Max'].default_value = length; L.new(sep.outputs['Z'], t.inputs['Value']); t = t.outputs[0]
    rho = op('SQRT', op('ADD', op('MULTIPLY', sep.outputs['X'], sep.outputs['X']), op('MULTIPLY', sep.outputs['Y'], sep.outputs['Y'])))
    rz = op('MULTIPLY', op('ADD', op('MULTIPLY', op('SQRT', t), None, vb=0.9), op('MULTIPLY', op('MULTIPLY', t, t), None, vb=0.9)), None, vb=r_exit)
    rz = op('ADD', rz, None, vb=0.95 * r_exit)
    q = op('DIVIDE', rho, rz)                                    # 0 on the axis, 1 at the plume edge
    radial = op('POWER', op('MAXIMUM', op('SUBTRACT', None, q, va=1.0), None, vb=0.0), None, vb=1.5)
    along = op('POWER', op('SUBTRACT', None, t, va=1.0), None, vb=2.0)
    core = op('ADD', along, op('MULTIPLY', op('POWER', op('SUBTRACT', None, op('MINIMUM', op('MULTIPLY', t, None, vb=8.0), None, vb=1.0), va=1.0), None, vb=2.0), None, vb=3.0))
    ramp = N.new('ShaderNodeValToRGB'); L.new(t, ramp.inputs['Fac'])
    cr = ramp.color_ramp; cr.elements[0].color = (1.0, 0.92, 0.70, 1); cr.elements[1].position = 1.0; cr.elements[1].color = (0.85, 0.22, 0.03, 1)
    cr.elements.new(0.22).color = (1.0, 0.58, 0.18, 1)
    em = N.new('ShaderNodeEmission'); L.new(ramp.outputs['Color'], em.inputs['Color'])
    L.new(op('MULTIPLY', op('MULTIPLY', radial, core), None, vb=6.0 * strength / max(r_exit, 0.2)), em.inputs['Strength'])
    L.new(em.outputs[0], out.inputs['Volume'])
    return m

# ------------------------------------------------------------------ helpers
def _link(o, parent, col):
    col.objects.link(o); o.parent = parent; return o

def _lathe(name, prof, mat, parent, col, segs=SEG):
    o = C.lathe(name, prof, segs); o.data.materials.append(mat); return _link(o, parent, col)

def _cyl(name, a, b, r, mat, parent, col, verts=8, r2=None):
    o = C.cyl(name, a, b, r, mat, verts, r2); return _link(o, parent, col)

def _box(name, centre, size, rot_z, mat, parent, col, bevel=0.0):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.data.materials.append(mat); _link(o, parent, col)
    o.scale = size; o.location = centre; o.rotation_euler = (0, 0, rot_z)
    if bevel: bv = o.modifiers.new('bev', 'BEVEL'); bv.width = bevel; bv.segments = 3
    return o

def _ring(name, r, z, h, d, mat, parent, col, segs=SEG):
    """proud joint ring of height h standing out d from radius r."""
    return _lathe(name, [(r - 0.01, z - h / 2), (r + d, z - h / 2 + 0.02), (r + d, z + h / 2 - 0.02), (r - 0.01, z + h / 2)], mat, parent, col, segs)

def _truss(tag, z0, r0, z1, r1, bays, tiers, mat, parent, col, rs=0.07):
    """zig-zag tube lattice between two rings (N1 inter-stage 'fire-in-the-hole' adapters), with box rings at each level."""
    levels = [z0 + (z1 - z0) * k / tiers for k in range(tiers + 1)]
    rad = lambda z: r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    for k, z in enumerate(levels):
        h = 0.26 if k in (0, tiers) else 0.16; r = rad(z)
        _lathe(f'N1_{tag}_Ring{k}', [(r - 0.12, z - h / 2), (r, z - h / 2), (r, z + h / 2), (r - 0.12, z + h / 2), (r - 0.12, z - h / 2)], mat, parent, col, 96)
    for t in range(tiers):
        za, zb = levels[t], levels[t + 1]
        for k in range(bays):
            a0 = 2 * math.pi * k / bays; a1 = 2 * math.pi * (k + 0.5) / bays; a2 = 2 * math.pi * (k + 1) / bays
            ra, rb = rad(za) - 0.08, rad(zb) - 0.08
            p0 = (ra * math.cos(a0), ra * math.sin(a0), za + 0.1); p1 = (rb * math.cos(a1), rb * math.sin(a1), zb - 0.1)
            p2 = (ra * math.cos(a2), ra * math.sin(a2), za + 0.1)
            _cyl(f'N1_{tag}_S{t}_{k}a', p0, p1, rs, mat, parent, col); _cyl(f'N1_{tag}_S{t}_{k}b', p1, p2, rs, mat, parent, col)

def _bell_prof(r_exit, length, r_throat):
    p = []
    for k in range(15):
        u = k / 14; p.append((r_throat + (r_exit - r_throat) * (1 - u) ** 0.6, length * u))   # bell: fast growth past the throat
    return p

def _nozzle(name, x, y, z_exit, r_exit, length, M, parent, col, lit=0.0, r_throat=None):
    """bell (outer wall), dark inner wall and a throat plug that glows when lit. Returns the anchor Empty."""
    rt = r_throat or r_exit * 0.30
    prof = [(r, z + z_exit) for r, z in _bell_prof(r_exit, length, rt)]
    o = _lathe(name + '_Bell', prof, M['noz'], parent, col, 64); o.location = (x, y, 0)
    s = o.modifiers.new('Wall', 'SOLIDIFY'); s.thickness = 0.025; s.offset = 1.0
    lip = _lathe(name + '_Lip', [(r_exit + 0.03, z_exit), (r_exit + 0.03, z_exit + 0.06), (r_exit, z_exit + 0.08)], M['noz'], parent, col, 64)
    lip.location = (x, y, 0)
    plug = _lathe(name + '_Throat', [(0.0, z_exit + length * 0.98), (rt * 1.02, z_exit + length * 0.98)], M['nozin'], parent, col, 32)
    plug.location = (x, y, 0)
    if lit:
        plug.data.materials[0] = _glow_mat(name + '_Glow', 40.0 * lit)
    e = bpy.data.objects.new(name, None); e.empty_display_size = r_exit; _link(e, parent, col)
    e.location = (x, y, z_exit); e.rotation_euler = (math.pi, 0, 0)          # local +Z = down the exhaust
    e['r_exit'] = r_exit
    return e

def add_plume(anchor, length=None, strength=1.0, col=None):
    """Exhaust plume on an engine anchor Empty (N1_EngA_NN etc.): emissive lathe along the anchor's local +Z, plus a
    point light just below the exit so the plume lights the base. Returns the plume object; animate its scale/visibility
    (or the material's strength) to light engines one by one."""
    col = col or bpy.context.scene.collection
    r = anchor.get('r_exit', NK15_EXIT); L_ = length or r * 26
    prof = [(0.0, -0.02)] + [(r * (0.95 + 0.9 * math.sqrt(u) + 0.9 * u * u), L_ * u) for u in [k / 24 for k in range(25)]] + [(0.0, L_ * 1.02)]
    p = C.lathe(anchor.name + '_Plume', prof, 48); p.data.materials.append(_plume_mat(anchor.name + '_PlumeM', L_, r, strength))
    col.objects.link(p); p.parent = anchor
    p.visible_shadow = False
    try: p.visible_volume_scatter = False
    except AttributeError: pass
    ld = bpy.data.lights.new(anchor.name + '_Light', 'POINT'); ld.energy = 6.0e3 * strength; ld.color = (1.0, 0.6, 0.3)
    ld.shadow_soft_size = r * 1.5
    lo = bpy.data.objects.new(anchor.name + '_Light', ld); col.objects.link(lo); lo.parent = anchor; lo.location = (0, 0, r * 2.5)
    return p

def engine_anchor(root, i, block='A'):
    """the anchor Empty of engine i of block 'A' (0-29), 'B' (0-7) or 'V' (0-3) under a built root."""
    nm = f'N1_Eng{block}_{i:02d}' if block == 'A' else f'N1_Eng{block}_{i}'
    for o in root.children_recursive:
        if o.name.split('.')[0] == nm: return o
    raise KeyError(nm)

def _parse_lit(engines_lit):
    if engines_lit in (None, '', 'none'): return {}
    if isinstance(engines_lit, dict): return {int(k): float(v) for k, v in engines_lit.items()}
    if isinstance(engines_lit, str):
        if engines_lit == 'all': return {i: 1.0 for i in range(30)}
        if engines_lit == 'outer': return {i: 1.0 for i in range(24)}
        if engines_lit == 'inner': return {i: 1.0 for i in range(24, 30)}
        return {int(s): 1.0 for s in engines_lit.replace(',', ';').split(';') if s.strip()}
    return {int(i): 1.0 for i in engines_lit}

# ------------------------------------------------------------------ the rocket
def build(col=None, name='N1', scheme='5l', engines_lit=None, plumes=True, split=False, fins='deployed', only=None):
    """Full N1-L3 stack. engines_lit: Block A engines to light (see module doc); plumes=False lights only the throats.
    fins: 'deployed' (horizontal, as flown) or 'stowed' (folded up against the skirt, as during roll-out).
    only: 'nk15' | 'nk15v' | 'nk21' | 'f1' | 'nk15+f1' returns build_engine(...) instead (for look-dev from the CLI)."""
    if only:
        if only == 'nk15+f1': return engine_pair(col)
        return build_engine(only, col)
    if isinstance(split, str): split = split.lower() in ('1', 'true', 'yes')
    if isinstance(plumes, str): plumes = plumes.lower() in ('1', 'true', 'yes')
    col = col or bpy.context.scene.collection
    root = bpy.data.objects.new(name, None); col.objects.link(root)
    M = _mats(scheme); lit = _parse_lit(engines_lit); P = root

    # ---- Block A: skirt flare + cone shell, closed by the LOX-tank dome that rises into the A/B truss
    zs = [Z_SKIRT * k / 16 for k in range(17)] + [Z_SKIRT + (Z_A_TOP - Z_SKIRT) * k / 24 for k in range(1, 25)]
    prof = [(R_BASE - 0.12, 0.0), (R_BASE, 0.06)] + [(a_radius(z), z) for z in zs[1:]]
    _lathe('N1_A_Shell', prof, M['skinA'], P, col)
    _lathe('N1_A_SkirtLip', [(R_BASE - 0.30, 0.0), (R_BASE + 0.005, 0.0), (R_BASE + 0.015, 0.06), (R_BASE - 0.005, 0.14)], M['band'], P, col)
    _ring('N1_A_SkirtRing', a_radius(Z_SKIRT), Z_SKIRT, 0.30, 0.05, M['band'], P, col)
    for z in (9.0, 15.6, 21.0):                                  # circumferential joints (tank girth welds / frames)
        _ring('N1_A_Joint', a_radius(z), z, 0.12, 0.025, M['band'], P, col)
    _ring('N1_A_TopRing', R_A_TOP, Z_A_TOP - 0.15, 0.3, 0.05, M['band'], P, col)
    hd, Rs = 3.9, None                                           # LOX tank top dome above the shell top
    Rs = (R_A_TOP ** 2 + hd ** 2) / (2 * hd); zc = Z_A_TOP + hd - Rs
    dome = [(R_A_TOP - 0.05, Z_A_TOP)] + [(Rs * math.sin(t), zc + Rs * math.cos(t)) for t in
                                          [math.asin((R_A_TOP - 0.05) / Rs) * (1 - k / 20) for k in range(1, 21)]]
    _lathe('N1_A_LOXDome', dome, M['dome'], P, col, 96)

    # 16 air-duct fairings round the lower cone (azimuth 11.25 + 22.5 k), pointed tops (photos of 1M1/3L/7L)
    zf0, zf1 = 7.6, 18.2
    for k in range(16):
        a = math.radians(11.25 + 22.5 * k); ux, uy = math.cos(a), math.sin(a)
        bm = bmesh.new(); w, d = 0.48, 0.55; rows = []
        for j in range(13):
            u = j / 12; z = zf0 + (zf1 - zf0) * u
            taper = 1.0 if u < 0.86 else max(0.05, 1 - (u - 0.86) / 0.14)
            r0 = a_radius(z) - 0.05; pts = []
            for s, dd in ((-1, 0.0), (-1, 0.7), (-0.6, 1.0), (0.6, 1.0), (1, 0.7), (1, 0.0)):
                rr = r0 + d * dd * (taper if dd else 1) * (1 if u > 0.02 else 0.2); ww = w * s * (0.55 + 0.45 * taper)
                pts.append(bm.verts.new((rr * ux - ww * uy, rr * uy + ww * ux, z)))
            rows.append(pts)
        for j in range(12):
            for i in range(5): bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
        bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
        me = bpy.data.meshes.new(f'N1_A_Duct{k}'); bm.to_mesh(me); bm.free()
        o = _link(bpy.data.objects.new(f'N1_A_Duct{k}', me), P, col); o.data.materials.append(M['skinA'])
        for p_ in me.polygons: p_.use_smooth = True
    # cable raceways (2) running up Block A between ducts
    for az in (0.0, 180.0):
        a = math.radians(az)
        p0 = a_radius(Z_SKIRT + 0.6) + 0.07; p1 = a_radius(Z_A_TOP - 0.5) + 0.07
        _cyl('N1_A_Race', (p0 * math.cos(a), p0 * math.sin(a), Z_SKIRT + 0.6), (p1 * math.cos(a), p1 * math.sin(a), Z_A_TOP - 0.5), 0.10, M['skinA'], P, col, 12)

    # ---- base: heat shield with 30 nozzle holes, air-gap frame ring between the two rings, NK-15 nozzles
    zh = 1.10
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=192, radius=R_BASE - 0.3)
    me = bpy.data.meshes.new('N1_HeatShield'); bm.to_mesh(me); bm.free()
    hs = _link(bpy.data.objects.new('N1_HeatShield', me), P, col); hs.location = (0, 0, zh); hs.data.materials.append(M['heat'])
    sol = hs.modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = 0.12
    cutters = []
    for i in range(30):
        x, y = engine_xy(i)
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=NK15_EXIT * 0.62, depth=1.0, location=(x, y, zh))
        c_ = bpy.context.active_object; cutters.append(c_)
    bpy.ops.object.select_all(action='DESELECT')
    for c_ in cutters: c_.select_set(True)
    bpy.context.view_layer.objects.active = cutters[0]; bpy.ops.object.join(); cutter = cutters[0]
    bo = hs.modifiers.new('Holes', 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = cutter; bo.solver = 'EXACT'
    dg = bpy.context.evaluated_depsgraph_get(); hs_eval = hs.evaluated_get(dg)
    new_me = bpy.data.meshes.new_from_object(hs_eval); hs.modifiers.clear(); hs.data = new_me
    bpy.data.objects.remove(cutter, do_unlink=True)
    _lathe('N1_BaseFrame', [(4.85, zh - 0.32), (5.95, zh - 0.32), (5.95, zh), (4.85, zh), (4.85, zh - 0.32)], M['frame'], P, col, 96)
    for k in range(24):                                          # 24 box ribs of the frame (base photo)
        a = math.radians(-7.5 - 15 * k)
        _box('N1_FrameRib', (5.4 * math.cos(a), 5.4 * math.sin(a), zh - 0.25), (1.1, 0.12, 0.5), a, M['frame'], P, col)
    _lathe('N1_CentreBoss', [(0.0, zh - 0.25), (0.9, zh - 0.25), (1.0, zh)], M['heat'], P, col, 64)
    for i in range(30):
        x, y = engine_xy(i); z_exit = 0.0 if i < 24 else 0.20
        e = _nozzle(f'N1_EngA_{i:02d}', x, y, z_exit, NK15_EXIT, 1.75, M, P, col, lit=lit.get(i, 0.0), r_throat=0.19)
        if i in lit and plumes and lit[i] > 0: add_plume(e, strength=lit[i], col=col)
    # 6 pairs of small roll-control nozzles at the skirt lip (3L/5L; RSW n1_a)
    for k in range(6):
        a = math.radians(30 + 60 * k)
        for s in (-1, 1):
            aa = a + s * math.radians(2.2); r = R_BASE - 0.45
            n = _link(C.nozzle(f'N1_Roll{k}{s}', -0.25, 0.11, 0.42, M['noz']), P, col); n.location = (r * math.cos(aa), r * math.sin(aa), 0)
    # 4 lattice grid fins hinged at the skirt top (azimuth 45 + 90 k); deployed = horizontal, stowed = folded up
    for k in range(4):
        _grid_fin(f'N1_GridFin{k}', math.radians(45 + 90 * k), a_radius(Z_SKIRT - 0.35), Z_SKIRT - 0.35, fins, M, P, col)

    # ---- A/B truss (top of Block A) with Block B's eight NK-15V hanging inside
    _truss('ABTruss', Z_A_TOP, R_A_TOP, Z_A, R_B0, 24, 2, M['truss'], P, col, 0.075)
    for k in range(8):
        a = math.radians(22.5 + 45 * k); x, y = 4.05 * math.cos(a), 4.05 * math.sin(a)
        _nozzle(f'N1_EngB_{k}', x, y, 27.0, 0.80, 2.6, M, P, col, r_throat=0.2)
        _cyl(f'N1_EngB_{k}_Ch', (x, y, 29.55), (x, y, Z_A + 0.05), 0.32, M['noz'], P, col, 24)

    # ---- Block B
    _lathe('N1_B_Floor', [(0.0, Z_A + 0.02), (R_B0 - 0.05, Z_A + 0.02)], M['heat'], P, col, 96)
    _lathe('N1_B_Shell', [(b_radius(z), z) for z in [Z_A + (Z_B_TOP - Z_A) * k / 20 for k in range(21)]], M['skinB'], P, col)
    _ring('N1_B_AftRing', R_B0, Z_A + 0.2, 0.4, 0.05, M['band'], P, col)
    for z in (33.6, 40.6):
        _ring('N1_B_Joint', b_radius(z), z, 0.12, 0.025, M['band'], P, col)
    _ring('N1_B_TopRing', R_B1, Z_B_TOP - 0.15, 0.3, 0.05, M['band'], P, col)
    for k in range(8):                                           # 8 fairings on the upper B cone
        _fairing(f'N1_B_Fair{k}', math.radians(22.5 + 45 * k), 37.0, 43.3, b_radius, 0.34, 0.38, M['skinB'], P, col)
    for k in range(4):                                           # stacked equipment boxes (scheme/1M1)
        _box('N1_B_Box', ((b_radius(36 + k * 0.7) + 0.12) * math.cos(math.radians(200)), (b_radius(36 + k * 0.7) + 0.12) * math.sin(math.radians(200)), 36 + k * 0.7),
             (0.35, 0.6, 0.55), math.radians(200), M['band'], P, col, 0.04)
    hd2 = 2.5; Rs2 = (R_B1 ** 2 + hd2 ** 2) / (2 * hd2); zc2 = Z_B_TOP + hd2 - Rs2
    _lathe('N1_B_TopDome', [(R_B1 - 0.05, Z_B_TOP)] + [(Rs2 * math.sin(t), zc2 + Rs2 * math.cos(t)) for t in
            [math.asin((R_B1 - 0.05) / Rs2) * (1 - k / 16) for k in range(1, 17)]], M['dome'], P, col, 96)

    # ---- B/V truss with Block V's four NK-21
    _truss('BVTruss', Z_B_TOP, R_B1, Z_B, R_V0, 16, 2, M['truss'], P, col, 0.06)
    for k in range(4):
        a = math.radians(45 + 90 * k); x, y = 2.45 * math.cos(a), 2.45 * math.sin(a)
        _nozzle(f'N1_EngV_{k}', x, y, 48.85, 0.50, 1.4, M, P, col, r_throat=0.13)
        _cyl(f'N1_EngV_{k}_Ch', (x, y, 50.2), (x, y, Z_B + 0.05), 0.22, M['noz'], P, col, 24)

    # ---- Block V
    _lathe('N1_V_Floor', [(0.0, Z_B + 0.02), (R_V0 - 0.05, Z_B + 0.02)], M['heat'], P, col, 96)
    _lathe('N1_V_Shell', [(v_radius(z), z) for z in [Z_B + (Z_V - Z_B) * k / 12 for k in range(13)]], M['skinV'], P, col)
    _ring('N1_V_AftRing', R_V0, Z_B + 0.2, 0.4, 0.05, M['band'], P, col)
    _ring('N1_V_Joint', v_radius(56.2), 56.2, 0.12, 0.025, M['band'], P, col)
    for k in range(4):
        _fairing(f'N1_V_Fair{k}', math.radians(45 + 90 * k), 53.4, 58.4, v_radius, 0.28, 0.32, M['skinV'], P, col)

    # ---- L3 shroud (Blocks G, D, LK, LOK inside) and the SAS escape tower
    _ring('N1_V_L3Ring', R_V1, Z_V, 0.35, 0.05, M['band'], P, col)
    _lathe('N1_L3Adapter', [(R_V1, Z_V), (R_V1, Z_L3_PAINT)], M['skinV'], P, col)      # grey Block G end of the L3 (photos)
    _ring('N1_L3PaintRing', R_V1, Z_L3_PAINT, 0.10, 0.02, M['band'], P, col)
    prof = [(R_V1, Z_L3_PAINT), (R_V1, Z_SHR_CYL)] + \
           [(R_V1 + (R_SHR_K - R_V1) * k / 10, Z_SHR_CYL + (Z_SHR_K - Z_SHR_CYL) * k / 10) for k in range(1, 11)] + \
           [(R_SHR_K - (R_SHR_K - 0.55) * math.sin(math.pi / 2 * k / 8) ** 0.8, Z_SHR_K + (Z_SHR_TOP - Z_SHR_K) * k / 8) for k in range(1, 9)]
    _lathe('N1_L3Shroud', prof, M['shroud'], P, col)
    for z in (69.0, 74.0, Z_SHR_CYL):
        _ring('N1_L3Seam', R_V1, z, 0.08, 0.015, M['band'] if scheme != '5l' else M['shroud'], P, col)
    for k in range(4):                                            # longitudinal separation seams of the shroud halves/quarters
        a = math.radians(90 * k)
        _cyl('N1_L3Rail', ((R_V1 + 0.01) * math.cos(a), (R_V1 + 0.01) * math.sin(a), Z_V + 0.3), ((R_V1 + 0.01) * math.cos(a), (R_V1 + 0.01) * math.sin(a), Z_SHR_CYL), 0.035, M['band'], P, col)
    sas = [(0.55, Z_SHR_TOP), (0.52, 94.35), (0.40, 94.7), (0.375, 96.0), (0.42, 96.7), (0.52, 97.3), (0.52, 102.1),
           (0.40, 102.5), (0.29, 102.8), (0.29, 103.9), (0.20, 104.4), (0.08, 105.1), (0.0, H_TOT)]
    _lathe('N1_SAS', sas, M['shroud'], P, col, 64)
    _ring('N1_SAS_Red', 0.52, 97.55, 0.35, 0.01, M['red'], P, col, 64)
    for k in range(4):                                            # escape-motor nozzles, canted out
        a = math.radians(45 + 90 * k)
        n = _link(C.nozzle(f'N1_SASNoz{k}', 0.0, 0.11, 0.38, M['noz']), P, col)
        n.location = (0.50 * math.cos(a), 0.50 * math.sin(a), 96.25); n.rotation_euler = (math.radians(-25) * -math.sin(a), math.radians(-25) * math.cos(a), 0)

    if split:
        st = {}
        for nm in ('A', 'B', 'V', 'L3'):
            e = bpy.data.objects.new(f'{name}_Stage_{nm}', None); col.objects.link(e); e.parent = root; st[nm] = e
        for c in [c for c in root.children if not c.name.startswith(f'{name}_Stage_')]:
            if c.type == 'EMPTY' and c.name.startswith('N1_EngB'): c.parent = st['B']; continue
            if c.type == 'EMPTY' and c.name.startswith('N1_EngV'): c.parent = st['V']; continue
            if c.type == 'EMPTY': c.parent = st['A']; continue
            zc = sum((c.matrix_basis @ Vector(v)).z for v in c.bound_box) / 8.0
            if c.name.startswith(('N1_EngB', 'N1_B_Floor')): zc = Z_A + 1
            if c.name.startswith(('N1_EngV', 'N1_V_Floor')): zc = Z_B + 1
            c.parent = st['A'] if zc < Z_A else st['B'] if zc < Z_B else st['V'] if zc < Z_V else st['L3']
    print('N1 built:', len(root.children_recursive), 'objects')
    return root

def _fairing(name, az, z0, z1, rfun, w, d, mat, parent, col):
    """rounded fairing (pipe/cable cover) standing on a cone, rounded ends."""
    ux, uy = math.cos(az), math.sin(az); bm = bmesh.new(); rows = []
    for j in range(11):
        u = j / 10; z = z0 + (z1 - z0) * u; e = math.sin(math.pi * min(u, 1 - u) / 0.2 / 2) if min(u, 1 - u) < 0.2 else 1.0
        r0 = rfun(z) - 0.04; pts = []
        for i in range(9):
            t = math.pi * i / 8; s = -math.cos(t); h = math.sin(t)
            rr = r0 + d * h * e; ww = w * s * (0.4 + 0.6 * e)
            pts.append(bm.verts.new((rr * ux - ww * uy, rr * uy + ww * ux, z)))
        rows.append(pts)
    for j in range(10):
        for i in range(8): bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = _link(bpy.data.objects.new(name, me), parent, col); o.data.materials.append(mat)
    for p in me.polygons: p.use_smooth = True
    return o

def _grid_fin(name, az, r_hinge, z_hinge, mode, M, parent, col):
    """lattice (grid) stabiliser: frame + square cells, span 3.0 m radial x 4.2 m wide x 0.5 m deep [E]."""
    span, width, depth, n_r, n_w, t = 3.0, 4.2, 0.5, 6, 8, 0.045
    e = bpy.data.objects.new(name, None); _link(e, parent, col)
    e.location = (r_hinge * math.cos(az), r_hinge * math.sin(az), z_hinge)
    e.rotation_euler = (0, 0, az)
    # local frame: +X radial out, +Y tangential, +Z up; fin lies in the X-Y plane (horizontal, deployed)
    parts = []
    for k in range(n_r + 1):                                     # bars across (along Y)
        x = 0.2 + span * k / n_r; parts.append(((x, 0, 0), (t if 0 < k < n_r else 0.08, width, depth)))
    for k in range(n_w + 1):                                     # bars along (along X)
        y = -width / 2 + width * k / n_w; parts.append(((0.2 + span / 2, y, 0), (span, t if 0 < k < n_w else 0.08, depth)))
    for i, (c, s) in enumerate(parts):
        b = _box(f'{name}_b{i}', c, s, 0.0, M['grid'], e, col)
    for s in (-1, 1):                                            # hinge brackets / actuator arms to the skirt
        _cyl(f'{name}_Arm{s}', (0.0, s * 1.2, 0.0), (0.4, s * 1.2, 0.0), 0.12, M['grid'], e, col, 12)
        _cyl(f'{name}_Strut{s}', (-0.05, s * 1.0, -1.2), (1.4, s * 1.4, -0.05), 0.06, M['grid'], e, col, 8)
    if mode == 'stowed':
        e.rotation_euler = (0, -math.radians(88), az)
        for o in e.children:
            if 'Strut' in o.name: o.hide_render = o.hide_viewport = True
    return e

# ------------------------------------------------------------------ engines at true scale
def _pipe(name, pts, r, mat, parent, col, smooth=True):
    """tube along a polyline (curve with bevel, converted to a mesh so glTF export keeps it)."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3
    sp = cu.splines.new('BEZIER' if smooth else 'POLY')
    if smooth:
        sp.bezier_points.add(len(pts) - 1)
        for bp_, p in zip(sp.bezier_points, pts):
            bp_.co = p; bp_.handle_left_type = bp_.handle_right_type = 'AUTO'
    else:
        sp.points.add(len(pts) - 1)
        for pp, p in zip(sp.points, pts): pp.co = (*p, 1.0)
    tmp = bpy.data.objects.new(name + '_c', cu); col.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp, do_unlink=True); bpy.data.curves.remove(cu)
    o = bpy.data.objects.new(name, me); me.materials.clear(); me.materials.append(mat)
    for p in me.polygons: p.use_smooth = True
    return _link(o, parent, col)

def build_engine(kind='nk15', col=None, name=None):
    """One engine, true scale, nozzle exit centre at the origin, axis +Z. kind: 'nk15' (Block A, 2.70 m tall, 1.49 m
    exit), 'nk15v' (Block B, vacuum nozzle [E]), 'nk21' (Block V [E]), 'f1' (Saturn V S-IC, 5.79 m, 3.76 m exit; same
    profiles as saturn_v.py so the two models match). Layout follows the NK-33 (same power pack, RSW photo): big bell,
    short chamber, and the oxygen-rich staged-combustion power pack as a tall column on top - pumps, turbine,
    preburner - with the hot-gas duct curling down into the injector head."""
    col = col or bpy.context.scene.collection
    root = bpy.data.objects.new(name or kind.upper(), None); col.objects.link(root)
    if kind == 'f1': return _f1(root, col)
    r_e, L_b, r_t, H = {'nk15': (0.745, 1.30, 0.19, 2.70), 'nk15v': (0.90, 2.20, 0.19, 3.60), 'nk21': (0.50, 1.00, 0.13, 2.05)}[kind]
    s = r_t / 0.19                                                # power pack scales with the throat
    noz = C.mat('NK_Nozzle', (0.30, 0.29, 0.27), 0.45, 0.8); dark = C.mat('NK_Dark', (0.05, 0.05, 0.05), 0.55, 0.6)
    steel = C.weather(C.mat('NK_Steel', (0.62, 0.62, 0.60), 0.38, 0.95), scale=6, amount=0.25, dark=(0.4, 0.4, 0.38))
    pipe = C.mat('NK_Pipe', (0.50, 0.49, 0.47), 0.35, 1.0); brass = C.mat('NK_Bronze', (0.48, 0.36, 0.20), 0.35, 1.0)
    wire = C.mat('NK_Wire', (0.35, 0.25, 0.12), 0.5, 0.6)
    # regeneratively cooled bell, brazed channel wall (fine rings) + dark inner wall + exit stiffener
    bell = _lathe(root.name + '_Bell', _bell_prof(r_e, L_b, r_t), noz, root, col, 96)
    sol = bell.modifiers.new('Wall', 'SOLIDIFY'); sol.thickness = 0.02; sol.offset = 1.0
    nt = noz.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'Z'; w.inputs['Scale'].default_value = 0.6
    tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], w.inputs[0])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.2; nt.links.new(w.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    _lathe(root.name + '_Inner', [(r_e - 0.03, 0.01)] + [(r - 0.02, z) for r, z in _bell_prof(r_e, L_b, r_t)[1:]], dark, root, col, 96)
    _lathe(root.name + '_ExitRing', [(r_e, 0.0), (r_e + 0.04, 0.0), (r_e + 0.04, 0.07), (r_e, 0.09)], pipe, root, col, 96)
    zm = L_b * 0.42; rm = [r for r, zz in _bell_prof(r_e, L_b, r_t) if zz >= zm][0]
    _lathe(root.name + '_Manifold', [(rm, zm - 0.06), (rm + 0.06 * s, zm - 0.03), (rm + 0.06 * s, zm + 0.03), (rm, zm + 0.06)], pipe, root, col, 96)
    # chamber and injector head
    zc0 = L_b; zc1 = zc0 + 0.30 * s
    _lathe(root.name + '_Chamber', [(r_t, zc0), (0.24 * s, zc0 + 0.08 * s), (0.27 * s, zc0 + 0.16 * s), (0.27 * s, zc1), (0.30 * s, zc1 + 0.02)], noz, root, col, 64)
    _lathe(root.name + '_Head', [(0.31 * s, zc1 + 0.02), (0.32 * s, zc1 + 0.07 * s), (0.26 * s, zc1 + 0.15 * s), (0.0, zc1 + 0.17 * s)], steel, root, col, 64)
    # power pack column, offset to +X: oxidiser pump volute, fuel pump, turbine, preburner on top
    zt = zc1 + 0.12 * s; xo = 0.20 * s
    col_prof = [(0.0, zt), (0.17 * s, zt), (0.20 * s, zt + 0.05 * s), (0.30 * s, zt + 0.10 * s), (0.30 * s, zt + 0.22 * s), (0.20 * s, zt + 0.27 * s),
                (0.18 * s, zt + 0.34 * s), (0.24 * s, zt + 0.37 * s), (0.24 * s, zt + 0.47 * s), (0.17 * s, zt + 0.52 * s), (0.15 * s, zt + 0.60 * s),
                (0.22 * s, zt + 0.63 * s), (0.22 * s, zt + 0.72 * s), (0.15 * s, zt + 0.76 * s)]
    zpb = zt + 0.76 * s
    col_prof += [(0.13 * s, zpb), (0.13 * s, H - 0.10 * s), (0.09 * s, H - 0.03 * s), (0.0, H)]
    tp = _lathe(root.name + '_PowerPack', col_prof, steel, root, col, 48); tp.location = (xo, 0.0, 0.0)
    # hot oxygen-rich gas duct: from the turbine exit, round and down into the injector head (the inverted U)
    _pipe(root.name + '_GasDuct', [(xo - 0.05 * s, -0.12 * s, zt + 0.70 * s), (-0.12 * s, -0.22 * s, zt + 0.80 * s), (-0.32 * s, -0.10 * s, zt + 0.50 * s),
                                   (-0.22 * s, 0.0, zc1 + 0.10 * s)], 0.11 * s, pipe, root, col)
    # oxidiser inlet (big flanged elbow facing up/out) and fuel inlet with its line down to the jacket manifold
    _pipe(root.name + '_LOXIn', [(xo + 0.26 * s, 0.0, zt + 0.16 * s), (xo + 0.45 * s, 0.0, zt + 0.25 * s), (xo + 0.50 * s, 0.0, zt + 0.45 * s)], 0.12 * s, brass, root, col)
    _lathe(root.name + '_LOXFlange', [(0.0, 0.0), (0.16 * s, 0.0), (0.16 * s, 0.04), (0.0, 0.04)], brass, root, col, 32).location = (xo + 0.50 * s, 0.0, zt + 0.45 * s)
    _pipe(root.name + '_FuelIn', [(xo, 0.22 * s, zt + 0.42 * s), (xo + 0.05 * s, 0.42 * s, zt + 0.46 * s), (xo + 0.05 * s, 0.50 * s, zt + 0.60 * s)], 0.07 * s, brass, root, col)
    _pipe(root.name + '_FuelLine', [(xo + 0.1 * s, 0.20 * s, zt + 0.08 * s), (0.35 * s, 0.38 * s, zc0), (rm * 0.72, rm * 0.72, zm + 0.08)], 0.05 * s, pipe, root, col)
    # harness and small lines (the NK-33's characteristic clutter)
    for k in range(5):
        a = 0.9 + 0.8 * k
        _pipe(root.name + f'_Line{k}', [(xo + 0.22 * s * math.cos(a), 0.22 * s * math.sin(a), zt + (0.1 + 0.12 * k) * s),
                                         (0.34 * s * math.cos(a + 0.4), 0.34 * s * math.sin(a + 0.4), zc1 - 0.05 * k * s),
                                         ((0.30 + 0.06 * k) * math.cos(a + 0.7), (0.30 + 0.06 * k) * math.sin(a + 0.7), zc0 - 0.12 - 0.05 * k)], 0.012 * s, wire, root, col)
    # mounting frame: struts from the head to the thrust ring
    for k in range(4):
        a = math.radians(45 + 90 * k)
        _cyl(root.name + f'_Mount{k}', (0.30 * s * math.cos(a), 0.30 * s * math.sin(a), zc1), (0.36 * s * math.cos(a), 0.36 * s * math.sin(a), zt + 0.25 * s), 0.022 * s, dark, root, col, 8)
    print(kind, 'built: height', round(H, 2), 'exit', 2 * r_e)
    return root

def _f1(root, col):
    """Rocketdyne F-1 (Saturn V): profiles from saturn_v.py f1() (exit 3.55 m nozzle extension lip, 5.79 m overall)
    plus the turbopump, gas generator and the LOX/fuel inlets above the thrust chamber that saturn_v hides under the
    heat shield."""
    import saturn_v as S
    bell = S.bell_material(); dark = S.simple_mat('F1Dark', (0.06, 0.06, 0.065), 0.55, 0.6)
    extn = S.simple_mat('F1Ext', (0.07, 0.06, 0.055), 0.6, 0.7, bump=0.15, bump_scale=3)
    steel = C.mat('F1_Steel', (0.55, 0.55, 0.53), 0.32, 1.0)
    pb = [(1.88, 0.0), (1.80, 0.6), (1.68, 1.3), (1.55, 1.95), (1.45, 2.35)]
    pt = [(1.45, 2.35), (1.26, 2.9), (1.01, 3.45), (0.76, 3.95), (0.53, 4.40), (0.46, 4.55), (0.50, 4.75), (0.62, 5.05), (0.60, 5.35)]
    e = S.lathe('F1ext', pb, segs=96); e.data.materials.append(extn); _link(e, root, col)
    t = S.lathe('F1bell', pt, segs=96); t.data.materials.append(bell); _link(t, root, col)
    i = S.lathe('F1in', [(1.85, 0.02), (1.42, 2.35), (0.44, 4.55)], segs=96); i.data.materials.append(dark); _link(i, root, col)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.56, minor_radius=0.17, major_segments=96, minor_segments=16, location=(0, 0, 2.38))
    tor = bpy.context.active_object; [c.objects.unlink(tor) for c in list(tor.users_collection)]; _link(tor, root, col); tor.data.materials.append(dark)
    _lathe('F1_Head', [(0.62, 5.35), (0.70, 5.40), (0.62, 5.52), (0.0, 5.55)], steel, root, col, 64)
    tp = _lathe('F1_TPA', [(0.0, 3.55), (0.32, 3.6), (0.42, 3.9), (0.45, 4.6), (0.40, 5.2), (0.33, 5.79), (0.0, 5.79)], steel, root, col, 48)
    tp.location = (0.95, 0.0, 0.0)
    _cyl('F1_TurbExh', (0.95, 0.0, 3.55), (1.50, 0.0, 2.50), 0.20, dark, root, col, 24)
    _cyl('F1_GG', (0.75, 0.55, 4.2), (0.75, 0.55, 5.0), 0.12, steel, root, col, 16)
    for k, (dy, r) in enumerate(((0.5, 0.21), (-0.5, 0.21))):
        _cyl(f'F1_Inlet{k}', (0.95, dy * 0.6, 5.3), (0.25, dy, 5.6), r, steel, root, col, 24)
    print('F1 built: height 5.79, exit 3.76')
    return root

def engine_pair(col=None, gap=1.2):
    """NK-15 and F-1 side by side on the same ground plane (exits at z = 0), for the CDKG-04 scale comparison."""
    col = col or bpy.context.scene.collection
    root = bpy.data.objects.new('NK15_vs_F1', None); col.objects.link(root)
    a = build_engine('nk15', col); a.parent = root; a.location = (-(NK15_EXIT + gap / 2), 0, 0)
    b = build_engine('f1', col); b.parent = root; b.location = (1.88 + gap / 2, 0, 0)
    return root
