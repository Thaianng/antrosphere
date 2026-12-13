// Chang'e 6 (嫦娥六号, 2024): the four-module far-side sample-return spacecraft for the teardown page (browser-safe:
// three.js only). Metres; +y up. Numbers and tags: teardown/change6-shared/FACTS.md ([S] sourced, [D] derived,
// [E] estimate, [M] MODEL). Only the launch envelope (Ø 4.414 x 7.155 m), the module order, the engines, the claw count,
// the drill depth and the scoop count are sourced; every size below is an estimate from photos and the envelope [E/M].
//
// Frame: the lander's, y = 0 on the ground under its footpads (legs deployed). Launch order top to bottom [S]:
// ascender -> lander -> returner (inside the adapter cone, the docking truss on its back) -> orbiter.
//  - lander (着陆器): octagonal box 3.0 m across flats, body 0.40-1.90 m [E LROC "about 3 m"]; four legs on the
//    diagonals (main strut + 2 side struts + footpad [S]), footpad circle Ø 4.6 m [E]; 7,500 N variable-thrust engine
//    under the middle [S]; two solar wings on +-x (6.0 m span [M]); panoramic camera mast, drill column on -z (2 m
//    string [S design], 1.1 m reached [S]), 4-joint arm with the scoop on +z [S 4 DOF, reach 3.7 m E], flag on +z, Jinchan
//    on -x [S], INRRI dome on the top panel [S], the LRPR antenna bar under the body [S];
//  - ascender (上升器): octagon 1.5 m across, 1.0 m tall on the lander deck [S GCAT 1.5 m, E], two fixed panels (3.0 m span
//    [S GCAT]), 3,000 N engine in the middle of the base [S], 3 docking rods round the sample-container hatch on top [S];
//  - returner (返回器): Shenzhou-like bell, Ø 1.25 m [D 1/8 volume], 1.15 m tall [M], heat shield down in the stack;
//  - docking truss (对接舱) on the returner's back with 3 K-claws at 120° [S] and the transfer channel (200-300 mm [S]);
//  - adapter cone (连接支架) between the orbiter and the lander [S]; orbiter (轨道器): octagonal drum Ø 3.8 x 2.0 m [E GCAT],
//    3,000 N engine [S], two 3-panel wings, 9.5 m span [M].
// buildChange6(opts) -> {root, groups, pivots, anchors, mat, dims, STACK, setLegs(k), setLanderWings(k), setOrbWings(k),
// setArm(pose), setDrill(depth), setFlag(k), setClaws(k), setContainer(k)}. opts.state: 'stack' (default, legs and
// wings stowed, everything stacked) | 'landed' (lander + ascender on the ground, the orbiter side hidden).
import * as T from 'three'
import { finish, markCutaway, pivot, kaptonTex, foilTex, paintPanelTex } from './finish.mjs'

const PI = Math.PI
const Yv = new T.Vector3(0, 1, 0)
const OCT = (af) => af / 2 / Math.cos(PI / 8) // circumradius of an octagon from its across-flats size

export const CE6 = {
  lander: { af: 3.0, y0: 0.4, y1: 1.9 }, // [E]
  leg: { hingeR: 1.5, hingeY: 1.72, padR: 2.3, padY: 0.06, pad: 0.25 }, // footpad circle Ø 4.6 m, pads Ø 0.5 m [E]
  engine: { exit: 0.14, re: 0.27, top: 0.42 }, // 7,500 N bell [E]
  lwing: { L: 1.5, W: 1.05, tilt: 14 }, // lander wings: 1.5 m out from x = 1.5 -> span 6.0 m [M]
  asc: { af: 1.5, h: 1.0, rods: 0.36 }, // ascender on the deck (y 1.90-2.90) [S 1.5 m, E]
  apanel: { L: 0.75, H: 0.82 }, // span 3.0 m [S GCAT]
  drill: { x: -0.35, z: -1.66, y0: 0.42, y1: 2.62, w: 0.24 }, // column on -z [M]
  arm: { base: [0.72, 1.9, 1.15], up: 1.7, fore: 1.6, hand: 0.36 }, // reach 3.7 m [E]
  ret: { R: 0.625, h: 1.15, Rs: 1.5, top: 0.3 }, // returner [D/M]
  truss: { r0: 0.33, r1: 0.72, h: 0.8, claw: 0.45 }, // [S GCAT 0.8 m tall, M]
  orb: { af: 3.8, h: 2.0, panel: [1.43, 1.6], yoke: 0.35 }, // [E GCAT, M]
}
// module origins in the lander frame for the launch stack [M]: adapter 2.0 m tall = returner + truss + 5 cm
export const STACK = { orbiter: -3.6, adapter: -1.6, returner: -1.6, truss: -0.45, ascender: 1.9, height: 7.15 }

const lathe = (pts, seg = 64) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
const octPrism = (af, h) => new T.CylinderGeometry(OCT(af), OCT(af), h, 8, 1).rotateY(PI / 8)

