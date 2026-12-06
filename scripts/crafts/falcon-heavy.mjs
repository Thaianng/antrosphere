// Falcon Heavy (FH-1 demo, 06/02/2018): three Falcon 9 first stages side by side, the centre core with the stock
// interstage, stage 2, fairing and the Tesla Roadster payload; the two side boosters with nose cones; the struts with
// their pneumatic pushers. Also the landing zones LZ-1 / LZ-2. True metres, browser-safe.
// Numbers: scripts/crafts/FALCONHEAVY-FACTS.md and FALCON9-FACTS.md (tags in the comments: [S] sourced, [D] derived,
// [E] estimate, [M] model).
// Frame: +y up, y = 0 at the centre core's Merlin exits; the side boosters on ±z at FH.spacing (the strongback on −x).
// buildFalconHeavy() -> {root, centre (buildFalcon9), sides [−z, +z] (buildFalcon9 side), struts, roadster, anchors,
//   setPushers(k 0..1), FH}
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildFalcon9, F, MATS } from './falcon9.mjs'

const D2R = Math.PI / 180
const Y = new T.Vector3(0, 1, 0)

export const FH = {
  spacing: 4.27, // core centreline spacing [D] (12.2 m width − 3.66 m) / 2
  // attach levels: aft at the engine mount [S] (y [M]), forward at the top of the centre core's LOX tank [S] (y [M])
  aftY: 1.9,
  fwdY: 41.0,
  pusher: 0.55, // pusher stroke [M]
  sideYaw: 45, // side boosters turned 45° so no leg points at the core [M] (photos)
  car: { L: 3.9, H: 1.1, W: 1.8, tilt: 25, lift: 1.1 }, // 3.9 × 1.1 m [S] GCAT; width [E]; tilt 20–30° [M]; height of the cradle [M]
}

const mesh = (geo, mat) => {
  const m = new T.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  return m
}
const merge = (parts) =>
  mergeGeometries(
    parts.map((p) => {
      const q = p.index ? p.toNonIndexed() : p
      if (q.attributes.uv) q.deleteAttribute('uv')
      return q
    }),
  )
function rodGeo(a, b, r, seg = 8) {
  const d = new T.Vector3().subVectors(b, a)
  const g = new T.CylinderGeometry(r, r, d.length(), seg, 1)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize()))
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  return g
}
const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })

