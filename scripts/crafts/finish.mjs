// A finishing pass shared by the craft builders (browser-safe: three.js only), plus the texture and naming helpers the
// builders use. Everything here is a no-op without a DOM (fitcheck runs in plain node), except the naming helpers.
//
// ---------------------------------------------------------------- what finish(root, opts) does
//  1. Softened edges: every BoxGeometry becomes a RoundedBoxGeometry (radius ≈ 12 % of its smallest side, at most
//     2.5 cm), so edges catch a highlight instead of reading as CG boxes.
//  2. UVs everywhere: a mesh with no uv attribute gets box-projected UVs in metres (uv0), so every mesh can carry maps.
//  3. A second UV set uv1 IN REAL METRES, then divided by the material's tile (see below). It is measured from the
//     geometry, not guessed: each connected piece of the mesh is walked along its own u and v (arc length along the
//     uv0 grid lines when the mesh is a grid -- lathes, cylinders, spheres, tubes, tori, box faces; the mean metres per
//     uv unit otherwise), so a lathe with closely spaced profile points at the nose and sparse ones on the barrel still
//     gets an even texel density. A piece that closes on itself (u = 0 and u = 1 at the same point: every full
//     lathe/cylinder/sphere/torus) gets an INTEGER number of tiles around, so no vertical seam can show.
//  4. Surface relief by material kind (foil, cloth, paint, brushed), from the material's name (kindOf) or
//     material.userData.kind: a 1024 px procedural normal map + roughness map on uv1 (userData.relief scales its strength).
//
// ---------------------------------------------------------------- tiles: how big one texture repeat is
//  - A material with no uv1 colour map tiles at the kind's own size TILE[kind] (paint 0.8 m, foil 0.6 m, brushed 0.5 m,
//    cloth 0.25 m); its normal/roughness maps repeat once per tile (no texture transform in the GLB).
//  - A material whose map (or roughnessMap / metalnessMap / emissiveMap / aoMap) is a "metres texture" -- channel 1 and
//    texture.userData.tileM set -- tiles at THAT size: uv1 is made in units of the colour tile, so the colour map
//    repeats exactly once per tile (no transform), and the relief maps repeat an integer number of times inside it.
//    Make any texture a metres texture with metresTex(tex, tileM); tileM is metres per repeat, a number (square) or
//    [alongU, alongV] (uv0's u is round the circumference on lathes/cylinders/spheres, v is along the profile/height).
//  - The colour helpers below (paintPanelTex, frostTex, kaptonTex, fibreTex, blanketTex, foilTex) return metres
//    textures already. paintPanelTex/frostTex/kaptonTex/fibreTex also carry their own height and roughness, which
//    finish() bakes into the normal and roughness maps (seams are grooves, rivets are bumps, frost is lumpy).
//  - Use: const tex = paintPanelTex({ base: '#d6d6cf', panelW: 1.2, panelH: 1.8, seed: 7 })
//         const mat = new T.MeshStandardMaterial({ name: 'R-7 light grey paint', map: tex, color: tex ? 0xffffff : 0xd6d6cf, ... })
//    (tex is null without a DOM, so keep the flat colour as the fallback). Any canvas of your own:
//         metresTex(new T.CanvasTexture(canvas), [2, 1])   // 2 m along u, 1 m along v per repeat
//  - Per-mesh override: mesh.userData.tileM = [u, v] is not supported (tiles are per material); give the mesh its own
//    material instead. A geometry whose uv1 you made yourself: set geometry.userData.uv1Fixed = true and finish leaves it.
//
// ---------------------------------------------------------------- naming for export (Unreal), see export-glb.mjs
//  - pivot(parent, name, at)  -> a Group named "pivot_<name>" at `at` (parent space); build the moving part's children
//    relative to it (so subtract `at` from their positions). Rotate it to open the hatch / deploy the array.
//  - markPivot(group, name, at?) -> flag an EXISTING group (that the live pages animate by its current name) as a pivot.
//    Without `at` the group's own origin is the hinge; with `at` (parent space) the exporter moves the node's origin to
//    `at` and shifts its children back so nothing moves. Only the GLB export renames it to "pivot_<name>".
//  - markCutaway(obj, label?) -> obj (mesh or group) is cutaway-only (propellant, inner walls shown in section views).
//    The exporter also flags on its own every mesh whose MATERIAL is a propellant (PROPELLANT regex). Each flagged
//    mesh is moved under a "_cutaway_<parent>" group inside its own parent, so it still moves with its stage.
//  - organiseForExport(root) (export-glb.mjs calls it) applies all that, names unnamed materials, bakes
//    emissiveIntensity < 1 into the emissive colour (glTF has no intensity < 1) and reports maps without UVs.
//
// finish(root, opts) mutates root in place; it is idempotent (marks what it touched). opts: round (true), kind(m)
// override, tileK (scales TILE), strength (scales relief).
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const hasDOM = () => typeof document !== 'undefined'
const GEN = 1024 // procedural relief map size

// ------------------------------------------------------------ periodic noise
const hash = (x, y, s) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453
  return h - Math.floor(h)
}
/** periodic value noise on an nx x ny lattice over the unit square */
function vnoise2(u, v, nx, ny, s) {
  const x = u * nx, y = v * ny
  const xi = Math.floor(x), yi = Math.floor(y)
  const fx = x - xi, fy = y - yi
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  const wx = (a) => ((a % nx) + nx) % nx, wy = (a) => ((a % ny) + ny) % ny
  const a = hash(wx(xi), wy(yi), s), b = hash(wx(xi + 1), wy(yi), s), c = hash(wx(xi), wy(yi + 1), s), d = hash(wx(xi + 1), wy(yi + 1), s)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}
const vnoise = (u, v, n, s) => vnoise2(u, v, n, n, s)
/** periodic fbm, 0..~1 */
function fbm(u, v, n, oct, s) {
  let h = 0, amp = 0.5, tot = 0
  for (let o = 0; o < oct; o++) { h += amp * vnoise(u, v, n << o, s + o * 13); tot += amp; amp *= 0.5 }
  return h / tot
}
const HEIGHT = {
  // crinkled foil: ridged noise at several scales, sharp creases
  foil: (u, v) => {
    let h = 0, amp = 1, n = 6
    for (let o = 0; o < 4; o++) { h += amp * (1 - Math.abs(vnoise(u, v, n, o + 1) * 2 - 1)); amp *= 0.55; n *= 2 }
    return h * 0.6
  },
  // woven cloth: a fine basket weave with a little irregularity
  cloth: (u, v) => {
    const n = 48
    const x = u * n, y = v * n
    const cx = Math.floor(x), cy = Math.floor(y)
    const over = (cx + cy) % 2 === 0
    const fx = x - cx, fy = y - cy
    const bump = over ? Math.sin(fx * Math.PI) * (0.6 + 0.4 * Math.sin(fy * Math.PI)) : Math.sin(fy * Math.PI) * (0.6 + 0.4 * Math.sin(fx * Math.PI))
    return bump * 0.5 + vnoise(u, v, 8, 9) * 0.15
  },
  // paint: a soft orange-peel
  paint: (u, v) => vnoise(u, v, 32, 3) * 0.5 + vnoise(u, v, 64, 4) * 0.25,
  // brushed metal: long streaks along u (few lattice cells along u, many along v; periodic both ways)
  brushed: (u, v) => {
    let h = 0
    for (let k = 0; k < 3; k++) h += vnoise2(u, v, 4 << k, 256 >> k, 11 + k) * (0.5 / (k + 1))
    return h
  },
}
const ROUGH = {
  foil: (u, v) => 0.75 + 0.5 * vnoise(u, v, 12, 21),
  cloth: (u, v) => 0.9 + 0.2 * vnoise(u, v, 6, 22),
  paint: (u, v) => 0.85 + 0.3 * vnoise(u, v, 5, 23),
  brushed: (u, v) => 0.8 + 0.4 * vnoise2(u, v, 4, 64, 24),
}
// metres per texture repeat of the relief alone
const TILE = { foil: 0.6, cloth: 0.25, paint: 0.8, brushed: 0.5 }
const STRENGTH = { foil: 0.55, cloth: 0.35, paint: 0.12, brushed: 0.18 }
// slope gain per kind, tuned at 256 px for one tile (cloth at 512)
const GAIN = { foil: 5, cloth: 3, paint: 1.2, brushed: 2 }
const REF = { foil: 256, cloth: 512, paint: 256, brushed: 256 }

