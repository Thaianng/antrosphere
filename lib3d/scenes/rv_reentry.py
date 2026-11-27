"""The first R-7 dummy warhead coming back into the air over Kamchatka and breaking up (CDKG-01 scene 3.4, first half).
Reconstruction ("tái dựng"): RV shape = the 8K71 head of lib3d/craft/r7.py (blunted cone, 2.95 m base) [E].

    blender -b -P lib3d/gpu.py -P lib3d/scenes/rv_reentry.py -- (--t 243 --out x.png | --frames f.json) [--res W H] [--spp N]

World: metres, co-moving with the warhead's velocity before the breakup (the camera flies alongside), +Z up, flight
direction D = 20 deg below -X. Real sky behind (lib3d/sky/sky_pano.py, Kamchatka 21 Aug 1957 12:52 UTC).
Time T = CDKG-01 voice seconds: 239.68 heating builds (shock layer at the nose, glowing wake), 244.55 the heat shield
starts shedding flakes, T_B = 244.96 ("vỡ") the body breaks into pieces that fall back (more drag per mass) and spread."""
import bpy, bmesh, math, sys, os, json, random
from mathutils import Vector, Matrix, Quaternion, Euler
HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=243.0), 'out': arg('--out', default='rv.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int)
SKY = arg('--sky', default=os.path.join(HERE, 'cache', 'kamchatka', 'sky.hdr'), cast=str)
T0, T_FLAKE, T_B = 239.68, 244.55, 244.96

sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.cycles.volume_bounces = 1; sc.cycles.volume_step_rate = 0.5; sc.cycles.volume_max_steps = 512; sc.cycles.max_bounces = 4
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=-1.5)
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; wn = w.node_tree
for n in list(wn.nodes): wn.nodes.remove(n)
tc = wn.nodes.new('ShaderNodeTexCoord'); mp = wn.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, math.radians(arg('--skyrot', default=0.0)))
env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(SKY)
wn.links.new(tc.outputs['Generated'], mp.inputs[0]); wn.links.new(mp.outputs[0], env.inputs[0])
bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = arg('--sky_k', default=20.0)
wo = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(env.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], wo.inputs[0])

TV = []
def tval(nt, fn): n = nt.nodes.new('ShaderNodeValue'); TV.append((n, fn)); return n.outputs[0]
def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt
def Mth(nt, op, a, b=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: nt.links.new(v, n.inputs[k])
    return n.outputs[0]
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def heat(T): return 0.2 + 0.8 * ss((T - T0) / 3.6)                               # heating builds as the air thickens
def sheath_k(T): return heat(T) * (1.0 if T < T_B else math.exp(-(T - T_B) / 0.09)) + (0.8 * math.exp(-(T - T_B) / 0.07) if T >= T_B else 0)
def wake_k(T): return heat(T) * (1.0 if T < T_B else math.exp(-(T - T_B) / 0.22))

# ---------- the warhead: closed solid of revolution, local +Z = nose (8K71 head of r7.py, base at z = 0)
PROF = [(0.0, 0.0)] + [(1.475 - 0.25 * k / 4, 0.6 * k / 4) for k in range(5)] + \
       [(1.225 * (1 - k / 20) + 0.15 * (k / 20), 0.6 + 2.25 * k / 20) for k in range(1, 21)] + [(0.11, 2.93), (0.06, 2.99), (0.0, 3.0)]
def solid(prof, segs=96):
    bm = bmesh.new(); rings = []
    for r, z in prof:
        if r == 0: rings.append([bm.verts.new((0, 0, z))])
        else: rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / segs), r * math.sin(2 * math.pi * i / segs), z)) for i in range(segs)])
    for a, b in zip(rings, rings[1:]):
        for i in range(segs):
            j = (i + 1) % segs
            if len(a) == 1: bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1: bm.faces.new((a[i], a[j], b[0]))
            else: bm.faces.new((a[i], a[j], b[j], b[i]))
    return bm
