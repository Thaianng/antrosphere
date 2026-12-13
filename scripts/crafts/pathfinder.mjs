// Mars Pathfinder + Sojourner (NASA/JPL, launched 4 Dec 1996, landed 4 Jul 1997): the cruise stage, the aeroshell
// (heat shield + backshell with its parachute canister and 3 RAD solid motors), the tetrahedral lander with its 4
// airbags (24 lobes) and the Sojourner rover, for the teardown page (browser-safe: three.js only). Metres; +y up the
// entry axis, y = 0 at the heat-shield nose. Numbers and tags: teardown/pathfinder-shared/FACTS.md ([S] sourced,
// [D] derived, [E] estimate, [M] MODEL).
//  - stack Ø 2.65 m x 1.5 m tall [S]; 70° sphere-cone heat shield, nose radius 0.6638 m, shoulder 0.0662 m [S];
//    backshell height and cone angle [E photos, fitted to the 1.5 m stack]; cruise stage: solar ring (4.4 m² panel [S]),
//    4 hydrazine tanks [S], 8 thrusters [S], medium-gain horn [S]; sizes [M];
//  - RAD: 3 solid motors [S] (~Ø 12.4 cm x 0.45 m, Star 5D class [E]) inside the backshell along its cone, nozzles at the
//    open lower edge so the jets miss the lander 20 m below [M placement];
//  - lander: base petal + 3 side petals, closed tetrahedron 0.9 m tall, 2.75 m across open [S]; base edge 1.36 m [M,
//    solved in FACTS §1.7]; ISA box, IMP camera on a pop-up mast (1.5 m above the ground when up [S]), HGA disc
//    (Ø 0.3 m [E]), LGA whip, ASI/MET mast with 3 windsocks [S, heights E]; GaAs cells on the side petals' inner faces [S];
//    2 rover ramps [S] (rolled spools that unroll to 20° [S angle]);
//  - airbags: 4 bags, 6 lobes each = 24 [S], lobe Ø 1.4 m [D/E], Vectran [S]; morph from round lobes to a crumpled,
//    retracted pancake under each petal;
//  - Sojourner: 65 x 48 x 30 cm [S] (18 cm stowed [S]), 6 wheels Ø 13 cm x 7.9 cm [S], rocker-bogie without springs [S],
//    0.22 m² solar panel [S], 2 front cameras + 5 laser stripers [S], APXS on its deployment mechanism at the rear [S],
//    UHF whip [S]; link geometry [E].
// Lander frame: y = 0 under the base petal, petal 0 (the rover petal) faces +z, petals 1 and 2 at 120° and 240°.
// buildPathfinder(opts) -> {root, groups, pivots, anchors, mat, dims, setPetals(k | [k0,k1,k2]), setBags(k, mode),
// setIMP(k, yaw), setHGA(k), setASI(k), setRamps(k), setRoverStand(k), setAPXS(k), setChar(k), wheels}.
// opts.state: 'stack' (default) | 'landed' (only the lander: petals open, bags retracted, masts up, ramps down, its
// base petal 0.22 m over y = 0).
import * as T from 'three'
import { nozzleGeometry, nozzleSurface } from './nozzle-finish.mjs'
import { finish, markCutaway, pivot, metresTex, paintPanelTex, kaptonTex, foilTex, blanketTex } from './finish.mjs'

const PI = Math.PI
const D2R = PI / 180
const Yv = new T.Vector3(0, 1, 0)
const hasDOM = () => typeof document !== 'undefined'
const lathe = (pts, seg = 128) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647)
const radial = (phi) => new T.Vector3(Math.sin(phi), 0, Math.cos(phi))

// ------------------------------------------------------------ dimensions
const S20 = Math.sin(20 * D2R), C20 = Math.cos(20 * D2R), T20 = Math.tan(20 * D2R)
export const PF = {
  hs: { R: 1.325, Rn: 0.6638, Rs: 0.0662, t: 0.045 }, // [S] shape; thickness [M]
  bs: { top: 1.25, rTop: 0.48, t: 0.03 }, // backshell [E/M]
  cs: { y0: 1.25, y1: 1.5, rHub: 0.46, rIn: 0.48, R: 1.3 }, // cruise stage [M], stack 1.5 m [S]
  can: { r: 0.21, y1: 1.47 }, // parachute canister [M]
  ld: { y: 0.32, base: 0.03, s: 1.36, H: 0.9, petal: 0.9 }, // lander: in the stack at y; base petal thickness; [S]/[M]
  lift: 0.22, // landed: base petal bottom over the ground on the deflated bags [M]
  bag: { a: 1.15, r: 0.7, off: 0.62 }, // lobe spacing, radius, centre over the face [D/E/M]
  rad: { r: 0.062, L: 0.45, az: [0, 120, 240] }, // RAD motor case [E]
  rv: { u: 0.33, wheelR: 0.065, wheelW: 0.079, track: 0.4, base: 0.25, link: 0.148, bodyHW: 0.21, bodyHD: 0.135, bodyH: 0.15 },
  ramp: { x: 0.5, drop: 0.25, ang: 20 * D2R, w: 0.46 }, // [S angle], length = drop / sin(20°)
}
{
  const H = PF.hs
  H.rT = H.Rn * S20
  H.yT = H.Rn * (1 - C20)
  H.rc = H.R - H.Rs
  const rP = H.rc + H.Rs * S20
  H.yc = H.yT + (rP - H.rT) * T20 + H.Rs * C20 // the rim (largest radius) height
  H.rP = rP
}
PF.ld.r = PF.ld.s / (2 * Math.sqrt(3)) // base inradius 0.393
PF.ld.Rc = PF.ld.s / Math.sqrt(3) // base circumradius 0.785
PF.ld.hIn = PF.ld.H - PF.ld.base // hinge to apex height 0.87
PF.ld.slant = Math.hypot(PF.ld.r, PF.ld.hIn) // 0.955
PF.ld.closed = PI - Math.atan2(PF.ld.hIn, PF.ld.r) // each side petal turns 114.3° to lie flat
PF.ramp.L = PF.ramp.drop / Math.sin(PF.ramp.ang)
/** outer backshell radius at height y (on the cone) */
const BS0 = [PF.hs.R - 0.025, PF.hs.yc + 0.06]
const BS1 = [PF.bs.rTop + 0.02, PF.bs.top - 0.015]
export const bsR = (y) => BS0[0] + ((y - BS0[1]) * (BS1[0] - BS0[0])) / (BS1[1] - BS0[1])
/** heat-shield outer surface height at radius r */
/** inner backshell radius at height y */
export const bsIn = (y) => bsR(y) - PF.bs.t / 0.653
export const hsY = (r) => (r < PF.hs.rT ? PF.hs.Rn - Math.sqrt(Math.max(0, PF.hs.Rn ** 2 - r * r)) : PF.hs.yT + (r - PF.hs.rT) * T20)

