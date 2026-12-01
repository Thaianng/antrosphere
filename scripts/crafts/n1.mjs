// N1-L3 (11A52, vehicle 7L, 23 Nov 1972) with the L3 lunar complex under its fairing, shared by Antrosphere and the
// teardown page (browser-safe: three.js only). Metres; +y up the axis, y = 0 at the Block A base (the NK-15 nozzle
// exits). Numbers: teardown/n1-shared/FACTS.md (§1 stations and spheres, §1c engines, §2 L3, §6 paint).
//  - three stacked cones (A 30.09 m, B 20.46 m, V 11.51 m), each hiding two spheres: kerosene above, LOX below; the
//    shells carry the loads, the tanks hang inside; open lattice trusses between the stages (fire-in-the-hole staging);
//  - 30 NK-15 on Block A: 24 on an outer ring (No. 1-24), 6 inside (No. 25-30) [ring radii E]; no gimbals; 4 swivelling
//    roll engines at the edge (7L); 4 grid fins at the base [size E]; 12 propellant lines down the outside of A under
//    fairings (7L), 8 on B, 4 on V; 8 NK-15V on B and 4 NK-39 on V hang in the lattice below their stage;
//  - L3: Blok G (LOX sphere with a cylindrical insert, toroidal kerosene tank, NK-31), Blok D (LOX sphere in a cylindrical
//    radiator, toroidal kerosene tank round the RD-58), the LK upright with its legs folded inside the internal adapter,
//    the LOK nose up, the main fairing (5.92 m) and the escape tower.
// Paint: 7L all white; 3L Blocks A and B grey (setLivery). The base skirt: 7L cylindrical 15.8 m, 3L-6L conical 16.87 m.
// Engine azimuths are measured from +x toward +z: outer engine k at 15(k-1)+7.5 deg, fins (planes I-IV) at 0/90/180/270
// beside engines 24, 6, 12, 18. buildN1() returns named groups and the moving parts; nothing moves by itself.
import * as T from 'three'
import { finish, markPivot } from './finish.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const N1 = {
  H: 105.3,
  base: 1.0, // the base plate (heat shield): bells hang ~1 m below it [E]
  A: { top: 30.09, shell: 26.3, skirt: 2.2, rSkirt: 7.9, rSkirt3L: 8.435, rTop: 5.15, lox: { c: 10.4, r: 6.4 }, ker: { c: 22.2, r: 5.25 } },
  B: { base: 30.09, shell: 47.5, top: 50.55, r0: 5.15, r1: 3.8, lox: { c: 35.4, r: 4.2 }, ker: { c: 44.0, r: 3.33 } },
  V: { base: 50.55, top: 62.06, r0: 3.8, r1: 3.0, lox: { c: 54.6, r: 2.95 }, ker: { c: 60.14, r: 2.44 } },
  eng: {
    A: { rOut: 6.9, rIn: 2.3, exit: 0.75, len: 2.6 }, // NK-15: 2.7 m long, 1.5 m across [S]; ring radii [E]
    B: { r: 3.0, exit: 0.95, len: 3.6, top: 30.9 }, // NK-15V [E sizes]
    V: { r: 1.6, exit: 0.6, len: 2.6, top: 51.6 }, // NK-39 [E sizes]
  },
  fin: { r0: 7.95, r1: 10.4, y0: 0.6, y1: 6.6 }, // grid fins [E]
  L3: {
    base: 62.06, rF: 2.96, cyl: 84.6, cone: 92.0, rCone: 1.2, sas: [92.0, 101.6], tip: 105.3,
    G: [62.3, 70.2], rG: 2.05, D: [70.25, 75.95], rD: 1.85, lk: 76.2, lok: [81.4, 90.9], rAd: 1.98,
  },
}
N1.A.rAt = (y) => (y < N1.A.skirt ? N1.A.rSkirt : N1.A.rSkirt + (N1.A.rTop - N1.A.rSkirt) * (y - N1.A.skirt) / (N1.A.shell - N1.A.skirt))
N1.B.rAt = (y) => N1.B.r0 + (N1.B.r1 - N1.B.r0) * (y - N1.B.base) / (N1.B.top - N1.B.base)
N1.V.rAt = (y) => N1.V.r0 + (N1.V.r1 - N1.V.r0) * (y - N1.V.base) / (N1.V.top - N1.V.base)
/** outer radius of the whole stack at y (silhouette, drag area) */
export function n1R(y) {
  if (y < N1.A.shell) return N1.A.rAt(Math.max(0, y))
  if (y < N1.A.top) return N1.A.rTop
  if (y < N1.B.top) return N1.B.rAt(y)
  if (y < N1.V.top) return N1.V.rAt(y)
  if (y < N1.L3.cyl) return N1.L3.rF
  if (y < N1.L3.cone) return N1.L3.rF + (N1.L3.rCone - N1.L3.rF) * (y - N1.L3.cyl) / (N1.L3.cone - N1.L3.cyl)
  return 0.55
}
const D2R = Math.PI / 180
/** azimuth (deg, from +x toward +z) of Block A engine n (1..30) */
export const engAz = (n) => (n <= 24 ? 15 * (n - 1) + 7.5 : 30 + 60 * (n - 25))
export const engPos = (n) => {
  const r = n <= 24 ? N1.eng.A.rOut : N1.eng.A.rIn
  const a = engAz(n) * D2R
  return [Math.cos(a) * r, Math.sin(a) * r]
}
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)

