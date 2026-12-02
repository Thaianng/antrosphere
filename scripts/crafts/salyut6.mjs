// Salyut 6 (DOS-5-1, 17K No. 125; 1977-82), shared by Antrosphere and the teardown page (browser-safe: three.js only).
// Numbers: teardown/soyuz37-shared/FACTS.md §0c. Metres.
// Frame: +y = Salyut +X, from the aft docking port (y = 0) to the forward port's face (y = 14.4); +z = Salyut +Z, "up",
// the side of the top solar array; -z = "down", where the BST-1M compartment opens to space [S MHH]; x = -Salyut Y.
// Hull, aft -> forward [S BR, MHH; split RO/AO MODEL]: aft docking unit 0 -> 0.7 (Igla, the propellant-transfer
// ports); AO + large RO, Ø 4.15, 0.7 -> 6.7 (the two 300 kgf main engines either side of the aft port, four attitude
// thruster clusters round the rim, the BST-1M cover Ø ≈1.7 m MODEL on -z); the cone 6.7 -> 7.9 to Ø 2.9; the small
// RO, Ø 2.9, 7.9 -> 11.4, carrying the three arrays (±x and +z, 7.0 x 2.6 m each MODEL, root at y ≈ 10, rotating
// about their own long axes; antennas at their tips [S MHH]); the transfer compartment (PkhO) Ø 2.0, 11.4 -> 14.4
// with the side EVA hatch and the forward docking unit. Inside (for the section): the conical BST-1M housing in the
// large RO, the Kristall furnace, the central control post with two seats, the intermediate chamber in the AO.
// Colours [E, photos]: light grey-green blankets with darker ribs; arrays dark blue with grey backs; bare docking units.
import * as T from 'three'
import { finish, blanketTex, markPivot, pivot, markCutaway, metresTex, paintPanelTex } from './finish.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const S6 = {
  dockA: { y0: 0, y1: 0.7, r: 0.675 },
  big: { y0: 0.7, y1: 6.7, r: 2.075, ao: 4.0 },
  cone: { y0: 6.7, y1: 7.9 },
  small: { y0: 7.9, y1: 11.4, r: 1.45 },
  pkho: { y0: 11.4, y1: 13.7, r: 1.0 },
  dockF: { y0: 13.7, y1: 14.4, r: 0.675 },
  wing: { L: 7.0, W: 2.6, y: 10.0 },
  bst: { y: 4.5, r: 0.85 },
  L: 14.4,
}

// ------------------------------------------------------------ metres textures (uv1, physical scale; see finish.mjs)
const hasDOM = () => typeof document !== 'undefined'
const rngOf = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const hash2 = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h) }
/** periodic value noise on an nx x ny lattice over the unit square (so the tile wraps) */
function pnoise(u, v, nx, ny, s) {
  const x = u * nx, y = v * ny, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  const wx = (a) => ((a % nx) + nx) % nx, wy = (a) => ((a % ny) + ny) % ny
  const a = hash2(wx(xi), wy(yi), s), b = hash2(wx(xi + 1), wy(yi), s), c = hash2(wx(xi), wy(yi + 1), s), d = hash2(wx(xi + 1), wy(yi + 1), s)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}
