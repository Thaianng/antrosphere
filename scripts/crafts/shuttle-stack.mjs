// The Space Shuttle launch stack as flown on STS-71 (27 June 1995): orbiter Atlantis (shuttle.mjs, doors closed), the
// lightweight External Tank, the two RSRM Solid Rocket Boosters, the attach hardware, and LC-39A as it stood in 1995
// (Mobile Launcher Platform with the two tail service masts, Fixed Service Structure with the orbiter access arm and the
// GOX vent arm "beanie cap", the Rotating Service Structure swung back, the flame trench, the water tower).
// Browser-safe (three.js only); numbers and tags in teardown/shuttle-shared/FACTS.md ([S] sourced, [D] derived,
// [E] estimated, [M] MODEL).
//
// ---------------------------------------------------------------- frame
// Metres, Y up. The stack stands on the pad: y = 0 is the SRB nozzle exit plane; the ET's axis is the y axis; the
// orbiter sits on +z (its belly toward the ET, its payload bay facing +z), the SRBs on ±x (−x = the left SRB as the
// crew sees it, on the orbiter's port side). The orbiter's own frame (shuttle.mjs: +z nose, +y bay, +x port) maps as
// model z -> stack +y, model y -> stack +z, model x -> stack −x.
//
// buildET(opts) -> { root, groups, anchors, dims }            ET frame: y = 0 at the aft dome's bottom, +z toward the orbiter
// buildSRB(opts) -> { root, groups, anchors, dims }           SRB frame: y = 0 at the nozzle exit plane
// buildStack(opts) -> { root, groups: {orbiter, et, srbL, srbR}, shuttle, et, srbs, anchors, place, dims }
// buildPad39A(opts) -> { root, groups, anchors, setArms, dims }   pad frame = stack frame on the MLP (deck at DECK_Y)
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { finish, markPivot, paintPanelTex, metresTex } from './finish.mjs'
import { buildShuttle } from './shuttle.mjs'

const V = (x, y, z) => new T.Vector3(x, y, z)
const D2R = Math.PI / 180
const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
const mesh = (geo, mat, name) => {
  const m = new T.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  if (name) m.name = name
  return m
}
const merge = (list) => {
  const g = list.map((x) => (x.index ? x.toNonIndexed() : x))
  for (const x of g) for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k)
  for (const x of g) if (!x.attributes.uv) x.setAttribute('uv', new T.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2))
  return mergeGeometries(g, false)
}
function rodGeo(a, b, r, seg = 8) {
  const d = b.clone().sub(a)
  const g = new T.CylinderGeometry(r, r, d.length(), seg, 1)
  g.translate(0, d.length() / 2, 0)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()))
  g.translate(a.x, a.y, a.z)
  return g
}
const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(1e-4, r), y)), seg)

// ------------------------------------------------------------------------------------------------ dimensions
// ET (LWT, ET-70 class) [S] 153.8 ft x 27.6 ft; split by tank [E] from the LWT drawing (FACTS §1)
export const ET = {
  L: 46.88, R: 4.2,
  // stations from FACTS §2.2 (Xt -> height above the aft dome bottom, Xt 2168): y = (2168 - Xt) * 0.0254
  lh2: [0, 26.55], // aft dome bottom -> the intertank flange (Xt 1122.8) [D]
  inter: [26.55, 33.41], // 270 in [S], LO2 joint at Xt 852.8 [S]
  lox: [33.41, 45.73], // barrel to Xt 745, ogive to the nose cone base Xt ≈ 366 [S/D]
  aftDome: 2.35, // height of the LH2 aft dome [E]
  ogive: 9.6, // LO2 ogive, Xt 745 -> 366 [D]
  feedR: 0.22, // 17 in LOX feedline [S]
  feedAng: 28, // deg from +z toward +x (the +Y, starboard side) where the feedline runs [S side, E angle]
  bipodY: 26.37, aftAttachY: 2.79, srbFwdY: 30.0, srbAftY: 2.79, // Xt 1130, 2058, ≈ 987, 2058 [S/E]
}
// SRB (RSRM) [S] 149.16 ft x 12.17 ft
export const SRB = {
  L: 45.46, R: 1.855,
  exitR: 1.9, // ≈ 150 in exit [D FACTS §3.1]
  skirtBot: 0.55, skirtTop: 2.85, skirtR: 2.64, // aft skirt 90.5 in, base Ø 208.2 in [S]
  caseTop: 37.34, // forward skirt starts at Xb 520 [D]
  fwdSkirt: [37.34, 40.51], frustum: [40.51, 43.56], noseR: 0.864, // [S HAER-SRB]
  joints: [12.47, 20.7, 28.93], // the 3 field joints between the 4 segments [D]
  etaRingY: 12.06, // the aft ET attach ring, Xt 2058 [D]
}
export const STACK = {
  H: 56.14, // [S] 184.2 ft
  etY0: 56.14 - 46.88, // ET aft dome bottom above the SRB exit plane [D]
  srbX: 6.36, // SRB axis from the ET axis [E] 250 in
  orbNoseY: (2533 - (238 + 741)) * 0.0254, // orbiter nose (Xo 238) at Xt = Xo + 741 [S NR-COORD] -> 39.47 m
  orbZ: 336.5 * 0.0254, // Zo 400 is 336.5 in above the ET centreline [S] -> 8.547 m
}
export const DECK_Y = -0.5 // MLP deck top in stack coordinates: the SRB exits hang 0.5 m into the holes [E]

