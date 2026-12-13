// Curiosity / Mars Science Laboratory (NASA/JPL, launched 26 Nov 2011, landed 6 Aug 2012): the cruise stage, the
// aeroshell (Ø 4.5 m PICA heat shield + 3-cone back shell with the parachute cone, balance masses, RCS), the descent
// stage ("sky crane": 8 MLE engines in 4 pairs, 3 fuel + 2 helium tanks, radar, the bridle unit) and the rover (rocker-
// bogie with 6 wheels Ø 0.5 m, MMRTG, the remote-sensing mast with ChemCam + Mastcam + Navcams, HGA, UHF, the 2.1 m arm
// with its turret: drill, CHIMRA, brush, APXS, MAHLI), for the teardown page (browser-safe: three.js only). Metres; +y
// up the entry axis, y = 0 at the heat-shield nose. Numbers and tags: teardown/curiosity-shared/FACTS.md ([S] sourced,
// [D] derived, [E] estimate, [M] MODEL).
//  - heat shield 70° sphere-cone Ø 4.5 m, nose radius 1.125 m, shoulder 0.126 m [S]; 113 PICA tiles [S] drawn as a tile
//    texture; back shell: 3 truncated cones [S], heights fitted to the ~3.0 m capsule [E]; cruise stage: a ring Ø 4.5 m
//    around the parachute cone [S], solar array on top [S], 10 radiators on the rim [S], 2 tanks Ø 48 cm [S], 8 thrusters
//    in 2 clusters [S]; sizes otherwise [M];
//  - descent stage: 8 MLEs in 4 pairs, canted outward [S]; 3 fuel tanks + 2 helium tanks [S] (Ø from 390 kg [D]); the
//    radar with 6 dishes [S]; the BUD cone (~0.67 m [S]); the frame's outline and heights [M] (no dimensions found);
//  - rover: L 3.0 x W 2.8 x H 2.2 m [S], wheels Ø 0.50 x 0.40 m, 19 chevron grousers, curved spokes, JPL Morse holes [S];
//    wheelbase 2.25 m, track 2.35 m [E]; MMRTG Ø 0.64 x 0.66 m [S] angled up at the rear [E]; Mastcam lenses 2.0 m above
//    the ground, 25 cm apart [S]; Navcams 42 cm apart [S]; front Hazcams 0.68 m up [S]; arm 2.1 m, 5 joints [S];
//    the stowed (folded) mobility pose [M]: it is drawn so the rover fits inside this aeroshell.
// Rover frame (landed): +z forward (the arm side), +x the rover's left, y = 0 on the ground under the wheels.
// buildCuriosity(opts) -> {root, groups, pivots, anchors, mat, dims, setMobility(k), setMast(k, pan, tilt), setHGA(k),
// setArm(angles), armDrillPose(target), setDrill(ext, spin), setChar(k), wheels}.
// opts.state: 'stack' (default) | 'rover' (only the rover, landed: wheels down, mast up, arm stowed).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { nozzleGeometry, nozzleSurface } from './nozzle-finish.mjs'
import { finish, pivot, metresTex, paintPanelTex, kaptonTex, foilTex, blanketTex } from './finish.mjs'

const PI = Math.PI
const D2R = PI / 180
const Yv = new T.Vector3(0, 1, 0)
const hasDOM = () => typeof document !== 'undefined'
const lathe = (pts, seg = 128) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647)
const radial = (phi) => new T.Vector3(Math.sin(phi), 0, Math.cos(phi))
const clamp01 = (k) => Math.max(0, Math.min(1, k))

// ------------------------------------------------------------ dimensions
const S20 = Math.sin(20 * D2R), C20 = Math.cos(20 * D2R), T20 = Math.tan(20 * D2R)
export const MSL = {
  hs: { R: 2.25, Rn: 1.125, Rs: 0.126, t: 0.06 }, // [S] shape; structure thickness [M]
  bs: { t: 0.04 },
  cs: { y0: 2.62, y1: 2.98, rIn: 1.0, R: 2.25 }, // cruise stage ring [M] around the chute cone [S]
  rovY: 0.37, // the stowed rover's ground plane in the stack [M]
  dsY: 1.85, // the descent stage's lower deck in the stack [M]
  rv: { wheelR: 0.25, wheelW: 0.4, track: 2.35, zF: 1.25, zM: 0.3, zR: -1.0, linkX: 0.93, legTop: 0.62, belly: 0.6, deck: 1.12, bodyHW: 0.72, bodyZ0: -0.95, bodyZ1: 0.85 },
  piv: { r: [0.82, -0.3], b: [0.66, 0.7] }, // rocker pivot, bogie pivot (y, z) [E]
  stow: { bogie: 0.6, legF: 1.614, legR: -PI / 2 }, // the folded mobility [M]
  arm: { S: [-0.42, 0.95, 0.97], rise: 0.12, L1: 0.84, L2: 0.88, L3: 0.2 }, // 2.1 m with the turret [S], split [E]
  mast: { at: [0.56, 1.27, 0.7], L: 0.62 }, // head pivot at 1.92 m, Mastcam lenses at 2.0 m [S]
  bud: { attach: [[0, 0.55], [0.38, -0.7], [-0.38, -0.7]] }, // bridle/bolt points on the deck (x, z) [M]
}
{
  const H = MSL.hs
  H.rT = H.Rn * S20
  H.yT = H.Rn * (1 - C20)
  H.rc = H.R - H.Rs
  const rP = H.rc + H.Rs * S20
  H.yc = H.yT + (rP - H.rT) * T20 + H.Rs * C20
  H.rP = rP
}
/** the back shell's outer profile (r, y): 40° cone, a short steep cone, the parachute cone [S count, E heights] */
export const BSP = [[MSL.hs.R, MSL.hs.yc], [2.22, 0.9], [1.3, 2.0], [1.18, 2.22], [1.05, 2.24], [0.86, 2.98]]
export const BS_TOP = 2.98
export const bsR = (y) => {
  for (let i = 0; i < BSP.length - 1; i++) {
    const [r0, y0] = BSP[i], [r1, y1] = BSP[i + 1]
    if (y <= y1 || i === BSP.length - 2) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)
  }
  return BSP[BSP.length - 1][0]
}
export const bsIn = (y) => bsR(y) - MSL.bs.t * 1.3
/** heat-shield outer surface height at radius r */
export const hsY = (r) => (r < MSL.hs.rT ? MSL.hs.Rn - Math.sqrt(Math.max(0, MSL.hs.Rn ** 2 - r * r)) : MSL.hs.yT + (r - MSL.hs.rT) * T20)

