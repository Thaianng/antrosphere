"""CDKG-04 (Saturn V vs N1) everyday-prop illustrations ("minh hoa"): one script, one --shot per beat. Film seconds =
CDKG-04 voice time; spans in lib3d/scenes/cdkg04_frames.py. Every shot is a pure function of film time T.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg04_props.py -- --shot <SHOT> (--frames f.json | --t <s> --out x.png) [--res W H] [--spp N]

frames JSON = [{"T": film_seconds, "out": path}] (python lib3d/scenes/cdkg04_frames.py <SHOT>); frames on disk are skipped.

Shots:
  PLANE   0.0-7.0     From a cabin window ahead of the wing: a four-engine airliner wing (747-class, 7 deg dihedral,
                      37.5 deg sweep) over a golden stratocumulus deck (volume). Inboard fan + spiral spinner spool
                      down from 5.0 s to a slow windmill (no fire); the other three keep running (motion blur).
  MATCH   38.6-47.6   Darkness, a Soviet 50x36x16 mm matchbox; a match slides in, strikes at 44.5 (sparks, phosphorus
                      flare + smoke puff), lifts, settles to a teardrop flame (blue base), the stick chars; the last
                      second pushes into the flame.
  BOAT    191.0-196.8 Top-down on a racing eight (17.7 m shell, sweep oars, cox) on calm water, morning light; water is
                      a height field evaluated per frame (bow V-wake, stern wake, oar puddles left in the water at each
                      extraction). Bow-side seat 3 stops at 193.5, its stroke-side partner seat 4 at 194.5 (oars
                      held feathered off the water); the boat runs on.
  MATCH6  240.4-252.4 Dark table, one warm lamp: six matches slide out of the drawer into a row (~242); two are struck
                      on the box (245, 246) and burn lying in the row; at 248 the four unburnt ones lift out of frame.
  WARE    499.4-517.2 Dim Soviet store: rows of engines (NK-15) under canvas tarps on timber cradles (cloth sim drape),
                      light shafts through high windows in dusty air, slow dolly along the row; one tarp corner lifted
                      showing the NK-15 nozzle (lib3d/craft/n1.py build_engine('nk15')).

Assets (Poly Haven CC0): python lib3d/polyhaven.py --dest videos/CDKG/CDKG-04/assets/dl wood_table_worn
black_walnut_veneer_02 cardboard_box_01 hangar_concrete_floor plastered_wall_04 rough_linen weathered_planks
rusty_metal_02 red_brick_03 corrugated_iron_02"""
import bpy, bmesh, math, sys, os, json, random, time, ast
from mathutils import Vector, Matrix, Quaternion, Euler

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'lib3d', 'craft'))
DL = os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-04', 'assets', 'dl')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='MATCH', cast=str).upper()
SPANS = {'PLANE': (0.0, 7.0), 'MATCH': (38.6, 47.6), 'BOAT': (191.0, 196.8), 'MATCH6': (240.4, 252.4), 'WARE': (499.4, 517.2)}
T0, T1 = SPANS[SHOT]
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else \
    [{'T': arg('--t', default=(T0 + T1) / 2), 'out': arg('--out', default=os.path.join(ROOT, 'out', f'cdkg04_{SHOT}.png'), cast=str)}]
RES = arg('--res', 2, [1920, 1080], int)
SPP_DEFAULT = {'PLANE': 24, 'MATCH': 96, 'BOAT': 24, 'MATCH6': 16, 'WARE': 36}
SPP = arg('--spp', default=SPP_DEFAULT[SHOT], cast=int)

def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def clamp(x, a=0.0, b=1.0): return min(max(x, a), b)
def lerp(a, b, u): return a + (b - a) * u
def ramp(T, a, b): return ss((T - a) / (b - a))
def vlerp(a, b, u): return Vector(a).lerp(Vector(b), u)

# ------------------------------------------------------------------ scene setup (never read_factory_settings)
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True
try: sc.cycles.denoiser = 'OPTIX'
except Exception: pass
sc.cycles.max_bounces = 8; sc.cycles.transparent_max_bounces = 16; sc.cycles.volume_bounces = 1
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.fps = 24
sc.cycles.volume_step_rate = arg('--vsr', default=1.0); sc.cycles.volume_max_steps = int(arg('--vms', default=1024))
sc.cycles.volume_biased = '--unbiased' not in argv          # ~2.5x faster on these procedural volumes
try: sc.cycles.use_light_tree = True
except Exception: pass
COL = sc.collection

def link(o, col=None): (col or COL).objects.link(o); return o
def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt
def principled(name, col, rough=0.5, metal=0.0, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in kw.items(): b.inputs[k].default_value = v
    return m
def bsdf(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')

class Ex:
    """tiny expression -> shader math nodes compiler: Ex(nt, x=socket, ...)('smoothstep(0, 1, sqrt(x*x + y*y))')."""
    F1 = {'sqrt': 'SQRT', 'abs': 'ABSOLUTE', 'exp': 'EXPONENT', 'sin': 'SINE', 'cos': 'COSINE', 'floor': 'FLOOR',
          'fract': 'FRACT', 'sign': 'SIGN', 'log': 'LOGARITHM'}
    F2 = {'min': 'MINIMUM', 'max': 'MAXIMUM', 'atan2': 'ARCTAN2', 'pow': 'POWER', 'mod': 'MODULO'}
    def __init__(self, nt, **env): self.nt = nt; self.env = env
    def __call__(self, src, **more):
        """'expr' -> socket; 'name = expr' also stores the result under name for later expressions."""
        self.env.update(more); tree = ast.parse(src)
        st = tree.body[0]
        if isinstance(st, ast.Assign):
            r = self.ev(st.value); self.env[st.targets[0].id] = r; return r
        return self.ev(st.value)
    def math(self, op, a, b=None):
        if isinstance(a, float) and (b is None or isinstance(b, float)):
            import operator
            py = {'ADD': operator.add, 'SUBTRACT': operator.sub, 'MULTIPLY': operator.mul, 'DIVIDE': operator.truediv,
                  'POWER': lambda x, y: x ** y, 'MINIMUM': min, 'MAXIMUM': max, 'SQRT': math.sqrt, 'ABSOLUTE': abs,
                  'EXPONENT': math.exp, 'SINE': math.sin, 'COSINE': math.cos}
            if op in py: return float(py[op](a) if b is None else py[op](a, b))
        n = self.nt.nodes.new('ShaderNodeMath'); n.operation = op
        for k, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, float): n.inputs[k].default_value = v
            else: self.nt.links.new(v, n.inputs[k])
        return n.outputs[0]
    def ev(self, n):
        if isinstance(n, ast.Constant): return float(n.value)
        if isinstance(n, ast.Name):
            v = self.env[n.id]; return float(v) if isinstance(v, (int, float)) else v
        if isinstance(n, ast.UnaryOp): return self.math('MULTIPLY', self.ev(n.operand), -1.0)
        if isinstance(n, ast.BinOp):
            op = {ast.Add: 'ADD', ast.Sub: 'SUBTRACT', ast.Mult: 'MULTIPLY', ast.Div: 'DIVIDE', ast.Pow: 'POWER', ast.Mod: 'MODULO'}[type(n.op)]
            return self.math(op, self.ev(n.left), self.ev(n.right))
        if isinstance(n, ast.Call):
            f = n.func.id; a = [self.ev(x) for x in n.args]
            if f in self.F1: return self.math(self.F1[f], a[0])
            if f in self.F2: return self.math(self.F2[f], a[0], a[1])
            if f == 'clamp': return self.math('MINIMUM', self.math('MAXIMUM', a[0], 0.0), 1.0)
            if f == 'mix': return self.math('ADD', a[0], self.math('MULTIPLY', self.math('SUBTRACT', a[1], a[0]), a[2]))
            if f == 'smoothstep':                      # smoothstep(e0, e1, x), works for e0 > e1 too
                mr = self.nt.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; mr.clamp = True
                for k, v in zip(('From Min', 'From Max', 'Value'), a):
                    if isinstance(v, float): mr.inputs[k].default_value = v
                    else: self.nt.links.new(v, mr.inputs[k])
                return mr.outputs[0]
        raise ValueError(ast.dump(n))

def value_node(nt, v=0.0):
    n = nt.nodes.new('ShaderNodeValue'); n.outputs[0].default_value = v; return n
def sepxyz(nt, sock):
    s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(sock, s.inputs[0]); return s.outputs
def noise(nt, vec, scale, detail=2.0, rough=0.5, w=None, dims='3D', dist=0.0):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D' if w is not None else dims
    n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    n.inputs['Distortion'].default_value = dist
    if vec is not None: nt.links.new(vec, n.inputs['Vector'])
    if w is not None:
        if isinstance(w, float): n.inputs['W'].default_value = w
        else: nt.links.new(w, n.inputs['W'])
    return n
def color_ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) > 1: e.remove(e[-1])
    e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1)
    for p, c in stops[1:]: x = e.new(p); x.color = (*c, 1)
    nt.links.new(fac, r.inputs[0]); return r.outputs[0]

TEXCACHE = {}
def img(path, non_color=False):
    k = (path, non_color)
    if k not in TEXCACHE:
        im = bpy.data.images.load(path, check_existing=True)
        if non_color: im.colorspace_settings.name = 'Non-Color'
        TEXCACHE[k] = im
    return TEXCACHE[k]
def asset(aid):
    d = os.path.join(DL, aid)
    if not os.path.isdir(d): raise SystemExit(f'missing asset {aid}: python lib3d/polyhaven.py --dest {DL} {aid}')
    return d
def pbr(name, aid, scale=1.0, tint=(1, 1, 1), val=1.0, sat=1.0, rough_mul=1.0, rough_add=0.0, nstr=1.0, coord='UV', rot=0.0, box=0.0):
    """Poly Haven texture set -> principled; scale = repeats per metre (Object/Generated coords) or per UV unit."""
    d = asset(aid); m, nt = node_mat(name); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(b.outputs[0], o.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale, scale)
    mp.inputs['Rotation'].default_value = (0, 0, rot)
    nt.links.new(tc.outputs[coord], mp.inputs['Vector'])
    def tex(fn, nc):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(os.path.join(d, fn), nc); nt.links.new(mp.outputs[0], t.inputs['Vector'])
        if box: t.projection = 'BOX'; t.projection_blend = box
        return t
    dif = tex('Diffuse.jpg', False); hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = sat; hs.inputs['Value'].default_value = val
    nt.links.new(dif.outputs[0], hs.inputs['Color'])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
    nt.links.new(hs.outputs[0], mx.inputs['A']); mx.inputs['B'].default_value = (*tint, 1); nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    if os.path.exists(os.path.join(d, 'Rough.jpg')):
        r = tex('Rough.jpg', True); e = Ex(nt, r=r.outputs[0]); nt.links.new(e(f'clamp(r*{rough_mul} + {rough_add})'), b.inputs['Roughness'])
    if os.path.exists(os.path.join(d, 'nor_gl.jpg')):
        n = tex('nor_gl.jpg', True); nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr
        nt.links.new(n.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    m['bsdf'] = b.name; m['mapping'] = mp.name
    return m

def world_color(col, strength=1.0):
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    bg = wn.nodes.new('ShaderNodeBackground'); out = wn.nodes.new('ShaderNodeOutputWorld')
    bg.inputs[0].default_value = (*col, 1); bg.inputs[1].default_value = strength; wn.links.new(bg.outputs[0], out.inputs[0])
    return w, wn, bg
def aim_rot(loc, aim, roll=0.0):
    q = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y')
    if roll: q = q @ Quaternion((0, 0, 1), math.radians(roll))
    return q
def area(name, loc, aim, size, energy, col=(1, 1, 1), shape='RECTANGLE', size_y=None, spread=None):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.color = col; l.shape = shape; l.size = size
    if size_y: l.size_y = size_y
    if spread: l.spread = math.radians(spread)
    o = link(bpy.data.objects.new(name, l)); o.location = loc; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = aim_rot(loc, aim); return o
def point(name, loc, energy, col=(1, 1, 1), r=0.1):
    l = bpy.data.lights.new(name, 'POINT'); l.energy = energy; l.color = col; l.shadow_soft_size = r
    o = link(bpy.data.objects.new(name, l)); o.location = loc; return o
def spot(name, loc, aim, energy, col=(1, 1, 1), angle=40, blend=0.5, r=0.1):
    l = bpy.data.lights.new(name, 'SPOT'); l.energy = energy; l.color = col; l.spot_size = math.radians(angle); l.spot_blend = blend; l.shadow_soft_size = r
    o = link(bpy.data.objects.new(name, l)); o.location = loc; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = aim_rot(loc, aim); return o
def sun(name, direction_to_sun, energy, col=(1, 1, 1), angle=0.53):
    l = bpy.data.lights.new(name, 'SUN'); l.energy = energy; l.color = col; l.angle = math.radians(angle)
    o = link(bpy.data.objects.new(name, l)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (-Vector(direction_to_sun)).to_track_quat('-Z', 'Y'); return o

cam = link(bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))); sc.camera = cam
cam.data.sensor_width = 36; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.clip_start = 0.005; cam.data.clip_end = 1e6
def set_cam(pos, aim, lens, roll=0.0, dof=None, fstop=4.0):
    cam.location = pos; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = aim_rot(pos, aim, roll); cam.data.lens = lens
    cam.data.dof.use_dof = dof is not None
    if dof is not None: cam.data.dof.focus_distance = dof; cam.data.dof.aperture_fstop = fstop

def mesh_obj(name, bm, mat=None, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    o = link(bpy.data.objects.new(name, me))
    if mat: o.data.materials.append(mat)
    return o
def box_obj(name, size, mat=None, bevel=0.0, segs=2, loc=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = mesh_obj(name, bm, mat, smooth=False); o.location = loc
    if bevel:
        bv = o.modifiers.new('bev', 'BEVEL'); bv.width = bevel; bv.segments = segs; bv.limit_method = 'NONE'
        o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    return o
def lathe(name, prof, mat=None, segs=64):
    """prof = [(r, z), ...] revolved about z."""
    bm = bmesh.new(); rings = []
    for r, z in prof:
        rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / segs), r * math.sin(2 * math.pi * k / segs), z)) for k in range(segs)])
    for a, b in zip(rings, rings[1:]):
        for k in range(segs):
            k2 = (k + 1) % segs
            try: bm.faces.new((a[k], a[k2], b[k2], b[k]))
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    return mesh_obj(name, bm, mat)

# motion blur: objects in MB get keyframes at frames 0/2 (T -+ 1 frame) around frame 1 (T); shutter 0.5 frame
MB = []
def keyframe_mb(state, T):
    for o in MB: o.animation_data_clear()
    if not MB: state(T); return
    for f, dt in ((0, -1 / 24), (2, 1 / 24), (1, 0.0)):
        state(T + dt)
        for o in MB:
            o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_euler', frame=f); o.keyframe_insert('scale', frame=f)
    for o in MB:
        for fc in o.animation_data.action.fcurves if hasattr(o.animation_data.action, 'fcurves') else []:
            for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    sc.frame_set(1)

def glare(threshold=1.0, strength=0.25, size=7, kind='Fog Glow'):
    """photographic bloom around very bright sources (flame, sun glints)."""
    sc.render.use_compositing = True
    g = bpy.data.node_groups.new('Comp', 'CompositorNodeTree'); sc.compositing_node_group = g
    g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl = g.nodes.new('CompositorNodeRLayers'); gl = g.nodes.new('CompositorNodeGlare'); out = g.nodes.new('NodeGroupOutput')
    try: gl.inputs['Type'].default_value = kind
    except Exception as e: print('glare type', e)
    gl.inputs['Threshold'].default_value = threshold; gl.inputs['Strength'].default_value = strength
    try: gl.inputs['Size'].default_value = size
    except Exception: pass
    g.links.new(rl.outputs['Image'], gl.inputs['Image']); g.links.new(gl.outputs['Image'], out.inputs[0])

STATE = {'fn': None}
LIGHT_K = 0.035           # flame point-light watts per unit of the flame model