export const MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  return {
    white: std('N1 white paint', 0xecebe6, 0.58, 0.02, { side: T.DoubleSide }),
    whiteB: std('N1 white paint (Block B)', 0xecebe6, 0.58, 0.02, { side: T.DoubleSide }),
    whiteV: std('N1 white paint (Block V)', 0xecebe6, 0.58, 0.02, { side: T.DoubleSide }),
    fairing: std('L3 fairing white', 0xefeeea, 0.55, 0.02, { side: T.DoubleSide }),
    lattice: std('Lattice interstage (steel truss)', 0x4b4f53, 0.5, 0.55),
    wallIn: std('Tank wall (AMg6)', 0xa8acaf, 0.5, 0.6, { side: T.DoubleSide }),
    frame: std('Shell frames inside', 0x8e9398, 0.55, 0.5, { side: T.DoubleSide }),
    base: std('Base heat shield', 0xd9d8d2, 0.7, 0.05, { side: T.DoubleSide }),
    bell: std('NK-15 bell', 0x3e3c39, 0.55, 0.65, { side: T.DoubleSide }),
    bellIn: std('Bell inside (soot)', 0x1c1a18, 0.9, 0.0, { side: T.BackSide, emissive: new T.Color(0xff7a2a), emissiveIntensity: 0 }),
    engine: std('Turbopump and lines', 0x6d6a64, 0.45, 0.75),
    duct: std('Turbine-starter exhaust duct', 0x2f2d2b, 0.6, 0.5),
    alu: std('Bare aluminium', 0xb7bbbf, 0.42, 0.75, { side: T.DoubleSide }),
    steel: std('Steel', 0x9a9fa4, 0.4, 0.8),
    dark: std('Dark equipment', 0x34373b, 0.6, 0.3),
    lox: std('Liquid oxygen', 0x86b4e0, 0.25, 0.0, { transparent: true, opacity: 0.85, side: T.DoubleSide }),
    ker: std('Kerosene RG-1', 0xd8c27a, 0.3, 0.0, { transparent: true, opacity: 0.85, side: T.DoubleSide }),
    hyper: std('N2O4 (orange)', 0xc8642a, 0.3, 0.0, { transparent: true, opacity: 0.85, side: T.DoubleSide }),
    udmh: std('UDMH', 0xe7e2c8, 0.3, 0.0, { transparent: true, opacity: 0.7, side: T.DoubleSide }),
    radiator: std('Blok D radiator', 0xdfe1e2, 0.45, 0.3, { side: T.DoubleSide }),
    gold: std('LK thermal blanket (gold)', 0xc8963c, 0.38, 0.8, { side: T.DoubleSide }),
    goldDark: std('LK blanket (dark gold)', 0x8f6a2c, 0.5, 0.7, { side: T.DoubleSide }),
    cabin: std('LK cabin skin (grey-green)', 0xaeb6a4, 0.5, 0.25, { side: T.DoubleSide }),
    lokGreen: std('LOK green paint', 0x7f8c6a, 0.6, 0.1, { side: T.DoubleSide }),
    lokGrey: std('LOK grey', 0xc9ccce, 0.45, 0.4, { side: T.DoubleSide }),
    dm: std('LOK descent module (heat-shield cover)', 0x6b6a62, 0.75, 0.1, { side: T.DoubleSide }),
    honey: std('Kontakt honeycomb', 0xd0d2d4, 0.35, 0.85, { side: T.DoubleSide }),
    glass: std('Window', 0x1d2a33, 0.1, 0.2),
    pad: std('Footpad', 0xb7bbbf, 0.45, 0.7),
    solid: std('Solid motor case', 0x5b5f63, 0.5, 0.5),
    ladder: std('Ladder', 0x9aa0a6, 0.5, 0.6),
  }
}

