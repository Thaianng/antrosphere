// Chandrayaan-3 (ISRO, 2023): Propulsion Module + Vikram lander + Pragyan rover for the teardown page (browser-safe:
// three.js only). Metres; +y up. Numbers and tags: teardown/chandrayaan3-shared/FACTS.md ([S] sourced, [D] derived,
// [E] estimate, [M] MODEL). Sourced: the lander envelope 2,000 x 2,000 x 1,166 mm, 4 x 800 N engines (no central engine),
// 8 x 58 N thrusters, 4 legs with dampers, the 2-segment rover ramp, ChaSTE (10 cm probe), ILSA (lowered onto the soil),
// RAMBHA-LP (5 cm sphere on a 1 m boom), the LRA (8 cubes), Pragyan 917 x 750 x 397 mm with 6 wheels, a hinged panel,
// 2 NavCams, APXS + LIBS; the PM box + adapter cylinder + one solar wing + main engine. Everything else is [E/M].
//
// Frame: the lander's, y = 0 on the ground under its footpads. +z = the rover side (ramp face), +x = ILSA side,
// -x = ChaSTE side, -z = RAMBHA side [M]. Launch stack: Vikram's engines sit down inside the PM's adapter cylinder,
// the legs straddle it, the footpads over the PM top deck [S CAD].
// buildChandrayaan3(opts) -> {root, groups, pivots, anchors, mat, dims, setRamp(k), setRoverPanel(k), setChaste(k, depth),
// setIlsa(k), setRambha(k), setDampers(k), setApxs(k), wheels}. opts.state: 'stack' (default) | 'landed' (PM hidden).
import * as T from 'three'
import { finish, markCutaway, pivot, kaptonTex, foilTex, paintPanelTex } from './finish.mjs'

const PI = Math.PI
const Yv = new T.Vector3(0, 1, 0)

export const CH3 = {
  body: { w: 1.7, y0: 0.95, y1: 2.1 }, // box; the canted panels take the envelope to 2.0 m [S envelope, E split]
  bay: { hw: 0.42, y1: 1.42, z0: -0.12 }, // rover recess on +z [M]
  panel: { out0: 1.0, out1: 0.865, y0: 1.0, y1: 2.05, w: 1.56 }, // canted solar panels on +-x and -z [E CAD]
  dome: { r: 0.5, h: 0.35 }, // gold dome on the top deck, top 2.45 m [E]
  engine: { at: 0.36, exit: 0.6, re: 0.1 }, // 4 x 800 N on a 0.72 m square, exits 0.6 m up [E]
  leg: { padR: 1.7, pad: 0.2, padH: 0.12, hingeY: 1.5 }, // footpad circle Ø 3.4 m [E]
  ramp: { y: 0.95, z: 0.88, L1: 1.0, L2: 1.08, w: 0.8 }, // 2.08 m, 27° when down [E]
  rover: { L: 0.917, W: 0.75, H: 0.397, wheelR: 0.105, wheelW: 0.07, base: 0.35, track: 0.35 }, // [S size, E wheels]
  pm: { w: 2.1, h: 1.25, top: -0.05, cylR: 0.5, wing: [1.5, 2.0] }, // [E CAD, GCAT Ø 2.1 m]
  chaste: { p: [-0.9, 0.9, -0.35], arm: 0.55, deploy: 130 }, // [M]
  ilsa: { p: [0.66, 0.86, 0.0], drop: 0.72 }, // [M]
  rambha: { p: [0.55, 2.08, -0.875], L: 1.0 }, // [S 1 m boom, M place]
}
export const STOW_Z = 0.39 // rover centre in the bay [M]

const lathe = (pts, seg = 48) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)