# ================================================================== matches (MATCH, MATCH6)
MM = 0.001
STICK_L, STICK_W = 0.0445, 0.0021
def match_materials():
    """aspen stick that chars from the head end (uniform 'char' = charred length in m, 'ember' = glow), head that blackens."""
    m, nt = node_mat('MatchStick'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(b.outputs[0], out.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); P = sepxyz(nt, tc.outputs['Object'])
    ch = nt.nodes.new('ShaderNodeAttribute'); ch.attribute_type = 'OBJECT'; ch.attribute_name = 'char'
    em = nt.nodes.new('ShaderNodeAttribute'); em.attribute_type = 'OBJECT'; em.attribute_name = 'ember'
    # aspen: pale straw, fine straight grain along x (stretched noise), a few darker fibres
    stretch = nt.nodes.new('ShaderNodeVectorMath'); stretch.operation = 'MULTIPLY'; stretch.inputs[1].default_value = (40, 2600, 2600)
    nt.links.new(tc.outputs['Object'], stretch.inputs[0])
    g = noise(nt, stretch.outputs[0], 1.0, 6, 0.6)
    n2 = noise(nt, tc.outputs['Object'], 900.0, 3, 0.5)
    e = Ex(nt, x=P[0], y=P[1], z=P[2], c=ch.outputs['Fac'], em=em.outputs['Fac'], g=g.outputs['Fac'], n=n2.outputs['Fac'])
    grain = e('grain = clamp((g - 0.35)*2.2)')
    # char front: within c of the head (x=0) the wood is black; ragged by noise; ember band just behind the front
    front = e('front = x - c + (n - 0.5)*0.0016')
    charm = e('charm = smoothstep(0.0006, -0.0004, front)')
    band = e('band = smoothstep(-0.0016, 0.0, front) * smoothstep(0.0012, 0.0, front) * em')
    wood = nt.nodes.new('ShaderNodeMix'); wood.data_type = 'RGBA'; wood.inputs['A'].default_value = (0.78, 0.63, 0.40, 1); wood.inputs['B'].default_value = (0.55, 0.40, 0.22, 1)
    nt.links.new(grain, wood.inputs['Factor'])
    scorch = e('scorch = smoothstep(0.004, 0.0, front) * (1 - charm)')           # browned wood ahead of the char
    sc_ = nt.nodes.new('ShaderNodeMix'); sc_.data_type = 'RGBA'; sc_.inputs['B'].default_value = (0.20, 0.10, 0.04, 1)
    nt.links.new(wood.outputs['Result'], sc_.inputs['A']); nt.links.new(scorch, sc_.inputs['Factor'])
    cm = nt.nodes.new('ShaderNodeMix'); cm.data_type = 'RGBA'; cm.inputs['B'].default_value = (0.012, 0.011, 0.010, 1)
    nt.links.new(sc_.outputs['Result'], cm.inputs['A']); nt.links.new(charm, cm.inputs['Factor'])
    nt.links.new(cm.outputs['Result'], b.inputs['Base Color'])
    nt.links.new(e('mix(0.62, 0.85, charm)'), b.inputs['Roughness'])
    b.inputs['Emission Color'].default_value = (1.0, 0.25, 0.04, 1)
    nt.links.new(e('band * 8 * (0.5 + n)'), b.inputs['Emission Strength'])
    try: b.inputs['Subsurface Weight'].default_value = 0.15; b.inputs['Subsurface Radius'].default_value = (0.0015, 0.0010, 0.0006)
    except KeyError: pass
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.25; bp.inputs['Distance'].default_value = 0.0002
    nt.links.new(e('g*0.6 + charm*n*1.5'), bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    stick = m
    # head: brown-red composition, rough and lumpy; 'burnt' 0..1 -> grey-black porous ash, 'glow' -> ember emission
    m, nt = node_mat('MatchHead'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(b.outputs[0], out.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexCoord')
    bu = nt.nodes.new('ShaderNodeAttribute'); bu.attribute_type = 'OBJECT'; bu.attribute_name = 'burnt'
    gl = nt.nodes.new('ShaderNodeAttribute'); gl.attribute_type = 'OBJECT'; gl.attribute_name = 'glow'
    n1 = noise(nt, tc.outputs['Object'], 1400.0, 6, 0.65); vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 2500
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    e = Ex(nt, u=bu.outputs['Fac'], gw=gl.outputs['Fac'], n=n1.outputs['Fac'], v=vo.outputs['Distance'])
    hc = nt.nodes.new('ShaderNodeMix'); hc.data_type = 'RGBA'; hc.inputs['A'].default_value = (0.20, 0.055, 0.03, 1); hc.inputs['B'].default_value = (0.035, 0.03, 0.028, 1)
    nt.links.new(e('clamp(u + (n - 0.5)*0.6*u)'), hc.inputs['Factor']); nt.links.new(hc.outputs['Result'], b.inputs['Base Color'])
    nt.links.new(e('mix(0.55, 0.9, u)'), b.inputs['Roughness'])
    b.inputs['Emission Color'].default_value = (1.0, 0.22, 0.03, 1)
    nt.links.new(e('gw * 4 * clamp((n - 0.58)*4) * (0.3 + v*3)'), b.inputs['Emission Strength'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.6; bp.inputs['Distance'].default_value = 0.0002
    nt.links.new(e('n + v*u*2'), bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    return stick, m

def build_match(name, stick_m, head_m):
    """Empty at the head centre; stick along local +x to the tail; head an egg round x in [-2.4, 2.6] mm."""
    root = link(bpy.data.objects.new(name, None)); root.empty_display_size = 0.005; root.rotation_mode = 'XYZ'
    st = box_obj(name + '_Stick', (STICK_L, STICK_W, STICK_W), stick_m, bevel=0.00025, segs=2)
    st.data.transform(Matrix.Translation((STICK_L / 2 + 0.0004, 0, 0))); st.parent = root
    st['char'] = 0.0; st['ember'] = 0.0
    # head: egg, longer than thick, lumpy (displaced UV sphere)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1.0)
    rr = random.Random(hash(name) & 0xffff)
    ph = [rr.uniform(0, 6.28) for _ in range(4)]
    for v in bm.verts:
        x, y, z = v.co
        sx = 2.5 if x > 0 else 2.4
        k = 1.0 + 0.04 * math.sin(7 * y + ph[0]) * math.cos(5 * z + ph[1]) + 0.03 * math.sin(9 * x + ph[2])
        rx = x * sx; ry = y * 1.55 * (1 - 0.12 * max(x, 0) ** 2); rz = z * 1.45 * (1 - 0.12 * max(x, 0) ** 2)
        v.co = Vector((rx, ry * k, rz * k)) * MM
    hd = mesh_obj(name + '_Head', bm, head_m); hd.location = (0.0008, 0, 0); hd.parent = root
    hd['burnt'] = 0.0; hd['glow'] = 0.0
    return root, st, hd

def flame_volume(name):
    """teardrop match flame: emission-only volume in a world-aligned box (metres). Object custom props drive it via
    attributes: H (height), R (max radius), bright, blue, sputter, lean_x/lean_y (tilt of the tip per metre of height).
    Base (z = 0) sits round the head; the domain spans z in [-6, 46] mm."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * 0.032, v.co.y * 0.032, (v.co.z + 0.5) * 0.052 - 0.006))
    o = mesh_obj(name, bm, smooth=False)
    m, nt = node_mat(name + 'Mat'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); P = sepxyz(nt, tc.outputs['Object'])
    def attr(nm):
        a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'OBJECT'; a.attribute_name = nm; return a.outputs['Fac']
    H, R, BR, BL, SP, LX, LY, W = (attr(k) for k in ('H', 'R', 'bright', 'blue', 'sputter', 'lean_x', 'lean_y', 'w'))
    # turbulence: 4D noise in flame space, drifting upward; amplitude grows to the tip
    e = Ex(nt, x=P[0], y=P[1], z=P[2], H=H, R=R, BR=BR, BL=BL, SP=SP, LX=LX, LY=LY, W=W)
    zn0 = e('zn0 = z / H')
    cx = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(P[0], cx.inputs[0]); nt.links.new(P[1], cx.inputs[1])
    nt.links.new(e('z - W*0.030'), cx.inputs[2])
    nz = noise(nt, cx.outputs[0], 110.0, 1.0, 0.45, w=e('W*2.2'))
    nz2 = noise(nt, cx.outputs[0], 260.0, 0.0, 0.5, w=e('W*5.0 + 7'))
    e.env.update(zn0=zn0, n=nz.outputs['Fac'], n2=nz2.outputs['Fac'])
    amp = e('amp = clamp(zn0) ** 1.8 * (0.0011 + SP*0.0020) + 0.0002')
    xs = e('xs = x - LX*max(z, 0)*clamp(zn0) - (n - 0.5)*amp*1.6 - (n2 - 0.5)*SP*0.0005')
    ys = e('ys = y - LY*max(z, 0)*clamp(zn0) - (n2 - 0.5)*amp*1.2')
    zs = e('zs = z - (n2 - 0.5)*0.0006*(0.3 + SP)')
    e.env.update(xs=xs, ys=ys, zs=zs)
    zn = e('zn = zs / H')
    e.env['zn'] = zn
    # radius profile: round bottom cup below the head (zn < 0), widest at ~0.3, tapering to a point at 1
    prof = e('prof = R * sqrt(clamp((zn + 0.17)/0.40)) * (clamp(1 - zn) ** 0.75) * 1.12')
    e.env['prof'] = prof
    rho = e('rho = sqrt(xs*xs + ys*ys)')
    e.env['rho'] = rho
    d = e('d = rho / max(prof, 0.00005)')
    e.env['d'] = d
    inside = e('inside = smoothstep(1.0, 0.80, d) * smoothstep(-0.18, -0.08, zn) * smoothstep(1.05, 0.85, zn)')
    e.env['inside'] = inside
    # luminous (soot) body: starts above the blue base, darker inner cone near the wick, orange toward the tip
    lum = e('lum = inside * smoothstep(-0.07, 0.10, zn - d*0.10) * (1 - 0.55*smoothstep(0.6, 0.0, d)*smoothstep(0.55, 0.2, zn))')
    blue = e('blue = smoothstep(1.05, 0.75, d) * smoothstep(0.35, 0.95, d) * smoothstep(-0.18, -0.06, zn) * smoothstep(0.42, 0.05, zn) * BL')
    tipc = e('tipc = clamp((zn - 0.25)/0.7)')
    col = color_ramp(nt, e('tipc2 = clamp(tipc*0.8 + (1 - smoothstep(1.0, 0.4, d))*0.45)'), [(0.0, (1.0, 0.78, 0.36)), (0.3, (1.0, 0.64, 0.20)), (0.7, (1.0, 0.42, 0.08)), (1.0, (0.85, 0.22, 0.03))])
    pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Density'].default_value = 0.0
    nt.links.new(col, pv.inputs['Emission Color']); nt.links.new(e('lum * BR * (0.85 + n2*0.3) * (0.55 + 0.45*smoothstep(1.0, 0.3, d))'), pv.inputs['Emission Strength'])
    pb = nt.nodes.new('ShaderNodeVolumePrincipled'); pb.inputs['Density'].default_value = 0.0; pb.inputs['Emission Color'].default_value = (0.25, 0.45, 1.0, 1)
    nt.links.new(e('blue * BR * 0.09'), pb.inputs['Emission Strength'])
    ad = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(pv.outputs[0], ad.inputs[0]); nt.links.new(pb.outputs[0], ad.inputs[1])
    nt.links.new(ad.outputs[0], out.inputs['Volume'])
    o.data.materials.append(m)
    o.visible_diffuse = False; o.visible_shadow = False; o.visible_volume_scatter = False
    for k, v in (('H', 0.02), ('R', 0.005), ('bright', 0.0), ('blue', 1.0), ('sputter', 0.0), ('lean_x', 0.0), ('lean_y', 0.0), ('w', 0.0)): o[k] = v
    return o

def smoke_volume(name, size=(0.04, 0.04, 0.10)):
    """grey smoke: puffs (custom props p_x, p_y, p_z0, p_age, p_amt) and a thin trail (trail) rising from the flame tip."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], (v.co.z + 0.5) * size[2]))
    o = mesh_obj(name, bm, smooth=False)
    m, nt = node_mat(name + 'Mat'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); P = sepxyz(nt, tc.outputs['Object'])
    def attr(nm):
        a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'OBJECT'; a.attribute_name = nm; return a.outputs['Fac']
    AGE, AMT, TR, W, BASE = (attr(k) for k in ('age', 'amt', 'trail', 'w', 'base'))
    e = Ex(nt, x=P[0], y=P[1], z=P[2], age=AGE, amt=AMT, tr=TR, W=W, base=BASE)
    cx = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(P[0], cx.inputs[0]); nt.links.new(P[1], cx.inputs[1]); nt.links.new(e('z - W*0.08'), cx.inputs[2])
    nz = noise(nt, cx.outputs[0], 70.0, 4.0, 0.55, w=e('W*0.6'), dist=0.4)
    nz2 = noise(nt, cx.outputs[0], 25.0, 2.0, 0.5, w=e('W*0.3 + 3'))
    e.env.update(n=nz.outputs['Fac'], m=nz2.outputs['Fac'])
    # puff: rising, widening, thinning blob centred at height zc = 0.006 + 0.18*age (m), radius 0.004 + 0.03*age
    zc = e('zc = 0.008 + 0.035*age')
    rr = e('rr = 0.004 + 0.012*age')
    e.env.update(zc=zc, rr=rr)
    xw = e('xw = x - (m - 0.5)*0.03*age - (n - 0.5)*0.006')
    e.env['xw'] = xw
    dd = e('dd = sqrt(xw*xw + y*y*1.0 + (z - zc)*(z - zc)*0.12) / rr')
    puff = e('puff = amt * smoothstep(1.0, 0.1, dd) * clamp((n - 0.46)*3.5) * 55 / (1 + 4*age*age)')
    # trail: a thin wavering filament from the flame tip (z = base) upward
    xt = e('xt = x - sin(z*90 + W*3.1)*0.0025*(z - base)*25 - (m - 0.5)*0.01*(z - base)*20')
    trail = e('trail = tr * smoothstep(0.0016, 0.0002, sqrt(xt*xt + y*y)) * smoothstep(base, base + 0.006, z) * smoothstep(base + 0.12, base + 0.02, z) * clamp((n - 0.25)*2) * 140')
    pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (0.40, 0.40, 0.42, 1); pv.inputs['Anisotropy'].default_value = 0.45
    nt.links.new(e('puff + trail'), pv.inputs['Density'])
    nt.links.new(pv.outputs[0], out.inputs['Volume']); o.data.materials.append(m)
    o.visible_shadow = False
    for k, v in (('age', 0.0), ('amt', 0.0), ('trail', 0.0), ('w', 0.0), ('base', 0.02)): o[k] = v
    return o

def sparks(name, n=48):
    """spark streaks: each a unit capsule along +x scaled to its motion-blur length; positions are set per frame."""
    m, nt = node_mat(name + 'Mat'); out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'OBJECT'; a.attribute_name = 'heat'
    col = color_ramp(nt, a.outputs['Fac'], [(0.0, (0.9, 0.18, 0.02)), (0.5, (1.0, 0.55, 0.15)), (1.0, (1.0, 0.92, 0.7))])
    nt.links.new(col, em.inputs['Color']); e = Ex(nt, h=a.outputs['Fac']); nt.links.new(e('h*h*260'), em.inputs['Strength'])
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    objs = []
    for k in range(n):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=0.5)
        for v in bm.verts: v.co.x += 0.0 if abs(v.co.x) < 1e-9 else 0.0
        o = mesh_obj(f'{name}{k}', bm, m); o.visible_diffuse = False; o.visible_shadow = False; o['heat'] = 0.0
        o.rotation_mode = 'QUATERNION'; o.hide_render = True; objs.append(o)
    return objs

def set_sparks(objs, T, t_strike, origin, base_dir, seed=7):
    """deterministic spray from `origin` at t_strike: ballistic, 0.05-0.35 s life, streak length = speed / 60."""
    rr = random.Random(seed); g = Vector((0, 0, -9.81)); bd = Vector(base_dir).normalized()
    for k, o in enumerate(objs):
        t0 = t_strike + rr.uniform(0.0, 0.06); life = rr.uniform(0.04, 0.22); sp = rr.uniform(0.2, 0.9)
        d = (bd + Vector((rr.gauss(0, 0.55), rr.gauss(0, 0.55), rr.gauss(0.25, 0.5)))).normalized()
        off = Vector((rr.uniform(-0.002, 0.002), 0, rr.uniform(-0.001, 0.001)))
        age = T - t0
        if age < 0 or age > life: o.hide_render = True; continue
        v0 = d * sp; drag = math.exp(-age * 3.0)
        p = Vector(origin) + off + v0 * ((1 - drag) / 3.0) + 0.5 * g * age * age; v = v0 * drag + g * age
        o.hide_render = False; o.location = p
        L = max(v.length / 160.0, 0.0003); o.scale = (L, 0.00011, 0.00011)
        o.rotation_quaternion = v.normalized().to_track_quat('X', 'Z'); o['heat'] = clamp(1.0 - age / life) ** 0.7

def matchbox(name, drawer_out=0.0, label_seed=1):
    """Soviet matchbox 50 x 36 x 16 mm: printed-paper top on cardboard sleeve, brown phosphorus strikers on both long
    sides, a thin-wood drawer (pulled out along +x by drawer_out m). Origin = box centre on the table (z = 0)."""
    Lx, Wy, Hz, t = 0.050, 0.036, 0.016, 0.0007
    root = link(bpy.data.objects.new(name, None)); root.empty_display_size = 0.02
    d = asset('cardboard_box_01'); tx = os.path.join(d, 'textures')
    # sleeve card: cardboard texture, grey-brown
    m, nt = node_mat(name + 'Card'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(b.outputs[0], out.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (9, 9, 9); nt.links.new(tc.outputs['Object'], mp.inputs[0])
    ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = img(os.path.join(tx, 'cardboard_box_01_diff_2k.jpg')); ti.projection = 'BOX'; ti.projection_blend = 0.3
    nt.links.new(mp.outputs[0], ti.inputs[0])
    hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = 0.55; hs.inputs['Value'].default_value = 0.75; nt.links.new(ti.outputs[0], hs.inputs['Color'])
    nt.links.new(hs.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.85
    card = m
    # label (top): off-white paper, blue-grey border, plain red field with a faint print grain; no lettering
    m, nt = node_mat(name + 'Label'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(b.outputs[0], out.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); P = sepxyz(nt, tc.outputs['Object']); nzl = noise(nt, tc.outputs['Object'], 3000, 4, 0.6)
    nzb = noise(nt, tc.outputs['Object'], 180, 3, 0.6)
    e = Ex(nt, x=P[0], y=P[1], n=nzl.outputs['Fac'], m=nzb.outputs['Fac'])
    border = e('border = max(smoothstep(0.0215, 0.0222, abs(x)), smoothstep(0.0145, 0.0152, abs(y)))')
    field = e('field = smoothstep(0.0195, 0.0190, abs(x)) * smoothstep(0.0125, 0.0120, abs(y))')
    star = e('star = smoothstep(0.0009, 0.0006, abs(abs(y) - 0.0085)) * smoothstep(0.0172, 0.0168, abs(x)) * 0.8')     # two printed rules
    c1 = nt.nodes.new('ShaderNodeMix'); c1.data_type = 'RGBA'; c1.inputs['A'].default_value = (0.78, 0.74, 0.62, 1); c1.inputs['B'].default_value = (0.08, 0.12, 0.22, 1)
    nt.links.new(border, c1.inputs['Factor'])
    c2 = nt.nodes.new('ShaderNodeMix'); c2.data_type = 'RGBA'; c2.inputs['B'].default_value = (0.42, 0.05, 0.035, 1); nt.links.new(c1.outputs['Result'], c2.inputs['A'])
    nt.links.new(field, c2.inputs['Factor'])
    c3 = nt.nodes.new('ShaderNodeMix'); c3.data_type = 'RGBA'; c3.inputs['B'].default_value = (0.72, 0.58, 0.18, 1); nt.links.new(c2.outputs['Result'], c3.inputs['A'])
    nt.links.new(star, c3.inputs['Factor'])
    c4 = nt.nodes.new('ShaderNodeMix'); c4.data_type = 'RGBA'; c4.blend_type = 'MULTIPLY'; c4.inputs['Factor'].default_value = 1.0
    nt.links.new(c3.outputs['Result'], c4.inputs['A']); nt.links.new(e('0.85 + n*0.2 - (m - 0.5)*0.15'), c4.inputs['B'])
    nt.links.new(c4.outputs['Result'], b.inputs['Base Color']); nt.links.new(e('0.72 + n*0.1'), b.inputs['Roughness'])
    label = m
    # striker: dark red-brown, coarse glass grit (strong bump), a few pale scrape marks along x
    m, nt = node_mat(name + 'Striker'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(b.outputs[0], out.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); P = sepxyz(nt, tc.outputs['Object'])
    g1 = noise(nt, tc.outputs['Object'], 5000, 2, 0.5); vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 9000; nt.links.new(tc.outputs['Object'], vo.inputs[0])
    sv = nt.nodes.new('ShaderNodeVectorMath'); sv.operation = 'MULTIPLY'; sv.inputs[1].default_value = (60, 60, 2500); nt.links.new(tc.outputs['Object'], sv.inputs[0])
    sk = noise(nt, sv.outputs[0], 1.0, 3, 0.6)
    e = Ex(nt, g=g1.outputs['Fac'], v=vo.outputs['Distance'], s=sk.outputs['Fac'], z=P[2])
    scr = e('scr = smoothstep(0.62, 0.72, s) * 0.8')
    cs = nt.nodes.new('ShaderNodeMix'); cs.data_type = 'RGBA'; cs.inputs['A'].default_value = (0.11, 0.045, 0.03, 1); cs.inputs['B'].default_value = (0.30, 0.20, 0.15, 1)
    nt.links.new(e('clamp(scr + (g - 0.5)*0.5)'), cs.inputs['Factor']); nt.links.new(cs.outputs['Result'], b.inputs['Base Color'])
    nt.links.new(e('0.75 - v*0.6'), b.inputs['Roughness'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35; bp.inputs['Distance'].default_value = 0.00006
    nt.links.new(e('v*1.5 + g*0.6 - scr*0.5'), bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    striker = m
    # sleeve: 4 walls (top, bottom, two long sides), open at the ends
    parts = []
    for nm, size, loc, mat in (('Top', (Lx, Wy, t), (0, 0, Hz - t / 2), card), ('Bot', (Lx, Wy, t), (0, 0, t / 2), card),
                               ('SideF', (Lx, t, Hz), (0, -Wy / 2 + t / 2, Hz / 2), card), ('SideB', (Lx, t, Hz), (0, Wy / 2 - t / 2, Hz / 2), card)):
        o = box_obj(name + nm, size, mat, bevel=0.00025, segs=2, loc=loc); o.parent = root; parts.append(o)
    lb = box_obj(name + 'LabelP', (Lx - 0.0006, Wy - 0.0006, 0.0001), label, loc=(0, 0, Hz + 0.00005)); lb.parent = root
    for s_, y in (('F', -Wy / 2 - 0.00006), ('B', Wy / 2 + 0.00006)):
        o = box_obj(name + 'Strike' + s_, (Lx - 0.002, 0.00012, Hz - 0.003), striker, loc=(0, y, Hz / 2)); o.parent = root
    # drawer: thin wood tray (aspen veneer) with matches in it
    wood = card
    dr = link(bpy.data.objects.new(name + 'Drawer', None)); dr.parent = root; dr.location = (drawer_out, 0, 0)
    dl, dw, dh, tt = Lx - 0.0018, Wy - 0.0026, Hz - 0.0024, 0.0005
    for nm, size, loc in (('DB', (dl, dw, tt), (0, 0, 0.0012 + tt / 2)), ('DF', (dl, tt, dh), (0, -dw / 2 + tt / 2, 0.0012 + dh / 2)),
                          ('DK', (dl, tt, dh), (0, dw / 2 - tt / 2, 0.0012 + dh / 2)), ('DE0', (tt, dw, dh), (-dl / 2 + tt / 2, 0, 0.0012 + dh / 2)),
                          ('DE1', (tt, dw, dh), (dl / 2 - tt / 2, 0, 0.0012 + dh / 2))):
        o = box_obj(name + nm, size, wood, loc=loc); o.parent = dr
    return root, dr, (Lx, Wy, Hz)

def fill_drawer(dr, stick_m, head_m, n=40, seed=3):
    """loose matches lying in the drawer along x, heads alternating ends a little (as packed)."""
    rr = random.Random(seed); out = []
    for k in range(n):
        layer = k // 14; j = k % 14
        root, st, hd = build_match(f'{dr.name}_m{k}', stick_m, head_m); root.parent = dr
        flip = 1 if rr.random() < 0.5 else -1
        root.location = (flip * -0.0215 + rr.uniform(-0.0006, 0.0006), -0.0145 + j * 0.0022 + rr.uniform(-0.0002, 0.0002), 0.0028 + layer * 0.0021)
        root.rotation_euler = (rr.uniform(-0.2, 0.2), rr.uniform(-0.015, 0.015), (0 if flip == 1 else math.pi) + rr.uniform(-0.03, 0.03))
        out.append(root)
    return out

class Burn:
    """one match's fire as a pure function of the time since it was struck (tau, s)."""
    def __init__(self, name, n_sparks=48, seed=7, scale=1.0, gain=1.0, size=1.0):
        self.gain = gain; self.size = size          # size: flame H/R only (object scale breaks the volume's mm domain)
        self.fl = flame_volume(name + 'Flame'); self.sm = smoke_volume(name + 'Smoke'); self.sp = sparks(name + 'Sp', n_sparks)
        self.li = point(name + 'Light', (0, 0, 0), 0.0, (1.0, 0.62, 0.30), 0.004)
        self.seed = seed; self.scale = scale
    def hide(self):
        self.fl.hide_render = True; self.sm.hide_render = True; self.li.hide_render = True
        for o in self.sp: o.hide_render = True
    def set(self, T, t_strike, head, stick, vel=Vector((0, 0, 0)), spark_origin=None, spark_dir=(0, -1, 0.3), lying=False, lean=(0.0, 0.0), smoke_until=1e9):
        tau = T - t_strike
        if tau < 0: self.hide(); head['burnt'] = 0.0; head['glow'] = 0.0; stick['char'] = 0.0; stick['ember'] = 0.0; return
        hp = head.matrix_world.translation.copy()
        if '--nosparks' in argv: T_sp = -1e9
        else: T_sp = T
        set_sparks(self.sp, T_sp, t_strike, spark_origin if spark_origin is not None else hp, spark_dir, self.seed)
        # flare: phosphorus/chlorate head flashes in ~0.05 s, roars ~0.5 s, falls back as the head is spent, then the
        # wood catches and the steady flame grows
        flare = clamp(tau / 0.04) * math.exp(-max(tau - 0.06, 0) / 0.28)
        steady = ss((tau - 0.35) / 1.3)
        dip = 1.0 - 0.35 * math.exp(-((tau - 0.75) / 0.25) ** 2)
        H = (0.010 + 0.016 * flare + 0.012 * steady * dip) * self.scale
        R = (0.0034 + 0.0042 * flare + 0.0022 * steady) * self.scale
        H *= self.size; R *= self.size
        if lying: H *= 1.05; R *= 0.78                                 # lying match: the flame still rises, slim, licking up the stick
        br = (1300 * flare + 300 * steady * dip + 260 * clamp(tau / 0.02) * (1 - steady)) / self.scale
        fl = self.fl; fl.hide_render = False
        fl.location = hp + Vector((0, 0, -0.0012 * self.scale)); fl.scale = (self.scale, self.scale, self.scale)
        fl['H'] = H; fl['R'] = R; fl['bright'] = br * self.gain; fl['blue'] = 0.25 + 0.75 * steady
        fl['sputter'] = 1.2 * flare + 0.15; fl['w'] = T
        lx, ly = -vel.x * 0.9, -vel.y * 0.9                          # flame trails its motion
        fl['lean_x'] = clamp(lx + lean[0], -1.2, 1.2); fl['lean_y'] = clamp(ly + lean[1], -1.2, 1.2)
        fl.visible_glossy = True
        flick = 1.0 + 0.08 * math.sin(T * 37.0) * math.sin(T * 13.3 + 1.0) + 0.05 * math.sin(T * 71.0)
        self.li.hide_render = False; self.li.location = hp + Vector((0, 0, H * 0.35))
        self.li.data.energy = LIGHT_K * (2.7 * flare + 0.55 * steady * dip + 0.25 * (1 - steady) * clamp(tau / 0.02)) * flick * self.scale ** 2 * self.gain
        self.li.data.shadow_soft_size = max(R * 0.8, 0.002)
        # smoke: one puff from the flare, then a faint trail off the tip
        sm = self.sm; sm.hide_render = '--nosmoke' in argv or tau > smoke_until; sm.location = hp; sm['age'] = tau; sm['amt'] = clamp(tau / 0.08) * 1.0
        sm['trail'] = 0.25 * steady; sm['w'] = T; sm['base'] = H * 0.95
        head['burnt'] = clamp(tau / 0.9); head['glow'] = clamp(tau / 0.05) * (0.4 + 0.6 * math.exp(-tau / 2.0))
        stick['char'] = 0.0012 + 0.0028 * ss(tau / 1.5) + 0.0024 * max(tau - 1.2, 0); stick['ember'] = clamp((tau - 0.6) / 0.5)

def lay_head_up(root, pos, yaw, lift=0.0):
    """a match lying on the table: the head (thicker) rests on the wood, the stick tilts down to its tail."""
    tilt = math.atan2(0.0029 - STICK_W / 2 - 0.0002, STICK_L)        # head radius ~1.45 vs stick half 1.05 mm
    root.location = Vector(pos) + Vector((0, 0, 0.00145 + lift)); root.rotation_euler = (0, tilt, yaw)

if SHOT in ('MATCH', 'MATCH6'):
    stick_m, head_m = match_materials()
    table = pbr('Table', 'wood_table_worn', 4.0, tint=(0.55, 0.42, 0.33), val=0.7, coord='Object', rough_mul=0.9, nstr=0.7)
    bpy.ops.mesh.primitive_plane_add(size=1.2, location=(0, 0, 0)); tb = bpy.context.object; tb.name = 'Table'; tb.data.materials.append(table)
    glare(threshold=1.2, strength=0.22, size=8)

if SHOT == 'MATCH':
    world_color((0.0015, 0.0017, 0.0022), 1.0)
    box, drawer, (BL_, BW_, BH_) = matchbox('Box', 0.0)
    box.rotation_euler = (0, 0, math.radians(4)); box.location = (0.0, 0.0, 0.0)
    m_root, m_st, m_hd = build_match('Match', stick_m, head_m)
    burn = Burn('M', 26, seed=11)
    # faint cool fill so the box reads in the dark before the strike (like light from a far window)
    moon = area('Fill', (-0.25, -0.15, 0.30), (0, 0, 0.01), 0.25, 0.12, (0.70, 0.80, 1.0))
    rim = area('Rim', (0.10, 0.30, 0.10), (0, 0, 0.01), 0.12, 0.04, (0.75, 0.85, 1.0))
    T_STRIKE = 44.52; MATCH_REST = (0.001, -0.030, 0.029)
    SF = -BW_ / 2 - 0.00015                                   # striker face y (box frame ~ world, box yawed 4 deg)
    def box_pt(x, y, z): return box.matrix_world @ Vector((x, y, z))
    def match_pose(T):
        """head position (world) and stick direction (unit, head -> tail) for the match."""
        u_rest = Vector((0.85, -0.45, 0.20)).normalized()       # held near level above the box after the strike (tail off-frame right)
        u_str = Vector((0.86, -0.42, 0.30)).normalized()        # dragged along the striker, tail up and toward camera
        h_rest = Vector(MATCH_REST)
        if T < 44.3:
            u = ss((T - 43.0) / 1.3)
            h = vlerp(box_pt(0.075, SF - 0.03, 0.02), box_pt(0.021, SF - 0.00145, 0.0075), u); d = u_str
        elif T < T_STRIKE:
            h = box_pt(0.021, SF - 0.00145, 0.0075); d = u_str
        elif T < T_STRIKE + 0.12:
            u = (T - T_STRIKE) / 0.12; u = u * u * (2 - u) if u < 1 else 1
            h = box_pt(lerp(0.022, 0.003, u), SF - 0.00145, lerp(0.0075, 0.0085, u)); d = u_str
        else:
            u = ss((T - T_STRIKE - 0.12) / 0.85)
            a = box_pt(0.003, SF - 0.00145, 0.0085)
            mid = a + Vector((-0.002, -0.008, 0.012))
            h = vlerp(vlerp(a, mid, u), vlerp(mid, h_rest, u), u); d = u_str.slerp(u_rest, u) if hasattr(u_str, 'slerp') else u_str.lerp(u_rest, u).normalized()
            # a held match never sits still: slow hand drift
            h = h + Vector((0.0006 * math.sin(T * 1.3), 0.0004 * math.sin(T * 0.9 + 1), 0.0006 * math.sin(T * 1.1 + 2))) * u
        return h, d.normalized()
    def state(T):
        h, d = match_pose(T); m_root.location = h
        m_root.rotation_mode = 'QUATERNION'; m_root.rotation_quaternion = d.to_track_quat('X', 'Z')
        bpy.context.view_layer.update()
        h1, _ = match_pose(T + 1 / 48); h0, _ = match_pose(T - 1 / 48); vel = (h1 - h0) * 24
        burn.set(T, T_STRIKE, m_hd, m_st, vel=vel, spark_origin=h + Vector((0, -0.0008, 0)), spark_dir=(-0.9, -0.7, 0.35))
        # camera: macro (100 mm), slow creep in the dark; after the strike it tilts up with the flame; the last second
        # accelerates into the flame until it fills the frame
        VD = Vector((-0.22, 1.0, -0.30)).normalized()
        u = ss((T - T0) / (T_STRIKE - T0))
        aim = Vector((0.004, -0.018, 0.008)); dist = lerp(0.29, 0.25, u)
        k = ss((T - T_STRIKE - 0.05) / 1.2)
        flame_c = Vector(MATCH_REST) + Vector((0, 0, 0.010))
        aim = aim.lerp(Vector(MATCH_REST) + Vector((0.002, 0.0, 0.010)), k); dist = lerp(dist, 0.215, k)
        p = clamp((T - 46.6) / 1.0); p = p * p * (1.6 - 0.6 * p)
        aim = aim.lerp(flame_c, p); dist = lerp(dist, 0.045, p)
        focus = (flame_c - (aim - VD * dist)).length if T > T_STRIKE + 0.1 else dist
        set_cam(aim - VD * dist, aim, 135.0, dof=max(focus - 0.004 * p, 0.01), fstop=lerp(13.0, 90.0, min(1.0, p * 3)))
    STATE['fn'] = state
    sc.view_settings.exposure = arg('--ev', default=0.0)

if SHOT == 'MATCH6':
    world_color((0.002, 0.0019, 0.0018), 1.0)
    # box at the back with its drawer half out toward +x; the row of six forms in front of its striker side (-y)
    BOXC = Vector((-0.012, 0.046, 0.0))
    box, drawer, (BL_, BW_, BH_) = matchbox('Box', 0.024)
    box.location = BOXC; box.rotation_euler = (0, 0, math.radians(-3)); bpy.context.view_layer.update()
    loose = fill_drawer(drawer, stick_m, head_m, n=22, seed=5)
    SLOTS = [Vector((-0.030 + 0.0105 * k, -0.004 + 0.0007 * math.sin(k * 2.1), 0.0)) for k in range(6)]
    YAW_ROW = math.radians(90)                         # heads toward the box (+y), tails toward camera
    six = [build_match(f'Six{k}', stick_m, head_m) for k in range(6)]
    # flames here are cheap emissive cards (Z-locked billboards) instead of the MATCH volume: 3 layered cards per match
    def card_mat(name, kind):
        """teardrop gradient on a card (Generated x = across, z = up), distorted by animated noise; props: w (time), lean, br."""
        m, nt = node_mat(name); out = nt.nodes.new('ShaderNodeOutputMaterial')
        tc = nt.nodes.new('ShaderNodeTexCoord'); P = sepxyz(nt, tc.outputs['Generated'])
        def attr(nm):
            a_ = nt.nodes.new('ShaderNodeAttribute'); a_.attribute_type = 'OBJECT'; a_.attribute_name = nm; return a_.outputs['Fac']
        W, LE, BR, SD = attr('w'), attr('lean'), attr('br'), attr('seed')
        cx = nt.nodes.new('ShaderNodeCombineXYZ'); e = Ex(nt, u=P[0], v=P[2], W=W, LE=LE, BR=BR, SD=SD)
        nt.links.new(e('u*3.0 + SD'), cx.inputs[0]); nt.links.new(e('v*2.2 - W*3.5'), cx.inputs[1])     # noise scrolls upward
        nz = noise(nt, cx.outputs[0], 2.2, 2, 0.5, w=e('W*1.7 + SD'))
        e.env['n'] = nz.outputs['Fac']
        e('x = (u - 0.5)*2.0 - LE*v*v - (n - 0.5)*0.55*v*v')
        if kind == 'blue':
            e('prof = 0.95*sqrt(clamp(v/0.35))*clamp(1 - v)**0.9')
            e('a = smoothstep(1.0, 0.45, abs(x)/max(prof, 0.001)) * smoothstep(0.0, 0.15, v) * smoothstep(1.0, 0.5, v) * (0.35 + 0.65*smoothstep(0.2, 0.8, abs(x)/max(prof, 0.001)))')
            col = (0.25, 0.42, 1.0); strength = e('BR*0.35')
        else:
            core = kind == 'core'
            e('prof = 0.92*sqrt(clamp((v + 0.02)/0.30))*clamp(1 - v)**0.85')
            e(f"a = smoothstep(1.0, {0.35 if core else 0.55}, abs(x)/max(prof, 0.001)) * smoothstep(0.02, 0.14, v) * smoothstep(1.0, 0.82, v)")
            col = None
            ramp_in = e('clamp(v*0.9 + abs(x)*0.35)')
            stops = [(0.0, (1.0, 0.93, 0.75)), (0.45, (1.0, 0.72, 0.30)), (1.0, (0.95, 0.38, 0.07))] if core else                     [(0.0, (1.0, 0.70, 0.30)), (0.5, (1.0, 0.50, 0.12)), (1.0, (0.85, 0.25, 0.04))]
            col_s = color_ramp(nt, ramp_in, stops); strength = e(f"BR*{1.0 if core else 0.55}*(1 - 0.5*clamp((v - 0.6)/0.4))")
        em = nt.nodes.new('ShaderNodeEmission')
        if col is not None: em.inputs['Color'].default_value = (*col, 1)
        else: nt.links.new(col_s, em.inputs['Color'])
        nt.links.new(strength, em.inputs['Strength'])
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(e('a'), mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], out.inputs['Surface'])
        return m
    CARD_M = {k_: card_mat('Card_' + k_, k_) for k_ in ('outer', 'core', 'blue')}
    # (kind, width m, height m, base offset below the head m, depth offset toward camera m)
    CARDS = (('outer', 0.0125, 0.030, 0.0035, 0.0), ('core', 0.0072, 0.019, 0.0025, 0.0004), ('blue', 0.0085, 0.0075, 0.0022, 0.0008))
    class CardBurn(Burn):
        def __init__(self, name, seed, **kw):
            super().__init__(name, 22, seed=seed, **kw); self.cards = []
            for kind, w_, h_, dz, dd in CARDS:
                bm = bmesh.new(); vs = [bm.verts.new(c_) for c_ in ((-0.5, 0, 0), (0.5, 0, 0), (0.5, 0, 1), (-0.5, 0, 1))]; bm.faces.new(vs)
                o = mesh_obj(f'{name}_{kind}', bm, CARD_M[kind], smooth=False); o.rotation_mode = 'XYZ'
                o.visible_shadow = False; o.visible_diffuse = False; o.visible_volume_scatter = False
                o['w'] = 0.0; o['lean'] = 0.0; o['br'] = 0.0; o['seed'] = seed * 1.37 + len(self.cards) * 5.1
                self.cards.append((o, w_, h_, dz, dd))
            self.fl.hide_render = True; self.fpos = None
        def hide(self):
            super().hide()
            for o, *_ in self.cards: o.hide_render = True
            self.fpos = None
        def set(self, T, t_strike, head, stick, vel=Vector((0, 0, 0)), **kw):
            super().set(T, t_strike, head, stick, vel=vel, **kw)
            self.fl.hide_render = True
            tau = T - t_strike
            if tau < 0: return
            sd = self.seed
            flare = clamp(tau / 0.03) * math.exp(-max(tau - 0.04, 0) / 0.16)          # ~0.2 s phosphorus flash
            grow = ss((tau - 0.05) / 0.9)
            fl4 = lambda f, ph: math.sin(2 * math.pi * f * T + ph)
            flick = 1.0 + 0.07 * fl4(4.3, sd) + 0.05 * fl4(6.7, sd * 2.1) + 0.04 * fl4(7.9, sd * 0.7)     # 4-8 Hz height flicker
            sway = 0.18 * fl4(2.9, sd * 1.3) + 0.10 * fl4(5.3, sd * 0.4)
            lean = 0.22 + sway                                                   # slight steady lean + sway (half-widths at the tip)
            hscale = (0.45 + 0.55 * grow) * flick * (1 + 0.6 * flare)
            br = (5.5 * (0.4 + 0.6 * grow) + 30.0 * flare) * (0.92 + 0.08 * flick)
            self.fpos = head.matrix_world.translation.copy()
            for o, w_, h_, dz, dd in self.cards:
                o.hide_render = False; o['w'] = T; o['lean'] = lean; o['br'] = br
                o.scale = (w_ * (0.8 + 0.2 * grow) * (1 + 0.5 * flare), 1, h_ * hscale)
            self.li.data.energy *= (0.92 + 0.08 * flick) / max(1e-6, 1.0)
        def face(self, cam_loc):
            if self.fpos is None: return
            d = cam_loc - self.fpos; yaw = math.atan2(d.y, d.x) - math.pi / 2
            dn = Vector((d.x, d.y, 0)).normalized()
            for o, w_, h_, dz, dd in self.cards:
                o.rotation_euler = (0, 0, yaw); o.location = self.fpos + Vector((0, 0, -dz)) + dn * dd
    burns = {0: CardBurn('B0', 21, gain=0.45), 1: CardBurn('B1', 33, gain=0.45)}
    sc.cycles.volume_step_rate = arg('--vsr', default=1.0); sc.cycles.max_bounces = 4; sc.cycles.volume_bounces = 0
    STRIKE = {0: 245.0, 1: 246.0}
    SF6 = BW_ / 2 + 0.00015                            # striker face is at box-local y = -SF6
    def bpt(x, y, z): return box.matrix_world @ Vector((x, y, z))
    def drawer_pt(k):
        """where match k starts: lying in the open end of the drawer (box local x ~ +0.03)."""
        return bpt(0.044, -0.011 + 0.0042 * k, 0.0098)
    def slot_pose(k, lift=0.0):
        tilt = math.atan2(0.00145 - STICK_W / 2, STICK_L)     # head rests on the wood, stick slopes to its tail
        return SLOTS[k] + Vector((0, 0, 0.00145 + lift)), Euler((0, tilt, YAW_ROW + math.radians((k * 37) % 7 - 3)), 'XYZ').to_quaternion()
    def quat_dir(d, up=Vector((0, 0, 1))): return Vector(d).normalized().to_track_quat('X', 'Z')
    def pose(k, T):
        """(head position, orientation quaternion) of match k at film time T."""
        t_out = 240.9 + 0.34 * k                             # slides out of the drawer, one after another (farthest slot first)
        u = ss((T - t_out) / 0.62)
        p0 = drawer_pt(k); q0 = Euler((0, 0, math.radians(180 - 3)), 'XYZ').to_quaternion()   # head toward -x in the drawer
        p1, q1 = slot_pose(k)
        if u < 1:
            pa = bpt(0.075, -0.016 + 0.003 * k, 0.020)       # out past the drawer end, then round to the row
            p = p0.lerp(pa, u).lerp(pa.lerp(p1, u), u); q = q0.slerp(q1, ss((u - 0.25) / 0.75))
            return p, q
        p, q = p1, q1
        if k in STRIKE:
            ts = STRIKE[k]; a0, a1 = ts - 0.55, ts           # pick up, to the striker
            touch0 = bpt(0.016, -SF6 - 0.00135, 0.0070); touch1 = bpt(-0.004, -SF6 - 0.00135, 0.0080)
            qs = quat_dir(Vector((0.35, -0.85, 0.40)))     # tail up toward the camera while dragging
            if a0 <= T < a1:
                w = ss((T - a0) / (a1 - a0)); mid = p1.lerp(touch0, 0.5) + Vector((0, 0, 0.022))
                p = p1.lerp(mid, w).lerp(mid.lerp(touch0, w), w); q = q1.slerp(qs, w)
            elif a1 <= T < a1 + 0.12:
                w = (T - a1) / 0.12; p = touch0.lerp(touch1, w * w * (2 - w)); q = qs
            elif a1 + 0.12 <= T < a1 + 0.95:
                w = ss((T - a1 - 0.12) / 0.83); mid = touch1.lerp(p1, 0.5) + Vector((0, 0, 0.018))
                p = touch1.lerp(mid, w).lerp(mid.lerp(p1, w), w); q = qs.slerp(q1, w)
        else:
            t_up = 248.0 + 0.10 * (k - 2)                    # the four unburnt ones are lifted away, up out of frame
            w = clamp((T - t_up) / 1.4)
            if w > 0:
                p = p1 + Vector((0.002 * w, 0.010 * w, 0.30 * w * w * (1.4 - 0.4 * w)))
                q = q1.slerp(Euler((0, -0.25, YAW_ROW), 'XYZ').to_quaternion(), ss(w * 2))
        return p, q
    # one warm practical: a small tungsten desk lamp off frame, upper left; faint cool bounce from the room
    lamp = spot('Lamp', (-0.30, 0.10, 0.40), (-0.010, 0.000, 0.0), 7.0, (1.0, 0.62, 0.32), 22, 0.75, 0.04)
    bounce = area('Bounce', (0.4, -0.3, 0.3), (0, 0, 0), 0.6, 0.03, (0.6, 0.7, 0.9))
    def state(T):
        for k, (root, st, hd) in enumerate(six):
            p, q = pose(k, T); root.location = p; root.rotation_mode = 'QUATERNION'; root.rotation_quaternion = q
        bpy.context.view_layer.update()
        for k, b in burns.items():
            root, st, hd = six[k]
            pa, _ = pose(k, T + 1 / 48); pb_, _ = pose(k, T - 1 / 48)
            b.set(T, STRIKE[k] + 0.02, hd, st, vel=(pa - pb_) * 24, spark_dir=(-0.8, -0.7, 0.4),
                  spark_origin=hd.matrix_world.translation + Vector((0, 0.0008, 0)), lying=T > STRIKE[k] + 0.9,
                  lean=(0.0, 0.30 * clamp(T - STRIKE[k] - 0.9)), smoke_until=-1.0)   # no smoke volume: keeps the card flames cheap
        # camera: high three-quarter view down on the row, very slow drift right and in
        u = (T - T0) / (T1 - T0)
        aim = Vector((-0.006, 0.003, 0.004)) + Vector((0.004, 0.0, 0.0)) * u
        VD = Vector((0.18, 1.0, -0.40)).normalized(); dist = 0.200 - 0.015 * ss(u)       # low enough that the flames stand up
        cp = aim - VD * dist
        set_cam(cp, aim, 50.0, dof=(Vector((-0.004, 0.002, 0.003)) - cp).length, fstop=7.1)
        for b_ in burns.values(): b_.face(cp)
    STATE['fn'] = state
    sc.view_settings.exposure = arg('--ev', default=0.0)

# ================================================================== PLANE: four-engine airliner wing from a cabin window
def sky_world(el_deg, az_deg, altitude=0.0, strength=1.0, aerosol=1.0, air=1.0, sun_disc=False):
    """multiple-scattering sky; sun direction convention (sin az cos el, cos az cos el, sin el) as cdkg03_studio."""
    w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    sky = wn.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'MULTIPLE_SCATTERING'
    sky.sun_elevation = math.radians(el_deg); sky.sun_rotation = math.radians(az_deg); sky.altitude = altitude
    sky.aerosol_density = aerosol; sky.air_density = air; sky.sun_disc = sun_disc
    bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs[1].default_value = strength; out = wn.nodes.new('ShaderNodeOutputWorld')
    wn.links.new(sky.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], out.inputs[0])
    e, a = math.radians(el_deg), math.radians(az_deg)
    return w, Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))), sky

def airfoil(n=28, t=0.12, camber=0.025):
    """closed section (x in [0, 1] from LE to TE, z): upper surface TE->LE, lower LE->TE (cosine spacing)."""
    xs = [0.5 * (1 - math.cos(math.pi * i / n)) for i in range(n + 1)]
    def yt(x): return 5 * t * (0.2969 * math.sqrt(x) - 0.1260 * x - 0.3516 * x ** 2 + 0.2843 * x ** 3 - 0.1036 * x ** 4)
    def yc(x): return camber * (2 * 0.4 * x - x * x) / 0.16 if x < 0.4 else camber * ((1 - 0.8) + 0.8 * x - x * x) / 0.36
    up = [(x, yc(x) + yt(x)) for x in reversed(xs)]; lo = [(x, yc(x) - 0.75 * yt(x)) for x in xs[1:-1]]
    return up + lo

if SHOT == 'PLANE':
    V_AIR = 250.0                                            # m/s true airspeed: clouds slide aft beneath
    SUN_EL, SUN_AZ = 2.0, 160.0                              # low golden sun just right of the frame, ahead-outboard
    w, SUN_D, skyn = sky_world(SUN_EL, SUN_AZ, altitude=10500.0, strength=0.22, aerosol=3.5)
    sun_o = sun('Sun', SUN_D, 6.0, (1.0, 0.52, 0.22), 0.55)
    # ---- airframe frame: x forward, y left (right wing toward -y), z up; origin = right wing root LE, z = 0 on the root chord
    FUS_R, FUS_Z = 3.25, 2.0
    Y_ROOT, Y_TIP = -3.1, -32.0
    def wing_le_x(y): return -(abs(y) - abs(Y_ROOT)) * math.tan(math.radians(40.0))
    def wing_chord(y): u = (abs(y) - abs(Y_ROOT)) / (abs(Y_TIP) - abs(Y_ROOT)); return 14.5 * (1 - u) + 3.6 * u + (3.0 * (1 - u / 0.3) if u < 0.3 else 0.0)
    def wing_z(y): return (abs(y) - abs(Y_ROOT)) * math.tan(math.radians(7.0))
    def wing_t(y): u = (abs(y) - abs(Y_ROOT)) / (abs(Y_TIP) - abs(Y_ROOT)); return 0.135 * (1 - u) + 0.08 * u
    # wing skin: light grey paint, panel lines (chordwise + spanwise), walkway/stencil-free, faint exhaust dirt aft of engines
    m, nt = node_mat('WingPaint'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(b.outputs[0], out.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); P = sepxyz(nt, tc.outputs['Object'])
    n1 = noise(nt, tc.outputs['Object'], 0.35, 4, 0.55); n2 = noise(nt, tc.outputs['Object'], 6.0, 3, 0.5)
    e = Ex(nt, x=P[0], y=P[1], z=P[2], n=n1.outputs['Fac'], m=n2.outputs['Fac'])
    e('px = abs(fract(x/1.45 + 0.5) - 0.5)*1.45'); e('py = abs(fract(y/0.62 + 0.5) - 0.5)*0.62')
    e('pl = max(smoothstep(0.012, 0.004, px), smoothstep(0.010, 0.003, py)*0.6)')
    # chord fraction from the planform (LE sweep 40 deg, chord taper): f = 0 at LE, 1 at TE
    e(f'span = max(-y - {abs(Y_ROOT)}, 0) / {abs(Y_TIP) - abs(Y_ROOT)}')
    e(f'le = -max(-y - {abs(Y_ROOT)}, 0) * {math.tan(math.radians(40.0))}')
    e('ch = 14.5*(1 - span) + 3.6*span + 3.0*max(1 - span/0.3, 0)')
    e('f = clamp((le - x) / ch)')
    e('seam = smoothstep(0.006, 0.0, abs(f - 0.13)) + smoothstep(0.005, 0.0, abs(f - 0.70))*0.8')     # slat line, rear spar / spoiler hinge
    e('spo = smoothstep(0.70, 0.71, f) * smoothstep(0.86, 0.85, f) * smoothstep(0.10, 0.12, span) * smoothstep(0.62, 0.60, span)')
    e('spl = spo * smoothstep(0.02, 0.0, abs(fract(span*14) - 0.5) - 0.47)')
    e('pl = max(pl, max(seam, spl))')
    cm_ = nt.nodes.new('ShaderNodeMix'); cm_.data_type = 'RGBA'; cm_.inputs['A'].default_value = (0.46, 0.47, 0.49, 1); cm_.inputs['B'].default_value = (0.33, 0.34, 0.35, 1)
    nt.links.new(e('clamp((n - 0.45)*1.8 + (m - 0.5)*0.3 + spo*0.35)'), cm_.inputs['Factor'])
    dk = nt.nodes.new('ShaderNodeMix'); dk.data_type = 'RGBA'; dk.blend_type = 'MULTIPLY'; nt.links.new(cm_.outputs['Result'], dk.inputs['A'])
    nt.links.new(e('pl*0.55'), dk.inputs['Factor']); dk.inputs['B'].default_value = (0.35, 0.35, 0.36, 1)
    nt.links.new(dk.outputs['Result'], b.inputs['Base Color']); nt.links.new(e('0.30 + (n - 0.5)*0.15 + pl*0.2'), b.inputs['Roughness'])
    b.inputs['Metallic'].default_value = 0.15
    try: b.inputs['Coat Weight'].default_value = 0.25; b.inputs['Coat Roughness'].default_value = 0.2
    except KeyError: pass
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.4; bp.inputs['Distance'].default_value = 0.003
    nt.links.new(e('1 - pl'), bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    WING_M = m
    # loft the wing: stations root -> tip, airfoil sections, closed tip
    af = airfoil(30); NS = 36; bm = bmesh.new(); rings = []
    for i in range(NS + 1):
        u = i / NS; y = Y_ROOT + (Y_TIP - Y_ROOT) * u; c = wing_chord(y); x0 = wing_le_x(y); z0 = wing_z(y); tw = math.radians(2.5 - 4.0 * u)   # washout
        t_ = wing_t(y) / 0.12
        ring = []
        for (xa, za) in af:
            xl = -xa * c; zl = za * c * t_
            xr = xl * math.cos(tw) - zl * math.sin(tw); zr = xl * math.sin(tw) + zl * math.cos(tw)
            ring.append(bm.verts.new((x0 + xr, y, z0 + zr)))
        rings.append(ring)
    nr = len(af)
    for a_, b_ in zip(rings, rings[1:]):
        for k in range(nr):
            k2 = (k + 1) % nr; bm.faces.new((a_[k], a_[k2], b_[k2], b_[k]))
    bm.faces.new(list(reversed(rings[-1]))); bm.faces.new(rings[0])
    wing = mesh_obj('Wing', bm, WING_M)
    sub = wing.modifiers.new('sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
    # control surfaces: a darker strip of flap/aileron panels along the trailing edge (shader band by chord fraction)
    # (kept in paint: panel lines at the hinge line are enough at this distance)
    # fuselage: white crown, grey belly, wing-root fairing
    fus_m = principled('Fuselage', (0.80, 0.80, 0.80), 0.32, 0.1)
    fus = lathe('Fuselage', [(0.0, -60.0), (FUS_R, -50.0), (FUS_R, 40.0), (0.0, 48.0)], fus_m, 96)
    fus.rotation_euler = (0, math.radians(90), 0); fus.location = (0.0, 0.0, FUS_Z)
    fus.visible_camera = False; fus.visible_shadow = False             # the camera sits inside it; it still shows in reflections
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1.0, location=(-5.0, -2.55, -0.15)); fair = bpy.context.object; fair.name = 'RootFairing'
    fair.scale = (11.0, 0.95, 0.85); fair.data.materials.append(principled('Fairing', (0.55, 0.56, 0.58), 0.4, 0.1))
    # ---- engines: nacelle (inlet lip bare metal, white cowl, grey core cowl + exhaust plug), pylon, fan + spiral spinner
    cowl_m = principled('Cowl', (0.82, 0.82, 0.80), 0.28, 0.05)
    try: bsdf(cowl_m).inputs['Coat Weight'].default_value = 0.4
    except KeyError: pass
    lip_m = principled('InletLip', (0.80, 0.80, 0.81), 0.26, 1.0)
    liner_m = principled('InletLiner', (0.30, 0.30, 0.31), 0.75, 0.0)    # light acoustic liner: dark blades read against it
    core_m = principled('CoreCowl', (0.30, 0.30, 0.31), 0.45, 0.6)
    plug_m = principled('Plug', (0.22, 0.18, 0.15), 0.5, 0.7)
    blade_m = principled('FanBlade', (0.42, 0.42, 0.44), 0.32, 0.8)   # titanium blades over a black core: spokes read when slow
    duct_m = principled('CoreDuct', (0.01, 0.01, 0.01), 0.8, 0.0)   # titanium blades read dark inside the inlet
    # spinner: black cone with a white spiral (painted swirl, as on real spinners)
    m, nt = node_mat('Spinner'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(b.outputs[0], out.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); P = sepxyz(nt, tc.outputs['Object']); e = Ex(nt, x=P[0], y=P[1], z=P[2])
    e('sp = fract((atan2(y, x) / 6.28318) + z*1.1)')
    wsp = e('wsp = smoothstep(0.14, 0.11, abs(sp - 0.5)) * smoothstep(0.03, 0.08, sqrt(x*x + y*y))')
    cs = nt.nodes.new('ShaderNodeMix'); cs.data_type = 'RGBA'; cs.inputs['A'].default_value = (0.80, 0.80, 0.80, 1); cs.inputs['B'].default_value = (0.015, 0.015, 0.017, 1)
    nt.links.new(wsp, cs.inputs['Factor']); nt.links.new(cs.outputs['Result'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.55
    spin_m = m
    R_FAN, R_HUB = 1.18, 0.42
    def nacelle(name, y):
        """returns (root Empty at the fan face centre, fan rotor Empty); nacelle axis along +x (forward)."""
        xin = wing_le_x(y) + 4.2; zc = wing_z(y) - 2.15
        root = link(bpy.data.objects.new(name, None)); root.location = (xin - 0.9, y, zc)
        # cowl (lathe about z, then rotate so z -> +x)
        prof = [(1.16, 0.95), (1.24, 0.99), (1.31, 0.93), (1.38, 0.75), (1.43, 0.3), (1.45, -0.4), (1.42, -2.0), (1.30, -3.4), (1.12, -4.1)]
        rot = Euler((0, math.radians(90), 0))
        def lat(nm, pr, mat, segs=96):
            o = lathe(name + nm, pr, mat, segs); o.parent = root; o.rotation_euler = rot; return o
        lat('_Cowl', prof, cowl_m)
        lat('_Lip', [(1.17, 0.70), (1.15, 0.86), (1.17, 0.96), (1.24, 0.995), (1.31, 0.94), (1.36, 0.82)], lip_m)
        lat('_Liner', [(1.185, 0.72), (1.19, 0.30), (1.19, -0.05), (1.18, -0.6)], liner_m)
        lat('_Core', [(1.12, -4.1), (1.05, -4.2), (0.92, -5.4), (0.75, -6.1)], core_m)
        lat('_Plug', [(0.66, -6.0), (0.62, -6.5), (0.40, -7.3), (0.0, -7.7)], plug_m, 48)
        lat('_Duct', [(1.12, -4.05), (0.93, -4.06)], duct_m)
        # pylon: tapered blade from the cowl top up and aft into the wing underside
        bmp = bmesh.new(); pts = [(-0.9, 1.30), (-4.8, 1.30), (-8.2, 2.30), (-3.4, 2.30)]
        vs = [bmp.verts.new((x_, -0.22 * s_, z_)) for s_ in (1, -1) for (x_, z_) in pts]
        bmp.faces.new(vs[:4]); bmp.faces.new(list(reversed(vs[4:])))
        for k in range(4): bmp.faces.new((vs[k], vs[(k + 1) % 4], vs[4 + (k + 1) % 4], vs[4 + k]))
        py_ = mesh_obj(name + '_Pylon', bmp, cowl_m, smooth=False); py_.parent = root
        bv = py_.modifiers.new('b', 'BEVEL'); bv.width = 0.12; bv.segments = 3
        # rotor: hub/spinner + 24 wide-chord swept blades; local +x = upstream
        rotor = link(bpy.data.objects.new(name + '_Rotor', None)); rotor.parent = root; rotor.rotation_mode = 'XYZ'
        sp = lat('_Spinner', [(R_HUB + 0.02, -0.25), (R_HUB, 0.0), (0.36, 0.25), (0.22, 0.52), (0.0, 0.70)], spin_m, 64)
        sp.parent = rotor; sp.rotation_euler = rot
        bmb = bmesh.new(); NB = 24; NR = 8
        for k in range(NB):
            base = 2 * math.pi * k / NB; rows = []
            for j in range(NR + 1):
                r = R_HUB + (R_FAN - R_HUB) * j / NR; tw = math.radians(58 - 30 * j / NR); ch = 0.42 + 0.12 * math.sin(math.pi * j / NR)
                sweep = 0.10 * (j / NR) ** 2
                row = []
                for s_ in (-0.5, 0.5):
                    a = base + s_ * ch * math.cos(tw) / r; xx = s_ * ch * math.sin(tw) - sweep
                    row.append(bmb.verts.new((xx, r * math.cos(a), r * math.sin(a))))
                rows.append(row)
            for r0, r1 in zip(rows, rows[1:]): bmb.faces.new((r0[0], r0[1], r1[1], r1[0]))
        bl = mesh_obj(name + '_Blades', bmb, blade_m); bl.parent = rotor
        so = bl.modifiers.new('t', 'SOLIDIFY'); so.thickness = 0.02
        lat('_FanHub', [(R_HUB + 0.03, 0.15), (R_HUB + 0.03, -0.30), (0.0, -0.30)], duct_m, 48)
        lat('_FanBack', [(1.17, -0.55), (0.0, -0.55)], duct_m, 48)      # black core behind the fan.location = (0, 0, 0)
        for o in (rotor,): o.cycles.motion_steps = 6
        sp.cycles.motion_steps = 6; bl.cycles.motion_steps = 6
        return root, rotor
    ENGS = [nacelle('Eng2', -11.9), nacelle('Eng1', -21.2)]   # inboard (2), outboard (1) on the right wing
    for _, r_ in ENGS: MB.append(r_)
    # ---- cloud deck: heterogeneous volume slab below (stratocumulus), drifting aft at the airspeed
    Z_BOT, Z_TOP = -2300.0, -1250.0
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * 90000, v.co.y * 90000, Z_BOT + (v.co.z + 0.5) * (Z_TOP - Z_BOT)))
    cloud = mesh_obj('CloudDeck', bm, smooth=False); cloud.location = (-20000, -30000, 0)
    m, nt = node_mat('Clouds'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); nt.links.new(tc.outputs['Object'], mp.inputs[0])
    CLOUD_MAP = mp
    P = sepxyz(nt, mp.outputs[0])
    big = noise(nt, mp.outputs[0], 1 / 5200.0, 3, 0.5); mid = noise(nt, mp.outputs[0], 1 / 1100.0, 5, 0.55, dist=0.25); fine = noise(nt, mp.outputs[0], 1 / 180.0, 3, 0.5)
    e = Ex(nt, z=P[2], B=big.outputs['Fac'], Mi=mid.outputs['Fac'], F=fine.outputs['Fac'])
    e(f'h = clamp((z - {Z_BOT}) / {Z_TOP - Z_BOT})')
    e('cov = B*0.75 + Mi*0.45 + (F - 0.5)*0.10 - 0.30')                 # where the deck is thick
    e('shape = cov - (h ** 1.4) * 0.62 - 0.03')                         # puffy tops: thinner with height
    den = e('den = clamp(shape * 9.0) * smoothstep(0.0, 0.10, h) * 0.045')
    pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (1, 1, 1, 1); pv.inputs['Anisotropy'].default_value = 0.55
    nt.links.new(den, pv.inputs['Density']); nt.links.new(pv.outputs[0], out.inputs['Volume']); cloud.data.materials.append(m)
    # far floor: the deck seen at grazing angles saturates to an opaque sheet; a diffuse plane stands in beyond the volume
    bpy.ops.mesh.primitive_plane_add(size=400000, location=(0, 0, Z_BOT + 500)); fl_ = bpy.context.object; fl_.name = 'DeckFloor'
    fl_.data.materials.append(principled('DeckFloor', (0.80, 0.80, 0.82), 0.9))
    fl_.visible_shadow = False
    sc.cycles.volume_bounces = 2
    # ---- cabin window: inner plastic bezel (rounded opening) + reveal, two acrylic panes; camera inside
    WIN_C = Vector((1.4, -FUS_R + 0.08, FUS_Z + 0.35)); WIN_N = Vector((0, -1, 0))
    def rrect(w_, h_, r_, n=10):
        pts = []
        for cx, cy, a0 in ((w_ / 2 - r_, h_ / 2 - r_, 0), (-w_ / 2 + r_, h_ / 2 - r_, 90), (-w_ / 2 + r_, -h_ / 2 + r_, 180), (w_ / 2 - r_, -h_ / 2 + r_, 270)):
            for i in range(n + 1):
                a = math.radians(a0 + 90 * i / n); pts.append((cx + r_ * math.cos(a), cy + r_ * math.sin(a)))
        return pts
    bez_m = principled('Bezel', (0.62, 0.62, 0.60), 0.45, 0.0)                    # off-white moulded plastic
    gap_m = principled('BezelGap', (0.02, 0.02, 0.02), 0.6, 0.0)
    def window_tunnel(name, pts_in, pts_out, depth, mat):
        bm = bmesh.new(); a_ = [bm.verts.new((x_, 0.0, y_)) for x_, y_ in pts_in]; b_ = [bm.verts.new((x_ * 1.0, -depth, y_)) for x_, y_ in pts_out]
        n_ = len(a_)
        for k in range(n_): bm.faces.new((a_[k], a_[(k + 1) % n_], b_[(k + 1) % n_], b_[k]))
        return mesh_obj(name, bm, mat)
    inner = rrect(0.36, 0.50, 0.14, 12); outer = rrect(0.25, 0.36, 0.095, 12)     # splayed bezel, shallow reveal
    wt = window_tunnel('Reveal', inner, outer, 0.07, bez_m); wt.location = WIN_C + Vector((0, 0.07, 0))
    # bezel panel: big plate with the inner opening (cabin wall), slightly curved
    bm = bmesh.new(); big_ = rrect(1.6, 1.4, 0.2, 4)
    vo_ = [bm.verts.new((x_, 0, y_)) for x_, y_ in big_]; vi_ = [bm.verts.new((x_, 0, y_)) for x_, y_ in inner]
    # bridge outer and inner loops by nearest index mapping
    no_, ni_ = len(vo_), len(vi_)
    for k in range(ni_):
        k2 = (k + 1) % ni_; j = int(k * no_ / ni_); j2 = int(k2 * no_ / ni_) % no_
        if j != j2: bm.faces.new((vi_[k], vi_[k2], vo_[j2], vo_[j]))
        else: bm.faces.new((vi_[k], vi_[k2], vo_[j]))
    wall = mesh_obj('CabinWall', bm, bez_m); wall.location = WIN_C + Vector((0, 0.07, 0))
    # thin acrylic pane: no refraction offset, Fresnel reflection with faint smudges and hairline scratches
    pane_m, nt = node_mat('Pane'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); gl_ = nt.nodes.new('ShaderNodeBsdfGlossy')
    geo = nt.nodes.new('ShaderNodeNewGeometry'); dt = nt.nodes.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'
    nt.links.new(geo.outputs['Incoming'], dt.inputs[0]); nt.links.new(geo.outputs['Normal'], dt.inputs[1])
    tc = nt.nodes.new('ShaderNodeTexCoord'); sm = noise(nt, tc.outputs['Object'], 9.0, 5, 0.6)
    sv = nt.nodes.new('ShaderNodeVectorMath'); sv.operation = 'MULTIPLY'; sv.inputs[1].default_value = (300, 3, 3); nt.links.new(tc.outputs['Object'], sv.inputs[0])
    scr = noise(nt, sv.outputs[0], 1.0, 2, 0.5)
    e = Ex(nt, s=sm.outputs['Fac'], c=scr.outputs['Fac'], cs=dt.outputs['Value'])
    e('f = 0.04 + 0.96 * (1 - min(abs(cs), 1)) ** 5')                  # Schlick, two-sided (no TIR on a thin sheet)
    nt.links.new(e('0.03 + clamp((s - 0.55)*0.6)'), gl_.inputs['Roughness'])
    mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(e('clamp(f*1.3 + clamp((s - 0.6)*0.15) + smoothstep(0.78, 0.8, c)*0.08)'), mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(gl_.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    for k, d_ in enumerate((0.03, 0.09)):
        bm = bmesh.new(); vs = [bm.verts.new((x_, 0, y_)) for x_, y_ in rrect(0.26, 0.37, 0.095, 10)]; bm.faces.new(vs)
        pn = mesh_obj(f'Pane{k}', bm, pane_m); pn.location = WIN_C + Vector((0, 0.07 - d_ * 0.6, 0)); pn.visible_shadow = False
    # interior: dim warm cabin light falling on the bezel from behind the camera
    if '--nowin' in argv:
        for o in bpy.data.objects:
            if o.name in ('Reveal', 'CabinWall', 'Pane0', 'Pane1'): o.hide_render = True
    # thin dark gap + edge of the outer (structural) pane frame, just inside the reveal
    gp = window_tunnel('PaneGap', rrect(0.262, 0.372, 0.10, 12), rrect(0.24, 0.35, 0.09, 12), 0.02, gap_m); gp.location = WIN_C + Vector((0, 0.0, 0))
    cab = area('CabinFill', WIN_C + Vector((0.5, 0.9, 0.4)), WIN_C, 1.2, arg('--cab', default=14.0), (0.92, 0.95, 1.0))
    # the low sun must not paint the cabin bezel orange: light-link it away from the plastic
    try:
        rc = bpy.data.collections.new('SunReceivers')
        for o in bpy.data.objects:
            if o.name in ('Reveal', 'CabinWall', 'PaneGap'): rc.objects.link(o)
        sun_o = next(o for o in bpy.data.objects if o.type == 'LIGHT' and o.data.type == 'SUN')
        sun_o.light_linking.receiver_collection = rc
        for co in rc.collection_objects: co.light_linking.link_state = 'EXCLUDE'
    except Exception as ex: print('light linking failed', ex)
    SPOOL = 1.8
    ENG_AT = 5.0                                              # inboard engine (2) shut down: fan spools down to a windmill
    def n1_rps(k, T):
        base = 52.0 + 0.6 * k                                 # ~3100 rpm at cruise
        if k != 0 or T < ENG_AT: return base
        return 1.0 + (base - 1.0) * math.exp(-(T - ENG_AT) / 0.6)
    def fan_angle(k, T):
        base = 52.0 + 0.6 * k
        if k != 0 or T < ENG_AT: return 2 * math.pi * base * T + k
        s_ = clamp((T - ENG_AT) / SPOOL)                          # speed = base (1 - s)^3: blur -> slow turn -> stopped at 6.8 s
        return 2 * math.pi * (base * ENG_AT + base * SPOOL * (1 - (1 - s_) ** 4) / 4) + k
    def state(T):
        for k, (root, rotor) in enumerate(ENGS): rotor.rotation_euler = (fan_angle(k, T), 0, 0)
        CLOUD_MAP.inputs['Location'].default_value = (V_AIR * T, 0, 0)     # deck drifts aft
        # camera: eye behind the window, looking aft and out at the wing; a slow breathing drift
        aim = Vector((-11.5, -21.0, -2.2)) + Vector((0.12 * T, 0, 0))
        d_ = (aim - WIN_C).normalized()
        eye = WIN_C - d_ * arg('--eyed', default=0.42) + Vector((0.006 * math.sin(T * 0.7), 0.0, 0.004 * math.sin(T * 1.1)))
        set_cam(eye, aim, arg('--lens', default=40.0), dof=17.0, fstop=2.8)
    STATE['fn'] = state
    sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5
    sc.view_settings.exposure = arg('--ev', default=0.0)

# ================================================================== BOAT: racing eight from above
if SHOT == 'BOAT':
    import numpy as np
    SHELL_L, SPM = 17.6, 36.0
    PER = 60.0 / SPM                                         # stroke period 1.667 s
    V0, DV = 5.2, 0.42                                       # mean speed m/s, surge amplitude
    STOP = {4: 193.5, 5: 194.5}                              # seat 4 (port, top of frame) easies, then its starboard partner 5
    SEATS = list(range(1, 9))                                # 1 = bow ... 8 = stroke
    SIDE = {s: (1 if s % 2 == 0 else -1) for s in SEATS}     # +1 port (+y), -1 starboard; stroke (8) rows port
    def seat_x(s): return 5.35 - 1.32 * (s - 1)              # boat frame: x toward the bow, x = 0 mid-shell; seat = rower's pin station
    COX_X = seat_x(8) - 1.55
    PIN_Y, L_IN, L_OUT = 0.84, 1.16, 2.60
    # morning sky: Poly Haven 'kloofendal_28d_misty_puresky' (soft cloud reflections in the water) + a low sun lamp
    w_ = bpy.data.worlds.new('Morning'); sc.world = w_; w_.use_nodes = True; wn = w_.node_tree
    for n_ in list(wn.nodes): wn.nodes.remove(n_)
    env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = img(os.path.join(asset('kloofendal_28d_misty_puresky'), 'kloofendal_28d_misty_puresky.hdr'))
    bgw = wn.nodes.new('ShaderNodeBackground'); bgw.inputs[1].default_value = 0.9; ow = wn.nodes.new('ShaderNodeOutputWorld')
    wn.links.new(env.outputs[0], bgw.inputs[0]); wn.links.new(bgw.outputs[0], ow.inputs[0])
    SEL, SAZ = arg('--sel', default=68.0), arg('--saz', default=215.0)     # high morning sun: its glitter path lies in the frame
    SUN_D = Vector((math.sin(math.radians(SAZ)) * math.cos(math.radians(SEL)), math.cos(math.radians(SAZ)) * math.cos(math.radians(SEL)), math.sin(math.radians(SEL))))
    sun_o = sun('Sun', SUN_D, 4.0, (1.0, 0.90, 0.76), 2.5)
    def phase(T): return ((T - 190.5) / PER) % 1.0          # catch at phase 0
    def stroke_n(T): return math.floor((T - 190.5) / PER)
    def boat_x(T):
        u = (T - 190.5) / PER; return V0 * (T - 191.0) - DV * PER / (2 * math.pi) * math.cos(2 * math.pi * u - 0.6)
    # ---- stroke kinematics (sweep angle phi from the perpendicular, + toward the bow; blade height; feather; seat; lean)
    D_END = 0.37                                            # drive = phase 0 .. 0.37 (0.62 s), recovery the rest
    PHI_C, PHI_F = math.radians(52), math.radians(-36)
    def stroke_pose(ph):
        if ph < D_END:
            u = ph / D_END; phi = PHI_C + (PHI_F - PHI_C) * (0.5 - 0.5 * math.cos(math.pi * u))
            seat = ss(u / 0.7); lean = lerp(22, -16, ss((u - 0.25) / 0.65))
        else:
            u = (ph - D_END) / (1 - D_END); phi = PHI_F + (PHI_C - PHI_F) * ss((u - 0.05) / 0.95)
            seat = 1.0 - ss((u - 0.25) / 0.75); lean = lerp(-16, 22, ss(u / 0.35))
        # blade: buried in the drive, out at the finish, skimming on the recovery, dropped in just before the catch
        if ph < D_END - 0.02: z = -0.16
        elif ph < D_END + 0.04: z = lerp(-0.16, 0.10, ss((ph - D_END + 0.02) / 0.06))
        elif ph < 0.955: z = 0.10 + 0.03 * math.sin(math.pi * (ph - D_END) / (0.955 - D_END))
        else: z = lerp(0.10, -0.16, ss((ph - 0.955) / 0.045))
        sq = 1.0 if ph < D_END + 0.01 else (1.0 - ss((ph - D_END - 0.01) / 0.05)) if ph < 0.6 else ss((ph - 0.86) / 0.08)
        return phi, z, sq, seat, lean
    def rower_pose(s, T):
        ph = phase(T); phi, z, sq, seat, lean = stroke_pose(ph)
        if s in STOP and T > STOP[s] - 0.5:
            # easy: after the finish nearest the stop the blade comes out and is held feathered off the water, oar square to the boat
            t_ex = STOP[s]; w = ss((T - t_ex) / 0.7)
            if T >= t_ex:
                phi_h, z_h = math.radians(-8), 0.16
                phi = lerp(phi, phi_h, w); z = lerp(z, z_h, ss((T - t_ex) / 0.25)); sq = sq * (1 - ss((T - t_ex) / 0.2)); seat = lerp(seat, 0.95, w); lean = lerp(lean, -4, w)
        return phi, z, sq, seat, lean
    # ---- materials
    hull_m = principled('Hull', (0.86, 0.86, 0.84), 0.22, 0.0, **{'Coat Weight': 0.6})
    deck_m = principled('Deck', (0.12, 0.13, 0.14), 0.5, 0.0)
    canvas_m = principled('Canvas', (0.80, 0.78, 0.72), 0.6, 0.0)
    rig_m = principled('Rigger', (0.70, 0.71, 0.72), 0.3, 1.0)
    shaft_m = principled('Shaft', (0.05, 0.05, 0.06), 0.35, 0.0)
    blade_m = principled('Blade', (0.035, 0.08, 0.20), 0.4, 0.0)
    tip_m = principled('BladeTip', (0.85, 0.85, 0.82), 0.35, 0.0)
    grip_m = principled('Grip', (0.08, 0.08, 0.08), 0.8, 0.0)
    suit_m = principled('Unisuit', (0.035, 0.045, 0.075), 0.55, 0.0, **{'Sheen Weight': 0.3})   # muted navy club kit
    skin_m = principled('Skin', (0.42, 0.25, 0.17), 0.5, 0.0, **{'Subsurface Weight': 0.2, 'Subsurface Radius': (0.01, 0.004, 0.002)})
    cap_m = principled('Cap', (0.42, 0.44, 0.47), 0.65, 0.0)
    sleeve_m = principled('Sleeve', (0.10, 0.11, 0.14), 0.7, 0.0, **{'Sheen Weight': 0.4})
    hair_m = principled('Hair', (0.06, 0.04, 0.03), 0.6, 0.0)
    seat_m = principled('SeatPart', (0.2, 0.2, 0.2), 0.4, 0.5)
    # ---- hull: lofted spindle, deck at +0.12 m, cockpit opening between the bow and stern canvases
    boat = link(bpy.data.objects.new('Boat', None))
    def half_beam(x):
        u = clamp((x + SHELL_L / 2) / SHELL_L); return 0.29 * (1 - abs(2 * u - 1) ** 2.3) ** 0.8
    bm = bmesh.new(); NX, NA = 140, 18; rings = []
    for i in range(NX + 1):
        x = -SHELL_L / 2 + SHELL_L * i / NX; hb = max(half_beam(x), 0.004); ring = []
        for j in range(NA + 1):
            a = math.pi * j / NA                            # 0 = starboard gunwale, pi = port gunwale, through the keel
            ring.append(bm.verts.new((x, -hb * math.cos(a), 0.12 - 0.30 * math.sin(a) * (hb / 0.29) ** 0.5)))
        rings.append(ring)
    for a_, b_ in zip(rings, rings[1:]):
        for j in range(NA): bm.faces.new((a_[j], b_[j], b_[j + 1], a_[j + 1]))
    hull = mesh_obj('Hull', bm, hull_m); hull.parent = boat
    # deck: flat between the gunwales, slightly crowned; dark cockpit strip in the middle (seats, tracks)
    bm = bmesh.new(); rows = []
    for i in range(NX + 1):
        x = -SHELL_L / 2 + SHELL_L * i / NX; hb = max(half_beam(x), 0.004)
        rows.append([bm.verts.new((x, hb * k_, 0.12 + 0.02 * (1 - k_ * k_))) for k_ in (-1.0, -0.5, 0.0, 0.5, 1.0)])
    for a_, b_ in zip(rows, rows[1:]):
        for j in range(4): bm.faces.new((a_[j], b_[j], b_[j + 1], a_[j + 1]))
    deck = mesh_obj('Deck', bm, canvas_m); deck.parent = boat
    ck = box_obj('Cockpit', (seat_x(1) - COX_X + 1.4, 0.44, 0.02), deck_m, bevel=0.02); ck.parent = boat; ck.location = ((seat_x(1) + COX_X) / 2 + 0.2, 0, 0.135)
    for s in SEATS:                                          # foot stretchers (shoes) and slides
        for yy in (-0.10, 0.10):
            o = box_obj(f'Track{s}{yy}', (0.75, 0.025, 0.02), seat_m); o.parent = boat; o.location = (seat_x(s) + 0.05, yy, 0.15)
    # riggers: two stays from the gunwale to the pin
    PINS = {}
    for s in SEATS:
        sy = SIDE[s]; pin = Vector((seat_x(s), sy * PIN_Y, 0.30)); PINS[s] = pin
        for dx in (-0.36, 0.30):
            a = Vector((seat_x(s) + dx, sy * half_beam(seat_x(s) + dx) * 0.98, 0.14))
            bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.016, radius2=0.016, depth=1.0)
            o = mesh_obj(f'Stay{s}{dx}', bm, rig_m); o.parent = boat
            o.location = (a + pin) / 2; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (pin - a).to_track_quat('Z', 'Y'); o.scale = (1, 1, (pin - a).length)
        o = lathe(f'Pin{s}', [(0.03, 0.0), (0.03, 0.06), (0.0, 0.06)], rig_m, 16); o.parent = boat; o.location = pin
    # ---- limb helper: unit cylinder/ellipsoid placed between two points every frame
    def unit_cyl(name, mat, r=1.0, segs=12):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r, depth=1.0)
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, 0.5)); o = mesh_obj(name, bm, mat); o.rotation_mode = 'QUATERNION'; o.parent = boat; return o
    def unit_ball(name, mat, segs=16):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=segs // 2, radius=1.0)
        o = mesh_obj(name, bm, mat); o.rotation_mode = 'QUATERNION'; o.parent = boat; return o
    def place(o, a, b, r):
        d = b - a; o.location = a; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.scale = (r, r, max(d.length, 1e-4))
    # oar: shaft + grip + blade (in the oar's own frame: x along the shaft from the pin outboard; blade at the end)
    OARS = {}
    for s in SEATS:
        root = link(bpy.data.objects.new(f'Oar{s}', None)); root.parent = boat; root.rotation_mode = 'QUATERNION'
        sh = lathe(f'Shaft{s}', [(0.0, -L_IN), (0.026, -L_IN), (0.026, -L_IN + 0.35), (0.028, -L_IN + 0.36), (0.030, 0.0), (0.026, L_OUT - 0.55), (0.0, L_OUT - 0.5)], shaft_m, 12)
        sh.parent = root; sh.rotation_euler = (0, math.radians(90), 0)
        gr = lathe(f'Grip{s}', [(0.0, -L_IN - 0.005), (0.024, -L_IN - 0.005), (0.024, -L_IN + 0.33), (0.0, -L_IN + 0.33)], grip_m, 12); gr.parent = root; gr.rotation_euler = (0, math.radians(90), 0)
        cl = lathe(f'Collar{s}', [(0.0, -0.07), (0.035, -0.07), (0.035, 0.05), (0.0, 0.05)], rig_m, 12); cl.parent = root; cl.rotation_euler = (0, math.radians(90), 0)
        bl = link(bpy.data.objects.new(f'BladeR{s}', None)); bl.parent = root; bl.location = (L_OUT - 0.52, 0, 0); bl.rotation_mode = 'XYZ'
        bm = bmesh.new(); pts = [(0.0, -0.03), (0.08, -0.10), (0.50, -0.125), (0.53, -0.06), (0.52, 0.10), (0.30, 0.11), (0.05, 0.04)]
        vs = [bm.verts.new((x_, y_, 0)) for x_, y_ in pts]; bm.faces.new(vs)
        bo = mesh_obj(f'Blade{s}', bm, blade_m, smooth=False); bo.parent = bl
        so = bo.modifiers.new('t', 'SOLIDIFY'); so.thickness = 0.008
        tp = box_obj(f'Tip{s}', (0.06, 0.22, 0.009), tip_m, loc=(0.495, -0.01, 0)); tp.parent = bl
        OARS[s] = (root, bl)
    # rowers
    BODY = {}
    for s in SEATS:
        B = {'torso': unit_ball(f'Torso{s}', suit_m), 'head': unit_ball(f'Head{s}', cap_m), 'hair': unit_ball(f'Nape{s}', hair_m), 'brim': unit_ball(f'Brim{s}', cap_m), 'shoulders': unit_ball(f'Shoulders{s}', suit_m),
             'pelvis': unit_ball(f'Pelvis{s}', suit_m)}
        for k_ in ('uarmL', 'uarmR', 'farmL', 'farmR'): B[k_] = unit_cyl(f'{k_}{s}', sleeve_m, 1.0, 16)
        for k_ in ('thighL', 'thighR'): B[k_] = unit_cyl(f'{k_}{s}', suit_m, 1.0, 10)
        for k_ in ('shinL', 'shinR'): B[k_] = unit_cyl(f'{k_}{s}', skin_m, 1.0, 10)
        B['seat'] = box_obj(f'Seat{s}', (0.26, 0.22, 0.04), seat_m, bevel=0.01); B['seat'].parent = boat
        for yy in (-0.1, 0.1):
            sh_ = box_obj(f'Shoe{s}{yy}', (0.27, 0.10, 0.09), seat_m, bevel=0.02); sh_.parent = boat; sh_.location = (seat_x(s) - 0.16, yy * 1.1, 0.20); sh_.rotation_euler = (0, math.radians(-35), 0)
        BODY[s] = B
    cox = {'torso': unit_ball('CoxT', principled('CoxJacket', (0.55, 0.08, 0.06), 0.6)), 'head': unit_ball('CoxH', cap_m)}
    def ik(a, b, l1, l2, bend):
        d = b - a; L = min(d.length, l1 + l2 - 1e-4); dn = d.normalized()
        x = (L * L + l1 * l1 - l2 * l2) / (2 * L); h = math.sqrt(max(l1 * l1 - x * x, 0.0))
        bend = (bend - dn * bend.dot(dn)).normalized(); return a + dn * x + bend * h
    def set_rower(s, T):
        B = BODY[s]; phi, z, sq, seat, lean = rower_pose(s, T); sy = SIDE[s]; pin = PINS[s]
        # oar: rotate about z (sweep) from the outboard direction, then tilt so the blade reaches height z
        out_dir = Vector((math.sin(phi), sy * math.cos(phi), 0.0))
        tilt = math.asin(clamp((z - pin.z) / L_OUT, -0.9, 0.9))
        d3 = Vector((out_dir.x * math.cos(tilt), out_dir.y * math.cos(tilt), math.sin(tilt)))
        root, bl = OARS[s]; root.location = pin; root.rotation_quaternion = d3.to_track_quat('X', 'Z')
        bl.rotation_euler = (math.radians(90) * sq * sy + (1 - sq) * math.radians(-6) * sy, 0, 0)
        handle = pin - d3 * (L_IN - 0.06); inner = pin - d3 * (L_IN - 0.32)
        # body: rower faces the stern (-x); seat slides from catch (toward stern) to finish (toward bow)
        xs = seat_x(s) + 0.55 + lerp(-0.32, 0.33, seat)      # seat centre
        hip = Vector((xs, 0.0, 0.31)); B['seat'].location = (xs, 0, 0.27)
        lr = math.radians(lean)                              # + = leaning toward the stern (catch)
        tw = math.radians(14) * sy                           # shoulders turn toward the rigger (sweep rowing)
        spine = Vector((-math.sin(lr), 0, math.cos(lr)))
        neck = hip + spine * 0.56
        sh_axis = Vector((math.sin(tw) * 0.3, math.cos(tw), 0)).normalized()
        shL = neck - spine * 0.07 + sh_axis * 0.22; shR = neck - spine * 0.07 - sh_axis * 0.22
        t = B['torso']; t.location = hip + spine * 0.30; t.rotation_quaternion = spine.to_track_quat('Z', 'Y') @ Quaternion((0, 0, 1), tw)
        t.scale = (0.14, 0.21, 0.31)
        B['pelvis'].location = hip + Vector((0, 0, 0.03)); B['pelvis'].scale = (0.16, 0.18, 0.10)
        hd = neck + spine * 0.15 + Vector((-0.02, 0, 0)); B['head'].location = hd; B['head'].scale = (0.105, 0.09, 0.11)
        B['hair'].location = hd + Vector((0.035, 0, -0.02)); B['hair'].scale = (0.07, 0.07, 0.06)
        B['brim'].location = hd + Vector((-0.085, 0, -0.02)); B['brim'].scale = (0.07, 0.075, 0.012)   # cap peak toward the stern (faces aft)
        sh_c = neck - spine * 0.07; B['shoulders'].location = sh_c; B['shoulders'].scale = (0.11, 0.26, 0.085)
        B['shoulders'].rotation_quaternion = spine.to_track_quat('Z', 'Y') @ Quaternion((0, 0, 1), tw)
        # hands on the handle: outside hand at the end, inside hand 0.25 m nearer the pin; elbows bend outward/down
        hO, hI = handle, inner
        if sy > 0: hL, hR = hI, hO
        else: hL, hR = hO, hI
        for side_, sh_, hand_ in (('L', shL, hL), ('R', shR, hR)):
            el = ik(sh_, hand_, 0.31, 0.30, Vector((0.3, (0.6 if side_ == 'L' else -0.6), -1.0)))
            place(B['uarm' + side_], sh_, el, 0.055); place(B['farm' + side_], el, hand_, 0.044)
        # legs: hips to the foot stretcher (feet toward the stern); knees rise as the seat comes up the slide
        feet = Vector((seat_x(s) - 0.12, 0.0, 0.18))
        for side_, yy in (('L', 0.10), ('R', -0.10)):
            hp = hip + Vector((0.0, yy, -0.04)); ft = feet + Vector((0, yy * 1.1, 0))
            kn = ik(hp, ft, 0.45, 0.44, Vector((0, yy * 0.4, 1.0)))
            place(B['thigh' + side_], hp, kn, 0.075); place(B['shin' + side_], kn, ft, 0.055)
        return handle, d3
    def blade_world(s, T):
        phi, z, sq, seat, lean = rower_pose(s, T); sy = SIDE[s]; pin = PINS[s]
        out_dir = Vector((math.sin(phi), sy * math.cos(phi), 0.0)); r = L_OUT - 0.25
        return Vector((boat_x(T) + pin.x + out_dir.x * r, pin.y + out_dir.y * r)), z
    # ---- water: height field around the camera, evaluated per frame (wakes, blade wash, puddles), + shader ripples
    WX, WY, DXG = 34.0, 20.0, 0.045
    nx_, ny_ = int(WX / DXG) + 1, int(WY / DXG) + 1
    gx = np.linspace(-WX / 2, WX / 2, nx_); gy = np.linspace(-WY / 2, WY / 2, ny_)
    GX, GY = np.meshgrid(gx, gy)                             # (ny, nx)
    me = bpy.data.meshes.new('Water'); verts = np.zeros((ny_ * nx_, 3), np.float32); verts[:, 0] = GX.ravel(); verts[:, 1] = GY.ravel()
    ii = np.arange(ny_ * nx_).reshape(ny_, nx_); q = np.stack([ii[:-1, :-1], ii[:-1, 1:], ii[1:, 1:], ii[1:, :-1]], -1).reshape(-1, 4)
    me.vertices.add(len(verts)); me.vertices.foreach_set('co', verts.ravel())
    me.loops.add(q.size); me.loops.foreach_set('vertex_index', q.ravel().astype(np.int32))
    me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, q.size, 4, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(q), 4, np.int32))
    me.update(); me.polygons.foreach_set('use_smooth', np.ones(len(q), bool))
    fxa = me.attributes.new('fx', 'FLOAT_COLOR', 'POINT')
    water = link(bpy.data.objects.new('Water', me))
    m, nt = node_mat('Water'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(b.outputs[0], out.inputs['Surface'])
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'fx'; FXS = sepxyz(nt, at.outputs['Color'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); mpw = nt.nodes.new('ShaderNodeMapping'); nt.links.new(tc.outputs['Object'], mpw.inputs[0]); WATER_MAP = mpw
    aniso = nt.nodes.new('ShaderNodeVectorMath'); aniso.operation = 'MULTIPLY'; aniso.inputs[1].default_value = (1.0, 2.6, 1.0); nt.links.new(mpw.outputs[0], aniso.inputs[0])
    r1 = noise(nt, aniso.outputs[0], 1.3, 5, 0.6, w=0.0); r2 = noise(nt, aniso.outputs[0], 5.0, 3, 0.55, w=0.0); r3 = noise(nt, aniso.outputs[0], 16.0, 2, 0.5, w=0.0); WATER_W = (r1, r2, r3)
    fo = noise(nt, mpw.outputs[0], 40.0, 3, 0.6); fo2 = noise(nt, mpw.outputs[0], 9.0, 2, 0.5); bg_ = noise(nt, mpw.outputs[0], 0.045, 3, 0.5)
    e = Ex(nt, foam=FXS[0], calm=FXS[1], a=r1.outputs['Fac'], c=r2.outputs['Fac'], cc=r3.outputs['Fac'], f=fo.outputs['Fac'], g=fo2.outputs['Fac'], bigp=bg_.outputs['Fac'])
    e('rip = (a*0.8 + c*0.35 + cc*0.10) * (1 - calm*0.9) * (0.25 + 1.1*clamp((bigp - 0.35)*2.2))')   # cat's-paw patches; puddles/wake stay glassy
    e('fm = clamp((foam*1.4 - (1 - f)*0.9 - (1 - g)*0.35) * 2.5)')
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 1.0; bp.inputs['Distance'].default_value = 0.12
    nt.links.new(e('rip'), bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    wc = nt.nodes.new('ShaderNodeMix'); wc.data_type = 'RGBA'; wc.inputs['A'].default_value = (0.020, 0.032, 0.028, 1); wc.inputs['B'].default_value = (0.70, 0.73, 0.73, 1)
    nt.links.new(e('fm'), wc.inputs['Factor']); nt.links.new(wc.outputs['Result'], b.inputs['Base Color'])
    nt.links.new(e('mix(0.03, 0.55, fm)'), b.inputs['Roughness']); b.inputs['IOR'].default_value = 1.33
    water.data.materials.append(m)
    BOW_X, STERN_X = SHELL_L / 2, -SHELL_L / 2
    def events(T):
        """catch and extraction events of every blade up to time T (world xy, time)."""
        ev = []
        n_now = stroke_n(T)
        for s in SEATS:
            for n in range(n_now - 6, n_now + 1):
                tc_ = 190.5 + n * PER; te_ = tc_ + D_END * PER
                if s in STOP and te_ > STOP[s] + 0.05: continue
                for kind, tt in (('catch', tc_), ('exit', te_)):
                    if tt <= T and T - tt < 9.0:
                        p, _ = blade_world(s, tt + (0.02 if kind == 'catch' else -0.02)); ev.append((kind, p.x, p.y, T - tt))
        return ev
    def water_state(T):
        bx = boat_x(T); cx = CAM_X(T)
        X = GX + cx; Y = GY
        H = np.zeros_like(X); FOAM = np.zeros_like(X); CALM = np.zeros_like(X)
        # V wakes from bow and stern (Kelvin half-angle 19.5 deg), decaying with distance behind the source
        ta = math.tan(math.radians(19.5))
        for x0, A in ((bx + BOW_X - 0.4, 0.016), (bx + STERN_X + 0.6, 0.010)):
            xi = x0 - X; ok = xi > 0
            d = np.abs(Y) - xi * ta - 0.25
            env = np.where(ok, A / np.sqrt(1 + xi / 2.0), 0.0)
            H += env * np.exp(-(d / 0.55) ** 2) * np.cos(2 * np.pi * d / 0.42)
            FOAM += np.where(ok, 0.25 * np.exp(-(d / 0.10) ** 2) * np.exp(-xi / 1.5), 0.0)
        # hull: water piles slightly at the bow, flat calm stripe behind the stern
        xi = (bx + STERN_X) - X; behind = xi > 0
        CALM += np.where(behind, np.exp(-(Y / 0.45) ** 2) * np.exp(-xi / 18.0), 0.0)
        FOAM += np.where(behind, 0.25 * np.exp(-(Y / 0.18) ** 2) * np.exp(-xi / 2.0), 0.0)
        for kind, px, py, age in events(T):
            r = np.sqrt((X - px) ** 2 + (Y - py) ** 2)
            if kind == 'exit':
                # puddle: a swirling dimple with a raised rim, slowly spreading and fading; foam at first
                R = 0.28 + 0.045 * age; A = 0.020 * math.exp(-age / 4.5)
                H += -A * np.exp(-(r / R) ** 2) + 0.45 * A * np.exp(-((r - 1.35 * R) / (0.35 * R)) ** 2)
                FOAM += 0.45 * math.exp(-age / 0.6) * np.exp(-(r / (0.6 * R)) ** 2) + 0.12 * math.exp(-age / 3.0) * np.exp(-((r - 1.0 * R) / (0.25 * R)) ** 2)
                CALM += math.exp(-age / 7.0) * np.exp(-(r / (1.5 * R)) ** 2)
                rr = 0.35 + 0.30 * age; H += 0.0035 * math.exp(-age / 2.0) * np.exp(-((r - rr) / 0.10) ** 2) * np.cos((r - rr) * 18)
            else:
                rr = 0.15 + 0.32 * age; H += 0.003 * math.exp(-age / 1.6) * np.exp(-((r - rr) / 0.08) ** 2) * np.cos((r - rr) * 22)
                FOAM += 0.35 * math.exp(-age / 0.4) * np.exp(-(r / 0.22) ** 2)
        # blades working in the water: churn and a trough behind the blade
        for s in SEATS:
            p, z = blade_world(s, T)
            if z < -0.05:
                r = np.sqrt((X - p.x) ** 2 + (Y - p.y) ** 2); H += -0.022 * np.exp(-(r / 0.30) ** 2); FOAM += 0.45 * np.exp(-(r / 0.22) ** 2)
        co = np.empty((ny_ * nx_, 3), np.float32); co[:, 0] = X.ravel(); co[:, 1] = Y.ravel(); co[:, 2] = H.ravel()
        me.vertices.foreach_set('co', co.ravel())
        fx = np.ones((ny_ * nx_, 4), np.float32); fx[:, 0] = np.clip(FOAM, 0, 1.5).ravel(); fx[:, 1] = np.clip(CALM, 0, 1).ravel(); fx[:, 2] = 0
        fxa.data.foreach_set('color', fx.ravel()); me.update()
        WATER_MAP.inputs['Location'].default_value = (0.0, 0.0, 0.0)
        for n_ in WATER_W: n_.inputs['W'].default_value = T * 0.15
    def CAM_X(T): return boat_x(T) + 0.4 - 0.35 * math.sin(2 * math.pi * phase(T) - 0.6)   # camera smooths the surge a little
    def state(T):
        boat.location = (boat_x(T), 0, 0)
        for s in SEATS: set_rower(s, T)
        cox['torso'].location = (COX_X, 0, 0.36); cox['torso'].scale = (0.13, 0.19, 0.26)
        cox['head'].location = (COX_X + 0.02, 0, 0.66); cox['head'].scale = (0.10, 0.09, 0.11)
        water_state(T)
        cam.location = (CAM_X(T), -3.6, 24.5); cam.rotation_mode = 'XYZ'; cam.rotation_euler = (math.radians(8.0), 0, 0)
        cam.data.lens = 50.0; cam.data.dof.use_dof = False
    STATE['fn'] = state
    sc.view_settings.exposure = arg('--ev', default=0.0)

# ================================================================== WARE
# ================================================================== WARE (default; --ware-model built = old store): the user's NK-33 store GLB
WARE_MODEL = arg('--ware-model', default='user', cast=str)      # 'user' (default, approved 04/12) or 'built' (the old procedural store)
if SHOT == 'WARE' and WARE_MODEL == 'user':
    """out/glb/engine-warehouse.glb (scripts/crafts/engine-warehouse.mjs; WAREHOUSE-FACTS.md): 36 x 84 m hall, 96 NK-33s
    under tarpaulins standing on transport stands on low racks (rows x = +-4.7, +-13.3; aisles x = +-9, 0). Materials are
    upgraded here (Poly Haven), the hero engine's tarp skirt is gathered up on the aisle side over a bare NK-33
    (out/glb/nk33.glb), sun through the ribbon windows / roof lanterns into dusty air; slow dolly down aisle x = -9."""
    GLB = os.path.join(ROOT, 'out', 'glb')
    if '--spp' not in argv: sc.cycles.samples = 20                       # ~8-12 s/frame at 1080p on the shared GPU
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, 'engine-warehouse.glb'))
    bpy.context.view_layer.update()
    # ---- materials: real textures over the GLB's flat paint
    floor_m = pbr('UConcrete', 'hangar_concrete_floor', 0.30, tint=(0.80, 0.78, 0.74), val=0.95, coord='Object')
    nt = floor_m.node_tree; fb = nt.nodes[floor_m['bsdf']]; lk = next(l for l in nt.links if l.to_socket == fb.inputs['Base Color'])
    tcf = nt.nodes.new('ShaderNodeTexCoord'); st1 = noise(nt, tcf.outputs['Object'], 0.22, 4, 0.6, dist=0.6); st2 = noise(nt, tcf.outputs['Object'], 1.6, 3, 0.55)
    stm = nt.nodes.new('ShaderNodeMix'); stm.data_type = 'RGBA'; stm.blend_type = 'MULTIPLY'; stm.inputs['B'].default_value = (0.28, 0.26, 0.23, 1)
    ef = Ex(nt, a=st1.outputs['Fac'], b=st2.outputs['Fac']); nt.links.new(lk.from_socket, stm.inputs['A'])
    nt.links.new(ef('clamp((a - 0.56)*4.0) * (0.5 + 0.5*b) + clamp((b - 0.70)*3.0)*0.45'), stm.inputs['Factor'])   # oil stains, damp patches
    nt.links.new(stm.outputs['Result'], fb.inputs['Base Color'])
    col_m = pbr('UColumn', 'plastered_wall_04', 0.6, tint=(0.62, 0.64, 0.60), val=0.85, coord='Object', box=0.3)
    nt = col_m.node_tree; cb = nt.nodes[col_m['bsdf']]; lk = next(l for l in nt.links if l.to_socket == cb.inputs['Base Color'])
    gm = nt.nodes.new('ShaderNodeNewGeometry'); gz = sepxyz(nt, gm.outputs['Position']); gn = noise(nt, gm.outputs['Position'], 0.9, 4, 0.6)
    gr = nt.nodes.new('ShaderNodeMix'); gr.data_type = 'RGBA'; gr.blend_type = 'MULTIPLY'; gr.inputs['B'].default_value = (0.45, 0.42, 0.38, 1)
    eg = Ex(nt, z=gz[2], n=gn.outputs['Fac']); nt.links.new(lk.from_socket, gr.inputs['A'])
    nt.links.new(eg('clamp((1.6 - z)/1.6)*0.8 + clamp((n - 0.55)*2.5)*0.5'), gr.inputs['Factor'])    # scuffed, grimy base; weather streaks
    nt.links.new(gr.outputs['Result'], cb.inputs['Base Color'])
    wall_m = pbr('UWall', 'plastered_wall_04', 0.35, tint=(0.55, 0.55, 0.52), val=0.8, coord='Object', box=0.3)
    canvas = pbr('UCanvas', 'rough_linen', 1.8, tint=(0.13, 0.14, 0.075), sat=0.0, val=0.85, rough_add=0.15, nstr=1.3, coord='Object', box=0.3)
    nt = canvas.node_tree; b = nt.nodes[canvas['bsdf']]
    gm = nt.nodes.new('ShaderNodeNewGeometry'); nz = sepxyz(nt, gm.outputs['Normal']); dn = noise(nt, gm.outputs['Position'], 1.7, 4, 0.6)
    lk = next(l for l in nt.links if l.to_socket == b.inputs['Base Color']); src = lk.from_socket
    dm = nt.nodes.new('ShaderNodeMix'); dm.data_type = 'RGBA'; dm.inputs['B'].default_value = (0.40, 0.38, 0.32, 1)
    e = Ex(nt, n=nz[2], q=dn.outputs['Fac']); nt.links.new(src, dm.inputs['A'])
    nt.links.new(e('clamp((n - 0.45)*2.0) * clamp((q - 0.30)*2.5) * 0.8 + 0.12*q'), dm.inputs['Factor'])   # dust settled on the shoulders
    nt.links.new(dm.outputs['Result'], b.inputs['Base Color'])
    glass_m, nt = node_mat('UGlass'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (0.80, 0.80, 0.76, 1)
    dfs = nt.nodes.new('ShaderNodeBsdfDiffuse'); dfs.inputs[0].default_value = (0.35, 0.34, 0.30, 1)
    tc = nt.nodes.new('ShaderNodeTexCoord'); gnz = noise(nt, tc.outputs['Object'], 3.0, 4, 0.6); eg = Ex(nt, q=gnz.outputs['Fac'])
    mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(eg('0.10 + clamp((q - 0.5)*1.5)*0.35'), mx.inputs[0])   # grimy, a few panes near-opaque
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(dfs.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    REMAP = (('Concrete floor slab', floor_m), ('Precast concrete column', col_m), ('Concrete wall panel', wall_m),
             ('Tarpaulin (khaki canvas)', canvas), ('Window glass (dirty)', glass_m), ('Lantern glass', glass_m))
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        for sl in o.material_slots:
            if sl.material is None: continue
            for key, m_ in REMAP:
                if sl.material.name.startswith(key):
                    sl.link = 'OBJECT'; sl.material = m_
    # ---- hero: the engine nearest (-4.7, 11.5); skirt gathered up on the aisle side (-x) over a bare NK-33
    roots = [o for o in bpy.data.objects if o.name.startswith('NK-33 #')]
    hero = min(roots, key=lambda o: (o.matrix_world.translation.xy - Vector((-4.7, 11.5))).length)
    HM = hero.matrix_world.copy(); HMi = HM.inverted(); HP = HM.translation.copy()
    AISLE = (HMi.to_3x3() @ Vector((-1.0, 0.0, 0.0))); AISLE.z = 0; AISLE.normalize()
    EXIT_Z = 0.36                                                            # stand height: exit 0.36 m above the rack deck
    ZH = arg('--hinge', default=1.85)
    for c in hero.children_recursive:
        if c.type != 'MESH': continue
        if any(k in c.name for k in ('Tie rope (above the exit)', 'Rope end', 'Rope knot')): c.hide_render = True; continue
        if 'Tarpaulin' in c.name:
            # the hem on the aisle side is rolled up into a soft spiral roll (3 turns) under the lashing; the roll height
            # falls off toward the sector edges so the skirt eases back down to the stand
            c.data = c.data.copy(); me = c.data; M = c.matrix_world; Mi = M.inverted()
            NA_, NZ_ = 48, 40
            P_ = [HMi @ (M @ v.co) for v in me.vertices]
            acc = {}
            for p in P_:
                r = math.hypot(p.x, p.y)
                if r < 1e-4: continue
                ka = int((math.atan2(p.y, p.x) + math.pi) / (2 * math.pi) * NA_) % NA_; kz = min(max(int(p.z / ZH * NZ_), 0), NZ_)
                acc.setdefault((ka, kz), []).append(r)
            RT = {k_: sum(v_) / len(v_) for k_, v_ in acc.items()}
            def r_at(ka, z):
                kz = min(max(int(z / ZH * NZ_), 0), NZ_)
                for dk in range(NZ_):
                    for kk in (kz - dk, kz + dk):
                        if (ka, kk) in RT: return RT[(ka, kk)]
                return 0.8
            RB0, KR = 0.05, 0.004
            for v, p in zip(me.vertices, P_):
                r = math.hypot(p.x, p.y)
                if r < 1e-4 or p.z >= ZH: continue
                cang = (p.x * AISLE.x + p.y * AISLE.y) / r
                ws = ss((cang - 0.30) / 0.40)
                if ws <= 0: continue
                zh = lerp(0.0, ZH, ws)                                       # local roll height
                if p.z >= zh: continue
                ka = int((math.atan2(p.y, p.x) + math.pi) / (2 * math.pi) * NA_) % NA_
                rho0 = r_at(ka, zh) + clamp(r - r_at(ka, p.z), -0.012, 0.012)   # keeps only the canvas's own thickness offset
                s_ = (zh - p.z) * 1.08                                       # cloth length below the roll line
                phi = (-RB0 + math.sqrt(RB0 * RB0 + 2 * KR * s_)) / KR      # s = RB0 phi + KR phi^2 / 2
                rr = RB0 + KR * phi
                rho = rho0 + rr * (1 - math.cos(phi)); z2 = zh - rr * math.sin(phi)
                v.co = Mi @ (HM @ Vector((p.x / r * rho, p.y / r * rho, z2)))
            me.update()
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, 'nk33.glb'))
    eng = bpy.data.objects['nk33']; eng.matrix_world = HM @ Matrix.Translation((0, 0, EXIT_Z))
    # hero paint: dark oxidised steel chamber/nozzle with coolant-tube ribbing and heat tint at the throat, grey-green
    # enamel on the pumps and lines, dark green stand (scene overrides; the GLB stays as built)
    noz_m, nt = node_mat('HeroNozzle'); bn = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(bn.outputs[0], out.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); P = sepxyz(nt, tc.outputs['Object']); gn = noise(nt, tc.outputs['Object'], 6.0, 5, 0.6)
    e = Ex(nt, x=P[0], y=P[1], z=P[2], n=gn.outputs['Fac'])
    rib = e('rib = 0.5 + 0.5*sin(atan2(y, x)*240)')                     # 240 corrugations / tube ribs
    heat = e('heat = exp(-((z - 1.72)/0.22)**2)')
    blue = e('blueb = exp(-((z - 1.98)/0.10)**2)')
    c1 = nt.nodes.new('ShaderNodeMix'); c1.data_type = 'RGBA'; c1.inputs['A'].default_value = (0.075, 0.062, 0.050, 1); c1.inputs['B'].default_value = (0.26, 0.17, 0.08, 1)
    nt.links.new(e('heat*0.8'), c1.inputs['Factor'])
    c2 = nt.nodes.new('ShaderNodeMix'); c2.data_type = 'RGBA'; nt.links.new(c1.outputs['Result'], c2.inputs['A']); c2.inputs['B'].default_value = (0.08, 0.08, 0.14, 1)
    nt.links.new(e('blueb*0.7'), c2.inputs['Factor'])
    c3 = nt.nodes.new('ShaderNodeMix'); c3.data_type = 'RGBA'; c3.blend_type = 'MULTIPLY'; nt.links.new(c2.outputs['Result'], c3.inputs['A'])
    nt.links.new(e('0.75 + 0.5*n'), c3.inputs['Factor']); c3.inputs['B'].default_value = (0.7, 0.68, 0.65, 1)
    nt.links.new(c3.outputs['Result'], bn.inputs['Base Color']); bn.inputs['Metallic'].default_value = 0.75
    nt.links.new(e('0.42 + 0.18*n'), bn.inputs['Roughness'])
    bpn = nt.nodes.new('ShaderNodeBump'); bpn.inputs['Strength'].default_value = 0.6; bpn.inputs['Distance'].default_value = 0.004
    nt.links.new(rib, bpn.inputs['Height']); nt.links.new(bpn.outputs[0], bn.inputs['Normal'])
    enamel_m = principled('HeroEnamel', (0.20, 0.23, 0.19), 0.55, 0.0)
    lip_m = principled('HeroLip', (0.30, 0.29, 0.27), 0.4, 0.9)
    stand_m = principled('HeroStand', (0.025, 0.045, 0.025), 0.6, 0.0)
    HERO_REMAP = (('NK-33 chamber and nozzle', noz_m), ('Turbopump housing', enamel_m), ('Lines (stainless', enamel_m),
                  ('Small lines', enamel_m), ('Coolant manifolds', enamel_m), ('Turbine and preburner', enamel_m), ('Nozzle exit lip', lip_m))
    for c_ in eng.children_recursive:
        if c_.type != 'MESH': continue
        for sl in c_.material_slots:
            if sl.material is None: continue
            for key, m_ in HERO_REMAP:
                if sl.material.name.startswith(key): sl.link = 'OBJECT'; sl.material = m_
    for c_ in hero.children_recursive:
        if c_.type != 'MESH': continue
        for sl in c_.material_slots:
            if sl.material is not None and sl.material.name.startswith('Transport stand'): sl.link = 'OBJECT'; sl.material = stand_m
    # ---- light: low sun through the west ribbon windows (x = -18.6, z 4.8-8.4) + lanterns; cold sky; dust
    SUN_EL, SUN_AZ = arg('--sel', default=24.0), arg('--saz', default=12.0)     # azimuth from -x toward +y: sun outside the west wall
    d_sun = Vector((-math.cos(math.radians(SUN_EL)) * math.cos(math.radians(SUN_AZ)), -math.cos(math.radians(SUN_EL)) * math.sin(math.radians(SUN_AZ)), math.sin(math.radians(SUN_EL))))
    sun('Sun', d_sun, arg('--sun', default=9.0), (1.0, 0.82, 0.62), angle=0.6)
    world_color((0.55, 0.64, 0.80), arg('--sky', default=1.6))
    tgt = HM @ Vector((AISLE.x * 0.55, AISLE.y * 0.55, EXIT_Z + 0.55))
    spot('HeroShaft', tgt + d_sun * 12.0, tgt, arg('--hs', default=250.0), (1.0, 0.84, 0.64), 7, 0.35, 0.05)
    area('AisleFill', (-9.0, -6.0, 9.5), (-9.0, 14.0, 0.5), 12.0, arg('--fill', default=900.0), (0.75, 0.82, 1.0), size_y=6.0)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    dust = mesh_obj('Dust', bm); dust.scale = (18.6, 52.0, 11.0); dust.location = (-9.3, 16.0, 5.5)
    m, nt = node_mat('DustAir'); pv = nt.nodes.new('ShaderNodeVolumePrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(pv.outputs[0], out.inputs['Volume'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); dn1 = noise(nt, tc.outputs['Object'], 3.0, 3, 0.55); pz = sepxyz(nt, tc.outputs['Object'])
    e = Ex(nt, q=dn1.outputs['Fac'], z=pz[2])
    nt.links.new(e(f"{arg('--dust', default=0.035)} * (0.45 + 1.2*clamp((q - 0.38)*2.0)) * (0.8 + 0.6*clamp(z + 0.5))"), pv.inputs['Density'])
    pv.inputs['Color'].default_value = (0.85, 0.82, 0.76, 1); pv.inputs['Anisotropy'].default_value = 0.55
    dust.data.materials.append(m)
    mote_m = principled('Mote', (0.9, 0.85, 0.75), 0.9)
    bm = bmesh.new(); mr = random.Random(5)
    for k in range(900):
        c = Vector((mr.uniform(-15.0, -4.0), mr.uniform(-4.0, 16.0), mr.uniform(0.4, 6.0)))
        g = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=mr.uniform(0.0015, 0.0035)); bmesh.ops.translate(bm, verts=g['verts'], vec=c)
    motes = mesh_obj('Motes', bm, mote_m)
    sc.cycles.volume_step_rate = arg('--vsr', default=4.0)
    glare(threshold=1.5, strength=0.12, size=8)
    HN = HM @ Vector((AISLE.x * 0.5, AISLE.y * 0.5, EXIT_Z + 0.5))          # the opened nozzle, where the dolly ends
    def state(T):
        u = clamp((T - T0) / (T1 - T0)); us = u * u * (3 - 2 * u) * 0.35 + u * 0.65
        y = lerp(-3.5, 7.2, us)
        aim = Vector((-6.5, y + 12.0, 1.4)).lerp(HN, ss((u - 0.35) / 0.65))
        set_cam(Vector((lerp(-9.6, -8.6, us), y, 1.6 + 0.08 * u)), aim, 35.0, dof=None)
        cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (HN - cam.location).length; cam.data.dof.aperture_fstop = 4.0
        motes.location = (0.02 * math.sin(T * 0.3), 0.03 * math.sin(T * 0.21), -0.004 * (T - T0))
    STATE['fn'] = state
    sc.view_settings.exposure = arg('--ev', default=1.1)

if SHOT == 'WARE' and WARE_MODEL != 'user':
    import numpy as np
    import n1
    CACHE = os.path.join(DL, '..', 'cache'); os.makedirs(CACHE, exist_ok=True)
    AXZ = 1.10                                   # engine axis height on its cradle
    EXIT_X = 1.35                                # nozzle exit plane, engine lies along x (exit faces the aisle, +x)
    # NK-15 envelope (r, z from the exit) - collider for the tarp and the dark form under the covered ones
    PROF = [(0.0, 0.0), (0.775, 0.0), (0.72, 0.35), (0.60, 0.75), (0.40, 1.15), (0.30, 1.32), (0.44, 1.42), (0.46, 2.40),
            (0.36, 2.66), (0.0, 2.74)]
    def lying(o):                                # local +z (engine axis) -> world -x, exit at x = EXIT_X
        o.rotation_mode = 'XYZ'; o.rotation_euler = (0, math.radians(-90), 0); o.location = (EXIT_X, 0, AXZ)
    timber = pbr('Timber', 'weathered_planks', 1.6, tint=(0.80, 0.72, 0.62), val=0.8, coord='Object', box=0.25)
    proxy_m = principled('EngineForm', (0.05, 0.05, 0.045), 0.6, 0.6)
    def cradle(parent_xy, name):
        objs = []
        for yy in (-0.52, 0.52):
            objs.append(box_obj(f'{name}_skid{yy}', (3.0, 0.16, 0.16), timber, bevel=0.012, loc=(0.0, yy, 0.08)))
        for xx, top in ((0.62, AXZ - 0.60), (-0.95, AXZ - 0.47)):
            h = top - 0.16
            objs.append(box_obj(f'{name}_sad{xx}', (0.22, 1.36, h), timber, bevel=0.012, loc=(xx, 0.0, 0.16 + h / 2)))
            for yy in (-0.36, 0.36):        # wedges that cup the round body
                objs.append(box_obj(f'{name}_wed{xx}{yy}', (0.22, 0.26, 0.20), timber, bevel=0.01, loc=(xx, yy * 1.35, top + 0.05)))
        for o in objs: o.location.x += parent_xy[0]; o.location.y += parent_xy[1]
        return objs
    # ---- tarp drape: one cloth sim per variant, cached as vertex positions (pure function of the variant)
    TNX, TNY, TSX, TSY = 58, 62, 3.7, 4.0
    def pump_lumps(name):
        """turbopump / gas-duct lumps on the power-pack column (engine lying along x, exit at EXIT_X)."""
        out_ = []
        for k, (zl, yy, zz, r) in enumerate(((1.75, 0.30, 0.28, 0.24), (2.20, -0.32, 0.24, 0.20), (1.55, 0.0, 0.46, 0.17))):
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=r)
            o = mesh_obj(f'{name}{k}', bm, proxy_m); o.location = (EXIT_X - zl, yy, AXZ + zz); out_.append(o)
        return out_
    def torus(name, R, r, mat, segs=48, tsegs=8):
        bm = bmesh.new(); rings = []
        for i in range(segs):
            a = 2 * math.pi * i / segs; c = Vector((0, R * math.cos(a), R * math.sin(a))); n = Vector((0, math.cos(a), math.sin(a)))
            rings.append([bm.verts.new(c + n * r * math.cos(2 * math.pi * j / tsegs) + Vector((r * math.sin(2 * math.pi * j / tsegs), 0, 0))) for j in range(tsegs)])
        for i in range(segs):
            A, B_ = rings[i], rings[(i + 1) % segs]
            for j in range(tsegs): bm.faces.new((A[j], A[(j + 1) % tsegs], B_[(j + 1) % tsegs], B_[j]))
        return mesh_obj(name, bm, mat)
    def tarp_sim(key, pin_fn=None, tilt=0.0, frames=70, xoff=0.0):
        fn = os.path.join(CACHE, f'ware_tarp_{key}.npy')
        if os.path.exists(fn) and '--resim' not in argv: return np.load(fn)
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=TNX, y_segments=TNY, size=0.5)
        rr = random.Random(hash(key) % 997)
        ph = [rr.uniform(0, 6.28) for _ in range(6)]
        for v in bm.verts:   # a loose, slightly rumpled sheet thrown on: low-frequency ripples seed real folds
            x_, y_ = v.co.x * TSX + xoff, v.co.y * TSY
            v.co = Vector((x_, y_, 2.02 + tilt * y_ + 0.05 * math.sin(2.3 * x_ + ph[0]) * math.sin(1.7 * y_ + ph[1]) + 0.015 * math.sin(5.1 * x_ + 3.3 * y_ + ph[2])))
        o = mesh_obj('TarpSim', bm); bm = None
        pins = []
        if pin_fn:
            for v in o.data.vertices:
                p = pin_fn(Vector(v.co))
                if p is not None: v.co = p; pins.append(v.index)
        vg = o.vertex_groups.new(name='pin'); 
        if pins: vg.add(pins, 1.0, 'REPLACE')
        col = []
        pr = lathe('SimProxy', [(r * 1.03, z) for r, z in PROF], None, 32); lying(pr); col.append(pr)
        col += pump_lumps('SimLump')
        if key == 'hero':                        # drape over the real engine (its pipes stand proud of the envelope)
            he = n1.build_engine('nk15', name='SimNK15'); lying(he); bpy.context.view_layer.update()
            col += list(he.children_recursive) + [he]
        col += cradle((0, 0), 'SimCr')
        fl = box_obj('SimFloor', (12, 12, 0.02), loc=(0, 0, -0.01)); col.append(fl)
        for c in col:
            if c.type != 'MESH': continue
            c.modifiers.new('col', 'COLLISION'); c.collision.thickness_outer = 0.012; c.collision.cloth_friction = 80.0
        cm = o.modifiers.new('cloth', 'CLOTH'); s = cm.settings
        s.quality = 10; s.mass = 1.3; s.tension_stiffness = 60; s.compression_stiffness = 60; s.shear_stiffness = 20
        s.bending_stiffness = 10.0;   # heavy canvas: big rounded folds s.air_damping = 2.0; s.vertex_group_mass = 'pin' if pins else ''
        cs = cm.collision_settings; cs.distance_min = 0.008; cs.collision_quality = 4; cs.use_self_collision = False; cs.friction = 80.0; cs.self_distance_min = 0.006
        cm.point_cache.frame_start = 1; cm.point_cache.frame_end = frames
        t0 = time.time()
        for f in range(1, frames + 1): sc.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get(); oe = o.evaluated_get(dg)
        P = np.array([v.co[:] for v in oe.data.vertices], np.float32)
        print('tarp sim', key, round(time.time() - t0, 1), 's', flush=True)
        for c in col:
            if c.name in bpy.data.objects: bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(o, do_unlink=True); sc.frame_set(1)
        np.save(fn, P); return P
    HXO = -0.40                                 # hero tarp pulled back 40 cm off the nozzle end
    def hero_pin(p):                            # front-left corner (nozzle end, camera side) thrown up onto the top
        c = Vector((TSX / 2 + HXO, -TSY / 2, p.z)); d = (p.xy - c.xy).length
        if d < 0.75: return Vector((0.35 + (p.x - c.x) * 0.3, -0.25 + (p.y - c.y) * 0.3, 1.98))
        return None
    VAR = [tarp_sim('a3'), tarp_sim('b3', tilt=0.06), tarp_sim('hero4', pin_fn=hero_pin, xoff=HXO)]
    canvas = pbr('Canvas', 'rough_linen', 7.0, tint=(0.12, 0.13, 0.07), sat=0.0, val=0.85, rough_add=0.15, nstr=1.4, coord='UV')
    # dust on the top surfaces of the canvas
    nt = canvas.node_tree; b = nt.nodes[canvas['bsdf']]
    gm = nt.nodes.new('ShaderNodeNewGeometry'); nz = sepxyz(nt, gm.outputs['Normal'])
    dn = noise(nt, gm.outputs['Position'], 1.7, 4, 0.6)
    lk = next(l for l in nt.links if l.to_socket == b.inputs['Base Color']); src = lk.from_socket
    dm = nt.nodes.new('ShaderNodeMix'); dm.data_type = 'RGBA'; dm.inputs['B'].default_value = (0.42, 0.40, 0.34, 1)
    e = Ex(nt, n=nz[2], q=dn.outputs['Fac']); nt.links.new(src, dm.inputs['A']); nt.links.new(e('clamp((n - 0.55)*2.2) * clamp((q - 0.35)*2.5) * 0.75'), dm.inputs['Factor'])
    nt.links.new(dm.outputs['Result'], b.inputs['Base Color'])
    cr = noise(nt, gm.outputs['Position'], 2.2, 6, 0.62, dist=0.4); bpc = nt.nodes.new('ShaderNodeBump'); bpc.inputs['Strength'].default_value = 0.35
    bpc.inputs['Distance'].default_value = 0.02; nt.links.new(cr.outputs['Fac'], bpc.inputs['Height'])
    nlk = next((l for l in nt.links if l.to_socket == b.inputs['Normal']), None)
    if nlk: nt.links.new(nlk.from_socket, bpc.inputs['Normal'])
    nt.links.new(bpc.outputs[0], b.inputs['Normal'])
    def tarp_obj(name, P, loc, flip=False):
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=TNX, y_segments=TNY, size=0.5, calc_uvs=True)
        bm.verts.ensure_lookup_table()
        for k, v in enumerate(bm.verts): v.co = Vector(P[k])
        o = mesh_obj(name, bm, canvas); o.location = loc
        if flip: o.scale = (1, -1, 1)
        sm_ = o.modifiers.new('sm', 'SMOOTH'); sm_.factor = 0.35; sm_.iterations = 2                 # round off sim creases
        so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = 0.010; so.offset = 1.0; so.use_rim = True
        sb = o.modifiers.new('sub', 'SUBSURF'); sb.levels = 1; sb.render_levels = 1
        return o
    # ---- room: 17 x 54 m, 8.6 m to the eaves; engines in two rows
    RX0, RX1, RY0, RY1, RH = -9.0, 8.0, -14.0, 40.0, 8.6
    floor_m = pbr('Concrete', 'hangar_concrete_floor', 0.35, tint=(0.85, 0.83, 0.80), val=1.0, coord='Object')
    nt = floor_m.node_tree; fb = nt.nodes[floor_m['bsdf']]; lk = next(l for l in nt.links if l.to_socket == fb.inputs['Base Color'])
    tcf = nt.nodes.new('ShaderNodeTexCoord'); st1 = noise(nt, tcf.outputs['Object'], 0.35, 4, 0.6, dist=0.6); st2 = noise(nt, tcf.outputs['Object'], 2.5, 3, 0.55)
    stm = nt.nodes.new('ShaderNodeMix'); stm.data_type = 'RGBA'; stm.blend_type = 'MULTIPLY'; stm.inputs['B'].default_value = (0.30, 0.28, 0.25, 1)
    ef = Ex(nt, a=st1.outputs['Fac'], b=st2.outputs['Fac']); nt.links.new(lk.from_socket, stm.inputs['A'])
    nt.links.new(ef('clamp((a - 0.58)*4.0) * (0.5 + 0.5*b) + clamp((b - 0.72)*3.0)*0.4'), stm.inputs['Factor'])   # oil stains, damp patches
    nt.links.new(stm.outputs['Result'], fb.inputs['Base Color'])
    brick_m = pbr('Brick', 'red_brick_03', 0.55, tint=(0.80, 0.72, 0.66), val=0.6, coord='Object', box=0.3)
    plaster_m = pbr('Dado', 'plastered_wall_04', 0.4, tint=(0.38, 0.47, 0.40), val=0.85, coord='Object', box=0.3)  # Soviet green dado
    iron_m = pbr('Roof', 'corrugated_iron_02', 0.5, tint=(0.55, 0.53, 0.50), val=0.7, coord='Object', box=0.3)
    rust_m = pbr('Steel', 'rusty_metal_02', 0.8, tint=(0.55, 0.52, 0.50), val=0.6, coord='Object', box=0.3)
    flo = box_obj('Floor', (RX1 - RX0, RY1 - RY0, 0.1), floor_m, loc=((RX0 + RX1) / 2, (RY0 + RY1) / 2, -0.05))
    W = 0.45
    WIN_Z0, WIN_Z1, WIN_W = 4.6, 6.8, 2.6
    WIN_Y = [-8.4 + 4.5 * k for k in range(11)]        # one window's shaft lands on the hero (y = 3.4)
    def wall_x(x, name, windows):
        L = RY1 - RY0; yc = (RY0 + RY1) / 2
        box_obj(name + '_dado', (W + 0.02, L, 1.6), plaster_m, loc=(x, yc, 0.8))
        box_obj(name + '_lo', (W, L, (WIN_Z0 if windows else RH) - 1.6), brick_m, loc=(x, yc, 1.6 + ((WIN_Z0 if windows else RH) - 1.6) / 2))
        if not windows: return
        box_obj(name + '_hi', (W, L, RH - WIN_Z1), brick_m, loc=(x, yc, (WIN_Z1 + RH) / 2))
        edges = [RY0] + sum([[wy - WIN_W / 2, wy + WIN_W / 2] for wy in WIN_Y], []) + [RY1]
        for k in range(0, len(edges), 2):
            a_, b_ = edges[k], edges[k + 1]
            if b_ > a_: box_obj(f'{name}_pier{k}', (W, b_ - a_, WIN_Z1 - WIN_Z0), brick_m, loc=(x, (a_ + b_) / 2, (WIN_Z0 + WIN_Z1) / 2))
        for wy in WIN_Y:                                    # steel glazing bars, 4 x 3 lights, a few panes missing
            for j in range(5):
                box_obj(f'{name}_mv{wy}{j}', (0.06, 0.05, WIN_Z1 - WIN_Z0), rust_m, loc=(x - 0.1, wy - WIN_W / 2 + WIN_W * j / 4, (WIN_Z0 + WIN_Z1) / 2))
            for j in range(4):
                box_obj(f'{name}_mh{wy}{j}', (0.06, WIN_W, 0.05), rust_m, loc=(x - 0.1, wy, WIN_Z0 + (WIN_Z1 - WIN_Z0) * j / 3))
            box_obj(f'{name}_sill{wy}', (W + 0.1, WIN_W + 0.1, 0.08), plaster_m, loc=(x, wy, WIN_Z0 - 0.04))
    wall_x(RX1 + W / 2, 'WallR', True); wall_x(RX0 - W / 2, 'WallL', False)
    for yy, nm in ((RY0 - W / 2, 'WallB'), (RY1 + W / 2, 'WallF')):
        box_obj(nm, (RX1 - RX0 + 2 * W, W, RH + 2.5), brick_m, loc=((RX0 + RX1) / 2, yy, (RH + 2.5) / 2))
    # pitched roof on steel trusses (bottom chord at the eaves, ridge +2.2 m)
    span = RX1 - RX0; xc = (RX0 + RX1) / 2; pitch = math.atan2(2.2, span / 2)
    for sgn in (-1, 1):
        r_ = box_obj(f'Roof{sgn}', (span / 2 / math.cos(pitch) + 0.5, RY1 - RY0 + 1, 0.05), iron_m, loc=(xc + sgn * span / 4, (RY0 + RY1) / 2, RH + 1.1 + 0.05))
        r_.rotation_euler = (0, sgn * pitch, 0)
    for k in range(10):
        ty = RY0 + 2.0 + 6.0 * k
        box_obj(f'TrB{k}', (span, 0.14, 0.18), rust_m, loc=(xc, ty, RH))
        for sgn in (-1, 1):
            t_ = box_obj(f'TrT{k}{sgn}', (span / 2 / math.cos(pitch), 0.14, 0.16), rust_m, loc=(xc + sgn * span / 4, ty, RH + 1.1))
            t_.rotation_euler = (0, sgn * pitch, 0)
            for j in range(1, 6):                           # web members
                xx = xc + sgn * span / 2 * j / 6; hh = 2.2 * (1 - j / 6)
                box_obj(f'TrW{k}{sgn}{j}', (0.08, 0.08, hh), rust_m, loc=(xx, ty, RH + hh / 2))
        for sgn in (-1, 1):
            box_obj(f'Purlin{k}{sgn}', (0.1, 6.0, 0.12), rust_m, loc=(xc + sgn * span / 4, ty + 3.0, RH + 1.1 - 0.05))
    for k in range(5):                                      # a dead pendant lamp line down the aisle
        ly = RY0 + 5 + 9 * k
        box_obj(f'LampCord{k}', (0.01, 0.01, 2.0), rust_m, loc=(3.8, ly, RH - 1.0))
        sh = lathe(f'LampShade{k}', [(0.02, 0.0), (0.22, -0.18), (0.24, -0.2)], principled('Enamel', (0.20, 0.26, 0.22), 0.5), 24)
        sh.location = (3.8, ly, RH - 2.0)
    # ---- engines: row A (x = 0) and row B (x = -5.6), 3.7 m pitch; the hero in row A uncovered at its nozzle corner
    PITCH = 3.7; ROWS = {'A': 0.0, 'B': -5.6}
    HERO = ('A', 4); COVERED = []; ENG_T = None
    rnd = random.Random(11)
    for row, x0 in ROWS.items():
        for k in range(13):
            y0 = RY0 + 2.6 + PITCH * k
            if row == 'B' and k in (7, 8): continue          # a gap in the back row
            cradle((x0, y0), f'Cr{row}{k}')
            if (row, k) == HERO:
                eng = n1.build_engine('nk15', name='HeroNK15'); lying(eng); eng.location = (x0 + EXIT_X, y0, AXZ); bpy.context.view_layer.update()
                for c_ in eng.children_recursive:              # pipes that would poke through the canvas stay hidden
                    if c_.type == 'MESH' and max((c_.matrix_world @ Vector(b_)).z for b_ in c_.bound_box) > AXZ + 0.79: c_.hide_render = True
                ENG_T = eng
                tarp_obj(f'Tarp{row}{k}', VAR[2], (x0, y0, 0))
            else:
                COVERED.append((row, k, x0, y0))
                tarp_obj(f'Tarp{row}{k}', VAR[rnd.randint(0, 1)], (x0 + rnd.uniform(-0.05, 0.05), y0, 0), flip=rnd.random() < 0.5)
    rope_m = principled('Rope', (0.30, 0.25, 0.17), 0.85, 0.0)
    for row, x0 in ROWS.items():                            # two lashings per tarp (only the rear one on the opened hero)
        for k in range(13):
            if row == 'B' and k in (7, 8): continue
            y0 = RY0 + 2.6 + PITCH * k
            for xl, R in ((0.75, 0.72), (-1.15, 0.50)):
                if (row, k) == HERO and xl > 0: continue
                t_ = torus(f'Rope{row}{k}{xl}', R, 0.011, rope_m); t_.location = (x0 + xl, y0, AXZ)
    # covered engines: linked copies of the hero NK-15 (meshes shared, so the gaps under the canvas show real hardware)
    def dup_tree(src, parent=None):
        o = src.copy(); link(o); o.parent = parent
        if parent is not None: o.matrix_parent_inverse = src.matrix_parent_inverse.copy()
        for ch in src.children: dup_tree(ch, o)
        return o
    dups = []
    for row, k, x0, y0 in COVERED:
        d_ = dup_tree(ENG_T); d_.location = (x0 + EXIT_X, y0, AXZ); dups.append(d_)
    bpy.context.view_layer.update()
    for d_ in dups:                                     # anything standing proud of the draped envelope stays hidden
        for c_ in d_.children_recursive:
            if c_.type == 'MESH' and max((c_.matrix_world @ Vector(b_)).z for b_ in c_.bound_box) > AXZ + 0.79: c_.hide_render = True
    # a few crates and a stencilled stack of planks by the wall
    for k, (cx, cy, cz) in enumerate([(5.6, 1.2, 0), (6.4, 1.6, 0), (6.0, 1.4, 0.9), (6.2, 14.0, 0), (5.4, 22.0, 0)]):
        c_ = box_obj(f'Crate{k}', (1.2, 0.9, 0.9), timber, bevel=0.015, loc=(cx, cy, cz + 0.45)); c_.rotation_euler.z = math.radians(rnd.uniform(-8, 8))
    # ---- light: low sun through the high windows into dusty air; cold sky fill
    SUN_EL, SUN_AZ = 30.0, -20.0                            # azimuth from +x toward +y
    d_sun = Vector((math.cos(math.radians(SUN_EL)) * math.cos(math.radians(SUN_AZ)), math.cos(math.radians(SUN_EL)) * math.sin(math.radians(SUN_AZ)), math.sin(math.radians(SUN_EL))))
    area('AisleFill', (4.0, -6.0, 6.5), (1.0, 8.0, 0.5), 10.0, arg('--fill', default=500.0), (0.75, 0.82, 1.0), size_y=4.0)
    hy_ = RY0 + 2.6 + PITCH * HERO[1]
    tgt = Vector((EXIT_X + 0.1, hy_, AXZ - 0.1)); sp_pos = tgt + d_sun * 8.0
    spot('HeroShaft', sp_pos, tgt, arg('--hs', default=1500.0), (1.0, 0.84, 0.64), 9, 0.35, 0.05)
    area('HeroBounce', (3.4, hy_ - 1.2, 0.35), (1.0, hy_, AXZ), 1.2, arg('--hb', default=12.0), (1.0, 0.80, 0.60), spread=35)
    sun('Sun', d_sun, arg('--sun', default=12.0), (1.0, 0.82, 0.62), angle=0.6)
    w_, wn, bgn = world_color((0.55, 0.64, 0.80), arg('--sky', default=2.0))
    for wy in WIN_Y:                                        # skylight portals so the fill converges
        a_ = area(f'Portal{wy}', (RX1 + 0.3, wy, (WIN_Z0 + WIN_Z1) / 2), (RX1 - 5, wy, (WIN_Z0 + WIN_Z1) / 2), WIN_W, 0, size_y=WIN_Z1 - WIN_Z0)
        a_.data.cycles.is_portal = True
    # dust: a thin scattering volume through the whole store, patchy, a little denser high up
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    dust = mesh_obj('Dust', bm); dust.scale = (RX1 - RX0, RY1 - RY0, RH); dust.location = ((RX0 + RX1) / 2, (RY0 + RY1) / 2, RH / 2)
    m, nt = node_mat('DustAir'); pv = nt.nodes.new('ShaderNodeVolumePrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(pv.outputs[0], out.inputs['Volume'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); dn1 = noise(nt, tc.outputs['Object'], 3.0, 3, 0.55); pz = sepxyz(nt, tc.outputs['Object'])
    e = Ex(nt, q=dn1.outputs['Fac'], z=pz[2])
    nt.links.new(e(f"{arg('--dust', default=0.040)} * (0.45 + 1.2*clamp((q - 0.38)*2.0)) * (0.8 + 0.6*clamp(z + 0.5))"), pv.inputs['Density'])
    pv.inputs['Color'].default_value = (0.85, 0.82, 0.76, 1); pv.inputs['Anisotropy'].default_value = 0.55
    dust.data.materials.append(m)
    # floating motes in the shafts
    mote_m = principled('Mote', (0.9, 0.85, 0.75), 0.9)
    bm = bmesh.new(); mr = random.Random(5)
    for k in range(900):
        c = Vector((mr.uniform(-1.0, 7.5), mr.uniform(-8.0, 14.0), mr.uniform(0.4, 5.5)))
        g = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=mr.uniform(0.0015, 0.0035))
        bmesh.ops.translate(bm, verts=g['verts'], vec=c)
    motes = mesh_obj('Motes', bm, mote_m)
    sc.cycles.volume_step_rate = arg('--vsr', default=4.0)
    glare(threshold=1.5, strength=0.12, size=8)

    def state(T):
        u = clamp((T - T0) / (T1 - T0)); us = u * u * (3 - 2 * u) * 0.35 + u * 0.65
        y = lerp(-8.6, -0.6, us)
        hn = Vector((EXIT_X - 0.2, RY0 + 2.6 + PITCH * HERO[1], AXZ - 0.05))    # the dolly ends turned onto the opened nozzle
        aim = Vector((1.6, y + 9.5, 1.0)).lerp(hn, ss((u - 0.35) / 0.65))
        set_cam(Vector((lerp(5.0, 4.6, us), y, 1.55 + 0.08 * u)), aim, 35.0, dof=None)
        hy = RY0 + 2.6 + PITCH * HERO[1]
        cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (Vector((ROWS['A'] + 1.4, hy, 1.0)) - cam.location).length; cam.data.dof.aperture_fstop = 4.0
        motes.location = (0.02 * math.sin(T * 0.3), 0.03 * math.sin(T * 0.21), -0.004 * (T - T0))
    STATE['fn'] = state
    sc.view_settings.exposure = arg('--ev', default=1.1)

# ================================================================== render loop
if '--hide' in argv:                                     # debug: --hide Name1,Name2
    for nm in arg('--hide', cast=str).split(','):
        if nm in bpy.data.objects: bpy.data.objects[nm].hide_render = True
def render_to(path):
    sc.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)

for f in FRAMES:
    if os.path.exists(f['out']): continue
    os.makedirs(os.path.dirname(os.path.abspath(f['out'])), exist_ok=True)
    T = f['T']; t_start = time.time()
    keyframe_mb(STATE['fn'], T)
    if '--cam' in argv:                                  # debug: --cam px py pz ax ay az lens
        c_ = arg('--cam', 7); set_cam(Vector(c_[:3]), Vector(c_[3:6]), c_[6])
    render_to(f['out'])
    print('WROTE', f['out'], 'T', round(T, 3), 'sec', round(time.time() - t_start, 1), flush=True)