// ------------------------------------------------------------ canvases -> textures
function canvasOf(N, M = N) {
  const c = document.createElement('canvas')
  c.width = N; c.height = M
  return c
}
function texOf(c, srgb) {
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  t.channel = 1
  if (srgb) t.colorSpace = T.SRGBColorSpace
  return t
}
/** normal map canvas from a height field H (N x N, periodic); k = gain on the per-pixel difference */
function normalCanvas(H, N, k) {
  const c = canvasOf(N)
  const g = c.getContext('2d')
  const img = g.createImageData(N, N)
  const d = img.data
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const at = (i, j) => H[((j + N) % N) * N + ((i + N) % N)]
      const dx = (at(x + 1, y) - at(x - 1, y)) * k
      const dy = (at(x, y + 1) - at(x, y - 1)) * k
      const l = Math.hypot(dx, dy, 1)
      const o = (y * N + x) * 4
      d[o] = (-dx / l * 0.5 + 0.5) * 255
      d[o + 1] = (dy / l * 0.5 + 0.5) * 255
      d[o + 2] = (1 / l * 0.5 + 0.5) * 255
      d[o + 3] = 255
    }
  g.putImageData(img, 0, 0)
  return c
}
function greyCanvas(R, N) {
  const c = canvasOf(N)
  const g = c.getContext('2d')
  const img = g.createImageData(N, N)
  const d = img.data
  for (let i = 0; i < N * N; i++) { const r = Math.min(255, Math.max(0, R[i] * 255)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = r; d[i * 4 + 3] = 255 }
  g.putImageData(img, 0, 0)
  return c
}

// generic relief per kind (one tile), shared; per-material clones carry an integer repeat
const generic = new Map()
function genericMaps(kind, ku, kv) {
  const key = `${kind}|${ku}|${kv}`
  if (generic.has(key)) return generic.get(key)
  let base = generic.get(kind)
  if (!base) {
    const N = GEN
    const H = new Float32Array(N * N), R = new Float32Array(N * N)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      H[y * N + x] = HEIGHT[kind](x / N, y / N)
      R[y * N + x] = Math.min(1, Math.max(0, ROUGH[kind](x / N, y / N) * 0.85))
    }
    base = { normal: texOf(normalCanvas(H, N, GAIN[kind] * N / REF[kind])), rough: texOf(greyCanvas(R, N)) }
    generic.set(kind, base)
  }
  let out = base
  if (ku !== 1 || kv !== 1) {
    out = { normal: base.normal.clone(), rough: base.rough.clone() }
    out.normal.repeat.set(ku, kv); out.rough.repeat.set(ku, kv)
  }
  generic.set(key, out)
  return out
}

// relief carried by a colour texture (height/roughness drawn with it), baked with the kind's grain at an integer repeat
const RELIEF = new WeakMap() // tex -> { H, R, N, k }
const BAKED = new WeakMap() // tex -> Map(kind|ku|kv -> {normal, rough})
function bakedMaps(tex, kind, ku, kv) {
  let per = BAKED.get(tex)
  if (!per) BAKED.set(tex, (per = new Map()))
  const key = `${kind}|${ku}|${kv}`
  if (per.has(key)) return per.get(key)
  const rel = RELIEF.get(tex)
  const N = Math.min(GEN, rel.N), step = rel.N / N
  const H = new Float32Array(N * N), R = new Float32Array(N * N)
  // the kind's grain, sampled ku x kv times across the tile, scaled so its slope per metre matches the plain kind map
  const gk = GAIN[kind] * N / REF[kind] / Math.max(ku, kv)
  const tk = rel.k
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const src = Math.floor(y * step) * rel.N + Math.floor(x * step)
    const u = (x / N * ku) % 1, v = (y / N * kv) % 1
    // one height field in units of the texture gain: grain * (gk / tk) + drawn relief
    H[y * N + x] = HEIGHT[kind](u, v) * gk / tk + rel.H[src]
    R[y * N + x] = Math.min(1, Math.max(0, (rel.R ? rel.R[src] : 1) * ROUGH[kind](u, v) * 0.85))
  }
  const out = { normal: texOf(normalCanvas(H, N, tk / step)), rough: texOf(greyCanvas(R, N)) }
  per.set(key, out)
  return out
}

/** which kind of surface a material is, from its name (null = leave it alone); material.userData.kind wins */
export function kindOf(m) {
  if (m.userData?.kind !== undefined) return m.userData.kind
  const n = m.name || ''
  if (!m.isMeshStandardMaterial || m.transparent || m.transmission > 0) return null
  if (/cell|mirror|solar array front|optic|lens|glass(?!.wool)|quartz window|window|chart|light|emiss|canopy|chute|flame|plasma|soil|rock|ground|plain|slab/i.test(n)) return null
  if (/ablat/i.test(n)) return 'paint'
  if (/astroquartz|beta cloth|cloth|blanket \(|parachute container|fiberglass|fibreglass|wool|felt|lining(?!.*paint)/i.test(n)) return 'cloth'
  if (/mli|foil|kapton|blanket|insulation|wrap|gold|silver|thermal cover|mylar/i.test(n)) return 'foil'
  if (/alumin|titan|steel|metal|strut|truss|hull|nozzle|ring|frame|boom|tube|pipe|bolt|drill|fitting|bell|engine|tank|plate|skin|crown|teeth/i.test(n)) return 'brushed'
  if (/paint|white|bus|panel|shell|deck|box|housing|dish|antenna|horn|case|body|cover|door|shield|module|wall|cylinder/i.test(n)) return 'paint'
  return m.metalness > 0.5 ? 'brushed' : 'paint'
}

// ------------------------------------------------------------ UVs
/** box-projected UVs in metres for a geometry with none (non-indexed copy; each triangle projects along its normal) */
function boxUv(geo, lin) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone()
  const p = g.attributes.position
  const uv = new Float32Array(p.count * 2)
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), e = new T.Vector3()
  const pt = (i, v) => { v.fromBufferAttribute(p, i); if (lin) v.applyMatrix3(lin); return v }
  for (let i = 0; i + 2 < p.count; i += 3) {
    pt(i, a); pt(i + 1, b); pt(i + 2, c)
    n.subVectors(b, a).cross(e.subVectors(c, a))
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z)
    for (const [k, v] of [[i, a], [i + 1, b], [i + 2, c]]) {
      if (ax >= ay && ax >= az) { uv[k * 2] = v.z * Math.sign(n.x || 1); uv[k * 2 + 1] = v.y }
      else if (ay >= az) { uv[k * 2] = v.x; uv[k * 2 + 1] = v.z * -Math.sign(n.y || 1) }
      else { uv[k * 2] = -v.x * Math.sign(n.z || 1); uv[k * 2 + 1] = v.y }
    }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.userData = { ...geo.userData, uvGenerated: 'box, metres' }
  return g
}

/**
 * uv1 in tiles: metric distance along uv0's u and v divided by (Uu, Uv), measured per connected piece; pieces closed in
 * u (or v) get an integer number of tiles around. lin: Matrix3 to the root's frame (object scale), or null.
 */