export const CH3_MAT = () => {
  const std = (name, color, roughness, metalness, kind, extra = {}) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    m.userData.kind = kind
    return m
  }
  const gold = kaptonTex({ base: '#d49a30', seed: 33, tileM: 0.7, wrinkles: 1.25 })
  const gold2 = kaptonTex({ base: '#cf9230', seed: 35, tileM: 0.45, wrinkles: 1.1 })
  const silver = foilTex({ base: '#c4c8cc', seed: 19, tileM: 0.8 })
  const cells = paintPanelTex({ base: '#1b2550', panelW: 0.14, panelH: 0.14, seam: 0.5, rivets: false, grime: 0, streaks: 0, tone: 0.05, stagger: false, seed: 7, tileM: 0.56, size: 512 })
  return {
    goldMli: std('Lander thermal blanket (gold MLI)', gold ? 0xffffff : 0xd49a30, 0.38, 0.85, 'foil', { map: gold }),
    roverMli: std('Rover thermal blanket (gold MLI)', gold2 ? 0xffffff : 0xcf9230, 0.36, 0.85, 'foil', { map: gold2 }),
    pmMli: std('Propulsion Module blanket (gold MLI)', gold ? 0xffffff : 0xd49a30, 0.4, 0.85, 'foil', { map: gold }),
    silverMli: std('Adapter cylinder (aluminium, grey)', silver ? 0xffffff : 0xc4c8cc, 0.4, 0.8, 'foil', { map: silver }),
    deck: std('Top deck (silver-white plates)', 0xd9dcdf, 0.45, 0.3, 'paint'),
    cells: std('Solar cells (dark blue)', cells ? 0xffffff : 0x1b2550, 0.28, 0.45, 'paint', { map: cells }),
    panelBack: std('Solar panel back (carbon fibre)', 0x2a2b2d, 0.55, 0.3, 'paint'),
    frame: std('Structure (anodised aluminium)', 0x8e9399, 0.4, 0.8, 'brushed'),
    strut: std('Leg strut (yellow paint)', 0xd8b02a, 0.5, 0.1, 'paint'),
    rod: std('Damper rod (chromed steel)', 0xd6d9dc, 0.15, 1.0, 'brushed'),
    pad: std('Footpad (aluminium)', 0xb4b8bc, 0.42, 0.8, 'brushed'),
    engine: std('Engine hardware (steel)', 0x707378, 0.4, 0.85, 'brushed'),
    nozzle: std('Engine nozzle (niobium, natural metal)', 0x8a857e, 0.38, 0.85, 'brushed', { side: T.DoubleSide }),
    soot: std('Nozzle inside (soot)', 0x23211f, 0.8, 0.3, 'paint', { side: T.BackSide }),
    white: std('White paint', 0xe8e6df, 0.55, 0.0, 'paint'),
    box: std('Equipment box (black paint)', 0x242527, 0.6, 0.2, 'paint'),
    lens: std('Camera window (glass)', 0x10161c, 0.05, 0.4, null),
    wheel: std('Rover wheel (aluminium)', 0xb9bcbf, 0.4, 0.85, 'brushed'),
    tank: std('Propellant tank (titanium)', 0xb7bbbf, 0.35, 0.8, 'brushed'),
    fuel: std('MMH (fuel)', 0xe8e2b0, 0.12, 0.0, null, { transparent: true, opacity: 0.55, side: T.DoubleSide }),
    ox: std('MON-3 (oxidizer)', 0x9c4a1e, 0.12, 0.0, null, { transparent: true, opacity: 0.6, side: T.DoubleSide }),
    saffron: std('Flag (saffron)', 0xff8f1f, 0.6, 0.0, 'paint'),
    green: std('Flag (green)', 0x138808, 0.6, 0.0, 'paint'),
    navy: std('Flag (Ashoka chakra, navy)', 0x0b1e7a, 0.6, 0.0, 'paint'),
    probe: std('ChaSTE probe (glass-fibre tube)', 0xd8d2c0, 0.5, 0.1, 'paint'),
  }
}

