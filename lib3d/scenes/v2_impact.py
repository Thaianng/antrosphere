"""V-2 impact in a London suburban street (first V-2 on London: Staveley Road, Chiswick, 8 Sep 1944 18:43 local = 16:43 UTC).
Reconstruction ("tái dựng"): a generic Edwardian street of semi-detached brick houses, not the real Staveley Road.
World: metres, +X east, +Y north, +Z up; street runs along X; camera at a first-floor window at the west end.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/v2_impact.py -- (--t 1.0 --out x.png | --frames f.json) [--res W H] [--spp N]

Time T (s): 0 = impact at IMPACT (220 m down the street). The rocket arrives at ~800 m/s, 80 deg steep, faster than its
own sound, so the street sees it for ~3 frames as a motion-blurred streak and hears nothing; the blast wave reaches the
camera at T = distance / 343 m/s (~0.65 s): camera shake there, sound starts there in the edit.
Sun computed for 51.49 N 0.26 W at 16:43 UTC: elevation 16.1 deg, azimuth 258 deg (behind the camera).
Assets (Poly Haven CC0, lib3d/polyhaven.py): red_brick_03, yellow_bricks, roof_slates_02, asphalt_02, concrete_pavement,
island_tree_01/02, shrub_01/03 in --assets (default videos/CDKG/CDKG-01/assets/dl)."""
import bpy, bmesh, math, sys, os, json, random
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'lib3d', 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=1.0), 'out': arg('--out', default='imp.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default=64, cast=int)
ASSETS = arg('--assets', default=os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-01', 'assets', 'dl'), cast=str)
FPS, T0 = 24, -1.5                                   # frame 1 = T0
def frame_of(T): return int(round((T - T0) * FPS)) + 1

IMPACT = Vector((220.0, 16.0, 0.0))
CAM_POS = Vector((0.0, -1.4, 1.7))           # standing in the road, eye level
V_IN, ANG_IN = 800.0, math.radians(80)               # impact speed, path angle above horizontal (from the north-east)
T_SHOCK = (IMPACT - CAM_POS).length / 343.0

# ---------- scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.volume_bounces = 1
sc.cycles.volume_step_rate = 1.0; sc.cycles.volume_max_steps = 256
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.render.fps = FPS; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = arg('--ev', default=-2.6)

def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt
def M(nt, op, a, b=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: nt.links.new(v, n.inputs[k])
    return n.outputs[0]
TV = []
def tval(nt, fn):
    n = nt.nodes.new('ShaderNodeValue'); TV.append((n, fn)); return n.outputs[0]

SUN_EL, SUN_AZ = math.radians(16.1), math.radians(258.0)
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; wn = w.node_tree
for n in list(wn.nodes): wn.nodes.remove(n)
sky = wn.nodes.new('ShaderNodeTexSky')
types = [i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]
sky.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in types else 'NISHITA'
sky.sun_elevation = SUN_EL; sky.sun_rotation = SUN_AZ; sky.sun_intensity = 0.6; sky.aerosol_density = 3.0
bg = wn.nodes.new('ShaderNodeBackground'); out = wn.nodes.new('ShaderNodeOutputWorld')
wn.links.new(sky.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], out.inputs[0])
sun_dir = Vector((math.sin(SUN_AZ) * math.cos(SUN_EL), math.cos(SUN_AZ) * math.cos(SUN_EL), math.sin(SUN_EL)))
sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = arg('--sunE', default=4.0); sl.angle = math.radians(0.6); sl.color = (1.0, 0.86, 0.72)
so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so); so.rotation_euler = (-sun_dir).to_track_quat('-Z', 'Y').to_euler()

# ---------- materials (box-projected scans, object space, metres)
def scan_mat(name, folder, size, tint=(1, 1, 1), rough_min=0.0, bump=1.0):
    m, nt = node_mat(name); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size,) * 3
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    def img(fn, col):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(ASSETS, folder, fn), check_existing=True)
        t.projection = 'BOX'; t.projection_blend = 0.15
        if not col: t.image.colorspace_settings.name = 'Non-Color'
        nt.links.new(mp.outputs[0], t.inputs[0]); return t
    d = img('Diffuse.jpg', True); r = img('Rough.jpg', False); n = img('nor_gl.jpg', False)
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    nt.links.new(d.outputs['Color'], mix.inputs['A']); mix.inputs['B'].default_value = (*tint, 1)
    # soot/grime: large-scale noise darkening, typical of 1940s coal-smoke London
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.35; nz.inputs['Detail'].default_value = 4; nt.links.new(tc.outputs['Object'], nz.inputs[0])
    g = nt.nodes.new('ShaderNodeMix'); g.data_type = 'RGBA'; g.blend_type = 'MULTIPLY'
    nt.links.new(M(nt, 'MULTIPLY', M(nt, 'MAXIMUM', 0, M(nt, 'SUBTRACT', nz.outputs['Fac'], 0.45)), 1.6), g.inputs['Factor'])
    nt.links.new(mix.outputs['Result'], g.inputs['A']); g.inputs['B'].default_value = (0.45, 0.43, 0.40, 1)
    nt.links.new(g.outputs['Result'], b.inputs['Base Color'])
    nt.links.new(M(nt, 'MAXIMUM', r.outputs['Color'], rough_min), b.inputs['Roughness'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = bump; nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    nt.links.new(b.outputs[0], o.inputs['Surface']); return m
def flat(name, col, rough=0.6, metal=0.0, spec=0.5):
    m, nt = node_mat(name); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    nt.links.new(b.outputs[0], o.inputs['Surface']); return m

BRICK_R = scan_mat('BrickRed', 'red_brick_03', 1.3, (0.85, 0.78, 0.74))
BRICK_Y = scan_mat('BrickYellow', 'yellow_bricks', 1.0, (0.72, 0.66, 0.56))
SLATE = scan_mat('Slate', 'roof_slates_02', 2.5, (0.55, 0.57, 0.60), 0.5)
ASPH = scan_mat('Asphalt', 'asphalt_02', 4.0, (0.75, 0.75, 0.75), 0.7)
PAVE = scan_mat('Pavement', 'concrete_pavement', 2.5, (0.85, 0.83, 0.80), 0.7)
RENDER = flat('Roughcast', (0.62, 0.60, 0.55), 0.95)
PAINT = flat('WhitePaint', (0.70, 0.69, 0.66), 0.45)
GLASS = flat('Glass', (0.015, 0.016, 0.02), 0.06, 0.0)
DOOR = flat('Door', (0.06, 0.07, 0.06), 0.4)
POT = flat('ChimneyPot', (0.35, 0.18, 0.10), 0.8)
LEAD = flat('Lead', (0.20, 0.21, 0.22), 0.5, 0.6)
LAWN = flat('Lawn', (0.10, 0.13, 0.06), 0.95)
KERB = flat('Kerb', (0.40, 0.40, 0.39), 0.85)

# ---------- mesh helpers
def mesh_obj(name, bm, mat, col):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(mat)
    o = bpy.data.objects.new(name, me); col.objects.link(o); return o
def box(name, c, s, mat, col, rz=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
        if rz: v.co.rotate(__import__('mathutils').Matrix.Rotation(rz, 3, 'Z'))
        v.co += Vector(c)
    return mesh_obj(name, bm, mat, col)
def prism(name, poly, z0, z1, mat, col):
    bm = bmesh.new(); lo = [bm.verts.new((x, y, z0)) for x, y in poly]; hi = [bm.verts.new((x, y, z1)) for x, y in poly]
    bm.faces.new(lo[::-1]); bm.faces.new(hi)
    for i in range(len(poly)):
        j = (i + 1) % len(poly); bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return mesh_obj(name, bm, mat, col)
def hip_roof(name, x0, x1, y0, y1, z0, h, mat, col):
    """Hipped roof over a rectangle; ridge along the longer side."""
    bm = bmesh.new(); w, d = x1 - x0, y1 - y0; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    a, b_, c, e = [bm.verts.new(p) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0))]
    if w >= d:
        r1 = bm.verts.new((x0 + d / 2, cy, z0 + h)); r2 = bm.verts.new((x1 - d / 2, cy, z0 + h))
        bm.faces.new((a, b_, r2, r1)); bm.faces.new((b_, c, r2)); bm.faces.new((c, e, r1, r2)); bm.faces.new((e, a, r1))
    else:
        r1 = bm.verts.new((cx, y0 + w / 2, z0 + h)); r2 = bm.verts.new((cx, y1 - w / 2, z0 + h))
        bm.faces.new((a, b_, r1)); bm.faces.new((b_, c, r2, r1)); bm.faces.new((c, e, r2)); bm.faces.new((e, a, r1, r2))
    bm.faces.new((e, c, b_, a)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm, mat, col)
def window(name, p, nrm, w, h, col):
    """Sash window on a wall at centre p facing nrm: white frame, dark glass, meeting rail and a centre bar."""
    t = Vector((-nrm.y, nrm.x, 0)); rz = math.atan2(nrm.y, nrm.x) - math.pi / 2
    box(name + 'F', p + nrm * 0.03, (w, 0.06, h), PAINT, col, rz)
    box(name + 'G', p + nrm * 0.065, (w - 0.14, 0.01, h - 0.14), GLASS, col, rz)
    box(name + 'R', p + nrm * 0.08 + Vector((0, 0, 0.05)), (w - 0.1, 0.04, 0.06), PAINT, col, rz)
    box(name + 'V', p + nrm * 0.08, (0.05, 0.04, h - 0.1), PAINT, col, rz)
    box(name + 'S', p + nrm * 0.06 - Vector((0, 0, h / 2 + 0.05)), (w + 0.12, 0.16, 0.08), PAINT, col, rz)   # sill

lib = bpy.data.collections.new('HouseLib'); sc.collection.children.link(lib); lib.hide_render = True; lib.hide_viewport = True
def house_pair(vname, brick, upper_render):
    """Semi-detached Edwardian pair, front facing -Y at y = 0, plot centred on x = 0; 2 x 7 m wide, 9 m deep."""
    col = bpy.data.collections.new(vname); lib.children.link(col)
    W, D, EAV = 14.0, 9.0, 6.0
    box('Body', (0, D / 2, EAV / 2), (W, D, EAV), brick, col)
    if upper_render: box('Render', (0, D / 2, EAV * 0.75), (W + 0.04, D + 0.04, EAV * 0.5 - 0.1), RENDER, col)
    box('Plinth', (0, D / 2, 0.25), (W + 0.06, D + 0.06, 0.5), BRICK_Y if brick is BRICK_R else BRICK_R, col)
    box('Eaves', (0, D / 2, EAV + 0.05), (W + 0.7, D + 0.7, 0.12), PAINT, col)
    hip_roof('Roof', -W / 2 - 0.35, W / 2 + 0.35, -0.35, D + 0.35, EAV + 0.1, 3.6, SLATE, col)
    for sx in (-1, 1):                            # each half: a two-storey canted bay, a door, a window over the door
        bx = sx * 4.2
        poly = [(bx - 1.4, 0.01), (bx + 1.4, 0.01), (bx + 0.9, -0.85), (bx - 0.9, -0.85)]
        prism('Bay', poly, 0.0, EAV - 0.1, brick, col)
        box('BayBand', (bx, -0.42, 3.0), (2.9, 0.9, 0.18), PAINT, col)
        prism('BayTop', [(x * 1.03 + bx * (1 - 1.03), y * 1.05) for x, y in poly], EAV - 0.1, EAV + 0.05, LEAD, col)
        for zc in (1.55, 4.45):
            window('W', Vector((bx, -0.86, zc)), Vector((0, -1, 0)), 1.5, 1.7, col)
            for side in (-1, 1):
                nrm = Vector((side * 0.86, -0.5, 0)).normalized(); c = Vector((bx + side * 1.15, -0.43, zc))
                window('Ws', c, nrm, 0.55, 1.7, col)
        dx = sx * 1.6
        box('Porch', (dx, -0.05, 1.15), (1.5, 0.4, 2.3), brick, col); box('Door', (dx, -0.26, 1.05), (0.95, 0.05, 2.05), DOOR, col)
        box('Fan', (dx, -0.27, 2.25), (0.8, 0.03, 0.3), GLASS, col); box('Hood', (dx, -0.4, 2.45), (1.7, 0.9, 0.1), PAINT, col)
        window('Wd', Vector((dx, 0.0, 4.4)), Vector((0, -1, 0)), 0.9, 1.3, col)
        window('Wside', Vector((sx * (W / 2), D * 0.6, 4.3)), Vector((sx, 0, 0)), 0.9, 1.3, col)
        # chimney stacks: party wall (centre) and the side walls, with pots
        for cx_ in (sx * 0.0, sx * (W / 2 - 0.6)):
            if cx_ == 0 and sx > 0: continue
            box('Stack', (cx_, D * 0.55, EAV + 3.4), (0.9 if cx_ == 0 else 0.7, 1.4, 2.6), brick, col)
            box('StackCap', (cx_, D * 0.55, EAV + 4.75), (1.05 if cx_ == 0 else 0.85, 1.55, 0.12), brick, col)
            for k in range(3 if cx_ == 0 else 2):
                yy = D * 0.55 + (k - (1 if cx_ == 0 else 0.5)) * 0.42
                bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.13, depth=0.6, location=(cx_, yy, EAV + 5.1)); p = bpy.context.object
                for u in list(p.users_collection): u.objects.unlink(p)
                col.objects.link(p); p.data.materials.append(POT)
    # front garden: low brick wall with gate gaps, lawn
    for sx in (-1, 1):
        box('GWall', (sx * 4.1, -5.3, 0.4), (5.6, 0.25, 0.8), brick, col)
    box('Lawn', (0, -2.7, 0.03), (W, 5.0, 0.06), LAWN, col)
    return col

