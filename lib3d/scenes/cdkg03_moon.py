"""CDKG-03 (Space Race ep. 3) Blender shots: Apollo lunar-orbit rendezvous, Voskhod 2 in the Ural snow, Soyuz 1 over the steppe.

    blender -b -P lib3d/gpu.py -P lib3d/scenes/cdkg03_moon.py -- --shot LOR|LOR2|URAL|STEPPE (--t T --out x.png | --frames f.json) [--res W H] [--spp N] [--ev E]
    python lib3d/scenes/cdkg03_moon.py --prep          # (system Python, PIL + numpy) crops the LRO Moon maps; Blender calls it itself if the cache is missing

T = CDKG-03 film seconds (timeline.json). Frame k (1-based) of a shot = t0 + (k-1)/24; lib3d/scenes/cdkg03_frames.py writes the frames JSON.

  LOR    324.5-340.6  scene 5.1 "minh hoạ": CSM + LM docked ~110 km over the eastern Mare Tranquillitatis, flying west toward the
                      morning terminator (Sun 9 deg up at the nadir, from behind). The LM undocks, pitches legs-down and drops away toward
                      the surface (separation distances and descent compressed, illustrative). The Moon below is real: LRO LROC WAC colour
                      (NASA SVS CGI Moon Kit 2019, 16k, 0.67 km/px) on LOLA LDEM_16 relief (1.9 km/px), true radius, ground scrolling at
                      the real 1.63 km/s orbital speed; sub-km craters are a labelled shader microrelief (illustrative, below landmark scale).
                      The Moon is built at 1/100 scale around the craft (same angles, no float jitter; camera moves only metres).
  LOR2   340.6-349.1  scene 5.1 -> 5.2 "minh hoạ": the ascent stage lifts off the descent stage (APS 15.6 kN, ~4.9 t: ~1.6 m/s^2 net
                      upward in lunar gravity), foil shreds blown off the descent stage top; the camera cranes up after it. The CSM is a
                      sunlit point in the black sky (110 km up: sub-pixel, drawn as a 2 px point); Earth gibbous at az 270 / el 66 as from
                      Tranquility. Local terrain is an illustrative mare surface (Poly Haven moon scans + craters), not mapped data.
  URAL   289.0-296.4  scene 4.3 "tái dựng": night of 19/20 Mar 1965, taiga ~180 km NE of Perm (59.6 N 55.4 E). The charred Voskhod 2
                      descent sphere (airlock jettisoned, parachute hatch blown) sunk in deep snow among pines, the main canopy draped
                      over the crowns, lines running down to the sphere. Moonlight: Moon 93 % lit, el 16 deg, az 143 deg at 20:00 UTC
                      (skyfield DE440s); real stars (lib3d/sky/sky_pano.py). Thin cold haze; slow push in.
  STEPPE 527.2-535.0  scene 6.4 "tái dựng": Soyuz 1, 24 Apr 1967 ~03:22 UTC, Orenburg steppe (Sun az 98 deg, el 23 deg; the Poly Haven
                      sky 'scythian_tombs_puresky' has its Sun at 13 deg and is turned to az 98). Seen from ~1.6 km: the descent module
                      falling at ~38 m/s under the reserve canopy twisted round the drogue lines (a streamer, never opens). Ends ~70 m up:
                      no impact, no people.

Assets: craft GLBs in out/glb (apollo-csm, apollo-lm, voskhod2, soyuz7ktm); Moon maps under videos/MAT-TRANG/TT-05/assets/moon (luna-16k.jpg,
lola/ldem_16_uint.tif: radius = 1727.4 km + DN * 0.5 m); Poly Haven CC0 (lib3d/polyhaven.py): CDKG-01 dl (pine_tree_01, fir_tree_01,
fir_sapling_medium, withered_grass, dry_ground_01, grass_medium_01/02) and CDKG-03 dl (snow_02, snow_03, pine_sapling_medium,
dead_tree_trunk, tree_stump_01, moon_01, moon_02 + Disp.png, scythian_tombs_puresky 16k)."""
import math, sys, os, json, random
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.dirname(HERE); ROOT = os.path.dirname(LIB)
CACHE = os.path.join(HERE, 'cache', 'cdkg03')
MOON_SRC = os.path.join(ROOT, 'videos', 'MAT-TRANG', 'TT-05', 'assets', 'moon')
# LOR geometry: nadir at t0, flight azimuth west; Sun's subsolar point (selenographic)
LAT0, LON0, ALT_KM = 1.5, 27.5, 110.0
SUBSOLAR = (1.0, LON0 + 81.0)            # Sun 9 deg up at the nadir, terminator ~9 deg (270 km) ahead
PATCH = 24.0                             # half size (deg) of the high-res patch around the nadir; horizon from 110 km is 20.4 deg away
R_REF = 1727400.0

def prep():
    """System Python: crop the LRO colour map and the LOLA DEM around the LOR nadir into the cache."""
    import numpy as np
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    os.makedirs(CACHE, exist_ok=True)
    col = Image.open(os.path.join(MOON_SRC, 'luna-16k.jpg')); W, H = col.size          # equirect, lon 0 at the centre, north up
    lat_a, lat_b = LAT0 - PATCH - 1, LAT0 + PATCH + 1; lon_a, lon_b = LON0 - PATCH - 1, LON0 + PATCH + 1
    def box(W, H): return (int((lon_a + 180) / 360 * W), int((90 - lat_b) / 180 * H), int(math.ceil((lon_b + 180) / 360 * W)), int(math.ceil((90 - lat_a) / 180 * H)))
    b = box(W, H); col.crop(b).save(os.path.join(CACHE, 'moon_col.png'))
    dem = np.array(Image.open(os.path.join(MOON_SRC, 'lola', 'ldem_16_uint.tif'))).astype(np.float32); Hd, Wd = dem.shape
    bd = box(Wd, Hd); d = dem[bd[1]:bd[3], bd[0]:bd[2]] * 0.5 + R_REF
    meta = dict(col_box=b, col_size=[W, H], dem_box=bd, dem_size=[Wd, Hd])
    np.save(os.path.join(CACHE, 'moon_dem.npy'), d); json.dump(meta, open(os.path.join(CACHE, 'moon_meta.json'), 'w'))
    print('prep ok', meta)

if __name__ == '__main__' and '--prep' in sys.argv:
    prep(); sys.exit(0)