export function buildChandrayaan3(opts = {}) {
  const M = opts.mat ?? CH3_MAT()
  const D = CH3
  const state = opts.state ?? 'stack'
  const root = new T.Group(); root.name = 'Chandrayaan-3'
  root.userData = { units: 'metres', origin: 'ground under the lander footpads, on the axis', up: '+y' }
  const G = {}, pivots = {}, anchors = {}
  const grp = (k, name, parent = root, y = 0) => { const g = new T.Group(); g.name = name; g.position.y = y; parent.add(g); G[k] = g; return g }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const V = (a) => (a.isVector3 ? a.clone() : new T.Vector3(...a))
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = V(a), B = V(b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Yv, d.normalize()); return m
  }
  const anchor = (k, g, p) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.copy(V(p)); g.add(o); anchors[k] = o }
  const cut = (m) => markCutaway(m)
  const box = (g, name, [x0, y0, z0], [x1, y1, z1], mat) => add(g, name, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2])

  // =================================================================== Vikram
  const B = D.body, h = B.w / 2
  const lan = grp('lander', 'Vikram lander')
  // the box with the rover recess cut into the lower +z face
  box(lan, 'Lander body, upper (gold MLI)', [-h, D.bay.y1, -h], [h, B.y1, h], M.goldMli)
  box(lan, 'Lander body, lower right (gold MLI)', [D.bay.hw, B.y0, -h], [h, D.bay.y1, h], M.goldMli)
  box(lan, 'Lander body, lower left (gold MLI)', [-h, B.y0, -h], [-D.bay.hw, D.bay.y1, h], M.goldMli)
  box(lan, 'Lander body, lower back (gold MLI)', [-D.bay.hw, B.y0, -h], [D.bay.hw, D.bay.y1, D.bay.z0], M.goldMli)
  box(lan, 'Rover bay floor', [-D.bay.hw, B.y0, D.bay.z0], [D.bay.hw, B.y0 + 0.02, h], M.frame)
  box(lan, 'Rover bay ceiling', [-D.bay.hw, D.bay.y1 - 0.02, D.bay.z0], [D.bay.hw, D.bay.y1, h], M.box)
  box(lan, 'Lander top deck', [-h + 0.02, B.y1, -h + 0.02], [h - 0.02, B.y1 + 0.03, h - 0.02], M.deck)
  box(lan, 'Lander bottom deck', [-h + 0.02, B.y0 - 0.03, -h + 0.02], [h - 0.02, B.y0, h - 0.02], M.frame)
  // Indian tricolour painted on the +z face above the rover bay [S photos, M size]
  const fz = h + 0.004
  box(lan, 'Tricolour, saffron', [0.15, 1.86, fz - 0.004], [0.6, 1.95, fz], M.saffron)
  box(lan, 'Tricolour, white', [0.15, 1.77, fz - 0.004], [0.6, 1.86, fz], M.white)
  box(lan, 'Tricolour, green', [0.15, 1.68, fz - 0.004], [0.6, 1.77, fz], M.green)
  add(lan, 'Tricolour, Ashoka chakra', new T.TorusGeometry(0.03, 0.006, 6, 24), M.navy, [0.375, 1.815, fz + 0.002])
  // canted solar panels on +-x and -z (the +z face carries the ramp) [S panels on the sides, E shape]
  const P = D.panel
  const pl = Math.hypot(P.out0 - P.out1, P.y1 - P.y0), tilt = Math.atan2(P.out0 - P.out1, P.y1 - P.y0)
  for (const [name, yaw] of [['+x', PI / 2], ['-x', -PI / 2], ['-z', PI]]) {
    const g = new T.Group(); g.name = `Canted solar panel ${name}`; g.rotation.y = yaw; lan.add(g)
    const mid = (P.out0 + P.out1) / 2, my = (P.y0 + P.y1) / 2
    const p = add(g, 'Canted solar panel (cells)', new T.BoxGeometry(P.w, pl, 0.025), M.cells, [0, my, mid + 0.0125])
    p.rotation.x = -tilt
    const b = add(g, 'Canted solar panel back', new T.BoxGeometry(P.w, pl, 0.01), M.panelBack, [0, my, mid - 0.005])
    b.rotation.x = -tilt
    for (const x of [-0.6, 0.6]) for (const [y, off] of [[P.y0 + 0.12, P.out0 - 0.017], [P.y1 - 0.15, P.out1 + 0.004]]) {
      tube(g, 'Panel standoff', [x, y, h], [x, y, off - 0.012], 0.014, M.frame, 8)
    }
  }
  // the gold dome on the top deck and the tanks inside (cutaway) [S dome, M tanks]
  add(lan, 'Top dome (gold MLI)', new T.SphereGeometry(D.dome.r, 40, 16, 0, PI * 2, 0, PI / 2).scale(1, D.dome.h / D.dome.r, 1), M.goldMli, [0, B.y1 + 0.03, 0])
  ;[[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
    const p = [sx * 0.42, 1.76, sz * 0.42]
    cut(add(lan, `Lander propellant tank ${i + 1}`, new T.SphereGeometry(0.3, 32, 16), M.tank, p))
    cut(add(lan, `Lander tank ${i + 1} ${i % 2 ? 'MMH' : 'MON-3'}`, new T.SphereGeometry(0.29, 28, 14, 0, PI * 2, PI * 0.45, PI * 0.55), i % 2 ? M.fuel : M.ox, p))
  })
  // four 800 N throttleable engines (no central engine on Ch-3) [S]
  const E = D.engine
  const bell = [[E.re, E.exit], [E.re * 0.8, E.exit + 0.07], [0.045, E.exit + 0.17], [0.04, E.exit + 0.23]]
  pivots.engines = []
  for (const [x, z] of [[E.at, 0], [-E.at, 0], [0, E.at], [0, -E.at]]) {
    const g = new T.Group(); g.name = 'Throttleable engine (800 N)'; g.position.set(x, 0, z); lan.add(g)
    add(g, 'Engine nozzle (800 N)', lathe(bell), M.nozzle)
    add(g, 'Engine nozzle inside', lathe(bell.map(([r, y]) => [r - 0.004, y])), M.soot)
    add(g, 'Engine chamber + valves', lathe([[0.04, E.exit + 0.22], [0.06, E.exit + 0.25], [0.06, B.y0 - 0.03], [0, B.y0 - 0.03]], 24), M.engine)
    add(g, 'Engine exit ring', new T.TorusGeometry(E.re, 0.006, 6, 40).rotateX(PI / 2), M.engine, [0, E.exit, 0])
    pivots.engines.push(g)
  }
  anchor('engine', lan, [E.at, E.exit, 0])
  // 8 x 58 N thrusters: a pair at each bottom corner [S count, M place]
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const g = new T.Group(); g.name = 'Thruster pair (2 x 58 N)'; g.position.set(sx * (h - 0.08), B.y0 - 0.08, sz * (h - 0.08)); lan.add(g)
    add(g, 'Thruster block', new T.BoxGeometry(0.12, 0.08, 0.12), M.engine, [0, 0.025, 0])
    for (const s of [1, -1]) add(g, 'Thruster nozzle (58 N)', new T.CylinderGeometry(0.014, 0.022, 0.05, 10), M.nozzle, [s * 0.03, -0.04, -s * 0.03])
  }
  // descent sensors: LPDC + LHVC looking down, LHDAC low on the +x face, KaRA, LDV + LASA on the +x+z upper corner [S list, M place]
  add(lan, 'LPDC position-detection camera', new T.CylinderGeometry(0.05, 0.05, 0.1, 16), M.box, [-0.6, B.y0 - 0.08, 0.6])
  add(lan, 'LPDC lens', new T.CylinderGeometry(0.035, 0.035, 0.01, 16), M.lens, [-0.6, B.y0 - 0.135, 0.6])
  add(lan, 'LHVC horizontal-velocity camera', new T.CylinderGeometry(0.045, 0.045, 0.09, 16), M.box, [0.6, B.y0 - 0.075, -0.6])
  add(lan, 'KaRA Ka-band altimeter antenna', new T.BoxGeometry(0.24, 0.05, 0.24), M.white, [-0.6, B.y0 - 0.055, -0.6])
  add(lan, 'LHDAC hazard camera', new T.BoxGeometry(0.1, 0.12, 0.14), M.box, [h + 0.03, B.y0 + 0.08, 0.55])
  add(lan, 'LHDAC lens', new T.CylinderGeometry(0.035, 0.035, 0.01, 16).rotateZ(PI / 2), M.lens, [h + 0.085, B.y0 + 0.08, 0.55])
  box(lan, 'LDV laser Doppler velocimeter (new on Ch-3)', [h - 0.3, B.y1 + 0.03, h - 0.28], [h - 0.06, B.y1 + 0.2, h - 0.04], M.white)
  for (let i = 0; i < 3; i++) add(lan, 'LDV beam window', new T.CylinderGeometry(0.025, 0.025, 0.01, 12), M.lens, [h - 0.25 + i * 0.07, B.y1 + 0.205, h - 0.16])
  box(lan, 'LASA laser altimeter', [h - 0.3, B.y1 + 0.03, h - 0.55], [h - 0.12, B.y1 + 0.15, h - 0.37], M.box)
  add(lan, 'Micro star sensor', new T.CylinderGeometry(0.05, 0.06, 0.14, 16), M.box, [-h + 0.2, B.y1 + 0.1, h - 0.2])
  // X-band antenna on a mast, the LRA (8 cube corners) on a small shelf [S, M place]
  tube(lan, 'X-band antenna mast', [-0.55, B.y1 + 0.03, -0.55], [-0.55, B.y1 + 0.42, -0.55], 0.018, M.frame, 10)
  add(lan, 'X-band antenna dish', lathe([[0, 0], [0.12, 0.02], [0.16, 0.05]], 32), M.white, [-0.55, B.y1 + 0.42, -0.55])
  add(lan, 'LRA shelf', new T.BoxGeometry(0.12, 0.02, 0.12), M.frame, [0.55, B.y1 + 0.04, -0.6])
  add(lan, 'LRA dome (8 cube corners, ~20 g)', new T.SphereGeometry(0.035, 16, 8, 0, PI * 2, 0, PI / 2), M.lens, [0.55, B.y1 + 0.05, -0.6])
  anchor('lra', lan, [0.55, B.y1 + 0.1, -0.6])
  anchor('ldv', lan, [h - 0.18, B.y1 + 0.2, h - 0.16])
  anchor('lander', lan, [0, 1.7, h])

  // legs at the corners: main strut + damper, 2 side struts, drum footpad [S layout, E sizes]
  const LG = D.leg
  pivots.dampers = []
  ;[[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
    const d = new T.Vector3(sx, 0, sz).normalize(), t = new T.Vector3(-sz, 0, sx).normalize()
    const top = d.clone().multiplyScalar(h * Math.SQRT2 + 0.02).setY(LG.hingeY)
    const foot = d.clone().multiplyScalar(LG.padR / 2 * Math.SQRT2 / Math.SQRT2).setY(LG.padH)
    foot.copy(d.clone().multiplyScalar(LG.padR)).setY(LG.padH)
    add(lan, `Leg ${i + 1} top fitting`, new T.SphereGeometry(0.06, 14, 10), M.frame, top.toArray())
    const ax = foot.clone().sub(top), len = ax.length(); ax.normalize()
    tube(lan, `Leg ${i + 1} main strut (upper tube)`, top, top.clone().addScaledVector(ax, len * 0.55), 0.05, M.strut, 14)
    // the damper slides: a group moved along the strut axis
    const dmp = new T.Group(); dmp.name = `leg_${i + 1}_damper`; lan.add(dmp); dmp.userData.ax = ax.clone()
    tube(dmp, `Leg ${i + 1} damper rod`, top.clone().addScaledVector(ax, len * 0.5), foot.clone().addScaledVector(ax, -0.05), 0.034, M.rod, 14)
    add(dmp, `Leg ${i + 1} footpad (Ø 0.40 m)`, lathe([[0, -LG.padH], [LG.pad - 0.03, -LG.padH], [LG.pad, -LG.padH + 0.03], [LG.pad, -0.02], [0.06, 0.02], [0, 0.02]], 40), M.pad, foot.toArray())
    add(dmp, `Leg ${i + 1} ball joint`, new T.SphereGeometry(0.045, 12, 8), M.rod, foot.clone().addScaledVector(ax, -0.05).toArray())
    anchor(`foot${i + 1}`, dmp, foot.clone().setY(0))
    pivots.dampers.push(dmp)
    const knee = top.clone().addScaledVector(ax, len * 0.52)
    for (const s of [1, -1]) {
      const base = d.clone().multiplyScalar(h * Math.SQRT2 * 0.72).add(t.clone().multiplyScalar(s * 0.45)).setY(B.y0 - 0.03)
      tube(lan, `Leg ${i + 1} side strut`, knee, base, 0.022, M.strut, 10)
      add(lan, `Leg ${i + 1} side strut root`, new T.SphereGeometry(0.04, 10, 8), M.frame, base.toArray())
    }
  })
  anchor('legs', lan, [1.2, 0.6, 1.2])

  // ChaSTE: an arm hinged at the -x bottom edge; the probe unit hangs plumb from its end and drives the probe 10 cm [S, M]
  const C = D.chaste
  add(lan, 'ChaSTE hinge bracket', new T.BoxGeometry(0.08, 0.08, 0.1), M.frame, [C.p[0] + 0.02, C.p[1], C.p[2]])
  tube(lan, 'ChaSTE bracket stem', [C.p[0] + 0.05, C.p[1], C.p[2]], [-h, C.p[1] + 0.04, C.p[2]], 0.012, M.frame, 8)
  const cArm = pivot(lan, 'chaste_arm', C.p, [0, 0, 1])
  tube(cArm, 'ChaSTE deployment arm', [0, 0, 0], [0, C.arm, 0], 0.018, M.white, 10)
  const cHang = pivot(cArm, 'chaste_hang', [0, C.arm, 0], [0, 0, 1])
  add(cHang, 'ChaSTE drive housing (motor + rotating mechanism)', new T.CylinderGeometry(0.045, 0.045, 0.12, 16), M.white, [0, -0.06, 0])
  const cProbe = new T.Group(); cProbe.name = 'chaste_probe'; cHang.add(cProbe)
  add(cProbe, 'ChaSTE probe (10 RTD sensors, heater at the tip)', new T.CylinderGeometry(0.01, 0.01, 0.44, 12), M.probe, [0, -0.12 - 0.22, 0])
  add(cProbe, 'ChaSTE probe tip', new T.ConeGeometry(0.01, 0.025, 12).rotateX(PI), M.engine, [0, -0.12 - 0.44 - 0.0125, 0])
  anchor('chaste', cHang, [0, -0.3, 0])
  anchor('chaste_tip', cProbe, [0, -0.585, 0])
  pivots.chaste = { arm: cArm, hang: cHang, probe: cProbe }
  // ILSA: a box under the +x bottom edge, lowered straight down to the soil on two telescoping rods [S lowered, M mechanism]
  const IL = D.ilsa
  add(lan, 'ILSA mechanism plate', new T.BoxGeometry(0.24, 0.03, 0.2), M.frame, [IL.p[0], B.y0 - 0.045, IL.p[2]])
  const ilsa = new T.Group(); ilsa.name = 'ilsa_drop'; lan.add(ilsa)
  add(ilsa, 'ILSA seismometer (6 MEMS accelerometers)', new T.BoxGeometry(0.2, 0.12, 0.2), M.goldMli, [IL.p[0], IL.p[1] - 0.06, IL.p[2]])
  add(ilsa, 'ILSA top plate', new T.BoxGeometry(0.18, 0.012, 0.18), M.white, [IL.p[0], IL.p[1] + 0.006, IL.p[2]])
  const ilRods = []
  for (const s of [1, -1]) {
    // each rod's top stays at the plate; its length is set by setIlsa
    const r = add(lan, 'ILSA lowering rod', new T.CylinderGeometry(0.008, 0.008, 1, 8), M.rod, [IL.p[0] + s * 0.07, 0, IL.p[2]])
    ilRods.push(r)
  }
  anchor('ilsa', ilsa, [IL.p[0], IL.p[1], IL.p[2]])
  // RAMBHA-LP: 1 m boom with a 5 cm sphere, folded along the -z top edge, swung out to point -z [S, M]
  const R = D.rambha
  add(lan, 'RAMBHA-LP boom hinge', new T.CylinderGeometry(0.03, 0.03, 0.06, 12), M.frame, [R.p[0], R.p[1] + 0.005, R.p[2]])
  const rb = pivot(lan, 'rambha_boom', [R.p[0], R.p[1] + 0.04, R.p[2]], [0, 1, 0])
  tube(rb, 'RAMBHA-LP boom (1 m)', [0, 0, 0], [-R.L, 0, 0], 0.008, M.white, 8)
  add(rb, 'RAMBHA-LP sphere (Ø 5 cm)', new T.SphereGeometry(0.025, 16, 10), M.rod, [-R.L - 0.025, 0, 0])
  add(lan, 'RAMBHA-LP boom rest', new T.BoxGeometry(0.04, 0.03, 0.03), M.frame, [R.p[0] - R.L, R.p[1] + 0.025, R.p[2]])
  anchor('rambha', rb, [-R.L - 0.03, 0, 0])
  pivots.rambha = rb

  // rover ramp: primary hinged at the bay floor edge, secondary hinged at its end [S 2 segments, E/M size]
  const RP = D.ramp
  const r1 = pivot(lan, 'ramp_primary', [0, RP.y, RP.z], [1, 0, 0])
  add(lan, 'Ramp hinge', new T.CylinderGeometry(0.025, 0.025, RP.w, 12).rotateZ(PI / 2), M.frame, [0, RP.y, RP.z])
  box(lan, 'Ramp hinge bracket', [-RP.w / 2, RP.y - 0.02, h], [RP.w / 2, RP.y + 0.02, RP.z], M.frame)
  const rampSeg = (g, name, L) => {
    box(g, `${name} deck`, [-RP.w / 2 + 0.04, -0.012, 0], [RP.w / 2 - 0.04, 0.012, L], M.frame)
    for (const s of [1, -1]) box(g, `${name} rail`, [s * RP.w / 2 - 0.04, -0.012, 0], [s * RP.w / 2, 0.06, L], M.white)
    for (let i = 1; i < 6; i++) box(g, `${name} cleat`, [-RP.w / 2 + 0.04, 0.012, L * i / 6 - 0.01], [RP.w / 2 - 0.04, 0.02, L * i / 6 + 0.01], M.engine)
  }
  rampSeg(r1, 'Ramp primary', RP.L1)
  const r2 = pivot(r1, 'ramp_secondary', [0, 0, RP.L1], [1, 0, 0])
  rampSeg(r2, 'Ramp secondary', RP.L2)
  add(r1, 'Ramp mid hinge', new T.CylinderGeometry(0.02, 0.02, RP.w, 12).rotateZ(PI / 2), M.frame, [0, 0, RP.L1])
  anchor('ramp', r2, [0, 0.05, RP.L2 * 0.5])
  pivots.ramp = { r1, r2 }
  // the ramp's down angle from the geometry: (L1 + L2) sin a = hinge height [D]
  const RAMP_A = Math.asin(RP.y / (RP.L1 + RP.L2))

  // =================================================================== Pragyan (its own group; in the bay by default)
  const RV = D.rover
  const rov = grp('rover', 'Pragyan rover', lan)
  rov.position.set(0, B.y0 + 0.02, STOW_Z)
  const wy = RV.wheelR, bx = 0.29
  box(rov, 'Rover body (warm electronics box, gold MLI)', [-bx + 0.02, 0.17, -0.3], [bx - 0.02, 0.33, 0.3], M.roverMli)
  box(rov, 'Rover deck', [-bx, 0.33, -0.31], [bx, 0.345, 0.31], M.frame)
  const wheels = []
  for (const s of [1, -1]) {
    // rocker-bogie: rocker from the body pivot to the front wheel and the bogie pivot; bogie to the middle + rear wheels [S]
    const piv = [s * (bx + 0.005), 0.25, 0.08], bog = [s * (bx + 0.005), 0.2, -0.17]
    add(rov, 'Differential pivot', new T.CylinderGeometry(0.03, 0.03, 0.03, 12).rotateZ(PI / 2), M.engine, [s * (bx + 0.015), 0.25, 0.08])
    const zs = [RV.base, 0, -RV.base]
    tube(rov, 'Rocker link', piv, [s * RV.track * 0.86, wy + 0.06, zs[0]], 0.014, M.frame, 8)
    tube(rov, 'Rocker link', piv, bog, 0.014, M.frame, 8)
    tube(rov, 'Bogie link', bog, [s * RV.track * 0.86, wy + 0.06, zs[1]], 0.012, M.frame, 8)
    tube(rov, 'Bogie link', bog, [s * RV.track * 0.86, wy + 0.06, zs[2]], 0.012, M.frame, 8)
    add(rov, 'Bogie pivot', new T.SphereGeometry(0.022, 10, 8), M.engine, bog)
    for (const z of zs) {
      tube(rov, 'Wheel leg', [s * RV.track * 0.86, wy + 0.06, z], [s * RV.track * 0.86, wy, z], 0.012, M.frame, 8)
      add(rov, 'Wheel motor (brushless DC)', new T.CylinderGeometry(0.03, 0.03, 0.05, 12).rotateZ(PI / 2), M.engine, [s * (RV.track - 0.035 - 0.025), wy, z])
      const w = new T.Group(); w.name = 'Rover wheel (Ø 0.21 m)'; w.position.set(s * RV.track, wy, z); rov.add(w)
      add(w, 'Wheel rim', new T.CylinderGeometry(RV.wheelR, RV.wheelR, RV.wheelW, 28, 1, true).rotateZ(PI / 2), M.wheel)
      add(w, 'Wheel hub disc', new T.CylinderGeometry(RV.wheelR - 0.004, RV.wheelR - 0.004, 0.006, 28).rotateZ(PI / 2), M.wheel, [-s * RV.wheelW * 0.3, 0, 0])
      for (let k = 0; k < 12; k++) {
        const a = k * PI / 6
        add(w, 'Wheel grouser', new T.BoxGeometry(RV.wheelW, 0.012, 0.012), M.frame, [0, Math.cos(a) * (RV.wheelR + 0.004), Math.sin(a) * (RV.wheelR + 0.004)]).rotation.x = -a
      }
      wheels.push(w)
    }
  }
  // solar panel hinged on the top rear edge: stowed flat on the deck, raised near-vertical toward the low Sun [S]
  const rp = pivot(rov, 'rover_panel', [0, 0.35, -0.3], [1, 0, 0])
  box(rp, 'Rover solar panel (cells)', [-0.3, 0.0, 0.0], [0.3, 0.018, 0.58], M.cells)
  box(rp, 'Rover solar panel back', [-0.3, -0.006, 0.0], [0.3, 0.0, 0.58], M.panelBack)
  for (const s of [1, -1]) add(rp, 'Rx/Tx patch antenna', new T.BoxGeometry(0.05, 0.008, 0.05), M.white, [s * 0.26, 0.022, 0.54])
  add(rov, 'Panel hinge', new T.CylinderGeometry(0.012, 0.012, 0.6, 10).rotateZ(PI / 2), M.frame, [0, 0.348, -0.3])
  // two NavCams on the front top corners; LIBS on the front face; APXS on a small arm under the front [S]
  for (const s of [1, -1]) {
    tube(rov, 'NavCam post', [s * 0.22, 0.345, 0.27], [s * 0.22, 0.38, 0.27], 0.012, M.frame, 8)
    box(rov, 'NavCam (1 MP mono)', [s * 0.22 - 0.035, 0.365, 0.24], [s * 0.22 + 0.035, 0.397, 0.3], M.box)
    add(rov, 'NavCam lens', new T.CylinderGeometry(0.011, 0.011, 0.006, 12).rotateX(PI / 2), M.lens, [s * 0.22, 0.381, 0.303])
  }
  box(rov, 'LIBS (laser + spectrometer)', [-0.12, 0.2, 0.3], [0.04, 0.3, 0.36], M.white)
  add(rov, 'LIBS window', new T.CylinderGeometry(0.018, 0.018, 0.006, 12).rotateX(PI / 2), M.lens, [-0.04, 0.24, 0.363])
  const apx = pivot(rov, 'apxs_arm', [0.15, 0.19, 0.3], [1, 0, 0])
  add(rov, 'APXS arm hinge', new T.BoxGeometry(0.06, 0.04, 0.03), M.frame, [0.15, 0.19, 0.29])
  tube(apx, 'APXS arm', [0, 0, 0], [0, 0, 0.12], 0.01, M.frame, 8)
  add(apx, 'APXS sensor head (Cm-244, 700 g)', new T.CylinderGeometry(0.035, 0.035, 0.06, 16), M.white, [0, -0.02, 0.14])
  anchor('apxs', apx, [0, -0.05, 0.14])
  anchor('libs', rov, [-0.04, 0.24, 0.37])
  anchor('rover', rov, [0, 0.42, 0])
  anchor('navcam', rov, [0, 0.4, 0.3])
  pivots.roverPanel = rp
  pivots.apxs = apx

  // =================================================================== Propulsion Module (below the lander in the stack)
  const PM = D.pm, ph = PM.w / 2, pb = PM.top - PM.h
  const pm = grp('pm', 'Propulsion Module')
  box(pm, 'PM box (gold MLI)', [-ph, pb, -ph], [ph, PM.top, ph], M.pmMli)
  box(pm, 'PM top deck', [-ph + 0.02, PM.top, -ph + 0.02], [ph - 0.02, PM.top + 0.02, ph - 0.02], M.deck)
  box(pm, 'PM bottom deck', [-ph + 0.02, pb - 0.02, -ph + 0.02], [ph - 0.02, pb, ph - 0.02], M.frame)
  // the adapter cylinder (IMAC) carries the lander's bottom deck; Vikram's engines sit inside it [S]
  const cylH = B.y0 - 0.03 - (PM.top + 0.02)
  add(pm, 'Intermodular adapter cylinder (IMAC)', new T.CylinderGeometry(PM.cylR, PM.cylR, cylH, 48, 1, true), M.silverMli, [0, PM.top + 0.02 + cylH / 2, 0])
  add(pm, 'Adapter separation ring', new T.TorusGeometry(PM.cylR, 0.025, 8, 64).rotateX(PI / 2), M.frame, [0, B.y0 - 0.055, 0])
  add(pm, 'Adapter base ring', new T.TorusGeometry(PM.cylR, 0.025, 8, 64).rotateX(PI / 2), M.frame, [0, PM.top + 0.045, 0])
  // main engine (440 N class) under the middle [S LAE, E thrust]
  add(pm, 'PM main engine nozzle (LAE)', lathe([[0.15, pb - 0.42], [0.11, pb - 0.3], [0.05, pb - 0.16], [0.05, pb - 0.1], [0.1, pb - 0.05], [0.1, pb - 0.02], [0, pb - 0.02]], 40), M.nozzle)
  add(pm, 'PM main engine nozzle inside', lathe([[0.145, pb - 0.42], [0.105, pb - 0.3], [0.045, pb - 0.16], [0, pb - 0.16]], 40), M.soot)
  anchor('pm_engine', pm, [0, pb - 0.42, 0])
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const g = new T.Group(); g.name = 'PM thruster cluster'; g.position.set(sx * (ph - 0.1), pb + 0.05, sz * (ph - 0.1)); pm.add(g)
    add(g, 'Thruster block', new T.BoxGeometry(0.14, 0.1, 0.14), M.engine, [0, 0.0, 0])
    for (const [dx, dz] of [[0.04, 0.04], [-0.04, -0.04]]) add(g, 'Thruster nozzle', new T.CylinderGeometry(0.015, 0.024, 0.06, 10), M.nozzle, [dx, -0.08, dz])
  }
  // tanks inside (cutaway) [M]
  for (const [x, f] of [[0.5, 1], [-0.5, 0]]) {
    cut(add(pm, `PM tank ${f ? 'MMH' : 'MON-3'}`, new T.CylinderGeometry(0.42, 0.42, PM.h - 0.005, 32), M.tank, [x, (pb + PM.top) / 2, 0]))
  }
  // the solar wing standing beside the +x face [S one wing, E size 1.5 x 2.0 m]
  const [wh, ww] = PM.wing
  const wx = ph + 0.25
  box(pm, 'PM solar wing (cells)', [wx, PM.top + 0.25 - wh, -ww / 2], [wx + 0.025, PM.top + 0.25, ww / 2], M.cells)
  box(pm, 'PM solar wing back', [wx - 0.01, PM.top + 0.25 - wh, -ww / 2], [wx, PM.top + 0.25, ww / 2], M.panelBack)
  for (const z of [-0.6, 0.6]) for (const y of [PM.top - 0.25, PM.top - 0.95]) tube(pm, 'Wing standoff', [ph, y, z], [wx - 0.01, y, z], 0.02, M.frame, 8)
  // SHAPE on the -x (-Pitch) face, S-band antennas [S]
  box(pm, 'SHAPE spectro-polarimeter (4.8 kg)', [-ph - 0.16, pb + 0.55, -0.15], [-ph, pb + 0.75, 0.15], M.white)
  add(pm, 'SHAPE aperture', new T.CylinderGeometry(0.02, 0.02, 0.01, 12).rotateZ(PI / 2), M.lens, [-ph - 0.165, pb + 0.65, 0])
  for (const s of [1, -1]) {
    tube(pm, 'S-band antenna mast', [s * 0.7, PM.top + 0.02, -0.7 * s], [s * 0.7, PM.top + 0.3, -0.7 * s], 0.012, M.frame, 8)
    add(pm, 'S-band antenna (helix)', new T.CylinderGeometry(0.035, 0.035, 0.12, 12), M.white, [s * 0.7, PM.top + 0.36, -0.7 * s])
  }
  anchor('pm', pm, [0, (pb + PM.top) / 2, ph])
  anchor('shape', pm, [-ph - 0.18, pb + 0.65, 0])

  // =================================================================== poses
  const k01 = (k) => Math.max(0, Math.min(1, k))
  // ramp: 0 stowed (primary standing up over the bay, secondary folded flat against it), 1 down to the ground
  const setRamp = (k) => {
    const e = k01(k)
    const u1 = k01(e * 1.6), u2 = k01((e - 0.35) / 0.65)
    // primary: stowed at -90° (pointing up), deployed at RAMP_A below horizontal
    r1.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), -PI / 2 + u1 * (PI / 2 + RAMP_A))
    r2.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), -(1 - u2) * (PI - 0.03))
  }
  const setRoverPanel = (k) => rp.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), -k01(k) * 1.31) // up to 75°
  const setApxs = (k) => apx.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), k01(k) * 1.0)
  // ChaSTE: k swings the arm out (0 = folded up along the side), depth (m) drives the probe below its rest
  const setChaste = (k, depth = 0) => {
    const a = k01(k) * C.deploy * PI / 180
    cArm.quaternion.setFromAxisAngle(new T.Vector3(0, 0, 1), a)
    cHang.quaternion.setFromAxisAngle(new T.Vector3(0, 0, 1), -a)
    cProbe.position.y = -Math.max(0, depth)
  }
  const setIlsa = (k) => {
    const d = k01(k) * IL.drop
    ilsa.position.y = -d
    for (const r of ilRods) { const L = 0.02 + d; r.scale.y = L; r.position.y = B.y0 - 0.06 - L / 2 }
  }
  const setRambha = (k) => rb.quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), -k01(k) * PI / 2)
  // legs: compress the dampers by s metres (touchdown stroke) [M]
  const setDampers = (s) => { for (const g of pivots.dampers) g.position.copy(g.userData.ax).multiplyScalar(-s) }
  setRamp(0); setRoverPanel(0); setApxs(0); setChaste(0); setIlsa(0); setRambha(0); setDampers(0)
  if (state === 'landed') G.pm.visible = false

  finish(root, opts.finish)
  return { root, groups: G, pivots, anchors, mat: M, dims: D, RAMP_A, wheels, setRamp, setRoverPanel, setApxs, setChaste, setIlsa, setRambha, setDampers }
}
