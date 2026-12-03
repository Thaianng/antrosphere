"""CDKG-04 "Saturn V và N1" Blender shots: rockets and engines in a studio / dusk / night set. Film seconds = CDKG-04
voice time (spans in cdkg04_frames.py; frame k = t0 + (k-1)/24). Every shot is a pure function of film time T.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg04_base.py -- --shot S (--frames f.json | --t T --out x.png) [--spp N] [--res W H] [--ev E]
    python lib3d/scenes/cdkg04_frames.py <SHOT>      # writes videos/CDKG/CDKG-04/assets/blender/<SHOT>/frames.json

Shots (cue times follow the words in assets/audio/scene-words.json):
  BASE_O  7.0-11.4    N1 Block A base from below, unlit: 30 dark nozzles (24 + 6), cool rim light, slow drift.
  RACE    11.4-18.6   Saturn V (left) and N1 (right), 250 m apart, true scale, silhouettes against a dusk sky; slow push-in.
  BASE_L  21.8-26.2   same base view; outer 24 light in a 1.5 s sweep from 22.0, inner 6 at 23.7 ("ba mươi"); short plumes.
  RACE_N  26.2-30.4   N1 alone at night on its launch table, xenon floods from below; rocket in the right half (card left).
  SCALE   59.6-67.4   Saturn V beside a 35-storey, 111 m glass office block, daylight, side-on telephoto, slow truck.
  ENGPAIR 150.2-158.0 NK-15 beside the F-1 (n1.engine_pair) on a black studio floor, soft top light, ~20 deg arc; pair right.
  BASE_R  158.0-164.8 base from below turning about the axis; outer ring glows softly at "hai mươi tư" (161.6), inner at
                      "sáu" (163.4). No plumes.
  BASE_P  172.6-184.8 camera under the base inside the engine cluster, all 30 burning, vibration grows; at "tắt" (181.9) the
                      outer engine on the left of frame goes dark.
  BASE_X  184.8-191.0 base, all lit; engine 6 fails with a red flash and sparks at "hỏng" (188.5), engine 18 opposite
                      shuts down cleanly at "tắt" (189.4).
  BASE_D  252.4-260.8 base unlit in near darkness, pull-back from one outer nozzle to the whole base.
Models: lib3d/craft/n1.py (scheme '3l'), lib3d/craft/saturn_v.py. No text in the render."""
import bpy, bmesh, math, sys, os, json, time
from mathutils import Vector, Quaternion, Matrix

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'lib3d', 'craft')); sys.path.insert(0, HERE)
import n1 as N1
from cdkg04_frames import SPAN
DL = os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-01', 'assets', 'dl')          # Poly Haven CC0 textures (not committed)
PH = os.path.join(ROOT, 'videos', '_lab', 'saturn-launch', 'tex', 'ph')

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='BASE_O', cast=str).upper()
T0, T1 = SPAN[SHOT]
OUTDIR = os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-04', 'assets', 'blender')
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else \
    [{'T': arg('--t', default=(T0 + T1) / 2), 'out': arg('--out', default=os.path.join(OUTDIR, '_look', f'{SHOT}.png'), cast=str)}]
RES = arg('--res', 2, [1920, 1080], int)
SPP_DEFAULT = {'BASE_O': 64, 'RACE': 48, 'BASE_L': 64, 'RACE_N': 64, 'SCALE': 48, 'ENGPAIR': 96, 'BASE_R': 64,
               'BASE_P': 64, 'BASE_X': 64, 'BASE_D': 64}
SPP = arg('--spp', default=SPP_DEFAULT[SHOT], cast=int)

def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def ramp(T, a, b): return ss((T - a) / (b - a))

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True
try: sc.cycles.denoiser = 'OPTIX'
except Exception: pass
sc.cycles.max_bounces = 6; sc.cycles.transparent_max_bounces = 96; sc.cycles.volume_bounces = 0
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
sc.render.fps = 24
try: sc.cycles.use_light_tree = True
except Exception: pass
COL = sc.collection

# ------------------------------------------------------------------ helpers
def link(o, col=None): (col or COL).objects.link(o); return o
def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt
def MATH(nt, op, a, b=None, c=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((a, b, c)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: nt.links.new(v, n.inputs[k])
    return n.outputs[0]
def principled(name, col, rough=0.5, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m
def bsdf(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')

def area(name, loc, aim, size, energy, col=(1, 1, 1), size_y=None, spread=None, shape='RECTANGLE'):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.color = col; l.shape = shape; l.size = size
    if size_y: l.size_y = size_y
    if spread: l.spread = math.radians(spread)
    o = link(bpy.data.objects.new(name, l)); o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def spot(name, loc, aim, energy, col=(1, 1, 1), angle=40, blend=0.5, r=0.1):
    l = bpy.data.lights.new(name, 'SPOT'); l.energy = energy; l.color = col; l.spot_size = math.radians(angle); l.spot_blend = blend
    l.shadow_soft_size = r
    o = link(bpy.data.objects.new(name, l)); o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def point(name, loc, energy, col=(1, 1, 1), r=0.1):
    l = bpy.data.lights.new(name, 'POINT'); l.energy = energy; l.color = col; l.shadow_soft_size = r
    o = link(bpy.data.objects.new(name, l)); o.location = loc; return o

cam = link(bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))); sc.camera = cam
cam.data.sensor_width = 36; cam.data.clip_start = 0.05; cam.data.clip_end = 60000
def set_cam(pos, aim, lens, roll=0.0, up=None):
    cam.location = pos; d = Vector(aim) - Vector(pos)
    if up is None: q = d.to_track_quat('-Z', 'Y')
    else:                                          # explicit image-up vector (axial views straight up the rocket)
        z = -d.normalized(); x = Vector(up).cross(z).normalized(); y = z.cross(x)
        q = Matrix((x, y, z)).transposed().to_quaternion()
    if roll: q = q @ Quaternion((0, 0, 1), math.radians(roll))
    cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = q; cam.data.lens = lens
def orbit(centre, dist, az, el):
    a, e = math.radians(az), math.radians(el)
    return Vector(centre) + Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e))) * dist
def shake(T, amp, seed=0.0):
    """camera vibration: sum of incommensurate sines (pure function of T)."""
    f = ((17.3, 0.0), (23.9, 1.7), (31.1, 4.2), (9.7, 2.9))
    return Vector([amp * sum(math.sin(w * T + p + seed * (k + 1) * 1.37) / (1 + j) for j, (w, p) in enumerate(f)) / 2.1 for k in range(3)])

