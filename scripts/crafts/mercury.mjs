// Project Mercury spacecraft (McDonnell Model 133), outside and in, shared by Antrosphere and the teardown pages
// (browser-safe: three.js only). Metres; +y up the axis toward the escape tower, y = 0 at the retropack's aft face
// (station Z 77.50 in, SEDR 104 fig. 1-3): y = (Z - 77.50) * 0.0254. Numbers: teardown/mercury-shared/FACTS.md section 1.
//  - heat shield (beryllium heat sink on Freedom 7, tan glass-resin ablator on Friendship 7) with the retropack strapped
//    to its centre (3 retro motors, 3 posigrades, 3 straps);
//  - the conical afterbody under black corrugated Rene 41 shingles (half-angle ~20 deg), the recovery cylinder under thick
//    beryllium shingles (a little wider than the cone top), the antenna canister; "UNITED STATES" and the flight's name;
//  - Freedom 7: two small round portholes; Friendship 7: one trapezoidal window over the head; the periscope on the lower
//    side, the hatch on the astronaut's right, the RCS nozzle clusters in the cylinder;
//  - the escape tower: clamp ring, three-legged truss, the escape motor with three canted nozzles, the jettison motor,
//    the ballast nose and the spike;
//  - inside: the astronaut in the silver Navy Mark IV suit on the contour couch, back to the heat shield, the panel.
// Frame: the astronaut faces +y, his head toward +x (the window side), his right hand toward -z (the hatch).
// buildMercury({flight: 'MR3' | 'MA6'}) returns named groups and the moving parts; nothing moves by itself.
import * as T from 'three'
import { finish, metresTex, fibreTex, markPivot, markCutaway, pivot } from './finish.mjs'

const IN = 0.0254
export const st = (z) => (z - 77.5) * IN
export const MC = {
  rMax: 74.5 / 2 * IN, // 0.946 heat shield / max diameter ring
  yShield: st(94.01), yMax: st(104.5), yConeTop: st(161.71), yCyl: st(184.57), yRing: st(185.45), yCan: st(209.07),
  yTruss: st(303.43), yMotor: st(354.05), yJett: st(358.05), yTip: st(389.05),
  rConeTop: 0.42, rCyl: 0.435, rCan0: 0.326, rCan1: 0.274,
  rRetro: 0.435, hRetro: 0.36,
  yAdapterTop: st(103.44),
  half: 20, // cone half-angle [D]
  massLaunch: { MR3: 1833, MA6: 1935 }, massSplash: { MR3: 1051, MA6: 1131 },
}
const D2R = Math.PI / 180
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)
/** radius of the outer mould line at height y (shield ring to canister top) */
export const mercuryR = (y) => {
  if (y < MC.yMax) return MC.rMax * Math.sqrt(Math.max(0, (y - MC.yShield) / (MC.yMax - MC.yShield)))
  if (y < MC.yConeTop) return MC.rMax + (MC.rConeTop - MC.rMax) * (y - MC.yMax) / (MC.yConeTop - MC.yMax)
  if (y < MC.yCyl) return MC.rCyl
  if (y < MC.yCan) return MC.rCan0 + (MC.rCan1 - MC.rCan0) * (y - MC.yRing) / (MC.yCan - MC.yRing)
  return 0
}

function canvasTex(w, h, draw, srgb = true) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
const seeded = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

// ------------------------------------------------------------ texture tools shared by the Mercury / Atlas / Redstone /
// Gemini builders: colour and height drawn together at a physical scale, the builder's own normal map, decals.
const hasDOM = () => typeof document !== 'undefined'
/** a colour canvas and a height canvas (grey 128 = flat) of one tile; draw(g, h, W, H) paints both */
export function tilePair(W, H, draw) {
  if (!hasDOM()) return null
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c }
  const c = mk(), hc = mk()
  const g = c.getContext('2d'), h = hc.getContext('2d')
  h.fillStyle = 'rgb(128,128,128)'; h.fillRect(0, 0, W, H)
  draw(g, h, W, H)
  return { c, hc }
}
/**
 * Height canvas -> tangent-space normal map (a metres texture for uv1). tw x th: the tile in metres; depth: metres of
 * relief for grey 128 -> 255. Wraps at the edges (the tile repeats).
 */
