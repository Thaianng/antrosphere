// Venera 7 (3V No. 630, 1970) for the teardown page: the V-70 descent capsule (buildV70 in venera-landers.mjs) on top
// of its bus, and the single 2.8 m² reefed conical parachute (browser-safe: three.js only). Numbers:
// teardown/venera7-shared/FACTS.md. Metres; +y = up the stack (bus engine at -y, capsule on top), the capsule's own +y is
// the parachute / antenna end.
// MODEL (no Venera 7 drawing gives it; Venera 4's 3MV/V-67 bus values as the labelled analogue [LAV-4]): the bus body
// Ø 1.1 m x 1.6 m with domed ends, the engine bay under it, two solar panels of 1.2 m² each (2.4 m² [LAV-4]) on short
// booms, the 2.3 m HGA (rigid centre + umbrella mesh [LAV-4]) on the -z side, the adapter ring and three tension straps
// that hold the capsule [LAV-4], the canopy's shape (a cone of Ø 1.89 m = 2.8 m² [D]) and its 12 gores, the riser
// length (2.5 m).
import * as T from 'three'
import { finish, markPivot, paintPanelTex } from './finish.mjs'
import { buildV70, VL_MAT } from './venera-landers.mjs'

const Y = new T.Vector3(0, 1, 0)
export const V7 = {
  bus: { r: 0.55, len: 1.6, y1: 0, panel: [1.6, 0.75], hga: 2.3 },
  chute: { area: 2.8, R: Math.sqrt(2.8 / Math.PI), gores: 12, lines: 2.5 },
}

export const V7_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, side: T.DoubleSide, ...extra })
  const tex = (name, base, roughness, metalness, p, kind = 'paint') => ((t) => std(name, t ? 0xffffff : new T.Color(base).getHex(), roughness, metalness, { map: t, userData: { kind } }))(paintPanelTex({ base, ...p }))
  return {
    ...VL_MAT(),
    // the pressurised bus: light enamel over riveted skin (MODEL tone, as Venera 4's museum replicas)
    busPaint: tex('Bus pressurised compartment (enamel)', '#c9cbc6', 0.55, 0.2, { panelW: 0.43, panelH: 0.4, seam: 0.5, rivets: true, rivetPitch: 0.05, grime: 0.18, streaks: 0.05, tone: 0.03, stagger: false, seed: 61, tileM: 0.86 }),
    busDome: std('Bus end dome (aluminium alloy)', 0xaeb2b6, 0.4, 0.8),
    engineBay: std('Engine bay truss (steel)', 0x6f7377, 0.45, 0.75),
    nozzle: std('KDU-414 nozzle (niobium, darkened)', 0x3b3a38, 0.5, 0.7),
    cells: std('Solar cells (silicon)', 0x1d2a44, 0.25, 0.35),
    panelBack: std('Solar panel back (white paint)', 0xd9d8d2, 0.6, 0.1),
    radiator: std('Gas radiator (white enamel)', 0xe4e2dc, 0.45, 0.15),
    dish: std('HGA rigid centre (white enamel)', 0xe3e1da, 0.5, 0.15),
    mesh: std('HGA umbrella mesh (gold-plated wire)', 0xc9a85b, 0.35, 0.85, { transparent: true, opacity: 0.55 }),
    strut: std('Strut (aluminium tube)', 0xa9acaf, 0.4, 0.8),
    strap: std('Tension strap (steel band)', 0x8f9397, 0.38, 0.85),
    sensorBlk: std('Sun / star sensor housing', 0x2c3036, 0.4, 0.5),
    // the chute: "steklonitron" glass-nitron cloth in 4 layers [LAV-7]; colour MODEL (undyed glass fibre)
    chute: std('Parachute canopy (glass-nitron cloth)', 0xd6ccb2, 0.85, 0, { userData: { kind: 'cloth' } }),
    line: new T.LineBasicMaterial({ name: 'Parachute risers', color: 0x8a8272 }),
  }
}

/**
 * returns {root, groups:{lander, bus, chute}, parts, anchors, mat, lander (buildV70's output), capTop (y of the
 *          capsule's top in the stack frame), capY (capsule origin in the stack frame),
 *          setChute(k, open, torn, collapse), setCovers(k)}
 */
