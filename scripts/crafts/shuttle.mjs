// Space Shuttle orbiter Atlantis (OV-104) as flown on STS-71 (June 1995, first Shuttle-Mir docking); shared by
// Antrosphere, the teardown pages and the Unreal GLB export (browser-safe: three.js only). Numbers and tags:
// scripts/crafts/SHUTTLE-FACTS.md ([S] sourced, [D] derived, [E] estimated / read off photos, [M] MODEL).
//
// ---------------------------------------------------------------- frame
// Metres, glTF Y-up. The orbiter's own station system (inches: Xo aft, Yo starboard, Zo up) maps as
//   z = (238 - Xo) * 0.0254   (+Z forward: z = 0 at the nose cap tip, Xo 238; the body flap is at z = -34.7)
//   y = (Zo - 400) * 0.0254   (+Y up out of the payload bay; y = 0 on the bay centreline, Zo 400)
//   x = -Yo * 0.0254          (+X = PORT / left wing; the RMS, the side hatch and "USA" are on +x)
// so the open bay looks at +Y, the nose at +Z (the glTF "front").
//
// ---------------------------------------------------------------- what is built
//  - fuselage: one lofted surface from analytic cross-sections (flat belly, chines, vertical mid-fuselage sides, an
//    elliptic top under the payload bay doors, the crew-cabin hump, the boxy aft fuselage) cut into TPS zones: black
//    HRSI tiles (6 in grid) below the chine line and round the windshield, white LRSI tiles / AFRSI quilts / FRSI felt
//    above, grey RCC nose cap and chin panel; six windshield panes, two overhead windows, two aft-viewing windows in the
//    aft flight-deck bulkhead, the side hatch with its window; forward RCS ports; landing-gear and ET-umbilical doors
//    closed (outlines);
//  - double-delta wings (81 deg glove, 45 deg outer panel, 3.5 deg dihedral, NACA 0010-64-like section) with 22 RCC
//    leading-edge panels per side, four elevons (pivots at the hinge lines), "USA" + flag (port) and the NASA worm +
//    "Atlantis" (starboard) as on the 1990s fleet;
//  - vertical tail (45 deg leading edge) with the split rudder / speed brake (two halves, pivots), body flap (pivot);
//  - OMS/RCS pods with aft RCS ports and the OMS engines (gimbal pivots); three SSMEs on their gimbals (pivots), the
//    base heat shield and engine boots;
//  - payload bay: liner, floor, bulkheads with the aft-viewing windows; two payload bay doors (pivots at the hinge
//    line, 0..175.5 deg) with four radiator panels each (the two forward ones deploy 35.5 deg, pivots);
//  - Orbiter Docking System in the forward bay: external airlock, truss / docking base, APAS-89 (apas89() below,
//    capture ring pivot), lights, camera; opts.spacelab: the Spacelab long module in the aft bay with its transfer
//    tunnel (STS-71 configuration); opts.rms: the stowed Remote Manipulator System on the port sill (STS-71 flew
//    without it, so default off).
//
// buildShuttle(opts) -> { root, groups, pivots, anchors, mat, setDoors, setRadiators, setElevons, setRudder,
//   setSpeedbrake, setBodyFlap, setApasRing, dims }
// opts: doors (0..1 of 175.5 deg, default 1 = open), radiators (0..1 of 35.5 deg, default 1 when doors open),
//   ods (true), spacelab (true), rms (false), elevons (deg, + = trailing edge down), rudder (deg), speedbrake (0..1),
//   bodyFlap (deg, + = down), apasRing (0 retracted .. 1 extended), finish (passed to finish()).
//
// apas89(opts) -> { group, ring, setRing, dims }: mir.mjs's APAS-89 with the orbiter's materials (same geometry as
//   Mir's Docking Module unit): face at the origin, axis +Y toward the partner, body toward -Y. To mate, put one unit at
//   the other's face rotated 180 deg about X (or Z).
import * as T from 'three'
import { finish, markCutaway, markPivot, pivot, metresTex, blanketTex, paintPanelTex } from './finish.mjs'
import { apas89 as mirApas89 } from './mir.mjs'
import { tilePair, tileTextures, OWN_RELIEF, applyOwnRelief, drawText, drawFlag } from './mercury.mjs'

const PI = Math.PI
const IN = 0.0254
const D2R = PI / 180
const hasDOM = () => typeof document !== 'undefined'
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const PZ = (xo) => (238 - xo) * IN
const PY = (zo) => (zo - 400) * IN
const V3 = (...a) => new T.Vector3(...a)
const Yv = V3(0, 1, 0)

// ------------------------------------------------------------------------------------------------ dimensions (inches)
export const SH = {
  length: 37.24, span: 23.79, // [S] 122.17 ft, 78.06 ft
  nose: 238, bayFwd: 582, bayAft: 1307, base: 1528, // [S] Xo stations of the mid-fuselage bulkheads; [E] base
  sill: 415, bayFloor: 322, doorTop: 507, halfW: 102, // [E] (bay envelope 15 ft dia at Zo 400 [S])
  wing: { yRoot: 95, yBreak: 175, yTip: 468.34, le45: 836.06, glove: 81, sweep: 45, te0: 1525.3, teK: 0.1773, cr: 689.24, ct: 137.85, tc: 0.10, dihedral: 3.5, elevonChord: 53, elevon: [104, 286, 460] },
  tail: { rootLE: 1279.8, rootZ: 482, height: 315.72, cr: 268.5, ct: 108.5, tc: 0.09, hinge: 0.6, rud: [44, 300] },
  bodyFlap: { hinge: 1528, z: [287, 302], chord: 84, half: 126 },
  ssme: [{ id: 1, at: [1445, 0, 443], pitch: 16, yaw: 0 }, { id: 2, at: [1468, -53, 342], pitch: 10, yaw: -3.5 }, { id: 3, at: [1468, 53, 342], pitch: 10, yaw: 3.5 }],
  ssmeLen: 4.24, ssmeExitR: 1.15, // [S] 168 in long (gimbal to exit), exit 90.7 in
  oms: { x: [1307, 1518], y: 82, z: 525, ra: 46, rb: 56, gimbal: 1518, exitR: 0.57, len: 1.95 },
  doorOpen: 175.5, radOpen: 35.5,
  ods: { xo: 640, rAirlock: 0.8, zo0: 322, zo1: 405, base: [405, 430], face: 448 },
  spacelab: { xo: [1012, 1286], cyl: [1037, 1261], R: 2.0, zo: 403 },
}

// monotone cubic interpolation through [x, y] keys (Fritsch-Carlson), constant outside
function mono(keys) {
  const n = keys.length, xs = keys.map((k) => k[0]), ys = keys.map((k) => k[1])
  const d = [], m = new Array(n)
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]))
  m[0] = d[0]; m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i] }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    let i = 0
    while (x > xs[i + 1]) i++
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
  }
}

// ------------------------------------------------------------------------------------------------ fuselage sections
// [Xo, zb belly, zc chine, wc half-width, hs vertical side, zt crown, nL lower superellipse, nU upper superellipse]
// read off the NSTS 1988 / Operator's Handbook three-view and photos [E]; mid-fuselage width 17 ft [S]
const SECTIONS = [
  [238, 336, 336, 0, 0, 336, 2.0, 2.0],
  [239, 327, 334, 9, 0, 346, 2.0, 2.0],
  [242, 318, 330, 19, 0, 356, 2.1, 2.0],
  [248, 309, 325, 30, 0, 367, 2.3, 2.0],
  [258, 301, 320, 42, 0, 378, 2.6, 2.0],
  [275, 295, 315, 55, 0, 392, 3.0, 2.05],
  [300, 291, 311, 67, 0, 407, 3.4, 2.1],
  [340, 288, 307, 80, 0, 428, 4.0, 2.2],
  [380, 287, 305, 89, 2, 446, 4.5, 2.3],
  [405, 287, 305, 93, 8, 461, 4.8, 2.35],
  [425, 287, 305, 96, 16, 488, 5, 2.3],
  [448, 287, 305, 99, 30, 514, 5, 2.2],
  [475, 287, 305, 101, 48, 526, 5, 2.15],
  [505, 287, 305, 102, 68, 528, 5, 2.1],
  [545, 287, 305, 102, 92, 520, 5, 2.0],
  [582, 287, 305, 102, 110, 507, 5, 2.0],
  [1307, 287, 305, 102, 110, 507, 5, 2.0],
  [1322, 287, 305, 104, 112, 513, 5, 2.4],
  [1360, 287, 305, 108, 117, 520, 5, 3.0],
  [1450, 288, 306, 112, 120, 524, 5, 3.4],
  [1528, 293, 309, 114, 118, 524, 5, 3.4],
]
const SECF = [1, 2, 3, 4, 5, 6, 7].map((k) => mono(SECTIONS.map((r) => [r[0], r[k]])))
const secCache = new Map()
function sec(xo) {
  xo = clamp(xo, 238, 1528)
  const key = Math.round(xo * 1000)
  let s = secCache.get(key)
  if (!s) {
    const [zb, zc, wc, hs, zt, nL, nU] = SECF.map((f) => f(xo))
    s = { zb, zc, wc, hs, zt, nL, nU, zs: zc + hs }
    if (secCache.size > 200000) secCache.clear()
    secCache.set(key, s)
  }
  return s
}
const spow = (x, p) => Math.pow(Math.max(0, x), p)
/** section point (inches, lateral >= 0, zo) at section parameter a in [0, 3]: 0 belly centre, 1 chine, 2 top of side, 3 crown */
function secPt(s, a) {
  if (a <= 1) { const th = a * PI / 2; return [s.wc * spow(Math.sin(th), 2 / s.nL), s.zc - (s.zc - s.zb) * spow(Math.cos(th), 2 / s.nL)] }
  if (a <= 2) return [s.wc, s.zc + (a - 1) * s.hs]
  const ph = (a - 2) * PI / 2
  return [s.wc * spow(Math.cos(ph), 2 / s.nU), s.zs + (s.zt - s.zs) * spow(Math.sin(ph), 2 / s.nU)]
}
/** fuselage surface: xo (station) x t in [-3, 3] (negative = starboard), metres; wraps over the crown */
function FUS(xo, t) {
  if (t > 3) t = -(6 - t)
  if (t < -3) t = 6 + t
  const s = sec(xo), [w, z] = secPt(s, Math.abs(t))
  return [Math.sign(t || 1) * w * IN, PY(z), PZ(xo)]
}
const fusCore = (xo) => { const s = sec(xo); return xo < 239 ? [0, PY(s.zb), PZ(xo) - 0.5] : [0, PY((s.zb + s.zt) / 2), PZ(xo)] }
/** section parameter a (port side) where the side reaches height zo (bisection on the upper part) */
function aAtZo(xo, zo) {
  const s = sec(xo)
  let lo = zo < s.zc ? 0 : 1, hi = zo < s.zc ? 1 : 3
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (secPt(s, m)[1] < zo) lo = m; else hi = m }
  return (lo + hi) / 2
}

// ------------------------------------------------------------------------------------------------ wing
const W = SH.wing
const tanG = Math.tan(W.glove * D2R), tanD = Math.tan(W.dihedral * D2R)
const wLE = (y) => (y >= W.yBreak ? W.le45 + y : W.le45 + W.yBreak - tanG * (W.yBreak - y))
const wTE = (y) => W.te0 - W.teK * y
const wT0 = (y) => W.tc * (W.cr - (W.cr - W.ct) * y / W.yTip)
const wTip = (y) => { const r = 16, y0 = W.yTip - r; return y > y0 ? Math.sqrt(Math.max(0, 1 - ((y - y0) / r) ** 2)) : 1 }
const wZc = (y) => 287 + 0.3 * wT0(y) + Math.max(0, y - 102) * tanD
const naca = (f) => { f = clamp(f, 0, 1); return Math.max(0, 10 * (0.2969 * Math.sqrt(f) - 0.126 * f - 0.3516 * f * f + 0.2843 * f ** 3 - 0.1036 * f ** 4)) }
const fOfG = (g) => 1 - Math.cos(clamp(Math.abs(g), 0, 1) * PI / 2)
const gOfF = (f) => Math.acos(1 - clamp(f, 0, 1)) * 2 / PI
const wHinge = (y) => 1 - W.elevonChord / (wTE(y) - wLE(y))
/** wing point (inches -> metres): span station y (Yo, >= 0), chord fraction f, upper (+1) or lower (-1) */
function wingPt(side, y, f, up) {
  const le = wLE(y), c = wTE(y) - le, th = wT0(y) * wTip(y) * naca(f)
  const zo = wZc(y) + (up > 0 ? 0.7 : -0.3) * th
  return [side * y * IN, PY(zo), PZ(le + f * c)]
}
/** the wing as one surface over (y, g): g in [-1, 1], lower TE -> LE -> upper TE */
const WING = (side) => (y, g) => wingPt(side, clamp(y, W.yRoot - 5, W.yTip), fOfG(g), g >= 0 ? 1 : -1)
const wingCore = (side) => (y) => { const le = wLE(y), c = wTE(y) - le; return [side * y * IN, PY(wZc(y)), PZ(le + 0.4 * c)] }

