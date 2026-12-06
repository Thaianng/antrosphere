// The ground and sea machinery around Falcon 9 Block 5, in true metres (three.js, browser-safe):
//  - buildDroneShip(): the autonomous drone ship (JRTI, Marmac 303): deck 91 × 52 m with the side wings [S]/[E],
//    the landing rings and the scorched centre [S] (webcast), the blast-protected stern shelter with masts [S],
//    four azimuth thrusters [S], and the Octagrabber robot (~3 × 3 m [E], 4 arms [E]) that drives out of its garage
//    and clamps the base of the booster [S]. setGrab({x, z, arms}) poses it. Frame: +y up, deck top at y = 0, bow +x.
//  - buildSLC40(): Space Launch Complex 40 as on 23 Jun 2023: the pad apron, the flame trench and deflector, the
//    transporter-erector ("strongback") with its hold-down clamps and the ramp to the hangar, four lightning towers,
//    the water tower [S] (webcast, qualitative; sizes [E]/[M]). setTE(k 0 against the vehicle → 1 retracted),
//    setClamps(k 0 closed → 1 open). Frame: +y up, the launch mount's top at y = PAD.mountY, the vehicle on the axis.
//  - buildFairingShip() and parafoil(): the recovery ship with its crane (Bob-class supply vessel [E]) and a fairing
//    half under its steerable parafoil [S] method (WFR).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = Math.PI * 2
const D2R = Math.PI / 180
const Y = new T.Vector3(0, 1, 0)

const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
const mesh = (geo, mat) => {
  const m = new T.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  return m
}
const merge = (parts) => mergeGeometries(parts.map((p) => {
  const q = p.index ? p.toNonIndexed() : p
  if (q.attributes.uv) q.deleteAttribute('uv')
  return q
}))
function rodGeo(a, b, r, seg = 6) {
  const d = new T.Vector3().subVectors(b, a)
  const g = new T.CylinderGeometry(r, r, d.length(), seg, 1)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize()))
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  return g
}
const V = (x, y, z) => new T.Vector3(x, y, z)
/** a square lattice mast of height h, width w, n bays (merged rods) */
function lattice(w, h, n, r = 0.08, x0 = 0, z0 = 0, y0 = 0) {
  const parts = []
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x0 + (a * w) / 2, z0 + (b * w) / 2])
  for (const [x, z] of c) parts.push(rodGeo(V(x, y0, z), V(x, y0 + h, z), r * 1.6))
  for (let i = 0; i < n; i++) {
    const ya = y0 + (i * h) / n
    const yb = y0 + ((i + 1) * h) / n
    for (let k = 0; k < 4; k++) {
      const [xa, za] = c[k]
      const [xb, zb] = c[(k + 1) % 4]
      parts.push(rodGeo(V(xa, yb, za), V(xb, yb, zb), r))
      parts.push(rodGeo(V(xa, i % 2 ? ya : yb, za), V(xb, i % 2 ? yb : ya, zb), r * 0.8))
    }
  }
  return merge(parts)
}

