"""Sputnik leaves the R-7 core: fairing halves jettisoned, the polished sphere pushed off, antennas spring to 35 deg
(CDKG-01 scene 4.3 shot B, 320.3-324.7). 4 Oct 1957 ~19:33:50 UTC, orbit insertion ~1,700 km downrange of Tyuratam
(57.0 N, 80.4 E, 228 km up, heading 50.7 deg). Night: the only light is the Moon (85 % lit, 8 deg above the local
horizon, almost straight behind the flight direction; skyfield + DE440s), lighting the craft and the Earth below.
Exposure is pushed like a long night exposure: "tai dung".

World: metres, x = the stack axis (flight direction + YAW), y = left, z = up; Sputnik's centre starts at the origin. The Earth is drawn at
1/1000 scale (radius 6371 m, centre 6599 m below): same angular size, no float trouble. Strap-ons are gone (dropped
at ~T+120 s). Fairing split/opening and pusher speeds are estimates [E].

    blender -b -P lib3d/gpu.py -P lib3d/scenes/sputnik_sep.py -- (--t 321 --out x.png | --frames f.json) [--res W H] [--spp N]
Stars: python lib3d/sky/sky_pano.py --lat 57.03 --lon 80.39 --utc 1957-10-04T19:33:50 --heading 165.7 (= 50.7 + YAW) --out cache/sputnik_sep/sky.hdr"""
import bpy, bmesh, math, sys, os, json
from mathutils import Vector, Matrix, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(LIB, 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=321.0), 'out': arg('--out', default='sep.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=96, cast=int)
SKY = arg('--sky', default=os.path.join(HERE, 'cache', 'sputnik_sep', 'sky.hdr'), cast=str)

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=0.0)

# ---- timeline (voice seconds)
T_F = 319.95          # fairing halves released (already parting when the shot opens: the folded antennas are longer than the cone) ("bỏ đầu đạn")
T_S = 322.55          # Sputnik pushed off ("đã đưa Sputnik lên quỹ đạo")
V_S = 0.55            # [E] separation speed, m/s
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)

# ---- geometry of the night: Moon 8 deg up, azimuth 189.5 deg from the heading (behind, a little to the left)
def dirv(alt, rel_az):
    a, e = math.radians(rel_az), math.radians(alt); return Vector((math.cos(e) * math.cos(a), -math.cos(e) * math.sin(a), math.sin(e)))
YAW = arg('--yaw', default=115.0)   # [E] the core's attitude after cutoff is not documented: the stack points 115 deg left of the flight path, so the Moon lights the nose from the side
MOON = dirv(7.97, 240.19 - 50.7 - YAW)
LAT, LON, HEAD, ALT_KM = 57.03, 80.39, 50.7, 228.0

w = bpy.data.worlds.new('Space'); sc.world = w; w.use_nodes = True; wn = w.node_tree
for n in list(wn.nodes): wn.nodes.remove(n)
env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(SKY); env.interpolation = 'Cubic'
bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = arg('--stars', default=0.6)
ou = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(env.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], ou.inputs[0])
ml = bpy.data.lights.new('Moon', 'SUN'); ml.energy = arg('--moonE', default=3.0); ml.angle = math.radians(0.52); ml.color = (0.78, 0.86, 1.0)
mo = bpy.data.objects.new('Moon', ml); sc.collection.objects.link(mo); mo.rotation_euler = (-MOON).to_track_quat('-Z', 'Y').to_euler()

# ---- Earth at 1/1000: object space = ECEF unit sphere scaled to 6371
def ecef(lat, lon):
    a, b = math.radians(lat), math.radians(lon); return Vector((math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a)))
up = ecef(LAT, LON); east = Vector((0, 0, 1)).cross(up).normalized(); north = up.cross(east)
hd = north * math.cos(math.radians(HEAD + YAW)) + east * math.sin(math.radians(HEAD + YAW)); left = up.cross(hd)   # scene x = stack axis
Rm = Matrix((hd, left, up))                         # rows: ECEF -> scene
bpy.ops.mesh.primitive_uv_sphere_add(segments=256, ring_count=128, radius=1.0); E = bpy.context.object; E.name = 'Earth'
for p in E.data.polygons: p.use_smooth = True
E.matrix_world = Matrix.Translation((0, 0, -(6371.0 + ALT_KM))) @ (Rm.to_4x4()) @ Matrix.Scale(6371.0, 4)
m = bpy.data.materials.new('EarthMat'); m.use_nodes = True; nt = m.node_tree
for n in list(nt.nodes): nt.nodes.remove(n)
def MN(op, a, b=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: nt.links.new(v, n.inputs[k])
    return n.outputs[0]
tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
lon_ = MN('ARCTAN2', sp.outputs['Y'], sp.outputs['X']); lat_ = MN('ARCSINE', MN('MINIMUM', 1, MN('MAXIMUM', -1, sp.outputs['Z'])))
cu = nt.nodes.new('ShaderNodeCombineXYZ')
nt.links.new(MN('ADD', 0.5, MN('DIVIDE', lon_, 2 * math.pi)), cu.inputs[0]); nt.links.new(MN('ADD', 0.5, MN('DIVIDE', lat_, math.pi)), cu.inputs[1])
def img(fn, color=True):
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(LIB, 'earth', 'tex', fn), check_existing=True)
    t.interpolation = 'Cubic'; t.extension = 'EXTEND'
    if not color: t.image.colorspace_settings.name = 'Non-Color'
    nt.links.new(cu.outputs[0], t.inputs[0]); return t
