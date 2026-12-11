"""Re-entry effects for a station breaking up (CDKG-07 ISS_RE, illustration).

    import re_fx; FX = re_fx.build(piv, objs, scene); ... per frame: FX.at(T, piv)

Everything lives in the station frame (piv: +X = velocity, +Z = zenith). Times are film seconds (CDKG-07 voice):
  440.0-443.8  the tug's engines burn (plume from the forward Dragon-like vehicle, exhaust ahead along +X = retrograde thrust)
  442.0-447.0  heating rises: orange emission on every surface, a plasma sheath (emission volume) ahead and a wake behind
  445.6-449.0  the outboard truss + arrays tear off one by one and fall back (drag, illustrative 3-12 m/s^2)
  445.8-451.0  burning fragments stream back along the wake
Scales are for the picture, not a simulation: the label/card says "minh hoạ"."""
import bpy, math, random
from mathutils import Vector, Matrix, Quaternion


def ss(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)


def _link(o, sc, parent):
    sc.collection.objects.link(o); o.parent = parent; return o


def _emit_mat(name, col, strength, alpha_grad=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*col, 1); em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    return m, em


def _cone(name, r0, r1, length, verts=48):
    """open cone along +X from x=0 (radius r0) to x=length (radius r1)"""
    me = bpy.data.meshes.new(name); V = []; F = []
    for i in range(verts):
        a = 2 * math.pi * i / verts; c, s = math.cos(a), math.sin(a)
        V += [(0.0, r0 * c, r0 * s), (length, r1 * c, r1 * s)]
    for i in range(verts):
        j = (i + 1) % verts; F.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
    F.append(tuple(2 * i for i in range(verts))[::-1]); F.append(tuple(2 * i + 1 for i in range(verts)))
    me.from_pydata(V, [], F); me.update(); return me