// ------------------------------------------------------------ canvases
function cnv(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return c }
function cellTex(tw = 0.4, th = 0.4, seed = 19) {
  if (!hasDOM()) return null
  const N = 1024, c = cnv(N, N), g = c.getContext('2d'), R = rng(seed)
  g.fillStyle = '#a7abb0'; g.fillRect(0, 0, N, N)
  const cw = (0.07 * N) / tw, ch = (0.04 * N) / th
  for (let y = 0; y < N; y += ch) for (let x = 0; x < N; x += cw) {
    const k = 0.82 + 0.36 * R()
    g.fillStyle = `rgb(${22 * k | 0},${30 * k | 0},${66 * k | 0})`; g.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3)
    g.fillStyle = 'rgba(200,205,215,0.4)'
    for (let f = 1; f < 5; f++) g.fillRect(x + (f * cw) / 5, y + 2, 1, ch - 4)
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  return metresTex(t, [tw, th])
}
/** PICA: charcoal-black tiles (~0.38 m, 113 on the shield [S]) with paler RTV gap filler */
function picaTex(tm = 0.76) {
  if (!hasDOM()) return null
  const N = 1024, c = cnv(N, N), g = c.getContext('2d'), R = rng(61)
  g.fillStyle = '#2b2a29'; g.fillRect(0, 0, N, N)
  for (let i = 0; i < 14000; i++) { const k = 0.7 + 0.6 * R(); g.fillStyle = `rgba(${60 * k | 0},${57 * k | 0},${52 * k | 0},0.35)`; g.fillRect(R() * N, R() * N, 1 + 3 * R(), 1 + 3 * R()) }
  const n = Math.round(tm / 0.38), s = N / n
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const k = 0.9 + 0.2 * R()
    g.fillStyle = `rgba(${44 * k | 0},${42 * k | 0},${40 * k | 0},0.5)`; g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6)
  }
  g.strokeStyle = '#8d8a83'; g.lineWidth = 3
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, N); g.stroke(); g.beginPath(); g.moveTo(0, i * s + (i % 2 ? s / 2 : 0) * 0); g.lineTo(N, i * s); g.stroke() }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  return metresTex(t, tm)
}
/** the wheel tread: bare aluminium with the JPL Morse holes (.--- .--. .-..) in a band, 3 times around [S] */
function treadTex() {
  if (!hasDOM()) return null
  const W = 2048, H = 256, c = cnv(W, H), g = c.getContext('2d'), R = rng(7)
  g.fillStyle = '#b9bcbe'; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '70,70,70'},${0.05 * R()})`; g.fillRect(R() * W, R() * H, 30 * R(), 1) }
  const code = '.--- .--. .-..'
  const dot = 14, dash = 40, gap = 16
  for (let rep = 0; rep < 3; rep++) {
    let x = (rep * W) / 3 + 120
    for (const ch of code) {
      if (ch === ' ') { x += 40; continue }
      const w = ch === '.' ? dot : dash
      g.fillStyle = '#1e1f21'; g.fillRect(x, H / 2 - 7, w, 14)
      x += w + gap
    }
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  return t
}
/** the Mastcam calibration target: colour chips round a gnomon [S] */
function calTex() {
  if (!hasDOM()) return null
  const N = 256, c = cnv(N, N), g = c.getContext('2d')
  g.fillStyle = '#d9d6cc'; g.fillRect(0, 0, N, N)
  const cols = ['#c23b2b', '#2c7a3f', '#2f4fa8', '#e2c23a', '#f4f4f0', '#5a5a5a']
  cols.forEach((col, i) => { const a = (i / 6) * 2 * PI; g.fillStyle = col; g.beginPath(); g.arc(128 + Math.cos(a) * 78, 128 + Math.sin(a) * 78, 26, 0, 2 * PI); g.fill() })
  g.fillStyle = '#222'; g.beginPath(); g.arc(128, 128, 16, 0, 2 * PI); g.fill()
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  return t
}

export const MSL_MAT = () => {
  const std = (name, color, roughness, metalness, kind, extra = {}) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    m.userData.kind = kind
    return m
  }
  const tex = (name, base, roughness, metalness, p, kind = 'paint', extra = {}) => {
    const t = paintPanelTex({ size: 512, ...p, base })
    return std(name, t ? 0xffffff : new T.Color(base).getHex(), roughness, metalness, kind, { map: t, ...extra })
  }
  const gold = kaptonTex({ base: '#c9973a', seed: 9, tileM: 0.6, wrinkles: 0.9, size: 512 })
  const amber = kaptonTex({ base: '#b8792a', seed: 17, tileM: 0.6, wrinkles: 1.0, size: 512 })
  const silver = foilTex({ base: '#c3c6ca', seed: 13, tileM: 0.6, size: 512 })
  const cloth = blanketTex({ base: '#ebe8df', seed: 29, tileM: 0.5, size: 512 })
  const cells = cellTex(), pica = picaTex(), tread = treadTex(), cal = calTex()
  return {
    pica: std('Heat shield (PICA tiles, 113, RTV seams)', pica ? 0xffffff : 0x2b2a29, 0.9, 0.0, 'paint', { map: pica, side: T.DoubleSide }),
    hsInner: tex('Heat shield structure (composite honeycomb)', '#a4a6a4', 0.55, 0.3, { panelW: 0.5, panelH: 0.5, seam: 0.4, rivets: true, rivetPitch: 0.06, grime: 0.15, streaks: 0, seed: 41, tileM: 1.0 }, 'paint', { side: T.DoubleSide }),
    backshell: tex('Back shell (SLA-561V cork over aluminium, off-white)', '#e6e1d4', 0.62, 0.05, { panelW: 0.7, panelH: 0.5, seam: 0.4, rivets: true, rivetPitch: 0.06, grime: 0.2, streaks: 0.06, seed: 43, tileM: 1.4 }, 'paint', { side: T.DoubleSide }),
    bsInner: tex('Back shell inner skin (aluminium, grey primer)', '#8f9496', 0.55, 0.4, { panelW: 0.5, panelH: 0.4, seam: 0.45, rivets: true, rivetPitch: 0.05, grime: 0.2, streaks: 0, seed: 45, tileM: 1.0 }, 'paint', { side: T.DoubleSide }),
    rim: std('Interface ring (aluminium)', 0xb1b5b8, 0.35, 0.85, 'brushed'),
    frame: std('Structure (anodised aluminium)', 0x9a9fa3, 0.4, 0.8, 'brushed'),
    darkFrame: std('Strut (dark anodised aluminium)', 0x4a4e52, 0.45, 0.75, 'brushed'),
    steel: std('Fittings (stainless steel)', 0xa5a9ad, 0.3, 0.9, 'brushed'),
    titanium: std('Suspension tube (titanium)', 0xa9a8a2, 0.35, 0.85, 'brushed'),
    tungsten: std('Balance mass (tungsten)', 0x6d6f72, 0.35, 0.9, 'brushed'),
    cells: std('Solar cells (GaInP/GaAs/Ge)', cells ? 0xffffff : 0x1a2038, 0.22, 0.35, null, { map: cells }),
    panelBack: tex('Panel back (aluminium honeycomb)', '#8d9295', 0.55, 0.4, { panelW: 0.5, panelH: 0.5, seam: 0.4, rivets: true, rivetPitch: 0.06, grime: 0.12, streaks: 0, seed: 47, tileM: 1.0 }),
    tank: std('Propellant tank (titanium)', 0xb8b6b0, 0.32, 0.85, 'brushed'),
    heTank: std('Helium tank (composite overwrap)', 0x8a7a5a, 0.45, 0.2, 'paint'),
    white: std('Radiator / antenna (white paint)', 0xece9e1, 0.55, 0.0, 'paint'),
    box: std('Electronics box (black paint)', 0x26272a, 0.6, 0.2, 'paint'),
    gold: std('Thermal blanket (gold Kapton)', gold ? 0xffffff : 0xc9973a, 0.4, 0.8, 'foil', { map: gold }),
    amber: std('Thermal blanket (amber Kapton)', amber ? 0xffffff : 0xb8792a, 0.42, 0.7, 'foil', { map: amber }),
    silver: std('Thermal blanket (aluminised Kapton)', silver ? 0xffffff : 0xc3c6ca, 0.3, 0.9, 'foil', { map: silver }),
    cloth: std('Thermal cloth (white beta cloth)', cloth ? 0xffffff : 0xebe8df, 0.8, 0.0, 'cloth', { map: cloth }),
    lens: std('Lens (glass)', 0x10161c, 0.06, 0.4, null),
    nozzle: std('Engine nozzle (niobium, dark)', 0x4a4644, 0.45, 0.7, 'brushed', { side: T.DoubleSide }),
    body: tex('Rover warm electronics box (white paint)', '#e9e5da', 0.55, 0.05, { panelW: 0.45, panelH: 0.35, seam: 0.4, rivets: true, rivetPitch: 0.05, grime: 0.18, streaks: 0, seed: 53, tileM: 0.9 }),
    deck: tex('Rover deck (light grey)', '#cfcfca', 0.55, 0.1, { panelW: 0.4, panelH: 0.4, seam: 0.4, rivets: true, rivetPitch: 0.05, grime: 0.2, streaks: 0, seed: 55, tileM: 0.8 }),
    rtg: std('MMRTG fins (dark grey)', 0x34373b, 0.55, 0.45, 'paint'),
    wheel: std('Wheel tread (machined aluminium, JPL Morse holes)', tread ? 0xd8dadc : 0xb9bcbe, 0.6, 0.7, null, { map: tread, side: T.DoubleSide, envMapIntensity: 0.5 }),
    grouser: std('Wheel grouser (aluminium)', 0xa9adb0, 0.35, 0.85, 'brushed'),
    spoke: std('Wheel spoke (titanium, curved)', 0x9fa1a3, 0.35, 0.85, 'brushed'),
    cal: std('Mastcam calibration target', cal ? 0xffffff : 0xd9d6cc, 0.6, 0.0, null, { map: cal }),
    bit: std('Drill bit (steel, carbide tip)', 0x8d9196, 0.28, 0.95, 'brushed'),
    red: std('Remove-before-flight red', 0xa8322a, 0.5, 0.1, 'paint'),
  }
}

// ------------------------------------------------------------ small kit
function kit(G, anchors) {
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const V = (a) => (a.isVector3 ? a.clone() : new T.Vector3(...a))
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = V(a), B = V(b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Yv, d.normalize())
    return m
  }
  const aim = (g, name, geo, mat, p, dir) => { const m = add(g, name, geo, mat); m.position.copy(V(p)); m.quaternion.setFromUnitVectors(Yv, V(dir).normalize()); return m }
  const grp = (k, name, parent) => { const g = new T.Group(); g.name = name; parent.add(g); if (k) G[k] = g; return g }
  const anchor = (k, g, p) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.copy(V(p)); g.add(o); anchors[k] = o }
  return { add, tube, aim, grp, anchor, V }
}
/** a flat polygon prism from 2-D points [x, z], between heights y0 and y1 */
function prism(pts, y0, y1) {
  const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, z)))
  const g = new T.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false })
  g.rotateX(PI / 2)
  g.translate(0, y1, 0)
  return g
}
const ngon = (n, r, a0 = 0) => Array.from({ length: n }, (_, i) => [Math.sin(a0 + (i * 2 * PI) / n) * r, Math.cos(a0 + (i * 2 * PI) / n) * r])

// ======================================================================= aeroshell
function heatShield(K, M, root) {
  const H = MSL.hs
  const g = K.grp('heatshield', 'Heat shield (70° sphere-cone, Ø 4.5 m, PICA)', root)
  const pts = []
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * 20 * D2R; pts.push([H.Rn * Math.sin(a), H.Rn * (1 - Math.cos(a))]) }
  pts.push([H.rP, H.yT + (H.rP - H.rT) * T20])
  for (let i = 1; i <= 10; i++) { const th = -70 * D2R * (1 - i / 10); pts.push([H.rc + H.Rs * Math.cos(th), H.yc + H.Rs * Math.sin(th)]) }
  K.add(g, 'Heat shield TPS (PICA, 113 tiles, Ø 4.5 m)', lathe(pts, 192), M.pica)
  const inner = pts.filter(([r]) => r < H.R - 0.05).map(([r, y]) => [r, y + H.t]).reverse()
  K.add(g, 'Heat shield structure (inner skin)', lathe(inner, 192), M.hsInner)
  K.add(g, 'Heat shield interface ring', new T.TorusGeometry(H.R - 0.03, 0.03, 10, 192).rotateX(PI / 2), M.rim, [0, H.yc + 0.012, 0])
  for (let k = 0; k < 16; k++) {
    const d = radial((k * PI) / 8)
    const r0 = 0.55, r1 = H.R - 0.1
    K.tube(g, 'Heat shield rib', d.clone().multiplyScalar(r0).setY(hsY(r0) + H.t + 0.02), d.clone().multiplyScalar(r1).setY(hsY(r1) + H.t + 0.02), 0.022, M.frame, 6)
  }
  K.add(g, 'Heat shield rib ring', new T.TorusGeometry(0.55, 0.024, 8, 64).rotateX(PI / 2), M.frame, [0, hsY(0.55) + H.t + 0.02, 0])
  // MEDLI: 7 pressure ports + 7 thermocouple plugs [S], small discs on the forebody
  const R = rng(5)
  for (let k = 0; k < 14; k++) {
    const r = 0.15 + 1.7 * R(), a = R() * 2 * PI, d = radial(a)
    const n = r < H.rT ? new T.Vector3(d.x * r, -(H.Rn - hsY(r)), d.z * r).normalize().negate() : d.clone().multiplyScalar(-S20).setY(-C20).normalize()
    K.aim(g, k < 7 ? 'MEDLI pressure port (MEADS)' : 'MEDLI thermocouple plug (MISP)', new T.CylinderGeometry(0.018, 0.018, 0.006, 12), M.steel, d.clone().multiplyScalar(r).setY(hsY(r) - 0.0025), n.clone().negate())
  }
  K.anchor('heatshield', g, radial(200 * D2R).multiplyScalar(1.6).setY(hsY(1.6)))
  return g
}

function backshell(K, M, root) {
  const H = MSL.hs
  const g = K.grp('backshell', 'Back shell (3 cones + parachute cone)', root)
  K.add(g, 'Back shell (white, cork ablator)', lathe([...BSP, [0, BS_TOP]], 192), M.backshell)
  const inner = BSP.map(([r, y], i) => [i === 0 ? r - 0.05 : r - MSL.bs.t * 1.3, i === 0 ? y + 0.02 : y - (i === BSP.length - 1 ? MSL.bs.t : 0)])
  K.add(g, 'Back shell inner skin', lathe([...inner, [0, BS_TOP - MSL.bs.t]].reverse(), 192), M.bsInner)
  K.add(g, 'Back shell lower ring', new T.TorusGeometry(H.R - 0.025, 0.026, 10, 192).rotateX(PI / 2), M.rim, [0, H.yc + 0.04, 0])
  K.add(g, 'Cone joint ring', new T.TorusGeometry(1.3, 0.018, 8, 128).rotateX(PI / 2), M.rim, [0, 2.0, 0])
  K.add(g, 'Parachute cone ring', new T.TorusGeometry(1.115, 0.02, 8, 128).rotateX(PI / 2), M.rim, [0, 2.23, 0])
  // 16 stringers inside the big cone
  for (let k = 0; k < 16; k++) {
    const d = radial(((k + 0.5) * PI) / 8)
    const yA = H.yc + 0.12, yB = 1.96
    K.tube(g, 'Back shell stringer', d.clone().multiplyScalar(bsIn(yA) - 0.018).setY(yA), d.clone().multiplyScalar(bsIn(yB) - 0.018).setY(yB), 0.018, M.frame, 6)
  }
  // the mortar and the parachute (21.5 m disk-gap-band) under the top cover [S]
  K.add(g, 'Mortar cover (pushed off with the chute)', lathe([[0.84, BS_TOP - 0.004], [0.84, BS_TOP + 0.02], [0.6, BS_TOP + 0.05], [0, BS_TOP + 0.06]], 96), M.white)
  K.add(g, 'Parachute mortar (canister)', new T.CylinderGeometry(0.3, 0.32, 0.5, 40), M.frame, [0, BS_TOP - MSL.bs.t - 0.25, 0])
  K.anchor('mortar', g, [0, BS_TOP + 0.06, 0])
  // back-shell antennas: parachute LGA, tilted LGA, PUHF [S]
  K.add(g, 'Parachute low-gain antenna', new T.CylinderGeometry(0.07, 0.07, 0.03, 20), M.white, [0.45, BS_TOP + 0.015, 0.45])
  {
    const d = radial(150 * D2R), y = 1.6, n = new T.Vector3(d.x * 0.766, 0.643, d.z * 0.766)
    K.aim(g, 'Tilted low-gain antenna (X-band)', new T.CylinderGeometry(0.09, 0.09, 0.05, 20), M.white, d.clone().multiplyScalar(bsR(y) + 0.015).setY(y + 0.015), n)
  }
  {
    const d = radial(250 * D2R), y = 2.45
    K.aim(g, 'Parachute UHF antenna', new T.BoxGeometry(0.16, 0.03, 0.16), M.white, d.clone().multiplyScalar(bsR(y) + 0.01).setY(y), d.clone().setY(0.25))
  }
  // RCS: 8 thrusters, 4 pairs on the upper back shell (302 N each) [S]
  const nf = nozzleSurface(M.nozzle)
  for (let k = 0; k < 4; k++) {
    const a = (45 + 90 * k) * D2R, d = radial(a), t = radial(a + PI / 2), y = 1.88
    const p = d.clone().multiplyScalar(bsR(y)).setY(y)
    const pod = K.add(g, 'RCS thruster pod', new T.BoxGeometry(0.22, 0.1, 0.12), M.frame, p.clone().addScaledVector(d, 0.04).toArray())
    pod.rotation.y = a
    for (const s of [-1, 1]) K.aim(g, 'RCS thruster (302 N)', nozzleGeometry(0.012, 0.03, 0.07, 16).rotateX(PI), nf, p.clone().addScaledVector(d, 0.1).addScaledVector(t, s * 0.06), d.clone().addScaledVector(t, s * 0.6))
    if (k === 0) K.anchor('rcs', g, p.clone().addScaledVector(d, 0.14).toArray())
  }
  // balance masses: 2 x 75 kg cruise (CBM), ejected before entry; 6 x 25 kg entry (EBM), ejected before the chute [S]
  const cbm = K.grp('cbm', 'Cruise balance masses (2 x 75 kg tungsten)', g)
  const cbms = []
  for (const s of [-1, 1]) {
    const a = (180 + s * 12) * D2R, d = radial(a), y = 1.08
    const p = d.clone().multiplyScalar(bsR(y) + 0.09).setY(y + 0.02)
    const m = K.add(cbm, 'Cruise balance mass (75 kg tungsten)', new T.CylinderGeometry(0.1, 0.1, 0.36, 24), M.tungsten, p.toArray())
    m.quaternion.setFromUnitVectors(Yv, new T.Vector3(-d.z, 0, d.x))
    K.add(cbm, 'CBM ejector bracket', new T.BoxGeometry(0.12, 0.05, 0.12), M.frame, d.clone().multiplyScalar(bsR(y) + 0.02).setY(y + 0.02).toArray()).rotation.y = a
    cbms.push({ m, d })
  }
  K.anchor('cbm', cbm, radial(180 * D2R).multiplyScalar(bsR(1.08) + 0.2).setY(1.1))
  const ebm = K.grp('ebm', 'Entry balance masses (6 x 25 kg tungsten)', g)
  const ebms = []
  for (let k = 0; k < 6; k++) {
    const a = (-25 + 10 * k) * D2R, d = radial(a), y = 0.98
    const p = d.clone().multiplyScalar(bsR(y) + 0.07).setY(y)
    const m = K.add(ebm, 'Entry balance mass (25 kg tungsten)', new T.CylinderGeometry(0.06, 0.06, 0.24, 20), M.tungsten, p.toArray())
    m.quaternion.setFromUnitVectors(Yv, new T.Vector3(-d.z, 0, d.x))
    K.add(ebm, 'EBM ejector bracket', new T.BoxGeometry(0.08, 0.04, 0.08), M.frame, d.clone().multiplyScalar(bsR(y) + 0.01).setY(y).toArray()).rotation.y = a
    ebms.push({ m, d })
  }
  K.anchor('ebm', ebm, radial(0).multiplyScalar(bsR(0.98) + 0.15).setY(1.0))
  K.anchor('backshell', g, radial(200 * D2R).multiplyScalar(bsR(1.5)).setY(1.5))
  return { g, cbms, ebms }
}

// ======================================================================= cruise stage
function cruise(K, M, root) {
  const C = MSL.cs
  const g = K.grp('cruise', 'Cruise stage', root)
  const rCone = bsR(C.y0 - 0.04)
  K.add(g, 'Cruise stage adapter flange', lathe([[rCone - 0.002, C.y0 - 0.06], [C.rIn + 0.005, C.y0 - 0.06], [C.rIn + 0.005, C.y0 - 0.02], [rCone - 0.002, C.y0 - 0.02], [rCone - 0.002, C.y0 - 0.06]], 128), M.steel)
  K.add(g, 'Cruise stage inner ring', new T.CylinderGeometry(C.rIn, C.rIn, C.y1 - C.y0 + 0.04, 128, 1, true).translate(0, (C.y0 + C.y1) / 2 - 0.02, 0), M.frame)
  K.add(g, 'Cruise stage outer rim', new T.CylinderGeometry(C.R, C.R, C.y1 - C.y0, 192, 1, true).translate(0, (C.y0 + C.y1) / 2, 0), M.white)
  K.add(g, 'Cruise solar array (12.8 m², triple-junction GaAs)', new T.RingGeometry(C.rIn, C.R, 192, 4).rotateX(-PI / 2).translate(0, C.y1, 0), M.cells)
  K.add(g, 'Solar array substrate', lathe([[C.rIn, C.y1 - 0.03], [C.R, C.y1 - 0.03], [C.R, C.y1 - 0.002], [C.rIn, C.y1 - 0.002], [C.rIn, C.y1 - 0.03]], 192), M.panelBack)
  K.add(g, 'Cruise stage lower deck', lathe([[C.rIn, C.y0], [C.R, C.y0], [C.R, C.y0 + 0.02], [C.rIn, C.y0 + 0.02], [C.rIn, C.y0]], 192), M.panelBack)
  for (let k = 0; k < 6; k++) {
    const d = radial((k * PI) / 3)
    K.tube(g, 'Array panel seam (6 panels)', d.clone().multiplyScalar(C.rIn).setY(C.y1 + 0.002), d.clone().multiplyScalar(C.R).setY(C.y1 + 0.002), 0.008, M.frame, 6)
  }
  // 10 radiators round the rim [S]
  for (let k = 0; k < 10; k++) {
    const a = (k + 0.5) * (2 * PI / 10), d = radial(a)
    const b = K.add(g, 'Radiator (pumped fluid loop, MMRTG heat)', new T.BoxGeometry(1.0, C.y1 - C.y0 - 0.06, 0.02), M.white, d.clone().multiplyScalar(C.R + 0.011).setY((C.y0 + C.y1) / 2).toArray())
    b.rotation.y = a
    K.add(g, 'Radiator fluid line', new T.TorusGeometry(C.R + 0.025, 0.006, 6, 24, 0.36), M.steel, [0, C.y0 + 0.05, 0]).rotation.set(PI / 2, 0, -a + PI / 2 - 0.18)
  }
  // 2 hydrazine tanks Ø 48 cm under the deck [S]
  for (const a of [90, 270]) {
    const d = radial(a * D2R), c = d.clone().multiplyScalar(1.62).setY(C.y0 - 0.24)
    K.add(g, 'Hydrazine tank (Ø 48 cm)', new T.SphereGeometry(0.24, 28, 18), M.tank, c.toArray())
    K.add(g, 'Tank strap', new T.TorusGeometry(0.242, 0.01, 6, 40), M.steel, c.toArray()).quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d)
  }
  // 8 thrusters, 2 clusters of 4 (5 N) [S]
  const tf = nozzleSurface(M.steel)
  for (const a of [0, 180]) {
    const d = radial(a * D2R), t = radial(a * D2R + PI / 2), p = d.clone().multiplyScalar(C.R - 0.15).setY(C.y0 - 0.05)
    K.add(g, 'Thruster cluster (4 x 5 N)', new T.BoxGeometry(0.16, 0.1, 0.16), M.frame, p.toArray()).rotation.y = a * D2R
    for (const s of [-1, 1]) {
      K.aim(g, 'Thruster (5 N, axial)', nozzleGeometry(0.008, 0.02, 0.045, 12).rotateX(PI), tf, p.clone().addScaledVector(t, s * 0.04).setY(p.y - 0.05), new T.Vector3(0, -1, 0))
      K.aim(g, 'Thruster (5 N, lateral)', nozzleGeometry(0.008, 0.02, 0.045, 12).rotateX(PI), tf, p.clone().addScaledVector(t, s * 0.08).setY(p.y - 0.015), t.clone().multiplyScalar(s))
    }
  }
  // medium-gain antenna, star scanner, Sun sensors [S]
  const mga = radial(30 * D2R).multiplyScalar(C.rIn + 0.14)
  K.add(g, 'Medium-gain antenna horn', lathe([[0.06, 0], [0.08, 0.04], [0.14, 0.26], [0.13, 0.26], [0.07, 0.04], [0.05, 0]], 32), M.white, [mga.x, C.y1, mga.z])
  K.anchor('mga', g, [mga.x, C.y1 + 0.28, mga.z])
  const ss = radial(125 * D2R)
  K.add(g, 'Star scanner', new T.BoxGeometry(0.14, 0.12, 0.16), M.box, ss.clone().multiplyScalar(C.R - 0.3).setY(C.y0 - 0.06).toArray()).rotation.y = 125 * D2R
  K.add(g, 'Sun sensor head', new T.BoxGeometry(0.07, 0.04, 0.07), M.silver, radial(300 * D2R).multiplyScalar(C.rIn + 0.1).setY(C.y1 + 0.02).toArray())
  for (let k = 0; k < 4; k++) {
    const a = (45 + 90 * k) * D2R, d = radial(a)
    K.add(g, 'Cruise electronics (white radiator face)', new T.BoxGeometry(0.3, 0.16, 0.18), M.white, d.clone().multiplyScalar(C.rIn + 0.35).setY(C.y0 - 0.08).toArray()).rotation.y = a
  }
  K.anchor('cells', g, radial(330 * D2R).multiplyScalar(1.7).setY(C.y1 + 0.01))
  return g
}

// ======================================================================= descent stage
function descentStage(K, M, root, pivots, anchors) {
  const ds = K.grp('ds', 'Descent stage (sky crane)', root)
  ds.position.y = MSL.dsY
  const oct = ngon(8, 0.85, PI / 8)
  K.add(ds, 'Descent stage lower deck', prism(oct, 0, 0.05), M.frame)
  K.add(ds, 'Descent stage upper deck', prism(oct, 0.2, 0.25), M.frame)
  oct.forEach(([x, z], i) => {
    K.tube(ds, 'Deck post', [x * 0.97, 0.05, z * 0.97], [x * 0.97, 0.2, z * 0.97], 0.025, M.frame, 8)
    const [x2, z2] = oct[(i + 1) % 8]
    const mx = (x + x2) / 2, mz = (z + z2) / 2, len = Math.hypot(x2 - x, z2 - z)
    const panel = K.add(ds, i % 2 ? 'Side panel (gold Kapton blanket)' : 'Side panel (amber Kapton blanket)', new T.BoxGeometry(len * 0.9, 0.15, 0.012), i % 2 ? M.gold : M.amber, [mx * 0.985, 0.125, mz * 0.985])
    panel.rotation.y = Math.atan2(mx, mz)
  })
  // 4 outriggers, 4 engine pairs (8 MLE, 3.3 kN each, canted outward) [S]
  const nf = nozzleSurface(M.nozzle)
  pivots.mle = []
  for (let k = 0; k < 4; k++) {
    const a = (45 + 90 * k) * D2R, d = radial(a), t = radial(a + PI / 2)
    const pm = d.clone().multiplyScalar(1.3).setY(-0.16)
    K.tube(ds, 'Outrigger (upper)', d.clone().multiplyScalar(0.78).setY(0.22), pm.clone().setY(pm.y + 0.06), 0.03, M.frame, 8)
    K.tube(ds, 'Outrigger (lower)', d.clone().multiplyScalar(0.78).setY(0.02), pm.clone().setY(pm.y + 0.02), 0.03, M.frame, 8)
    const mount = K.add(ds, 'Engine pair mount', new T.BoxGeometry(0.4, 0.12, 0.16), M.darkFrame, pm.clone().setY(pm.y + 0.04).toArray())
    mount.rotation.y = a
    for (const s of [-1, 1]) {
      const top = pm.clone().addScaledVector(t, s * 0.12).setY(pm.y - 0.02)
      const dir = new T.Vector3(0, -1, 0).addScaledVector(d, 0.27).normalize() // ~15° outward [S canted, E angle]
      K.aim(ds, 'MLE throttle valve (Moog)', new T.CylinderGeometry(0.04, 0.04, 0.08, 14), M.steel, top.clone().addScaledVector(dir, -0.0).setY(top.y + 0.02), dir)
      const ch = K.aim(ds, 'MLE chamber', new T.CylinderGeometry(0.035, 0.03, 0.1, 16), M.steel, top.clone().addScaledVector(dir, 0.07), dir)
      void ch
      const nz = K.aim(ds, 'Mars Lander Engine nozzle (MR-80B, 3.3 kN)', nozzleGeometry(0.028, 0.085, 0.27, 28).rotateX(PI), nf, top.clone().addScaledVector(dir, 0.12 + 0.135), dir)
      pivots.mle.push({ p: top.clone().addScaledVector(dir, 0.39), dir: dir.clone(), nz })
    }
    if (k === 0) K.anchor('mle', ds, pm.clone().addScaledVector(d, 0.1).setY(pm.y - 0.3))
  }
  // 3 hydrazine tanks (390 kg) + 2 helium tanks [S]; Ø [D/E]
  for (const az of [30, 150, 270]) {
    const c = radial(az * D2R).multiplyScalar(0.5).setY(0.25 + 0.32)
    K.add(ds, 'Hydrazine tank (≈130 kg)', new T.SphereGeometry(0.32, 32, 20), M.tank, c.toArray())
    K.add(ds, 'Tank girth ring', new T.TorusGeometry(0.322, 0.012, 6, 48).rotateX(PI / 2), M.steel, c.toArray())
  }
  for (const az of [90, 210]) {
    const c = radial(az * D2R).multiplyScalar(0.62).setY(0.25 + 0.2)
    K.add(ds, 'Helium pressurant tank', new T.SphereGeometry(0.2, 28, 18), M.heTank, c.toArray())
  }
  K.anchor('tanks', ds, radial(30 * D2R).multiplyScalar(0.7).setY(0.7))
  // electronics: descent-stage avionics on the upper deck
  K.add(ds, 'Descent electronics (DEA)', new T.BoxGeometry(0.28, 0.16, 0.22), M.box, radial(330 * D2R).multiplyScalar(0.62).setY(0.33).toArray()).rotation.y = 330 * D2R
  // BUD: bridle umbilical and descent-rate limiter, ~0.67 m cone in the middle [S]
  K.add(ds, 'Bridle umbilical device (BUD, 0.67 m)', lathe([[0.07, -0.1], [0.18, 0.05], [0.18, 0.47], [0.1, 0.57], [0, 0.57]], 40), M.silver)
  K.add(ds, 'BUD exit ring', new T.TorusGeometry(0.075, 0.015, 8, 24).rotateX(PI / 2), M.steel, [0, -0.1, 0])
  K.anchor('bud', ds, [0, -0.1, 0])
  // terminal descent sensor: 6 dishes at different angles [S]
  {
    const a = 300 * D2R, d = radial(a)
    const c = d.clone().multiplyScalar(0.52).setY(-0.07)
    const br = K.add(ds, 'Radar bracket (terminal descent sensor)', new T.BoxGeometry(0.46, 0.04, 0.3), M.darkFrame, [c.x, -0.02, c.z])
    br.rotation.y = a
    const t = radial(a + PI / 2)
    for (let i = 0; i < 6; i++) {
      const u = (i % 3) - 1, v = i < 3 ? -1 : 1
      const p = c.clone().addScaledVector(t, u * 0.15).addScaledVector(d, v * 0.07).setY(-0.055)
      const dir = new T.Vector3(0, -1, 0).addScaledVector(t, u * 0.5).addScaledVector(d, v * 0.35 + 0.1).normalize()
      K.aim(ds, 'Radar antenna (Ka-band dish)', new T.CylinderGeometry(0.065, 0.065, 0.03, 20), M.white, p, dir)
    }
    K.anchor('radar', ds, c.clone().setY(-0.12))
  }
  // struts up to the back shell (the separation bolts) [M]
  for (let k = 0; k < 4; k++) {
    const d = radial((90 * k) * D2R)
    const yW = MSL.dsY + 0.3
    const outer = d.clone().multiplyScalar(bsIn(yW + 0.1) - 0.065).setY(yW + 0.1 - MSL.dsY)
    K.tube(ds, 'Back-shell attach strut', d.clone().multiplyScalar(0.8).setY(0.24), outer, 0.025, M.darkFrame, 8)
    K.add(ds, 'Back-shell separation fitting', new T.BoxGeometry(0.08, 0.08, 0.08), M.steel, outer.toArray())
  }
  // rover attach posts (pyro bolts): 3 points on the rover deck [S count]
  const postL = MSL.dsY - (MSL.rovY + MSL.rv.deck)
  for (const [x, z] of MSL.bud.attach) K.add(ds, 'Rover separation bolt post', new T.CylinderGeometry(0.035, 0.045, postL, 12), M.steel, [x, -postL / 2, z])
  K.anchor('ds', ds, radial(160 * D2R).multiplyScalar(0.9).setY(0.15))
  return ds
}

// ======================================================================= rover
function wheelGeometry(M, K, parent, side) {
  const RV = MSL.rv
  const w = new T.Group()
  w.name = 'Wheel (Ø 0.50 m)'
  parent.add(w)
  const spin = new T.Group(); spin.name = 'wheel spin'; w.add(spin)
  K.add(spin, 'Wheel tread (aluminium, 0.75 mm skin)', new T.CylinderGeometry(RV.wheelR, RV.wheelR, RV.wheelW, 48, 1, true).rotateZ(PI / 2), M.wheel)
  // 19 chevron grousers [S]
  const gl = []
  for (let k = 0; k < 19; k++) {
    const a = (k / 19) * 2 * PI
    for (const s of [-1, 1]) {
      const g = new T.BoxGeometry(0.21, 0.012, 0.012)
      g.rotateY(s * 0.32)
      g.translate(s * 0.1, RV.wheelR + 0.006, 0)
      g.rotateX(a)
      gl.push(g)
    }
  }
  K.add(spin, 'Wheel grousers (19 chevrons)', mergeGeometries(gl), M.grouser)
  // rim lips and the curved titanium spokes on the outer face [S]
  for (const e of [-1, 1]) K.add(spin, 'Wheel rim lip', new T.TorusGeometry(RV.wheelR - 0.008, 0.009, 6, 48).rotateY(PI / 2), M.wheel, [e * (RV.wheelW / 2 - 0.009), 0, 0])
  const xo = side * (RV.wheelW / 2 - 0.05)
  const sl = []
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 2 * PI
    const pts = []
    for (let i = 0; i <= 8; i++) {
      const u = i / 8, r = 0.075 + (RV.wheelR - 0.085) * u, th = a + 0.9 * Math.sin(u * PI * 0.9)
      pts.push(new T.Vector3(xo * (0.6 + 0.4 * u), r * Math.cos(th), r * Math.sin(th)))
    }
    sl.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, 0.011, 6, false))
  }
  K.add(spin, 'Wheel spokes (6, curved titanium)', mergeGeometries(sl), M.spoke)
  K.add(spin, 'Wheel hub', new T.CylinderGeometry(0.08, 0.08, RV.wheelW * 0.55, 20).rotateZ(PI / 2), M.frame, [xo * 0.3, 0, 0])
  K.add(spin, 'Hub cap', new T.CylinderGeometry(0.055, 0.06, 0.03, 20).rotateZ(PI / 2), M.steel, [xo * 0.3 + side * (RV.wheelW * 0.275 + 0.012), 0, 0])
  return { w, spin }
}

function rover(K, M, root, pivots, anchors, state) {
  const RV = MSL.rv
  const rov = K.grp('rover', 'Curiosity rover', root)
  rov.position.y = state === 'rover' ? 0 : MSL.rovY
  const body = K.grp('body', 'Rover body', rov)
  const bl = RV.bodyZ1 - RV.bodyZ0, bz = (RV.bodyZ0 + RV.bodyZ1) / 2
  K.add(body, 'Warm electronics box (WEB)', new T.BoxGeometry(2 * RV.bodyHW, RV.deck - RV.belly - 0.03, bl), M.body, [0, (RV.belly + RV.deck - 0.03) / 2, bz])
  K.add(body, 'Rover deck (top plate)', new T.BoxGeometry(2 * RV.bodyHW + 0.04, 0.03, bl + 0.04), M.deck, [0, RV.deck - 0.015, bz])
  for (const s of [-1, 1]) K.add(body, 'WEB side panel (white)', new T.BoxGeometry(0.012, 0.36, bl - 0.2), M.white, [s * (RV.bodyHW + 0.006), RV.belly + 0.24, bz])
  K.anchor('rover', body, [0.3, RV.deck + 0.02, -0.2])
  // the inside: SAM (40 kg) and CheMin, the largest instruments, in the body [S]
  K.add(body, 'SAM (sample analysis at Mars, 40 kg)', new T.BoxGeometry(0.55, 0.38, 0.5), M.silver, [-0.25, RV.belly + 0.19, 0.2]).userData.cutaway = true
  K.add(body, 'CheMin (X-ray diffraction)', new T.BoxGeometry(0.25, 0.25, 0.25), M.gold, [0.3, RV.belly + 0.125, 0.25]).userData.cutaway = true
  K.add(body, 'Rover computer (RAD750, A/B)', new T.BoxGeometry(0.3, 0.16, 0.22), M.box, [0.3, RV.belly + 0.08, -0.4]).userData.cutaway = true
  K.add(body, 'Li-ion batteries (2 x 42 A·h)', new T.BoxGeometry(0.4, 0.14, 0.2), M.box, [-0.25, RV.belly + 0.07, -0.5]).userData.cutaway = true
  // deck instruments and inlets [S]
  const deckBox = (name, mat, w, h, d, x, z) => K.add(body, name, new T.BoxGeometry(w, h, d), mat, [x, RV.deck + h / 2, z])
  deckBox('SAM inlet (with cover)', M.steel, 0.07, 0.04, 0.07, -0.18, 0.5)
  deckBox('SAM inlet (with cover)', M.steel, 0.07, 0.04, 0.07, -0.3, 0.5)
  deckBox('CheMin inlet (funnel + cover)', M.steel, 0.09, 0.05, 0.09, -0.5, 0.5)
  K.anchor('inlet', body, [-0.3, RV.deck + 0.06, 0.5])
  deckBox('RAD (radiation detector)', M.box, 0.14, 0.12, 0.14, 0.05, 0.1)
  deckBox('REMS UV sensor (6 bands)', M.white, 0.08, 0.03, 0.08, -0.15, 0.12)
  deckBox('CHIMRA sample observation tray', M.white, 0.16, 0.02, 0.1, -0.45, 0.28)
  K.add(body, 'Mastcam calibration target', new T.CylinderGeometry(0.06, 0.06, 0.03, 24), M.cal, [0.62, RV.deck + 0.015, 0.15])
  deckBox('Spare drill bit box', M.frame, 0.1, 0.05, 0.14, -0.6, 0.72)
  // the differential bar across the deck, drop links to the rockers [S rocker-bogie, E layout]
  const dz = MSL.piv.r[1]
  deckBox('Differential pivot', M.titanium, 0.14, 0.06, 0.12, 0, dz)
  K.tube(body, 'Differential bar (titanium)', [-0.86, RV.deck + 0.05, dz], [0.86, RV.deck + 0.05, dz], 0.022, M.titanium, 10)
  // MMRTG at the rear, angled up [S size, E angle]
  {
    const base = new T.Vector3(0, 0.86, RV.bodyZ0), dir = new T.Vector3(0, Math.sin(15 * D2R), -Math.cos(15 * D2R)), L = 0.62
    const g = new T.Group(); g.name = 'MMRTG (Ø 0.64 m, 110 W, 4.8 kg PuO2)'; body.add(g)
    g.position.copy(base); g.quaternion.setFromUnitVectors(Yv, dir)
    K.add(g, 'MMRTG mount plate', new T.CylinderGeometry(0.2, 0.2, 0.04, 24), M.frame, [0, 0.02, 0])
    K.add(g, 'MMRTG generator housing', new T.CylinderGeometry(0.2, 0.2, L - 0.04, 24), M.rtg, [0, 0.04 + (L - 0.04) / 2, 0])
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 2 * PI
      const f = K.add(g, 'MMRTG fin', new T.BoxGeometry(0.12, L - 0.1, 0.014), M.rtg, [Math.sin(a) * 0.26, 0.06 + (L - 0.1) / 2, Math.cos(a) * 0.26])
      f.rotation.y = a + PI / 2
    }
    K.anchor('rtg', g, [0.26, L * 0.6, 0])
    K.tube(body, 'RTG strut', [0.18, RV.belly + 0.05, RV.bodyZ0], [0.18, 0.75, RV.bodyZ0 - 0.18], 0.02, M.darkFrame, 8)
    K.tube(body, 'RTG strut', [-0.18, RV.belly + 0.05, RV.bodyZ0], [-0.18, 0.75, RV.bodyZ0 - 0.18], 0.02, M.darkFrame, 8)
  }
  // HGA (hexagonal, ~0.3 m) on a 2-axis gimbal, left rear of the deck [S]
  {
    const at = [0.5, RV.deck, -0.55]
    K.add(body, 'HGA gimbal base', new T.CylinderGeometry(0.05, 0.06, 0.08, 16), M.frame, [at[0], RV.deck + 0.04, at[2]])
    const az = pivot(body, 'hga_az', [at[0], RV.deck + 0.08, at[2]], [0, 1, 0]); pivots.hgaAz = az
    K.add(az, 'HGA gimbal arm', new T.BoxGeometry(0.05, 0.07, 0.05), M.frame, [0, 0.035, 0])
    const el = pivot(az, 'hga_el', [0, 0.07, 0], [1, 0, 0]); pivots.hgaEl = el
    K.add(el, 'High-gain antenna (X-band, hexagonal, ~0.3 m)', new T.CylinderGeometry(0.16, 0.16, 0.03, 6), M.white, [0, 0.03, 0])
    K.add(el, 'HGA face', new T.CylinderGeometry(0.145, 0.145, 0.006, 6), M.silver, [0, 0.048, 0])
    K.anchor('hga', el, [0, 0.06, 0])
  }
  // RUHF (helix) on the right rear corner, RLGA [S]
  K.add(body, 'UHF antenna mast', new T.CylinderGeometry(0.03, 0.035, 0.06, 12), M.frame, [-0.66, RV.deck + 0.03, -0.85])
  K.add(body, 'Rover UHF antenna (RUHF, helix)', new T.CylinderGeometry(0.06, 0.06, 0.2, 16), M.white, [-0.66, RV.deck + 0.16, -0.85])
  K.anchor('ruhf', body, [-0.66, RV.deck + 0.26, -0.85])
  K.add(body, 'Rover low-gain antenna (RLGA)', new T.CylinderGeometry(0.03, 0.04, 0.16, 12), M.white, [-0.6, RV.deck + 0.08, -0.4])
  // Hazcams: front pairs 0.68 m up, rear 0.78 m [S]; DAN on the hips [S]
  for (const s of [-1, 1]) {
    K.add(body, 'Front Hazcam pair (124°)', new T.BoxGeometry(0.2, 0.06, 0.05), M.box, [s * 0.3, 0.68, RV.bodyZ1 + 0.025])
    for (const e of [-1, 1]) K.add(body, 'Hazcam lens', new T.CylinderGeometry(0.014, 0.014, 0.012, 12).rotateX(PI / 2), M.lens, [s * 0.3 + e * 0.083, 0.68, RV.bodyZ1 + 0.056])
    K.add(body, 'Rear Hazcam pair', new T.BoxGeometry(0.14, 0.05, 0.05), M.box, [s * 0.4, 0.78, RV.bodyZ0 - 0.025])
  }
  K.anchor('hazcam', body, [0.3, 0.68, RV.bodyZ1 + 0.07])
  K.add(body, 'DAN neutron generator (right hip)', new T.BoxGeometry(0.06, 0.12, 0.28), M.box, [-RV.bodyHW - 0.03, 0.72, -0.55])
  K.add(body, 'DAN detectors (left hip)', new T.BoxGeometry(0.06, 0.1, 0.2), M.box, [RV.bodyHW + 0.03, 0.72, -0.6])
  K.add(body, 'MARDI descent imager', new T.CylinderGeometry(0.03, 0.03, 0.06, 14), M.box, [0.5, RV.belly - 0.03, 0.6])
  // the rocker pivots (bearing through the body side)
  for (const s of [-1, 1]) K.add(body, 'Rocker pivot bearing', new T.CylinderGeometry(0.05, 0.05, RV.linkX - RV.bodyHW + 0.02, 16).rotateZ(PI / 2), M.titanium, [s * (RV.bodyHW + RV.linkX) / 2, MSL.piv.r[0], dz])
  for (const s of [-1, 1]) K.tube(body, 'Differential drop link', [s * 0.86, RV.deck + 0.05, dz], [s * 0.86, MSL.piv.r[0] + 0.04, dz], 0.016, M.titanium, 8)
  // bridle fittings on the deck (3) [S]
  for (const [x, z] of MSL.bud.attach) deckBox('Bridle / separation fitting', M.steel, 0.09, 0.02, 0.09, x, z)

  // ---------------------------------------------------------------- mobility: rocker-bogie, 6 wheels
  const [pry, prz] = MSL.piv.r, [bby, bbz] = MSL.piv.b
  pivots.rocker = []; pivots.bogie = []; pivots.legs = []
  const wheels = []
  const leg = (parent, name, top, s, corner) => {
    const lg = new T.Group(); lg.name = name; lg.position.set(0, top[0], top[1]); parent.add(lg)
    if (corner) K.add(lg, 'Steering actuator', new T.BoxGeometry(0.11, 0.1, 0.11), M.box, [0, 0.0, 0])
    else K.add(lg, 'Leg knuckle', new T.BoxGeometry(0.08, 0.08, 0.08), M.titanium, [0, 0, 0])
    const steer = new T.Group(); steer.name = 'steer'; lg.add(steer)
    const h = RV.legTop - RV.wheelR
    K.add(steer, 'Wheel leg (titanium)', new T.CylinderGeometry(0.03, 0.03, h, 10), M.titanium, [0, -h / 2, 0])
    K.add(steer, 'Drive actuator housing', new T.CylinderGeometry(0.06, 0.06, 0.1, 16).rotateZ(PI / 2), M.box, [s * 0.0, -h, 0])
    const wheelX = s * (RV.track / 2) - s * RV.linkX
    K.tube(steer, 'Wheel axle', [0, -h, 0], [wheelX - s * RV.wheelW * 0.275, -h, 0], 0.035, M.steel, 12)
    const wg = wheelGeometry(M, K, steer, s)
    wg.w.position.set(wheelX, -h, 0)
    wheels.push(wg)
    return { lg, steer, wg }
  }
  for (const s of [-1, 1]) {
    const side = new T.Group(); side.name = s > 0 ? 'Left suspension' : 'Right suspension'; side.position.x = s * RV.linkX; rov.add(side)
    const rk = pivot(side, `rocker_${s > 0 ? 'L' : 'R'}`, [0, pry, prz], [1, 0, 0])
    K.add(rk, 'Rocker hub', new T.CylinderGeometry(0.06, 0.06, 0.1, 16).rotateZ(PI / 2), M.titanium)
    K.tube(rk, 'Rocker (titanium tube, to the bogie)', [0, 0, 0], [0, bby - pry, bbz - prz], 0.04, M.titanium, 12)
    K.tube(rk, 'Rocker (titanium tube, to the rear wheel)', [0, 0, 0], [0, RV.legTop - pry, RV.zR - prz], 0.04, M.titanium, 12)
    const rear = leg(rk, 'Rear wheel leg', [RV.legTop - pry, RV.zR - prz], s, true)
    const bg = pivot(rk, `bogie_${s > 0 ? 'L' : 'R'}`, [0, bby - pry, bbz - prz], [1, 0, 0])
    K.add(bg, 'Bogie pivot', new T.CylinderGeometry(0.055, 0.055, 0.1, 16).rotateZ(PI / 2), M.titanium)
    K.tube(bg, 'Bogie (to the front wheel)', [0, 0, 0], [0, RV.legTop - bby, RV.zF - bbz], 0.035, M.titanium, 12)
    K.tube(bg, 'Bogie (to the middle wheel)', [0, 0, 0], [0, RV.legTop - bby, RV.zM - bbz], 0.035, M.titanium, 12)
    const front = leg(bg, 'Front wheel leg', [RV.legTop - bby, RV.zF - bbz], s, true)
    const mid = leg(bg, 'Middle wheel leg', [RV.legTop - bby, RV.zM - bbz], s, false)
    pivots.rocker.push(rk); pivots.bogie.push(bg)
    pivots.legs.push({ s, front, mid, rear })
  }
  K.anchor('wheel', wheels[3].w, [0.22, 0.12, 0.1])
  K.anchor('suspension', rov, [RV.linkX + 0.04, 0.68, 0.72])

  // ---------------------------------------------------------------- remote-sensing mast [S]
  {
    const [mx, my, mz] = MSL.mast.at
    K.add(body, 'Mast base (deploy actuator)', new T.BoxGeometry(0.16, my - RV.deck, 0.16), M.frame, [mx, (my + RV.deck) / 2, mz])
    const mast = pivot(body, 'mast', [mx, my, mz], [1, 0, 0]); pivots.mast = mast
    K.add(mast, 'Remote-sensing mast (RSM)', new T.CylinderGeometry(0.055, 0.06, MSL.mast.L, 20), M.white, [0, MSL.mast.L / 2, 0])
    // REMS booms on the mast (wind, air temperature, humidity) [S]
    for (const [a, y] of [[120, 0.32], [-60, 0.36]]) {
      const d = radial(a * D2R)
      K.tube(mast, 'REMS boom (wind sensors)', d.clone().multiplyScalar(0.05).setY(y), d.clone().multiplyScalar(0.24).setY(y), 0.014, M.white, 8)
      K.add(mast, 'REMS sensor head', new T.BoxGeometry(0.04, 0.04, 0.04), M.box, d.clone().multiplyScalar(0.26).setY(y).toArray())
    }
    K.anchor('rems', mast, radial(120 * D2R).multiplyScalar(0.26).setY(0.32))
    const pan = pivot(mast, 'mast_pan', [0, MSL.mast.L, 0], [0, 1, 0]); pivots.headPan = pan
    K.add(pan, 'Pan actuator', new T.CylinderGeometry(0.06, 0.06, 0.04, 16), M.box, [0, 0.02, 0])
    const tilt = pivot(pan, 'mast_tilt', [0, 0.05, 0], [1, 0, 0]); pivots.headTilt = tilt
    // Mastcam pair: lenses 25 cm apart at 2.0 m [S] (head pivot at 1.92 m)
    K.add(tilt, 'Camera plate (Mastcam + Navcam bar)', new T.BoxGeometry(0.5, 0.1, 0.14), M.white, [0, 0.03, 0.02])
    for (const [x, r, n] of [[0.125, 0.032, 'Mastcam M-34 (left, 18°)'], [-0.125, 0.026, 'Mastcam M-100 (right, 6°)']]) {
      K.add(tilt, n, new T.CylinderGeometry(r + 0.01, r + 0.01, 0.06, 20).rotateX(PI / 2), M.box, [x, 0.03, 0.12])
      K.add(tilt, 'Mastcam lens', new T.CylinderGeometry(r, r, 0.006, 20).rotateX(PI / 2), M.lens, [x, 0.03, 0.153])
    }
    // Navcams: 2 stereo pairs, 42 cm baseline [S]
    for (const s of [-1, 1]) {
      K.add(tilt, 'Navcam (45°, stereo)', new T.BoxGeometry(0.05, 0.09, 0.07), M.box, [s * 0.21, -0.07, 0.05])
      K.add(tilt, 'Navcam lens', new T.CylinderGeometry(0.014, 0.014, 0.008, 12).rotateX(PI / 2), M.lens, [s * 0.21, -0.07, 0.089])
    }
    K.anchor('mastcam', tilt, [0.125, 0.03, 0.17])
    // ChemCam mast unit: laser + 110 mm telescope + RMI [S], the big round "eye" on top
    K.add(tilt, 'ChemCam mast unit (laser, 110 mm telescope)', new T.BoxGeometry(0.22, 0.2, 0.3), M.white, [0, 0.18, 0.0])
    K.add(tilt, 'ChemCam telescope bezel', new T.CylinderGeometry(0.075, 0.075, 0.03, 32).rotateX(PI / 2), M.box, [0, 0.18, 0.165])
    K.add(tilt, 'ChemCam aperture (110 mm)', new T.CylinderGeometry(0.055, 0.055, 0.006, 32).rotateX(PI / 2), M.lens, [0, 0.18, 0.183])
    K.anchor('chemcam', tilt, [0, 0.18, 0.19])
    pivots.chemcamEye = new T.Vector3(0, 0.18, 0.19)
  }

  // ---------------------------------------------------------------- the arm: 5 joints, 2.1 m [S]
  const A = MSL.arm
  K.add(body, 'Arm shoulder mount', new T.BoxGeometry(0.16, 0.16, A.S[2] - RV.bodyZ1), M.frame, [A.S[0], A.S[1], (A.S[2] + RV.bodyZ1) / 2])
  const az = pivot(body, 'arm_az', [A.S[0], A.S[1], A.S[2]], [0, 1, 0]); pivots.armAz = az
  K.add(az, 'Shoulder azimuth actuator', new T.CylinderGeometry(0.075, 0.075, A.rise + 0.04, 18), M.box, [0, A.rise / 2, 0])
  const el = pivot(az, 'arm_el', [0, A.rise, 0], [1, 0, 0]); pivots.armEl = el
  K.add(el, 'Shoulder elevation actuator', new T.CylinderGeometry(0.07, 0.07, 0.16, 18).rotateZ(PI / 2), M.box)
  K.add(el, 'Upper arm (titanium tube)', new T.CylinderGeometry(0.045, 0.045, A.L1, 14).rotateX(PI / 2), M.titanium, [0, 0, A.L1 / 2])
  const elb = pivot(el, 'arm_elbow', [0, 0, A.L1], [1, 0, 0]); pivots.armElbow = elb
  K.add(elb, 'Elbow actuator', new T.CylinderGeometry(0.065, 0.065, 0.15, 18).rotateZ(PI / 2), M.box)
  K.add(elb, 'Forearm (titanium tube)', new T.CylinderGeometry(0.04, 0.04, A.L2, 14).rotateX(PI / 2), M.titanium, [0, 0, A.L2 / 2])
  const wr = pivot(elb, 'arm_wrist', [0, 0, A.L2], [1, 0, 0]); pivots.armWrist = wr
  K.add(wr, 'Wrist actuator', new T.CylinderGeometry(0.06, 0.06, 0.13, 18).rotateZ(PI / 2), M.box)
  K.add(wr, 'Wrist link', new T.CylinderGeometry(0.05, 0.05, A.L3, 14).rotateX(PI / 2), M.frame, [0, 0, A.L3 / 2])
  const tur = pivot(wr, 'turret', [0, 0, A.L3], [0, 0, 1]); pivots.turret = tur
  K.add(tur, 'Turret hub (33 kg with tools)', new T.CylinderGeometry(0.11, 0.11, 0.14, 24).rotateX(PI / 2), M.frame)
  // tools radial round the turret axis (+z), the drill at "down" (-y) when the turret angle is 0 [S tool list]
  const tool = (name, ang, build) => {
    const g = new T.Group(); g.name = name; g.rotation.z = ang; tur.add(g)
    build(g)
    return g
  }
  const drill = tool('Drill (PADS, rotary-percussive)', 0, (g) => {
    K.add(g, 'Drill housing (percussion + spindle)', new T.BoxGeometry(0.13, 0.26, 0.13), M.white, [0, -0.11 - 0.13, 0])
    K.add(g, 'Drill feed / motor pack', new T.BoxGeometry(0.1, 0.12, 0.08), M.box, [0.1, -0.2, 0])
    for (const s of [-1, 1]) {
      K.add(g, 'Drill contact post (stabiliser)', new T.CylinderGeometry(0.012, 0.012, 0.12, 8), M.steel, [s * 0.05, -0.37 - 0.06, 0])
      K.add(g, 'Contact post foot', new T.SphereGeometry(0.016, 10, 8), M.steel, [s * 0.05, -0.49, 0])
    }
    const bit = new T.Group(); bit.name = 'Drill bit assembly'; bit.position.y = -0.37; g.add(bit)
    const spin = new T.Group(); spin.name = 'bit spin'; bit.add(spin)
    K.add(spin, 'Drill bit (Ø 1.6 cm, auger flutes)', new T.CylinderGeometry(0.008, 0.008, 0.16, 12), M.bit, [0, -0.08, 0])
    const fl = []
    for (let i = 0; i < 40; i++) {
      const f = new T.BoxGeometry(0.016, 0.003, 0.004)
      f.rotateY(i * 0.9)
      f.translate(0, -0.012 - i * 0.0034, 0)
      fl.push(f)
    }
    K.add(spin, 'Auger flute', mergeGeometries(fl), M.bit)
    K.add(bit, 'Bit chuck', new T.CylinderGeometry(0.02, 0.02, 0.03, 14), M.steel, [0, 0.0, 0])
    pivots.drillBit = bit; pivots.drillSpin = spin
    K.anchor('drill', g, [0.07, -0.3, 0.07])
    K.anchor('bitTip', spin, [0, -0.16, 0])
  })
  void drill
  tool('MAHLI (hand-lens imager)', (72 * D2R), (g) => {
    K.add(g, 'MAHLI camera body', new T.BoxGeometry(0.08, 0.16, 0.08), M.white, [0, -0.19, 0])
    K.add(g, 'MAHLI lens + LEDs', new T.CylinderGeometry(0.03, 0.03, 0.02, 16), M.lens, [0, -0.28, 0])
    K.anchor('mahli', g, [0.05, -0.24, 0])
  })
  tool('APXS (alpha particle X-ray spectrometer)', (144 * D2R), (g) => {
    K.add(g, 'APXS sensor head (Cm-244)', new T.CylinderGeometry(0.04, 0.045, 0.16, 18), M.gold, [0, -0.19, 0])
    K.add(g, 'APXS contact ring', new T.TorusGeometry(0.04, 0.006, 6, 20).rotateX(PI / 2), M.steel, [0, -0.272, 0])
  })
  tool('DRT (dust removal tool)', (216 * D2R), (g) => {
    K.add(g, 'DRT motor', new T.CylinderGeometry(0.04, 0.04, 0.12, 14), M.box, [0, -0.17, 0])
    K.add(g, 'DRT brush (stainless bristles)', new T.CylinderGeometry(0.03, 0.03, 0.03, 14), M.steel, [0, -0.245, 0])
  })
  tool('CHIMRA (scoop + sieves)', (288 * D2R), (g) => {
    K.add(g, 'CHIMRA body (sieves, portioner)', new T.BoxGeometry(0.16, 0.18, 0.12), M.white, [0, -0.2, 0])
    K.add(g, 'CHIMRA scoop', new T.BoxGeometry(0.12, 0.04, 0.1), M.steel, [0, -0.31, 0])
  })
  K.anchor('arm', el, [0, 0.06, A.L1 * 0.55])
  K.anchor('turret', tur, [0.13, 0.0, 0])
  return { rov, body, wheels }
}

// ======================================================================= builder
export function buildCuriosity(opts = {}) {
  const M = opts.mat ?? MSL_MAT()
  const state = opts.state ?? 'stack'
  const root = new T.Group()
  root.name = state === 'rover' ? 'Curiosity rover (landed)' : 'Mars Science Laboratory (cruise stack)'
  root.userData = { units: 'metres', origin: state === 'rover' ? 'ground under the rover centre' : 'heat-shield nose on the axis', up: '+y', heightMetres: state === 'rover' ? 2.2 : 3.0 }
  const G = {}, pivots = {}, anchors = {}
  const K = kit(G, anchors)
  let bs = null
  if (state !== 'rover') { heatShield(K, M, root); bs = backshell(K, M, root); cruise(K, M, root); descentStage(K, M, root, pivots, anchors) }
  const R = rover(K, M, root, pivots, anchors, state)

  // ---------------------------------------------------------------- controls
  /** 0 stowed (folded in the aeroshell) .. 1 deployed (on the ground) */
  const setMobility = (k) => {
    k = clamp01(k)
    const u = 1 - k
    for (const bg of pivots.bogie) bg.rotation.x = MSL.stow.bogie * u
    for (const L of pivots.legs) {
      L.front.lg.rotation.x = MSL.stow.legF * u
      L.rear.lg.rotation.x = MSL.stow.legR * u
      L.mid.lg.rotation.x = 0
    }
  }
  /** wheel steering (rad) for the 4 corner wheels: turn in place uses +/- */
  const setSteer = (f = 0, r = 0) => { for (const L of pivots.legs) { L.front.steer.rotation.y = f; L.rear.steer.rotation.y = r } }
  const wheelSpin = (a) => { for (const w of R.wheels) w.spin.rotation.x = a }
  /** 0 stowed flat on the deck .. 1 up; pan, tilt (rad) */
  const setMast = (k, pan = 0, tilt = 0) => {
    k = clamp01(k)
    pivots.mast.rotation.x = -(PI / 2) * (1 - k)
    pivots.headPan.rotation.y = pan * k
    pivots.headTilt.rotation.x = tilt * k
  }
  const setHGA = (k, az = 0.6, el = -0.9) => {
    k = clamp01(k)
    pivots.hgaAz.rotation.y = az * k
    pivots.hgaEl.rotation.x = el * k
  }
  /** arm joint angles (rad): az (about y), el, elbow, wrist (about x, + = down), turret (about the last link) */
  const setArm = (a) => {
    pivots.armAz.rotation.y = a.az ?? 0
    pivots.armEl.rotation.x = a.el ?? 0
    pivots.armElbow.rotation.x = a.elbow ?? 0
    pivots.armWrist.rotation.x = a.wrist ?? 0
    pivots.turret.rotation.z = a.turret ?? 0
  }
  /** drill bit extension (m, along the drill) and spin (rad) */
  const setDrill = (ext = 0, spin = 0) => { pivots.drillBit.position.y = -0.37 - ext; pivots.drillSpin.rotation.y = spin }
  const setChar = (k) => {
    if (!M.pica.userData.c0) M.pica.userData.c0 = M.pica.color.clone()
    M.pica.color.copy(M.pica.userData.c0).lerp(new T.Color(0x151210), clamp01(k) * 0.6)
  }
  setMobility(state === 'rover' ? 1 : 0)
  setMast(state === 'rover' ? 1 : 0)
  setHGA(state === 'rover' ? 1 : 0)
  setArm(ARM_STOW)
  setDrill(0, 0)
  finish(root, opts.finish)
  return {
    root, groups: { ...G, rover: R.rov, body: R.body }, pivots, anchors, mat: M, dims: MSL, bs,
    setMobility, setSteer, wheelSpin, setMast, setHGA, setArm, setDrill, setChar, wheels: R.wheels,
  }
}
/** the arm folded across the front of the body [M] */
export const ARM_STOW = { az: PI / 2, el: 0.15, elbow: 2.657, wrist: -1.236, turret: -PI / 2 }
/**
 * the arm's joint angles that put the drill's contact feet on a point (rover frame; the drill straight down, the last
 * link level): planar 2-link inverse kinematics in the plane of the shoulder azimuth.
 */
export function armDrillPose(target) {
  const A = MSL.arm
  const S = new T.Vector3(A.S[0], A.S[1] + A.rise, A.S[2])
  const dx = target[0] - A.S[0], dz = target[2] - A.S[2]
  const az = Math.atan2(dx, dz)
  const hzT = Math.hypot(dx, dz)
  // the turret centre over the target by the drill's reach (0.49 m to the feet), the wrist L3 behind it (level)
  const cH = hzT, cY = target[1] + 0.49
  const wH = cH - A.L3, wY = cY
  const px = wH, py = wY - S.y
  const D = Math.hypot(px, py)
  const cosE = (D * D - A.L1 * A.L1 - A.L2 * A.L2) / (2 * A.L1 * A.L2)
  const e = Math.acos(Math.max(-1, Math.min(1, cosE))) // elbow bend (+ = down-fold)
  const phi = Math.atan2(py, px)
  const beta = Math.atan2(A.L2 * Math.sin(e), A.L1 + A.L2 * Math.cos(e))
  // rotation.x > 0 turns +z toward -y (down): elevation angle above horizontal = -rotation
  const up = phi + beta // the upper arm's angle above the horizontal (elbow up)
  const el = -up
  const elbow = e // fold down
  const wrist = -(el + elbow) // keep the last link level
  return { az, el, elbow, wrist, turret: 0 }
}
export const buildCuriosityRover = (opts = {}) => buildCuriosity({ ...opts, state: 'rover' })
