// A cosmonaut in a Sokol pressure suit seated in a Kazbek couch liner: Phạm Tuân, Soyuz 37 (July 1980); a prop for
// close-ups and for the SA section (browser-safe: three.js only). Numbers and tags: scripts/crafts/SOKOL-FACTS.md
// ([S] sourced, [D] derived, [E] read off a photo, [M] MODEL).
// Frame = the couch frame of buildSoyuz7KT's crew (soyuz7kt.mjs): origin on the couch's centre line, the couch back in
// the x-z plane just under y = 0.06 (the 7K-T couch board's top), +z toward the head, +y out of the chest; drop the root
// where the 7K-T puts its 'Research cosmonaut seat' group (x 0.36, y 2.62, z -0.10, rotation.x -0.25).
// The figure: Kazbek posture (knees drawn up, shins on the leg rest) [S photos; E angles]; soft hood with the visor on a
// pivot (pivot_visor; rotate about +x to raise it) [S]; shoulders and elbows on pivots (pivot_shoulder_L/R,
// pivot_elbow_L/R) [M]; the V entry closure on the chest, laced (Sokol-K) [S]; suit connectors on the left abdomen
// (ventilation + oxygen, blue anodised) with their hoses [S place; E colour]; the pressure relief valve on the left
// abdomen (Sokol-K) or the chest centre (Sokol-KV2) [S]; adjustment straps with laces on the limbs, pockets [E];
// wrist disconnect rings, gloves, soft boots; the Vietnamese flag on the left sleeve [E].
// opts.variant: 'K' (default: Soyuz 12 to Soyuz 40, so Soyuz 37 [S]) or 'KV2' (zips instead of laces, chest valve,
// bigger visor [S]); opts.visor 0 (down) .. 1 (up); opts.couch (true: the liner and a couch board); opts.flag (true).
// Returns {root, groups, pivots:{visor, shoulderL, shoulderR, elbowL, elbowR}, mat, setVisor(f)}.
import * as T from 'three'
import { finish, pivot, metresTex } from './finish.mjs'

const Y = new T.Vector3(0, 1, 0)
const V = (...a) => new T.Vector3(...a)
const hasDOM = () => typeof document !== 'undefined'

/** the flag of Vietnam (uv0 over the sleeve patch): red field, yellow five-pointed star; a narrow stitched border */
function vnFlagTex() {
  if (!hasDOM()) return null
  const W = 300, H = 200, c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')
  g.fillStyle = '#d8251d'; g.fillRect(0, 0, W, H)
  g.fillStyle = '#ffdd00'; g.beginPath()
  const R = H * 0.3, r = R * 0.382, cx = W / 2, cy = H / 2
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r : R; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q) }
  g.closePath(); g.fill()
  g.strokeStyle = '#efeee8'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8)
  g.strokeStyle = 'rgba(80,20,15,0.6)'; g.lineWidth = 1.2; g.setLineDash([5, 4]); g.strokeRect(10, 10, W - 20, H - 20)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  return t
}
/** the suit cloth: off-white nylon with faint panel seams (double stitch) every ~0.25-0.3 m [E photos] */
function suitTex() {
  if (!hasDOM()) return null
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d')
  let s = 37
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  g.fillStyle = '#dedcd3'; g.fillRect(0, 0, N, N)
  for (let i = 0; i < 40; i++) {
    const x = r() * N, y = r() * N, rad = N * (0.05 + 0.15 * r())
    const gr = g.createRadialGradient(x, y, 0, x, y, rad)
    gr.addColorStop(0, `rgba(${r() < 0.5 ? '120,115,100' : '255,255,250'},${0.03 + 0.03 * r()})`); gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  // seams: one tile is 0.6 m; seams at a third and at two thirds each way, double stitched
  for (const k of [N / 3, (2 * N) / 3]) {
    g.fillStyle = 'rgba(90,88,80,0.12)'; g.fillRect(k - 1, 0, 2, N); g.fillRect(0, k - 1, N, 2)
    g.fillStyle = 'rgba(90,88,80,0.16)'
    for (let y = 0; y < N; y += 7) { g.fillRect(k - 6, y, 1.2, 4); g.fillRect(k + 5, y, 1.2, 4) }
    for (let x = 0; x < N; x += 7) { g.fillRect(x, k - 6, 4, 1.2); g.fillRect(x, k + 5, 4, 1.2) }
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  return metresTex(t, 0.6)
}

// ---------------------------------------------------------------- soft cloth: the Sokol is a soft suit, unpressurised in
// the couch: it hangs loose on the body in creases and folds, bunched at the knees, elbows and waist [S photos], not the
// smooth tubes of an inflated EVA suit. Value noise (deterministic) displaces the cloth meshes along their normals.
const hash3 = (x, y, z, s) => {
  let h = (x * 374761393 + y * 668265263 + z * 1440662683 + s * 2246822519) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16
  return (h >>> 0) / 4294967296
}
const sm = (t) => t * t * (3 - 2 * t)
function vnoise3(x, y, z, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = sm(x - xi), v = sm(y - yi), w = sm(z - zi)
  const L = (a, b, t) => a + (b - a) * t
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz, s)
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w)
}
/** a fold field: soft ridges with sharper valleys, about -0.5..0.5 */
const ridge = (x, y, z, s) => { const n = 1 - Math.abs(2 * vnoise3(x, y, z, s) - 1); return n * n - 0.45 }
/** normals averaged across UV seams (a lathe's or a sphere's duplicated seam vertices) so folds shade without a crease */
function seamlessNormals(geo) {
  geo.computeVertexNormals()
  const P = geo.attributes.position, N = geo.attributes.normal, acc = new Map()
  const key = (k) => `${Math.round(P.getX(k) * 1e4)},${Math.round(P.getY(k) * 1e4)},${Math.round(P.getZ(k) * 1e4)}`
  for (let k = 0; k < P.count; k++) { const q = key(k), a = acc.get(q) ?? [0, 0, 0]; a[0] += N.getX(k); a[1] += N.getY(k); a[2] += N.getZ(k); acc.set(q, a) }
  for (let k = 0; k < P.count; k++) { const a = acc.get(key(k)), l = Math.hypot(...a) || 1; N.setXYZ(k, a[0] / l, a[1] / l, a[2] / l) }
  return geo
}
/**
 * A sleeve or trouser leg along +y (length L, centred on 0, round ends of radius r0/r1): many rings, then folds:
 * creases running round the limb every ~4 cm, deeper toward both ends where it bunches at the joint [E], long slack folds
 * down the limb, the cloth sagging flat on the side toward `sag` (local, e.g. the couch) and a slightly oval section.
 */
