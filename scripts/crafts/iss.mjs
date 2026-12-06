// The International Space Station as on 31 May 2020 (Demo-2 docking), in true metres, browser-safe (three.js; canvas
// maps only when a DOM exists). Detail where Crew Dragon meets it (Harmony's forward end: PMA-2 with IDA-2), the rest
// at the scale a 220 m approach shows: the US pressurised chain, Columbus and Kibo, Tranquility with the Cupola, the
// Russian segment, the integrated truss with 8 solar array wings, the radiators.
// Sizes are the published module dimensions ([S] NASA ISS Reference Guide values, quoted from memory where marked
// [E]); positions along the station and the truss are drawn to look right ([M]); nothing here moves except the solar
// arrays' alpha/beta angles.
// Frame: +x = the station's velocity direction (ISS +X, "forward"), +y = zenith (ISS −Z), +z = starboard (ISS +Y).
// The origin sits on IDA-2's mating face, the docking axis is +x.
// buildISS() -> {root, anchors, setArrays(alpha, beta), mats, S}
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = Math.PI * 2
const D2R = Math.PI / 180
const DOM = typeof document !== 'undefined'

export const S = {
  ida: { r: 0.95, L: 0.45 }, // IDA [E]
  pma: { L: 1.9, r0: 0.95, r1: 1.4 }, // PMA [E]
  harmony: { L: 7.2, r: 2.2 }, // [S] 7.2 m × 4.4 m
  destiny: { L: 8.5, r: 2.15 }, // [S] 8.5 m × 4.3 m
  unity: { L: 5.5, r: 2.3 }, // [S] 5.5 m × 4.6 m
  zarya: { L: 12.6, r: 2.05 }, // [S] 12.6 m × 4.1 m
  zvezda: { L: 13.1, r: 2.1 }, // [S] 13.1 m [S]; Ø 4.15 m max [S]
  columbus: { L: 6.9, r: 2.25 }, // [S]
  kibo: { L: 11.2, r: 2.2 }, // JEM-PM [S]
  truss: { L: 109, w: 4.6, y: 6.2, x: -13.5 }, // 109 m [S]; section [E]; mount over Destiny [M]
  wing: { L: 34.7, w: 11.6 }, // one solar array wing [S] (2 blankets + mast)
  ieas: [-53, -37, 37, 53], // P6, P4, S4, S6 centres along the truss [M]
  radiator: { L: 23.3, w: 3.4, n: 3 }, // HRS [S]
}

// ------------------------------------------------------------ textures (page only)
let TEX = null
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = T.RepeatWrapping
  t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
function makeTex() {
  let s = 3
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  return {
    // the micrometeoroid shielding: white/beige square panels, darker seams, some patches greyer [E] photos
    hull: canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#e9e6dd'
      g.fillRect(0, 0, w, h)
      const n = 8
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const k = 0.9 + 0.12 * rnd()
          g.fillStyle = `rgb(${(233 * k) | 0},${(229 * k) | 0},${(218 * k) | 0})`
          g.fillRect((i * w) / n + 2, (j * h) / n + 2, w / n - 4, h / n - 4)
        }
      g.fillStyle = 'rgba(80,80,74,.25)'
      for (let i = 0; i < n; i++) {
        g.fillRect((i * w) / n, 0, 2, h)
        g.fillRect(0, (i * h) / n, w, 2)
      }
    }),
    // solar blankets: copper-gold cells, a darker grid, the narrow gaps between panels [E] photos
    solar: canvasTex(256, 1024, (g, w, h) => {
      g.fillStyle = '#6a4a24'
      g.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 12)
        for (let x = 0; x < w; x += 12) {
          const k = 0.85 + 0.3 * rnd()
          g.fillStyle = `rgb(${(176 * k) | 0},${(120 * k) | 0},${(58 * k) | 0})`
          g.fillRect(x + 1, y + 1, 10, 10)
        }
      g.fillStyle = 'rgba(40,28,14,.8)'
      for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 4)
    }),
    // Russian modules: green-grey / white blankets [E]
    rus: canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#dcdcd2'
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 400; i++) {
        g.fillStyle = `rgba(120,124,110,${0.15 * rnd()})`
        g.fillRect(rnd() * w, rnd() * h, 12, 12)
      }
      g.fillStyle = 'rgba(90,90,80,.3)'
      for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h)
    }),
  }
}
export const MATS = () => {
  if (DOM && !TEX) TEX = makeTex()
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  return {
    hull: std('Module shielding', 0xffffff, 0.7, 0.1, { map: TEX?.hull, envMapIntensity: 0.6 }),
    rus: std('Russian module blankets', 0xffffff, 0.75, 0.05, { map: TEX?.rus }),
    white: std('White', 0xeeeeea, 0.6, 0.05),
    metal: std('Aluminium', 0xb4b8bc, 0.4, 0.8),
    truss: std('Truss (grey)', 0x9a9ea2, 0.5, 0.7),
    dark: std('Dark hardware', 0x2c2f33, 0.6, 0.4),
    solar: std('Solar blankets', 0xffffff, 0.35, 0.4, { map: TEX?.solar, side: T.DoubleSide }),
    solarBack: std('Solar blanket back', 0xd9d5c8, 0.8, 0.0, { side: T.DoubleSide }),
    radiator: std('Radiator (white)', 0xf1f1ee, 0.5, 0.05, { side: T.DoubleSide }),
    gold: std('Gold foil', 0xc9a24a, 0.35, 0.9),
    glass: std('Window', 0x0e1520, 0.05, 0.3, { envMapIntensity: 1.5 }),
    red: std('Red ring', 0xa83a2c, 0.5, 0.1),
  }
}