# heat shield / skin: charred ablator with a blackbody glow hottest at the nose
skin, nt = node_mat('RVSkin'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
tcs = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tcs.outputs['Object'], sp.inputs[0])
nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 5.0; nz.inputs['Detail'].default_value = 8; nt.links.new(tcs.outputs['Object'], nz.inputs[0])
bs.inputs['Base Color'].default_value = (0.07, 0.06, 0.055, 1); bs.inputs['Roughness'].default_value = 0.75; bs.inputs['Metallic'].default_value = 0.2
hz = Mth(nt, 'POWER', Mth(nt, 'MINIMUM', 1, Mth(nt, 'MAXIMUM', 0, Mth(nt, 'DIVIDE', sp.outputs['Z'], 3.0))), 5.0)      # 0 at the base -> 1 at the nose
bb = nt.nodes.new('ShaderNodeBlackbody'); nt.links.new(Mth(nt, 'ADD', 950, Mth(nt, 'MULTIPLY', hz, 1250)), bb.inputs[0])
nt.links.new(bb.outputs[0], bs.inputs['Emission Color'])
mott = Mth(nt, 'POWER', Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', nz.outputs['Fac'], 0.25)), 2.0)            # glowing streaks/patches in the char, not a flat glow
nt.links.new(Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', Mth(nt, 'ADD', Mth(nt, 'MULTIPLY', mott, Mth(nt, 'ADD', 0.08, Mth(nt, 'MULTIPLY', hz, 0.6))), Mth(nt, 'MULTIPLY', hz, 1.5)), 1.0), tval(nt, lambda T: 9.0 * heat(T) * (1 if T < T_B + 0.4 else math.exp(-(T - T_B - 0.4) / 0.5)))), bs.inputs['Emission Strength'])
nt.links.new(bs.outputs[0], out.inputs['Surface'])
# inside faces of the fracture: hot torn metal/ablator
core, nt = node_mat('RVCore'); b2 = nt.nodes.new('ShaderNodeBsdfPrincipled'); o2 = nt.nodes.new('ShaderNodeOutputMaterial')
b2.inputs['Base Color'].default_value = (0.25, 0.22, 0.2, 1); b2.inputs['Roughness'].default_value = 0.5; b2.inputs['Metallic'].default_value = 0.7
b2.inputs['Emission Color'].default_value = (1.0, 0.45, 0.12, 1); b2.inputs['Base Color'].default_value = (0.12, 0.10, 0.09, 1)
nt.links.new(tval(nt, lambda T: 0 if T < T_B else 6 * math.exp(-(T - T_B) / 0.5)), b2.inputs['Emission Strength'])
nt.links.new(b2.outputs[0], o2.inputs['Surface'])

rng = random.Random(844)
pieces = [solid(PROF)]
for _ in range(3):                                                              # three random cuts -> up to 8 pieces
    co = Vector((rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), rng.uniform(0.6, 2.2)))
    no = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.6, 0.6))).normalized()
    nxt = []
    for bm in pieces:
        for keep_outer in (True, False):
            c = bm.copy(); geom = c.verts[:] + c.edges[:] + c.faces[:]
            r = bmesh.ops.bisect_plane(c, geom=geom, plane_co=co, plane_no=no, clear_inner=keep_outer, clear_outer=not keep_outer)
            edges = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
            if edges:
                f = bmesh.ops.holes_fill(c, edges=edges)
                for face in f['faces']: face.material_index = 1
            if len(c.verts) > 8: nxt.append(c)
            else: c.free()
        bm.free()
    pieces = nxt
FR = []
for i, bm in enumerate(pieces):
    me = bpy.data.meshes.new(f'RVPiece{i}'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = p.material_index == 0
    me.materials.append(skin); me.materials.append(core)
    o = bpy.data.objects.new(f'RVPiece{i}', me); sc.collection.objects.link(o)
    cen = sum((v.co for v in me.vertices), Vector()) / len(me.vertices)
    for v in me.vertices: v.co -= cen                                       # pivot at the piece centre
    vol = sum(1 for _ in me.vertices)
    FR.append(dict(o=o, c0=cen.copy(), drag=rng.uniform(45, 150) * (1.4 if i else 0.7), lat=Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.3, 0.6))).normalized() * rng.uniform(2.0, 7.0),
                   axis=Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))).normalized(), spin=rng.uniform(2.5, 7.0)))
FR.sort(key=lambda f: -len(f['o'].data.vertices)); FR[0]['drag'] *= 0.5                # the biggest piece keeps going longest
print('PIECES', len(FR), flush=True)

D = Vector((-math.cos(math.radians(20)), 0, -math.sin(math.radians(20))))
Q_RV = D.to_track_quat('Z', 'Y')                                            # local +Z -> flight direction
def to_world(p_local): return Q_RV @ p_local

# ---------- shock layer (sheath) and wake: emission-only volumes in the warhead's frame
def box(name, lo, hi):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = name
    o.scale = [hi[i] - lo[i] for i in range(3)]; o.location = [(hi[i] + lo[i]) / 2 for i in range(3)]
    bpy.ops.object.transform_apply(scale=True, location=True)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Q_RV; return o
