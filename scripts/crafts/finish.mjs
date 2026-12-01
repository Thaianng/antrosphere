// A finishing pass shared by the craft builders (browser-safe: three.js only).
//  1. Softened edges: every BoxGeometry becomes a RoundedBoxGeometry (radius ≈ 12 % of its smallest side, at most
//     2.5 cm), so edges catch a highlight instead of reading as CG boxes.
//  2. Surface relief by material kind, guessed from the material's name: crinkled foil (MLI, blankets, Kapton),
//     woven cloth (Astroquartz, beta cloth), orange-peel paint, brushed metal. Each kind gets a procedural normal map and
//     a roughness map. They live on a second UV set (uv1) scaled to the mesh's real size (TILE metres per repeat), so a
//     2 m panel and a 10 cm box show the same grain, and the colour maps on uv0 are left as they were.
// finish(root, opts) mutates root in place; it is idempotent (marks what it touched) and a no-op without a DOM.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const hasDOM = () => typeof document !== 'undefined'

// ------------------------------------------------------------ height fields -> normal maps
const hash = (x, y, s) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453
  return h - Math.floor(h)
}
/** periodic value noise on an n x n lattice */
function vnoise(u, v, n, s) {
  const x = u * n, y = v * n
  const xi = Math.floor(x), yi = Math.floor(y)
  const fx = x - xi, fy = y - yi
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  const w = (a) => ((a % n) + n) % n
  const a = hash(w(xi), w(yi), s), b = hash(w(xi + 1), w(yi), s), c = hash(w(xi), w(yi + 1), s), d = hash(w(xi + 1), w(yi + 1), s)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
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
  // brushed metal: long streaks along u
  brushed: (u, v) => {
    let h = 0
    for (let k = 0; k < 3; k++) h += vnoise(u * 0.04 + k * 0.3, v, 256 >> k, 11 + k) * (0.5 / (k + 1))
    return h
  },
}
const ROUGH = {
  foil: (u, v) => 0.75 + 0.5 * vnoise(u, v, 12, 21),
  cloth: (u, v) => 0.9 + 0.2 * vnoise(u, v, 6, 22),
  paint: (u, v) => 0.85 + 0.3 * vnoise(u, v, 5, 23),
  brushed: (u, v) => 0.8 + 0.4 * vnoise(u * 0.05, v, 64, 24),
}
const cache = new Map()
function maps(kind) {
  if (cache.has(kind)) return cache.get(kind)
  const N = kind === 'cloth' ? 512 : 256
  const H = new Float32Array(N * N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = HEIGHT[kind](x / N, y / N)
  const mk = (fill) => {
    const c = document.createElement('canvas')
    c.width = c.height = N
    const g = c.getContext('2d')
    const img = g.createImageData(N, N)
    fill(img.data)
    g.putImageData(img, 0, 0)
    const t = new T.CanvasTexture(c)
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 8
    t.channel = 1
    return t
  }
  const k = { foil: 5, cloth: 3, paint: 1.2, brushed: 2 }[kind]
  const normal = mk((d) => {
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
  })
  const rough = mk((d) => {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const r = Math.min(1, Math.max(0, ROUGH[kind](x / N, y / N) * 0.85)) * 255
        const o = (y * N + x) * 4
        d[o] = d[o + 1] = d[o + 2] = r
        d[o + 3] = 255
      }
  })
  const out = { normal, rough }
  cache.set(kind, out)
  return out
}
// metres per texture repeat
const TILE = { foil: 0.6, cloth: 0.25, paint: 0.8, brushed: 0.5 }
const STRENGTH = { foil: 0.55, cloth: 0.35, paint: 0.12, brushed: 0.18 }