// ------------------------------------------------------------ canvases
function cnv(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return c }
/** GaAs cells: near-black blue with silver interconnect lines, one tile tw x th metres */
function cellTex(tw = 0.3, th = 0.3, seed = 19) {
  if (!hasDOM()) return null
  const N = 1024, c = cnv(N, N), g = c.getContext('2d'), R = rng(seed)
  g.fillStyle = '#a7abb0'; g.fillRect(0, 0, N, N)
  const cw = (0.04 * N) / tw, ch = (0.02 * N) / th // 40 x 20 mm cells
  for (let y = 0; y < N; y += ch) for (let x = 0; x < N; x += cw) {
    const k = 0.82 + 0.36 * R()
    g.fillStyle = `rgb(${18 * k | 0},${24 * k | 0},${52 * k | 0})`; g.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3)
    g.fillStyle = 'rgba(200,205,215,0.42)'
    for (let f = 1; f < 5; f++) g.fillRect(x + (f * cw) / 5, y + 2, 1, ch - 4)
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  return metresTex(t, [tw, th])
}
/** SLA-561V: cork-silica ablator in a phenolic honeycomb, salmon-tan, one tile tm metres */
function ablatorTex(tm = 0.25) {
  if (!hasDOM()) return null
  const N = 1024, c = cnv(N, N), g = c.getContext('2d'), R = rng(61)
  g.fillStyle = '#c58a5c'; g.fillRect(0, 0, N, N)
  for (let i = 0; i < 9000; i++) { const k = 0.8 + 0.4 * R(); g.fillStyle = `rgba(${150 * k | 0},${96 * k | 0},${62 * k | 0},0.35)`; g.fillRect(R() * N, R() * N, 2 + 3 * R(), 2 + 3 * R()) }
  // the honeycomb: hexagons of 9.5 mm across flats
  const a = ((0.0095 / tm) * N) / Math.sqrt(3)
  g.strokeStyle = 'rgba(96,60,38,0.55)'; g.lineWidth = 1.4
  for (let row = -1; row * a * 1.5 < N + a; row++) for (let col = -1; col * a * Math.sqrt(3) < N + a; col++) {
    const cx = col * a * Math.sqrt(3) + (row % 2 ? (a * Math.sqrt(3)) / 2 : 0), cy = row * a * 1.5
    g.beginPath()
    for (let k = 0; k < 6; k++) { const an = PI / 6 + (k * PI) / 3; const px = cx + a * Math.cos(an), py = cy + a * Math.sin(an); k ? g.lineTo(px, py) : g.moveTo(px, py) }
    g.closePath(); g.stroke()
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  return metresTex(t, tm)
}

export const PF_MAT = () => {
  const std = (name, color, roughness, metalness, kind, extra = {}) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    m.userData.kind = kind
    return m
  }
  const tex = (name, base, roughness, metalness, p, kind = 'paint', extra = {}) => {
    const t = paintPanelTex({ size: 512, ...p, base })
    return std(name, t ? 0xffffff : new T.Color(base).getHex(), roughness, metalness, kind, { map: t, ...extra })
  }
  const gold = kaptonTex({ base: '#c9973a', seed: 9, tileM: 0.5, wrinkles: 0.9, size: 512 })
  const silver = foilTex({ base: '#c3c6ca', seed: 13, tileM: 0.5, size: 512 })
  const vectran = blanketTex({ base: '#efe7d3', seed: 23, tileM: 0.7, size: 512, seam: 0.6, tape: false })
  const cloth = blanketTex({ base: '#ebe8df', seed: 29, tileM: 0.4, size: 512 })
  const cells = cellTex(), cellsS = cellTex(0.2, 0.2, 31), abl = ablatorTex()
  return {
    ablator: std('Heat shield ablator (SLA-561V cork-silica in honeycomb)', abl ? 0xffffff : 0xc58a5c, 0.88, 0.0, 'paint', { map: abl, side: T.DoubleSide }),
    hsInner: tex('Heat shield structure inner skin (aluminium honeycomb, grey)', '#9ea2a3', 0.55, 0.35, { panelW: 0.4, panelH: 0.4, seam: 0.4, rivets: true, rivetPitch: 0.05, grime: 0.15, streaks: 0, seed: 41, tileM: 0.8 }, 'paint', { side: T.DoubleSide }),
    backshell: tex('Backshell (aluminium skin, white paint over thin ablator)', '#e3ddcf', 0.6, 0.1, { panelW: 0.5, panelH: 0.36, seam: 0.4, rivets: true, rivetPitch: 0.05, grime: 0.22, streaks: 0.08, seed: 43, tileM: 1.0 }, 'paint', { side: T.DoubleSide }),
    bsInner: tex('Backshell inner skin (aluminium, grey primer)', '#8f9496', 0.55, 0.4, { panelW: 0.4, panelH: 0.3, seam: 0.45, rivets: true, rivetPitch: 0.04, grime: 0.2, streaks: 0, seed: 45, tileM: 0.8 }, 'paint', { side: T.DoubleSide }),
    rim: std('Interface ring (aluminium)', 0xb1b5b8, 0.35, 0.85, 'brushed'),
    canister: std('Parachute canister (white thermal cloth)', cloth ? 0xffffff : 0xebe8df, 0.8, 0.0, 'cloth', { map: cloth }),
    motor: std('RAD solid motor case (grey paint)', 0x7d8287, 0.5, 0.4, 'paint'),
    nozzle: std('Motor nozzle (carbon phenolic, dark)', 0x3c3a38, 0.55, 0.5, 'brushed', { side: T.DoubleSide }),
    frame: std('Structure (anodised aluminium)', 0x9a9fa3, 0.4, 0.8, 'brushed'),
    darkFrame: std('Strut (dark anodised aluminium)', 0x4a4e52, 0.45, 0.75, 'brushed'),
    steel: std('Fittings (stainless steel)', 0xa5a9ad, 0.3, 0.9, 'brushed'),
    cells: std('Solar cells (GaAs on germanium)', cells ? 0xffffff : 0x1a2038, 0.22, 0.35, null, { map: cells }),
    roverCells: std('Rover solar cells (GaAs/Ge, 13 strings)', cellsS ? 0xffffff : 0x1a2038, 0.22, 0.35, null, { map: cellsS }),
    panelBack: tex('Solar panel back (aluminium honeycomb, grey)', '#8d9295', 0.55, 0.4, { panelW: 0.4, panelH: 0.4, seam: 0.4, rivets: true, rivetPitch: 0.05, grime: 0.12, streaks: 0, seed: 47, tileM: 0.8 }),
    tank: std('Hydrazine tank (titanium)', 0xb8b6b0, 0.32, 0.85, 'brushed'),
    white: std('Radiator / antenna (white paint)', 0xe9e7df, 0.55, 0.0, 'paint'),
    box: std('Electronics box (black paint)', 0x26272a, 0.6, 0.2, 'paint'),
    gold: std('Thermal blanket (gold Kapton)', gold ? 0xffffff : 0xc9973a, 0.4, 0.8, 'foil', { map: gold }),
    silver: std('Thermal blanket (aluminised Kapton)', silver ? 0xffffff : 0xc3c6ca, 0.3, 0.9, 'foil', { map: silver }),
    lens: std('Lens (glass)', 0x10161c, 0.06, 0.4, null),
    petal: tex('Petal structure (composite honeycomb, light grey)', '#c4c7c8', 0.5, 0.3, { panelW: 0.3, panelH: 0.3, seam: 0.4, rivets: true, rivetPitch: 0.03, grime: 0.12, streaks: 0, seed: 51, tileM: 0.6 }, 'paint', { side: T.DoubleSide }),
    petalOut: tex('Petal outer face (white paint)', '#e2e1db', 0.55, 0.1, { panelW: 0.35, panelH: 0.35, seam: 0.4, rivets: true, rivetPitch: 0.04, grime: 0.15, streaks: 0, seed: 53, tileM: 0.7 }),
    isa: std('ISA electronics box (gold thermal blanket)', gold ? 0xffffff : 0xc9973a, 0.42, 0.75, 'foil', { map: gold }),
    mast: std('Mast longerons (fibreglass, light grey)', 0xc9ccce, 0.45, 0.3, 'paint'),
    sock: std('Windsock (aluminised film cone)', 0xd8dadc, 0.35, 0.7, 'foil'),
    vectran: std('Airbag (Vectran fabric over bladder)', vectran ? 0xffffff : 0xefe7d3, 0.82, 0.0, 'cloth', { map: vectran }),
    pack: std('Packed airbag (Vectran, folded)', vectran ? 0xffffff : 0xe6dcc5, 0.85, 0.0, 'cloth', { map: vectran }),
    strap: std('Kevlar strap (yellow)', 0xd2a43a, 0.7, 0.0, 'cloth'),
    ramp: std('Ramp stringer (spring steel)', 0xb9bdc0, 0.3, 0.9, 'brushed'),
    rampMesh: std('Ramp mesh (fabric)', 0x8b8f8e, 0.8, 0.1, 'cloth', { side: T.DoubleSide }),
    rover: std('Rover warm electronics box (white paint)', 0xe8e6de, 0.5, 0.05, 'paint'),
    roverGold: std('Rover thermal panel (gold foil)', gold ? 0xffffff : 0xc9973a, 0.38, 0.8, 'foil', { map: gold }),
    link: std('Rocker-bogie link (aluminium)', 0xbfc3c6, 0.35, 0.85, 'brushed'),
    wheel: std('Rover wheel (aluminium)', 0xb3b7ba, 0.38, 0.85, 'brushed'),
    cleat: std('Wheel cleat (stainless steel)', 0x8e9296, 0.3, 0.9, 'brushed'),
    laser: std('Laser striper window (red glass)', 0x8a1c14, 0.1, 0.2, null),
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
  g.rotateX(PI / 2) // shape y -> +z, extrusion -> -y
  g.translate(0, y1, 0)
  return g
}
/** a flat polygon (top face, normal +y) at height y */
function flat(pts, y) {
  const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)))
  const g = new T.ShapeGeometry(s)
  g.rotateX(-PI / 2)
  g.translate(0, y, 0)
  return g
}
const shrink = (pts, k) => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); return pts.map(([x, z]) => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]) }
/** a unit link (a cylinder from y 0 to 1) and the function that stretches it between two points */
function linkMesh(name, r, mat) { const g = new T.CylinderGeometry(r, r, 1, 10); g.translate(0, 0.5, 0); const m = new T.Mesh(g, mat); m.name = name; return m }
function stretch(m, A, B) { const d = B.clone().sub(A); m.position.copy(A); m.quaternion.setFromUnitVectors(Yv, d.clone().normalize()); m.scale.set(1, d.length(), 1) }