// ------------------------------------------------------------ helpers
const lathe = (pts, seg = 64) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
const mesh = (geo, mat, name) => {
  const m = new T.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  if (name) m.name = name
  return m
}
const merge = (parts) => mergeGeometries(parts.map((p) => {
  const q = p.index ? p.toNonIndexed() : p
  for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') q.deleteAttribute(k)
  return q
}))
const Y = new T.Vector3(0, 1, 0)
function rodGeo(a, b, r, seg = 6) {
  const d = new T.Vector3().subVectors(b, a)
  const g = new T.CylinderGeometry(r, r, d.length(), seg, 1)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize()))
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  return g
}
/** a module: a cylinder with domed/flat ends along `axis` ('x' | 'y' | 'z') from c0 to c1 (signed), radius r */
function moduleGeo(r, c0, c1, axis = 'x', cap = 0.35) {
  const L = Math.abs(c1 - c0)
  const pts = [[0, 0], [r * 0.55, 0], [r - 0.15, cap * 0.6], [r, cap], [r, L - cap], [r - 0.15, L - cap * 0.6], [r * 0.55, L], [0, L]]
  const g = lathe(pts, 48)
  // lathe runs along +y from 0 to L; orient it
  const lo = Math.min(c0, c1)
  if (axis === 'x') g.rotateZ(-Math.PI / 2).translate(lo, 0, 0)
  else if (axis === 'z') g.rotateX(Math.PI / 2).translate(0, 0, lo)
  else g.translate(0, lo, 0)
  // the panel map: u round, v along (scaled to ~2 m panels)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round((TAU * r) / 2.2), uv.getY(i) * Math.max(1, Math.round(L / 2.2)))
  return g
}

// ------------------------------------------------------------ the forward end: PMA-2 + IDA-2 (Dragon's port)
function buildPort(M) {
  const g = new T.Group()
  g.name = 'PMA-2 + IDA-2'
  const P = S.pma
  const I = S.ida
  // PMA-2: a curved adapter, dark-grey blanket [E]
  const pp = []
  for (let i = 0; i <= 12; i++) {
    const u = i / 12
    pp.push([P.r1 + (P.r0 - P.r1) * (0.5 - 0.5 * Math.cos(Math.PI * u)), u * P.L])
  }
  const pma = lathe(pp, 48).rotateZ(-Math.PI / 2).translate(-P.L - I.L, 0, 0)
  g.add(mesh(pma, M.white, 'PMA-2'))
  // IDA-2: a ring with the passive soft-capture face, the reflector target and docking lights [E]
  const ida = lathe([[0.45, 0], [I.r, 0], [I.r, I.L * 0.8], [I.r - 0.08, I.L], [0.45, I.L]], 48).rotateZ(-Math.PI / 2).translate(-I.L, 0, 0)
  g.add(mesh(ida, M.metal, 'IDA-2'))
  g.add(mesh(new T.TorusGeometry(I.r - 0.05, 0.03, 6, 48).rotateY(Math.PI / 2).translate(-0.02, 0, 0), M.red))
  g.add(mesh(new T.CircleGeometry(0.45, 32).rotateY(Math.PI / 2).translate(0.001, 0, 0), M.dark))
  // the docking target (a reflective plate on a short post above the port) [E]
  g.add(mesh(new T.BoxGeometry(0.05, 0.35, 0.35).translate(-0.1, 1.15, 0), M.white))
  g.add(mesh(new T.BoxGeometry(0.06, 0.18, 0.18).translate(-0.07, 1.15, 0), M.dark))
  return g
}