class FX:
    def __init__(self, piv, objs, sc):
        self.sc = sc; rnd = random.Random(7)
        # --- heat glow on every station material: Surface = original + Emission(orange) * h
        self.glow = []; seen = set()
        for o in objs:
            if o.type != 'MESH': continue
            for m in o.data.materials:
                if not m or m.name in seen or not m.use_nodes: continue
                seen.add(m.name); nt = m.node_tree
                out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None) or \
                      next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
                if out is None or not out.inputs['Surface'].is_linked: continue
                src = out.inputs['Surface'].links[0].from_socket
                em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1.0, 0.36, 0.09, 1)
                em.inputs['Strength'].default_value = 0.0
                add = nt.nodes.new('ShaderNodeAddShader')
                nt.links.new(src, add.inputs[0]); nt.links.new(em.outputs[0], add.inputs[1]); nt.links.new(add.outputs[0], out.inputs['Surface'])
                self.glow.append(em)
        # --- tug plume (ahead of the forward vehicle, exhaust along +X)
        me = _cone('TugPlume', 1.2, 9.0, 34.0)
        self.plume = _link(bpy.data.objects.new('TugPlume', me), sc, piv); self.plume.location = (29.5, 0, 0)
        m = bpy.data.materials.new('TugPlume'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); tr = nt.nodes.new('ShaderNodeBsdfTransparent')
        mx = nt.nodes.new('ShaderNodeMixShader'); tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ')
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.0; mr.inputs['From Max'].default_value = 34.0
        mr.inputs['To Min'].default_value = 0.3; mr.inputs['To Max'].default_value = 0.0
        lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.6
        mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
        nt.links.new(tc.outputs['Object'], sp.inputs[0]); nt.links.new(sp.outputs['X'], mr.inputs['Value'])
        inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
        nt.links.new(lw.outputs['Facing'], inv.inputs[1])
        nt.links.new(mr.outputs['Result'], mul.inputs[0]); nt.links.new(inv.outputs[0], mul.inputs[1])
        self.plume_k = nt.nodes.new('ShaderNodeMath'); self.plume_k.operation = 'MULTIPLY'; self.plume_k.inputs[1].default_value = 0.0
        nt.links.new(mul.outputs[0], self.plume_k.inputs[0])
        em.inputs['Color'].default_value = (1.0, 0.72, 0.45, 1); em.inputs['Strength'].default_value = 3.0
        nt.links.new(self.plume_k.outputs[0], mx.inputs['Fac']); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], out.inputs['Surface']); me.materials.append(m)
        # --- plasma: one emission volume, a cone from just ahead of the station (+40 m) back along the wake (-X)
        L = 700.0
        me = _cone('Plasma', 34.0, 130.0, L, 64)
        self.plasma = _link(bpy.data.objects.new('Plasma', me), sc, piv)
        self.plasma.location = (40.0, 0, 0); self.plasma.rotation_mode = 'XYZ'; self.plasma.rotation_euler = (0, 0, math.pi)  # now runs toward -X
        m = bpy.data.materials.new('Plasma'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
        tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
        def M(op, a, b=None, clamp=False):
            n = nt.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
            for i, v in enumerate((a, b)):
                if v is None: continue
                if isinstance(v, (int, float)): n.inputs[i].default_value = v
                else: nt.links.new(v, n.inputs[i])
            return n.outputs[0]
        x = sp.outputs['X']; back = M('DIVIDE', x, L)                                     # 0 at the nose .. 1 at the tail
        cy = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(sp.outputs['Y'], cy.inputs['Y']); nt.links.new(sp.outputs['Z'], cy.inputs['Z'])
        ln = nt.nodes.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; nt.links.new(cy.outputs[0], ln.inputs[0])
        rad = M('ADD', M('MULTIPLY', back, 96.0), 34.0); rr = M('DIVIDE', ln.outputs['Value'], rad)
        radial = M('POWER', M('SUBTRACT', 1.0, rr, True), 3.0)
        core = M('POWER', M('SUBTRACT', 1.0, M('MULTIPLY', rr, 1.7), True), 2.0)       # hot narrow core
        along = M('POWER', M('SUBTRACT', 1.0, back, True), 2.4)
        nose = M('SUBTRACT', 1.0, M('MULTIPLY', M('ABSOLUTE', M('SUBTRACT', x, 40.0)), 1.0 / 90.0), True)  # bright cap round the station
        sc_ = nt.nodes.new('ShaderNodeMapping'); sc_.inputs['Scale'].default_value = (0.005, 0.1, 0.1); nt.links.new(tc.outputs['Object'], sc_.inputs['Vector'])
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.0; nz.inputs['Detail'].default_value = 6.0
        nz.inputs['Roughness'].default_value = 0.6; nt.links.new(sc_.outputs[0], nz.inputs['Vector'])
        self.nz_map = sc_
        mrn = nt.nodes.new('ShaderNodeMapRange'); mrn.inputs['From Min'].default_value = 0.42; mrn.inputs['From Max'].default_value = 0.72
        nt.links.new(nz.outputs['Fac'], mrn.inputs['Value'])
        streak = M('POWER', mrn.outputs['Result'], 2.0)
        dens = M('ADD', M('MULTIPLY', M('MULTIPLY', radial, along), M('ADD', M('MULTIPLY', streak, 2.5), 0.1)),
                 M('ADD', M('MULTIPLY', core, M('MULTIPLY', along, 1.4)), M('MULTIPLY', M('MULTIPLY', nose, nose), M('MULTIPLY', radial, 0.5))))
        self.plasma_k = nt.nodes.new('ShaderNodeMath'); self.plasma_k.operation = 'MULTIPLY'; self.plasma_k.inputs[1].default_value = 0.0
        nt.links.new(dens, self.plasma_k.inputs[0])
        cr = nt.nodes.new('ShaderNodeValToRGB'); E = cr.color_ramp.elements
        E[0].position = 0.0; E[0].color = (1.0, 0.62, 0.28, 1); E[1].position = 1.0; E[1].color = (0.70, 0.12, 0.38, 1)
        e = E.new(0.15); e.color = (1.0, 0.36, 0.06, 1); e = E.new(0.5); e.color = (0.95, 0.18, 0.10, 1)
        nt.links.new(back, cr.inputs['Fac'])
        nt.links.new(cr.outputs['Color'], em.inputs['Color']); nt.links.new(self.plasma_k.outputs[0], em.inputs['Strength'])
        nt.links.new(em.outputs[0], out.inputs['Volume']); me.materials.append(m)
        # --- orange light from the shock ahead of the station
        ld = bpy.data.lights.new('Shock', 'POINT'); ld.color = (1.0, 0.45, 0.15); ld.shadow_soft_size = 25.0; ld.energy = 0.0
        self.light = _link(bpy.data.objects.new('Shock', ld), sc, piv); self.light.location = (48.0, 0, 6.0)
        # --- the outboard truss + arrays: tear off in turn
        self.parts = []
        for nm in ('Port SARJ', 'Starboard SARJ'):
            sarj = next((o for o in objs if o.name == nm), None)
            if sarj is None: continue
            for i, c in enumerate(sorted(sarj.children, key=lambda o: o.name)):
                self.parts.append(dict(o=c, t0=445.6 + rnd.uniform(0.0, 3.2), a=rnd.uniform(3.0, 9.0),
                                       side=rnd.uniform(1.0, 4.0) * (1 if nm.startswith('Port') else -1), up=rnd.uniform(-1.5, 1.5),
                                       spin=Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized(), w=rnd.uniform(0.25, 0.8)))
        self.M0 = None
        # --- burning fragments: bright streaks stretched along the wake
        me = _cone('Frag', 0.5, 0.06, 1.0, 12)                                     # head at x=0, tail to x=1
        fm = bpy.data.materials.new('Frag'); fm.use_nodes = True; nt = fm.node_tree; nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); tr = nt.nodes.new('ShaderNodeBsdfTransparent')
        mx = nt.nodes.new('ShaderNodeMixShader'); tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Object'], sp.inputs[0])
        a1 = nt.nodes.new('ShaderNodeMath'); a1.operation = 'SUBTRACT'; a1.use_clamp = True; a1.inputs[0].default_value = 1.0
        nt.links.new(sp.outputs['X'], a1.inputs[1])
        a2 = nt.nodes.new('ShaderNodeMath'); a2.operation = 'POWER'; a2.inputs[1].default_value = 1.8; nt.links.new(a1.outputs[0], a2.inputs[0])
        cr = nt.nodes.new('ShaderNodeValToRGB'); E = cr.color_ramp.elements
        E[0].color = (1.0, 0.25, 0.08, 1); E[1].color = (1.0, 0.92, 0.75, 1); E.new(0.6).color = (1.0, 0.55, 0.2, 1)
        nt.links.new(a2.outputs[0], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], em.inputs['Color'])
        self.frag_em = em; em.inputs['Strength'].default_value = 0.0
        nt.links.new(a2.outputs[0], mx.inputs['Fac']); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], out.inputs['Surface']); me.materials.append(fm)
        self.frags = []
        for i in range(110):
            o = _link(bpy.data.objects.new('Frag%03d' % i, me), sc, piv); o.rotation_mode = 'XYZ'; o.rotation_euler = (0, 0, math.pi)
            p0 = Vector((rnd.uniform(-30, 25), rnd.uniform(-50, 50), rnd.uniform(-12, 18)))
            self.frags.append(dict(o=o, p0=p0, t0=445.8 + rnd.uniform(0, 4.6), a=rnd.uniform(4.0, 16.0),
                                   d=Vector((0, rnd.uniform(-3, 3), rnd.uniform(-2, 2))), s=rnd.uniform(0.25, 1.1)))

    def at(self, T, piv):
        burn = ss((T - 440.0) / 0.6) * (1 - ss((T - 443.0) / 0.8))
        h = ss((T - 442.0) / 5.0)
        self.plume.hide_render = burn < 0.01; self.plume_k.inputs[1].default_value = burn
        for em in self.glow: em.inputs['Strength'].default_value = 2.0 * ss((T - 443.5) / 4.0)
        self.plasma.hide_render = h < 0.005; self.plasma_k.inputs[1].default_value = 0.13 * h ** 1.5
        self.nz_map.inputs['Location'].default_value = (T * 2.2, 0, 0)               # streaks flow back
        self.light.data.energy = 2.0e5 * h ** 1.5
        self.frag_em.inputs['Strength'].default_value = 90.0
        if self.M0 is None:
            Pi = piv.matrix_world.inverted(); self.M0 = [Pi @ p['o'].matrix_world for p in self.parts]
        pw = piv.matrix_world
        for p, M0 in zip(self.parts, self.M0):
            u = max(0.0, T - p['t0'])
            off = Vector((-0.5 * p['a'] * u * u, p['side'] * u, p['up'] * u))
            c = M0.translation
            R_ = Quaternion(p['spin'], p['w'] * u).to_matrix().to_4x4()
            M = Matrix.Translation(c + off) @ R_ @ Matrix.Translation(-c) @ M0
            p['o'].matrix_world = pw @ M
        for f in self.frags:
            u = T - f['t0']; o = f['o']
            if u < 0: o.hide_render = True; continue
            o.hide_render = False
            sp = f['a'] * u                                                         # speed back along the wake
            o.location = f['p0'] + Vector((-0.5 * f['a'] * u * u, 0, 0)) + f['d'] * u
            L = max(f['s'] * 4, 0.6 * sp + 3 * f['s'])                              # glowing head + a fading tail
            o.scale = (L, f['s'], f['s'])


def build(piv, objs, sc):
    sc.cycles.volume_step_rate = 4.0; sc.cycles.volume_max_steps = 256
    return FX(piv, objs, sc)
