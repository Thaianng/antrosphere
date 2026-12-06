// Starship IFT-5 stack (13 Oct 2024): Super Heavy B12 (Block 1) + Ship S30 (Block 1), in true metres, browser-safe
// (three.js; the canvas maps only when a DOM exists). Numbers: scripts/crafts/STARSHIP-FACTS.md (tags [S] sourced,
// [D] derived, [E] estimate, [M] model, kept in the comments below).
// Frame of each vehicle: +y up its axis, y = 0 at its lowest engine exit plane. The booster's two catch pins point
// along +x and -x (the arms' axis); the ship's flaps lie in the same x-y plane, its tiled belly faces +z.
//  - Booster: 33 Raptor 2 in rings of 3 / 10 / 20 (the 20 outer engines fixed, under shrouds in the aft skirt), the
//    heat shield over the 13 gimballed ones, the LOX tank (aft) with the CH4 downcomer down its axis, the common dome,
//    the CH4 tank, the forward dome, 4 grid fins in two pairs with the 2 catch pins between them, chines, raceway, the
//    vented hot-staging ring on top.
//  - Ship: 3 sea-level Raptors (gimballed, centre) + 3 RVac, the LOX and CH4 tanks, the header tanks in the nose
//    (LOX at the tip, CH4 below it), the sealed payload door, 2 forward + 2 aft flaps, ~18,000 hexagonal tiles on the
//    windward half.
// buildStarship() -> {root, booster, hsr, ship, parts, engines, fins, flaps, tanks, anchors, mats, S}; nothing moves here.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = Math.PI * 2
const D2R = Math.PI / 180
const DOM = typeof document !== 'undefined'

export const S = {
  r: 4.5, // 9 m [S]
  b: {
    H: 69, // without the ring [S]
    hsr: [69, 71], // vented interstage ~1.8–2 m [E]/[D]
    skirt: [0.9, 6.6], // 4 × 1.4 m rings [S]
    lox: { aft: 5.0, rim0: 7.0, rim1: 42.5, common: 40.6 }, // barrel ~35 m [D] (2,218 m³ / 63.6 m²)
    ch4: { rim1: 66.4, fwd: 68.3 }, // ~26 m [D]
    shield: 3.35, // aft heat shield plate over the 13 gimballed engines [M]
    fins: { y: 66.2, az: [40, -40, 140, 220], span: 4.9, width: 2.4, depth: 0.5 }, // [E] size, [M] z/az
    pins: { y: 64.6, len: 0.9, w: 0.62 }, // [M]
    rings: [[3, 1.1, 90], [10, 2.5, 18], [20, 4.15, 9]], // [count, pitch radius, phase deg]; outer 4.15 [D] (20 × 1.3 m bells)
  },
  s: {
    H: 50.3, // [S]
    skirt: [0.2, 5.4],
    lox: { aft: 3.9, rim0: 5.8, rim1: 17.9, common: 16.2 }, // ~12 m [D]
    ch4: { rim1: 25.6, fwd: 27.2 }, // ~9 m [D]
    nose: 31.6, // the barrel ends, the ogive starts
    header: { lox: 46.2, ch4: 43.6 }, // [S] order, [M] heights
    sl: { r: 1.05, exit: 1.35 }, // 3 sea-level Raptors, gimballed [S], exit plane [M]
    rvac: { r: 3.05 }, // 3 RVac [S]
    aftFlap: { y: [1.6, 12.4], out: 4.0 }, // span tip to tip ~17 m [S]
    fwdFlap: { y: [36.2, 45.0], out: 2.7 },
  },
  raptor: { L: 3.1, exit: 0.65, mass: 1630, thrust: 2.256e6 }, // [S]
  rvac: { L: 4.5, exit: 1.15 }, // [E]
}
S.stack = S.b.hsr[1] + S.s.H // 121.3 m [D]

