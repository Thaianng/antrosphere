// Luna 16 (Ye-8-5 No. 406, September 1970): the first robotic sample return, shared by Antrosphere and the teardown pages
// (browser-safe: three.js only). Metres; +y up, y = 0 on the ground under the footpads, the axis through the return
// capsule. Numbers and tags: scripts/crafts/LUNA16-FACTS.md ([S] sourced, [D] derived, [E] read off a photo, [M] MODEL).
//  - KT landing stage (0-1.50): four spherical propellant tanks "linked together in a square" [S] (Ø 0.94 m [M]) held by a
//    lower and an upper square frame, the KTDU-417 under the middle (main chamber + two verniers [S]), four legs on the
//    diagonals with shock struts and dished footpads [M], the DA-018 Doppler meter, the Vega radar altimeter and the
//    Kvant gamma altimeter under the lower frame [S, positions M]; in cruise two jettisonable side packages with
//    cylindrical tanks on +-x [S, sizes M] (opts.state 'cruise');
//  - the toroidal instrument compartment on top of the KT, the launch table of the return rocket [S];
//  - the return rocket (1.87-3.20): three spherical tanks, the central one Ø 0.67 m (oxidizer) and two Ø 0.53 m (fuel)
//    [S], the single-shot main engine under the central tank and four steering nozzles [S], the Ø 0.56 m instrument
//    cylinder on the central tank [S] with four whip antennas [S];
//  - the Ø 0.50 m return capsule on top [S]: asbestos-textolite heat shield [S], four elastic direction-finder antennas
//    [S], the sample hatch [M position] at the lower -z quadrant where the drill puts the core in;
//  - the GZU drill rig on -z: an azimuth turntable on an outrigger truss, the boom (elevation drive), the drill unit
//    (rotary-percussive, Ø 26 mm drill string, 0.36 m travel) [S/M]. Stowed, the drill head lies against the capsule
//    hatch; for drilling the boom swings 190 deg out and down over the side [S motion, M geometry].
// Height to the capsule top 3.67 m, 3.96 m to the antenna tips (Luna 24's sourced 3.96 m [S]; Luna 16 unsourced [M]).
// buildLuna16(opts) -> {root, groups, pivots, anchors, mat, dims, setDrill(k), setExtend(k), setHatch(k), setAscent(dy),
// setSidePackages(on)}. opts: state 'landed' (default) | 'cruise' | 'drilling' | 'transfer' | 'liftoff', fill (KT 0.06,
// ascent 1.0 [M]), finish.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { finish, markCutaway, pivot, paintPanelTex, kaptonTex, foilTex } from './finish.mjs'

const PI = Math.PI
const Yv = new T.Vector3(0, 1, 0)

export const L16 = {
  kt: { R: 0.47, c: 0.5, y: 1.02, yLow: 0.62, yUp: 1.42 }, // KT spheres (centres at +-c, y) and frames [M]
  leg: { root: 1.02, pad: 1.65, padR: 0.17, padY: 0.12 }, // along the diagonals [M]
  ktdu: { exit: 0.3, re: 0.24, rt: 0.07, throat: 0.58, top: 0.9 }, // [M from Astronautix 0.73 x 0.79 m envelope]
  torus: { y: 1.68, R: 0.6, r: 0.17 }, // toroidal instrument compartment [M]
  sep: 1.87, // ascent stage separation plane [M]
  asc: { Rc: 0.335, Rp: 0.265, yc: 2.455, yp: 2.4, xp: 0.62, exit: 1.8 }, // [S diameters, M placement]
  cyl: { r: 0.28, y0: 2.64, y1: 3.2 }, // instrument cylinder Ø 0.56 m [S], height [M]
  cap: { R: 0.25, c: 3.414 }, // return capsule Ø 0.50 m [S]
  drill: { B: [0, 1.743, -1.1635], boom: 0.95, unit: 0.55, unitR: 0.12, string: 0.35, stroke: 0.36, swing: -190.4 }, // [M]
}
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647)
const lathe = (pts, seg = 64) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
const hasDOM = () => typeof document !== 'undefined'