VARIANTS = [house_pair('HA', BRICK_R, True), house_pair('HB', BRICK_R, False), house_pair('HC', BRICK_Y, False), house_pair('HD', BRICK_Y, True)]

# ---------- street: asphalt, kerbs, pavements; ground beyond
ROAD_HALF, PAVE_W, FRONT = 4.2, 2.3, 11.8           # house fronts at |y| = FRONT
box('Road', (300, 0, -0.05), (1400, 2 * ROAD_HALF, 0.1), ASPH, sc.collection)
for s in (-1, 1):
    box('Kerb', (300, s * (ROAD_HALF + 0.08), 0.06), (1400, 0.16, 0.14), KERB, sc.collection)
    box('Pave', (300, s * (ROAD_HALF + 0.16 + PAVE_W / 2), 0.06), (1400, PAVE_W, 0.12), PAVE, sc.collection)
bpy.ops.mesh.primitive_plane_add(size=4000, location=(300, 0, -0.02)); gp = bpy.context.object; gp.data.materials.append(LAWN)

rng = random.Random(1944)
houses = []
def place_row(y_front, facing_south, x0, x1):
    x = x0
    while x < x1:
        v = rng.choice(VARIANTS); e = bpy.data.objects.new('H', None); e.instance_type = 'COLLECTION'; e.instance_collection = v
        e.location = (x, y_front, 0) if facing_south else (x, -y_front, 0)
        e.rotation_euler = (0, 0, 0 if facing_south else math.pi); sc.collection.objects.link(e); houses.append(e)
        x += 14.0 + rng.choice((2.6, 3.0, 3.4))