import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix, Quaternion, Euler
sys.path.insert(0, os.path.join(LIB, 'craft'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, n=1, default=None, cast=float):
    if name in argv:
        i = argv.index(name); v = [cast(x) for x in argv[i + 1:i + 1 + n]]
        return v[0] if n == 1 else v
    return default
SHOT = arg('--shot', default='LOR', cast=str)
SPAN = {'LOR': (324.5, 340.6), 'LOR2': (340.6, 349.1), 'URAL': (289.0, 296.4), 'STEPPE': (527.2, 535.0)}[SHOT]
FRAMES = json.load(open(arg('--frames', cast=str))) if '--frames' in argv else [{'T': arg('--t', default=SPAN[0] + 2.0), 'out': arg('--out', default='cdkg03.png', cast=str)}]
RES = arg('--res', 2, [1920, 1080], int); SPP = arg('--spp', default={'LOR': 96, 'LOR2': 96, 'URAL': 64, 'STEPPE': 96}[SHOT], cast=int)
GLB = os.path.join(ROOT, 'out', 'glb')
DL1 = os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-01', 'assets', 'dl'); DL3 = os.path.join(ROOT, 'videos', 'CDKG', 'CDKG-03', 'assets', 'dl')
def asset(aid):
    for d in (DL3, DL1):
        if os.path.isdir(os.path.join(d, aid)): return os.path.join(d, aid)
    raise SystemExit('missing asset ' + aid + ': python lib3d/polyhaven.py --dest ' + DL3 + ' ' + aid)
def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def lerp(a, b, k): return a + (b - a) * k

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100; sc.render.fps = 24
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
sc.render.film_transparent = False
cd = bpy.data.cameras.new('Cam'); cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'; cd.clip_start = 0.05; cd.clip_end = 1e5
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
def aim(pos, tgt, roll=0.0, up=Vector((0, 0, 1))):
    vd = (Vector(tgt) - Vector(pos)).normalized(); rt = vd.cross(up).normalized(); cu = rt.cross(vd)
    q = Matrix((rt, cu, -vd)).transposed().to_quaternion()
    if roll: q = q @ Quaternion((0, 0, 1), roll)
    cam.location = pos; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = q

# ---------------- shared helpers
def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt
def M(nt, op, a, b=None, c=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((a, b, c)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: nt.links.new(v, n.inputs[k])
    return n.outputs[0]
TV = []
def tval(nt, fn):
    n = nt.nodes.new('ShaderNodeValue'); TV.append((n, fn)); return n.outputs[0]
def world_bg(color=(0, 0, 0), strength=1.0):
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (*color, 1); bg.inputs[1].default_value = strength
    o = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(bg.outputs[0], o.inputs[0]); return w, wn, bg
def sun(direction, energy, color=(1, 1, 1), angle=0.53, name='Sun'):
    sl = bpy.data.lights.new(name, 'SUN'); sl.energy = energy; sl.angle = math.radians(angle); sl.color = color
    so = bpy.data.objects.new(name, sl); sc.collection.objects.link(so)
    so.rotation_mode = 'QUATERNION'; so.rotation_quaternion = (-Vector(direction)).to_track_quat('-Z', 'Y'); return so
def enu(az, el):   # compass azimuth (from north, clockwise), elevation -> x east, y north, z up
    a, e = math.radians(az), math.radians(el); return Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
def scan_mat(name, folder, size, tint=(1, 1, 1), rough_min=0.0, disp=None, bump=0.0):
    """Poly Haven texture set (Diffuse/Rough/nor_gl[/Disp]) on object coordinates, box-projected."""
    m, nt = node_mat(name); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size,) * 3
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    def img(fn, col):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(folder, fn), check_existing=True)
        t.projection = 'BOX'; t.projection_blend = 0.2
        if not col: t.image.colorspace_settings.name = 'Non-Color'
        nt.links.new(mp.outputs[0], t.inputs[0]); return t
    d = img('Diffuse.jpg', True); r = img('Rough.jpg', False); n = img('nor_gl.jpg', False)
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    nt.links.new(d.outputs['Color'], mix.inputs['A']); mix.inputs['B'].default_value = (*tint, 1)
    nt.links.new(mix.outputs['Result'], b.inputs['Base Color']); nt.links.new(M(nt, 'MAXIMUM', r.outputs['Color'], rough_min), b.inputs['Roughness'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n.outputs['Color'], nm.inputs['Color'])
    nrm = nm.outputs[0]
    if disp and bump > 0:
        dt = img(disp, False); bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = bump
        nt.links.new(dt.outputs['Color'], bp.inputs['Height']); nt.links.new(nrm, bp.inputs['Normal']); nrm = bp.outputs[0]
    nt.links.new(nrm, b.inputs['Normal']); nt.links.new(b.outputs[0], o.inputs['Surface'])
    return m, nt, b, mix
def import_glb(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]; roots = [o for o in new if o.parent is None]
    root = bpy.data.objects.new(os.path.basename(path), None); sc.collection.objects.link(root)
    for r in roots: r.parent = root
    return root, new
def find(objs, name):
    return next(o for o in objs if o.name == name or o.name.split('.')[0] == name)
def drop(o):
    for c in list(o.children_recursive) + [o]:
        if c.name in bpy.data.objects: bpy.data.objects.remove(c, do_unlink=True)
def grid_mesh(name, X, Y, Z, U=None, V=None):
    """(n, m) numpy grids -> smooth quad mesh (fast foreach_set path)."""
    n, m = X.shape; me = bpy.data.meshes.new(name)
    co = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(np.float32)
    i = np.arange(n * m).reshape(n, m); a = i[:-1, :-1].ravel(); b = i[:-1, 1:].ravel(); c = i[1:, 1:].ravel(); d = i[1:, :-1].ravel()
    quads = np.stack([a, b, c, d], -1).ravel(); nf = len(a)
    me.vertices.add(n * m); me.vertices.foreach_set('co', co.ravel())
    me.loops.add(nf * 4); me.loops.foreach_set('vertex_index', quads.astype(np.int32))
    me.polygons.add(nf); me.polygons.foreach_set('loop_start', (np.arange(nf) * 4).astype(np.int32))
    if U is not None:
        uv = me.uv_layers.new(name='UVMap'); uvc = np.stack([U, V], -1).reshape(-1, 2)[quads]
        uv.data.foreach_set('uv', uvc.astype(np.float32).ravel())
    me.update(calc_edges=True); me.validate()
    me.polygons.foreach_set('use_smooth', np.ones(nf, bool))
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob
lib = bpy.data.collections.new('Lib'); sc.collection.children.link(lib); lib.hide_render = True; lib.hide_viewport = True
def variants(aid, snow=0.0):
    """Import a Poly Haven model; each mesh becomes its own instancable collection, base at the origin. Returns [(collection, height)]."""
    d = asset(aid); before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(d, aid + '.gltf'))
    new = [o for o in bpy.data.objects if o not in before]; out = []
    for o in [o for o in new if o.type == 'MESH']:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
        pts = [mw @ Vector(c) for c in o.bound_box]
        lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
        cl = bpy.data.collections.new(o.name); lib.children.link(cl)
        for u in list(o.users_collection): u.objects.unlink(o)
        cl.objects.link(o); o.location -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
        out.append((cl, hi.z - lo.z))
        if snow > 0:
            for ms in o.material_slots:
                if ms.material and not ms.material.get('snowed'): snow_on(ms.material, snow)
    for o in new:
        if o.type != 'MESH' and o.name in bpy.data.objects: bpy.data.objects.remove(o, do_unlink=True)
    return out
def snow_on(m, amount):
    """Snow resting on up-facing surfaces of a scanned material (keeps its alpha): world normal z + noise -> white."""
    m['snowed'] = 1; nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b is None: return
    src = b.inputs['Base Color'].links[0].from_socket if b.inputs['Base Color'].links else None
    geo = nt.nodes.new('ShaderNodeNewGeometry'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Normal'], sep.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.0; nz.inputs['Detail'].default_value = 6
    nt.links.new(geo.outputs['Position'], nz.inputs['Vector'])
    f = M(nt, 'MULTIPLY', M(nt, 'ADD', sep.outputs['Z'], M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', nz.outputs['Fac'], 0.5), 1.2)), 2.2)
    f = M(nt, 'MINIMUM', 1.0, M(nt, 'MAXIMUM', 0.0, M(nt, 'SUBTRACT', f, 0.35 / amount)))
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs['B'].default_value = (0.82, 0.85, 0.9, 1)
    if src: nt.links.new(src, mx.inputs['A'])
    else: mx.inputs['A'].default_value = b.inputs['Base Color'].default_value
    nt.links.new(f, mx.inputs['Factor']); nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    if not b.inputs['Roughness'].links: b.inputs['Roughness'].default_value = max(0.6, b.inputs['Roughness'].default_value)
def place(cl, h0, h, x, y, z, rot=None, name='i'):
    e = bpy.data.objects.new(name, None); e.instance_type = 'COLLECTION'; e.instance_collection = cl
    e.location = (x, y, z); e.rotation_euler = rot or (0, 0, random.uniform(0, 2 * math.pi)); e.scale = (h / h0,) * 3
    sc.collection.objects.link(e); return e

# =====================================================================================================================
# LOR: CSM + LM over the real Moon (1/100 scale Moon around the craft)
# =====================================================================================================================
SCALE = 0.01
def moon_patch():
    if not os.path.exists(os.path.join(CACHE, 'moon_meta.json')):
        import subprocess; subprocess.check_call(['python', os.path.abspath(__file__), '--prep'])
    meta = json.load(open(os.path.join(CACHE, 'moon_meta.json'))); dem = np.load(os.path.join(CACHE, 'moon_dem.npy'))
    bd, (Wd, Hd) = meta['dem_box'], meta['dem_size']; bc, (Wc, Hc) = meta['col_box'], meta['col_size']
    step = arg('--mstep', default=0.03)
    lats = np.arange(LAT0 - PATCH, LAT0 + PATCH + 1e-9, step); lons = np.arange(LON0 - PATCH, LON0 + PATCH + 1e-9, step)
    LO, LA = np.meshgrid(lons, lats)                                     # rows = latitude (south -> north)
    def sample(img, box, W, H, la, lo):                                  # bilinear, pixel centres
        px = (lo + 180) / 360 * W - box[0] - 0.5; py = (90 - la) / 180 * H - box[1] - 0.5
        x0 = np.clip(np.floor(px).astype(int), 0, img.shape[1] - 2); y0 = np.clip(np.floor(py).astype(int), 0, img.shape[0] - 2)
        fx = np.clip(px - x0, 0, 1); fy = np.clip(py - y0, 0, 1)
        return (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy)
    Rr = sample(dem, bd, Wd, Hd, LA, LO).astype(np.float64)
    la, lo = np.radians(LA), np.radians(LO)
    P = np.stack([Rr * np.cos(la) * np.cos(lo), Rr * np.cos(la) * np.sin(lo), Rr * np.sin(la)], -1)
    l0, g0 = math.radians(LAT0), math.radians(LON0)
    E = np.array([-math.sin(g0), math.cos(g0), 0]); N = np.array([-math.sin(l0) * math.cos(g0), -math.sin(l0) * math.sin(g0), math.cos(l0)])
    U = np.array([math.cos(l0) * math.cos(g0), math.cos(l0) * math.sin(g0), math.sin(l0)])
    ROT = np.stack([N, -E, U])                                            # world x = north (right), y = west (forward), z = up
    W_ = (P @ ROT.T) * SCALE
    u = ((LO + 180) / 360 * Wc - bc[0]) / (bc[2] - bc[0]); v = 1 - ((90 - LA) / 180 * Hc - bc[1]) / (bc[3] - bc[1])
    ob = grid_mesh('Moon', W_[..., 0], W_[..., 1], W_[..., 2], u, v)
    Rn = float(sample(dem, bd, Wd, Hd, np.array(LAT0), np.array(LON0)))
    # material: LROC colour (normalised reflectance, little baked shading) -> diffuse; microrelief craters as bump (illustrative)
    m, nt = node_mat('MoonSurf'); b = nt.nodes.new('ShaderNodeBsdfDiffuse'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    b.inputs['Roughness'].default_value = 1.0
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(CACHE, 'moon_col.png')); t.interpolation = 'Cubic'
    uvn = nt.nodes.new('ShaderNodeUVMap'); nt.links.new(uvn.outputs[0], t.inputs[0])
    gain = nt.nodes.new('ShaderNodeMix'); gain.data_type = 'RGBA'; gain.blend_type = 'MULTIPLY'; gain.inputs['Factor'].default_value = 1
    gain.inputs['B'].default_value = (*([arg('--albedo', default=1.0)] * 3), 1)            # SVS colour is display-stretched; mare ~0.07, highlands ~0.15 albedo
    nt.links.new(t.outputs['Color'], gain.inputs['A']); nt.links.new(gain.outputs['Result'], b.inputs['Color'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); h = None
    for cell, depth, keep in ((arg('--crA', default=30.0), 1.0, 0.12), (arg('--crB', default=9.0), 0.8, 0.15), (3.0, 0.5, 0.12)):     # scaled metres: 3 km, 0.9 km, 0.3 km real; only a fraction of cells hold a crater
        vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 1.0 / cell; nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
        vo.inputs['Randomness'].default_value = 1.0
        rnd = nt.nodes.new('ShaderNodeTexWhiteNoise'); rnd.noise_dimensions = '3D'; nt.links.new(vo.outputs['Position'], rnd.inputs['Vector'])
        r = M(nt, 'ADD', 0.12, M(nt, 'MULTIPLY', M(nt, 'POWER', rnd.outputs['Value'], 2.0), 0.3))       # crater radius in cells
        x = M(nt, 'DIVIDE', vo.outputs['Distance'], r)
        bowl = M(nt, 'SUBTRACT', M(nt, 'POWER', M(nt, 'MINIMUM', x, 1.0), 2.0), 1.0)
        rim = M(nt, 'MULTIPLY', 0.35, M(nt, 'EXPONENT', M(nt, 'MULTIPLY', -1.0, M(nt, 'POWER', M(nt, 'DIVIDE', M(nt, 'SUBTRACT', x, 1.0), 0.3), 2.0))))
        hc = M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', M(nt, 'ADD', bowl, rim), r), depth * cell * 0.4)
        rn2 = nt.nodes.new('ShaderNodeTexWhiteNoise'); rn2.noise_dimensions = '3D'; nt.links.new(M(nt, 'ADD', 0, 0), rn2.inputs['W']) if False else None
        sh = nt.nodes.new('ShaderNodeVectorMath'); sh.operation = 'ADD'; sh.inputs[1].default_value = (17.3, -5.1, 9.7); nt.links.new(vo.outputs['Position'], sh.inputs[0])
        nt.links.new(sh.outputs[0], rn2.inputs['Vector'])
        hc = M(nt, 'MULTIPLY', hc, M(nt, 'LESS_THAN', rn2.outputs['Value'], keep))
        h = hc if h is None else M(nt, 'ADD', h, hc)
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = arg('--bump', default=0.7); bp.inputs['Strength'].default_value = 1.0
    nt.links.new(h, bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    nt.links.new(b.outputs[0], o.inputs['Surface']); ob.data.materials.append(m)
    centre = bpy.data.objects.new('MoonCentre', None); sc.collection.objects.link(centre)
    centre.location = (0, 0, -(Rn + ALT_KM * 1000) * SCALE); ob.parent = centre; ob.location = (0, 0, 0)
    # far side of the globe (beyond the patch) as a smooth low-res sphere so the limb is never open
    bpy.ops.mesh.primitive_uv_sphere_add(segments=256, ring_count=128, radius=1728000 * SCALE); sp = bpy.context.object; sp.name = 'MoonBack'
    sp.parent = centre; sp.location = (0, 0, 0); sp.data.materials.append(m)
    sv = np.array([math.cos(math.radians(SUBSOLAR[0])) * math.cos(math.radians(SUBSOLAR[1])), math.cos(math.radians(SUBSOLAR[0])) * math.sin(math.radians(SUBSOLAR[1])), math.sin(math.radians(SUBSOLAR[0]))])
    sun_w = Vector((ROT @ sv).tolist())
    print('MOON nadir radius', Rn, 'sun el at nadir', round(math.degrees(math.asin(sun_w.z)), 2), flush=True)
    return centre, sun_w

if SHOT == 'LOR':
    world_bg((0, 0, 0)); sc.view_settings.exposure = arg('--ev', default=2.0)
    centre, SUN_W = moon_patch()
    so = sun(SUN_W, arg('--sunE', default=4.0), (1.0, 0.98, 0.95)); so.parent = centre      # Sun turns with the Moon in the craft frame
    so.matrix_parent_inverse = centre.matrix_world.inverted()
    OMEGA = 1633.0 / ((1737400 + ALT_KM * 1000))                                               # rad/s, ground speed 1.63 km/s
    csm_root, csm_objs = import_glb(os.path.join(GLB, 'apollo-csm.glb'))
    lm_root, lm_objs = import_glb(os.path.join(GLB, 'apollo-lm.glb'))
    for m in {ms.material for o in csm_objs + lm_objs if o.type == 'MESH' for ms in o.material_slots if ms.material}:
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.node_tree else None
        if b and not b.inputs['Metallic'].links and b.inputs['Metallic'].default_value > 0.5 and not b.inputs['Roughness'].links:
            b.inputs['Roughness'].default_value = max(b.inputs['Roughness'].default_value, arg('--mrough', default=0.3))   # mirror metal reads black against space
    # stack frame: CSM axis +z (CM apex). Stack flies nose-forward-down: CM apex toward +Y (west), pitched 25 deg below the horizon
    stack = bpy.data.objects.new('Stack', None); sc.collection.objects.link(stack); stack.rotation_mode = 'QUATERNION'
    STACK_Q = Quaternion((0, 0, 1), math.radians(arg('--yaw', default=40.0))) @ Quaternion((1, 0, 0), math.radians(-90 + arg('--pitch', default=-20.0)))
    csm_root.parent = stack
    lm_holder = bpy.data.objects.new('LMHold', None); sc.collection.objects.link(lm_holder); lm_holder.rotation_mode = 'QUATERNION'
    lm_root.parent = lm_holder
    DOCK = 3.32 + 6.94                                        # LM tunnel top (LM z 6.94) on the CM docking ring (CSM z ~3.3), LM upside down
    def lm_pose(T):
        """LM relative to the stack frame (illustrative timing): docked until T_U, backs off at 0.3 m/s, pitches legs-down (to the
        Moon), then drops away and down toward the surface (descent compressed)."""
        T_U = SPAN[0] + 2.5; u = max(0.0, T - T_U)
        dock_q = Quaternion((1, 0, 0), math.pi)                                                    # upside down on the nose
        pos_s = Vector((0, 0, DOCK)) + Vector((0, 0, 0.35 * u))                                    # straight off the probe
        # turn to legs-down in the world (world -Z) while backing off: slerp from docked attitude to the world-upright one
        up_world_q = STACK_Q.inverted() @ Quaternion((0, 0, 1), math.radians(-60))                 # world-upright, front toward the camera side
        k = ss((u - 1.5) / 5.0); q = dock_q.slerp(up_world_q, k)
        # then fall away: in world coordinates, forward (+Y) and down (-Z), accelerating (illustrative)
        d = max(0.0, u - 4.0); fall = Vector((0, 3.0 * d + 0.25 * d * d, -(0.55 * d * d + 0.4 * d)))
        return pos_s, q, fall
    def set_time(T):
        tt = T - SPAN[0]
        centre.rotation_euler = (OMEGA * tt, 0, 0)
        stack.rotation_quaternion = STACK_Q; stack.location = (0, 0, 0)
        pos_s, q, fall = lm_pose(T)
        lm_holder.location = STACK_Q @ pos_s + fall; lm_holder.rotation_quaternion = STACK_Q @ q
        # camera: above and behind the CSM, slow drift that keeps the LM in frame as it drops
        k = ss(tt / (SPAN[1] - SPAN[0]))
        c0 = Vector(arg('--cam0', 3, [-22.0, -17.0, 5.0])); c1 = Vector(arg('--cam1', 3, [-26.0, -21.0, 9.0]))
        pos = c0.lerp(c1, k)
        tgt = Vector((0.0, 5.0, -1.5)).lerp(lm_holder.location * 0.38 + Vector((0, 2.0, -1.0)), ss((tt - 6.0) / 9.0))
        if '--tgt' in argv: tgt = Vector(arg('--tgt', 3))
        cd.lens = arg('--lens', default=28.0); aim(pos, tgt, up=Vector(arg('--up', 3, [0, 0, 1])))

# =====================================================================================================================
# LOR2: ascent stage lift-off, camera cranes up after it; CSM a point in the black sky, Earth gibbous overhead-west
# =====================================================================================================================
def moon_ground(rng):
    """Illustrative mare surface: numpy heightfield with a power-law crater population, Moon curvature, scanned regolith."""
    R_M = 1737400.0
    def craters(X, Y, Z, n, rmin, rmax, area, clear=12.0, seed=7):
        r_ = np.random.default_rng(seed)
        for _ in range(n):
            u = r_.random(); r = rmin * (rmax / rmin) ** (u ** 1.8)               # many small, few large
            cx, cy = r_.uniform(-area, area, 2)
            if math.hypot(cx, cy) < clear + r * 1.3: continue
            d = np.hypot(X - cx, Y - cy) / r
            m = d < 2.2
            if not m.any(): continue
            dd = d[m]; dep = 0.13 * r * (0.5 + 0.5 * r_.random())
            h = np.where(dd < 1.0, dep * (dd ** 4 - 1.0) + 0.04 * r, 0.04 * r * np.exp(-((dd - 1.0) / 0.2) ** 2))     # flat-floored bowls, sharp low rims
            Z[m] += h
    n1 = 1001; L1 = 200.0
    xs = np.linspace(-L1, L1, n1); X, Y = np.meshgrid(xs, xs); Z = np.zeros_like(X)
    for k, (f, a) in enumerate(((0.013, 0.35), (0.031, 0.15), (0.07, 0.06))):     # gentle swells
        ph = rng.uniform(0, 6.28, 2); Z += a * np.sin(X * f + ph[0]) * np.sin(Y * f * 1.3 + ph[1])
    craters(X, Y, Z, 2200, 0.4, 22.0, L1)
    Z -= (X ** 2 + Y ** 2) / (2 * R_M)
    near = grid_mesh('GroundNear', X, Y, Z)
    n2 = 401; L2 = 3000.0
    xs = np.linspace(-L2, L2, n2); X2, Y2 = np.meshgrid(xs, xs); Z2 = np.zeros_like(X2)
    for k, (f, a) in enumerate(((0.002, 6.0), (0.006, 2.0))):
        ph = rng.uniform(0, 6.28, 2); Z2 += a * np.sin(X2 * f + ph[0]) * np.sin(Y2 * f * 1.2 + ph[1])
    craters(X2, Y2, Z2, 500, 15.0, 160.0, L2, clear=220.0, seed=11)
    inner = np.clip((np.maximum(abs(X2), abs(Y2)) - 150.0) / 60.0, 0, 1)
    Z2 = Z2 * inner - (X2 ** 2 + Y2 ** 2) / (2 * R_M) - 0.25
    far = grid_mesh('GroundFar', X2, Y2, Z2)
    m, nt, b, mix = scan_mat('Regolith', asset('moon_01'), 2.0, (0.55, 0.55, 0.55), 0.9, disp='Disp.png', bump=0.15)
    # second scan at another scale breaks the tiling
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 11.0,) * 3
    mp.inputs['Rotation'].default_value = (0, 0, 0.7); nt.links.new(tc.outputs['Object'], mp.inputs[0])
    t2 = nt.nodes.new('ShaderNodeTexImage'); t2.image = bpy.data.images.load(os.path.join(asset('moon_02'), 'Diffuse.jpg')); nt.links.new(mp.outputs[0], t2.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.02; nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    mx2 = nt.nodes.new('ShaderNodeMix'); mx2.data_type = 'RGBA'; nt.links.new(nz.outputs['Fac'], mx2.inputs['Factor'])
    nt.links.new(mix.outputs['Result'], mx2.inputs['A'])
    m2 = nt.nodes.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'; m2.inputs['Factor'].default_value = 1; m2.inputs['B'].default_value = (0.5, 0.5, 0.5, 1)
    nt.links.new(t2.outputs['Color'], m2.inputs['A']); nt.links.new(m2.outputs['Result'], mx2.inputs['B'])
    hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = 0.15     # lunar regolith: near-neutral grey
    nt.links.new(mx2.outputs['Result'], hs.inputs['Color']); nt.links.new(hs.outputs['Color'], b.inputs['Base Color'])
    near.data.materials.append(m); far.data.materials.append(m)
    def zat(x, y):
        i = int(round((x + L1) / (2 * L1) * (n1 - 1))); j = int(round((y + L1) / (2 * L1) * (n1 - 1)))
        return float(Z[min(max(j, 0), n1 - 1), min(max(i, 0), n1 - 1)])
    return zat

if SHOT == 'LOR2':
    random.seed(1969); rng = np.random.default_rng(1969)
    world_bg((0, 0, 0)); sc.view_settings.exposure = arg('--ev', default=0.8)
    SUN_D = enu(90.0, 15.0); so = sun(SUN_D, arg('--sunE', default=4.0), (1.0, 0.98, 0.95))
    zat = moon_ground(rng)
    # rocks (Antrosphere moon-rocks, Poly Haven CC0 scans)
    rocks = []
    for k in range(1, 8):
        p_ = os.path.join(ROOT, 'public', 'models', 'moon-rocks', f'moon_rock_0{k}', f'moon_rock_0{k}.gltf')
        if not os.path.exists(p_): continue
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p_)
        for o in [o for o in bpy.data.objects if o not in before and o.type == 'MESH']:
            mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
            pts = [mw @ Vector(c) for c in o.bound_box]; sz = max(max(p.x for p in pts) - min(p.x for p in pts), max(p.y for p in pts) - min(p.y for p in pts))
            cl = bpy.data.collections.new(o.name); lib.children.link(cl)
            for u in list(o.users_collection): u.objects.unlink(o)
            cl.objects.link(o); o.location -= Vector(((max(p.x for p in pts) + min(p.x for p in pts)) / 2, (max(p.y for p in pts) + min(p.y for p in pts)) / 2, (max(p.z for p in pts) + min(p.z for p in pts)) / 2))
            rocks.append((cl, sz))
    for i in range(int(arg('--rocks', default=700))):
        r = 6 + 160 * rng.random() ** 1.6; a = rng.uniform(0, 2 * math.pi); x, y = r * math.cos(a), r * math.sin(a)
        cl, sz = rocks[i % len(rocks)]; size = 0.08 + 0.9 * rng.random() ** 4
        place(cl, sz, size, x, y, zat(x, y) - size * 0.15, (rng.uniform(0, 6.3), rng.uniform(0, 6.3), rng.uniform(0, 6.3)))
    # the LM, front (ladder, -Y) toward the camera side
    lm_root, lm_objs = import_glb(os.path.join(GLB, 'apollo-lm.glb'))
    LM_Z = zat(0, 0) - 0.06            # footpads (z ~ 0 in the GLB) on the ground; the 1.7 m contact probes are hidden (they fold on landing)
    lm_root.location = (0, 0, LM_Z); lm_root.rotation_euler = (0, 0, math.radians(arg('--lmyaw', default=150.0)))
    bpy.context.view_layer.update()
    for o in lm_objs:
        if o.type == 'MESH' and max((o.matrix_world @ Vector(c)).z for c in o.bound_box) < LM_Z + 0.02: o.hide_render = True
    asc = find(lm_objs, 'pivot_ascent_stage'); asc_rest = asc.location.copy()
    T_L = SPAN[0] + 0.7; A_NET = 15600.0 / 4900.0 - 1.62
    def h_asc(T): u = max(0.0, T - T_L); return 0.5 * A_NET * u * u
    # foil shreds and dust blown out of the descent-stage top at staging (no air: straight ballistic paths, lunar g)
    fm = bpy.data.materials.new('Foil'); fm.use_nodes = True; fb = next(n for n in fm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    fb.inputs['Base Color'].default_value = (0.95, 0.62, 0.2, 1); fb.inputs['Metallic'].default_value = 1.0; fb.inputs['Roughness'].default_value = 0.25
    fm2 = bpy.data.materials.new('FoilBlack'); fm2.use_nodes = True; fb2 = next(n for n in fm2.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    fb2.inputs['Base Color'].default_value = (0.03, 0.03, 0.03, 1); fb2.inputs['Roughness'].default_value = 0.4
    flakes = []
    for i in range(int(arg('--flakes', default=600))):
        bpy.ops.mesh.primitive_plane_add(size=1); f = bpy.context.object; s_ = rng.uniform(0.04, 0.22); f.scale = (s_, s_ * rng.uniform(0.3, 1.0), 1)
        f.data.materials.append(fm if rng.random() < 0.7 else fm2)
        a = rng.uniform(0, 2 * math.pi); el = rng.uniform(-0.2, 0.9); sp = rng.uniform(2.0, 11.0)
        v = Vector((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el))) * sp
        p0 = Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, LM_Z + 3.3 + rng.uniform(0, 0.4)))
        w = Vector(rng.normal(0, 8.0, 3)); t0 = T_L + rng.uniform(0.0, 0.25)
        flakes.append((f, p0, v, w, t0))
    # ignition: the hypergolic APS exhaust is nearly invisible in vacuum; only a brief warm light on the descent-stage top
    gl = bpy.data.lights.new('APSFlash', 'POINT'); gl.color = (1.0, 0.6, 0.3); gl.shadow_soft_size = 0.4
    glow = bpy.data.objects.new('APSFlash', gl); sc.collection.objects.link(glow)
    # Earth: 1.9 deg disc at az 270 / el 66.5 (as from Tranquility), lit by the same Sun -> its true phase. Americas / Pacific face us.
    EARTH_D = 60000.0; er = EARTH_D * math.tan(math.radians(1.9 / 2))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=er); earth = bpy.context.object; earth.name = 'Earth'
    earth.location = enu(270.0, 66.5) * EARTH_D
    em_, ent = node_mat('Earth'); eb = ent.nodes.new('ShaderNodeBsdfPrincipled'); eb.inputs['Roughness'].default_value = 0.7
    et = ent.nodes.new('ShaderNodeTexImage'); et.image = bpy.data.images.load(os.path.join(LIB, 'earth', 'tex', 'earth07.webp'))
    ct = ent.nodes.new('ShaderNodeTexImage'); ct.image = bpy.data.images.load(os.path.join(LIB, 'earth', 'tex', 'clouds8k.webp')); ct.image.colorspace_settings.name = 'Non-Color'
    tc_ = ent.nodes.new('ShaderNodeTexCoord'); ent.links.new(tc_.outputs['UV'], et.inputs[0]); ent.links.new(tc_.outputs['UV'], ct.inputs[0])
    cm = ent.nodes.new('ShaderNodeMix'); cm.data_type = 'RGBA'; cm.inputs['B'].default_value = (0.9, 0.9, 0.9, 1)
    ent.links.new(et.outputs['Color'], cm.inputs['A']); ent.links.new(ct.outputs['Color'], cm.inputs['Factor']); ent.links.new(cm.outputs['Result'], eb.inputs['Base Color'])
    eo = ent.nodes.new('ShaderNodeOutputMaterial'); ent.links.new(eb.outputs[0], eo.inputs['Surface']); earth.data.materials.append(em_)
    for p_ in earth.data.polygons: p_.use_smooth = True
    # face the sub-lunar point (lon ~ -130, Pacific/Americas; Asia stays on the night limb) toward the Moon
    to_moon = (-earth.location).normalized(); earth.rotation_mode = 'QUATERNION'
    earth.rotation_quaternion = to_moon.to_track_quat('X', 'Z') @ Quaternion((0, 0, 1), math.radians(130.0)) @ Quaternion((0, 1, 0), math.radians(-5))
    # CSM: a sunlit point (110 km up it is sub-pixel); 2 px emissive dot placed in the final frame's upper right
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1.0); dot = bpy.context.object; dot.name = 'CSMDot'
    dm, dnt = node_mat('CSMDot'); de = dnt.nodes.new('ShaderNodeEmission'); de.inputs['Strength'].default_value = arg('--dotE', default=60.0)
    do_ = dnt.nodes.new('ShaderNodeOutputMaterial'); dnt.links.new(de.outputs[0], do_.inputs['Surface']); dot.data.materials.append(dm); dot.visible_shadow = False
    CAM_AZ = math.radians(arg('--camaz', default=135.0))                  # camera sits SE of the LM, looking NW
    def cam_at(T):
        u = ss((T - SPAN[0] - 0.3) / (SPAN[1] - SPAN[0] - 0.3)); h = h_asc(T)
        dist = lerp(30.0, 40.0, u); z = LM_Z + lerp(1.0, 38.0, u ** 1.5)
        x_, y_ = math.sin(CAM_AZ) * dist, math.cos(CAM_AZ) * dist
        pos = Vector((x_, y_, max(z, max(zat(x_ + dx, y_ + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)) + 1.6)))
        tgt = Vector((0, 0, LM_Z + 2.5 + h + lerp(0.0, 5.0, u)))
        return pos, tgt
    pe, te = cam_at(SPAN[1]); fwd = (te - pe).normalized(); rt = fwd.cross(Vector((0, 0, 1))).normalized(); up_ = rt.cross(fwd)
    ddir = (fwd + rt * math.tan(math.radians(13)) + up_ * math.tan(math.radians(9))).normalized()
    dot.location = ddir * 20000.0; dot.scale = (20000.0 * 0.00045,) * 3
    def set_time(T):
        h = h_asc(T); asc.location = asc_rest + Vector((0, 0, h))
        for f, p0, v, w, t0 in flakes:
            u = T - t0
            if u <= 0: f.location = p0; f.hide_render = True; continue
            f.hide_render = False; p = p0 + v * u + Vector((0, 0, -0.81 * u * u))
            if p.z < LM_Z - 1.6: p.z = LM_Z - 1.6
            f.location = p; f.rotation_euler = tuple(w * u)
        glow.location = (0, 0, LM_Z + h + 2.9); gl.energy = 0.0 if T < T_L else 3000.0 * max(0.0, 1.0 - (T - T_L) / 1.2)
        pos, tgt = cam_at(T); cd.lens = arg('--lens', default=30.0); aim(pos, tgt)

# =====================================================================================================================
# URAL: the charred Voskhod 2 sphere in deep snow, night, moonlight through the pines
# =====================================================================================================================
def char_mat():
    m, nt = node_mat('Char'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 3.0; n1.inputs['Detail'].default_value = 10; n1.inputs['Roughness'].default_value = 0.65
    nt.links.new(tc.outputs['Object'], n1.inputs['Vector'])
    # streaks: noise stretched along the sphere's axis (plasma flow during re-entry)
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (9.0, 9.0, 1.2); nt.links.new(tc.outputs['Object'], mp.inputs[0])
    n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 2.0; n2.inputs['Detail'].default_value = 6; nt.links.new(mp.outputs[0], n2.inputs['Vector'])
    cr = nt.nodes.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements
    e[0].position = 0.35; e[0].color = (0.03, 0.025, 0.02, 1); e[1].position = 0.75; e[1].color = (0.17, 0.10, 0.055, 1)
    el = e.new(0.88); el.color = (0.42, 0.41, 0.39, 1)                       # a few silvery patches where the skin survived
    mix = M(nt, 'ADD', M(nt, 'MULTIPLY', n1.outputs['Fac'], 0.55), M(nt, 'MULTIPLY', n2.outputs['Fac'], 0.45))
    nt.links.new(mix, cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.75
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = 0.004; nt.links.new(n1.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    nt.links.new(b.outputs[0], o.inputs['Surface']); return m

def nylon(name, col, sheen=0.35):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = 0.6
    tr = nt.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs['Color'].default_value = (*col, 1)
    mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = sheen
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    return m, nt, b

def poly(name, pts, r, mat):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 1
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); o.data.materials.append(mat); return o

if SHOT == 'URAL':
    random.seed(1965); rng = np.random.default_rng(1965)
    sc.view_settings.exposure = arg('--ev', default=3.3); sc.view_settings.look = 'AgX - Medium High Contrast'
    MOON_D = enu(143.0, 16.0)
    # sky: moonlit blue (Nishita sky with the Moon as its 'sun', scaled to moonlight) + real stars
    w = bpy.data.worlds.new('Night'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    sky = wn.nodes.new('ShaderNodeTexSky'); types = [i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]
    sky.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in types else 'NISHITA'
    sky.sun_elevation = math.radians(16.0); sky.sun_rotation = math.radians(143.0); sky.sun_disc = False; sky.aerosol_density = 1.0
    env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(CACHE, 'ural_sky.hdr')); env.interpolation = 'Cubic'
    a1 = wn.nodes.new('ShaderNodeMix'); a1.data_type = 'RGBA'; a1.blend_type = 'MULTIPLY'; a1.inputs['Factor'].default_value = 1
    nt = wn; nt.links.new(sky.outputs[0], a1.inputs['A']); a1.inputs['B'].default_value = (*([arg('--skyk', default=0.006)] * 3), 1)
    a2 = wn.nodes.new('ShaderNodeMix'); a2.data_type = 'RGBA'; a2.blend_type = 'ADD'; a2.inputs['Factor'].default_value = 1
    st = wn.nodes.new('ShaderNodeMix'); st.data_type = 'RGBA'; st.blend_type = 'MULTIPLY'; st.inputs['Factor'].default_value = 1; st.inputs['B'].default_value = (*([arg('--stars', default=0.25)] * 3), 1)
    nt.links.new(env.outputs[0], st.inputs['A']); nt.links.new(a1.outputs['Result'], a2.inputs['A']); nt.links.new(st.outputs['Result'], a2.inputs['B'])
    # the Moon's disc in the sky (0.52 deg), for any reflection / glimpse between the trunks
    bgn = wn.nodes.new('ShaderNodeBackground'); wo = wn.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(a2.outputs['Result'], bgn.inputs[0]); nt.links.new(bgn.outputs[0], wo.inputs[0])
    so = sun(MOON_D, arg('--moonE', default=0.06), (0.78, 0.86, 1.0), angle=0.52, name='Moon')
    # snow ground: undulating drifts, the sphere's crater with a pushed-up rim
    n1 = 601; L1 = 150.0
    xs = np.linspace(-L1, L1, n1); X, Y = np.meshgrid(xs, xs); Z = np.zeros_like(X)
    for f, a in ((0.02, 0.6), (0.07, 0.25), (0.23, 0.06)):
        ph = rng.uniform(0, 6.28, 2); Z += a * np.sin(X * f + ph[0]) * np.sin(Y * f * 1.27 + ph[1])
    SR = 1.15; SINK = 0.5                                                      # sphere radius, depth sunk into the snow
    d = np.hypot(X, Y); Z += 0.35 * np.exp(-((d - SR * 1.05) / 0.45) ** 2) - np.where(d < SR, 0.25, 0)
    ground = grid_mesh('Snow', X, Y, Z)
    def zat(x, y):
        i = int(round((x + L1) / (2 * L1) * (n1 - 1))); j = int(round((y + L1) / (2 * L1) * (n1 - 1))); return float(Z[j, i])
    sm, snt, sb, smix = scan_mat('SnowMat', asset('snow_03'), 2.5, (1.0, 1.0, 1.0), 0.45, disp='Disp.png', bump=0.03)
    for k, v in (('Subsurface Weight', 0.25),):
        if k in sb.inputs: sb.inputs[k].default_value = v
    if 'Subsurface Radius' in sb.inputs: sb.inputs['Subsurface Radius'].default_value = (0.4, 0.6, 1.0)
    # sparkle: rare tiny glints (ice crystals)
    gl_ = snt.nodes.new('ShaderNodeTexVoronoi'); gl_.inputs['Scale'].default_value = 300.0; tcs = snt.nodes.new('ShaderNodeTexCoord'); snt.links.new(tcs.outputs['Object'], gl_.inputs['Vector'])
    sm_mix = snt.nodes.new('ShaderNodeMix'); sm_mix.data_type = 'RGBA'; sm_mix.inputs['Factor'].default_value = 0.8; sm_mix.inputs['B'].default_value = (0.86, 0.88, 0.92, 1)
    snt.links.new(smix.outputs['Result'], sm_mix.inputs['A']); snt.links.new(sm_mix.outputs['Result'], sb.inputs['Base Color'])      # night snow: smooth, few dark grains
    ground.data.materials.append(sm)
    # trees: Poly Haven scans with snow on their up-facing parts, trunks sunk into the snow
    pines = variants('pine_tree_01', snow=1.0); firs = variants('fir_tree_01', snow=1.0); saps = variants('fir_sapling_medium', snow=1.0) + variants('pine_sapling_medium', snow=1.0)
    dead = variants('dead_tree_trunk', snow=0.7); stumps = variants('tree_stump_01', snow=1.2)
    CAM0 = Vector((-10.0, -2.2, 0)); CAM1 = Vector((-7.4, -1.6, 0))
    MD = Vector((MOON_D.x, MOON_D.y, 0)).normalized()
    def clear(x, y, rad):
        if math.hypot(x, y) < rad: return False
        # a glade opening toward the Moon (SE): without it the 15-20 m pines shade the whole clearing (shadows ~60 m long)
        t = x * MD.x + y * MD.y; lat = abs(-x * MD.y + y * MD.x)
        if -4 < t < 75 and lat < 7 + 0.12 * t: return False
        # keep the camera's sight line open
        v = Vector((x, y, 0)) - CAM0; dirv = (-CAM0).normalized(); t = v.dot(dirv)
        if -3 < t < CAM0.length + 1 and (v - dirv * t).length < 1.8 + 0.12 * max(t, 0): return False
        return True
    def scatter(kinds, n, rmin, rmax, hr, sink=0.6):
        for _ in range(n):
            for _try in range(30):
                r = math.sqrt(rng.uniform(rmin ** 2, rmax ** 2)); a = rng.uniform(0, 2 * math.pi); x, y = r * math.cos(a), r * math.sin(a)
                if clear(x, y, rmin): break
            else: continue
            cl, h0 = kinds[rng.integers(len(kinds))]; h = rng.uniform(*hr)
            place(cl, h0, h, x, y, zat(x, y) - sink)
    # three tall pines behind the sphere carry the canopy
    CHUTE_TREES = [(5.5, 3.2, 9.0), (8.5, -0.6, 11.0), (9.5, 5.2, 8.0)]
    for x, y, h in CHUTE_TREES:
        cl, h0 = pines[0]; place(cl, h0, h, x, y, zat(x, y) - 0.6)
    TREES = arg('--trees', default=1.0)
    scatter(pines + firs + firs, int(260 * TREES), 6.0, 45.0, (12, 22))
    scatter(pines + firs + firs, int(900 * TREES), 45.0, 140.0, (14, 24))
    scatter(saps, int(160 * TREES), 3.5, 40.0, (1.2, 4.0), 0.3)
    scatter(stumps, int(25 * TREES), 4.0, 35.0, (0.5, 1.2), 0.2); scatter(dead, int(20 * TREES), 16.0, 45.0, (0.6, 2.0), 0.3)
    # the descent sphere: no airlock (jettisoned), parachute hatch blown, charred
    vroot, vobjs = import_glb(os.path.join(GLB, 'voskhod2.glb'))
    for nm in ('Instrument module (PA)', 'Airlock mount (hatch axis frame)', 'pivot_hatch_Parachute'):
        live = [o for o in bpy.data.objects if o in set(vobjs)] if False else None
        drop(find([o for o in bpy.data.objects], nm))
    vobjs = [o for o in vroot.children_recursive]
    bpy.context.view_layer.update()
    skin = [o for o in vobjs if o.type == 'MESH' and o.name.startswith('SA outer skin')]
    pts = [o.matrix_world @ Vector(c) for o in skin for c in o.bound_box]
    SC = Vector(((max(p.x for p in pts) + min(p.x for p in pts)) / 2, (max(p.y for p in pts) + min(p.y for p in pts)) / 2, (max(p.z for p in pts) + min(p.z for p in pts)) / 2))
    print('SPHERE centre', SC, 'radius', (max(p.z for p in pts) - min(p.z for p in pts)) / 2, flush=True)
    CH = char_mat(); keep_inside = ('Cabin', 'Couch', 'Berkut', 'Elbrus', 'Instrument panel', 'Globus', 'Panel', 'KP-55', 'Helmet', 'Suit', 'Radio', 'Silver-zinc', 'Equipment', 'Inside cine', '16 mm', 'Cabin lining', 'Heat shield, cut')
    for o in vobjs:
        if o.type == 'MESH' and ('cut face' in o.name or o.name.startswith('_cutaway')): o.hide_render = True
        if o.type != 'MESH' or o.name.startswith(keep_inside): continue
        for ms in o.material_slots:
            if ms.material and 'glass' not in ms.material.name.lower() and 'lens' not in ms.material.name.lower(): ms.material = CH
    holder = bpy.data.objects.new('Sphere', None); sc.collection.objects.link(holder); vroot.parent = holder; vroot.location = -SC
    holder.location = (0, 0, zat(0, 0) + SR - SINK); holder.rotation_euler = (math.radians(12), math.radians(-7), math.radians(arg('--sphyaw', default=20.0)))
    bpy.context.view_layer.update()
    HATCH = holder.matrix_world @ (vroot.matrix_local @ Vector((0.0, -0.22, 4.25)))       # the open parachute-hatch mouth (GLB coordinates)
    # canopy dropped onto the crowns: a short cloth simulation against crown/trunk proxies (ellipsoids + cylinders) and the snow
    CC = Vector((7.6, 2.4)); RC = arg('--rc', default=7.5)
    bpy.ops.mesh.primitive_circle_add(vertices=112, radius=RC, fill_type='NGON', location=(CC.x, CC.y, 13.5)); can = bpy.context.object; can.name = 'Canopy'
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.poke(); bpy.ops.mesh.subdivide(number_cuts=5); bpy.ops.object.mode_set(mode='OBJECT')
    for v in can.data.vertices: v.co.z += 0.03 * math.sin(v.co.x * 2.1) * math.cos(v.co.y * 1.7)
    proxies = []
    for x, y, h in CHUTE_TREES:
        top = zat(x, y) - 0.6 + h
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1.0, location=(x, y, top - 1.6)); e = bpy.context.object; e.scale = (2.0, 2.0, 1.7)
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.18, depth=h, location=(x, y, top - h / 2)); c = bpy.context.object
        for k in range(4):                                                     # a few branch tiers below the crown
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1.0, location=(x + rng.normal(0, 0.3), y + rng.normal(0, 0.3), top - 3.2 - 1.4 * k)); t_ = bpy.context.object
            t_.scale = (1.6 - 0.15 * k, 1.6 - 0.15 * k, 0.5); proxies.append(t_)
        proxies += [e, c]
    bpy.ops.mesh.primitive_plane_add(size=60, location=(CC.x, CC.y, zat(CC.x, CC.y) + 0.05)); proxies.append(bpy.context.object)
    for o in proxies:
        o.modifiers.new('col', 'COLLISION'); o.collision.thickness_outer = 0.06; o.collision.cloth_friction = 30; o.hide_render = True
    cm_ = can.modifiers.new('cloth', 'CLOTH'); cs = cm_.settings; cs.quality = 6; cs.mass = 0.15; cs.tension_stiffness = 12; cs.compression_stiffness = 12
    cs.bending_stiffness = 0.05; cs.air_damping = 2.0; cm_.collision_settings.distance_min = 0.03; cm_.collision_settings.use_self_collision = False
    pc = cm_.point_cache; pc.frame_start = 1; pc.frame_end = 120
    for f_ in range(1, int(arg('--simf', default=100)) + 1): sc.frame_set(f_)
    dg = bpy.context.evaluated_depsgraph_get(); me_ = bpy.data.meshes.new_from_object(can.evaluated_get(dg))
    can.modifiers.clear(); can.data = me_; sc.frame_set(1)
    for p_ in can.data.polygons: p_.use_smooth = True
    for o in proxies: bpy.data.objects.remove(o, do_unlink=True)
    bpy.context.view_layer.update()
    sol = can.modifiers.new('t', 'SOLIDIFY'); sol.thickness = 0.01
    nm_, nnt, nb = nylon('Canopy', (0.85, 0.3, 0.07)); 
    tcn = nnt.nodes.new('ShaderNodeTexCoord'); sepn = nnt.nodes.new('ShaderNodeSeparateXYZ'); nnt.links.new(tcn.outputs['Object'], sepn.inputs[0])
    ang = M(nnt, 'ARCTAN2', M(nnt, 'SUBTRACT', sepn.outputs['Y'], CC.y), M(nnt, 'SUBTRACT', sepn.outputs['X'], CC.x))
    gore = M(nnt, 'MODULO', M(nnt, 'FLOOR', M(nnt, 'MULTIPLY', M(nnt, 'ADD', ang, math.pi), 28 / (2 * math.pi))), 2.0)
    gm = nnt.nodes.new('ShaderNodeMix'); gm.data_type = 'RGBA'; gm.inputs['A'].default_value = (0.8, 0.28, 0.06, 1); gm.inputs['B'].default_value = (0.75, 0.74, 0.7, 1)
    nnt.links.new(gore, gm.inputs['Factor']); nnt.links.new(gm.outputs['Result'], nb.inputs['Base Color'])
    can.data.materials.append(nm_)
    # suspension lines from the canopy skirt down to the hatch, sagging and snagging on branches
    lm_ = bpy.data.materials.new('Lines'); lm_.use_nodes = True; lb = next(n for n in lm_.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); lb.inputs['Base Color'].default_value = (0.6, 0.55, 0.45, 1)
    bm_ = bmesh.new(); bm_.from_mesh(can.data); rim = [can.matrix_world @ v.co for v in bm_.verts if v.is_boundary]; bm_.free()
    rim.sort(key=lambda p: math.atan2(p.y - CC.y, p.x - CC.x))
    for k in range(18):
        A = rim[int(k * len(rim) / 18)]; B_ = HATCH + Vector(rng.normal(0, 0.03, 3)); pts = []; sag = 0.4 + 0.9 * rng.random()
        for t in np.linspace(0, 1, 16):
            p = A.lerp(B_, t); p.z = max(p.z - math.sin(math.pi * t) * sag, zat(p.x, p.y) + 0.03); pts.append(tuple(p))
        poly(f'Line{k}', pts, 0.006, lm_)
    poly('Riser', [tuple(HATCH), tuple(HATCH + Vector((0.6, 0.1, 0.4)))], 0.02, lm_)
    # cold air: thin ground haze catching the moonlight (height falloff)
    bpy.ops.mesh.primitive_cube_add(size=1); hz = bpy.context.object; hz.name = 'Haze'; hz.scale = (240, 240, 30); hz.location = (0, 0, 14.0)
    hm, hnt = node_mat('Haze'); pv = hnt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (0.85, 0.9, 1.0, 1); pv.inputs['Anisotropy'].default_value = 0.5
    tch = hnt.nodes.new('ShaderNodeTexCoord'); sh_ = hnt.nodes.new('ShaderNodeSeparateXYZ'); hnt.links.new(tch.outputs['Object'], sh_.inputs[0])
    zz = M(hnt, 'ADD', M(hnt, 'MULTIPLY', sh_.outputs['Z'], 30.0), 14.0)                  # world height
    den = M(hnt, 'MULTIPLY', M(hnt, 'EXPONENT', M(hnt, 'MULTIPLY', zz, -1 / 6.0)), arg('--haze', default=0.012))
    edge = M(hnt, 'MULTIPLY', M(hnt, 'SUBTRACT', 1.0, M(hnt, 'POWER', M(hnt, 'MULTIPLY', M(hnt, 'MAXIMUM', M(hnt, 'ABSOLUTE', sh_.outputs['X']), M(hnt, 'ABSOLUTE', sh_.outputs['Y'])), 2.0), 8.0)), 1.0)
    hnt.links.new(M(hnt, 'MULTIPLY', den, M(hnt, 'MAXIMUM', edge, 0.0)), pv.inputs['Density'])
    ho = hnt.nodes.new('ShaderNodeOutputMaterial'); hnt.links.new(pv.outputs[0], ho.inputs['Volume']); hz.data.materials.append(hm)
    sc.cycles.volume_step_rate = 2.0
    def set_time(T):
        k = ss((T - SPAN[0]) / (SPAN[1] - SPAN[0]))
        c = CAM0.lerp(CAM1, k); pos = Vector((c.x, c.y, zat(c.x, c.y) + lerp(1.45, 1.3, k)))
        tgt = Vector((0.0, 0.3, zat(0, 0) + lerp(2.6, 1.9, k)))
        cd.lens = arg('--lens', default=30.0); aim(pos, tgt)

# =====================================================================================================================
# STEPPE: Soyuz 1 under a tangled, twisted canopy, far off over the Orenburg steppe
# =====================================================================================================================
if SHOT == 'STEPPE':
    random.seed(1967); rng = np.random.default_rng(1967)
    sc.view_settings.exposure = arg('--ev', default=-1.6)
    SUN_AZ = 98.0; HDR_U = 0.599                                             # sun pixel of scythian_tombs_puresky (measured on the 1k file, el 13.4 deg)
    w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; wn = w.node_tree
    for n in list(wn.nodes): wn.nodes.remove(n)
    tc = wn.nodes.new('ShaderNodeTexCoord'); mp = wn.nodes.new('ShaderNodeMapping'); env = wn.nodes.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(os.path.join(asset('scythian_tombs_puresky'), 'scythian_tombs_puresky.hdr')); env.interpolation = 'Cubic'
    phi_h = -(HDR_U - 0.5) * 2 * math.pi; phi_t = math.radians(90.0 - SUN_AZ)
    mp.inputs['Rotation'].default_value = (0, 0, phi_h - phi_t)
    bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = arg('--envk', default=1.0); wo = wn.nodes.new('ShaderNodeOutputWorld')
    wn.links.new(tc.outputs['Generated'], mp.inputs['Vector']); wn.links.new(mp.outputs[0], env.inputs['Vector'])
    wn.links.new(env.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], wo.inputs[0])
    so = sun(enu(SUN_AZ, 13.4), arg('--sunE', default=2.5), (1.0, 0.88, 0.72), angle=0.6)
    # steppe floor: last year's straw over dry ground, a little spring green; low rolling rises far off (no ruler-straight horizon)
    n_ = 361; L_ = 9000.0; xs = np.linspace(-L_, L_, n_); GX, GY = np.meshgrid(xs, xs); GZ = np.zeros_like(GX)
    for f, a_ in ((0.00035, 14.0), (0.0011, 5.0), (0.004, 1.2)):
        ph = rng.uniform(0, 6.28, 2); GZ += a_ * np.sin(GX * f + ph[0]) * np.sin(GY * f * 1.3 + ph[1])
    rr_ = np.hypot(GX, GY); GZ *= np.clip((rr_ - 250) / 1500, 0, 1); GZ -= rr_ ** 2 / (2 * 6371000.0)
    ground = grid_mesh('Steppe', GX, GY, GZ)
    # morning haze over the plain (aerial perspective): one volume box, density falling off with height
    bpy.ops.mesh.primitive_cube_add(size=1); hz = bpy.context.object; hz.name = 'Haze'; hz.scale = (17000, 17000, 900); hz.location = (0, 0, 420)
    hm, hnt = node_mat('Haze'); pv = hnt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (0.9, 0.92, 1.0, 1); pv.inputs['Anisotropy'].default_value = 0.6
    tch = hnt.nodes.new('ShaderNodeTexCoord'); sh_ = hnt.nodes.new('ShaderNodeSeparateXYZ'); hnt.links.new(tch.outputs['Object'], sh_.inputs[0])
    zz = M(hnt, 'ADD', M(hnt, 'MULTIPLY', sh_.outputs['Z'], 900.0), 420.0)
    hnt.links.new(M(hnt, 'MULTIPLY', M(hnt, 'EXPONENT', M(hnt, 'MULTIPLY', zz, -1 / 350.0)), arg('--haze', default=0.00012)), pv.inputs['Density'])
    ho = hnt.nodes.new('ShaderNodeOutputMaterial'); hnt.links.new(pv.outputs[0], ho.inputs['Volume']); hz.data.materials.append(hm)
    m, nt, b, mix = scan_mat('Steppe', asset('withered_grass'), 2.5, (0.45, 0.43, 0.33), 0.8)
    tcg = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.004; nz.inputs['Detail'].default_value = 6
    nt.links.new(tcg.outputs['Object'], nz.inputs['Vector'])
    gm = nt.nodes.new('ShaderNodeMix'); gm.data_type = 'RGBA'; gm.blend_type = 'MULTIPLY'
    nt.links.new(mix.outputs['Result'], gm.inputs['A']); gm.inputs['B'].default_value = (0.72, 0.85, 0.55, 1)
    nt.links.new(M(nt, 'MULTIPLY', M(nt, 'MAXIMUM', 0.0, M(nt, 'SUBTRACT', nz.outputs['Fac'], 0.45)), 2.5), gm.inputs['Factor'])
    nt.links.new(gm.outputs['Result'], b.inputs['Base Color']); ground.data.materials.append(m)
    grass = variants('grass_medium_01') + variants('grass_medium_02')
    for gcl, _ in grass:
        for o in gcl.objects:
            for ms in o.material_slots:
                mm = ms.material; bb = next((n for n in mm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if mm else None
                if bb and bb.inputs['Base Color'].links and not mm.get('straw'):
                    mm['straw'] = 1; src = bb.inputs['Base Color'].links[0].from_socket
                    hs = mm.node_tree.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Hue'].default_value = 0.40; hs.inputs['Saturation'].default_value = 0.7; hs.inputs['Value'].default_value = 1.8
                    mm.node_tree.links.new(src, hs.inputs['Color']); mm.node_tree.links.new(hs.outputs['Color'], bb.inputs['Base Color'])
    VIEW_AZ = math.radians(arg('--viewaz', default=28.0))      # Sun 70 deg to the right: side light, glow toward the right edge
    cd.dof.use_dof = True; cd.dof.focus_distance = 1600.0; cd.dof.aperture_fstop = arg('--fstop', default=2.8)
    for i in range(int(arg('--grass', default=30000))):
        r = 4.0 + 220.0 * rng.random() ** 1.6; a = VIEW_AZ + rng.normal(0, 0.45)
        x, y = math.sin(a) * r, math.cos(a) * r; cl, h0 = grass[rng.integers(len(grass))]
        place(cl, h0, rng.uniform(0.2, 0.5), x, y, -0.02)
    # the descent module (SA) of the 7K soyuz model, charred; backup-chute cover gone (the reserve deployed)
    sroot, sobjs = import_glb(os.path.join(GLB, 'soyuz7ktm.glb'))
    for nm in ('pivot_BO_separation', 'pivot_PAO_separation', '_cutaway_soyuz7ktm', 'pivot_SA_backup_chute_cover'):
        drop(find(list(bpy.data.objects), nm))
    CH = char_mat()
    for o in sroot.children_recursive:
        if o.type == 'MESH':
            for ms in o.material_slots:
                if ms.material and 'glass' not in ms.material.name.lower(): ms.material = CH
    cap = bpy.data.objects.new('Capsule', None); sc.collection.objects.link(cap); cap.rotation_mode = 'QUATERNION'
    sroot.parent = cap; sroot.location = (0, 0, -3.3)                          # SA centre ~ z 3.3 in the GLB
    # tangled reserve canopy: a twisted streamer of gores wound round the drogue's lines, flogging; line bundle to the SA top
    rig = bpy.data.objects.new('Streamer', None); sc.collection.objects.link(rig); rig.parent = cap
    NS, NA, L0, L1 = 90, 48, 9.0, 34.0                                         # lines from 1.2 m to 9 m above the SA, canopy 9..34 m
    me = bpy.data.meshes.new('Streamer'); bm = bmesh.new(); rows = []
    for i in range(NS + 1):
        t = i / NS; z = L0 + (L1 - L0) * t
        r0 = 0.25 + 1.5 * math.sin(math.pi * min(1, t * 1.15)) ** 0.8 * (1 - 0.35 * t)
        tw = 3.2 * 2 * math.pi * t
        row = []
        for j in range(NA):
            a = 2 * math.pi * j / NA
            lobe = 1 + 0.55 * math.sin(3 * a + tw) + 0.18 * math.sin(7 * a - 2 * tw)
            row.append(bm.verts.new((r0 * lobe * math.cos(a + tw * 0.3), r0 * lobe * math.sin(a + tw * 0.3), z)))
        rows.append(row)
    for i in range(NS):
        for j in range(NA):
            f = bm.faces.new((rows[i][j], rows[i][(j + 1) % NA], rows[i + 1][(j + 1) % NA], rows[i + 1][j])); f.smooth = True
    bm.to_mesh(me); bm.free(); st = bpy.data.objects.new('Streamer', me); sc.collection.objects.link(st); st.parent = rig
    sol = st.modifiers.new('t', 'SOLIDIFY'); sol.thickness = 0.01
    nm2, nnt, nb = nylon('Reserve', (0.85, 0.32, 0.07), 0.3)
    tcn = nnt.nodes.new('ShaderNodeTexCoord'); sepn = nnt.nodes.new('ShaderNodeSeparateXYZ'); nnt.links.new(tcn.outputs['Object'], sepn.inputs[0])
    ang = M(nnt, 'ADD', M(nnt, 'ARCTAN2', sepn.outputs['Y'], sepn.outputs['X']), M(nnt, 'MULTIPLY', sepn.outputs['Z'], 0.18))
    gore = M(nnt, 'MODULO', M(nnt, 'FLOOR', M(nnt, 'MULTIPLY', M(nnt, 'ADD', ang, 20.0), 8 / (2 * math.pi))), 2.0)
    gmx = nnt.nodes.new('ShaderNodeMix'); gmx.data_type = 'RGBA'; gmx.inputs['A'].default_value = (0.85, 0.3, 0.06, 1); gmx.inputs['B'].default_value = (0.82, 0.8, 0.76, 1)
    nnt.links.new(gore, gmx.inputs['Factor']); nnt.links.new(gmx.outputs['Result'], nb.inputs['Base Color'])
    st.data.materials.append(nm2)
    # flutter: animated wave deformation of the streamer (shape driven per frame through a displace modifier on a moving texture)
    tx = bpy.data.textures.new('Flog', 'CLOUDS'); tx.noise_scale = 1.6
    dsp = st.modifiers.new('flog', 'DISPLACE'); dsp.texture = tx; dsp.strength = 0.7; dsp.texture_coords = 'OBJECT'
    tco = bpy.data.objects.new('FlogCoord', None); sc.collection.objects.link(tco); dsp.texture_coords_object = tco
    dsp.direction = 'NORMAL'
    lmat = bpy.data.materials.new('SLines'); lmat.use_nodes = True; lb_ = next(n for n in lmat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); lb_.inputs['Base Color'].default_value = (0.75, 0.7, 0.6, 1)
    for k in range(10):
        a = 2 * math.pi * k / 10
        pts = [(0.05 * math.cos(a), 0.05 * math.sin(a), 1.25)]
        for t in np.linspace(0.1, 1.0, 8):
            z = 1.25 + (L0 + 0.3 - 1.25) * t; rr = 0.05 + 0.3 * t
            pts.append((rr * math.cos(a + 3 * t), rr * math.sin(a + 3 * t), z))
        o = poly(f'SLine{k}', pts, 0.012, lmat); o.parent = rig
    # drogue: small, half-collapsed, fouled in the lines just above the reserve
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1.0); dr = bpy.context.object; dr.name = 'Drogue'
    dr.scale = (1.1, 0.7, 0.9); dr.location = (0.4, 0.2, L1 + 1.2); dr.parent = rig; dr.data.materials.append(nm2)
    DIST = arg('--dist', default=1600.0); OBJ_AZ = VIEW_AZ + math.radians(4.0)
    Z0, VZ = 365.0, 38.5
    def set_time(T):
        u = T - SPAN[0]; z = Z0 - VZ * u
        cap.location = (math.sin(OBJ_AZ) * DIST + 6 * math.sin(0.4 * u), math.cos(OBJ_AZ) * DIST, z)
        cap.rotation_quaternion = Quaternion((0, 0, 1), 1.3 * u) @ Quaternion((1, 0, 0), math.radians(7) * math.sin(1.7 * u)) @ Quaternion((0, 1, 0), math.radians(5) * math.sin(1.1 * u + 1))
        rig.rotation_euler = (math.radians(3) * math.sin(2.3 * u), math.radians(4) * math.sin(1.9 * u), -2.1 * u)
        tco.location = (0, 0, -9.0 * u); tco.rotation_euler = (0, 0, 0.7 * u)
        # observer with a long lens, hand-held drift; keeps the capsule a little above centre
        tgt = Vector(cap.location) + Vector((0, 0, 9.0)); pos = Vector((0.15 * math.sin(0.7 * u), 0.1 * math.sin(0.5 * u + 1), 1.6))
        d = (tgt - pos); d.z -= d.length * math.tan(math.radians(1.2)); cd.lens = arg('--lens', default=85.0)
        aim(pos, pos + d, roll=math.radians(0.4) * math.sin(0.6 * u))

# =====================================================================================================================
if SHOT not in ('LOR', 'LOR2', 'URAL', 'STEPPE'):
    raise SystemExit('shot not built yet: ' + SHOT)

for f in FRAMES:
    if os.path.exists(f['out']): continue
    for n, fn in TV: n.outputs[0].default_value = fn(f['T'])
    set_time(f['T']); sc.render.filepath = os.path.abspath(f['out'])
    bpy.ops.render.render(write_still=True); print('WROTE', f['out'], flush=True)