export function metricUv1(geo, Uu = 1, Uv = Uu, lin = null) {
  const pos = geo.attributes.position, uvA = geo.attributes.uv
  const n = pos.count
  const P = new Float64Array(n * 3), U = new Float64Array(n), V = new Float64Array(n)
  const v3 = new T.Vector3()
  for (let i = 0; i < n; i++) {
    v3.fromBufferAttribute(pos, i); if (lin) v3.applyMatrix3(lin)
    P[i * 3] = v3.x; P[i * 3 + 1] = v3.y; P[i * 3 + 2] = v3.z
    U[i] = uvA.getX(i); V[i] = uvA.getY(i)
  }
  const ix = geo.index ? geo.index.array : null
  const nt = Math.floor((ix ? ix.length : n) / 3)
  const vi = (t, k) => (ix ? ix[t * 3 + k] : t * 3 + k)
  // pieces: union vertices that share an index triangle, or the same position AND uv
  const par = new Int32Array(n)
  for (let i = 0; i < n; i++) par[i] = i
  const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i] } return i }
  const unite = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b }
  const q = (x) => Math.round(x * 1e4)
  const qu = (x) => Math.round(x * 1e6)
  const seen = new Map()
  for (let i = 0; i < n; i++) {
    const k = `${q(P[i * 3])},${q(P[i * 3 + 1])},${q(P[i * 3 + 2])},${qu(U[i])},${qu(V[i])}`
    const j = seen.get(k)
    if (j === undefined) seen.set(k, i); else unite(i, j)
  }
  for (let t = 0; t < nt; t++) { unite(vi(t, 0), vi(t, 1)); unite(vi(t, 0), vi(t, 2)) }
  const comp = new Int32Array(n), id = new Map()
  for (let i = 0; i < n; i++) { const r = find(i); let c = id.get(r); if (c === undefined) id.set(r, (c = id.size)); comp[i] = c }
  const nc = id.size
  // mean metres per uv unit (Jacobian, area-weighted) and uv bounds
  const sT = new Float64Array(nc), sB = new Float64Array(nc), sA = new Float64Array(nc)
  const umin = new Float64Array(nc).fill(Infinity), umax = new Float64Array(nc).fill(-Infinity)
  const vmin = new Float64Array(nc).fill(Infinity), vmax = new Float64Array(nc).fill(-Infinity)
  for (let i = 0; i < n; i++) { const c = comp[i]; if (U[i] < umin[c]) umin[c] = U[i]; if (U[i] > umax[c]) umax[c] = U[i]; if (V[i] < vmin[c]) vmin[c] = V[i]; if (V[i] > vmax[c]) vmax[c] = V[i] }
  for (let t = 0; t < nt; t++) {
    const a = vi(t, 0), b = vi(t, 1), d = vi(t, 2), c = comp[a]
    const e1 = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]]
    const e2 = [P[d * 3] - P[a * 3], P[d * 3 + 1] - P[a * 3 + 1], P[d * 3 + 2] - P[a * 3 + 2]]
    const du1 = U[b] - U[a], dv1 = V[b] - V[a], du2 = U[d] - U[a], dv2 = V[d] - V[a]
    const det = du1 * dv2 - du2 * dv1
    const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0]
    const area = Math.hypot(cx, cy, cz) / 2
    if (Math.abs(det) < 1e-14 || area < 1e-14) continue
    let tl = 0, bl = 0
    for (let k = 0; k < 3; k++) { tl += ((e1[k] * dv2 - e2[k] * dv1) / det) ** 2; bl += ((e2[k] * du1 - e1[k] * du2) / det) ** 2 }
    sT[c] += Math.sqrt(tl) * area; sB[c] += Math.sqrt(bl) * area; sA[c] += area
  }
  const Su = new Float64Array(nc), Sv = new Float64Array(nc)
  for (let c = 0; c < nc; c++) { Su[c] = sA[c] > 0 ? sT[c] / sA[c] : 1; Sv[c] = sA[c] > 0 ? sB[c] / sA[c] : 1 }
  // grid lines: distinct u (v) levels per piece, metres between neighbouring levels from the edges that run along them
  const byComp = Array.from({ length: nc }, () => [])
  for (let i = 0; i < n; i++) byComp[comp[i]].push(i)
  const levels = (vals) => {
    const s = Float64Array.from(vals).sort()
    const out = []
    for (const x of s) if (!out.length || x - out[out.length - 1] > 2e-6) out.push(x)
    return out
  }
  const LU = [], LV = []
  for (let c = 0; c < nc; c++) {
    const lu = levels(byComp[c].map((i) => U[i])), lv = levels(byComp[c].map((i) => V[i]))
    LU.push(lu.length <= 8192 ? { lev: lu, sum: new Float64Array(lu.length), cnt: new Uint32Array(lu.length) } : null)
    LV.push(lv.length <= 8192 ? { lev: lv, sum: new Float64Array(lv.length), cnt: new Uint32Array(lv.length) } : null)
  }
  const bs = (lev, x) => { let lo = 0, hi = lev.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (lev[m] < x - 2e-6) lo = m + 1; else hi = m } return lo }
  const edge = (a, b) => {
    const c = comp[a]
    const du = U[b] - U[a], dv = V[b] - V[a]
    const L = Math.hypot(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2])
    const add = (G, x0, x1, d) => {
      if (!G) return
      let i0 = bs(G.lev, Math.min(x0, x1)), i1 = bs(G.lev, Math.max(x0, x1))
      for (let k = i0; k < i1; k++) { G.sum[k] += L * (G.lev[k + 1] - G.lev[k]) / d; G.cnt[k]++ }
    }
    if (Math.abs(dv) < 2e-6 && Math.abs(du) > 2e-6) add(LU[c], U[a], U[b], Math.abs(du))
    else if (Math.abs(du) < 2e-6 && Math.abs(dv) > 2e-6) add(LV[c], V[a], V[b], Math.abs(dv))
  }
  for (let t = 0; t < nt; t++) { const a = vi(t, 0), b = vi(t, 1), d = vi(t, 2); edge(a, b); edge(b, d); edge(d, a) }
  // cumulative metres per level (gaps with no grid edge fall back to the mean scale); too few grid edges = no grid
  const cum = (G, S) => {
    if (!G || G.lev.length < 2) return null
    let have = 0
    for (let k = 0; k < G.lev.length - 1; k++) if (G.cnt[k]) have++
    if (have < 0.7 * (G.lev.length - 1)) return null
    const C = new Float64Array(G.lev.length)
    for (let k = 0; k < G.lev.length - 1; k++) C[k + 1] = C[k] + (G.cnt[k] ? G.sum[k] / G.cnt[k] : S * (G.lev[k + 1] - G.lev[k]))
    return C
  }
  const CU = LU.map((G, c) => cum(G, Su[c])), CV = LV.map((G, c) => cum(G, Sv[c]))
  // closed pieces: one position carries both ends of the u (v) range
  const wrapU = new Uint8Array(nc), wrapV = new Uint8Array(nc)
  const ends = new Map()
  for (let i = 0; i < n; i++) {
    const c = comp[i]
    const k = `${c},${q(P[i * 3])},${q(P[i * 3 + 1])},${q(P[i * 3 + 2])}`
    let e = ends.get(k)
    if (!e) ends.set(k, (e = [U[i], U[i], V[i], V[i]]))
    else { e[0] = Math.min(e[0], U[i]); e[1] = Math.max(e[1], U[i]); e[2] = Math.min(e[2], V[i]); e[3] = Math.max(e[3], V[i]) }
  }
  for (const [k, e] of ends) {
    const c = +k.slice(0, k.indexOf(','))
    if (umax[c] - umin[c] > 1e-6 && e[1] - e[0] > 0.98 * (umax[c] - umin[c])) wrapU[c] = 1
    if (vmax[c] - vmin[c] > 1e-6 && e[3] - e[2] > 0.98 * (vmax[c] - vmin[c])) wrapV[c] = 1
  }
  const metre = (Cs, G, x, x0, S) => {
    if (!Cs) return (x - x0) * S
    const k = bs(G.lev, x)
    if (k >= G.lev.length - 1) return Cs[G.lev.length - 1]
    const f = (x - G.lev[k]) / Math.max(1e-12, G.lev[k + 1] - G.lev[k])
    return Cs[k] + Math.min(1, Math.max(0, f)) * (Cs[k + 1] - Cs[k])
  }
  const scaleU = new Float64Array(nc), scaleV = new Float64Array(nc)
  for (let c = 0; c < nc; c++) {
    const totU = CU[c] ? CU[c][CU[c].length - 1] : (umax[c] - umin[c]) * Su[c]
    const totV = CV[c] ? CV[c][CV[c].length - 1] : (vmax[c] - vmin[c]) * Sv[c]
    scaleU[c] = wrapU[c] && totU > 1e-9 ? Math.max(1, Math.round(totU / Uu)) / totU : 1 / Uu
    scaleV[c] = wrapV[c] && totV > 1e-9 ? Math.max(1, Math.round(totV / Uv)) / totV : 1 / Uv
  }
  const out = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    const c = comp[i]
    out[i * 2] = metre(CU[c], LU[c], U[i], umin[c], Su[c]) * scaleU[c]
    out[i * 2 + 1] = metre(CV[c], LV[c], V[i], vmin[c], Sv[c]) * scaleV[c]
  }
  return out
}