function sleeveGeo(L, r0, r1, { seed = 1, crease = 0.0065, slack = 0.005, oval = 0.9, sag = null } = {}) {
  const pts = [], capN = 6, bodyN = Math.max(24, Math.round(L / 0.008))
  for (let i = 0; i <= capN; i++) { const a = -Math.PI / 2 + (i / capN) * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r0, -L / 2 + Math.sin(a) * r0)) }
  for (let i = 1; i < bodyN; i++) { const t = i / bodyN; pts.push(new T.Vector2(r0 + (r1 - r0) * t, -L / 2 + t * L)) }
  for (let i = 0; i <= capN; i++) { const a = (i / capN) * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r1, L / 2 + Math.sin(a) * r1)) }
  const geo = new T.LatheGeometry(pts, 40)
  const P = geo.attributes.position, half = L / 2 + Math.max(r0, r1)
  for (let k = 0; k < P.count; k++) {
    const x = P.getX(k), y = P.getY(k), z = P.getZ(k), rr = Math.hypot(x, z)
    if (rr < 1e-5) continue
    const cx = x / rr, cz = z / rr, t = (y + half) / (2 * half)
    // the round end caps carry no folds near their poles (they tuck into the joint)
    const capK = Math.min(1, Math.max(0, (Math.abs(y) - L / 2) / Math.max(r0, r1)))
    const keep = 1 - capK * capK
    const bunch = 0.45 + 0.9 * (Math.exp(-((t / 0.22) ** 2)) + Math.exp(-(((1 - t) / 0.22) ** 2)))
    // creases round the limb (compression buckles): rings ~45 mm apart whose phase wanders round the limb so they run
    // obliquely and merge; each crease fades out over part of the circumference; narrow ridges, broad troughs
    const ph = y / 0.045 + 1.1 * (vnoise3(cx * 1.2, y / 0.09, cz * 1.2, seed) - 0.5) + 0.25 * (cx + cz)
    const prof = (0.5 + 0.5 * Math.cos(2 * Math.PI * ph)) ** 2.2 - 0.3
    const reach = sm(Math.min(1, Math.max(0, 1.7 * vnoise3(cx * 1.6 + 5, y / 0.07, cz * 1.6, seed + 3) - 0.35)))
    // slack: two or three long soft folds down the limb
    const sl = Math.cos(Math.atan2(cz, cx) * 3 + 2.5 * vnoise3(0, y / 0.2, 0, seed + 7) + seed) * 0.5
    let d = crease * bunch * reach * prof * 2 + slack * sl
    let ox = cx * oval ** 0.5, oz = cz / oval ** 0.5
    if (sag) {
      // the cloth lies flatter on the sagging side
      const f = Math.max(0, cx * sag.x + cz * sag.z)
      d -= 0.12 * rr * f * f
    }
    d *= keep
    P.setXYZ(k, ox * rr + cx * d, y, oz * rr + cz * d)
  }
  return seamlessNormals(geo)
}
/** wrinkle any closed cloth mesh: folds along its normals; freq = folds per metre per axis (anisotropic creases) */
function wrinkle(geo, amp, freq, seed = 3) {
  seamlessNormals(geo)
  const P = geo.attributes.position, N = geo.attributes.normal
  for (let k = 0; k < P.count; k++) {
    const x = P.getX(k), y = P.getY(k), z = P.getZ(k)
    const d = amp * (2 * ridge(x * freq[0], y * freq[1], z * freq[2], seed) + 0.8 * (vnoise3(x * freq[0] * 0.3, y * freq[1] * 0.3, z * freq[2] * 0.3, seed + 5) - 0.5))
    P.setXYZ(k, x + N.getX(k) * d, y + N.getY(k) * d, z + N.getZ(k) * d)
  }
  return seamlessNormals(geo)
}