// ======================================================================= aeroshell
function heatShield(K, M, root, anchors) {
  const H = PF.hs
  const g = K.grp('heatshield', 'Heat shield (70° sphere-cone, Ø 2.65 m)', root)
  const pts = []
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * 20 * D2R; pts.push([H.Rn * Math.sin(a), H.Rn * (1 - Math.cos(a))]) }
  pts.push([H.rP, H.yT + (H.rP - H.rT) * T20])
  for (let i = 1; i <= 10; i++) { const th = -70 * D2R * (1 - i / 10); pts.push([H.rc + H.Rs * Math.cos(th), H.yc + H.Rs * Math.sin(th)]) }
  K.add(g, 'Heat shield ablator (SLA-561V, Ø 2.65 m)', lathe(pts, 160), M.ablator)
  const inner = pts.filter(([r]) => r < H.R - 0.03).map(([r, y]) => [r, y + H.t]).reverse()
  K.add(g, 'Heat shield structure (inner skin)', lathe(inner, 160), M.hsInner)
  K.add(g, 'Heat shield interface ring', new T.TorusGeometry(H.R - 0.02, 0.022, 10, 160).rotateX(PI / 2), M.rim, [0, H.yc + 0.012, 0])
  // 12 radial ribs on the inside of the structure
  for (let k = 0; k < 12; k++) {
    const d = radial((k * PI) / 6)
    const r0 = 0.32, r1 = H.R - 0.07
    const p0 = d.clone().multiplyScalar(r0).setY(hsY(r0) + H.t + 0.015), p1 = d.clone().multiplyScalar(r1).setY(hsY(r1) + H.t + 0.015)
    K.tube(g, 'Heat shield rib', p0, p1, 0.016, M.frame, 6)
  }
  K.add(g, 'Heat shield rib ring', new T.TorusGeometry(0.32, 0.018, 8, 64).rotateX(PI / 2), M.frame, [0, hsY(0.32) + H.t + 0.015, 0])
  K.anchor('heatshield', g, [0, 0.0, 0])
  return g
}