// ------------------------------------------------------------ the Roadster and Starman (MINH HỌA shape; size [S])
export function buildRoadster() {
  const M = {
    paint: std('Midnight cherry', 0x6e0d1a, 0.32, 0.55, { envMapIntensity: 0.8 }),
    tyre: std('Tyre', 0x1b1c1e, 0.85, 0),
    rim: std('Rim', 0x9a9ea3, 0.35, 0.9),
    seat: std('Seat', 0x2a2627, 0.8, 0),
    glass: std('Windscreen', 0x9ab4c4, 0.08, 0.1, { transparent: true, opacity: 0.35 }),
    suit: std('Suit', 0xf1f1ef, 0.6, 0),
    suitDark: std('Suit black', 0x232426, 0.55, 0.1),
    visor: std('Visor', 0x111317, 0.12, 0.7),
    dash: std('Dash', 0x151617, 0.6, 0.2),
  }
  const { L, W } = FH.car
  const g = new T.Group()
  g.name = 'Tesla Roadster + Starman'
  // the body: a side profile (x along the car, nose +x), extruded across with a soft bevel
  const sh = new T.Shape()
  const P = [[1.95, 0.32], [1.9, 0.5], [1.55, 0.62], [0.55, 0.8], [0.35, 0.84], [-0.25, 0.86], [-1.55, 0.92], [-1.92, 0.88], [-1.95, 0.55], [-1.85, 0.25], [-1.25, 0.2], [-1.25, 0.32], [-0.95, 0.5], [-0.65, 0.32], [0.85, 0.32], [1.15, 0.5], [1.45, 0.32], [1.75, 0.22]]
  sh.moveTo(P[0][0], P[0][1])
  for (const [x, y] of P.slice(1)) sh.lineTo(x, y)
  sh.closePath()
  const body = new T.ExtrudeGeometry(sh, { depth: W - 0.2, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 3, curveSegments: 4 })
  body.translate(0, 0, -(W - 0.2) / 2)
  g.add(mesh(body, M.paint))
  // the open cockpit: a dark tub sunk in the body between the windscreen and the rear deck
  g.add(mesh(new T.BoxGeometry(1.15, 0.12, W - 0.35).translate(-0.6, 0.88, 0), M.seat))
  for (const z of [-0.4, 0.4]) {
    g.add(mesh(new T.BoxGeometry(0.16, 0.62, 0.5).translate(-1.0, 1.15, z).rotateZ(0), M.seat))
    g.add(mesh(new T.BoxGeometry(0.55, 0.12, 0.5).translate(-0.72, 0.96, z), M.seat))
  }
  g.add(mesh(new T.BoxGeometry(0.3, 0.16, W - 0.3).translate(0.2, 0.92, 0), M.dash))
  // the windscreen, raked back ~60° [E]
  const ws = new T.Mesh(new T.PlaneGeometry(0.62, W - 0.25).rotateY(Math.PI / 2).rotateX(Math.PI / 2).rotateZ(0), M.glass)
  ws.geometry = new T.PlaneGeometry(W - 0.25, 0.55)
  ws.rotation.set(0, Math.PI / 2, 0)
  ws.position.set(0.32, 1.1, 0)
  ws.rotateX(-58 * D2R)
  g.add(ws)
  // wheels
  for (const [x, z] of [[1.2, 1], [1.2, -1], [-1.1, 1], [-1.1, -1]]) {
    const w = new T.Group()
    w.add(mesh(new T.CylinderGeometry(0.33, 0.33, 0.24, 24).rotateX(Math.PI / 2), M.tyre))
    w.add(mesh(new T.CylinderGeometry(0.21, 0.21, 0.25, 16).rotateX(Math.PI / 2), M.rim))
    w.position.set(x, 0.33, z * (W / 2 - 0.08))
    g.add(w)
  }
  // Starman in the driver's seat (+z): right hand on the wheel, left elbow on the sill [S] pose
  const sm = new T.Group()
  sm.position.set(-0.72, 1.02, 0.4)
  const suit = []
  suit.push(new T.CapsuleGeometry(0.19, 0.38, 4, 10).translate(0, 0.32, 0)) // torso
  suit.push(new T.CapsuleGeometry(0.09, 0.4, 4, 8).rotateZ(Math.PI / 2).translate(0.3, 0.0, 0.11)) // thighs
  suit.push(new T.CapsuleGeometry(0.09, 0.4, 4, 8).rotateZ(Math.PI / 2).translate(0.3, 0.0, -0.11))
  suit.push(new T.CapsuleGeometry(0.075, 0.38, 4, 8).translate(0.55, -0.22, 0.11)) // shins
  suit.push(new T.CapsuleGeometry(0.075, 0.38, 4, 8).translate(0.55, -0.22, -0.11))
  sm.add(mesh(merge(suit), M.suit))
  const arms = []
  arms.push(rodGeo(new T.Vector3(0.05, 0.52, -0.2), new T.Vector3(0.38, 0.38, -0.2), 0.065)) // right arm to the wheel
  arms.push(rodGeo(new T.Vector3(0.38, 0.38, -0.2), new T.Vector3(0.75, 0.42, -0.12), 0.06))
  arms.push(rodGeo(new T.Vector3(0.05, 0.52, 0.2), new T.Vector3(0.05, 0.22, 0.42), 0.065)) // left arm down to the sill
  arms.push(rodGeo(new T.Vector3(0.05, 0.22, 0.42), new T.Vector3(0.35, 0.18, 0.48), 0.06))
  sm.add(mesh(merge(arms), M.suit))
  sm.add(mesh(new T.SphereGeometry(0.17, 20, 14).translate(0, 0.8, 0), M.suitDark))
  sm.add(mesh(new T.SphereGeometry(0.15, 20, 14, -0.9, 1.8, 0.9, 1.1).rotateY(Math.PI / 2).translate(0.035, 0.8, 0), M.visor))
  g.add(sm)
  // the steering wheel
  g.add(mesh(new T.TorusGeometry(0.17, 0.025, 6, 24).rotateY(Math.PI / 2).rotateZ(-0.5).translate(0.08, 1.2, 0.4), M.dash))
  const anchors = {}
  for (const [k, x, y, z] of [['car', 1.2, 0.7, W / 2], ['starman', -0.6, 1.8, 0.45]]) {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    g.add(o)
    anchors[k] = o
  }
  return { g, anchors, M }
}