ground = img('earth07.webp'); cloud = img('clouds8k.webp', False)
bw = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(cloud.outputs['Color'], bw.inputs[0])
ck = MN('MINIMUM', 1, MN('MULTIPLY', MN('MAXIMUM', 0, MN('SUBTRACT', bw.outputs[0], 0.08)), 1.25))
mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; nt.links.new(ck, mx.inputs['Factor'])
nt.links.new(ground.outputs['Color'], mx.inputs['A']); mx.inputs['B'].default_value = (0.92, 0.92, 0.94, 1)
bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(mx.outputs['Result'], bs.inputs['Base Color'])
nt.links.new(MN('ADD', 0.35, MN('MULTIPLY', ck, 0.6)), bs.inputs['Roughness'])
oo = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(bs.outputs[0], oo.inputs['Surface']); E.data.materials.append(m)
# thin air shell: faint moonlit limb (single-scatter look, density falls off with height). Off by default: barely visible by moonlight and it
# multiplies the render time (a 6,400 m scatter volume); --air 0.0012 to switch it on
if arg('--air', default=0.0) > 0:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=256, ring_count=128, radius=1.0); A = bpy.context.object; A.name = 'Air'
  A.matrix_world = Matrix.Translation((0, 0, -(6371.0 + ALT_KM))) @ Matrix.Scale(6371.0 + 60.0, 4)
  am = bpy.data.materials.new('AirMat'); am.use_nodes = True; at = am.node_tree
  for n in list(at.nodes): at.nodes.remove(n)
  tc2 = at.nodes.new('ShaderNodeTexCoord'); vl = at.nodes.new('ShaderNodeVectorMath'); vl.operation = 'LENGTH'; at.links.new(tc2.outputs['Object'], vl.inputs[0])
  h = at.nodes.new('ShaderNodeMath'); h.operation = 'MULTIPLY_ADD'; at.links.new(vl.outputs['Value'], h.inputs[0]); h.inputs[1].default_value = 6431.0; h.inputs[2].default_value = -6371.0
  ex = at.nodes.new('ShaderNodeMath'); ex.operation = 'MULTIPLY'; ex.inputs[1].default_value = -1 / 8.0; at.links.new(h.outputs[0], ex.inputs[0])
  ep = at.nodes.new('ShaderNodeMath'); ep.operation = 'EXPONENT'; at.links.new(ex.outputs[0], ep.inputs[0])
  dn = at.nodes.new('ShaderNodeMath'); dn.operation = 'MULTIPLY'; dn.inputs[1].default_value = arg('--air', default=0.0); at.links.new(ep.outputs[0], dn.inputs[0])
  sv = at.nodes.new('ShaderNodeVolumeScatter'); sv.inputs['Color'].default_value = (0.35, 0.55, 1.0, 1); at.links.new(dn.outputs[0], sv.inputs['Density'])
  ao = at.nodes.new('ShaderNodeOutputMaterial'); at.links.new(sv.outputs[0], ao.inputs['Volume']); A.data.materials.append(am)

# ---- R-7 core (Block A) only, axis along +x, Sputnik's seat at the origin
import r7, sputnik1
rocket = r7.build(variant='ps')
for o in list(rocket.children_recursive):
    if any(k in o.name for k in ('_SO', '_Fin', '_Waist')): bpy.data.objects.remove(o, do_unlink=True)
Z_SEAT = r7.Z_TOP_TANK + 0.27 + 0.86 + sputnik1.R_S          # [E] sphere on a cup at the tip of the conical adapter over the instrument bay
rocket.rotation_euler = (0, math.radians(90), 0); rocket.location = (-Z_SEAT, 0, 0)
bpy.context.view_layer.update()
# fairing: cut in two by the plane z = 0: halves open up and down, then fly off
fair = next(o for o in rocket.children if o.name.startswith('R7_Fairing'))
mw = fair.matrix_world.copy(); fair.parent = None; fair.matrix_world = mw
bpy.context.view_layer.objects.active = fair; fair.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
inner = bpy.data.materials.new('FairInner'); inner.use_nodes = True
ib = next(n for n in inner.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); ib.inputs['Base Color'].default_value = (0.22, 0.21, 0.19, 1); ib.inputs['Roughness'].default_value = 0.7
HALVES = []
for s in (1, -1):
    me = fair.data.copy(); bm = bmesh.new(); bm.from_mesh(me)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, 0), plane_no=(0, 0, s), clear_inner=True)
    bm.to_mesh(me); bm.free()
    h_ = bpy.data.objects.new(f'FairHalf{"Up" if s > 0 else "Dn"}', me); sc.collection.objects.link(h_)
    me.materials.append(inner)
    sd = h_.modifiers.new('Shell', 'SOLIDIFY'); sd.thickness = 0.035; sd.offset = -1.0; sd.material_offset = 1; sd.use_even_offset = True
    # pivot at the base hinge line on its own side: halves swing open about the base, then release
    base_x = min(v.co.x for v in me.vertices)
    piv = bpy.data.objects.new(f'FairPivot{s}', None); sc.collection.objects.link(piv); piv.location = (base_x, 0, s * r7.R_CORE_HI); piv.rotation_mode = 'QUATERNION'
    for v in me.vertices: v.co -= piv.location
    h_.parent = piv; HALVES.append((piv, s, Vector(piv.location)))