// ------------------------------------------------------------------------------------------------ materials
function stackMats() {
  const foam = (() => {
    if (typeof document === 'undefined') return null
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const x = c.getContext('2d')
    x.fillStyle = '#b8642e'
    x.fillRect(0, 0, 512, 512)
    let s = 9
    const R = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    // spray passes: horizontal bands of slightly different tone, then mottling
    for (let i = 0; i < 40; i++) {
      x.fillStyle = `rgba(${R() < 0.5 ? '90,40,14' : '230,150,90'},${0.04 + R() * 0.06})`
      x.fillRect(0, R() * 512, 512, 6 + R() * 30)
    }
    for (let i = 0; i < 2600; i++) {
      x.fillStyle = `rgba(${R() < 0.55 ? '70,30,10' : '240,170,110'},${0.05 + R() * 0.08})`
      const r = 1 + R() * 5
      x.beginPath()
      x.arc(R() * 512, R() * 512, r, 0, 7)
      x.fill()
    }
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    return metresTex(t, 3.0)
  })()
  const srbPaint = paintPanelTex({ base: '#e9e8e3', panelW: 3.0, panelH: 3.6, seam: 0.4, rivets: false, grime: 0.25, streaks: 0.3, seed: 21, tileM: 7.2 })
  return {
    foam: std('ET SOFI foam (orange) paint', foam ? 0xffffff : 0xb8642e, 0.82, 0, { map: foam, userData: { kind: 'paint', relief: 0.7 } }),
    foamDark: std('ET intertank SOFI (ribbed) paint', 0x9c5225, 0.86, 0, { userData: { kind: 'paint', relief: 0.9 } }),
    srb: std('SRB white paint', srbPaint ? 0xffffff : 0xe9e8e3, 0.55, 0.05, { map: srbPaint }),
    srbJoint: std('SRB field joint paint', 0xcfcfca, 0.5, 0.1),
    nozzle: std('SRB nozzle carbon phenolic', 0x2e2b29, 0.7, 0.1),
    nozzleIn: std('SRB nozzle throat', 0x161412, 0.8, 0.05),
    black: std('Black paint', 0x1d1e20, 0.55, 0.1),
    steel: std('Attach steel (brushed)', 0x9aa0a6, 0.42, 0.75),
    cork: std('Cork closeout paint', 0x8a6a4a, 0.85, 0),
    sepMotor: std('Separation motor paint', 0x4a4d52, 0.5, 0.3),
  }
}

