"""Real-Earth background for Blender shots: linear-HDR plates from the earth.js shader (GIBS VIIRS patches over Blue
Marble + clouds, single-scattering Rayleigh/Mie), rendered per frame in headless Chrome and laid under a transparent
Cycles film with AlphaOver. An equirect plate from near the subject lights the world.

    import earthplate as EP
    ep = EP.EarthPlates(cache_dir, res, lens_mm, sun_ecef_unit, cam_fn)   # cam_fn(t) -> (pos_km, right, up, forward) in ECEF
    ep.prepare(times, env_origin_km, env_fw, env_rt, env_up)              # renders missing plates (hash-named, never stale)
    ep.setup(scene)                                                       # world env + compositor
    ep.at(t)                                                              # per frame: load that frame's plate

Units: kilometres, Earth-centred ECEF (z = north pole, lon = atan2(y, x)). Sensor 36 mm horizontal.
Plates are named by a hash of the exact camera/sun job, so a changed camera path can never reuse an old plate."""
import bpy, hashlib, json, os, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))

class EarthPlates:
    def __init__(s, cache_dir, res, lens, sun, cam_fn, region=None):
        s.dir, s.res, s.lens, s.sun, s.cam, s.region = cache_dir, res, lens, list(sun), cam_fn, region   # region: plate.html REGIONS key (None = gulf)
        s.im = None; s.env = None

    def job(s, t):
        p, r, u, f = s.cam(t)
        j = dict(W=s.res[0], H=s.res[1], mode='persp', O=[round(x, 4) for x in p], FW=[round(x, 7) for x in f],
                 RT=[round(x, 7) for x in r], UP=[round(x, 7) for x in u], F=s.res[0] / 2 * s.lens / 18.0, SUN=[round(x, 6) for x in s.sun])
        if s.region: j['region'] = s.region
        j['out'] = os.path.join(s.dir, hashlib.sha1(json.dumps(j, sort_keys=True).encode()).hexdigest()[:20] + '.hdr')
        return j

    def prepare(s, times, env_o, env_fw, env_rt, env_up):
        os.makedirs(s.dir, exist_ok=True)
        e = dict(W=2048, H=1024, mode='equi', O=list(env_o), FW=list(env_fw), RT=list(env_rt), UP=list(env_up), F=1, SUN=s.sun)
        if s.region: e['region'] = s.region
        e['out'] = os.path.join(s.dir, 'env_' + hashlib.sha1(json.dumps(e, sort_keys=True).encode()).hexdigest()[:16] + '.hdr')
        s.env = e['out']
        jobs = [j for j in [e] + [s.job(t) for t in times] if not os.path.exists(j['out'])]
        if jobs:
            jf = os.path.join(s.dir, 'jobs.json'); json.dump(jobs, open(jf, 'w'))
            r = subprocess.run(['node', os.path.join(HERE, 'plates.mjs'), jf], capture_output=True, text=True)
            print('PLATES', r.stdout.strip()[-200:], r.stderr.strip()[-300:], flush=True)

    def setup(s, sc, env_strength=1.0):
        w = bpy.data.worlds.new('Earth'); sc.world = w; w.use_nodes = True; wn = w.node_tree
        for n in list(wn.nodes): wn.nodes.remove(n)
        env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(s.env)
        bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = env_strength
        wo = wn.nodes.new('ShaderNodeOutputWorld'); wn.links.new(env.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], wo.inputs[0])
        sc.render.film_transparent = True
        ng = bpy.data.node_groups.new('Comp', 'CompositorNodeTree'); sc.compositing_node_group = ng
        ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        rl = ng.nodes.new('CompositorNodeRLayers'); s.im = ng.nodes.new('CompositorNodeImage'); ao = ng.nodes.new('CompositorNodeAlphaOver')
        go = ng.nodes.new('NodeGroupOutput')
        ng.links.new(s.im.outputs['Image'], ao.inputs['Background']); ng.links.new(rl.outputs['Image'], ao.inputs['Foreground'])
        ng.links.new(ao.outputs[0], go.inputs[0])

    def holdout(s, sc, radius=6371.0, segments=1024):
        """Invisible Earth that occludes whatever is behind the planet (plate shows through, alpha 0)."""
        bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=segments // 2, radius=radius, location=(0, 0, 0))
        o = bpy.context.active_object; o.name = 'EarthHoldout'
        for p in o.data.polygons: p.use_smooth = True
        m = bpy.data.materials.new('Holdout'); m.use_nodes = True; nt = m.node_tree
        for n in list(nt.nodes): nt.nodes.remove(n)
        h = nt.nodes.new('ShaderNodeHoldout'); out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(h.outputs[0], out.inputs['Surface'])
        o.data.materials.append(m); o.visible_shadow = False
        return o

    def at(s, t):
        old = s.im.image; s.im.image = bpy.data.images.load(s.job(t)['out'])
        if old is not None: bpy.data.images.remove(old)