// ------------------------------------------------------------------------------------------------ tail
const TL = SH.tail
const tLE = (h) => TL.rootLE + Math.max(h, 38)
const tTE = (h) => TL.rootLE + TL.cr + h * ((TL.height + TL.ct - TL.cr) / TL.height)
const tT = (h) => TL.tc * (tTE(h) - tLE(h)) * (h > TL.height - 12 ? Math.sqrt(Math.max(0, 1 - ((h - TL.height + 12) / 12) ** 2)) : 1)
function tailPt(h, f, side) {
  const le = tLE(h), c = tTE(h) - le
  return [side * 0.5 * tT(h) * naca(f) * IN, PY(TL.rootZ + h), PZ(le + f * c)]
}
const TAIL = (h, g) => tailPt(clamp(h, 0, TL.height), fOfG(g), g >= 0 ? 1 : -1)
const tailCore = (h) => [0, PY(TL.rootZ + h), PZ(tLE(h) + 0.4 * (tTE(h) - tLE(h)))]

// ------------------------------------------------------------------------------------------------ OMS pods
const OM = SH.oms
const podK = (xo) => Math.pow(Math.sin(PI / 2 * clamp((xo - OM.x[0]) / 95, 0, 1)), 0.55)
const podC = (xo) => 466 + (OM.z - 466) * smooth(OM.x[0], 1410, xo)
function podPt(side, xo, psi) {
  const k = podK(xo)
  const ra = OM.ra * Math.max(0.02, k), rb = OM.rb * Math.max(0.02, k)
  return [side * (OM.y + ra * Math.sin(psi)) * IN, PY(podC(xo) - rb * Math.cos(psi)), PZ(xo)]
}

// ------------------------------------------------------------------------------------------------ surfaces
/**
 * A parametric surface patch F(u, v) -> [x, y, z] metres over u in [uA, uB] (nu steps), v in [vA(u), vB(u)] (nv steps).
 * Normals from F by finite differences (so patches cut from one surface shade as one), oriented away from core(u, v)
 * (or toward it with inward). uv0 = normalised (u, v) grid; finish() then measures uv1 in metres along those grid lines.
 */