// ------------------------------------------------------------------------------------------------ External Tank
export function buildET(opts = {}) {
  const M = opts.mats ?? stackMats()
  const root = new T.Group()
  root.name = 'External Tank (LWT)'
  const { R } = ET
  const anchors = {}
  const at = (n, x, y, z) => ((anchors[n] = new T.Object3D()), anchors[n].position.set(x, y, z), root.add(anchors[n]))
  // LH2 tank: elliptic aft dome, the barrel to the intertank
  const lh2 = []
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI / 2
    lh2.push([R * Math.sin(a), ET.aftDome * (1 - Math.cos(a))])
  }
  lh2.push([R, ET.lh2[1]])
  root.add(mesh(lathe(lh2), M.foam, 'LH2 tank'))
  // intertank: the same diameter, ribbed: 24 outer stringer hat-sections [S look] (72 in reality, every third shown)
  const it = [[R + 0.01, ET.inter[0]], [R + 0.01, ET.inter[1]]]
  const itg = new T.Group()
  itg.name = 'Intertank'
  itg.add(mesh(lathe(it), M.foamDark))
  const ribs = []
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    ribs.push(new T.BoxGeometry(0.09, ET.inter[1] - ET.inter[0] - 0.3, 0.05).translate(0, (ET.inter[0] + ET.inter[1]) / 2, R + 0.03).rotateY(a))
  }
  itg.add(mesh(merge(ribs), M.foamDark))
  root.add(itg)
  // LOX tank: short barrel, ogive, the nose cone with the vent louvres and the lightning rod spike
  const lox = [[R, ET.lox[0]], [R, ET.lox[1] - ET.ogive]]
  const y0 = ET.lox[1] - ET.ogive
  for (let i = 1; i <= 24; i++) {
    const u = i / 24
    // tangent ogive from R down to the nose cone base radius 0.6 m [E]
    const rr = 0.6 + (R - 0.6) * Math.sqrt(1 - u * u) ** 1.12
    lox.push([rr, y0 + u * ET.ogive])
  }
  lox.push([0.42, ET.lox[1] + 0.35], [0.12, ET.L - 0.25], [0.0001, ET.L - 0.25])
  root.add(mesh(lathe(lox), M.foam, 'LOX tank'))
  root.add(mesh(new T.CylinderGeometry(0.02, 0.05, 0.25, 8).translate(0, ET.L - 0.125, 0), M.steel, 'Lightning rod'))
  // vent louvres on the nose cone [S]
  const louv = []
  for (let i = 0; i < 2; i++) louv.push(new T.BoxGeometry(0.28, 0.18, 0.05).translate(0, ET.lox[1] + 0.12, 0.55).rotateY(i * Math.PI))
  root.add(mesh(merge(louv), M.black, 'LOX vent louvres'))
  // the LOX feedline: from the intertank down the outside of the LH2 tank to the aft attach, on the orbiter side [E]
  const fa = ET.feedAng * D2R
  const fr = R + ET.feedR + 0.06
  const fx = Math.sin(fa) * fr
  const fz = Math.cos(fa) * fr
  const feed = []
  feed.push(rodGeo(V(fx, ET.aftAttachY - 0.5, fz), V(fx, ET.inter[0] + 0.4, fz), ET.feedR, 16))
  // the support brackets every ~3 m
  for (let y = 5; y < ET.inter[0]; y += 3.1) feed.push(new T.BoxGeometry(0.12, 0.25, ET.feedR + 0.12).translate(0, y, R + (ET.feedR + 0.06) / 2).rotateY(fa))
  // the cable tray and the two pressurisation lines beside it (GO2, GH2) [S look]
  const ta = (ET.feedAng + 9) * D2R
  feed.push(rodGeo(V(Math.sin(ta) * (R + 0.09), ET.aftAttachY, Math.cos(ta) * (R + 0.09)), V(Math.sin(ta) * (R + 0.09), ET.lox[1] - ET.ogive + 1.5, Math.cos(ta) * (R + 0.09)), 0.1, 8))
  for (const d of [-8, -12]) {
    const a = (ET.feedAng + d) * D2R
    feed.push(rodGeo(V(Math.sin(a) * (R + 0.07), ET.aftAttachY + 0.5, Math.cos(a) * (R + 0.07)), V(Math.sin(a) * (R + 0.07), ET.inter[1] + 0.4, Math.cos(a) * (R + 0.07)), 0.06, 8))
  }
  root.add(mesh(merge(feed), M.foam, 'LOX feedline and cable tray'))
  // orbiter attach: the forward bipod (two struts to one fitting), the aft attach (two umbilical plates + struts) [E]
  const att = []
  const bz = R + 0.03
  att.push(new T.BoxGeometry(1.0, 0.35, 0.18).translate(0, ET.bipodY, bz))
  att.push(rodGeo(V(-0.9, ET.bipodY, bz), V(0, ET.bipodY + 1.2, STACK.orbZ - 2.87 - 0.18 + 0.02 - 0.0), 0.1))
  att.push(rodGeo(V(0.9, ET.bipodY, bz), V(0, ET.bipodY + 1.2, STACK.orbZ - 2.87 - 0.18 + 0.02), 0.1))
  root.add(mesh(merge(att), M.steel, 'Forward bipod'))
  const aft = []
  const gap = STACK.orbZ - 2.87 - R
  for (const s of [-1, 1]) {
    // the 17 in umbilical disconnects, LO2 (left, −x) and LH2 (right): boxes bridging the gap [E]
    aft.push(new T.BoxGeometry(1.1, 1.0, gap + 0.06).translate(s * 2.4, ET.aftAttachY, R + gap / 2))
  }
  aft.push(new T.BoxGeometry(5.6, 0.3, 0.4).translate(0, ET.aftAttachY - 0.7, R + 0.18))
  aft.push(rodGeo(V(-2.8, ET.aftAttachY - 0.7, R + 0.3), V(-1.2, ET.aftAttachY + 1.4, R + gap + 0.02), 0.09))
  aft.push(rodGeo(V(2.8, ET.aftAttachY - 0.7, R + 0.3), V(1.2, ET.aftAttachY + 1.4, R + gap + 0.02), 0.09))
  root.add(mesh(merge(aft), M.steel, 'Aft orbiter attach'))
  // SRB attach: the forward fitting through the intertank (thrust beam ends), the aft struts (upper, diagonal, lower)
  const sa = []
  for (const s of [-1, 1]) {
    sa.push(new T.BoxGeometry(0.5, 0.5, 0.9).translate(s * (R + 0.2), ET.srbFwdY, 0))
    sa.push(rodGeo(V(s * R, ET.srbFwdY, 0), V(s * (STACK.srbX - SRB.R + 0.02), ET.srbFwdY, 0), 0.16))
    for (const [dy, dz] of [[0.7, 0], [0, 0.9], [-0.7, -0.4]]) sa.push(rodGeo(V(s * (R - 0.05), ET.srbAftY + dy, dz * 0.4), V(s * (STACK.srbX - SRB.R + 0.02), ET.srbAftY + dy * 0.6, dz), 0.1))
  }
  root.add(mesh(merge(sa), M.steel, 'SRB attach'))
  at('et', 0, 20, R)
  at('lh2', R * 0.6, 14, R * 0.8)
  at('lox', R * 0.5, 40, R * 0.6)
  at('intertank', R * 0.7, (ET.inter[0] + ET.inter[1]) / 2, R * 0.7)
  at('feedline', fx, 18, fz)
  at('bipod', 0, ET.bipodY + 0.5, R + 0.6)
  at('aftAttach', 2.4, ET.aftAttachY, R + 0.5)
  at('nose', 0, ET.L - 0.3, 0)
  return { root, anchors, mats: M, dims: ET }
}