export const SOKOL_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const st = suitTex(), flag = vnFlagTex()
  return {
    suit: std('Sokol suit outer layer (white nylon cloth)', st ? 0xffffff : 0xdedcd3, 0.88, 0.0, { map: st, userData: { kind: 'cloth', relief: 0.2 } }),
    hood: std('Sokol soft helmet (hood, white nylon cloth)', st ? 0xf2f1ec : 0xdedcd3, 0.85, 0.0, { map: st, userData: { kind: 'cloth', relief: 0.2 } }),
    strap: std('Suit adjustment strap (grey webbing)', 0x8b8e8c, 0.9, 0.0, { userData: { kind: 'cloth' } }),
    lace: std('Suit lacing cord (off-white)', 0xeeece2, 0.85, 0.0, { userData: { kind: 'cloth' } }),
    blue: std('Suit connector (blue anodised aluminium)', 0x2f5fa8, 0.35, 0.75, { userData: { kind: 'brushed' } }),
    metal: std('Suit fittings (anodised aluminium)', 0xa9b0b6, 0.32, 0.85, { userData: { kind: 'brushed' } }),
    dark: std('Suit valve body (black anodised)', 0x232527, 0.45, 0.6, { userData: { kind: 'brushed' } }),
    visor: std('Sokol visor (polycarbonate, light tint)', 0x26323a, 0.05, 0.4, { transparent: true, opacity: 0.55, userData: { kind: null } }),
    visorFrame: std('Visor frame (white painted aluminium)', 0xe9e9e4, 0.45, 0.4, { userData: { kind: 'paint' } }),
    glove: std('Sokol glove (white rubberised cloth)', 0xd6d4cb, 0.75, 0.0, { userData: { kind: 'cloth' } }),
    sole: std('Boot sole (grey rubber)', 0x4a4b4c, 0.85, 0.0, { userData: { kind: 'paint' } }),
    hose: std('Suit ventilation hose (corrugated, white)', 0xe4e3dc, 0.6, 0.0, { userData: { kind: 'paint' } }),
    o2: std('Suit oxygen hose (blue)', 0x3a64a0, 0.55, 0.1, { userData: { kind: 'paint' } }),
    cable: std('Communications cable (black)', 0x1d1e20, 0.6, 0.1, { userData: { kind: null } }),
    flag: std('Flag patch (Vietnam, embroidered)', flag ? 0xffffff : 0xd8251d, 0.85, 0.0, { map: flag, userData: { kind: null } }),
    liner: std('Kazbek seat liner (moulded, grey cloth cover)', 0x9a9c94, 0.9, 0.0, { side: T.DoubleSide, userData: { kind: 'cloth' } }),
    linerEdge: std('Seat liner edge (grey cloth)', 0x85877f, 0.9, 0.0, { userData: { kind: 'cloth' } }),
    board: std('Kazbek couch (grey)', 0x6b6d70, 0.7, 0.1, { userData: { kind: 'paint' } }),
    belt: std('Restraint harness (grey-blue webbing)', 0x5d6773, 0.9, 0.0, { userData: { kind: 'cloth' } }),
    buckle: std('Harness buckle (aluminium)', 0xb7bcc0, 0.3, 0.9, { userData: { kind: 'brushed' } }),
  }
}

