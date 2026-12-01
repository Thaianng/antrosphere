// Mir (1986-2001) in its complete Shuttle-Mir configuration, shared by Antrosphere, the teardown pages and the GLB
// export (browser-safe: three.js only). Numbers and tags: scripts/crafts/MIR-FACTS.md. Metres.
//
// ---------------------------------------------------------------- frame
// +y = the station's long axis = Mir -X: from the Core module's aft port face (y = 0, where Kvant-1 docks) forward to
// the node's axial port face (y = 13.13). Kvant-1 and the Progress at its aft port lie at y < 0.
// +x = Mir +Y (Kvant-2's port; the side of the Core's dorsal array and of Kvant-1's Sofora girder),
// -x = Mir -Y (Spektr), +z = Mir +Z (Priroda), -z = Mir -Z (Kristall and the Docking Module; nadir at a shuttle docking).
// Right-handed (x = +Y, y = -X, z = +Z of Mir). glTF +Y up = the station's long axis, so in Unreal it stands on Kvant-1.
//
// ---------------------------------------------------------------- configurations (opts.year)
//  1998 (default; STS-89/91): Core, Kvant-1 (MCSA + the Russian STS-74 array, Sofora + VDU, Rapana), Kvant-2 (+Y),
//       Spektr (-Y, the array bent by Progress M-34 on 25 Jun 1997), Kristall (-Z, one collapsible array at ~60 %),
//       Docking Module on Kristall's axial APAS-89, Priroda (+Z), Soyuz TM at the node's axial port, Progress M at
//       Kvant-1's aft port.
//  1995 (STS-71, June 1995): Kristall on the node's axial port (its APAS faces forward for Atlantis), Spektr (-Y),
//       Kvant-2 (+Y), no Priroda, no Docking Module, Kvant-1 with the ex-Kristall array only, Soyuz TM-21 at Kvant-1.
//  Years between pick the documented state by date (Kristall moved to -Z 17 Jul 1995, DM Nov 1995, Priroda Apr 1996,
//  MCSA on Kvant-1 May 1996, Rapana extended Jun 1996, collision Jun 1997, STS-74 array on Kvant-1 Nov 1997).
//
// ---------------------------------------------------------------- export structure (pivots)
//  pivot_sep_<module> at each module's docking plane (its origin is on the interface, its local +y points out of the
//  node along the module); pivot_array_<module>_<side> at each array's drive (rotate about the pivot's own +y, the
//  array's long axis); pivot_damage_Spektr... the kink in the 1997 array; pivot_hatch_Kvant-2_EVA; pivot_Travers.
//  apas89(): our own APAS-89 (the shuttle builder had none when this was written): docking face at the origin, axis +y
//  (the mating side), body toward -y; opts.ring = capture-ring extension (m), opts.mat.
import * as T from 'three'
import { finish, blanketTex, markPivot, pivot, metresTex, paintPanelTex } from './finish.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const D2R = Math.PI / 180
const Y = new T.Vector3(0, 1, 0)

export const MIR = {
  // Core [S MHH: 13.13 x 4.15; AX: work compartment 7.67 m, node Ø 2.2 / 2.84 m]; the split along y is [E/M]
  core: { L: 13.13, rBig: 2.075, rSmall: 1.45, dock: 0.35, ao: 2.62, big1: 5.3, cone1: 6.5, small1: 10.29, neckR: 0.9, nodeC: 11.68, nodeR: 1.1, portD: 1.45, arrY: 7.6 },
  // TKS-derived modules: docking unit, front bulkhead, narrow section Ø 2.9, cone, wide section Ø 4.35 [S Ø 4.35; rest M]
  tks: { dock: 0.5, bulk: 0.8, narrow1: 3.4, cone1: 4.6, rN: 1.45, rW: 2.175, rDock: 0.65 },
  kvant: { L: 5.8, r: 2.075 }, // [S MHH]
  kvant2: { L: 13.73 }, // [S MHH]
  kristall: { L: 11.9 }, // [S RSW]
  spektr: { L: 14.4, press: 8.8 }, // [S MMC]
  priroda: { L: 12.0 }, // [S MMC]
  dm: { L: 4.7, r: 1.1 }, // [S MMC]
  soyuz: { L: 6.98 }, progress: { L: 7.23 }, // [S MHH]
}

// ------------------------------------------------------------ metres textures (uv1, physical scale; see finish.mjs)
const hasDOM = () => typeof document !== 'undefined'
const rngOf = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const hash2 = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h) }
function pnoise(u, v, nx, ny, s) {
  const x = u * nx, y = v * ny, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  const wx = (a) => ((a % nx) + nx) % nx, wy = (a) => ((a % ny) + ny) % ny
  const a = hash2(wx(xi), wy(yi), s), b = hash2(wx(xi + 1), wy(yi), s), c = hash2(wx(xi), wy(yi + 1), s), d = hash2(wx(xi + 1), wy(yi + 1), s)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}