// ------------------------------------------------------------------------------------------------ Solid Rocket Booster
export function buildSRB(opts = {}) {
  const M = opts.mats ?? stackMats()
  const side = opts.side ?? 1 // +1 right (+x), −1 left
  const root = new T.Group()
  root.name = side > 0 ? 'SRB (right)' : 'SRB (left)'
  const anchors = {}
  const at = (n, x, y, z) => ((anchors[n] = new T.Object3D()), anchors[n].position.set(x, y, z), root.add(anchors[n]))
  const { R } = SRB
  // nozzle: the exposed bell from the exit to the aft skirt (the submerged part inside) [E] profile
  const noz = []
  for (let i = 0; i <= 14; i++) {
    const u = i / 14
    noz.push([SRB.exitR - (SRB.exitR - 0.95) * (1 - (1 - u) ** 1.8), u * 3.1])
  }
  const nozG = new T.Group()
  nozG.name = 'Nozzle'
  nozG.add(mesh(lathe(noz, 64), M.nozzle))
  nozG.add(mesh(lathe(noz.map(([r, y]) => [r - 0.06, y]).reverse(), 64), M.nozzleIn))
  root.add(nozG)
  markPivot(nozG, 'SRB nozzle gimbal', [0, 3.6, 0])
  // aft skirt: the flare, the 4 hold-down posts, the 4 aft separation motors, the tilt actuators' fairings
  const skirt = [[SRB.skirtR, SRB.skirtBot], [SRB.skirtR - 0.08, SRB.skirtBot + 0.5], [R + 0.08, SRB.skirtTop - 0.2], [R, SRB.skirtTop]]
  root.add(mesh(lathe([[1.0, SRB.skirtBot + 0.02], ...skirt]), M.srb, 'Aft skirt'))
  const posts = []
  for (let i = 0; i < 4; i++) {
    const a = (45 + i * 90) * D2R
    posts.push(new T.BoxGeometry(0.42, 0.5, 0.42).translate(Math.cos(a) * (SRB.skirtR - 0.25), SRB.skirtBot - 0.25 + 0.01, Math.sin(a) * (SRB.skirtR - 0.25)))
  }
  root.add(mesh(merge(posts), M.steel, 'Hold-down posts'))
  const sep = []
  for (let i = 0; i < 4; i++) {
    const a = (-30 + i * 20 + (side > 0 ? 180 : 0)) * D2R // facing away from the ET [E]
    const r0 = R + 0.42
    sep.push(rodGeo(V(Math.cos(a) * r0, SRB.skirtTop - 2.0, Math.sin(a) * r0), V(Math.cos(a) * (r0 - 0.15), SRB.skirtTop - 0.4, Math.sin(a) * (r0 - 0.15)), 0.17, 10))
  }
  root.add(mesh(merge(sep), M.sepMotor, 'Aft separation motors'))
  // the case: 4 casting segments with field joints (ribs), the ET attach ring, the systems tunnel [S look]
  root.add(mesh(lathe([[R, SRB.skirtTop - 0.01], [R, SRB.caseTop]]), M.srb, 'Motor case'))
  const jr = []
  for (const y of SRB.joints) jr.push(new T.CylinderGeometry(R + 0.05, R + 0.05, 0.34, 64, 1, true).translate(0, y, 0))
  jr.push(new T.CylinderGeometry(R + 0.12, R + 0.12, 0.5, 64, 1, true).translate(0, SRB.etaRingY, 0))
  root.add(mesh(merge(jr), M.srbJoint, 'Field joints and ET attach ring'))
  const tun = []
  const ta = (side > 0 ? 200 : -20) * D2R
  tun.push(new T.BoxGeometry(0.22, SRB.caseTop - SRB.skirtTop - 0.6, 0.16).translate(Math.cos(ta) * (R + 0.08), (SRB.caseTop + SRB.skirtTop) / 2, Math.sin(ta) * (R + 0.08)))
  root.add(mesh(merge(tun), M.srbJoint, 'Systems tunnel'))
  // forward skirt, frustum (chutes inside), the 4 forward separation motors, the nose cap with the pilot chute
  root.add(mesh(lathe([[R, SRB.fwdSkirt[0]], [R, SRB.fwdSkirt[1]]]), M.srb, 'Forward skirt'))
  const fr = [[R, SRB.frustum[0]], [SRB.noseR, SRB.frustum[1]]]
  root.add(mesh(lathe(fr), M.srb, 'Frustum'))
  const nose = [[SRB.noseR, SRB.frustum[1]]]
  for (let i = 1; i <= 10; i++) {
    const u = i / 10
    nose.push([SRB.noseR * (1 - u) ** 1.15 + 1e-4, SRB.frustum[1] + u * (SRB.L - SRB.frustum[1])])
  }
  root.add(mesh(lathe(nose), M.srb, 'Nose cap'))
  const fsep = []
  for (let i = 0; i < 4; i++) {
    const a = (-30 + i * 20 + (side > 0 ? 180 : 0)) * D2R
    const y0 = SRB.frustum[0] + 0.5
    const k = (y0 - SRB.frustum[0]) / (SRB.frustum[1] - SRB.frustum[0])
    const rr = R + (SRB.noseR - R) * k
    fsep.push(rodGeo(V(Math.cos(a) * (rr + 0.12), y0, Math.sin(a) * (rr + 0.12)), V(Math.cos(a) * (rr - 0.2), y0 + 1.6, Math.sin(a) * (rr - 0.2)), 0.15, 10))
  }
  root.add(mesh(merge(fsep), M.sepMotor, 'Forward separation motors'))
  at('srb', 0, 22, R)
  at('nozzle', SRB.exitR * 0.7, 1.2, SRB.exitR * 0.7)
  at('skirt', 0, 3.0, SRB.skirtR)
  at('joint', 0, SRB.joints[1], R)
  at('frustum', 0, 42.5, 1.4)
  at('nose', 0, SRB.L - 0.2, 0)
  return { root, anchors, mats: M, dims: SRB }
}