export const CE6_MAT = () => {
  const std = (name, color, roughness, metalness, kind, extra = {}) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    m.userData.kind = kind
    return m
  }
  const gold = kaptonTex({ base: '#d29a32', seed: 61, tileM: 0.8, wrinkles: 1.2 })
  const gold2 = kaptonTex({ base: '#c98a28', seed: 63, tileM: 0.6, wrinkles: 1.35 })
  const silver = foilTex({ base: '#c2c6ca', seed: 17, tileM: 0.9 })
  const cells = paintPanelTex({ base: '#1d2a4a', panelW: 0.16, panelH: 0.16, seam: 0.5, rivets: false, grime: 0, streaks: 0, tone: 0.05, stagger: false, seed: 5, tileM: 0.64, size: 512 })
  const ablator = paintPanelTex({ base: '#4a3a2e', panelW: 0.3, panelH: 0.3, seam: 0.4, rivets: false, grime: 0.45, streaks: 0, tone: 0.06, stagger: true, seed: 9, tileM: 0.6, size: 512 })
  return {
    goldMli: std('Lander thermal blanket (gold Kapton MLI)', gold ? 0xffffff : 0xd29a32, 0.38, 0.85, 'foil', { map: gold }),
    goldMli2: std('Ascender thermal blanket (gold Kapton MLI)', gold2 ? 0xffffff : 0xc98a28, 0.36, 0.85, 'foil', { map: gold2 }),
    silverMli: std('Orbiter thermal blanket (aluminised MLI)', silver ? 0xffffff : 0xc2c6ca, 0.32, 0.9, 'foil', { map: silver }),
    radiator: std('Radiator (white paint)', 0xeeeee8, 0.5, 0.0, 'paint'),
    cells: std('Solar cells (GaAs, blue-black)', cells ? 0xffffff : 0x1d2a4a, 0.28, 0.45, 'paint', { map: cells }),
    panelBack: std('Solar panel back (carbon fibre)', 0x2a2b2d, 0.55, 0.3, 'paint'),
    frame: std('Structure (anodised aluminium)', 0x8e9399, 0.4, 0.8, 'brushed'),
    strut: std('Leg strut (aluminium alloy)', 0xb4b9be, 0.32, 0.85, 'brushed'),
    rod: std('Shock absorber rod (chromed steel)', 0xd6d9dc, 0.15, 1.0, 'brushed'),
    pad: std('Footpad (aluminium honeycomb, sheet skin)', 0xa7acb1, 0.45, 0.75, 'brushed'),
    engine: std('Engine hardware (steel)', 0x707378, 0.4, 0.85, 'brushed'),
    nozzle: std('Engine nozzle (niobium, heat-tinted)', 0x5a5550, 0.42, 0.8, 'brushed', { side: T.DoubleSide }),
    soot: std('Nozzle inside (soot)', 0x23211f, 0.8, 0.3, 'paint', { side: T.BackSide }),
    white: std('White paint', 0xe8e6df, 0.55, 0.0, 'paint'),
    box: std('Equipment box (black paint)', 0x242527, 0.6, 0.2, 'paint'),
    lens: std('Camera window (glass)', 0x10161c, 0.05, 0.4, null),
    drill: std('Drill string (hardened steel)', 0x8e9196, 0.3, 0.9, 'brushed'),
    bit: std('Drill crown (tungsten carbide)', 0x4b4d50, 0.35, 0.8, 'brushed'),
    core: std('Regolith core in its bag (lunar soil)', 0x45433f, 0.95, 0.0, null),
    ablator: std('Returner heat shield (ablator)', ablator ? 0xffffff : 0x4a3a2e, 0.85, 0.05, 'paint', { map: ablator }),
    backshell: std('Returner side wall (ablative tiles, grey)', 0x5d5a55, 0.8, 0.1, 'paint'),
    container: std('Sample container (titanium)', 0xa2a8ad, 0.32, 0.85, 'brushed'),
    red: std('Flag (red)', 0xd8231f, 0.7, 0.0, 'cloth', { side: T.DoubleSide }),
    yellow: std('Flag stars (yellow)', 0xffd21a, 0.6, 0.0, 'cloth', { side: T.DoubleSide }),
    rubber: std('Wheels and cable (black)', 0x1c1c1d, 0.8, 0.0, 'paint'),
    adapter: std('Adapter cone (white paint, carbon shell)', 0xdedbd2, 0.6, 0.05, 'paint', { side: T.DoubleSide }),
    regolithIn: std('Scooped regolith (lunar soil)', 0x57534d, 0.95, 0.0, null),
    fuel: std('MMH (fuel)', 0xe8e2b0, 0.12, 0.0, null, { transparent: true, opacity: 0.55, side: T.DoubleSide }),
    ox: std('MON-3 (oxidizer)', 0x9c4a1e, 0.12, 0.0, null, { transparent: true, opacity: 0.6, side: T.DoubleSide }),
    tank: std('Propellant tank (titanium)', 0xb7bbbf, 0.35, 0.8, 'brushed'),
  }
}