export function buildVenera7(opts = {}) {
  const M = opts.mat ?? V7_MAT()
  const root = new T.Group(); root.name = 'Venera 7'
  const G = {}
  for (const k of ['bus', 'lander', 'chute']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const tube = (g, name, a, b, r, mat, sides = 8) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const P = {}

  // ============================================================ the capsule (V-70), ground point at y = 0 in its group
  const L = buildV70({ mat: M, finish: opts.finish })
  G.lander.add(L.root)
  P.lander = L
  const find = (re) => { let f = null; L.root.traverse((o) => { if (!f && re.test(o.name)) f = o }); return f }
  P.covers = []
  L.root.traverse((o) => { if (/^pivot_parachute_cover/.test(o.name)) P.covers.push({ g: o, s: o.position.x > 0 ? 1 : -1 }) })
  const top = L.height
  // the egg's centre in the lander group: the ring under it is the lowest point; the egg is 1.1 m tall (c = 0.55)
  const bb = new T.Box3().setFromObject(find(/Upper insulation/))
  const eggTop = bb.max.y
  const eggMid = bb.min.y
  const capY0 = eggTop - 0.55 // egg centre
  anchor('capsule', G.lander, 0.36, capY0 + 0.32, 0.25)
  anchor('ti', G.lander, 0.12, capY0 + 0.06, 0.18)
  anchor('lower', G.lander, -0.34, capY0 - 0.36, 0.2)
  anchor('ring', G.lander, 0.3, 0.06, 0.2)
  anchor('chutePack', G.lander, 0.16, eggTop + 0.05, 0.0)
  anchor('antenna', G.lander, 0.0, top - 0.02, 0.08)
  anchor('ports', G.lander, -0.25, capY0 + 0.24, -0.33)
  anchor('batt', G.lander, 0.12, capY0 + 0.0, 0.05)
  anchor('tx', G.lander, -0.12, capY0 + 0.0, 0.04)
  anchor('comm', G.lander, 0.0, capY0 - 0.08, 0.0)
  P.capTop = top
  P.eggMid = eggMid

  // ============================================================ the bus (3MV / V-67 heritage; MODEL sizes)
  {
    const g = G.bus
    const { r, len, panel, hga } = V7.bus
    // the capsule sits on the adapter ring; the ring's top is at the capsule's lowest egg point (shock ring inside it)
    const yA = 0 // adapter top = capsule ground plane (stack frame: the lander group sits at y = 0)
    const yTop = yA - 0.22 // bus top dome's apex
    const yBot = yTop - len
    add(g, 'Adapter ring (capsule seat)', new T.CylinderGeometry(0.36, 0.42, 0.22, 40, 1, true), M.strut, [0, yA - 0.11, 0])
    add(g, 'Adapter seat flange', new T.TorusGeometry(0.36, 0.018, 8, 48).rotateX(Math.PI / 2), M.band, [0, yA, 0])
    add(g, 'Bus upper dome', new T.SphereGeometry(r, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1), M.busDome, [0, yTop - 0.0, 0])
    add(g, 'Pressurised compartment (radio, attitude control, batteries)', new T.CylinderGeometry(r, r, len, 48), M.busPaint, [0, yTop - len / 2, 0])
    add(g, 'Bus lower dome', new T.SphereGeometry(r, 40, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.4, 1), M.busDome, [0, yBot, 0])
    for (const y of [yTop - 0.05, yTop - len / 2, yBot + 0.05]) add(g, 'Frame ring', new T.TorusGeometry(r + 0.004, 0.012, 8, 64).rotateX(Math.PI / 2), M.band, [0, y, 0])
    // three tension straps from the adapter over the capsule's lower shoulder [LAV-4: стяжные ленты]
    for (const a of [0.4, 2.5, 4.6]) {
      const c = Math.cos(a), s = Math.sin(a)
      tube(g, 'Tension strap', [0.4 * c, yA - 0.02, 0.4 * s], [0.43 * c, eggMid + 0.25, 0.43 * s], 0.012, M.strap, 6)
    }
    // the engine bay: a truss cone and the KDU-414 (≈2 kN, N₂O₄/UDMH [LAV-4])
    const yE = yBot - 0.2
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      tube(g, 'Engine bay strut', [Math.cos(a) * r * 0.8, yBot - 0.08, Math.sin(a) * r * 0.8], [Math.cos(a) * 0.18, yE - 0.3, Math.sin(a) * 0.18], 0.018, M.engineBay, 6)
    }
    add(g, 'Engine mount ring', new T.TorusGeometry(0.18, 0.02, 8, 32).rotateX(Math.PI / 2), M.engineBay, [0, yE - 0.3, 0])
    add(g, 'Propellant tank', new T.SphereGeometry(0.2, 24, 12), M.busDome, [0, yE - 0.02, 0])
    add(g, 'KDU-414 chamber', new T.CylinderGeometry(0.06, 0.06, 0.16, 20), M.engineBay, [0, yE - 0.38, 0])
    add(g, 'KDU-414 nozzle', new T.CylinderGeometry(0.06, 0.15, 0.3, 32, 1, true), M.nozzle, [0, yE - 0.6, 0])
    const exit = new T.Object3D(); exit.position.set(0, yE - 0.75, 0); g.add(exit); P.busExit = exit
    anchor('engine', g, 0.16, yE - 0.5, 0.12)
    // two solar panels on ±x (cells on +z)
    const yP = yTop - len * 0.45
    P.panels = [1, -1].map((s) => {
      const w = new T.Group(); w.name = 'Solar panel'; w.position.set(s * r, yP, 0); g.add(w); markPivot(w, `solar_panel_${s > 0 ? '+x' : '-x'}`)
      tube(w, 'Panel boom', [0, 0, 0], [s * 0.25, 0, 0], 0.025, M.strut, 8)
      add(w, 'Solar panel (1.2 m²)', new T.BoxGeometry(panel[0], panel[1], 0.025), M.cells, [s * (0.25 + panel[0] / 2), 0, 0])
      add(w, 'Panel back', new T.PlaneGeometry(panel[0], panel[1]).rotateY(Math.PI), M.panelBack, [s * (0.25 + panel[0] / 2), 0, -0.014])
      // the gas radiator at the panel tip (Venera 4's hemispherical radiators [LAV-4]; MODEL size)
      add(w, 'Thermal radiator (gas loop)', new T.SphereGeometry(0.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-s * Math.PI / 2), M.radiator, [s * (0.25 + panel[0]), 0, 0])
      return w
    })
    anchor('panel', P.panels[0], 0.25 + panel[0] * 0.7, 0.2, 0.02)
    // the 2.3 m HGA on -z: rigid centre and an umbrella of mesh
    const dg = new T.Group(); dg.name = 'HGA'; dg.position.set(0, yTop - len * 0.62, -r); g.add(dg)
    tube(dg, 'HGA mast', [0, 0, 0], [0, 0, -0.35], 0.03, M.strut, 8)
    const R = hga / 2, f = 0.75
    const prof = (r0, r1) => { const pts = []; for (let i = 0; i <= 16; i++) { const rr = r0 + ((r1 - r0) * i) / 16; pts.push(new T.Vector2(rr, (rr * rr) / (4 * f))) } return pts }
    const centre = add(dg, 'HGA rigid centre (radiator)', new T.LatheGeometry(prof(0.02, 0.55), 48), M.dish, [0, 0, -0.35])
    centre.rotation.x = -Math.PI / 2
    const um = add(dg, 'HGA umbrella mesh (2.3 m)', new T.LatheGeometry(prof(0.55, R), 48), M.mesh, [0, 0, -0.35])
    um.rotation.x = -Math.PI / 2
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      const p0 = [Math.cos(a) * 0.55, Math.sin(a) * 0.55, -0.35 - (0.55 * 0.55) / (4 * f)]
      const p1 = [Math.cos(a) * R, Math.sin(a) * R, -0.35 - (R * R) / (4 * f)]
      tube(dg, 'HGA rib', p0, p1, 0.008, M.strut, 5)
    }
    tube(dg, 'HGA feed strut', [0, 0, -0.35], [0, 0, -0.35 - f], 0.015, M.strut, 6)
    add(dg, 'HGA feed', new T.CylinderGeometry(0.05, 0.03, 0.1, 16).rotateX(Math.PI / 2), M.busDome, [0, 0, -0.35 - f])
    anchor('hga', dg, 0.7, 0.6, -0.5)
    for (const a of [1.0, 2.1]) add(g, 'Sun / star sensor (Chayka-V)', new T.BoxGeometry(0.12, 0.14, 0.1), M.sensorBlk, [Math.cos(a) * (r + 0.05), yTop - 0.25, Math.sin(a) * (r + 0.05)])
    anchor('bus', g, r * 0.7, yTop - len * 0.3, r * 0.75)
  }

  // ============================================================ the parachute (12 gores, reefed / open / torn / streaming)
  {
    const g = G.chute
    const { R, gores, lines } = V7.chute
    g.position.y = top - 0.02
    markPivot(g, 'parachute')
    const pk = new T.Group(); pk.name = 'Canopy'; g.add(pk)
    P.gores = []
    // one gore = a thin lathe slice; positions written by setChute
    for (let i = 0; i < gores; i++) {
      const geo = new T.BufferGeometry()
      const NU = 6, NV = 10
      geo.setAttribute('position', new T.BufferAttribute(new Float32Array((NU + 1) * (NV + 1) * 3), 3))
      // own UVs (metres over the gore: 0.5 m wide, 1.2 m long) so finish() keeps this geometry and its vertex order
      const uv = new Float32Array((NU + 1) * (NV + 1) * 2)
      for (let v = 0; v <= NV; v++) for (let u = 0; u <= NU; u++) { const k = (v * (NU + 1) + u) * 2; uv[k] = (u / NU) * 0.5; uv[k + 1] = (v / NV) * 1.2 }
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
      geo.setAttribute('uv1', new T.BufferAttribute(uv.slice(), 2))
      geo.userData.uv1Fixed = true
      const idx = []
      for (let v = 0; v < NV; v++) for (let u = 0; u < NU; u++) { const a = v * (NU + 1) + u, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d) }
      geo.setIndex(idx)
      const m = add(pk, 'Parachute gore', geo, M.chute)
      m.frustumCulled = false
      P.gores.push({ m, i, NU, NV })
    }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(gores * 2 * 3), 3))
    const ln = new T.LineSegments(lg, M.line); ln.name = 'Parachute risers'; ln.frustumCulled = false; g.add(ln)
    P.lines = ln
    P.chuteR = R
    P.chuteL = lines
    anchor('chute', pk, R * 0.6, lines + 0.6, 0)
    g.visible = false
  }

  /**
   * k: 0 packed .. 1 out; open: 0 reefed (a goblet, mouth ≈ 30 % of the full radius) .. 1 fully open; torn: 0..1 gores
   * ripped away (3 of 12 gone at 1); collapse: 0..1 the canopy streaming (closed, longer); flap: a phase for flutter.
   */
  const setChute = (k = 0, open = 0, torn = 0, collapse = 0, flap = 0) => {
    G.chute.visible = k > 0.01
    if (!G.chute.visible) return
    const { R, gores } = V7.chute
    const Ltot = P.chuteL * (0.15 + 0.85 * k)
    const skirt = R * (0.28 + 0.72 * open) * (1 - 0.75 * collapse) * Math.max(0.05, k)
    const depth = R * (0.9 - 0.25 * open) * Math.max(0.1, k) * (1 + 1.2 * collapse)
    const yS = Ltot // skirt height above the capsule
    const gone = Math.round(3 * torn)
    for (const G1 of P.gores) {
      const { m, i, NU, NV } = G1
      m.visible = !(gone > 0 && [2, 6, 9].slice(0, gone).includes(i))
      const pos = m.geometry.attributes.position
      const a0 = (i / gores) * Math.PI * 2, a1 = ((i + 1) / gores) * Math.PI * 2
      for (let v = 0; v <= NV; v++) {
        const w = v / NV // 0 skirt .. 1 apex
        const rr = skirt * (1 - w) ** 0.8 * (1 + 0.15 * Math.sin(w * Math.PI) * open) + R * 0.06 * w * (1 - collapse)
        const y = yS + depth * Math.sin((w * Math.PI) / 2)
        for (let u = 0; u <= NU; u++) {
          const a = a0 + ((a1 - a0) * u) / NU
          // gores bulge between the radial seams; flutter when torn or streaming
          const bul = 1 + 0.06 * Math.sin((u / NU) * Math.PI) * (0.4 + 0.6 * open)
          const fl = 1 + (0.05 * torn + 0.12 * collapse) * Math.sin(flap * 9 + i * 1.7 + w * 5)
          const r2 = rr * bul * fl
          pos.setXYZ(v * (NU + 1) + u, Math.cos(a) * r2, y, Math.sin(a) * r2)
        }
      }
      pos.needsUpdate = true
      m.geometry.computeVertexNormals()
      m.geometry.computeBoundingSphere()
    }
    const lp = P.lines.geometry.attributes.position
    for (let i = 0; i < gores; i++) {
      const a = (i / gores) * Math.PI * 2
      const cut = gone > 0 && [2, 6, 9].slice(0, gone).includes(i)
      lp.setXYZ(i * 2, 0, 0, 0)
      lp.setXYZ(i * 2 + 1, cut ? Math.cos(a) * skirt * 0.3 : Math.cos(a) * skirt, cut ? yS * 0.35 : yS, cut ? Math.sin(a) * skirt * 0.3 : Math.sin(a) * skirt)
    }
    lp.needsUpdate = true
  }
  // the two half-ring covers on the chute housing swing open outward (k 0..1)
  const setCovers = (k = 0) => { for (const c of P.covers) c.g.rotation.z = -c.s * 1.9 * Math.min(1, Math.max(0, k)) }

  markPivot(G.bus, 'bus_separation', [0, 0, 0])
  markPivot(G.lander, 'capsule_release', [0, 0, 0])
  setChute(0)
  setCovers(0)
  finish(root, opts.finish)
  return { root, groups: G, parts: P, anchors, mat: M, setChute, setCovers }
}
