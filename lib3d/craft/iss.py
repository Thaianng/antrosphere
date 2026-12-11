"""The International Space Station on 2 December 2025 ("full house", all 8 ports occupied), from the teardown builder
scripts/crafts/iss-station.mjs (511 parts, true metres; numbers in teardown/iss-shared/FACTS.md).

The GLB is exported by `node scripts/export-glb.mjs iss-station` -> out/glb/iss-station.glb (gitignored; the export needs
headless Chromium: if Playwright's own build is missing, point CHROMIUM at an existing chrome-headless-shell.exe).

    import iss; root, objs = iss.build()                       # outside only (interior hidden), all 8 visitors
    root, objs = iss.build(interior=True)                      # with the pressurised interior (Cupola shots, cutaways)
    root, objs = iss.build(visitors=('Soyuz MS-28',))          # keep only these visiting vehicles
    iss.group(objs, 'ISS truss')                               # a part group by name (see GROUPS)

Frame after import (glTF +Y up -> Blender +Z up): +X = velocity (toward Harmony / PMA-2), +Z = zenith (away from the
Earth), -Y = starboard (the S-side truss), so the Earth is toward -Z. Origin on Unity's axis at mid-length.
Size: ~108 m along the truss (Y), ~74 m pressurised stack (X), ~67 m solar-array height (Z).
Interior meshes carry the glTF extra "interior" on their group (21 groups, 263 of 543 meshes, ~55k of 363k polygons)."""
import bpy, os

GLB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'out', 'glb', 'iss-station.glb')
GROUPS = ('ISS arm', 'ISS columbus', 'ISS destiny', 'ISS harmony', 'ISS kibo', 'ISS node3', 'ISS ru', 'ISS truss',
          'ISS unity', 'ISS visitors')
VISITORS = ('Cargo Dragon CRS-33', 'Crew-11 Dragon Endeavour', 'Cygnus XL NG-23', 'HTV-X1', 'Progress MS-31',
            'Progress MS-32', 'Soyuz MS-27', 'Soyuz MS-28')


def _hide(o):
    for x in [o] + list(o.children_recursive):
        x.hide_render = True; x.hide_viewport = True


def group(objs, name):
    """the first object whose name is `name` (or starts with it)"""
    c = [o for o in objs if o.name == name] or [o for o in objs if o.name.startswith(name)]
    return c[0] if c else None


def tone_arrays(objs, k=(0.55, 0.49, 0.47), metallic=0.25, rough=0.42):
    """the builder's array cells (tuned for the three.js page) render about 2.3x too bright and bluish in Cycles under a
    hard Sun: real photos (ISS fly-arounds 2018, 2021) give the main wings ~RGB 80-115, warm neutral. Darken + warm the
    cell map, less metal and a bit rougher so the Sun glint doesn't wash the grid out (look-dev 11/12/2026)."""
    done = set()
    for o in objs:
        if o.type != 'MESH': continue
        for m in o.data.materials:
            if not m or m.name in done or not m.name.split('.')[0] in ('Solar array front cells', 'iROSA solar array front cells'): continue
            done.add(m.name); nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if b is None: continue
            bc = b.inputs['Base Color']
            if bc.is_linked:
                src = bc.links[0].from_socket; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
                mx.inputs['Factor'].default_value = 1.0
                ca = next(x for x in mx.inputs if x.name == 'A' and x.type == 'RGBA'); cb = next(x for x in mx.inputs if x.name == 'B' and x.type == 'RGBA')
                # tint by view angle: face-on the cells read navy-violet, toward grazing the copper interconnects show
                lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.35
                tint = nt.nodes.new('ShaderNodeMix'); tint.data_type = 'RGBA'
                ta = next(x for x in tint.inputs if x.name == 'A' and x.type == 'RGBA'); tb = next(x for x in tint.inputs if x.name == 'B' and x.type == 'RGBA')
                ta.default_value = (k[0] * 0.78, k[1] * 0.80, k[2] * 1.12, 1); tb.default_value = (k[0] * 1.25, k[1] * 0.92, k[2] * 0.72, 1)
                nt.links.new(lw.outputs['Facing'], tint.inputs['Factor'])
                nt.links.new(next(x for x in tint.outputs if x.name == 'Result' and x.type == 'RGBA'), cb)
                nt.links.new(src, ca); nt.links.new(next(x for x in mx.outputs if x.name == 'Result' and x.type == 'RGBA'), bc)
            else: bc.default_value = tuple(a * c for a, c in zip(bc.default_value[:3], k)) + (1,)
            if not b.inputs['Metallic'].is_linked: b.inputs['Metallic'].default_value = metallic
            if not b.inputs['Roughness'].is_linked: b.inputs['Roughness'].default_value = rough


def build(interior=False, visitors=VISITORS, collection=None, film_tone=True):
    if not os.path.exists(GLB):
        raise FileNotFoundError(f'{GLB}: run  node scripts/export-glb.mjs iss-station')
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(GLB))
    objs = [o for o in bpy.data.objects if o not in before]
    root = next(o for o in objs if o.parent is None and o.type == 'EMPTY')
    col = collection or bpy.context.scene.collection
    for o in objs:                         # the importer links into the active collection: make sure the scene sees it
        if not any(o.name in c.objects for c in [bpy.context.scene.collection] + list(bpy.context.scene.collection.children_recursive)):
            col.objects.link(o)
    if not interior:
        for o in objs:
            if o.get('interior'): _hide(o)
    keep = set(visitors or ())
    for v in VISITORS:
        if v not in keep:
            g = group(objs, v)
            if g: _hide(g)
    if film_tone: tone_arrays(objs)
    return root, objs