function backshell(K, M, root, anchors) {
  const H = PF.hs, B = PF.bs
  const g = K.grp('backshell', 'Backshell', root)
  const outer = [[H.R, H.yc], [H.R - 0.006, H.yc + 0.03], BS0, BS1, [B.rTop, B.top], [0, B.top]]
  K.add(g, 'Backshell (white, thin ablator)', lathe(outer, 160), M.backshell)
  const n = new T.Vector2(BS1[1] - BS0[1], -(BS1[0] - BS0[0])).normalize() // outward normal of the cone (r, y)
  const off = (p, k) => [p[0] - n.x * k, p[1] - n.y * k]
  const inner = [[H.R - 0.035, H.yc + 0.01], off(BS0, B.t), off(BS1, B.t), [B.rTop - 0.01, B.top - B.t], [0, B.top - B.t]].reverse()
  K.add(g, 'Backshell inner skin', lathe(inner, 160), M.bsInner)
  K.add(g, 'Backshell lower ring', new T.TorusGeometry(H.R - 0.018, 0.02, 10, 160).rotateX(PI / 2), M.rim, [0, H.yc + 0.03, 0])
  // stringers inside the cone
  for (let k = 0; k < 12; k++) {
    const d = radial(((k + 0.5) * PI) / 6)
    const yA = H.yc + 0.08, yB = B.top - 0.06
    K.tube(g, 'Backshell stringer', d.clone().multiplyScalar(bsIn(yA) - 0.014).setY(yA), d.clone().multiplyScalar(bsIn(yB) - 0.014).setY(yB), 0.016, M.frame, 6)
  }
  // the parachute canister (mortar) on top [S]; its lid comes off with the chute
  K.add(g, 'Parachute canister (mortar, 12.5 m disk-gap-band)', new T.CylinderGeometry(PF.can.r, PF.can.r + 0.01, PF.can.y1 - B.top - 0.03, 48), M.canister, [0, B.top + (PF.can.y1 - B.top - 0.03) / 2, 0])
  K.add(g, 'Canister band', new T.TorusGeometry(PF.can.r + 0.005, 0.01, 8, 64).rotateX(PI / 2), M.steel, [0, B.top + 0.03, 0])
  K.add(g, 'Canister lid (pushed off by the mortar)', lathe([[PF.can.r + 0.012, PF.can.y1 - 0.03], [PF.can.r + 0.012, PF.can.y1 - 0.012], [PF.can.r - 0.03, PF.can.y1], [0, PF.can.y1]], 48), M.white)
  K.anchor('canister', g, [0, PF.can.y1, 0])
  // backshell low-gain antenna (patch) and a vent
  K.add(g, 'Backshell low-gain antenna', new T.CylinderGeometry(0.05, 0.05, 0.012, 24), M.white, [0.32, B.top + 0.006, -0.12])
  // the bridle: 20 m of braided Kevlar on a spool under the top plate, the descent-rate limiter beside it [S]
  K.add(g, 'Bridle spool (20 m braided Kevlar)', new T.TorusGeometry(0.18, 0.035, 12, 48).rotateX(PI / 2), M.strap, [0, B.top - B.t - 0.035, 0])
  K.add(g, 'Bridle descent-rate limiter', new T.BoxGeometry(0.14, 0.07, 0.1), M.box, [0.3, B.top - B.t - 0.035, 0.0])
  K.anchor('bridle', g, [0, B.top - B.t - 0.07, 0])
  // 3 RAD solid motors along the cone, nozzles at the open lower edge [S count, M placement]
  const R = PF.rad
  const gen = new T.Vector2(BS0[0] - BS1[0], BS0[1] - BS1[1]).normalize() // down the cone (r, y)
  const nozzleFinish = nozzleSurface(M.nozzle)
  const radGroup = K.grp('rad', 'RAD rockets (3 solid motors)', g)
  const along = (d, s, inset) => { const r = BS1[0] + gen.x * s - n.x * inset, y = BS1[1] + gen.y * s - n.y * inset; return d.clone().multiplyScalar(r).setY(y) }
  R.nozzles = []
  R.az.forEach((az, k) => {
    const d = radial(az * D2R)
    const s0 = 0.3, s1 = s0 + R.L, inset = B.t + R.r + 0.006
    const a = along(d, s0, inset), b = along(d, s1, inset)
    const axis = b.clone().sub(a).normalize()
    K.tube(radGroup, `RAD solid motor ${k + 1} (~7.9 kN)`, a, b, R.r, M.motor, 24)
    K.add(radGroup, 'Motor forward dome', new T.SphereGeometry(R.r, 20, 10, 0, PI * 2, 0, PI / 2), M.motor, a.toArray()).quaternion.setFromUnitVectors(Yv, axis.clone().negate())
    // two straps to the skin
    for (const s of [s0 + 0.1, s1 - 0.08]) {
      const c = along(d, s, inset), sk = along(d, s, B.t - 0.002)
      K.tube(radGroup, 'Motor strap', c, sk, 0.022, M.frame, 8)
    }
    K.aim(radGroup, 'RAD nozzle', nozzleGeometry(0.022, 0.05, 0.11, 24).rotateX(PI), nozzleFinish, b.clone().addScaledVector(axis, 0.05), axis)
    R.nozzles.push({ p: b.clone().addScaledVector(axis, 0.11), dir: axis.clone() })
    if (k === 0) K.anchor('rad', radGroup, b.clone().addScaledVector(axis, 0.1).toArray())
  })
  // 3 latch struts that hold the lander's base corners [M]
  for (let k = 0; k < 3; k++) {
    const d = radial((60 + 120 * k) * D2R)
    const yS = 0.62
    K.tube(g, 'Lander latch strut', d.clone().multiplyScalar(PF.ld.Rc - 0.01).setY(PF.ld.y + 0.015), d.clone().multiplyScalar(bsIn(yS) + 0.004).setY(yS), 0.02, M.darkFrame, 8)
  }
  K.anchor('backshell', g, radial(200 * D2R).multiplyScalar(bsR(0.9)).setY(0.9).toArray())
  return g
}

// ======================================================================= cruise stage
function cruise(K, M, root) {
  const C = PF.cs
  const g = K.grp('cruise', 'Cruise stage', root)
  K.add(g, 'Cruise stage hub ring', lathe([[C.rHub, C.y0], [C.rHub + 0.02, C.y0], [C.rHub + 0.02, C.y1 - 0.03], [C.rHub, C.y1 - 0.03], [C.rHub, C.y0]], 96), M.frame)
  K.add(g, 'Hub flange (on the backshell)', new T.TorusGeometry(C.rHub + 0.01, 0.012, 8, 96).rotateX(PI / 2), M.steel, [0, C.y0 + 0.012, 0])
  // solar array: an annulus of GaAs cells facing the Sun (+y) [S]
  const ring = new T.RingGeometry(C.rIn, C.R, 128, 4).rotateX(-PI / 2)
  K.add(g, 'Cruise solar array (GaAs, 4.4 m²)', ring.translate(0, C.y1, 0), M.cells)
  K.add(g, 'Solar array substrate', lathe([[C.rIn - 0.01, C.y1 - 0.02], [C.R + 0.01, C.y1 - 0.02], [C.R + 0.01, C.y1 - 0.002], [C.rIn - 0.01, C.y1 - 0.002], [C.rIn - 0.01, C.y1 - 0.02]], 128), M.panelBack)
  K.add(g, 'Array inner ring', new T.TorusGeometry(C.rIn - 0.005, 0.012, 8, 96).rotateX(PI / 2), M.frame, [0, C.y1 - 0.012, 0])
  K.add(g, 'Array outer ring', new T.TorusGeometry(C.R + 0.01, 0.014, 8, 160).rotateX(PI / 2), M.frame, [0, C.y1 - 0.012, 0])
  for (let k = 0; k < 8; k++) {
    const d = radial((k * PI) / 4)
    K.tube(g, 'Array rib', d.clone().multiplyScalar(C.rHub + 0.02).setY(C.y1 - 0.035), d.clone().multiplyScalar(C.R).setY(C.y1 - 0.035), 0.016, M.frame, 6)
    // diagonal strut from the hub foot to the rib
    K.tube(g, 'Array strut', d.clone().multiplyScalar(C.rHub + 0.02).setY(C.y0 + 0.04), d.clone().multiplyScalar(0.8).setY(C.y1 - 0.045), 0.011, M.darkFrame, 6)
  }
  // 4 titanium hydrazine tanks hung under the ribs [S]
  for (let k = 0; k < 4; k++) {
    const d = radial(PI / 4 + (k * PI) / 2)
    const c = d.clone().multiplyScalar(0.88).setY(C.y1 - 0.051 - 0.14)
    K.add(g, 'Hydrazine tank (titanium, blow-down)', new T.SphereGeometry(0.14, 28, 18), M.tank, c.toArray())
    K.add(g, 'Tank strap', new T.TorusGeometry(0.142, 0.008, 6, 40), M.steel, c.toArray()).quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d)
    K.tube(g, 'Tank line', c.clone().add(d.clone().multiplyScalar(-0.12)).setY(c.y), d.clone().multiplyScalar(C.rHub + 0.02).setY(c.y), 0.007, M.steel, 6)
  }
  // 4 thruster clusters on the rim (8 x 4.45 N) [S]
  const tf = nozzleSurface(M.steel)
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2, d = radial(a), t = radial(a + PI / 2)
    const p = d.clone().multiplyScalar(C.R - 0.07).setY(C.y1 - 0.075)
    K.add(g, 'Thruster cluster block', new T.BoxGeometry(0.08, 0.05, 0.08), M.frame, p.toArray()).rotation.y = a
    K.aim(g, 'Thruster (4.45 N, axial)', nozzleGeometry(0.006, 0.014, 0.03, 12).rotateX(PI), tf, p.clone().setY(p.y - 0.025), new T.Vector3(0, -1, 0))
    K.aim(g, 'Thruster (4.45 N, lateral)', nozzleGeometry(0.006, 0.014, 0.03, 12).rotateX(PI), tf, p.clone().add(t.clone().multiplyScalar(0.04)), t)
  }
  // medium-gain horn (Earth) and the star scanner / Sun sensors [S]
  const mga = radial(200 * D2R).multiplyScalar(0.72)
  K.add(g, 'Medium-gain antenna horn', lathe([[0.04, 0], [0.05, 0.03], [0.085, 0.16], [0.08, 0.16], [0.045, 0.03], [0.035, 0]], 32), M.white, [mga.x, C.y1, mga.z])
  K.anchor('mga', g, [mga.x, C.y1 + 0.17, mga.z])
  const ss = radial(135 * D2R)
  K.add(g, 'Star scanner', new T.BoxGeometry(0.1, 0.08, 0.12), M.box, ss.clone().multiplyScalar(C.R - 0.08).setY(C.y1 - 0.065).toArray()).rotation.y = 135 * D2R
  K.add(g, 'Sun sensor head', new T.BoxGeometry(0.05, 0.03, 0.05), M.silver, radial(315 * D2R).multiplyScalar(C.R - 0.05).setY(C.y1 + 0.015).toArray())
  // electronics + radiators on the hub
  for (let k = 0; k < 4; k++) {
    const a = PI / 8 + (k * PI) / 2, d = radial(a)
    const b = K.add(g, 'Cruise electronics (white radiator face)', new T.BoxGeometry(0.16, 0.12, 0.08), M.white, d.clone().multiplyScalar(C.rHub + 0.06).setY(C.y1 - 0.11).toArray())
    b.rotation.y = a
  }
  K.tube(g, 'Umbilical to the lander (cable bundle)', radial(250 * D2R).multiplyScalar(C.rHub - 0.005).setY(C.y0 + 0.08), radial(250 * D2R).multiplyScalar(0.3).setY(PF.bs.top + 0.012), 0.018, M.box, 8)
  return g
}