// ------------------------------------------------------------ the pass
const FIN = new WeakMap() // material -> { kind, Uu, Uv } | null
const MAPKEYS = ['map', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']
const tileOf = (t) => { const m = t.userData.tileM; return Array.isArray(m) ? m : [m, m] }

function prepMaterial(m, opts) {
  if (FIN.has(m)) return FIN.get(m)
  let res = null
  const ch1 = MAPKEYS.map((k) => m[k]).filter((t) => t && t.channel === 1)
  let kind = opts.kind?.(m) ?? kindOf(m)
  if (!kind && ch1.length) kind = 'cloth'
  // a normal map the builder drew on uv0 stays as it is
  if (kind && !(m.normalMap && m.normalMap.channel !== 1)) {
    const tile = TILE[kind] * (opts.tileK ?? 1)
    const colour = ch1.find((t) => t.userData.tileM)
    const [Uu, Uv] = colour ? tileOf(colour) : [tile, tile]
    for (const t of ch1) if (t.userData.tileM) { const [a, b] = tileOf(t); t.repeat.set(Uu / a, Uv / b) }
    const ku = Math.max(1, Math.round(Uu / tile)), kv = Math.max(1, Math.round(Uv / tile))
    const maps = colour && RELIEF.has(colour) ? bakedMaps(colour, kind, ku, kv) : genericMaps(kind, ku, kv)
    m.normalMap = maps.normal
    const s = STRENGTH[kind] * (opts.strength ?? 1) * (colour && RELIEF.has(colour) ? RELIEF.get(colour).strength ?? 1 : 1) * (m.userData?.relief ?? 1)
    m.normalScale = new T.Vector2(s, s)
    // a roughness map the builder drew (blanket gloss, scuffs) wins over the generic one
    if (!m.roughnessMap) m.roughnessMap = maps.rough
    m.needsUpdate = true
    res = { kind, Uu, Uv }
  } else if (ch1.length) {
    // no relief, but a channel-1 colour map still needs uv1
    const colour = ch1.find((t) => t.userData.tileM)
    const [Uu, Uv] = colour ? tileOf(colour) : [1, 1]
    for (const t of ch1) if (t.userData.tileM) { const [a, b] = tileOf(t); t.repeat.set(Uu / a, Uv / b) }
    res = { kind: null, Uu, Uv }
  }
  FIN.set(m, res)
  return res
}

export function finish(root, opts = {}) {
  if (!hasDOM()) return root
  const round = opts.round ?? true
  root.updateMatrixWorld(true)
  const inv = new T.Matrix4().copy(root.matrixWorld).invert()
  const rel = new T.Matrix4(), lin = new T.Matrix3()
  root.traverse((o) => {
    if (!o.isMesh) return
    if (!o.userData.finished) {
      o.userData.finished = true
      // 1. soften boxes
      const g = o.geometry
      if (round && g.type === 'BoxGeometry') {
        const p = g.parameters
        const mn = Math.min(p.width, p.height, p.depth)
        const r = Math.min(0.025, mn * 0.12)
        if (r > 0.002) o.geometry = new RoundedBoxGeometry(p.width, p.height, p.depth, 3, r)
      }
    }
    rel.multiplyMatrices(inv, o.matrixWorld)
    lin.setFromMatrix4(rel)
    const e = lin.elements
    const unit = Math.abs(e[0] - 1) + Math.abs(e[4] - 1) + Math.abs(e[8] - 1) < 1e-6 && Math.abs(e[1]) + Math.abs(e[2]) + Math.abs(e[3]) + Math.abs(e[5]) + Math.abs(e[6]) + Math.abs(e[7]) < 1e-6
    // 2. every mesh gets UVs
    if (!o.geometry.attributes.uv && o.geometry.attributes.position) o.geometry = boxUv(o.geometry, unit ? null : lin)
    // 3-4. uv1 in metres / tile, relief
    const m = o.material
    if (Array.isArray(m) || !m) return
    const f = prepMaterial(m, opts)
    if (!f) return
    const geo = o.geometry
    if (geo.userData.uv1Fixed) return
    // the scale part of the mesh's matrix (rotation does not change lengths): a signature for reuse
    const sig = `${f.Uu.toFixed(5)},${f.Uv.toFixed(5)},${unit ? 1 : [0, 1, 2].map((k) => Math.hypot(e[k * 3], e[k * 3 + 1], e[k * 3 + 2]).toFixed(5)).join('/')}`
    if (geo.userData.uv1Sig === sig) return
    let target = geo
    if (geo.userData.uv1Sig) { target = o.geometry = geo.clone(); target.userData = { ...geo.userData } }
    target.setAttribute('uv1', new T.BufferAttribute(metricUv1(target, f.Uu, f.Uv, unit ? null : lin), 2))
    target.userData.uv1Sig = sig
  })
  return root
}

// ------------------------------------------------------------ colour maps at a physical scale
const rngOf = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const shade = (hex, k) => {
  const c = new T.Color(hex)
  c.multiplyScalar(k)
  return `rgb(${Math.min(255, c.r * 255) | 0},${Math.min(255, c.g * 255) | 0},${Math.min(255, c.b * 255) | 0})`
}
const rgba = (hex, k, a) => shade(hex, k).replace('rgb', 'rgba').replace(')', `,${a})`)

/**
 * Make any texture a "metres texture": it rides on uv1 and one repeat covers tileM metres (number, or [alongU, alongV]).
 * finish() then builds uv1 in units of this tile. Returns the texture (null passes through).
 */
export function metresTex(tex, tileM) {
  if (!tex) return tex
  tex.channel = 1
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.userData.tileM = tileM
  tex.anisotropy = Math.max(tex.anisotropy, 8)
  return tex
}
/** attach a drawn relief to a metres texture: H (size², roughly -1..1, grooves negative), optional R (0..1), gain k */
export function withRelief(tex, H, R, N, k, strength = 1) {
  RELIEF.set(tex, { H, R, N, k, strength })
  return tex
}
/** read a grey canvas (128 = 0) as a height field -1..1 */
function readHeight(c, N) {
  const d = c.getContext('2d').getImageData(0, 0, N, N).data
  const H = new Float32Array(N * N)
  for (let i = 0; i < N * N; i++) H[i] = d[i * 4] / 127.5 - 1
  return H
}
/** draw fn at (x, y) and at its wrapped copies so a tile repeats seamlessly; r = how far the drawing reaches */
function wrapped(N, x, y, r, fn) {
  for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
    if (x + dx + r < 0 || x + dx - r > N || y + dy + r < 0 || y + dy - r > N) continue
    fn(x + dx, y + dy)
  }
}