# ------------------------------------------------------------------ world: physical sky + optional star field
def sky_world(el_deg, az_deg, intensity=1.0, aerosol=1.5, strength=1.0, stars=0.0, star_scale=160.0, star_r=0.035, air=1.0, light_k=1.0, sat=1.0):
    """Nishita / multiple-scattering sky. az: compass-ish rotation, sun direction (sin az, cos az) in x, y.
    stars: brightness of a sparse star field above ~8 deg elevation (only where the sky is dark enough to see it).
    light_k < 1 dims the sky as a light source only (camera rays keep it): deeper silhouettes against a twilight sky."""
    w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; nt = w.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    sky = nt.nodes.new('ShaderNodeTexSky'); types = [i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]
    sky.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in types else 'NISHITA'
    sky.sun_elevation = math.radians(el_deg); sky.sun_rotation = math.radians(az_deg); sky.sun_intensity = intensity
    sky.aerosol_density = aerosol
    try: sky.air_density = air
    except Exception: pass
    bg = nt.nodes.new('ShaderNodeBackground'); bg.inputs[1].default_value = strength; out = nt.nodes.new('ShaderNodeOutputWorld')
    src = sky.outputs[0]
    if stars:
        tc = nt.nodes.new('ShaderNodeTexCoord'); nrm = nt.nodes.new('ShaderNodeVectorMath'); nrm.operation = 'NORMALIZE'
        nt.links.new(tc.outputs['Generated'], nrm.inputs[0])
        vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = star_scale; vo.inputs['Randomness'].default_value = 1.0
        nt.links.new(nrm.outputs[0], vo.inputs['Vector'])
        sep = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(vo.outputs['Color'], sep.inputs[0])
        dot = nt.nodes.new('ShaderNodeMapRange'); dot.inputs['From Min'].default_value = star_r; dot.inputs['From Max'].default_value = 0.0
        nt.links.new(vo.outputs['Distance'], dot.inputs['Value'])
        keep = MATH(nt, 'GREATER_THAN', sep.outputs['Red'], 0.955)                          # ~4.5 % of cells hold a star
        mag = MATH(nt, 'POWER', sep.outputs['Green'], 6.0)                                   # few bright, many faint
        sx = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(nrm.outputs[0], sx.inputs[0])
        hgt = nt.nodes.new('ShaderNodeMapRange'); hgt.inputs['From Min'].default_value = 0.10; hgt.inputs['From Max'].default_value = 0.45
        nt.links.new(sx.outputs['Z'], hgt.inputs['Value'])
        s = MATH(nt, 'MULTIPLY', MATH(nt, 'MULTIPLY', MATH(nt, 'MULTIPLY', MATH(nt, 'POWER', dot.outputs[0], 2.0), keep),
                                      MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', mag, 6.0), 0.25)), hgt.outputs[0])
        s = MATH(nt, 'MULTIPLY', s, stars)
        add = nt.nodes.new('ShaderNodeMix'); add.data_type = 'RGBA'; add.blend_type = 'ADD'; add.inputs['Factor'].default_value = 1.0
        nt.links.new(src, add.inputs['A']); cc = nt.nodes.new('ShaderNodeCombineColor'); [nt.links.new(s, cc.inputs[i]) for i in range(3)]
        tint = nt.nodes.new('ShaderNodeMix'); tint.data_type = 'RGBA'; tint.blend_type = 'MULTIPLY'; tint.inputs['Factor'].default_value = 1.0
        nt.links.new(cc.outputs[0], tint.inputs['A']); tint.inputs['B'].default_value = (0.85, 0.9, 1.0, 1)
        nt.links.new(tint.outputs['Result'], add.inputs['B']); src = add.outputs['Result']
    if sat != 1.0:
        hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = sat; nt.links.new(src, hs.inputs['Color'])
        nt.links.new(hs.outputs['Color'], bg.inputs[0])
    else: nt.links.new(src, bg.inputs[0])
    if light_k != 1.0:
        lp = nt.nodes.new('ShaderNodeLightPath'); bg2 = nt.nodes.new('ShaderNodeBackground'); bg2.inputs[1].default_value = strength * light_k
        nt.links.new(src, bg2.inputs[0]); mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0])
        nt.links.new(bg2.outputs[0], mx.inputs[1]); nt.links.new(bg.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    else: nt.links.new(bg.outputs[0], out.inputs[0])
    return w, sky, bg

def dark_world(zenith=(0.0025, 0.0045, 0.010), horizon=(0.0045, 0.005, 0.0065), strength=1.0):
    """near-black night/studio sky: faint blue gradient (no sun), used behind the base views."""
    w = bpy.data.worlds.new('Dark'); sc.world = w; w.use_nodes = True; nt = w.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sx.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -0.2; mr.inputs['From Max'].default_value = 0.9
    nt.links.new(sx.outputs['Z'], mr.inputs['Value'])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs['A'].default_value = (*horizon, 1); mx.inputs['B'].default_value = (*zenith, 1)
    nt.links.new(mr.outputs[0], mx.inputs['Factor'])
    bg = nt.nodes.new('ShaderNodeBackground'); bg.inputs[1].default_value = strength; out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(mx.outputs['Result'], bg.inputs[0]); nt.links.new(bg.outputs[0], out.inputs[0])
    return w

# ------------------------------------------------------------------ ground: Poly Haven PBR + macro variation + distance haze
def pbr_ground(name, tex, size_m, tint=(1, 1, 1), haze=None, haze_d=(800.0, 9000.0), macro=0.5, bump=0.6, haze_k=1.0):
    m, nt = node_mat(name); out = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size_m,) * 3
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    imgs = {}
    for k, fn in (('d', 'Diffuse.jpg'), ('r', 'Rough.jpg'), ('n', 'nor_gl.jpg')):
        p = os.path.join(DL, tex, fn)
        if tex.startswith('ph:'):                       # videos/_lab/saturn-launch/tex/ph/<id>_diff|rough|nor_gl.jpg
            p = os.path.join(PH, tex[3:] + '_' + {'d': 'diff', 'r': 'rough', 'n': 'nor_gl'}[k] + '.jpg')
        if not os.path.exists(p): continue
        im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(p, check_existing=True)
        if k != 'd': im.image.colorspace_settings.name = 'Non-Color'
        nt.links.new(mp.outputs[0], im.inputs[0]); imgs[k] = im
    col = imgs['d'].outputs['Color'] if 'd' in imgs else None
    # macro variation so the tiling never reads (large noise, two scales)
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.011; nz.inputs['Detail'].default_value = 6
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 1 - macro; mr.inputs['To Max'].default_value = 1 + macro * 0.4
    nt.links.new(nz.outputs['Fac'], mr.inputs['Value'])
    tn = nt.nodes.new('ShaderNodeMix'); tn.data_type = 'RGBA'; tn.blend_type = 'MULTIPLY'; tn.inputs['Factor'].default_value = 1.0
    if col: nt.links.new(col, tn.inputs['A'])
    tn.inputs['B'].default_value = (*tint, 1)
    mv = nt.nodes.new('ShaderNodeMix'); mv.data_type = 'RGBA'; mv.blend_type = 'MULTIPLY'; mv.inputs['Factor'].default_value = 1.0
    nt.links.new(tn.outputs['Result'], mv.inputs['A']); cmb = nt.nodes.new('ShaderNodeCombineColor')
    for i in range(3): nt.links.new(mr.outputs[0], cmb.inputs[i])
    nt.links.new(cmb.outputs[0], mv.inputs['B']); c_out = mv.outputs['Result']
    if haze:                                              # aerial perspective on the ground only (cheap, no volume)
        cd = nt.nodes.new('ShaderNodeCameraData'); hz = nt.nodes.new('ShaderNodeMapRange')
        hz.inputs['From Min'].default_value = haze_d[0]; hz.inputs['From Max'].default_value = haze_d[1]
        nt.links.new(cd.outputs['View Distance'], hz.inputs['Value'])
        hm = nt.nodes.new('ShaderNodeMix'); hm.data_type = 'RGBA'; nt.links.new(hz.outputs[0], hm.inputs['Factor'])
        nt.links.new(c_out, hm.inputs['A']); hm.inputs['B'].default_value = (*haze, 1); c_out = hm.outputs['Result']
        em = nt.nodes.new('ShaderNodeMix'); em.data_type = 'RGBA'; nt.links.new(hz.outputs[0], em.inputs['Factor'])
        em.inputs['A'].default_value = (0, 0, 0, 1); em.inputs['B'].default_value = (*haze, 1)
        nt.links.new(em.outputs['Result'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = haze_k
    nt.links.new(c_out, b.inputs['Base Color'])
    if 'r' in imgs: nt.links.new(imgs['r'].outputs['Color'], b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value = 0.9
    if 'n' in imgs:
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = bump
        nt.links.new(imgs['n'].outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    nt.links.new(b.outputs[0], out.inputs['Surface'])
    return m

def ground_plane(name, mat, size=40000.0, z=0.0, at=(0, 0)):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size / 2); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.location = (at[0], at[1], z); o.data.materials.append(mat); return o

def horizon_hills(name, r, h0, h1, haze, seed=0.0, a0=-180.0, a1=180.0, n=720, k=1.0):
    """low ridge line all round (or over an azimuth sector) at distance r: hides the sky model's dark strip at 0 deg
    elevation and gives the plain a far edge. Heights from summed sines (deterministic), material fades into haze."""
    bm = bmesh.new(); top = []; bot = []
    for k in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * k / n)
        u = a * 7.0 + seed
        hh = h0 + (h1 - h0) * (0.5 + 0.25 * math.sin(u) + 0.15 * math.sin(2.7 * u + 1.3) + 0.1 * math.sin(6.1 * u + 0.4) + 0.05 * math.sin(15.3 * u))
        c, s_ = math.cos(a), math.sin(a)
        bot.append(bm.verts.new((r * c, r * s_, -5.0))); top.append(bm.verts.new((r * c, r * s_, hh)))
    for k in range(n): bm.faces.new((bot[k], bot[k + 1], top[k + 1], top[k]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    m, nt = node_mat(name + 'M'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (0.02, 0.018, 0.016, 1)
    b.inputs['Roughness'].default_value = 0.95; b.inputs['Emission Color'].default_value = (*haze, 1); b.inputs['Emission Strength'].default_value = k
    o_ = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(b.outputs[0], o_.inputs['Surface'])
    o = link(bpy.data.objects.new(name, me)); o.data.materials.append(m); return o

def box(name, centre, size, mat, bevel=0.0):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.location = centre; o.data.materials.append(mat)
    if bevel: bv = o.modifiers.new('bev', 'BEVEL'); bv.width = bevel; bv.segments = 2
    return o

# ------------------------------------------------------------------ exhaust: kerolox plume as additive emissive shells
# (30 overlapping volumes cost ~8x the frame budget; two nested shells with a view-angle falloff read the same from
# outside and stay cheap). Per-engine brightness and turbulence time come from object custom properties 'K', 'W'.
def _shell_mat(name, L, r, kind):
    """kind 'mantle': orange plume, bright and yellow at the exit, cooling to dull red down the length, soft edges from
    the facing ratio, turbulence (4D noise moving down the plume). kind 'core': white-yellow supersonic core with faint
    shock diamonds. Surface = transparent + emission (additive), so plumes stack like light."""
    m, nt = node_mat(name); N, Lk = nt.nodes, nt.links
    out = N.new('ShaderNodeOutputMaterial'); tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ')
    Lk.new(tc.outputs['Object'], sep.inputs[0]); Z = sep.outputs['Z']
    ak = N.new('ShaderNodeAttribute'); ak.attribute_type = 'OBJECT'; ak.attribute_name = 'K'
    aw = N.new('ShaderNodeAttribute'); aw.attribute_type = 'OBJECT'; aw.attribute_name = 'W'
    K, Wt = ak.outputs['Fac'], aw.outputs['Fac']
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5
    cen = MATH(nt, 'SUBTRACT', 1.0, lw.outputs['Facing'])                       # 1 looking through the axis, 0 at the edge
    t = MATH(nt, 'MINIMUM', MATH(nt, 'MAXIMUM', MATH(nt, 'DIVIDE', Z, L), 0.0), 1.0)
    head = MATH(nt, 'MINIMUM', MATH(nt, 'MULTIPLY', Z, 1.0 / ((0.4 if kind == 'mantle' else 0.15) * r)), 1.0)
    if kind == 'mantle':
        nz = N.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Scale'].default_value = 1.3 / r
        nz.inputs['Detail'].default_value = 4.0; nz.inputs['Roughness'].default_value = 0.62
        vsh = N.new('ShaderNodeVectorMath'); vsh.operation = 'SUBTRACT'; Lk.new(tc.outputs['Object'], vsh.inputs[0])
        sh = N.new('ShaderNodeCombineXYZ'); Lk.new(MATH(nt, 'MULTIPLY', Wt, 60.0), sh.inputs['Z']); Lk.new(sh.outputs[0], vsh.inputs[1])
        stretch = N.new('ShaderNodeVectorMath'); stretch.operation = 'MULTIPLY'; stretch.inputs[1].default_value = (1.0, 1.0, 0.22)
        Lk.new(vsh.outputs[0], stretch.inputs[0]); Lk.new(stretch.outputs[0], nz.inputs['Vector']); Lk.new(MATH(nt, 'MULTIPLY', Wt, 6.0), nz.inputs['W'])
        turb = MATH(nt, 'MAXIMUM', MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', MATH(nt, 'SUBTRACT', nz.outputs['Fac'], 0.5), 3.4), 1.0), 0.05)
        along = MATH(nt, 'POWER', MATH(nt, 'SUBTRACT', 1.0, t), 1.4)
        f = MATH(nt, 'MULTIPLY', MATH(nt, 'MULTIPLY', MATH(nt, 'MULTIPLY', MATH(nt, 'POWER', cen, 1.8), along), turb), head)
        rp = N.new('ShaderNodeValToRGB'); Lk.new(MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', t, 0.9), MATH(nt, 'MULTIPLY', MATH(nt, 'SUBTRACT', 1.0, cen), 0.3)), rp.inputs['Fac'])
        cr = rp.color_ramp; cr.elements[0].color = (1.0, 0.70, 0.26, 1); cr.elements[1].position = 1.0; cr.elements[1].color = (0.50, 0.11, 0.02, 1)
        cr.elements.new(0.25).color = (1.0, 0.48, 0.10, 1); cr.elements.new(0.60).color = (0.85, 0.25, 0.04, 1)
        col = rp.outputs['Color']; gain = 9.0
    else:
        nzc = N.new('ShaderNodeTexNoise'); nzc.noise_dimensions = '4D'; nzc.inputs['Scale'].default_value = 1.4 / r; nzc.inputs['Detail'].default_value = 3.0
        Lk.new(tc.outputs['Object'], nzc.inputs['Vector']); Lk.new(MATH(nt, 'MULTIPLY', Wt, 9.0), nzc.inputs['W'])
        dia = MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', MATH(nt, 'POWER', MATH(nt, 'ABSOLUTE', MATH(nt, 'SINE', MATH(nt, 'MULTIPLY', Z, math.pi / (1.5 * r)))), 4.0), 1.6), 0.35)
        f = MATH(nt, 'MULTIPLY', MATH(nt, 'MULTIPLY', MATH(nt, 'MULTIPLY', MATH(nt, 'POWER', cen, 3.0), dia), MATH(nt, 'MULTIPLY', head, MATH(nt, 'SUBTRACT', 1.0, MATH(nt, 'POWER', MATH(nt, 'DIVIDE', Z, L), 1.5)))),
                 MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', nzc.outputs['Fac'], 1.2), 0.4))
        cc = N.new('ShaderNodeCombineColor'); cc.inputs[0].default_value = 1.0; cc.inputs[1].default_value = 0.80; cc.inputs[2].default_value = 0.40
        col = cc.outputs[0]; gain = 4.5
    em = N.new('ShaderNodeEmission'); Lk.new(col, em.inputs['Color'])
    Lk.new(MATH(nt, 'MULTIPLY', MATH(nt, 'MULTIPLY', f, K), gain), em.inputs['Strength'])
    tr = N.new('ShaderNodeBsdfTransparent'); ad = N.new('ShaderNodeAddShader')
    Lk.new(tr.outputs[0], ad.inputs[0]); Lk.new(em.outputs[0], ad.inputs[1]); Lk.new(ad.outputs[0], out.inputs['Surface'])
    return m

def _vol_mat(name, L, r):
    """close-up variant: emission-only volume, density = soft radial profile x streaky turbulence (noise stretched
    along the flow, moving down it with W), yellow-white at the exit -> orange -> dull red. Same K/W properties."""
    m, nt = node_mat(name); N, Lk = nt.nodes, nt.links
    out = N.new('ShaderNodeOutputMaterial'); tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ')
    Lk.new(tc.outputs['Object'], sep.inputs[0]); X, Y, Z = sep.outputs['X'], sep.outputs['Y'], sep.outputs['Z']
    ak = N.new('ShaderNodeAttribute'); ak.attribute_type = 'OBJECT'; ak.attribute_name = 'K'
    aw = N.new('ShaderNodeAttribute'); aw.attribute_type = 'OBJECT'; aw.attribute_name = 'W'
    K, Wt = ak.outputs['Fac'], aw.outputs['Fac']
    t = MATH(nt, 'MINIMUM', MATH(nt, 'MAXIMUM', MATH(nt, 'DIVIDE', Z, L), 0.0), 1.0)
    rho = MATH(nt, 'SQRT', MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', X, X), MATH(nt, 'MULTIPLY', Y, Y)))
    rz = MATH(nt, 'MULTIPLY', MATH(nt, 'ADD', MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', MATH(nt, 'SQRT', t), 0.9), MATH(nt, 'MULTIPLY', MATH(nt, 'MULTIPLY', t, t), 0.9)), 0.95), r)
    q = MATH(nt, 'DIVIDE', rho, rz)
    nz = N.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Scale'].default_value = 1.6 / r
    nz.inputs['Detail'].default_value = 5.0; nz.inputs['Roughness'].default_value = 0.6
    vsh = N.new('ShaderNodeVectorMath'); vsh.operation = 'SUBTRACT'; Lk.new(tc.outputs['Object'], vsh.inputs[0])
    sh = N.new('ShaderNodeCombineXYZ'); Lk.new(MATH(nt, 'MULTIPLY', Wt, 60.0), sh.inputs['Z']); Lk.new(sh.outputs[0], vsh.inputs[1])
    st = N.new('ShaderNodeVectorMath'); st.operation = 'MULTIPLY'; st.inputs[1].default_value = (1.0, 1.0, 0.2)
    Lk.new(vsh.outputs[0], st.inputs[0]); Lk.new(st.outputs[0], nz.inputs['Vector']); Lk.new(MATH(nt, 'MULTIPLY', Wt, 6.0), nz.inputs['W'])
    turb = MATH(nt, 'MAXIMUM', MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', MATH(nt, 'SUBTRACT', nz.outputs['Fac'], 0.5), 3.6), 1.0), 0.0)
    radial = MATH(nt, 'POWER', MATH(nt, 'MAXIMUM', MATH(nt, 'SUBTRACT', 1.0, q), 0.0), 1.2)
    along = MATH(nt, 'POWER', MATH(nt, 'SUBTRACT', 1.0, t), 1.5)
    core = MATH(nt, 'MULTIPLY', MATH(nt, 'POWER', MATH(nt, 'MAXIMUM', MATH(nt, 'SUBTRACT', 1.0, MATH(nt, 'DIVIDE', rho, MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', MATH(nt, 'MAXIMUM', MATH(nt, 'SUBTRACT', 1.0, MATH(nt, 'DIVIDE', t, 0.12)), 0.0), 0.7 * r), 0.001))), 0.0), 0.8), 6.0)
    f = MATH(nt, 'MULTIPLY', MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', MATH(nt, 'MULTIPLY', MATH(nt, 'MULTIPLY', radial, along), turb), 2.5), MATH(nt, 'MULTIPLY', core, 0.6)), K)
    rp = N.new('ShaderNodeValToRGB'); Lk.new(MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', t, 0.9), MATH(nt, 'MULTIPLY', q, 0.25)), rp.inputs['Fac'])
    cr = rp.color_ramp; cr.elements[0].color = (1.0, 0.74, 0.30, 1); cr.elements[1].position = 1.0; cr.elements[1].color = (0.55, 0.14, 0.02, 1)
    cr.elements.new(0.18).color = (1.0, 0.55, 0.12, 1); cr.elements.new(0.55).color = (0.90, 0.30, 0.05, 1)
    em = N.new('ShaderNodeEmission'); Lk.new(rp.outputs['Color'], em.inputs['Color']); Lk.new(MATH(nt, 'MULTIPLY', f, 6.0 / r), em.inputs['Strength'])
    Lk.new(em.outputs[0], out.inputs['Volume'])
    return m

PLUME_MATS = {}
VOL_PLUMES = SHOT in ('BASE_P',)
def plume_shells(anchor, L, r, core=0.26):
    """mantle (the n1.add_plume lathe profile) + core cone, both parented to the engine anchor (+Z = exhaust). With
    VOL_PLUMES (close-up BASE_P) the mantle is a closed lathe carrying an emission volume instead (~5x the cost)."""
    key = (round(L, 3), round(r, 3), core)
    if key not in PLUME_MATS: PLUME_MATS[key] = (_shell_mat('PlumeMantle', L, r, 'mantle'), _shell_mat('PlumeCore', core * L, r, 'core'))
    mm, cm = PLUME_MATS[key]
    prof = [(r * 0.9, -0.02)] + [(r * (0.95 + 0.9 * math.sqrt(u) + 0.9 * u * u), L * u) for u in [k / 24 for k in range(1, 25)]] + [(0.0, L * 1.02)]
    if VOL_PLUMES:                                   # closed lathe for a volume
        if 'vol' not in PLUME_MATS: PLUME_MATS['vol'] = _vol_mat('PlumeVol', L, r)
        prof = [(0.0, -0.02)] + prof; mm = PLUME_MATS['vol']
    p = N1.C.lathe(anchor.name + '_Mantle', prof, 48); p.data.materials.append(mm); link(p); p.parent = anchor
    if VOL_PLUMES:
        bm = bmesh.new(); bm.from_mesh(p.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.to_mesh(p.data); bm.free()
    lc = core * L
    cprof = [(r * 0.85, -0.02)] + [(r * 0.85 * (1 - u) ** 0.7 + 0.02, lc * u) for u in [k / 16 for k in range(1, 17)]]
    c = N1.C.lathe(anchor.name + '_Core', cprof, 32); c.data.materials.append(cm); link(c); c.parent = anchor
    for o in (p, c):
        o.visible_shadow = False; o.visible_diffuse = False; o.visible_glossy = False; o.visible_transmission = False
        try: o.visible_volume_scatter = False
        except AttributeError: pass
    return p, c

def glow_mat(name):
    """nozzle throat / hot inner wall: emission with a driven Value 'K'."""
    m, nt = node_mat(name); out = nt.nodes.new('ShaderNodeOutputMaterial')
    K = nt.nodes.new('ShaderNodeValue'); K.outputs[0].default_value = 0.0
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (1.0, 0.70, 0.40, 1)
    dk = nt.nodes.new('ShaderNodeBsdfPrincipled'); dk.inputs['Base Color'].default_value = (0.03, 0.028, 0.025, 1); dk.inputs['Roughness'].default_value = 0.7
    nt.links.new(K.outputs[0], e.inputs['Strength'])
    ad = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(dk.outputs[0], ad.inputs[0]); nt.links.new(e.outputs[0], ad.inputs[1])
    nt.links.new(ad.outputs[0], out.inputs['Surface']); return m, K

class Engines:
    """per-engine control of the N1 Block A: plume (mantle + core shells, or a volume in BASE_P), throat glow, a point
    light under the exit, and an emissive liner inside the bell (soft highlight / residual heat) - all set every frame
    from set(i, k = thrust brightness, length = plume scale, T, hl = highlight, heat = afterglow)."""
    def __init__(self, root, plume_len=1.0, core=0.26):
        self.root = root; self.E = []
        objs = {o.name: o for o in root.children_recursive}
        for i in range(30):
            a = N1.engine_anchor(root, i); r = a.get('r_exit', N1.NK15_EXIT); L = r * 26 * plume_len
            p, c = plume_shells(a, L, r, core)
            ld = bpy.data.lights.new(f'PlumeLight{i:02d}', 'POINT'); ld.color = (1.0, 0.52, 0.22); ld.shadow_soft_size = r * 1.5
            li = link(bpy.data.objects.new(f'PlumeLight{i:02d}', ld)); li.parent = a; li.location = (0, 0, r * 2.5)
            th = objs.get(f'N1_EngA_{i:02d}_Throat') or next(o for o in root.children_recursive if o.name.startswith(f'N1_EngA_{i:02d}_Throat'))
            gm, gK = glow_mat(f'Throat{i:02d}'); th.data.materials[0] = gm
            # bell inner wall: a thin emissive liner just inside the bell, for highlights and residual heat
            liner = N1.C.lathe(f'Liner{i:02d}', [(rr * 0.965, z) for rr, z in N1._bell_prof(r, 1.75, 0.19)][1:13], 48)
            x, y = N1.engine_xy(i); liner.location = (x, y, 0.0 if i < 24 else 0.20); liner.parent = root; link(liner)
            lm, lK = glow_mat(f'Liner{i:02d}'); liner.data.materials.append(lm)
            nt = lm.node_tree; e = next(n for n in nt.nodes if n.type == 'EMISSION'); e.inputs['Color'].default_value = (1.0, 0.50, 0.16, 1)
            tz = nt.nodes.new('ShaderNodeTexCoord'); sz = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tz.outputs['Object'], sz.inputs[0])
            kz = MATH(nt, 'MULTIPLY', e.inputs['Strength'].links[0].from_socket, MATH(nt, 'POWER', MATH(nt, 'DIVIDE', sz.outputs['Z'], 1.75), 2.0))
            nt.links.new(kz, e.inputs['Strength'])                           # glow deepest toward the throat
            liner.visible_shadow = False
            self.E.append(dict(a=a, p=p, c=c, light=li, gK=gK, lK=lK, L=L, r=r, liner=liner))
            self.set(i, 0.0)
    def set(self, i, k, length=1.0, T=0.0, hl=0.0, heat=0.0):
        e = self.E[i]; on = k > 1e-3 and length > 1e-3
        for o in (e['p'], e['c']):
            o.hide_render = not on
            if on: o.scale = (1.0, 1.0, max(length, 0.02)); o['K'] = float(k); o['W'] = T * 0.08 + i * 0.31
        e['light'].data.energy = LIGHT_W * k if on else 0.0
        e['gK'].outputs[0].default_value = 60.0 * k + 8.0 * heat + 12.0 * hl
        e['lK'].outputs[0].default_value = 3.0 * k + 6.0 * hl + 2.0 * heat
        e['liner'].hide_render = (k + hl + heat) < 1e-3

LIGHT_W = 1.2e2
def flick(T, i):
    return 1.0 + 0.06 * math.sin(29.3 * T + 1.7 * i) + 0.04 * math.sin(47.9 * T + 2.3 * i) + 0.03 * math.sin(83.1 * T + 0.7 * i)

def build_n1(**kw):
    root = N1.build(col=COL, scheme='3l', engines_lit=None, plumes=False, **kw)
    return root

def base_lights(rim=1.0, fill=1.0, cool=True):
    """studio light for the base views: big cool rim grazing the base from above-side (catches the skirt lip, the frame
    ring and the bell lips), a faint warm-neutral fill from the camera side below."""
    c = (0.70, 0.82, 1.0) if cool else (1, 1, 1)
    L = [area('Rim', (-24, 16, -5), (0, 0, 1.0), 10.0, 3.6e4 * rim, c, size_y=3.0),          # grazing, just below the exit plane
         area('Rim2', (20, 18, -3), (0, 0, 1.0), 8.0, 2.2e4 * rim, (0.75, 0.85, 1.0), size_y=3.0),
         area('Top', (-30, 10, 30), (0, 0, 20), 6.0, 0.7e4 * rim, c),                            # edge light on the body above
         area('Fill', (-10, -28, -30), (0, 0, 0), 16.0, 2.5e3 * fill, (1.0, 0.95, 0.88))]
    return L

def bloom(strength=0.6, threshold=1.0, size=0.6, sat=1.0):
    """compositor bloom (hot exhaust and flashes glow into the lens like a real camera); sat > 1 boosts saturation in
    scene-linear space, before AgX (which turns bright orange exhaust pastel)."""
    g = bpy.data.node_groups.new('Comp', 'CompositorNodeTree')
    g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl = g.nodes.new('CompositorNodeRLayers'); gl = g.nodes.new('CompositorNodeGlare'); out = g.nodes.new('NodeGroupOutput')
    gl.inputs['Type'].default_value = 'Bloom'; gl.inputs['Quality'].default_value = 'High'
    gl.inputs['Threshold'].default_value = threshold; gl.inputs['Strength'].default_value = strength; gl.inputs['Size'].default_value = size
    src = rl.outputs['Image']
    if sat != 1.0:
        hs = g.nodes.new('CompositorNodeHueSat'); hs.inputs['Saturation'].default_value = sat; g.links.new(src, hs.inputs['Image']); src = hs.outputs['Image']
    g.links.new(src, gl.inputs['Image']); g.links.new(gl.outputs['Image'], out.inputs[0])
    sc.compositing_node_group = g; sc.render.use_compositing = True

# ================================================================== shots
def setup_base_common():
    dark_world()
    root = build_n1()
    return root

if SHOT in ('BASE_O', 'BASE_L', 'BASE_R', 'BASE_X', 'BASE_D', 'BASE_P'):
    root = setup_base_common()
    plen = {'BASE_L': 0.55, 'BASE_X': 0.55, 'BASE_P': 1.0}.get(SHOT, 0.6)
    ENG = Engines(root, plume_len=plen, core=0.12 if SHOT == 'BASE_P' else 0.26)
    if SHOT in ('BASE_L', 'BASE_X', 'BASE_P'): bloom(0.5, 1.0, 0.7, sat=1.25)

if SHOT == 'BASE_O':
    base_lights(1.0, 1.0)
    def state(T): pass
    def camera(T):
        u = (T - T0) / (T1 - T0)
        set_cam(orbit((0, 0, 0.5), 40.0 - 2.0 * u, 198 + 9 * u, -63 + 1.5 * u), (0, 0, 3.0), 28)
    sc.view_settings.exposure = arg('--ev', default=-0.4)

if SHOT == 'BASE_L':
    base_lights(0.8, 1.0)
    T_OUT0, T_OUT1, T_IN = 22.0, 23.5, 23.7          # "N1 của Liên Xô" -> sweep; inner six on "ba mươi"
    def ign(T, ti):
        """engine start: fast rise with a brief over-bright start transient, plume grows out of the bell."""
        x = T - ti
        if x <= 0: return 0.0, 0.0
        k = ss(x / 0.22) * (1.0 + 0.7 * math.exp(-((x - 0.12) / 0.07) ** 2))
        return k, ss(x / 0.45)
    def state(T):
        for i in range(30):
            ti = T_OUT0 + (T_OUT1 - T_OUT0) * i / 23.0 if i < 24 else T_IN + 0.04 * (i - 24)
            k, ln = ign(T, ti); ENG.set(i, k * flick(T, i), max(ln, 0.05), T)
    def camera(T):
        u = (T - T0) / (T1 - T0)
        set_cam(orbit((0, 0, 0.5), 36.0 - 1.5 * u, 200 + 8 * u, -58 + 1.0 * u), (0, 0, -1.5), 28)
    sc.view_settings.exposure = arg('--ev', default=0.0)

if SHOT == 'BASE_R':
    base_lights(1.0, 1.0)
    T_O, T_I = 161.56, 163.44                           # "hai mươi tư" / "sáu"
    def state(T):
        for i in range(30):
            if i < 24: h = ramp(T, T_O + 0.6 * i / 23.0, T_O + 0.6 * i / 23.0 + 0.35)
            else: h = ramp(T, T_I + 0.05 * (i - 24), T_I + 0.05 * (i - 24) + 0.35)
            ENG.set(i, 0.0, hl=h)
    def camera(T):
        u = (T - T0) / (T1 - T0); ang = math.radians(-14.0 + 30.0 * u)       # turns ~30 deg about the axis
        pos = Vector((0, 0, -26.0)) + Vector((math.cos(ang), math.sin(ang), 0)) * 4.0
        set_cam(pos, (0, 0, 2.0), 26, up=(-math.sin(ang), math.cos(ang), 0))
    sc.view_settings.exposure = arg('--ev', default=0.0)

if SHOT == 'BASE_P':
    base_lights(0.6, 0.6)
    T_CUT = 181.9                                       # "tắt"
    C0 = Vector((0, 0, 0))
    def cam_pose(T):
        """below and just outside the skirt lip, looking up-across the near sector of the outer ring (about 10 nozzles,
        the frame ring and the inner six beyond); slow lateral drift, vibration growing from 175 s."""
        u = (T - T0) / (T1 - T0)
        az = math.radians(205.0 + 10.0 * u)
        pos = Vector((12.5 * math.cos(az), 12.5 * math.sin(az), -4.6 + 0.4 * u))
        aim = Vector((2.4 * math.cos(az), 2.4 * math.sin(az), 0.6))
        a = ss((T - 175.0) / 7.0) * 0.05 + 0.008
        return pos + shake(T, a), aim + shake(T, a * 1.5, 2.0)
    # the outer engine left of centre in frame when it cuts out
    from bpy_extras.object_utils import world_to_camera_view
    p_, a_ = cam_pose(T_CUT); set_cam(p_, a_, 24); bpy.context.view_layer.update()
    cand = []
    for i in range(24):
        v = world_to_camera_view(sc, cam, Vector((*N1.engine_xy(i), 0.0)))
        if 0.15 < v.x < 0.42 and 0.2 < v.y < 1.0 and v.z > 0: cand.append((v.z, i))      # nearest outer engine on the left
    DEAD = min(cand)[1] if cand else 2
    print('BASE_P dead engine', DEAD, flush=True)
    def state(T):
        for i in range(30):
            k = flick(T, i)
            if i == DEAD and T >= T_CUT:
                x = T - T_CUT; k *= max(0.0, 1.0 - x / 0.25) * (1.0 + 0.4 * math.sin(90 * x))
                ENG.set(i, max(k, 0.0), max(0.05, 1.0 - x / 0.6), T, heat=max(0.0, 1.0 - x / 2.5) * 1.5); continue
            ENG.set(i, k, 1.0, T)
    def camera(T):
        p, a = cam_pose(T); set_cam(p, a, 24)
    sc.view_settings.exposure = arg('--ev', default=-2.0)

if SHOT == 'BASE_X':
    base_lights(0.6, 0.8)
    T_FAIL, T_PAIR = 188.5, 189.45                       # "hỏng" / "tắt"
    # failure flash at engine 6: emissive volume ball + red light + ballistic sparks
    a6 = N1.engine_anchor(root, 6); P6 = a6.matrix_world.translation.copy()
    me = bpy.data.meshes.new('Flash'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1.0); bm.to_mesh(me); bm.free()
    flash = link(bpy.data.objects.new('Flash', me)); flash.location = P6 + Vector((0, 0, -0.6))
    fm, nt = node_mat('FlashM'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    FK = nt.nodes.new('ShaderNodeValue'); lwf = nt.nodes.new('ShaderNodeLayerWeight'); lwf.inputs['Blend'].default_value = 0.5
    tcf = nt.nodes.new('ShaderNodeTexCoord'); nzf = nt.nodes.new('ShaderNodeTexNoise'); nzf.inputs['Scale'].default_value = 1.2; nzf.inputs['Detail'].default_value = 3
    nt.links.new(tcf.outputs['Object'], nzf.inputs['Vector'])
    dens = MATH(nt, 'MULTIPLY', MATH(nt, 'POWER', MATH(nt, 'SUBTRACT', 1.0, lwf.outputs['Facing']), 2.2), MATH(nt, 'ADD', MATH(nt, 'MULTIPLY', nzf.outputs['Fac'], 0.6), 0.7))
    ef = nt.nodes.new('ShaderNodeEmission'); ef.inputs['Color'].default_value = (1.0, 0.20, 0.06, 1)
    nt.links.new(MATH(nt, 'MULTIPLY', dens, FK.outputs[0]), ef.inputs['Strength'])
    trf = nt.nodes.new('ShaderNodeBsdfTransparent'); adf = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(trf.outputs[0], adf.inputs[0]); nt.links.new(ef.outputs[0], adf.inputs[1]); nt.links.new(adf.outputs[0], out.inputs['Surface'])
    flash.data.materials.append(fm); flash.visible_shadow = False; flash.visible_diffuse = False; flash.visible_glossy = False
    flight = point('FlashLight', P6 + Vector((0, 0, -1.5)), 0.0, (1.0, 0.10, 0.03), 1.0)
    import random
    rng = random.Random(6); SPK = []
    sm = principled('Spark', (0, 0, 0), 1.0); bs = bsdf(sm); bs.inputs['Emission Color'].default_value = (1.0, 0.55, 0.2, 1); bs.inputs['Emission Strength'].default_value = 60.0
    for k in range(28):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=4, radius=1.0); s = bpy.context.object; s.name = f'Spark{k}'
        s.data.materials.append(sm); s.visible_shadow = False
        d = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1.6, 0.1))).normalized()
        SPK.append((s, d * rng.uniform(9, 26), rng.uniform(0.5, 1.1)))
    def state(T):
        for i in range(30):
            k = flick(T, i); ln = 1.0
            if i == 6 and T >= T_FAIL:
                x = T - T_FAIL; k *= max(0.0, 1.0 - x / 0.18) * (1 + 0.8 * math.sin(70 * x)); ln = max(0.05, 1 - x / 0.4)
                ENG.set(i, max(k, 0.0), ln, T, heat=max(0.0, 1 - x / 2.0) * 2.0); continue
            if i == 18 and T >= T_PAIR:
                x = T - T_PAIR; k *= max(0.0, 1.0 - x / 0.35) ** 1.5; ln = max(0.05, 1 - x / 0.5)
                ENG.set(i, k, ln, T, heat=max(0.0, 1 - x / 2.5)); continue
            ENG.set(i, k, ln, T)
        x = T - T_FAIL
        f = 0.0 if x < 0 else math.exp(-x / 0.22) * ss(x / 0.03)
        flash.hide_render = f < 1e-3; FK.outputs[0].default_value = 120.0 * f
        flash.scale = (1.6 + 4.5 * ss(x / 0.35),) * 3 if x >= 0 else (1, 1, 1)
        flight.data.energy = 3.0e5 * f
        for s, v, life in SPK:
            if x < 0 or x > life: s.hide_render = True; continue
            p = P6 + v * x + Vector((0, 0, -4.9 * x * x)); s.hide_render = False; s.location = p
            vel = v + Vector((0, 0, -9.8 * x)); s.rotation_mode = 'QUATERNION'; s.rotation_quaternion = vel.to_track_quat('Z', 'Y')
            fade = 1.0 - x / life; s.scale = (0.04, 0.04, max(0.04, vel.length / 24 * 0.5))      # 1/24 s motion streak
            s.hide_render = fade <= 0.02
    def camera(T):
        u = (T - T0) / (T1 - T0)
        set_cam(orbit((0, 0, 0), 40.0 - 2.0 * u, 180 + 4 * u, -64 + 1.0 * u), (0, 0, 0.5), 30)
    sc.view_settings.exposure = arg('--ev', default=-0.5)

if SHOT == 'BASE_D':
    base_lights(0.35, 0.25)
    I0 = 15                                              # pull back from outer engine 15
    def state(T): pass
    def camera(T):
        u = ss((T - T0) / (T1 - T0))
        ex = Vector((*N1.engine_xy(I0), 0.0))
        d0 = 3.4; d1 = 32.0; d = d0 * (d1 / d0) ** u                         # exponential dolly reads as even speed
        aim = ex.lerp(Vector((0, 0, 0.5)), ss(min(1.0, u * 1.25)))
        el = -72 + 8 * u; az = math.degrees(math.atan2(ex.y, ex.x)) + 180 - 25 * u
        set_cam(orbit(aim, d, az, el), aim, 28)
    sc.view_settings.exposure = arg('--ev', default=0.5)

# ------------------------------------------------------------------ RACE: two moon rockets at dusk
if SHOT == 'RACE':
    import saturn_v
    sky_world(-1.9, -14.0, intensity=1.0, aerosol=2.0, strength=1.0, stars=4.0, star_scale=180.0, star_r=0.035, light_k=0.3, sat=1.3)
    gm = pbr_ground('Plain', 'dry_ground_01', 6.0, tint=(0.55, 0.5, 0.45), haze=(0.16, 0.085, 0.06), haze_d=(1500.0, 20000.0), macro=0.5)
    ground_plane('Ground', gm)
    horizon_hills('Ridge', 14000.0, 50.0, 170.0, (0.09, 0.05, 0.045), seed=1.0, a0=20.0, a1=160.0)
    horizon_hills('Ridge2', 9000.0, 10.0, 60.0, (0.05, 0.03, 0.028), seed=4.0, a0=20.0, a1=160.0)
    conc = pbr_ground('PadConc', 'concrete_pavement', 4.0, tint=(0.6, 0.6, 0.6), macro=0.2)
    XS, XN = -100.0, 100.0
    sv = saturn_v.build(COL); sv.location = (XS, 0, 3.0); sv.rotation_euler = (0, 0, math.radians(-90))
    box('SVMount', (XS, 0, 1.5), (16, 16, 3.0), conc, 0.1)
    n1 = build_n1(); n1.location = (XN, 0, 4.0); n1.rotation_euler = (0, 0, math.radians(15))
    box('N1Table', (XN, 0, 2.0), (22, 22, 4.0), conc, 0.1)
    def state(T): pass
    def camera(T):
        u = ss((T - T0) / (T1 - T0)); d = 800.0 - 110.0 * u
        set_cam((0.0, -d, 1.8), (0.0, 0.0, 60.0 - 3.0 * u), 85)
    sc.view_settings.exposure = arg('--ev', default=-1.0)

# ------------------------------------------------------------------ RACE_N: N1 at night, xenon floods from below
if SHOT == 'RACE_N':
    sky_world(-11.0, 140.0, intensity=1.0, aerosol=1.2, strength=1.0, stars=0.25, star_scale=110.0, star_r=0.05)
    gm = pbr_ground('Steppe', 'dry_ground_01', 5.0, tint=(0.6, 0.55, 0.48), macro=0.5)
    ground_plane('Ground', gm)
    conc = pbr_ground('PadConc', 'concrete_pavement', 4.0, tint=(0.7, 0.7, 0.68), macro=0.2)
    n1 = build_n1(); n1.location = (0, 0, 6.0); n1.rotation_euler = (0, 0, math.radians(20))
    # launch table: concrete deck with a dark opening under the base, four support piers
    me = bpy.data.meshes.new('Deck'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(30, 30, 1.6), verts=bm.verts)
    bm.to_mesh(me); bm.free(); deck = link(bpy.data.objects.new('Deck', me)); deck.location = (0, 0, 5.2); deck.data.materials.append(conc)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=8.0, depth=4, location=(0, 0, 5.2)); hole = bpy.context.object; hole.hide_render = True; hole.hide_viewport = True
    bo = deck.modifiers.new('hole', 'BOOLEAN'); bo.object = hole; bo.operation = 'DIFFERENCE'
    for sx in (-1, 1):
        for sy in (-1, 1): box('Pier', (sx * 11, sy * 11, 2.2), (5, 5, 4.4), conc, 0.05)
    steel = principled('Steel', (0.08, 0.08, 0.085), 0.5, 0.7)
    for k in range(4):                                   # support arms round the skirt
        a = math.radians(45 + 90 * k); u = Vector((math.cos(a), math.sin(a), 0))
        link(N1.C.cyl('Arm', u * 11.5 + Vector((0, 0, 6.0)), u * 8.6 + Vector((0, 0, 7.8)), 0.45, steel, 16))
    XEN = (0.80, 0.88, 1.0)
    for k, (x, y, e) in enumerate(((70, -28, 1.1e6), (-58, 40, 6.0e5), (-62, -48, 2.2e5), (40, 60, 3.0e5))):
        P = Vector((x, y, 2.6)); d = (Vector((0, 0, 48.0)) - P).normalized()
        spot(f'Flood{k}', P + d * 0.7, (0, 0, 48.0), e, XEN, 44, 0.45, 0.6)
        box(f'FloodHousing{k}', (x, y, 0.9), (2.6, 2.6, 1.8), steel)
        lm = principled(f'Lens{k}', (0, 0, 0), 0.3); b_ = bsdf(lm); b_.inputs['Emission Color'].default_value = (*XEN, 1); b_.inputs['Emission Strength'].default_value = 60.0
        o = box(f'FloodLens{k}', P + d * 0.55, (1.8, 1.8, 0.12), lm); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    for k, (x, y, e) in enumerate(((34, -26, 0.8e5), (-30, -16, 0.5e5), (8, 34, 0.4e5))):          # sodium lamps on the pad
        spot(f'Sodium{k}', (x, y, 7.5), (0, 0, 9.0), e, (1.0, 0.62, 0.28), 55, 0.6, 0.4)
    def state(T): pass
    def camera(T):
        u = ss((T - T0) / (T1 - T0)); d = 150.0 - 14.0 * u
        pos = Vector((-0.45, -1.0, 0)).normalized() * d + Vector((0, 0, 1.7))
        aim = Vector((-25.0 + 2.0 * u, 0.0, 47.0))                          # rocket sits in the right half; left third calm
        set_cam(pos, aim, 22)
    sc.view_settings.exposure = arg('--ev', default=0.0)

# ------------------------------------------------------------------ SCALE: Saturn V beside a 35-storey block
def office_mat():
    """curtain wall: floor-to-floor 3.17 m (35 storeys = 111 m with the parapet), spandrel band, 1.5 m mullion grid,
    per-pane variation (blinds, interior, slight tint). Object coordinates; works on the four faces of a box."""
    m, nt = node_mat('CurtainWall'); N_, L_ = nt.nodes, nt.links
    out = N_.new('ShaderNodeOutputMaterial'); tc = N_.new('ShaderNodeTexCoord'); sep = N_.new('ShaderNodeSeparateXYZ')
    L_.new(tc.outputs['Object'], sep.inputs[0])
    h = MATH(nt, 'ADD', sep.outputs['X'], sep.outputs['Y']); z = sep.outputs['Z']
    fz = MATH(nt, 'FRACT', MATH(nt, 'DIVIDE', z, 3.17)); fh = MATH(nt, 'FRACT', MATH(nt, 'DIVIDE', h, 1.5))
    spand = MATH(nt, 'LESS_THAN', fz, 0.30)
    mull = MATH(nt, 'MAXIMUM', MATH(nt, 'LESS_THAN', fh, 0.045), MATH(nt, 'GREATER_THAN', fh, 0.955))
    trans = MATH(nt, 'MAXIMUM', MATH(nt, 'LESS_THAN', MATH(nt, 'ABSOLUTE', MATH(nt, 'SUBTRACT', fz, 0.30)), 0.012),
                 MATH(nt, 'LESS_THAN', fz, 0.015))
    frame = MATH(nt, 'MINIMUM', MATH(nt, 'ADD', mull, trans), 1.0)
    cell = N_.new('ShaderNodeCombineXYZ'); L_.new(MATH(nt, 'FLOOR', MATH(nt, 'DIVIDE', z, 3.17)), cell.inputs['X'])
    L_.new(MATH(nt, 'FLOOR', MATH(nt, 'DIVIDE', h, 1.5)), cell.inputs['Y'])
    wn = N_.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '3D'; L_.new(cell.outputs[0], wn.inputs['Vector'])
    ws = N_.new('ShaderNodeSeparateColor'); L_.new(wn.outputs['Color'], ws.inputs[0])
    # glass: dark, slightly blue-green, with blinds (lighter) in some panes
    blinds = MATH(nt, 'MULTIPLY', MATH(nt, 'GREATER_THAN', ws.outputs['Red'], 0.86), MATH(nt, 'LESS_THAN', fz, MATH(nt, 'ADD', 0.35, MATH(nt, 'MULTIPLY', ws.outputs['Green'], 0.6))))
    gcol = N_.new('ShaderNodeMix'); gcol.data_type = 'RGBA'; gcol.inputs['A'].default_value = (0.018, 0.026, 0.030, 1); gcol.inputs['B'].default_value = (0.11, 0.11, 0.105, 1)
    L_.new(MATH(nt, 'MULTIPLY', blinds, 0.7), gcol.inputs['Factor'])
    glass = N_.new('ShaderNodeBsdfPrincipled'); L_.new(gcol.outputs['Result'], glass.inputs['Base Color'])
    glass.inputs['Roughness'].default_value = 0.03; glass.inputs['Metallic'].default_value = 0.0
    glass.inputs['Coat Weight'].default_value = 1.0; glass.inputs['Coat Roughness'].default_value = 0.0
    # per-pane slight normal tilt: panes are never perfectly coplanar, the sky reflection breaks up
    tilt = N_.new('ShaderNodeCombineXYZ'); L_.new(MATH(nt, 'MULTIPLY', MATH(nt, 'SUBTRACT', ws.outputs['Blue'], 0.5), 0.02), tilt.inputs['X'])
    L_.new(MATH(nt, 'MULTIPLY', MATH(nt, 'SUBTRACT', ws.outputs['Green'], 0.5), 0.02), tilt.inputs['Z'])
    gn = N_.new('ShaderNodeNewGeometry'); vn = N_.new('ShaderNodeVectorMath'); vn.operation = 'ADD'
    L_.new(gn.outputs['Normal'], vn.inputs[0]); L_.new(tilt.outputs[0], vn.inputs[1])
    vnn = N_.new('ShaderNodeVectorMath'); vnn.operation = 'NORMALIZE'; L_.new(vn.outputs[0], vnn.inputs[0])
    L_.new(vnn.outputs[0], glass.inputs['Normal']); L_.new(vnn.outputs[0], glass.inputs['Coat Normal'])
    pan = N_.new('ShaderNodeBsdfPrincipled'); pan.inputs['Base Color'].default_value = (0.30, 0.31, 0.31, 1); pan.inputs['Roughness'].default_value = 0.45
    pan.inputs['Metallic'].default_value = 0.6
    alu = N_.new('ShaderNodeBsdfPrincipled'); alu.inputs['Base Color'].default_value = (0.55, 0.56, 0.57, 1); alu.inputs['Roughness'].default_value = 0.35
    alu.inputs['Metallic'].default_value = 1.0
    m1 = N_.new('ShaderNodeMixShader'); L_.new(spand, m1.inputs[0]); L_.new(glass.outputs[0], m1.inputs[1]); L_.new(pan.outputs[0], m1.inputs[2])
    m2 = N_.new('ShaderNodeMixShader'); L_.new(frame, m2.inputs[0]); L_.new(m1.outputs[0], m2.inputs[1]); L_.new(alu.outputs[0], m2.inputs[2])
    L_.new(m2.outputs[0], out.inputs['Surface'])
    return m

if SHOT == 'SCALE':
    import saturn_v
    SUN_EL, SUN_AZ = 34.0, 214.0
    sky_world(SUN_EL, SUN_AZ, intensity=0.35, aerosol=1.2, strength=1.0)
    sd = Vector((math.sin(math.radians(SUN_AZ)) * math.cos(math.radians(SUN_EL)), math.cos(math.radians(SUN_AZ)) * math.cos(math.radians(SUN_EL)), math.sin(math.radians(SUN_EL))))
    sun = bpy.data.lights.new('Sun', 'SUN'); sun.energy = 4.0; sun.angle = math.radians(0.53); sun.color = (1.0, 0.96, 0.9)
    so = link(bpy.data.objects.new('Sun', sun)); so.rotation_euler = (-sd).to_track_quat('-Z', 'Y').to_euler()
    gm = pbr_ground('Field', 'ph:aerial_grass_rock', 47.0, tint=(0.80, 0.85, 0.65), haze=(0.55, 0.62, 0.72), haze_d=(900.0, 16000.0), macro=0.55, bump=0.4, haze_k=0.45)
    ground_plane('Ground', gm)
    # no ridge here: a lit hill ring read as a white band at the horizon (flat prairie reads cleaner)
    conc = pbr_ground('Apron', 'concrete_pavement', 3.0, tint=(0.85, 0.85, 0.83), macro=0.15, bump=0.4)
    ap = ground_plane('Apron', conc, size=1.0, z=0.03); ap.scale = (260, 120, 1); ap.location = (0, 10, 0.03)
    XS, XB = -48.0, 46.0
    sv = saturn_v.build(COL); sv.location = (XS, 0, 2.2); sv.rotation_euler = (0, 0, math.radians(-90))
    steel = principled('MountSteel', (0.20, 0.21, 0.22), 0.5, 0.8)
    for k in range(4):                                   # hold-down posts under the S-IC base ring
        a = math.radians(90 * k + 22.5); p = Vector((XS + 5.0 * math.cos(a), 5.0 * math.sin(a), 0))
        box('HoldDown', p + Vector((0, 0, 3.0)), (1.2, 1.2, 6.0), steel, 0.05)
    box('Plinth', (XS, 0, 0.6), (22, 22, 1.2), conc, 0.05)
    # the office block: 35 storeys, 111 m to the parapet top, 42 x 26 m
    W_, D_, H_ = 42.0, 26.0, 111.0
    bld = box('Office', (XB, 0, H_ / 2), (W_, D_, H_), office_mat())
    roof = principled('Roof', (0.25, 0.25, 0.24), 0.8)
    box('RoofSlab', (XB, 0, H_ - 1.2), (W_ - 0.8, D_ - 0.8, 0.2), roof)
    box('Lobby', (XB, 0, 3.0), (W_ + 0.2, D_ + 0.2, 6.0), principled('Lobby', (0.05, 0.06, 0.065), 0.08))
    box('Canopy', (XB, -D_ / 2 - 2.0, 6.2), (16.0, 4.0, 0.4), principled('CanopyM', (0.7, 0.7, 0.68), 0.4, 0.5))
    def state(T): pass
    def camera(T):
        u = (T - T0) / (T1 - T0); x = -14.0 + 28.0 * u
        set_cam((x, -640.0, 6.0), (x, 0.0, 55.0), 68)
    sc.view_settings.exposure = arg('--ev', default=-3.0)

# ------------------------------------------------------------------ ENGPAIR: NK-15 beside F-1 in a black studio
def studio_floor(col=(0.012, 0.012, 0.013)):
    bm = bmesh.new(); W, R, D, H = 80, 8.0, 40, 30           # floor sweeping up into a back wall (no horizon)
    prof = [(-D, 0.0)] + [(R * math.sin(a), R - R * math.cos(a)) for a in [i * math.pi / 2 / 16 for i in range(17)]]
    prof = [(y + 14, z) for y, z in prof] + [(14 + R, H)]
    rows = [[bm.verts.new((x, y, z)) for (y, z) in prof] for x in (-W / 2, W / 2)]
    for i in range(len(prof) - 1): bm.faces.new((rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]))
    me = bpy.data.meshes.new('Cyc'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    cyc = link(bpy.data.objects.new('Cyc', me))
    m, nt = node_mat('CycFloor'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    b.inputs['Base Color'].default_value = (*col, 1)
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.7; nz.inputs['Detail'].default_value = 8
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 0.28; mr.inputs['To Max'].default_value = 0.55
    nt.links.new(nz.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs[0], b.inputs['Roughness'])
    nt.links.new(b.outputs[0], o.inputs['Surface']); cyc.data.materials.append(m)
    return cyc

if SHOT == 'ENGPAIR':
    dark_world((0.0, 0.0, 0.0), (0.0, 0.0, 0.0))
    studio_floor()
    pair = N1.engine_pair(COL)
    # materials as the hardware looks in museum photos: NK-33 chamber/bell dark bronze-steel with a heat tint, F-1
    # extension black, tube bundle dark, pump housings brighter steel
    for m in bpy.data.materials:
        if m.name.startswith('NK_Nozzle'):
            b = bsdf(m); b.inputs['Base Color'].default_value = (0.22, 0.18, 0.14, 1); b.inputs['Roughness'].default_value = 0.38; b.inputs['Metallic'].default_value = 0.9
        if m.name.startswith(('NK_Steel', 'NK_Pipe', 'F1_Steel')):
            b = bsdf(m); b.inputs['Roughness'].default_value = 0.46
            if not b.inputs['Base Color'].is_linked: b.inputs['Base Color'].default_value = (0.40, 0.40, 0.39, 1)
        if m.name.startswith('F1Bell'):
            bp = next(n for n in m.node_tree.nodes if n.type == 'BUMP'); bp.inputs['Strength'].default_value = 1.0; bp.inputs['Distance'].default_value = 0.03
    C_ = Vector((0.55, 0.0, 2.4))
    area('Top', (0.6, 0.0, 11.0), (0.6, 0, 0), 7.0, 2.6e3, (1.0, 0.97, 0.92), size_y=4.0)
    area('Key', (-6.0, -7.5, 6.0), C_, 3.0, 9.0e2, (1.0, 0.95, 0.88))
    area('RimL', (-6.5, 6.0, 4.5), C_, 2.0, 7.0e2, (0.75, 0.85, 1.0))
    area('RimR', (8.0, 5.0, 4.5), C_, 2.0, 6.0e2, (0.75, 0.85, 1.0))
    def state(T): pass
    def camera(T):
        u = ss((T - T0) / (T1 - T0)); aim = Vector((-0.7, 0.0, 2.7))
        set_cam(orbit(aim, 22.0 - 1.0 * u, -110 + 20 * u, 8 - 1.5 * u), aim, 45)
    sc.view_settings.exposure = arg('--ev', default=0.0)

# ================================================================== render loop
def render_to(path):
    sc.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)

for f in FRAMES:
    if os.path.exists(f['out']): continue
    os.makedirs(os.path.dirname(os.path.abspath(f['out'])), exist_ok=True)
    T = f['T']; t_start = time.time()
    camera(T); state(T); render_to(f['out'])
    print('WROTE', f['out'], 'T', round(T, 3), 'sec', round(time.time() - t_start, 1), flush=True)
