"""Aerial perspective without a volume: every surface material fades toward a haze colour with camera distance,
    out = mix(surface, emission(col * strength), 1 - exp(-density * distance))
Matches a bounded homogeneous haze volume of the same density closely for single scattering toward the camera, at ~no cost
(a 6-8 km haze cube cost ~12 s per 1080p frame on the 3060 Ti). Call after every material exists, before rendering."""
import bpy


def apply(col, strength, density, skip=('Plume', 'TDE', 'chute', 'lines')):
    n = 0
    for m in bpy.data.materials:
        if not m.use_nodes or any(m.name.startswith(s) for s in skip): continue
        nt = m.node_tree; outs = [x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL']
        if not outs: continue
        out = next((x for x in outs if x.is_active_output), outs[0])
        if not out.inputs['Surface'].links: continue
        src = out.inputs['Surface'].links[0].from_socket; L = nt.links
        cdn = nt.nodes.new('ShaderNodeCameraData')
        k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = -density; L.new(cdn.outputs['View Distance'], k.inputs[0])
        e = nt.nodes.new('ShaderNodeMath'); e.operation = 'EXPONENT'; L.new(k.outputs[0], e.inputs[0])
        f = nt.nodes.new('ShaderNodeMath'); f.operation = 'SUBTRACT'; f.inputs[0].default_value = 1.0; L.new(e.outputs[0], f.inputs[1])
        lp = nt.nodes.new('ShaderNodeLightPath'); g = nt.nodes.new('ShaderNodeMath'); g.operation = 'MULTIPLY'   # camera rays only
        L.new(f.outputs[0], g.inputs[0]); L.new(lp.outputs['Is Camera Ray'], g.inputs[1])
        em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*col, 1); em.inputs['Strength'].default_value = strength
        mx = nt.nodes.new('ShaderNodeMixShader'); L.new(g.outputs[0], mx.inputs[0]); L.new(src, mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2])
        L.new(mx.outputs[0], out.inputs['Surface']); n += 1
    print('FAKEHAZE', n, 'materials', flush=True)