/**
 * Painted metal skin: panels (panelW along u x panelH along v, metres) with a per-panel tone, seams (grooves), rivet rows
 * along the seams, soft grime and vertical streaks below the rivet rows. One tile holds a whole number of panels, about
 * tileM metres each way; panels can stagger row to row. Returns a metres texture (colour) carrying its height and
 * roughness, or null without a DOM. Typical: rockets panelW 1-1.5, panelH 1.5-3; buses/boxes 0.4-0.8.
 *   { base, panelW = 1.2, panelH = 1.8, seam = 0.6 (0..1 darkness), rivets = true, rivetPitch = 0.05 m,
 *     grime = 0.35 (0..1), streaks = 0.4 (0..1), tone = 0.035 (panel-to-panel), stagger = true, seed = 1,
 *     tileM = 2.4, size = 1024 (2048 for big hero parts) }
 */
export function paintPanelTex({ base = '#d6d6cf', panelW = 1.2, panelH = 1.8, seam = 0.6, rivets = true, rivetPitch = 0.05, grime = 0.35, streaks = 0.4, tone = 0.035, stagger = true, seed = 1, tileM = 2.4, size = 1024 } = {}) {
  if (!hasDOM()) return null
  const r = rngOf(seed * 7919 + 101)
  const nx = Math.max(1, Math.round(tileM / panelW)), ny = Math.max(1, Math.round(tileM / panelH))
  const tw = nx * panelW, th = ny * panelH
  const N = size, px = N / nx, py = N / ny // panel size in pixels
  const mpp = Math.min(tw, th) / N // metres per pixel (smaller side)
  const c = canvasOf(N), g = c.getContext('2d')
  const hc = canvasOf(N), h = hc.getContext('2d')
  g.fillStyle = base; g.fillRect(0, 0, N, N)
  h.fillStyle = 'rgb(128,128,128)'; h.fillRect(0, 0, N, N)
  // panels: own tone, a faint gradient (sheet not perfectly flat)
  for (let j = 0; j < ny; j++) {
    const off = stagger && j % 2 ? px / 2 : 0
    for (let i = 0; i < nx; i++) {
      const x = i * px + off, y = j * py
      const t = 1 - tone + 2 * tone * r()
      for (const dx of off ? [0, -N] : [0]) {
        g.fillStyle = shade(base, t); g.fillRect(x + dx, y, px, py)
        const gr = g.createLinearGradient(x + dx, y, x + dx + px * (r() - 0.5), y + py)
        gr.addColorStop(0, `rgba(255,255,255,${0.025 * r()})`); gr.addColorStop(1, `rgba(0,0,0,${0.03 * r()})`)
        g.fillStyle = gr; g.fillRect(x + dx, y, px, py)
      }
    }
  }
  // seams: a dark groove with a light lip; horizontal seams full width, vertical ones per row (staggered)
  const sw = Math.max(1.2, 0.003 / mpp)
  const seamH = (y) => {
    for (const yy of [y, y + N]) {
      g.fillStyle = `rgba(20,20,18,${0.55 * seam})`; g.fillRect(0, yy - sw / 2, N, sw)
      g.fillStyle = `rgba(255,255,255,${0.18 * seam})`; g.fillRect(0, yy + sw / 2, N, 1)
      h.fillStyle = 'rgb(40,40,40)'; h.fillRect(0, yy - sw / 2, N, sw)
    }
  }
  const seamV = (x, y0, y1) => {
    for (const xx of [x, x + N, x - N]) {
      g.fillStyle = `rgba(20,20,18,${0.5 * seam})`; g.fillRect(xx - sw / 2, y0, sw, y1 - y0)
      g.fillStyle = `rgba(255,255,255,${0.15 * seam})`; g.fillRect(xx + sw / 2, y0, 1, y1 - y0)
      h.fillStyle = 'rgb(48,48,48)'; h.fillRect(xx - sw / 2, y0, sw, y1 - y0)
    }
  }
  for (let j = 0; j < ny; j++) {
    seamH(j * py)
    const off = stagger && j % 2 ? px / 2 : 0
    for (let i = 0; i < nx; i++) seamV(i * px + off, j * py, (j + 1) * py)
  }
  // rivets: two rows along each horizontal seam, one row each side of the vertical seams
  if (rivets) {
    const pitch = Math.max(3, rivetPitch / mpp), rr = Math.max(0.8, 0.0035 / mpp), gap = Math.max(3, 0.018 / mpp)
    const rivet = (x, y) => wrapped(N, x, y, rr + 2, (X, Y) => {
      g.fillStyle = `rgba(0,0,0,${0.22 * seam + 0.05})`; g.beginPath(); g.arc(X + 0.5, Y + 0.6, rr, 0, 7); g.fill()
      g.fillStyle = `rgba(255,255,255,${0.2})`; g.beginPath(); g.arc(X - 0.3, Y - 0.3, rr * 0.7, 0, 7); g.fill()
      h.fillStyle = 'rgb(200,200,200)'; h.beginPath(); h.arc(X, Y, rr, 0, 7); h.fill()
    })
    for (let j = 0; j < ny; j++) {
      const y = j * py
      for (let x = pitch / 2; x < N; x += pitch) { rivet(x, y - gap); rivet(x, y + gap) }
      const off = stagger && j % 2 ? px / 2 : 0
      for (let i = 0; i < nx; i++) for (let yy = y + gap * 2; yy < y + py - gap; yy += pitch * 1.4) { rivet(i * px + off - gap, yy); rivet(i * px + off + gap, yy) }
    }
    // streaks: thin runs down (to higher canvas y = down the vehicle) from a few rivets
    if (streaks > 0)
      for (let j = 0; j < ny; j++)
        for (let k = 0; k < 6 + 10 * streaks; k++) {
          const x = r() * N, y0 = j * py + gap, L = py * (0.15 + 0.6 * r())
          const gr = g.createLinearGradient(0, y0, 0, y0 + L)
          gr.addColorStop(0, `rgba(60,55,45,${0.08 * streaks + 0.04 * r()})`); gr.addColorStop(1, 'rgba(60,55,45,0)')
          g.fillStyle = gr
          for (const yy of [y0, y0 - N]) g.fillRect(x, yy, 1 + r() * 2.5, L)
        }
  }
  // grime: low-frequency periodic noise darkening, plus speckle
  const img = g.getImageData(0, 0, N, N), d = img.data
  const R = new Float32Array(N * N)
  const s0 = seed * 3 + 1
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N
    const n1 = fbm(u, v, 4, 4, s0), n2 = vnoise(u, v, 96, s0 + 50)
    const k = 1 - grime * 0.14 * Math.max(0, n1 * 1.6 - 0.55) - 0.025 * (n2 - 0.5)
    const o = (y * N + x) * 4
    d[o] *= k; d[o + 1] *= k; d[o + 2] *= k * 0.995
    R[y * N + x] = 1.0 + 0.1 * n1 * grime + 0.04 * (n2 - 0.5)
  }
  g.putImageData(img, 0, 0)
  const H = readHeight(hc, N)
  const t = metresTex(texOf(c, true), [tw, th])
  return withRelief(t, H, R, N, 0.9 * (N / 1024), 1.6)
}