// ======================================================================= lander
function lander(K, M, root, pivots, anchors) {
  const L = PF.ld
  const lan = K.grp('lander', 'Lander (tetrahedron)', root)
  lan.position.y = L.y
  const corners = [60, 180, 300].map((a) => [Math.sin(a * D2R) * L.Rc, Math.cos(a * D2R) * L.Rc])
  // base petal
  const base = K.grp('base', 'Base petal', lan)
  K.add(base, 'Base petal (composite)', prism(corners, 0, L.base), M.petal)
  K.add(base, 'Base petal deck', flat(shrink(corners, 0.92), L.base + 0.001), M.petalOut)
  // ISA (insulated electronics box) on the base petal [S]; IMP mast on top, HGA beside it, LGA whip
  const isaC = [0, L.base, -0.12]
  K.add(base, 'ISA electronics box (computer, radio, battery)', new T.CylinderGeometry(0.18, 0.18, 0.22, 6), M.isa, [0, L.base + 0.11, -0.12]).rotation.y = PI / 6
  K.add(base, 'ISA top plate', new T.CylinderGeometry(0.165, 0.165, 0.01, 6), M.white, [0, L.base + 0.225, -0.12]).rotation.y = PI / 6
  K.anchor('isa', base, [0.16, L.base + 0.15, -0.12])
  // IMP: stereo camera on a pop-up lattice mast (AEC-Able) [S]
  const im = pivot(base, 'imp_mast', [isaC[0], L.base + 0.23, isaC[2]], [0, 1, 0])
  pivots.impMast = im
  const lat = new T.Group(); lat.name = 'IMP mast lattice'; im.add(lat)
  for (let k = 0; k < 3; k++) {
    const a = (k * 2 * PI) / 3
    K.add(lat, 'IMP mast longeron', new T.CylinderGeometry(0.004, 0.004, 1, 6).translate(0, 0.5, 0), M.mast, [Math.sin(a) * 0.035, 0, Math.cos(a) * 0.035])
  }
  for (let i = 0; i <= 8; i++) K.add(lat, 'IMP mast batten', new T.TorusGeometry(0.035, 0.0025, 4, 12).rotateX(PI / 2), M.mast, [0, i / 8, 0])
  K.add(im, 'IMP mast canister', new T.CylinderGeometry(0.055, 0.055, 0.04, 20), M.white, [0, 0.02, 0])
  const head = new T.Group(); head.name = 'IMP head'; im.add(head); pivots.impHead = head
  const yaw = new T.Group(); yaw.name = 'IMP azimuth'; head.add(yaw); pivots.impYaw = yaw
  K.add(yaw, 'IMP gimbal post', new T.CylinderGeometry(0.02, 0.02, 0.04, 12), M.frame, [0, 0.02, 0])
  K.add(yaw, 'IMP camera head (stereo, 2 x 12 filters)', new T.BoxGeometry(0.2, 0.08, 0.075), M.white, [0, 0.08, 0])
  for (const s of [1, -1]) {
    K.add(yaw, 'IMP eye (lens, 15 cm apart)', new T.CylinderGeometry(0.016, 0.016, 0.02, 16).rotateX(PI / 2), M.lens, [s * 0.075, 0.085, 0.045])
    K.add(yaw, 'IMP filter wheel housing', new T.CylinderGeometry(0.03, 0.03, 0.015, 20).rotateX(PI / 2), M.box, [s * 0.04, 0.075, -0.044])
  }
  K.anchor('imp', yaw, [0, 0.12, 0])
  PF.imp = { stowed: 0.05, deployed: 0.97 }
  // HGA: disc-shaped slotted-plate antenna on a gimbal [S], stowed flat beside the ISA [M]
  const hgaBase = [0, L.base, -0.44]
  K.add(base, 'HGA gimbal post', new T.CylinderGeometry(0.025, 0.03, 0.03, 16), M.frame, [hgaBase[0], L.base + 0.015, hgaBase[2]])
  const hgaLift = pivot(base, 'hga_lift', [hgaBase[0], L.base + 0.03, hgaBase[2]], [0, 1, 0])
  pivots.hgaLift = hgaLift
  K.add(hgaLift, 'HGA gimbal mast', new T.CylinderGeometry(0.015, 0.015, 1, 10).translate(0, 0.5, 0), M.frame).name = 'HGA gimbal mast'
  pivots.hgaMast = hgaLift.children[hgaLift.children.length - 1]
  pivots.hgaMast.scale.y = 0.012
  const hga = pivot(hgaLift, 'hga', [0, 0.012, 0], [1, 0, 0])
  pivots.hga = hga
  K.add(hga, 'HGA gimbal head', new T.BoxGeometry(0.05, 0.03, 0.05), M.frame, [0, 0.015, 0])
  K.add(hga, 'High-gain antenna (slotted plate, Ø 0.24 m)', new T.CylinderGeometry(0.12, 0.12, 0.016, 40), M.white, [0, 0.038, 0])
  for (let k = 0; k < 6; k++) K.add(hga, 'HGA slot', new T.BoxGeometry(0.17, 0.002, 0.008), M.box, [0, 0.0465, -0.075 + k * 0.03])
  K.anchor('hga', hga, [0, 0.05, 0])
  // LGA whip [S]
  K.add(base, 'LGA mount', new T.CylinderGeometry(0.02, 0.022, 0.02, 12), M.frame, [0.42, L.base + 0.01, 0.15])
  K.add(base, 'Low-gain antenna (whip)', new T.CylinderGeometry(0.004, 0.006, 0.2, 8), M.white, [0.42, L.base + 0.12, 0.15])
  // gas generators for the airbags (3) [S]
  for (let k = 0; k < 3; k++) {
    const d = radial((60 + 120 * k) * D2R)
    K.add(base, 'Airbag gas generator', new T.CylinderGeometry(0.04, 0.04, 0.12, 16), M.steel, d.clone().multiplyScalar(0.62).setY(L.base + 0.06).toArray())
  }
  // side petals: hinged on the base edges, closed at 114° [S geometry, M solve]
  pivots.petals = []
  const petalPts = [[-L.s / 2, 0], [L.s / 2, 0], [0, L.petal]]
  for (let i = 0; i < 3; i++) {
    const phi = (i * 2 * PI) / 3
    const outer = new T.Group(); outer.name = `Petal ${i} hinge line`
    outer.position.copy(radial(phi).multiplyScalar(L.r)).setY(L.base)
    outer.rotation.y = phi
    base.add(outer)
    K.add(outer, 'Petal hinge torque tube (titanium)', new T.CylinderGeometry(0.018, 0.018, L.s * 0.86, 12).rotateZ(PI / 2), M.steel, [0, -0.012, 0])
    const hinge = new T.Group(); hinge.name = `petal_${i}`; outer.add(hinge)
    hinge.userData.closed = L.closed
    pivots.petals.push(hinge)
    K.add(hinge, `Side petal ${i} (composite)`, prism(petalPts.map(([x, z]) => [x, z]), -L.base, 0), M.petal)
    K.add(hinge, `Petal ${i} outer face`, flat(shrink(petalPts, 0.9).map(([x, z]) => [x, -z]), 0).rotateX(PI).translate(0, -L.base - 0.001, 0), M.petalOut)
    const cellPts = shrink(petalPts, 0.84).map(([x, z]) => [x, z + 0.025])
    K.add(hinge, `Petal ${i} solar cells (GaAs)`, flat(cellPts, 0.0015), M.cells)
    // petal actuator (LPA: brushless motor + harmonic drive, 1,580 N·m) at the hinge end [S]
    K.add(outer, 'Petal actuator (LPA, 31,552:1)', new T.BoxGeometry(0.1, 0.07, 0.08), M.box, [0.4, 0.035, -0.06])
    if (i === 1) K.anchor('petal', hinge, [0.25, 0.01, 0.3])
  }
  // the apex fitting (bridle attach) rides on petal 1's tip [M]
  {
    const h1 = pivots.petals[1]
    const f = K.add(h1, 'Bridle attach fitting (apex)', new T.CylinderGeometry(0.035, 0.035, 0.06, 16), M.steel)
    f.userData.apex = true
  }
  return { lan, base, petalPts }
}