const pfbm = (u, v, nx, ny, oct, s) => { let h = 0, amp = 0.5, tot = 0; for (let o = 0; o < oct; o++) { h += amp * pnoise(u, v, nx << o, ny << o, s + 13 * o); tot += amp; amp *= 0.5 } return h / tot }
/** a CSS colour: the sRGB hex scaled by k (in sRGB, as a painter would mix it) */
const rgb = (hex, k = 1, a = 1) => { const c = {}; new T.Color(hex).getRGB(c, T.SRGBColorSpace); return `rgba(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0},${a})` }
/** a canvas W x H drawn by draw(g, W, H), as a metres texture: one repeat = tileM metres ([along u, along v]) */
function mtex(W, H, tileM, draw, srgb = true) {
  if (!hasDOM()) return null
  const c = document.createElement('canvas'); c.width = W; c.height = H
  draw(c.getContext('2d'), W, H)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return metresTex(t, tileM)
}
/** multiply the canvas by a periodic low-frequency tone field (fade, stains) and fine speckle */
function grime(g, W, H, seed, k = 0.08, nx = 3, ny = 3) {
  const img = g.getImageData(0, 0, W, H), d = img.data
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H
    const f = 1 + k * (pfbm(u, v, nx, ny, 3, seed) - 0.5) * 2 + 0.035 * (hash2(x, y, seed) - 0.5)
    const o = (y * W + x) * 4
    d[o] *= f; d[o + 1] *= f; d[o + 2] *= f
  }
  g.putImageData(img, 0, 0)
}
// Array cells [E, photos of Salyut 6/7 arrays]: dark blue cells about 2 x 4 cm in modules, silver interconnects, a light
// busbar every module. One tile = 1.3 m (half the array's width) x 1.75 m (a quarter of its length).
const CELL_TILE = [1.3, 1.75]
function cellTex() {
  return mtex(1024, 1376, CELL_TILE, (g, W, H) => {
    const r = rngOf(611)
    g.fillStyle = '#9aa2aa'; g.fillRect(0, 0, W, H)
    const px = W / 1.3, cw = 0.02 * px, ch = 0.04 * px // pixels per metre, cell size
    const mods = [[0, 0, W / 2, H / 2], [W / 2, 0, W / 2, H / 2], [0, H / 2, W / 2, H / 2], [W / 2, H / 2, W / 2, H / 2]]
    for (const [mx, my, mw, mh] of mods) {
      const m0 = 6, tone = 0.92 + 0.16 * r()
      g.fillStyle = rgb('#121c33', tone); g.fillRect(mx + m0, my + m0, mw - 2 * m0, mh - 2 * m0)
      for (let y = my + m0 + 1; y + ch <= my + mh - m0; y += ch + 1.2)
        for (let x = mx + m0 + 1; x + cw <= mx + mw - m0; x += cw + 1.2) {
          const k = tone * (0.88 + 0.26 * r())
          g.fillStyle = rgb(r() < 0.5 ? '#1a2a4e' : '#182544', k); g.fillRect(x, y, cw, ch)
        }
      g.fillStyle = '#b4bcc4'; g.fillRect(mx + m0, my + mh / 2 - 2, mw - 2 * m0, 4) // busbar
    }
    grime(g, W, H, 17, 0.05)
  })
}
// Array back [E: Soviet DOS array backs read light grey: a glass-cloth substrate, the cell grid printing through, wiring
// harnesses in bundles to the busbars, the aluminium frame members]. Same tile as the cells.
function arrayBackTex() {
  return mtex(1024, 1376, CELL_TILE, (g, W, H) => {
    const r = rngOf(733), px = W / 1.3
    g.fillStyle = '#a2a49d'; g.fillRect(0, 0, W, H)
    // substrate weave and the cell grid printing through
    for (let y = 0; y < H; y += 3) { g.fillStyle = `rgba(0,0,0,${0.025 + 0.02 * r()})`; g.fillRect(0, y, W, 1) }
    for (let x = 0; x < W; x += 3) { g.fillStyle = `rgba(255,255,255,${0.02 + 0.02 * r()})`; g.fillRect(x, 0, 1, H) }
    const cw = 0.02 * px + 1.2, ch = 0.04 * px + 1.2
    g.fillStyle = 'rgba(70,72,66,0.10)'
    for (let x = 6; x < W; x += cw) g.fillRect(x, 0, 1, H)
    for (let y = 6; y < H; y += ch) g.fillRect(0, y, W, 1)
    // module frames (tubes) round each quarter module, darker aluminium with a highlight
    for (const [x, y, w, h] of [[0, 0, W / 2, H / 2], [W / 2, 0, W / 2, H / 2], [0, H / 2, W / 2, H / 2], [W / 2, H / 2, W / 2, H / 2]]) {
      g.strokeStyle = '#7d8285'; g.lineWidth = 12; g.strokeRect(x + 6, y + 6, w - 12, h - 12)
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, w - 6, h - 6)
      // a diagonal brace per module
      g.strokeStyle = 'rgba(110,114,116,0.8)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 12, y + 12); g.lineTo(x + w - 12, y + h - 12); g.stroke()
    }
    // wiring harnesses: bundles running the length, branches to each module's busbar, cable ties every ~12 cm
    for (const bx of [W * 0.22, W * 0.78]) {
      g.strokeStyle = '#4a3f33'; g.lineWidth = 7; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx, H); g.stroke()
      g.strokeStyle = 'rgba(200,170,120,0.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx - 1.5, 0); g.lineTo(bx - 1.5, H); g.stroke()
      for (let y = 0; y < H; y += 0.12 * px) { g.fillStyle = '#e8e6de'; g.fillRect(bx - 6, y, 12, 3) }
      for (const by of [H / 4, H * 3 / 4]) {
        g.strokeStyle = '#5a4c3c'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx < W / 2 ? 18 : W - 18, by); g.stroke()
        g.fillStyle = '#3b3d40'; g.fillRect(bx - 14, by - 10, 28, 20) // connector box
      }
    }
    // stencil labels (pale squares with dark ticks)
    for (let i = 0; i < 4; i++) { const x = 40 + r() * (W - 140), y = 40 + r() * (H - 80); g.fillStyle = '#d6d5cd'; g.fillRect(x, y, 70, 22); g.fillStyle = 'rgba(30,30,30,0.6)'; for (let k = 0; k < 6; k++) g.fillRect(x + 6 + k * 10, y + 7, 6, 8) }
    grime(g, W, H, 29, 0.07)
  })
}
// The aft (AO) blankets [E, photos]: grey-green gores 0.5-0.9 m wide round the hull, held down by stitched bands
// (the ribs) at an uneven 0.27-0.36 m pitch, each bay puckered (light in the middle, shadowed at the bands), gore
// seams with stitching, a per-gore tone and a low-frequency fade. One tile = a third of the circumference (4.35 m) x the
// AO's whole height (3.3 m), so nothing repeats along the height and only 3 times round.
const AFT_TILE = [Math.PI * 2 * 2.075 / 3, 3.3]
function aftTex() {
  return mtex(2048, 1556, AFT_TILE, (g, W, H) => {
    const r = rngOf(4417), pu = W / AFT_TILE[0], pv = H / AFT_TILE[1]
    g.fillStyle = '#95a17d'; g.fillRect(0, 0, W, H)
    // gores across u
    const gores = []
    for (let x = 0; x < W;) { const w = Math.min(W - x, (0.5 + 0.4 * r()) * pu); gores.push([x, w]); x += w }
    if (gores.length > 1 && gores.at(-1)[1] < 0.3 * pu) { const l = gores.pop(); gores.at(-1)[1] += l[1] }
    for (const [x, w] of gores) {
      const k = 0.86 + 0.1 * r(), hue = r() < 0.5 ? '#98a47f' : '#929e7b' // darker than the hex: matches the RO blanket as rendered
      g.fillStyle = rgb(hue, k); g.fillRect(x, 0, w, H)
    }
    // ribs (bands) along v at an uneven pitch; pucker shading between them
    const ribs = [0]
    for (let y = 0; ;) { y += (0.27 + 0.09 * r()) * pv; if (y > H - 0.2 * pv) break; ribs.push(y) }
    ribs.push(H)
    for (let i = 0; i + 1 < ribs.length; i++) {
      const y0 = ribs[i], y1 = ribs[i + 1]
      const gr = g.createLinearGradient(0, y0, 0, y1)
      gr.addColorStop(0, 'rgba(40,45,30,0.16)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.05)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.08)'); gr.addColorStop(0.85, 'rgba(0,0,0,0.02)'); gr.addColorStop(1, 'rgba(40,45,30,0.2)')
      g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0)
    }
    const bw = 0.035 * pv
    for (const y of ribs.slice(0, -1)) {
      g.fillStyle = 'rgba(78,86,62,0.55)'; g.fillRect(0, y - bw / 2, W, bw)
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(0, y - bw / 2, W, 1.5)
      g.fillStyle = 'rgba(20,24,14,0.35)'; g.fillRect(0, y + bw / 2, W, 2)
      g.fillStyle = 'rgba(40,44,30,0.5)'
      for (let x = r() * 8; x < W; x += 8) { g.fillRect(x, y - bw / 2 + 3, 3, 1.2); g.fillRect(x, y + bw / 2 - 4, 3, 1.2) }
    }
    // gore seams with stitching and an occasional tape patch
    for (const [x] of gores) {
      g.fillStyle = 'rgba(40,44,30,0.45)'; g.fillRect(x - 1, 0, 2.5, H)
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 1.5, 0, 1, H)
      g.fillStyle = 'rgba(40,44,30,0.4)'
      for (let y = r() * 8; y < H; y += 8) { g.fillRect(x - 6, y, 1.2, 3); g.fillRect(x + 5, y, 1.2, 3) }
    }
    // creases
    for (let i = 0; i < 160; i++) {
      const x = r() * W, y = r() * H, a = r() * Math.PI, L = (0.05 + 0.2 * r()) * pu
      g.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + 0.04 * r()})`; g.lineWidth = 1 + 2 * r()
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.5) * L / 2, y + Math.sin(a + 0.5) * L / 2, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke()
    }
    grime(g, W, H, 53, 0.1, 4, 3)
  })
}

export const S6_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const bl = typeof document !== 'undefined' ? blanketTex({ base: '#a9ae96', seed: 61, tileM: 1.2 }) : null
  const aft = aftTex(), cells = cellTex(), back = arrayBackTex()
  // radiator panels: off-white enamel on aluminium skin, sheet joints and fastener rows [E photos; panel size MODEL]
  const radT = paintPanelTex({ base: '#d9dbd3', panelW: 0.55, panelH: 0.62, seam: 0.55, rivetPitch: 0.06, grime: 0.45, streaks: 0.3, tone: 0.03, seed: 66, tileM: 1.24 })
  return {
    hull: std('Insulation blanket (grey-green)', 0xffffff, 0.88, 0.0, { map: bl, color: bl ? 0xffffff : 0xa9ae96, side: T.DoubleSide }),
    hullRib: std('Insulation blanket (grey-green, aft, banded)', aft ? 0xffffff : 0xa3a890, 0.88, 0.0, { map: aft, side: T.DoubleSide }),
    dark: std('Black hardware', 0x232427, 0.55, 0.3),
    rad: std('Radiator panel (white paint)', radT ? 0xffffff : 0xd9dbd3, 0.5, 0.05, { map: radT }),
    radEdge: std('Radiator panel frame (grey paint)', 0x9a9d96, 0.55, 0.3),
    rail: std('Handrail (light grey paint)', 0xc9cbc4, 0.45, 0.2), // colour [E]
    lampLens: std('Approach light lens', 0xf4efe0, 0.15, 0.0, { emissive: 0x2a2620 }),
    targetW: std('Docking target (white paint)', 0xf0f0ea, 0.5, 0.0),
    targetB: std('Docking target (black paint)', 0x111213, 0.6, 0.0),
    steel: std('Docking steel', 0xc3c6c9, 0.3, 0.9, { side: T.DoubleSide }),
    frame: std('Aluminium frame', 0xa9adb0, 0.4, 0.8, { side: T.DoubleSide }),
    nozzle: std('Nozzle', 0x4d4a46, 0.45, 0.8, { side: T.DoubleSide }),
    cells: std('Solar array front (cells)', cells ? 0xffffff : 0x182647, 0.3, 0.5, { map: cells, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    back: std('Solar array back (substrate, harness, frame)', back ? 0xffffff : 0xa2a49d, 0.7, 0.15, { map: back }),
    white: std('White paint (antennas)', 0xeeeee9, 0.5, 0.05, { side: T.DoubleSide }),
    glass: std('Window glass', 0x1d2a33, 0.08, 0.2, { emissive: 0x05090c }),
    cover: std('BST-1M cover (white paint)', 0xdcdcd4, 0.55, 0.05, { side: T.DoubleSide }),
    hatch: std('Hatch cover (grey paint)', 0x8d8f86, 0.6, 0.1),
    cabin: std('Cabin lining (pale green paint)', 0xb9c7b0, 0.8, 0.0, { side: T.DoubleSide }),
    furnace: std('Kristall furnace case (grey paint)', 0x7f8489, 0.5, 0.4),
    seat: std('Control-post seat (blue cloth)', 0x3d4f6b, 0.85, 0.0),
  }
}

/**
 * returns {root, groups:{hull, aft, bst, wings:[L,R,top], pkho, inside}, anchors, mat, setWings(deg), setBst(open)}
 */
export function buildSalyut6(opts = {}) {
  const M = opts.mat ?? S6_MAT()
  const Y = new T.Vector3(0, 1, 0)
  const D2R = Math.PI / 180
  const root = new T.Group(); root.name = 'Salyut 6'
  const grp = (k, name) => { const g = new T.Group(); g.name = name; root.add(g); return g }
  const G = { hull: grp('hull', 'Work compartment (RO)'), aft: grp('aft', 'Aft assembly compartment (AO) + aft port'), pkho: grp('pkho', 'Transfer compartment (PkhO) + forward port'), bst: grp('bst', 'BST-1M telescope'), inside: grp('inside', 'Inside') }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const lathe = (pts, seg = 128) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
  // lathe angle convention: x = r sin(phi), z = r cos(phi); `polar` here is (x, z) at azimuth az from +x toward +z
  const polar = (r, az) => [Math.cos(az * D2R) * r, Math.sin(az * D2R) * r]
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const Bg = S6.big, Sm = S6.small, Pk = S6.pkho
  /** the hull's outer radius at y */
  const hullR = (y) => y < Bg.y0 ? 0 : y <= Bg.y1 ? Bg.r : y <= S6.cone.y1 ? Bg.r + (Sm.r - Bg.r) * (y - Bg.y1) / (S6.cone.y1 - Bg.y1) : y <= Sm.y1 ? Sm.r : y <= Pk.y1 ? Pk.r : 0
  const onHull = (g, name, geo, mat, y, az, lift = 0) => {
    const [x, z] = polar(hullR(y) + lift, az)
    const m = add(g, name, geo, mat, [x, y, z])
    m.quaternion.setFromUnitVectors(Y, new T.Vector3(Math.cos(az * D2R), 0, Math.sin(az * D2R)))
    return m
  }

  // ===================================================================== hull shells
  {
    add(G.aft, 'AO (aft assembly compartment), ribbed', new T.CylinderGeometry(Bg.r, Bg.r, Bg.ao - Bg.y0, 160, 1, true), M.hullRib, [0, (Bg.y0 + Bg.ao) / 2, 0])
    add(G.hull, 'RO large section', new T.CylinderGeometry(Bg.r, Bg.r, Bg.y1 - Bg.ao, 160, 1, true), M.hull, [0, (Bg.ao + Bg.y1) / 2, 0])
    add(G.hull, 'RO conical transition', new T.CylinderGeometry(Sm.r, Bg.r, S6.cone.y1 - S6.cone.y0, 160, 1, true), M.hull, [0, (S6.cone.y0 + S6.cone.y1) / 2, 0])
    add(G.hull, 'RO small section', new T.CylinderGeometry(Sm.r, Sm.r, Sm.y1 - Sm.y0, 128, 1, true), M.hull, [0, (Sm.y0 + Sm.y1) / 2, 0])
    add(G.hull, 'RO, inside', lathe([[Bg.r - 0.03, Bg.ao], [Bg.r - 0.03, Bg.y1], [Sm.r - 0.03, S6.cone.y1], [Sm.r - 0.03, Sm.y1]], 96), M.cabin)
    add(G.aft, 'AO, inside', new T.CylinderGeometry(Bg.r - 0.03, Bg.r - 0.03, Bg.ao - Bg.y0, 96, 1, true), M.cabin, [0, (Bg.y0 + Bg.ao) / 2, 0])
    for (const y of [Bg.y0 + 0.02, Bg.ao, Bg.y1, S6.cone.y1, Sm.y1 - 0.02]) add(y < Bg.ao + 0.01 ? G.aft : G.hull, 'Hull frame ring', new T.TorusGeometry(hullR(y) + 0.004, 0.022, 8, 160).rotateX(Math.PI / 2), M.frame, [0, y, 0])
    // the radiator panels along the large section [E photos: white strips between the blankets; size MODEL]: each a
    // raised painted skin 0.55 m wide standing 4 cm off the blanket on a grey frame (side lips and end caps), with a
    // fastener row down both edges, so it reads as a panel and not as a gap in the blanket
    const rH = Bg.y1 - Bg.ao - 0.4, rY = (Bg.ao + Bg.y1) / 2, rO = Bg.r + 0.04
    for (let k = 0; k < 8; k++) {
      const az = 22.5 + 45 * k
      if (Math.abs(az - 270) < 30) continue // the BST cover side (-z)
      const w = 0.55 / Bg.r, th0 = (90 - az) * D2R - w / 2 // lathe angle theta = 90 deg - az
      const pg = new T.Group(); pg.name = `Radiator panel ${k + 1}`; G.hull.add(pg)
      add(pg, 'Radiator panel skin', new T.CylinderGeometry(rO, rO, rH, 16, 1, true, th0, w), M.rad, [0, rY, 0])
      // the side lips (radial walls) and the end caps (annular strips), grey frame
      for (const th of [th0, th0 + w]) {
        const lip = add(pg, 'Radiator panel side lip', new T.BoxGeometry(0.012, rH, 0.05), M.radEdge, [Math.sin(th) * (Bg.r + 0.018), rY, Math.cos(th) * (Bg.r + 0.018)])
        lip.rotation.y = th
      }
      for (const y of [rY - rH / 2, rY + rH / 2]) {
        const cap = new T.RingGeometry(Bg.r - 0.005, rO + 0.006, 16, 1, Math.PI / 2 - th0 - w, w).rotateX(Math.PI / 2)
        add(pg, 'Radiator panel end cap', cap, M.radEdge, [0, y, 0])
      }
      // fasteners: two rows of screw heads 3 cm in from the edges, every 0.25 m
      const fz = []
      for (const th of [th0 + 0.03 / rO, th0 + w - 0.03 / rO])
        for (let y = rY - rH / 2 + 0.1; y < rY + rH / 2 - 0.05; y += 0.25) {
          const f = new T.CylinderGeometry(0.011, 0.013, 0.008, 10)
          f.rotateZ(-Math.PI / 2).rotateY(th - Math.PI / 2) // +y -> radial (sin th, 0, cos th)
          f.translate(Math.sin(th) * (rO + 0.003), y, Math.cos(th) * (rO + 0.003))
          fz.push(f)
        }
      add(pg, 'Radiator panel fasteners', mergeGeometries(fz), M.radEdge)
    }
    // the aft bulkhead of the AO (flat), round the aft docking unit
    add(G.aft, 'AO aft bulkhead', new T.RingGeometry(S6.dockA.r - 0.02, Bg.r + 0.002, 128).rotateX(Math.PI / 2), M.frame, [0, Bg.y0, 0])
    // the step from the small section down to the PkhO: an annular bulkhead
    add(G.pkho, 'RO / PkhO bulkhead', new T.RingGeometry(Pk.r - 0.01, Sm.r + 0.002, 96).rotateX(-Math.PI / 2), M.frame, [0, Sm.y1, 0])
  }
  // ===================================================================== aft: docking unit, ODU engines, thrusters
  {
    const g = G.aft, D = S6.dockA
    add(g, 'Aft docking unit (drogue, Igla, propellant ports)', lathe([[D.r, D.y1], [D.r, D.y0 + 0.12], [D.r - 0.05, D.y0]], 96), M.steel)
    add(g, 'Aft drogue (receiving cone)', lathe([[D.r - 0.05, D.y0 + 0.005], [0.12, D.y0 + 0.5]], 64), M.steel)
    for (let k = 0; k < 2; k++) { const [x, z] = polar(D.r - 0.13, 90 + 180 * k); add(g, 'Propellant transfer port', new T.CylinderGeometry(0.05, 0.05, 0.05, 16), M.dark, [x, D.y0 + 0.07, z]) }
    // two main engines (S5.79-family, 300 kgf) on ±x, 1.2 m off the axis [S MHH; MODEL offset]
    for (const s of [-1, 1]) {
      add(g, 'ODU main engine (300 kgf)', lathe([[0.2, Bg.y0 - 0.55], [0.15, Bg.y0 - 0.32], [0.07, Bg.y0 - 0.1], [0.09, Bg.y0]], 32), M.nozzle, [s * 1.2, 0, 0])
      add(g, 'ODU engine mount', new T.CylinderGeometry(0.14, 0.17, 0.08, 24), M.dark, [s * 1.2, Bg.y0 - 0.04, 0])
    }
    // four attitude-thruster clusters round the rim (32 x 14 kgf in all [S MHH])
    for (let k = 0; k < 4; k++) {
      const az = 45 + 90 * k
      const c = onHull(g, 'Attitude thruster cluster', new T.BoxGeometry(0.34, 0.22, 0.4), M.dark, 0.95, az, 0.1)
      for (const [dy, dz] of [[-0.06, -0.1], [-0.06, 0.1], [0.06, -0.1], [0.06, 0.1]]) {
        const n = add(c, 'Attitude thruster (14 kgf)', new T.CylinderGeometry(0.025, 0.04, 0.08, 10), M.nozzle, [dz, 0.14, dy])
        n.userData.k = k
      }
    }
    anchor('aftPort', g, 0.6, 0.35, 0.3)
    anchor('odu', g, 1.2, -0.3, 0.2)
  }
  // ===================================================================== PkhO and the forward port
  {
    const g = G.pkho, D = S6.dockF
    add(g, 'PkhO (transfer compartment)', lathe([[Pk.r, Sm.y1], [Pk.r, 12.9], [0.72, Pk.y1]], 96), M.hull)
    add(g, 'PkhO, inside', lathe([[Pk.r - 0.03, Sm.y1], [Pk.r - 0.03, 12.9], [0.69, Pk.y1]], 64), M.cabin)
    add(g, 'Forward docking unit', lathe([[0.72, Pk.y1], [D.r, Pk.y1 + 0.08], [D.r, D.y1 - 0.1], [D.r - 0.05, D.y1]], 96), M.steel)
    add(g, 'Forward drogue (receiving cone)', lathe([[D.r - 0.05, D.y1 - 0.005], [0.12, D.y1 - 0.5]], 64), M.steel)
    // the side EVA hatch (+x) and seven portholes [S BR, RC]
    // the EVA hatch (Ø 1.0 m) bent to the PkhO's Ø 2.0 m wall: the fixed frame ring on the hull, the cover on its own
    // hinge (forward edge, axis along z; hinge side MODEL) with a rim, a bolt circle and a handle
    {
      const R = Pk.r, yh = 12.2, rad = 0.5
      /** a point on the PkhO's +x wall at (y, z), lifted `l` off it, and the outward normal there */
      const onWall = (y, z, l = 0) => { const rr = R + l; return new T.Vector3(Math.sqrt(Math.max(0, rr * rr - z * z)), y, z) }
      const nrm = (p) => new T.Vector3(p.x, 0, p.z).normalize()
      const ringCurve = (r0, l) => new T.CatmullRomCurve3(Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2; return onWall(yh + Math.cos(a) * r0, Math.sin(a) * r0, l) }), true)
      add(g, 'EVA hatch frame ring', new T.TubeGeometry(ringCurve(rad + 0.05, 0.012), 96, 0.025, 8, true), M.frame)
      const at = onWall(yh + rad + 0.04, 0, 0.03)
      const hp = pivot(g, 'EVA_hatch', at.toArray(), [0, 0, 1])
      // the cover: a disc of rings x sectors laid on the wall 4.5 cm out
      const disc = new T.CircleGeometry(rad, 48)
      { const pos = disc.attributes.position; for (let i = 0; i < pos.count; i++) { const p = onWall(yh + pos.getX(i), pos.getY(i), 0.045); pos.setXYZ(i, p.x, p.y, p.z) } disc.computeVertexNormals() }
      const fix = (m) => { m.position.sub(at); return m }
      hp.add(fix(add(g, 'EVA hatch cover', disc, M.hatch)))
      hp.add(fix(add(g, 'EVA hatch cover rim', new T.TubeGeometry(ringCurve(rad, 0.025), 96, 0.025, 8, true), M.frame)))
      const bolts = []
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, p = onWall(yh + Math.cos(a) * (rad - 0.06), Math.sin(a) * (rad - 0.06), 0.045), n = nrm(p)
        bolts.push(new T.CylinderGeometry(0.014, 0.014, 0.014, 6).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, n)).translate(p.x + n.x * 0.004, p.y, p.z + n.z * 0.004))
      }
      hp.add(fix(add(g, 'EVA hatch bolts', mergeGeometries(bolts), M.dark)))
      const h0 = onWall(yh - 0.15, -0.12, 0.045), h1 = onWall(yh - 0.15, 0.12, 0.045)
      for (const p of [h0, h1]) hp.add(fix(tube(g, 'EVA hatch handle post', p.toArray(), p.clone().addScaledVector(nrm(p), 0.07).toArray(), 0.012, M.rail, 8)))
      hp.add(fix(tube(g, 'EVA hatch handle', h0.clone().addScaledVector(nrm(h0), 0.07).toArray(), h1.clone().addScaledVector(nrm(h1), 0.07).toArray(), 0.014, M.rail, 8)))
      // the hinge: a knuckle on the cover and its bracket on the hull frame
      hp.add(fix(add(g, 'EVA hatch hinge knuckle', new T.CylinderGeometry(0.025, 0.025, 0.3, 12).rotateX(Math.PI / 2), M.dark, at.toArray())))
      add(g, 'EVA hatch hinge bracket', new T.BoxGeometry(0.06, 0.06, 0.34), M.dark, onWall(yh + rad + 0.04, 0, 0.0).toArray())
    }
    for (let k = 0; k < 7; k++) {
      const az = 45 + k * 45, y = k % 2 ? 11.85 : 12.55
      onHull(g, 'PkhO porthole', new T.CylinderGeometry(0.08, 0.08, 0.03, 24), M.glass, y, az, 0.0)
      onHull(g, 'PkhO porthole frame', new T.TorusGeometry(0.09, 0.016, 8, 32).rotateX(Math.PI / 2), M.frame, y, az, 0.008)
    }
    // Igla antennas on the PkhO (MODEL): two masts with small dishes
    for (const az of [135, 225]) {
      const [x0, z0] = polar(Pk.r - 0.01, az), [x1, z1] = polar(Pk.r + 0.55, az)
      tube(g, 'Igla antenna mast', [x0, 12.6, z0], [x1, 12.85, z1], 0.025, M.frame, 8)
      const d = add(g, 'Igla dish', new T.SphereGeometry(0.2, 24, 8, 0, Math.PI * 2, 0, 0.75), M.white)
      const n = new T.Vector3(x1 - x0, 0.25, z1 - z0).normalize()
      d.quaternion.setFromUnitVectors(Y, n.clone().negate()); d.position.set(x1, 12.85, z1).addScaledVector(n, 0.195)
    }
    anchor('pkho', g, 0.75, 12.2, 0.5)
    anchor('fwdPort', g, 0.6, 14.1, 0.3)
    anchor('eva', g, Pk.r + 0.1, 12.2, 0.0)
  }
  // ===================================================================== outside fittings: handrails, Igla, lights,
  // docking targets, sensors. Photos show handrails along the PkhO to the EVA hatch and along the RO, Igla antennas at
  // both ends, approach lights and docking targets by both ports [E photos]; every position here is MODEL.
  {
    // handrail: posts 8 cm tall every ~0.6 m and the rail across their tops, at azimuth az from y0 to y1
    const rail = (g, az, y0, y1) => {
      const n = Math.max(2, Math.round((y1 - y0) / 0.6) + 1), r = hullR((y0 + y1) / 2)
      for (let i = 0; i < n; i++) onHull(g, 'Handrail post', new T.CylinderGeometry(0.011, 0.014, 0.085, 8), M.rail, y0 + (y1 - y0) * i / (n - 1), az, 0.04)
      const [x, z] = polar(r + 0.08, az)
      tube(g, 'Handrail', [x, y0 - 0.02, z], [x, y1 + 0.02, z], 0.015, M.rail, 10)
    }
    for (const az of [45, 135, 232, 315]) rail(G.hull, az, Bg.ao + 0.25, Bg.y1 - 0.25) // large RO (232: clear of a porthole)
    for (const az of [45, 135, 225, 315]) rail(G.hull, az, Sm.y0 + 0.2, Sm.y1 - 0.2) // small RO
    for (const az of [30, 330]) rail(G.pkho, az, Sm.y1 + 0.12, 12.8) // PkhO, either side of the EVA hatch
    for (const az of [100, 260]) rail(G.aft, az, 1.6, Bg.ao - 0.25) // AO

    // Igla at the aft end (for Progress and Soyuz at the aft port): two dishes on masts leaning aft, four omni rods
    const D = S6.dockA
    for (const az of [112, 248]) {
      const [x0, z0] = polar(Bg.r - 0.01, az), [x1, z1] = polar(Bg.r + 0.45, az)
      tube(G.aft, 'Igla antenna mast (aft)', [x0, 0.5, z0], [x1, 0.05, z1], 0.025, M.frame, 8)
      const d = add(G.aft, 'Igla dish (aft)', new T.SphereGeometry(0.2, 24, 8, 0, Math.PI * 2, 0, 0.75), M.white)
      const n = new T.Vector3(x1 - x0, -0.45, z1 - z0).normalize()
      d.quaternion.setFromUnitVectors(Y, n.clone().negate()); d.position.set(x1, 0.05, z1).addScaledVector(n, 0.195)
    }
    for (const az of [45, 135, 225, 315]) {
      const [x, z] = polar(1.85, az)
      add(G.aft, 'Igla omni antenna base', new T.CylinderGeometry(0.03, 0.04, 0.05, 10), M.dark, [x, Bg.y0 - 0.025, z])
      add(G.aft, 'Igla omni antenna rod', new T.CylinderGeometry(0.008, 0.008, 0.4, 6), M.white, [x, Bg.y0 - 0.25, z])
    }
    // approach lights: four on the aft bulkhead looking aft, four on the RO/PkhO step looking forward
    const light = (g, x, y, z, dir) => {
      add(g, 'Approach light housing', new T.CylinderGeometry(0.06, 0.07, 0.08, 16), M.dark, [x, y + dir * 0.04, z])
      add(g, 'Approach light lens', new T.CircleGeometry(0.048, 16).rotateX(dir < 0 ? Math.PI / 2 : -Math.PI / 2), M.lampLens, [x, y + dir * 0.0805, z])
    }
    for (const az of [20, 160, 200, 340]) { const [x, z] = polar(1.6, az); light(G.aft, x, Bg.y0, z, -1) }
    for (const az of [60, 120, 240, 300]) { const [x, z] = polar(1.25, az); light(G.pkho, x, Sm.y1, z, 1) }
    // docking targets (black disc, white cross, a standoff cross ahead of it) by each port, on the +z side
    const target = (g, x, yb, z, dir, len) => {
      tube(g, 'Docking target standoff', [x, yb, z], [x, yb + dir * len, z], 0.016, M.targetW, 8)
      const yd = yb + dir * (len - 0.18)
      add(g, 'Docking target disc', new T.CylinderGeometry(0.2, 0.2, 0.012, 32), M.targetB, [x, yd, z])
      for (const r of [0, Math.PI / 2]) add(g, 'Docking target cross (painted)', new T.BoxGeometry(0.34, 0.004, 0.03), M.targetW, [x, yd + dir * 0.007, z]).rotation.y = r
      for (const r of [0, Math.PI / 2]) add(g, 'Docking target standoff cross', new T.BoxGeometry(0.16, 0.02, 0.02), M.targetW, [x, yb + dir * len, z]).rotation.y = r
    }
    add(G.aft, 'Docking target base (aft)', new T.CylinderGeometry(0.08, 0.1, 0.03, 16), M.dark, [0, Bg.y0 - 0.015, 1.3])
    target(G.aft, 0, Bg.y0 - 0.03, 1.3, -1, 0.42)
    target(G.pkho, 0, 13.05, 0.9, 1, 0.9) // starts inside the PkhO's forward cone
    // sensors: an infrared horizon sensor looking down (-z side), a star / ion sensor pair on the large section
    onHull(G.hull, 'Infrared horizon sensor', new T.BoxGeometry(0.22, 0.16, 0.14), M.dark, 10.8, 285, 0.07)
    onHull(G.hull, 'Infrared horizon sensor window', new T.CylinderGeometry(0.045, 0.045, 0.02, 16), M.glass, 10.8, 285, 0.148)
    onHull(G.hull, 'Star sensor (MODEL)', new T.CylinderGeometry(0.07, 0.09, 0.2, 16), M.dark, 6.55, 0, 0.1)
    onHull(G.hull, 'Star sensor lens', new T.CylinderGeometry(0.05, 0.05, 0.02, 16), M.glass, 6.55, 0, 0.205)
    onHull(G.aft, 'Ion sensor', new T.BoxGeometry(0.16, 0.12, 0.1), M.dark, 3.4, 180, 0.05)
  }
  // ===================================================================== windows on the RO (≈20 [E])
  for (let k = 0; k < 14; k++) {
    const y = k < 6 ? 8.3 + (k % 3) * 1.0 : k < 10 ? 5.2 + (k % 2) * 0.9 : 2.0 + (k % 2) * 1.2
    let az = (k * 77 + 30) % 360
    // not under a radiator panel (they sit at 22.5 + 45 n on the large section): move to the gap between two
    if (y > Bg.ao && y < Bg.y1 && Math.abs(((az - 22.5) % 45 + 45) % 45 - 22.5) > 13) az = Math.round(az / 45) * 45
    if (Math.abs(az - 270) < 40 && y > 3.5 && y < 5.6) continue
    const gw = k < 10 ? G.hull : G.aft
    onHull(gw, 'RO porthole', new T.CylinderGeometry(0.09, 0.09, 0.03, 24), M.glass, y, az, 0.0)
    onHull(gw, 'RO porthole frame', new T.TorusGeometry(0.1, 0.018, 8, 32).rotateX(Math.PI / 2), M.frame, y, az, 0.006)
  }
  // ===================================================================== BST-1M: the cover on -z (opens on a hinge)
  const bstLid = new T.Group(); bstLid.name = 'BST-1M cover (hinged)'
  {
    const g = G.bst, b = S6.bst
    add(g, 'BST-1M cover ring', new T.TorusGeometry(b.r + 0.04, 0.04, 8, 64), M.frame, [0, b.y, -Bg.r - 0.03])
    bstLid.position.set(0, b.y + b.r + 0.05, -Bg.r - 0.06); g.add(bstLid)
    add(bstLid, 'BST-1M cover (Ø ≈1.7 m)', new T.CylinderGeometry(b.r + 0.06, b.r + 0.06, 0.06, 64).rotateX(Math.PI / 2), M.cover, [0, -b.r - 0.05, 0])
    add(bstLid, 'Cover hinge', new T.CylinderGeometry(0.04, 0.04, 0.5, 12).rotateZ(Math.PI / 2), M.dark, [0, 0, 0.01])
    add(g, 'Cover hinge bracket', new T.BoxGeometry(0.5, 0.06, 0.08), M.dark, [0, b.y + b.r + 0.05, -Bg.r - 0.025])
    // inside: the conical housing of the telescope, the 1.5 m mirror at its base [S MHH, RU-S6]
    add(G.inside, 'Science compartment (conical housing of the BST-1M)', lathe([[b.r - 0.01, -Bg.r + 0.02], [1.0, -0.2], [0.55, 1.4]].map(([r, z]) => [r, z]), 64), M.frame).rotateX(Math.PI / 2).position.set(0, b.y, 0)
    add(G.inside, 'BST-1M primary mirror (1.5 m)', new T.CylinderGeometry(0.75, 0.75, 0.08, 64).rotateX(Math.PI / 2), M.steel, [0, b.y, 0.67])
    anchor('bst', g, 0.5, b.y + 0.3, -Bg.r - 0.15)
  }
  // ===================================================================== solar arrays: ±x and +z, roots at y = 10
  const wings = []
  {
    const W = S6.wing
    for (const [az, name] of [[0, 'Solar array +x'], [180, 'Solar array -x'], [90, 'Solar array top (+z)']]) {
      const dir = new T.Vector3(Math.cos(az * D2R), 0, Math.sin(az * D2R))
      const base = dir.clone().multiplyScalar(Sm.r)
      // the rotary joint (motor, Sun sensor) on the hull, a boom to the array
      onHull(G.hull, 'Array drive (rotary joint)', new T.CylinderGeometry(0.18, 0.2, 0.25, 24), M.dark, W.y, az, 0.12)
      const mount = new T.Group(); mount.name = name; mount.position.set(base.x + dir.x * 0.25, W.y, base.z + dir.z * 0.25); G.hull.add(mount)
      mount.quaternion.setFromUnitVectors(Y, dir)
      const spin = new T.Group(); spin.name = `${name}, rotating`; mount.add(spin)
      add(spin, 'Array boom', new T.CylinderGeometry(0.05, 0.05, 0.5, 12), M.frame, [0, 0.25, 0])
      add(spin, 'Array cells (front)', new T.PlaneGeometry(W.W, W.L), M.cells, [0, 0.5 + W.L / 2, 0.012])
      add(spin, 'Array back panel', new T.BoxGeometry(W.W, W.L, 0.02), M.back, [0, 0.5 + W.L / 2, -0.008]) // 1 cm below the cells: 2 mm z-fought at film distances
      add(spin, 'Array frame spar', new T.BoxGeometry(0.08, W.L, 0.06), M.frame, [0, 0.5 + W.L / 2, -0.04])
      add(spin, 'Array root yoke', new T.BoxGeometry(W.W, 0.08, 0.08), M.frame, [0, 0.5, 0])
      // the back frame [E photos; spacing MODEL]: edge members and a cross member at every module joint (1.75 m)
      for (const s of [-1, 1]) add(spin, 'Array back edge member', new T.BoxGeometry(0.04, W.L, 0.04), M.frame, [s * (W.W / 2 - 0.02), 0.5 + W.L / 2, -0.03])
      for (let i = 1; i <= 4; i++) add(spin, 'Array back cross member', new T.BoxGeometry(W.W, 0.05, 0.035), M.frame, [0, 0.5 + Math.min(i * 1.75, W.L - 0.025), -0.0275])
      // the Sun sensor that steers the array (on the yoke, facing the cells' side) [S MHH: arrays track the Sun; place MODEL]
      add(spin, 'Array Sun sensor', new T.BoxGeometry(0.12, 0.07, 0.06), M.dark, [W.W / 2 - 0.2, 0.5, 0.07])
      add(spin, 'Array Sun sensor window', new T.BoxGeometry(0.07, 0.04, 0.006), M.glass, [W.W / 2 - 0.2, 0.5, 0.102])
      // the antennas at the tips [S MHH]
      add(spin, 'Tip antenna mast', new T.CylinderGeometry(0.02, 0.02, 0.5, 8), M.white, [W.W / 2 - 0.1, 0.5 + W.L + 0.25, 0])
      add(spin, 'Tip antenna dish', new T.CylinderGeometry(0.16, 0.05, 0.08, 20), M.white, [W.W / 2 - 0.1, 0.5 + W.L + 0.52, 0])
      wings.push(markPivot(spin, `array_${name}`))
      anchor(az === 90 ? 'wingTop' : az === 0 ? 'wingX' : 'wingNX', G.hull, ...base.clone().addScaledVector(dir, 3.5).add(new T.Vector3(0, W.y + 0.6, 0)).toArray())
    }
  }
  // ===================================================================== inside: intermediate chamber, Kristall, control post
  {
    const g = G.inside
    add(g, 'Intermediate chamber (PK)', new T.CylinderGeometry(0.65, 0.65, 1.5, 48, 1, true), M.frame, [0, Bg.y0 + 0.75, 0])
    add(g, 'PK forward bulkhead', new T.CircleGeometry(0.65, 48).rotateX(-Math.PI / 2), M.frame, [0, Bg.y0 + 1.5, 0])
    for (let k = 0; k < 4; k++) { const [x, z] = polar(0.65, 45 + 90 * k), [x1, z1] = polar(Bg.r - 0.03, 45 + 90 * k); tube(g, 'PK support strut', [x, Bg.y0 + 1.2, z], [x1, Bg.y0 + 1.2, z1], 0.04, M.frame, 8) }
    // floor: a deck across the big section, 1.2 m below the axis (-z); its edges reach the wall
    const fw = 2 * Math.sqrt((Bg.r - 0.03) ** 2 - 1.2 ** 2)
    add(g, 'Work compartment floor', new T.BoxGeometry(fw, Bg.y1 - Bg.ao - 0.2, 0.05), M.cabin, [0, (Bg.ao + Bg.y1) / 2, -1.2])
    add(g, 'Kristall furnace (materials processing)', new T.BoxGeometry(0.55, 0.5, 0.45), M.furnace, [0.8, Bg.ao + 0.6, -1.2 + 0.025 + 0.225])
    add(g, 'Kristall furnace door', new T.CylinderGeometry(0.12, 0.12, 0.03, 24).rotateZ(Math.PI / 2), M.dark, [0.8 - 0.29, Bg.ao + 0.6, -1.2 + 0.25])
    // the central control post at the small section's forward end, two seats
    add(g, 'Central control post (panels)', new T.BoxGeometry(1.6, 0.9, 0.15), M.dark, [0, Sm.y1 - 0.6, -Sm.r + 0.03 + 0.075 + 0.6]).rotation.x = -0.3
    add(g, 'Control post floor', new T.BoxGeometry(2 * Math.sqrt((Sm.r - 0.03) ** 2 - 0.9 ** 2), 2.6, 0.04), M.cabin, [0, Sm.y1 - 1.5, -0.9]).rotation.x = 0
    for (const s of [-1, 1]) add(g, 'Control-post seat', new T.BoxGeometry(0.45, 0.45, 0.5), M.seat, [s * 0.45, Sm.y1 - 1.4, -0.9 + 0.02 + 0.25])
    anchor('kristall', g, 0.8, Bg.ao + 0.9, -0.8)
    anchor('post', g, 0.3, Sm.y1 - 0.6, -0.5)
  }

  // inside-only surfaces: hidden when the outside is filmed (the export groups them under _cutaway_*)
  for (const g of [G.hull, G.aft, G.pkho]) for (const m of g.children) if (/, inside$/.test(m.name)) markCutaway(m)
  markCutaway(G.inside)
  const setWings = (deg) => { for (const w of wings) w.rotation.y = deg * D2R }
  markPivot(bstLid, 'BST-1M_cover')
  const setBst = (open) => { bstLid.rotation.x = open * 1.9 }
  finish(root, opts.finish)
  return { root, groups: G, wings, anchors, mat: M, setWings, setBst, hullR }
}