// ------------------------------------------------------------------------------------------------ the stack
export function buildStack(opts = {}) {
  const M = stackMats()
  const root = new T.Group()
  root.name = 'Space Shuttle stack (STS-71)'
  const et = buildET({ mats: M })
  et.root.position.y = STACK.etY0
  const srbs = [-1, 1].map((s) => {
    const b = buildSRB({ mats: M, side: s })
    b.root.position.x = s * STACK.srbX
    return b
  })
  const shuttle = opts.shuttle ?? buildShuttle({ doors: 0, radiators: 0, ...(opts.shuttleOpts ?? {}) })
  const orb = new T.Group()
  orb.name = 'Orbiter'
  // model z -> stack +y, model y -> stack +z, model x -> stack −x
  orb.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0)))
  orb.position.set(0, STACK.orbNoseY, STACK.orbZ)
  orb.add(shuttle.root)
  const groups = { orbiter: orb, et: et.root, srbL: srbs[0].root, srbR: srbs[1].root }
  for (const g of Object.values(groups)) root.add(g)
  const anchors = {}
  const take = (pre, a) => {
    for (const [k, v] of Object.entries(a)) anchors[`${pre}${k}`] = v
  }
  take('et:', et.anchors)
  take('srbL:', srbs[0].anchors)
  take('srbR:', srbs[1].anchors)
  if (shuttle.anchors) take('orb:', shuttle.anchors)
  finish(root, opts.finish)
  return { root, groups, shuttle, et, srbs, anchors, mats: M, dims: STACK }
}