for k, yf in enumerate((FRONT, FRONT + 60, FRONT + 120, FRONT + 180)):     # this street + parallel streets behind
    place_row(yf, True, -40 + 7 * k, 900); place_row(yf, False, -36 + 5 * k, 900)

# ---------- trees: street trees on the pavement and back-garden trees (broadleaf scans)
vlib = bpy.data.collections.new('VegLib'); sc.collection.children.link(vlib); vlib.hide_render = True; vlib.hide_viewport = True
def variants(aid):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, aid, aid + '.gltf'))
    new = [o for o in bpy.data.objects if o not in before]; out = []
    for o in [o for o in new if o.type == 'MESH']:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
        pts = [mw @ Vector(c) for c in o.bound_box]
        lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
        cl = bpy.data.collections.new(o.name); vlib.children.link(cl)
        for u in list(o.users_collection): u.objects.unlink(o)
        cl.objects.link(o); o.location -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)); out.append((cl, hi.z - lo.z))
    for o in new:
        if o.type != 'MESH' and o.name in bpy.data.objects: bpy.data.objects.remove(o, do_unlink=True)
    return out
def inst(kind, x, y, h):
    cl, h0 = kind; e = bpy.data.objects.new('t', None); e.instance_type = 'COLLECTION'; e.instance_collection = cl
    e.location = (x, y, 0); e.rotation_euler = (0, 0, rng.uniform(0, 6.28)); e.scale = (h / h0,) * 3; sc.collection.objects.link(e); return e