// ------------------------------------------------------------ the drone ship
export const SHIP = {
  L: 91, // deck length incl. wings [S] (Marmac 300 class)
  B: 52, // beam incl. the wings [S]
  hullB: 30, // the barge's own beam [E] (the wings overhang it)
  draft: 3.0, // freeboard above the sea [E]
  ring: [7.5, 9.0, 15.0, 16.0], // landing rings radii [E] (webcast)
  garage: { x: -34, w: 6, d: 5, h: 2.6 }, // the Octagrabber's shelter, aft [E]/[M]
  og: { w: 3.0, h: 1.0 }, // ~3 × 3 m [E], ~1 m high [M]
}
function deckTex() {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 586
  const g = c.getContext('2d')
  const k = 1024 / SHIP.L
  g.fillStyle = '#4b4e52'
  g.fillRect(0, 0, 1024, 586)
  let s = 5
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  // plate seams
  g.strokeStyle = 'rgba(20,20,22,.35)'
  g.lineWidth = 1
  for (let x = 0; x < 1024; x += 6 * k) g.strokeRect(x, 0, 6 * k, 586)
  for (let y = 0; y < 586; y += 2.4 * k) g.strokeRect(0, y, 1024, 2.4 * k)
  // rust and the scorch, orange-brown round the centre [S]
  const cx = 512 + 4 * k
  const cy = 293
  for (let i = 0; i < 260; i++) {
    const a = rnd() * TAU
    const rr = (Math.pow(rnd(), 0.8) * 17 + 1) * k
    const x = cx + Math.cos(a) * rr
    const y = cy + Math.sin(a) * rr
    const R = (1 + rnd() * 4) * k
    const gr = g.createRadialGradient(x, y, 0, x, y, R)
    gr.addColorStop(0, `rgba(${120 + rnd() * 50},${60 + rnd() * 30},30,${0.15 + rnd() * 0.25})`)
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr
    g.fillRect(x - R, y - R, 2 * R, 2 * R)
  }
  const sc = g.createRadialGradient(cx, cy, 0, cx, cy, 9 * k)
  sc.addColorStop(0, 'rgba(18,15,12,.85)')
  sc.addColorStop(0.6, 'rgba(40,28,18,.5)')
  sc.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = sc
  g.fillRect(cx - 10 * k, cy - 10 * k, 20 * k, 20 * k)
  // the rings (yellow/white) and the target circle [S] (webcast)
  const [r0, r1, r2, r3] = SHIP.ring
  g.lineWidth = (r1 - r0) * k
  g.strokeStyle = 'rgba(236,236,226,.85)'
  g.beginPath()
  g.arc(cx, cy, ((r0 + r1) / 2) * k, 0, TAU)
  g.stroke()
  g.lineWidth = (r3 - r2) * k
  g.strokeStyle = 'rgba(232,196,70,.9)'
  g.beginPath()
  g.arc(cx, cy, ((r2 + r3) / 2) * k, 0, TAU)
  g.stroke()
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
export function buildDroneShip() {
  const M = {
    deck: std('Deck steel', 0xffffff, 0.85, 0.3, { map: deckTex() }),
    hull: std('Hull', 0x2b2d30, 0.7, 0.4),
    wall: std('Blast wall', 0x6f7377, 0.6, 0.5),
    white: std('White house', 0xd9dbdc, 0.6, 0.1),
    og: std('Octagrabber (red)', 0xa8322a, 0.55, 0.3),
    dark: std('Dark steel', 0x26282b, 0.6, 0.5),
    yellow: std('Yellow', 0xd8b03a, 0.55, 0.2),
  }
  const g = new T.Group()
  g.name = 'Drone ship JRTI'
  const anchors = {}
  const at = (name, x, y, z) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    g.add(o)
    anchors[name] = o
  }
  const { L, B, hullB, draft } = SHIP
  // the hull (barge) and the wings
  g.add(mesh(new T.BoxGeometry(L, draft + 4, hullB).translate(0, -(draft + 4) / 2 - 0.3, 0), M.hull))
  for (const s of [1, -1]) g.add(mesh(new T.BoxGeometry(L * 0.86, 1.2, (B - hullB) / 2).translate(0, -0.9, s * (hullB / 2 + (B - hullB) / 4)), M.hull))
  const deck = mesh(new T.BoxGeometry(L, 0.3, B).translate(0, -0.15, 0), M.deck)
  g.add(deck)
  // the deck map spans x across the length, the canvas y across the beam: rotate the uv of the top face only
  {
    const uv = deck.geometry.attributes.uv
    const p = deck.geometry.attributes.position
    const n = deck.geometry.attributes.normal
    for (let i = 0; i < uv.count; i++) if (n.getY(i) > 0.5) uv.setXY(i, p.getX(i) / L + 0.5, 0.5 - p.getZ(i) / B)
  }
  // a low edge rail
  const rail = []
  for (const s of [1, -1]) rail.push(new T.BoxGeometry(L, 0.6, 0.12).translate(0, 0.3, s * (B / 2 - 0.06)))
  for (const s of [1, -1]) rail.push(new T.BoxGeometry(0.12, 0.6, B).translate(s * (L / 2 - 0.06), 0.3, 0))
  g.add(mesh(merge(rail), M.dark))
  // the stern shelter: a steel blast wall in front of the equipment house, masts behind [S]
  const sx = -L / 2 + 6
  g.add(mesh(new T.BoxGeometry(1.0, 7, hullB * 0.8).translate(sx + 4.5, 3.5, 0), M.wall))
  g.add(mesh(new T.BoxGeometry(8, 5, hullB * 0.7).translate(sx, 2.5, 0), M.white))
  for (const z of [-8, 8]) g.add(mesh(lattice(1.0, 14, 7, 0.05, sx - 1, z, 5), M.dark))
  at('shelter', sx + 5, 6.5, 6)
  // the Octagrabber's garage in the blast wall's lee [E]
  const G = SHIP.garage
  g.add(mesh(new T.BoxGeometry(G.d, G.h, G.w).translate(G.x, G.h / 2, -9), M.wall))
  // azimuth thrusters at the four corners, under the waterline (visible as pods when the sea is cut away) [S]
  for (const [x, z] of [[L / 2 - 8, 11], [L / 2 - 8, -11], [-L / 2 + 8, 11], [-L / 2 + 8, -11]]) {
    g.add(mesh(new T.CylinderGeometry(0.6, 0.6, 2.6, 16).rotateZ(Math.PI / 2).translate(x, -draft - 4.6, z), M.dark))
    g.add(mesh(new T.CylinderGeometry(0.15, 0.15, 1.4, 8).translate(x, -draft - 3.6, z), M.dark))
  }
  at('thruster', L / 2 - 8, -draft - 4, 11)
  // the Octagrabber: a low red body on four wheels, four arms that swing up and close on the Octaweb [E]
  const og = new T.Group()
  og.name = 'Octagrabber'
  {
    const { w, h } = SHIP.og
    og.add(mesh(new T.BoxGeometry(w, h * 0.7, w).translate(0, h * 0.35 + 0.25, 0), M.og))
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) og.add(mesh(new T.CylinderGeometry(0.3, 0.3, 0.3, 16).rotateX(Math.PI / 2).translate(x * 1.15, 0.3, z * 1.6), M.dark))
    og.add(mesh(new T.CylinderGeometry(0.06, 0.06, 1.2, 6).translate(-1.2, h + 0.6, -1.2), M.dark))
  }
  const arms = []
  for (let i = 0; i < 4; i++) {
    const a = (i * 90 + 45) * D2R
    const piv = new T.Group()
    piv.position.set(Math.cos(a) * 1.2, SHIP.og.h * 0.75, Math.sin(a) * 1.2)
    piv.rotation.y = -a
    const arm = new T.Group()
    arm.add(mesh(new T.BoxGeometry(0.25, 1.9, 0.3).translate(0, 0.95, 0), M.yellow))
    arm.add(mesh(new T.BoxGeometry(0.45, 0.2, 0.4).translate(-0.12, 1.9, 0), M.dark))
    piv.add(arm)
    og.add(piv)
    arms.push(arm)
  }
  g.add(og)
  const setGrab = ({ x = G.x + 3, z = -9, arms: k = 0 } = {}) => {
    og.position.set(x, 0, z)
    // arms lie folded outward (−70°) and swing in to grip (+12°) [M]
    for (const a of arms) a.rotation.z = (-70 + 82 * k) * D2R
  }
  setGrab()
  at('og', 0, 1.6, 0)
  at('rings', 0, 0.1, SHIP.ring[3])
  at('deck', 20, 0.1, -12)
  g.userData.M = M
  return { g, og, anchors, setGrab, SHIP }
}