// ------------------------------------------------------------ the stainless and the tiles (canvas maps, page only)
let TEX = null
function steelTex() {
  // brushed 304L: long faint grain, the 1.83 m ring welds, the darker stringer lines; tiles 4 m round × 1.83 m tall
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const g = c.getContext('2d')
  g.fillStyle = '#c7cacd'
  g.fillRect(0, 0, 1024, 512)
  let s = 7
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 2600; i++) {
    const y = rnd() * 512
    const a = 0.03 + 0.05 * rnd()
    g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(60,64,70,${a})`
    g.fillRect(rnd() * 1024, y, 80 + rnd() * 500, 1)
  }
  // heat tint and handling smudges
  for (let i = 0; i < 40; i++) {
    const x = rnd() * 1024
    const y = rnd() * 512
    const r = 30 + rnd() * 120
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    gr.addColorStop(0, `rgba(${rnd() < 0.3 ? '150,120,90' : '90,95,105'},${0.05 + 0.06 * rnd()})`)
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  // the ring weld (bottom and top edge of the tile) and two stringer shadows
  for (const y of [0, 511]) {
    g.fillStyle = 'rgba(70,72,76,.55)'
    g.fillRect(0, y - 3, 1024, 6)
    g.fillStyle = 'rgba(255,255,255,.25)'
    g.fillRect(0, y + 3, 1024, 2)
  }
  for (let i = 0; i < 3; i++) {
    g.fillStyle = 'rgba(30,32,36,.06)'
    g.fillRect(140 + i * 340, 0, 12, 512)
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
function tileTex() {
  // hexagonal tiles ~480 mm across corners [E] with ~6 mm gaps; one map = 12 × 7 tiles, a few slightly lighter
  const N = 12
  const w = 0.416 // flat-to-flat for 0.48 m corners
  const W = N * w
  const H = 7 * 0.72
  const px = 1024
  const c = document.createElement('canvas')
  c.width = px
  c.height = Math.round((px * H) / W)
  const g = c.getContext('2d')
  const k = px / W
  g.fillStyle = '#0b0b0c'
  g.fillRect(0, 0, c.width, c.height)
  let s = 3
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let row = -1; row < 9; row++)
    for (let col = -1; col <= N; col++) {
      const cx = (col + (row % 2 ? 0.5 : 0)) * w * k
      const cy = row * 0.72 * k
      const R = 0.24 * k - 3.2
      g.beginPath()
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + Math.PI / 6
        g.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a))
      }
      g.closePath()
      const v = 30 + rnd() * 16 + (rnd() < 0.06 ? 22 : 0)
      g.fillStyle = `rgb(${v},${v},${v + 2})`
      g.fill()
    }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  t.userData = { W, H }
  return t
}
function perfTex() {
  // the flame deflector's perforated steel (and the ring's vent slots use plain geometry)
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#8d8f90'
  g.fillRect(0, 0, 256, 256)
  g.fillStyle = '#2a2b2c'
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.beginPath()
    g.arc(16 + x * 32 + (y % 2) * 16, 16 + y * 32, 5, 0, TAU)
    g.fill()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}

export const MATS = () => {
  if (DOM && !TEX) TEX = { steel: steelTex(), tile: tileTex(), perf: perfTex() }
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const steelMap = TEX?.steel
  return {
    steel: std('Stainless 304L', 0xffffff, 0.34, 0.88, { map: steelMap, side: T.DoubleSide, envMapIntensity: 0.9 }),
    steelSoot: std('Stainless, sooty aft skirt', 0x6f6a64, 0.55, 0.7, { map: steelMap, side: T.DoubleSide }),
    steelIn: std('Tank wall inside', 0xa3a7ab, 0.45, 0.7, { side: T.DoubleSide }),
    dome: std('Dome', 0xb8bcc0, 0.38, 0.8, { side: T.DoubleSide }),
    tile: std('Heat-shield tiles', 0xffffff, 0.82, 0.0, { map: TEX?.tile, side: T.DoubleSide }),
    tileFlat: std('Heat-shield tiles (flaps)', 0x1a1a1c, 0.85, 0.0, { side: T.DoubleSide }),
    dark: std('Dark equipment', 0x2e3135, 0.6, 0.4),
    grey: std('Grey equipment', 0x6b7076, 0.5, 0.6),
    finSteel: std('Grid-fin steel', 0x5d6064, 0.45, 0.8, { side: T.DoubleSide }),
    pin: std('Catch pin', 0x9a9ea2, 0.35, 0.85),
    black: std('Black paint (pin stripe)', 0x141516, 0.6, 0.1),
    bell: std('Raptor nozzle (regen)', 0x6a5246, 0.42, 0.85),
    bellExt: std('Raptor nozzle extension', 0x2c2a29, 0.55, 0.6),
    bellIn: std('Raptor nozzle inside', 0x1b1a19, 0.9, 0.0, { side: T.BackSide, emissive: new T.Color(0xff8a4a), emissiveIntensity: 0, userData: { glow: 1 } }),
    engine: std('Raptor powerhead', 0x8b8f94, 0.4, 0.85),
    pipe: std('Raptor plumbing', 0xa7abb0, 0.32, 0.9),
    lox: std('Liquid oxygen', 0x6fa9e0, 0.25, 0.0, { transparent: true, opacity: 0.62, side: T.DoubleSide }),
    ch4: std('Liquid methane', 0xe2b866, 0.3, 0.0, { transparent: true, opacity: 0.55, side: T.DoubleSide }),
    perf: std('Perforated deflector steel', 0xffffff, 0.5, 0.6, { map: TEX?.perf }),
  }
}

// ------------------------------------------------------------ geometry helpers
const lathe = (pts, seg = 96, a0 = 0, a = TAU) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg, a0, a)
const mesh = (geo, mat, f) => {
  const m = new T.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  if (f) f(m)
  return m
}
/** an ellipsoidal dome: rim radius r at y0, apex at y1 (above or below) */
function domePts(r, y0, y1, n = 24) {
  const out = []
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2)
    out.push([r * Math.cos(a), y0 + (y1 - y0) * Math.sin(a)])
  }
  return out
}
/** open cylinder with uv in metres (u round, v up), so the steel map tiles at 4 m × 1.83 m */
function skin(r, y0, y1, seg = 128, a0 = 0, a = TAU) {
  const g = new T.CylinderGeometry(r, r, y1 - y0, seg, Math.max(1, Math.round((y1 - y0) / 1.83)), true, a0, a)
  g.translate(0, (y0 + y1) / 2, 0)
  const uv = g.attributes.uv
  const p = g.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * r * a) / 4, (p.getY(i) - y0 + (y0 % 1.83)) / 1.83)
  return g
}
const Y = new T.Vector3(0, 1, 0)
const ROD = new T.CylinderGeometry(1, 1, 1, 8, 1)
function rodGeo(a, b, r) {
  const d = new T.Vector3().subVectors(b, a)
  const g = ROD.clone()
  g.scale(r, d.length(), r)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize()))
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  return g
}

// ------------------------------------------------------------ Raptor 2 (sea level) and RVac
/** one engine as two or three merged meshes (bell, nozzle extension, powerhead); exit at y = 0, gimbal at top */
export function raptor(M, vac = false) {
  const L = vac ? S.rvac.L : S.raptor.L
  const re = vac ? S.rvac.exit : S.raptor.exit
  const g = new T.Group()
  const throatY = L - 1.0
  const bellPts = []
  // bell contour: a parabola-ish from the exit to the throat
  for (let i = 0; i <= 18; i++) {
    const u = i / 18
    const y = u * throatY
    const r = 0.2 + (re - 0.2) * Math.pow(1 - u, 1.6)
    bellPts.push([r, y])
  }
  const ext = vac ? 0.55 : 0.3 // the darker lower part (radiative extension on the RVac)
  const outer = bellPts.map(([r, y]) => [r + 0.018, y])
  const lower = outer.filter(([, y]) => y <= throatY * ext + 1e-6)
  const upper = outer.filter(([, y]) => y >= throatY * ext - 0.2)
  g.add(mesh(lathe(lower, 48), M.bellExt))
  g.add(mesh(lathe(upper, 48), M.bell))
  const inner = mesh(lathe(bellPts, 48), M.bellIn)
  inner.castShadow = false
  g.add(inner)
  // chamber, injector dome, the two turbopumps (full flow: an oxygen-rich and a fuel-rich pump), a few pipes
  const parts = []
  parts.push(lathe([[0.2, throatY], [0.3, throatY + 0.18], [0.3, throatY + 0.55], [0.36, throatY + 0.62], [0.36, throatY + 0.72], [0.18, L - 0.12], [0.08, L]], 32))
  for (const [x, z, h, r] of [[0.42, 0.1, 0.62, 0.17], [-0.4, -0.12, 0.56, 0.16]]) {
    const c = new T.CylinderGeometry(r, r, h, 20)
    c.translate(x, throatY + 0.45 + h / 2, z)
    parts.push(c)
  }
  for (const [a, b, r] of [
    [[0.42, throatY + 1.0, 0.1], [0.15, throatY + 0.7, 0.05], 0.06],
    [[-0.4, throatY + 0.95, -0.12], [-0.12, throatY + 0.62, -0.05], 0.06],
    [[0.3, throatY + 0.45, 0.12], [0.24, throatY + 0.05, 0.12], 0.045],
    [[-0.3, throatY + 0.42, -0.14], [-0.24, throatY + 0.06, -0.15], 0.045],
  ])
    parts.push(rodGeo(new T.Vector3(...a), new T.Vector3(...b), r))
  g.add(mesh(mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)).map((p) => {
    p.deleteAttribute('uv')
    return p
  })), M.engine))
  g.userData.L = L
  g.userData.exit = re
  return g
}

// ------------------------------------------------------------ grid fin
function gridFin(M) {
  // a waffle: a frame 4.9 m out × 2.4 m wide × 0.5 m deep, 12 × 6 cells, mounted on a short shaft [E] size
  const { span, width, depth } = S.b.fins
  const parts = []
  const th = 0.045
  const box = (w, h, d, x, y, z) => {
    const b = new T.BoxGeometry(w, h, d)
    b.translate(x, y, z)
    return b
  }
  parts.push(box(span, depth, 0.12, span / 2, 0, -width / 2), box(span, depth, 0.12, span / 2, 0, width / 2))
  parts.push(box(0.16, depth, width, 0.08, 0, 0), box(0.16, depth, width, span - 0.08, 0, 0))
  // the cells run diagonal on the real fin; here the lattice at ±45° in the panel plane
  const n = 12
  for (let i = -n; i <= n; i++) {
    for (const s of [1, -1]) {
      // the strip x = x0 + t, z = s t clipped to the panel [0, span] × [-w/2, w/2]
      const x0 = (i * span) / n
      const ta = Math.max(-x0, -width / 2)
      const tb = Math.min(span - x0, width / 2)
      if (tb - ta < 0.1) continue
      const L = (tb - ta) * Math.SQRT2
      const b = new T.BoxGeometry(L, depth * 0.96, th)
      b.rotateY(-s * Math.PI / 4)
      const tm = (ta + tb) / 2
      b.translate(x0 + tm, 0, s * tm)
      parts.push(b)
    }
  }
  // the shaft and the actuator housing against the skin
  const sh = new T.CylinderGeometry(0.22, 0.22, 0.7, 16)
  sh.rotateZ(Math.PI / 2)
  sh.translate(-0.3, 0, 0)
  parts.push(sh)
  const g = new T.Group()
  g.add(mesh(mergeGeometries(parts.map((p) => {
    const q = p.index ? p.toNonIndexed() : p
    q.deleteAttribute('uv')
    return q
  })), M.finSteel))
  return g
}

// ------------------------------------------------------------ the booster
function buildBooster(M) {
  const B = S.b
  const r = S.r
  const g = new T.Group()
  g.name = 'Super Heavy B12'
  const anchors = {}
  const at = (name, x, y, z, parent = g) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    o.name = name
    parent.add(o)
    anchors[name] = o
    return o
  }
  const shell = new T.Group() // what the section cuts
  g.add(shell)
  // skin: aft skirt (sooty), tanks, forward skirt
  shell.add(mesh(skin(r, B.skirt[0] + 0.7, B.skirt[1]), M.steelSoot))
  shell.add(mesh(skin(r, B.skirt[1], B.ch4.rim1 + 2.6), M.steel))
  // the scalloped bottom: a shroud round each outer engine down to 0.9 m
  {
    const [n, rr, ph] = B.rings[2]
    const parts = []
    for (let i = 0; i < n; i++) {
      const a = (ph + (i * 360) / n) * D2R
      const c = new T.CylinderGeometry(0.74, 0.74, 1.2, 20, 1, true)
      c.translate(Math.cos(a) * rr, B.skirt[0] + 0.6, Math.sin(a) * rr)
      parts.push(c.toNonIndexed())
    }
    parts.forEach((p) => p.deleteAttribute('uv'))
    shell.add(mesh(mergeGeometries(parts), M.steelSoot))
    // the floor between the shrouds at the skirt bottom
    shell.add(mesh(new T.RingGeometry(3.25, r, 96).rotateX(Math.PI / 2).translate(0, B.skirt[0] + 1.2, 0), M.steelSoot))
  }
  // heat shield over the 13 gimballed engines, with a hole per engine
  {
    const sh = new T.Shape()
    sh.absarc(0, 0, 3.25, 0, TAU, false)
    for (const [n, rr, ph] of B.rings.slice(0, 2))
      for (let i = 0; i < n; i++) {
        const a = (ph + (i * 360) / n) * D2R
        const h = new T.Path()
        h.absarc(Math.cos(a) * rr, Math.sin(a) * rr, 0.44, 0, TAU, true)
        sh.holes.push(h)
      }
    const geo = new T.ShapeGeometry(sh, 24).rotateX(Math.PI / 2).translate(0, B.shield, 0)
    shell.add(mesh(geo, M.dark))
  }
  // tanks (section shows them): domes and the wall inside
  const tanks = {}
  {
    const L = B.lox
    tanks.loxAft = mesh(lathe(domePts(r - 0.02, L.rim0, L.aft)), M.dome)
    tanks.common = mesh(lathe(domePts(r - 0.02, L.rim1, L.common)), M.dome)
    tanks.fwd = mesh(lathe(domePts(r - 0.02, B.ch4.rim1, B.ch4.fwd)), M.dome)
    for (const k of ['loxAft', 'common', 'fwd']) shell.add(tanks[k])
    shell.add(mesh(skin(r - 0.03, L.rim0, B.ch4.rim1, 96), M.steelIn))
    // CH4 downcomer: from the common dome down the LOX tank's axis to the engines [S]
    shell.add(mesh(new T.CylinderGeometry(0.42, 0.42, L.common - B.shield, 24).translate(0, (L.common + B.shield) / 2, 0), M.dome))
    at('downcomer', 0.4, 24, 0)
    // header tank for the landing burn on the axis above the thrust puck [S] exists, [M] position
    shell.add(mesh(lathe([...domePts(1.25, 9.6, 8.6), ...domePts(1.25, 11.8, 12.8).reverse()], 40), M.dome))
    at('header', 1.2, 10.7, 0)
  }
  // thrust puck and the engine mounts
  shell.add(mesh(new T.CylinderGeometry(3.3, 3.0, 1.2, 64).translate(0, B.shield + 1.4, 0), M.grey))
  // chines on the LOX tank (two pairs) and the raceway on the tower side [E]
  for (const [az, y0, y1, w] of [[60, 9, 40, 0.5], [120, 9, 40, 0.5], [-60, 12, 34, 0.38], [-120, 12, 34, 0.38]]) {
    const a = az * D2R
    const ch = new T.BoxGeometry(w, y1 - y0, 0.55)
    ch.translate(0, (y0 + y1) / 2, 0)
    const m = mesh(ch, M.steel)
    m.position.set(Math.sin(a) * (r + 0.2), 0, Math.cos(a) * (r + 0.2))
    m.rotation.y = a
    shell.add(m)
  }
  {
    const rw = new T.BoxGeometry(0.7, B.ch4.rim1 - 4, 0.35).translate(0, (B.ch4.rim1 + 4) / 2, 0)
    const m = mesh(rw, M.steel)
    m.position.set(0, 0, -(r + 0.16))
    shell.add(m)
  }
  // engines
  const engines = []
  B.rings.forEach(([n, rr, ph], ring) => {
    for (let i = 0; i < n; i++) {
      const a = (ph + (i * 360) / n) * D2R
      const e = raptor(M)
      e.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr)
      e.rotation.y = -a
      e.userData.ring = ring
      g.add(e)
      engines.push(e)
    }
  })
  at('engC', 0, 0.6, 0)
  at('engOut', S.b.rings[2][1] + 0.6, 0.5, 0.3)
  at('engIn', S.b.rings[1][1], 1.0, 0.6)
  // grid fins: two pairs, hinge axis radial [E]
  const fins = []
  for (const az of B.fins.az) {
    const a = az * D2R
    const h = new T.Group()
    h.position.set(Math.cos(a) * (r + 0.55), B.fins.y, Math.sin(a) * (r + 0.55))
    h.rotation.y = -a
    const f = gridFin(M)
    h.add(f)
    h.userData.base = -a
    g.add(h)
    fins.push(f)
  }
  at('fin', Math.cos(40 * D2R) * (r + 3), B.fins.y + 0.3, Math.sin(40 * D2R) * (r + 3))
  // the two catch pins on ±x, the black stripe under each (Flight 5) [S]
  const pins = []
  for (const s of [1, -1]) {
    const p = new T.Group()
    p.position.set(s * r, B.pins.y, 0)
    p.add(mesh(new T.BoxGeometry(0.6, 1.4, 1.1).translate(s * 0.25, 0.1, 0), M.grey))
    p.add(mesh(new T.CylinderGeometry(0.31, 0.31, B.pins.len, 24).rotateZ(Math.PI / 2).translate(s * (0.4 + B.pins.len / 2), 0, 0), M.pin))
    p.add(mesh(new T.CylinderGeometry(0.4, 0.4, 0.12, 24).rotateZ(Math.PI / 2).translate(s * (0.4 + B.pins.len), 0, 0), M.pin))
    // the stripe: a band of the skin below the pin
    const st = skin(r + 0.012, B.pins.y - 6, B.pins.y - 0.8, 24, (s > 0 ? 90 : 270) * D2R - 0.09, 0.18)
    p.add(mesh(st.translate(-s * r, -B.pins.y, 0), M.black))
    g.add(p)
    pins.push(p)
  }
  at('pin', r + 0.9, B.pins.y, 0)
  at('pinL', -(r + 0.9), B.pins.y, 0)
  at('lox', 0, 24, r * 0.6)
  at('ch4', 0, 55, r * 0.6)
  at('commonDome', 2.0, L_common(), 0)
  at('skirt', r, 3.0, 0)
  at('top', 0, B.ch4.fwd, 0)
  // the vented hot-staging ring (its own group: jettisoned)
  const hsr = new T.Group()
  hsr.name = 'Hot-staging ring'
  {
    const [y0, y1] = B.hsr
    const parts = []
    const band = (ya, yb) => {
      const c = new T.CylinderGeometry(r, r, yb - ya, 96, 1, true).translate(0, (ya + yb) / 2, 0)
      parts.push(c.toNonIndexed())
    }
    band(y0, y0 + 0.3)
    band(y1 - 0.35, y1)
    // vents: 24 posts round the middle, each a little V
    const n = 24
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      const b = ((i + 0.5) / n) * TAU
      const p0 = new T.Vector3(Math.cos(a) * r, y0 + 0.3, Math.sin(a) * r)
      const p1 = new T.Vector3(Math.cos(b) * r, y1 - 0.35, Math.sin(b) * r)
      const p2 = new T.Vector3(Math.cos(a + TAU / n) * r, y0 + 0.3, Math.sin(a + TAU / n) * r)
      parts.push(rodGeo(p0, p1, 0.09).toNonIndexed(), rodGeo(p1, p2, 0.09).toNonIndexed())
    }
    parts.forEach((p) => p.deleteAttribute('uv'))
    hsr.add(mesh(mergeGeometries(parts), M.steel))
    // the dome shield on top of the booster's forward dome (takes the ship's plumes)
    hsr.add(mesh(lathe(domePts(r - 0.05, y0 + 0.15, y0 + 1.05)), M.steelSoot))
    const o = new T.Object3D()
    o.position.set(r, (y0 + y1) / 2, 0.8)
    hsr.add(o)
    anchors.hsr = o
  }
  return { g, shell, hsr, engines, fins, pins, tanks, anchors }
}
const L_common = () => S.b.lox.common

// ------------------------------------------------------------ the ship
function buildShip(M) {
  const P = S.s
  const r = S.r
  const g = new T.Group()
  g.name = 'Ship S30'
  const anchors = {}
  const at = (name, x, y, z, parent = g) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    parent.add(o)
    anchors[name] = o
    return o
  }
  const shell = new T.Group()
  g.add(shell)
  // the nose profile: barrel to y = 31.6, then an ogive to the tip at 50.3
  const noseR = (y) => {
    const u = Math.min(1, Math.max(0, (y - P.nose) / (P.H - P.nose)))
    return r * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.15))) * (1 - 0.08 * u * u)
  }
  const nosePts = []
  for (let i = 0; i <= 40; i++) {
    const y = P.nose + ((P.H - P.nose) * i) / 40
    nosePts.push([noseR(y), y])
  }
  // windward half (belly, +z) tiled, leeward bare: tile arc 210° centred on +z [E]
  const TILE = 105 * D2R
  const arcs = [[-TILE, 2 * TILE, 'tile'], [TILE, TAU - 2 * TILE, 'steel']]
  for (const [a0, a, kind] of arcs) {
    const mat = kind === 'tile' ? M.tile : M.steel
    const bar = skin(r, P.skirt[0], P.nose, 128, a0, a)
    if (kind === 'tile' && M.tile.map) {
      const uv = bar.attributes.uv
      const p = bar.attributes.position
      const { W, H } = M.tile.map.userData
      for (let i = 0; i < uv.count; i++) {
        const th = Math.atan2(p.getX(i), p.getZ(i))
        uv.setXY(i, (th * r) / W, p.getY(i) / H)
      }
    }
    shell.add(mesh(bar, mat))
    const nose = lathe(nosePts, 128, a0, a)
    if (kind === 'tile' && M.tile.map) {
      const uv = nose.attributes.uv
      const p = nose.attributes.position
      const { W, H } = M.tile.map.userData
      for (let i = 0; i < uv.count; i++) {
        const th = Math.atan2(p.getX(i), p.getZ(i))
        uv.setXY(i, (th * r) / W, p.getY(i) / H)
      }
    } else {
      const uv = nose.attributes.uv
      const p = nose.attributes.position
      for (let i = 0; i < uv.count; i++) {
        const th = Math.atan2(p.getX(i), p.getZ(i))
        uv.setXY(i, (th * r) / 4, p.getY(i) / 1.83)
      }
    }
    shell.add(mesh(nose, mat))
  }
  // aft skirt bottom ring
  shell.add(mesh(new T.RingGeometry(3.9, r, 96).rotateX(Math.PI / 2).translate(0, P.skirt[0] + 0.02, 0), M.steelSoot))
  // tanks
  const tanks = {}
  {
    const L = P.lox
    tanks.loxAft = mesh(lathe(domePts(r - 0.02, L.rim0, L.aft)), M.dome)
    tanks.common = mesh(lathe(domePts(r - 0.02, L.rim1, L.common)), M.dome)
    tanks.fwd = mesh(lathe(domePts(r - 0.02, P.ch4.rim1, P.ch4.fwd)), M.dome)
    for (const k of ['loxAft', 'common', 'fwd']) shell.add(tanks[k])
    shell.add(mesh(skin(r - 0.03, L.rim0, P.ch4.rim1, 96), M.steelIn))
    shell.add(mesh(new T.CylinderGeometry(0.3, 0.3, L.common - 4.6, 20).translate(0, (L.common + 4.6) / 2, 0), M.dome))
    // header tanks in the nose: LOX at the tip, CH4 below [S]; their feed lines down the leeward wall [M]
    const hdr = (y, rr) => mesh(lathe([...domePts(rr, y - 0.4, y - 0.4 - rr * 0.7), ...domePts(rr, y + 0.4, y + 0.4 + rr * 0.7).reverse()], 32), M.dome)
    shell.add(hdr(P.header.lox, 1.05))
    shell.add(hdr(P.header.ch4, 1.25))
    for (const [x, y0] of [[-1.0, P.header.lox], [1.1, P.header.ch4]])
      shell.add(mesh(rodGeo(new T.Vector3(x * 1.2, y0 - 1, -1.6), new T.Vector3(x * 1.6, P.ch4.fwd, -3.6), 0.09), M.pipe))
    at('hdrLox', 0, P.header.lox, 0.8)
    at('hdrCh4', 0, P.header.ch4, 1.0)
  }
  // the payload door slot (sealed on S30) on the leeward side [S]
  shell.add(mesh(skin(r + 0.015, 28.0, 28.85, 48, Math.PI - 0.95, 1.9), M.dark))
  at('door', 0, 28.4, -(r + 0.1))
  // engines: 3 sea-level in the centre, 3 RVac outside them, interleaved [S]
  const engines = []
  for (let i = 0; i < 3; i++) {
    const a = (90 + i * 120) * D2R
    const e = raptor(M, false)
    e.position.set(Math.cos(a) * P.sl.r, P.sl.exit, Math.sin(a) * P.sl.r)
    e.rotation.y = -a
    e.userData.vac = false
    g.add(e)
    engines.push(e)
    const b = (30 + i * 120) * D2R
    const v = raptor(M, true)
    v.position.set(Math.cos(b) * P.rvac.r, 0, Math.sin(b) * P.rvac.r)
    v.rotation.y = -b
    v.userData.vac = true
    g.add(v)
    engines.push(v)
  }
  shell.add(mesh(new T.CircleGeometry(r - 0.05, 64).rotateX(Math.PI / 2).translate(0, S.rvac.L + 0.05, 0), M.dark))
  at('rvac', Math.cos(30 * D2R) * P.rvac.r + 0.4, 1.2, Math.sin(30 * D2R) * P.rvac.r)
  at('slEng', 0.3, P.sl.exit + 0.8, 0.6)
  // flaps: hinge along the body on ±x, the windward face tiled
  const flaps = []
  const flap = (y0, y1, out, nose) => {
    const sh = new T.Shape()
    if (nose) {
      sh.moveTo(0, 0)
      sh.lineTo(out * 0.55, 0.4)
      sh.lineTo(out, (y1 - y0) * 0.58)
      sh.lineTo(out * 0.82, (y1 - y0) * 0.8)
      sh.lineTo(0, y1 - y0)
    } else {
      sh.moveTo(0, 0)
      sh.lineTo(out, 0.6)
      sh.lineTo(out, (y1 - y0) * 0.78)
      sh.lineTo(out * 0.55, y1 - y0)
      sh.lineTo(0, y1 - y0)
    }
    sh.closePath()
    const th = nose ? 0.5 : 0.7
    const geo = new T.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 })
    geo.translate(0, 0, -th / 2)
    const front = new T.Mesh(geo, M.steel)
    front.castShadow = true
    front.receiveShadow = true
    return front
  }
  for (const s of [1, -1])
    for (const [cfg, nose] of [[P.aftFlap, false], [P.fwdFlap, true]]) {
      const h = new T.Group()
      const yy = cfg.y[0]
      const rBody = nose ? noseR((cfg.y[0] + cfg.y[1]) / 2) : r
      h.position.set(s * (rBody - 0.1), yy, 0)
      const f = flap(cfg.y[0], cfg.y[1], cfg.out, nose)
      if (s < 0) f.scale.x = -1
      // windward (+z) side black: a thin tiled plate on the +z face
      const plate = new T.Mesh(new T.PlaneGeometry(cfg.out * 0.98, (cfg.y[1] - cfg.y[0]) * 0.97).translate(cfg.out * 0.49, (cfg.y[1] - cfg.y[0]) / 2, (nose ? 0.25 : 0.35) + 0.085), M.tileFlat)
      if (s < 0) plate.scale.x = -1
      h.add(f, plate)
      h.userData = { side: s, nose }
      g.add(h)
      flaps.push(h)
    }
  at('aftFlap', r + 2.5, 6, 0.5)
  at('fwdFlap', 4.6, 40, 0.3)
  at('tiles', 0, 20, r + 0.1)
  at('loxS', 0, 11, r * 0.6)
  at('ch4S', 0, 21.5, r * 0.6)
  at('nose', 0, P.H - 1, 0)
  return { g, shell, engines, flaps, tanks, anchors, noseR }
}

export function buildStarship(opts = {}) {
  const M = opts.mat ?? MATS()
  const root = new T.Group()
  root.name = 'Starship IFT-5'
  const b = buildBooster(M)
  const s = buildShip(M)
  root.add(b.g)
  b.g.add(b.hsr)
  root.add(s.g)
  s.g.position.y = S.b.hsr[1]
  const anchors = {}
  for (const [k, o] of Object.entries(b.anchors)) anchors[k] = o
  for (const [k, o] of Object.entries(s.anchors)) anchors[k] = o
  return { root, booster: b.g, hsr: b.hsr, ship: s.g, b, s, mats: M, anchors, S }
}
