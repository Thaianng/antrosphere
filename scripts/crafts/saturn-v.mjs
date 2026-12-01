// Saturn V AS-506 (Apollo 11), outside and in, in true metres, shared by Antrosphere and the teardown page
// (browser-safe: three.js only, no canvas). Frame: +y up the vehicle axis, y = 0 at the F-1 nozzle exit plane, LES tip
// at 110.65. Fins and the outboard engines of every stage on the diagonals (azimuth 45 + 90k deg, measured from +x
// toward +z), so the section plane z = 0 cuts the centre engines in half and leaves the far outboard ones whole.
// Numbers: teardown/saturnv-shared/FACTS.md §1–§2 (Boeing/MSFC station drawing, Saturn V Flight Manual SA-506, SP-4029
// key facts). Stations marked [E] there are fits to the published volumes; they are marked [E] here too.
//  - S-IC: RP-1 tank below the LOX tank, five LOX tunnels down through the kerosene, the thrust structure, heat shield,
//    four engine fairings with the fins and two retrorockets each, five F-1 (tube-wall bell to the turbine-exhaust
//    manifold at area ratio 10, the film-cooled extension below), turbopump beside each chamber.
//  - S-IC/S-II interstage ring with the four S-II ullage motors; S-II: one 10 m LOX ellipsoid whose upper half is the
//    common bulkhead, the LH2 tank sitting on it, five J-2 on the thrust cone, the systems tunnel; the conical
//    S-II/S-IVB interstage with the four S-II retros (it stays with the S-II).
//  - S-IVB: the LOX lens at the bottom of the one tank under the common bulkhead, LH2 above, the J-2, two APS modules
//    and two ullage motors on the aft skirt; the Instrument Unit ring.
//  - SLA: four fixed lower panels, four hinged upper panels; inside, the LM (scripts/crafts/apollo-lm.mjs) upright with
//    its gear folded, held at the panel joint. CSM: SM (radiators, 4 RCS quads, the SPS bell down into the SLA), CM.
//  - LES: the boost protective cover over the CM, the lattice tower, the motor with four canted nozzles, the canards.
// buildSaturnV() returns named groups and the moving parts; nothing here moves by itself.
import * as T from 'three'
import { finish, markPivot, paintPanelTex, frostTex } from './finish.mjs'
import { buildLM, LM } from './apollo-lm.mjs'

export const SV = {
  H: 110.65,
  r: 5.03, // S-IC / S-II body radius (33 ft)
  r3: 3.30, // S-IVB / IU radius (21.67 ft)
  sic: {
    top: 42.07, base: 5.80, heat: 5.77, gimbal: 5.47, thrust: [5.88, 11.71],
    rp1: { apex: 8.65, cyl: [11.71, 18.90], fwd: 21.96 }, lox: { apex: 22.54, cyl: [25.6, 39.0], fwd: 41.7 },
    inter: [18.90, 25.41], fwdSkirt: [39.0, 42.07],
    fairing: [4.16, 12.12], fin: { root: [4.2, 7.6], tip: [4.2, 4.9], rTip: 9.6 },
    out: 4.5, // outboard F-1 radius: no primary source (FACTS §0) [E]
  },
  ring: [42.07, 47.63], // S-IC/S-II interstage; second plane at 47.63
  sii: {
    top: 66.91, base: 47.63, j2exit: 44.0, j2r: 2.667,
    lox: { c: 50.55, a: 5.0, b: 3.35 }, // ellipsoid: equator 50.55, apexes 47.2 / 53.9 [D]
    lh2: { cyl: [50.55, 63.25], fwd: 66.6 },
  },
  ist2: [66.91, 72.63], // conical, 10.06 -> 6.60 m
  sivb: {
    aft: [72.63, 74.86], tank: [74.86, 81.68], fwd: [81.68, 84.78],
    aftApex: 72.6, bulk: { at: 76.5, apex: 75.5 }, fwdApex: 84.48, // [E] fitted to LOX 80.1 m³ (FACTS §1e)
    j2gimbal: 72.3, // [E] under the aft dome apex; the bell hangs into the interstage
  },
  iu: [84.78, 85.70],
  sla: { base: 85.70, hinge: 87.77, top: 94.23, rTop: 1.955 },
  lmBase: 84.95, // LM frame origin (footpad plane): DPS bell exit then sits at ≈85.9 [D]
  sm: { base: 94.23, top: 98.17, r: 1.955, spsExit: 91.4 },
  cm: { base: 98.17, apex: 101.55 },
  les: { base: 100.45, tower: [100.9, 103.52], motor: [103.52, 108.7], canard: 109.63, tip: 110.65 },
  // engines
  f1: { exit: 1.775, joint: 2.35, rJoint: 1.41, throat: 4.55, rThroat: 0.445, chamber: 5.15, rCh: 0.5, top: 5.47 },
  j2: { len: 3.38, rExit: 1.0, rThroat: 0.19, rCh: 0.26 },
}
const D2R = Math.PI / 180
const DIAG = [45, 135, 225, 315]
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)
const TAU = Math.PI * 2

// ------------------------------------------------------------ shared skin helpers (also used by apollo1.mjs, n1.mjs)
/**
 * Press stringers into a geometry built round its local y axis (a lathe or an open cylinder/cone): n stringers round
 * the full circle, crests ON the nominal radius, the skin between them `depth` lower (so decals and anything lying on
 * the nominal radius stay outside). kind 'hat': hat-section stringers (narrow flat crest, steep sides), the mesh made
 * flat-shaded so their edges stay crisp; 'wave': a corrugated skin (smooth normals). The radial segment count must be
 * a multiple of 8 per stringer (n * 8 round the full circle) so every stringer gets the same samples.
 */
export function pressStringers(geo, n, depth, kind = 'hat') {
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z)
    if (r < 1e-6) continue
    let a = Math.atan2(x, z); if (a < 0) a += TAU
    const f = ((a * n / TAU) % 1 + 1) % 1
    let d // 1 = crest
    if (kind === 'wave') d = 0.5 - 0.5 * Math.cos(f * TAU)
    else d = f < 0.3125 ? 0 : f < 0.375 ? (f - 0.3125) / 0.0625 : f <= 0.625 ? 1 : f < 0.6875 ? (0.6875 - f) / 0.0625 : 0
    const k = (r - depth * Math.min(1, r / (depth * 12)) * (1 - d)) / r
    p.setX(i, x * k); p.setZ(i, z * k)
  }
  let out = geo
  if (kind === 'hat') { out = geo.toNonIndexed(); out.userData = { ...geo.userData } }
  out.computeVertexNormals()
  return out
}
/**
 * One band of skin: an open cone/cylinder between y0 (radius r0) and y1 (r1), optionally with stringers (n, depth,
 * kind as pressStringers), over the azimuth sector theta0..theta0+theta (CylinderGeometry's angle: from +z toward +x).
 */
export function skinGeo(r0, r1, y0, y1, { n = 0, depth = 0.03, kind = 'hat', seg = 128, theta0 = 0, theta = TAU, rows = 1 } = {}) {
  const segs = n ? Math.max(1, Math.round(n * 8 * theta / TAU)) : Math.max(4, Math.round(seg * theta / TAU))
  const geo = new T.CylinderGeometry(r1, r0, y1 - y0, segs, rows, true, theta0, theta).translate(0, (y0 + y1) / 2, 0)
  return n ? pressStringers(geo, n, depth, kind) : geo
}
/**
 * A stage's outer skin as bands (structure: smooth welded tank walls or stringer-stiffened skirts) and painted areas
 * (paints: [{y0, y1, centres: [azimuth deg from +x toward +z], width deg}], width 360 = a full ring). Every band is
 * cut at each paint edge and split round the circle, so the black panels are part of the skin (stringers and all) and
 * their edges stay sharp; edges snap to the stringer grid. mats(band, black) picks the material. Returns the meshes.
 */