// ------------------------------------------------------------ SLC-40
export const PAD = {
  mountY: 6.0, // the launch mount's top over the trench [M]
  vehicleY: 6.0, // the stage's engine exits sit at this height [M] (the bells hang inside the mount ring)
  te: { x: -7.5, H: 62, w: 4.2, angle: 0 }, // the transporter-erector (strongback) on −x [E] height (LC-39A's is 64.6 m [S])
  towers: [[-55, -55], [55, -55], [55, 55], [-55, 55]], // four lightning towers [S] look, [E] positions
  towerH: 92, // [E]
  trench: { w: 12, len: 60, depth: 7 }, // [E]
  rampLen: 140, // to the hangar on −x [E]
}
/**
 * opts.heavy: LC-39A as set up for Falcon Heavy (FALCONHEAVY-FACTS §7): three mount rings for the cores side by side
 * along z (spacing opts.spacing), 8 hold-down clamps [E] (the centre keeps its ±x pair, each side core the three away
 * from the centre), the strongback arms spanning all three cores, the Shuttle-era Fixed Service Structure (347 ft to
 * the lightning mast's tip [S]) with its catenary instead of the four SLC-40 towers.
 */
export function buildSLC40(opts = {}) {
  const heavy = !!opts.heavy
  // opts.crew {armY}: LC-39A for Crew Dragon (DRAGON-FACTS §10): one mount, the FSS north of the vehicle with the 85 ft
  // (25.9 m) crew access arm and the white room at the hatch level, the slide-wire baskets on the tower's west side
  const crew = opts.crew ?? null
  const fss = heavy || !!crew
  const SP = opts.spacing ?? 4.27
  const cores = heavy ? [-SP, 0, SP] : [0]
  const M = {
    concrete: std('Concrete', 0xb9b5ad, 0.92, 0.0),
    apron: std('Pad apron', 0xa6a39c, 0.95, 0.0),
    scrub: std('Scrub', 0x5d6a3e, 1.0, 0.0),
    steel: std('Pad steel (grey)', 0x8c9196, 0.55, 0.6),
    dark: std('Dark steel', 0x2f3236, 0.6, 0.5),
    white: std('White steel', 0xdfe1e2, 0.55, 0.3),
    hangar: std('Hangar', 0xe6e7e8, 0.7, 0.2),
    water: std('Lagoon', 0x3d5560, 0.25, 0.1),
    red: std('Red/white beacon', 0xb2392e, 0.6, 0.2),
  }
  const g = new T.Group()
  g.name = heavy ? 'LC-39A (Falcon Heavy)' : crew ? 'LC-39A (Crew Dragon)' : 'SLC-40'
  const anchors = {}
  const at = (name, x, y, z) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    g.add(o)
    anchors[name] = o
  }
  // ground: scrub, lagoons, the apron
  g.add(mesh(new T.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2).translate(0, -0.05, 0), M.scrub))
  for (const [x, z, w, d] of [[260, 180, 300, 120], [-300, 260, 400, 160], [380, -260, 260, 200]]) g.add(mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.02, z), M.water))
  g.add(mesh(new T.CylinderGeometry(70, 72, 1.0, 64).translate(0, 0.5, 0), M.apron))
  // the raised pad and the flame trench running off on +x [E]
  const { w, len, depth } = PAD.trench
  const pad = []
  pad.push(new T.BoxGeometry(34, PAD.mountY - 1, heavy ? 46 : 34).translate(-6, (PAD.mountY - 1) / 2 + 1, 0))
  g.add(mesh(merge(pad), M.concrete))
  // the trench: an open channel, the deflector wedge under the vehicle
  const tw0 = heavy ? w + 2 * SP + 4 : w
  g.add(mesh(new T.BoxGeometry(len, 0.6, tw0).translate(len / 2 + 6, 0.3, 0), M.dark))
  const defl = new T.Shape()
  defl.moveTo(-6, 0)
  defl.lineTo(6, 0)
  defl.lineTo(-6, 5)
  defl.closePath()
  g.add(mesh(new T.ExtrudeGeometry(defl, { depth: tw0 - 1, bevelEnabled: false }).translate(0, 0.6, -(tw0 - 1) / 2), M.steel))
  at('trench', 14, 1.2, 0)
  at('deflector', 0, 3.5, w / 2)
  // the launch mount: a ring on 4 legs over the trench, the vehicle's base on it [M]
  const ring = []
  for (const cz of cores) {
    ring.push(new T.TorusGeometry(2.6, 0.35, 10, 48).rotateX(Math.PI / 2).translate(0, PAD.mountY - 0.4, cz))
    for (const [x, z] of [[3, 3], [3, -3], [-3, 3], [-3, -3]]) ring.push(new T.BoxGeometry(0.8, PAD.mountY - 1, 0.8).translate(x, (PAD.mountY - 1) / 2 + 1, z + cz))
  }
  g.add(mesh(merge(ring), M.steel))
  // hold-down clamps: 4 hydraulic jaws on the Octaweb's hard points [S]
  const clamps = []
  const clampAt = heavy
    ? [[0, 0], [180, 0], ...[-1, 1].flatMap((s) => [0, 180, s > 0 ? 90 : 270].map((az) => [az, s * SP]))]
    : [45, 135, 225, 315].map((az) => [az, 0])
  for (const [az, cz] of clampAt) {
    const a = az * D2R
    const piv = new T.Group()
    piv.position.set(Math.cos(a) * 2.35, PAD.mountY, Math.sin(a) * 2.35 + cz)
    piv.rotation.y = -a
    const jaw = new T.Group()
    jaw.add(mesh(new T.BoxGeometry(0.5, 1.6, 0.45).translate(0, 0.8, 0), M.dark))
    jaw.add(mesh(new T.BoxGeometry(0.55, 0.28, 0.45).translate(-0.28, 1.55, 0), M.dark))
    piv.add(jaw)
    g.add(piv)
    clamps.push(jaw)
  }
  at('clamp', Math.cos(45 * D2R) * 2.5, PAD.mountY + 1.0, Math.sin(45 * D2R) * 2.5)
  // the transporter-erector: a lattice strongback hinged at its base on −x, with the arms that hug the stack [E]
  const te = new T.Group()
  te.position.set(PAD.te.x, PAD.mountY - 0.5, 0)
  {
    const H = PAD.te.H
    const parts = []
    const tw = PAD.te.w
    for (const [x, z] of [[-tw / 2, -1.6], [-tw / 2, 1.6], [tw / 2, -1.6], [tw / 2, 1.6]]) parts.push(rodGeo(V(x, 0, z), V(x, H, z), 0.18))
    for (let i = 0; i < 26; i++) {
      const ya = (i * H) / 26
      const yb = ((i + 1) * H) / 26
      for (const z of [-1.6, 1.6]) parts.push(rodGeo(V(-tw / 2, ya, z), V(tw / 2, yb, z), 0.08))
      for (const x of [-tw / 2, tw / 2]) parts.push(rodGeo(V(x, ya, -1.6), V(x, yb, 1.6), 0.08))
      parts.push(rodGeo(V(-tw / 2, yb, -1.6), V(tw / 2, yb, -1.6), 0.07), rodGeo(V(-tw / 2, yb, 1.6), V(tw / 2, yb, 1.6), 0.07))
    }
    te.add(mesh(merge(parts), M.white))
    // the hug arms at three levels and the umbilical plates [E]
    for (const y of [20, 38, 52]) {
      const arm = []
      arm.push(new T.BoxGeometry(5.2, 0.5, 0.4).translate(tw / 2 + 2.6, y, -1.6), new T.BoxGeometry(5.2, 0.5, 0.4).translate(tw / 2 + 2.6, y, 1.6))
      arm.push(new T.TorusGeometry(2.0, 0.18, 6, 24, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(tw / 2 + 5.4, y, 0))
      // Falcon Heavy: the lowest arm also spans the two side cores (they end at ~47 m) [M]
      if (heavy && y < 40) for (const s of [-1, 1]) arm.push(new T.BoxGeometry(0.4, 0.5, SP).translate(tw / 2 + 3.5, y, s * SP * 0.5), new T.TorusGeometry(2.0, 0.18, 6, 24, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(tw / 2 + 5.4, y, s * SP))
      te.add(mesh(merge(arm), M.steel))
    }
    te.add(mesh(new T.BoxGeometry(1.2, 2.6, 1.6).translate(tw / 2 + 2.9, 44.7, 0), M.dark))
  }
  g.add(te)
  at('te', PAD.te.x + 2.2, 30, 2.0)
  // the ramp back to the hangar (with the rails the TE rides) [S] (2.9° max incline)
  g.add(mesh(new T.BoxGeometry(PAD.rampLen, 0.6, 14).translate(-PAD.rampLen / 2 - 20, 0.3, 0), M.concrete))
  for (const z of [-3, 3]) g.add(mesh(new T.BoxGeometry(PAD.rampLen + 20, 0.25, 0.3).translate(-PAD.rampLen / 2 - 12, 0.75, z), M.dark))
  g.add(mesh(new T.BoxGeometry(90, 34, 60).translate(-PAD.rampLen - 70, 17, 0), M.hangar))
  at('hangar', -PAD.rampLen - 26, 28, 20)
  let arm = null
  if (fss) {
    // the Fixed Service Structure: a square lattice tower ~12 m wide [M], 81 m of steel and an 80 ft (24.4 m) fibreglass
    // lightning mast to 347 ft (105.8 m) [S] (KSC fact sheet); catenary wires from the mast to ground anchors [S] look
    const FX = crew ? 0 : -16
    const FZ = crew ? -33.5 : -20
    g.add(mesh(lattice(12, 81, 14, 0.22, FX, FZ, 0), M.dark))
    for (let i = 1; i <= 7; i++) g.add(mesh(new T.BoxGeometry(12.4, 0.5, 12.4).translate(FX, i * 11.5, FZ), M.steel))
    g.add(mesh(new T.CylinderGeometry(0.35, 0.8, 24.4, 10).translate(FX, 81 + 12.2, FZ), M.white))
    const wires = []
    const top = V(FX, 105.8, FZ)
    for (const end of [V(FX - 40, 0, -330), V(FX - 40, 0, 330)]) {
      for (let k = 0; k < 24; k++) {
        const p = (u) => top.clone().lerp(end, u).add(V(0, -18 * 4 * u * (1 - u), 0))
        wires.push(rodGeo(p(k / 24), p((k + 1) / 24), 0.05, 4))
      }
    }
    g.add(mesh(merge(wires), M.dark))
    at('tower', FX + 6.5, 70, FZ + 6.5)
    at('fss', FX + 6.5, 40, FZ + 6.5)
    if (crew) {
      // the crew access arm: an enclosed white gangway with windows [S], hinged at the tower face, swinging clear
      // about a vertical axis [S] (retracts at T−42 min); the white room at its end mates to the side hatch [E]
      const y = crew.armY
      const z0 = FZ + 6.2
      const L = 25.9 // 85 ft [S]
      arm = new T.Group()
      arm.name = 'Crew access arm'
      arm.position.set(FX + 1.6, y, z0)
      const body = []
      body.push(new T.BoxGeometry(2.4, 2.8, L - 2.6).translate(-1.6, 1.4, (L - 2.6) / 2))
      arm.add(mesh(merge(body), M.white))
      const win = []
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) win.push(new T.BoxGeometry(0.05, 0.6, 1.2).translate(-1.6 + s * 1.22, 1.9, 1.6 + i * 2.5))
      arm.add(mesh(merge(win), M.dark))
      arm.add(mesh(new T.BoxGeometry(3.4, 3.4, 2.6).translate(-1.6, 1.6, L - 1.3), M.white)) // the white room
      // the truss under the gangway
      const tr = []
      for (let i = 0; i < 10; i++) tr.push(rodGeo(V(-2.6, 0, i * 2.3), V(-0.6, -1.2, (i + 1) * 2.3), 0.06, 4), rodGeo(V(-0.6, 0, i * 2.3), V(-2.6, -1.2, (i + 1) * 2.3), 0.06, 4))
      tr.push(rodGeo(V(-1.6, -1.2, 0), V(-1.6, -1.2, L - 2.6), 0.1, 4))
      arm.add(mesh(merge(tr), M.steel))
      g.add(arm)
      at('arm', FX, y + 3.2, z0 + L * 0.55)
      // the slide-wire baskets at the 265 ft level, the wires down to the west perimeter [S]; count [E]
      const wires = []
      const bas = []
      for (let i = 0; i < 4; i++) {
        const a = V(FX - 6.2, y, FZ - 4 + i * 2.6)
        const b = V(FX - 380, 1, FZ - 60 + i * 6)
        for (let k = 0; k < 20; k++) {
          const p = (u) => a.clone().lerp(b, u).add(V(0, -30 * 4 * u * (1 - u), 0))
          wires.push(rodGeo(p(k / 20), p((k + 1) / 20), 0.03, 3))
        }
        bas.push(new T.BoxGeometry(1.8, 1.4, 1.4).translate(FX - 7.6, y - 1.6, FZ - 4 + i * 2.6))
      }
      g.add(mesh(merge(wires), M.dark))
      g.add(mesh(merge(bas), M.red))
      at('baskets', FX - 7.6, y - 1.0, FZ - 2)
    }
  }
  // lightning towers and the catenary wires between them [S] look
  if (!fss) for (const [x, z] of PAD.towers) {
    g.add(mesh(lattice(2.4, PAD.towerH, 18, 0.07, x, z), M.white))
    g.add(mesh(new T.CylinderGeometry(0.15, 0.15, 10, 8).translate(x, PAD.towerH + 5, z), M.dark))
  }
  if (!fss) {
    const wires = []
    const tops = PAD.towers.map(([x, z]) => V(x, PAD.towerH + 9, z))
    for (let i = 0; i < 4; i++) {
      const a = tops[i]
      const b = tops[(i + 1) % 4]
      for (let k = 0; k < 12; k++) {
        const u0 = k / 12
        const u1 = (k + 1) / 12
        const p = (u) => a.clone().lerp(b, u).add(V(0, -14 * 4 * u * (1 - u), 0))
        wires.push(rodGeo(p(u0), p(u1), 0.04, 4))
      }
    }
    g.add(mesh(merge(wires), M.dark))
  }
  if (!fss) at('tower', PAD.towers[0][0] + 2, 60, PAD.towers[0][1])
  // the water tower [S] (the deluge)
  g.add(mesh(new T.CylinderGeometry(6, 6, 12, 32).translate(120, 52, -90), M.white))
  g.add(mesh(lattice(8, 46, 6, 0.15, 120, -90), M.white))
  at('waterTower', 120, 58, -84)
  const setTE = (k) => {
    // the strongback tips back 1.5° to free the arms [S] (FACTS: "retract ~1.5°"), then the arms swing clear [M]
    te.rotation.z = 1.5 * D2R * Math.min(1, k * 2)
    te.children.slice(1, 4).forEach((c) => (c.position.x = -2.2 * Math.max(0, k * 2 - 1)))
  }
  const setClamps = (k) => {
    for (const c of clamps) c.rotation.z = -35 * D2R * k
  }
  /** the crew arm: k 0 at the hatch → 1 swung clear (~80° about the tower hinge) [M] angle */
  const setArm = (k) => {
    if (arm) arm.rotation.y = -80 * D2R * Math.min(1, Math.max(0, k))
  }
  setTE(0)
  setClamps(0)
  g.userData.M = M
  return { g, te, clamps, arm, anchors, setTE, setClamps, setArm, PAD }
}