trees = variants('island_tree_01') + variants('island_tree_02'); shrubs = variants('shrub_01') + variants('shrub_03')
for s in (-1, 1):
    x = 300.0 if s < 0 else 330.0      # street trees only far down (near ones hid the blast)
    while x < 900:
        if not (s < 0 and x < 14):                    # keep the camera's own front clear
            inst(rng.choice(trees), x + rng.uniform(-1, 1), s * (ROAD_HALF + 1.6), rng.uniform(13, 17))
        x += rng.uniform(30, 45)
for k in range(1600):                                 # back gardens: between rows, crowns over the roofs
    x = rng.uniform(-40, 900); band = rng.choice((1, 2, 3)); s = rng.choice((-1, 1))
    y = s * (FRONT + 60 * band - rng.uniform(20, 42))
    inst(rng.choice(trees), x, y, rng.uniform(10, 17))
for e in houses:                                      # hedges behind the garden walls of this street
    if abs(e.location.y) > FRONT + 1 or e.location.x < 15: continue
    s = 1 if e.location.y > 0 else -1
    for k in range(5):
        inst(rng.choice(shrubs), e.location.x + rng.uniform(-6.5, 6.5), s * (FRONT - 4.6), rng.uniform(1.0, 1.5))

# ---------- haze: London coal smoke, a thin homogeneous volume (aerial perspective down the street)
bpy.ops.mesh.primitive_cube_add(size=1, location=(400, 0, 149)); hz = bpy.context.object; hz.name = 'Haze'; hz.scale = (2400, 2400, 300)
m, nt = node_mat('HazeVol'); hz.data.materials.append(m)
pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (0.85, 0.82, 0.78, 1); pv.inputs['Density'].default_value = arg('--haze', default=0.0012)
pv.inputs['Anisotropy'].default_value = 0.4; o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs[0], o.inputs['Volume'])