export const LUNA16_MAT = () => {
  const std = (name, color, roughness, metalness, kind, extra = {}) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    m.userData.kind = kind
    return m
  }
  const tex = (name, base, roughness, metalness, p, kind = 'paint', extra = {}) => {
    const t = paintPanelTex({ base, ...p })
    return std(name, t ? 0xffffff : new T.Color(base).getHex(), roughness, metalness, kind, { map: t, ...extra })
  }
  // KT and return-rocket tanks: welded aluminium spheres in light grey enamel, eight gores round, no rivets [M colour]
  const ktGore = PI * 2 * L16.kt.R / 8
  const ascGore = PI * 2 * L16.asc.Rc / 6
  const gold = kaptonTex({ base: '#c4943a', seed: 7, tileM: 0.9, wrinkles: 0.9 })
  const silver = foilTex({ base: '#b8bcc0', seed: 11, tileM: 0.7 })
  return {
    ktTank: tex('KT propellant tank (welded aluminium, light grey enamel)', '#b4b7b2', 0.5, 0.25, { panelW: ktGore, panelH: ktGore, seam: 0.35, rivets: false, grime: 0.25, streaks: 0.1, tone: 0.025, stagger: false, seed: 61, tileM: ktGore * 2 }),
    ascTank: tex('Return rocket tank (welded aluminium, light grey enamel)', '#c3c5c0', 0.48, 0.25, { panelW: ascGore, panelH: ascGore, seam: 0.3, rivets: false, grime: 0.18, streaks: 0.05, tone: 0.02, stagger: false, seed: 67, tileM: ascGore * 2 }),
    torus: tex('Toroidal instrument compartment (light grey paint, riveted)', '#a9aca8', 0.55, 0.3, { panelW: 0.42, panelH: 0.27, seam: 0.5, rivets: true, rivetPitch: 0.035, grime: 0.25, streaks: 0.1, seed: 71, tileM: 0.84 , size: 512 }),
    capsule: tex('Return capsule heat shield (asbestos-textolite)', '#5f4c3c', 0.82, 0.05, { panelW: 0.196, panelH: 0.196, seam: 0.3, rivets: false, grime: 0.5, streaks: 0, tone: 0.06, stagger: true, seed: 73, tileM: 0.392 , size: 512 }),
    sidePack: tex('Side package tank (light grey enamel)', '#b0b3ae', 0.5, 0.25, { panelW: 0.38, panelH: 0.5, seam: 0.35, rivets: false, grime: 0.2, streaks: 0.08, seed: 79, tileM: 1.0 , size: 512 }),
    unit: tex('Drill unit housing (grey paint)', '#8d918f', 0.55, 0.3, { panelW: 0.19, panelH: 0.28, seam: 0.45, rivets: true, rivetPitch: 0.025, grime: 0.3, streaks: 0.05, seed: 83, tileM: 0.56 , size: 512 }),
    goldMli: std('Instrument cylinder thermal blanket (gold Kapton)', gold ? 0xffffff : 0xc4943a, 0.4, 0.8, 'foil', { map: gold }),
    silverMli: std('Equipment wrap (aluminised foil)', silver ? 0xffffff : 0xb8bcc0, 0.3, 0.9, 'foil', { map: silver }),
    frame: std('KT frame (anodised aluminium, dark grey)', 0x4f5458, 0.42, 0.75, 'brushed'),
    strut: std('Leg strut (aluminium alloy)', 0xa9aeb3, 0.35, 0.85, 'brushed'),
    rod: std('Shock absorber rod (chromed steel)', 0xd0d3d6, 0.15, 1.0, 'brushed'),
    pad: std('Footpad (aluminium honeycomb, sheet skin)', 0x9ea3a8, 0.45, 0.75, 'brushed'),
    steel: std('Fittings (stainless steel)', 0x9ea2a6, 0.3, 0.9, 'brushed'),
    engine: std('Engine hardware (steel)', 0x6e7175, 0.4, 0.85, 'brushed'),
    nozzle: std('Engine nozzle (heat-tinted steel)', 0x4a4643, 0.45, 0.8, 'brushed', { side: T.DoubleSide }),
    soot: std('Nozzle inside (soot)', 0x24221f, 0.75, 0.4, 'paint', { side: T.BackSide }),
    pipe: std('Propellant line (stainless steel)', 0xb4b7ba, 0.28, 0.9, 'brushed'),
    box: std('Equipment box (black paint)', 0x262729, 0.6, 0.2, 'paint'),
    white: std('Radar antenna radome (white paint)', 0xe6e4dc, 0.55, 0.0, 'paint'),
    whip: std('Antenna whip (spring steel)', 0xc8cbce, 0.25, 0.95, 'brushed'),
    tape: std('Capsule antenna (elastic steel tape)', 0xc2c4c4, 0.3, 0.9, 'brushed'),
    lens: std('Telephotometer window (glass)', 0x141a20, 0.06, 0.4, null),
    drill: std('Drill string (hardened steel)', 0x8c8f94, 0.3, 0.9, 'brushed'),
    bit: std('Drill crown (tungsten carbide)', 0x4d4f52, 0.35, 0.8, 'brushed'),
    rubber: std('Cable (black insulation)', 0x1c1c1d, 0.8, 0.0, 'paint'),
    inner: std('Capsule inner shell (fibreglass honeycomb)', 0xc9b98e, 0.7, 0.1, 'cloth', { side: T.DoubleSide }),
    container: std('Hermetic soil container (titanium)', 0x9aa0a5, 0.35, 0.85, 'brushed'),
    chute: std('Parachute pack (nylon bag)', 0xe2ddcc, 0.85, 0.0, 'cloth'),
    regolith: std('Regolith core (lunar soil)', 0x4c4a47, 0.95, 0.0, null),
    battery: std('Silver-zinc battery (green paint)', 0x4f6b4a, 0.6, 0.2, 'paint'),
    red: std('Recovery gas bottle (red paint)', 0xa3271f, 0.5, 0.2, 'paint'),
    ox: std('N2O4 (oxidizer)', 0x9c4a1e, 0.12, 0.0, null, { transparent: true, opacity: 0.6, side: T.DoubleSide }),
    fuel: std('UDMH (fuel)', 0xe8e2b0, 0.12, 0.0, null, { transparent: true, opacity: 0.55, side: T.DoubleSide }),
  }
}