function surf(F, uA, uB, nu, vA, vB, nv, { core, inward = false, du = 0.05, dv = 0.002, uMap = null, vMap = null } = {}) {
  const fA = typeof vA === 'function' ? vA : () => vA, fB = typeof vB === 'function' ? vB : () => vB
  const N = (nu + 1) * (nv + 1)
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2)
  const a = V3(), b = V3(), c = V3(), d = V3(), n = V3(), h = V3()
  const normalAt = (u, v) => {
    for (const [su, sv] of [[0, 0], [0, 1], [0, -1], [0, 4], [0, -4], [1, 0], [-1, 0], [0, 20], [0, -20], [5, 0], [-5, 0], [0, 100], [0, -100], [0, 350], [0, -350], [30, 0], [-30, 0]]) {
      const uu = u + su * du, vv = v + sv * dv
      a.fromArray(F(uu + du, vv)); b.fromArray(F(uu - du, vv)); c.fromArray(F(uu, vv + dv)); d.fromArray(F(uu, vv - dv))
      a.sub(b); c.sub(d)
      if (a.lengthSq() < 1e-14 || c.lengthSq() < 1e-14) continue
      n.crossVectors(a, c)
      if (n.lengthSq() < 1e-16 * a.lengthSq() * c.lengthSq() * 1e4) continue
      return n.normalize()
    }
    return n.set(0, 1, 0)
  }
  for (let i = 0; i <= nu; i++) {
    const s = uMap ? uMap(i / nu) : i / nu
    const u = uA + (uB - uA) * s, va = fA(u), vb = fB(u)
    for (let j = 0; j <= nv; j++) {
      const r = vMap ? vMap(j / nv) : j / nv
      const v = va + (vb - va) * r, k = i * (nv + 1) + j
      const p = F(u, v)
      pos.set(p, k * 3)
      normalAt(u, v)
      if (core) { h.fromArray(p).sub(V3(...core(u, v, p))); if (n.dot(h) < 0) n.negate() }
      if (inward) n.negate()
      nor.set([n.x, n.y, n.z], k * 3)
      uv[k * 2] = s; uv[k * 2 + 1] = r
    }
  }
  const idx = []
  const P = (k) => V3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]), Nn = (k) => V3(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2])
  const tri = (p, q, r) => {
    const A = P(p), fn = P(q).sub(A).cross(P(r).sub(A))
    if (fn.lengthSq() < 1e-16) return
    if (fn.dot(Nn(p).add(Nn(q)).add(Nn(r))) < 0) idx.push(p, r, q); else idx.push(p, q, r)
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const k0 = i * (nv + 1) + j, k1 = k0 + nv + 1
    tri(k0, k1, k0 + 1); tri(k1, k1 + 1, k0 + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.BufferAttribute(nor, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}
/** the same patch pushed off its surface by `off` metres along its normals (decals, windows, door outlines) */
function offsetGeo(g, off) {
  const p = g.attributes.position, n = g.attributes.normal
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * off, p.getY(i) + n.getY(i) * off, p.getZ(i) + n.getZ(i) * off)
  p.needsUpdate = true
  return g
}
/** a ribbon of width w (metres) lying on surface F along the param polyline pts [[u, v], ...] (closed if loop) */
function ribbon(F, pts, w, { off = 0.004, loop = true, core } = {}) {
  const P = pts.map(([u, v]) => V3(...F(u, v)))
  const nrm = pts.map(([u, v], i) => {
    const e = 1e-3, du = 0.05, dv = 0.002
    const a = V3(...F(u + du, v)).sub(V3(...F(u - du, v))), b = V3(...F(u, v + dv)).sub(V3(...F(u, v - dv)))
    const n = a.cross(b).normalize()
    if (core) { const h = P[i].clone().sub(V3(...core(u, v))); if (n.dot(h) < 0) n.negate() }
    return n.lengthSq() > e ? n : V3(0, 1, 0)
  })
  const m = P.length, cnt = loop ? m + 1 : m
  const pos = [], uv = [], idx = []
  let L = 0
  for (let i = 0; i < cnt; i++) {
    const k = i % m, prev = P[(k - 1 + m) % m], next = P[(k + 1) % m]
    const tng = loop || (i > 0 && i < m - 1) ? next.clone().sub(prev) : i === 0 ? next.clone().sub(P[k]) : P[k].clone().sub(prev)
    tng.normalize()
    const side = nrm[k].clone().cross(tng).normalize().multiplyScalar(w / 2)
    const c = P[k].clone().addScaledVector(nrm[k], off)
    if (i > 0) L += P[k].distanceTo(P[(i - 1) % m])
    pos.push(...c.clone().sub(side).toArray(), ...c.clone().add(side).toArray())
    uv.push(L, 0, L, w)
    if (i > 0) { const b = (i - 1) * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  g.computeVertexNormals()
  // face the ribbon outward
  const nn = g.attributes.normal
  if (nn.getX(0) * nrm[0].x + nn.getY(0) * nrm[0].y + nn.getZ(0) * nrm[0].z < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t } g.computeVertexNormals() }
  return g
}
/** frame on a surface at (u, v): point, unit normal (away from core), tangents */
function frameAt(F, u, v, core, du = 0.05, dv = 0.002) {
  const p = V3(...F(u, v))
  const tu = V3(...F(u + du, v)).sub(V3(...F(u - du, v))).normalize(), tv = V3(...F(u, v + dv)).sub(V3(...F(u, v - dv))).normalize()
  const n = tu.clone().cross(tv).normalize()
  if (core) { const h = p.clone().sub(V3(...core(u, v))); if (n.dot(h) < 0) n.negate() }
  return { p, n, tu, tv }
}
/** a lathe profile [[r, y], ...] -> LatheGeometry */
const lathe = (pts, seg = 64, p0 = 0, pl = PI * 2) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg, p0, pl)

// ------------------------------------------------------------------------------------------------ textures
function cnv(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return c }
function dataTex(c, tile) { const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; return metresTex(t, tile) }
/** colour + height (own normal map) + roughness drawn together over one tile tw x th metres */
function skinSet(W, H, tw, th, depth, draw) {
  if (!hasDOM()) return { map: null, normal: null, rough: null }
  const rc = cnv(W, H), r = rc.getContext('2d')
  const pair = tilePair(W, H, (g, h) => draw(g, h, r, W, H, { u: W / tw, v: H / th }))
  const tt = tileTextures(pair, tw, th, depth)
  return { map: tt.map, normal: tt.normal, rough: dataTex(rc, [tw, th]) }
}
const grey = (v) => `rgb(${v | 0},${v | 0},${v | 0})`
/**
 * Tile array: n x n tiles of pitch p metres (one tile = n * p), gap ~1.2 mm; per-tile tone, a few replacement tiles of
 * another shade, a faint glaze sheen and stains. dark: HRSI black (RCG coating) or LRSI white.
 */
function tileArray({ dark, n, pitch, seed, size = 2048 }) {
  const tw = n * pitch
  return skinSet(size, size, tw, tw, 0.0035, (g, h, r, W, H, k) => {
    const R = rng(seed)
    const px = W / n
    const gap = Math.max(1.5, 0.0013 * k.u)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i * px, y = j * px
      let tone = dark ? 0.92 + 0.16 * R() : 0.97 + 0.04 * R()
      const odd = R()
      let col
      if (dark) {
        // RCG black: a few greyer (older, eroded) tiles, a few deeper black replacements, a rare brownish one
        const base = odd < 0.04 ? [44, 44, 46] : odd < 0.08 ? [18, 18, 19] : odd < 0.09 ? [40, 36, 32] : [27, 27, 29]
        col = base.map((c) => c * tone)
      } else {
        const base = odd < 0.05 ? [218, 216, 208] : odd < 0.08 ? [236, 235, 230] : [228, 226, 219]
        col = base.map((c) => Math.min(255, c * tone))
      }
      g.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`; g.fillRect(x, y, px, px)
      // glaze: a soft diagonal sheen per tile; roughness per tile
      if (dark) { const gr = g.createLinearGradient(x, y, x + px, y + px); gr.addColorStop(0, 'rgba(255,255,255,0.025)'); gr.addColorStop(1, 'rgba(0,0,0,0.05)'); g.fillStyle = gr; g.fillRect(x, y, px, px) }
      r.fillStyle = grey(dark ? 150 + 60 * R() : 200 + 40 * R()); r.fillRect(x, y, px, px)
      // slightly domed tile face, chamfered edges
      h.fillStyle = grey(150 + 10 * R()); h.fillRect(x + gap, y + gap, px - 2 * gap, px - 2 * gap)
    }
    // gaps: dark grooves; on the black tiles a thin pale line where the white uncoated side shows; a few gap fillers
    for (let i = 0; i <= n; i++) {
      const p = i * px
      g.fillStyle = dark ? 'rgba(6,6,7,0.95)' : 'rgba(120,118,110,0.8)'
      g.fillRect(p - gap / 2, 0, gap, H); g.fillRect(0, p - gap / 2, W, gap)
      g.fillStyle = dark ? 'rgba(170,165,150,0.10)' : 'rgba(255,255,255,0.25)'
      g.fillRect(p + gap / 2, 0, 1, H); g.fillRect(0, p + gap / 2, W, 1)
      h.fillStyle = grey(40); h.fillRect(p - gap / 2, 0, gap, H); h.fillRect(0, p - gap / 2, W, gap)
      r.fillStyle = grey(250); r.fillRect(p - gap / 2, 0, gap, H); r.fillRect(0, p - gap / 2, W, gap)
    }
    if (dark) for (let i = 0; i < n * 0.4; i++) {
      // white AB312 gap fillers poking out between a few tiles
      const vert = R() < 0.5, at = Math.floor(R() * n) * px, s0 = Math.floor(R() * n) * px
      g.fillStyle = 'rgba(205,200,188,0.45)'
      if (vert) g.fillRect(at - 1, s0 + 4, 2.5, px * (0.4 + 0.5 * R())); else g.fillRect(s0 + 4, at - 1, px * (0.4 + 0.5 * R()), 2.5)
    }
    // stains / erosion: soft blotches spanning tiles (darker on white, lighter streaks on black)
    for (let i = 0; i < 40; i++) {
      const x = R() * W, y = R() * H, rr = (0.05 + 0.25 * R()) * k.u
      const gr = g.createRadialGradient(x, y, 0, x, y, rr)
      gr.addColorStop(0, dark ? `rgba(120,115,105,${0.02 + 0.03 * R()})` : `rgba(140,132,110,${0.02 + 0.03 * R()})`); gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = gr
      for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) g.fillRect(x + dx - rr, y + dy - rr, 2 * rr, 2 * rr)
    }
  })
}
/** AFRSI: quilted silica-batting blanket stitched in a 1 in grid, panels ~0.75 m with sewn seams [S quilt look, E grid] */
function afrsiSet(seed = 5) {
  const tw = 1.524
  return skinSet(2048, 2048, tw, tw, 0.003, (g, h, r, W, H, k) => {
    const R = rng(seed)
    g.fillStyle = '#e6e3d9'; g.fillRect(0, 0, W, H)
    r.fillStyle = grey(235); r.fillRect(0, 0, W, H)
    const q = 0.0254 * k.u, nq = Math.round(W / q), qq = W / nq
    // per-blanket tone (2 x 2 panels per tile)
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const t = 0.97 + 0.05 * R(); g.fillStyle = `rgba(${t > 1 ? '255,255,250' : '150,145,130'},${Math.abs(t - 1) * 1.2})`; g.fillRect(i * W / 2, j * H / 2, W / 2, H / 2) }
    for (let j = 0; j < nq; j++) for (let i = 0; i < nq; i++) {
      const x = i * qq, y = j * qq
      const gh = h.createRadialGradient(x + qq / 2, y + qq / 2, 0, x + qq / 2, y + qq / 2, qq * 0.7)
      gh.addColorStop(0, grey(200)); gh.addColorStop(1, grey(110))
      h.fillStyle = gh; h.fillRect(x, y, qq, qq)
      if (R() < 0.3) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '120,115,100'},${0.03 + 0.03 * R()})`; g.fillRect(x, y, qq, qq) }
    }
    // stitches
    g.fillStyle = 'rgba(120,114,98,0.35)'
    for (let i = 0; i <= nq; i++) { const p = i * qq; for (let s = 0; s < W; s += 7) { g.fillRect(p - 0.6, s, 1.2, 3.5); g.fillRect(s, p - 0.6, 3.5, 1.2) } }
    // sewn panel seams with a pale closeout
    for (const p of [0, W / 2]) {
      g.fillStyle = 'rgba(90,86,74,0.45)'; g.fillRect(p - 2, 0, 4, H); g.fillRect(0, p - 2, W, 4)
      h.fillStyle = grey(70); h.fillRect(p - 3, 0, 6, H); h.fillRect(0, p - 3, W, 6)
    }
    for (let i = 0; i < 40; i++) { const x = R() * W, y = R() * H, rr = 30 + 150 * R(); const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(150,140,115,${0.04 + 0.05 * R()})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr) }
  })
}
/** FRSI: white-coated Nomex felt sheets bonded in panels ~1.2 x 0.9 m, RTV seams, faint mottling */
function frsiSet(seed = 7) {
  return skinSet(1024, 1024, 2.4, 1.8, 0.002, (g, h, r, W, H, k) => {
    const R = rng(seed)
    g.fillStyle = '#e9e7e0'; g.fillRect(0, 0, W, H)
    r.fillStyle = grey(230); r.fillRect(0, 0, W, H)
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const t = 0.975 + 0.04 * R(); g.fillStyle = `rgb(${233 * t | 0},${231 * t | 0},${224 * t | 0})`; g.fillRect(i * W / 2, j * H / 2, W / 2, H / 2) }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '140,135,120'},${0.03 + 0.04 * R()})`; g.fillRect(R() * W, R() * H, 2 + 6 * R(), 2 + 6 * R()) }
    for (const p of [0, W / 2]) { g.fillStyle = 'rgba(150,146,135,0.6)'; g.fillRect(p - 1.5, 0, 3, H); h.fillStyle = grey(90); h.fillRect(p - 2, 0, 4, H) }
    for (const p of [0, H / 2]) { g.fillStyle = 'rgba(150,146,135,0.6)'; g.fillRect(0, p - 1.5, W, 3); h.fillStyle = grey(90); h.fillRect(0, p - 2, W, 4) }
  })
}
/** RCC: light-grey reinforced carbon-carbon (SiC coat), mottled, T-seal seams every `panel` metres along u */
function rccSet(panel = 0.45, seed = 11) {
  return skinSet(1024, 1024, panel * 2, 0.9, 0.003, (g, h, r, W, H, k) => {
    const R = rng(seed)
    g.fillStyle = '#8c8e8e'; g.fillRect(0, 0, W, H)
    r.fillStyle = grey(170); r.fillRect(0, 0, W, H)
    for (let i = 0; i < 300; i++) { const x = R() * W, y = R() * H, rr = 10 + 60 * R(); const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${R() < 0.5 ? '170,172,170' : '60,62,64'},${0.08 + 0.1 * R()})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) g.fillRect(x + dx - rr, y + dy - rr, 2 * rr, 2 * rr) }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '200,200,198' : '50,50,52'},${0.05 + 0.08 * R()})`; g.fillRect(R() * W, R() * H, 1 + 2 * R(), 1 + 2 * R()) }
    for (const p of [0, W / 2]) {
      const w = 0.012 * k.u
      g.fillStyle = '#6f7172'; g.fillRect(p - w / 2, 0, w, H)
      g.fillStyle = 'rgba(20,20,22,0.8)'; g.fillRect(p - w / 2 - 1, 0, 1.5, H); g.fillRect(p + w / 2, 0, 1.5, H)
      h.fillStyle = grey(165); h.fillRect(p - w / 2, 0, w, H); h.fillStyle = grey(60); h.fillRect(p - w / 2 - 2, 0, 2, H); h.fillRect(p + w / 2, 0, 2, H)
    }
  })
}
/** radiator panel: silver-Teflon tape strips (1 in) over the panel, flow tubes underneath every 0.1 m [E] */
function radiatorSet(seed = 3) {
  return skinSet(1024, 1024, 0.6, 0.6, 0.0015, (g, h, r, W, H, k) => {
    const R = rng(seed)
    g.fillStyle = '#d7dbdd'; g.fillRect(0, 0, W, H)
    r.fillStyle = grey(70); r.fillRect(0, 0, W, H)
    const tape = 0.0254 * k.u, n = Math.round(W / tape), tw = W / n
    for (let i = 0; i < n; i++) { const t = 0.96 + 0.07 * R(); g.fillStyle = `rgb(${215 * t | 0},${219 * t | 0},${222 * t | 0})`; g.fillRect(i * tw, 0, tw, H); g.fillStyle = 'rgba(120,124,128,0.35)'; g.fillRect(i * tw, 0, 1, H); r.fillStyle = grey(50 + 50 * R()); r.fillRect(i * tw + 1, 0, tw - 1, H) }
    const tube = 0.1 * k.v
    for (let y = tube / 2; y < H; y += tube) { g.fillStyle = 'rgba(150,155,160,0.25)'; g.fillRect(0, y - 2, W, 4); h.fillStyle = grey(175); h.fillRect(0, y - 3, W, 6) }
    for (let i = 0; i < 60; i++) { const x = R() * W, y = R() * H; g.fillStyle = `rgba(255,255,255,${0.1 + 0.15 * R()})`; g.fillRect(x, y, tw * (0.3 + R()), 2) }
  })
}
/** SSME nozzle exterior: ~1 cm coolant tubes along the bell, brazed, heat-tinted [E] */
function ssmeTubeSet() {
  return skinSet(1024, 512, 0.32, 0.16, 0.002, (g, h, r, W, H, k) => {
    const R = rng(17)
    g.fillStyle = '#8d806e'; g.fillRect(0, 0, W, H)
    r.fillStyle = grey(110); r.fillRect(0, 0, W, H)
    const n = 32, tw = W / n
    for (let i = 0; i < n; i++) {
      const x = i * tw, gh = h.createLinearGradient(x, 0, x + tw, 0)
      gh.addColorStop(0, grey(70)); gh.addColorStop(0.5, grey(210)); gh.addColorStop(1, grey(70)); h.fillStyle = gh; h.fillRect(x, 0, tw, H)
      const gc = g.createLinearGradient(x, 0, x + tw, 0)
      gc.addColorStop(0, 'rgba(0,0,0,0.35)'); gc.addColorStop(0.45, `rgba(255,230,190,${0.12 + 0.1 * R()})`); gc.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = gc; g.fillRect(x, 0, tw, H)
    }
    for (let i = 0; i < 40; i++) { const x = R() * W, y = R() * H, rr = 20 + 80 * R(); const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${R() < 0.5 ? '90,70,110' : '60,50,40'},${0.06 + 0.08 * R()})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr) }
  })
}
/** a uv0 decal (alpha-tested paint) drawn on a W x H canvas */
function decalMat(name, W, H, draw) {
  let map = null
  if (hasDOM()) {
    const c = cnv(W, H), g = c.getContext('2d')
    draw(g, W, H)
    map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 16
  }
  const m = new T.MeshStandardMaterial({ name, map, color: map ? 0xffffff : 0x333333, roughness: 0.6, metalness: 0, alphaTest: 0.5, transparent: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  m.userData.kind = null
  return m
}
/** the NASA "worm" logotype (1975-1992), stroked: N, A, S, A without crossbars, rounded */
function drawWorm(g, x, y, w, h, col) {
  const sw = h * 0.22, lw = w / 4
  g.save(); g.strokeStyle = col; g.lineWidth = sw; g.lineCap = 'butt'; g.lineJoin = 'round'
  const t = y + sw / 2, b = y + h, rr = h * 0.42
  const N = (x0) => { const x1 = x0 + lw * 0.78; g.beginPath(); g.moveTo(x0 + sw / 2, b); g.lineTo(x0 + sw / 2, t + rr * 0.3); g.quadraticCurveTo(x0 + sw / 2, t, x0 + sw / 2 + rr * 0.45, t); g.lineTo(x1 - sw / 2 - rr * 0.1, b - sw / 2); g.quadraticCurveTo(x1 - sw / 2, b - sw / 2, x1 - sw / 2, b - rr * 0.6); g.lineTo(x1 - sw / 2, t - sw / 2); g.stroke() }
  const A = (x0) => { const x1 = x0 + lw * 0.86, xm = (x0 + x1) / 2; g.beginPath(); g.moveTo(x0 + sw / 2, b); g.lineTo(xm - sw * 0.25, t + sw * 0.1); g.quadraticCurveTo(xm, t - sw * 0.25, xm + sw * 0.25, t + sw * 0.1); g.lineTo(x1 - sw / 2, b); g.stroke() }
  const S = (x0) => { const x1 = x0 + lw * 0.8, ym = (t + b) / 2; g.beginPath(); g.moveTo(x1, t); g.lineTo(x0 + rr * 0.6, t); g.bezierCurveTo(x0 - rr * 0.1, t, x0 - rr * 0.1, ym, x0 + rr * 0.6, ym); g.lineTo(x1 - rr * 0.6, ym); g.bezierCurveTo(x1 + rr * 0.1, ym, x1 + rr * 0.1, b - sw / 2, x1 - rr * 0.6, b - sw / 2); g.lineTo(x0, b - sw / 2); g.stroke() }
  N(x); A(x + lw * 1.02); S(x + lw * 2.06); A(x + lw * 3.08)
  g.restore()
}

export function SHUTTLE_MAT() {
  const std = (name, color, roughness, metalness = 0, extra = {}, kind) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    if (kind !== undefined) m.userData.kind = kind
    return m
  }
  const withSet = (name, set, fallback, roughness, metalness, kind, extra = {}) => {
    const m = std(name, set.map ? 0xffffff : fallback, roughness, metalness, { map: set.map, roughnessMap: set.rough, ...extra }, kind)
    if (set.normal) OWN_RELIEF.set(m, set.normal)
    return m
  }
  const hrsi = tileArray({ dark: true, n: 16, pitch: 0.1524, seed: 101 })
  const lrsi = tileArray({ dark: false, n: 12, pitch: 0.2032, seed: 202 })
  const afrsi = afrsiSet(), frsi = frsiSet(), rcc = rccSet(0.45), rccNose = rccSet(0.6, 23), rad = radiatorSet(), tubes = ssmeTubeSet()
  const liner = blanketTex({ base: '#dcdcd6', seed: 31, tileM: 1.2 })
  const mli = blanketTex({ base: '#ecebe6', seed: 41, tileM: 0.9 })
  const doorIn = paintPanelTex({ base: '#8e9194', panelW: 0.6, panelH: 0.9, rivetPitch: 0.06, grime: 0.15, streaks: 0, seed: 51, tileM: 1.8 })
  const floor = paintPanelTex({ base: '#a7aaac', panelW: 0.8, panelH: 0.8, rivetPitch: 0.05, grime: 0.2, streaks: 0, seed: 53, tileM: 1.6 })
  const lamp = (name, col) => std(name, col, 0.25, 0, { emissive: col, emissiveIntensity: 0 }, null)
  return {
    hrsi: withSet('HRSI tiles (black RCG coating)', hrsi, 0x1c1c1e, 1, 0, 'paint'),
    lrsi: withSet('LRSI tiles (white)', lrsi, 0xe2e0d8, 1, 0, 'paint'),
    afrsi: withSet('AFRSI quilted blanket (white silica)', afrsi, 0xe6e3d9, 1, 0, 'cloth'),
    frsi: withSet('FRSI felt (white-coated Nomex)', frsi, 0xe9e7e0, 1, 0, 'paint'),
    rcc: withSet('RCC wing leading edge (reinforced carbon-carbon)', rcc, 0x8c8e8e, 1, 0, 'paint'),
    rccNose: withSet('RCC nose cap (reinforced carbon-carbon)', rccNose, 0x8c8e8e, 1, 0, 'paint'),
    radiator: withSet('Radiator panel (silver-Teflon tape)', rad, 0xd7dbdd, 1, 0.35, 'paint', { side: T.DoubleSide }),
    ssmeTubes: withSet('SSME nozzle tubes (brazed Inconel)', tubes, 0x8d806e, 1, 0.85, 'brushed'),
    liner: std('Payload bay liner blanket (Teflon-coated beta cloth)', liner ? 0xffffff : 0xdcdcd6, 0.8, 0, { map: liner, side: T.DoubleSide }, 'cloth'),
    mli: std('Thermal blanket (white beta cloth)', mli ? 0xffffff : 0xecebe6, 0.8, 0, { map: mli }, 'cloth'),
    doorIn: std('Payload bay door inner structure (graphite epoxy, grey)', doorIn ? 0xffffff : 0x8e9194, 0.6, 0.2, { map: doorIn }, 'paint'),
    floor: std('Payload bay floor and keel (aluminium)', floor ? 0xffffff : 0xa7aaac, 0.55, 0.5, { map: floor }, 'paint'),
    sill: std('Sill longeron and door hinges (aluminium)', 0xa9adb1, 0.4, 0.8, {}, 'brushed'),
    seal: std('Door seal and expansion joint (black)', 0x18181a, 0.7, 0, {}, 'paint'),
    gapline: std('Door gap line (dark)', 0x0a0a0b, 0.9, 0, {}, 'paint'),
    glass: std('Window glass (fused silica, outer pane)', 0x0b1218, 0.04, 0.6, {}, null),
    frame: std('Window retainer (grey)', 0x46484b, 0.5, 0.5, {}, 'paint'),
    rcsPort: std('RCS thruster port (scorched niobium)', 0x1b1714, 0.7, 0.6, { side: T.DoubleSide }, 'paint'),
    rcsRim: std('RCS port rim (grey tile)', 0x3a3a3c, 0.6, 0.1, {}, 'paint'),
    base: std('Base heat shield (black HRSI)', 0x222224, 0.75, 0, {}, 'paint'),
    boot: std('SSME heat shield blanket (flexible, white)', 0xd8d4ca, 0.85, 0, { side: T.DoubleSide }, 'cloth'),
    ssmeIn: std('SSME nozzle inside (heat-tinted)', 0x3a2e28, 0.6, 0.6, { side: T.BackSide }, 'brushed'),
    ssmeRing: std('SSME hatband stiffener (Inconel)', 0x9a9188, 0.35, 0.9, {}, 'brushed'),
    ssmeManifold: std('SSME coolant manifold and steerhorn (Inconel)', 0xa39a8e, 0.3, 0.9, {}, 'brushed'),
    omsNozzle: std('OMS nozzle extension (columbium, radiation-cooled)', 0x4a4a55, 0.45, 0.85, {}, 'brushed'),
    omsIn: std('OMS nozzle inside (heat-tinted)', 0x2a2628, 0.6, 0.6, { side: T.BackSide }, 'brushed'),
    al: std('Structure (aluminium)', 0xb2b6ba, 0.35, 0.85, {}, 'brushed'),
    alDark: std('Structure (anodised aluminium, grey)', 0x7c8084, 0.4, 0.75, {}, 'brushed'),
    truss: std('ODS truss (aluminium, white paint)', 0xdedcd5, 0.5, 0.1, {}, 'paint'),
    gold: std('Thermal wrap (gold Kapton)', 0xc69a45, 0.35, 0.9, {}, 'foil'),
    black: std('Equipment box (black paint)', 0x1d1e20, 0.6, 0.2, {}, 'paint'),
    orange: std('Docking seal (orange silicone)', 0xd96a1c, 0.6, 0, {}, 'paint'),
    rmsBoom: std('RMS boom thermal blanket (white beta cloth)', mli ? 0xffffff : 0xecebe6, 0.8, 0, { map: mli }, 'cloth'),
    lamps: { dock: lamp('Docking light (white)', 0xfff4dc), truss: lamp('Truss light (white)', 0xfff4dc) },
    decals: {
      usa: decalMat('Decal: USA (black paint)', 1024, 384, (g, Wd, Hd) => drawText(g, 'USA', Wd / 2, Hd / 2, Hd * 0.95, { family: 'Helvetica, Arial', color: '#121214', spacing: Hd * 0.08, maxW: Wd * 0.98 })),
      flag: decalMat('Decal: US flag (paint)', 1024, 540, (g, Wd, Hd) => drawFlag(g, 0, 0, Wd, Hd)),
      worm: decalMat('Decal: NASA worm (grey paint)', 1024, 300, (g, Wd, Hd) => drawWorm(g, Wd * 0.03, Hd * 0.08, Wd * 0.94, Hd * 0.84, '#7d7f82')),
      nameWing: decalMat('Decal: Atlantis, wing (black paint)', 2048, 360, (g, Wd, Hd) => drawText(g, 'Atlantis', Wd / 2, Hd * 0.52, Hd * 0.9, { font: 'bold', family: 'Helvetica, Arial', color: '#121214', maxW: Wd * 0.98 })),
      unitedStates: decalMat('Decal: United States (black paint)', 2048, 320, (g, Wd, Hd) => drawText(g, 'United States', Wd / 2, Hd * 0.52, Hd * 0.92, { font: 'bold', family: 'Helvetica, Arial', color: '#121214', maxW: Wd * 0.98 })),
      wormSide: decalMat('Decal: NASA worm, fuselage (black paint)', 1024, 300, (g, Wd, Hd) => drawWorm(g, Wd * 0.03, Hd * 0.08, Wd * 0.94, Hd * 0.84, '#1d1d1f')),
      nameSide: decalMat('Decal: Atlantis, fuselage (black paint)', 2048, 360, (g, Wd, Hd) => drawText(g, 'Atlantis', Wd / 2, Hd * 0.52, Hd * 0.9, { font: 'bold', family: 'Helvetica, Arial', color: '#121214', maxW: Wd * 0.98 })),
    },
  }
}

// ================================================================================================ APAS-89
// The APAS-89 unit is mir.mjs's apas89() (one geometry for both sides of the Shuttle-Mir interface, so the two mate
// cleanly): docking face (capture-ring plane, retracted) at the origin, axis +Y toward the partner, structural ring at
// y = -0.12, body down to y = -0.45 (outer radius 0.8). This wrapper only lends it the orbiter's materials and marks the
// capture ring as a pivot (translation along +Y).
export const APAS = { bodyBottom: -0.45, bodyR: 0.8, stroke: 0.38 }
/**
 * apas89(opts) -> { group, ring, setRing, dims }: opts.ring (0 retracted .. 1 extended, x APAS.stroke m), opts.mat
 * (SHUTTLE_MAT()), opts.name, opts.spin. Face at y = 0, axis +Y. To mate with Mir's unit, put one at the other's face
 * rotated 180 deg about X (or Z).
 */
export function apas89(opts = {}) {
  const M = opts.mat ?? SHUTTLE_MAT()
  const mm = { steel: M.al, hatch: M.alDark, frame: M.alDark, dark: M.black }
  const group = mirApas89({ mat: mm, name: opts.name ?? 'APAS-89 docking mechanism', spin: opts.spin, ring: 0 })
  const ring = group.getObjectByName('APAS capture ring')
  if (ring) markPivot(ring, 'capture_ring', null, [0, 1, 0])
  const setRing = (k = 0) => { if (ring) ring.position.y = APAS.stroke * clamp(k, 0, 1) }
  setRing(opts.ring ?? 0)
  return { group, ring, setRing, dims: APAS }
}

// ================================================================================================ the orbiter
export function buildShuttle(opts = {}) {
  const M = opts.mat ?? SHUTTLE_MAT()
  const root = new T.Group(); root.name = 'Space Shuttle orbiter Atlantis (OV-104), STS-71'
  root.userData = { units: 'metres', origin: 'nose cap tip (Xo 238) at the payload bay centreline height (Zo 400)', up: '+y (out of the bay)', forward: '+z', port: '+x', lengthMetres: SH.length }
  const G = {}
  const grp = (k, name, parent = root) => { const g = new T.Group(); g.name = name; parent.add(g); G[k] = g; return g }
  const add = (parent, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); parent.add(m); return m }
  const pivots = {}, anchors = {}
  const anchor = (k, parent, p, q) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.copy(p); if (q) o.quaternion.copy(q); parent.add(o); anchors[k] = o; return o }
  /** move an object built in root coordinates under a pivot (pivots are built with identity rotations) */
  const into = (pv, obj) => { root.updateMatrixWorld(true); obj.applyMatrix4(new T.Matrix4().copy(pv.matrixWorld).invert().multiply(root.matrixWorld)); pv.add(obj); return obj }
  const tube = (parent, name, a, b, r, mat, sides = 10) => {
    const A = a.isVector3 ? a : V3(...a), B = b.isVector3 ? b : V3(...b), d = B.clone().sub(A)
    const m = add(parent, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Yv, d.normalize()); return m
  }
  const sides = [1, -1] // +1 port (+x), -1 starboard

  // ============================================================================ fuselage
  const fu = grp('fuselage', 'Fuselage')
  const fcore = (u) => fusCore(u)
  const S = (name, mat, uA, uB, nu, vA, vB, nv, o = {}) => add(fu, name, surf(FUS, uA, uB, nu, vA, vB, nv, { core: fcore, ...o }), mat)
  // nose spacing: dense at the tip
  const noseMap = (s) => s * s
  const tL = (xo) => 1.02 + 0.2 * (1 - smooth(262, 330, xo)) // black belly up to just above the chine
  const mLow = (xo) => tL(xo) + (2.34 - tL(xo)) * smooth(330, 402, xo) // lower edge of the black windshield mask
  // RCC nose cap and chin panel [S]
  S('Nose cap (RCC)', M.rccNose, 238, 262, 24, -3, 3, 96, { uMap: noseMap })
  const chin = (xo) => 0.42 * (1 - smooth(290, 318, xo))
  S('Chin panel and arrowhead (RCC)', M.rccNose, 262, 318, 14, (u) => -chin(u), (u) => chin(u), 10)
  // belly HRSI (port, starboard), black upper nose / windshield mask, white sides
  for (const s of sides) {
    const lab = s > 0 ? 'port' : 'starboard'
    const r = (f) => (s > 0 ? f : (u) => -f(u))
    S(`Forward fuselage underside (HRSI, ${lab})`, M.hrsi, 262, 582, 64, r(chin), r(tL), 22)
    S(`Mid fuselage underside (HRSI, ${lab})`, M.hrsi, 582, 1307, 72, 0, s * 1.02, 22)
    S(`Aft fuselage underside (HRSI, ${lab})`, M.hrsi, 1307, 1528, 30, 0, s * 1.02, 22)
    S(`Forward fuselage side below windshield (LRSI, ${lab})`, M.lrsi, 262, 465, 48, r(tL), r(mLow), 24)
    S(`Windshield surround and nose top (HRSI, ${lab})`, M.hrsi, 262, 465, 56, r(mLow), s * 3, 40)
    S(`Overhead window surround (HRSI, ${lab})`, M.hrsi, 465, 512, 12, s * 2.72, s * 3, 8)
    S(`Crew cabin side (AFRSI, ${lab})`, M.afrsi, 465, 512, 12, r(tL), s * 2.72, 36)
    S(`Crew cabin aft (AFRSI, ${lab})`, M.afrsi, 512, 582, 18, r(tL), s * 3, 44)
    S(`Mid fuselage side (AFRSI, ${lab})`, M.afrsi, 582, 1307, 72, s * 1.02, s * 2, 14)
    S(`Aft fuselage side and deck (LRSI, ${lab})`, M.lrsi, 1307, 1528, 36, s * 1.02, s * 3, 44)
  }
  // windows: six forward, two overhead (in the black mask); aft-viewing ones in the bulkhead below [S count, E layout]
  const glassP = (name, x0, x1, a0, a1, s) => {
    const F = (u, v) => FUS(u, s * v)
    add(fu, name, offsetGeo(surf(F, x0, x1, 6, a0, a1, 6, { core: (u) => fcore(u) }), 0.006), M.glass)
    const pts = [[x0, a0], [x1, a0], [x1, a1], [x0, a1]]
    const ring = []
    for (let i = 0; i < 4; i++) { const [ua, va] = pts[i], [ub, vb] = pts[(i + 1) % 4]; for (let k = 0; k < 6; k++) ring.push([ua + (ub - ua) * k / 6, va + (vb - va) * k / 6]) }
    add(fu, `${name} retainer`, ribbon(F, ring, 0.05, { off: 0.008, core: (u) => fcore(u) }), M.frame)
  }
  for (const s of sides) {
    const lab = s > 0 ? 'left' : 'right'
    glassP(`Forward window ${s > 0 ? 1 : 6} (${lab})`, 407, 433, 2.85, 2.975, s)
    glassP(`Forward window ${s > 0 ? 2 : 5} (${lab})`, 411, 440, 2.65, 2.8, s)
    glassP(`Forward window ${s > 0 ? 3 : 4} (${lab})`, 420, 452, 2.44, 2.59, s)
    glassP(`Overhead window ${s > 0 ? 7 : 8} (${lab})`, 474, 500, 2.83, 2.95, s)
  }
  // side hatch (port, mid-deck) with its window: an outline of the 40 in hatch and an 11 in window [S size, E place]
  {
    const F = (u, v) => FUS(u, v)
    const hc = [418, 352], R = 20
    const circ = (r) => Array.from({ length: 48 }, (_, i) => { const a = i / 48 * PI * 2; return [hc[0] + r * Math.cos(a), aAtZo(hc[0] + r * Math.cos(a), hc[1] + r * Math.sin(a))] })
    add(fu, 'Side hatch outline', ribbon(F, circ(R), 0.03, { off: 0.004, core: (u) => fcore(u) }), M.gapline)
    const wr = 5.5
    const wpts = circ(wr)
    const wa0 = aAtZo(hc[0], hc[1] - wr), wa1 = aAtZo(hc[0], hc[1] + wr)
    add(fu, 'Side hatch window', offsetGeo(surf(F, hc[0] - wr, hc[0] + wr, 6, wa0, wa1, 6, { core: (u) => fcore(u) }), 0.005), M.glass)
    add(fu, 'Side hatch window retainer', ribbon(F, wpts, 0.035, { off: 0.007, core: (u) => fcore(u) }), M.frame)
  }
  // landing gear doors and ET umbilical doors: closed, outlined; pivots at the hinge lines [S doors, E outlines]
  const doorOutline = (name, pts, s = 1) => add(fu, name, ribbon((u, v) => FUS(u, s * v), pts, 0.018, { off: 0.003, core: (u) => fcore(u) }), M.gapline)
  const rect = (x0, x1, a0, a1, n = 8) => { const out = []; const P = [[x0, a0], [x1, a0], [x1, a1], [x0, a1]]; for (let i = 0; i < 4; i++) { const [ua, va] = P[i], [ub, vb] = P[(i + 1) % 4]; for (let k = 0; k < n; k++) out.push([ua + (ub - ua) * k / n, va + (vb - va) * k / n]) } return out }
  doorOutline('Nose gear door outline (left)', rect(322, 432, 0.005, 0.27))
  doorOutline('Nose gear door outline (right)', rect(322, 432, 0.005, 0.27), -1)
  for (const s of sides) doorOutline(`ET umbilical door outline (${s > 0 ? 'left' : 'right'})`, rect(1290, 1330, 0.08, 0.36), s)
  doorOutline('ET forward attach outline', rect(372, 386, -0.06, 0.06, 4))
  // forward RCS: 14 primary + 2 vernier in the nose module [S count, M placement]
  const portOn = (F, core, u, v, r, name, parent = fu) => {
    const { p, n } = frameAt(F, u, v, core)
    const q = new T.Quaternion().setFromUnitVectors(Yv, n)
    const cup = add(parent, name, lathe([[r * 0.75, -0.05], [r, 0.004], [r * 1.25, 0.004], [r * 1.3, 0.0]], 20), M.rcsPort)
    cup.position.copy(p); cup.quaternion.copy(q)
    return cup
  }
  for (const s of sides) {
    const F = (u, v) => FUS(u, s * v)
    const lab = s > 0 ? 'left' : 'right'
    // side-firing (4) and down-firing (3) on the nose sides, up-firing (3) on top ahead of the windshield
    for (const [k, [xo, zo]] of [[318, 372], [330, 372], [342, 372], [336, 384]].entries()) portOn(F, fcore, xo, aAtZo(xo, zo), 0.07, `Forward RCS side thruster ${k + 1} (${lab})`)
    for (const [k, xo] of [312, 326, 340].entries()) portOn(F, fcore, xo, 0.9, 0.07, `Forward RCS down thruster ${k + 1} (${lab})`)
    for (const [k, xo] of [352, 364, 376].entries()) portOn(F, fcore, xo, 2.82, 0.07, `Forward RCS up thruster ${k + 1} (${lab})`)
    portOn(F, fcore, 300, aAtZo(300, 390), 0.04, `Forward RCS vernier (${lab})`)
  }
  for (const s of sides) portOn((u, v) => FUS(u, s * v), fcore, 268, 2.45, 0.06, `Forward RCS forward thruster (${s > 0 ? 'left' : 'right'})`)
  // base: the aft bulkhead closing the fuselage at Xo 1528 with the three engine openings
  const ENG = SH.ssme.map((e) => {
    const d = V3(-Math.sin(e.yaw * D2R), Math.sin(e.pitch * D2R), -Math.cos(e.pitch * D2R) * Math.cos(e.yaw * D2R)).normalize()
    const g0 = V3(-e.at[1] * IN, PY(e.at[2]), PZ(e.at[0]))
    const tBase = (PZ(SH.base) - g0.z) / d.z
    return { ...e, d, g0, tBase, atBase: g0.clone().addScaledVector(d, tBase) }
  })
  {
    const s0 = sec(SH.base), sh = new T.Shape()
    const pts = []
    for (let i = 0; i <= 96; i++) { const t = -3 + 6 * i / 96, [x, z] = secPt(s0, Math.abs(t)); pts.push(new T.Vector2(Math.sign(t || 1) * x * IN, PY(z))) }
    sh.setFromPoints(pts)
    for (const e of ENG) { const h = new T.Path(); h.absarc(e.atBase.x, e.atBase.y, 1.02, 0, PI * 2, true); sh.holes.push(h) }
    const bg = new T.ShapeGeometry(sh, 48)
    bg.rotateY(PI) // face aft (the outline and the engine layout are symmetric)
    const bm = add(fu, 'Base heat shield', bg, M.base, [0, 0, PZ(SH.base)])
    bm.geometry.computeVertexNormals()
  }

  // ============================================================================ payload bay (inside)
  const bay = grp('bay', 'Payload bay')
  const inset = 6 // inches from the outer mold line to the liner
  const BAYIN = (xo, a) => {
    // liner: walls at the sill half-width minus the inset, from the sill down to the floor; a = 0 floor centre .. 1 sill
    const w = SH.halfW - inset
    if (a <= 0.5) return [a / 0.5 * w * IN, PY(SH.bayFloor), PZ(xo)]
    return [w * IN, PY(SH.bayFloor + (a - 0.5) / 0.5 * (SH.sill - SH.bayFloor)), PZ(xo)]
  }
  for (const s of sides) {
    add(bay, `Payload bay floor (${s > 0 ? 'left' : 'right'})`, surf((u, v) => { const p = BAYIN(u, v); p[0] *= s; return p }, SH.bayFwd, SH.bayAft, 24, 0, 0.5, 4, { core: (u) => [0, PY(460), PZ(u)], inward: true }), M.floor)
    add(bay, `Payload bay liner (${s > 0 ? 'left' : 'right'})`, surf((u, v) => { const p = BAYIN(u, v); p[0] *= s; return p }, SH.bayFwd, SH.bayAft, 48, 0.5, 1, 8, { core: (u) => [0, PY(380), PZ(u)], inward: true }), M.liner)
    // sill longeron top: the strip between the outer skin and the liner at the hinge line
    const sl = surf((u, v) => [s * (SH.halfW - inset + inset * v) * IN, PY(SH.sill), PZ(u)], SH.bayFwd, SH.bayAft, 24, 0, 1, 2, { core: (u) => [0, PY(300), PZ(u)] })
    add(bay, `Sill longeron (${s > 0 ? 'left' : 'right'})`, sl, M.sill)
    // the 13 door hinge fittings along the sill [S count, E spacing]
    for (let i = 0; i < 13; i++) {
      const xo = SH.bayFwd + 12 + i * (SH.bayAft - SH.bayFwd - 24) / 12
      add(bay, 'Door hinge fitting', new T.BoxGeometry(0.06, 0.1, 0.18), M.sill, [s * (SH.halfW - 1.2) * IN, PY(SH.sill) + 0.05, PZ(xo)])
    }
    // longeron trunnion sill fittings (rails) every 0.1 m are a texture job; a run of bridge fittings is modelled
    for (const xo of [700, 820, 1000, 1150, 1250]) add(bay, 'Longeron bridge fitting', new T.BoxGeometry(0.14, 0.22, 0.3), M.alDark, [s * (SH.halfW - inset - 2.5) * IN, PY(SH.sill) - 0.11, PZ(xo)])
  }
  // forward bulkhead (Xo 582, aft wall of the crew cabin, with the two aft-viewing windows) and aft bulkhead (Xo 1307):
  // flat walls filling the door envelope above the floor
  const bulk = (xo, name, face) => {
    const s0 = sec(xo), sh = new T.Shape(), w = SH.halfW - inset
    sh.moveTo(-w * IN, PY(SH.bayFloor)); sh.lineTo(w * IN, PY(SH.bayFloor)); sh.lineTo(w * IN, PY(SH.sill))
    for (let i = 0; i <= 40; i++) { const [x, z] = secPt(s0, 2 + i / 40); sh.lineTo(Math.max(0, x - inset) * IN, PY(Math.min(z - inset, 600))) }
    for (let i = 40; i >= 0; i--) { const [x, z] = secPt(s0, 2 + i / 40); sh.lineTo(-Math.max(0, x - inset) * IN, PY(Math.min(z - inset, 600))) }
    sh.closePath()
    const g = new T.ShapeGeometry(sh, 24)
    if (face < 0) g.rotateY(PI)
    return add(bay, name, g, xo < 1000 ? M.liner : M.liner, [0, 0, PZ(xo)])
  }
  bulk(SH.bayFwd + 0.4, 'Forward payload bay bulkhead (Xo 582)', -1)
  bulk(SH.bayAft - 0.4, 'Aft payload bay bulkhead (Xo 1307)', 1)
  // aft flight-deck windows in the forward bulkhead [S two, E place]
  for (const s of sides) {
    const wz = PZ(SH.bayFwd + 0.4) - 0.006
    const pane = add(bay, `Aft viewing window (${s > 0 ? 'left' : 'right'})`, new T.PlaneGeometry(0.36, 0.3), M.glass, [s * 0.3, PY(470), wz])
    pane.rotation.y = PI
    const fr = add(bay, 'Aft viewing window retainer', new T.TorusGeometry(0.22, 0.02, 4, 4), M.frame, [s * 0.3, PY(470), wz - 0.004])
    fr.rotation.z = PI / 4; fr.scale.set(1.05, 0.9, 1)
  }

  // ============================================================================ payload bay doors and radiators
  const doors = []
  const doorPts = (xo, ph, off) => {
    // door surface point: upper quadrant of the mid-fuselage section at angle parameter ph (0 hinge .. 1 centreline), pushed in by off inches
    const s0 = sec(SH.bayFwd + 1), [x, z] = secPt(s0, 2 + ph)
    const nx = x / (s0.wc ** 2), nz = (z - s0.zs) / ((s0.zt - s0.zs) ** 2), l = Math.hypot(nx, nz) || 1
    return [x - off * nx / l, z - off * nz / l]
  }
  const radiatorPivots = []
  for (const s of sides) {
    const lab = s > 0 ? 'left' : 'right'
    const hinge = V3(s * SH.halfW * IN, PY(SH.sill), 0)
    const pv = pivot(root, `payload_bay_door_${lab}`, hinge.toArray(), [0, 0, 1])
    G[`door_${lab}`] = pv
    const D = (off) => (u, v) => { const [x, z] = doorPts(u, v, off); return [s * x * IN, PY(z), PZ(u)] }
    const dcore = (u) => [0, PY(410), PZ(u)]
    // five segments per door joined by expansion joints [S]
    const seg = (SH.bayAft - SH.bayFwd) / 5
    for (let k = 0; k < 5; k++) {
      const x0 = SH.bayFwd + k * seg + (k ? 0.3 : 0), x1 = SH.bayFwd + (k + 1) * seg - (k < 4 ? 0.3 : 0)
      into(pv, add(root, `Door ${lab} segment ${k + 1} outer skin (FRSI)`, surf(D(0), x0, x1, 18, 0, 1, 28, { core: dcore }), M.frsi))
      into(pv, add(root, `Door ${lab} segment ${k + 1} inner face`, surf(D(4), x0, x1, 12, 0, 1, 20, { core: dcore, inward: true }), M.doorIn))
      // end faces
      for (const xo of [x0, x1]) into(pv, add(root, `Door ${lab} segment ${k + 1} frame`, surf((u, v) => { const [x, z] = doorPts(xo, u, v * 4); return [s * x * IN, PY(z), PZ(xo)] }, 0, 1, 20, 0, 1, 1, { core: () => [0, PY(410), PZ(xo) + (xo === x0 ? 2 : -2)] }), M.doorIn))
      if (k < 4) into(pv, add(root, `Door ${lab} expansion joint ${k + 1}`, surf(D(-0.1), x1 - 0.2, x1 + 0.9, 1, 0, 1, 24, { core: dcore }), M.seal))
    }
    // hinge edge and centreline edge
    into(pv, add(root, `Door ${lab} hinge edge`, surf((u, v) => { const [x, z] = doorPts(u, 0, v * 4); return [s * x * IN, PY(z), PZ(u)] }, SH.bayFwd, SH.bayAft, 8, 0, 1, 1, { core: (u) => [0, PY(500), PZ(u)] }), M.doorIn))
    into(pv, add(root, `Door ${lab} centreline edge (seal)`, surf((u, v) => { const [x, z] = doorPts(u, 1, v * 4); return [s * Math.max(x, 0.05) * IN, PY(z), PZ(u)] }, SH.bayFwd, SH.bayAft, 8, 0, 1, 1, { core: (u) => [-s * 2, PY(480), PZ(u)] }), M.seal))
    // radiators: 4 per door, 15 ft each; the forward two deploy 35.5 deg about their hinge-side edge [S count/angle, E hinge]
    const radX = [[SH.bayFwd + 2, SH.bayFwd + 181], [SH.bayFwd + 182, SH.bayFwd + 361], [SH.bayFwd + 362, SH.bayFwd + 541], [SH.bayFwd + 542, SH.bayAft - 4]]
    const ph0 = 0.06, ph1 = 0.93
    radX.forEach(([x0, x1], k) => {
      const deploy = k < 2
      const Rf = (off) => (u, v) => { const [x, z] = doorPts(u, v, 4.4 + off); return [s * x * IN, PY(z), PZ(u)] }
      const name = `Radiator panel ${k + 1} (${lab}, ${deploy ? 'deployable' : 'fixed'})`
      const mk = (parent) => {
        const out = []
        out.push(add(parent, `${name} face`, surf(Rf(0), x0, x1, 16, ph0, ph1, 18, { core: dcore, inward: true }), M.radiator))
        out.push(add(parent, `${name} back`, surf(Rf(1.0), x0, x1, 8, ph0, ph1, 10, { core: dcore }), M.radiator))
        for (const [v, nm] of [[ph0, 'hinge edge'], [ph1, 'free edge']]) out.push(add(parent, `${name} ${nm}`, surf((u, w) => { const [x, z] = doorPts(u, v, 4.4 + w); return [s * x * IN, PY(z), PZ(u)] }, x0, x1, 4, 0, 1, 1, { core: (u) => [s * 300, PY(410), PZ(u)] }), M.doorIn))
        return out
      }
      if (deploy) {
        const [hx, hz] = doorPts(0, ph0, 4.4)
        const rp = pivot(root, `radiator_${k + 1}_${lab}`, [s * hx * IN, PY(hz), PZ((x0 + x1) / 2)], [0, 0, 1])
        for (const m of mk(root)) into(rp, m)
        // hinge brackets and the latch fittings
        for (let i = 0; i < 4; i++) into(pv, add(root, 'Radiator hinge bracket', new T.BoxGeometry(0.05, 0.05, 0.12), M.sill, [s * (hx - 0.7) * IN, PY(hz - 0.5), PZ(x0 + 10 + i * (x1 - x0 - 20) / 3)]))
        into(pv, rp)
        radiatorPivots.push({ pv: rp, s })
      } else for (const m of mk(root)) into(pv, m)
    })
    doors.push({ pv, s })
  }

  // ============================================================================ wings, elevons
  const wg = grp('wings', 'Wings')
  const elevons = []
  for (const s of sides) {
    const lab = s > 0 ? 'left' : 'right'
    const F = WING(s), wc = wingCore(s)
    const core = (y) => wc(y)
    const WS = (name, mat, yA, yB, ny, gA, gB, ng, o = {}) => add(wg, name, surf(F, yA, yB, ny, gA, gB, ng, { core, du: 0.05, dv: 0.0005, ...o }), mat)
    // the chord parameter g runs over the fixed wing only (to the elevon hinge line)
    const gH = (y) => gOfF(wHinge(y))
    const gR = (y) => gOfF(18 / (wTE(y) - wLE(y))), gB = (y) => gOfF(30 / (wTE(y) - wLE(y))), gL = (y) => gOfF(0.22)
    // inner panel (glove, y 95-175): black LE tiles, lower black, upper LRSI then FRSI
    WS(`Wing glove lower surface (HRSI, ${lab})`, M.hrsi, W.yRoot, W.yBreak, 20, (y) => -gH(y), 0, 60)
    WS(`Wing glove upper leading edge (HRSI, ${lab})`, M.hrsi, W.yRoot, W.yBreak, 20, 0, gB, 10)
    WS(`Wing glove upper surface (LRSI, ${lab})`, M.lrsi, W.yRoot, W.yBreak, 20, gB, gL, 16)
    WS(`Wing glove upper surface aft (FRSI, ${lab})`, M.frsi, W.yRoot, W.yBreak, 20, gL, gH, 30)
    // outer panel (y 175-468): RCC leading edge (22 panels), black band, LRSI, FRSI
    const yo = [W.yBreak, W.yTip - 0.01]
    WS(`Wing leading edge (RCC, ${lab})`, M.rcc, yo[0], yo[1], 70, (y) => -gR(y), gR, 16, { du: 0.02 })
    WS(`Wing lower surface (HRSI, ${lab})`, M.hrsi, yo[0], yo[1], 70, (y) => -gH(y), (y) => -gR(y), 50)
    WS(`Wing upper surface behind the RCC (HRSI, ${lab})`, M.hrsi, yo[0], yo[1], 70, gR, gB, 6)
    WS(`Wing upper surface forward (LRSI, ${lab})`, M.lrsi, yo[0], yo[1], 70, gB, gL, 14)
    WS(`Wing upper surface (FRSI, ${lab})`, M.frsi, yo[0], yo[1], 70, gL, gH, 30)
    // RCC panel joints (T-seals) as dark lines: 22 panels from the break to the tip [S count]
    for (let i = 1; i < 22; i++) {
      const y = W.yBreak + (W.yTip - 16 - W.yBreak) * i / 22
      const pts = Array.from({ length: 13 }, (_, k) => [y, -gR(y) + 2 * gR(y) * k / 12])
      add(wg, 'RCC T-seal', ribbon(F, pts, 0.02, { off: 0.003, loop: false, core: (u) => wc(u) }), M.rcsRim)
    }
    // the cove wall (fixed wing trailing edge) at the hinge line
    add(wg, `Wing trailing edge cove (${lab})`, surf((y, k) => { const f = wHinge(y), lo = wingPt(s, y, f, -1), up = wingPt(s, y, f, 1); return [lo[0], lo[1] + (up[1] - lo[1]) * k, lo[2]] }, W.yRoot, W.yTip - 0.5, 40, 0, 1, 2, { core: (y) => { const p = wingPt(s, y, 0.3, 1); return [p[0], p[1], p[2] + 5] } }), M.hrsi)
    // the wing root joint fairing strip (gap filler) along the body side
    // elevons: inboard and outboard, pivots on the hinge line (mid-thickness) [S 4 elevons, E chord]
    for (const [k, [y0, y1]] of [[0, [W.elevon[0], W.elevon[1] - 0.6]], [1, [W.elevon[1] + 0.6, W.elevon[2]]]]) {
      const nm = `elevon_${k ? 'outboard' : 'inboard'}_${lab}`
      const hp = (y) => { const f = wHinge(y), lo = wingPt(s, y, f, -1), up = wingPt(s, y, f, 1); return V3(lo[0], (lo[1] + up[1]) / 2, lo[2]) }
      const a = hp(y0), b = hp(y1), axis = b.clone().sub(a).normalize().multiplyScalar(-s) // + = trailing edge down
      const pv = pivot(wg, nm, a.toArray(), axis.toArray())
      const E = (up) => (y, r) => { const f = wHinge(y) + (1 - wHinge(y)) * r; return wingPt(s, y, Math.min(f, 0.9995), up) }
      const ecore = (y) => { const p = hp(y); return [p.x, p.y, p.z + 0.3] }
      const parts = [
        add(wg, `Elevon ${k ? 'outboard' : 'inboard'} upper (LRSI, ${lab})`, surf(E(1), y0, y1, 16, 0, 1, 8, { core: (y) => { const p = hp(y); return [p.x, p.y - 1, p.z] } }), M.lrsi),
        add(wg, `Elevon ${k ? 'outboard' : 'inboard'} lower (HRSI, ${lab})`, surf(E(-1), y0, y1, 16, 0, 1, 8, { core: (y) => { const p = hp(y); return [p.x, p.y + 1, p.z] } }), M.hrsi),
        add(wg, `Elevon ${k ? 'outboard' : 'inboard'} nose (${lab})`, surf((y, r) => { const f = wHinge(y), lo = wingPt(s, y, f, -1), up = wingPt(s, y, f, 1); return [lo[0], lo[1] + (up[1] - lo[1]) * r, lo[2] - 0.004] }, y0, y1, 8, 0, 1, 2, { core: ecore, inward: true }), M.hrsi),
        add(wg, `Elevon ${k ? 'outboard' : 'inboard'} trailing edge (${lab})`, surf((y, r) => { const lo = wingPt(s, y, 0.9995, -1), up = wingPt(s, y, 0.9995, 1); return [lo[0], lo[1] + (up[1] - lo[1]) * r, lo[2]] }, y0, y1, 8, 0, 1, 1, { core: ecore }), M.hrsi),
      ]
      for (const yy of [y0, y1]) parts.push(add(wg, `Elevon ${k ? 'outboard' : 'inboard'} end (${lab})`, surf((r, up) => { const f = wHinge(yy) + (1 - wHinge(yy)) * r, lo = wingPt(s, yy, Math.min(f, 0.9995), -1), u2 = wingPt(s, yy, Math.min(f, 0.9995), 1); return [lo[0], lo[1] + (u2[1] - lo[1]) * up, lo[2]] }, 0, 1, 8, 0, 1, 1, { core: () => { const p = hp(yy); return [p.x - s * (yy === y0 ? -1 : 1), p.y, p.z] } }), M.hrsi))
      for (const p of parts) into(pv, p)
      elevons.push({ pv, axis: axis.clone(), s })
    }
    // the fixed wing aft of the hinge where there is no elevon (root and tip strips)
    for (const [y0, y1] of [[W.yRoot, W.elevon[0]], [W.elevon[2], W.yTip - 0.5]]) {
      const E = (up) => (y, r) => wingPt(s, y, Math.min(wHinge(y) + (1 - wHinge(y)) * r, 0.9995), up)
      add(wg, `Wing trailing edge fixed strip upper (${lab})`, surf(E(1), y0, y1, 4, 0, 1, 6, { core: (y) => { const p = wingPt(s, y, 0.9, 1); return [p[0], p[1] - 1, p[2]] } }), M.lrsi)
      add(wg, `Wing trailing edge fixed strip lower (${lab})`, surf(E(-1), y0, y1, 4, 0, 1, 6, { core: (y) => { const p = wingPt(s, y, 0.9, -1); return [p[0], p[1] + 1, p[2]] } }), M.hrsi)
    }
    // elevon split seal at the middle and the tip cap
    add(wg, `Wing tip (${lab})`, surf((g2, k) => { const f = fOfG(g2), lo = wingPt(s, W.yTip - 0.5, f, -1), up = wingPt(s, W.yTip - 0.5, f, 1); return [lo[0], lo[1] + (up[1] - lo[1]) * k, lo[2]] }, 0, 1, 24, 0, 1, 1, { core: () => { const p = wingPt(s, W.yTip - 30, 0.3, 1); return [p[0], p[1], p[2]] } }), M.rcc)
    // decals on the upper surface: port "USA" over the flag, starboard the worm over "Atlantis" (tops outboard) [S/E]
    const dec = (name, mat, y0, y1, f0, f1, flipU) => {
      const geo = offsetGeo(surf((y, f) => wingPt(s, y, f, 1), y0, y1, 12, f0, f1, 12, { core: (y) => { const p = wingPt(s, y, 0.3, 1); return [p[0], p[1] - 2, p[2]] } }), 0.004)
      // uv: u along the chord (reading direction), v spanwise (letter tops outboard)
      const uv = geo.attributes.uv
      for (let i = 0; i < uv.count; i++) { const sv = uv.getX(i), rv = uv.getY(i); uv.setXY(i, flipU ? 1 - rv : rv, sv) }
      add(wg, name, geo, mat)
    }
    if (s > 0) {
      dec('Wing marking: USA', M.decals.usa, 345, 425, 0.3, 0.72, true)
      dec('Wing marking: US flag', M.decals.flag, 238, 330, 0.24, 0.68, true)
    } else {
      dec('Wing marking: NASA worm', M.decals.worm, 360, 420, 0.24, 0.72, false)
      dec('Wing marking: Atlantis', M.decals.nameWing, 262, 330, 0.12, 0.84, false)
    }
  }
  // fuselage name, both sides behind the cockpit (reads nose -> tail on the left, tail -> nose on the right) [S/E]
  for (const s of sides) {
    const x0 = 482, x1 = 576, z0 = 383, z1 = 404
    const geo = offsetGeo(surf((u, v) => FUS(u, s * v), x0, x1, 16, aAtZo(470, z0), aAtZo(470, z1), 4, { core: (u) => fcore(u) }), 0.004)
    if (s < 0) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)) }
    add(fu, `Fuselage marking: Atlantis (${s > 0 ? 'left' : 'right'})`, geo, M.decals.nameSide)
    const side = (name, mat, x0, x1, z0, z1, xs = 470) => {
      const xm = (x0 + x1) / 2
      const g = offsetGeo(surf((u, v) => FUS(u, s * v), x0, x1, 12, aAtZo(xm, z0), aAtZo(xm, z1), 4, { core: (u) => fcore(u) }), 0.004)
      if (s < 0) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)) }
      return add(fu, name, g, mat)
    }
    // the flag reads with its canton forward on both sides (hoist toward the nose) [E]
    const fl = side(`Fuselage marking: US flag (${s > 0 ? 'left' : 'right'})`, M.decals.flag, s > 0 ? 1060 : 1060, 1100, 362, 383)
    if (s < 0) { const uv = fl.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)) } // right side: mirrored flag, canton forward
    if (s > 0) {
      side('Fuselage marking: United States (left)', M.decals.unitedStates, 1106, 1250, 362, 385)
    } else {
      side('Fuselage marking: United States (right)', M.decals.unitedStates, 910, 1054, 362, 385)
    }
    side(`Fuselage marking: NASA worm (${s > 0 ? 'left' : 'right'})`, M.decals.wormSide, 1218, 1290, 392, 405)
    // vent doors along the mid-fuselage side (black squares) [E from photos]
    for (let i = 0; i < 9; i++) {
      const xo = 640 + i * 72
      const g = offsetGeo(surf((u, v) => FUS(u, s * v), xo, xo + 7, 2, aAtZo(xo, 398), aAtZo(xo, 403), 2, { core: (u) => fcore(u) }), 0.003)
      add(fu, 'Vent door (black)', g, M.gapline)
    }
  }

  // ============================================================================ vertical tail, rudder / speed brake
  const tg = grp('tail', 'Vertical tail')
  {
    const core = (h) => tailCore(h)
    const h0 = 520 - TL.rootZ, h1 = TL.height - 0.3, [r0, r1] = TL.rud
    const gHt = gOfF(TL.hinge), gHb = gOfF(TL.hinge - 0.05), gLE = (h) => gOfF(26 / (tTE(h) - tLE(h)))
    const TS = (name, mat, hA, hB, nh, gA, gB, ng) => add(tg, name, surf(TAIL, hA, hB, nh, gA, gB, ng, { core, dv: 0.0005 }), mat)
    TS('Fin leading edge (LRSI)', M.lrsi, h0, h1, 40, (h) => -gLE(h), gLE, 16)
    for (const s of sides) {
      const lab = s > 0 ? 'left' : 'right'
      TS(`Fin side (LRSI, ${lab})`, M.lrsi, h0, h1, 40, s > 0 ? gLE : -gHb, s > 0 ? gHb : (h) => -gLE(h), 30)
      TS(`Fin hinge-line band (HRSI, ${lab})`, M.hrsi, h0, h1, 40, s > 0 ? gHb : -gHt, s > 0 ? gHt : -gHb, 4)
      // below and above the rudder the fixed fin runs to the trailing edge
      TS(`Fin root aft (LRSI, ${lab})`, M.lrsi, h0, r0, 4, s > 0 ? gHt : -1, s > 0 ? 1 : -gHt, 12)
      TS(`Fin tip aft (LRSI, ${lab})`, M.lrsi, r1, h1, 4, s > 0 ? gHt : -1, s > 0 ? 1 : -gHt, 12)
    }
    // tip cap
    add(tg, 'Fin tip', surf((g2, k) => { const f = fOfG(g2), a = tailPt(h1, f, -1), b = tailPt(h1, f, 1); return [a[0] + (b[0] - a[0]) * k, a[1], a[2]] }, 0, 1, 20, 0, 1, 1, { core: () => tailCore(h1 - 20) }), M.lrsi)
    // rudder / speed brake: two halves (left, right), hinge at 60 % chord, split along the fin plane [S, E hinge]
    const hp = (h) => { const p = tailPt(h, TL.hinge, 1); return V3(0, p[1], p[2]) }
    const A0 = hp(r0), A1 = hp(r1), axis = A1.clone().sub(A0).normalize()
    // cut faces of the fixed fin at the rudder ends
    for (const h of [r0, r1]) add(tg, 'Fin cut face at the rudder end', surf((r, k) => { const f = TL.hinge + (1 - TL.hinge) * r, a = tailPt(h, Math.min(f, 0.999), -1), b = tailPt(h, Math.min(f, 0.999), 1); return [a[0] + (b[0] - a[0]) * k, a[1], a[2]] }, 0, 1, 8, 0, 1, 1, { core: () => { const p = hp(h); return [0, p.y + (h === r0 ? 1 : -1), p.z] } }), M.lrsi)
    add(tg, 'Fin hinge-line cove', surf((h, k) => { const a = tailPt(h, TL.hinge, -1), b = tailPt(h, TL.hinge, 1); return [a[0] + (b[0] - a[0]) * k, a[1], a[2]] }, r0, r1, 20, 0, 1, 2, { core: (h) => { const p = hp(h); return [0, p.y, p.z + 1] } }), M.seal)
    G.rudder = []
    for (const s of sides) {
      const lab = s > 0 ? 'left' : 'right'
      const pv = pivot(tg, `rudder_speedbrake_${lab}`, A0.toArray(), axis.toArray())
      const R = (h, r) => tailPt(h, Math.min(TL.hinge + (1 - TL.hinge) * r, 0.999), s)
      const parts = [
        add(tg, `Rudder/speed brake ${lab} skin (LRSI)`, surf(R, r0 + 0.4, r1 - 0.4, 30, 0, 0.72, 10, { core: (h) => [-s, hp(h).y, hp(h).z] }), M.lrsi),
        add(tg, `Rudder/speed brake ${lab} trailing band (HRSI)`, surf(R, r0 + 0.4, r1 - 0.4, 30, 0.72, 1, 4, { core: (h) => [-s, hp(h).y, hp(h).z] }), M.hrsi),
        add(tg, `Rudder/speed brake ${lab} inner face`, surf((h, r) => { const p = R(h, r); return [s * 0.002, p[1], p[2]] }, r0 + 0.4, r1 - 0.4, 12, 0, 1, 6, { core: (h) => [s, hp(h).y, hp(h).z] }), M.doorIn),
        add(tg, `Rudder/speed brake ${lab} trailing edge (HRSI)`, surf((h, k) => { const p = R(h, 1); return [s * (0.002 + (Math.abs(p[0]) - 0.002) * k), p[1], p[2]] }, r0 + 0.4, r1 - 0.4, 12, 0, 1, 1, { core: (h) => [s * 0.1, hp(h).y, hp(h).z + 2] }), M.hrsi),
      ]
      for (const h of [r0 + 0.4, r1 - 0.4]) parts.push(add(tg, `Rudder/speed brake ${lab} end`, surf((r, k) => { const p = R(h, r); return [s * (0.002 + (Math.abs(p[0]) - 0.002) * k), p[1], p[2]] }, 0, 1, 8, 0, 1, 1, { core: () => [s * 0.1, hp(h).y + (h < 100 ? 1 : -1), hp(h).z - 1] }), M.lrsi))
      for (const p of parts) into(pv, p)
      G.rudder.push({ pv, s, axis: axis.clone() })
    }
  }

  // ============================================================================ body flap
  {
    const bf = SH.bodyFlap
    const pv = pivot(root, 'body_flap', [0, PY(bf.z[1] - 4), PZ(bf.hinge)], [1, 0, 0])
    const sh = new T.Shape()
    // profile in (z, y) relative to the hinge (aft = -z): lower surface flat, upper sloping to a 4 in trailing edge
    sh.moveTo(0, PY(bf.z[0]) - PY(bf.z[1] - 4))
    sh.lineTo(-bf.chord * IN, PY(bf.z[0] + 1) - PY(bf.z[1] - 4))
    sh.lineTo(-bf.chord * IN, PY(bf.z[0] + 5) - PY(bf.z[1] - 4))
    sh.lineTo(0, PY(bf.z[1]) - PY(bf.z[1] - 4))
    sh.closePath()
    const geo = new T.ExtrudeGeometry(sh, { depth: 2 * bf.half * IN, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 4 })
    geo.translate(0, 0, -bf.half * IN); geo.rotateY(-PI / 2) // extrude along x; profile x -> z (aft = -z)
    const m = add(root, 'Body flap (HRSI)', geo, M.hrsi, [0, PY(bf.z[1] - 4), PZ(bf.hinge) + 0.02])
    into(pv, m)
    pivots.bodyFlap = pv
  }

  // ============================================================================ OMS / RCS pods, OMS engines
  const pods = grp('oms', 'OMS/RCS pods')
  const omsPivots = []
  for (const s of sides) {
    const lab = s > 0 ? 'left' : 'right'
    const F = (xo, psi) => podPt(s, xo, psi)
    const core = (xo) => [s * OM.y * IN, PY(podC(xo)), PZ(xo)]
    const PS = (name, mat, x0, x1, nx, p0, p1, np) => add(pods, name, surf(F, x0, x1, nx, p0, p1, np, { core, du: 0.05, dv: 0.002, uMap: x0 === OM.x[0] ? (t) => t * t : null }), mat)
    PS(`OMS pod nose (LRSI, ${lab})`, M.lrsi, OM.x[0], 1338, 16, 0, PI * 2, 64)
    PS(`OMS pod (LRSI, ${lab})`, M.lrsi, 1338, 1462, 30, 0, PI * 2, 64)
    PS(`OMS pod RCS housing (HRSI, ${lab})`, M.hrsi, 1462, OM.x[1], 14, 0, PI * 0.62, 22)
    PS(`OMS pod aft upper (LRSI, ${lab})`, M.lrsi, 1462, OM.x[1], 14, PI * 0.62, PI * 2, 44)
    // aft closeout
    const aft = surf((r, psi) => { const p = podPt(s, OM.x[1], psi), c = V3(s * OM.y * IN, PY(podC(OM.x[1])), PZ(OM.x[1])); return [c.x + (p[0] - c.x) * r, c.y + (p[1] - c.y) * r, c.z] }, 0, 1, 6, 0, PI * 2, 48, { core: () => [s * OM.y * IN, PY(podC(OM.x[1])), PZ(OM.x[1]) + 1] })
    add(pods, `OMS pod aft closeout (${lab})`, aft, M.hrsi)
    // aft RCS: 12 primary + 2 vernier per pod [S count, M layout]: side-firing on the outboard face, down-firing, up-firing, aft-firing
    for (let i = 0; i < 4; i++) portOn(F, core, 1478 + i * 9, PI * 0.5, 0.075, `Aft RCS side thruster ${i + 1} (${lab})`, pods)
    for (let i = 0; i < 3; i++) portOn(F, core, 1484 + i * 10, PI * 0.18, 0.075, `Aft RCS down thruster ${i + 1} (${lab})`, pods)
    for (let i = 0; i < 3; i++) portOn(F, core, 1484 + i * 10, PI * 0.93, 0.075, `Aft RCS up thruster ${i + 1} (${lab})`, pods)
    portOn(F, core, 1500, PI * 0.35, 0.04, `Aft RCS vernier (${lab})`, pods)
    for (const k of [0, 1]) {
      const c = add(pods, `Aft RCS aft thruster ${k + 1} (${lab})`, lathe([[0.06, -0.05], [0.075, 0.004], [0.095, 0.004], [0.1, 0]], 20), M.rcsPort, [s * (OM.y + 26) * IN, PY(podC(OM.x[1])) - (k ? 0.75 : 0.45), PZ(OM.x[1]) - 0.002])
      c.rotation.x = -PI / 2
    }
    // OMS engine: gimbal at the pod's aft face; 6000 lbf, columbium nozzle [S], exit 1.14 m [E]
    const gAt = V3(s * (OM.y - 4) * IN, PY(podC(OM.x[1]) + 6), PZ(OM.gimbal) + 0.25)
    const pv = pivot(pods, `oms_engine_${lab}`, gAt.toArray(), [1, 0, 0])
    const eng = new T.Group(); eng.name = `OMS engine (${lab})`
    // nozzle along -z, canted 6.5 deg outboard and 15.8 deg up at null [E]
    eng.quaternion.setFromUnitVectors(Yv, V3(s * Math.sin(6.5 * D2R), Math.sin(15.8 * D2R), -1).normalize())
    pv.add(eng)
    const prof = [[0.17, -0.25], [0.16, 0], [0.12, 0.18], [0.14, 0.32], [0.26, 0.6], [0.38, 1.0], [0.48, 1.4], [OM.exitR, OM.len]]
    const nz = new T.Mesh(lathe(prof, 48), M.omsNozzle); nz.name = 'OMS nozzle (outer)'; eng.add(nz)
    const ni = new T.Mesh(lathe(prof.map(([r, y]) => [r - 0.01, y]), 48), M.omsIn); ni.name = 'OMS nozzle (inner)'; eng.add(ni)
    const lip = new T.Mesh(new T.TorusGeometry(OM.exitR - 0.005, 0.012, 6, 48).rotateX(PI / 2), M.omsNozzle); lip.name = 'OMS nozzle exit lip'; lip.position.y = OM.len; eng.add(lip)
    const boot = add(pods, `OMS engine heat shield (${lab})`, lathe([[0.2, 0], [0.42, 0.0], [0.42, 0.01]], 32), M.boot, [gAt.x, gAt.y, PZ(OM.x[1]) - 0.004])
    boot.rotation.x = -PI / 2
    omsPivots.push(pv)
  }

  // ============================================================================ SSMEs
  const eg = grp('ssme', 'Main engines (SSME)')
  const ssmePivots = []
  for (const e of ENG) {
    const pv = pivot(eg, `ssme_${e.id}_gimbal`, e.g0.toArray(), [1, 0, 0])
    const en = new T.Group(); en.name = `SSME ${e.id}`
    en.quaternion.setFromUnitVectors(Yv, e.d)
    pv.add(en)
    // bell: throat at 1.0 m, exit 1.15 m radius at 4.24 m (77.5:1) [S ratio/length, E contour]
    const bell = []
    for (let i = 0; i <= 40; i++) { const t = i / 40, y = 1.2 + (SH.ssmeLen - 1.2) * t; bell.push([0.3 + (SH.ssmeExitR - 0.3) * Math.pow(t, 0.68), y]) }
    const chamber = [[0.24, 0.3], [0.24, 0.62], [0.17, 0.82], [0.131, 0.92], [0.2, 1.05]]
    const outer = new T.Mesh(lathe([...chamber, ...bell], 72), M.ssmeTubes); outer.name = `SSME ${e.id} nozzle (outer)`; en.add(outer)
    const inner = new T.Mesh(lathe(bell.map(([r, y]) => [r - 0.012, y]), 72), M.ssmeIn); inner.name = `SSME ${e.id} nozzle (inner)`; en.add(inner)
    // coolant manifold at the exit, three hatband stiffeners, the steerhorn feed duct [S features, E sizes]
    const rAt = (y) => { let r = bell[0][0]; for (const [rr, yy] of bell) if (yy <= y) r = rr; return r }
    const ex = new T.Mesh(new T.TorusGeometry(SH.ssmeExitR + 0.02, 0.045, 10, 72).rotateX(PI / 2), M.ssmeManifold); ex.name = `SSME ${e.id} nozzle exit manifold`; ex.position.y = SH.ssmeLen - 0.03; en.add(ex)
    for (const y of [2.45, 3.05, 3.6]) { const hb = new T.Mesh(new T.TorusGeometry(rAt(y) + 0.012, 0.016, 6, 72).rotateX(PI / 2), M.ssmeRing); hb.name = `SSME ${e.id} hatband`; hb.position.y = y; en.add(hb) }
    const crv = new T.CatmullRomCurve3([V3(0.33, 1.0, 0), V3(0.6, 1.6, 0.05), V3(rAt(2.3) + 0.12, 2.3, 0.08), V3(rAt(3.0) + 0.1, 3.0, 0.1), V3(rAt(3.9) + 0.1, 3.9, 0.12), V3(SH.ssmeExitR + 0.06, SH.ssmeLen - 0.05, 0.12)])
    const sh = new T.Mesh(new T.TubeGeometry(crv, 40, 0.05, 10, false), M.ssmeManifold); sh.name = `SSME ${e.id} steerhorn / drain line`; en.add(sh)
    // engine-mounted heat shield (flexible blanket) between the bell and the base opening
    const tb = e.tBase
    const boot = new T.Mesh(lathe([[rAt(tb + 0.2) + 0.012, tb + 0.2], [rAt(tb) + 0.1, tb + 0.06], [1.04, tb], [1.04, tb - 0.03]], 48), M.boot); boot.name = `SSME ${e.id} heat shield blanket`; en.add(boot)
    ssmePivots.push(pv)
  }

  // ============================================================================ Orbiter Docking System
  let apas = null
  if (opts.ods !== false) {
    const od = grp('ods', 'Orbiter Docking System')
    const O = SH.ods
    const zc = PZ(O.xo), yb = PY(O.zo0), yt = PY(O.zo1)
    // external airlock: 1.6 m cylinder, white blanket, aluminium rings, hatches fore and aft [S/E]
    add(od, 'External airlock (thermal blanket)', lathe([[O.rAirlock, yb], [O.rAirlock, yt]], 64), M.mli, [0, 0, zc])
    for (const y of [yb + 0.05, (yb + yt) / 2, yt - 0.05]) add(od, 'External airlock ring frame', new T.TorusGeometry(O.rAirlock + 0.01, 0.025, 8, 64).rotateX(PI / 2), M.al, [0, y, zc])
    add(od, 'External airlock top bulkhead', new T.CircleGeometry(O.rAirlock, 48).rotateX(-PI / 2), M.al, [0, yt, zc])
    for (const [k, dir] of [[0, 1], [1, -1]]) {
      const ring = add(od, `External airlock hatch ring (${k ? 'aft, to the tunnel adapter' : 'forward, to the mid-deck'})`, new T.TorusGeometry(0.5, 0.035, 8, 48), M.al, [0, PY(352), zc + dir * (O.rAirlock + 0.02)])
      ring.rotation.y = 0
    }
    // mid-deck connector: a short tube from the bulkhead to the airlock
    const conn = add(od, 'Airlock to mid-deck connector', new T.CylinderGeometry(0.52, 0.52, PZ(SH.bayFwd) - (zc + O.rAirlock) + 0.06, 32), M.mli, [0, PY(352), (PZ(SH.bayFwd) + zc + O.rAirlock) / 2])
    conn.rotation.x = PI / 2
    // docking base: a square box on the airlock, truss struts to the sill longerons and the keel [S/E]
    const [b0, b1] = O.base.map(PY)
    add(od, 'Docking base', new T.BoxGeometry(1.9, b1 - b0, 1.9), M.truss, [0, (b0 + b1) / 2, zc])
    add(od, 'Docking base adapter ring', lathe([[0.86, b1], [0.86, PY(O.face) + APAS.bodyBottom]], 48), M.al, [0, 0, zc])
    add(od, 'Docking base adapter flange', lathe([[0.6, PY(O.face) + APAS.bodyBottom], [0.86, PY(O.face) + APAS.bodyBottom]], 48), M.al, [0, 0, zc])
    const sillY = PY(SH.sill), sx = (SH.halfW - inset - 1) * IN
    for (const s of sides) {
      for (const dz of [-0.85, 0.85]) {
        tube(od, 'ODS truss strut', V3(s * 0.95, (b0 + b1) / 2, zc + dz), V3(s * sx, sillY - 0.08, zc + dz * 1.4), 0.05, M.truss, 12)
        tube(od, 'ODS truss diagonal', V3(s * 0.95, b0, zc + dz), V3(s * sx, sillY - 0.08, zc - dz * 0.3), 0.04, M.truss, 12)
      }
      add(od, 'ODS longeron fitting', new T.BoxGeometry(0.2, 0.2, 0.5), M.alDark, [s * (sx - 0.05), sillY - 0.12, zc])
      tube(od, 'ODS truss longeron', V3(s * (sx - 0.05), sillY - 0.08, zc - 1.25), V3(s * (sx - 0.05), sillY - 0.08, zc + 1.25), 0.06, M.truss, 12)
      // docking lights on the truss
      const lt = add(od, 'ODS docking light housing', new T.CylinderGeometry(0.08, 0.1, 0.14, 16), M.black, [s * 0.95, b1 + 0.07, zc + 0.95])
      add(od, 'ODS docking light lens', new T.CircleGeometry(0.075, 16).rotateX(-PI / 2), M.lamps.dock, [s * 0.95, b1 + 0.141, zc + 0.95])
    }
    add(od, 'Keel fitting', new T.BoxGeometry(0.4, PY(SH.bayFloor + 0.5) - PY(SH.bayFloor) + (yb - PY(SH.bayFloor)) + 0.02, 0.4), M.alDark, [0, (PY(SH.bayFloor) + yb) / 2, zc])
    // centreline camera on the docking base (looking up through the APAS)
    add(od, 'Centreline camera housing', new T.BoxGeometry(0.18, 0.16, 0.26), M.black, [0.7, b1 + 0.08, zc - 0.7])
    // APAS-89 on top; its capture ring pivot
    apas = apas89({ mat: M, ring: opts.apasRing ?? 0 })
    apas.group.position.set(0, PY(O.face), zc)
    od.add(apas.group)
    anchor('apas_face', od, V3(0, PY(O.face), zc))
    // tunnel adapter / Spacelab transfer tunnel: Ø 1.016 m, from the airlock aft hatch, a joggle up to the module axis [S/E]
    if (opts.spacelab !== false) {
      const SL = SH.spacelab
      const zr = (xo) => PZ(xo)
      const path = new T.CatmullRomCurve3([V3(0, PY(352), zc - O.rAirlock + 0.05), V3(0, PY(352), zr(720)), V3(0, PY(352), zr(900)), V3(0, PY(372), zr(945)), V3(0, PY(392), zr(985)), V3(0, PY(SL.zo), zr(SL.xo[0] + 12))], false, 'catmullrom', 0.2)
      add(od, 'Spacelab transfer tunnel (thermal blanket)', new T.TubeGeometry(path, 80, 0.508, 32, false), M.mli)
      for (let i = 1; i < 12; i++) { const t = i / 12, p = path.getPointAt(t), d = path.getTangentAt(t); const r = add(od, 'Tunnel flange ring', new T.TorusGeometry(0.52, 0.02, 6, 40), M.al); r.position.copy(p); r.quaternion.setFromUnitVectors(V3(0, 0, 1), d) }
      // support struts to the floor
      for (const xo of [760, 880]) tube(od, 'Tunnel support strut', V3(0, PY(352) - 0.5, zr(xo)), V3(0, PY(SH.bayFloor), zr(xo)), 0.05, M.truss, 10)
    }
  }
  // ============================================================================ Spacelab long module
  if (opts.spacelab !== false) {
    const sg = grp('spacelab', 'Spacelab long module')
    const SL = SH.spacelab, R = SL.R, yc = PY(SL.zo)
    const zA = PZ(SL.xo[0]), zB = PZ(SL.cyl[0]), zC = PZ(SL.cyl[1]), zD = PZ(SL.xo[1])
    // along -z; lathe axis = +y, so build then rotate
    const prof = [[0.55, zA], [R - 0.12, zB + 0.02], [R, zB], [R, zC], [R - 0.12, zC - 0.02], [0.9, zD]].map(([r, z]) => [r, -z])
    const body = add(sg, 'Spacelab module (white thermal blankets)', lathe(prof, 96), M.mli, [0, yc, 0])
    body.rotation.x = -PI / 2
    for (const z of [zB, (zB + zC) / 2, zC]) add(sg, 'Spacelab segment flange', new T.TorusGeometry(R + 0.012, 0.035, 8, 96), M.al, [0, yc, z])
    add(sg, 'Spacelab forward end cone cap', new T.CircleGeometry(0.56, 32), M.al, [0, yc, zA + 0.001])
    add(sg, 'Spacelab aft end cone cap', new T.CircleGeometry(0.9, 40).rotateY(PI), M.alDark, [0, yc, zD - 0.001])
    // top viewport and a few experiment fittings
    add(sg, 'Spacelab overhead viewport', new T.CylinderGeometry(0.2, 0.2, 0.06, 24), M.glass, [0, yc + R + 0.015, (zB + zC) / 2 + 0.6])
    add(sg, 'Spacelab viewport ring', new T.TorusGeometry(0.21, 0.03, 6, 24).rotateX(PI / 2), M.al, [0, yc + R + 0.04, (zB + zC) / 2 + 0.6])
    // longeron trunnions (2 per side) and the keel trunnion [S/E]
    for (const s of sides) for (const z of [zB - 0.3, zC + 0.3]) tube(sg, 'Spacelab longeron trunnion', V3(s * (R - 0.01), PY(SH.sill) - 0.1, z), V3(s * ((SH.halfW - inset) * IN - 0.01), PY(SH.sill) - 0.1, z), 0.05, M.al, 12)
    tube(sg, 'Spacelab keel trunnion', V3(0, yc - R + 0.01, (zB + zC) / 2), V3(0, PY(SH.bayFloor), (zB + zC) / 2), 0.06, M.al, 12)
  }
  // ============================================================================ RMS (stowed on the port sill), optional
  if (opts.rms) {
    const rg = grp('rms', 'Remote Manipulator System (stowed)')
    const x = (SH.halfW - inset - 8) * IN, y = PY(SH.sill) + 0.3
    const z0 = PZ(679)
    add(rg, 'RMS shoulder pedestal', new T.BoxGeometry(0.35, 0.35, 0.45), M.alDark, [x, y - 0.17, z0])
    const sy = pivot(rg, 'rms_shoulder_yaw', [x, y, z0], [0, 1, 0])
    const sp = pivot(sy, 'rms_shoulder_pitch', [0, 0.05, 0], [1, 0, 0])
    const seg = (parent, name, len, r, mat) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, len, 24), mat); m.name = name; m.rotation.x = PI / 2; m.position.z = -len / 2; parent.add(m); return m }
    seg(sp, 'RMS shoulder joint', 0.4, 0.2, M.rmsBoom)
    seg(sp, 'RMS upper arm boom', 6.37, 0.165, M.rmsBoom).position.z -= 0.4
    const el = pivot(sp, 'rms_elbow', [0, 0, -6.77], [1, 0, 0])
    seg(el, 'RMS elbow joint', 0.35, 0.19, M.rmsBoom)
    seg(el, 'RMS lower arm boom', 7.06, 0.165, M.rmsBoom).position.z -= 0.35
    const wp = pivot(el, 'rms_wrist_pitch', [0, 0, -7.41], [1, 0, 0])
    const wy = pivot(wp, 'rms_wrist_yaw', [0, 0, -0.3], [0, 1, 0])
    const wr = pivot(wy, 'rms_wrist_roll', [0, 0, -0.3], [0, 0, 1])
    seg(wp, 'RMS wrist pitch joint', 0.3, 0.18, M.rmsBoom)
    seg(wy, 'RMS wrist yaw joint', 0.3, 0.18, M.rmsBoom)
    seg(wr, 'RMS end effector', 0.6, 0.19, M.alDark)
    for (const z of [PZ(679) - 6.0, PZ(679) - 12.5]) add(rg, 'RMS retention latch pedestal (MRL)', new T.BoxGeometry(0.3, 0.32, 0.4), M.alDark, [x, y - 0.17 - 0.0, z])
    pivots.rms = { shoulderYaw: sy, shoulderPitch: sp, elbow: el, wristPitch: wp, wristYaw: wy, wristRoll: wr }
  }

  // ============================================================================ setters
  const setDoors = (k = 1) => { k = clamp(k, 0, 1); for (const { pv, s } of doors) pv.rotation.z = -s * SH.doorOpen * D2R * k }
  const setRadiators = (k = 1) => { k = clamp(k, 0, 1); for (const { pv, s } of radiatorPivots) pv.rotation.z = s * SH.radOpen * D2R * k }
  const setElevons = (deg = 0, outDeg = deg) => { elevons.forEach(({ pv, axis }, i) => pv.quaternion.setFromAxisAngle(axis, (i % 2 ? outDeg : deg) * D2R)) }
  let rud = 0, sb = 0
  const applyTail = () => { for (const { pv, s, axis } of G.rudder) pv.quaternion.setFromAxisAngle(axis, -(rud + s * sb * 49.3) * D2R) } // + rudder = trailing edge to port; speed brake halves open outward
  const setRudder = (deg = 0) => { rud = clamp(deg, -27.1, 27.1); applyTail() }
  const setSpeedbrake = (k = 0) => { sb = clamp(k, 0, 1); applyTail() }
  const setBodyFlap = (deg = 0) => { pivots.bodyFlap.rotation.x = -clamp(deg, -11.7, 22.5) * D2R }
  const setApasRing = (k = 0) => apas?.setRing(k)
  setDoors(opts.doors ?? 1)
  setRadiators(opts.radiators ?? ((opts.doors ?? 1) >= 1 ? 1 : 0))
  setElevons(opts.elevons ?? 0)
  setRudder(opts.rudder ?? 0); setSpeedbrake(opts.speedbrake ?? 0)
  setBodyFlap(opts.bodyFlap ?? 0)

  finish(root, opts.finish)
  applyOwnRelief(root)
  Object.assign(pivots, { doors: doors.map((d) => d.pv), radiators: radiatorPivots.map((r) => r.pv), elevons: elevons.map((e) => e.pv), rudder: G.rudder.map((r) => r.pv), ssme: ssmePivots, oms: omsPivots, apasRing: apas?.ring })
  return { root, groups: G, pivots, anchors, mat: M, apas, setDoors, setRadiators, setElevons, setRudder, setSpeedbrake, setBodyFlap, setApasRing, dims: SH }
}
export const buildShuttleClosed = (opts = {}) => buildShuttle({ ...opts, doors: 0, radiators: 0 })