/** which kind of surface a material is, from its name (null = leave it alone) */
export function kindOf(m) {
  const n = m.name || ''
  if (!m.isMeshStandardMaterial || m.transparent || m.transmission > 0) return null
  if (/cell|mirror|solar array front|optic|lens|glass|quartz window|window|chart|light|emiss|canopy|chute|flame|plasma|soil|rock|ground|plain|slab/i.test(n)) return null
  if (/ablat/i.test(n)) return 'paint'
  if (/astroquartz|beta cloth|cloth|blanket \(|parachute container|fiberglass|fibreglass/i.test(n)) return 'cloth'
  if (/mli|foil|kapton|blanket|insulation|wrap|gold|silver|thermal cover|mylar/i.test(n)) return 'foil'
  if (/alumin|titan|steel|metal|strut|truss|hull|nozzle|ring|frame|boom|tube|pipe|bolt|drill|fitting|bell|engine|tank|plate|skin|crown|teeth/i.test(n)) return 'brushed'
  if (/paint|white|bus|panel|shell|deck|box|housing|dish|antenna|horn|case|body|cover|door|shield|module|wall|cylinder/i.test(n)) return 'paint'
  return m.metalness > 0.5 ? 'brushed' : 'paint'
}

/** a second UV set scaled to the mesh's size: uv1 = uv0 * (size / tile) */
function scaledUv1(geo, tile) {
  if (!geo.attributes.uv) return false
  geo.computeBoundingBox()
  const s = new T.Vector3()
  geo.boundingBox.getSize(s)
  const L = Math.max(0.02, (s.x + s.y + s.z) / 3 * 1.6)
  const k = L / tile
  const uv = geo.attributes.uv
  const a = new Float32Array(uv.count * 2)
  for (let i = 0; i < uv.count; i++) { a[i * 2] = uv.getX(i) * k; a[i * 2 + 1] = uv.getY(i) * k }
  geo.setAttribute('uv1', new T.BufferAttribute(a, 2))
  return true
}

export function finish(root, opts = {}) {
  if (!hasDOM()) return root
  const round = opts.round ?? true
  const done = new Map() // material -> clone with relief
  root.traverse((o) => {
    if (!o.isMesh || o.userData.finished) return
    o.userData.finished = true
    // 1. soften boxes
    const g = o.geometry
    if (round && g.type === 'BoxGeometry') {
      const p = g.parameters
      const mn = Math.min(p.width, p.height, p.depth)
      const r = Math.min(0.025, mn * 0.12)
      if (r > 0.002) {
        const ng = new RoundedBoxGeometry(p.width, p.height, p.depth, 3, r)
        o.geometry = ng
      }
    }
    // 2. relief
    const m = o.material
    if (Array.isArray(m) || !m || (m.normalMap && !done.has(m))) return
    let kind = opts.kind?.(m) ?? kindOf(m)
    if (!kind && (m.map?.channel === 1 || m.roughnessMap?.channel === 1)) kind = 'cloth'
    if (!kind) return
    if (!scaledUv1(o.geometry, TILE[kind] * (opts.tileK ?? 1))) return
    if (!done.has(m)) {
      // colour maps drawn at a physical scale ride on the same uv1 set
      for (const key of ['map', 'roughnessMap']) {
        const cm = m[key]
        if (cm && cm.channel === 1 && cm.userData.tileM) cm.repeat.set(TILE[kind] * (opts.tileK ?? 1) / cm.userData.tileM, TILE[kind] * (opts.tileK ?? 1) / cm.userData.tileM)
      }
      const t = maps(kind)
      m.normalMap = t.normal
      const s = STRENGTH[kind] * (opts.strength ?? 1)
      m.normalScale = new T.Vector2(s, s)
      // a roughness map the builder drew (blanket gloss, scuffs) wins over the generic one
      if (!m.roughnessMap) m.roughnessMap = t.rough
      m.needsUpdate = true
      done.set(m, true)
    }
  })
  return root
}

// ------------------------------------------------------------ colour maps for blankets and foil (physical scale)
const rngOf = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const shade = (hex, k) => {
  const c = new T.Color(hex)
  c.multiplyScalar(k)
  return `rgb(${Math.min(255, c.r * 255) | 0},${Math.min(255, c.g * 255) | 0},${Math.min(255, c.b * 255) | 0})`
}
/**
 * A thermal blanket as flown: irregular panels (recursive splits of the tile, so the tile still repeats seamlessly),
 * each a slightly different tone, stitched seams, a few tape strips across seams, soft pucker shading toward the
 * stitching. tileM = metres per repeat (used by finish() when the map is on uv1).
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
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  t.channel = 1
  t.userData.tileM = tileM
  return t
}
/** aluminised/gold Kapton: crumpled foil, bright and dark facets in long creases. tileM metres per repeat */
export function foilTex({ base = '#c99b3d', seed = 5, tileM = 1.8, size = 1024 } = {}) {
  if (!hasDOM()) return null
  const r = rngOf(seed * 104729 + 7)
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  g.fillStyle = base
  g.fillRect(0, 0, size, size)
  // facets: many overlapping long polygons in lighter/darker tones
  for (let i = 0; i < 520; i++) {
    const x = r() * size, y = r() * size
    const a = r() * Math.PI, L = 20 + r() * 140, W = 4 + r() * 22
    const k = 0.82 + 0.36 * r()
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
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  t.channel = 1
  t.userData.tileM = tileM
  return t
}