def vol_out(nt, emis, col_a, col_b, mixf):
    e = nt.nodes.new('ShaderNodeEmission'); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
    mx.inputs['A'].default_value = (*col_a, 1); mx.inputs['B'].default_value = (*col_b, 1); nt.links.new(mixf, mx.inputs['Factor'])
    nt.links.new(mx.outputs['Result'], e.inputs['Color']); nt.links.new(emis, e.inputs['Strength'])
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs['Volume'])
sheath = box('Sheath', (-3.6, -3.6, -0.5), (3.6, 3.6, 3.9))
m, nt = node_mat('SheathVol'); sheath.data.materials.append(m)
tco = nt.nodes.new('ShaderNodeTexCoord'); s_ = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tco.outputs['Object'], s_.inputs[0])
rho2 = Mth(nt, 'ADD', Mth(nt, 'MULTIPLY', s_.outputs['X'], s_.outputs['X']), Mth(nt, 'MULTIPLY', s_.outputs['Y'], s_.outputs['Y']))
zsh = Mth(nt, 'SUBTRACT', 3.42, Mth(nt, 'DIVIDE', rho2, 2.4))                # paraboloid bow shock, stand-off ~0.4 m
q = Mth(nt, 'SUBTRACT', zsh, s_.outputs['Z'])
n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 2.5; n4.inputs['Detail'].default_value = 4
nt.links.new(tco.outputs['Object'], n4.inputs['Vector']); nt.links.new(tval(nt, lambda T: T * 8.0), n4.inputs['W'])
lay = Mth(nt, 'MULTIPLY', Mth(nt, 'GREATER_THAN', q, 0), Mth(nt, 'EXPONENT', Mth(nt, 'DIVIDE', q, -0.45)))
lay = Mth(nt, 'MULTIPLY', lay, Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', 1, Mth(nt, 'DIVIDE', rho2, 9.0))))
lay = Mth(nt, 'MULTIPLY', lay, Mth(nt, 'ADD', 0.7, Mth(nt, 'MULTIPLY', n4.outputs['Fac'], 0.6)))
lay = Mth(nt, 'MULTIPLY', lay, Mth(nt, 'EXPONENT', Mth(nt, 'DIVIDE', Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', 3.0, s_.outputs['Z'])), -0.7)))   # brightest at the stagnation point, thin down the flanks
vol_out(nt, Mth(nt, 'MULTIPLY', lay, tval(nt, lambda T: 14.0 * sheath_k(T))), (1.0, 0.55, 0.22), (1.0, 0.93, 0.82), Mth(nt, 'MINIMUM', 1, Mth(nt, 'MULTIPLY', lay, 1.3)))

WL = 90.0
wake = box('Wake', (-9, -9, -WL), (9, 9, 0.7))
m, nt = node_mat('WakeVol'); wake.data.materials.append(m)
tco = nt.nodes.new('ShaderNodeTexCoord'); s_ = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tco.outputs['Object'], s_.inputs[0])
sd = Mth(nt, 'MAXIMUM', 0, Mth(nt, 'MULTIPLY', s_.outputs['Z'], -1.0))       # metres behind the base
rho = Mth(nt, 'SQRT', Mth(nt, 'ADD', Mth(nt, 'MULTIPLY', s_.outputs['X'], s_.outputs['X']), Mth(nt, 'MULTIPLY', s_.outputs['Y'], s_.outputs['Y'])))
wid = Mth(nt, 'ADD', 0.8, Mth(nt, 'MULTIPLY', sd, 0.05))
cx = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(s_.outputs['X'], cx.inputs[0]); nt.links.new(s_.outputs['Y'], cx.inputs[1])
nt.links.new(Mth(nt, 'ADD', s_.outputs['Z'], tval(nt, lambda T: T * 260.0)), cx.inputs[2])          # the air streams back past the warhead
n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 0.35; n4.inputs['Detail'].default_value = 6; n4.inputs['Roughness'].default_value = 0.6
nt.links.new(cx.outputs[0], n4.inputs['Vector']); nt.links.new(tval(nt, lambda T: T * 1.5), n4.inputs['W'])
turb = Mth(nt, 'SUBTRACT', n4.outputs['Fac'], 0.5)
rn = Mth(nt, 'DIVIDE', Mth(nt, 'ADD', rho, Mth(nt, 'MULTIPLY', turb, Mth(nt, 'MULTIPLY', wid, 0.9))), wid)
corew = Mth(nt, 'EXPONENT', Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', rn, rn), -2.4))
along = Mth(nt, 'EXPONENT', Mth(nt, 'DIVIDE', sd, -20.0))
neck = Mth(nt, 'MINIMUM', 1, Mth(nt, 'MULTIPLY', sd, 1.2))                     # no glow inside the body
e_w = Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', Mth(nt, 'MULTIPLY', corew, along), neck), Mth(nt, 'MAXIMUM', 0, Mth(nt, 'MULTIPLY', Mth(nt, 'SUBTRACT', n4.outputs['Fac'], 0.3), 2.2)))
e_w = Mth(nt, 'MULTIPLY', e_w, Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', 1, Mth(nt, 'DIVIDE', rho, 8.5))))   # fade before the box wall
vol_out(nt, Mth(nt, 'MULTIPLY', e_w, tval(nt, lambda T: 4.0 * wake_k(T))), (0.9, 0.16, 0.03), (1.0, 0.55, 0.16), along)

# per-piece glow after the breakup: a small sheath ball + a short trail, following each piece (not its spin)
GL = []
for i, f in enumerate(FR[:7]):
    s = max(f['o'].dimensions) * 0.9
    bpy.ops.mesh.primitive_cube_add(size=1); g = bpy.context.object; g.name = f'PieceGlow{i}'
    L = 14.0 * (1.2 if i == 0 else 0.8); g.scale = (s * 2.4, s * 2.4, L + s * 2); bpy.ops.object.transform_apply(scale=True)
    for v in g.data.vertices: v.co.z -= L / 2 - s                               # box runs from +s ahead to -L behind
    g.rotation_mode = 'QUATERNION'; g.rotation_quaternion = Q_RV
    m, nt = node_mat(f'PieceGlowVol{i}'); g.data.materials.append(m)
    tco = nt.nodes.new('ShaderNodeTexCoord'); s_ = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tco.outputs['Object'], s_.inputs[0])
    rr = Mth(nt, 'SQRT', Mth(nt, 'ADD', Mth(nt, 'MULTIPLY', s_.outputs['X'], s_.outputs['X']), Mth(nt, 'MULTIPLY', s_.outputs['Y'], s_.outputs['Y'])))
    zb = Mth(nt, 'MAXIMUM', 0, Mth(nt, 'MULTIPLY', s_.outputs['Z'], -1))
    wdt = Mth(nt, 'ADD', s * 0.55, Mth(nt, 'MULTIPLY', zb, 0.06))
    ball = Mth(nt, 'EXPONENT', Mth(nt, 'MULTIPLY', Mth(nt, 'DIVIDE', Mth(nt, 'ADD', Mth(nt, 'MULTIPLY', rr, rr), Mth(nt, 'MULTIPLY', s_.outputs['Z'], s_.outputs['Z'])), s * s * 0.5), -1.0))
    tr = Mth(nt, 'MULTIPLY', Mth(nt, 'EXPONENT', Mth(nt, 'MULTIPLY', Mth(nt, 'DIVIDE', Mth(nt, 'MULTIPLY', rr, rr), Mth(nt, 'MULTIPLY', wdt, wdt)), -2.0)), Mth(nt, 'EXPONENT', Mth(nt, 'DIVIDE', zb, -L * 0.35)))
    n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 1.2
    cx = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(s_.outputs['X'], cx.inputs[0]); nt.links.new(s_.outputs['Y'], cx.inputs[1]); nt.links.new(Mth(nt, 'ADD', s_.outputs['Z'], tval(nt, lambda T: T * 200)), cx.inputs[2])
    nt.links.new(cx.outputs[0], n4.inputs['Vector']); nt.links.new(tval(nt, lambda T, i=i: T * 2 + i), n4.inputs['W'])
    e_ = Mth(nt, 'MULTIPLY', Mth(nt, 'ADD', Mth(nt, 'MULTIPLY', ball, 2.5), tr), Mth(nt, 'ADD', 0.5, n4.outputs['Fac']))
    e_ = Mth(nt, 'MULTIPLY', e_, Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', 1, Mth(nt, 'DIVIDE', rr, s * 1.15))))
    e_ = Mth(nt, 'MULTIPLY', e_, Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', 1, Mth(nt, 'DIVIDE', zb, L * 0.95))))
    e_ = Mth(nt, 'MULTIPLY', e_, Mth(nt, 'MAXIMUM', 0, Mth(nt, 'SUBTRACT', 1, Mth(nt, 'DIVIDE', Mth(nt, 'MAXIMUM', 0, s_.outputs['Z']), s * 0.95))))
    kk = (1.0 if i == 0 else rng.uniform(0.5, 0.9))
    vol_out(nt, Mth(nt, 'MULTIPLY', e_, tval(nt, lambda T, kk=kk: 0.0 if T < T_B else 5.0 * kk * ss((T - T_B) / 0.12))), (1.0, 0.35, 0.08), (1.0, 0.8, 0.5), Mth(nt, 'MINIMUM', 1, ball))
    GL.append((g, f))

# flakes of heat shield shed from the shoulder before and during the breakup (stretched along their motion = streaks)
fm, nt = node_mat('Flake'); e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (1.0, 0.45, 0.12, 1); e.inputs['Strength'].default_value = 40
o_ = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o_.inputs['Surface'])
FLAKES = []
for i in range(90):
    t0 = rng.uniform(T_FLAKE, T_B + 0.7) if i < 60 else T_B + rng.uniform(0, 0.08)
    ang = rng.uniform(0, 2 * math.pi); z0 = rng.uniform(0.3, 2.6)
    r0 = 1.475 - 0.1 * z0
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1); fo = bpy.context.object; fo.name = 'Flake'; fo.data.materials.append(fm)
    fo.rotation_mode = 'QUATERNION'
    FLAKES.append(dict(o=fo, t0=t0, p0=Vector((r0 * math.cos(ang), r0 * math.sin(ang), z0)), out=Vector((math.cos(ang), math.sin(ang), 0)) * rng.uniform(4, 14),
                       a=rng.uniform(250, 700), size=rng.uniform(0.02, 0.05), life=rng.uniform(0.25, 0.7)))

light = bpy.data.lights.new('Plasma', 'POINT'); light.color = (1.0, 0.7, 0.45); light.shadow_soft_size = 1.2
LO = bpy.data.objects.new('Plasma', light); sc.collection.objects.link(LO)

cd = bpy.data.cameras.new('Cam'); cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'; cd.clip_start = 0.05; cd.clip_end = 5000; cd.lens = 32
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam

def set_time(T):
    for n, fn in TV: n.outputs[0].default_value = fn(T)
    tb = T - T_B
    for f in FR:
        o = f['o']; o.rotation_mode = 'QUATERNION'
        if tb <= 0: o.location = to_world(f['c0']); o.rotation_quaternion = Q_RV
        else:
            rel = Vector((0, 0, -0.5 * f['drag'] * tb * tb)) + f['lat'] * tb                 # falls back along the axis, drifts sideways
            o.location = to_world(f['c0'] + rel)
            o.rotation_quaternion = Quaternion(f['axis'], f['spin'] * tb) @ Q_RV
    for g, f in GL:
        g.location = f['o'].location; g.hide_render = tb <= 0
    sheath.hide_render = sheath_k(T) < 0.01; wake.hide_render = wake_k(T) < 0.01
    for fl in FLAKES:
        u = T - fl['t0']; o = fl['o']
        if u < 0 or u > fl['life']: o.hide_render = True; continue
        o.hide_render = False
        p = fl['p0'] + fl['out'] * u + Vector((0, 0, -0.5 * fl['a'] * u * u))
        vz = fl['a'] * u + 1e-3; v = Vector((fl['out'].x, fl['out'].y, -vz))
        o.location = to_world(p); o.rotation_quaternion = (Q_RV @ v).to_track_quat('Z', 'Y')
        st = min(6.0, max(1.0, v.length / 24 / fl['size'] * 0.25))                   # one frame of motion ~ a streak
        o.scale = (fl['size'], fl['size'], fl['size'] * st) if True else None
    LO.location = to_world(Vector((0, 0, 3.7))); LO.data.energy = 2.5e4 * sheath_k(T) + (1.2e5 * math.exp(-tb / 0.08) if tb > 0 else 0)
    # camera: alongside, a little below and behind, drifting forward; shake at the burst
    u = (T - T0) / 6.2
    pos = Vector((9.0 - 2.5 * u, -19.0 + 2.0 * u, -3.2 + 0.8 * u)); aim = Vector((1.5 - 1.5 * u, 0.0, 1.8))
    if tb > 0:
        a = 0.18 * math.exp(-tb / 0.35); pos += Vector((math.sin(tb * 71), math.sin(tb * 53 + 1), math.sin(tb * 89 + 2))) * a
        aim += Vector((2.0, 0, 0.3)) * ss(tb / 0.9)                                     # follow the pieces as they fall back
    cam.location = pos; cam.rotation_euler = (aim - pos).to_track_quat('-Z', 'Y').to_euler()

for fr in FRAMES:
    if os.path.exists(fr['out']): continue
    set_time(fr['T'])
    os.makedirs(os.path.dirname(os.path.abspath(fr['out'])), exist_ok=True)
    tmp = fr['out'] + '.part.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, fr['out'])
    print('WROTE', fr['out'], flush=True)