// ------------------------------------------------------------ solar array wing (2 blankets + a mast), extends along +y
function wing(M) {
  const W = S.wing
  const g = new T.Group()
  const bw = (W.w - 1.0) / 2
  for (const s of [-1, 1]) {
    const b = new T.PlaneGeometry(bw, W.L - 1.4).translate(s * (bw / 2 + 0.5), W.L / 2 + 0.7, 0)
    const uv = b.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * 4)
    const front = mesh(b, M.solar)
    g.add(front)
  }
  g.add(mesh(rodGeo(new T.Vector3(0, 0, 0), new T.Vector3(0, W.L, 0), 0.18, 6), M.metal))
  g.add(mesh(new T.BoxGeometry(W.w, 0.4, 0.5).translate(0, W.L, 0), M.dark))
  g.add(mesh(new T.BoxGeometry(W.w, 0.6, 0.6).translate(0, 0.3, 0), M.dark))
  return g
}

// ------------------------------------------------------------ the truss
function trussGeo(L, w) {
  const parts = []
  const h = w / 2
  const bay = 4.6
  const n = Math.round(L / bay)
  const c = [[-h, -h], [h, -h], [h, h], [-h, h]]
  for (const [a, b] of c) parts.push(rodGeo(new T.Vector3(a, b, -L / 2), new T.Vector3(a, b, L / 2), 0.09, 5))
  for (let i = 0; i <= n; i++) {
    const z = -L / 2 + (i / n) * L
    for (let k = 0; k < 4; k++) {
      const [a0, b0] = c[k]
      const [a1, b1] = c[(k + 1) % 4]
      parts.push(rodGeo(new T.Vector3(a0, b0, z), new T.Vector3(a1, b1, z), 0.06, 4))
      if (i < n) parts.push(rodGeo(new T.Vector3(a0, b0, z), new T.Vector3(a1, b1, z + L / n), 0.045, 4))
    }
  }
  return merge(parts)
}

