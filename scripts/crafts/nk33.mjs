// Kuznetsov NK-33 (11D111, 1969, built for the N1 8L) and Aerojet AJ26-62 (the NK-33 as modified for Orbital's Antares,
// flown 2013-2014); shared by Antrosphere, the teardown pages and the GLB export (browser-safe: three.js only).
// Metres; +y up the thrust axis, y = 0 at the nozzle exit plane. Numbers and tags: scripts/crafts/NK33-FACTS.md
// ([S] sourced, [D] derived, [E] scaled off a drawing/photo, [M] MODEL). Layout from AIAA 98-3361 fig. 3/4 (AJ26-58).
//  - one regeneratively cooled chamber + bell (exit 1.488 m, eps 27.7, throat [D] 0.283 m), the injector head under a
//    hot-gas (oxidizer-rich) dome; the nozzle in three welded sections (slotted upper, corrugated middle/lower), the
//    coolant inlet manifold just below the throat, a manifold/stiffener band near the exit [S/E];
//  - the turbopump assembly (TPA) beside the chamber on +x, axis parallel to it, one shaft top to bottom: preburner dome
//    (above the mount plane), main turbine, oxidizer pump + boost pump/inlet, seal, fuel pump + boost/inlet + kick stage,
//    start turbine and the solid start cartridge at the bottom [S order, E sizes];
//  - the turbine exhaust duct from the turbine into the dome; main lines (oxidizer to the preburner, fuel to the coolant
//    manifold, kick-stage fuel to the preburner), three return lines down the nozzle, small lines and harness [S/M];
//  - NK-33: the black tubular thrust truss (four pads on a square, the engine fixed, no gimbal on the N1), two nitrogen
//    bottles, pyro valves, the TEA/TEB ampoule (green) [S];
//  - AJ26-62: the cast-steel thrust mount (split ring + cone) up to a spherical gimbal bearing, two arms with hydraulic
//    actuators, US harness and connectors, electromechanical valve actuators, solenoid valves for the pyro valves, the
//    fluid interface panel; nitrogen bottles removed [S].
// Frame: the TPA on +x, the N1 thrust truss pads on the diagonals, the AJ26 actuator arms on -x and -z.
// Exports: buildNK33(opts), buildAJ26(opts), buildNK33Covered(opts) (on a nozzle cradle under a draped tarpaulin, origin on
// the floor), nk15ForN1(mats) (merged low-detail NK-15 for n1.mjs Block A). opts: covers (port covers, NK-33 true),
// nozzle ('enamel' NK-33 / 'steel' AJ26), finish.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { finish, markPivot, markCutaway, pivot, metresTex, withRelief } from './finish.mjs'
import { normalFromHeight } from './mercury.mjs'

const PI = Math.PI
const D2R = PI / 180
const hasDOM = () => typeof document !== 'undefined'
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647)

/** NK-33 stations [S: L, yI, re, eps; D: rt; E: the rest off AIAA 98-3361 fig. 3] */
export const NK33 = {
  L: 3.705, // overall [S 3,705 mm]
  yI: 3.143, // mount / gimbal interface plane: 123.74 in above the exit [S]
  re: 0.744, // exit radius (58.58 in) [S]
  rt: 0.1415, // throat radius [D from eps 27.7]
  yt: 1.84, // throat station [E fig. 3 ~51 in below the interface]
  rc: 0.237, // chamber radius (contraction ratio ~2.8) [M]
  inj: 2.63, // injector face [E ~20 in below the interface]
  dome: 2.99, // top of the hot-gas dome [E]
  wN: 0.014, wC: 0.024, // wall (inner + outer shell) nozzle / chamber [M]
  tpX: 0.6, tpTop: 3.705, tpS: 1, // TPA axis offset (+x), top, scale [E: 42.76 in envelope]
  upper: 1.22, band: [0.41, 0.55], ring: 0.62, manifold: 1.70, // nozzle section joint, exit band, ring, coolant manifold [E]
  ribs: 240, // corrugated coolant passages round the middle/lower nozzle [M]
}
/** NK-15 (N1 Block A) in the same layout: 2.7 m long, 1.5 m across [S]; Pc 7.85 MPa -> a bigger throat [D]; the TPA a
 * scaled NK-33 one [M] (no NK-15 drawing found) */
export const NK15 = {
  L: 2.7, yI: 2.58, re: 0.744, rt: 0.19, yt: 1.67, rc: 0.3, inj: 2.27, dome: 2.55, wN: 0.014, wC: 0.024,
  tpX: 0.62, tpTop: 2.7, tpS: 0.7, upper: 1.1, band: [0.38, 0.5], ring: 0.58, manifold: 1.52, ribs: 240,
}

const Yv = new T.Vector3(0, 1, 0)
const V = (x, y, z) => new T.Vector3(x, y, z)
const P = (r, phi, y) => new T.Vector3(r * Math.sin(phi), y, r * Math.cos(phi)) // lathe convention: phi 0 = +z, pi/2 = +x
const lathe = (pts, seg = 64, p0 = 0, pl = PI * 2) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg, p0, pl)
/** cylinder from a to b */
function cylGeo(a, b, r0, r1 = r0, sides = 16, open = false) {
  const A = a.isVector3 ? a : V(...a), B = b.isVector3 ? b : V(...b), d = B.clone().sub(A)
  const g = new T.CylinderGeometry(r1, r0, d.length(), sides, 1, open)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Yv, d.clone().normalize()))
  g.translate(...A.clone().add(B).multiplyScalar(0.5).toArray())
  return g
}
/** a geometry made along +y, turned so +y points along dir and moved to at */
function aimGeo(g, at, dir) {
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Yv, (dir.isVector3 ? dir : V(...dir)).clone().normalize()))
  g.translate(...(at.isVector3 ? at.toArray() : at))
  return g
}
/** a polyline with rounded corners (bend radius rb) as a curve */
function bentCurve(pts, rb) {
  const p = pts.map((q) => (q.isVector3 ? q.clone() : V(...q)))
  const path = new T.CurvePath()
  let cur = p[0]
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1], b = p[i], c = p[i + 1]
    const da = a.clone().sub(b), dc = c.clone().sub(b)
    const r = Math.min(rb, da.length() * 0.45, dc.length() * 0.45)
    const e0 = b.clone().add(da.normalize().multiplyScalar(r)), e1 = b.clone().add(dc.normalize().multiplyScalar(r))
    if (cur.distanceTo(e0) > 1e-5) path.add(new T.LineCurve3(cur, e0))
    path.add(new T.QuadraticBezierCurve3(e0, b, e1))
    cur = e1
  }
  path.add(new T.LineCurve3(cur, p[p.length - 1]))
  return path
}
function pipeGeo(pts, r, rb = 0.06, sides = 10, perM = 40) {
  const c = bentCurve(pts, rb)
  return new T.TubeGeometry(c, Math.max(8, Math.round(c.getLength() * perM)), r, sides, false)
}
/** a bolted flange: disk + bolt heads round it, made along +y at the origin (aim it with aimGeo) */
function flangeGeo(r, t, nb, rb = 0.008, sides = 32) {
  const gs = [new T.CylinderGeometry(r, r, t, sides)]
  for (let k = 0; k < nb; k++) {
    const a = (k / nb) * PI * 2
    gs.push(new T.CylinderGeometry(rb, rb, t + rb * 1.6, 6).translate(Math.sin(a) * (r - rb * 1.8), 0, Math.cos(a) * (r - rb * 1.8)))
  }
  return mergeGeometries(gs.map((g) => g.index ? g : g))
}
/** a ring of bolt heads (hex) round the y axis, radius r at height y, pointing along dir (default up) */
function boltRing(r, y, n, rb = 0.009, h = 0.012) {
  const gs = []
  for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; gs.push(new T.CylinderGeometry(rb, rb, h, 6).translate(Math.sin(a) * r, y, Math.cos(a) * r)) }
  return mergeGeometries(gs)
}
const merge = (gs) => mergeGeometries(gs.map((g) => { const h = g.index ? g : g; if (!h.attributes.uv) h.setAttribute('uv', new T.BufferAttribute(new Float32Array(h.attributes.position.count * 2), 2)); return h }))

// ------------------------------------------------------------ the thrust chamber contour
/** inner contour [r, y] from the exit (y = 0) to the injector face: Rao-type bell (30 deg at the throat, 9 deg at the
 * exit, a quadratic Bezier between [D]), throat arcs, a 30 deg convergent cone, the barrel [M] */
function innerContour(S) {
  const t30 = Math.tan(30 * D2R), t9 = Math.tan(9 * D2R)
  // control point: the 30 deg line from the throat meets the 9 deg line from the exit
  const yc = (S.rt + S.yt * t30 - S.re) / (t30 - t9), rcP = S.re - yc * t9
  const pts = []
  for (let i = 0; i <= 80; i++) {
    const t = 1 - i / 80, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t
    pts.push([a * S.rt + b * rcP + c * S.re, a * S.yt + b * yc])
  }
  // upstream throat arc (R = 1.5 rt) to 30 deg, the cone, a fillet into the barrel
  const R1 = 1.5 * S.rt
  for (let i = 1; i <= 10; i++) { const th = (i / 10) * 30 * D2R; pts.push([S.rt + R1 * (1 - Math.cos(th)), S.yt + R1 * Math.sin(th)]) }
  const [r0, y0] = pts[pts.length - 1]
  const R2 = 0.6 * S.rc, rFil = S.rc - R2 * (1 - Math.cos(30 * D2R))
  const yCone = y0 + (rFil - r0) / t30
  pts.push([rFil, yCone])
  for (let i = 1; i <= 8; i++) { const th = (1 - i / 8) * 30 * D2R; pts.push([S.rc - R2 * (1 - Math.cos(th)), yCone + R2 * (Math.sin(30 * D2R) - Math.sin(th))]) }
  pts.push([S.rc, S.inj])
  return pts
}
/** resample a polyline [r, y] to n points evenly spaced along its length; returns {pts, len, s (arc length of each)} */
function resample(pts, n) {
  const L = [0]
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const tot = L[L.length - 1], out = [], s = []
  let j = 0
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * tot
    while (j < pts.length - 2 && L[j + 1] < x) j++
    const f = (x - L[j]) / Math.max(1e-9, L[j + 1] - L[j])
    out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f])
    s.push(x)
  }
  return { pts: out, len: tot, s }
}
/** offset a contour outward along its 2-D normal by w(y) */
function offset(pts, w) {
  return pts.map(([r, y], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]
    const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1
    const nr = dy / l, ny = -dr / l // outward (r grows)
    const k = w(y)
    return [r + nr * k, y + ny * k]
  })
}
/** outer radius of the chamber/nozzle at station y (for routing and clearances) */
export function nkOuterR(S, y) {
  const c = offset(innerContour(S), (yy) => (yy > S.yt ? S.wC : S.wN))
  if (y <= c[0][1]) return c[0][0]
  for (let i = 1; i < c.length; i++) if (c[i][1] >= y) { const f = (y - c[i - 1][1]) / Math.max(1e-9, c[i][1] - c[i - 1][1]); return c[i - 1][0] + (c[i][0] - c[i - 1][0]) * f }
  return c[c.length - 1][0]
}

// ------------------------------------------------------------ textures
function cnv(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return c }
/**
 * The nozzle / chamber outer jacket, one unique map round it (uv0: u round, v along the contour from the exit):
 * colour, height (-> normal) and roughness. kind 'enamel' (light silver-grey heat-resistant enamel, museum NK-33) or
 * 'steel' (bare stainless with hot-fire tint, AJ26 at Stennis). joints: [v, kind] weld/joint lines. ribs: corrugation
 * count below vRib.
 */