// ------------------------------------------------------------ the whole vehicle
export function buildFalconHeavy() {
  const mats = MATS()
  const root = new T.Group()
  root.name = 'Falcon Heavy (FH-1)'
  const centre = buildFalcon9({ mat: mats })
  root.add(centre.root)
  // the centre core's grid fins were the aluminium kind [E] (FALCONHEAVY-FACTS §4)
  const al = std('Aluminium grid fin', 0x8f9397, 0.5, 0.7)
  for (const f of centre.fins) f.traverse((m) => m.isMesh && (m.material = al))
  const sides = [-1, 1].map((s) => {
    const v = buildFalcon9({ mat: mats, side: true })
    v.s2.visible = false
    v.s2.removeFromParent()
    v.root.position.set(0, 0, s * FH.spacing)
    v.root.rotation.y = FH.sideYaw * D2R
    v.root.name = s < 0 ? 'Side booster −z (B1025)' : 'Side booster +z (B1023)'
    root.add(v.root)
    return v
  })
  // the struts: 2 forward + 2 aft per side [S] (FUG), each a fixed fitting on the core and a pneumatic pusher whose
  // rod pushes on the booster's fitting [M] shape
  const steel = std('Strut steel', 0x4a4d51, 0.55, 0.6)
  const rodM = std('Pusher rod', 0xb9bcc0, 0.3, 0.9)
  const struts = new T.Group()
  struts.name = 'struts'
  centre.root.add(struts)
  const rods = []
  for (const s of [-1, 1])
    for (const y of [FH.aftY, FH.fwdY])
      for (const dx of [-0.75, 0.75]) {
        const z0 = s * (F.r - 0.05)
        const z1 = s * (FH.spacing - F.r + 0.05)
        struts.add(mesh(new T.BoxGeometry(0.34, 0.42, Math.abs(z1 - z0) * 0.55).translate(dx, y, z0 + (z1 - z0) * 0.275), steel))
        const r = mesh(new T.CylinderGeometry(0.09, 0.09, Math.abs(z1 - z0) * 0.5, 10).rotateX(Math.PI / 2).translate(0, 0, (s * Math.abs(z1 - z0) * 0.5) / 2), rodM)
        r.position.set(dx, y, z0 + (z1 - z0) * 0.5)
        r.userData.s = s
        struts.add(r)
        rods.push(r)
        sides[(s + 1) / 2].root.add(mesh(new T.BoxGeometry(0.4, 0.5, 0.3), steel))
      }
  // the side boosters' own fitting blocks sit on their skin facing the core: fix their positions in the yawed frame
  sides.forEach((v, i) => {
    const s = i ? 1 : -1
    const blocks = v.root.children.filter((c) => c.isMesh && c.geometry.type === 'BoxGeometry')
    const inv = new T.Quaternion().setFromAxisAngle(Y, -FH.sideYaw * D2R)
    let k = 0
    for (const b of blocks) {
      const dx = k % 2 ? 0.75 : -0.75
      const y = k < 2 ? FH.aftY : FH.fwdY
      b.position.copy(new T.Vector3(dx, y, -s * (F.r + 0.1)).applyQuaternion(inv))
      b.quaternion.copy(inv)
      k++
    }
  })
  const setPushers = (k) => {
    for (const r of rods) r.scale.z = 1 + 1.4 * k
  }
  setPushers(0)
  // the Roadster on its inclined cradle above the payload adapter [S] (angle [M])
  const car = buildRoadster()
  const cradle = new T.Group()
  cradle.name = 'Payload adapter + cradle'
  cradle.position.y = centre.fair.g.position.y + 0.05
  const pafM = std('Payload adapter', 0x2c2e31, 0.55, 0.5)
  cradle.add(mesh(new T.CylinderGeometry(0.9, 1.3, 0.8, 32).translate(0, 0.4, 0), pafM))
  cradle.add(mesh(rodGeo(new T.Vector3(-1.2, 0.8, 0), new T.Vector3(1.0, 0.8 + FH.car.lift, 0), 0.12), pafM))
  for (const z of [-0.6, 0.6]) cradle.add(mesh(rodGeo(new T.Vector3(0, 0.8, z), new T.Vector3(0, 0.8 + FH.car.lift * 0.6, z * 0.5), 0.08), pafM))
  car.g.rotation.z = FH.car.tilt * D2R
  car.g.position.set(0.0, 0.8 + FH.car.lift * 0.45, 0)
  cradle.add(car.g)
  centre.s2.add(cradle)
  const anchors = { ...centre.anchors, ...car.anchors }
  const at = (name, parent, x, y, z) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    parent.add(o)
    anchors[name] = o
  }
  at('nose', root, 0, F.s1.H + 2.6, FH.spacing + F.r * 0.7)
  at('strutFwd', root, 0.9, FH.fwdY, FH.spacing * 0.5)
  at('strutAft', root, 0.9, FH.aftY, FH.spacing * 0.5)
  at('sideFin', root, 1.6, F.s1.H - 1.1, FH.spacing + 1.6)
  at('octawebs', root, 2.2, 0.6, -FH.spacing)
  at('paf', cradle, 1.0, 0.6, 0)
  return { root, centre, sides, struts, roadster: car, cradle, anchors, setPushers, mats, FH, F }
}