bpy.data.objects.remove(fair, do_unlink=True)
def fairing_pose(T):
    """open about the base hinge to ~25 deg in 0.35 s, then fly off: 2.2 m/s outward, 0.6 m/s forward, tumbling."""
    t = T - T_F
    for piv, s, p0 in HALVES:
        if t <= 0: piv.location = p0; piv.rotation_quaternion = Quaternion(); continue
        ang = math.radians(25) * ss(t / 0.35) + (math.radians(38) * max(0.0, t - 0.35))
        piv.rotation_quaternion = Quaternion((0, 1, 0), -s * ang)
        tr = max(0.0, t - 0.25); piv.location = p0 + Vector((0.6 * tr, 0.15 * s * tr, s * 2.2 * tr))
# seat cup on top of the neck (separation interface)
import common as C
cup = C.lathe('SeatCup', [(0.0, -sputnik1.R_S - 0.02), (0.16, -sputnik1.R_S - 0.02), (0.20, -sputnik1.R_S + 0.03), (0.17, -sputnik1.R_S + 0.06)], 64)
sc.collection.objects.link(cup); cup.rotation_euler = (0, math.radians(90), 0); cup.data.materials.append(bpy.data.materials['R7_Ring'])
cone = C.lathe('SeatCone', [(r7.R_CORE_HI, 0.0), (1.30, 0.12), (0.85, 0.42), (0.42, 0.74), (0.24, 0.84), (0.0, 0.86)], 128); sc.collection.objects.link(cone)
cone.rotation_euler = (0, math.radians(90), 0); cone.location = (-Z_SEAT + r7.Z_TOP_TANK + 0.27, 0, 0); cone.data.materials.append(C.weather(C.mat('Adapter', (0.70, 0.70, 0.66), 0.42, 0.15), scale=1.2, amount=0.22, dark=(0.45, 0.45, 0.42)))   # R7_Skin sooting keys on object z < 3

sp_ = sputnik1.build(); sp_.rotation_mode = 'QUATERNION'
_sb = next(n for n in bpy.data.materials['SP_Shell'].node_tree.nodes if n.type == 'MAP_RANGE')    # moonlight is a 0.5 deg point: a touch more haze so the polish reads
_sb.inputs['To Min'].default_value = 0.06; _sb.inputs['To Max'].default_value = 0.16
def sputnik_pose(T):
    t = max(0.0, T - T_S)
    sp_.location = (V_S * t, 0.0, 0.004 * t); sp_.rotation_quaternion = Quaternion((1, 0, 0), math.radians(2.0) * t)   # [E] slight roll from the pushers
    u = (T - T_S - 0.9) / 0.55                                                                                          # springs: deploy once ~0.5 m clear of the adapter, small overshoot
    if u <= 0: k = 1.0
    else: k = max(-0.06, 1.0 - ss(u) - 0.06 * math.sin(math.pi * min(1.0, max(0.0, (u - 0.7) / 0.8))))
    sputnik1.fold(k)

# ---- camera: on the Moon side of the nose, a little above; the Earth's limb low in the frame
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_width = 36; cam.data.clip_start = 0.05; cam.data.clip_end = 30000; cam.data.lens = arg('--lens', default=28.0)
def shot(T):
    u = ss((T - 320.3) / 4.4)
    pos = Vector((3.2 - 0.9 * u, -2.4 + 1.15 * u, 0.8 - 0.45 * u)); aim = Vector((-0.6 + 1.5 * u, 0.0, -0.1 + 0.1 * u))   # wide for the fairing, push in on the sphere
    return pos, (aim - pos).to_track_quat('-Z', 'Y').to_euler()

for f in FRAMES:
    if os.path.exists(f['out']): continue
    T = f['T']; fairing_pose(T); sputnik_pose(T); p, e = shot(T); cam.location = p; cam.rotation_euler = e
    sc.render.filepath = f['out']; bpy.ops.render.render(write_still=True); print('WROTE', f['out'], flush=True)