function jacketTex({ kind = 'enamel', W = 2048, H = 1024, len = 2.7, circ = 3.5, joints = [], vRib = 0.5, ribs = 240, vThroat = 0.7, seed = 3 }) {
  if (!hasDOM()) return { map: null, normal: null, rough: null }
  const R = rng(seed * 7919 + 5)
  const c = cnv(W, H), g = c.getContext('2d')
  const hc = cnv(W, H), h = hc.getContext('2d')
  const rc = cnv(W, H), r = rc.getContext('2d')
  const row = (v) => H - v * H // canvas row of contour fraction v (0 = exit)
  const steel = kind === 'steel'
  g.fillStyle = steel ? '#a9adb0' : '#b9bbb8'; g.fillRect(0, 0, W, H)
  h.fillStyle = 'rgb(128,128,128)'; h.fillRect(0, 0, W, H)
  r.fillStyle = steel ? 'rgb(95,95,95)' : 'rgb(150,150,150)'; r.fillRect(0, 0, W, H)
  // mottling and long streaks down the bell (handling, run-off)
  for (let i = 0; i < 90; i++) {
    const x = R() * W, y = R() * H, rad = 30 + R() * 160
    for (const dx of [-W, 0, W]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad)
      gr.addColorStop(0, `rgba(${R() < 0.5 ? '255,255,255' : '70,66,60'},${0.03 + 0.05 * R()})`); gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = gr; g.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2)
    }
  }
  for (let i = 0; i < (steel ? 2600 : 900); i++) {
    const x = R() * W, y = R() * H
    g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '60,62,64'},${0.02 + 0.04 * R()})`
    g.fillRect(x, y, steel ? 1 : 1 + R() * 2, steel ? 30 + R() * 200 : 4 + R() * 30) // brushing runs along the contour
  }
  // hot-fire tint round the throat (acceptance firings): straw -> bronze -> blue -> grey [E photos]
  if (steel) {
    const y0 = row(vThroat)
    const bands = [[-0.09, 'rgba(190,160,90,0.25)'], [-0.05, 'rgba(150,100,60,0.35)'], [0, 'rgba(70,70,120,0.35)'], [0.04, 'rgba(120,90,70,0.3)'], [0.09, 'rgba(180,150,90,0.18)']]
    for (const [dv, col] of bands) {
      const gr = g.createLinearGradient(0, y0 - (dv + 0.05) * H, 0, y0 - (dv - 0.05) * H)
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, col); gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = gr; g.fillRect(0, y0 - (dv + 0.05) * H, W, 0.1 * H)
    }
  } else {
    // enamel: darker, slightly warm scorching near the throat and the exit lip
    const y0 = row(vThroat)
    const gr = g.createLinearGradient(0, y0 - 0.12 * H, 0, y0 + 0.12 * H)
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(90,80,64,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr; g.fillRect(0, y0 - 0.12 * H, W, 0.24 * H)
    const ge = g.createLinearGradient(0, H, 0, H * 0.94)
    ge.addColorStop(0, 'rgba(60,56,50,0.35)'); ge.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = ge; g.fillRect(0, H * 0.94, W, H * 0.06)
  }
  // corrugation: the coolant passages press through the outer shell as soft ribs (middle and lower sections)
  const yr = row(vRib)
  const pitch = W / ribs
  for (let k = 0; k < ribs; k++) {
    const x = k * pitch
    const grd = h.createLinearGradient(x, 0, x + pitch, 0)
    grd.addColorStop(0, 'rgb(110,110,110)'); grd.addColorStop(0.5, 'rgb(158,158,158)'); grd.addColorStop(1, 'rgb(110,110,110)')
    h.fillStyle = grd; h.fillRect(x, yr, pitch, H - yr)
    g.fillStyle = 'rgba(0,0,0,0.035)'; g.fillRect(x, yr, 1, H - yr)
  }
  // longitudinal welds of the shells (a few per section) and the joints (bead + heat-affected zone)
  for (let k = 0; k < 4; k++) {
    const x = (k + 0.3) * W / 4
    g.fillStyle = 'rgba(70,68,64,0.3)'; g.fillRect(x - 2, yr, 4, H - yr)
    h.fillStyle = 'rgb(175,175,175)'; h.fillRect(x - 2, yr, 4, H - yr)
    r.fillStyle = 'rgb(190,190,190)'; r.fillRect(x - 3, yr, 6, H - yr)
  }
  for (const [v, w] of joints) {
    const y = row(v), bw = Math.max(3, (w ?? 0.012) / len * H)
    const gr = g.createLinearGradient(0, y - bw * 3, 0, y + bw * 3)
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, steel ? 'rgba(110,80,50,0.45)' : 'rgba(80,74,64,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr; g.fillRect(0, y - bw * 3, W, bw * 6)
    g.fillStyle = 'rgba(60,58,54,0.55)'; g.fillRect(0, y - bw / 2, W, bw)
    for (let x = 0; x < W; x += 3) { h.fillStyle = `rgb(${190 + (x % 9) * 4},${190 + (x % 9) * 4},${190 + (x % 9) * 4})`; h.fillRect(x, y - bw / 2, 3, bw) } // ripples of the bead
    r.fillStyle = 'rgb(210,210,210)'; r.fillRect(0, y - bw, W, bw * 2)
  }
  // dents and scratches (stored engines)
  for (let i = 0; i < 60; i++) { const x = R() * W, y = R() * H; h.fillStyle = 'rgba(100,100,100,0.5)'; h.beginPath(); h.arc(x, y, 2 + R() * 5, 0, 7); h.fill() }
  for (let i = 0; i < 160; i++) { const x = R() * W, y = R() * H, a = R() * PI; g.strokeStyle = `rgba(${steel ? '235,238,240' : '90,90,88'},0.18)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (10 + R() * 50), y + Math.sin(a) * (10 + R() * 50)); g.stroke() }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 16; map.wrapS = T.RepeatWrapping
  const normal = normalFromHeight(hc, circ, len, 0.0015)
  normal.channel = 0; delete normal.userData.tileM; normal.wrapS = T.RepeatWrapping; normal.wrapT = T.ClampToEdgeWrapping
  const rough = new T.CanvasTexture(rc); rough.colorSpace = T.NoColorSpace; rough.wrapS = T.RepeatWrapping
  return { map, normal, rough }
}
/** cast metal (pump housings): sand-cast grain, darker pits, machined bands are separate meshes. metres texture */
function castTex({ base = '#9da1a3', seed = 1, tileM = 0.4, size = 512 } = {}) {
  if (!hasDOM()) return null
  const N = size, R = rng(seed * 104729 + 9)
  const c = cnv(N, N), g = c.getContext('2d')
  g.fillStyle = base; g.fillRect(0, 0, N, N)
  const img = g.getImageData(0, 0, N, N), d = img.data
  const H = new Float32Array(N * N), Rg = new Float32Array(N * N)
  for (let i = 0; i < N * N; i++) {
    const n = R()
    const k = 0.93 + 0.1 * n
    d[i * 4] *= k; d[i * 4 + 1] *= k; d[i * 4 + 2] *= k
    H[i] = (n - 0.5) * 0.6
    Rg[i] = 0.9 + 0.2 * n
  }
  g.putImageData(img, 0, 0)
  for (let i = 0; i < 300; i++) { const x = R() * N, y = R() * N; g.fillStyle = 'rgba(40,40,40,0.25)'; g.fillRect(x, y, 1 + R() * 2, 1 + R() * 2); const j = (Math.floor(y) * N + Math.floor(x)); if (j < N * N) H[j] = -1 }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  return withRelief(metresTex(t, tileM), H, Rg, N, 0.6 * (N / 1024), 1)
}
/** tarpaulin (Soviet brezent): faded khaki canvas, darker damp stains, dust on the top, seams. metres texture */
function tarpTex({ base = '#6f6a4c', seed = 2, tileM = 2.0, size = 1024 } = {}) {
  if (!hasDOM()) return null
  const N = size, R = rng(seed * 15485863 + 7)
  const c = cnv(N, N), g = c.getContext('2d')
  g.fillStyle = base; g.fillRect(0, 0, N, N)
  for (let i = 0; i < 140; i++) {
    const x = R() * N, y = R() * N, rad = 20 + R() * 140
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad)
      const dark = R() < 0.55
      gr.addColorStop(0, dark ? `rgba(40,38,26,${0.04 + 0.06 * R()})` : `rgba(190,180,140,${0.03 + 0.04 * R()})`); gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2)
    }
  }
  // two sewn seams (double stitch) across the tile, one each way
  const H = new Float32Array(N * N).fill(0)
  for (const [vert, at] of [[false, N * 0.37], [true, N * 0.71]]) {
    g.fillStyle = 'rgba(40,38,28,0.35)'
    if (vert) g.fillRect(at - 6, 0, 12, N); else g.fillRect(0, at - 6, N, 12)
    g.fillStyle = 'rgba(210,200,160,0.25)'
    for (let s = 0; s < N; s += 8) { if (vert) { g.fillRect(at - 5, s, 2, 4); g.fillRect(at + 3, s, 2, 4) } else { g.fillRect(s, at - 5, 4, 2); g.fillRect(s, at + 3, 4, 2) } }
    for (let s = 0; s < N; s++) for (let w = -6; w <= 6; w++) { const x = vert ? Math.round(at + w) : s, y = vert ? s : Math.round(at + w); H[(((y % N) + N) % N) * N + (((x % N) + N) % N)] = 0.8 * (1 - Math.abs(w) / 7) }
  }
  for (let i = 0; i < N * 10; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '20,20,10' : '200,190,150'},${0.04 + 0.05 * R()})`; g.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 2) }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  const Rg = new Float32Array(N * N).fill(1)
  return withRelief(metresTex(t, tileM), H, Rg, N, 1.2 * (N / 1024), 1)
}

// ------------------------------------------------------------ materials
export const NK_MAT = (opts = {}) => {
  const std = (name, color, roughness, metalness = 0, kind, extra = {}) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    if (kind !== undefined) m.userData.kind = kind
    return m
  }
  const cast = castTex({ base: '#a3a7a9', seed: 4 })
  const castDark = castTex({ base: '#6f6c68', seed: 7 })
  return {
    pump: std('Turbopump housing (cast aluminium)', cast ? 0xffffff : 0xa3a7a9, 0.55, 0.55, 'paint', { map: cast }),
    turbine: std('Turbine and preburner housing (Inconel-type, heat tinted)', castDark ? 0xffffff : 0x6f6c68, 0.5, 0.75, 'paint', { map: castDark }),
    machined: std('Machined flanges (steel)', 0xb5b8bb, 0.32, 0.9, 'brushed'),
    bolt: std('Bolts and nuts (cadmium-plated steel)', 0xc4c2b4, 0.35, 0.85, 'brushed'),
    line: std('Lines (stainless tube)', 0xbfc3c6, 0.3, 0.9, 'brushed'),
    lineSmall: std('Small lines (stainless tube)', 0xc9ccce, 0.28, 0.9, 'brushed'),
    jacketIn: std('Nozzle inside (oxidised, sooted)', 0x3a342e, 0.75, 0.45, 'paint', { side: T.DoubleSide }),
    lip: std('Nozzle exit lip (stainless)', 0x8e9093, 0.4, 0.85, 'brushed'),
    manifold: std('Coolant manifolds and joint rings (stainless)', 0xa6a9ab, 0.35, 0.88, 'brushed'),
    valve: std('Valve bodies (anodised, dark)', 0x45484a, 0.45, 0.6, 'paint'),
    truss: std('Thrust truss (black paint)', 0x1d1e1f, 0.55, 0.3, 'paint'),
    tea: std('TEA/TEB ampoule (green paint)', 0x3f6b45, 0.5, 0.2, 'paint'),
    bottle: std('Nitrogen bottle (grey-blue paint)', 0x5d6a74, 0.5, 0.3, 'paint'),
    cartridge: std('Start cartridge housing (titanium)', 0x8d8a84, 0.38, 0.8, 'brushed'),
    harness: std('Wiring harness (braided sleeve)', 0x4a4a42, 0.85, 0.1, 'cloth'),
    connector: std('Electrical connectors (olive cadmium)', 0x7a7a58, 0.45, 0.7, 'brushed'),
    cover: std('Port covers (red plastic)', 0xb3261e, 0.45, 0.0, 'paint'),
    coverBlue: std('Duct cap (blue plastic)', 0x2a4f8f, 0.45, 0.0, 'paint'),
    // AJ26 additions
    mount: std('AJ26 thrust mount (cast steel, grey primer)', 0x7d8184, 0.55, 0.6, 'paint'),
    bearing: std('Gimbal bearing (machined steel)', 0xbcbfc2, 0.25, 0.95, 'brushed'),
    arm: std('Actuator arms (titanium)', 0x9a9890, 0.35, 0.85, 'brushed'),
    actuator: std('Hydraulic gimbal actuator (Moog, anodised)', 0x3b3d40, 0.4, 0.6, 'paint'),
    rod: std('Actuator piston rod (chrome)', 0xe0e2e4, 0.12, 1.0, 'brushed'),
    emActuator: std('Electromechanical valve actuator (black anodised)', 0x232425, 0.45, 0.5, 'paint'),
    usHarness: std('US wiring harness (grey braided sleeve)', 0x8a8b86, 0.8, 0.15, 'cloth'),
    panel: std('Fluid interface panel (aluminium)', 0xb2b6b9, 0.35, 0.8, 'brushed'),
    stand: std('Transport stand (green paint)', 0x3f4d3c, 0.6, 0.3, 'paint'),
    tarp: (() => { const t = tarpTex(); return std('Tarpaulin (khaki canvas)', t ? 0xffffff : 0x6f6a4c, 0.95, 0.0, 'cloth', { map: t, side: T.DoubleSide }) })(),
    rope: std('Tie rope (hemp)', 0x8a7a56, 0.9, 0.0, 'cloth'),
    injFace: std('Injector face (copper alloy, sooted)', 0x4a3428, 0.7, 0.6, 'paint', { side: T.DoubleSide }),
    ...opts,
  }
}

// ------------------------------------------------------------ the engine
/**
 * Build one engine of spec S into a new group. v: 'nk33' | 'aj26' | 'nk15'. Returns {g, groups, anchors, jacket, inner}.
 * Parts are built in the engine's frame (y = 0 at the exit).
 */
function buildEngine(S, M, v, opts = {}) {
  const lo = v === 'nk15'
  const aj = v === 'aj26'
  const g = new T.Group()
  const G = {}
  for (const k of ['chamber', 'nozzle', 'turbopump', 'lines', 'valves', 'harness', 'mount']) { G[k] = new T.Group(); G[k].name = k; g.add(G[k]) }
  const anchors = {}
  const anchor = (k, grp, p) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.copy(p); grp.add(o); anchors[k] = o }
  const add = (grp, name, geo, mat, at) => { const m = new T.Mesh(geo, mat); m.name = name; if (at) m.position.set(...(at.isVector3 ? at.toArray() : at)); m.castShadow = m.receiveShadow = true; grp.add(m); return m }
  const R = rng(lo ? 11 : aj ? 29 : 17)
  // ---- TPA frame: designed in NK-33 numbers (axis at the origin, y absolute), mapped by (tpX, tpTop, tpS)
  const s = S.tpS
  const tp = (x, y, z) => V(S.tpX + x * s, S.tpTop + (y - 3.705) * s, z * s)
  const tpR = (r) => r * s
  const tpLathe = (pts, seg = 48) => { const geo = lathe(pts.map(([r, y]) => [r, y]), seg); geo.scale(s, s, s); geo.translate(S.tpX, S.tpTop - 3.705 * s, 0); return geo }
  const seg = lo ? 40 : 96

  // ================================================================ thrust chamber + nozzle
  const inner = innerContour(S)
  const outerRaw = offset(inner, (y) => (y > S.yt ? S.wC : S.wN))
  const NJ = lo ? 70 : 220
  const out = resample(outerRaw, NJ)
  const vOf = (y) => { for (let i = 1; i < out.pts.length; i++) if (out.pts[i][1] >= y) return out.s[i] / out.len; return 1 }
  const rOut = (y) => nkOuterR(S, y)
  const tex = lo ? { map: null, normal: null, rough: null } : jacketTex({
    kind: opts.nozzle ?? (aj ? 'steel' : 'enamel'), len: out.len, circ: 2 * PI * 0.5, vRib: vOf(S.upper), vThroat: vOf(S.yt), ribs: S.ribs,
    joints: [[vOf(S.upper)], [vOf(S.band[0])], [vOf(S.band[1])], [vOf(S.ring), 0.008], [vOf(S.yt + 0.2), 0.008], [vOf(S.inj - 0.05)]], seed: aj ? 5 : 3,
  })
  const jMat = lo ? M.jacket : new T.MeshStandardMaterial({
    name: aj ? 'AJ26 chamber and nozzle (bare stainless, hot-fire tint)' : 'NK-33 chamber and nozzle (silver-grey enamel)',
    color: tex.map ? 0xffffff : (aj ? 0xa9adb0 : 0xb9bbb8), map: tex.map, normalMap: tex.normal, roughnessMap: tex.rough,
    roughness: aj ? 0.75 : 0.85, metalness: aj ? 0.9 : 0.35, side: T.DoubleSide,
  })
  if (!lo) jMat.userData.kind = 'brushed' // the drawn uv0 normal map stays (finish keeps a builder's uv0 normal map)
  if (jMat.normalMap) jMat.normalScale = new T.Vector2(1, 1)
  const jacket = add(G.nozzle, lo ? 'NK-15 bell' : 'Thrust chamber and nozzle (outer jacket)', lathe(out.pts, lo ? 40 : 160), jMat)
  const innerRS = resample(inner, lo ? 50 : 140).pts
  const innerMesh = add(G.nozzle, lo ? 'NK-15 bell, inside' : 'Nozzle and chamber inside (liner)', lathe(innerRS.filter(([, y]) => y < S.inj - 0.01), lo ? 40 : 128), lo ? M.jacketIn : M.jacketIn)
  add(G.nozzle, 'Nozzle exit lip', lathe([[inner[0][0] - 0.002, 0.0], [outerRaw[0][0] + 0.006, 0.0], [outerRaw[0][0] + 0.006, 0.018], [outerRaw[0][0] - 0.002, 0.02]], seg), M.lip)
  // joint rings and the exit band (manifold + stiffener), the coolant inlet manifold under the throat [E fig. 3]
  const ringAt = (name, y, t, extra = 0, mat = M.manifold, sides = 10) => add(G.nozzle, name, new T.TorusGeometry(rOut(y) + extra, t, sides, seg).rotateX(PI / 2), mat, [0, y, 0])
  ringAt('Nozzle section joint (upper / middle)', S.upper, 0.011, 0.004)
  add(G.nozzle, 'Nozzle exit manifold band', lathe([[rOut(S.band[0]) - 0.004, S.band[0]], [rOut(S.band[0]) + 0.03, S.band[0] + 0.012], [rOut(S.band[1]) + 0.03, S.band[1] - 0.012], [rOut(S.band[1]) - 0.004, S.band[1]]], seg), M.manifold)
  ringAt('Nozzle stiffening ring', S.ring, 0.009, 0.004)
  const manR = rOut(S.manifold) + 0.045
  add(G.nozzle, 'Coolant inlet manifold (fuel, below the throat)', new T.TorusGeometry(manR, 0.045, 14, seg).rotateX(PI / 2), M.manifold, [0, S.manifold, 0])
  if (!lo) {
    add(G.nozzle, 'Bolts (exit band)', boltRing(rOut(S.band[1]) + 0.03, S.band[1] - 0.006, 96, 0.007, 0.014), M.bolt)
    // three return lines up the bell from the exit band to the coolant manifold, on stand-off clips [E fig. 3]
    for (const phi of [-0.55 * PI, -0.85 * PI, 0.7 * PI]) {
      const pts = []
      for (let i = 0; i <= 10; i++) { const y = S.band[1] - 0.005 + (S.manifold - 0.04 - S.band[1]) * (i / 10); pts.push(P(rOut(y) + 0.042, phi, y)) }
      pts.push(P(manR, phi, S.manifold))
      pts[0] = P(rOut(S.band[1] - 0.01) + 0.03, phi, S.band[1] - 0.01)
      const c = new T.CatmullRomCurve3(pts)
      add(G.lines, 'Nozzle coolant return line', new T.TubeGeometry(c, 60, 0.018, 10, false), M.line)
      for (let i = 2; i < 10; i += 3) {
        const y = S.band[1] + (S.manifold - S.band[1]) * (i / 10)
        add(G.lines, 'Return line stand-off clip', cylGeo(P(rOut(y) - 0.004, phi, y), P(rOut(y) + 0.042, phi, y), 0.008, 0.008, 6), M.manifold)
        add(G.lines, 'Return line clamp', new T.TorusGeometry(0.021, 0.004, 6, 16).rotateX(PI / 2), M.manifold, P(rOut(y) + 0.042, phi, y))
      }
    }
  }
  // injector head: the fuel manifold ring, the injector flange, the hot-gas dome [S construction, E sizes]
  const rInj = S.rc + S.wC
  add(G.chamber, 'Injector flange', lathe([[rInj - 0.01, S.inj - 0.03], [rInj + 0.05, S.inj - 0.03], [rInj + 0.05, S.inj + 0.03], [rInj - 0.01, S.inj + 0.03]], seg), M.machined)
  add(G.chamber, 'Injector fuel manifold', new T.TorusGeometry(rInj + 0.02, 0.035, 12, seg).rotateX(PI / 2), M.manifold, [0, S.inj - 0.075, 0])
  const dome = [[rInj + 0.03, S.inj + 0.029], [rInj + 0.02, S.inj + 0.08], [rInj - 0.01, S.inj + 0.17], [rInj * 0.78, S.inj + 0.25], [rInj * 0.5, S.dome - 0.02], [0, S.dome]]
  add(G.chamber, 'Hot-gas dome (oxidizer-rich gas manifold)', lathe(dome, seg), M.turbine)
  if (!lo) {
    add(G.chamber, 'Bolts (injector flange)', boltRing(rInj + 0.035, S.inj + 0.036, 48, 0.008, 0.016), M.bolt)
    add(G.chamber, 'Bolts (injector flange, under)', boltRing(rInj + 0.035, S.inj - 0.036, 48, 0.008, 0.016), M.bolt)
    // film-cooling belt (two rows of tangential fuel orifices: a raised band on the barrel) [S]
    add(G.chamber, 'Film-cooling belt', new T.CylinderGeometry(rInj + 0.012, rInj + 0.012, 0.06, seg, 1, true), M.manifold, [0, S.inj - 0.2, 0])
    // three pyrotechnic igniters through the fuel manifold periphery [S], not on the TPA side
    for (const a of [150, 270, 30]) {
      const phi = a * D2R
      add(G.chamber, 'Main-chamber pyro igniter', cylGeo(P(rInj - 0.005, phi, S.inj - 0.12), P(rInj + 0.12, phi, S.inj - 0.12), 0.028, 0.028, 14), M.machined)
      add(G.chamber, 'Igniter connector', cylGeo(P(rInj + 0.12, phi, S.inj - 0.12), P(rInj + 0.17, phi, S.inj - 0.12), 0.02, 0.02, 12), M.connector)
    }
    // instrumentation bosses on the barrel (pressure ports)
    for (let k = 0; k < 6; k++) { const phi = (k / 6) * PI * 2 + 0.3; add(G.chamber, 'Pressure port boss', cylGeo(P(rInj - 0.005, phi, S.inj - 0.32 + (k % 2) * 0.06), P(rInj + 0.03, phi, S.inj - 0.32 + (k % 2) * 0.06), 0.014, 0.014, 8), M.machined) }
  }
  anchor('throat', G.nozzle, V(rOut(S.yt) + 0.05, S.yt, 0))
  anchor('nozzle', G.nozzle, V(0, S.band[1], -rOut(S.band[1])))
  anchor('injector', G.chamber, V(-rInj - 0.05, S.inj, 0))

  // ================================================================ the turbopump assembly (TPA), top to bottom
  const T_ = G.turbopump
  // preburner: dome + body, bolted to the turbine housing [S]
  add(T_, 'Preburner', tpLathe([[0.001, 3.665], [0.11, 3.645], [0.18, 3.585], [0.205, 3.5], [0.21, 3.36], [0.22, 3.2], [0.235, 3.12]], seg), M.turbine)
  add(T_, 'Preburner / turbine flange', tpLathe([[0.22, 3.09], [0.27, 3.09], [0.27, 3.13], [0.22, 3.13]], seg), M.machined)
  // main turbine housing (volute) and the oxidizer main pump with its discharge volute [S order, E sizes]
  add(T_, 'Main turbine housing', tpLathe([[0.25, 3.09], [0.3, 3.06], [0.315, 2.97], [0.3, 2.9], [0.245, 2.87]], seg), M.turbine)
  add(T_, 'Oxidizer main pump', tpLathe([[0.245, 2.875], [0.22, 2.85], [0.215, 2.45], [0.235, 2.38], [0.235, 2.33]], seg), M.pump)
  add(T_, 'Oxidizer pump discharge volute', new T.TorusGeometry(tpR(0.215), tpR(0.07), 14, seg).rotateX(PI / 2), M.pump, tp(0, 2.62, 0))
  add(T_, 'Oxidizer boost pump housing', tpLathe([[0.235, 2.34], [0.27, 2.31], [0.27, 2.22], [0.2, 2.18]], seg), M.pump)
  add(T_, 'Spline coupling and inter-propellant seal', tpLathe([[0.21, 2.19], [0.14, 2.17], [0.14, 2.09], [0.2, 2.07]], seg), M.machined)
  add(T_, 'Fuel main pump', tpLathe([[0.2, 2.075], [0.215, 2.04], [0.215, 1.86], [0.18, 1.82]], seg), M.pump)
  add(T_, 'Fuel pump discharge volute', new T.TorusGeometry(tpR(0.205), tpR(0.055), 12, seg).rotateX(PI / 2), M.pump, tp(0, 1.95, 0))
  add(T_, 'Start turbine housing', tpLathe([[0.185, 1.825], [0.175, 1.79], [0.175, 1.71], [0.14, 1.69]], seg), M.turbine)
  add(T_, 'Start cartridge (solid propellant)', tpLathe([[0.14, 1.7], [0.13, 1.68], [0.13, 1.36], [0.1, 1.31], [0.001, 1.29]], seg), M.cartridge)
  add(T_, 'Start turbine exhaust stub', cylGeo(tp(0.15, 1.75, 0), tp(0.3, 1.66, 0), tpR(0.045), tpR(0.05), 16), M.turbine)
  // flanges between the housings (machined bands with bolt rings)
  for (const [y, r] of [[2.875, 0.25], [2.34, 0.245], [2.075, 0.215], [1.825, 0.19], [1.695, 0.15]]) {
    add(T_, 'Housing flange', tpLathe([[r - 0.01, y - 0.012], [r + 0.012, y - 0.012], [r + 0.012, y + 0.012], [r - 0.01, y + 0.012]], seg), M.machined)
    if (!lo) { const b = boltRing(r + 0.003, y + 0.014, 28, 0.007, 0.012); b.scale(s, s, s); b.translate(S.tpX, S.tpTop - 3.705 * s, 0); add(T_, 'Bolts (housing flange)', b, M.bolt) }
  }
  // the oxidizer inlet (big flanged elbow, outward and down) and the fuel inlet (outward, +z side) [S fig. 3/4]
  const oxIn = { at: tp(0.24, 2.27, 0), dir: V(1, -0.55, 0).normalize() }
  const fuIn = { at: tp(0.03, 1.94, 0.2), dir: V(0.25, -0.35, 1).normalize() }
  for (const [n, io, r] of [['Oxidizer inlet', oxIn, 0.13], ['Fuel inlet', fuIn, 0.095]]) {
    const end = io.at.clone().addScaledVector(io.dir, tpR(0.16))
    add(T_, `${n} duct`, cylGeo(io.at.clone().addScaledVector(io.dir, -tpR(0.08)), end, tpR(r), tpR(r), 28), M.pump)
    add(T_, `${n} flange`, aimGeo(lo ? new T.CylinderGeometry(tpR(r + 0.05), tpR(r + 0.05), tpR(0.03), 28) : flangeGeo(tpR(r + 0.05), tpR(0.03), 16, tpR(0.009)), end, io.dir), M.machined)
    if (opts.covers && !lo) add(T_, `${n} cover`, aimGeo(new T.CylinderGeometry(tpR(r + 0.055), tpR(r + 0.055), tpR(0.025), 32), end.clone().addScaledVector(io.dir, tpR(0.026)), io.dir), M.cover)
    anchor(n.split(' ')[0].toLowerCase() + 'Inlet', T_, end.clone().addScaledVector(io.dir, 0.1))
  }
  if (!lo) {
    // kick-stage fuel pump on the -z side of the fuel pump (gear driven) [S], its gearbox bump
    add(T_, 'Kick-stage fuel pump', cylGeo(tp(0, 1.96, -0.17), tp(0, 1.96, -0.33), tpR(0.075), tpR(0.065), 20), M.pump)
    add(T_, 'Kick-stage pump end cap', aimGeo(new T.SphereGeometry(tpR(0.065), 16, 8, 0, PI * 2, 0, PI / 2), tp(0, 1.96, -0.33), V(0, 0, -1)), M.pump)
    // boost pump hydraulic-turbine drive (oxidizer tapped from the main pump discharge) [S]
    add(G.lines, 'Boost pump hydraulic-turbine drive line', pipeGeo([tp(-0.12, 2.6, -0.22), tp(-0.12, 2.6, -0.3), tp(-0.2, 2.32, -0.28), tp(-0.2, 2.28, -0.2)], tpR(0.032), 0.06), M.line)
    // TEA/TEB ampoule (green sphere) with its cutter valves, on a bracket off the oxidizer pump [S]
    const ta = tp(0.12, 2.55, 0.33)
    add(T_, 'TEA/TEB ignition ampoule', new T.SphereGeometry(tpR(0.075), 24, 16), M.tea, ta)
    add(T_, 'Ampoule bracket', cylGeo(tp(0.08, 2.55, 0.2), ta, tpR(0.015), tpR(0.015), 8), M.machined)
    for (const k of [-1, 1]) add(T_, 'Ampoule cutter valve', cylGeo(ta.clone().add(V(0, k * tpR(0.07), 0)), ta.clone().add(V(0, k * tpR(0.13), 0)), tpR(0.025), tpR(0.025), 10), M.valve)
    add(G.lines, 'TEA/TEB line to the preburner', pipeGeo([ta.clone().add(V(0, tpR(0.13), 0)), tp(0.12, 3.0, 0.33), tp(0.1, 3.3, 0.21), tp(0.06, 3.38, 0.2)], tpR(0.01), 0.05), M.lineSmall)
    anchor('tea', T_, ta.clone().add(V(0, 0, -0.1)))
  }
  anchor('preburner', T_, tp(0.25, 3.45, 0)); anchor('turbine', T_, tp(0.32, 2.98, 0)); anchor('oxPump', T_, tp(0.25, 2.6, 0))
  anchor('fuelPump', T_, tp(0.23, 1.95, 0)); anchor('cartridge', T_, tp(0.15, 1.45, 0))

  // ================================================================ hot-gas duct, main lines, valves
  // the turbine exhaust duct from the turbine (TPA top) into the side of the dome [S]
  {
    const a = tp(-0.29, 2.985, 0), b = V(rInj * 0.7, S.inj + 0.2, 0)
    add(G.lines, 'Turbine exhaust (hot-gas) duct', pipeGeo([a.clone().add(V(0.08 * s, 0, 0)), V((a.x + b.x) / 2, a.y + 0.03 * s, 0), b.clone().add(V(-0.04, -0.02, 0))], tpR(0.12), 0.08, 24, 30), M.turbine)
    add(G.lines, 'Hot-gas duct flange', aimGeo(lo ? new T.CylinderGeometry(tpR(0.16), tpR(0.16), 0.03, 24) : flangeGeo(tpR(0.16), 0.03, 20, 0.008), a.clone().add(V(-0.0, 0, 0)), V(-1, 0, 0)), M.machined)
    anchor('duct', G.lines, V((a.x + b.x) / 2, a.y + 0.2, 0))
  }
  // oxidizer: main pump discharge round the -z side up to the preburner through the main oxidizer valve [S]
  const oxLine = [tp(0.0, 2.62, -0.27), tp(0.0, 2.62, -0.4), tp(0.0, 3.22, -0.4), tp(0.0, 3.22, -0.18)]
  add(G.lines, 'Oxidizer line to the preburner', pipeGeo(oxLine, tpR(0.075), 0.12, 20, 30), M.line)
  add(G.valves, 'Main oxidizer valve', cylGeo(tp(0, 2.85, -0.4), tp(0, 3.0, -0.4), tpR(0.11), tpR(0.11), 20), M.valve)
  add(G.valves, 'Main oxidizer valve actuator', new T.BoxGeometry(tpR(0.14), tpR(0.12), tpR(0.1)), M.valve, tp(0.0, 2.93, -0.52)) // (finish rounds boxes from their parameters: place them by position, never by translating the geometry)
  // fuel: main pump discharge -> main fuel valve -> the coolant inlet manifold below the throat [S]
  const fv = tp(-0.25, 1.83, 0.16)
  const fuelLine = [tp(-0.12, 1.95, 0.16), fv, V(manR + 0.02, S.manifold + 0.04, 0.16)]
  add(G.lines, 'Fuel line to the coolant manifold', pipeGeo([fuelLine[0], fuelLine[1], fuelLine[1].clone().setY(S.manifold + 0.06), V(manR * 0.98, S.manifold + 0.06, manR * 0.3)], tpR(0.06), 0.08, 18, 30), M.line)
  add(G.valves, 'Main fuel valve', aimGeo(new T.CylinderGeometry(tpR(0.09), tpR(0.09), tpR(0.18), 20), fv, V(0, 1, 0)), M.valve)
  if (!lo) {
    // kick-stage fuel up the -z/+x side to the preburner through the thrust control valve [S]
    const kick = [tp(0, 1.96, -0.3), tp(0.12, 1.96, -0.36), tp(0.18, 2.45, -0.36), tp(0.18, 3.3, -0.3), tp(0.13, 3.42, -0.17)]
    add(G.lines, 'Kick-stage fuel line to the preburner', pipeGeo(kick, tpR(0.03), 0.08, 12), M.line)
    add(G.valves, 'Thrust control valve', cylGeo(tp(0.18, 2.4, -0.36), tp(0.18, 2.55, -0.36), tpR(0.06), tpR(0.06), 16), M.valve)
    add(G.valves, 'Preburner fuel shutoff valve', aimGeo(new T.CylinderGeometry(tpR(0.05), tpR(0.05), tpR(0.06), 16), tp(0, 3.655 + 0.02, 0), V(0, 1, 0)), M.valve)
    add(G.lines, 'Preburner fuel shutoff line', pipeGeo([tp(0, 3.68, -0.03), tp(0, 3.68, -0.12), tp(0.0, 3.6, -0.16)], tpR(0.016), 0.03), M.lineSmall)
    // mixture-ratio control valve on the fuel line [S]
    add(G.valves, 'Mixture ratio control valve', new T.BoxGeometry(tpR(0.12), tpR(0.12), tpR(0.12)), M.valve, fv.clone().add(V(0, tpR(0.14), 0)))
    // turbine exhaust tap for LOX tank pressurisation, up to the interface plane [S]
    add(G.lines, 'LOX tank pressurisation tap (turbine gas)', pipeGeo([tp(0.0, 2.98, 0.3), tp(0.0, 2.98, 0.38), V(S.tpX - 0.15, S.yI - 0.02, 0.34)], tpR(0.025), 0.06), M.line)
    add(G.lines, 'Pressurisation interface flange', aimGeo(flangeGeo(0.045, 0.02, 6, 0.006), V(S.tpX - 0.15, S.yI, 0.34), V(0, 1, 0)), M.machined)
  }

  // ================================================================ small lines and harness (dense plumbing) [M]
  // Routed like the real thing: out of the port on a short stub, a vertical run held off the housing by stand-off clips,
  // an arc round the TPA or the chamber at a constant stand-off, a straight hop across on the +-z sides, in to the port.
  if (!lo) {
    const small = [], harness = [], clips = []
    // TPA outer radius (NK-33 numbers) incl. volutes and flanges, and its max over a height range
    const TPR = [[3.705, 0.06], [3.66, 0.13], [3.58, 0.2], [3.5, 0.215], [3.12, 0.245], [3.09, 0.275], [2.97, 0.32], [2.87, 0.26], [2.69, 0.23], [2.62, 0.29], [2.55, 0.23], [2.34, 0.25], [2.31, 0.275], [2.22, 0.275], [2.18, 0.21], [2.07, 0.22], [1.95, 0.265], [1.82, 0.2], [1.7, 0.185], [1.31, 0.14]]
    const tpRad = (y) => { if (y >= TPR[0][0]) return TPR[0][1]; for (let i = 1; i < TPR.length; i++) if (y >= TPR[i][0]) { const [y0, r0] = TPR[i - 1], [y1, r1] = TPR[i]; return r1 + (r0 - r1) * (y - y1) / Math.max(1e-6, y0 - y1) } return 0.14 }
    const tpMax = (y0, y1) => { let m = 0; for (let k = 0; k <= 24; k++) m = Math.max(m, tpRad(Math.min(y0, y1) + Math.abs(y1 - y0) * k / 24)); return m }
    const TP = (rr, a, y) => V(S.tpX + rr * Math.sin(a), y, rr * Math.cos(a))
    const CH = (rr, a, y) => P(rr, a, y)
    const arc = (C, rr, y, a0, a1) => { let d = a1 - a0; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; const n = Math.max(2, Math.ceil(Math.abs(d) / 0.25)); const o = []; for (let i = 1; i < n; i++) o.push(C(rr, a0 + d * i / n, y)); return o }
    const RCH = rInj + 0.085 // chamber stand-off (clear of the injector flange and the fuel manifold)
    const clip = (p, toward) => clips.push(cylGeo(p, toward, 0.006, 0.006, 6), new T.TorusGeometry(0.014, 0.004, 6, 12).rotateX(PI / 2).translate(p.x, p.y, p.z))
    // TPA -> TPA: out, up/down at the stand-off, round, in
    const tt = (ya, aa, yb, ab, r, list = small) => {
      const R0 = tpMax(ya, yb) + 0.03 + r
      const pa = TP(tpRad(ya) - 0.005, aa, ya), pb = TP(tpRad(yb) - 0.005, ab, yb)
      const pts = [pa, TP(R0, aa, ya), TP(R0, aa, yb), ...arc(TP, R0, yb, aa, ab), TP(R0, ab, yb), pb]
      list.push(pipeGeo(pts, r, 0.035, 8, 60))
      const ym = (ya + yb) / 2
      if (Math.abs(ya - yb) > 0.15) clip(TP(R0, aa, ym), TP(tpRad(ym) - 0.004, aa, ym))
    }
    // chamber -> chamber (barrel)
    const cc = (ya, aa, yb, ab, r, list = small) => {
      const pa = CH(rInj - 0.004, aa, ya), pb = CH(rInj - 0.004, ab, yb)
      const pts = [pa, CH(RCH, aa, ya), CH(RCH, aa, yb), ...arc(CH, RCH, yb, aa, ab), CH(RCH, ab, yb), pb]
      list.push(pipeGeo(pts, r, 0.035, 8, 60))
      if (Math.abs(ya - yb) > 0.12) { const ym = (ya + yb) / 2; clip(CH(RCH, aa, ym), CH(rInj - 0.004, aa, ym)) }
    }
    // TPA (on its +-z side) -> chamber (on its +-z side): up/down beside the TPA, straight across, in
    const tc = (ya, aa, yb, ab, r, list = small) => {
      const R0 = tpMax(ya, yb) + 0.03 + r
      const pa = TP(tpRad(ya) - 0.005, aa, ya), pb = CH(rInj - 0.004, ab, yb)
      const pts = [pa, TP(R0, aa, ya), TP(R0, aa, yb), CH(RCH, ab, yb), pb]
      list.push(pipeGeo(pts, r, 0.035, 8, 60))
      if (Math.abs(ya - yb) > 0.15) { const ym = (ya + yb) / 2; clip(TP(R0, aa, ym), TP(tpRad(ym) - 0.004, aa, ym)) }
    }
    const rr = () => 0.006 + R() * 0.006
    const side = () => (R() < 0.5 ? 1 : -1)
    // TPA side faces: alpha in +-(0.15..0.85) pi (not toward the chamber (-x, -pi/2) nor straight out)
    for (let i = 0; i < 16; i++) { const sg = side(); tt(1.9 + R() * 1.5, sg * (0.1 + R() * 0.75) * PI, 1.9 + R() * 1.5, sg * (0.1 + R() * 0.75) * PI, rr()) }
    for (let i = 0; i < 16; i++) { const sg = side(); tc(1.95 + R() * 1.2, sg * (0.6 + R() * 0.3) * PI, S.inj - 0.42 + R() * 0.3, sg * (0.1 + R() * 0.3) * PI, rr()) }
    for (let i = 0; i < 10; i++) cc(S.inj - 0.42 + R() * 0.3, (R() * 2 - 1) * PI, S.inj - 0.42 + R() * 0.3, (R() * 2 - 1) * PI, rr())
    add(G.lines, 'Small lines (sense, purge, pneumatic)', merge(small), M.lineSmall)
    add(G.lines, 'Small-line stand-off clips', merge(clips), M.manifold)
    // harness: from a connector bracket at the top (-x) down the chamber's -x side, round it, to the sensors [S fig. 3]
    const hb = V(-0.36, S.yI - 0.08, -0.04)
    const hm = aj ? M.usHarness : M.harness
    const nH = aj ? 12 : 8
    for (let i = 0; i < nH; i++) {
      const r = aj ? 0.011 : 0.008
      const ah = -PI / 2 + (i - nH / 2) * 0.035 // leave the bracket side by side
      const Rh = RCH + 0.03 + (i % 3) * 0.022
      const start = hb.clone().add(V(0, 0, -0.1 + i * 0.2 / nH))
      const yb = S.inj - 0.4 + R() * 0.32
      const toTpa = i % 3 === 0
      const ab = toTpa ? side() * (0.15 + R() * 0.2) * PI : (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.4) * PI
      const pts = [start, CH(Rh, ah, start.y - 0.02), CH(Rh, ah, yb), ...arc(CH, Rh, yb, ah, ab), CH(Rh, ab, yb)]
      if (toTpa) { const at = Math.sign(ab) * 0.7 * PI; const yt = 2.0 + R() * 0.9; pts.push(TP(tpMax(yt, yb) + 0.06, at, yb), TP(tpMax(yt, yb) + 0.06, at, yt), TP(tpRad(yt) - 0.005, at, yt)) }
      else pts.push(CH(rInj - 0.004, ab, yb))
      harness.push(pipeGeo(pts, r, 0.05, 8, 50))
    }
    for (const y of [S.inj - 0.1, S.inj - 0.3]) clip(CH(RCH + 0.05, -PI / 2, y), CH(rInj - 0.004, -PI / 2, y))
    add(G.harness, aj ? 'US wiring harness (braided bundles)' : 'Wiring harness (braided)', merge(harness), hm)
    add(G.harness, 'Harness connector bracket', new T.BoxGeometry(0.06, 0.08, 0.3), M.valve, hb)
    add(G.harness, 'Harness bracket strut', cylGeo(hb.clone().add(V(0.02, 0, 0)), V(-rInj * 0.55, S.dome - 0.05, 0.0), 0.012, 0.012, 8), M.machined)
    const nConn = aj ? 4 : 3
    for (let k = 0; k < nConn; k++) add(G.harness, aj ? 'US electrical connector' : 'Electrical connector', cylGeo(hb.clone().add(V(-0.0, 0.02, -0.1 + k * 0.2 / (nConn - 1))), hb.clone().add(V(-0.0, aj ? 0.14 : 0.1, -0.1 + k * 0.2 / (nConn - 1))), aj ? 0.028 : 0.022, aj ? 0.028 : 0.022, 14), M.connector)
    anchor('harness', G.harness, hb.clone().add(V(-0.15, 0.1, 0)))
    anchor('lines', G.lines, TP(0.45, PI * 0.6, 2.4))
    // the injector face seen up the throat: coaxial elements on a copper-coloured face [S coaxial, M pattern]
    {
      const gs = [new T.CircleGeometry(S.rc + 0.002, 64).rotateX(PI / 2)]
      for (let ring = 0; ring < 7; ring++) { const rr0 = ring * 0.033, n = ring ? Math.round(2 * PI * rr0 / 0.03) : 1; for (let k = 0; k < n; k++) { const a = (k / n) * 2 * PI + ring * 0.2; gs.push(new T.CylinderGeometry(0.009, 0.011, 0.012, 8).translate(Math.sin(a) * rr0, -0.006, Math.cos(a) * rr0)) } }
      add(G.chamber, 'Injector face (coaxial elements)', merge(gs), M.injFace, [0, S.inj - 0.004, 0])
    }
  }

  // ================================================================ NK-33 / AJ26 specifics
  if (v === 'nk33' || lo) {
    // the N1 thrust truss: four pads on a square at the interface plane, two legs each to the injector flange [S]
    const c = lo ? 0.3 : 0.34, gs = []
    const pads = [[c, c], [-c, c], [-c, -c], [c, -c]].map(([x, z]) => V(x, S.yI, z))
    const foot = (a) => P(rInj + 0.03, a, S.inj + 0.03)
    for (const p of pads) {
      const a = Math.atan2(p.x, p.z)
      for (const da of [-0.55, 0.55]) gs.push(cylGeo(p.clone().add(V(0, -0.03, 0)), foot(a + da), 0.024, 0.024, 10))
      gs.push(new T.BoxGeometry(0.11, 0.035, 0.11).translate(p.x, p.y - 0.0175, p.z))
      gs.push(cylGeo(p.clone().add(V(0, -0.03, 0)), foot(a).setY(S.inj + 0.03), 0.02, 0.02, 10))
    }
    // the top square frame between the pads
    for (let k = 0; k < 4; k++) gs.push(cylGeo(pads[k].clone().add(V(0, -0.045, 0)), pads[(k + 1) % 4].clone().add(V(0, -0.045, 0)), 0.02, 0.02, 10))
    add(G.mount, lo ? 'NK-15 thrust truss' : 'Thrust truss (N1: fixed, 4 pads)', merge(gs), M.truss)
    anchor('mount', G.mount, V(-c, S.yI + 0.05, c))
  }
  if (v === 'nk33') {
    // two nitrogen bottles (start/purge gas) on the -x side, and the three pyro valves (removed by Aerojet) [S]
    for (const z of [-0.2, 0.2]) {
      const at = V(-rInj - 0.12, S.inj - 0.5, z)
      add(G.valves, 'Nitrogen bottle', new T.SphereGeometry(0.1, 24, 16), M.bottle, at)
      add(G.valves, 'Nitrogen bottle strap', new T.TorusGeometry(0.1, 0.008, 6, 32), M.machined, at)
      add(G.valves, 'Nitrogen bottle bracket', cylGeo(at.clone().add(V(0.06, 0, 0)), V(-rInj + 0.004, S.inj - 0.5, z * 0.8), 0.012, 0.012, 8), M.machined)
      add(G.lines, 'Nitrogen line', pipeGeo([at.clone().add(V(0, 0.09, 0)), at.clone().add(V(0, 0.2, 0)), V(-rInj - 0.05, S.inj - 0.12, z * 0.5), V(-rInj - 0.0, S.inj - 0.12, z * 0.5)], 0.008, 0.04), M.lineSmall)
    }
    for (const [n, p] of [['Pyro valve (LOX chilldown)', tp(-0.05, 2.5, -0.42)], ['Pyro valve (shutdown purge)', V(-rInj - 0.06, S.inj - 0.2, 0.0)], ['Pyro valve (preburner shutoff)', tp(-0.1, 3.45, -0.25)]]) {
      add(G.valves, n, new T.CylinderGeometry(0.035, 0.035, 0.1, 14), M.valve, p)
      add(G.valves, 'Pyro squib', cylGeo(p.clone().add(V(0, 0.05, 0)), p.clone().add(V(0, 0.09, 0)), 0.014, 0.014, 10), M.connector)
      add(G.valves, 'Pyro valve mount', cylGeo(p, n.includes('purge') ? V(-rInj + 0.004, p.y, 0) : tp(-0.0, p.y, p.z > 0 ? 0.2 : -0.2).setX(p.x), 0.01, 0.01, 6), M.machined)
    }
    anchor('n2', G.valves, V(-rInj - 0.3, S.inj - 0.5, 0))
  }
  return { g, groups: G, anchors, jacket, inner: innerMesh, rInj, manR }
}

/** the AJ26 additions round an engine built with buildEngine(..., 'aj26'); vehicle-side parts go to `veh` */
function addAJ26(e, S, M, veh, eng) {
  const G = e.groups
  const add = (grp, name, geo, mat, at) => { const m = new T.Mesh(geo, mat); m.name = name; if (at) m.position.set(...(at.isVector3 ? at.toArray() : at)); m.castShadow = m.receiveShadow = true; grp.add(m); return m }
  const rInj = e.rInj, yI = S.yI
  // thrust mount: split ring round the chamber head (bolted to the injector flange) and a cone up to the bearing [S]
  add(G.mount, 'Thrust mount split ring', lathe([[rInj + 0.03, S.inj + 0.032], [rInj + 0.07, S.inj + 0.032], [rInj + 0.07, S.inj + 0.1], [rInj + 0.0, S.inj + 0.1]], 96), M.mount)
  add(G.mount, 'Thrust mount cone', lathe([[rInj + 0.035, S.inj + 0.098], [rInj * 0.72, S.inj + 0.24], [0.17, yI - 0.12], [0.14, yI - 0.07]], 96), M.mount)
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * PI * 2 + PI / 8
    const p0 = P(rInj + 0.05, a, S.inj + 0.1), p1 = P(0.15, a, yI - 0.09)
    add(G.mount, 'Thrust mount rib', cylGeo(p0, p1, 0.018, 0.012, 6), M.mount)
  }
  add(G.mount, 'Bolts (split ring)', boltRing(rInj + 0.05, S.inj + 0.104, 36, 0.008, 0.014), M.bolt)
  // the spherical gimbal bearing (SSME-derived): lower race on the engine, upper block on the vehicle [S]
  add(G.mount, 'Gimbal bearing lower race', lathe([[0.14, yI - 0.072], [0.12, yI - 0.03], [0.07, yI - 0.012]], 48), M.bearing)
  add(G.mount, 'Gimbal bearing ball', new T.SphereGeometry(0.075, 32, 16), M.bearing, [0, yI, 0])
  add(veh, 'Gimbal bearing upper block (vehicle side)', new T.CylinderGeometry(0.13, 0.11, 0.12, 32), M.mount, [0, yI + 0.075 + 0.06 - 0.008, 0])
  add(veh, 'Vehicle thrust pad', new T.BoxGeometry(0.42, 0.04, 0.42), M.mount, [0, yI + 0.075 + 0.12 + 0.02 - 0.01, 0])
  // two titanium arms on the engine, an actuator from each arm tip up to the vehicle [S: two arms, hydraulic; geometry M]
  const acts = {}
  for (const [ax, phi] of [['pitch', -PI / 2], ['yaw', PI]]) {
    const tip = P(0.56, phi, S.inj + 0.2)
    add(G.mount, `Actuator arm (${ax})`, cylGeo(P(rInj * 0.72 + 0.01, phi, S.inj + 0.2), tip, 0.035, 0.028, 10), M.arm)
    add(G.mount, `Actuator arm brace (${ax})`, cylGeo(P(rInj + 0.05, phi, S.inj + 0.09), tip, 0.022, 0.02, 8), M.arm)
    add(G.mount, `Actuator clevis on the arm (${ax})`, new T.SphereGeometry(0.04, 16, 10), M.bearing, tip)
    const top = P(0.38, phi, yI + 0.2)
    const dir = top.clone().sub(tip), L = dir.length()
    // body on the vehicle clevis (pivot), the rod in its own pivot on the arm clevis; both point at each other
    const pb = pivot(veh, `aj26_actuator_${ax}_body`, top.toArray(), dir.clone().normalize().toArray())
    const q = new T.Quaternion().setFromUnitVectors(Yv, dir.clone().normalize().negate())
    const body = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, L * 0.6, 20).translate(0, L * 0.3 + 0.02, 0).applyQuaternion(q), M.actuator); body.name = `Hydraulic actuator body (${ax})`; pb.add(body)
    const valveBox = new T.Mesh(new T.BoxGeometry(0.1, 0.12, 0.09), M.actuator); valveBox.position.set(0.07, L * 0.25, 0).applyQuaternion(q); valveBox.quaternion.copy(q); valveBox.name = `Actuator servo valve (${ax})`; pb.add(valveBox)
    const gland = new T.Mesh(lathe([[0.024, L * 0.62 + 0.02], [0.058, L * 0.62 + 0.02], [0.058, L * 0.62 + 0.05], [0.024, L * 0.62 + 0.05]], 24).applyQuaternion(q), M.rod); gland.name = `Actuator rod gland (${ax})`; pb.add(gland)
    const vcl = new T.Mesh(new T.SphereGeometry(0.045, 16, 10), M.bearing); vcl.name = `Actuator clevis on the vehicle (${ax})`; pb.add(vcl)
    const vbr = new T.Mesh(cylGeo(V(0, 0, 0), V(-top.x * 0.4, 0.12, -top.z * 0.4), 0.03, 0.03, 10), M.mount); vbr.name = `Vehicle clevis bracket (${ax})`; pb.add(vbr)
    const pr = pivot(eng, `aj26_actuator_${ax}_rod`, tip.toArray(), dir.clone().normalize().toArray())
    const rod = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, L * 0.5, 14).translate(0, L * 0.25, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(Yv, dir.clone().normalize())), M.rod); rod.name = `Actuator piston rod (${ax})`; pr.add(rod)
    // hydraulic hoses: fuel tap-off at the fuel pump discharge drives the actuators [S]
    add(G.lines, `Hydraulic hose to the ${ax} actuator`, pipeGeo([V(S.tpX - 0.12, 1.98, 0.2), V(S.tpX - 0.3, 2.3, 0.35), tip.clone().add(V(0, -0.15, 0)).multiplyScalar(1.12), tip.clone().add(V(0, -0.035, 0))], 0.012, 0.1, 8), M.usHarness)
    acts[ax] = { body: pb, rod: pr }
  }
  // electromechanical actuators on the thrust-control and mixture-ratio valves (US 28 V) [S]
  for (const [n, at] of [['EM actuator (thrust control valve)', V(S.tpX + 0.18, 2.47, -0.47)], ['EM actuator (mixture ratio valve)', V(S.tpX - 0.25, 2.05, 0.3)]]) {
    add(G.valves, n, new T.BoxGeometry(0.11, 0.09, 0.13), M.emActuator, at)
    add(G.valves, 'EM actuator motor', cylGeo(at.clone().add(V(0, 0.045, 0)), at.clone().add(V(0, 0.15, 0)), 0.035, 0.035, 14), M.emActuator)
  }
  add(G.valves, 'EM actuator link', cylGeo(V(S.tpX + 0.18, 2.47, -0.41), V(S.tpX + 0.18, 2.47, -0.36), 0.015, 0.015, 8), M.machined)
  add(G.valves, 'EM actuator link', cylGeo(V(S.tpX - 0.25, 2.0, 0.24), V(S.tpX - 0.25, 1.98, 0.16), 0.015, 0.015, 8), M.machined)
  // solenoid-piloted nitrogen valves where the pyro valves were; the fluid interface panel on -x [S]
  for (const p of [V(S.tpX - 0.05, 2.5, -0.42), V(-rInj - 0.07, S.inj - 0.2, 0.0), V(S.tpX - 0.1, 3.45, -0.25)]) {
    add(G.valves, 'Solenoid-piloted nitrogen valve', new T.BoxGeometry(0.07, 0.1, 0.07), M.valve, p)
    add(G.valves, 'Solenoid coil', cylGeo(p.clone().add(V(0, 0.05, 0)), p.clone().add(V(0, 0.11, 0)), 0.025, 0.025, 12), M.emActuator)
    add(G.valves, 'Valve mount', cylGeo(p, p.x < 0 ? V(-rInj + 0.004, p.y, 0) : V(p.x, p.y, Math.sign(p.z) * 0.2), 0.01, 0.01, 6), M.machined)
  }
  const fp = V(-rInj - 0.2, S.inj - 0.45, 0)
  add(G.valves, 'Fluid interface panel', new T.BoxGeometry(0.02, 0.3, 0.36), M.panel, fp)
  for (let i = 0; i < 6; i++) add(G.valves, 'Interface panel fitting', cylGeo(fp.clone().add(V(-0.01, -0.09 + (i % 2) * 0.18, -0.12 + Math.floor(i / 2) * 0.12)), fp.clone().add(V(-0.06, -0.09 + (i % 2) * 0.18, -0.12 + Math.floor(i / 2) * 0.12)), 0.014, 0.014, 6), M.machined)
  for (const z of [-0.12, 0.12]) add(G.valves, 'Interface panel bracket', cylGeo(fp.clone().add(V(0.01, 0, z)), V(-rInj + 0.004, S.inj - 0.45, z * 0.6), 0.012, 0.012, 8), M.machined)
  return acts
}

// ------------------------------------------------------------ public builders
function wrap(name, S, v, opts) {
  const M = opts.mat ?? NK_MAT()
  const root = new T.Group(); root.name = name
  root.userData = { units: 'metres', up: '+y', origin: 'nozzle exit plane on the axis', facts: 'scripts/crafts/NK33-FACTS.md', heightMetres: S.L }
  const e = buildEngine(S, M, v, { covers: opts.covers ?? v === 'nk33', nozzle: opts.nozzle })
  e.g.name = v === 'aj26' ? 'AJ26-62 engine' : 'NK-33 engine'
  root.add(e.g)
  return { root, e, M }
}
/** NK-33 (11D111) as built for the N1 8L (1969-74), fixed mount (thrust truss), port covers on (as stored) */
export function buildNK33(opts = {}) {
  const S = NK33
  const { root, e, M } = wrap('NK-33 (11D111)', S, 'nk33', opts)
  markPivot(e.g, 'nk33_mount', [0, S.yI, 0])
  finish(root, opts.finish)
  return { root, groups: e.groups, anchors: e.anchors, mat: M, dims: S, engine: e.g }
}
/** AJ26-62 (Antares 2013-2014): gimballed on a spherical bearing (pivot_aj26_gimbal, axes x and z), actuator pivots */
export function buildAJ26(opts = {}) {
  const S = NK33
  const { root, e, M } = wrap('AJ26-62 (Aerojet NK-33)', S, 'aj26', { covers: false, ...opts })
  const gim = pivot(root, 'aj26_gimbal', [0, S.yI, 0], [1, 0, 0])
  gim.userData.axis2 = [0, 0, 1]
  gim.userData.range = '+-6 deg (Kistler AJ26-58 requirement) [S]'
  root.remove(e.g); gim.add(e.g); e.g.position.set(0, -S.yI, 0)
  const veh = new T.Group(); veh.name = 'Vehicle side (bearing block, actuator bodies)'; root.add(veh)
  const acts = addAJ26(e, S, M, veh, gim)
  // the rod pivots were made in engine coordinates inside the gimbal pivot: shift them like the engine
  for (const a of Object.values(acts)) a.rod.position.y -= S.yI
  const setGimbal = (pitch = 0, yaw = 0) => gim.rotation.set(pitch * D2R, 0, yaw * D2R)
  finish(root, opts.finish)
  return { root, groups: e.groups, anchors: e.anchors, mat: M, dims: S, engine: e.g, gimbal: gim, actuators: acts, vehicle: veh, setGimbal }
}

/**
 * NK-33 in storage [M: the Kuznetsov warehouse look]: standing on its nozzle lip on a low cradle, under a khaki
 * tarpaulin draped over the engine's own silhouette: tight over the turbopump top and the truss pads (a tent from the
 * high points, sagging between them), hanging from the widest point above down the sides, cinched by a rope at the
 * waist and one above the exit, flaring over the bell and bunching on the floor. Origin on the floor.
 * opts.engine (true; false = the same drape, no engine inside, for distant rows), opts.seed varies the folds.
 */
export function buildNK33Covered(opts = {}) {
  const S = NK33
  const M = opts.mat ?? NK_MAT()
  const root = new T.Group(); root.name = 'NK-33 in storage (tarpaulin)'
  root.userData = { units: 'metres', up: '+y', origin: 'floor under the engine axis', facts: 'scripts/crafts/NK33-FACTS.md' }
  const lift = 0.35 // exit plane above the floor [M]
  const add = (grp, name, geo, mat, at) => { const m = new T.Mesh(geo, mat); m.name = name; if (at) m.position.set(...at); m.castShadow = m.receiveShadow = true; grp.add(m); return m }
  const e = buildEngine(S, M, 'nk33', { covers: true })
  e.g.name = 'NK-33 engine'; e.g.position.y = lift
  root.add(e.g)
  markPivot(e.g, 'nk33_mount', [0, S.yI + lift, 0])
  root.updateMatrixWorld(true)
  // ---- the engine's surface, sampled every ~2.5 cm (what the cloth can rest on)
  const pts = []
  {
    const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), U = new T.Vector3(), W2 = new T.Vector3()
    e.g.traverse((o) => {
      if (!o.isMesh) return
      const g = o.geometry, p = g.attributes.position, ix = g.index
      const nt = (ix ? ix.count : p.count) / 3
      for (let t = 0; t < nt; t++) {
        const v = (k) => (ix ? ix.getX(3 * t + k) : 3 * t + k)
        A.fromBufferAttribute(p, v(0)).applyMatrix4(o.matrixWorld); B.fromBufferAttribute(p, v(1)).applyMatrix4(o.matrixWorld); C.fromBufferAttribute(p, v(2)).applyMatrix4(o.matrixWorld)
        const area = U.subVectors(B, A).cross(W2.subVectors(C, A)).length() / 2
        const n = Math.min(400, Math.ceil(area / 0.0006))
        for (let s = 0; s < n; s++) {
          let a = (s * 0.618034 + 0.17) % 1, b = (s * 0.754878 + 0.31) % 1
          if (a + b > 1) { a = 1 - a; b = 1 - b }
          pts.push(A.x + (B.x - A.x) * a + (C.x - A.x) * b, A.y + (B.y - A.y) * a + (C.y - A.y) * b, A.z + (B.z - A.z) * a + (C.z - A.z) * b)
        }
        pts.push(A.x, A.y, A.z)
      }
    })
  }
  const NT = 180, DY = 0.02, y0 = lift, off = 0.03
  let yMax = 0
  for (let i = 1; i < pts.length; i += 3) yMax = Math.max(yMax, pts[i])
  const NY = Math.ceil((yMax - y0) / DY) + 2
  const raw = new Float32Array(NY * NT)
  const thOf = (i) => (i / NT) * PI * 2
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i], y = pts[i + 1], z = pts[i + 2]
    if (y < y0) continue
    const j = Math.min(NY - 1, Math.floor((y - y0) / DY))
    const k = Math.floor((((Math.atan2(z, x) / (PI * 2)) + 1) % 1) * NT) % NT
    const r = Math.hypot(x, z)
    if (r > raw[j * NT + k]) raw[j * NT + k] = r
  }
  // spread each row by a bin either way (a part between bins still holds the cloth)
  for (let j = 0; j < NY; j++) { const row = raw.slice(j * NT, j * NT + NT); for (let k = 0; k < NT; k++) raw[j * NT + k] = Math.max(row[k], row[(k + 1) % NT] * 0.995, row[(k + NT - 1) % NT] * 0.995) }
  // the convex hull of a row (the cloth spans gaps), as a radius along each bin direction
  const hullRow = (row) => {
    const P2 = []
    for (let k = 0; k < NT; k++) { const r = Math.max(row[k], 0.06), t = thOf(k + 0.5); P2.push([Math.cos(t) * r, Math.sin(t) * r]) }
    P2.sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    const lo = [], hi = []
    for (const p of P2) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p) }
    for (let i = P2.length - 1; i >= 0; i--) { const p = P2[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p) }
    const H = [...lo.slice(0, -1), ...hi.slice(0, -1)]
    const out = new Float32Array(NT)
    for (let k = 0; k < NT; k++) {
      const t = thOf(k + 0.5), dx = Math.cos(t), dz = Math.sin(t)
      let best = 0
      for (let i = 0; i < H.length; i++) {
        const a = H[i], b = H[(i + 1) % H.length]
        const ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex
        if (Math.abs(den) < 1e-12) continue
        const s = (a[0] * ez - a[1] * ex) / den, u = (a[0] * dz - a[1] * dx) / den
        if (s > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.max(best, s)
      }
      out[k] = best
    }
    return out
  }
  const hull = new Float32Array(NY * NT)
  for (let j = 0; j < NY; j++) hull.set(hullRow(raw.subarray(j * NT, j * NT + NT)), j * NT)
  // the drape: sag 35 % of the way into the gaps between high points, then hang from above (the cloth slants in at most
  // 0.45 m per metre under an overhang), smoothed, never closer than `off` to the engine
  const yRim = lift + S.yI - 0.12
  const R = new Float32Array(NY * NT)
  for (let j = 0; j < NY; j++) for (let k = 0; k < NT; k++) { const h = hull[j * NT + k], r = raw[j * NT + k]; R[j * NT + k] = h - 0.2 * (h - r) + off }
  for (let j = NY - 2; j >= 0; j--) for (let k = 0; k < NT; k++) R[j * NT + k] = Math.max(R[j * NT + k], R[(j + 1) * NT + k] - 0.45 * DY)
  // the minimum radius the cloth may come to: the engine dilated (max over ±4 bins, ±3 rows) then blurred, so the
  // constraint itself is smooth and pulling the cloth onto it leaves no bin-sized spikes
  const F = new Float32Array(NY * NT)
  for (let j = 0; j < NY; j++) for (let k = 0; k < NT; k++) {
    let m = 0
    for (let dj = -5; dj <= 5; dj++) { const jj = Math.min(NY - 1, Math.max(0, j + dj)); for (let dk = -6; dk <= 6; dk++) m = Math.max(m, raw[jj * NT + (k + dk + NT) % NT]) }
    F[j * NT + k] = m
  }
  for (let pass = 0; pass < 10; pass++) {
    const Q = F.slice()
    for (let j = 0; j < NY; j++) for (let k = 0; k < NT; k++) F[j * NT + k] = Math.max(raw[j * NT + k], (Q[j * NT + k] * 2 + Q[j * NT + (k + 1) % NT] + Q[j * NT + (k + NT - 1) % NT] + Q[Math.min(NY - 1, j + 1) * NT + k] + Q[Math.max(0, j - 1) * NT + k]) / 6)
  }
  const floorR = (j, k) => F[j * NT + k] + off
  // smoothing: the canvas is stiff, it bridges anything smaller than a hand (small lines, clips, bolts)
  for (let pass = 0; pass < 36; pass++) {
    const Q = R.slice()
    for (let j = 0; j < NY; j++) for (let k = 0; k < NT; k++) {
      const a = Q[j * NT + (k + 2) % NT] + Q[j * NT + (k + 1) % NT], b = Q[j * NT + (k + NT - 2) % NT] + Q[j * NT + (k + NT - 1) % NT], c = Q[Math.min(NY - 1, j + 1) * NT + k] + Q[Math.min(NY - 1, j + 2) * NT + k], d = Q[Math.max(0, j - 1) * NT + k] + Q[Math.max(0, j - 2) * NT + k]
      R[j * NT + k] = Math.max(pass < 24 ? 0 : pass < 30 ? floorR(j, k) : Math.max(raw[j * NT + k], raw[Math.max(0, j - 1) * NT + k], raw[Math.min(NY - 1, j + 1) * NT + k]) + 0.012, (Q[j * NT + k] * 2 + a + b + c + d) / 10)
    }
  }
  // ropes: one at the waist (just above the throat), one above the exit band; the cloth is cinched to the hull there
  const ropesY = [lift + S.yt + 0.08, lift + S.band[1] + 0.12]
  for (const yr of ropesY) {
    for (let j = 0; j < NY; j++) {
      const w = Math.exp(-(((y0 + j * DY - yr) / 0.1) ** 2))
      if (w < 0.01) continue
      for (let k = 0; k < NT; k++) R[j * NT + k] = Math.max(floorR(j, k), R[j * NT + k] * (1 - w) + (hull[j * NT + k] + off * 0.7) * w)
    }
  }
  const Rat = (k, y) => {
    const f = Math.min(NY - 1.001, Math.max(0, (y - y0) / DY)), j = Math.floor(f), t = f - j
    const kk = ((k % NT) + NT) % NT
    return R[j * NT + kk] * (1 - t) + R[(j + 1) * NT + kk] * t
  }
  const rawAt = (k, y) => { const f = Math.min(NY - 1.001, Math.max(0, (y - y0) / DY)), j = Math.floor(f), t = f - j, kk = ((k % NT) + NT) % NT; return F[j * NT + kk] * (1 - t) + F[(j + 1) * NT + kk] * t } // the smooth engine envelope
  // ---- the top: a tent over the high points (cloth slope 0.9), on a 3 cm grid of the highest point per cell
  const cell = 0.03, sup = new Map()
  for (let i = 0; i < pts.length; i += 3) {
    if (pts[i + 1] < yRim - 0.05) continue
    const key = `${Math.round(pts[i] / cell)},${Math.round(pts[i + 2] / cell)}`
    if (!(sup.get(key) >= pts[i + 1])) sup.set(key, pts[i + 1])
  }
  const SUP = [...sup].map(([k, y]) => { const [a, b] = k.split(',').map(Number); return [a * cell, y, b * cell] })
  const tentX = (x, z) => { let h = -1e9; for (const [a, y, b] of SUP) { const v = y + 0.012 - 0.75 * (Math.sqrt((x - a) ** 2 + (z - b) ** 2 + 0.0144) - 0.12); if (v > h) h = v } return h }
  // tabulated on a 2 cm grid (bilinear) so the cap can be ray-traced
  const TG = 0.02, TN = 140, TH = new Float32Array((TN + 1) * (TN + 1))
  for (let a = 0; a <= TN; a++) for (let b = 0; b <= TN; b++) TH[a * (TN + 1) + b] = tentX((a - TN / 2) * TG, (b - TN / 2) * TG)
  const tent = (x, z) => {
    const fa = Math.min(TN - 1.001, Math.max(0, x / TG + TN / 2)), fb = Math.min(TN - 1.001, Math.max(0, z / TG + TN / 2)), a = Math.floor(fa), b = Math.floor(fb), u = fa - a, v = fb - b
    const h = (i, j) => TH[i * (TN + 1) + j]
    return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - v) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * v
  }
  // ---- folds: vertical creases where the cloth hangs free (gap to the engine), growing toward the hem
  const Rr = rng((opts.seed ?? 1) * 31 + 7)
  const folds = Array.from({ length: 9 }, () => [3 + Math.floor(Rr() * 10), Rr() * PI * 2, 0.4 + Rr() * 0.6, Rr() * 3])
  const fold = (th, y, gap) => {
    const down = Math.min(1, Math.max(0, (yRim - y) / (yRim - lift)))
    let s = 0
    for (const [n, ph, a, sl] of folds) s += a * (0.5 + 0.5 * Math.sin(n * th + ph + sl * y))
    return Math.min(0.045, gap * 0.4 + 0.012 * down) * s / folds.length * 1.8
  }
  // ---- the mesh: one grid, columns round, rows from the apex (cap) down the side to the hem on the floor
  const NU = NT
  const capRows = 24
  const rimY = new Float32Array(NT), rimR = new Float32Array(NT)
  for (let k = 0; k < NT; k++) { rimR[k] = Rat(k, yRim); rimY[k] = yRim }
  // the cap, per column: the outline of (tent over the high points) ∪ (side cylinder below the rim) ∪ (a shoulder the
  // cloth rolls over, slanting in 0.9 m per metre up), traced by rays from (r 0, yRim) from straight up to horizontal,
  // then smoothed so the shoulder is round, never inside the tent or the side
  const capD = new Float32Array(capRows * NT), capMin = new Float32Array(capRows * NT)
  for (let k = 0; k < NT; k++) {
    const t = thOf(k + 0.5), cx = Math.cos(t), cz = Math.sin(t)
    for (let i = 0; i < capRows; i++) {
      const ph = (i / capRows) * PI / 2, sr = Math.sin(ph), cy = Math.cos(ph)
      let dT = 0, dS = 0
      for (let d = 2.4; d > 0; d -= 0.004) {
        const r = d * sr, y = yRim + d * cy
        const inTent = r <= rimR[k] && y <= tent(cx * r, cz * r), inSide = r <= rimR[k] && y <= yRim + 1e-6
        if (!dT && (inTent || inSide)) dT = d
        if (!dS && (inTent || inSide || (y <= yRim + 0.15 && r <= rimR[k] - 0.9 * (y - yRim)))) dS = d
        if (dT && dS) break
      }
      capMin[i * NT + k] = dT; capD[i * NT + k] = Math.max(dT, dS)
    }
  }
  { let m = 0; for (let k = 0; k < NT; k++) m = Math.max(m, capD[k]); capD.fill(m, 0, NT) } // one apex point
  for (let pass = 0; pass < 6; pass++) {
    const Q = capD.slice()
    for (let i = 1; i < capRows; i++) for (let k = 0; k < NT; k++) {
      const up = Q[(i - 1) * NT + k], dn = i + 1 < capRows ? Q[(i + 1) * NT + k] : rimR[k]
      capD[i * NT + k] = Math.max(capMin[i * NT + k], (Q[i * NT + k] * 2 + up + dn + Q[i * NT + (k + 1) % NT] + Q[i * NT + (k + NT - 1) % NT]) / 6)
    }
  }
  const rows = []
  for (let i = 0; i < capRows; i++) rows.push({ cap: i }) // apex ... just above the rim
  const nSide = Math.ceil((yRim - lift) / 0.025)
  for (let j = 0; j <= nSide; j++) rows.push({ side: j / nSide })
  const hem = [[-0.06, 0.04], [-0.14, 0.09], [-0.22, 0.14], [-0.29, 0.19], [-lift + 0.03, 0.24], [-lift + 0.012, 0.3], [-lift + 0.012, 0.38]]
  for (const [dy, dr] of hem) rows.push({ hem: [dy, dr] })
  const pos = [], uv = []
  const colU = (i) => (i / NU) * PI * 2 * 0.85 // metres round (a mean radius)
  for (const rw of rows) {
    for (let i = 0; i <= NU; i++) {
      const k = i % NT, t = thOf(k + 0.5), cx = Math.cos(t), cz = Math.sin(t)
      let x, y, z
      if (rw.cap !== undefined) {
        const ph = (rw.cap / capRows) * PI / 2, d = capD[rw.cap * NT + k]
        x = cx * d * Math.sin(ph); z = cz * d * Math.sin(ph); y = yRim + d * Math.cos(ph)
      } else if (rw.side !== undefined) {
        y = rimY[k] + (lift - rimY[k]) * rw.side
        const rr = Rat(k, y)
        const r = rr + fold(t, y, Math.max(0, rr - rawAt(k, y) - off))
        x = cx * r; z = cz * r
      } else {
        const [dy, dr] = rw.hem
        y = Math.max(0.012, lift + dy)
        const base = Rat(k, lift)
        const r = base + dr + fold(t, lift, 0.12) * (1 + dr * 4) + (dy < -lift + 0.05 ? 0.05 * (Math.sin(5 * t + folds[0][1]) * 0.6 + Math.sin(9 * t + folds[1][1]) * 0.4) * (0.6 + 0.4 * Math.sin(3 * t + folds[2][1])) : 0)
        x = cx * r; z = cz * r
      }
      pos.push(x, y, z)
      uv.push(colU(i), 0)
    }
  }
  // v: mean arc length down the rows (metres), so the canvas keeps its scale
  const W = NU + 1
  let acc = 0
  for (let j = 0; j < rows.length; j++) {
    if (j) { let s = 0; for (let i = 0; i < W; i++) { const a = ((j - 1) * W + i) * 3, b = (j * W + i) * 3; s += Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]) } acc += s / W }
    for (let i = 0; i < W; i++) uv[(j * W + i) * 2 + 1] = -acc
  }
  const idx = []
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < NU; i++) { const p = j * W + i; idx.push(p, p + W, p + 1, p + 1, p + W, p + W + 1) }
  const tg = new T.BufferGeometry()
  tg.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  tg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  tg.setIndex(idx)
  tg.computeVertexNormals()
  const tarp = add(root, 'Tarpaulin', tg, M.tarp)
  // ropes round the cloth (on its outside), knotted, a loose end hanging
  ropesY.forEach((yr, n) => {
    const rp = []
    for (let i = 0; i < 128; i++) { const k = (i / 128) * NT, t = thOf(k + 0.5); const rr = Rat(Math.floor(k), yr) + fold(t, yr, Math.max(0, Rat(Math.floor(k), yr) - rawAt(Math.floor(k), yr) - off)) + 0.011; rp.push(V(Math.cos(t) * rr, yr + 0.004 * Math.sin(i * 0.9), Math.sin(t) * rr)) }
    add(root, n ? 'Tie rope (above the exit)' : 'Tie rope (waist)', new T.TubeGeometry(new T.CatmullRomCurve3(rp, true), 256, 0.01, 6, true), M.rope)
    const k0 = Math.floor(NT * (0.3 + 0.2 * n)), t0 = thOf(k0 + 0.5), r0 = rp[Math.floor(128 * (0.3 + 0.2 * n))].clone().setY(0).length() + 0.012
    const knot = V(Math.cos(t0) * r0, yr, Math.sin(t0) * r0)
    add(root, 'Rope knot', new T.SphereGeometry(0.022, 10, 8), M.rope, knot.toArray())
    const end = [knot, knot.clone().add(V(Math.cos(t0) * 0.03, -0.12, Math.sin(t0) * 0.03)), knot.clone().add(V(Math.cos(t0) * 0.05, -0.3 - 0.1 * n, Math.sin(t0) * 0.05))]
    add(root, 'Rope end', new T.TubeGeometry(new T.CatmullRomCurve3(end), 24, 0.009, 6, false), M.rope)
  })
  // the cradle: a floor ring on four pads, six posts up to a ring under the nozzle lip (hidden by the hem) [M]
  const st = new T.Group(); st.name = 'Storage cradle'; root.add(st)
  {
    const gs = [new T.TorusGeometry(0.6, 0.03, 8, 64).rotateX(PI / 2).translate(0, 0.05, 0), new T.TorusGeometry(0.722, 0.022, 8, 96).rotateX(PI / 2).translate(0, lift - 0.022, 0)]
    for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; gs.push(cylGeo(V(Math.cos(a) * 0.6, 0.05, Math.sin(a) * 0.6), V(Math.cos(a) * 0.72, lift - 0.03, Math.sin(a) * 0.72), 0.022, 0.022, 8)) }
    for (let k = 0; k < 4; k++) { const a = (k / 4) * PI * 2 + PI / 4; gs.push(new T.CylinderGeometry(0.06, 0.07, 0.02, 12).translate(Math.cos(a) * 0.6, 0.01, Math.sin(a) * 0.6), cylGeo(V(Math.cos(a) * 0.6, 0.02, Math.sin(a) * 0.6), V(Math.cos(a) * 0.6, 0.05, Math.sin(a) * 0.6), 0.03, 0.03, 8)) }
    add(st, 'Storage cradle', merge(gs), M.stand)
  }
  if (opts.engine === false) root.remove(e.g)
  finish(root, opts.finish)
  return { root, tarp, stand: st, engine: opts.engine === false ? null : e.g, anchors: opts.engine === false ? {} : e.anchors, mat: M, dims: { ...S, lift } }
}

/**
 * NK-15 for the N1 Block A (low detail, merged per material, built once): {bell, inner, parts: [{geo, mat, name}]} in the
 * engine frame (exit at y = 0, TPA on +x = radially outward on the N1). mats: {bell, bellIn, engine, duct} from n1 MAT().
 */
let NK15_CACHE = null
export function nk15ForN1(mats) {
  if (NK15_CACHE && NK15_CACHE.mats === mats) return NK15_CACHE
  const M = { jacket: mats.bell, jacketIn: mats.bellIn, pump: mats.engine, turbine: mats.duct, machined: mats.engine, manifold: mats.engine, line: mats.engine, lineSmall: mats.engine, lip: mats.engine, bolt: mats.engine, valve: mats.duct, truss: mats.duct, cartridge: mats.engine }
  const e = buildEngine(NK15, M, 'nk15', {})
  e.g.updateMatrixWorld(true)
  const by = new Map()
  let bell = null, inner = null
  e.g.traverse((o) => {
    if (!o.isMesh) return
    if (o === e.jacket) { bell = o.geometry; return }
    if (o === e.inner) { inner = o.geometry; return }
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld)
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k)
    const key = o.material
    if (!by.has(key)) by.set(key, [])
    by.get(key).push(geo.index ? geo : geo)
  })
  const names = new Map([[mats.engine, 'NK-15 turbopump, lines and manifolds'], [mats.duct, 'NK-15 preburner, hot-gas duct and truss']])
  const parts = [...by].map(([mat, gs]) => ({ mat, name: names.get(mat) ?? 'NK-15 parts', geo: merge(gs) }))
  NK15_CACHE = { mats, bell, inner, parts, dims: NK15 }
  return NK15_CACHE
}