export function paintedSkin(g, bands, paints, mats) {
  const out = []
  for (const b of bands) {
    const cuts = new Set([b.y0, b.y1])
    for (const p of paints) for (const y of [p.y0, p.y1]) if (y > b.y0 + 1e-6 && y < b.y1 - 1e-6) cuts.add(y)
    const ys = [...cuts].sort((a, c) => a - c)
    const rAt = (y) => b.r0 + (b.r1 - b.r0) * (y - b.y0) / (b.y1 - b.y0)
    const step = TAU / (b.n ? b.n * 8 : (b.seg ?? 128))
    for (let i = 0; i + 1 < ys.length; i++) {
      const ya = ys[i], yb = ys[i + 1], ym = (ya + yb) / 2
      // black intervals in theta, snapped to the grid
      let blk = []
      for (const p of paints) {
        if (ym < p.y0 || ym > p.y1) continue
        if (p.width >= 360) { blk = [[0, TAU]]; break }
        for (const a of p.centres) {
          let t0 = Math.round(((90 - a - p.width / 2) * D2R) / step) * step
          t0 = ((t0 % TAU) + TAU) % TAU
          blk.push([t0, Math.round(p.width * D2R / step) * step])
        }
      }
      const pieces = []
      if (blk.length && blk[0][1] >= TAU - 1e-9) pieces.push([0, TAU, true])
      else if (!blk.length) pieces.push([0, TAU, false])
      else {
        blk.sort((p, q) => p[0] - q[0])
        for (let k = 0; k < blk.length; k++) {
          const [t0, w] = blk[k]
          pieces.push([t0, w, true])
          const nxt = k + 1 < blk.length ? blk[k + 1][0] : blk[0][0] + TAU
          if (nxt - (t0 + w) > 1e-6) pieces.push([t0 + w, nxt - (t0 + w), false])
        }
      }
      for (const [t0, w, black] of pieces) {
        const geo = skinGeo(rAt(ya), rAt(yb), ya, yb, { n: b.n ?? 0, depth: b.depth ?? 0.03, kind: b.kind ?? 'hat', seg: b.seg ?? 128, theta0: t0, theta: w })
        const m = new T.Mesh(geo, mats(b, black))
        m.name = b.name + (black ? ' (black paint)' : '')
        m.castShadow = m.receiveShadow = true
        g.add(m)
        out.push(m)
      }
    }
  }
  return out
}
/**
 * A fin with real thickness, in its own frame: span along +x from x = 0 (root) to x = span (tip), chord along y (the
 * vehicle axis), thickness along z. root/tip: [yLeadingEdge, yTrailingEdge] (leading edge up). Section: a wedge
 * growing from a rounded leading edge to the thickest point at `peak` (chord fraction), then tapering to a trailing
 * edge `blunt` x the full thickness (1 = a blunt base, as the Saturn V's wedge fins; 0 = sharp, a double wedge).
 * t0/t1: full thickness at the root/tip. A closed mesh with uv (u along the chord, v along the span).
 */
