// Vostok-K (8K72K No. E103-16) carrying Vostok 1, as flown on 12 Apr 1961: the R-7 core and strap-ons from r7.mjs
// (top: 'none') with the 8K72K upper stack on the core top, shared by Antrosphere and the teardown page (browser-safe).
// Metres; +y up, y = 0 at the core's nozzle exit plane, 38.36 at the fairing tip. Stations: teardown/vostok-shared/FACTS.md
// 1a (28.75 core incl. truss + 2.98 Block E + 6.63 fairing = 38.36 [D]); several are [E] and say so there.
//  - the core's upper instrument bay (radio-control receivers) closed by a domed deflector with a heat-resistant
//    coating, then the open lattice truss ("like a picket fence") that let Block E fire through it (hot staging);
//  - Block E: toroidal tanks, kerosene below with the RD-0109 sitting in its hole, LOX above, its own control system
//    between them; four swivelling steering nozzles fed by the turbine exhaust; the top frame carrying the spacecraft
//    on a strut adapter and the fairing;
//  - the fairing in two petals (split in the y-z plane), with the round boarding/ejection opening closed by a cover in
//    front of the entry hatch (+x);
//  - Vostok 3KA from vostok.mjs, its TDU-1 exit at 31.70.
// The 8K72K strap-ons are 19.825 m against the 8K71PS's 19.6 (FACTS 0a): r7.mjs keeps 19.6 (1 %), noted in the README.
// buildVostokK() returns {root, core, upper, groups, boosters, engines, tanks, anchors, petals, vostok, steer}.
import * as T from 'three'
import { finish, markPivot, markCutaway } from './finish.mjs'
import { buildR7, MAT, R7, nameGroups, softenFrost } from './r7.mjs'
import { buildVostok, VOSTOK_MAT, VK } from './vostok.mjs'

export const VKK = {
  H: 38.36,
  bay: { y0: 26.0, y1: 27.4, r: 1.33 },
  defl: { y0: 27.28, y1: 27.52 },
  truss: { y0: 27.4, y1: 28.75, r0: 1.33, r1: 1.288, n: 18 },
  E: {
    y0: 28.75, y1: 31.73, r: 1.288, aft: 29.2, top: 31.4,
    ker: { y: 29.45, R: 0.8, a: 0.42, b: 0.44 }, // toroid: centreline radius R, tube half-widths a (radial) b (vertical)
    lox: { y: 30.95, R: 0.79, a: 0.46, b: 0.44 },
    inter: [29.9, 30.5],
    rd: { yExit: 27.6, rExit: 0.36, yThroat: 28.55, rThroat: 0.0404, yCyl: 28.62, rCyl: 0.11, yHead: 29.05 }, // exit Ø 0.72 [D]
    steer: { r: 0.9, y: 28.75, len: 0.34 }, // 4 steering nozzles [S], placement [E]
  },
  fair: { y0: 31.73, flare: 31.93, cyl: 35.2, tip: 38.36, r0: 1.288, r: 1.35, rTip: 0.12 },
  cover: { y: 35.49, r: 0.65 }, // in front of the entry hatch (+x); 1.2-1.5 m [UNCERTAIN], 1.3 drawn
  sc: 31.70, // the spacecraft's TDU exit
}
const D2R = Math.PI / 180
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)
/** the fairing's outer radius at height y */
export function fairR(y) {
  const f = VKK.fair
  if (y < f.flare) return f.r0 + (f.r - f.r0) * Math.sin(((y - f.y0) / (f.flare - f.y0)) * Math.PI / 2)
  if (y < f.cyl) return f.r
  const u = Math.min(1, (y - f.cyl) / (f.tip - f.cyl))
  return Math.max(0, f.rTip + (f.r - f.rTip) * (1 - u ** 1.6) - (u > 0.97 ? f.rTip * (1 - Math.sqrt(Math.max(0, 1 - ((u - 0.97) / 0.03) ** 2))) : 0))
}
/** a toroid's pseudo lathe profile whose slice areas follow the tube's (for the liquid levels) */
export function toroidProfile(t) {
  const pts = []
  for (const u of range(-1, 1, 40)) { const w = t.a * Math.sqrt(Math.max(0, 1 - u * u)); pts.push([Math.sqrt(4 * t.R * w), t.y + u * t.b]) }
  return pts
}