const pfbm = (u, v, nx, ny, oct, s) => { let h = 0, amp = 0.5, tot = 0; for (let o = 0; o < oct; o++) { h += amp * pnoise(u, v, nx << o, ny << o, s + 13 * o); tot += amp; amp *= 0.5 } return h / tot }
const rgb = (hex, k = 1, a = 1) => { const c = {}; new T.Color(hex).getRGB(c, T.SRGBColorSpace); return `rgba(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0},${a})` }
function mtex(W, H, tileM, draw) {
  if (!hasDOM()) return null
  const c = document.createElement('canvas'); c.width = W; c.height = H
  draw(c.getContext('2d'), W, H)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return metresTex(t, tileM)
}
function grime(g, W, H, seed, k = 0.08, nx = 3, ny = 3) {
  const img = g.getImageData(0, 0, W, H), d = img.data
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const f = 1 + k * (pfbm(x / W, y / H, nx, ny, 3, seed) - 0.5) * 2 + 0.035 * (hash2(x, y, seed) - 0.5)
    const o = (y * W + x) * 4
    d[o] *= f; d[o + 1] *= f; d[o + 2] *= f
  }
  g.putImageData(img, 0, 0)
}
// Rigid-panel Russian arrays (Core, Kvant-2, Spektr, Soyuz/Progress) [E, photos]: dark blue cells ~2 x 4 cm in
// sub-modules of 0.5 x 0.5 m with silver busbars and a light gap between sub-modules. One tile = 1 x 1 m.
function cellsRigidTex() {
  return mtex(1024, 1024, [1, 1], (g, W, H) => {
    const r = rngOf(911), px = W, cw = 0.02 * px, ch = 0.04 * px
    g.fillStyle = '#8e969d'; g.fillRect(0, 0, W, H)
    for (const [mx, my] of [[0, 0], [W / 2, 0], [0, H / 2], [W / 2, H / 2]]) {
      const m0 = 5, tone = 0.9 + 0.2 * r(), mw = W / 2, mh = H / 2
      g.fillStyle = rgb('#101a33', tone); g.fillRect(mx + m0, my + m0, mw - 2 * m0, mh - 2 * m0)
      for (let y = my + m0 + 1; y + ch <= my + mh - m0; y += ch + 1.3)
        for (let x = mx + m0 + 1; x + cw <= mx + mw - m0; x += cw + 1.3) {
          g.fillStyle = rgb(r() < 0.5 ? '#1b2b52' : '#172447', tone * (0.86 + 0.28 * r())); g.fillRect(x, y, cw, ch)
          g.fillStyle = 'rgba(190,200,215,0.16)'; g.fillRect(x, y + ch * 0.5, cw, 0.8) // the grid finger
        }
      g.fillStyle = '#b1b9c1'; g.fillRect(mx + m0, my + mh / 2 - 2, mw - 2 * m0, 4)
    }
    grime(g, W, H, 23, 0.06)
  })
}
// Collapsible blanket arrays (Kristall's, the STS-74 array, the MCSA's Russian frame): panels 0.436 m long [S MCSA:
// 42 segments over 18.3 m], hinge lines between panels, cells ~4 x 6 cm in two strings across. One tile = 0.9 m across x
// 2 panels (0.872 m) along the array.
const FLEX_SEG = 18.3 / 42
function cellsFlexTex() {
  return mtex(1024, 992, [0.9, 2 * FLEX_SEG], (g, W, H) => {
    const r = rngOf(1301), pu = W / 0.9, pv = H / (2 * FLEX_SEG), cw = 0.04 * pu, ch = 0.06 * pv
    g.fillStyle = '#7f878e'; g.fillRect(0, 0, W, H)
    for (const y0 of [0, H / 2]) {
      const tone = 0.9 + 0.2 * r()
      g.fillStyle = rgb('#14203d', tone); g.fillRect(0, y0 + 7, W, H / 2 - 14)
      for (let y = y0 + 9; y + ch <= y0 + H / 2 - 8; y += ch + 1.5)
        for (let x = 1; x + cw <= W; x += cw + 1.5) {
          g.fillStyle = rgb(r() < 0.5 ? '#1d2e55' : '#192849', tone * (0.86 + 0.28 * r())); g.fillRect(x, y, cw, ch)
          for (let k = 1; k < 4; k++) { g.fillStyle = 'rgba(200,205,215,0.13)'; g.fillRect(x + cw * k / 4, y, 0.8, ch) }
        }
      // hinge line: a dark gap, a silver hinge strip
      g.fillStyle = '#2a2c2f'; g.fillRect(0, y0, W, 4)
      g.fillStyle = '#b8bec4'; g.fillRect(0, y0 + 4, W, 3)
      g.fillStyle = '#b8bec4'; g.fillRect(0, y0 + H / 2 - 7, W, 3)
    }
    grime(g, W, H, 31, 0.05)
  })
}
// Array backs [E]: light grey glass-cloth substrate, the cell grid printing through, harness runs. 1 x 1 m.
function arrayBackTex() {
  return mtex(1024, 1024, [1, 1], (g, W, H) => {
    const r = rngOf(733)
    g.fillStyle = '#a3a59f'; g.fillRect(0, 0, W, H)
    for (let y = 0; y < H; y += 3) { g.fillStyle = `rgba(0,0,0,${0.02 + 0.02 * r()})`; g.fillRect(0, y, W, 1) }
    for (let x = 0; x < W; x += 3) { g.fillStyle = `rgba(255,255,255,${0.02 + 0.02 * r()})`; g.fillRect(x, 0, 1, H) }
    g.fillStyle = 'rgba(70,72,66,0.10)'
    for (let x = 6; x < W; x += 21.3) g.fillRect(x, 0, 1, H)
    for (let y = 6; y < H; y += 42.3) g.fillRect(0, y, W, 1)
    for (const bx of [W * 0.25, W * 0.75]) {
      g.strokeStyle = '#4a3f33'; g.lineWidth = 6; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx, H); g.stroke()
      for (let y = 0; y < H; y += 120) { g.fillStyle = '#e8e6de'; g.fillRect(bx - 5, y, 10, 3) }
    }
    grime(g, W, H, 29, 0.07)
  })
}
// Module wide sections [E, photos 1995-98]: off-white screen-vacuum blankets in gores 0.5-0.9 m wide round the hull,
// held by stitched bands at a 0.27-0.36 m pitch, puckered between bands, weathered to grey-beige in patches.
// One tile = a third of the Ø 4.35 m circumference (4.555 m) x 3.3 m.
const BAND_TILE = [Math.PI * 2 * 2.175 / 3, 3.3]
function bandTex() {
  return mtex(1536, 1112, BAND_TILE, (g, W, H) => {
    const r = rngOf(4421), pu = W / BAND_TILE[0], pv = H / BAND_TILE[1]
    g.fillStyle = '#d8d7cf'; g.fillRect(0, 0, W, H)
    const gores = []
    for (let x = 0; x < W;) { const w = Math.min(W - x, (0.5 + 0.4 * r()) * pu); gores.push([x, w]); x += w }
    if (gores.length > 1 && gores.at(-1)[1] < 0.3 * pu) { const l = gores.pop(); gores.at(-1)[1] += l[1] }
    for (const [x, w] of gores) { g.fillStyle = rgb(r() < 0.5 ? '#dcdbd3' : '#d3d1c6', 0.95 + 0.07 * r()); g.fillRect(x, 0, w, H) }
    const ribs = [0]
    for (let y = 0; ;) { y += (0.27 + 0.09 * r()) * pv; if (y > H - 0.2 * pv) break; ribs.push(y) }
    ribs.push(H)
    for (let i = 0; i + 1 < ribs.length; i++) {
      const y0 = ribs[i], y1 = ribs[i + 1]
      const gr = g.createLinearGradient(0, y0, 0, y1)
      gr.addColorStop(0, 'rgba(60,58,50,0.14)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.05)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(60,58,50,0.17)')
      g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0)
    }
    const bw = 0.03 * pv
    for (const y of ribs.slice(0, -1)) {
      g.fillStyle = 'rgba(120,118,108,0.5)'; g.fillRect(0, y - bw / 2, W, bw)
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, y - bw / 2, W, 1.5)
      g.fillStyle = 'rgba(40,40,34,0.3)'; g.fillRect(0, y + bw / 2, W, 2)
      g.fillStyle = 'rgba(60,58,50,0.45)'
      for (let x = r() * 7; x < W; x += 7) { g.fillRect(x, y - bw / 2 + 2, 3, 1.1); g.fillRect(x, y + bw / 2 - 3, 3, 1.1) }
    }
    for (const [x] of gores) {
      g.fillStyle = 'rgba(60,58,50,0.4)'; g.fillRect(x - 1, 0, 2.5, H)
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 1.5, 0, 1, H)
      g.fillStyle = 'rgba(60,58,50,0.35)'
      for (let y = r() * 7; y < H; y += 7) { g.fillRect(x - 5, y, 1.1, 3); g.fillRect(x + 4, y, 1.1, 3) }
    }
    // weathering: yellow-grey stains (UV, outgassing), a few tape patches
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = r() * H, rad = (0.2 + 0.6 * r()) * pu
      const gr = g.createRadialGradient(x, y, 0, x, y, rad)
      gr.addColorStop(0, `rgba(150,135,95,${0.05 + 0.07 * r()})`); gr.addColorStop(1, 'rgba(150,135,95,0)')
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(235,234,226,0.9)'; g.fillRect(r() * W, r() * H, (0.1 + 0.25 * r()) * pu, 0.05 * pv) }
    for (let i = 0; i < 180; i++) {
      const x = r() * W, y = r() * H, a = r() * Math.PI, L = (0.05 + 0.2 * r()) * pu
      g.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + 0.04 * r()})`; g.lineWidth = 1 + 2 * r()
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.5) * L / 2, y + Math.sin(a + 0.5) * L / 2, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke()
    }
    grime(g, W, H, 59, 0.08, 4, 3)
  })
}

export const MIR_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const tx = (t, tint, flat) => (t ? { map: t, color: tint } : { color: flat })
  const quilt = hasDOM() ? blanketTex({ base: '#dad9d1', seed: 83, tileM: 1.0 }) : null
  const band = bandTex(), cellsR = cellsRigidTex(), cellsF = cellsFlexTex(), back = arrayBackTex()
  const radT = paintPanelTex({ base: '#dcded7', panelW: 0.5, panelH: 0.62, seam: 0.5, rivetPitch: 0.06, grime: 0.5, streaks: 0.3, tone: 0.03, seed: 91, tileM: 1.24 })
  const cloth = (m) => { m.userData.kind = 'cloth'; return m }
  return {
    quilt: cloth(std('Insulation blanket (off-white, quilted)', 0, 0.88, 0, { ...tx(quilt, 0xffffff, 0xdad9d1), side: T.DoubleSide })),
    band: cloth(std('Insulation blanket (off-white, banded)', 0, 0.88, 0, { ...tx(band, 0xffffff, 0xd8d7cf), side: T.DoubleSide })),
    // the same cloth maps tinted: Kvant-1's darker gold-beige blankets, the Core's aft compartment greyer [E photos]
    kvant: cloth(std('Insulation blanket (Kvant-1, gold-beige, banded)', 0, 0.85, 0, { ...tx(band, 0xd9c69a, 0xc4b38a), side: T.DoubleSide })),
    aft: cloth(std('Insulation blanket (Core aft, grey, banded)', 0, 0.88, 0, { ...tx(band, 0xc9cac4, 0xb9bab3), side: T.DoubleSide })),
    khaki: cloth(std('Insulation blanket (Soyuz/Progress, khaki, quilted)', 0, 0.9, 0, { ...tx(quilt, 0x8e8d6c, 0x7a7a5c), side: T.DoubleSide })),
    rad: std('Radiator panel (white paint)', 0, 0.5, 0.05, tx(radT, 0xffffff, 0xdcded7)),
    radEdge: std('Radiator panel frame (grey paint)', 0x9a9d96, 0.55, 0.3),
    rail: std('Handrail (light grey paint)', 0xc9cbc4, 0.45, 0.2),
    dark: std('Black hardware', 0x232427, 0.55, 0.3),
    steel: std('Docking steel', 0xc3c6c9, 0.3, 0.9, { side: T.DoubleSide }),
    frame: std('Aluminium frame', 0xa9adb0, 0.4, 0.8, { side: T.DoubleSide }),
    truss: std('Truss aluminium (Sofora, Rapana, array masts)', 0xb5b8ba, 0.38, 0.85),
    nozzle: std('Nozzle', 0x4d4a46, 0.45, 0.8, { side: T.DoubleSide }),
    white: std('White paint (antennas)', 0xeeeee9, 0.5, 0.05, { side: T.DoubleSide }),
    grey: std('Light grey paint (boxes, canisters)', 0xbfc1bb, 0.6, 0.1),
    glass: std('Window glass', 0x1d2a33, 0.08, 0.2, { emissive: 0x05090c }),
    hatch: std('Hatch cover (grey paint)', 0x8d8f86, 0.6, 0.1),
    cellsR: std('Solar array front (cells, rigid panels)', 0, 0.3, 0.5, tx(cellsR, 0xffffff, 0x172447)),
    cellsF: std('Solar array front (cells, collapsible blanket)', 0, 0.3, 0.5, tx(cellsF, 0xffffff, 0x19284a)),
    // the MCSA: US silicon cells on the Russian frame [S MMC]; same blanket layout, a blacker blue [E]
    cellsUS: std('Solar array front (cells, MCSA US silicon)', 0, 0.28, 0.5, tx(cellsF, 0xb4bccc, 0x121a30)),
    back: cloth(std('Solar array back (substrate, harness)', 0, 0.7, 0.15, tx(back, 0xffffff, 0xa3a59f))),
    shield: std('Soyuz SA heat shield (ablative)', 0x3a2e26, 0.85, 0.05, { side: T.DoubleSide }),
    skirt: std('PAO skirt (light grey paint)', 0xc6c8c4, 0.55, 0.1, { side: T.DoubleSide }),
    radar: std('Travers SAR antenna face (white paint)', 0xe4e4de, 0.55, 0.1),
  }
}

// ------------------------------------------------------------ geometry helpers (all return geometries in a local frame)
const dirAz = (az) => new T.Vector3(Math.cos(az * D2R), 0, Math.sin(az * D2R))
/** geo's +y turned to the outward normal at azimuth az (from +x toward +z), placed at radius r + lift, height s */
function onSurf(geo, r, s, az, lift = 0, spin = 0) {
  const n = dirAz(az)
  const q = new T.Quaternion().setFromUnitVectors(Y, n)
  if (spin) q.multiply(new T.Quaternion().setFromAxisAngle(Y, spin))
  return geo.applyMatrix4(new T.Matrix4().compose(n.clone().multiplyScalar(r + lift).setY(s), q, new T.Vector3(1, 1, 1)))
}
function tubeGeo(a, b, r, sides = 8) {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
  const g = new T.CylinderGeometry(r, r, d.length(), sides)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, d.normalize()))
  return g.translate(...A.add(B).multiplyScalar(0.5).toArray())
}
const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
const ring = (r0, r1, y, seg = 96, up = true) => new T.RingGeometry(r0, r1, seg).rotateX(up ? -Math.PI / 2 : Math.PI / 2).translate(0, y, 0)
const torus = (R, r, y, seg = 96) => new T.TorusGeometry(R, r, 8, seg).rotateX(Math.PI / 2).translate(0, y, 0)
/** a quaternion turning local +y to yDir and local +z toward zHint */
function basisQ(yDir, zHint) {
  const y = yDir.clone().normalize()
  const z = zHint.clone().addScaledVector(y, -zHint.dot(y)).normalize()
  const x = new T.Vector3().crossVectors(y, z)
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
}
function mesh(g, name, geo, mat, at = null) {
  const m = new T.Mesh(Array.isArray(geo) ? mergeGeometries(geo) : geo, mat)
  m.name = name
  if (at) m.position.set(...at)
  g.add(m)
  return m
}
/** handrails along a body of revolution: posts every ~0.6 m and the rail on top, at each azimuth, s0 -> s1 */
function railGeos(out, rOf, azs, s0, s1) {
  for (const az of azs) {
    const n = Math.max(2, Math.round((s1 - s0) / 0.6) + 1)
    for (let i = 0; i < n; i++) { const s = s0 + (s1 - s0) * i / (n - 1); out.push(onSurf(new T.CylinderGeometry(0.011, 0.014, 0.085, 6), rOf(s), s, az, 0.04)) }
    const r = rOf((s0 + s1) / 2), d = dirAz(az)
    out.push(tubeGeo([d.x * (r + 0.08), s0 - 0.02, d.z * (r + 0.08)], [d.x * (r + 0.08), s1 + 0.02, d.z * (r + 0.08)], 0.015, 8))
  }
  return out
}
/** radiator panels on a cylinder of radius R from s0 to s1, w metres wide, at each azimuth: [skins], [frames] */
function radiatorGeos(R, s0, s1, azs, w = 0.55) {
  const skins = [], frames = []
  const rO = R + 0.04, H = s1 - s0, sy = (s0 + s1) / 2, aw = w / R
  for (const az of azs) {
    const th0 = (90 - az) * D2R - aw / 2
    skins.push(new T.CylinderGeometry(rO, rO, H, 12, 1, true, th0, aw).translate(0, sy, 0))
    for (const th of [th0, th0 + aw]) frames.push(new T.BoxGeometry(0.012, H, 0.05).rotateY(th).translate(Math.sin(th) * (R + 0.018), sy, Math.cos(th) * (R + 0.018)))
    for (const y of [s0, s1]) frames.push(new T.RingGeometry(R - 0.005, rO + 0.006, 12, 1, az * D2R - aw / 2, aw).rotateX(Math.PI / 2).translate(0, y, 0))
    for (const th of [th0 + 0.03 / rO, th0 + aw - 0.03 / rO])
      for (let y = s0 + 0.1; y < s1 - 0.05; y += 0.25) frames.push(new T.CylinderGeometry(0.011, 0.013, 0.008, 8).rotateZ(-Math.PI / 2).rotateY(th - Math.PI / 2).translate(Math.sin(th) * (rO + 0.003), y, Math.cos(th) * (rO + 0.003)))
  }
  return { skins, frames }
}
/** a truss along +y from 0 to L: n-sided (3 or 4), side a, bays of length bay; longerons r, battens and diagonals rb */
function trussGeos(L, a, bay, sides = 4, r = 0.02, rb = 0.012) {
  const out = [], R = a / (2 * Math.sin(Math.PI / sides))
  const P = (k, y) => { const t = (k / sides) * Math.PI * 2 + Math.PI / sides; return [Math.cos(t) * R, y, Math.sin(t) * R] }
  for (let k = 0; k < sides; k++) out.push(tubeGeo(P(k, 0), P(k, L), r, 6))
  const nb = Math.max(1, Math.round(L / bay)), b = L / nb
  for (let i = 0; i <= nb; i++) for (let k = 0; k < sides; k++) out.push(tubeGeo(P(k, i * b), P(k + 1, i * b), rb, 5))
  for (let i = 0; i < nb; i++) for (let k = 0; k < sides; k++) out.push(tubeGeo(P(k, i * b), P(k + 1, (i + 1) * b), rb * 0.8, 5))
  return out
}

// ------------------------------------------------------------ APAS-89
/**
 * APAS-89 androgynous peripheral docking unit [S MMC: identical units on both ends of the DM; dimensions E: structural
 * ring Ø ≈1.55 m, transfer hatch Ø 0.8 m, three guide petals]. Docking face at the origin, axis +y; body toward -y.
 * opts: ring (capture ring extension, m; 0 = retracted), mat (MIR_MAT), name, spin (rad about y).
 */
export function apas89(opts = {}) {
  const M = opts.mat ?? MIR_MAT()
  const g = new T.Group(); g.name = opts.name ?? 'APAS-89'
  if (opts.spin) g.rotation.y = opts.spin
  const ext = opts.ring ?? 0
  // the body: structural ring and its base flange, bolted to the module at y = -0.45
  mesh(g, 'APAS body (structural ring)', lathe([[0.62, -0.45], [0.8, -0.45], [0.8, -0.2], [0.76, -0.12], [0.6, -0.12], [0.6, -0.45]], 64), M.steel)
  mesh(g, 'APAS hatch (Ø 0.8 m)', new T.CircleGeometry(0.4, 40).rotateX(-Math.PI / 2).translate(0, -0.3, 0), M.hatch)
  mesh(g, 'APAS transfer tunnel', new T.CylinderGeometry(0.6, 0.6, 0.15, 48, 1, true).translate(0, -0.375, 0), M.frame)
  mesh(g, 'APAS tunnel floor', ring(0.4, 0.6, -0.3, 48), M.frame)
  // twelve structural hooks round the structural ring face, guide pins and sockets
  const hooks = []
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; hooks.push(new T.BoxGeometry(0.1, 0.07, 0.06).rotateY(-a).translate(Math.cos(a) * 0.7, -0.085, Math.sin(a) * 0.7)) }
  for (let i = 0; i < 2; i++) { const a = (i * 180 + 30) * D2R; hooks.push(new T.CylinderGeometry(0.02, 0.025, 0.1, 10).translate(Math.cos(a) * 0.66, -0.07, Math.sin(a) * 0.66)); hooks.push(new T.CylinderGeometry(0.035, 0.035, 0.03, 12).translate(Math.cos(a + Math.PI / 2) * 0.66, -0.105, Math.sin(a + Math.PI / 2) * 0.66)) }
  mesh(g, 'APAS structural hooks, guide pins and sockets', hooks, M.dark)
  // the capture ring on six actuators, with three petals leaning inward
  const cap = new T.Group(); cap.name = 'APAS capture ring'; cap.position.y = ext; g.add(cap)
  mesh(cap, 'APAS capture ring', lathe([[0.56, -0.06], [0.74, -0.06], [0.74, 0], [0.56, 0]], 64), M.steel)
  const pet = []
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2
    const sh = new T.Shape(); sh.moveTo(-0.32, 0); sh.lineTo(0.32, 0); sh.lineTo(0.09, 0.3); sh.lineTo(-0.09, 0.3); sh.closePath()
    const hole = new T.Path(); hole.moveTo(-0.17, 0.05); hole.lineTo(0.17, 0.05); hole.lineTo(0.05, 0.22); hole.lineTo(-0.05, 0.22); hole.closePath(); sh.holes.push(hole)
    const p = new T.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false })
    p.translate(0, 0, -0.0125).rotateX(-0.25).rotateY(-a - Math.PI / 2).translate(Math.cos(a) * 0.68, -0.005, Math.sin(a) * 0.68)
    pet.push(p)
  }
  mesh(cap, 'APAS guide petals', pet, M.steel)
  const act = []
  for (let k = 0; k < 6; k++) { const a = (k / 6 + 1 / 12) * Math.PI * 2; act.push(tubeGeo([Math.cos(a) * 0.66, -0.13 - ext, Math.sin(a) * 0.66], [Math.cos(a) * 0.66, -0.055, Math.sin(a) * 0.66], 0.022, 8)) }
  mesh(cap, 'APAS ring actuators (ball screws)', act, M.frame)
  return g
}

// ------------------------------------------------------------ arrays
/** a pivot at `at` (parent space) whose +y = dir, +z toward face */
function placed(parent, name, at, dir, face) {
  const p = pivot(parent, name, at, dir.toArray())
  p.quaternion.copy(basisQ(dir, face))
  return p
}
/**
 * Rigid-panel wing: drive, boom, yoke, nPan panels (cells on +z, back, frame) out to y = boom + L.
 * damage: {at (panel index), angle (rad), missing: [panel indices without cells]}
 */
function rigidWing(M, parent, name, at, dir, face, { L, W, nPan, boom = 0.5, gap = 0.035, damage = null, rHull = 2 }) {
  const p = placed(parent, `array_${name}`, at, dir, face)
  // the drive sits on the hull: a saddle 0.16 m radius whose base reaches down to the curved skin
  const sag = rHull - Math.sqrt(Math.max(0, rHull * rHull - 0.2 * 0.2))
  mesh(p, `${name} array drive`, new T.CylinderGeometry(0.16, 0.2, 0.22 + sag, 20).translate(0, (0.22 - sag) / 2, 0), M.dark)
  mesh(p, `${name} array boom`, new T.CylinderGeometry(0.05, 0.05, boom - 0.2, 12).translate(0, 0.2 + (boom - 0.2) / 2, 0), M.frame)
  const y0 = boom + 0.04, h = (L - gap * (nPan - 1)) / nPan
  const sets = [{ g: p, fronts: [], backs: [], frames: [], y0: 0 }]
  if (damage) {
    const yk = y0 + damage.at * (h + gap) - gap / 2
    const dp = pivot(p, `damage_${name}`, [0, yk, 0], [1, 0, 0])
    dp.rotation.x = damage.angle; dp.rotation.z = damage.twist ?? 0
    sets.push({ g: dp, fronts: [], backs: [], frames: [], y0: yk })
  }
  const set = (j) => sets[damage && j >= damage.at ? 1 : 0]
  sets[0].frames.push(new T.BoxGeometry(W, 0.08, 0.08).translate(0, boom, 0))
  for (let j = 0; j < nPan; j++) {
    const S = set(j), yc = y0 + j * (h + gap) + h / 2 - S.y0
    if (!(damage?.missing ?? []).includes(j)) S.fronts.push(new T.PlaneGeometry(W - 0.04, h - 0.02).translate(0, yc, 0.013))
    S.backs.push(new T.BoxGeometry(W, h, 0.02).translate(0, yc, 0))
    // spar and edge members per panel (so a kinked outer part carries its own), cross members over the gaps
    S.frames.push(new T.BoxGeometry(0.08, h + gap, 0.06).translate(0, yc, -0.04))
    for (const s of [-1, 1]) S.frames.push(new T.BoxGeometry(0.04, h + gap, 0.04).translate(s * (W / 2 - 0.02), yc, -0.03))
    if (j < nPan - 1 && !(damage && j === damage.at - 1)) S.frames.push(new T.BoxGeometry(W, gap + 0.03, 0.035).translate(0, yc + h / 2 + gap / 2, -0.0275))
  }
  if (damage) for (const j of damage.missing ?? []) sets[1].frames.push(new T.BoxGeometry(W * 0.3, 0.012, 0.012).rotateZ(0.6).translate(-W * 0.2, y0 + j * (h + gap) + h * 0.45 - sets[1].y0, 0.016)) // torn cell strings
  for (const S of sets) {
    if (S.fronts.length) mesh(S.g, `${name} array cells`, S.fronts, M.cellsR)
    mesh(S.g, `${name} array panel backs`, S.backs, M.back)
    mesh(S.g, `${name} array frame`, S.frames, M.frame)
  }
  return p
}
/**
 * Collapsible blanket wing (Kristall type, the STS-74 array, the MCSA): drive, canister, a triangular lattice mast and
 * the blanket of hinged panels out to the tip bar. ext 0..1: how far it is out.
 */
function flexWing(M, parent, name, at, dir, face, { L, W, ext = 1, cells, rHull = 2.075 }) {
  const p = placed(parent, `array_${name}`, at, dir, face)
  const sag = rHull - Math.sqrt(Math.max(0, rHull * rHull - 0.18 * 0.18))
  mesh(p, `${name} array drive`, new T.CylinderGeometry(0.14, 0.18, 0.25 + sag, 20).translate(0, (0.25 - sag) / 2, 0), M.dark)
  mesh(p, `${name} array canister`, new T.BoxGeometry(W + 0.2, 0.5, 0.55).translate(0, 0.5, -0.025), M.grey)
  const Ld = Math.max(0.5, L * ext - 0.87)
  mesh(p, `${name} array blanket back`, new T.BoxGeometry(W, Ld, 0.012).translate(0, 0.75 + Ld / 2, 0.05), M.back)
  mesh(p, `${name} array cells`, new T.PlaneGeometry(W - 0.03, Ld - 0.02).translate(0, 0.75 + Ld / 2, 0.058), cells)
  mesh(p, `${name} array mast`, trussGeos(Ld, 0.26, 0.32, 3, 0.012, 0.007).map((g) => g.translate(0, 0.75, -0.15)), M.truss)
  mesh(p, `${name} array tip bar`, new T.BoxGeometry(W + 0.1, 0.12, 0.45).translate(0, 0.75 + Ld + 0.06, -0.05), M.grey)
  // tension cables canister -> tip at both edges
  mesh(p, `${name} array edge cables`, [-1, 1].map((s) => tubeGeo([s * (W / 2 + 0.04), 0.74, 0.05], [s * (W / 2 + 0.04), 0.76 + Ld, 0.05], 0.004, 4)), M.steel)
  return p
}

// ------------------------------------------------------------ the TKS-derived module hull (Kvant-2, Kristall, Spektr, Priroda)
/** s = 0 at the docking face, +s outward. Builds the docking unit, front bulkhead, narrow section, cone and the wide
 * section to sW1. Returns r(s) for the part built. */
function tksHull(M, g, name, sW1, wideMat) {
  const K = MIR.tks
  mesh(g, `${name} active docking unit (probe)`, lathe([[K.rDock - 0.05, 0], [K.rDock, 0.06], [K.rDock, K.dock]], 64), M.steel)
  mesh(g, `${name} docking probe`, lathe([[0, -0.36], [0.05, -0.34], [0.06, -0.2], [0.08, 0.0], [0.25, 0.08], [0.62, 0.1]], 32), M.steel)
  mesh(g, `${name} front bulkhead`, lathe([[K.rDock, K.dock], [K.rN - 0.1, K.bulk - 0.06], [K.rN, K.bulk]], 96), M.quilt)
  mesh(g, `${name} narrow section (Ø 2.9 m)`, new T.CylinderGeometry(K.rN, K.rN, K.narrow1 - K.bulk, 128, 1, true).translate(0, (K.bulk + K.narrow1) / 2, 0), M.quilt)
  mesh(g, `${name} cone`, new T.CylinderGeometry(K.rW, K.rN, K.cone1 - K.narrow1, 128, 1, true).translate(0, (K.narrow1 + K.cone1) / 2, 0), M.quilt)
  mesh(g, `${name} wide section (Ø 4.35 m)`, new T.CylinderGeometry(K.rW, K.rW, sW1 - K.cone1, 160, 1, true).translate(0, (K.cone1 + sW1) / 2, 0), wideMat ?? M.band)
  mesh(g, `${name} frame rings`, [K.bulk, K.narrow1, K.cone1, sW1].map((y) => torus((y < K.narrow1 + 0.01 ? K.rN : K.rW) + 0.004, 0.022, y, 128)), M.frame)
  return (s) => s < K.dock ? K.rDock : s < K.bulk ? K.rDock + (K.rN - K.rDock) * (s - K.dock) / (K.bulk - K.dock) : s <= K.narrow1 ? K.rN : s <= K.cone1 ? K.rN + (K.rW - K.rN) * (s - K.narrow1) / (K.cone1 - K.narrow1) : K.rW
}
/** the Lyappa arm (moves the module from the axial to its lateral port) [S MHH] and a Kurs antenna boom [E/M] */
function tksFittings(M, g, name, rOf, { lyappaAz = 180, kursAz = 315 } = {}) {
  const K = MIR.tks
  const d = dirAz(lyappaAz), r = K.rN
  const arm = [onSurf(new T.BoxGeometry(0.3, 0.2, 0.3), r, 1.3, lyappaAz, 0.09)]
  arm.push(tubeGeo([d.x * (r + 0.2), 1.3, d.z * (r + 0.2)], [d.x * (r + 0.45), 0.35, d.z * (r + 0.45)], 0.05, 10))
  arm.push(new T.SphereGeometry(0.07, 12, 8).translate(d.x * (r + 0.45), 0.35, d.z * (r + 0.45)))
  arm.push(tubeGeo([d.x * (r + 0.45), 0.35, d.z * (r + 0.45)], [d.x * (r + 0.3), 0.08, d.z * (r + 0.3)], 0.04, 10))
  arm.push(new T.BoxGeometry(0.16, 0.1, 0.16).translate(d.x * (r + 0.29), 0.04, d.z * (r + 0.29)))
  mesh(g, `${name} Lyappa arm`, arm, M.frame)
  const k = dirAz(kursAz), s = 2.3
  const kurs = [onSurf(new T.CylinderGeometry(0.08, 0.1, 0.08, 12), rOf(s), s, kursAz, 0.04)]
  kurs.push(tubeGeo([k.x * (rOf(s) + 0.07), s, k.z * (rOf(s) + 0.07)], [k.x * (rOf(s) + 0.75), s - 0.35, k.z * (rOf(s) + 0.75)], 0.025, 8))
  mesh(g, `${name} Kurs antenna boom`, kurs, M.frame)
  const dish = new T.SphereGeometry(0.22, 24, 8, 0, Math.PI * 2, 0, 0.8)
  dish.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(-k.x, 0.6, -k.z).normalize()))
  const tip = new T.Vector3(k.x * (rOf(s) + 0.75), s - 0.35, k.z * (rOf(s) + 0.75))
  dish.translate(...tip.addScaledVector(new T.Vector3(k.x, -0.6, k.z).normalize(), 0.2).toArray())
  mesh(g, `${name} Kurs antenna dish`, dish, M.white)
}
/** a round hatch bent to a cylinder of radius R at (s, az), radius rad, hinged on its +s edge: pivot_hatch_<name> */
function wallHatch(M, g, name, R, s, az, rad) {
  const n = dirAz(az), t = new T.Vector3(-n.z, 0, n.x)
  const onWall = (a, b, l) => { const ang = b / R, rr = R + l; const c = Math.cos(ang), sn = Math.sin(ang); return new T.Vector3((n.x * c + t.x * sn) * rr, s + a, (n.z * c + t.z * sn) * rr) }
  const loop = (r0, l) => new T.CatmullRomCurve3(Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2; return onWall(Math.cos(a) * r0, Math.sin(a) * r0, l) }), true)
  mesh(g, `${name} frame ring`, new T.TubeGeometry(loop(rad + 0.05, 0.012), 96, 0.025, 8, true), M.frame)
  const at = onWall(rad + 0.04, 0, 0.03)
  const hp = pivot(g, `hatch_${name}`, at.toArray(), t.toArray())
  const disc = new T.CircleGeometry(rad, 48)
  { const pos = disc.attributes.position; for (let i = 0; i < pos.count; i++) { const p = onWall(pos.getX(i), pos.getY(i), 0.045); pos.setXYZ(i, p.x, p.y, p.z) } disc.computeVertexNormals() }
  mesh(hp, `${name} cover`, disc.translate(-at.x, -at.y, -at.z), M.hatch)
  mesh(hp, `${name} cover rim`, new T.TubeGeometry(loop(rad, 0.025), 96, 0.025, 8, true).translate(-at.x, -at.y, -at.z), M.frame)
  const h0 = onWall(-0.15, -0.14, 0.045), h1 = onWall(-0.15, 0.14, 0.045), no = (p) => new T.Vector3(p.x, 0, p.z).normalize()
  const hd = [tubeGeo(h0.toArray(), h0.clone().addScaledVector(no(h0), 0.07).toArray(), 0.012, 6), tubeGeo(h1.toArray(), h1.clone().addScaledVector(no(h1), 0.07).toArray(), 0.012, 6), tubeGeo(h0.clone().addScaledVector(no(h0), 0.07).toArray(), h1.clone().addScaledVector(no(h1), 0.07).toArray(), 0.014, 6)]
  mesh(hp, `${name} handle`, hd.map((x) => x.translate(-at.x, -at.y, -at.z)), M.rail)
  const kn = new T.CylinderGeometry(0.025, 0.025, 0.3, 12).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, t))
  mesh(hp, `${name} hinge knuckle`, kn, M.dark)
  return hp
}

// ------------------------------------------------------------ Soyuz TM and Progress M (simplified, docked)
/** s = 0 at the docking face, +s away from the station. kind 'soyuz' | 'progress' */
function shipGeo(M, g, kind) {
  const name = kind === 'soyuz' ? 'Soyuz TM' : 'Progress M'
  const L = kind === 'soyuz' ? MIR.soyuz.L : MIR.progress.L
  mesh(g, `${name} docking collar and probe`, lathe([[0.6, 0], [0.65, 0.05], [0.65, 0.3], [0.58, 0.44]], 48), M.steel)
  // the orbital (BO) / cargo module: an ellipsoid of revolution, Ø 2.2 [S MHH]
  const c = kind === 'soyuz' ? 1.375 : 1.6, a = kind === 'soyuz' ? 1.125 : 1.35, rx = 1.1
  const t0 = Math.asin(0.58 / rx), pts = []
  for (let i = 0; i <= 24; i++) { const t = t0 + (Math.PI - 2 * t0) * i / 24; pts.push([rx * Math.sin(t), c - a * Math.cos(t)]) }
  const y1 = pts.at(-1)[1]
  mesh(g, `${name} ${kind === 'soyuz' ? 'orbital module (BO)' : 'cargo module'}`, lathe(pts, 64), M.khaki)
  let s = y1
  if (kind === 'soyuz') {
    // the descent module (SA): the headlight bell, heat shield [S MHH shapes; E profile]
    mesh(g, 'Soyuz TM descent module (SA)', lathe([[0.58, s], [0.75, s + 0.25], [1.0, s + 1.3], [1.085, s + 1.95], [1.05, s + 2.05]], 64), M.khaki)
    mesh(g, 'Soyuz TM heat shield', lathe([[1.05, s + 2.05], [0.9, s + 2.17], [0.9, s + 2.22]], 48), M.shield)
    mesh(g, 'Soyuz TM SA window', onSurf(new T.CylinderGeometry(0.1, 0.1, 0.03, 20), 0.9, s + 0.9, 30, 0.0, 0).rotateY(0), M.glass)
    s += 2.22
  } else {
    // the refuelling compartment: a narrower cylinder with tanks and lines [E]
    mesh(g, 'Progress M refuelling compartment', lathe([[0.58, s], [0.95, s + 0.12], [1.05, s + 0.3], [1.05, s + 1.9], [0.9, s + 2.05]], 64), M.khaki)
    const lines = []
    for (const az of [20, 110, 200, 290]) lines.push(onSurf(new T.CylinderGeometry(0.035, 0.035, 1.5, 8), 1.05, s + 1.1, az, 0.03).rotateY(0))
    mesh(g, 'Progress M propellant lines', lines, M.frame)
    s += 2.05
  }
  // the instrument-assembly module (PAO): radiator body, skirt [S MHH: max Ø 2.72]
  const p0 = s
  mesh(g, `${name} transfer frame`, lathe([[0.9, p0], [1.075, p0 + 0.12], [1.075, p0 + 0.25]], 48), M.frame)
  mesh(g, `${name} PAO radiator body`, new T.CylinderGeometry(1.075, 1.075, L - 0.8 - p0 - 0.25, 64, 1, true).translate(0, (p0 + 0.25 + L - 0.8) / 2, 0), M.rad)
  mesh(g, `${name} PAO skirt`, lathe([[1.075, L - 0.8], [1.36, L - 0.05], [1.36, L]], 64), M.skirt)
  mesh(g, `${name} aft bulkhead`, ring(0.07, 1.36, L - 0.05, 64, false), M.frame)
  mesh(g, `${name} main engine`, lathe([[0.26, L + 0.25], [0.18, L + 0.08], [0.08, L - 0.05]], 24), M.nozzle)
  // the two arrays: span 10.6 m [S MHH]; 4 panels each [E]
  const ay = L - 1.35, wings = []
  for (const [az, side] of [[0, '+x'], [180, '-x']]) {
    const dir = dirAz(az)
    wings.push(rigidWing(M, g, `${name} ${side}`, dir.clone().multiplyScalar(1.075).setY(ay).toArray(), dir, new T.Vector3(0, 0, 1), { L: 10.6 / 2 - 1.075 - 0.35 - 0.04, W: 1.2, nPan: 4, boom: 0.35, rHull: 1.075 }))
  }
  // Kurs antennas: a dish on a mast off the BO, short whips at the collar [E/M]
  const k = dirAz(135)
  mesh(g, `${name} Kurs antenna mast`, [onSurf(new T.CylinderGeometry(0.05, 0.06, 0.06, 10), 1.07, c, 135, 0.0), tubeGeo([k.x * 1.1, c, k.z * 1.1], [k.x * 1.7, c - 0.3, k.z * 1.7], 0.02, 6)], M.frame)
  const dish = new T.SphereGeometry(0.17, 20, 6, 0, Math.PI * 2, 0, 0.8).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(-k.x, 0.5, -k.z).normalize()))
  mesh(g, `${name} Kurs antenna dish`, dish.translate(...new T.Vector3(k.x * 1.7, c - 0.3, k.z * 1.7).addScaledVector(new T.Vector3(k.x, -0.5, k.z).normalize(), 0.16).toArray()), M.white)
  mesh(g, `${name} whip antennas`, [45, 225].map((az) => onSurf(new T.CylinderGeometry(0.006, 0.006, 0.6, 5), 0.64, 0.2, az, 0.3)), M.white)
  return wings
}

// ------------------------------------------------------------ the station
/**
 * opts.year (default 1998), opts.soyuz / opts.progress (default per year), opts.spektrDamage (default year >= 1997.48),
 * opts.mat, opts.finish.  returns {root, groups, wings, setArrays(deg), config}
 */
export function buildMir(opts = {}) {
  const yr = opts.year ?? 1998
  const M = opts.mat ?? MIR_MAT()
  const C = MIR.core
  const cfg = {
    year: yr,
    kristallAxial: yr < 1995.54,
    dm: yr >= 1995.87,
    priroda: yr >= 1996.32,
    mcsa: yr >= 1996.39,
    kvantKristallArray: yr >= 1995.38 && yr < 1997.85,
    kvantSts74Array: yr >= 1997.85,
    rapanaFull: yr >= 1996.45,
    strela2: yr >= 1996.2,
    damage: opts.spektrDamage ?? yr >= 1997.48,
  }
  cfg.soyuz = opts.soyuz ?? true
  cfg.progress = opts.progress ?? !cfg.kristallAxial
  const root = new T.Group(); root.name = `Mir (${Math.floor(yr)})`
  const G = { core: new T.Group(), modules: {} }
  G.core.name = 'Core module (DOS-7, base block)'; root.add(G.core)
  const wings = []
  const node = new T.Vector3(0, C.nodeC, 0)

  // ===================================================================== Core module
  {
    const g = G.core
    const rOf = (y) => y < C.dock ? 0.65 : y <= C.big1 ? C.rBig : y <= C.cone1 ? C.rBig + (C.rSmall - C.rBig) * (y - C.big1) / (C.cone1 - C.big1) : y <= C.small1 ? C.rSmall : C.neckR
    mesh(g, 'Core aft docking unit (drogue)', lathe([[0.6, 0], [0.65, 0.05], [0.65, C.dock]], 64), M.steel)
    mesh(g, 'Core aft bulkhead', ring(0.65, C.rBig + 0.002, C.dock, 128, false), M.frame)
    mesh(g, 'Core aft compartment (propulsion, unpressurised)', new T.CylinderGeometry(C.rBig, C.rBig, C.ao - C.dock, 160, 1, true).translate(0, (C.dock + C.ao) / 2, 0), M.aft)
    mesh(g, 'Core work compartment, large section (Ø 4.15 m)', new T.CylinderGeometry(C.rBig, C.rBig, C.big1 - C.ao, 160, 1, true).translate(0, (C.ao + C.big1) / 2, 0), M.quilt)
    mesh(g, 'Core work compartment, cone', new T.CylinderGeometry(C.rSmall, C.rBig, C.cone1 - C.big1, 160, 1, true).translate(0, (C.big1 + C.cone1) / 2, 0), M.quilt)
    mesh(g, 'Core work compartment, small section (Ø 2.9 m)', new T.CylinderGeometry(C.rSmall, C.rSmall, C.small1 - C.cone1, 128, 1, true).translate(0, (C.cone1 + C.small1) / 2, 0), M.quilt)
    mesh(g, 'Core forward bulkhead', ring(C.neckR - 0.01, C.rSmall + 0.002, C.small1, 128), M.frame)
    const dn = Math.sqrt(C.nodeR ** 2 - C.neckR ** 2)
    mesh(g, 'Core node neck', new T.CylinderGeometry(C.neckR, C.neckR, C.nodeC - dn + 0.03 - C.small1, 96, 1, true).translate(0, (C.small1 + C.nodeC - dn + 0.03) / 2, 0), M.quilt)
    mesh(g, 'Core frame rings', [C.dock + 0.02, C.ao, C.big1, C.cone1, C.small1 - 0.02].map((y) => torus(rOf(y) + 0.004, 0.022, y, 160)), M.frame)
    // the node: a sphere Ø 2.2 with five drogue ports (forward axial and four lateral) [S MHH, AX]
    mesh(g, 'Node (transfer compartment), Ø 2.2 m', new T.SphereGeometry(C.nodeR, 96, 48).translate(0, C.nodeC, 0), M.quilt)
    const dc = Math.sqrt(C.nodeR ** 2 - 0.65 ** 2) - 0.03
    const portDirs = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]
    const ports = []
    for (const d of portDirs) {
      const q = new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(...d))
      const o = new T.Vector3(...d).multiplyScalar(0).add(node)
      const apply = (geo) => geo.applyQuaternion(q).translate(o.x, o.y, o.z)
      ports.push(apply(lathe([[0.65, dc], [0.65, C.portD - 0.05], [0.6, C.portD]], 64)))
      ports.push(apply(new T.TorusGeometry(0.66, 0.025, 8, 64).rotateX(Math.PI / 2).translate(0, C.portD - 0.12, 0)))
    }
    mesh(g, 'Node docking units (drogues), five ports', ports, M.steel)
    // targets and Kurs on the node [E/M]: a Kurs dish on a short mast between the +x and +z ports, facing forward
    const kd = new T.Vector3(0.62, 0.62, 0.48).normalize(), kp = kd.clone().multiplyScalar(C.nodeR).add(node)
    mesh(g, 'Node Kurs antenna mast', [tubeGeo(kp.clone().addScaledVector(kd, -0.03).toArray(), kp.clone().addScaledVector(kd, 0.4).toArray(), 0.03, 8)], M.frame)
    const kdish = new T.SphereGeometry(0.2, 24, 8, 0, Math.PI * 2, 0, 0.8).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(0, -1, 0)))
    mesh(g, 'Node Kurs antenna dish (AKR)', kdish.translate(...kp.clone().addScaledVector(kd, 0.4).add(new T.Vector3(0, 0.19, 0)).toArray()), M.white)
    // the aft: two main engines (300 kgf, blocked by Kvant since 1987 [S MHH]), four attitude-thruster clusters
    const aft = []
    for (const s of [-1, 1]) aft.push(lathe([[0.2, C.dock - 0.5], [0.15, C.dock - 0.3], [0.07, C.dock - 0.1], [0.09, C.dock]], 32).translate(s * 1.2, 0, 0))
    mesh(g, 'Core main engines (2 x 300 kgf)', aft, M.nozzle)
    const thr = [], noz = []
    for (let k = 0; k < 4; k++) {
      const az = 45 + 90 * k
      thr.push(onSurf(new T.BoxGeometry(0.34, 0.22, 0.4), C.rBig, 0.95, az, 0.1))
      for (const [dy, dz] of [[-0.06, -0.1], [-0.06, 0.1], [0.06, -0.1], [0.06, 0.1]]) noz.push(onSurf(new T.CylinderGeometry(0.025, 0.04, 0.08, 10).translate(dz, 0, dy), C.rBig, 0.95, az, 0.25))
    }
    mesh(g, 'Core attitude thruster clusters', thr, M.dark)
    mesh(g, 'Core attitude thrusters', noz, M.nozzle)
    // radiator panels on the large section and the aft compartment [E photos; size M]
    const rad = radiatorGeos(C.rBig, C.ao + 0.2, C.big1 - 0.2, [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].filter((a) => Math.abs(a - 45) > 30 && Math.abs(a - 225) > 30))
    const rad2 = radiatorGeos(C.rBig, C.dock + 1.0, C.ao - 0.15, [0, 90, 180, 270])
    mesh(g, 'Core radiator panels', [...rad.skins, ...rad2.skins], M.rad)
    mesh(g, 'Core radiator panel frames', [...rad.frames, ...rad2.frames], M.radEdge)
    // handrails [E photos; positions M]
    const rails = []
    railGeos(rails, rOf, [20, 80, 200, 260], C.ao + 0.25, C.big1 - 0.25)
    railGeos(rails, rOf, [45, 135, 225, 315], C.cone1 + 0.2, C.small1 - 0.25)
    railGeos(rails, rOf, [100, 260], C.dock + 0.3, C.ao - 0.25)
    mesh(g, 'Core handrails', rails, M.rail)
    // portholes [E]
    const win = [], wf = []
    for (const [y, az] of [[3.2, 270], [4.4, 90], [7.2, 300], [8.6, 30], [8.6, 210], [9.6, 150], [3.8, 0]]) {
      win.push(onSurf(new T.CylinderGeometry(0.1, 0.1, 0.03, 24), rOf(y), y, az, 0.0))
      wf.push(onSurf(new T.TorusGeometry(0.11, 0.018, 8, 32).rotateX(Math.PI / 2), rOf(y), y, az, 0.006))
    }
    mesh(g, 'Core portholes', win, M.glass)
    mesh(g, 'Core porthole frames', wf, M.frame)
    // Strela cranes on the launch-shroud supports, opposite sides [S MHH 1991; second S MMC Mar 1996]; stowed along
    // the hull pointing aft, 6 m [S package length]; telescoping sections [E]
    for (const [az, nm, on] of [[45, 'Strela crane 1', true], [225, 'Strela crane 2', cfg.strela2]]) {
      if (!on) continue
      const d = dirAz(az), y0 = 4.9, r0 = C.rBig, rb = r0 + 0.36
      const parts = [onSurf(new T.BoxGeometry(0.45, 0.45, 0.3), r0, y0, az, 0.13), onSurf(new T.CylinderGeometry(0.16, 0.16, 0.2, 16), r0, y0, az, 0.35)]
      const secs = [0.11, 0.095, 0.08, 0.065, 0.05]
      let ya = y0
      for (let i = 0; i < secs.length; i++) { const yb = ya - 1.35; parts.push(tubeGeo([d.x * rb, ya + (i ? 0.1 : 0), d.z * rb], [d.x * rb, yb, d.z * rb], secs[i], 14)); ya = yb + 0.1 }
      parts.push(new T.BoxGeometry(0.22, 0.2, 0.22).translate(d.x * rb, ya - 0.18, d.z * rb))
      parts.push(onSurf(new T.BoxGeometry(0.2, 0.36, 0.25), r0, 1.6, az, 0.18))
      mesh(g, nm, parts, M.grey)
    }
    // the Altair relay antenna boom off the aft end [S MHH; size M]
    {
      const d = dirAz(200), y = 1.8
      const parts = [onSurf(new T.BoxGeometry(0.3, 0.3, 0.2), C.rBig, y, 200, 0.08), tubeGeo([d.x * (C.rBig + 0.15), y, d.z * (C.rBig + 0.15)], [d.x * (C.rBig + 3.2), y, d.z * (C.rBig + 3.2)], 0.05, 10)]
      mesh(g, 'Altair relay antenna boom', parts, M.frame)
      const dish = new T.SphereGeometry(0.6, 32, 8, 0, Math.PI * 2, 0, 0.7).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(0, 0, -1)))
      mesh(g, 'Altair relay antenna dish', dish.translate(d.x * (C.rBig + 3.2), y, d.z * (C.rBig + 3.2) + 0.585), M.white)
    }
    // the three arrays on the small section: two original (2 x 38 m², span 29.73 m) on ±z, the dorsal one
    // (22 m², 10.6 m, EVA June 1987) on +x [S MHH]; panel split [E]
    for (const [az, side] of [[90, '+Z'], [270, '-Z']]) {
      const d = dirAz(az)
      wings.push(rigidWing(M, g, `Core ${side}`, d.clone().multiplyScalar(C.rSmall).setY(C.arrY).toArray(), d, new T.Vector3(1, 0, 0), { L: 12.9, W: 2.95, nPan: 6, boom: 0.5, rHull: C.rSmall }))
    }
    wings.push(rigidWing(M, g, 'Core dorsal (+Y)', [C.rSmall, C.arrY, 0], new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1), { L: 10.1, W: 2.15, nPan: 5, boom: 0.5, rHull: C.rSmall }))
  }

  // ===================================================================== attached modules
  /** a module's separation pivot at the port face (node centre + dir * portD), local +y = dir, local +x = xDir */
  const attach = (name, dir, xDir, at = null) => {
    const d = new T.Vector3(...dir), x = new T.Vector3(...xDir)
    const p = pivot(root, `sep_${name}`, (at ?? node.clone().addScaledVector(d, C.portD)).toArray(), dir)
    p.quaternion.copy(basisQ(d, new T.Vector3().crossVectors(x, d)))
    const g = new T.Group(); g.name = name; p.add(g)
    G.modules[name] = g
    return g
  }

  // ---- Kvant-1 (aft, on the Core's aft port; local x = +x (Sofora on top), arrays on local ±z = model ∓z)
  {
    const g = attach('Kvant-1', [0, -1, 0], [1, 0, 0], new T.Vector3(0, 0, 0))
    const K = MIR.kvant, r = K.r
    const rOf = (s) => s < 0.5 ? 0.65 : s < 0.9 ? 0.65 + (r - 0.65) * (s - 0.5) / 0.4 : s <= 5.0 ? r : s < 5.35 ? r - (r - 0.9) * (s - 5.0) / 0.35 : 0.65
    mesh(g, 'Kvant-1 forward docking unit (probe)', lathe([[0.6, 0], [0.65, 0.06], [0.65, 0.5]], 64), M.steel)
    mesh(g, 'Kvant-1 forward bulkhead', lathe([[0.65, 0.5], [r - 0.12, 0.84], [r, 0.9]], 96), M.kvant)
    mesh(g, 'Kvant-1 body (Ø 4.15 m)', new T.CylinderGeometry(r, r, 4.1, 160, 1, true).translate(0, 2.95, 0), M.kvant)
    mesh(g, 'Kvant-1 aft bulkhead', lathe([[r, 5.0], [r - 0.15, 5.2], [0.9, 5.35]], 96), M.kvant)
    mesh(g, 'Kvant-1 aft docking unit (drogue)', lathe([[0.9, 5.35], [0.65, 5.4], [0.65, K.L - 0.05], [0.6, K.L]], 64), M.steel)
    mesh(g, 'Kvant-1 frame rings', [0.9, 2.95, 5.0].map((y) => torus(r + 0.004, 0.022, y, 160)), M.frame)
    const rad = radiatorGeos(r, 1.1, 4.8, [45, 135, 225, 315])
    mesh(g, 'Kvant-1 radiator panels', rad.skins, M.rad)
    mesh(g, 'Kvant-1 radiator panel frames', rad.frames, M.radEdge)
    mesh(g, 'Kvant-1 handrails', railGeos([], rOf, [20, 160, 200, 340], 1.1, 4.8), M.rail)
    // Kurs at the aft port (for Progress and Soyuz) [S MHH: aft port has Igla + Kurs]
    {
      const az = 180, d = dirAz(az)
      mesh(g, 'Kvant-1 Kurs antenna mast', [onSurf(new T.CylinderGeometry(0.06, 0.08, 0.06, 10), r, 4.6, az, 0.02), tubeGeo([d.x * (r + 0.03), 4.6, d.z * (r + 0.03)], [d.x * (r + 0.5), 5.45, d.z * (r + 0.5)], 0.025, 8)], M.frame)
      const dish = new T.SphereGeometry(0.2, 24, 8, 0, Math.PI * 2, 0, 0.8).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(0, -1, 0)))
      mesh(g, 'Kvant-1 Kurs antenna dish', dish.translate(d.x * (r + 0.5), 5.45 + 0.19, d.z * (r + 0.5)), M.white)
    }
    // array supports on both sides (EVA Jan 1991 [S MHH]); arrays: the ex-Kristall array (May 1995 - Nov 1997) on
    // local +z, then the Russian STS-74 array; the MCSA (May 1996) on local -z [S MMC; sides M]
    for (const [az, k] of [[90, 'pz'], [270, 'nz']]) {
      mesh(g, `Kvant-1 array support (${k === 'pz' ? '-Z' : '+Z'} side)`, [onSurf(new T.BoxGeometry(0.7, 0.42, 0.7), r, 2.9, az, 0.17)], M.frame)
      const d = dirAz(az), at = d.clone().multiplyScalar(r + 0.38).setY(2.9).toArray()
      if (k === 'pz' && (cfg.kvantKristallArray || cfg.kvantSts74Array))
        wings.push(flexWing(M, g, cfg.kvantSts74Array ? 'Kvant-1 Russian array (STS-74)' : 'Kvant-1 ex-Kristall array', at, d, new T.Vector3(0, -1, 0), { L: 15.4, W: 2.3, cells: M.cellsF, rHull: 9 }))
      if (k === 'nz' && cfg.mcsa) wings.push(flexWing(M, g, 'Kvant-1 MCSA', at, d, new T.Vector3(0, -1, 0), { L: 18.3, W: 2.7, cells: M.cellsUS, rHull: 9 }))
    }
    // Sofora: 14.5 m, 20 segments (Jul 1991), the VDU block on its tip (Sep 1992, replaced Apr 1998) [S MHH]; square
    // section 0.5 m and the 25° lean toward the Core [M]
    {
      const base = onSurf(new T.BoxGeometry(0.8, 0.2, 0.8), r, 1.9, 0, 0.09)
      mesh(g, 'Sofora base hinge', [base], M.dark)
      const sp = pivot(g, 'Sofora', [r + 0.19, 1.9, 0], [0, 0, 1])
      sp.quaternion.setFromUnitVectors(Y, new T.Vector3(Math.cos(25 * D2R), -Math.sin(25 * D2R), 0))
      mesh(sp, 'Sofora girder (20 segments)', trussGeos(14.5, 0.5, 0.725, 4, 0.025, 0.014), M.truss)
      mesh(sp, 'Sofora segment couplings', Array.from({ length: 21 }, (_, i) => new T.BoxGeometry(0.56, 0.05, 0.56).translate(0, i * 0.725, 0)), M.dark)
      mesh(sp, 'VDU thruster block (body)', [new T.BoxGeometry(0.95, 1.3, 0.95).translate(0, 14.5 + 0.65, 0)], M.quilt)
      mesh(sp, 'VDU nozzle', lathe([[0.22, 0.5], [0.15, 0.3], [0.09, 0.05], [0.12, 0]], 24).rotateZ(Math.PI / 2).translate(-0.47, 15.2, 0), M.nozzle)
      mesh(sp, 'VDU frame and tanks', [new T.BoxGeometry(1.05, 0.08, 1.05).translate(0, 14.52, 0), new T.SphereGeometry(0.22, 16, 10).translate(0.25, 15.6, 0.25), new T.SphereGeometry(0.22, 16, 10).translate(-0.25, 15.6, -0.25)], M.frame)
    }
    // Rapana: assembled 1993 aft of Sofora, extended to 5 m in four sections Jun 1996 [S MHH, MMC]; triangular [M]
    {
      const Lr = cfg.rapanaFull ? 5 : 1.25
      mesh(g, 'Rapana base', [onSurf(new T.BoxGeometry(0.5, 0.16, 0.5), r, 4.3, 0, 0.07)], M.dark)
      const rp = pivot(g, 'Rapana', [r + 0.15, 4.3, 0], [0, 0, 1])
      rp.quaternion.setFromUnitVectors(Y, new T.Vector3(1, 0, 0))
      mesh(rp, 'Rapana girder', trussGeos(Lr, 0.4, 0.42, 3, 0.02, 0.011), M.truss)
      mesh(rp, 'Rapana tip plate', [new T.BoxGeometry(0.5, 0.06, 0.5).translate(0, Lr, 0)], M.dark)
    }
  }

  // ---- Kvant-2 (+x; local z = model +z, arrays along ±z; airlock at the far end)
  {
    const g = attach('Kvant-2', [1, 0, 0], [0, -1, 0])
    const L = MIR.kvant2.L, sW1 = L - 0.45
    const rOf0 = tksHull(M, g, 'Kvant-2', sW1)
    const rOf = (s) => s <= sW1 ? rOf0(s) : 2.175
    mesh(g, 'Kvant-2 airlock outer end', lathe([[2.175, sW1], [1.95, sW1 + 0.3], [1.2, L - 0.02], [0, L]], 96), M.quilt)
    const rad = radiatorGeos(2.175, 4.9, 9.6, [0, 45, 180, 225, 315])
    mesh(g, 'Kvant-2 radiator panels', rad.skins, M.rad)
    mesh(g, 'Kvant-2 radiator panel frames', rad.frames, M.radEdge)
    mesh(g, 'Kvant-2 handrails', railGeos(railGeos([], rOf, [100, 260], 1.0, 3.2), rOf, [112, 248, 292], 4.9, sW1 - 0.3), M.rail)
    tksFittings(M, g, 'Kvant-2', rOf, { lyappaAz: 180, kursAz: 315 })
    // the outward-opening EVA hatch, Ø 1.0 m, on the airlock compartment [S MHH; side M]
    wallHatch(M, g, 'Kvant-2 EVA hatch', 2.175, L - 1.6, 0, 0.5)
    // arrays: span 24 m [S MHH], 2 x 28 m² [S RSW 56 m²]; root at s 6.2 [M]
    for (const [az, side] of [[90, '+Z'], [270, '-Z']]) {
      const d = dirAz(az)
      wings.push(rigidWing(M, g, `Kvant-2 ${side}`, d.clone().multiplyScalar(2.175).setY(6.2).toArray(), d, new T.Vector3(1, 0, 0), { L: 24 / 2 - 2.175 - 0.54, W: 3.0, nPan: 6, boom: 0.5, rHull: 2.175 }))
    }
  }

  // ---- Spektr (-x; local z = model +z): 8.8 m pressurised + 5.6 m unpressurised [S MMC]
  {
    const g = attach('Spektr', [-1, 0, 0], [0, 1, 0])
    const S = MIR.spektr, sW1 = S.press
    const rOf0 = tksHull(M, g, 'Spektr', sW1)
    const rU = (s) => 1.95 - (1.95 - 1.15) * (s - sW1) / (14.0 - sW1)
    const rOf = (s) => s <= sW1 ? rOf0(s) : s <= 14.0 ? rU(s) : 1.15
    mesh(g, 'Spektr pressurised end bulkhead', ring(1.94, 2.177, sW1, 128, true), M.frame)
    mesh(g, 'Spektr unpressurised compartment (cone)', new T.CylinderGeometry(1.15, 1.95, 14.0 - sW1, 128, 1, true).translate(0, (sW1 + 14.0) / 2, 0), M.quilt)
    mesh(g, 'Spektr end structure', lathe([[1.15, 14.0], [1.15, 14.25], [0.9, 14.4], [0, S.L]], 64), M.grey)
    mesh(g, 'Spektr instrument boxes (end)', [new T.BoxGeometry(0.6, 0.3, 0.5).translate(0.3, 14.55, 0.2), new T.CylinderGeometry(0.18, 0.2, 0.4, 20).translate(-0.4, 14.6, -0.2)], M.dark)
    const rad = radiatorGeos(2.175, 4.9, 8.5, [0, 180, 225, 315])
    mesh(g, 'Spektr radiator panels', rad.skins, M.rad)
    mesh(g, 'Spektr radiator panel frames', rad.frames, M.radEdge)
    mesh(g, 'Spektr handrails', railGeos(railGeos([], rOf, [100, 260], 1.0, 3.2), rOf, [45, 135, 248], 4.9, sW1 - 0.3), M.rail)
    tksFittings(M, g, 'Spektr', rOf, { lyappaAz: 180, kursAz: 45 })
    // four arrays: a pair on the pressurised compartment, a V-shaped pair on the unpressurised one; 132 m² in all
    // [S MMC]; sizes and the 30° V [M]. The 25 Jun 1997 collision bent "a solar array" [S NASA]; which one is [M]: the
    // +z pressurised-compartment array here, kinked 34° with torn panels.
    for (const [az, side] of [[90, '+Z'], [270, '-Z']]) {
      const d = dirAz(az)
      const dmg = cfg.damage && side === '+Z' ? { at: 4, angle: -0.6, twist: 0.12, missing: [5] } : null
      wings.push(rigidWing(M, g, `Spektr ${side}`, d.clone().multiplyScalar(2.175).setY(6.6).toArray(), d, new T.Vector3(1, 0, 0), { L: 10.5, W: 3.3, nPan: 7, boom: 0.5, damage: dmg, rHull: 2.175 }))
    }
    for (const [az, side] of [[90, 'V +Z'], [270, 'V -Z']]) {
      const sA = 12.2, d = dirAz(az).multiplyScalar(Math.cos(30 * D2R)).setY(Math.sin(30 * D2R))
      const at = dirAz(az).multiplyScalar(rU(sA)).setY(sA)
      wings.push(rigidWing(M, g, `Spektr ${side}`, at.toArray(), d, new T.Vector3(1, 0, 0), { L: 9.2, W: 3.3, nPan: 6, boom: 0.5, rHull: rU(sA) }))
    }
  }

  // ---- Kristall (-z from 17 Jul 1995; on the axial port in June 1995): docking compartment with two APAS-89 [S MHH]
  {
    const g = cfg.kristallAxial ? attach('Kristall', [0, 1, 0], [0, 0, -1]) : attach('Kristall', [0, 0, -1], [0, 1, 0])
    const sW1 = 8.9, sC = 9.7, sE = 11.45
    const rOf0 = tksHull(M, g, 'Kristall', sW1)
    const rOf = (s) => s <= sW1 ? rOf0(s) : s <= sC ? 2.175 - (2.175 - 1.2) * (s - sW1) / (sC - sW1) : 1.2
    mesh(g, 'Kristall aft cone', new T.CylinderGeometry(1.2, 2.175, sC - sW1, 128, 1, true).translate(0, (sW1 + sC) / 2, 0), M.quilt)
    mesh(g, 'Kristall docking compartment', new T.CylinderGeometry(1.2, 1.2, sE - sC, 96, 1, true).translate(0, (sC + sE) / 2, 0), M.quilt)
    mesh(g, 'Kristall end bulkhead', ring(0.79, 1.202, sE, 96, true), M.frame)
    const rad = radiatorGeos(2.175, 4.9, 8.6, [45, 135, 225, 315])
    mesh(g, 'Kristall radiator panels', rad.skins, M.rad)
    mesh(g, 'Kristall radiator panel frames', rad.frames, M.radEdge)
    mesh(g, 'Kristall handrails', railGeos(railGeos([], rOf, [100, 260], 1.0, 3.2), rOf, [112, 248], 4.9, sW1 - 0.3), M.rail)
    tksFittings(M, g, 'Kristall', rOf, { lyappaAz: 180, kursAz: 315 })
    // APAS-89 axial (the DM / Atlantis in 1995) and lateral (Soyuz TM-16, 1993) [S MHH, Wikipedia]
    const ax = apas89({ mat: M, name: 'Kristall APAS-89 (axial)' }); ax.position.y = sE + 0.45; g.add(ax)
    const lat = apas89({ mat: M, name: 'Kristall APAS-89 (lateral)' })
    lat.quaternion.setFromUnitVectors(Y, new T.Vector3(0, 0, 1)); lat.position.set(0, 10.6, 1.2 + 0.45); g.add(lat)
    mesh(g, 'Kristall lateral APAS saddle', [new T.BoxGeometry(1.6, 1.6, 0.5).translate(0, 10.6, 0.95)], M.frame)
    // the movable Kurs antenna on its boom by the docking compartment [S MHH; geometry M]
    {
      const d = dirAz(200), s0 = 10.2
      mesh(g, 'Kristall movable Kurs antenna boom', [onSurf(new T.BoxGeometry(0.25, 0.25, 0.2), 1.2, s0, 200, 0.07), tubeGeo([d.x * 1.3, s0, d.z * 1.3], [d.x * 2.4, s0 + 0.9, d.z * 2.4], 0.035, 8)], M.frame)
      const dish = new T.SphereGeometry(0.3, 24, 8, 0, Math.PI * 2, 0, 0.8).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(0, -1, 0)))
      mesh(g, 'Kristall movable Kurs antenna dish', dish.translate(d.x * 2.4, s0 + 0.9 + 0.28, d.z * 2.4), M.white)
    }
    // the array that stayed: retracted by 13 panels to ~60 % in May 1995 [S MMC]; 2 x 36 m² max span ~36 m [S MHH]
    const d = dirAz(0)
    mesh(g, 'Kristall array support', [onSurf(new T.BoxGeometry(0.7, 0.42, 0.7), 2.175, 5.4, 0, 0.17)], M.frame)
    wings.push(flexWing(M, g, 'Kristall', d.clone().multiplyScalar(2.175 + 0.38).setY(5.4).toArray(), d, new T.Vector3(0, -1, 0), { L: 15.4, W: 2.3, ext: 0.6, cells: M.cellsF, rHull: 9 }))
    mesh(g, 'Kristall second array support (empty since May 1995)', [onSurf(new T.BoxGeometry(0.7, 0.42, 0.7), 2.175, 5.4, 180, 0.17)], M.frame)

    // ---- the Docking Module (SO, 316GK) on Kristall's axial APAS (STS-74, Nov 1995) [S MMC]
    if (cfg.dm && !cfg.kristallAxial) {
      const sp = pivot(g, 'sep_Docking_Module', [0, sE + 0.45, 0], [0, 1, 0])
      const dm = new T.Group(); dm.name = 'Docking Module (SO)'; sp.add(dm)
      const D = MIR.dm
      const a1 = apas89({ mat: M, name: 'DM APAS-89 (Kristall side)' }); dm.add(a1)
      a1.quaternion.setFromEuler(new T.Euler(Math.PI, Math.PI / 3, 0))
      mesh(dm, 'DM body (Ø 2.2 m)', new T.CylinderGeometry(D.r, D.r, D.L - 0.9 - 0.3, 96, 1, true).translate(0, D.L / 2, 0), M.quilt)
      mesh(dm, 'DM end cones', [lathe([[0.8, 0.45], [D.r, 0.6]], 96), lathe([[D.r, D.L - 0.6], [0.8, D.L - 0.45]], 96)], M.quilt)
      mesh(dm, 'DM frame rings', [torus(D.r + 0.004, 0.02, 0.6, 96), torus(D.r + 0.004, 0.02, D.L - 0.6, 96)], M.frame)
      const a2 = apas89({ mat: M, name: 'DM APAS-89 (orbiter side)' }); a2.position.y = D.L; dm.add(a2)
      const rOfD = (s) => s < 0.6 || s > D.L - 0.6 ? 0.8 : D.r
      mesh(dm, 'DM handrails', railGeos([], rOfD, [45, 135, 225, 315], 0.9, D.L - 0.9), M.rail)
      mesh(dm, 'DM docking target and lights', [onSurf(new T.BoxGeometry(0.3, 0.08, 0.3), D.r, D.L - 1.0, 270, 0.04), onSurf(new T.CylinderGeometry(0.06, 0.07, 0.08, 12), D.r, D.L - 1.0, 90, 0.04)], M.dark)
      // the array containers carried up on its side: MCSA (moved off May 1996) and the Russian array (off Nov 1997)
      const cont = []
      if (yr < 1996.39) cont.push(onSurf(new T.CylinderGeometry(0.4, 0.4, 2.9, 32).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), D.r, D.L / 2, 0, 0.42))
      if (yr < 1997.85) cont.push(onSurf(new T.CylinderGeometry(0.4, 0.4, 2.9, 32).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), D.r, D.L / 2, 180, 0.42))
      if (cont.length) {
        mesh(dm, 'DM solar array containers', cont, M.grey)
        mesh(dm, 'DM container cradles', [0, 180].filter((az, i) => (i === 0 ? yr < 1996.39 : yr < 1997.85)).flatMap((az) => [1.2, D.L - 1.2].map((s) => onSurf(new T.BoxGeometry(0.5, 0.06, 0.25), D.r, s, az, 0.03))), M.frame)
      }
    }
  }

  // ---- Priroda (+z, Apr 1996): no arrays [S MMC]; the Travers SAR antenna on local +x (model +y) [geometry M]
  if (cfg.priroda) {
    const g = attach('Priroda', [0, 0, 1], [0, 1, 0])
    const L = MIR.priroda.L, sW1 = 11.4
    const rOf0 = tksHull(M, g, 'Priroda', sW1)
    const rOf = (s) => s <= sW1 ? rOf0(s) : 2.175
    mesh(g, 'Priroda outer end', lathe([[2.175, sW1], [1.9, sW1 + 0.3], [1.0, L - 0.02], [0, L]], 96), M.quilt)
    const rad = radiatorGeos(2.175, 4.9, 11.0, [90, 135, 225, 270])
    mesh(g, 'Priroda radiator panels', rad.skins, M.rad)
    mesh(g, 'Priroda radiator panel frames', rad.frames, M.radEdge)
    mesh(g, 'Priroda handrails', railGeos(railGeos([], rOf, [100, 260], 1.0, 3.2), rOf, [45, 315, 110], 4.9, sW1 - 0.3), M.rail)
    tksFittings(M, g, 'Priroda', rOf, { lyappaAz: 180, kursAz: 225 })
    // Travers: a long flat radar antenna on two arms, hinged along the module [S MMC deployed by hand Jun 1996]
    {
      const s0 = 5.4, s1 = 11.0
      mesh(g, 'Travers hinge brackets', [s0 + 0.4, s1 - 0.4].map((s) => onSurf(new T.BoxGeometry(0.3, 0.3, 0.3), 2.175, s, 0, 0.13)), M.dark)
      const tp = pivot(g, 'Travers', [2.175 + 0.28, (s0 + s1) / 2, 0], [0, 1, 0])
      const pan = new T.Group(); pan.name = 'Travers SAR antenna'; tp.add(pan)
      mesh(pan, 'Travers arms', [-1, 1].map((k) => new T.BoxGeometry(0.6, 0.12, 0.12).translate(0.3, k * ((s1 - s0) / 2 - 0.4), 0)), M.frame)
      mesh(pan, 'Travers SAR antenna face', [new T.BoxGeometry(0.08, s1 - s0, 1.5).translate(0.64, 0, 0)], M.radar)
      const ribs = []
      for (let i = 0; i <= 8; i++) ribs.push(new T.BoxGeometry(0.05, 0.04, 1.5).translate(0.585, -(s1 - s0) / 2 + 0.02 + i * (s1 - s0 - 0.04) / 8, 0))
      ribs.push(new T.BoxGeometry(0.05, s1 - s0, 0.06).translate(0.585, 0, 0))
      mesh(pan, 'Travers antenna back ribs', ribs, M.frame)
    }
    // MOMS-2P (May 1996) and the Istok / Ikar / Ozon instrument boxes on the -x (Earth-ward in survey attitude) side [S MMC; layout M]
    const box = []
    for (const [s, az, w, h, dd] of [[6.0, 180, 0.9, 0.6, 0.7], [7.6, 160, 0.6, 0.45, 0.5], [8.8, 200, 0.7, 0.5, 0.6], [10.2, 180, 1.0, 0.7, 0.8]]) box.push(onSurf(new T.BoxGeometry(w, dd, h), 2.175, s, az, dd / 2 - 0.02))
    mesh(g, 'Priroda instrument boxes (MOMS-2P, Istok-1, Ikar, Ozon-M)', box, M.grey)
    mesh(g, 'Priroda instrument apertures', [[6.0, 180, 0.9 * 0.7], [10.2, 180, 0.8]].map(([s, az, l]) => onSurf(new T.CylinderGeometry(0.15, 0.15, 0.04, 20), 2.175, s, az, l - 0.02)), M.glass)
  }

  // ---- Soyuz TM at the node's axial port (Kvant-1's aft port when Kristall holds the axial one); Progress M at Kvant-1
  const kvAft = new T.Vector3(0, -MIR.kvant.L, 0)
  if (cfg.soyuz) {
    const at = cfg.kristallAxial ? kvAft : node.clone().add(new T.Vector3(0, C.portD, 0))
    const dir = cfg.kristallAxial ? [0, -1, 0] : [0, 1, 0]
    const g = attach('Soyuz TM', dir, [1, 0, 0], at)
    wings.push(...shipGeo(M, g, 'soyuz'))
  }
  if (cfg.progress && !cfg.kristallAxial) {
    const g = attach('Progress M', [0, -1, 0], [1, 0, 0], kvAft)
    wings.push(...shipGeo(M, g, 'progress'))
  }

  const setArrays = (deg) => { for (const w of wings) w.rotation.y = deg * D2R }
  finish(root, opts.finish)
  return { root, groups: G, wings, setArrays, config: cfg }
}
export const buildMir1995 = (opts = {}) => buildMir({ ...opts, year: 1995.45 })
export const buildMir1998 = (opts = {}) => buildMir({ ...opts, year: 1998 })