// ------------------------------------------------------------------------------------------------ LC-39A, 1995
export const PAD39 = {
  mlp: { w: 49.4, d: 41.1, h: 7.6, ped: 6.7 }, // [S] 160 x 135 x 25 ft; pedestals 22 ft
  hole: { srb: [3.0, 3.0], ssme: [10.0, 9.4] }, // exhaust holes [E]
  tsm: { w: 4.6, d: 2.4, h: 9.4, x: 4.6 }, // tail service masts [S] 15 x 8 x 31 ft
  fss: { x: -20.5, z: 8.5, w: 12, H: 81.4, mast: 24.4 }, // FSS north of the stack [E] position, [S] heights
  hatch: [-2.62, +(39.47 - 4.57).toFixed(2), +(8.547 - 1.22).toFixed(2)], // the side hatch centre in stack coordinates [D] from shuttle.mjs (Xo 418, Zo 352)
}
export function buildPad39A(opts = {}) {
  const root = new T.Group()
  root.name = 'LC-39A (1995)'
  const M = {
    concrete: std('Pad concrete', 0xbdb9b1, 0.92, 0),
    mlp: std('MLP grey paint', 0x9a9c9e, 0.7, 0.15),
    dark: std('Dark steel', 0x34373b, 0.6, 0.5),
    steel: std('FSS red-orange steel paint', 0xa9452c, 0.62, 0.25), // the 1990s FSS was painted rust-orange [S photos]
    rss: std('RSS steel paint', 0xbfbfbb, 0.62, 0.25),
    white: std('White steel', 0xe0e2e3, 0.55, 0.3),
    scrub: std('Scrub', 0x5d6a3e, 1, 0),
    water: std('Lagoon', 0x3d5560, 0.25, 0.1),
    deluge: std('Rainbird pipes', 0x6a6d70, 0.5, 0.5),
  }
  const anchors = {}
  const at = (n, x, y, z) => ((anchors[n] = new T.Object3D()), anchors[n].position.set(x, y, z), root.add(anchors[n]))
  const D = DECK_Y
  const P = PAD39.mlp
  const ground = D - P.h - P.ped // the pad surface (the hardstand top) in stack coordinates
  root.add(mesh(new T.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2).translate(0, ground - 14.6, 0), M.scrub))
  for (const [x, z, w, d] of [[260, 180, 300, 120], [-300, 260, 400, 160], [380, -260, 260, 200]]) root.add(mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, ground - 14.592, z), M.water))
  // the hardstand: a truncated pyramid 14.6 m high [S 48 ft], the flame trench cut north–south through it (along z) [E]
  // the hardstand: a truncated pyramid 14.6 m high [S 48 ft], the flame trench cut north–south through it (along z)
  // [S 58 ft wide, 40 ft deep]; the plateau is built as 4 boxes around the slot, the slopes as an open frustum
  const TW = 20
  const TL = 140
  const HP = 84.85
  const hsg = [
    new T.BoxGeometry(HP - TW / 2, 14.6, 2 * HP).translate(-(HP + TW / 2) / 2, ground - 7.3, 0),
    new T.BoxGeometry(HP - TW / 2, 14.6, 2 * HP).translate((HP + TW / 2) / 2, ground - 7.3, 0),
    new T.BoxGeometry(TW, 14.6, HP - TL / 2).translate(0, ground - 7.3, -(HP + TL / 2) / 2),
    new T.BoxGeometry(TW, 14.6, HP - TL / 2).translate(0, ground - 7.3, (HP + TL / 2) / 2),
    new T.CylinderGeometry(120, 160, 14.6, 4, 1, true).rotateY(Math.PI / 4).translate(0, ground - 7.3, 0),
  ]
  root.add(mesh(merge(hsg), M.concrete, 'Hardstand'))
  const tr = []
  tr.push(new T.BoxGeometry(TW, 0.6, TL).translate(0, ground - 12.5, 0)) // the trench floor, 12.2 m down [S]
  root.add(mesh(merge(tr), M.dark, 'Flame trench'))
  const defl = new T.Shape()
  defl.moveTo(-14, 0)
  defl.lineTo(14, 0)
  defl.lineTo(0, 11.6) // 38 ft tall deflector [S]
  defl.closePath()
  root.add(mesh(new T.ExtrudeGeometry(defl, { depth: TW, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-TW / 2, ground - 12.2, 0), M.concrete, 'Flame deflector'))
  // MLP: the deck box, its 6 pedestals (4 mount + 2 extensible columns), the 3 exhaust holes [S]
  const mlp = new T.Group()
  mlp.name = 'Mobile Launcher Platform'
  // the deck as boxes around the 3 exhaust holes (2 SRB, 1 SSME) [S layout, E sizes]
  {
    const [sw, sd] = PAD39.hole.srb
    const [mw, md] = PAD39.hole.ssme
    const mz = STACK.orbZ + 3.5
    const W = P.w / 2
    const Z = P.d / 2
    const xs = STACK.srbX
    const bands = [
      [-Z, -sd / 2, [[-W, W]]],
      [-sd / 2, sd / 2, [[-W, -xs - sw / 2], [-xs + sw / 2, xs - sw / 2], [xs + sw / 2, W]]],
      [sd / 2, mz - md / 2, [[-W, W]]],
      [mz - md / 2, mz + md / 2, [[-W, -mw / 2], [mw / 2, W]]],
      [mz + md / 2, Z, [[-W, W]]],
    ]
    const g = []
    for (const [z0, z1, segs] of bands) for (const [x0, x1] of segs) g.push(new T.BoxGeometry(x1 - x0, P.h, z1 - z0).translate((x0 + x1) / 2, D - P.h / 2, (z0 + z1) / 2))
    mlp.add(mesh(merge(g), M.mlp))
  }
  const peds = []
  for (const [x, z] of [[-18, -14], [18, -14], [-18, 14], [18, 14], [-18, 0], [18, 0]]) peds.push(new T.BoxGeometry(3.2, P.ped, 3.2).translate(x, D - P.h - P.ped / 2, z))
  mlp.add(mesh(merge(peds), M.mlp))
  // the SRB hold-down support posts on the deck, 4 per SRB [S]
  const hp = []
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const a = (45 + i * 90) * D2R
    hp.push(new T.BoxGeometry(0.7, 0.57, 0.7).translate(s * STACK.srbX + Math.cos(a) * (SRB.skirtR - 0.25), D + 0.285, Math.sin(a) * (SRB.skirtR - 0.25)))
  }
  mlp.add(mesh(merge(hp), M.dark, 'Hold-down support posts'))
  // tail service masts beside the orbiter's aft umbilical plates [S], the deluge "rainbird" nozzles on the deck [S]
  const tsm = []
  for (const s of [-1, 1]) tsm.push(new T.BoxGeometry(PAD39.tsm.w, PAD39.tsm.h, PAD39.tsm.d).translate(s * (PAD39.tsm.x + 2.3), D + PAD39.tsm.h / 2, STACK.orbZ + 0.4))
  mlp.add(mesh(merge(tsm), M.mlp, 'Tail service masts'))
  const rb = []
  for (const [x, z] of [[-11, -9], [11, -9], [-11, 12], [11, 12], [0, -12], [0, 18]]) {
    rb.push(rodGeo(V(x, D, z), V(x, D + 3.2, z), 0.35, 10))
    rb.push(rodGeo(V(x, D + 3.2, z), V(x * 0.85, D + 4.2, z * 0.85), 0.3, 10))
  }
  mlp.add(mesh(merge(rb), M.deluge, 'Rainbirds'))
  root.add(mlp)
  // the Fixed Service Structure: square lattice tower, the hammerhead crane, the fibreglass lightning mast [S]
  const F = PAD39.fss
  const lat = []
  const h0 = ground
  const n = 18
  for (const [x, z] of [[-F.w / 2, -F.w / 2], [F.w / 2, -F.w / 2], [F.w / 2, F.w / 2], [-F.w / 2, F.w / 2]]) lat.push(rodGeo(V(F.x + x, h0, F.z + z), V(F.x + x, h0 + F.H, F.z + z), 0.32, 6))
  for (let i = 0; i < n; i++) {
    const ya = h0 + (i * F.H) / n
    const yb = h0 + ((i + 1) * F.H) / n
    for (const s of [-1, 1]) {
      lat.push(rodGeo(V(F.x - F.w / 2, ya, F.z + s * F.w / 2), V(F.x + F.w / 2, yb, F.z + s * F.w / 2), 0.12, 4))
      lat.push(rodGeo(V(F.x + s * F.w / 2, ya, F.z - F.w / 2), V(F.x + s * F.w / 2, yb, F.z + F.w / 2), 0.12, 4))
      lat.push(rodGeo(V(F.x + F.w / 2, ya, F.z + s * F.w / 2), V(F.x - F.w / 2, yb, F.z + s * F.w / 2), 0.12, 4))
      lat.push(rodGeo(V(F.x + s * F.w / 2, ya, F.z + F.w / 2), V(F.x + s * F.w / 2, yb, F.z - F.w / 2), 0.12, 4))
    }
  }
  const fssG = new T.Group()
  fssG.name = 'Fixed Service Structure'
  fssG.add(mesh(merge(lat), M.steel))
  const fl = []
  for (let i = 1; i <= 12; i++) fl.push(new T.BoxGeometry(F.w + 0.4, 0.5, F.w + 0.4).translate(F.x, h0 + i * 6.1, F.z))
  fssG.add(mesh(merge(fl), M.dark))
  fssG.add(mesh(merge([new T.BoxGeometry(4, 2.2, 22).translate(F.x, h0 + F.H + 1.1, F.z)]), M.steel))
  fssG.add(mesh(new T.CylinderGeometry(0.35, 0.8, F.mast, 10).translate(F.x, h0 + F.H + 2.2 + F.mast / 2, F.z), M.white))
  root.add(fssG)
  // the orbiter access arm (hinged on the tower face, the white room at the side hatch) [S]
  const oaa = new T.Group()
  oaa.name = 'Orbiter access arm'
  const [hx, hy, hz] = PAD39.hatch
  const hingeO = V(F.x + F.w / 2, hy - 1.3, F.z - F.w / 2) // on the tower's corner column
  oaa.position.copy(hingeO)
  const toHatch = V(hx - 0.25, 0, hz).sub(V(hingeO.x, 0, hingeO.z))
  const reach = Math.hypot(toHatch.x, toHatch.z)
  const oaaYaw = -Math.atan2(toHatch.z, toHatch.x)
  const oaaArm = new T.Group()
  oaaArm.rotation.y = oaaYaw
  oaa.add(oaaArm)
  oaaArm.add(mesh(merge([new T.BoxGeometry(reach - 2.4, 2.6, 2.2).translate((reach - 2.4) / 2, 1.3, 0)]), M.white))
  oaaArm.add(mesh(merge([new T.BoxGeometry(2.4, 3.0, 2.8).translate(reach - 1.2, 1.5, 0)]), M.white)) // the white room
  root.add(oaa)
  markPivot(oaa, 'Orbiter access arm')
  // the GOX vent arm with the "beanie cap" hood over the ET nose [S]
  const gva = new T.Group()
  gva.name = 'GOX vent arm'
  const hingeG = V(F.x + F.w / 2, STACK.etY0 + ET.L + 1.2, F.z - F.w / 2)
  gva.position.copy(hingeG)
  const toNose = V(0, STACK.etY0 + ET.L + 0.2, 0).sub(hingeG)
  const lenG = Math.hypot(toNose.x, toNose.z)
  const armG = []
  armG.push(new T.BoxGeometry(lenG - 2.2, 1.2, 1.4).translate((lenG - 2.2) / 2, 0, 0))
  gva.add(mesh(merge(armG), M.steel))
  const cap = new T.Group()
  cap.position.set(lenG, toNose.y, 0)
  cap.add(mesh(new T.CylinderGeometry(2.1, 2.3, 1.4, 32, 1, true).translate(0, 0.2, 0), M.white))
  cap.add(mesh(new T.CircleGeometry(2.1, 32).rotateX(-Math.PI / 2).translate(0, 0.9, 0), M.white))
  cap.add(mesh(rodGeo(V(-2.2, 0.2, 0), V(-0.5, 0.6, 0), 0.18), M.steel))
  gva.add(cap)
  gva.rotation.y = -Math.atan2(toNose.z, toNose.x)
  root.add(gva)
  markPivot(gva, 'GOX vent arm')
  // the Rotating Service Structure, swung back on its hinge column [S] (open, as at launch)
  const rss = new T.Group()
  rss.name = 'Rotating Service Structure'
  rss.position.set(F.x + F.w / 2, ground, F.z + F.w / 2)
  const rl = []
  const RW = 31
  const RD = 12
  const RH = 58
  for (const [x, z] of [[0, 0], [RW, 0], [RW, RD], [0, RD]]) rl.push(rodGeo(V(x, 0, z), V(x, RH, z), 0.35, 6))
  for (let i = 0; i < 12; i++) {
    const ya = (i * RH) / 12
    const yb = ((i + 1) * RH) / 12
    for (const z of [0, RD]) rl.push(rodGeo(V(0, ya, z), V(RW, yb, z), 0.13, 4))
    for (const x of [0, RW]) rl.push(rodGeo(V(x, ya, 0), V(x, yb, RD), 0.13, 4))
    rl.push(new T.BoxGeometry(RW, 0.4, RD).translate(RW / 2, yb, RD / 2))
  }
  rss.add(mesh(merge(rl), M.rss))
  rss.add(mesh(merge([new T.BoxGeometry(RW - 2, 18, RD - 1).translate(RW / 2, RH - 20, RD / 2)]), M.rss)) // the payload changeout room
  rss.rotation.y = -120 * D2R // parked: swung 120° away from the orbiter
  root.add(rss)
  markPivot(rss, 'Rotating Service Structure')
  // the water tower for the sound suppression system [S] 290 ft
  const wt = []
  wt.push(new T.CylinderGeometry(7.5, 7.5, 13, 32).translate(110, ground + 88.4 - 6.5, -95))
  for (const [x, z] of [[-5, -5], [5, -5], [5, 5], [-5, 5]]) wt.push(rodGeo(V(110 + x, ground - 14.6, -95 + z), V(110 + x * 0.7, ground + 75.4, -95 + z * 0.7), 0.4, 6))
  root.add(mesh(merge(wt), M.white, 'Water tower'))
  at('mlp', 15, D + 0.5, -12)
  at('tsm', PAD39.tsm.x + 2.3, D + PAD39.tsm.h, STACK.orbZ + 1.6)
  at('fss', F.x + F.w / 2, 60, F.z - F.w / 2)
  at('oaa', hingeO.x + toHatch.x * 0.6, hingeO.y + 2.6, hingeO.z + toHatch.z * 0.6)
  at('gva', 0, STACK.etY0 + ET.L + 1.2, 0)
  at('rss', F.x + 10, 50, F.z + 30)
  at('trench', 0, ground - 10, 30)
  at('waterTower', 110, ground + 90, -95)
  finish(root, opts.finish)
  const setArms = ({ oaa: ko = 0, gva: kg = 0 } = {}) => {
    // both arms swing clear about their vertical hinges [S]: OAA retracts at T−7 min 24 s, GVA at T−2 min 30 s
    oaa.rotation.y = 70 * D2R * ko
    gva.rotation.y = -Math.atan2(toNose.z, toNose.x) - 60 * D2R * kg
    cap.position.y = toNose.y + 1.2 * Math.min(1, kg * 4)
  }
  return { root, anchors, setArms, groups: { mlp, fss: fssG, oaa, gva, rss }, mats: M, dims: PAD39, ground }
}