export function buildChange6(opts = {}) {
  const M = opts.mat ?? CE6_MAT()
  const D = CE6
  const state = opts.state ?? 'stack'
  const root = new T.Group(); root.name = "Chang'e 6"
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
  const ring = (g, name, r, t, mat, y) => add(g, name, new T.TorusGeometry(r, t, 8, 72).rotateX(PI / 2), mat, [0, y, 0])

  // =================================================================== lander
  const L = D.lander, lh = L.y1 - L.y0
  const lan = grp('lander', 'Lander 着陆器')
  add(lan, 'Lander body (gold MLI)', octPrism(L.af, lh), M.goldMli, [0, (L.y0 + L.y1) / 2, 0])
  add(lan, 'Lander top panel', octPrism(L.af - 0.04, 0.03), M.frame, [0, L.y1 + 0.015, 0])
  add(lan, 'Lander bottom panel', octPrism(L.af - 0.06, 0.03), M.box, [0, L.y0 - 0.015, 0])
  for (const s of [1, -1]) {
    const m = add(lan, 'Lander radiator (white)', new T.BoxGeometry(0.02, 0.9, 1.0), M.radiator, [s * 0.35, 1.15, s * (L.af / 2 + 0.011)])
    m.rotation.y = PI / 2
  }
  // four propellant tanks inside (cutaway) and the 7,500 N engine under the middle [S engine, M tanks]
  const tankR = 0.5
  ;[[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
    const p = [sx * 0.62, 1.15, sz * 0.62]
    cut(add(lan, `Lander propellant tank ${i + 1}`, new T.SphereGeometry(tankR, 40, 20), M.tank, p))
    cut(add(lan, `Lander tank ${i + 1} ${i % 2 ? 'MMH' : 'MON-3'}`, new T.SphereGeometry(tankR - 0.01, 32, 16, 0, PI * 2, PI * 0.45, PI * 0.55), i % 2 ? M.fuel : M.ox, p))
  })
  const E = D.engine
  const bell = [[E.re, E.exit], [E.re * 0.8, E.exit + 0.08], [0.12, E.exit + 0.18], [0.07, E.top - 0.08], [0.07, E.top - 0.04]]
  add(lan, 'Main engine nozzle (7,500 N, throttle 1.5-7.5 kN)', lathe(bell, 48), M.nozzle)
  add(lan, 'Main engine nozzle inside', lathe(bell.map(([r, y]) => [r - 0.006, y]), 48), M.soot)
  add(lan, 'Main engine chamber', lathe([[0.07, E.top - 0.04], [0.1, E.top - 0.02], [0.1, L.y0 - 0.03], [0, L.y0 - 0.03]], 32), M.engine)
  ring(lan, 'Main engine exit ring', E.re, 0.008, M.engine, E.exit)
  anchor('engine', lan, [0, E.exit, 0])
  // 16 x 150 N attitude/descent thrusters in four clusters at the bottom corners [E §8.6]
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + k * PI / 2, r = OCT(L.af) * 0.92
    const g = new T.Group(); g.name = `Thruster cluster ${k + 1} (4 x 150 N)`
    g.position.set(Math.sin(a + 0.28) * r, L.y0 + 0.06, Math.cos(a + 0.28) * r); lan.add(g)
    add(g, 'Thruster block', new T.BoxGeometry(0.14, 0.1, 0.14), M.engine)
    for (const [dx, dz] of [[0.04, 0.04], [-0.04, 0.04], [0.04, -0.04], [-0.04, -0.04]]) add(g, 'Thruster nozzle (150 N)', new T.CylinderGeometry(0.018, 0.028, 0.07, 12), M.nozzle, [dx, -0.08, dz])
  }
  // the LRPR antenna bar under the body (12 antennas, 1.56 m) [S], and the laser/microwave altimeters [S CE-5 E]
  add(lan, 'Lunar regolith penetrating radar (12-antenna bar, 1.56 m)', new T.BoxGeometry(1.56, 0.05, 0.16), M.white, [0, L.y0 - 0.055, -0.95])
  add(lan, 'Laser 3-D imager (hazard lidar)', new T.BoxGeometry(0.2, 0.12, 0.16), M.box, [0.75, L.y0 - 0.09, 0.3])
  add(lan, 'Laser 3-D imager window', new T.CylinderGeometry(0.05, 0.05, 0.01, 20), M.lens, [0.75, L.y0 - 0.155, 0.3])
  add(lan, 'Microwave altimeter/velocimeter', new T.BoxGeometry(0.26, 0.08, 0.26), M.white, [-0.75, L.y0 - 0.07, 0.3])
  add(lan, 'Landing camera', new T.CylinderGeometry(0.05, 0.05, 0.1, 16), M.box, [0.3, L.y0 - 0.08, 0.85])
  // legs on the diagonals: main strut with a shock absorber, two side struts, a dished footpad [S layout, E sizes]
  const LG = D.leg
  pivots.legs = []
  ;[[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
    const d = new T.Vector3(sx, 0, sz).normalize(), t = new T.Vector3(-sz, 0, sx).normalize()
    const hinge = d.clone().multiplyScalar(LG.hingeR + 0.06).setY(LG.hingeY)
    add(lan, `Leg ${i + 1} hinge bracket`, new T.BoxGeometry(0.12, 0.16, 0.3), M.frame, d.clone().multiplyScalar(LG.hingeR + 0.03).setY(LG.hingeY).toArray()).quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), t)
    const pv = pivot(lan, `leg_${i + 1}`, hinge.toArray(), t.toArray())
    pv.userData.t = t
    pivots.legs.push(pv)
    const foot = d.clone().multiplyScalar(LG.padR).setY(LG.padY + 0.1).sub(hinge)
    const ax = foot.clone().normalize()
    tube(pv, `Leg ${i + 1} main strut (outer tube)`, ax.clone().multiplyScalar(0.0), ax.clone().multiplyScalar(foot.length() * 0.55), 0.055, M.strut, 14)
    tube(pv, `Leg ${i + 1} shock absorber (inner rod)`, ax.clone().multiplyScalar(foot.length() * 0.5), foot, 0.04, M.rod, 14)
    add(pv, `Leg ${i + 1} footpad (Ø 0.5 m)`, lathe([[0, -0.1], [0.18, -0.1], [LG.pad, -0.05], [LG.pad, -0.02], [0.08, 0.0], [0, 0.0]], 40), M.pad, foot.toArray())
    tube(pv, `Leg ${i + 1} footpad ball joint`, foot, foot.clone().add(new T.Vector3(0, 0.05, 0)), 0.05, M.rod, 12)
    // side struts: from the strut's lower third back to the body bottom corners (ride with the leg) [S 2 auxiliary struts]
    const knee = ax.clone().multiplyScalar(foot.length() * 0.62)
    for (const s of [1, -1]) {
      const base = d.clone().multiplyScalar(L.af / 2 + 0.02).add(t.clone().multiplyScalar(s * 0.45)).setY(L.y0 + 0.12).sub(hinge)
      tube(pv, `Leg ${i + 1} side strut`, knee, base, 0.026, M.strut, 10)
      add(pv, `Leg ${i + 1} side strut root fitting`, new T.SphereGeometry(0.045, 12, 8), M.frame, base.toArray())
    }
    add(pv, `Leg ${i + 1} touchdown switch`, new T.CylinderGeometry(0.03, 0.03, 0.1, 10), M.engine, foot.clone().add(new T.Vector3(0, -0.1, 0)).toArray())
    anchor(`foot${i + 1}`, pv, foot.clone().add(new T.Vector3(0, -0.1, 0)))
  })
  // solar wings on +-x, hinged at the top edge [M]
  const LW = D.lwing
  pivots.lwings = []
  for (const s of [1, -1]) {
    const pv = pivot(lan, `lander_wing_${s > 0 ? 'px' : 'nx'}`, [s * (L.af / 2 + 0.03), L.y1 - 0.02, 0], [0, 0, s])
    pivots.lwings.push(pv)
    add(lan, 'Lander wing hinge', new T.BoxGeometry(0.06, 0.08, 0.5), M.frame, [s * (L.af / 2 + 0.015), L.y1 - 0.02, 0])
    add(pv, 'Lander solar panel', new T.BoxGeometry(LW.L, 0.03, LW.W), M.cells, [s * (LW.L / 2 + 0.03), 0, 0])
    add(pv, 'Lander solar panel back', new T.BoxGeometry(LW.L, 0.008, LW.W), M.panelBack, [s * (LW.L / 2 + 0.03), -0.019, 0])
    add(pv, 'Lander wing root yoke', new T.BoxGeometry(0.08, 0.04, 0.3), M.frame, [s * 0.03, 0, 0])
  }
  // panoramic camera on its mast and turntable [S], INRRI on the top panel [S], DORN and NILS boxes [S]
  const mast = [1.02, L.y1, -0.85]
  tube(lan, 'Panoramic camera mast', mast, [mast[0], L.y1 + 1.1, mast[2]], 0.035, M.frame, 12)
  add(lan, 'Panoramic camera mast foot', new T.CylinderGeometry(0.09, 0.11, 0.06, 20), M.frame, [mast[0], L.y1 + 0.03, mast[2]])
  const pan = pivot(lan, 'pancam_turntable', [mast[0], L.y1 + 1.12, mast[2]], [0, 1, 0])
  pivots.pancam = pan
  add(pan, 'Panoramic camera turntable', new T.CylinderGeometry(0.07, 0.07, 0.05, 20), M.engine)
  add(pan, 'Panoramic camera pair housing', new T.BoxGeometry(0.34, 0.12, 0.12), M.white, [0, 0.085, 0])
  for (const s of [1, -1]) add(pan, 'Panoramic camera lens', new T.CylinderGeometry(0.035, 0.035, 0.02, 16).rotateX(PI / 2), M.lens, [s * 0.11, 0.085, 0.065])
  anchor('pancam', pan, [0, 0.1, 0])
  add(lan, 'INRRI retroreflector bracket (51 mm)', new T.CylinderGeometry(0.02, 0.03, 0.051, 12), M.frame, [-0.95, L.y1 + 0.055, 0.75])
  add(lan, 'INRRI dome (8 cube corners)', new T.SphereGeometry(0.03, 16, 8, 0, PI * 2, 0, PI / 2), M.lens, [-0.95, L.y1 + 0.08, 0.75])
  anchor('inrri', lan, [-0.95, L.y1 + 0.1, 0.75])
  add(lan, 'DORN radon detector (France, 4.5 kg)', new T.BoxGeometry(0.25, 0.27, 0.42), M.white, [-0.95, L.y1 + 0.165, -0.65])
  add(lan, 'NILS negative-ion analyser (ESA/Sweden)', new T.BoxGeometry(0.22, 0.18, 0.22), M.box, [1.0, L.y1 + 0.12, 0.55])
  add(lan, 'NILS sensor head', new T.CylinderGeometry(0.06, 0.06, 0.08, 16), M.frame, [1.0, L.y1 + 0.25, 0.55])
  anchor('dorn', lan, [-0.95, L.y1 + 0.3, -0.65])
  anchor('nils', lan, [1.0, L.y1 + 0.3, 0.55])
  // drill column on -z [S drill + LRPR around it, M geometry]
  const DR = D.drill
  const colH = DR.y1 - DR.y0
  add(lan, 'Drill column (truss)', new T.BoxGeometry(DR.w, colH, DR.w), M.frame, [DR.x, (DR.y0 + DR.y1) / 2, DR.z])
  for (const y of [DR.y0 + 0.4, DR.y1 - 0.5]) add(lan, 'Drill column bracket', new T.BoxGeometry(0.12, 0.08, Math.abs(DR.z) - L.af / 2 - DR.w / 2 + 0.02), M.frame, [DR.x, y, -(L.af / 2 + (Math.abs(DR.z) - L.af / 2 - DR.w / 2) / 2)])
  add(lan, 'Drill motor (rotary-percussive)', new T.CylinderGeometry(0.1, 0.1, 0.24, 20), M.engine, [DR.x, DR.y1 + 0.12, DR.z])
  const dext = pivot(lan, 'drill_extend', [DR.x, DR.y0, DR.z], [0, -1, 0])
  pivots.drill = dext
  add(dext, 'Drill string (2 m)', new T.CylinderGeometry(0.018, 0.018, 2.0, 16), M.drill, [0, 1.0 - 0.02, 0])
  add(dext, 'Drill crown', new T.CylinderGeometry(0.022, 0.018, 0.05, 16), M.bit, [0, -0.04, 0])
  cut(add(dext, 'Regolith core in its bag (1.1 m)', new T.CylinderGeometry(0.012, 0.012, 1.1, 12), M.core, [0, 0.55, 0]))
  anchor('drill_tip', dext, [0, -0.065, 0])
  // the arm: turret yaw, shoulder, elbow, wrist; a scoop at the end [S 4 DOF, E lengths]
  const A = D.arm
  add(lan, 'Arm base', new T.CylinderGeometry(0.13, 0.15, 0.08, 24), M.frame, [A.base[0], A.base[1] + 0.04, A.base[2]])
  const yaw = pivot(lan, 'arm_yaw', [A.base[0], A.base[1] + 0.08, A.base[2]], [0, 1, 0])
  add(yaw, 'Arm turret', new T.CylinderGeometry(0.1, 0.12, 0.16, 20), M.white, [0, 0.08, 0])
  const sh = pivot(yaw, 'arm_shoulder', [0, 0.17, 0], [1, 0, 0])
  add(sh, 'Shoulder joint', new T.CylinderGeometry(0.08, 0.08, 0.18, 20).rotateZ(PI / 2), M.engine)
  tube(sh, 'Upper arm (carbon tube)', [0, 0, 0], [0, 0, A.up], 0.05, M.white, 16)
  const el = pivot(sh, 'arm_elbow', [0, 0, A.up], [1, 0, 0])
  add(el, 'Elbow joint', new T.CylinderGeometry(0.065, 0.065, 0.16, 20).rotateZ(PI / 2), M.engine)
  tube(el, 'Forearm (carbon tube)', [0, 0, 0], [0, 0, A.fore], 0.042, M.white, 16)
  const wr = pivot(el, 'arm_wrist', [0, 0, A.fore], [1, 0, 0])
  add(wr, 'Wrist joint', new T.CylinderGeometry(0.05, 0.05, 0.13, 16).rotateZ(PI / 2), M.engine)
  add(wr, 'Sampler head', new T.BoxGeometry(0.12, 0.1, 0.2), M.engine, [0, 0, 0.12])
  add(wr, 'Scoop (0.3 x 0.15 m)', new T.BoxGeometry(0.15, 0.08, 0.16), M.frame, [0, -0.02, 0.29])
  cut(add(wr, 'Scooped regolith', new T.BoxGeometry(0.12, 0.04, 0.12), M.regolithIn, [0, 0.0, 0.29]))
  add(wr, 'Arm camera', new T.BoxGeometry(0.06, 0.06, 0.08), M.box, [0.08, 0.05, 0.1])
  anchor('scoop', wr, [0, -0.06, A.hand])
  pivots.arm = { yaw, sh, el, wr }
  // flag on +z: a folding mast from the side panel [S 11.3 g basalt flag, M size]
  const fl = pivot(lan, 'flag_mast', [-0.75, 1.05, L.af / 2 + 0.02], [1, 0, 0])
  pivots.flag = fl
  add(lan, 'Flag mast hinge', new T.BoxGeometry(0.1, 0.08, 0.04), M.frame, [-0.75, 1.05, L.af / 2 + 0.02])
  tube(fl, 'Flag mast', [0, 0, 0], [0, 0.75, 0], 0.012, M.strut, 8)
  add(fl, 'Flag (basalt fibre, 11.3 g)', new T.PlaneGeometry(0.6, 0.4), M.red, [0.31, 0.53, 0])
  add(fl, 'Flag large star', new T.CircleGeometry(0.045, 5), M.yellow, [0.13, 0.64, 0.002])
  anchor('flag', fl, [0.31, 0.75, 0])
  // Jinchan mini-rover (5 kg) hung on the -x side panel [S], wheels on both faces [S]
  const jin = grp('jinchan', 'Jinchan mini-rover 金蟾 (5 kg)', lan)
  jin.position.set(-(L.af / 2 + 0.06), 0.75, 0.55)
  add(jin, 'Jinchan body', new T.BoxGeometry(0.1, 0.2, 0.3), M.white)
  add(jin, 'Jinchan solar cells', new T.BoxGeometry(0.102, 0.16, 0.24), M.cells)
  for (const [y, z] of [[0.08, 0.13], [-0.08, 0.13], [0.08, -0.13], [-0.08, -0.13]]) add(jin, 'Jinchan wheel (Ø 8 cm)', new T.CylinderGeometry(0.04, 0.04, 0.03, 16).rotateZ(PI / 2), M.rubber, [-0.065, y, z])
  add(jin, 'Jinchan camera', new T.CylinderGeometry(0.015, 0.015, 0.02, 12).rotateX(PI / 2), M.lens, [0, 0, 0.16])
  add(lan, 'Jinchan release bracket', new T.BoxGeometry(0.03, 0.1, 0.1), M.frame, [-(L.af / 2 + 0.005), 0.75, 0.55])
  anchor('jinchan', jin, [0, 0.12, 0])
  anchor('lander', lan, [0, 1.15, OCT(L.af)])
  anchor('legs', lan, [1.5, 0.8, 1.5])

  // =================================================================== ascender
  const AS = D.asc
  const asc = grp('ascender', 'Ascender 上升器', root, L.y1)
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + k * PI / 2
    add(asc, 'Ascender separation post', new T.CylinderGeometry(0.04, 0.05, 0.1, 12), M.frame, [Math.sin(a) * 0.55, 0.05 + 0.03, Math.cos(a) * 0.55])
  }
  add(asc, 'Ascender body (gold MLI)', octPrism(AS.af, AS.h - 0.13), M.goldMli2, [0, 0.13 + (AS.h - 0.13) / 2, 0])
  add(asc, 'Ascender base plate', octPrism(AS.af - 0.02, 0.03), M.frame, [0, 0.145, 0])
  add(asc, 'Ascender top plate', octPrism(AS.af - 0.04, 0.03), M.frame, [0, AS.h + 0.015, 0])
  add(asc, 'Ascender engine (3,000 N) nozzle', lathe([[0.14, 0.03], [0.1, 0.09], [0.05, 0.16], [0.05, 0.2]], 32), M.nozzle)
  add(asc, 'Ascender engine nozzle inside', lathe([[0.135, 0.03], [0.095, 0.09], [0.045, 0.16], [0, 0.16]], 32), M.soot)
  anchor('asc_engine', asc, [0, 0.03, 0])
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + k * PI / 2
    cut(add(asc, `Ascender tank ${k + 1}`, new T.SphereGeometry(0.27, 28, 14), M.tank, [Math.sin(a) * 0.36, 0.52, Math.cos(a) * 0.36]))
    const g = new T.Group(); g.name = 'Ascender thruster pair'; g.position.set(Math.sin(a) * OCT(AS.af) * 0.97, AS.h - 0.12, Math.cos(a) * OCT(AS.af) * 0.97); g.rotation.y = a; asc.add(g)
    add(g, 'Thruster block', new T.BoxGeometry(0.1, 0.08, 0.06), M.engine)
    for (const s of [1, -1]) add(g, 'Thruster nozzle', new T.CylinderGeometry(0.012, 0.02, 0.05, 10).rotateX(PI / 2), M.nozzle, [s * 0.03, 0, 0.05])
  }
  for (const s of [1, -1]) {
    add(asc, 'Ascender panel bracket', new T.BoxGeometry(0.08, 0.1, 0.1), M.frame, [s * (AS.af / 2 + 0.04), 0.55, 0])
    add(asc, 'Ascender fixed solar panel', new T.BoxGeometry(D.apanel.L, D.apanel.H, 0.03), M.cells, [s * (AS.af / 2 + 0.08 + D.apanel.L / 2 - 0.0), 0.55, 0])
  }
  // docking face: 3 rods at 120° round the sample-container hatch [S]
  for (let k = 0; k < 3; k++) {
    const a = PI / 2 + k * 2 * PI / 3
    tube(asc, `Docking rod ${k + 1}`, [Math.sin(a) * AS.rods, AS.h + 0.03, Math.cos(a) * AS.rods], [Math.sin(a) * AS.rods, AS.h + 0.22, Math.cos(a) * AS.rods], 0.02, M.rod, 12)
    add(asc, `Docking rod ${k + 1} knob`, new T.SphereGeometry(0.032, 12, 8), M.rod, [Math.sin(a) * AS.rods, AS.h + 0.22, Math.cos(a) * AS.rods])
  }
  add(asc, 'Sample-container hatch ring', new T.TorusGeometry(0.12, 0.012, 8, 32).rotateX(PI / 2), M.frame, [0, AS.h + 0.035, 0])
  add(asc, 'Docking transponder', new T.BoxGeometry(0.1, 0.06, 0.1), M.white, [0.45, AS.h + 0.06, -0.3])
  const cont = grp('container', 'Sample container (sealed)', asc, AS.h - 0.27)
  add(cont, 'Sample container (Ø 0.18 m)', new T.CylinderGeometry(0.09, 0.09, 0.3, 24), M.container, [0, 0.15, 0])
  add(cont, 'Sample container lid', new T.CylinderGeometry(0.095, 0.095, 0.03, 24), M.frame, [0, 0.315, 0])
  anchor('container', cont, [0, 0.33, 0])
  anchor('ascender', asc, [0, 0.6, OCT(AS.af)])
  anchor('rods', asc, [0, AS.h + 0.25, 0])

  // =================================================================== orbiter, adapter, returner, truss (launch stack)
  const O = D.orb
  const orb = grp('orbiter', 'Orbiter 轨道器', root, STACK.orbiter)
  add(orb, 'Orbiter drum (aluminised MLI)', octPrism(O.af, O.h), M.silverMli, [0, O.h / 2, 0])
  add(orb, 'Orbiter top deck', octPrism(O.af - 0.04, 0.04), M.frame, [0, O.h + 0.02, 0])
  add(orb, 'Orbiter bottom deck', octPrism(O.af - 0.04, 0.04), M.frame, [0, -0.02, 0])
  for (const s of [1, -1]) add(orb, 'Orbiter radiator (white)', new T.BoxGeometry(1.1, 1.5, 0.02), M.radiator, [0, O.h / 2, s * (O.af / 2 + 0.011)])
  add(orb, 'Orbiter main engine (3,000 N)', lathe([[0.175, -0.47], [0.13, -0.36], [0.07, -0.22], [0.06, -0.1], [0.12, -0.04], [0.12, 0], [0, 0]], 40), M.nozzle)
  add(orb, 'Orbiter main engine inside', lathe([[0.17, -0.47], [0.125, -0.36], [0.065, -0.22], [0, -0.22]], 40), M.soot)
  anchor('orb_engine', orb, [0, -0.47, 0])
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + k * PI / 2
    cut(add(orb, `Orbiter propellant tank ${k + 1}`, new T.CylinderGeometry(0.45, 0.45, O.h, 28), M.tank, [Math.sin(a) * 0.95, O.h / 2, Math.cos(a) * 0.95]))
  }
  add(orb, 'High-gain antenna boom', new T.CylinderGeometry(0.03, 0.03, 0.5, 10), M.frame, [0.9, -0.25, 0.9])
  add(orb, 'High-gain antenna dish', lathe([[0.3, 0], [0.22, 0.04], [0, 0.07]], 32), M.white, [0.9, -0.55, 0.9])
  // wings on +-x: yoke + 3 panels; stowed folded flat on the side, deployed straight out (span 9.5 m [M])
  const [pw, ph] = O.panel
  pivots.owings = []
  for (const s of [1, -1]) {
    const w = pivot(orb, `orbiter_wing_${s > 0 ? 'px' : 'nx'}`, [s * (O.af / 2 + 0.03), O.h / 2, 0], [s, 0, 0])
    add(orb, 'Orbiter wing drive', new T.BoxGeometry(0.06, 0.2, 0.2), M.frame, [s * (O.af / 2 + 0.03), O.h / 2, 0])
    const parts = []
    add(w, 'Orbiter wing yoke', new T.BoxGeometry(O.yoke, 0.05, 0.5), M.frame, [s * O.yoke / 2, 0, 0])
    for (let i = 0; i < 3; i++) {
      const p = new T.Group(); p.name = `Orbiter wing panel ${i + 1}`; w.add(p)
      add(p, 'Orbiter solar panel', new T.BoxGeometry(pw, 0.03, ph), M.cells)
      add(p, 'Orbiter solar panel back', new T.BoxGeometry(pw, 0.008, ph), M.panelBack, [0, -0.019, 0])
      parts.push(p)
    }
    w.userData.s = s
    w.userData.panels = parts
    pivots.owings.push(w)
  }
  anchor('orbiter', orb, [0, O.h / 2, OCT(O.af)])

  // adapter cone (between the orbiter top and the lander bottom) [S, M size]
  const ad = grp('adapter', 'Adapter cone 连接支架', root, STACK.adapter)
  const adH = L.y0 - STACK.adapter
  add(ad, 'Adapter cone shell', new T.CylinderGeometry(1.25, 1.75, adH, 48, 1, true), M.adapter, [0, adH / 2, 0])
  ring(ad, 'Adapter lower ring', 1.75, 0.03, M.frame, 0.03)
  ring(ad, 'Adapter upper ring (separation nuts)', 1.25, 0.03, M.frame, adH - 0.03)
  anchor('adapter', ad, [0, adH / 2, 1.5])

  // returner (heat shield down) [D Ø 1.25 m, M profile]
  const RT = D.ret
  const ret = grp('returner', 'Returner 返回器', root, STACK.returner)
  const capH = RT.Rs - Math.sqrt(RT.Rs ** 2 - RT.R ** 2)
  const shield = []
  for (let i = 0; i <= 10; i++) { const r = (RT.R - 0.03) * i / 10; shield.push([r, RT.Rs - Math.sqrt(RT.Rs ** 2 - r * r)]) }
  add(ret, 'Returner heat shield (ablator)', lathe([[0, 0], ...shield, [RT.R, capH + 0.02], [RT.R - 0.005, capH + 0.05]], 64), M.ablator)
  add(ret, 'Returner side wall (ablative tiles)', lathe([[RT.R - 0.005, capH + 0.05], [RT.R - 0.06, capH + 0.2], [RT.top + 0.02, RT.h - 0.03], [RT.top, RT.h], [0, RT.h]], 64), M.backshell)
  ring(ret, 'Returner shoulder seal', RT.R - 0.01, 0.012, M.frame, capH + 0.04)
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2 + PI / 4, r = 0.525
    add(ret, 'Returner roll thruster', new T.CylinderGeometry(0.02, 0.025, 0.04, 10).rotateX(PI / 2), M.nozzle, [Math.sin(a) * r, capH + 0.3, Math.cos(a) * r]).rotation.y = a
  }
  cut(add(ret, 'Parachute compartment (drogue 2 m², main ~50 m²)', new T.CylinderGeometry(0.16, 0.16, 0.22, 24), M.white, [0.27, RT.h - 0.3, 0]))
  cut(add(ret, 'Returner sample canister seat', new T.CylinderGeometry(0.11, 0.11, 0.9, 24), M.frame, [0, 0.46, 0]))
  anchor('returner', ret, [0, 0.45, RT.R])
  anchor('heatshield', ret, [0, 0.05, 0])
  // supports on the orbiter top deck
  for (let k = 0; k < 3; k++) {
    const a = k * 2 * PI / 3
    tube(ret, 'Returner support strut', [Math.sin(a) * 0.45, 0.06, Math.cos(a) * 0.45], [Math.sin(a) * 0.9, 0.0, Math.cos(a) * 0.9], 0.03, M.frame, 8)
  }

  // docking truss on the returner's back: 3 K-claws and the transfer channel [S]
  const TR = D.truss
  const tru = grp('truss', 'Docking truss 对接舱', root, STACK.truss)
  ring(tru, 'Truss lower ring', TR.r0, 0.025, M.frame, 0.025)
  ring(tru, 'Truss upper ring', TR.r1, 0.025, M.frame, TR.h)
  for (let k = 0; k < 6; k++) {
    const a0 = k * PI / 3, a1 = a0 + PI / 6
    tube(tru, 'Truss strut', [Math.sin(a0) * TR.r0, 0.025, Math.cos(a0) * TR.r0], [Math.sin(a1) * TR.r1, TR.h, Math.cos(a1) * TR.r1], 0.018, M.frame, 8)
    tube(tru, 'Truss strut', [Math.sin(a0) * TR.r0, 0.025, Math.cos(a0) * TR.r0], [Math.sin(a0 - PI / 6) * TR.r1, TR.h, Math.cos(a0 - PI / 6) * TR.r1], 0.018, M.frame, 8)
  }
  add(tru, 'Transfer channel (200-300 mm)', new T.CylinderGeometry(0.13, 0.13, TR.h + 0.03, 24, 1, true), M.frame, [0, TR.h / 2, 0])
  add(tru, 'Transfer ratchet drive (2 pawl sets, 4 strokes)', new T.BoxGeometry(0.14, 0.2, 0.1), M.engine, [0.2, TR.h * 0.55, 0])
  tube(tru, 'Ratchet drive mount', [0.13, TR.h * 0.55, 0], [TR.r0 + (TR.r1 - TR.r0) * 0.55, TR.h * 0.55, 0], 0.015, M.frame, 8)
  add(tru, 'Truss top plate', new T.CylinderGeometry(TR.r1, TR.r1, 0.03, 48), M.frame, [0, TR.h + 0.015, 0])
  add(tru, 'Docking radar (microwave, 100 km -> 20 m)', new T.BoxGeometry(0.16, 0.08, 0.12), M.white, [-0.5, TR.h + 0.07, 0.2])
  add(tru, 'Dual-band docking camera', new T.CylinderGeometry(0.04, 0.04, 0.1, 16), M.box, [0.45, TR.h + 0.08, -0.35])
  pivots.claws = []
  for (let k = 0; k < 3; k++) {
    const a = PI / 2 + k * 2 * PI / 3
    const base = new T.Vector3(Math.sin(a) * TR.claw, TR.h + 0.03, Math.cos(a) * TR.claw)
    const tdir = new T.Vector3(Math.cos(a), 0, -Math.sin(a))
    add(tru, `K-claw ${k + 1} base`, new T.BoxGeometry(0.1, 0.06, 0.1), M.engine, base.clone().setY(TR.h + 0.06).toArray())
    const pv = pivot(tru, `claw_${k + 1}`, base.clone().setY(TR.h + 0.09).toArray(), tdir.toArray())
    pv.userData.t = tdir
    // a K: an upright with two fingers; it swings in about the tangent to close on the rod
    add(pv, 'K-claw upright', new T.BoxGeometry(0.04, 0.24, 0.04), M.engine, [0, 0.12, 0])
    const out = new T.Vector3(Math.sin(a), 0, Math.cos(a))
    for (const [y, dy] of [[0.18, 0.08], [0.08, -0.06]]) {
      const f = add(pv, 'K-claw finger', new T.BoxGeometry(0.03, 0.12, 0.03), M.engine, out.clone().multiplyScalar(-0.04).setY(y + dy * 0.4).toArray())
      f.quaternion.setFromUnitVectors(Yv, new T.Vector3(-out.x * 0.6, dy > 0 ? 1 : -1, -out.z * 0.6).normalize())
    }
    pivots.claws.push(pv)
  }
  anchor('truss', tru, [0, TR.h + 0.1, TR.r1])
  anchor('claws', tru, [0, TR.h + 0.2, 0])

  // =================================================================== poses
  const k01 = (k) => Math.max(0, Math.min(1, k))
  // legs: stowed folded straight up beside the ascender (155° about the hinge tangent, inside the Ø 4.414 m envelope),
  // deployed at 0; the side struts lock on only at the end of the swing [M]
  const sideStruts = []
  for (const pv of pivots.legs) pv.traverse((o) => { if (/side strut/.test(o.name)) sideStruts.push(o) })
  const setLegs = (k) => {
    for (const pv of pivots.legs) pv.quaternion.setFromAxisAngle(pv.userData.t, (1 - k01(k)) * 2.7)
    for (const o of sideStruts) o.visible = k01(k) > 0.97
  }
  // lander wings: stowed hanging down the side (−90°), deployed 14° above level
  const setLanderWings = (k) => pivots.lwings.forEach((pv, i) => { const s = i ? -1 : 1; pv.quaternion.setFromAxisAngle(new T.Vector3(0, 0, 1), s * (-PI / 2 + k01(k) * (PI / 2 + D.lwing.tilt * PI / 180))) })
  // orbiter wings: stowed = the 3 panels stacked flat on the side, length vertical; deployed = in a line along x
  const setOrbWings = (k) => {
    const e = k01(k)
    for (const w of pivots.owings) {
      const s = w.userData.s
      w.userData.panels.forEach((p, i) => {
        const u = k01(e * 3 - i * 0.6) // the outer panels unfold a little after the inner ones
        const sx = s * (0.07 + 0.035 * i), sy = 0
        const dx = s * (O.yoke + pw * (i + 0.5) + 0.02 * i), dy = 0
        p.position.set(sx + (dx - sx) * u, sy + (dy - sy) * u, 0)
        p.rotation.set(0, 0, s * (1 - u) * PI / 2)
      })
    }
  }
  // arm poses (radians): yaw about +y, shoulder/elbow/wrist about local x (positive = down)
  // two-link IK to put the scoop at a point with the hand hanging straight down (elbow up)
  const SH = new T.Vector3(A.base[0], A.base[1] + 0.25, A.base[2])
  const armIK = (tx, ty, tz) => {
    const dx = tx - SH.x, dz = tz - SH.z, dy = ty + A.hand - SH.y
    const h = Math.hypot(dx, dz), r = Math.min(A.up + A.fore - 1e-3, Math.hypot(h, dy))
    const bend = Math.acos(Math.max(-1, Math.min(1, (r * r - A.up ** 2 - A.fore ** 2) / (2 * A.up * A.fore))))
    const e1 = Math.atan2(dy, h) + Math.atan2(A.fore * Math.sin(bend), A.up + A.fore * Math.cos(bend))
    const e2 = e1 - bend
    return { yaw: Math.atan2(dx, dz), sh: -e1, el: bend, wr: PI / 2 + e2 }
  }
  const ARM = {
    stow: { yaw: -1.6, sh: 0.02, el: 2.9, wr: 0.1 },
    reach: armIK(0.75, 0.04, 3.25), // the scoop on the ground ~2 m out on +z [E reach]
    lift: armIK(0.9, 1.6, 2.6),
    pour: armIK(0, AS.h + L.y1 + 0.42, 0), // over the container on the ascender top
  }
  const setArm = (pose) => {
    const p = typeof pose === 'string' ? ARM[pose] : pose
    const a = pivots.arm
    a.yaw.rotation.set(0, p.yaw, 0); a.sh.rotation.set(p.sh, 0, 0); a.el.rotation.set(p.el, 0, 0); a.wr.rotation.set(p.wr, 0, 0)
  }
  const setDrill = (depth) => { pivots.drill.position.y = DR.y0 - (DR.y0 + Math.max(-0.02, depth)) }
  const setFlag = (k) => pivots.flag.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), -(1 - k01(k)) * (PI - 0.05))
  const setClaws = (k) => { for (const pv of pivots.claws) pv.quaternion.setFromAxisAngle(pv.userData.t, (1 - k01(k)) * 0.5) }
  // the container: 0 in the ascender, 1 pulled up 0.6 m (through the truss channel into the returner, in the docked pose)
  const setContainer = (k) => { G.container.position.y = AS.h - 0.27 + 0.6 * k01(k) }
  setLegs(state === 'landed' ? 1 : 0)
  setLanderWings(state === 'landed' ? 1 : 0)
  setOrbWings(state === 'landed' ? 1 : 0)
  setArm('stow')
  setDrill(-0.02)
  setFlag(0)
  setClaws(0)
  setContainer(0)
  if (state === 'landed') for (const k of ['orbiter', 'adapter', 'returner', 'truss']) G[k].visible = false

  finish(root, opts.finish)
  return { root, groups: G, pivots, anchors, mat: M, dims: D, STACK, ARM, armIK, setLegs, setLanderWings, setOrbWings, setArm, setDrill, setFlag, setClaws, setContainer }
}