export function buildISS(opts = {}) {
  const M = opts.mat ?? MATS()
  const root = new T.Group()
  root.name = 'International Space Station (31 May 2020)'
  const anchors = {}
  const at = (name, x, y, z, parent = root) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    parent.add(o)
    anchors[name] = o
  }
  // ---- the US chain along −x from the port
  const x0 = -(S.pma.L + S.ida.L) // Harmony's forward face
  root.add(buildPort(M))
  const H = S.harmony
  const hX1 = x0 - H.L
  root.add(mesh(moduleGeo(H.r, hX1, x0, 'x'), M.hull, 'Harmony (Node 2)'))
  const D2 = S.destiny
  const dX1 = hX1 - D2.L
  root.add(mesh(moduleGeo(D2.r, dX1, hX1, 'x'), M.hull, 'Destiny'))
  const U = S.unity
  const uX1 = dX1 - U.L
  root.add(mesh(moduleGeo(U.r, uX1, dX1, 'x'), M.hull, 'Unity (Node 1)'))
  // PMA-1 + Zarya + Zvezda (the Russian segment) further aft
  const zaX0 = uX1 - 1.6
  root.add(mesh(moduleGeo(1.3, zaX0, uX1, 'x', 0.2), M.white, 'PMA-1'))
  const Z = S.zarya
  const zaX1 = zaX0 - Z.L
  root.add(mesh(moduleGeo(Z.r, zaX1, zaX0, 'x'), M.rus, 'Zarya'))
  const V = S.zvezda
  const zvX1 = zaX1 - V.L
  root.add(mesh(moduleGeo(V.r, zvX1, zaX1, 'x'), M.rus, 'Zvezda'))
  // a Progress at Zvezda's aft port [S] (Progress MS-14) — shape [M]
  root.add(mesh(moduleGeo(1.35, zvX1 - 7.2, zvX1, 'x', 0.5), M.rus, 'Progress MS-14'))
  // Zvezda's two solar wings along ±z [S] (rigid, ~15 m tip to tip each side [E])
  for (const s of [-1, 1]) {
    const w = new T.Mesh(new T.PlaneGeometry(3.3, 13).rotateX(Math.PI / 2).translate(0, 0, s * (V.r + 7)), M.solar)
    w.position.set(zaX1 - 3, 0, 0)
    root.add(w)
  }
  // Zarya's wings [E]
  for (const s of [-1, 1]) {
    const w = new T.Mesh(new T.PlaneGeometry(3.3, 10).rotateX(Math.PI / 2).translate(0, 0, s * (Z.r + 5.5)), M.solar)
    w.position.set(zaX0 - 3, 0, 0)
    root.add(w)
  }
  // Soyuz MS-16 on Poisk (zenith on Zvezda's forward end) [S] — shape [M]
  {
    const sg = new T.Group()
    sg.add(mesh(new T.SphereGeometry(1.1, 24, 16).translate(0, 1.2, 0), M.rus))
    sg.add(mesh(lathe([[1.1, 0], [1.1, 0.5], [0.8, 1.5], [0.3, 1.9], [0, 1.95]], 32).rotateX(Math.PI).translate(0, 4.2, 0), M.rus))
    sg.add(mesh(new T.CylinderGeometry(1.35, 1.35, 2.3, 32).translate(0, 5.3, 0), M.rus))
    for (const s of [-1, 1]) sg.add(new T.Mesh(new T.PlaneGeometry(4.2, 1.1).translate(0, 0, 0).rotateY(Math.PI / 2).translate(0, 5.6, s * 3.6).rotateX(Math.PI / 2 * 0), M.solar))
    sg.position.set(zaX1 - 1.5, V.r + 1.5, 0)
    root.add(sg)
    root.add(mesh(new T.CylinderGeometry(1.25, 1.25, 1.6, 24).translate(zaX1 - 1.5, V.r + 0.6, 0), M.rus))
  }
  // ---- Columbus (starboard of Harmony) and Kibo (port) [S] placement
  const C = S.columbus
  const hMid = (x0 + hX1) / 2
  root.add(mesh(moduleGeo(C.r, H.r - 0.2, H.r - 0.2 + C.L, 'z').translate(hMid, 0, 0), M.hull, 'Columbus'))
  const K = S.kibo
  root.add(mesh(moduleGeo(K.r, -(H.r - 0.2 + K.L), -(H.r - 0.2), 'z').translate(hMid, 0, 0), M.hull, 'Kibo (JEM-PM)'))
  // JEM logistics module on top of Kibo, the exposed facility beyond its end [S] — shapes [M]
  root.add(mesh(moduleGeo(2.1, 0, 4.2, 'y').translate(hMid, K.r - 0.2, -(H.r + K.L * 0.45)), M.hull, 'Kibo ELM-PS'))
  root.add(mesh(new T.BoxGeometry(5, 1.2, 5.6).translate(hMid, 0, -(H.r + K.L + 2.8)), M.white, 'Kibo exposed facility'))
  // PMA-3 + IDA-3 on Harmony's zenith port [S]
  root.add(mesh(moduleGeo(1.2, H.r - 0.1, H.r + 1.8, 'y', 0.2).translate(hMid, 0, 0), M.white, 'PMA-3'))
  root.add(mesh(new T.CylinderGeometry(0.95, 0.95, 0.45, 32).translate(hMid, H.r + 2.0, 0), M.metal, 'IDA-3'))
  // Tranquility (Node 3) on Unity's port side with the Cupola below and BEAM; Quest on the starboard side [S]
  const uMid = (dX1 + uX1) / 2
  root.add(mesh(moduleGeo(2.2, -(U.r + 6.7), -U.r + 0.1, 'z').translate(uMid, 0, 0), M.hull, 'Tranquility (Node 3)'))
  {
    const cu = new T.Group()
    cu.name = 'Cupola'
    cu.add(mesh(new T.CylinderGeometry(1.0, 1.45, 1.4, 7).translate(0, -0.7, 0), M.metal))
    cu.add(mesh(new T.CircleGeometry(0.4, 24).rotateX(Math.PI / 2).translate(0, -1.41, 0), M.glass))
    cu.position.set(uMid, -2.1, -(U.r + 3.4))
    root.add(cu)
  }
  root.add(mesh(moduleGeo(1.6, U.r - 0.1, U.r + 5.5, 'z').translate(uMid, 0, 0), M.hull, 'Quest airlock'))
  // ---- the integrated truss on S0 above Destiny [S]; 8 solar array wings (4 pairs) and the HRS radiators
  const TR = S.truss
  const truss = new T.Mesh(trussGeo(TR.L, TR.w), M.truss)
  truss.name = 'Integrated truss'
  truss.position.set(TR.x, TR.y, 0)
  root.add(truss)
  root.add(mesh(new T.BoxGeometry(3.2, TR.y - D2.r, 3.2).translate(TR.x, (TR.y + D2.r) / 2, 0), M.truss, 'S0 mount'))
  // equipment boxes along the truss (ORUs, the mobile base rail) [M]
  for (const z of [-26, -18, -8, 8, 18, 26]) root.add(mesh(new T.BoxGeometry(TR.w * 0.9, TR.w * 0.9, 3.2).translate(TR.x, TR.y, z), M.white))
  // the alpha joints (SARJ) at ±29 m [S] position [E]
  const arrays = []
  const sarjs = []
  for (const side of [-1, 1]) {
    const sarj = new T.Group()
    sarjs.push(sarj)
    sarj.position.set(TR.x, TR.y, side * 29)
    root.add(sarj)
    sarj.add(mesh(new T.CylinderGeometry(3.2, 3.2, 1.2, 24).rotateX(Math.PI / 2), M.metal))
    for (const zc of S.ieas.filter((z) => Math.sign(z) === side)) {
      const iea = new T.Group()
      iea.position.set(0, 0, zc - side * 29)
      sarj.add(iea)
      iea.add(mesh(new T.BoxGeometry(4.2, 4.2, 5).translate(0, 0, 0), M.white))
      // two wings per IEA, opposite directions [S]
      for (const dir of [1, -1]) {
        const beta = new T.Group()
        beta.position.set(0, dir * 2.4, dir * 0)
        beta.rotation.z = dir > 0 ? 0 : Math.PI
        iea.add(beta)
        const wg = wing(M)
        beta.add(wg)
        arrays.push(beta)
      }
      // the PV radiator [S] (small, white) [M] size
      iea.add(mesh(new T.PlaneGeometry(3.4, 13).rotateX(Math.PI / 2).translate(-5.5, 0, 0).rotateZ(0), M.radiator))
    }
    // the main radiators: 3 panels in a fan from S1/P1, pointing aft and down [S] count; angle [M]
    const R = S.radiator
    const rad = new T.Group()
    rad.position.set(TR.x - 2.5, TR.y, side * 16)
    root.add(rad)
    for (let i = 0; i < R.n; i++) {
      const p = mesh(new T.PlaneGeometry(R.L, R.w).rotateX(Math.PI / 2).translate(-R.L / 2, 0, (i - 1) * 3.8), M.radiator)
      rad.add(p)
    }
    rad.rotation.z = 0.5
  }
  // anchors
  at('ida2', 0, 0, 0)
  at('pma2', -(S.ida.L + S.pma.L * 0.5), S.pma.r1 * 0.9, 0)
  at('harmony', hMid, H.r, 0)
  at('destiny', (hX1 + dX1) / 2, D2.r, 0)
  at('columbus', hMid, 0, H.r + C.L * 0.7)
  at('kibo', hMid, 0, -(H.r + K.L * 0.6))
  at('truss', TR.x, TR.y + TR.w / 2, 18)
  at('array', TR.x, TR.y + 20, 37)
  at('zvezda', (zaX1 + zvX1) / 2, V.r, 0)
  at('cupola', uMid, -3.4, -(U.r + 3.4))
  /** alpha: rotation of the outboard truss about z (sun tracking), beta: of each wing about its own long axis */
  const setArrays = (alpha = 0, beta = 0) => {
    for (const j of sarjs) j.rotation.z = alpha
    for (const b of arrays) b.rotation.y = beta
  }
  return { root, anchors, setArrays, arrays, mats: M, S }
}