// ------------------------------------------------------------ airbags
function airbags(K, M, L, pivots) {
  const B = PF.bag
  const faces = []
  // the base face (lander frame): an edge along x at z = +r (petal 0's hinge), apex toward -z; normal -y
  faces.push({ parent: L.base, o: new T.Vector3(0, 0, 0), ex: new T.Vector3(1, 0, 0), ez: new T.Vector3(0, 0, -1), n: new T.Vector3(0, -1, 0), tri: [[0.68, 0.393], [0, -0.785], [-0.68, 0.393]] })
  // side faces (petal hinge frames): edge along x at z = 0, apex at z = petal; outward normal -y
  pivots.petals.forEach((h) => faces.push({ parent: h, o: new T.Vector3(0, -PF.ld.base, PF.ld.petal / 3), ex: new T.Vector3(1, 0, 0), ez: new T.Vector3(0, 0, 1), n: new T.Vector3(0, -1, 0), tri: [[-PF.ld.s / 2, 0], [PF.ld.s / 2, 0], [0, PF.ld.petal]] }))
  const h = (B.a * Math.sqrt(3)) / 2
  const pack = [[-B.a, 0], [0, 0], [B.a, 0], [-B.a / 2, h], [B.a / 2, h], [0, 2 * h]].map(([x, z]) => [x, z - (2 * h) / 3])
  // the lobe geometry with one morph target: the deflated, crumpled pancake
  const geo = new T.SphereGeometry(B.r, 36, 26)
  {
    const p = geo.attributes.position, q = new Float32Array(p.count * 3), v = new T.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).divideScalar(B.r)
      const w = Math.sin(v.x * 9.1 + v.z * 3.7) * Math.cos(v.z * 7.3 - v.x * 2.1) + 0.6 * Math.sin(v.x * 17.3 - v.z * 13.1) + 0.4 * Math.sin((v.x + v.z) * 23.0)
      q[3 * i] = v.x * B.r * 0.62 * (1 + 0.04 * w)
      q[3 * i + 1] = v.y * B.r * 0.16 + w * 0.025
      q[3 * i + 2] = v.z * B.r * 0.62 * (1 + 0.04 * Math.cos(w * 2))
    }
    geo.morphAttributes.position = [new T.BufferAttribute(q, 3)]
  }
  const lobes = [], packs = []
  faces.forEach((f, fi) => {
    const grp = new T.Group(); grp.name = `Airbag ${fi + 1} (6 lobes)`; f.parent.add(grp)
    const q = new T.Quaternion().setFromUnitVectors(Yv, f.n)
    pack.forEach(([px, pz], li) => {
      const m = new T.Mesh(geo, M.vectran)
      m.name = `Airbag lobe (Vectran, Ø ${(2 * B.r).toFixed(1)} m)`
      m.quaternion.copy(q)
      m.morphTargetInfluences = [0]
      m.userData = { f, px, pz }
      m.visible = false
      grp.add(m)
      lobes.push(m)
    })
    // the packed bag, laced flat to the face
    const pk = shrink(f.tri, 0.72)
    const pg = prism(pk, -0.04, 0)
    // prism() is laid in the xz plane, +y up; for these faces the outward normal is -y, so it already hangs below y 0
    const pm = new T.Mesh(pg, M.pack); pm.name = 'Packed airbag (folded Vectran)'
    pm.position.copy(f.o).setX(0).setZ(0)
    if (fi > 0) pm.position.y = -PF.ld.base
    grp.add(pm)
    for (const s of [-0.2, 0.2]) {
      const st = new T.Mesh(new T.BoxGeometry(0.03, 0.05, fi ? 0.36 : 0.5), M.strap)
      st.name = 'Kevlar lacing strap'
      st.position.set(s, pm.position.y - 0.02, fi ? 0.27 : 0.0)
      grp.add(st)
    }
    packs.push(grp.children.filter((c) => c !== undefined && !lobes.includes(c)))
  })
  return { lobes, packs: packs.flat(), faces }
}

// ------------------------------------------------------------ ramps (on petal 0)
function ramps(K, M, petal0, pivots) {
  const R = PF.ramp, RV = PF.rv
  pivots.ramps = []
  for (const s of [-1, 1]) {
    const p = pivot(petal0, s < 0 ? 'ramp_rear' : 'ramp_front', [s * R.x, 0.004, RV.u], [0, 0, 1])
    // spool (rolled ramp) at the root; the deployed section is two stringers + mesh, built along -x local (outward)
    const spool = K.add(p, `${s < 0 ? 'Rear' : 'Forward'} ramp spool (rolled)`, new T.CylinderGeometry(0.035, 0.035, R.w, 20).rotateX(PI / 2), M.ramp, [0, 0.035, 0])
    const sec = new T.Group(); sec.name = `${s < 0 ? 'Rear' : 'Forward'} ramp`; p.add(sec)
    sec.rotation.z = s < 0 ? R.ang : -R.ang
    for (const e of [-1, 1]) {
      const m = new T.Mesh(new T.BoxGeometry(1, 0.01, 0.03), M.ramp); m.name = 'Ramp stringer (tape-spring steel)'; m.position.set(s * 0.5, 0.005, (e * R.w) / 2 - e * 0.015); sec.add(m)
    }
    const mesh = new T.Mesh(new T.BoxGeometry(1, 0.004, R.w - 0.05), M.rampMesh); mesh.name = 'Ramp mesh'; mesh.position.set(s * 0.5, 0.004, 0); sec.add(mesh)
    pivots.ramps.push({ p, spool, sec, s })
  }
}