/** a sphere of radius r filled from the bottom to fraction f of its volume (y relative to the centre) */
function liquidSphere(r, f) {
  // volume of a cap of height h: pi h^2 (3r - h) / 3; solve for h by bisection
  const V = (h) => PI * h * h * (3 * r - h) / 3, tot = (4 / 3) * PI * r ** 3
  let a = 0, b = 2 * r
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (V(m) < f * tot) a = m; else b = m }
  const yl = -r + a, pts = []
  const n = 24
  for (let i = 0; i <= n; i++) { const y = -r + (yl + r) * (i / n); pts.push([Math.sqrt(Math.max(0, r * r - y * y)), y]) }
  pts.unshift([0, -r]); pts.push([0, yl])
  return lathe(pts, 48)
}

export function buildLuna16(opts = {}) {
  const M = opts.mat ?? LUNA16_MAT()
  const state = opts.state ?? 'landed'
  const D = L16
  const root = new T.Group(); root.name = 'Luna 16 (Ye-8-5 No. 406)'
  root.userData = { units: 'metres', origin: 'ground under the footpads, on the axis', up: '+y', heightMetres: 3.96 }
  const G = {}
  const grp = (k, name, parent = root) => { const g = new T.Group(); g.name = name; parent.add(g); G[k] = g; return g }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const V = (a) => (a.isVector3 ? a : new T.Vector3(...a))
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = V(a), B = V(b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Yv, d.normalize()); return m
  }
  const aim = (g, name, geo, mat, p, dir) => { const m = add(g, name, geo, mat); m.position.copy(V(p)); m.quaternion.setFromUnitVectors(Yv, V(dir).clone().normalize()); return m }
  const pivots = {}, anchors = {}
  const anchor = (k, g, p) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.copy(V(p)); g.add(o); anchors[k] = o }
  const fill = opts.fill ?? {}
  const cut = (m) => markCutaway(m)

  // ======================================================================= KT landing stage
  const kt = grp('kt', 'KT landing stage')
  const K = D.kt
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
  corners.forEach(([sx, sz], i) => {
    const x = sx * K.c, z = sz * K.c
    const ox = i % 2 === 0 // two oxidizer, two fuel tanks, diagonally opposite [M]
    add(kt, `KT propellant tank ${i + 1} (${ox ? 'oxidizer' : 'fuel'})`, new T.SphereGeometry(K.R, 64, 32), M.ktTank, [x, K.y, z])
    add(kt, `KT tank ${i + 1} equator weld land`, new T.TorusGeometry(K.R, 0.008, 6, 96).rotateX(PI / 2), M.ktTank, [x, K.y, z])
    // seats: rings round the sphere where the frames hold it (sphere radius 0.247 m at +-0.40 m)
    const rs = Math.sqrt(K.R ** 2 - 0.4 ** 2)
    for (const y of [K.yLow, K.yUp]) add(kt, `KT tank ${i + 1} seat ring`, new T.TorusGeometry(rs, 0.025, 10, 48).rotateX(PI / 2), M.frame, [x, y, z])
    cut(add(kt, `KT tank ${i + 1} ${ox ? 'N2O4' : 'UDMH'} residual`, liquidSphere(K.R - 0.006, fill.kt ?? 0.06), ox ? M.ox : M.fuel, [x, K.y, z]))
    // outlet and line to the engine
    tube(kt, `KT tank ${i + 1} outlet line`, [x * 0.9, K.y - K.R + 0.02, z * 0.9], [sx * 0.1, 0.8, sz * 0.1], 0.018, M.pipe, 10)
  })
  // frames: square beams between the seats, diagonal beams to the engine ring, posts at the edge midpoints
  const rs = Math.sqrt(K.R ** 2 - 0.4 ** 2)
  for (const y of [K.yLow, K.yUp]) {
    const tag = y === K.yLow ? 'Lower' : 'Upper'
    for (const s of [1, -1]) {
      add(kt, `${tag} frame beam (along x)`, new T.BoxGeometry(2 * (K.c - rs) + 0.04, 0.05, 0.05), M.frame, [0, y, s * K.c])
      add(kt, `${tag} frame beam (along z)`, new T.BoxGeometry(0.05, 0.05, 2 * (K.c - rs) + 0.04), M.frame, [s * K.c, y, 0])
    }
  }
  add(kt, 'Engine mount ring', new T.TorusGeometry(0.2, 0.025, 10, 48).rotateX(PI / 2), M.frame, [0, K.yLow, 0])
  for (const [sx, sz] of corners) {
    const d = new T.Vector3(sx, 0, sz).normalize()
    tube(kt, 'Lower frame diagonal beam', d.clone().multiplyScalar(0.19).setY(K.yLow), d.clone().multiplyScalar(K.c * Math.SQRT2 - rs + 0.01).setY(K.yLow), 0.022, M.frame, 8)
  }
  for (const s of [1, -1]) tube(kt, 'Vernier cross beam', [s * 0.21, K.yLow, 0], [s * (K.c - 0.02), K.yLow, 0], 0.02, M.frame, 8)
  for (const [x, z] of [[0, K.c], [0, -K.c], [K.c, 0], [-K.c, 0]]) tube(kt, 'Frame post', [x, K.yLow, z], [x, K.yUp, z], 0.028, M.frame, 10)

  // KTDU-417: main chamber + nozzle on the axis, two verniers on the cross beams [S two verniers, M shapes]
  const E = D.ktdu
  const eng = grp('ktdu', 'KTDU-417 landing engine', kt)
  const bell = [[E.re, E.exit], [E.re * 0.82, E.exit + 0.08], [E.re * 0.55, E.exit + 0.17], [E.rt * 1.25, E.throat - 0.04], [E.rt, E.throat]]
  add(eng, 'KTDU-417 nozzle', lathe(bell, 64), M.nozzle)
  add(eng, 'KTDU-417 nozzle inside', lathe(bell.map(([r, y]) => [r - 0.004, y]), 64), M.soot)
  add(eng, 'KTDU-417 nozzle exit ring', new T.TorusGeometry(E.re, 0.008, 8, 64).rotateX(PI / 2), M.engine, [0, E.exit, 0])
  add(eng, 'KTDU-417 combustion chamber', lathe([[E.rt, E.throat], [0.11, E.throat + 0.06], [0.12, 0.66], [0.12, 0.8], [0.09, 0.86], [0, 0.88]], 48), M.engine)
  add(eng, 'Turbopump', new T.CylinderGeometry(0.07, 0.07, 0.16, 24), M.engine, [0.17, 0.78, 0])
  tube(eng, 'Turbopump exhaust duct', [0.17, 0.7, 0], [0.2, 0.42, 0.06], 0.025, M.nozzle)
  tube(eng, 'Turbopump feed', [0.1, 0.78, 0], [0.12, 0.78, 0], 0.03, M.pipe)
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + k * PI / 2, d = new T.Vector3(Math.sin(a), 0, Math.cos(a))
    tube(eng, 'Engine mount strut', d.clone().multiplyScalar(0.115).setY(0.74), d.clone().multiplyScalar(0.19).setY(K.yLow), 0.014, M.steel, 8)
  }
  for (const s of [1, -1]) {
    const x = s * 0.33
    const vb = [[0.06, 0.4], [0.045, 0.45], [0.02, 0.5], [0.025, 0.52], [0.035, 0.56], [0.035, K.yLow - 0.02], [0, K.yLow - 0.01]]
    add(eng, `Vernier chamber (${s > 0 ? '+x' : '-x'})`, lathe(vb, 32), M.nozzle, [x, 0, 0])
    tube(eng, 'Vernier feed line', [x, 0.56, 0], [0.12, 0.7, 0], 0.01, M.pipe, 8)
  }

  // landing gear: four legs on the diagonals (shock strut, two side braces, an inner brace, a dished footpad) [M]
  const LG = D.leg
  pivots.legs = []
  corners.forEach(([sx, sz], i) => {
    const d = new T.Vector3(sx, 0, sz).normalize(), t = new T.Vector3(-sz, 0, sx).normalize()
    const at = (diag, y, tang = 0) => d.clone().multiplyScalar(diag).add(t.clone().multiplyScalar(tang)).setY(y)
    add(kt, `Leg ${i + 1} root bracket`, new T.BoxGeometry(0.45, 0.08, 0.14), M.frame, at(LG.root, 0.6).toArray()).quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d)
    const root0 = at(LG.root + 0.04, 0.58)
    const pv = pivot(kt, `leg_${i + 1}`, root0.toArray(), t.toArray())
    pivots.legs.push(pv)
    const L = (p) => p.clone().sub(root0)
    const knee = at(LG.pad, LG.padY + 0.02)
    // shock strut: cylinder on the upper 55 %, chromed rod below
    const mid = root0.clone().lerp(knee, 0.55)
    tube(pv, `Leg ${i + 1} shock absorber cylinder`, L(root0), L(mid), 0.045, M.strut, 16)
    tube(pv, `Leg ${i + 1} shock absorber rod`, L(mid.clone().lerp(root0, 0.08)), L(knee), 0.026, M.rod, 12)
    add(pv, `Leg ${i + 1} gland nut`, new T.CylinderGeometry(0.05, 0.05, 0.03, 16), M.steel, L(mid).toArray()).quaternion.setFromUnitVectors(Yv, knee.clone().sub(root0).normalize())
    for (const s of [1, -1]) tube(pv, `Leg ${i + 1} side brace`, L(at(LG.root, 0.58, s * 0.2)), L(knee), 0.016, M.strut, 8)
    tube(pv, `Leg ${i + 1} inner brace`, L(at(0.3, K.yLow)), L(knee), 0.016, M.strut, 8)
    add(pv, `Leg ${i + 1} ball joint`, new T.SphereGeometry(0.045, 16, 10), M.steel, L(knee).toArray())
    add(pv, `Leg ${i + 1} footpad`, lathe([[0, 0], [LG.padR * 0.8, 0], [LG.padR, 0.025], [LG.padR, 0.04], [LG.padR * 0.5, 0.08], [0.04, 0.1], [0, 0.1]], 48), M.pad, L(at(LG.pad, 0)).toArray())
    anchor(`footpad_${i + 1}`, kt, at(LG.pad, 0))
  })

  // descent sensors under the lower frame [S names, M positions]
  add(kt, 'DA-018 Doppler velocity meter (antenna block)', new T.BoxGeometry(0.4, 0.12, 0.2), M.box, [0, K.yLow - 0.085, K.c])
  for (const [x, z] of [[-0.12, 0.05], [0.12, 0.05], [-0.12, -0.05], [0.12, -0.05]]) add(kt, 'Doppler beam radome', new T.CylinderGeometry(0.04, 0.045, 0.02, 20), M.white, [x, K.yLow - 0.155, K.c + z])
  add(kt, 'Vega radar altimeter', new T.BoxGeometry(0.16, 0.09, 0.3), M.box, [-K.c, K.yLow - 0.07, 0])
  add(kt, 'Vega altimeter horn radome', new T.BoxGeometry(0.13, 0.02, 0.26), M.white, [-K.c, K.yLow - 0.122, 0])
  add(kt, 'Kvant gamma altimeter', new T.CylinderGeometry(0.06, 0.06, 0.16, 20), M.silverMli, [K.c, K.yLow - 0.105, 0])

  // toroidal instrument compartment on four pedestals (the return rocket's launch table) [S]
  const TR = D.torus
  add(kt, 'Toroidal instrument compartment', new T.TorusGeometry(TR.R, TR.r, 32, 96).rotateX(PI / 2), M.torus, [0, TR.y, 0])
  for (const [x, z] of [[0, K.c], [0, -K.c], [K.c, 0], [-K.c, 0]]) tube(kt, 'Compartment pedestal', [x, K.yUp, z], [x, 1.56, z], 0.04, M.frame, 12)
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2
    add(kt, 'Launch table bracket', new T.BoxGeometry(0.12, 0.05, 0.12), M.frame, [Math.sin(a) * TR.R, D.sep - 0.025, Math.cos(a) * TR.R])
  }
  // KT antennas on the compartment [M]
  for (const s of [1, -1]) {
    const a = PI / 4 * s + PI, p = new T.Vector3(Math.sin(a) * 0.76, TR.y + 0.05, Math.cos(a) * 0.76)
    add(kt, 'KT antenna base', new T.CylinderGeometry(0.025, 0.03, 0.04, 12), M.steel, p.toArray()).quaternion.setFromUnitVectors(Yv, new T.Vector3(Math.sin(a), 0.6, Math.cos(a)).normalize())
    tube(kt, 'KT whip antenna', p, p.clone().add(new T.Vector3(Math.sin(a) * 0.5, 0.85, Math.cos(a) * 0.5)), 0.006, M.whip, 6)
  }

  // drill outrigger truss on -z, the telephotometers and lamps on its crossbar [M]
  const DR = D.drill, B = V(DR.B)
  const tb = new T.Vector3(0, 1.70, B.z)
  for (const s of [1, -1]) tube(kt, 'Drill outrigger upper tube', [s * 0.2, K.yUp, -K.c], tb, 0.022, M.frame, 8)
  const lowA = new T.Vector3(0, 0.9, -K.c)
  tube(kt, 'Drill outrigger lower tube', lowA, tb, 0.024, M.frame, 8)
  const yCross = lowA.y + (tb.y - lowA.y) * ((-1.0 - lowA.z) / (tb.z - lowA.z))
  tube(kt, 'Telephotometer crossbar', [-0.3, yCross, -1.0], [0.3, yCross, -1.0], 0.02, M.frame, 8)
  for (const s of [1, -1]) {
    const x = s * 0.28
    add(kt, 'Telephotometer body', new T.CylinderGeometry(0.05, 0.05, 0.3, 24), M.silverMli, [x, yCross + 0.02, -1.0])
    add(kt, 'Telephotometer head', new T.SphereGeometry(0.055, 20, 12, 0, PI * 2, 0, PI / 2), M.engine, [x, yCross + 0.17, -1.0])
    add(kt, 'Telephotometer window', new T.BoxGeometry(0.02, 0.07, 0.015), M.lens, [x, yCross + 0.12, -1.05])
    add(kt, 'Floodlamp (drill area)', new T.BoxGeometry(0.07, 0.05, 0.05), M.box, [s * 0.18, yCross - 0.045, -1.0])
  }
  add(kt, 'Drill turntable base', new T.CylinderGeometry(0.09, 0.1, 0.05, 32), M.frame, [0, tb.y - 0.005, B.z])

  // jettisonable side packages (cruise + lunar orbit systems, cylindrical tanks) on +-x [S, sizes M]
  pivots.sidePackages = []
  for (const s of [1, -1]) {
    tube(kt, 'Side package mount beam', [s * K.c, K.y, 0], [s * 1.0, K.y, 0], 0.03, M.frame, 10)
    const sp = pivot(kt, `side_package_${s > 0 ? 'px' : 'nx'}`, [s * 1.0, K.y, 0], [s, 0, 0])
    pivots.sidePackages.push(sp)
    add(sp, 'Side package mounting plate', new T.BoxGeometry(0.03, 0.7, 0.9), M.frame, [s * 0.015, 0, 0])
    for (const dy of [-0.2, 0.2]) {
      add(sp, 'Side package cylindrical tank', lathe([[0, -0.5], [0.12, -0.49], [0.18, -0.44], [0.18, 0.44], [0.12, 0.49], [0, 0.5]], 48).rotateX(PI / 2), M.sidePack, [s * 0.21, dy, 0])
    }
    add(sp, 'Side package equipment compartment', new T.BoxGeometry(0.3, 0.2, 0.42), M.silverMli, [s * 0.18, 0.48, 0])
    add(sp, 'Attitude control nozzle cluster', new T.BoxGeometry(0.1, 0.1, 0.1), M.engine, [s * 0.08, 0, 0.4])
    add(sp, 'Attitude control nozzle cluster', new T.BoxGeometry(0.1, 0.1, 0.1), M.engine, [s * 0.08, 0, -0.4])
    sp.visible = state === 'cruise'
  }

  // ======================================================================= return rocket (ascent stage)
  const asc = pivot(root, 'ascent_stage', [0, D.sep, 0], [0, 1, 0])
  asc.name = 'pivot_ascent_stage'
  pivots.ascent = asc
  G.ascent = asc
  const A = D.asc, y0 = D.sep
  const ay = (y) => y - y0
  add(asc, 'Central tank (oxidizer, Ø 0.67 m)', new T.SphereGeometry(A.Rc, 56, 28), M.ascTank, [0, ay(A.yc), 0])
  cut(add(asc, 'Central tank N2O4', liquidSphere(A.Rc - 0.005, fill.ascent ?? 0.95), M.ox, [0, ay(A.yc), 0]))
  for (const s of [1, -1]) {
    const x = s * A.xp
    add(asc, `Peripheral tank (fuel, Ø 0.53 m, ${s > 0 ? '+x' : '-x'})`, new T.SphereGeometry(A.Rp, 48, 24), M.ascTank, [x, ay(A.yp), 0])
    cut(add(asc, 'Peripheral tank UDMH', liquidSphere(A.Rp - 0.005, fill.ascent ?? 0.95), M.fuel, [x, ay(A.yp), 0]))
    tube(asc, 'Tank interconnect collar', [s * (A.Rc - 0.01), ay(A.yp + 0.01), 0], [s * (A.xp - A.Rp + 0.01), ay(A.yp + 0.01), 0], 0.06, M.frame, 16)
    // legs on the launch table brackets
    tube(asc, 'Return rocket leg', [s * TR.R, 0, 0], [s * A.xp, ay(A.yp - A.Rp) + 0.01, 0], 0.03, M.frame, 10)
    add(asc, 'Leg foot', new T.BoxGeometry(0.1, 0.03, 0.1), M.steel, [s * TR.R, 0.015, 0])
    // two steering nozzles under each peripheral tank [S four, M placement]
    for (const sz of [1, -1]) {
      const p = new T.Vector3(x, ay(A.yp) - Math.sqrt(A.Rp ** 2 - 0.15 ** 2) + 0.01, sz * 0.15)
      add(asc, 'Steering nozzle', lathe([[0.03, -0.09], [0.012, -0.04], [0.016, 0], [0.022, 0.02], [0, 0.025]], 20), M.nozzle, p.toArray())
    }
  }
  for (const s of [1, -1]) {
    const top = new T.Vector3(0, ay(2.3), s * Math.sqrt(A.Rc ** 2 - (2.3 - A.yc) ** 2) + s * 0.0)
    tube(asc, 'Return rocket leg', [0, 0, s * TR.R], top, 0.03, M.frame, 10)
    add(asc, 'Leg foot', new T.BoxGeometry(0.1, 0.03, 0.1), M.steel, [0, 0.015, s * TR.R])
  }
  // main engine (single firing, ~1,900 kgf) under the central tank [S thrust, M shape]
  const ab = [[0.14, ay(A.exit)], [0.11, ay(A.exit) + 0.06], [0.07, ay(A.exit) + 0.13], [0.05, ay(1.98)], [0.08, ay(2.02)], [0.08, ay(2.1)], [0.06, ay(A.yc - A.Rc) + 0.01], [0, ay(A.yc - A.Rc) + 0.012]]
  add(asc, 'Return rocket main engine', lathe(ab, 40), M.nozzle)
  add(asc, 'Return rocket nozzle inside', lathe(ab.slice(0, 4).map(([r, y]) => [r - 0.004, y]), 40), M.soot)
  // instrument cylinder (Ø 0.56 m) on the central tank, four whip antennas [S]
  const C = D.cyl
  add(asc, 'Instrument compartment (Ø 0.56 m)', new T.CylinderGeometry(C.r, C.r, C.y1 - C.y0, 64, 1, false), M.goldMli, [0, ay((C.y0 + C.y1) / 2), 0])
  for (const y of [C.y0 + 0.01, C.y1 - 0.01]) add(asc, 'Instrument compartment frame ring', new T.TorusGeometry(C.r, 0.012, 8, 64).rotateX(PI / 2), M.frame, [0, ay(y), 0])
  add(asc, 'Gyro package', new T.BoxGeometry(0.16, 0.12, 0.1), M.box, [0, ay(2.9), C.r + 0.045])
  add(asc, 'Battery box', new T.BoxGeometry(0.14, 0.16, 0.09), M.silverMli, [C.r * 0.71 + 0.035, ay(2.85), -C.r * 0.71 - 0.035]).rotation.y = -PI / 4
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + k * PI / 2, d = new T.Vector3(Math.sin(a), 0, Math.cos(a))
    const p = d.clone().multiplyScalar(C.r).setY(ay(C.y1 - 0.06))
    add(asc, 'Whip antenna base', new T.CylinderGeometry(0.018, 0.022, 0.04, 12), M.steel, p.clone().add(d.clone().multiplyScalar(0.012)).toArray()).quaternion.setFromUnitVectors(Yv, d)
    tube(asc, 'Return rocket whip antenna', p.clone().add(d.clone().multiplyScalar(0.03)), p.clone().add(d.clone().multiplyScalar(0.55)).add(new T.Vector3(0, -0.25, 0)), 0.005, M.whip, 6)
  }
  // capsule cradle and four claws [M]
  add(asc, 'Capsule cradle ring', new T.TorusGeometry(0.2, 0.025, 10, 48).rotateX(PI / 2), M.steel, [0, ay(C.y1 + 0.025), 0])
  const CP = D.cap
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2 + PI / 4, d = new T.Vector3(Math.sin(a), 0, Math.cos(a))
    // a claw from the ring up the capsule's lower side (sphere point at 0.235 m out)
    const p0 = d.clone().multiplyScalar(0.2).setY(ay(C.y1 + 0.03)), yy = CP.c - Math.sqrt(CP.R ** 2 - 0.235 ** 2)
    const p1 = d.clone().multiplyScalar(0.235 + 0.008).setY(ay(yy))
    tube(asc, 'Capsule clamp claw', p0, p1, 0.012, M.steel, 8)
  }

  // ======================================================================= return capsule (Ø 0.50 m)
  const capP = pivot(asc, 'return_capsule', [0, ay(CP.c), 0], [0, 1, 0])
  pivots.capsule = capP
  G.capsule = capP
  add(capP, 'Return capsule heat shield (Ø 0.50 m)', new T.SphereGeometry(CP.R, 64, 32), M.capsule)
  add(capP, 'Capsule joint band', new T.TorusGeometry(CP.R, 0.008, 8, 96).rotateX(PI / 2), M.steel, [0, 0.04, 0])
  // four elastic direction-finder antennas from the top [S], a boss for each
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2, d = new T.Vector3(Math.sin(a) * 0.38, 0.92, Math.cos(a) * 0.38).normalize()
    const p = d.clone().multiplyScalar(CP.R - 0.004)
    add(capP, 'Antenna boss', new T.CylinderGeometry(0.016, 0.02, 0.025, 12), M.steel, p.toArray()).quaternion.setFromUnitVectors(Yv, d)
    tube(capP, 'Capsule direction-finder antenna (elastic tape)', p.clone().add(d.clone().multiplyScalar(0.01)), p.clone().add(d.clone().multiplyScalar(0.3)), 0.006, M.tape, 6)
  }
  // sample hatch on the lower -z quadrant (the drill's insert point) [M], hinged at its upper edge
  const hn = new T.Vector3(0, -0.3, -0.954).normalize()
  const H = hn.clone().multiplyScalar(CP.R)
  const hingeUp = new T.Vector3(0, 0.954, -0.3).normalize() // tangent pointing up the sphere
  const hinge = H.clone().add(hingeUp.clone().multiplyScalar(0.055)).add(hn.clone().multiplyScalar(0.004))
  add(capP, 'Sample hatch frame', new T.TorusGeometry(0.052, 0.006, 8, 32), M.steel, H.clone().add(hn.clone().multiplyScalar(-0.001)).toArray()).quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), hn)
  const hatch = pivot(capP, 'capsule_hatch', hinge.toArray(), [1, 0, 0])
  pivots.hatch = hatch
  aim(hatch, 'Sample hatch lid', new T.CylinderGeometry(0.05, 0.05, 0.012, 24), M.steel, H.clone().add(hn.clone().multiplyScalar(0.002)).sub(hinge), hn)
  // inside: inner shell, the hermetic soil container (Ø 68 mm) on the hatch axis, chute pack, batteries, gas bottles [S/M]
  cut(add(capP, 'Capsule inner shell', new T.SphereGeometry(CP.R - 0.045, 40, 20), M.inner))
  const cont = aim(capP, 'Hermetic soil container (Ø 68 mm)', new T.CylinderGeometry(0.034, 0.034, 0.17, 24), M.container, hn.clone().multiplyScalar(0.11), hn)
  cut(cont)
  cut(add(capP, 'Parachute pack (drogue 1.5 m², main 10 m²)', new T.CylinderGeometry(0.09, 0.09, 0.1, 24), M.chute, [0, 0.13, 0]))
  cut(add(capP, 'Battery (capsule)', new T.BoxGeometry(0.1, 0.07, 0.08), M.battery, [0.1, -0.03, 0.06]))
  for (const s of [1, -1]) cut(add(capP, 'Gas bottle (red)', new T.CylinderGeometry(0.025, 0.025, 0.12, 16), M.red, [s * 0.12, 0.02, 0.1]))
  cut(add(capP, 'Capsule equipment deck', new T.CylinderGeometry(0.19, 0.19, 0.012, 32), M.inner, [0, 0.07, 0]))

  // ======================================================================= GZU drill rig on -z [S motion, M geometry]
  const az = pivot(kt, 'drill_azimuth', B.toArray(), [0, 1, 0])
  pivots.drillAzimuth = az
  add(az, 'Drill azimuth drive (turntable)', new T.CylinderGeometry(0.07, 0.07, 0.04, 32), M.engine, [0, -0.033, 0])
  for (const s of [1, -1]) add(az, 'Elevation drive fork', new T.BoxGeometry(0.02, 0.09, 0.08), M.engine, [s * 0.05, 0.005, 0])
  const el = pivot(az, 'drill_arm', [0, 0, 0], [1, 0, 0])
  pivots.drillArm = el
  add(el, 'Elevation drive hub', new T.CylinderGeometry(0.035, 0.035, 0.08, 20).rotateZ(PI / 2), M.steel)
  // the boom in the stowed (insert) direction: 30 deg from vertical toward the axis (+z)
  const dir0 = new T.Vector3(0, Math.cos(PI / 6), Math.sin(PI / 6))
  tube(el, 'Drill boom', dir0.clone().multiplyScalar(0.02), dir0.clone().multiplyScalar(DR.boom + 0.02), 0.028, M.strut, 12)
  add(el, 'Boom spring damper', new T.CylinderGeometry(0.02, 0.02, 0.28, 12), M.rod, dir0.clone().multiplyScalar(0.35).add(new T.Vector3(0.045, 0, 0)).toArray()).quaternion.setFromUnitVectors(Yv, dir0)
  for (const t of [0.2, 0.5]) add(el, 'Damper clamp', new T.BoxGeometry(0.05, 0.03, 0.04), M.steel, dir0.clone().multiplyScalar(t).add(new T.Vector3(0.022, 0, 0)).toArray()).quaternion.setFromUnitVectors(Yv, dir0)
  tube(el, 'Drill cable', new T.Vector3(-0.045, 0, 0).add(dir0.clone().multiplyScalar(0.05)), new T.Vector3(-0.04, 0, 0).add(dir0.clone().multiplyScalar(DR.boom + 0.05)), 0.008, M.rubber, 6)
  // drill unit (rotary-percussive, 140 W) along the boom
  const u0 = DR.boom, u1 = DR.boom + DR.unit
  aim(el, 'Drill unit housing', new T.CylinderGeometry(DR.unitR * 0.8, DR.unitR, DR.unit, 32), M.unit, dir0.clone().multiplyScalar((u0 + u1) / 2), dir0)
  aim(el, 'Drill motor (140 W)', new T.CylinderGeometry(0.055, 0.055, 0.16, 20), M.engine, dir0.clone().multiplyScalar(u0 + 0.12).add(new T.Vector3(0.12, 0, 0)), dir0)
  aim(el, 'Drill feed guide', new T.CylinderGeometry(0.03, 0.04, 0.06, 20), M.steel, dir0.clone().multiplyScalar(u1 + 0.02), dir0)
  const ext = pivot(el, 'drill_extend', dir0.clone().multiplyScalar(u1).toArray(), dir0.toArray())
  pivots.drillExtend = ext
  aim(ext, 'Drill string (Ø 26 mm)', new T.CylinderGeometry(0.013, 0.013, DR.string + DR.stroke + 0.1, 16), M.drill, dir0.clone().multiplyScalar((DR.string - DR.stroke - 0.1) / 2), dir0)
  aim(ext, 'Drill crown', new T.CylinderGeometry(0.015, 0.013, 0.03, 16), M.bit, dir0.clone().multiplyScalar(DR.string - 0.015), dir0)
  // the core inside the string (cutaway)
  cut(aim(ext, 'Regolith core in the drill string', new T.CylinderGeometry(0.009, 0.009, 0.3, 12), M.regolith, dir0.clone().multiplyScalar(DR.string - 0.17), dir0))
  anchor('drill_tip', ext, dir0.clone().multiplyScalar(DR.string))

  // ======================================================================= states
  const setDrill = (k) => { el.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), DR.swing * PI / 180 * Math.max(0, Math.min(1, k))) }
  // extension along the drill axis (drill pose: string goes 0.36 m into the ground; insert: 0.06 m into the capsule)
  const setExtend = (s) => ext.position.copy(dir0.clone().multiplyScalar(u1 + s))
  const setHatch = (k) => hatch.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), 1.9 * Math.max(0, Math.min(1, k)))
  const setAscent = (dy) => { asc.position.y = D.sep + dy }
  const setSidePackages = (on) => { for (const p of pivots.sidePackages) p.visible = !!on }
  setExtend(-0.02)
  if (state === 'drilling') { setDrill(1); setExtend(DR.stroke) }
  if (state === 'transfer') { setHatch(1); setExtend(0.06) }
  if (state === 'liftoff') { setHatch(0); setAscent(opts.ascent ?? 1.2) }

  finish(root, opts.finish)
  return { root, groups: G, pivots, anchors, mat: M, dims: D, setDrill, setExtend, setHatch, setAscent, setSidePackages }
}
export const buildLuna16Cruise = (opts = {}) => buildLuna16({ ...opts, state: 'cruise' })