export function buildSokolSeated(opts = {}) {
  const M = opts.mat ?? SOKOL_MAT()
  const variant = opts.variant ?? 'K'
  const root = new T.Group(); root.name = opts.name ?? `Phạm Tuân in a Sokol-${variant === 'KV2' ? 'KV2' : 'K'} suit (Kazbek couch)`
  const G = { figure: new T.Group(), couch: new T.Group() }
  G.figure.name = 'Cosmonaut (Sokol suit)'; G.couch.name = 'Kazbek couch and liner'
  root.add(G.couch, G.figure)
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  /** a cloth sleeve A->B, radius r at A tapering to r1 at B; sag (figure frame) = the side it lies flat on */
  let seed = 11
  const limb = (g, name, A, B, r, mat, { r1 = r, sag = V(0, -1, 0), crease, slack } = {}) => {
    const q = new T.Quaternion().setFromUnitVectors(Y, B.clone().sub(A).normalize())
    const ls = sag.clone().applyQuaternion(q.clone().invert()); ls.y = 0; ls.normalize()
    const m = add(g, name, sleeveGeo(Math.max(0.01, A.distanceTo(B)), r, r1, { seed: seed++, sag: ls, crease, slack }), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.copy(q); return m
  }
  /** a bunched cloth joint (knee, elbow, shoulder): a sphere crumpled in folds */
  const joint = (g, name, at, r, amp = 0.006) => add(g, name, wrinkle(new T.SphereGeometry(r, 40, 28), amp * 0.5, [16, 22, 16], seed++), M.suit, at.toArray ? at.toArray() : at)
  const rod = (g, name, A, B, r, mat, sides = 8) => {
    const m = add(g, name, new T.CylinderGeometry(r, r, Math.max(0.002, A.distanceTo(B)), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, B.clone().sub(A).normalize()); return m
  }
  /** a band round a limb at `at`, axis d (a strap, a ring); a torus flattened along d */
  const band = (g, name, at, d, r, w, mat, tube = 0.008) => {
    const m = add(g, name, new T.TorusGeometry(r, tube, 6, 32), mat, at.toArray())
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d.clone().normalize()); m.scale.set(1, 1, w / (2 * tube)); return m
  }
  /** a corrugated hose through points (ridge pitch 14 mm) */
  const hose = (g, name, pts, r, mat, pitch = 0.014) => {
    const curve = new T.CatmullRomCurve3(pts), L = curve.getLength()
    const geo = new T.TubeGeometry(curve, Math.max(24, Math.round(L / 0.005)), r, 12, false)
    if (pitch) {
      const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv
      for (let k = 0; k < P.count; k++) { const e = 0.1 * r * Math.sin(U.getX(k) * L / pitch * Math.PI * 2); P.setXYZ(k, P.getX(k) + N.getX(k) * e, P.getY(k) + N.getY(k) * e, P.getZ(k) + N.getZ(k) * e) }
      geo.computeVertexNormals()
    }
    return add(g, name, geo, mat)
  }
  /** a laced seam from A to B on a surface with outward normal n: two eyelet rows and the zigzag cord */
  const laces = (g, name, A, B, n, w = 0.02, pitch = 0.03) => {
    const d = B.clone().sub(A), L = d.length(); d.normalize()
    const side = new T.Vector3().crossVectors(d, n).normalize(), k = Math.max(2, Math.round(L / pitch))
    const pts = []
    for (let i = 0; i <= k; i++) { const p = A.clone().addScaledVector(d, (i / k) * L).addScaledVector(n, 0.004); pts.push(p.clone().addScaledVector(side, (i % 2 ? 1 : -1) * w / 2)) }
    const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), k * 6, 0.0025, 5, false)
    add(g, name, geo, M.lace)
    // the flap edges either side
    rod(g, name + ' flap edge', A.clone().addScaledVector(side, w / 2 + 0.004).addScaledVector(n, 0.002), B.clone().addScaledVector(side, w / 2 + 0.004).addScaledVector(n, 0.002), 0.004, M.suit, 6)
    rod(g, name + ' flap edge', A.clone().addScaledVector(side, -w / 2 - 0.004).addScaledVector(n, 0.002), B.clone().addScaledVector(side, -w / 2 - 0.004).addScaledVector(n, 0.002), 0.004, M.suit, 6)
  }

  // ---------------------------------------------------------------- key points (couch frame) [E proportions, 1.65-1.70 m]
  const head = V(0, 0.31, 0.62)
  const neck = V(0, 0.28, 0.47)
  const chest = V(0, 0.27, 0.27), pelvis = V(0, 0.22, -0.1)
  const hip = (s) => V(s * 0.1, 0.22, -0.14), knee = (s) => V(s * 0.115, 0.66, -0.3), ankle = (s) => V(s * 0.11, 0.6, -0.72)
  const sh = (s) => V(s * 0.215, 0.29, 0.36), el = (s) => V(s * 0.3, 0.33, 0.1), wr = (s) => V(s * 0.17, 0.47, -0.08)
  const f = G.figure

  // ---------------------------------------------------------------- torso, pelvis, neck
  // the torso: loose cloth with long folds down the chest from the harness and creases round the waist [E]
  const torso = add(f, 'Suit torso', wrinkle(new T.CapsuleGeometry(0.15, 0.3, 12, 48, 30), 0.006, [9, 22, 14], 21), M.suit, chest.toArray())
  torso.rotation.x = Math.PI / 2; torso.scale.set(1.12, 1, 0.9)
  add(f, 'Suit shoulder yoke', wrinkle(new T.CapsuleGeometry(0.095, 0.26, 10, 32, 16), 0.004, [26, 14, 26], 22), M.suit, [0, 0.28, 0.38]).rotation.z = Math.PI / 2
  add(f, 'Suit pelvis', wrinkle(new T.SphereGeometry(0.16, 48, 32), 0.0055, [22, 14, 22], 23), M.suit, pelvis.toArray()).scale.set(1.08, 0.85, 0.85)
  // the waist bunches when seated: deep creases round it
  add(f, 'Suit abdomen', wrinkle(new T.CylinderGeometry(0.15, 0.16, 0.2, 48, 24, true), 0.007, [7, 34, 7], 24), M.suit, [0, 0.235, 0.04]).rotation.x = Math.PI / 2
  // the entry: the V closure from both shoulders to the abdomen, laced (K) or zipped under a flap (KV2) [S]
  {
    const n = V(0, 1, 0.15).normalize(), yS = 0.43, zT = 0.42, zB = 0.06
    for (const s of [-1, 1]) {
      const A = V(s * 0.1, yS - 0.005, zT), B = V(s * 0.015, yS - 0.02, zB)
      if (variant === 'KV2') rod(f, 'Entry zip flap', A, B, 0.007, M.strap, 8)
      else laces(f, 'Entry closure lacing', A, B, n, 0.022, 0.028)
    }
    add(f, 'Entry closure apex patch', new T.BoxGeometry(0.06, 0.012, 0.05), M.strap, [0, 0.405, 0.05])
  }
  // the neck ring under the hood and the hood itself (soft helmet, part of the suit) with the visor frame [S]
  add(f, 'Suit neck', new T.CylinderGeometry(0.1, 0.12, 0.16, 24), M.suit, neck.toArray()).rotation.x = Math.PI / 2 - 0.1
  const hood = add(f, 'Soft helmet (hood)', wrinkle(new T.SphereGeometry(0.155, 48, 32), 0.0025, [30, 30, 30], 25), M.hood, head.toArray())
  hood.scale.set(1.04, 1.0, 1.16)
  add(f, 'Hood back pad', new T.SphereGeometry(0.11, 20, 12), M.hood, [0, head.y - 0.07, head.z + 0.02]).scale.set(1.1, 0.5, 1.2)
  // the face opening's rigid frame: a ring in a plane facing +y (tilted toward the crown), its hinge bosses at the temples
  const faceN = V(0, 1, 0.35).normalize(), faceC = head.clone().addScaledVector(faceN, 0.105)
  const fq = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), faceN)
  const big = variant === 'KV2' ? 1.12 : 1
  add(f, 'Visor frame ring', new T.TorusGeometry(0.105 * big, 0.012, 10, 48), M.visorFrame, faceC.toArray()).quaternion.copy(fq)
  for (const s of [-1, 1]) add(f, 'Visor hinge boss', new T.CylinderGeometry(0.024, 0.024, 0.022, 18).rotateZ(Math.PI / 2), M.metal, [s * 0.158, head.y + 0.03, head.z + 0.0])
  // the visor: a clear cap on its own pivot (axis x through the bosses); 0 = down, rotate -x to raise [S]
  const vp = pivot(f, 'visor', [0, head.y + 0.03, head.z], [1, 0, 0])
  {
    const cap = new T.SphereGeometry(0.168, 40, 18, 0, Math.PI * 2, 0, 0.78 * big)
    const m = add(vp, 'Visor', cap, M.visor, [0, -0.03, 0])
    m.quaternion.setFromUnitVectors(Y, faceN); m.scale.set(1.0, 1.0, 1.0)
    for (const s of [-1, 1]) rod(vp, 'Visor arm', V(s * 0.16, 0, 0), V(s * 0.125, 0.09, 0.04), 0.007, M.visorFrame, 8)
    rod(vp, 'Visor edge bead', V(-0.11, 0.1, 0.05), V(0.11, 0.1, 0.05), 0.006, M.visorFrame, 8)
  }
  // the hood's lacing at the back of the neck (K) and the head strap [E]
  band(f, 'Hood strap', head.clone().add(V(0, -0.02, -0.07)), V(0, 0.2, 1), 0.15, 0.025, M.strap, 0.008)

  // ---------------------------------------------------------------- legs (Kazbek posture: knees up, shins on the rest)
  for (const s of [-1, 1]) {
    const H = hip(s), K = knee(s), A = ankle(s)
    limb(f, 'Suit thigh', H, K, 0.08, M.suit, { r1: 0.068, crease: 0.007 })
    limb(f, 'Suit lower leg', K, A, 0.062, M.suit, { r1: 0.052 })
    joint(f, 'Suit knee', K, 0.07, 0.007)
    const dT = K.clone().sub(H).normalize(), dS = A.clone().sub(K).normalize()
    // adjustment straps with laces on thigh and shin [E photos]
    band(f, 'Thigh adjustment strap', H.clone().lerp(K, 0.55), dT, 0.077, 0.03, M.strap)
    band(f, 'Shin adjustment strap', K.clone().lerp(A, 0.45), dS, 0.06, 0.028, M.strap)
    const out = V(s, 0, 0)
    if (variant !== 'KV2') {
      laces(f, 'Thigh lacing', H.clone().lerp(K, 0.15).addScaledVector(out, 0.079), H.clone().lerp(K, 0.85).addScaledVector(out, 0.072), out, 0.016, 0.03)
      laces(f, 'Shin lacing', K.clone().lerp(A, 0.15).addScaledVector(out, 0.062), K.clone().lerp(A, 0.8).addScaledVector(out, 0.056), out, 0.014, 0.03)
    }
    // a thigh pocket on the outside, flap and button
    const pc = H.clone().lerp(K, 0.42).addScaledVector(out, 0.072).add(V(0, 0, 0.035))
    const pk = add(f, 'Thigh pocket', new T.BoxGeometry(0.03, 0.15, 0.12), M.suit, pc.toArray()); pk.quaternion.setFromUnitVectors(Y, dT)
    const fl = add(f, 'Thigh pocket flap', new T.BoxGeometry(0.034, 0.045, 0.125), M.strap, pc.clone().addScaledVector(dT, 0.06).toArray()); fl.quaternion.setFromUnitVectors(Y, dT)
    // the boot: soft, laced up the front, a grey sole [E]
    const boot = new T.Group(); boot.name = 'Boot'; boot.position.copy(A); f.add(boot)
    const bq = new T.Quaternion().setFromUnitVectors(Y, dS)
    add(boot, 'Boot shaft', new T.CylinderGeometry(0.06, 0.065, 0.12, 22), M.suit, [0, 0, 0]).quaternion.copy(bq)
    // the foot points up out of the leg rest (+y) [E]
    add(boot, 'Boot foot', new T.CapsuleGeometry(0.055, 0.15, 6, 18), M.suit, [0, 0.07, -0.06]).scale.set(1.12, 1, 1)
    add(boot, 'Boot sole', new T.BoxGeometry(0.115, 0.27, 0.022), M.sole, [0, 0.07, -0.118])
    laces(boot, 'Boot lacing', V(0, 0.055, 0.02), V(0, 0.14, -0.005), V(0, 0.3, 1).normalize(), 0.018, 0.022)
  }

  // ---------------------------------------------------------------- suit connectors, valve, hoses, cable [S places]
  {
    // connector block on the left abdomen: ventilation (big) and oxygen (small), blue anodised [S place; E colour]
    const cBase = V(-0.12, 0.38, 0.0), n = V(-0.35, 1, 0).normalize()
    const blk = add(f, 'Suit connector plate', new T.CylinderGeometry(0.055, 0.06, 0.02, 24), M.metal, cBase.toArray()); blk.quaternion.setFromUnitVectors(Y, n)
    const vent = cBase.clone().addScaledVector(n, 0.035).add(V(0, 0, 0.018)), oxy = cBase.clone().addScaledVector(n, 0.03).add(V(0.0, 0, -0.03))
    add(f, 'Ventilation connector', new T.CylinderGeometry(0.03, 0.034, 0.05, 24), M.blue, vent.toArray()).quaternion.setFromUnitVectors(Y, n)
    add(f, 'Ventilation connector lock ring', new T.TorusGeometry(0.034, 0.006, 8, 24), M.metal, vent.clone().addScaledVector(n, 0.012).toArray()).quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n)
    add(f, 'Oxygen connector', new T.CylinderGeometry(0.016, 0.018, 0.04, 18), M.blue, oxy.toArray()).quaternion.setFromUnitVectors(Y, n)
    // the hoses run off the couch's left side to the ship's supply [E]
    hose(f, 'Suit ventilation hose', [vent.clone().addScaledVector(n, 0.03), V(-0.2, 0.47, 0.02), V(-0.34, 0.4, 0.02), V(-0.42, 0.24, 0.05), V(-0.44, 0.1, 0.1)], 0.026, M.hose)
    hose(f, 'Suit oxygen hose', [oxy.clone().addScaledVector(n, 0.025), V(-0.19, 0.44, -0.04), V(-0.33, 0.36, -0.06), V(-0.4, 0.2, -0.04), V(-0.42, 0.09, 0.0)], 0.011, M.o2, 0.01)
    // the pressure relief valve: left abdomen on the Sokol-K, centre chest on the KV2 [S]
    const vAt = variant === 'KV2' ? V(0, 0.43, 0.2) : V(-0.07, 0.4, -0.07)
    const vN = variant === 'KV2' ? V(0, 1, 0.1).normalize() : V(-0.2, 1, 0).normalize()
    add(f, 'Pressure relief valve body', new T.CylinderGeometry(0.03, 0.034, 0.03, 24), M.dark, vAt.toArray()).quaternion.setFromUnitVectors(Y, vN)
    add(f, 'Pressure relief valve setting knob', new T.CylinderGeometry(0.022, 0.022, 0.016, 18), M.blue, vAt.clone().addScaledVector(vN, 0.022).toArray()).quaternion.setFromUnitVectors(Y, vN)
    add(f, 'Pressure relief valve flange', new T.TorusGeometry(0.036, 0.006, 8, 24), M.metal, vAt.clone().addScaledVector(vN, -0.01).toArray()).quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), vN)
    // communications cable from the hood's left side to the couch [E]
    hose(f, 'Communications cable', [V(-0.12, head.y - 0.06, head.z - 0.12), V(-0.2, 0.33, 0.42), V(-0.32, 0.28, 0.4), V(-0.38, 0.14, 0.36)], 0.0075, M.cable, 0)
    add(f, 'Communications connector', new T.CylinderGeometry(0.014, 0.014, 0.04, 14), M.dark, [-0.12, head.y - 0.06, head.z - 0.12]).rotation.z = Math.PI / 2
  }

  // ---------------------------------------------------------------- arms on pivots (shoulder -> elbow -> glove)
  const pivots = { visor: vp }
  for (const s of [-1, 1]) {
    const L = s < 0 ? 'L' : 'R'
    const S = sh(s), E = el(s), Wr = wr(s)
    joint(f, 'Suit shoulder', S, 0.076, 0.006)
    const ps = pivot(f, `shoulder_${L}`, S.toArray(), [1, 0, 0])
    const e = E.clone().sub(S), w = Wr.clone().sub(S)
    limb(ps, 'Suit upper arm', V(0, 0, 0), e, 0.058, M.suit, { r1: 0.052, crease: 0.008 })
    band(ps, 'Upper arm adjustment strap', e.clone().multiplyScalar(0.55), e, 0.058, 0.026, M.strap)
    if (s < 0 && opts.flag !== false) {
      // the flag patch on the left sleeve, outside face, a curved panel [E]
      const d = e.clone().normalize(), c = e.clone().multiplyScalar(0.28)
      const patch = add(ps, 'Flag patch (Vietnam)', new T.CylinderGeometry(0.063, 0.063, 0.056, 20, 1, true, -0.62, 1.24), M.flag, c.toArray())
      // the cylinder's theta 0 faces +z; turn it so the patch faces outward (-x) and keeps the flag upright along the arm
      const out = V(-1, 0.25, 0).projectOnPlane(d).normalize()
      patch.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(d, out), d, out))
    }
    if (variant !== 'KV2') laces(ps, 'Sleeve lacing', e.clone().multiplyScalar(0.62).add(V(0, 0.055, 0)), e.clone().multiplyScalar(0.92).add(V(0, 0.052, 0)), V(0, 1, 0), 0.014, 0.028)
    const pe = pivot(ps, `elbow_${L}`, e.toArray(), [1, 0, 0])
    joint(pe, 'Suit elbow', [0, 0, 0], 0.055, 0.006)
    const wl = w.clone().sub(e)
    limb(pe, 'Suit forearm', V(0, 0, 0), wl, 0.05, M.suit, { r1: 0.043, crease: 0.008 })
    const d = wl.clone().normalize()
    band(pe, 'Wrist disconnect ring', wl, d, 0.047, 0.02, M.blue, 0.01)
    // the glove: gauntlet, palm on the thigh, fingers [E]
    const hd = d.clone().add(V(0, -0.2, -0.3)).normalize()
    const hz = Y.clone().addScaledVector(hd, -Y.dot(hd)).normalize(), hx = new T.Vector3().crossVectors(hd, hz)
    const hand = new T.Group(); hand.name = 'Glove'; hand.position.copy(wl).addScaledVector(d, 0.018)
    hand.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(hx, hd, hz)); pe.add(hand)
    add(hand, 'Glove gauntlet', new T.CylinderGeometry(0.046, 0.052, 0.07, 18), M.glove, [0, 0.03, 0])
    add(hand, 'Glove palm', new T.BoxGeometry(0.086, 0.1, 0.036), M.glove, [0, 0.11, 0])
    for (let k = 0; k < 4; k++) add(hand, 'Glove finger', new T.CapsuleGeometry(0.0095, 0.05 - Math.abs(k - 1.5) * 0.008, 4, 10), M.glove, [-0.03 + k * 0.02, 0.177, -0.006]).rotation.x = -0.35
    add(hand, 'Glove thumb', new T.CapsuleGeometry(0.011, 0.04, 4, 10), M.glove, [-s * 0.047, 0.1, -0.01]).rotation.set(-0.3, 0, s * 0.7)
    add(hand, 'Glove wrist strap', new T.BoxGeometry(0.09, 0.015, 0.04), M.strap, [0, 0.058, 0.0])
    pivots[`shoulder${L}`] = ps; pivots[`elbow${L}`] = pe
  }

  // ---------------------------------------------------------------- the couch: board, liner, harness
  if (opts.couch !== false) {
    const g = G.couch
    add(g, 'Kazbek couch board', new T.BoxGeometry(0.5, 0.12, 1.4), M.board, [0, 0, 0])
    /** a moulded trough (thick half-pipe) along A->B under a body part: inner radius r, wall t, opening toward +y */
    const trough = (name, A, B, r, t = 0.04, arc = 2.4) => {
      const d = B.clone().sub(A), L = d.length(); d.normalize()
      const grp = new T.Group(); grp.name = name; g.add(grp)
      grp.position.copy(A).add(B).multiplyScalar(0.5)
      const up = Y.clone().addScaledVector(d, -Y.dot(d)).normalize()
      grp.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(d, up), d, up))
      // CylinderGeometry: theta 0 at +z (local "up"); the trough spans the bottom: centred on theta = pi
      const t0 = Math.PI - arc / 2
      add(grp, name, new T.CylinderGeometry(r, r, L, 40, 1, true, t0, arc), M.liner)
      add(grp, name + ' (outer shell)', new T.CylinderGeometry(r + t, r + t, L, 40, 1, true, t0, arc), M.linerEdge)
      for (const a of [t0, t0 + arc]) {
        const m = add(grp, name + ' (rim)', new T.BoxGeometry(t, L, 0.02), M.linerEdge, [Math.sin(a) * (r + t / 2), 0, Math.cos(a) * (r + t / 2)])
        m.rotation.y = a - Math.PI / 2
      }
      return grp
    }
    trough('Seat liner, back', V(0, 0.28, -0.1), V(0, 0.28, 0.5), 0.185, 0.045, 2.2)
    trough('Seat liner, seat', V(0, 0.23, -0.12), V(0, 0.25, -0.02), 0.19, 0.05, 2.4)
    for (const s of [-1, 1]) trough('Seat liner, leg rest', V(s * 0.11, 0.6, -0.36), V(s * 0.11, 0.55, -0.74), 0.075, 0.03, 2.6)
    // the leg rest's support from the board, the head cup [M]
    for (const s of [-1, 1]) add(g, 'Leg rest support', new T.BoxGeometry(0.06, 0.48, 0.06), M.board, [s * 0.11, 0.3, -0.62])
    add(g, 'Leg rest cross beam', new T.BoxGeometry(0.34, 0.05, 0.08), M.board, [0, 0.52, -0.62])
    const cup = add(g, 'Seat liner, head cup', new T.SphereGeometry(0.2, 32, 16, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), M.liner, [head.x, head.y + 0.01, head.z + 0.02])
    cup.scale.set(1, 1, 1.12)
    add(g, 'Head cup support', new T.BoxGeometry(0.16, 0.08, 0.16), M.board, [0, 0.09, 0.63])
    // harness: shoulder straps over the chest to a buckle at the abdomen, lap belt [E]
    const strap = (name, A, B, w) => { const m = add(g, name, new T.BoxGeometry(w, 0.007, A.distanceTo(B)), M.belt); m.position.copy(A).add(B).multiplyScalar(0.5); m.lookAt(m.position.clone().add(B.clone().sub(A))); return m }
    for (const s of [-1, 1]) strap('Shoulder harness', V(s * 0.17, 0.378, 0.4), V(s * 0.1, 0.405, -0.03), 0.042)
    strap('Lap belt', V(-0.25, 0.37, -0.07), V(0.25, 0.37, -0.07), 0.05)
    add(g, 'Harness buckle', new T.BoxGeometry(0.07, 0.022, 0.06), M.buckle, [0, 0.38, -0.07])
  }

  const setVisor = (k) => { vp.rotation.x = -k * 1.3 }
  setVisor(opts.visor ?? 0)
  finish(root, opts.finish)
  return { root, groups: G, pivots, mat: M, setVisor, variant }
}

/** the Sokol-KV2 variant seated (the user's brief names the KV-2; Soyuz 37 most likely flew the Sokol-K, see SOKOL-FACTS.md) */
export const buildSokolKV2Seated = (opts = {}) => buildSokolSeated({ ...opts, variant: 'KV2' })