export function buildVostokK(opts = {}) {
  const M = opts.mat ?? MAT()
  // pre-launch LOX frost: on for a bare build (the GLB export), off when a page passes its own materials
  const frostOn = (opts.frost ?? !opts.mat) && M.frost
  const r7 = buildR7({ mat: M, top: 'none', frost: frostOn })
  const root = new T.Group(); root.name = 'Vostok-K 8K72K + Vostok 3KA'
  root.userData = { units: 'metres', origin: 'core nozzle exit plane on the axis', up: '+y', heightMetres: VKK.H }
  const core = new T.Group(); core.name = 'Core stage (Block A) and strap-ons'; root.add(core)
  const upper = new T.Group(); upper.name = 'Block E and the spacecraft'; root.add(upper)
  core.add(r7.root)
  const G = { ...r7.groups }
  for (const k of ['truss']) { G[k] = new T.Group(); G[k].name = k; core.add(G[k]) }
  for (const k of ['blocke', 'fair']) { G[k] = new T.Group(); G[k].name = k; upper.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const lathe = (pts, seg = 128, p0 = 0, pl = Math.PI * 2) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg, p0, pl)
  const ring = (g, name, r, t, y, mat) => add(g, name, new T.TorusGeometry(r, t, 6, 96).rotateX(Math.PI / 2), mat, [0, y, 0])
  const anchors = { ...r7.anchors }
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o }
  const heat = new T.MeshStandardMaterial({ name: 'Deflector heat-resistant coating', color: 0x3b3430, roughness: 0.85, metalness: 0.1, side: T.DoubleSide })
  const trussMat = new T.MeshStandardMaterial({ name: 'Transition truss tubes', color: 0x4a4e50, roughness: 0.5, metalness: 0.6 })

  // ======================================================================= the core's upper bay and the deflector
  {
    const b = VKK.bay
    add(G.gyro, 'Upper instrument bay (radio-control receivers, telemetry)', lathe([[b.r, b.y0], [b.r, b.y1]]), M.paintBay ?? M.paint)
    markCutaway(add(G.gyro, 'Upper instrument bay, inside', lathe([[b.r - 0.004, b.y0], [b.r - 0.004, b.y1]]), M.paintIn))
    ring(G.gyro, 'Bay joint ring', b.r + 0.006, 0.012, b.y1 - 0.02, M.seam)
    for (let i = 0; i < 4; i++) {
      const a = (i * 90 + 20) * D2R
      add(G.gyro, 'RUP radio-control receiver', new T.BoxGeometry(0.42, 0.34, 0.3), M.green, [Math.cos(a) * 0.75, 26.21 + 0.17, Math.sin(a) * 0.75]).rotation.y = -a
    }
    add(G.gyro, 'Plywood partition', new T.CylinderGeometry(b.r - 0.006, b.r - 0.006, 0.02, 64), M.grey, [0, 26.2, 0])
    const d = VKK.defl
    const pts = range(0, 1, 16).map(u => [(b.r - 0.008) * Math.cos(u * Math.PI / 2), d.y0 + (d.y1 - d.y0) * Math.sin(u * Math.PI / 2)])
    add(G.gyro, 'Deflector dome (heat-resistant coating)', lathe(pts, 96), heat)
    anchor('defl', G.gyro, 0.35, d.y1 - 0.02, 0.25)
    anchor('bay', G.gyro, 0.75 * Math.cos(110 * D2R), 26.5, 0.75 * Math.sin(110 * D2R))
  }
  // ======================================================================= the lattice truss
  {
    const t = VKK.truss
    ring(G.truss, 'Truss lower ring', t.r0 - 0.03, 0.04, t.y0 + 0.02, trussMat)
    ring(G.truss, 'Truss upper ring', t.r1 - 0.03, 0.04, t.y1 - 0.02, trussMat)
    for (let i = 0; i < t.n; i++) {
      const a0 = i / t.n * Math.PI * 2, a1 = (i + 0.5) / t.n * Math.PI * 2, a2 = (i + 1) / t.n * Math.PI * 2
      const P = (a, r, y) => [Math.cos(a) * (r - 0.03), y, Math.sin(a) * (r - 0.03)]
      tube(G.truss, 'Truss tube', P(a0, t.r0, t.y0 + 0.02), P(a1, t.r1, t.y1 - 0.02), 0.032, trussMat, 8)
      tube(G.truss, 'Truss tube', P(a1, t.r1, t.y1 - 0.02), P(a2, t.r0, t.y0 + 0.02), 0.032, trussMat, 8)
      if (i % 3 === 0) add(G.truss, 'Separation latch (pyro)', new T.BoxGeometry(0.09, 0.12, 0.09), M.copper, P(a1, t.r1, t.y1 - 0.08))
    }
    anchor('truss', G.truss, Math.cos(0.5) * 1.27, 28.1, Math.sin(0.5) * 1.27)
  }

  // ======================================================================= Block E
  const E = VKK.E
  const tanks = { ...r7.tanks }
  {
    const g = G.blocke
    // skin: an open-bottomed cylinder; the aft ring is the engine bay
    add(g, 'Block E skin', lathe([[E.r, E.y0], [E.r, E.top], [E.r + 0.006, E.y1]]), M.paintBay ?? M.paint)
    markCutaway(add(g, 'Block E skin, inside', lathe([[E.r - 0.004, E.y0], [E.r - 0.004, E.top], [E.r + 0.002, E.y1]]), M.paintIn))
    // rime over the LOX toroid's height (the skin is cold there before launch), its own mesh so it can be hidden
    if (frostOn) {
      const fg = new T.Group(); fg.name = 'LOX frost (pre-launch)'; g.add(fg)
      add(fg, 'LOX frost (pre-launch)', lathe(range(E.lox.y - E.lox.b + 0.05, E.lox.y + E.lox.b - 0.05, 6).map(y => [E.r + 0.007, y])), M.frost)
    }
    for (const y of [E.y0 + 0.03, E.aft, E.inter[0], E.inter[1], E.top, E.y1 - 0.02]) ring(g, 'Block E frame', E.r + 0.004, 0.012, y, M.seam)
    // the toroidal tanks, wall and liquid
    const toroid = (t, name, liq) => {
      const shell = new T.TorusGeometry(t.R, t.a, 24, 96).rotateX(Math.PI / 2).scale(1, t.b / t.a, 1).translate(0, t.y, 0)
      add(g, name, shell, M.bulk)
      const inner = new T.TorusGeometry(t.R, t.a - 0.01, 24, 96).rotateX(Math.PI / 2).scale(1, (t.b - 0.01) / (t.a - 0.01), 1).translate(0, t.y, 0)
      const m = add(g, name + ' (liquid)', inner, liq)
      m.userData.profile = toroidProfile({ ...t, a: t.a - 0.01, b: t.b - 0.01 })
      // eight radial brackets from the torus's outer equator to the skin
      for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); tube(g, 'Toroid mounting bracket', [(t.R + t.a - 0.01) * c, t.y, (t.R + t.a - 0.01) * s], [(E.r - 0.002) * c, t.y, (E.r - 0.002) * s], 0.02, M.grey, 8) }
      return m
    }
    tanks.eKer = { liquid: toroid(E.ker, 'Block E kerosene toroid (~1.9 t)', M.ker), spec: E.ker }
    tanks.eLox = { liquid: toroid(E.lox, 'Block E LOX toroid (~4.5 t)', M.lox), spec: E.lox }
    add(g, 'Screen between the tanks', new T.CylinderGeometry(E.r - 0.02, E.r - 0.02, 0.02, 96), M.grey, [0, E.inter[0], 0])
    add(g, 'Instrument deck (Block E)', new T.CylinderGeometry(E.r - 0.02, E.r - 0.02, 0.02, 96), M.grey, [0, E.inter[1] - 0.02, 0])
    // Block E's own control system: semi-autonomous inertial + radio range control, telemetry, power [S]; layout [E]
    const eq = [['Block E gyro platform', [0.34, 0.3, 0.34], 0, 0.55], ['Radio range-control unit', [0.36, 0.28, 0.26], 90, 0.75], ['Tral telemetry', [0.32, 0.26, 0.28], 180, 0.7], ['Batteries', [0.4, 0.24, 0.22], 270, 0.8], ['Programme timer', [0.24, 0.22, 0.22], 45, 0.95], ['Converter', [0.26, 0.24, 0.24], 225, 0.95]]
    for (const [name, s, az, r] of eq) add(g, name, new T.BoxGeometry(...s), M.green, [Math.cos(az * D2R) * r, E.inter[0] + 0.02 + s[1] / 2, Math.sin(az * D2R) * r]).rotation.y = -az * D2R
    tube(g, 'LOX feed (through the kerosene hole)', [0.25, E.lox.y - E.lox.b + 0.05, 0.12], [0.12, E.aft - 0.02, 0.06], 0.05, M.alu, 12)
    // RD-0109: one fixed chamber in the kerosene toroid's hole, its turbopump over it
    {
      const s = E.rd
      const pts = [[s.rExit, s.yExit], [s.rExit * 0.82, s.yExit + 0.25], [s.rExit * 0.55, s.yExit + 0.55], [s.rThroat * 1.6, s.yThroat - 0.08], [s.rThroat, s.yThroat], [s.rThroat * 1.5, s.yThroat + 0.04], [s.rCyl, s.yCyl], [s.rCyl, s.yHead - 0.04], [s.rCyl * 0.8, s.yHead], [0, s.yHead + 0.01]]
      add(g, 'RD-0109 chamber and nozzle (area ratio 79)', lathe(pts.map(([r, y]) => [r + 0.01, y]), 64), M.nozzle)
      const inner = add(g, 'RD-0109 nozzle, inside', lathe(pts, 64), M.nozzleIn)
      inner.userData.chamberInner = true
      ring(g, 'RD-0109 nozzle stiffener', s.rExit * 0.83 + 0.012, 0.01, s.yExit + 0.25, M.steel)
      add(g, 'RD-0109 turbopump', new T.CylinderGeometry(0.14, 0.14, 0.32, 24).rotateZ(Math.PI / 2), M.grey, [0, E.aft + 0.06, 0])
      add(g, 'RD-0109 gas generator', new T.CylinderGeometry(0.06, 0.06, 0.24, 16), M.copper, [0.12, E.aft - 0.1, 0.18])
      for (let i = 0; i < 6; i++) { const a = (i * 60 + 30) * D2R; tube(g, 'Engine mount strut', [Math.cos(a) * 0.13, s.yHead - 0.04, Math.sin(a) * 0.13], [Math.cos(a) * 1.2, E.y0 + 0.08, Math.sin(a) * 1.2], 0.022, M.steel, 6) }
    }
    anchor('rd0109', g, E.rd.rExit * 0.6, E.rd.yExit + 0.4, 0.2)
    anchor('eKer', g, 0.62, E.ker.y + 0.15, 0.55)
    anchor('eLox', g, 0.62, E.lox.y + 0.15, 0.55)
    anchor('eInter', g, Math.cos(90 * D2R) * 0.75, (E.inter[0] + E.inter[1]) / 2, Math.sin(90 * D2R) * 0.75)
    // the top frame and the strut adapter to the PA's aft cone
    ring(g, 'Top frame (carries the spacecraft and the fairing)', E.r - 0.04, 0.05, E.y1 - 0.04, M.steel)
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 22.5) * D2R
      const yPa = VKK.sc + 0.95
      const rPa = 0.30 + (VK.rMax - 0.30) * (0.65 / 1.05)
      tube(g, 'Spacecraft adapter strut', [Math.cos(a) * (E.r - 0.06), E.y1 - 0.04, Math.sin(a) * (E.r - 0.06)], [Math.cos(a) * (rPa + 0.02), yPa, Math.sin(a) * (rPa + 0.02)], 0.028, M.steel, 8)
    }
    anchor('adapter', g, Math.cos(1.2) * 1.05, VKK.sc + 0.5, Math.sin(1.2) * 1.05)
  }
  // ---- the four steering nozzles under the aft ring, on swivels (tangential axis), fed by the turbine exhaust
  const steer = []
  for (let i = 0; i < 4; i++) {
    const az = 45 + 90 * i
    const yaw = new T.Group(); yaw.name = 'Steering nozzle mount'; yaw.rotation.y = -az * D2R; G.blocke.add(yaw)
    const sw = new T.Group(); sw.name = 'Steering nozzle swivel'; sw.position.set(E.steer.r, E.steer.y, 0); yaw.add(sw)
    markPivot(sw, `blocke_steering_nozzle_${i + 1}`, null, [0, 0, 1])
    const L = E.steer.len
    add(sw, 'Steering nozzle (turbine exhaust)', new T.CylinderGeometry(0.035, 0.06, L, 16, 1, true).translate(0, -L / 2, 0), M.nozzle)
    add(sw, 'Steering nozzle swivel', new T.CylinderGeometry(0.035, 0.035, 0.14, 10).rotateX(Math.PI / 2), M.bright)
    tube(yaw, 'Turbine exhaust duct', [0.15, E.aft + 0.02, 0], [E.steer.r, E.steer.y + 0.02, 0], 0.03, M.steel, 8)
    steer.push(sw)
  }
  anchor('steer', steer[0], 0, -0.25, 0)

  // ======================================================================= the fairing, two petals
  const petals = []
  {
    const f = VKK.fair
    const ys = [...range(f.y0, f.flare, 6), ...range(f.flare, f.cyl, 10).slice(1), ...range(f.cyl, f.tip, 40).slice(1)]
    const pts = ys.map(y => [fairR(y), y])
    for (const [side, p0] of [[1, 0], [-1, Math.PI]]) {
      const hinge = new T.Group(); hinge.name = side > 0 ? 'Fairing petal (+x, with the boarding cover)' : 'Fairing petal (-x)'
      hinge.position.set(side * f.r0, f.y0, 0); G.fair.add(hinge)
      markPivot(hinge, side > 0 ? 'fairing_petal_px_hinge' : 'fairing_petal_nx_hinge', null, [0, 0, 1])
      const body = new T.Group(); body.name = 'Fairing petal body'; body.position.set(-side * f.r0, -f.y0, 0); hinge.add(body)
      add(body, 'Fairing petal', lathe(pts, 96, p0, Math.PI), M.paintBay ?? M.paint)
      markCutaway(add(body, 'Fairing petal, inside', lathe(pts.map(([r, y]) => [r - 0.006, y]), 96, p0, Math.PI), M.paintIn))
      // the split frames along the seam
      for (const z of [-1, 1]) {
        const seam = ys.filter((_, i) => i % 3 === 0).map(y => new T.Vector3(0, y, z * (fairR(y) - 0.01)))
        add(body, 'Petal seam frame', new T.TubeGeometry(new T.CatmullRomCurve3(seam), 48, 0.018, 6), M.seam)
      }
      add(body, 'Fairing base frame', lathe([[f.r0 + 0.012, f.y0], [f.r0 + 0.012, f.y0 + 0.05]], 48, p0, Math.PI), M.seam)
      petals.push({ hinge, body, side })
    }
    // the cover over the boarding/ejection opening on the +x petal: a disc and a rim laid on the curved skin
    const C = VKK.cover
    const R0 = fairR(C.y)
    const wrap = (geo, lift) => {
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i), v = p.getY(i), w = p.getZ(i)
        const y = C.y + v
        const R = fairR(y) + lift + w
        p.setXYZ(i, R * Math.cos(u / R0), y, R * Math.sin(u / R0))
      }
      geo.computeVertexNormals()
      return geo
    }
    const cov = add(petals[0].body, 'Boarding / ejection opening, covered (Ø ~1.3 m [E])', wrap(new T.CircleGeometry(C.r, 48), 0.006), M.noseSkin)
    cov.material = M.noseSkin
    add(petals[0].body, 'Opening rim', wrap(new T.TorusGeometry(C.r, 0.018, 6, 64), 0.012), M.seam)
    anchor('cover', petals[0].body, R0 + 0.02, C.y, 0.25)
    anchor('fair', petals[1].body, -Math.cos(0.5) * 1.3, 33.8, Math.sin(0.5) * 1.3)
  }

  // ======================================================================= the spacecraft
  const vostok = buildVostok({ mat: opts.vMat ?? VOSTOK_MAT() })
  vostok.root.position.set(0, VKK.sc, 0)
  upper.add(vostok.root)
  // separations: Block E (with the spacecraft) off the truss top; the spacecraft off the adapter struts
  // (origins left where they are: these pivots nest, and the exporter re-origins parents before children)
  markPivot(upper, 'blocke_separation', null, [0, 1, 0])
  markPivot(vostok.root, 'spacecraft_separation', null, [0, 1, 0])
  G.pa = vostok.pa
  G.sa = vostok.sa
  for (const [k, o] of Object.entries(vostok.anchors)) anchors[k] = o

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  nameGroups(root)
  finish(root, opts.finish)
  softenFrost(M)
  return { root, core, upper, groups: G, boosters: r7.boosters, engines: r7.engines, tanks, anchors, petals, vostok, steer, r7 }
}