// ------------------------------------------------------------ Sojourner
function sojourner(K, M, parent, pivots, anchors) {
  const RV = PF.rv
  const rov = new T.Group(); rov.name = 'Sojourner rover'; parent.add(rov)
  rov.position.set(0, 0, RV.u)
  pivots.rover = rov
  const body = new T.Group(); body.name = 'Rover body'; rov.add(body); pivots.roverBody = body
  const hw = RV.bodyHW, hd = RV.bodyHD, bh = RV.bodyH
  K.add(body, 'Warm electronics box (aerogel inside)', new T.BoxGeometry(2 * hw, bh, 2 * hd), M.rover, [0, bh / 2, 0])
  for (const s of [1, -1]) K.add(body, 'WEB side panel (gold foil)', new T.BoxGeometry(2 * hw - 0.06, bh - 0.05, 0.004), M.roverGold, [0, bh / 2, s * (hd + 0.002)])
  // solar panel 0.56 x 0.40 = 0.22 m² [S], on 4 short posts
  for (const [x, z] of [[0.17, 0.1], [-0.17, 0.1], [0.17, -0.1], [-0.17, -0.1]]) K.add(body, 'Panel post', new T.CylinderGeometry(0.006, 0.006, 0.012, 8), M.frame, [x, bh + 0.006, z])
  K.add(body, 'Solar panel frame', new T.BoxGeometry(0.56, 0.012, 0.4), M.panelBack, [0, bh + 0.018, 0])
  K.add(body, 'Rover solar panel (GaAs, 0.22 m², 16 W)', flat([[-0.27, -0.19], [0.27, -0.19], [0.27, 0.19], [-0.27, 0.19]], bh + 0.0245), M.roverCells)
  // front: 2 B/W stereo cameras + 5 laser stripers [S]
  K.add(body, 'Front camera bar', new T.BoxGeometry(0.03, 0.07, 0.2), M.box, [hw + 0.015, bh * 0.55, 0])
  for (const s of [1, -1]) K.add(body, 'Front camera (B/W, 768 x 484)', new T.CylinderGeometry(0.01, 0.01, 0.012, 12).rotateZ(PI / 2), M.lens, [hw + 0.036, bh * 0.62, s * 0.06])
  for (let k = 0; k < 5; k++) K.add(body, 'Laser striper', new T.CylinderGeometry(0.0055, 0.0055, 0.008, 8).rotateZ(PI / 2), M.laser, [hw + 0.034, bh * 0.4, -0.08 + k * 0.04])
  // rear: colour camera + APXS on its deployment mechanism [S]
  K.add(body, 'Rear colour camera', new T.BoxGeometry(0.025, 0.035, 0.04), M.box, [-hw - 0.012, bh * 0.75, 0.07])
  K.add(body, 'APXS mechanism base', new T.BoxGeometry(0.03, 0.04, 0.06), M.frame, [-hw - 0.015, bh * 0.35, 0])
  const ad = pivot(body, 'apxs', [-hw - 0.03, bh * 0.35, 0], [0, 0, 1])
  pivots.apxs = ad
  K.add(ad, 'APXS arm', new T.BoxGeometry(0.12, 0.016, 0.02), M.link, [-0.06, 0, 0])
  K.add(ad, 'APXS sensor head (Cm-244 source)', new T.CylinderGeometry(0.025, 0.025, 0.06, 20), M.gold, [-0.12, -0.02, 0])
  K.anchor('apxs', ad, [-0.12, -0.04, 0])
  // UHF whip
  K.add(body, 'UHF antenna base', new T.CylinderGeometry(0.01, 0.012, 0.015, 10), M.frame, [-0.17, bh + 0.0315, 0.13])
  K.add(body, 'UHF modem antenna (whip)', new T.CylinderGeometry(0.0025, 0.0035, 0.25, 6), M.steel, [-0.17, bh + 0.164, 0.13])
  K.anchor('rover', body, [0.0, bh + 0.05, 0])
  // wheels: Ø 13 cm, 7.9 cm wide, steel cleats [S]
  const wheels = []
  const WX = [RV.base, 0, -RV.base]
  for (const s of [1, -1]) for (const x of WX) {
    const w = new T.Group(); w.name = 'Rover wheel (Ø 13 cm)'; w.position.set(x, RV.wheelR, s * RV.track / 2); rov.add(w)
    const spin = new T.Group(); spin.name = 'wheel spin'; w.add(spin)
    K.add(spin, 'Wheel rim (aluminium)', new T.CylinderGeometry(RV.wheelR, RV.wheelR, RV.wheelW, 28, 1, true).rotateX(PI / 2), M.wheel)
    K.add(spin, 'Wheel hub plate', new T.CylinderGeometry(RV.wheelR - 0.003, RV.wheelR - 0.003, 0.005, 28).rotateX(PI / 2), M.wheel, [0, 0, -s * RV.wheelW * 0.3])
    for (let k = 0; k < 14; k++) {
      const a = (k * 2 * PI) / 14
      const c = K.add(spin, 'Wheel cleat (steel)', new T.BoxGeometry(0.01, 0.008, RV.wheelW), M.cleat, [Math.cos(a) * (RV.wheelR + 0.003), Math.sin(a) * (RV.wheelR + 0.003), 0])
      c.rotation.z = a
    }
    K.add(w, 'Wheel axle + motor (2,000:1)', new T.CylinderGeometry(0.014, 0.014, 0.03, 12).rotateX(PI / 2), M.frame, [0, 0, -s * (RV.wheelW / 2 + 0.002)])
    if (x !== 0) K.add(w, 'Steering actuator', new T.BoxGeometry(0.03, 0.035, 0.02), M.box, [0, 0.02, -s * (RV.track / 2 - RV.link - 0.002)])
    wheels.push(w)
    if (s > 0 && x === RV.base) K.anchor('wheel', w, [0, 0, 0.05])
  }
  // rocker-bogie links (no springs) [S], restretched by setRoverStand
  const links = []
  for (const s of [1, -1]) {
    const z = s * RV.link
    const mk = (n) => { const m = linkMesh(n, 0.008, M.link); rov.add(m); return m }
    links.push({ s, z, rb: mk('Rocker link (to bogie)'), rr: mk('Rocker link (to rear wheel)'), bf: mk('Bogie link (to front wheel)'), bm: mk('Bogie link (to middle wheel)') })
    const pr = K.add(body, 'Rocker pivot bearing', new T.CylinderGeometry(0.018, 0.018, 0.022, 12).rotateX(PI / 2), M.steel, [-0.02, 0.06, s * (hd + 0.01)])
    pr.userData.side = s
    const bp = K.add(rov, 'Bogie pivot', new T.CylinderGeometry(0.013, 0.013, 0.02, 10).rotateX(PI / 2), M.steel, [0.13, 0.17, z])
    links[links.length - 1].bp = bp
  }
  const setRoverStand = (k) => {
    k = Math.max(0, Math.min(1, k))
    const yb = 0.01 + 0.12 * k
    body.position.y = yb
    for (const L of links) {
      const P = new T.Vector3(-0.02, yb + 0.06, L.z), Bp = new T.Vector3(0.13, 0.1 + 0.07 * k, L.z)
      L.bp.position.copy(Bp)
      stretch(L.rb, P, Bp)
      stretch(L.rr, P, new T.Vector3(-RV.base, RV.wheelR, L.z))
      stretch(L.bf, Bp, new T.Vector3(RV.base, RV.wheelR, L.z))
      stretch(L.bm, Bp, new T.Vector3(0, RV.wheelR, L.z))
    }
  }
  setRoverStand(0)
  const setAPXS = (k) => { ad.rotation.z = Math.max(0, Math.min(1, k)) * 1.05 }
  return { rov, wheels, setRoverStand, setAPXS }
}