// ------------------------------------------------------------ the fairing-recovery ship and a parafoil
export function buildFairingShip() {
  const M = { hull: std('Hull (blue)', 0x1f3a63, 0.6, 0.3), white: std('Superstructure', 0xe5e6e7, 0.6, 0.1), deck: std('Deck', 0x5d5f62, 0.8, 0.3), crane: std('Crane (yellow)', 0xd6a62e, 0.5, 0.3) }
  const g = new T.Group()
  g.name = 'Fairing recovery ship'
  // a ~50 m offshore supply vessel: bridge forward, the long open deck aft with a crane [E]
  const hs = new T.Shape()
  hs.moveTo(-25, -5.5)
  hs.lineTo(18, -5.5)
  hs.quadraticCurveTo(27, -3, 28, 0)
  hs.quadraticCurveTo(27, 3, 18, 5.5)
  hs.lineTo(-25, 5.5)
  hs.closePath()
  g.add(mesh(new T.ExtrudeGeometry(hs, { depth: 5, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -3, 0), M.hull))
  g.add(mesh(new T.BoxGeometry(48, 0.2, 10.6).translate(-1, 2.05, 0), M.deck))
  g.add(mesh(new T.BoxGeometry(11, 7, 9.6).translate(15, 5.5, 0), M.white))
  g.add(mesh(new T.BoxGeometry(6, 2.2, 10.4).translate(16, 10, 0), M.white))
  const crane = new T.Group()
  crane.position.set(-6, 2.1, 3.5)
  crane.add(mesh(new T.CylinderGeometry(0.7, 0.9, 4, 16).translate(0, 2, 0), M.crane))
  const boom = mesh(new T.BoxGeometry(18, 0.7, 0.7).translate(9, 0, 0), M.crane)
  boom.position.y = 4
  boom.rotation.z = 0.45
  crane.add(boom)
  g.add(crane)
  return { g, crane, boom }
}
export function parafoil() {
  // a ram-air canopy ~ 15 × 5 m [E] with lines to the fairing half
  const g = new T.Group()
  const M = { canopy: std('Parafoil', 0xd8d9d6, 0.8, 0.0, { side: T.DoubleSide }), line: std('Lines', 0x333333, 0.8, 0.0) }
  // an arc of a 9 m cylinder, span along x, chord (5 m) along z, crown at y = 18
  const geo = new T.CylinderGeometry(9, 9, 5, 32, 1, true, -0.85, 1.7)
  geo.rotateX(-Math.PI / 2)
  g.add(mesh(geo.translate(0, 9, 0), M.canopy))
  const lines = []
  for (let i = -3; i <= 3; i++) {
    const th = (i / 3) * 0.85
    for (const z of [-2.2, 2.2]) lines.push(rodGeo(V(9 * Math.sin(th), 9 + 9 * Math.cos(th), z), V(0, 0.5, 0), 0.02, 3))
  }
  g.add(mesh(merge(lines), M.line))
  return g
}