export function finGeo({ span, root, tip, t0, t1, peak = 0.5, blunt = 0, ns = 8, nc = 24, le = 0.008 }) {
  const pos = [], uv = [], idx = []
  const half = (c, t) => {
    const k = c <= peak ? Math.sqrt(Math.max(0, c / Math.max(1e-6, peak))) * 0.35 + 0.65 * (c / Math.max(1e-6, peak)) : blunt + (1 - blunt) * (1 - c) / Math.max(1e-6, 1 - peak)
    return Math.max(le, (t / 2) * Math.min(1, k))
  }
  const at = (i, j) => { const s = i / ns, c = j / nc; const yl = root[0] + (tip[0] - root[0]) * s, yt = root[1] + (tip[1] - root[1]) * s; return [span * s, yl + (yt - yl) * c, half(c, t0 + (t1 - t0) * s)] }
  // the two faces
  for (const side of [1, -1]) {
    const b = pos.length / 3
    for (let i = 0; i <= ns; i++) for (let j = 0; j <= nc; j++) { const [x, y, h] = at(i, j); pos.push(x, y, side * h); uv.push(j / nc, i / ns) }
    for (let i = 0; i < ns; i++) for (let j = 0; j < nc; j++) {
      const a = b + i * (nc + 1) + j, c = a + nc + 1
      if (side > 0) idx.push(a, a + 1, c, a + 1, c + 1, c); else idx.push(a, c, a + 1, a + 1, c, c + 1)
    }
  }
  // caps: root and tip (rows of the two faces joined), trailing-edge base
  const strip = (pa, pb, flip) => {
    const b = pos.length / 3
    pa.forEach((p, k) => { pos.push(...p); uv.push(k / (pa.length - 1), 0) })
    pb.forEach((p, k) => { pos.push(...p); uv.push(k / (pb.length - 1), 1) })
    const L = pa.length
    for (let k = 0; k + 1 < L; k++) { const a = b + k, c = b + L + k; if (flip) idx.push(a, c, a + 1, a + 1, c, c + 1); else idx.push(a, a + 1, c, a + 1, c + 1, c) }
  }
  for (const [i, flip] of [[0, true], [ns, false]]) {
    const top = [], bot = []
    for (let j = 0; j <= nc; j++) { const [x, y, h] = at(i, j); top.push([x, y, h]); bot.push([x, y, -h]) }
    strip(top, bot, flip)
  }
  { const top = [], bot = []
    for (let i = 0; i <= ns; i++) { const [x, y, h] = at(i, nc); top.push([x, y, h]); bot.push([x, y, -h]) }
    strip(top, bot, true) }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  // faces and caps meet at hard edges: split normals by smoothing each face set on its own
  const g2 = geo.toNonIndexed(); g2.computeVertexNormals()
  // smooth the curved faces again (the non-indexed copy is faceted): average normals of coincident vertices whose
  // normals are within 35 deg, so the rounded leading edge and the faces read smooth but the base and tip stay sharp
  const P = g2.attributes.position, N = g2.attributes.normal, key = (i) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`
  const groups = new Map()
  for (let i = 0; i < P.count; i++) { const k = key(i); let l = groups.get(k); if (!l) groups.set(k, (l = [])); l.push(i) }
  const nv = new Float32Array(N.count * 3), v = new T.Vector3(), w = new T.Vector3()
  for (const l of groups.values()) for (const i of l) {
    v.set(0, 0, 0); w.fromBufferAttribute(N, i)
    for (const j of l) { const u = new T.Vector3().fromBufferAttribute(N, j); if (u.dot(w) > 0.82) v.add(u) }
    v.normalize(); nv.set([v.x, v.y, v.z], i * 3)
  }
  g2.setAttribute('normal', new T.BufferAttribute(nv, 3))
  return g2
}
/** radius of the S-II/S-IVB interstage cone at height y */
export const ist2R = (y) => SV.r + (SV.r3 - SV.r) * Math.min(1, Math.max(0, (y - SV.ist2[0]) / (SV.ist2[1] - SV.ist2[0])))
/** radius of the SLA cone at height y */
export const slaR = (y) => SV.r3 + (SV.sla.rTop - SV.r3) * Math.min(1, Math.max(0, (y - SV.sla.base) / (SV.sla.top - SV.sla.base)))
/** the outer profile (for silhouettes and drag areas) */
export function outerR(y) {
  if (y < SV.sic.base) return 0
  if (y < SV.ist2[0]) return SV.r
  if (y < SV.ist2[1]) return ist2R(y)
  if (y < SV.sla.base) return SV.r3
  if (y < SV.sla.top) return slaR(y)
  if (y < SV.cm.base) return SV.sm.r
  if (y < SV.cm.apex) return SV.sm.r * (1 - (y - SV.cm.base) / (SV.cm.apex - SV.cm.base + 0.6))
  return 0.35
}

let TEX = null
export const MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  // paint at a physical scale (null without a DOM: the flat colour stays). Tank walls are welded (2219 gores, faint
  // weld lines, no rivets); skirts, intertanks and interstages are riveted skin on stringers (rivet rows on the frames).
  // made once per page (every build shares them)
  // one paint map per surface type, shared: the black and grey paints are the same map tinted (seams, rivets and grime
  // darken with it), which keeps the GLB small
  const painted = (name, tex, color, roughness, extra = {}, tint = 0xffffff) => std(name, tex ? tint : color, roughness, 0.02, { map: tex, side: T.DoubleSide, ...extra })
  const {tankW, skirtW, frost} = (TEX ??= (() => {
    const P = (o) => paintPanelTex({ size: 1024, ...o })
    const tankW = P({ base: '#eeeee9', panelW: 3.95, panelH: 2.7, seam: 0.22, rivets: false, grime: 0.28, tone: 0.018, seed: 11, tileM: 4 })
    const skirtW = P({ base: '#ecece6', panelW: 1.25, panelH: 1.55, seam: 0.45, rivets: true, rivetPitch: 0.045, grime: 0.4, streaks: 0.35, tone: 0.025, seed: 13, tileM: 2.5 })
    const frost = frostTex({ seed: 4, tileM: 1.2, cover: 0.85 })
    return {tankW, skirtW, frost}
  })())
  return {
    white: painted('Saturn V white paint', tankW, 0xeeeee9, 0.56),
    black: painted('Saturn V black paint (roll pattern)', tankW, 0x18191b, 0.6, {}, 0x1e1f21),
    whiteSkirt: painted('Saturn V white paint (riveted skirts)', skirtW, 0xeeeee9, 0.58),
    blackSkirt: painted('Saturn V black paint (riveted skirts)', skirtW, 0x18191b, 0.62, {}, 0x1e1f21),
    greySkirt: painted('S-IVB aft skirt paint (grey)', skirtW, 0xb4b7b9, 0.55, {}, 0xbcbfc1),
    frost: std('LOX tank frost', frost ? 0xffffff : 0xf4f7f9, 0.85, 0.0, { map: frost, side: T.DoubleSide, userData: { kind: 'paint' } }),
    wallIn: std('Tank wall inside (2219 aluminium)', 0xa9adb0, 0.5, 0.55, { side: T.DoubleSide }),
    bulk: std('Common bulkhead (honeycomb)', 0xc8a86a, 0.6, 0.2, { side: T.DoubleSide }),
    alu: std('Bare aluminium', 0xb9bdc1, 0.42, 0.75, { side: T.DoubleSide }),
    steel: std('Steel', 0x9ea3a8, 0.4, 0.8),
    dark: std('Dark grey equipment', 0x3b3e43, 0.55, 0.3),
    shield: std('Heat shield (15-7PH honeycomb)', 0x55585c, 0.7, 0.4, { side: T.DoubleSide }),
    f1: std('F-1 tube-wall bell', 0x4a4844, 0.5, 0.7),
    f1ext: std('F-1 nozzle extension (film-cooled)', 0x262524, 0.7, 0.4),
    f1in: std('F-1 bell inside (soot)', 0x1e1c1a, 0.9, 0.0, { side: T.BackSide, emissive: new T.Color(0xff7a2a), emissiveIntensity: 0, userData: { glow: 'f1' } }),
    j2: std('J-2 tube-wall bell', 0x8d9298, 0.38, 0.85),
    j2in: std('J-2 bell inside', 0x34373c, 0.8, 0.2, { side: T.BackSide, emissive: new T.Color(0x9fb4ff), emissiveIntensity: 0, userData: { glow: 'j2' } }),
    j24in: std('S-IVB J-2 bell inside', 0x34373c, 0.8, 0.2, { side: T.BackSide, emissive: new T.Color(0x9fb4ff), emissiveIntensity: 0, userData: { glow: 'j24' } }),
    lox: std('Liquid oxygen', 0x86b4e0, 0.25, 0.0, { transparent: true, opacity: 0.85, side: T.DoubleSide }),
    rp1: std('RP-1 kerosene', 0xd8c27a, 0.3, 0.0, { transparent: true, opacity: 0.85, side: T.DoubleSide }),
    lh2: std('Liquid hydrogen', 0xd9ecf7, 0.25, 0.0, { transparent: true, opacity: 0.6, side: T.DoubleSide }),
    solid: std('Solid motor case', 0x6b6f74, 0.5, 0.5),
    sla: painted('SLA panels (white over cork)', skirtW, 0xece9e1, 0.62, {}, 0xfbf9f2),
    smSkin: std('SM aluminium skin', 0xc9ccd0, 0.3, 0.85, { side: T.DoubleSide }),
    radiator: std('SM radiator panels', 0xe9ebec, 0.45, 0.2),
    cm: std('CM Mylar-wrapped skin', 0xd8dcdf, 0.22, 0.9, { side: T.DoubleSide }),
    bpc: painted('Boost protective cover', tankW, 0xf2f2ee, 0.6),
    tower: std('LES tower truss (white)', 0xe9e9e4, 0.55, 0.1), // white on AS-506 (PAD-FACTS §7)
    les: std('LES motor', 0xeeeee9, 0.5, 0.05),
    rcs: std('RCS quad', 0xc4c7ca, 0.35, 0.8),
    sps: std('SPS nozzle extension', 0x3a3734, 0.55, 0.5),
    gold: std('Equipment foil', 0xc9973a, 0.35, 0.85),
  }
}

/** opts.mat (from MAT()), opts.lmMat (passed to buildLM); returns {root, groups, engines, tanks, solids, panels, anchors, lm} */
export function buildSaturnV(opts = {}) {
  const M = opts.mat ?? MAT()
  const root = new T.Group(); root.name = 'Saturn V AS-506'
  root.userData = { units: 'metres', origin: 'F-1 nozzle exit plane on the axis', up: '+y', heightMetres: SV.H, illustration: 'teardown/saturnv-shared/FACTS.md; [E] fits flagged in SV' }
  const G = {}
  for (const k of ['sic', 'ring', 'sii', 'sivb', 'sla', 'lm', 'csm', 'les']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); m.castShadow = true; m.receiveShadow = true; g.add(m); return m }
  const lathe = (pts, seg = 96, a0 = 0, a = Math.PI * 2) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0.0005, r), y)), seg, a0, a)
  const latheDown = (pts, seg) => lathe([...pts].reverse(), seg)
  const cyl = (g, name, r, y0, y1, mat, seg = 96, open = true) => add(g, name, new T.CylinderGeometry(r, r, y1 - y0, seg, 1, open), mat, [0, (y0 + y1) / 2, 0])
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const ring = (g, name, r, y, t, mat) => { const m = add(g, name, new T.TorusGeometry(r, t, 8, 96), mat, [0, y, 0]); m.rotation.x = Math.PI / 2; return m }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o }
  const polar = (r, az) => [Math.cos(az * D2R) * r, Math.sin(az * D2R) * r] // (x, z)
  /** the outer skin of a stage: bands (smooth welded tank walls, stringer-stiffened skirts) with the roll pattern
   * painted on (AS-506 paint: teardown/saturnv-shared/PAD-FACTS.md §7, read off the rollout photos). Stringers: hat
   * sections pressed in below the nominal radius, so the page's decals (at r + 6 mm) stay outside */
  const skin = (g, bands, paints) => paintedSkin(g, bands, paints, (b, black) => b.mat ? b.mat : b.n ? (black ? M.blackSkirt : M.whiteSkirt) : (black ? M.black : M.white))
  const I_IV = [0, 90, 180, 270] // positions II (north), I (east), IV (south), III (west): between the fins
  /** an ellipsoidal dome: equator radius r at y, apex at yApex (above or below) */
  const domePts = (r, y, yApex, n = 14) => range(0, 1, n).map((u) => { const a = u * Math.PI / 2; return [Math.cos(a) * r, y + (yApex - y) * Math.sin(a)] })
  /** a closed tank profile from the bottom apex up, for liquids: [[r, y], ...] from (0, bottom) to (0, top) */
  const tanks = {}
  const liquid = (g, key, prof, mat) => {
    const m = add(g, key, lathe(prof, 64), mat)
    m.castShadow = false
    m.userData.profile = prof
    tanks[key] = m
    return m
  }

  // ===================================================================== S-IC
  const S = SV.sic, R = SV.r
  {
    const g = G.sic
    // the skin: thrust structure (hat stringers), RP-1 tank (welded), intertank (corrugated), LOX tank (welded), forward
    // skirt (hat stringers); paint: four 45° black panels centred on positions I–IV at the base and again at the top,
    // a black ring at the top
    skin(g, [
      { name: 'S-IC thrust structure skin (stringers)', y0: S.base, y1: S.thrust[1], r0: R, r1: R, n: 144, depth: 0.033 },
      { name: 'S-IC RP-1 tank wall (outside)', y0: S.thrust[1], y1: S.inter[0], r0: R, r1: R, seg: 192 },
      { name: 'S-IC intertank (corrugated)', y0: S.inter[0], y1: S.inter[1], r0: R, r1: R, n: 108, depth: 0.034, kind: 'wave' },
      { name: 'S-IC LOX tank wall (outside)', y0: S.inter[1], y1: S.fwdSkirt[0], r0: R, r1: R, seg: 192 },
      { name: 'S-IC forward skirt (stringers)', y0: S.fwdSkirt[0], y1: S.top, r0: R, r1: R, n: 144, depth: 0.033 },
    ], [{ y0: S.base, y1: 11.0, centres: I_IV, width: 45 }, { y0: 32.0, y1: S.top - 1.0, centres: I_IV, width: 45 }, { y0: S.top - 1.0, y1: S.top, width: 360 }])
    // the LOX tank's cylinder frosts on the pad: a frost sleeve the page fades out after liftoff
    const frost = add(g, 'LOX frost', new T.CylinderGeometry(R + 0.008, R + 0.008, S.lox.cyl[1] - S.lox.cyl[0], 128, 1, true), M.frost, [0, (S.lox.cyl[0] + S.lox.cyl[1]) / 2, 0])
    frost.userData.frost = true
    // heat shield and the thrust structure: a ring and two crossing beam pairs carrying the centre engine
    add(g, 'Base heat shield', new T.CircleGeometry(R - 0.01, 96).rotateX(Math.PI / 2), M.shield, [0, S.heat, 0])
    ring(g, 'Lower thrust ring (4 hold-down points)', R - 0.25, S.thrust[0] + 0.3, 0.19, M.alu) // inside the stringer valleys (R - 0.045)
    for (const az of [0, 90]) {
      const [x, z] = polar(R - 0.3, az)
      add(g, 'Thrust beam', new T.BoxGeometry(Math.abs(x) * 2 + 0.5, 1.2, Math.abs(z) * 2 + 0.5), M.alu, [0, S.thrust[0] + 0.9, 0]).scale.set(az ? 0.12 : 1, 1, az ? 1 : 0.12)
    }
    for (const az of DIAG) { const [x, z] = polar(S.out, az); tube(g, 'Thrust post', [x * 0.95, S.thrust[0] + 0.2, z * 0.95], [x * 0.7, S.thrust[1], z * 0.7], 0.22, M.alu, 12) }
    // RP-1 tank (aft dome down into the thrust structure), LOX tank above the intertank
    const rp = [...domePts(R - 0.04, S.rp1.cyl[0], S.rp1.apex).reverse(), ...domePts(R - 0.04, S.rp1.cyl[1], S.rp1.fwd)]
    add(g, 'RP-1 tank wall', lathe(rp), M.wallIn)
    liquid(g, 'rp1', rp, M.rp1)
    const lx = [...domePts(R - 0.04, S.lox.cyl[0], S.lox.apex).reverse(), ...domePts(R - 0.04, S.lox.cyl[1], S.lox.fwd)]
    add(g, 'S-IC LOX tank wall', lathe(lx), M.wallIn)
    liquid(g, 'sicLox', lx, M.lox)
    // anti-slosh ring baffles in the LOX tank
    for (const y of range(S.lox.cyl[0] + 1.2, S.lox.cyl[1] - 1.0, 6)) ring(g, 'LOX ring baffle', R - 0.105, y, 0.06, M.alu)
    // five LOX tunnels from the LOX aft dome down through the kerosene to the engines
    for (const [x, z] of [[0, 0], ...DIAG.map((a) => polar(3.0, a))]) {
      tube(g, 'LOX tunnel (Ø 0.66 m) through the RP-1 tank', [x, S.lox.apex + 0.6 + 0.08 * Math.hypot(x, z), z], [x, S.rp1.apex + 0.2, z], 0.33, M.alu, 16)
      const [ex, ez] = Math.hypot(x, z) > 0.1 ? [x * S.out / 3.0, z * S.out / 3.0] : [0, 0]
      tube(g, 'LOX suction duct', [x, S.rp1.apex + 0.3, z], [ex * 0.9, S.gimbal + 0.4, ez * 0.9], 0.25, M.alu, 12)
    }
    // four helium bottles on the LOX baffles (pressurise the RP-1 tank)
    for (const az of [0, 90, 180, 270]) { const [x, z] = polar(3.6, az); add(g, 'Helium bottle', new T.CapsuleGeometry(0.42, 1.4, 6, 16), M.steel, [x, 33.0, z]); for (const dy of [-0.5, 0.5]) { const [x0, z0] = polar(3.6 + 0.4, az), [x1, z1] = polar(R - 0.045, az); tube(g, 'Helium bottle mount', [x0, 33.0 + dy, z0], [x1, 33.0 + dy, z1], 0.05, M.alu, 8) } }
    // engine fairings: a pod over each outboard engine, pointed into the skin at the top, flared at the bottom
    for (const az of DIAG) {
      const [x, z] = polar(S.out + 0.35, az)
      // the shroud: a short flared skirt round the engine, then a long cone up into the skin; riveted on 40 hat
      // stringers; a stiffening lip at the bottom edge
      const prof = [[1.97, S.fairing[0]], [1.98, S.fairing[0] + 0.12], [1.97, S.fairing[0] + 0.5], [1.92, 5.4], [1.82, 6.3], [1.64, 7.4], [1.4, 8.5], [1.12, 9.5], [0.84, 10.4], [0.55, 11.25], [0.22, S.fairing[1]]]
      add(g, 'Engine fairing (stringer-stiffened shroud)', pressStringers(lathe(prof, 320), 40, 0.028), M.whiteSkirt, [x, 0, z])
      ring(g, 'Engine fairing lip', 1.97, S.fairing[0] + 0.03, 0.035, M.whiteSkirt).position.set(x, S.fairing[0] + 0.03, z)
      // fin: wedge section (sharp leading edge, thick blunt base), swept leading edge, trailing edge flat at the bottom;
      // its root buried in the fairing's outer side
      const fr = Math.hypot(x, z) + 1.4
      const fin = add(g, 'Fin (≈7 m², wedge section)', finGeo({ span: S.fin.rTip - fr, root: [S.fin.root[1], S.fin.root[0]], tip: [S.fin.tip[1], S.fin.tip[0]], t0: 0.42, t1: 0.13, peak: 1, blunt: 1, ns: 10, nc: 20, le: 0.012 }).translate(fr, 0, 0), M.whiteSkirt)
      fin.rotation.y = -az * D2R
      // two retrorockets in the fairing's nose, firing forward through it (8 in all)
      for (const s of [-1, 1]) {
        const a = az + s * 12
        const [rx, rz] = polar(S.out + 0.75, a)
        const rr = add(g, 'S-IC retrorocket (337 kN, 0.54 s)', new T.CylinderGeometry(0.19, 0.19, 2.2, 16), M.solid, [rx, 9.9, rz])
        rr.userData.solid = 'sicRetro'
        rr.userData.dir = [Math.cos(a * D2R) * Math.sin(7.5 * D2R), Math.cos(7.5 * D2R), Math.sin(a * D2R) * Math.sin(7.5 * D2R)]
        rr.visible = false // inside the fairing; the page shows them in the section
      }
    }
    anchor('sic', g, R * 0.7, 30, R * 0.72)
    anchor('sicLox', g, 0, 32, 0)
    anchor('rp1', g, 0, 15, 0)
    anchor('tunnel', g, 3.0 * Math.cos(-45 * D2R), 16, 3.0 * Math.sin(-45 * D2R))
    anchor('fin', g, 8.6 * Math.cos(45 * D2R), 5.2, -8.6 * Math.sin(45 * D2R))
    anchor('thrust', g, 3.2, 8.0, 1.0)
  }
  // F-1 ×5: chamber and tube-wall bell to the manifold torus at area ratio 10, the extension to 16, turbopump beside
  const engines = { f1: [], j2: [], j24: null }
  const f1 = (x, z, centre) => {
    const e = new T.Group(); e.name = 'F-1'; e.position.set(x, S.gimbal, z); G.sic.add(e)
    const F = SV.f1, o = -S.gimbal // local y = world y - gimbal
    const bell = range(0, 1, 22).map((u) => [F.rThroat + (F.exit - F.rThroat) * (1 - (1 - u) ** 1.75), F.throat + (0 - F.throat) * u])
    const j = bell.findIndex(([r]) => r >= F.rJoint)
    const top = [[0.38, F.top - 0.05], [F.rCh, F.chamber], [F.rCh * 0.98, F.chamber - 0.35], [F.rThroat * 1.08, F.throat + 0.15]]
    add(e, 'F-1 chamber and tube-wall bell (ε 10)', latheDown([...top, ...bell.slice(0, j + 1)], 64), M.f1, [0, o, 0])
    add(e, 'F-1 nozzle extension (ε 10 → 16)', latheDown(bell.slice(j), 64), M.f1ext, [0, o, 0])
    add(e, 'F-1 bell inside', latheDown([[F.rCh - 0.04, F.chamber - 0.1], ...bell.map(([r, y]) => [Math.max(0.02, r - 0.04), y])], 64), M.f1in, [0, o, 0])
    ring(e, 'Turbine exhaust manifold', F.rJoint + 0.12, o + F.joint, 0.16, M.f1)
    ring(e, 'Nozzle exit stiffener', F.exit + 0.02, o + 0.02, 0.05, M.f1ext)
    // turbopump (55,000 hp) and gas generator on the side, the exhaust duct down to the manifold
    const side = centre ? [1, 0] : [-x / Math.hypot(x, z), -z / Math.hypot(x, z)]
    const sx = -side[1], sz = side[0] // tangential: the pumps sit beside the chamber, not toward the centre
    add(e, 'F-1 turbopump', new T.CylinderGeometry(0.42, 0.42, 1.5, 24), M.steel, [sx * 1.0, o + 4.35, sz * 1.0])
    add(e, 'Gas generator', new T.CylinderGeometry(0.16, 0.16, 0.6, 16), M.dark, [sx * 1.0 + sz * 0.5, o + 3.6, sz * 1.0 - sx * 0.5])
    tube(e, 'Turbine exhaust duct', [sx * 1.0, o + 3.6, sz * 1.0], [sx * (F.rJoint + 0.1), o + F.joint + 0.15, sz * (F.rJoint + 0.1)], 0.2, M.f1, 14)
    add(e, 'LOX dome', new T.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.steel, [0, o + F.top - 0.08, 0])
    // two hydraulic actuators on the outboard engines (±5° square pattern)
    if (!centre) for (const s of [-1, 1]) tube(e, 'Gimbal actuator', [sx * s * 0.6, o + F.top + 0.2, sz * s * 0.6], [sx * s * 0.55, o + 3.9, sz * s * 0.55], 0.07, M.steel)
    e.userData.centre = centre
    engines.f1.push(e)
    return e
  }
  f1(0, 0, true)
  for (const az of DIAG) { const [x, z] = polar(S.out, az); f1(x, z, false) }
  anchor('f1', G.sic, S.out * Math.cos(-45 * D2R) + 1.9, 2.4, S.out * Math.sin(-45 * D2R) + 0.6)
  anchor('f1c', G.sic, 0.6, 3.4, 0.4)

  // ===================================================================== S-IC/S-II interstage (the "ring")
  const solids = { sicRetro: [], siiUllage: [], siiRetro: [], sivbUllage: [] }
  G.sic.traverse((o) => { if (o.userData.solid === 'sicRetro') solids.sicRetro.push(o) })
  {
    const g = G.ring
    const [y0, y1] = SV.ring
    // skin on external hat stringers
    skin(g, [{ name: 'S-IC/S-II interstage (stringers)', y0, y1, r0: R, r1: R, n: 180, depth: 0.04 }], [])
    ring(g, 'Separation plane (aft)', R + 0.02, y0 + 0.05, 0.05, M.dark)
    ring(g, 'Separation plane (forward)', R + 0.02, y1 - 0.05, 0.05, M.dark)
    // four S-II ullage motors on the outside, nozzles 10° out just above the first plane
    for (const az of [0, 90, 180, 270]) {
      const [x, z] = polar(R + 0.2, az)
      const u = new T.Group(); u.name = 'S-II ullage motor (101 kN, 3.7 s)'; u.position.set(x, 42.95, z); g.add(u)
      add(u, 'Ullage motor case', new T.CylinderGeometry(0.16, 0.16, 2.26, 16), M.solid, [0, 1.13, 0])
      add(u, 'Ullage motor fairing', new T.CylinderGeometry(0.24, 0.24, 2.6, 16, 1, false, 0, Math.PI), M.white, [0, 1.2, 0]).rotation.y = -az * D2R - Math.PI / 2
      add(u, 'Ullage nozzle', new T.CylinderGeometry(0.1, 0.17, 0.35, 16), M.dark, [0, -0.1, 0])
      u.rotation.set(Math.sin(az * D2R) * 10 * D2R, 0, -Math.cos(az * D2R) * 10 * D2R)
      u.userData.dir = [Math.cos(az * D2R) * Math.sin(10 * D2R), -Math.cos(10 * D2R), Math.sin(az * D2R) * Math.sin(10 * D2R)]
      solids.siiUllage.push(u)
    }
    anchor('ring', g, R * 0.72, 45.0, R * 0.7)
    anchor('ullage', g, R + 0.4, 44.0, 0)
  }

  // ===================================================================== S-II
  const S2 = SV.sii
  {
    const g = G.sii
    // aft skirt and forward skirt on hat stringers; between them the LH2 tank wall (insulated, smooth)
    skin(g, [
      { name: 'S-II aft skirt (stringers)', y0: S2.base, y1: S2.lox.c, r0: R, r1: R, n: 180, depth: 0.024 },
      { name: 'S-II LH2 tank wall (outside, insulated)', y0: S2.lox.c, y1: S2.lh2.cyl[1], r0: R, r1: R, seg: 192 },
      { name: 'S-II forward skirt (stringers)', y0: S2.lh2.cyl[1], y1: S2.top, r0: R, r1: R, n: 180, depth: 0.024 },
    ], [])
    // the LOX ellipsoid: lower half the aft bulkhead, upper half the common bulkhead
    const L = S2.lox
    const ell = (y0, y1, n = 20) => range(0, 1, n).map((u) => { const a = -Math.PI / 2 + u * Math.PI; return [Math.cos(a) * L.a, L.c + Math.sin(a) * L.b] }).filter(([, y]) => y >= y0 - 1e-6 && y <= y1 + 1e-6)
    const loxP = ell(L.c - L.b, L.c + L.b, 24)
    add(g, 'S-II LOX tank aft bulkhead', lathe(loxP.filter(([, y]) => y <= L.c + 1e-6)), M.wallIn)
    add(g, 'Common bulkhead (honeycomb, Δ70 °C)', lathe(loxP.filter(([, y]) => y >= L.c - 1e-6)), M.bulk)
    liquid(g, 'siiLox', loxP, M.lox)
    // LH2 tank: from the common bulkhead's crown, out along it to the wall, up the six rings to the forward dome
    const lh2 = [...loxP.filter(([, y]) => y >= L.c - 1e-6).reverse(), ...domePts(L.a, S2.lh2.cyl[1], S2.lh2.fwd)]
    add(g, 'S-II LH2 tank wall', lathe([[L.a, S2.lh2.cyl[0]], ...domePts(L.a, S2.lh2.cyl[1], S2.lh2.fwd)]), M.wallIn)
    liquid(g, 'siiLh2', lh2, M.lh2)
    for (let i = 1; i < 6; i++) ring(g, 'LH2 tank cylinder joint', R - 0.04, S2.lh2.cyl[0] + i * 2.4 + 0.3, 0.04, M.alu)
    // thrust cone from the aft skirt to the engine beam, J-2 gimbal plane at 47.38
    const gim = S2.j2exit + SV.j2.len
    add(g, 'S-II thrust structure (cone)', lathe([[R - 0.005, S2.base + 0.2], [3.5, gim + 0.35]], 64), M.alu)
    add(g, 'Engine beam', new T.CylinderGeometry(3.4, 3.4, 0.25, 64), M.alu, [0, gim + 0.15, 0])
    add(g, 'S-II heat shield', new T.CircleGeometry(R - 0.02, 96).rotateX(Math.PI / 2), M.shield, [0, S2.base + 0.05, 0])
    // systems tunnel down the outside
    add(g, 'Systems tunnel', new T.CylinderGeometry(0.28, 0.28, S2.top - S2.base - 0.6, 16, 1, false, 0, Math.PI), M.white, [R * Math.cos(160 * D2R), (S2.top + S2.base) / 2, R * Math.sin(160 * D2R)]).rotation.y = -160 * D2R + Math.PI / 2
    // the conical S-II/S-IVB interstage with the four retrorockets (stays with the S-II)
    const [i0, i1] = SV.ist2
    // on hat stringers; black quadrants on positions I and III [UNCERTAIN clocking]
    skin(g, [{ name: 'S-II/S-IVB interstage (stringers)', y0: i0, y1: i1, r0: R, r1: SV.r3, n: 144, depth: 0.035 }], [{ y0: i0, y1: i1, centres: [90, 270], width: 90 }])
    for (const az of DIAG) {
      const yc = (66.91 + 69.81) / 2, rr = ist2R(yc) + 0.08
      const [x, z] = polar(rr, az)
      const m = add(g, 'S-II retrorocket (155 kN, 1.52 s)', new T.CylinderGeometry(0.115, 0.115, 2.66, 16), M.solid, [x, yc, z])
      m.rotation.set(-Math.sin(az * D2R) * 17 * D2R, 0, Math.cos(az * D2R) * 17 * D2R) // along the cone, nozzle up and out
      add(g, 'Retro fairing', new T.CylinderGeometry(0.2, 0.26, 2.7, 16, 1, false, 0, Math.PI), M.white, [x, yc, z]).rotation.set(m.rotation.x, -az * D2R - Math.PI / 2, m.rotation.z)
      m.userData.dir = [Math.cos(az * D2R) * Math.sin(9.5 * D2R), Math.cos(9.5 * D2R), Math.sin(az * D2R) * Math.sin(9.5 * D2R)]
      m.userData.top = [x * 0.97, 69.81, z * 0.97]
      solids.siiRetro.push(m)
    }
    anchor('sii', g, R * 0.72, 60, R * 0.7)
    anchor('siiLox', g, 0, 50.0, 0)
    anchor('siiLh2', g, 0, 59, 0)
    anchor('bulk', g, 2.6, 53.0, 0)
    anchor('ist2', g, 3.0, 70.0, 3.0)
  }
  const j2 = (g, x, z, gim, glow, name) => {
    const e = new T.Group(); e.name = name; e.position.set(x, gim, z); g.add(e)
    const J = SV.j2, ye = -J.len, yt = -0.85
    const bell = range(0, 1, 20).map((u) => [J.rThroat + (J.rExit - J.rThroat) * (1 - (1 - u) ** 1.8), yt + (ye - yt) * u])
    add(e, 'J-2 chamber and tube-wall bell (ε 27.5)', latheDown([[0.22, 0], [J.rCh, -0.35], [J.rCh * 0.9, -0.6], ...bell], 48), M.j2)
    add(e, 'J-2 bell inside', latheDown([[J.rCh - 0.03, -0.4], ...bell.map(([r, y]) => [Math.max(0.02, r - 0.025), y])], 48), glow)
    { const yh = ye + 0.75; let rh = J.rExit; for (let i = 1; i < bell.length; i++) { const [r0, y0] = bell[i - 1], [r1, y1] = bell[i]; if ((yh - y0) * (yh - y1) <= 0 && y1 !== y0) rh = r0 + (r1 - r0) * (yh - y0) / (y1 - y0) }
      ring(e, 'Hatband', rh + 0.02, yh, 0.03, M.j2) }
    ring(e, 'Exit ring', J.rExit, ye + 0.01, 0.03, M.steel)
    // the two turbopumps (LOX and LH2) on either side of the chamber
    add(e, 'J-2 LH2 turbopump', new T.CylinderGeometry(0.2, 0.2, 0.7, 16), M.steel, [0.44, -0.45, 0])
    add(e, 'J-2 LOX turbopump', new T.CylinderGeometry(0.17, 0.17, 0.5, 16), M.steel, [-0.41, -0.4, 0.1])
    add(e, 'Gimbal and injector', new T.CylinderGeometry(0.25, 0.3, 0.25, 24), M.dark, [0, 0.05, 0])
    return e
  }
  {
    const gim = S2.j2exit + SV.j2.len
    engines.j2.push(j2(G.sii, 0, 0, gim, M.j2in, 'J-2 (centre)'))
    for (const az of DIAG) { const [x, z] = polar(S2.j2r, az); engines.j2.push(j2(G.sii, x, z, gim, M.j2in, 'J-2 (outboard)')) }
    anchor('j2', G.sii, S2.j2r * Math.cos(-45 * D2R) + 1.0, 45.5, S2.j2r * Math.sin(-45 * D2R) + 0.4)
  }

  // ===================================================================== S-IVB + IU
  const S4 = SV.sivb, R3 = SV.r3
  {
    const g = G.sivb
    // aft skirt (grey, hat stringers), the tank wall (welded), the forward skirt (hat stringers), the IU (honeycomb
    // ring, smooth); the black band under the SLA (forward skirt top + IU)
    skin(g, [
      { name: 'S-IVB aft skirt (grey, stringers)', y0: S4.aft[0], y1: S4.aft[1], r0: R3, r1: R3, n: 108, depth: 0.03, mat: M.greySkirt },
      { name: 'S-IVB tank wall (outside)', y0: S4.aft[1], y1: S4.fwd[0], r0: R3, r1: R3, seg: 160 },
      { name: 'S-IVB forward skirt (stringers)', y0: S4.fwd[0], y1: S4.fwd[1], r0: R3, r1: R3, n: 108, depth: 0.03 },
      { name: 'Instrument Unit (IU)', y0: SV.iu[0], y1: SV.iu[1], r0: R3, r1: R3, seg: 160 },
    ], [{ y0: 83.3, y1: SV.iu[1], width: 360 }])
    const ri = R3 - 0.1
    // LOX: the lens between the aft dome and the common bulkhead
    const aft = domePts(ri, S4.tank[0], S4.aftApex).reverse()
    const bulkP = domePts(ri, S4.bulk.at, S4.bulk.apex)
    add(g, 'S-IVB aft dome', lathe(aft), M.wallIn)
    add(g, 'S-IVB common bulkhead', lathe(bulkP), M.bulk)
    liquid(g, 'sivbLox', [...aft, [ri, S4.bulk.at], ...bulkP.slice().reverse().slice(1)], M.lox)
    const fwdP = domePts(ri, S4.tank[1], S4.fwdApex)
    add(g, 'S-IVB tank wall', lathe([[ri, S4.tank[0]], ...fwdP]), M.wallIn)
    liquid(g, 'sivbLh2', [...bulkP.slice().reverse(), ...fwdP], M.lh2)
    // conical thrust structure on the aft dome
    { const yt = S4.aftApex + 0.5; let rt = 2.2; for (let i = 1; i < aft.length; i++) { const [r0, y0] = aft[i - 1], [r1, y1] = aft[i]; if ((yt - y0) * (yt - y1) <= 0 && y1 !== y0) rt = r0 + (r1 - r0) * (yt - y0) / (y1 - y0) }
      add(g, 'S-IVB thrust structure', lathe([[rt - 0.005, yt], [0.7, S4.j2gimbal + 0.05]], 48), M.alu) }
    engines.j24 = j2(g, 0, 0, S4.j2gimbal, M.j24in, 'J-2 (S-IVB)')
    // two APS modules (between the fins' azimuths, pitch plane) and two ullage motors on the aft skirt
    for (const az of [0, 180]) {
      const [x, z] = polar(R3 + 0.35, az)
      const aps = add(g, 'APS module (attitude control)', new T.CylinderGeometry(0.62, 0.7, 1.6, 24, 1, false, -Math.PI / 2, Math.PI), M.white, [x - Math.cos(az * D2R) * 0.35, 73.5, z])
      aps.rotation.y = Math.PI / 2 - az * D2R
      add(g, 'APS nozzles', new T.BoxGeometry(0.3, 0.3, 0.3), M.dark, [x + Math.cos(az * D2R) * 0.25, 73.0, z])
    }
    for (const az of [90, 270]) {
      const [x, z] = polar(R3 + 0.2, az)
      const u = new T.Group(); u.name = 'S-IVB ullage motor (15.1 kN, 3.87 s)'; u.position.set(x, 72.9, z); g.add(u)
      add(u, 'Ullage case', new T.CylinderGeometry(0.14, 0.14, 1.4, 16), M.solid, [0, 0.7, 0])
      add(u, 'Ullage fairing', new T.ConeGeometry(0.2, 0.6, 16), M.white, [0, 1.65, 0])
      add(u, 'Ullage nozzle', new T.CylinderGeometry(0.06, 0.1, 0.2, 12), M.dark, [0, -0.08, 0])
      u.userData.dir = [0, -1, 0]
      solids.sivbUllage.push(u)
    }
    // Instrument Unit: a 0.92 m ring, equipment on its inside wall
    ring(g, 'IU/S-IVB joint', R3 + 0.01, SV.iu[0], 0.03, M.dark)
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * 360 + 5
      const [x, z] = polar(R3 - 0.258, a)
      const b = add(g, 'IU equipment (computer, ST-124 platform, telemetry)', new T.BoxGeometry(0.5, 0.6, 0.45), i % 3 ? M.dark : M.gold, [x, 85.22, z])
      b.rotation.y = -a * D2R
    }
    anchor('sivb', g, R3 * 0.72, 79, R3 * 0.7)
    anchor('sivbLox', g, 0, 74.3, 0)
    anchor('sivbLh2', g, 0, 79.5, 0)
    anchor('j24', g, 1.1, 70.0, 0.4)
    anchor('iu', g, R3 * 0.7, 85.24, R3 * 0.72)
    anchor('aps', g, R3 + 0.6, 73.5, 0)
  }

  // ===================================================================== SLA: four fixed lower panels, four hinged upper panels
  const panels = []
  {
    const g = G.sla
    const A = SV.sla
    // the lower panels stay with the S-IVB
    add(G.sivb, 'SLA lower panels (fixed)', lathe([[slaR(A.base), A.base], [slaR(A.hinge), A.hinge]], 96), M.sla)
    ring(G.sivb, 'SLA panel joint', slaR(A.hinge) + 0.01, A.hinge, 0.03, M.dark)
    for (let q = 0; q < 4; q++) {
      // each upper panel is a 90° sector of the cone, hinged at its bottom edge on the outside
      const az = q * 90 // panel centre azimuth; the joints between panels then sit on the diagonals with the fins
      const hinge = new T.Group(); hinge.name = 'SLA upper panel hinge'
      const [hx, hz] = polar(slaR(A.hinge), az)
      hinge.position.set(hx, A.hinge, hz)
      g.add(hinge)
      const body = new T.Group(); body.position.set(-hx, -A.hinge, -hz); hinge.add(body)
      // LatheGeometry measures phi from +z toward +x; our az is from +x toward +z
      const phi0 = Math.PI / 2 - (az + 45) * D2R
      const m = add(body, 'SLA upper panel (aluminium honeycomb, cork)', lathe([[slaR(A.hinge), A.hinge], [A.rTop, A.top]], 32, phi0, Math.PI / 2 - 0.004), M.sla)
      m.userData.panel = q
      hinge.userData.az = az
      markPivot(hinge, `SLA_panel_${az}`)
      panels.push(hinge)
    }
    anchor('sla', g, slaR(90) * 0.72, 90, slaR(90) * 0.7)
  }

  // ===================================================================== LM inside, gear folded
  const lm = buildLM(opts.lmMat ? { mat: opts.lmMat } : {})
  {
    lm.root.position.y = SV.lmBase
    G.lm.add(lm.root)
    // fold the gear: each leg swings up about the outrigger apex (the primary strut's top), struts stroked short [E]
    const B = LM.beam
    for (const [i, g] of lm.legs.entries()) {
      const [ux, uz] = [[0, 1], [0, -1], [1, 0], [-1, 0]][i]
      const pivot = new T.Group()
      const hy = LM.IF - 0.25, hr = B + 0.32
      pivot.position.set(ux * hr, hy, uz * hr)
      g.parent.add(pivot)
      g.position.set(-ux * hr, -hy, -uz * hr)
      pivot.add(g)
      // rotate about the lateral axis so the pad swings up beside the ascent stage
      const ax = new T.Vector3(-uz, 0, ux).normalize()
      pivot.quaternion.setFromAxisAngle(ax, -146 * D2R)
      pivot.scale.setScalar(0.78)
    }
    for (const p of lm.probes) p.visible = false // the probes go on after extraction; stowed here
    anchor('lm', G.lm, 1.6, SV.lmBase + 4.4, 1.4)
  }

  // ===================================================================== CSM
  {
    const g = G.csm
    const A = SV.sm
    add(g, 'SM skin', new T.CylinderGeometry(A.r, A.r, A.top - A.base, 96, 1, true), M.smSkin, [0, (A.top + A.base) / 2, 0])
    add(g, 'SM aft bulkhead', new T.CircleGeometry(A.r, 64).rotateX(Math.PI / 2), M.smSkin, [0, A.base + 0.02, 0])
    // radiator panels (two arcs of six) and the four RCS quads
    for (const a0 of [10, 190]) add(g, 'SM radiator', new T.CylinderGeometry(A.r + 0.01, A.r + 0.01, 2.2, 24, 1, true, (90 - a0 - 120) * D2R, 120 * D2R), M.radiator, [0, A.top - 1.5, 0])
    for (const az of DIAG) {
      const [x, z] = polar(A.r + 0.18, az)
      const q = new T.Group(); q.name = 'SM RCS quad (4 × R-4D, 445 N)'; q.position.set(x, A.top - 1.2, z); q.rotation.y = -az * D2R; g.add(q)
      add(q, 'RCS housing', new T.BoxGeometry(0.3, 0.55, 0.55), M.rcs)
      for (const [dx, dy, dz] of [[0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const n = add(q, 'R-4D', new T.CylinderGeometry(0.03, 0.07, 0.2, 10), M.dark, [0.05, dy * 0.37, dz * 0.37])
        n.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(dx, dy, dz))
      }
    }
    // inside: the central cylinder with the two helium spheres, four SPS tanks around it, fuel cells
    add(g, 'SM centre section', new T.CylinderGeometry(0.56, 0.56, A.top - A.base - 0.1, 32, 1, true), M.alu, [0, (A.top + A.base) / 2, 0])
    for (const y of [A.base + 1.0, A.top - 1.0]) { add(g, 'Helium sphere', new T.SphereGeometry(0.46, 24, 12), M.steel, [0, y, 0]); ring(g, 'Helium sphere mount ring', 0.51, y, 0.05, M.alu) }
    for (const [az, n] of [[30, 'SPS oxidizer tank'], [110, 'SPS fuel tank'], [210, 'SPS oxidizer tank'], [290, 'SPS fuel tank']]) {
      const [x, z] = polar(1.3, az)
      add(g, n, new T.CapsuleGeometry(0.5, A.top - A.base - 1.0, 6, 20), az % 180 === 30 ? M.alu : M.steel, [x, (A.top + A.base) / 2, z])
    }
    for (let i = 0; i < 3; i++) { const [x, z] = polar(1.45, 160 + i * 14); add(g, 'Fuel cell', new T.CylinderGeometry(0.22, 0.22, 1.1, 16), M.gold, [x, A.top - 0.8, z]) }
    // SPS: the engine on the centre section, the 2.97 m bell down into the SLA, over the LM's docking tunnel
    {
      const e = new T.Group(); e.name = 'SPS (91.2 kN)'; g.add(e)
      const prof = range(0, 1, 16).map((u) => [0.16 + (1.2 - 0.16) * (1 - (1 - u) ** 1.7), A.base - 0.15 - (A.base - 0.15 - A.spsExit) * u])
      add(e, 'SPS bell (columbium extension)', latheDown([[0.3, A.base + 0.3], [0.26, A.base], ...prof], 48), M.sps)
      ring(e, 'SPS exit', 1.2, A.spsExit, 0.02, M.steel)
    }
    // the CM: the blunt heat shield into the SM fairing, the 33° cone, the docking tunnel with the probe
    const C = SV.cm
    add(g, 'SM/CM fairing', lathe([[A.r, A.top - 0.05], [A.r - 0.02, C.base + 0.12]], 64), M.smSkin)
    add(g, 'CM heat shield', lathe([[0.01, C.base - 0.2], [1.2, C.base - 0.12], [A.r - 0.05, C.base]], 64), M.dark)
    const cone = [[A.r - 0.05, C.base], [A.r * 0.98, C.base + 0.1], [0.58, C.apex - 0.38], [0.48, C.apex - 0.3], [0.42, C.apex]]
    add(g, 'CM (Columbia), three crew', lathe(cone, 64), M.cm)
    add(g, 'Docking probe', new T.CylinderGeometry(0.05, 0.08, 0.7, 12), M.steel, [0, C.apex + 0.3, 0])
    add(g, 'Probe head', new T.SphereGeometry(0.07, 12, 8), M.steel, [0, C.apex + 0.66, 0])
    // inside: the three couches (seen in the section)
    for (const s of [-0.62, 0, 0.62]) { add(g, 'Crew couch', new T.BoxGeometry(0.55, 0.12, 1.7), M.gold, [s, C.base + 0.75, 0.15]).rotation.x = -0.35; tube(g, 'Couch strut', [s, C.base + 0.72, 0.15], [s, C.base - 0.22, 0.15], 0.035, M.alu, 8) }
    anchor('csm', g, A.r * 0.72, 96.5, A.r * 0.72)
    anchor('cm', g, 0.9, 99.9, 0.9)
    anchor('sps', g, 0.9, 92.4, 0.3)
  }

  // ===================================================================== LES with the boost protective cover
  {
    const g = G.les
    const C = SV.cm, L = SV.les
    // BPC: a cover slightly bigger than the CM, with the tower's legs on it
    add(g, 'Boost protective cover (BPC)', lathe([[SV.sm.r + 0.05, C.base + 0.05], [SV.sm.r * 1.0, C.base + 0.18], [0.66, C.apex - 0.3], [0.52, C.apex + 0.05], [0.38, L.tower[0] + 0.05]], 64), M.bpc)
    // lattice tower: four tapering longerons with cross bracing
    const [t0, t1] = L.tower
    const w0 = 0.95, w1 = 0.42
    const corners = (y) => { const w = w0 + (w1 - w0) * (y - t0) / (t1 - t0); return [[w, w], [-w, w], [-w, -w], [w, -w]] }
    const lower = corners(L.base + 0.2), upper = corners(t1)
    for (let i = 0; i < 4; i++) tube(g, 'LES tower longeron', [lower[i][0] * 1.35, L.base + 0.15, lower[i][1] * 1.35], [upper[i][0], t1, upper[i][1]], 0.05, M.tower, 8)
    for (const [ya, yb] of [[L.base + 0.15, 101.9], [101.9, 102.75], [102.75, t1]]) {
      const ca = corners(ya), cb = corners(yb)
      const kA = ya < 101 ? 1.35 : 1
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        tube(g, 'LES tower brace', [ca[i][0] * kA, ya, ca[i][1] * kA], [cb[j][0], yb, cb[j][1]], 0.03, M.tower, 6)
        tube(g, 'LES tower ring', [cb[i][0], yb, cb[i][1]], [cb[j][0], yb, cb[j][1]], 0.03, M.tower, 6)
      }
    }
    // the motor: skirt with four nozzles canted 35°, the case, the tower-jettison and pitch motors, canards, nose
    const [m0, m1] = L.motor
    add(g, 'LES motor skirt', lathe([[0.62, m0], [0.6, m0 + 0.35], [0.36, m0 + 0.75]], 48), M.les)
    for (const az of DIAG) {
      const [x, z] = polar(0.42, az)
      const n = add(g, 'LES motor nozzle (654 kN total)', new T.CylinderGeometry(0.1, 0.2, 0.5, 16), M.dark, [x, m0 + 0.15, z])
      n.rotation.set(-Math.sin(az * D2R) * 35 * D2R, 0, Math.cos(az * D2R) * 35 * D2R)
    }
    cyl(g, 'LES motor case', 0.33, m0 + 0.7, m1, M.les, 48, false)
    add(g, 'Tower-jettison motor (140 kN)', lathe([[0.33, m1], [0.36, m1 + 0.2], [0.28, L.canard - 0.15]], 48), M.les)
    for (const az of [0, 120, 240]) { const [x, z] = polar(0.3, az); add(g, 'Jettison motor nozzle', new T.CylinderGeometry(0.06, 0.1, 0.25, 12), M.dark, [x, m1 + 0.05, z]).rotation.set(-Math.sin(az * D2R) * 30 * D2R, 0, Math.cos(az * D2R) * 30 * D2R) }
    add(g, 'Canard section', lathe([[0.28, L.canard - 0.15], [0.26, L.canard + 0.35], [0.12, L.tip - 0.18], [0.07, L.tip - 0.05], [0.001, L.tip]], 48), M.les)
    for (const az of [90, 270]) { const [x, z] = polar(0.27, az); add(g, 'Canard (folded)', new T.BoxGeometry(0.04, 0.55, 0.18), M.les, [x, L.canard + 0.2, z]).rotation.y = -az * D2R }
    anchor('les', g, 0.7, 105.8, 0.6)
    anchor('lesTower', g, 0.8, 102.0, 0.8)
    anchor('bpc', g, 1.0, 99.6, 1.2)
  }
  // separation planes (the GLB node of each separating stage gets its origin there; nothing moves here)
  markPivot(G.sic, 'stage_S-IC_top', [0, SV.sic.top, 0]); markPivot(G.ring, 'stage_interstage_S-IC_S-II', [0, SV.ring[0], 0])
  markPivot(G.sii, 'stage_S-II', [0, SV.ring[1], 0]); markPivot(G.sivb, 'stage_S-IVB', [0, SV.ist2[1], 0])
  markPivot(G.csm, 'stage_CSM', [0, SV.sm.base, 0]); markPivot(G.les, 'stage_LES', [0, SV.les.base, 0]); markPivot(G.lm, 'stage_LM', [0, SV.lmBase, 0])
  finish(root, opts.finish)
  return { root, groups: G, engines, tanks, solids, panels, anchors, lm }
}