/** opts.mat (from MAT()); returns {root, groups, engines, tanks, legs, anchors, setLivery, setLegs, skirts} */
export function buildN1(opts = {}) {
  const M = opts.mat ?? MAT()
  const root = new T.Group(); root.name = 'N1-L3 7L'
  root.userData = { units: 'metres', origin: 'Block A base on the axis', up: '+y', heightMetres: N1.H, illustration: 'teardown/n1-shared/FACTS.md; [E] stations flagged in N1' }
  const G = {}
  for (const k of ['blockA', 'latticeAB', 'blockB', 'latticeBV', 'blockV', 'blokG', 'blokD', 'adapter', 'lk', 'lok', 'fairing']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); m.castShadow = true; m.receiveShadow = true; g.add(m); return m }
  const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0.0005, r), y)), seg)
  const Y = new T.Vector3(0, 1, 0)
  const tubeGeo = (a, b, r, sides = 8) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const geo = new T.CylinderGeometry(r, r, d.length(), sides, 1, true)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize()))
    geo.translate(...A.clone().add(B).multiplyScalar(0.5).toArray())
    return geo
  }
  const tube = (g, name, a, b, r, mat, sides = 10) => add(g, name, tubeGeo(a, b, r, sides), mat)
  const ring = (g, name, r, y, t, mat, seg = 96) => add(g, name, new T.TorusGeometry(r, t, 8, seg).rotateX(Math.PI / 2), mat, [0, y, 0])
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const polar = (r, az) => [Math.cos(az * D2R) * r, Math.sin(az * D2R) * r]
  const sphereProf = (c, r, n = 24) => range(-Math.PI / 2, Math.PI / 2, n).map((a) => [Math.cos(a) * r, c + Math.sin(a) * r])
  const tanks = {}
  const liquid = (g, key, prof, mat, at = [0, 0, 0]) => {
    const m = add(g, key, lathe(prof, 64), mat, at)
    m.castShadow = false
    m.userData.profile = prof
    tanks[key] = m
    return m
  }
  /** a tank wall (sphere) and its liquid */
  const sphereTank = (g, name, key, c, r, mat) => {
    add(g, name, new T.SphereGeometry(r, 64, 32), M.wallIn, [0, c, 0])
    liquid(g, key, sphereProf(c, r - 0.01), mat)
    // a support ring round the equator to the shell (the tanks hang inside a load-bearing shell)
    ring(g, name + ' support ring', r + 0.06, c, 0.07, M.frame)
  }
  /** an open lattice truss between two rings: n bays of X bracing */
  const lattice = (g, name, y0, y1, r0, r1, n, rt) => {
    const geos = []
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 360, a1 = ((i + 1) / n) * 360
      const [x0, z0] = polar(r0, a0), [x1, z1] = polar(r0, a1)
      const [u0, w0] = polar(r1, a0), [u1, w1] = polar(r1, a1)
      geos.push(tubeGeo([x0, y0, z0], [u0, y1, w0], rt * 1.2, 6))
      geos.push(tubeGeo([x0, y0, z0], [u1, y1, w1], rt, 6))
      geos.push(tubeGeo([x1, y0, z1], [u0, y1, w0], rt, 6))
    }
    add(g, name, mergeGeometries(geos), M.lattice)
    ring(g, name + ' lower ring', r0, y0 + 0.12, 0.16, M.lattice, 128)
    ring(g, name + ' upper ring', r1, y1 - 0.12, 0.16, M.lattice, 128)
  }
  /** a conical shell with internal ring frames */
  const shell = (g, name, y0, y1, r0, r1, mat, frames = 0) => {
    add(g, name, new T.CylinderGeometry(r1, r0, y1 - y0, 160, 1, true), mat, [0, (y0 + y1) / 2, 0])
    for (const y of range(y0, y1, frames + 1).slice(1, -1)) ring(g, name + ' frame', r0 + (r1 - r0) * (y - y0) / (y1 - y0) - 0.085, y, 0.08, M.frame, 128)
  }
  /** a propellant-line fairing down the outside of a cone: half-round, from (y0, r(y0)) to (y1, r(y1)) at azimuth az */
  const lineFairing = (g, name, az, y0, y1, rAt, rr) => {
    const [x0, z0] = polar(rAt(y0) + rr * 0.35, az), [x1, z1] = polar(rAt(y1) + rr * 0.35, az)
    return add(g, name, tubeGeo([x0, y0, z0], [x1, y1, z1], rr, 12), M.white)
  }
  // ---------------------------------------------------------------- engines
  /** a bell + chamber + turbopump + starter duct; exit plane at local y = 0, the bell opening downward */
  const engineGeo = (E) => {
    const L = E.len, re = E.exit
    const out = [[re, 0], [re * 0.82, L * 0.22], [re * 0.58, L * 0.48], [re * 0.36, L * 0.64], [re * 0.29, L * 0.7], [re * 0.4, L * 0.78], [re * 0.42, L * 0.92], [re * 0.25, L]]
    return { bell: lathe(out, 40), inner: lathe(out.slice(0, 5).map(([r, y]) => [r * 0.97, y + 0.01]), 40) }
  }
  const engines = { A: [], B: [], V: [], roll: [] }
  const addEngine = (g, E, x, y, z, az, label) => {
    const e = new T.Group(); e.name = label; e.position.set(x, y, z); e.rotation.y = -az * D2R; g.add(e)
    const geo = E._geo ?? (E._geo = engineGeo(E))
    const bell = new T.Mesh(geo.bell, M.bell); bell.name = label + ' bell'; bell.castShadow = bell.receiveShadow = true; e.add(bell)
    const inner = new T.Mesh(geo.inner, M.bellIn.clone()); inner.name = label + ' bell, inside'; e.add(inner)
    // turbopump beside the chamber, and the starter's exhaust duct down the bell's side (outboard)
    const tp = new T.Mesh(E._tp ?? (E._tp = new T.CylinderGeometry(E.exit * 0.3, E.exit * 0.3, E.len * 0.34, 16)), M.engine)
    tp.name = 'Turbopump'; tp.position.set(E.exit * 0.62, E.len * 0.86, 0); tp.castShadow = true; e.add(tp)
    const du = new T.Mesh(E._du ?? (E._du = tubeGeo([E.exit * 0.62, E.len * 0.72, 0], [E.exit * 1.02, E.len * 0.05, 0], E.exit * 0.07, 8)), M.duct)
    du.name = 'Starter exhaust duct'; du.castShadow = true; e.add(du)
    e.userData.inner = inner
    return e
  }

  // ===================================================================== Block A
  const A = N1.A
  {
    const g = G.blockA
    // 7L skirt: a short cylinder 15.8 m; 3L-6L: a cone flaring to 16.87 m (setLivery switches)
    const sk7 = add(g, 'Base skirt (7L, cylindrical 15.8 m)', new T.CylinderGeometry(A.rSkirt, A.rSkirt, A.skirt, 160, 1, true), M.white, [0, A.skirt / 2, 0])
    const sk3 = add(g, 'Base skirt (3L-6L, conical 16.87 m)', new T.CylinderGeometry(A.rSkirt, A.rSkirt3L, A.skirt, 160, 1, true), M.white, [0, A.skirt / 2, 0])
    sk3.visible = false
    shell(g, 'Block A shell (D16 duralumin)', A.skirt, A.shell, A.rSkirt, A.rTop, M.white, 6)
    add(g, 'Base heat shield', new T.RingGeometry(0.2, A.rSkirt - 0.02, 160).rotateX(Math.PI / 2), M.base, [0, N1.base, 0])
    // the load ring the rocket stands on (24 hold points on the launch table) [S]
    ring(g, 'Base reference ring', A.rSkirt - 0.25, N1.base + 0.2, 0.2, M.frame, 160)
    sphereTank(g, 'Block A LOX sphere (12.8 m)', 'aLox', A.lox.c, A.lox.r, M.lox)
    sphereTank(g, 'Block A kerosene sphere (10.5 m)', 'aKer', A.ker.c, A.ker.r, M.ker)
    // 12 lines from the upper (kerosene) sphere down past the LOX sphere outside the shell, under fairings (7L) [S]
    for (let k = 0; k < 12; k++) lineFairing(g, 'Propellant line fairing', 15 + 30 * k, 3.0, 21.0, A.rAt, 0.42)
    // thrust frame: radial beams from the base ring to the engine mounts
    for (let k = 0; k < 12; k++) {
      const [x, z] = polar(A.rSkirt - 0.4, 30 * k), [x1, z1] = polar(1.0, 30 * k)
      tube(g, 'Thrust frame beam', [x, N1.base + 1.6, z], [x1, N1.base + 1.6, z1], 0.14, M.frame, 8)
    }
    ring(g, 'Thrust frame ring', N1.eng.A.rOut, N1.base + 1.6, 0.18, M.frame, 128)
    ring(g, 'Thrust frame inner ring', N1.eng.A.rIn, N1.base + 1.6, 0.14, M.frame, 64)
    // 30 NK-15 (exits at y 0)
    for (let n = 1; n <= 30; n++) {
      const [x, z] = engPos(n)
      const e = addEngine(g, N1.eng.A, x, 0.02, z, engAz(n), `NK-15 No. ${n}`)
      e.userData.n = n
      engines.A.push(e)
    }
    // 4 swivelling roll engines at the edge (7L) [S]; fed with gas-generator gas + kerosene
    for (const az of [45, 135, 225, 315]) {
      const [x, z] = polar(A.rSkirt - 0.55, az)
      const e = new T.Group(); e.name = 'Roll engine (7L)'; e.position.set(x, N1.base - 0.05, z); g.add(e)
      add(e, 'Roll engine bell', lathe([[0.32, -0.75], [0.2, -0.35], [0.12, -0.1], [0.16, 0.1]], 24), M.bell)
      add(e, 'Roll engine mount', new T.BoxGeometry(0.5, 0.35, 0.5), M.engine, [0, 0.25, 0])
      engines.roll.push(e)
    }
    // 4 grid fins (planes I-IV) [S]; lattice panels hinged at the base [size E]
    const F = N1.fin
    const finGeo = (() => {
      const geos = []
      const w = F.r1 - F.r0, h = F.y1 - F.y0, nx = 7, ny = 16
      for (let i = 0; i <= nx; i++) geos.push(new T.BoxGeometry(0.05, h, 0.3).translate(F.r0 + (w * i) / nx, (F.y0 + F.y1) / 2, 0))
      for (let j = 0; j <= ny; j++) geos.push(new T.BoxGeometry(w, 0.05, 0.3).translate((F.r0 + F.r1) / 2, F.y0 + (h * j) / ny, 0))
      // a frame round the lattice
      geos.push(new T.BoxGeometry(0.14, h + 0.1, 0.34).translate(F.r1, (F.y0 + F.y1) / 2, 0))
      geos.push(new T.BoxGeometry(w, 0.14, 0.34).translate((F.r0 + F.r1) / 2, F.y1, 0))
      geos.push(new T.BoxGeometry(w, 0.14, 0.34).translate((F.r0 + F.r1) / 2, F.y0, 0))
      return mergeGeometries(geos)
    })()
    for (const az of [0, 90, 180, 270]) {
      const f = add(g, 'Grid fin (lattice stabiliser)', finGeo, M.lattice)
      f.rotation.y = -az * D2R
      // a root fairing on the skirt
      const [x, z] = polar(F.r0 - 0.1, az)
      add(g, 'Grid fin root', new T.BoxGeometry(0.5, F.y1 - F.y0 + 0.4, 0.5), M.white, [x, (F.y0 + F.y1) / 2, z]).rotation.y = -az * D2R
    }
    anchor('aLox', g, 0, A.lox.c, 0); anchor('aKer', g, 0, A.ker.c, 0); anchor('aKerTop', g, 0, A.ker.c + A.ker.r, 0)
    anchor('engines', g, 0, 0.6, 0); anchor('outerRing', g, polar(N1.eng.A.rOut, 97.5)[0], 0.3, polar(N1.eng.A.rOut, 97.5)[1])
    anchor('innerRing', g, polar(N1.eng.A.rIn, 90)[0], 0.3, polar(N1.eng.A.rIn, 90)[1])
    anchor('fin', g, polar(9.6, 90)[0], 5.0, polar(9.6, 90)[1]); anchor('rollEng', g, polar(A.rSkirt - 0.55, 135)[0], 0.4, polar(A.rSkirt - 0.55, 135)[1])
    anchor('lines', g, ...((p) => [p[0], 12, p[1]])(polar(A.rAt(12) + 0.4, 75)))
    anchor('blockA', g, 0, 16, 0)
    // the A/B lattice: on top of Block A's shell, the kerosene dome showing through
    lattice(G.latticeAB, 'A/B lattice interstage', A.shell, A.top, A.rAt(A.shell), A.rTop, 36, 0.1)
    anchor('latticeAB', G.latticeAB, polar(A.rTop, 80)[0], 28.2, polar(A.rTop, 80)[1])
    g.userData.skirts = { sk7, sk3 }
  }
  // ===================================================================== Block B
  const B = N1.B
  {
    const g = G.blockB
    shell(g, 'Block B shell', B.base, B.shell, B.r0, B.rAt(B.shell), M.whiteB, 4)
    add(g, 'Block B aft bulkhead', new T.RingGeometry(0.3, B.r0 - 0.02, 128).rotateX(Math.PI / 2), M.base, [0, B.base + 0.1, 0])
    sphereTank(g, 'Block B LOX sphere (8.4 m)', 'bLox', B.lox.c, B.lox.r, M.lox)
    sphereTank(g, 'Block B kerosene sphere (6.66 m)', 'bKer', B.ker.c, B.ker.r, M.ker)
    for (let k = 0; k < 8; k++) lineFairing(g, 'Propellant line fairing', 22.5 + 45 * k, B.base + 0.6, B.ker.c - 0.5, B.rAt, 0.3)
    for (let k = 0; k < 8; k++) {
      const az = 45 * k
      const [x, z] = polar(N1.eng.B.r, az)
      const e = addEngine(g, N1.eng.B, x, N1.eng.B.top - N1.eng.B.len, z, az, `NK-15V No. ${k + 1}`)
      engines.B.push(e)
    }
    anchor('bLox', g, 0, B.lox.c, 0); anchor('bKer', g, 0, B.ker.c, 0); anchor('bEng', g, polar(N1.eng.B.r, 90)[0], 28.6, polar(N1.eng.B.r, 90)[1])
    anchor('blockB', g, 0, 40, 0)
    lattice(G.latticeBV, 'B/V lattice interstage', B.shell, B.top, B.rAt(B.shell), B.r1, 28, 0.08)
    anchor('latticeBV', G.latticeBV, polar(B.r1, 80)[0], 49.0, polar(B.r1, 80)[1])
  }
  // ===================================================================== Block V
  const V = N1.V
  {
    const g = G.blockV
    shell(g, 'Block V shell', V.base, V.top, V.r0, V.r1, M.whiteV, 3)
    add(g, 'Block V aft bulkhead', new T.RingGeometry(0.25, V.r0 - 0.02, 96).rotateX(Math.PI / 2), M.base, [0, V.base + 0.1, 0])
    sphereTank(g, 'Block V LOX sphere (6.06 m)', 'vLox', V.lox.c, V.lox.r, M.lox)
    sphereTank(g, 'Block V kerosene sphere (4.88 m)', 'vKer', V.ker.c, V.ker.r, M.ker)
    for (let k = 0; k < 4; k++) lineFairing(g, 'Propellant line fairing', 45 + 90 * k, V.base + 0.5, V.ker.c - 0.6, V.rAt, 0.24)
    for (let k = 0; k < 4; k++) {
      const az = 90 * k
      const [x, z] = polar(N1.eng.V.r, az)
      engines.V.push(addEngine(g, N1.eng.V, x, N1.eng.V.top - N1.eng.V.len, z, az, `NK-39 No. ${k + 1}`))
    }
    anchor('vLox', g, 0, V.lox.c, 0); anchor('vKer', g, 0, V.ker.c, 0); anchor('blockV', g, 0, 56, 0)
  }
  // ===================================================================== L3
  const L = N1.L3
  // ---- Blok G: LOX sphere with a cylindrical insert, toroidal kerosene tank below, NK-31 in the hole [S RSW]
  {
    const g = G.blokG
    const [y0, y1] = L.G
    add(g, 'Blok G skirt', new T.CylinderGeometry(L.rG, L.rG, 3.6, 96, 1, true), M.alu, [0, y0 + 1.8, 0])
    // the thrust cone that seats Blok G on Block V's top frame, inside the fairing's base ring
    add(g, 'Blok G thrust cone', lathe([[N1.V.r1 - 0.01, N1.V.top], [L.rG - 0.005, y0 + 0.35]], 128), M.alu)
    // the kerosene toroid hangs from the skirt on six brackets
    for (let k = 0; k < 6; k++) { const [x0, z0] = polar(1.3 + 0.48, 30 + 60 * k), [x1, z1] = polar(L.rG - 0.005, 30 + 60 * k); add(g, 'Toroid bracket', tubeGeo([x0, 64.25, z0], [x1, 64.25, z1], 0.04, 8), M.frame) }
    const c = 67.35, r = 1.85, ins = 0.9
    const prof = [...range(-Math.PI / 2, 0, 12).map((a) => [Math.cos(a) * r, c - ins / 2 + Math.sin(a) * r]), ...range(0, Math.PI / 2, 12).map((a) => [Math.cos(a) * r, c + ins / 2 + Math.sin(a) * r])]
    add(g, 'Blok G LOX tank (sphere + cylinder insert)', lathe(prof, 64), M.wallIn)
    liquid(g, 'gLox', prof.map(([rr, y]) => [rr - 0.01, y]), M.lox)
    add(g, 'Blok G kerosene toroid', new T.TorusGeometry(1.3, 0.5, 20, 64).rotateX(Math.PI / 2), M.wallIn, [0, 64.25, 0])
    add(g, 'Kerosene (toroid)', new T.TorusGeometry(1.3, 0.49, 20, 64).rotateX(Math.PI / 2), M.ker, [0, 64.25, 0]).castShadow = false
    const E = { exit: 0.55, len: 2.3 }
    add(g, 'NK-31 bell', engineGeo(E).bell, M.bell, [0, y0, 0])
    add(g, 'Blok G forward frame', new T.CylinderGeometry(L.rG, L.rG, 0.4, 96, 1, true), M.alu, [0, y1 - 0.2, 0])
    add(g, 'G/D joint ring', lathe([[L.rG, y1 - 0.01], [L.rD - 0.005, L.D[0] + 0.03]], 128), M.frame)
    anchor('blokG', g, 0, 67.3, 0)
  }
  // ---- Blok D: LOX sphere wrapped in a cylindrical radiator, toroidal kerosene round the RD-58 [S RSW]
  {
    const g = G.blokD
    const [y0, y1] = L.D
    add(g, 'Blok D radiator (round the LOX sphere)', new T.CylinderGeometry(1.62, 1.62, 3.0, 96, 1, true), M.radiator, [0, 73.9, 0])
    add(g, 'Blok D LOX sphere', new T.SphereGeometry(1.45, 48, 24), M.wallIn, [0, 73.9, 0])
    add(g, 'LOX sphere support cone', lathe([[L.rD - 0.005, y0 + 1.19], [1.04, 72.87]], 96), M.frame)
    for (let k = 0; k < 8; k++) { const [x0, z0] = polar(1.44, 22.5 + 45 * k), [x1, z1] = polar(1.615, 22.5 + 45 * k); add(g, 'Radiator standoff', tubeGeo([x0, 73.9, z0], [x1, 73.9, z1], 0.035, 8), M.frame) }
    for (let k = 0; k < 6; k++) { const [x0, z0] = polar(1.15 + 0.41, 60 * k), [x1, z1] = polar(L.rD - 0.005, 60 * k); add(g, 'Toroid bracket', tubeGeo([x0, 71.15, z0], [x1, 71.15, z1], 0.035, 8), M.frame) }
    liquid(g, 'dLox', sphereProf(73.9, 1.44), M.lox)
    add(g, 'Blok D kerosene toroid', new T.TorusGeometry(1.15, 0.42, 20, 64).rotateX(Math.PI / 2), M.wallIn, [0, 71.15, 0])
    add(g, 'Kerosene (toroid)', new T.TorusGeometry(1.15, 0.41, 20, 64).rotateX(Math.PI / 2), M.ker, [0, 71.15, 0]).castShadow = false
    const E = { exit: 0.4, len: 1.8 }
    add(g, 'RD-58 bell', engineGeo(E).bell, M.bell, [0, y0 + 0.05, 0]).rotation.z = 3 * D2R
    add(g, 'RD-58 thrust mount', new T.CylinderGeometry(0.13, 0.11, 72.48 - (y0 + 0.05 + E.len - 0.04), 16), M.frame, [0, (72.48 + y0 + 0.05 + E.len - 0.04) / 2, 0])
    // two SOZ ullage pods [S]
    for (const s of [-1, 1]) add(g, 'SOZ ullage pod', new T.CapsuleGeometry(0.16, 0.6, 6, 12), M.dark, [s * 1.72, 71.6, 0])
    add(g, 'Blok D frame', new T.CylinderGeometry(L.rD, L.rD, 1.2, 96, 1, true), M.alu, [0, y0 + 0.6, 0])
    anchor('blokD', g, 0, 73.9, 0)
  }
  // ---- the internal adapter round Blok D and the LK (3 segments, goes to the Moon) [S]
  {
    const g = G.adapter
    const segs = [[L.D[0], 74.2], [74.2, 78.0], [78.0, L.lok[0] + 0.3]]
    segs.forEach(([a, b], i) => {
      add(g, `Internal adapter segment ${i + 1}`, new T.CylinderGeometry(L.rAd, L.rAd, b - a - 0.04, 96, 1, true), M.alu, [0, (a + b) / 2, 0])
      ring(g, 'Adapter joint', L.rAd, b, 0.05, M.frame)
    })
    anchor('adapter', g, polar(L.rAd, 90)[0], 77.0, polar(L.rAd, 90)[1])
  }
  // ---- LK (11F94), upright, legs folded; local frame y = 0 at the footpads [S RSW, SID]
  const legs = []
  {
    const g = G.lk
    const lk = new T.Group(); lk.name = 'LK'; lk.position.y = L.lk; g.add(lk)
    // LPU: a honeycomb frame, 4 legs, saucer pads, 4 hold-down solid motors firing up at touchdown
    add(lk, 'LPU frame', new T.CylinderGeometry(0.95, 1.0, 0.25, 8, 1), M.alu, [0, 0.95, 0])
    for (let k = 0; k < 4; k++) {
      const az = 45 + 90 * k
      const leg = new T.Group(); leg.name = 'LK leg'; leg.position.set(...((p) => [p[0], 1.05, p[1]])(polar(0.95, az))); leg.rotation.y = -az * D2R; lk.add(leg); markPivot(leg, `LK_leg_${az}`)
      const strut = new T.Group(); leg.add(strut)
      add(strut, 'Leg strut', tubeGeo([0, 0, 0], [1.0, -1.0, 0], 0.07, 10), M.alu)
      add(strut, 'Leg brace', tubeGeo([0, -0.5, 0], [0.75, -0.75, 0], 0.045, 8), M.alu)
      add(strut, 'Footpad', new T.CylinderGeometry(0.32, 0.22, 0.1, 20), M.pad, [1.0, -1.02, 0])
      add(strut, 'Hold-down motor', new T.CylinderGeometry(0.07, 0.07, 0.45, 10), M.solid, [0.2, 0.25, 0])
      leg.userData.strut = strut
      legs.push(leg)
    }
    // LPA: two ribbed truncated cones joined at their bases (2.27 m) [S]
    const lpa = [[0.7, 1.0], [1.135, 1.62], [0.78, 2.28]]
    add(lk, 'LPA (landing aggregate)', lathe(lpa, 48), M.gold)
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 360
      const p0 = polar(0.71, a), p1 = polar(1.15, a), p2 = polar(0.79, a)
      add(lk, 'LPA rib', tubeGeo([p0[0], 1.0, p0[1]], [p1[0], 1.62, p1[1]], 0.025, 6), M.goldDark)
      add(lk, 'LPA rib', tubeGeo([p1[0], 1.62, p1[1]], [p2[0], 2.28, p2[1]], 0.025, 6), M.goldDark)
    }
    // Planeta radar box under, 3 batteries, 2 dish antennas, the ladder, the science box
    add(lk, 'Planeta landing radar', new T.BoxGeometry(0.5, 0.25, 0.4), M.dark, [0, 0.82, 0])
    for (const az of [20, 140, 260]) add(lk, 'Battery', new T.BoxGeometry(0.35, 0.3, 0.22), M.dark, ((p) => [p[0], 1.45, p[1]])(polar(1.1, az))).rotation.y = -az * D2R
    for (const az of [100, 300]) {
      const [x, z] = polar(1.2, az)
      add(lk, 'Dish antenna mast', tubeGeo([x * 0.81, 1.9, z * 0.81], [x * 1.25, 2.35, z * 1.25], 0.02, 6), M.alu)
      const d = add(lk, 'Dish antenna', new T.SphereGeometry(0.22, 20, 8, 0, Math.PI * 2, 0, 0.9), M.honey)
      d.rotation.z = 0.6
      // the dish's back (its cap's pole) sits on the mast's end
      d.position.set(x * 1.25, 2.35, z * 1.25).addScaledVector(new T.Vector3(0, 1, 0).applyEuler(d.rotation), -0.215)
    }
    for (let i = 0; i < 6; i++) add(lk, 'Ladder rung', new T.BoxGeometry(0.4, 0.03, 0.03), M.ladder, [0, 0.35 + i * 0.3, 1.02 - i * 0.015])
    for (const s of [-1, 1]) add(lk, 'Ladder rail', tubeGeo([s * 0.2, 0.2, 1.05], [s * 0.2, 1.95, 0.98], 0.02, 6), M.ladder)
    add(lk, 'Science box (105 kg)', new T.BoxGeometry(0.45, 0.35, 0.3), M.goldDark, [-0.95, 1.95, -0.45])
    // Blok Ye: the RD-858 main bell between two RD-859 backup nozzles, the toroidal N2O4 tank round them, UDMH above
    add(lk, 'RD-858 bell (main)', lathe([[0.3, 1.55], [0.18, 1.95], [0.1, 2.2], [0.14, 2.35]], 24), M.bell)
    add(lk, 'RD-858 mount', new T.CylinderGeometry(0.12, 0.13, 0.32, 16), M.alu, [0, 2.48, 0])
    for (const s of [-1, 1]) add(lk, 'RD-859 backup chamber', lathe([[0.13, 1.75], [0.08, 1.98], [0.05, 2.15], [0.07, 2.3]], 16), M.bell, [s * 0.46, 0, 0])
    add(lk, 'Blok Ye N2O4 toroid', new T.TorusGeometry(0.7, 0.3, 16, 48).rotateX(Math.PI / 2), M.wallIn, [0, 2.45, 0])
    add(lk, 'N2O4', new T.TorusGeometry(0.7, 0.29, 16, 48).rotateX(Math.PI / 2), M.hyper, [0, 2.45, 0]).castShadow = false
    add(lk, 'Blok Ye UDMH tank', lathe([[0.01, 2.62], [0.45, 2.7], [0.55, 2.95], [0.4, 3.12], [0.01, 3.18]], 32), M.udmh)
    add(lk, 'Blok Ye frame', new T.CylinderGeometry(1.19, 1.12, 0.5, 48, 1, true), M.goldDark, [0, 2.5, 0])
    add(lk, 'Blok Ye mounting deck', new T.RingGeometry(0.76, 1.125, 48).rotateX(-Math.PI / 2), M.goldDark, [0, 2.265, 0])
    // LVA cabin: near-sphere 2.3 m, oval hatch, side bubble; attitude block on top; Kontakt plate (108 cells)
    const cab = add(lk, 'LVA cabin (one cosmonaut, 5 m³)', new T.SphereGeometry(1.15, 64, 32), M.cabin, [0, 3.72, 0])
    cab.scale.set(1, 0.92, 1)
    add(lk, 'Oval side hatch', new T.CircleGeometry(0.42, 32), M.lokGrey, [0, 3.7, 1.155]).scale.set(0.75, 1, 1)
    add(lk, 'Hatch rim', new T.TorusGeometry(0.42, 0.03, 8, 40), M.alu, [0, 3.7, 1.15]).scale.set(0.75, 1, 1)
    add(lk, 'Window', new T.CircleGeometry(0.17, 24), M.glass, [0.6, 4.05, 0.93]).lookAt(1.2, 4.5, 2.0)
    add(lk, 'Instrument bubble', new T.SphereGeometry(0.42, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.cabin, [-1.07, 3.75, 0]).rotation.z = Math.PI / 2
    add(lk, 'Attitude control block', new T.CylinderGeometry(0.55, 0.7, 0.5, 32), M.goldDark, [0, 4.75, 0])
    for (let k = 0; k < 4; k++) add(lk, 'Attitude thruster', new T.CylinderGeometry(0.05, 0.08, 0.16, 10), M.dark, ((p) => [p[0], 4.75, p[1]])(polar(0.72, 45 + 90 * k))).rotation.z = Math.PI / 2
    add(lk, 'Radiator ring', new T.TorusGeometry(0.62, 0.05, 8, 48).rotateX(Math.PI / 2), M.radiator, [0, 5.02, 0])
    const honeyGeo = (() => {
      const geos = []
      for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
        const x = i * 0.074 + (j % 2) * 0.037, z = j * 0.064
        if (Math.hypot(x, z) > 0.44) continue
        geos.push(new T.CylinderGeometry(0.036, 0.036, 0.05, 6).translate(x, 0, z))
      }
      return mergeGeometries(geos)
    })()
    add(lk, 'Kontakt passive plate (108 cells)', honeyGeo, M.honey, [0, 5.13, 0])
    add(lk, 'Kontakt plate base', new T.CylinderGeometry(0.48, 0.5, 0.05, 48), M.alu, [0, 5.08, 0])
    add(lk, 'Rendezvous radar chimney', new T.CylinderGeometry(0.09, 0.09, 0.45, 12), M.alu, [0.5, 5.05, -0.35])
    anchor('lk', g, 0, L.lk + 3.7, 0); anchor('lkCabin', g, 0.7, L.lk + 4.2, 0.6); anchor('lkKontakt', g, 0, L.lk + 5.15, 0)
    anchor('lkLegs', g, 0.75, L.lk + 0.4, 0.75); anchor('lkYe', g, 0, L.lk + 2.4, 0.8); anchor('lkLpa', g, 0.9, L.lk + 1.6, 0.6)
    g.userData.lk = lk
  }
  // ---- LOK (7K-LOK), nose up [S SID]: Blok I skirt, instrument compartment, descent module, living compartment, attitude block
  {
    const g = G.lok
    const [y0, y1] = L.lok
    add(g, 'Blok I skirt (5D51, fuel cells)', new T.CylinderGeometry(1.41, 1.53, 0.8, 64, 1, true), M.lokGrey, [0, y0 + 0.4, 0])
    add(g, 'Blok I engine', lathe([[0.32, y0 + 0.05], [0.16, y0 + 0.45], [0.2, y0 + 0.7]], 24), M.bell)
    add(g, 'Blok I engine mount', new T.CylinderGeometry(0.19, 0.2, 0.14, 24), M.lokGrey, [0, y0 + 0.75, 0])
    add(g, 'Instrument-aggregate compartment', new T.CylinderGeometry(1.36, 1.41, 2.2, 64, 1), M.lokGreen, [0, y0 + 1.9, 0])
    for (let k = 0; k < 24; k++) add(g, 'Radiator stripe', new T.BoxGeometry(0.06, 2.1, 0.02), M.lokGrey, ((p) => [p[0], y0 + 1.9, p[1]])(polar(1.39, k * 15))).rotation.y = -k * 15 * D2R
    add(g, 'Descent module (2 crew)', lathe([[1.08, y0 + 3.0], [1.02, y0 + 3.6], [0.78, y0 + 4.5], [0.45, y0 + 5.15], [0.01, y0 + 5.2]], 48), M.dm)
    const lc = add(g, 'Living compartment (EVA hatch)', new T.SphereGeometry(1.1, 48, 24), M.lokGreen, [0, y0 + 6.15, 0])
    lc.scale.set(1, 1.02, 1)
    add(g, 'Attitude-engine block', new T.CylinderGeometry(0.62, 0.78, 1.4, 48), M.lokGrey, [0, y0 + 7.9, 0])
    add(g, 'Kontakt active pin', new T.ConeGeometry(0.12, 0.6, 16), M.steel, [0, y0 + 8.9, 0])
    anchor('lok', g, 0, y0 + 5.0, 0); anchor('lokDm', g, 0.8, y0 + 4.0, 0.6); anchor('lokPin', g, 0, y0 + 9.1, 0)
  }
  // ---- main fairing (22 t) + escape tower (SAS) [S]
  {
    const g = G.fairing
    add(g, 'L3 fairing (5.92 m)', new T.CylinderGeometry(L.rF, L.rF, L.cyl - L.base, 128, 1, true), M.fairing, [0, (L.base + L.cyl) / 2, 0])
    add(g, 'Fairing cone', new T.CylinderGeometry(L.rCone, L.rF, L.cone - L.cyl, 128, 1, true), M.fairing, [0, (L.cyl + L.cone) / 2, 0])
    for (const y of [L.base + 0.15, 70.0, 76.0, L.cyl]) ring(g, 'Fairing joint', L.rF + 0.01, y, 0.04, M.frame, 128)
    add(g, 'SAS adapter', new T.CylinderGeometry(0.6, L.rCone, 1.2, 48, 1, true), M.fairing, [0, L.cone + 0.6, 0])
    add(g, 'SAS motor stack', new T.CylinderGeometry(0.58, 0.6, L.sas[1] - L.sas[0] - 1.2, 48), M.fairing, [0, (L.sas[0] + 1.2 + L.sas[1]) / 2, 0])
    for (const y of [95.4, 99.6]) for (let k = 0; k < 6; k++) {
      const [x, z] = polar(0.6, 30 + 60 * k)
      add(g, 'SAS nozzle', new T.CylinderGeometry(0.1, 0.16, 0.35, 12), M.bell, [x, y, z]).rotation.set(0, 0, 0)
    }
    add(g, 'SAS nose', new T.ConeGeometry(0.58, L.tip - L.sas[1], 48), M.fairing, [0, (L.sas[1] + L.tip) / 2, 0])
    // grid fins on the fairing (stabilise the escape) [S Soyuz-type]
    for (let k = 0; k < 4; k++) {
      const [x, z] = polar(L.rF + 0.45, 45 + 90 * k)
      const f = add(g, 'Fairing grid fin', new T.BoxGeometry(0.9, 1.4, 0.12), M.lattice, [x, 80.5, z])
      f.rotation.y = -(45 + 90 * k) * D2R
    }
    anchor('fairing', g, polar(L.rF, 80)[0], 80, polar(L.rF, 80)[1]); anchor('sas', g, 0.6, 98, 0)
  }

  /** livery: '7L' all white, cylindrical skirt; '3L' A and B grey, V half grey; '5L'/'6L' white, conical skirt */
  const GREY = new T.Color(0x8f918d), WHITE = new T.Color(0xecebe6)
  const setLivery = (fl) => {
    M.white.color.copy(fl === '3L' ? GREY : WHITE)
    M.whiteB.color.copy(fl === '3L' ? GREY : WHITE)
    M.whiteV.color.copy(fl === '3L' ? GREY.clone().lerp(WHITE, 0.5) : WHITE)
    const { sk7, sk3 } = G.blockA.userData.skirts
    sk7.visible = fl === '7L'
    sk3.visible = fl !== '7L'
    for (const e of engines.roll) e.visible = fl === '7L'
  }
  /** LK legs: 0 folded (launch), 1 deployed (span 4.5 m) */
  const setLegs = (k) => {
    for (const l of legs) l.userData.strut.rotation.z = (1 - k) * 52 * D2R
  }
  setLegs(0)
  finish(root, opts.finish)
  return { root, groups: G, engines, tanks, legs, anchors, setLivery, setLegs, mat: M }
}