/**
 * Frost on a cryogenic tank (LOX): lumpy white-blue ice, crystalline sparkle, thinner grey patches and a few melt runs.
 *   { base = '#eef3f7', seed = 1, tileM = 0.8, size = 1024, cover = 0.8 (0 = patchy, 1 = solid) }
 */
export function frostTex({ base = '#eef3f7', seed = 1, tileM = 0.8, size = 1024, cover = 0.8 } = {}) {
  if (!hasDOM()) return null
  const N = size, r = rngOf(seed * 104723 + 3)
  const c = canvasOf(N), g = c.getContext('2d')
  const img = g.createImageData(N, N), d = img.data
  const H = new Float32Array(N * N), R = new Float32Array(N * N)
  const B = new T.Color(base), thin = new T.Color(0x9aa6ad)
  const s = seed * 5 + 2
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N
    const lump = fbm(u, v, 6, 5, s), fine = vnoise(u, v, 128, s + 9)
    const thick = Math.min(1, Math.max(0, (fbm(u, v, 3, 3, s + 20) - (0.55 - 0.5 * cover)) * 4))
    const k = 0.88 + 0.16 * lump + 0.05 * fine
    const o = (y * N + x) * 4
    d[o] = Math.min(255, (thin.r + (B.r - thin.r) * thick) * k * 255)
    d[o + 1] = Math.min(255, (thin.g + (B.g - thin.g) * thick) * k * 255)
    d[o + 2] = Math.min(255, (thin.b + (B.b - thin.b) * thick) * k * 255 + 4)
    d[o + 3] = 255
    H[y * N + x] = (lump - 0.5) * 2 * (0.3 + 0.7 * thick) + (fine - 0.5) * 0.35
    R[y * N + x] = 0.8 + 0.2 * thick - 0.15 * (fine > 0.93 ? 1 : 0)
  }
  g.putImageData(img, 0, 0)
  // sparkle and melt runs
  for (let i = 0; i < N * 3; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * r()})`; g.fillRect(r() * N, r() * N, 1, 1) }
  for (let i = 0; i < 14; i++) {
    const x = r() * N, y0 = r() * N, L = N * (0.1 + 0.3 * r())
    const gr = g.createLinearGradient(0, y0, 0, y0 + L)
    gr.addColorStop(0, 'rgba(150,165,175,0.18)'); gr.addColorStop(1, 'rgba(150,165,175,0)')
    g.fillStyle = gr
    for (const yy of [y0, y0 - N]) g.fillRect(x, yy, 2 + r() * 4, L)
  }
  return withRelief(metresTex(texOf(c, true), tileM), H, R, N, 2.2 * (N / 1024), 2.5)
}

/**
 * Kapton film (amber/gold, or any base): long wrinkles with a bright and a dark side, crumple facets, tape seams.
 * hfilm: false | 'black' | 'silver' | true (both) -- patches of black (carbon-loaded) or aluminised film taped on.
 *   { base = '#c8902e', seed = 1, tileM = 1.2, size = 1024, wrinkles = 1 (0..2), hfilm = false, patches = 4 }
 */
export function kaptonTex({ base = '#c8902e', seed = 1, tileM = 1.2, size = 1024, wrinkles = 1, hfilm = false, patches = 4 } = {}) {
  if (!hasDOM()) return null
  const N = size, r = rngOf(seed * 15485863 + 11)
  const c = canvasOf(N), g = c.getContext('2d')
  const hc = canvasOf(N), h = hc.getContext('2d')
  g.fillStyle = base; g.fillRect(0, 0, N, N)
  h.fillStyle = 'rgb(128,128,128)'; h.fillRect(0, 0, N, N)
  // amber mottling: the film's thickness and what is behind it
  for (let i = 0; i < 60; i++) {
    const x = r() * N, y = r() * N, rad = N * (0.05 + 0.15 * r())
    wrapped(N, x, y, rad, (X, Y) => {
      const gr = g.createRadialGradient(X, Y, 0, X, Y, rad)
      gr.addColorStop(0, rgba(base, r() < 0.5 ? 1.25 : 0.72, 0.12)); gr.addColorStop(1, rgba(base, 1, 0))
      g.fillStyle = gr; g.fillRect(X - rad, Y - rad, rad * 2, rad * 2)
    })
  }
  // H-film patches (taped rectangles)
  if (hfilm) {
    for (let i = 0; i < patches; i++) {
      const col = hfilm === 'black' ? '#1b1a19' : hfilm === 'silver' ? '#b9bcbf' : (i % 2 ? '#1b1a19' : '#b9bcbf')
      const w = N * (0.12 + 0.25 * r()), hh = N * (0.12 + 0.25 * r()), x = r() * N, y = r() * N
      wrapped(N, x + w / 2, y + hh / 2, Math.max(w, hh), (X, Y) => {
        g.fillStyle = col; g.fillRect(X - w / 2, Y - hh / 2, w, hh)
        g.strokeStyle = rgba(base, 1.2, 0.8); g.lineWidth = N * 0.008; g.strokeRect(X - w / 2, Y - hh / 2, w, hh)
      })
    }
  }
  // facets (crumple)
  for (let i = 0; i < 700; i++) {
    const x = r() * N, y = r() * N, a = r() * Math.PI, L = N * (0.02 + 0.12 * r()), W = N * (0.004 + 0.02 * r())
    const k = 0.8 + 0.4 * r(), al = 0.06 + 0.12 * r()
    wrapped(N, x, y, L, (X, Y) => {
      g.fillStyle = `rgba(${k > 1 ? '255,255,255' : '0,0,0'},${al * Math.abs(k - 1) * 3})`
      g.beginPath()
      g.moveTo(X - Math.cos(a) * L, Y - Math.sin(a) * L); g.lineTo(X + Math.sin(a) * W, Y - Math.cos(a) * W)
      g.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); g.lineTo(X - Math.sin(a) * W, Y + Math.cos(a) * W)
      g.closePath(); g.fill()
    })
  }
  // wrinkles: long soft curves, a ridge in the height, bright on one side and dark on the other
  // (broad and blurred: thin crisp strokes read as hair scratches in close-ups)
  h.filter = `blur(${Math.max(2, N / 90)}px)`
  g.filter = `blur(${Math.max(1, N / 300)}px)`
  const nW = Math.round(40 * wrinkles)
  for (let i = 0; i < nW; i++) {
    const x = r() * N, y = r() * N, a = r() * Math.PI, L = N * (0.08 + 0.3 * r()), bend = (r() - 0.5) * L * 0.5
    const w = N * (0.006 + 0.016 * r())
    const nx = -Math.sin(a), ny = Math.cos(a)
    wrapped(N, x, y, L, (X, Y) => {
      const path = (o) => { const p = new Path2D(); p.moveTo(X - Math.cos(a) * L + nx * o, Y - Math.sin(a) * L + ny * o); p.quadraticCurveTo(X + nx * (bend + o), Y + ny * (bend + o), X + Math.cos(a) * L + nx * o, Y + Math.sin(a) * L + ny * o); return p }
      g.lineWidth = w
      g.strokeStyle = 'rgba(255,240,200,0.10)'; g.stroke(path(-w * 0.6))
      g.strokeStyle = 'rgba(30,15,0,0.10)'; g.stroke(path(w * 0.6))
      h.lineWidth = w * 2; h.strokeStyle = 'rgba(200,200,200,0.55)'; h.stroke(path(0))
    })
  }
  h.filter = 'none'
  g.filter = 'none'
  // tape seams
  for (let i = 0; i < 2; i++) {
    g.fillStyle = rgba(base, 1.12, 0.85)
    const at = r() * N, w = N * 0.012
    if (i % 2) g.fillRect(0, at, N, w); else g.fillRect(at, 0, w, N)
  }
  const H = readHeight(hc, N)
  const R = new Float32Array(N * N)
  for (let i = 0; i < N * N; i++) R[i] = 0.75 + 0.2 * Math.abs(H[i])
  return withRelief(metresTex(texOf(c, true), tileM), H, R, N, 1.5 * (N / 1024), 1)
}

/**
 * Fibrous insulation mat (glass wool, felt): matted fibres in two tones, clumps and thin spots.
 *   { base = '#d8c58a', seed = 1, tileM = 0.5, size = 1024, fibres = 1 }
 */
export function fibreTex({ base = '#d8c58a', seed = 1, tileM = 0.5, size = 1024, fibres = 1 } = {}) {
  if (!hasDOM()) return null
  const N = size, r = rngOf(seed * 32452843 + 5)
  const c = canvasOf(N), g = c.getContext('2d')
  const hc = canvasOf(N), h = hc.getContext('2d')
  // clumps: periodic noise as the base tone and height
  const img = g.createImageData(N, N), d = img.data, hi = h.createImageData(N, N), hd = hi.data
  const B = new T.Color(base), s = seed * 7 + 3
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, n = fbm(u, v, 8, 4, s)
    const k = 0.78 + 0.35 * n
    const o = (y * N + x) * 4
    d[o] = Math.min(255, B.r * k * 255); d[o + 1] = Math.min(255, B.g * k * 255); d[o + 2] = Math.min(255, B.b * k * 255); d[o + 3] = 255
    hd[o] = hd[o + 1] = hd[o + 2] = 64 + n * 128; hd[o + 3] = 255
  }
  g.putImageData(img, 0, 0); h.putImageData(hi, 0, 0)
  // fibres: short curved strokes, lighter and darker
  const nF = Math.round(N * 9 * fibres)
  for (let i = 0; i < nF; i++) {
    const x = r() * N, y = r() * N, a = r() * Math.PI * 2, L = N * (0.006 + 0.03 * r())
    const light = r() < 0.55
    wrapped(N, x, y, L, (X, Y) => {
      g.strokeStyle = light ? `rgba(255,248,220,${0.12 + 0.2 * r()})` : `rgba(70,55,25,${0.08 + 0.12 * r()})`
      g.lineWidth = 0.6 + r() * 0.8
      g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a + 0.6) * L * 0.6, Y + Math.sin(a + 0.6) * L * 0.6, X + Math.cos(a) * L, Y + Math.sin(a) * L); g.stroke()
      h.strokeStyle = light ? 'rgba(220,220,220,0.25)' : 'rgba(40,40,40,0.2)'; h.lineWidth = 1
      h.beginPath(); h.moveTo(X, Y); h.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); h.stroke()
    })
  }
  const H = readHeight(hc, N)
  const R = new Float32Array(N * N).fill(1)
  return withRelief(metresTex(texOf(c, true), tileM), H, R, N, 1.2 * (N / 1024), 1)
}

/**
 * A thermal blanket as flown: irregular panels (recursive splits of the tile, so the tile still repeats seamlessly),
 * each a slightly different tone, stitched seams, a few tape strips across seams, soft pucker shading toward the
 * stitching. tileM = metres per repeat (the tile drawn covers tileM * 2.2 m, kept for the looks already tuned).
 */
export function blanketTex({ base = '#e7e4dc', seed = 3, tileM = 1.4, size = 1024, seam = 0.55, tape = true, gloss = false } = {}) {
  tileM *= 2.2
  if (!hasDOM()) return null
  const r = rngOf(seed * 7919 + 13)
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  g.fillStyle = base
  g.fillRect(0, 0, size, size)
  const rects = []
  const split = (x, y, w, h, d) => {
    const big = Math.max(w, h)
    if (d > 4 || big < size * (0.3 + 0.15 * r())) { rects.push([x, y, w, h]); return }
    if (w > h * (0.8 + 0.4 * r())) { const k = w * (0.3 + 0.4 * r()); split(x, y, k, h, d + 1); split(x + k, y, w - k, h, d + 1) }
    else { const k = h * (0.3 + 0.4 * r()); split(x, y, w, k, d + 1); split(x, y + k, w, h - k, d + 1) }
  }
  split(0, 0, size, size, 0)
  for (const [x, y, w, h] of rects) {
    // the panel's own tone and a pucker: darker toward its edges, a soft light patch inside
    const t = 0.975 + 0.05 * r()
    g.fillStyle = shade(base, t)
    g.fillRect(x, y, w, h)
    const cx = x + w * (0.3 + 0.4 * r()), cy = y + h * (0.3 + 0.4 * r())
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75)
    gr.addColorStop(0, `rgba(255,255,255,${gloss ? 0.18 : 0.07})`)
    gr.addColorStop(0.7, 'rgba(255,255,255,0)')
    gr.addColorStop(1, 'rgba(0,0,0,0.06)')
    g.fillStyle = gr
    g.fillRect(x, y, w, h)
    // creases: a few long soft streaks
    for (let i = 0; i < 4 + r() * 6; i++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.02 + 0.025 * r()})`
      g.lineWidth = 1 + r() * 3
      g.beginPath()
      const a = r() * Math.PI
      const px = x + r() * w, py = y + r() * h, L = (0.2 + 0.5 * r()) * Math.max(w, h)
      g.moveTo(px - Math.cos(a) * L / 2, py - Math.sin(a) * L / 2)
      g.quadraticCurveTo(px + (r() - 0.5) * 30, py + (r() - 0.5) * 30, px + Math.cos(a) * L / 2, py + Math.sin(a) * L / 2)
      g.stroke()
    }
    // seams and stitching
    g.strokeStyle = `rgba(40,36,30,${0.3 * seam})`
    g.lineWidth = 2
    g.strokeRect(x + 1, y + 1, w - 2, h - 2)
    g.fillStyle = `rgba(40,36,30,${0.3 * seam})`
    for (let s = 0; s < w; s += 9) { g.fillRect(x + s, y + 5, 3, 1.5); g.fillRect(x + s, y + h - 6, 3, 1.5) }
    for (let s = 0; s < h; s += 9) { g.fillRect(x + 5, y + s, 1.5, 3); g.fillRect(x + w - 6, y + s, 1.5, 3) }
  }
  if (tape)
    for (let i = 0; i < 5; i++) {
      // tape strips (slightly glossier, a different white) across seams
      const [x, y, w, h] = rects[Math.floor(r() * rects.length)]
      const horiz = r() < 0.5
      const L = 40 + r() * 90
      g.fillStyle = shade(base, 1.06)
      if (horiz) g.fillRect(x + w - L / 2, y + r() * h, L, 14)
      else g.fillRect(x + r() * w, y + h - L / 2, 14, L)
    }
  // fine fabric speckle
  for (let i = 0; i < size * 6; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.025 + 0.03 * r()})`; g.fillRect(r() * size, r() * size, 1 + r() * 2, 1 + r() * 2) }
  return metresTex(texOf(c, true), tileM)
}
/** aluminised/gold Kapton: crumpled foil, bright and dark facets in long creases. tileM metres per repeat */
export function foilTex({ base = '#c99b3d', seed = 5, tileM = 1.8, size = 1024, facets = 520, contrast = 1 } = {}) {
  if (!hasDOM()) return null
  const r = rngOf(seed * 104729 + 7)
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  g.fillStyle = base
  g.fillRect(0, 0, size, size)
  // facets: many overlapping long polygons in lighter/darker tones
  for (let i = 0; i < facets; i++) {
    const x = r() * size, y = r() * size
    const a = r() * Math.PI, L = 20 + r() * 140, W = 4 + r() * 22
    const k = 1 + contrast * (0.36 * r() - 0.18)
    g.fillStyle = shade(base, k).replace('rgb', 'rgba').replace(')', `,${0.1 + 0.16 * r()})`)
    g.beginPath()
    g.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L)
    g.lineTo(x + Math.sin(a) * W, y - Math.cos(a) * W)
    g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L)
    g.lineTo(x - Math.sin(a) * W, y + Math.cos(a) * W)
    g.closePath()
    g.fill()
  }
  // a few seams with tape
  for (let i = 0; i < 3; i++) {
    g.fillStyle = shade(base, 1.15)
    if (i % 2) g.fillRect(0, r() * size, size, 10)
    else g.fillRect(r() * size, 0, 10, size)
  }
  return metresTex(texOf(c, true), tileM)
}

// ------------------------------------------------------------ naming for export: pivots and cutaway parts
const safe = (s) => String(s).replace(/[^A-Za-z0-9.+-]+/g, '_').replace(/^_+|_+$/g, '')
/**
 * A hinge / separation node: a Group named "pivot_<name>" placed at `at` (in parent space). Build the moving part's
 * meshes as its children, positioned relative to the hinge (their positions minus `at`). axis (optional, parent space)
 * is recorded in userData.axis for whoever animates it.
 */
export function pivot(parent, name, at = [0, 0, 0], axis = null) {
  const g = new T.Group()
  g.name = `pivot_${safe(name)}`
  g.userData.pivot = safe(name)
  if (axis) g.userData.axis = Array.isArray(axis) ? axis : axis.toArray()
  if (Array.isArray(at)) g.position.set(...at); else g.position.copy(at)
  parent?.add(g)
  return g
}
/**
 * Flag an existing group as a pivot without renaming it (the live pages may find it by name); the GLB export names it
 * "pivot_<name>". `at` (optional, parent space): where the hinge really is when the group's origin is elsewhere; the
 * export moves the node there and shifts the children back.
 */
export function markPivot(group, name, at = null, axis = null) {
  if (!group) return group
  group.userData.pivot = safe(name)
  if (at) group.userData.pivotAt = Array.isArray(at) ? at : at.toArray()
  if (axis) group.userData.axis = Array.isArray(axis) ? axis : axis.toArray()
  return group
}
/** flag a mesh or group as cutaway-only (hidden when filming the outside); the export groups it under "_cutaway_*" */
export function markCutaway(obj, label = true) {
  if (obj) obj.userData.cutaway = label
  return obj
}
/** materials that are propellant / working fluid (matched on the MATERIAL name, so tank walls are not caught) */
export const PROPELLANT = /liquid (oxygen|hydrogen|nitrogen)|\blox\b(?!.*frost)|kerosene|\brp-1\b|\brg-1\b|\bt-1\b|n2o4|nitrogen tetroxide|\budmh\b|hydrazine|aerozine|\bmmh\b|mon-3|alcohol|hydrogen peroxide|xenon \(|oxidi[sz]er\)|\(fuel\)|liquid\b/i

/**
 * Prepare a built craft for glTF export (export-glb.mjs): pivots renamed (and re-origined), cutaway meshes grouped,
 * unnamed materials named, emissiveIntensity baked, maps without UVs reported. Returns a report object.
 */
export function organiseForExport(root) {
  const rep = { pivots: [], cutaway: 0, named: [], emissive: [], noUv: [] }
  root.updateMatrixWorld(true)
  // pivots
  const used = new Set()
  const uniq = (n) => { let k = n, i = 2; while (used.has(k)) k = `${n}_${i++}`; used.add(k); return k }
  const pivots = []
  root.traverse((o) => { if (o.userData.pivot && !o.isMesh) pivots.push(o) })
  // children first: a parent moving its origin shifts its children, so a child pivotAt (in the parent's old frame) must be applied before
  for (const g of pivots.reverse()) {
    if (g.userData.pivotAt) {
      // move the origin to the hinge (parent space), children back by the same amount in the group's own frame
      const at = new T.Vector3(...g.userData.pivotAt)
      const d = at.clone().sub(g.position)
      const local = d.clone().applyQuaternion(g.quaternion.clone().invert()).divide(g.scale)
      g.position.copy(at)
      for (const c of g.children) c.position.sub(local)
    }
    g.name = uniq(`pivot_${g.userData.pivot}`)
    rep.pivots.push(g.name)
  }
  // cutaway
  const cut = []
  root.traverse((o) => {
    if (!o.isMesh && !o.userData.cutaway) return
    for (let p = o.parent; p; p = p.parent) if (p.userData.cutaway || p.name?.startsWith('_cutaway')) return
    const mats = o.isMesh ? (Array.isArray(o.material) ? o.material : [o.material]) : []
    if (o.userData.cutaway || mats.some((m) => m && PROPELLANT.test(m.name || '') && !/frost|tank|line|pipe|wall|valve|duct/i.test(m.name || ''))) cut.push(o)
  })
  const holders = new Map()
  for (const o of cut) {
    const p = o.parent
    if (!p) continue
    let h = holders.get(p)
    if (!h) {
      let named = p
      while (named && !named.name) named = named.parent
      h = new T.Group(); h.name = uniq(`_cutaway_${safe(named?.name || 'part') || 'part'}`); p.add(h); holders.set(p, h)
    }
    h.add(o) // the holder has an identity transform, so o keeps its place
    rep.cutaway++
  }
  // userData goes to glTF extras: keep plain data only (builders park Object3D/material references there, which the
  // exporter would serialise whole, megabytes per node)
  const plain = (v, d = 0) => {
    if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) return v
    if (d > 4 || typeof v !== 'object' || ArrayBuffer.isView(v) || v.isObject3D || v.isMaterial || v.isTexture || v.isBufferGeometry) return undefined
    if (v.isVector2 || v.isVector3 || v.isVector4 || v.isColor || v.isQuaternion || v.isEuler) return v.toArray()
    if (Array.isArray(v)) { const a = v.map((x) => plain(x, d + 1)); return a.some((x) => x === undefined) ? undefined : a }
    if (Object.getPrototypeOf(v) !== Object.prototype) return undefined
    const o = {}
    for (const [k, x] of Object.entries(v)) { const p = plain(x, d + 1); if (p !== undefined) o[k] = p }
    return o
  }
  const tidy = (x) => { if (!x?.userData) return; const u = plain(x.userData) ?? {}; delete u.finished; delete u.uv1Sig; x.userData = u }
  const seenT = new Set()
  root.traverse((o) => {
    tidy(o)
    if (!o.isMesh) return
    tidy(o.geometry)
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || seenT.has(m)) continue
      seenT.add(m); tidy(m)
      for (const k of [...MAPKEYS, 'normalMap']) if (m[k] && !seenT.has(m[k])) { seenT.add(m[k]); tidy(m[k]) }
    }
  })
  // materials
  const seenM = new Set()
  root.traverse((o) => {
    if (!o.isMesh) return
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m) continue
      if (!seenM.has(m)) {
        seenM.add(m)
        if (!m.name) { m.name = `${o.name || 'part'} (material)`; rep.named.push(m.name) }
        if (m.emissive && m.emissiveIntensity !== undefined && m.emissiveIntensity < 1) {
          if (m.emissive.r + m.emissive.g + m.emissive.b > 0 && !rep.emissive.includes(`${m.name} x${m.emissiveIntensity}`)) rep.emissive.push(`${m.name} x${m.emissiveIntensity}`)
          m.emissive.multiplyScalar(Math.max(0, m.emissiveIntensity)); m.emissiveIntensity = 1
        }
      }
      for (const k of [...MAPKEYS, 'normalMap']) {
        const t = m[k]
        if (!t) continue
        const need = t.channel === 1 ? 'uv1' : t.channel === 0 ? 'uv' : `uv${t.channel}`
        if (!o.geometry.attributes[need]) rep.noUv.push(`${o.name || '?'} [${m.name}] ${k} needs ${need}`)
      }
    }
  })
  rep.noUv = [...new Set(rep.noUv)]
  return rep
}