// ------------------------------------------------------------ ASI/MET mast (on petal 2)
function metMast(K, M, petal2, pivots, anchors) {
  const m = pivot(petal2, 'asi_mast', [-0.45, 0.004, 0.15], [0, 0, 1])
  pivots.asiMast = m
  K.add(petal2, 'ASI/MET mast hinge', new T.BoxGeometry(0.05, 0.03, 0.05), M.frame, [-0.45, 0.015, 0.15])
  // the mast lies along +x (stowed); deployed it turns up 90° about the petal's outward axis
  K.add(m, 'ASI/MET mast (1.0 m)', new T.CylinderGeometry(0.012, 0.012, 1.0, 10).rotateZ(-PI / 2).translate(0.5, 0.018, 0), M.mast)
  for (const [x, len] of [[0.33, 0.07], [0.62, 0.07], [0.92, 0.07]]) {
    K.add(m, 'Windsock arm', new T.CylinderGeometry(0.003, 0.003, 0.06, 6).rotateX(PI / 2).translate(x, 0.018, 0.03 + 0.012), M.steel)
    K.add(m, 'Windsock (aluminised cone)', new T.ConeGeometry(0.018, len, 12, 1, true).translate(0, -len / 2, 0).rotateX(PI).translate(x, 0.018, 0.072), M.sock)
  }
  for (const x of [0.25, 0.5, 1.0]) K.add(m, 'Thermocouple', new T.CylinderGeometry(0.002, 0.002, 0.05, 4).rotateX(PI / 2).translate(Math.min(x, 0.98), 0.018, -0.035), M.steel)
  K.add(m, 'Wind sensor (hot-wire, top)', new T.CylinderGeometry(0.02, 0.02, 0.03, 12).rotateZ(PI / 2), M.white, [1.015, 0.018, 0])
  K.anchor('asi', m, [0.62, 0.05, 0.08])
}

// ======================================================================= builder
export function buildPathfinder(opts = {}) {
  const M = opts.mat ?? PF_MAT()
  const state = opts.state ?? 'stack'
  const root = new T.Group()
  root.name = state === 'landed' ? 'Mars Pathfinder lander + Sojourner (landed)' : 'Mars Pathfinder (cruise stack)'
  root.userData = { units: 'metres', origin: state === 'landed' ? 'ground under the lander centre' : 'heat-shield nose on the axis', up: '+y', heightMetres: 1.5 }
  const G = {}, pivots = {}, anchors = {}
  const K = kit(G, anchors)
  if (state !== 'landed') { heatShield(K, M, root, anchors); backshell(K, M, root, anchors); cruise(K, M, root) }
  const L = lander(K, M, root, pivots, anchors)
  const bags = airbags(K, M, L, pivots)
  ramps(K, M, pivots.petals[0], pivots)
  metMast(K, M, pivots.petals[2], pivots, anchors)
  const R = sojourner(K, M, pivots.petals[0], pivots, anchors)
  K.anchor('bags', L.base, [0.6, -0.4, 0.6])

  // ---------------------------------------------------------------- controls
  const apexFit = pivots.petals[1].children.find((c) => c.userData.apex)
  const setPetals = (k) => {
    const ks = Array.isArray(k) ? k : [k, k, k]
    pivots.petals.forEach((h, i) => { h.rotation.x = -(1 - Math.max(0, Math.min(1, ks[i]))) * PF.ld.closed })
  }
  const placeApex = () => {
    // the fitting at the tip of petal 1 (closed: on the axis at the apex)
    apexFit.position.set(0, 0.012, PF.ld.petal + 0.027)
    apexFit.rotation.x = PF.ld.closed
  }
  placeApex()
  /** mode 'pack' (packed on the faces), 'inflate' (k 0 -> 1), 'retract' (k 1 full -> 0 crumpled under the petals) */
  const setBags = (k, mode = 'inflate') => {
    k = Math.max(0, Math.min(1, k))
    const packed = mode === 'pack'
    for (const c of bags.packs) c.visible = packed
    const B = PF.bag
    for (const m of bags.lobes) {
      m.visible = !packed
      if (packed) continue
      const { f, px, pz } = m.userData
      let s = 1, inPlane = 1, off = B.off, morph = 0
      if (mode === 'inflate') { s = 0.12 + 0.88 * k; inPlane = 0.3 + 0.7 * k; off = 0.08 + (B.off - 0.08) * k }
      else { inPlane = 0.55 + 0.45 * k; off = 0.15 + (B.off - 0.15) * k; morph = 1 - k }
      m.scale.setScalar(s)
      m.morphTargetInfluences[0] = morph
      m.position.copy(f.o).addScaledVector(f.ex, px * inPlane).addScaledVector(f.ez, pz * inPlane).addScaledVector(f.n, off * s)
    }
  }
  const setIMP = (k, yawRad = 0) => {
    k = Math.max(0, Math.min(1, k))
    const Lm = PF.imp.stowed + (PF.imp.deployed - PF.imp.stowed) * k
    pivots.impMast.children[0].scale.y = Lm
    pivots.impHead.position.y = Lm
    pivots.impYaw.rotation.y = yawRad
  }
  const setHGA = (k) => {
    k = Math.max(0, Math.min(1, k))
    pivots.hgaMast.scale.y = 0.012 + 0.2 * k
    pivots.hga.position.y = 0.012 + 0.2 * k
    pivots.hga.rotation.x = -k * 55 * D2R
  }
  const setASI = (k) => { pivots.asiMast.rotation.z = Math.max(0, Math.min(1, k)) * (PI / 2) }
  const setRamps = (k) => {
    k = Math.max(0, Math.min(1, k))
    for (const r of pivots.ramps) {
      r.sec.visible = k > 0.01
      r.sec.scale.x = Math.max(0.01, k * PF.ramp.L)
      const sr = 1 - 0.75 * k
      r.spool.scale.set(sr, 1, sr)
      r.spool.position.y = 0.035 * sr
    }
  }
  const setChar = (k) => {
    if (!M.ablator.userData.c0) M.ablator.userData.c0 = M.ablator.color.clone()
    M.ablator.color.copy(M.ablator.userData.c0).lerp(new T.Color(0x3a2a20), Math.max(0, Math.min(1, k)) * 0.75)
  }
  setPetals(0)
  setBags(0, 'pack')
  setIMP(0); setHGA(0); setASI(0); setRamps(0)
  if (state === 'landed') {
    L.lan.position.y = PF.lift
    setPetals(1); setBags(0, 'retract'); setIMP(1); setHGA(1); setASI(1); setRamps(1); R.setRoverStand(1)
  }
  finish(root, opts.finish)
  return {
    root, groups: { ...G, lander: L.lan, base: L.base, rover: R.rov }, pivots, anchors, mat: M, dims: PF,
    setPetals, setBags, setIMP, setHGA, setASI, setRamps, setRoverStand: R.setRoverStand, setAPXS: R.setAPXS, setChar, wheels: R.wheels,
  }
}
export const buildPathfinderLanded = (opts = {}) => buildPathfinder({ ...opts, state: 'landed' })