export function normalFromHeight(hc, tw, th, depth) {
  if (!hc) return null
  const W = hc.width, H = hc.height
  const d = hc.getContext('2d').getImageData(0, 0, W, H).data
  const hgt = new Float32Array(W * H)
  for (let i = 0; i < W * H; i++) hgt[i] = (d[i * 4] - 128) / 127 * depth
  const out = document.createElement('canvas'); out.width = W; out.height = H
  const og = out.getContext('2d'), img = og.createImageData(W, H), o = img.data
  const su = tw / W, sv = th / H
  for (let y = 0; y < H; y++) {
    const yu = (y - 1 + H) % H, yd = (y + 1) % H
    for (let x = 0; x < W; x++) {
      const xl = (x - 1 + W) % W, xr = (x + 1) % W
      const dx = (hgt[y * W + xr] - hgt[y * W + xl]) / (2 * su)
      const dy = (hgt[yu * W + x] - hgt[yd * W + x]) / (2 * sv) // canvas row up = +v
      const l = Math.hypot(dx, dy, 1)
      const i = (y * W + x) * 4
      o[i] = (-dx / l * 0.5 + 0.5) * 255; o[i + 1] = (-dy / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255
    }
  }
  og.putImageData(img, 0, 0)
  const t = new T.CanvasTexture(out)
  t.colorSpace = T.NoColorSpace
  return metresTex(t, [tw, th])
}
/** colour + height canvases -> {map (metres texture), normal}: the colour map tiles at tw x th metres on uv1 */
export function tileTextures(pair, tw, th, depth) {
  if (!pair) return { map: null, normal: null }
  const map = metresTex(new T.CanvasTexture(pair.c), [tw, th])
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 16
  return { map, normal: normalFromHeight(pair.hc, tw, th, depth) }
}
/**
 * After finish(): replace the generic relief finish() gave a material with the builder's own normal map (drawn with its
 * colour map, same tile). finish() caches per material, so later finish() passes keep it.
 */
export function ownRelief(mat, normal, scale = 1) {
  if (!mat || !normal) return
  normal.channel = 1
  normal.wrapS = normal.wrapT = T.RepeatWrapping
  if (mat.map) normal.repeat.copy(mat.map.repeat)
  mat.normalMap = normal
  mat.normalScale = new T.Vector2(scale, scale)
  mat.needsUpdate = true
}
/**
 * A decal on a surface of revolution: a patch of lathe `off` metres outside the radius rOf(y), from y0 to y1, centred on
 * lathe angle phi (radians; x = r sin phi, z = r cos phi) and phiLen wide, carrying the canvas drawn by draw(g, W, H)
 * (transparent background; drawn as seen from outside, up = +y). Alpha-tested paint, no relief of its own.
 */
export function latheDecal(name, rOf, y0, y1, phi, phiLen, off, W, H, draw, { roughness = 0.55, metalness = 0.05, steps = 16 } = {}) {
  const pts = []
  for (let i = 0; i <= steps; i++) { const y = y0 + (y1 - y0) * i / steps; pts.push(new T.Vector2(rOf(y) + off, y)) }
  const geo = new T.LatheGeometry(pts, Math.max(8, Math.ceil(phiLen / (Math.PI * 2) * 160)), phi - phiLen / 2, phiLen)
  let map = null
  if (hasDOM()) {
    const c = document.createElement('canvas'); c.width = W; c.height = H
    draw(c.getContext('2d'), W, H)
    map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 16
  }
  const mat = new T.MeshStandardMaterial({ name, map, color: 0xffffff, roughness, metalness, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  mat.userData.kind = null // paint on paint: no relief of its own
  const m = new T.Mesh(geo, mat)
  m.name = name
  m.userData.decal = true
  return m
}
/** materials that carry the builder's own normal map (registered when the material is made, applied after finish()) */
export const OWN_RELIEF = new WeakMap()
/** after finish(root): give every registered material its own normal map */
export function applyOwnRelief(root) {
  root.traverse((o) => {
    if (!o.isMesh) return
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && OWN_RELIEF.get(m) && m.normalMap !== OWN_RELIEF.get(m)) ownRelief(m, OWN_RELIEF.get(m))
  })
  return root
}
/** lettering helper: text centred at (x, y), optionally rotated (rad), squeezed to maxW pixels */
export function drawText(g, text, x, y, px, { font = 'bold', family = 'Arial', color = '#f1f1ec', rot = 0, maxW = Infinity, spacing = 0 } = {}) {
  g.save(); g.translate(x, y); g.rotate(rot)
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `${font} ${px}px ${family}`
  if ('letterSpacing' in g) g.letterSpacing = `${spacing}px`
  const w = g.measureText(text).width
  if (w > maxW) g.scale(maxW / w, 1)
  g.fillText(text, 0, 0)
  g.restore()
}
/** the US flag (13 stripes, blue canton with a field of stars), w x h pixels, top-left at x, y */
export function drawFlag(g, x, y, w, h) {
  for (let s = 0; s < 13; s++) { g.fillStyle = s % 2 ? '#f1f1ec' : '#b0242c'; g.fillRect(x, y + s * h / 13, w, h / 13 + 0.5) }
  const cw = w * 0.4, ch = h * 7 / 13
  g.fillStyle = '#2a3b78'; g.fillRect(x, y, cw, ch)
  g.fillStyle = '#f1f1ec'
  const r = Math.max(0.6, h * 0.018)
  for (let j = 0; j < 9; j++) for (let i = 0; i < (j % 2 ? 5 : 6); i++) { g.beginPath(); g.arc(x + cw * ((i + (j % 2 ? 1 : 0.5)) / 6), y + ch * ((j + 0.5) / 9), r, 0, 7); g.fill() }
}
/** a domed screw head into both canvases (wraps across the tile's u edges) */
function screwHead(g, h, W, x, y, rad, hi = 215, col = '#4a4c4f') {
  for (const dx of [0, -W, W]) {
    const xx = x + dx
    if (xx < -rad - 2 || xx > W + rad + 2) continue
    const gh = h.createRadialGradient(xx, y, 0, xx, y, rad)
    gh.addColorStop(0, `rgb(${hi},${hi},${hi})`); gh.addColorStop(1, 'rgb(128,128,128)')
    h.fillStyle = gh; h.beginPath(); h.arc(xx, y, rad, 0, 7); h.fill()
    const gc = g.createRadialGradient(xx - rad * 0.3, y - rad * 0.3, 0, xx, y, rad)
    gc.addColorStop(0, '#6d7074'); gc.addColorStop(0.6, col); gc.addColorStop(1, '#151618')
    g.fillStyle = gc; g.beginPath(); g.arc(xx, y, rad, 0, 7); g.fill()
  }
}

// The cone (Rene 41): 12 shingles round, three rows up the slant above a riveted base band; each shingle carries two
// columns of short beads running round the cone, screws along every seam and down the middle (Friendship 7 at NASM).
// One tile = one shingle column over the whole slant (uv1 makes it a whole number of tiles round).
export const CONE_SHINGLES = 12
const coneSlant = () => Math.hypot(MC.rMax - MC.rConeTop, MC.yConeTop - MC.yMax)
function shingleTiles() {
  const S = coneSlant()
  const Uu = Math.PI * (MC.rMax + MC.rConeTop) / CONE_SHINGLES // mean shingle width
  const W = 1024, H = 4096
  const pair = tilePair(W, H, (g, h) => {
    const r = seeded(17)
    const X = (u) => u * W, Yv = (s) => H - s / S * H // s: metres up the slant
    const pv = H / S
    g.fillStyle = '#2a2c2f'; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 260; i++) {
      const x = r() * W, y = r() * H, rr = 20 + r() * 120
      const gr = g.createRadialGradient(x, y, 0, x, y, rr)
      const c = r() < 0.6 ? '60,62,66' : '30,28,26'
      gr.addColorStop(0, `rgba(${c},${0.05 + r() * 0.07})`); gr.addColorStop(1, `rgba(${c},0)`)
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr)
    }
    const rows = [0.09, 0.57, 1.05, S - 0.015]
    const bead = (u0, u1, s) => {
      const y = Yv(s), t = 0.016 * pv
      const gh = h.createLinearGradient(0, y - t / 2, 0, y + t / 2)
      gh.addColorStop(0, 'rgb(128,128,128)'); gh.addColorStop(0.5, 'rgb(250,250,250)'); gh.addColorStop(1, 'rgb(128,128,128)')
      h.strokeStyle = gh; h.lineWidth = t; h.lineCap = 'round'
      h.beginPath(); h.moveTo(X(u0) + t / 2, y); h.lineTo(X(u1) - t / 2, y); h.stroke()
      const gc = g.createLinearGradient(0, y - t / 2, 0, y + t / 2)
      gc.addColorStop(0, 'rgba(0,0,0,0.25)'); gc.addColorStop(0.35, 'rgba(120,124,130,0.22)'); gc.addColorStop(1, 'rgba(0,0,0,0.3)')
      g.strokeStyle = gc; g.lineWidth = t; g.lineCap = 'round'
      g.beginPath(); g.moveTo(X(u0) + t / 2, y); g.lineTo(X(u1) - t / 2, y); g.stroke()
    }
    for (let k = 0; k < rows.length - 1; k++) {
      const a = rows[k] + 0.045, b = rows[k + 1] - 0.04
      for (let s = a; s <= b; s += 0.034) { bead(0.09, 0.47, s); bead(0.53, 0.91, s) }
    }
    const hSeam = (s) => {
      const y = Yv(s)
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, y - 2, W, 4)
      g.fillStyle = 'rgba(150,155,160,0.18)'; g.fillRect(0, y + 2, W, 2)
      h.fillStyle = 'rgb(70,70,70)'; h.fillRect(0, y - 2, W, 4)
      h.fillStyle = 'rgb(150,150,150)'; h.fillRect(0, y + 2, W, 6)
    }
    for (const s of rows) hSeam(s)
    for (const x of [0, W]) {
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x - 2, 0, 4, Yv(rows[0]))
      h.fillStyle = 'rgb(70,70,70)'; h.fillRect(x - 2, 0, 4, Yv(rows[0]))
      h.fillStyle = 'rgb(148,148,148)'; h.fillRect(x + 2, 0, 5, Yv(rows[0])); h.fillRect(x - 7, 0, 5, Yv(rows[0]))
    }
    const screw = (x, y, rad, hi, col) => screwHead(g, h, W, x, y, rad, hi, col)
    const sr = 0.0055 * pv
    for (let k = 0; k < rows.length - 1; k++) {
      for (let s = rows[k] + 0.03; s < rows[k + 1] - 0.015; s += 0.075) { screw(0, Yv(s), sr); screw(W / 2, Yv(s + 0.037), sr * 0.9) }
      for (let i = 0; i < 6; i++) screw(X((i + 0.5) / 6), Yv(rows[k] + 0.018), sr)
    }
    for (let i = 0; i < 6; i++) screw(X((i + 0.5) / 6), Yv(rows[3] - 0.012), sr * 0.8)
    for (const s of [0.025, 0.06]) for (let i = 0; i < 14; i++) screw(X((i + (s > 0.04 ? 0.5 : 0)) / 14), Yv(s), 0.0032 * pv, 190, '#55575a')
    // the band below the first row, a little browned by the shield's edge
    const gb = g.createLinearGradient(0, Yv(0), 0, Yv(rows[0]))
    gb.addColorStop(0, 'rgba(90,60,35,0.35)'); gb.addColorStop(1, 'rgba(90,60,35,0)')
    g.fillStyle = gb; g.fillRect(0, Yv(rows[0]), W, Yv(0) - Yv(rows[0]))
    h.globalAlpha = 0.05
    for (let i = 0; i < 9000; i++) { h.fillStyle = r() < 0.5 ? '#fff' : '#000'; h.fillRect(r() * W, r() * H, 2 + r() * 6, 1 + r() * 2) }
    h.globalAlpha = 1
  })
  return tileTextures(pair, Uu, S, 0.0025)
}
// the recovery cylinder (beryllium): 16 panels round, a joint strap of short dark plates and screws on every seam
function berylTiles() {
  const Uu = 2 * Math.PI * MC.rCyl / 16, Uv = 0.61
  const W = 512, H = 1792
  const pair = tilePair(W, H, (g, h) => {
    const r = seeded(5)
    const pv = H / Uv
    g.fillStyle = '#3c3d40'; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 120; i++) {
      const x = r() * W, y = r() * H, rw = 10 + r() * 60, rh = 30 + r() * 220
      g.fillStyle = `rgba(${r() < 0.5 ? '95,97,100' : '25,25,27'},${0.05 + r() * 0.08})`; g.fillRect(x, y, rw, rh)
    }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '120,122,126' : '20,20,22'},0.05)`; g.fillRect(r() * W, 0, 1 + r() * 2, H) }
    const sw = 0.034 / Uu * W
    for (let y0 = 8; y0 < H - 8; y0 += 0.08 * pv) {
      const ph = 0.07 * pv
      for (const x of [0, W]) {
        g.fillStyle = '#1d1e20'; g.fillRect(x - sw / 2, y0, sw, ph)
        g.fillStyle = 'rgba(140,144,150,0.2)'; g.fillRect(x - sw / 2, y0, sw, 2)
        h.fillStyle = 'rgb(175,175,175)'; h.fillRect(x - sw / 2, y0, sw, ph)
      }
      for (const yy of [y0 + ph * 0.25, y0 + ph * 0.75]) screwHead(g, h, W, 0, yy, 0.004 * pv, 225, '#5b5e62')
    }
    for (const yy of [0.03 * pv, H - 0.03 * pv]) for (let i = 0; i < 4; i++) screwHead(g, h, W, (i + 0.5) / 4 * W, yy, 0.0035 * pv, 210, '#5b5e62')
  })
  return tileTextures(pair, Uu, Uv, 0.0015)
}

export const MERCURY_MAT = (flight = 'MA6') => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  // the cone and the cylinder: shingle tiles at their real size on uv1, with their own relief (beads, seams, screws);
  // the lettering, the flag and the flight's name are decals (see buildMercury), crisp at any distance
  const sh = shingleTiles(), be = berylTiles()
  const ablator = fibreTex({ base: '#9a7a52', seed: 11, tileM: 0.5, fibres: 0.6 })
  const shingle = std('Mercury cone shingles (Rene 41, blackened, corrugated)', sh.map ? 0xffffff : 0x2a2c2f, 0.62, 0.45, { map: sh.map })
  const hatch = std('Hatch cover (Rene 41 shingles, dark)', sh.map ? 0xffffff : 0x2b2d30, 0.6, 0.45, { map: sh.map, side: T.DoubleSide })
  const beryl = std('Mercury cylinder shingles (beryllium, blackened)', be.map ? 0xffffff : 0x3c3d40, 0.55, 0.5, { map: be.map })
  OWN_RELIEF.set(shingle, sh.normal); OWN_RELIEF.set(hatch, sh.normal); OWN_RELIEF.set(beryl, be.normal)
  return {
    shingle, hatch, beryl,
    canister: std('Mercury antenna canister (Rene 41, black)', 0x2a2c2e, 0.6, 0.45),
    shieldMR3: std('Mercury heat sink (beryllium)', 0x8f9396, 0.38, 0.85),
    shieldMA6: std('Mercury ablative heat shield (glass-resin)', ablator ? 0xffffff : 0x9a7a52, 0.8, 0.05, { map: ablator }),
    retro: std('Mercury retropack (aluminium)', 0xb9bdc0, 0.35, 0.8),
    strap: std('Mercury retropack strap', 0x9ea2a5, 0.3, 0.9),
    nozzle: std('Mercury solid-motor nozzle', 0x2c2a28, 0.5, 0.7),
    tower: std('Mercury escape tower truss (red-orange [?])', 0xb4452c, 0.55, 0.3),
    motor: std('Mercury escape motor case', 0xc7cacc, 0.38, 0.75),
    glass: std('Mercury window', 0x0d1218, 0.06, 0.3),
    frame: std('Mercury window frame (titanium)', 0x6f7376, 0.4, 0.8),
    cabin: std('Mercury cabin wall (titanium, inside)', 0xb7b9b4, 0.6, 0.4, { side: T.BackSide }),
    insul: std('Mercury cut wall (insulation, Min-K)', 0xd8cfb4, 0.95, 0.0, { side: T.BackSide }),
    couch: std('Mercury contour couch', 0xd9d6cc, 0.75, 0.05),
    suit: std('Navy Mark IV suit (aluminised)', 0xd3d6d8, 0.32, 0.75),
    helmet: std('Mercury helmet', 0xe9e8e2, 0.35, 0.2),
    visor: std('Mercury visor', 0x151c24, 0.08, 0.5),
    boot: std('Mercury boots (silver)', 0xb5b8ba, 0.35, 0.7),
    glove: std('Mercury gloves', 0x6d6a62, 0.6, 0.2),
    panel: std('Mercury instrument panel (grey)', 0x4c5456, 0.55, 0.3),
    dial: std('Mercury panel dials', 0x111417, 0.3, 0.2),
    box: std('Mercury equipment', 0x6e7468, 0.6, 0.3),
    tank: std('Mercury H2O2 tank', 0xa8acae, 0.35, 0.8),
    bag: std('Mercury landing bag (rubberised cloth)', 0x8e8a7c, 0.9, 0.0, { side: T.DoubleSide }),
    dark: std('Mercury dark fitting', 0x161718, 0.5, 0.4),
  }
}

/** opts: {flight: 'MR3' | 'MA6', mat}; returns {root, groups, tower, retro, shield, bag, canister, hatch, anchors, mats} */
export function buildMercury(opts = {}) {
  const flight = opts.flight ?? 'MA6'
  const M = opts.mat ?? MERCURY_MAT(flight)
  const root = new T.Group(); root.name = flight === 'MR3' ? 'Mercury spacecraft No. 7 Freedom 7' : 'Mercury spacecraft No. 13 Friendship 7'
  root.userData = { units: 'metres', origin: 'retropack aft face on the axis (Z 77.50)', up: '+y', heightMetres: MC.yTip, illustration: 'stations from SEDR 104 [S]; shingle count, couch and figure, tower colour, lettering placement are [E]/[?]' }
  const G = {}
  const grp = (k, name, parent = root) => { const g = new T.Group(); g.name = name; parent.add(g); G[k] = g; return g }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 8) => {
    const A = a.isVector3 ? a : new T.Vector3(...a), B = b.isVector3 ? b : new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o }
  // lathe angle phi: x = r sin(phi), z = r cos(phi); the window side +x is phi = 90 deg. Rotate the cone texture so
  // its u = 0.055 column sits beside the window: the shell is rotated about y below.
  const onCone = (y, az, out = 0) => { const r = mercuryR(y) + out; return new T.Vector3(r * Math.cos(az * D2R), y, -r * Math.sin(az * D2R)) }

  // ======================================================================= heat shield + forebody
  const shieldG = grp('shield', 'Heat shield + forebody')
  {
    const sag = MC.yMax - MC.yShield // dish sagitta to the retropack seat (Z 94.01) [D]
    const pts = range(0, 1, 16).map((u) => [MC.rMax * u, MC.yMax - sag * (1 - u * u)])
    pts.push([MC.rMax + 0.004, MC.yMax + 0.01])
    add(shieldG, flight === 'MR3' ? 'Beryllium heat sink' : 'Ablative heat shield (glass-resin)', lathe(pts, 128), flight === 'MR3' ? M.shieldMR3 : M.shieldMA6)
    // the forebody bay: toroidal H2O2 tanks and the folded landing bag between the shield and the big bulkhead
    add(shieldG, 'Toroidal H2O2 tank', new T.TorusGeometry(0.55, 0.06, 10, 48).rotateX(Math.PI / 2), M.tank, [0, MC.yMax + 0.05, 0])
    markCutaway(add(shieldG, 'Big pressure bulkhead', lathe([[0, MC.yMax + 0.09], [MC.rMax - 0.04, MC.yMax + 0.05]], 96), M.cabin))
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3
      tube(shieldG, 'Roll thruster nozzle', [0.9 * Math.cos(a), MC.yMax + 0.02, 0.9 * Math.sin(a)], [0.96 * Math.cos(a) - 0.05 * Math.sin(a), MC.yMax + 0.02, 0.96 * Math.sin(a) + 0.05 * Math.cos(a)], 0.012, M.dark, 6)
    }
  }
  anchor('shield', shieldG, 0.55, MC.yMax - 0.12, 0.55)
  // the shield drops 1.2 m on the landing bag: its hinge is the bag's attachment plane
  markPivot(shieldG, 'heat_shield', [0, MC.yMax, 0], [0, -1, 0])
  // the landing bag (hidden until the main chute: the shield drops 1.2 m and the perforated bag unfolds)
  const bag = grp('bag', 'Landing bag')
  {
    const pts = range(0, 1, 10).map((u) => [MC.rMax * (0.86 + 0.06 * Math.sin(u * Math.PI * 5)), MC.yMax - 1.2 * u])
    add(bag, 'Landing bag (rubberised cloth, 1.2 m)', lathe(pts, 64), M.bag)
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2
      tube(bag, 'Bag strap', [0.9 * Math.cos(a), MC.yMax, 0.9 * Math.sin(a)], [0.84 * Math.cos(a), MC.yMax - 1.2, 0.84 * Math.sin(a)], 0.006, M.strap, 4)
    }
    bag.visible = false
    markPivot(bag, 'landing_bag', [0, MC.yMax, 0], [0, -1, 0])
  }

  // ======================================================================= retropack (3 retros, 3 posigrades, 3 straps)
  const retro = grp('retro', 'Retropack')
  {
    const y1 = MC.yShield + 0.01
    add(retro, 'Retropack case', lathe([[0, 0.04], [MC.rRetro - 0.03, 0.04], [MC.rRetro, 0.07], [MC.rRetro, y1 - 0.08], [MC.rRetro - 0.12, y1], [0, y1]], 64), M.retro)
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + Math.PI / 2
      const c = Math.cos(a), s = Math.sin(a)
      add(retro, 'Retrograde motor nozzle (1,000 lbf x 10 s)', lathe([[0.05, 0.08], [0.075, 0.0], [0.07, -0.005], [0.04, 0.08]], 24), M.nozzle, [0.2 * c, 0.0, 0.2 * s])
      const pa = a + Math.PI / 3
      add(retro, 'Posigrade motor nozzle (400 lbf x 1 s)', lathe([[0.025, 0.06], [0.038, 0.0], [0.02, 0.06]], 16), M.nozzle, [0.33 * Math.cos(pa), 0.02, 0.33 * Math.sin(pa)])
      // the strap from the pack over the shield face to the clamp ring
      const pts = range(0, 1, 10).map((u) => {
        const r = MC.rRetro + (MC.rMax - MC.rRetro) * u
        const y = MC.yMax - (MC.yMax - MC.yShield) * (1 - (r / MC.rMax) ** 2) - 0.012
        return new T.Vector3(r * c, y, r * s)
      })
      pts.unshift(new T.Vector3((MC.rRetro + 0.01) * c, 0.08, (MC.rRetro + 0.01) * s))
      add(retro, 'Retropack strap', new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.012, 5), M.strap)
    }
  }
  anchor('retro', retro, 0.0, 0.05, 0.3)
  // the retropack leaves from the shield's centre (straps cut, pack pushed aft)
  markPivot(retro, 'retropack', [0, MC.yShield, 0], [0, -1, 0])

  // ======================================================================= afterbody: cone, cylinder, canister
  const shell = grp('cone', 'Conical afterbody')
  {
    const prof = [[MC.rMax, MC.yMax], [MC.rConeTop, MC.yConeTop]]
    const cone = add(shell, 'Afterbody shingles (Rene 41)', lathe(prof, 160), M.shingle)
    cone.rotation.y = -Math.PI / 2 + 0.055 * Math.PI * 2 - 0.02 // texture column u = 0.055 beside the window (+x)
    add(shell, 'Cabin wall (titanium, inside)', lathe([[MC.rMax - 0.05, MC.yMax + 0.06], [MC.rConeTop - 0.04, MC.yConeTop - 0.02]], 96), M.cabin)
    markCutaway(add(shell, 'Cut wall: insulation + Min-K', lathe([[MC.rMax - 0.005, MC.yMax + 0.01], [MC.rMax - 0.045, MC.yMax + 0.06], [MC.rConeTop - 0.035, MC.yConeTop - 0.02], [MC.rConeTop - 0.004, MC.yConeTop]], 96), M.insul))
    markCutaway(add(shell, 'Small pressure bulkhead', lathe([[0, MC.yConeTop - 0.04], [MC.rConeTop - 0.03, MC.yConeTop - 0.02]], 64), M.cabin))
    // hatch on the right (-z): two shingles over an opening, frame seam
    const hy0 = MC.yMax + 0.32, hy1 = hy0 + 0.66
    const hp = [onCone(hy0, 90, 0.003), onCone(hy1, 90, 0.003)]
    const hatch = new T.Group(); hatch.name = 'Hatch'; shell.add(hatch)
    {
      const w0 = 0.26, w1 = 0.2
      const shape = new T.BufferGeometry()
      const n = new T.Vector3(0, Math.sin(MC.half * D2R), -Math.cos(MC.half * D2R))
      const tz = new T.Vector3(1, 0, 0)
      const q = [hp[0].clone().addScaledVector(tz, -w0), hp[0].clone().addScaledVector(tz, w0), hp[1].clone().addScaledVector(tz, w1), hp[1].clone().addScaledVector(tz, -w1)].map((p) => p.addScaledVector(n, 0.004))
      shape.setAttribute('position', new T.Float32BufferAttribute([...q[0].toArray(), ...q[1].toArray(), ...q[2].toArray(), ...q[0].toArray(), ...q[2].toArray(), ...q[3].toArray()], 3))
      shape.computeVertexNormals()
      add(hatch, 'Hatch cover (shingles)', shape, M.hatch ?? M.shingle)
      for (let i = 0; i < 4; i++) tube(hatch, 'Hatch seam', q[i], q[(i + 1) % 4], 0.006, M.dark, 4)
    }
    anchor('hatch', shell, hp[0].x, (hy0 + hy1) / 2, -mercuryR((hy0 + hy1) / 2) - 0.02)
    // no hinge on the real hatch (bolted on Freedom 7, explosive bolts on Friendship 7): it comes off whole; the node
    // sits at its centre on the skin, axis = outward normal
    markPivot(hatch, 'hatch', onCone((hy0 + hy1) / 2, 90, 0.007), [0, Math.sin(MC.half * D2R), -Math.cos(MC.half * D2R)])
    // windows
    if (flight === 'MR3') {
      for (const az of [-38, 38]) {
        const y = MC.yMax + 0.62
        const p = onCone(y, az, 0.002)
        const n = new T.Vector3(Math.cos(az * D2R) * Math.cos(MC.half * D2R), Math.sin(MC.half * D2R), -Math.sin(az * D2R) * Math.cos(MC.half * D2R))
        const w = add(shell, 'Porthole (multipane glass)', new T.CylinderGeometry(0.115, 0.115, 0.02, 32), M.glass); w.position.copy(p); w.quaternion.setFromUnitVectors(Y, n)
        const f = add(shell, 'Porthole frame', new T.TorusGeometry(0.12, 0.016, 8, 32), M.frame); f.position.copy(p); f.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n)
      }
      anchor('window', shell, ...onCone(MC.yMax + 0.62, 38, 0.05).toArray())
    } else {
      const y0 = st(123.09), y1 = st(146.13)
      const n = new T.Vector3(Math.cos(MC.half * D2R), Math.sin(MC.half * D2R), 0)
      const tz = new T.Vector3(0, 0, 1)
      const q = [onCone(y0, 0, 0.004).addScaledVector(tz, -0.24), onCone(y0, 0, 0.004).addScaledVector(tz, 0.24), onCone(y1, 0, 0.004).addScaledVector(tz, 0.14), onCone(y1, 0, 0.004).addScaledVector(tz, -0.14)]
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute([...q[0].toArray(), ...q[1].toArray(), ...q[2].toArray(), ...q[0].toArray(), ...q[2].toArray(), ...q[3].toArray()], 3))
      geo.computeVertexNormals()
      add(shell, 'Trapezoidal window (outer pane)', geo, new T.MeshStandardMaterial({ name: 'Window glass (outer pane)', color: 0x0d1218, roughness: 0.05, metalness: 0.3, side: T.DoubleSide }))
      for (let i = 0; i < 4; i++) tube(shell, 'Window frame (titanium)', q[i].clone().addScaledVector(n, 0.004), q[(i + 1) % 4].clone().addScaledVector(n, 0.004), 0.016, M.frame, 6)
      anchor('window', shell, ...onCone((y0 + y1) / 2, 0, 0.05).toArray())
    }
    // periscope on the lower side (-x): a fairing with the head canted
    {
      const y = st(138.8)
      const p = onCone(y, 180, 0.0)
      add(shell, 'Periscope fairing', new T.SphereGeometry(0.07, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1.4).rotateZ(Math.PI / 2 + MC.half * D2R), M.canister, p.toArray())
      anchor('periscope', shell, p.x - 0.08, p.y, p.z)
    }
  }
  const cyl = grp('cyl', 'Recovery cylinder')
  {
    add(cyl, 'Recovery cylinder shingles (beryllium, 5.6 mm)', lathe([[MC.rCyl - 0.02, MC.yConeTop], [MC.rCyl, MC.yConeTop + 0.01], [MC.rCyl, MC.yCyl - 0.01], [MC.rCyl - 0.03, MC.yCyl]], 96), M.beryl)
    markCutaway(add(cyl, 'Cylinder inside', lathe([[MC.rCyl - 0.02, MC.yConeTop + 0.01], [MC.rCyl - 0.02, MC.yCyl - 0.01]], 64), M.insul))
    // main + reserve chutes packed in the cylinder
    // main + reserve chutes: each pack on a node at its top face (they deploy up out of the cylinder)
    add(pivot(cyl, 'main_chute', [0.15, MC.yConeTop + 0.48, 0], [0, 1, 0]), 'Main parachute pack (63 ft ringsail)', new T.CylinderGeometry(0.16, 0.16, 0.42, 20), M.bag, [0, -0.21, 0])
    add(pivot(cyl, 'reserve_chute', [-0.16, MC.yConeTop + 0.48, 0], [0, 1, 0]), 'Reserve parachute pack', new T.CylinderGeometry(0.15, 0.15, 0.42, 20), M.bag, [0, -0.21, 0])
    // pitch / yaw nozzle clusters every 90 deg behind the shingles
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4
      for (const dy of [-0.06, 0.06]) tube(cyl, 'Pitch/yaw thruster (H2O2)', [(MC.rCyl - 0.01) * Math.cos(a), MC.yConeTop + 0.3 + dy, (MC.rCyl - 0.01) * Math.sin(a)], [(MC.rCyl + 0.02) * Math.cos(a), MC.yConeTop + 0.3 + dy, (MC.rCyl + 0.02) * Math.sin(a)], 0.018, M.dark, 8)
    }
  }
  anchor('cyl', cyl, 0.0, MC.yConeTop + 0.3, MC.rCyl)
  anchor('chutes', cyl, 0.15, MC.yConeTop + 0.3, 0.1)
  const canister = grp('canister', 'Antenna canister')
  {
    add(canister, 'Antenna canister (Rene 41)', lathe([[MC.rCyl - 0.03, MC.yCyl], [MC.rCan0, MC.yRing], [MC.rCan1, MC.yCan - 0.2], [MC.rCan1 + 0.002, MC.yCan - 0.2], [MC.rCan1, MC.yCan], [0.06, MC.yCan + 0.01], [0, MC.yCan + 0.01]], 64), M.canister)
    add(canister, 'Dielectric ring (antennas)', lathe([[MC.rCan1 + 0.003, MC.yCan - 0.2], [MC.rCan1 + 0.003, MC.yCan - 0.01]], 64), new T.MeshStandardMaterial({ name: 'Dielectric ring (antenna window)', color: 0xcfc7b0, roughness: 0.7 }))
    add(canister, 'Stub antenna', new T.CylinderGeometry(0.012, 0.012, 0.22, 8), M.dark, [0, MC.yCan + 0.11, 0])
    add(canister, 'Drogue mortar mounting plate', new T.CylinderGeometry(MC.rCan0 - 0.004, MC.rCan0 - 0.004, 0.012, 32), M.dark, [0, MC.yRing + 0.006, 0])
    add(pivot(canister, 'drogue', [0, MC.yRing + 0.372, 0], [0, 1, 0]), 'Drogue (6 ft ribbon) in its mortar tube', new T.CylinderGeometry(0.09, 0.09, 0.36, 16), M.bag, [0, -0.18, 0])
  }
  anchor('canister', canister, 0.0, MC.yCan - 0.15, MC.rCan1)
  // the canister separates at its joint with the cylinder (released after the drogue, pulling the main out)
  markPivot(canister, 'antenna_canister', [0, MC.yCyl, 0], [0, 1, 0])

  // ======================================================================= escape tower
  const tower = grp('tower', 'Escape tower')
  {
    const y0 = MC.yRing, y1 = MC.yTruss
    add(tower, 'Tower clamp ring', new T.TorusGeometry(MC.rCyl + 0.005, 0.025, 8, 48).rotateX(Math.PI / 2), M.tower, [0, y0, 0])
    const legs = [0, 1, 2].map((k) => (k / 3) * Math.PI * 2 + Math.PI / 6)
    const rb = MC.rCyl, rt = 0.12
    const P = (a, y) => { const r = rb + (rt - rb) * (y - y0) / (y1 - y0); return new T.Vector3(r * Math.cos(a), y, r * Math.sin(a)) }
    const bays = 6
    for (let i = 0; i < 3; i++) {
      const a = legs[i], b = legs[(i + 1) % 3]
      tube(tower, 'Tower leg', P(a, y0), P(a, y1), 0.026, M.tower, 8)
      for (let j = 0; j < bays; j++) {
        const ya = y0 + (y1 - y0) * j / bays, yb = y0 + (y1 - y0) * (j + 1) / bays
        tube(tower, 'Tower brace', P(a, ya), P(b, yb), 0.012, M.tower, 6)
        tube(tower, 'Tower strut', P(a, yb), P(b, yb), 0.012, M.tower, 6)
      }
    }
    // escape motor (52,000 lbf, three canted nozzles at its base), jettison motor, ballast nose, spike
    add(tower, 'Escape motor case', new T.CylinderGeometry(0.13, 0.13, MC.yMotor - y1 - 0.1, 32), M.motor, [0, (MC.yMotor + y1 + 0.1) / 2, 0])
    add(tower, 'Escape motor base', lathe([[0.13, y1 + 0.1], [0.11, y1], [0.0, y1]], 32), M.motor)
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + Math.PI / 6 + Math.PI / 3
      const m = add(tower, 'Escape nozzle (canted)', lathe([[0.03, 0.0], [0.035, -0.05], [0.07, -0.2]], 20), M.nozzle, [0.07 * Math.cos(a), y1 + 0.02, 0.07 * Math.sin(a)])
      m.rotation.set(0, 0, 0)
      m.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(Math.cos(a) * Math.sin(19 * D2R), -Math.cos(19 * D2R), Math.sin(a) * Math.sin(19 * D2R)))
    }
    add(tower, 'Jettison motor', new T.CylinderGeometry(0.11, 0.13, MC.yJett - MC.yMotor + 0.08, 24), M.motor, [0, (MC.yJett + MC.yMotor) / 2, 0])
    add(tower, 'Ballast nose', lathe([[0.11, MC.yJett], [0.09, MC.yJett + 0.12], [0.05, MC.yJett + 0.2], [0.03, MC.yJett + 0.24]], 24), M.motor)
    add(tower, 'Aerodynamic spike', new T.CylinderGeometry(0.008, 0.02, MC.yTip - MC.yJett - 0.24, 8), M.tower, [0, (MC.yTip + MC.yJett + 0.24) / 2, 0])
  }
  anchor('towerMotor', tower, 0.13, (MC.yMotor + MC.yTruss) / 2, 0.0)
  // the tower leaves from its clamp ring on the cylinder top
  markPivot(tower, 'escape_tower', [0, MC.yRing, 0], [0, 1, 0])
  anchor('tower', tower, 0.25, (MC.yRing + MC.yTruss) / 2, 0.15)
  anchor('spike', tower, 0.0, MC.yTip - 0.3, 0.0)

  // ======================================================================= inside: couch, astronaut, panel
  const cabin = grp('cabin', 'Cabin')
  const yb = MC.yMax + 0.14
  {
    // contour couch on the bulkhead: back along the shield, knees up toward the canister
    const couch = new T.Shape()
    couch.moveTo(0.62, 0); couch.lineTo(0.62, 0.14); couch.quadraticCurveTo(0.2, 0.06, -0.12, 0.12); couch.quadraticCurveTo(-0.36, 0.2, -0.42, 0.52); couch.lineTo(-0.58, 0.46); couch.quadraticCurveTo(-0.48, 0.0, -0.2, -0.02); couch.lineTo(0.62, 0)
    const cg = new T.ExtrudeGeometry(couch, { depth: 0.5, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }).translate(0, 0, -0.25)
    add(cabin, 'Contour couch (moulded to the astronaut)', cg, M.couch, [0, yb, 0])
    const P = (x, y, z = 0) => new T.Vector3(x, yb + y, z)
    const limb = (name, a, b, r, mat) => {
      const d = b.clone().sub(a)
      const m = add(cabin, name, new T.CapsuleGeometry(r, Math.max(0.01, d.length() - 2 * r), 6, 14), mat)
      m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize())
    }
    // torso back on the couch, head toward +x, thighs up, shins back toward the head side? (legs bent at the knee)
    limb('Astronaut torso (Mark IV suit)', P(-0.1, 0.24), P(0.36, 0.22), 0.17, M.suit)
    for (const z of [-0.11, 0.11]) {
      limb('Thigh', P(-0.12, 0.24, z), P(-0.36, 0.62, z * 0.9), 0.085, M.suit)
      limb('Shin', P(-0.36, 0.62, z * 0.9), P(-0.62, 0.42, z * 0.8), 0.07, M.suit)
      limb('Boot', P(-0.62, 0.42, z * 0.8), P(-0.7, 0.53, z * 0.8), 0.06, M.boot)
      limb('Upper arm', P(0.38, 0.26, z * 2.1), P(0.16, 0.36, z * 2.4), 0.06, M.suit)
      limb('Forearm', P(0.16, 0.36, z * 2.4), P(0.06, 0.52, z * 2.0), 0.05, M.suit)
      add(cabin, 'Glove', new T.SphereGeometry(0.055, 14, 10), M.glove, P(0.05, 0.56, z * 1.9).toArray())
    }
    const helmet = add(cabin, 'Helmet', new T.SphereGeometry(0.15, 28, 18), M.helmet, P(0.6, 0.25).toArray())
    helmet.scale.set(1.05, 1, 1)
    const visor = add(cabin, 'Visor', new T.SphereGeometry(0.152, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.36), M.visor, P(0.6, 0.25).toArray())
    visor.rotation.z = -0.25
    // the panel in front of the face, the periscope screen in its centre-bottom, the hand controllers
    const panel = add(cabin, 'Main instrument panel', new T.BoxGeometry(0.36, 0.04, 0.62), M.panel, P(0.32, 0.86).toArray())
    panel.rotation.z = -0.45
    // the dials and the periscope screen sit in the panel's face (children of the panel: its -y face looks at the pilot)
    const onPanel = (name, geo, mat, x, z) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(x, -0.026, z); panel.add(m); return m }
    for (const x of [-0.11, -0.03, 0.05, 0.13]) for (const z of [-0.24, -0.15, 0.15, 0.24]) onPanel('Dial', new T.CylinderGeometry(0.03, 0.03, 0.012, 16), M.dial, x, z)
    onPanel('Periscope screen', new T.CylinderGeometry(0.07, 0.07, 0.012, 24), new T.MeshStandardMaterial({ name: 'Periscope screen (emissive display, dim blue)', color: 0x24465c, roughness: 0.2, metalness: 0.1, emissive: 0x0c2230 }), 0.0, 0)
    tube(cabin, '3-axis hand controller', P(0.02, 0.4, -0.27), P(0.06, 0.58, -0.27), 0.018, M.dark, 8)
    tube(cabin, 'Abort handle', P(0.02, 0.4, 0.27), P(0.06, 0.58, 0.27), 0.018, new T.MeshStandardMaterial({ name: 'Abort handle (red paint)', color: 0xc4361f, roughness: 0.5 }), 8)
    // equipment round the couch
    for (const [x, y, z, w, h, d] of [[-0.5, 0.25, 0.42, 0.18, 0.3, 0.16], [-0.5, 0.25, -0.42, 0.18, 0.3, 0.16], [0.2, 0.03, 0.5, 0.36, 0.2, 0.14], [0.2, 0.03, -0.5, 0.36, 0.2, 0.14], [-0.23, 0.9, 0.345, 0.14, 0.16, 0.14]]) add(cabin, 'Equipment package', new T.BoxGeometry(w, h, d), M.box, P(x, y, z).toArray())
    anchor('astronaut', cabin, 0.12, yb + 0.3, 0.17)
    anchor('helmet', cabin, 0.6, yb + 0.32, 0.12)
    anchor('couch', cabin, -0.25, yb + 0.1, 0.25)
    anchor('panel', cabin, 0.34, yb + 0.9, 0.2)
    anchor('stick', cabin, 0.04, yb + 0.55, -0.27)
  }

  // ======================================================================= paint: lettering, flag, name (decals)
  {
    const S = coneSlant(), sinH = (MC.yConeTop - MC.yMax) / S
    const yAt = (f) => MC.yMax + f * S * sinH // a fraction f of the slant up the cone
    const az2phi = (az) => (90 + az) * D2R // onCone azimuth -> lathe angle
    const rC = (y) => mercuryR(y)
    const off = 0.004 // over the beads
    const decal = (nm, f0, f1, az, wM, W, H, draw) => {
      const y0 = yAt(f0), y1 = yAt(f1), rm = rC((y0 + y1) / 2)
      const m = latheDecal(nm, rC, y0, y1, az2phi(az), wM / rm, off, W, H, draw)
      shell.add(m)
      return m
    }
    if (flight === 'MA6') {
      // Friendship 7 (NASM): UNITED / STATES in two lines round the cone, past the hatch from the window; letters ~15 cm
      decal('Lettering UNITED STATES (white paint)', 0.42, 0.72, 147, 0.72, 2048, 1300, (g, W, H) => {
        drawText(g, 'UNITED', W / 2, H * 0.27, H * 0.34, { maxW: W * 0.96, spacing: 8 })
        drawText(g, 'STATES', W / 2, H * 0.73, H * 0.34, { maxW: W * 0.96, spacing: 8 })
      })
      decal('US flag (paint)', 0.2, 0.34, 147, 0.32, 1024, 640, (g, W, H) => drawFlag(g, 4, 4, W - 8, H - 8))
      // the Friendship 7 emblem, hand-lettered beside the window [placement ?]
      decal('Friendship 7 (hand-painted name)', 0.3, 0.43, -48, 0.62, 2048, 512, (g, W, H) => {
        drawText(g, 'Friendship 7', W / 2, H * 0.52, H * 0.7, { font: 'italic bold', family: 'Georgia, serif', maxW: W * 0.96 })
      })
    } else {
      // Freedom 7: UNITED STATES down the slant (reading from the top), the flag below, the name by the periscope
      decal('Lettering UNITED STATES (white paint)', 0.08, 0.92, 218.5, 0.18, 512, 4096, (g, W, H) => {
        drawText(g, 'UNITED STATES', W / 2, H / 2, W * 0.72, { rot: Math.PI / 2, maxW: H * 0.97, spacing: 10 })
      })
      decal('US flag (paint)', 0.0, 0.08, 218.5, 0.2, 640, 400, (g, W, H) => drawFlag(g, 4, 4, W - 8, H - 8))
      decal('Freedom 7 (hand-painted name)', 0.12, 0.88, 160, 0.15, 512, 4096, (g, W, H) => {
        drawText(g, 'Freedom 7', W / 2, H / 2, W * 0.7, { font: 'italic bold', family: 'Georgia, serif', rot: Math.PI / 2, maxW: H * 0.9 })
      })
    }
  }

  finish(root, opts.finish)
  applyOwnRelief(root)
  return { root, groups: G, tower, retro, shield: G.shield, bag, canister, cabin: G.cabin, anchors, mats: M, flight }
}