// ------------------------------------------------------------ the landing zones (old LC-13)
export const LZ = {
  r: 43, // concrete circle Ø 86 m (282 ft) [!] use 86 m (FALCONHEAVY-FACTS §8)
  apron: 15, // 50 ft hard-packed apron [E]
  // in the page's frame the two pads 0.30 km apart, LZ-2 to the NW of LZ-1 [D]
  sep: 300,
}
function lzTex() {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d')
  g.fillStyle = '#c4c1ba'
  g.fillRect(0, 0, 1024, 1024)
  let s = 7
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? '90,88,84' : '235,232,226'},${0.04 + 0.06 * rnd()})`
    g.fillRect(rnd() * 1024, rnd() * 1024, 2 + rnd() * 18, 2 + rnd() * 18)
  }
  // slab joints
  g.strokeStyle = 'rgba(70,70,66,.35)'
  g.lineWidth = 2
  for (let i = 1; i < 12; i++) {
    g.beginPath()
    g.moveTo((i * 1024) / 12, 0)
    g.lineTo((i * 1024) / 12, 1024)
    g.moveTo(0, (i * 1024) / 12)
    g.lineTo(1024, (i * 1024) / 12)
    g.stroke()
  }
  // the scorch of earlier landings
  const gr = g.createRadialGradient(512, 512, 0, 512, 512, 210)
  gr.addColorStop(0, 'rgba(40,34,30,.55)')
  gr.addColorStop(1, 'rgba(40,34,30,0)')
  g.fillStyle = gr
  g.fillRect(0, 0, 1024, 1024)
  // the X-in-a-circle mark [S] look
  g.strokeStyle = '#26282b'
  g.lineWidth = 34
  g.beginPath()
  g.arc(512, 512, 340, 0, Math.PI * 2)
  g.stroke()
  g.lineWidth = 46
  for (const s of [1, -1]) {
    g.beginPath()
    g.moveTo(512 - 230, 512 - 230 * s)
    g.lineTo(512 + 230, 512 + 230 * s)
    g.stroke()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
/** one landing pad (concrete circle + apron), centre at the origin, top at y = 0 */
export function buildLZ() {
  const g = new T.Group()
  const tex = lzTex()
  const pad = mesh(new T.CircleGeometry(LZ.r, 96).rotateX(-Math.PI / 2).translate(0, 0.02, 0), std('LZ concrete', 0xffffff, 0.9, 0, { map: tex, polygonOffset: true, polygonOffsetFactor: -1 }))
  if (tex) {
    // map the square canvas onto the circle: planar u from x, v from z
    const p = pad.geometry.attributes.position
    const uv = pad.geometry.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * LZ.r) + 0.5, -p.getZ(i) / (2 * LZ.r) + 0.5)
  }
  g.add(pad)
  g.add(mesh(new T.RingGeometry(LZ.r, LZ.r + LZ.apron, 96).rotateX(-Math.PI / 2).translate(0, 0.01, 0), std('LZ apron', 0xb3ab98, 1.0, 0, { polygonOffset: true, polygonOffsetFactor: -1 })))
  return g
}