# ---------- the impact: houses gone, rubble, fireball, flash, dust column, base surge, debris
gone = [e for e in houses if (Vector((e.location.x, e.location.y + (4.5 if e.location.y > 0 else -4.5), 0)) - IMPACT).length < 16]
for e in gone:
    e.hide_render = False; e.keyframe_insert('hide_render', frame=frame_of(-0.01)); e.hide_render = True; e.keyframe_insert('hide_render', frame=frame_of(0.0))
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1, location=IMPACT); rub = bpy.context.object; rub.name = 'Rubble'
rub.scale = (17, 13, 3.2); rub.data.materials.append(scan_mat('RubbleMat', 'red_brick_03', 1.2, (0.55, 0.5, 0.46)))
dm = rub.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new('rn', 'CLOUDS'); tx.noise_scale = 0.25; dm.texture = tx; dm.strength = 0.5
rub.hide_render = True; rub.keyframe_insert('hide_render', frame=frame_of(-0.01)); rub.hide_render = False; rub.keyframe_insert('hide_render', frame=frame_of(0.0))

def column():
    S = 260.0
    bpy.ops.mesh.primitive_cube_add(size=1, location=(IMPACT.x, IMPACT.y, S / 2 - 3)); c = bpy.context.object; c.name = 'Column'; c.scale = (S, S, S)
    m, nt = node_mat('ColumnVol'); c.data.materials.append(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (S, S, S)
    mp.inputs['Location'].default_value = (0, 0, S / 2 - 3); nt.links.new(tc.outputs['Object'], mp.inputs[0])
    s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(mp.outputs[0], s.inputs[0])
    x = M(nt, 'SUBTRACT', s.outputs['X'], tval(nt, lambda t: 1.2 * max(0, t))); y = s.outputs['Y']; z = s.outputs['Z']   # light westerly drift
    rr = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', x, x), M(nt, 'MULTIPLY', y, y)))
    n4 = nt.nodes.new('ShaderNodeTexNoise'); n4.noise_dimensions = '4D'; n4.inputs['Scale'].default_value = 0.05; n4.inputs['Detail'].default_value = 7; n4.inputs['Roughness'].default_value = 0.62
    nt.links.new(mp.outputs[0], n4.inputs['Vector']); nt.links.new(tval(nt, lambda t: 0.18 * max(0, t)), n4.inputs['W'])
    turb = M(nt, 'SUBTRACT', n4.outputs['Fac'], 0.5)
    H = tval(nt, lambda t: 0 if t <= 0 else 75 * (1 - math.exp(-t / 1.6)) + 6)          # top of the column
    Rs = tval(nt, lambda t: 0 if t <= 0 else 7 + 5 * math.sqrt(t))                       # stem radius at the ground
    Rc = tval(nt, lambda t: 0 if t <= 0 else 9 + 3.5 * t)                                  # cap radius
    Rb = tval(nt, lambda t: 0 if t <= 0 else 55 * (1 - math.exp(-t / 1.0)))              # base surge radius
    # stem: widening cone up to H
    stem = M(nt, 'SUBTRACT', M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', 1.0, M(nt, 'DIVIDE', rr, M(nt, 'ADD', Rs, M(nt, 'MULTIPLY', z, 0.18)))), M(nt, 'LESS_THAN', z, H)), M(nt, 'MULTIPLY', M(nt, 'GREATER_THAN', z, H), 10.0))
    # cap: flattened ball centred at H
    dz = M(nt, 'DIVIDE', M(nt, 'SUBTRACT', z, H), M(nt, 'MULTIPLY', Rc, 0.62))
    cap = M(nt, 'SUBTRACT', 1.0, M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'POWER', M(nt, 'DIVIDE', rr, Rc), 2.0), M(nt, 'MULTIPLY', dz, dz))))
    # base surge: low ring running out along the ground
    base = M(nt, 'SUBTRACT', 1.0, M(nt, 'ADD', M(nt, 'DIVIDE', rr, M(nt, 'ADD', Rb, 0.1)), M(nt, 'DIVIDE', z, tval(nt, lambda t: 6 + 2.5 * max(0, t)))))
    shape = M(nt, 'MAXIMUM', M(nt, 'MAXIMUM', stem, cap), base)
    dens = M(nt, 'MAXIMUM', 0, M(nt, 'ADD', shape, M(nt, 'MULTIPLY', turb, 1.5)))
    dens = M(nt, 'MULTIPLY', M(nt, 'MINIMUM', 1.0, M(nt, 'MULTIPLY', dens, 2.5)), tval(nt, lambda t: 0 if t <= 0 else min(1, t / 0.15) * arg('--cdens', default=0.7)))
    pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (0.62, 0.57, 0.50, 1); pv.inputs['Anisotropy'].default_value = 0.25   # brick/plaster dust, little soot
    nt.links.new(dens, pv.inputs['Density'])
    # fireball glow inside the first half second (amatol: short orange flash, little lingering fire)
    glow = M(nt, 'MULTIPLY', M(nt, 'MAXIMUM', 0, M(nt, 'SUBTRACT', 1.0, M(nt, 'DIVIDE', M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'MULTIPLY', rr, rr), M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', z, 8), M(nt, 'SUBTRACT', z, 8)))), tval(nt, lambda t: 3 + 22 * max(0, t) ** 0.5)))), tval(nt, lambda t: 0 if t <= 0 else 600 * math.exp(-t / 0.05)))
    glow = M(nt, 'MULTIPLY', glow, M(nt, 'MAXIMUM', 0, M(nt, 'ADD', 0.5, M(nt, 'MULTIPLY', turb, 3.0))))
    pv.inputs['Emission Color'].default_value = (1.0, 0.62, 0.28, 1); nt.links.new(glow, pv.inputs['Emission Strength'])
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs[0], o.inputs['Volume'])
column()
fl = bpy.data.lights.new('Flash', 'POINT'); fl.color = (1.0, 0.75, 0.45); fl.shadow_soft_size = 6
flo = bpy.data.objects.new('Flash', fl); sc.collection.objects.link(flo); flo.location = IMPACT + Vector((0, 0, 12))
def flash(t): return 0.0 if t < 0 else 6.0e8 * math.exp(-t / 0.06)

# incoming rocket (motion blurred streak): olive V-2 along its path, keyframed per frame
import v2
rocket = v2.build(scheme='olive')
dirv = Vector((math.cos(ANG_IN) * 0.6, math.cos(ANG_IN) * 0.8, -math.sin(ANG_IN)))       # travel direction (comes from the east-north-east... drawn from +x+y)
dirv = Vector((-abs(dirv.x), -abs(dirv.y), dirv.z)).normalized()
up = -dirv; rot = up.to_track_quat('Z', 'Y').to_euler()
for f in range(frame_of(-0.6), frame_of(0.0) + 1):
    t = T0 + (f - 1) / FPS
    rocket.location = IMPACT - dirv * (V_IN * -t) if t < 0 else IMPACT - up * 30
    rocket.rotation_euler = rot; rocket.keyframe_insert('location', frame=f); rocket.keyframe_insert('rotation_euler', frame=f)
    rocket.hide_render = t >= 0; rocket.keyframe_insert('hide_render', frame=f)

# debris: brick/timber chunks thrown on ballistic arcs (keyframed, blurred)
dmat = flat('Debris', (0.08, 0.07, 0.06), 0.9)
for k in range(260):
    sz = rng.uniform(0.2, 0.9); o = box(f'Deb{k}', (0, 0, 0), (sz, sz * rng.uniform(0.4, 1), sz * rng.uniform(0.3, 1)), dmat, sc.collection)
    v = rng.uniform(14, 45); a = rng.uniform(0, 2 * math.pi); el = math.radians(rng.uniform(25, 82))
    vel = Vector((v * math.cos(el) * math.cos(a), v * math.cos(el) * math.sin(a), v * math.sin(el))); spin = Vector([rng.uniform(-14, 14) for _ in range(3)])
    o.hide_render = True; o.keyframe_insert('hide_render', frame=1)
    for f in range(frame_of(0.0), frame_of(7.5) + 1):
        t = T0 + (f - 1) / FPS
        p = IMPACT + Vector((0, 0, 3)) + vel * t + Vector((0, 0, -4.9 * t * t)); vis = p.z > 0
        o.location = p if vis else Vector((p.x, p.y, -5)); o.rotation_euler = spin * t
        o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_euler', frame=f)
        o.hide_render = not vis; o.keyframe_insert('hide_render', frame=f)

# ---------- camera: first-floor window across the street, slow drift, blast-wave shake at T_SHOCK
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = arg('--lens', default=35.0); cam.data.sensor_width = 36; cam.data.clip_end = 6000
def shake(t):
    a = 0.0 if t < T_SHOCK else 0.9 * math.exp(-(t - T_SHOCK) / 0.35)
    return Vector((a * 0.06 * math.sin(t * 71), a * 0.04 * math.sin(t * 53 + 1), a * 0.09 * math.sin(t * 89 + 2)))
for f in range(1, frame_of(7.4) + 2):
    t = T0 + (f - 1) / FPS
    hand = Vector((0.03 * math.sin(t * 1.3), 0.02 * math.sin(t * 0.9 + 1), 0.025 * math.sin(t * 1.7 + 2)))
    cam.location = CAM_POS + hand + shake(t) * 0.6
    lift = 0.0 if t < 0 else 16 * (1 - math.exp(-t / 2.4))                               # tilt up after the column
    aim = Vector((IMPACT.x, 2.0, 9 + lift)); d = aim - cam.location
    e = d.to_track_quat('-Z', 'Y').to_euler(); e.x += shake(t).z * 0.12; e.y += shake(t).x * 0.12
    cam.rotation_euler = e; cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_euler', frame=f)

def set_time(T):
    sc.frame_set(frame_of(T))
    for n, fn in TV: n.outputs[0].default_value = fn(T)
    fl.energy = flash(T)

for f in FRAMES:
    if os.path.exists(f['out']): continue
    set_time(f['T']); sc.render.filepath = f['out']
    bpy.ops.render.render(write_still=True); print('WROTE', f['out'], flush=True)
