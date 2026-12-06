// Crew Dragon C206 "Endeavour" (Demo-2, 2020): the capsule with its hinged nose cone, the IDSS docking system, the 4
// SuperDraco pods, 16 Dracos, the cabin (4 seats, 2 crew, 3 touchscreens), the heat shield, the trunk (half solar
// cells, half radiator, 4 fins), and the 2 drogue + 4 main parachutes; true metres, browser-safe.
// Numbers: scripts/crafts/DRAGON-FACTS.md ([S] sourced, [D] derived, [E] estimate, [M] model).
// Frame: +y up the axis, y = 0 at the trunk's base (the second stage's top); the capsule's heat shield sits on the
// trunk at D.trunk.H. Azimuth a = direction (cos a, 0, sin a): the side hatch at a = 0 (+x), the nose cone's hinge on
// the far side (a = 180°) so the open cone stands up behind the docking ring [E] (photo iss063e021460).
// buildDragon(opts) -> {root, capsule, trunk, nose, dock, cabin, chutes, anchors, mats, D, setNose(k), setSoftCapture(k),
//   setHooks(k), setTrunk(on)}; buildChutes() -> {drogues[2], mains[4], setDrogues(k), setMains(k)}.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = Math.PI * 2
const D2R = Math.PI / 180
const DOM = typeof document !== 'undefined'

export const D = {
  H: 8.1, // capsule + trunk [S]
  trunk: { H: 3.7, r: 1.85, fin: { root: 1.0, span: 0.6, tip: 0.45, y0: 0.15 } }, // height [D] 8.1 − 4.4; fins [E]
  cap: {
    rBase: 1.85, // heat shield Ø 3.7 m [E]/[M] (4.0 m is the largest outer diameter [S])
    shieldDepth: 0.2, // [M]
    rTop: 1.15, // the forward ring under the nose cone [M] (sidewall ~14° from the axis [E])
    wallTop: 3.12, // [M]
    ringTop: 3.3, // [M]
    noseH: 1.1, // a blunt dome; capsule height ~4.4 m [E]
  },
  pods: { az: [45, 135, 225, 315], y0: 1.95, y1: 3.0, w: 0.7, out: 0.16, cant: 18 }, // 4 × 2 SuperDraco [S]; place [M]; cant 15–20° [M]
  hatch: { az: 0, y: 1.5, w: 0.95, h: 1.0 }, // [M] (size not published)
  windows: [{ az: 90, y: 2.2 }, { az: -90, y: 2.2 }], // 2 side windows + 1 in the hatch + 1 forward [E]
  dock: { r: 0.72, h: 0.32, ring: 0.62, petal: 0.32, reach: 0.35 }, // IDSS, passage Ø 0.8 m [S]; the rest [M]
  chutes: { mainR: 17.5, drogueR: 2.8, mainLines: 30, drogueLines: 14 }, // mains ~35 m [M] (Dragon 1: 116 ft [E])
}
D.cap.top = D.cap.ringTop + D.cap.noseH // 4.4 m above the shield [E]

// ------------------------------------------------------------ textures (page only)
let TEX = null
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
function makeTex() {
  let s = 7
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  return {
    // the trunk: u = 0..1 round the azimuth. Half body-mounted solar cells (dark blue, a fine grid), half radiator
    // (white, horizontal strips) [S] [KIT]; the solar half faces a = 90..270° [E]
    trunk: canvasTex(2048, 512, (g, w, h) => {
      g.fillStyle = '#eef0f0'
      g.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 22) {
        g.fillStyle = 'rgba(150,158,166,.35)'
        g.fillRect(0, y, w, 2)
      }
      const x0 = w * 0.25
      const x1 = w * 0.75
      g.fillStyle = '#101826'
      g.fillRect(x0, 10, x1 - x0, h - 20)
      for (let x = x0; x < x1; x += 14) {
        for (let y = 10; y < h - 10; y += 14) {
          const k = 0.85 + 0.3 * rnd()
          g.fillStyle = `rgb(${(22 * k) | 0},${(36 * k) | 0},${(66 * k) | 0})`
          g.fillRect(x + 1, y + 1, 12, 12)
        }
      }
      g.fillStyle = '#c9ccd0'
      g.fillRect(x0 - 4, 0, 4, h)
      g.fillRect(x1, 0, 4, h)
    }),
    // the heat shield: PICA tiles, dark brown-black, a lighter pattern of tile gaps [E]
    shield: canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#2b2522'
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 3000; i++) {
        g.fillStyle = `rgba(${60 + rnd() * 30},${50 + rnd() * 20},${44},${0.15 * rnd()})`
        g.fillRect(rnd() * w, rnd() * h, 3, 3)
      }
      g.strokeStyle = 'rgba(90,80,72,.5)'
      for (let x = 0; x < w; x += 46) g.strokeRect(x, 0, 46, h)
    }),
    // the sidewall: white panels, faint seams [E]
    wall: canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#f3f4f4'
      g.fillRect(0, 0, w, h)
      g.fillStyle = 'rgba(140,146,152,.28)'
      for (let i = 0; i < 16; i++) g.fillRect((i * w) / 16, 0, 2, h)
      g.fillRect(0, h * 0.5, w, 2)
    }),
  }
}

export const MATS = () => {
  if (DOM && !TEX) TEX = makeTex()
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  return {
    wall: std('Capsule sidewall (white)', 0xffffff, 0.5, 0.05, { map: TEX?.wall, side: T.DoubleSide, envMapIntensity: 0.6 }),
    white: std('White paint', 0xf2f3f3, 0.5, 0.05, { side: T.DoubleSide, envMapIntensity: 0.6 }),
    nose: std('Nose cone (white)', 0xf5f6f6, 0.45, 0.05, { side: T.DoubleSide, envMapIntensity: 0.6 }),
    shield: std('Heat shield (PICA-X)', 0xffffff, 0.85, 0.05, { map: TEX?.shield }),
    black: std('Black trim', 0x1c1d1f, 0.6, 0.2, { side: T.DoubleSide }),
    nozzle: std('SuperDraco nozzle (Inconel)', 0x3d3a37, 0.4, 0.8, { side: T.DoubleSide }),
    draco: std('Draco nozzle', 0x55524e, 0.4, 0.8, { side: T.DoubleSide }),
    trunk: std('Trunk (solar / radiator)', 0xffffff, 0.45, 0.15, { map: TEX?.trunk, side: T.DoubleSide, envMapIntensity: 0.7 }),
    metal: std('Docking hardware', 0xb6babe, 0.35, 0.85),
    dark: std('Dark hardware', 0x2c2f33, 0.55, 0.4),
    red: std('Red ring', 0xb2312b, 0.5, 0.1),
    glass: std('Window', 0x0d1622, 0.08, 0.2, { envMapIntensity: 1.4 }),
    cabin: std('Cabin panels (white)', 0xe9ebec, 0.7, 0.0, { side: T.DoubleSide }),
    vessel: std('Pressure vessel (Al)', 0xa9adb1, 0.45, 0.7, { side: T.DoubleSide }),
    seat: std('Seat (black)', 0x1d1e21, 0.6, 0.1),
    suit: std('Suit (white)', 0xf1f1ee, 0.75, 0.0),
    suitDark: std('Suit trim (black)', 0x26272a, 0.6, 0.1),
    visor: std('Visor', 0x111317, 0.1, 0.3, { envMapIntensity: 1.4 }),
    screen: std('Touchscreen', 0x0f2a4c, 0.25, 0.1, { emissive: new T.Color(0x2f6fd0), emissiveIntensity: 0.55 }),
    tank: std('Propellant tank (titanium)', 0x9b9893, 0.4, 0.8),
  }
}

// ------------------------------------------------------------ helpers
const lathe = (pts, seg = 96, a0 = 0, a = TAU) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg, a0, a)
const mesh = (geo, mat, name) => {
  const m = new T.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  if (name) m.name = name
  return m
}
const dirAz = (a) => new T.Vector3(Math.cos(a * D2R), 0, Math.sin(a * D2R))
const Y = new T.Vector3(0, 1, 0)
function rodGeo(a, b, r, seg = 8) {
  const d = new T.Vector3().subVectors(b, a)
  const g = new T.CylinderGeometry(r, r, d.length(), seg, 1)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize()))
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  return g
}
const merge = (parts) => mergeGeometries(parts.map((p) => {
  const q = p.index ? p.toNonIndexed() : p
  if (q.attributes.uv) q.deleteAttribute('uv')
  return q
}))

/** the outer mould line of the capsule (r at height y above the shield's lowest point) */
export function capR(y) {
  const C = D.cap
  if (y <= 0.25) return C.rBase
  if (y <= C.wallTop) return C.rBase + (C.rTop - C.rBase) * ((y - 0.25) / (C.wallTop - 0.25))
  if (y <= C.ringTop) return C.rTop - 0.05
  const u = Math.min(1, (y - C.ringTop) / C.noseH)
  return (C.rTop - 0.06) * Math.pow(Math.max(0, 1 - Math.pow(u, 2.2)), 0.5)
}
/** a point on the sidewall at azimuth a, height y, standing off by `out` along the wall normal */
function onWall(a, y, out = 0) {
  const C = D.cap
  const slope = (C.rBase - C.rTop) / (C.wallTop - 0.25) // dr/dy
  const n = dirAz(a).multiplyScalar(1).add(new T.Vector3(0, slope, 0)).normalize()
  return dirAz(a).multiplyScalar(capR(y)).add(new T.Vector3(0, y, 0)).addScaledVector(n, out)
}
function wallBasis(a) {
  // x: along the wall's outward normal, y: up the wall, z: tangent
  const C = D.cap
  const slope = (C.rBase - C.rTop) / (C.wallTop - 0.25)
  const nrm = dirAz(a).add(new T.Vector3(0, slope, 0)).normalize()
  const tan = dirAz(a + 90)
  const up = new T.Vector3().crossVectors(nrm, tan).negate().normalize()
  return new T.Matrix4().makeBasis(nrm, up, tan)
}

// ------------------------------------------------------------ the capsule
function buildCapsule(M) {
  const C = D.cap
  const g = new T.Group()
  g.name = 'Capsule'
  // heat shield: a shallow spherical cap
  const sh = []
  for (let i = 0; i <= 16; i++) {
    const u = i / 16
    sh.push([C.rBase * u, C.shieldDepth * u * u])
  }
  sh.push([C.rBase + 0.02, C.shieldDepth + 0.04], [C.rBase + 0.01, 0.25])
  const shield = mesh(lathe(sh, 96), M.shield, 'Heat shield')
  g.add(shield)
  // the sidewall: white panels; nose ring; the cone itself is built apart (it hinges)
  const wall = []
  for (let i = 0; i <= 24; i++) {
    const y = 0.25 + (i / 24) * (C.ringTop - 0.25)
    wall.push([capR(y), y])
  }
  const wallGeo = lathe(wall, 128)
  {
    // v along the height for the panel texture
    const uv = wallGeo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i))
  }
  const shell = mesh(wallGeo, M.wall, 'Sidewall')
  g.add(shell)
  g.add(mesh(new T.TorusGeometry(C.rBase + 0.005, 0.035, 8, 128).rotateX(Math.PI / 2).translate(0, 0.25, 0), M.black))
  g.add(mesh(new T.TorusGeometry(C.rTop - 0.03, 0.03, 8, 96).rotateX(Math.PI / 2).translate(0, C.wallTop, 0), M.black))
  // the forward bulkhead under the cone: a flat ring round the docking adapter
  g.add(mesh(new T.RingGeometry(D.dock.r - 0.02, C.rTop - 0.05, 72).rotateX(-Math.PI / 2).translate(0, C.ringTop, 0), M.white))
  // SuperDraco pods: an aerodynamic bulge each, 2 nozzles at its foot canted out [M]
  const pods = []
  const superdracos = []
  for (const a of D.pods.az) {
    const P = D.pods
    const pod = new T.Group()
    pod.name = `SuperDraco pod ${a}°`
    const prof = []
    for (let i = 0; i <= 12; i++) {
      const u = i / 12
      prof.push([P.w * 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.6, u])
    }
    const bulge = lathe(prof, 32, Math.PI, Math.PI)
    bulge.scale(P.out * 2, P.y1 - P.y0, 1)
    bulge.rotateY(Math.PI / 2) // the half shell faces +x (out of the wall)
    const bm = mesh(bulge, M.wall)
    pod.add(bm)
    // the two nozzles exit at the bulge's foot, side by side [S] pairs; pointing down and out [M]
    for (const dz of [-0.15, 0.15]) {
      const n = new T.Group()
      const bell = mesh(lathe([[0.11, 0], [0.09, 0.06], [0.06, 0.14]], 24), M.nozzle)
      bell.rotation.x = Math.PI
      n.add(bell)
      n.add(mesh(new T.CircleGeometry(0.105, 20).rotateX(Math.PI / 2).translate(0, -0.001, 0), M.black))
      n.position.set(P.out * 0.45, 0.1, dz)
      n.rotation.z = -P.cant * D2R
      pod.add(n)
      superdracos.push(n)
    }
    const m = wallBasis(a)
    const base = onWall(a, P.y0, 0)
    pod.quaternion.setFromRotationMatrix(m)
    pod.position.copy(base)
    g.add(pod)
    pods.push(pod)
  }
  // side Dracos: 4 clusters of 3 small ports high on the wall between the pods [E]
  const dracos = []
  for (const a of [0, 90, 180, 270]) {
    for (const da of [-7, 0, 7]) {
      const p = onWall(a + 22 + da * 0.7, 2.85, 0.0)
      const port = mesh(new T.CylinderGeometry(0.03, 0.04, 0.04, 12).rotateZ(Math.PI / 2), M.draco)
      port.position.copy(p)
      port.lookAt(p.clone().add(dirAz(a + 22 + da)))
      port.rotateY(Math.PI / 2)
      g.add(port)
      dracos.push(port)
    }
  }
  // the side hatch (a rounded square panel with a window) [M] size
  const H = D.hatch
  const hatch = new T.Group()
  hatch.name = 'Side hatch'
  const shape = new T.Shape()
  const hw = H.w / 2
  const hh = H.h / 2
  const rr = 0.18
  shape.moveTo(-hw + rr, -hh)
  shape.lineTo(hw - rr, -hh)
  shape.quadraticCurveTo(hw, -hh, hw, -hh + rr)
  shape.lineTo(hw, hh - rr)
  shape.quadraticCurveTo(hw, hh, hw - rr, hh)
  shape.lineTo(-hw + rr, hh)
  shape.quadraticCurveTo(-hw, hh, -hw, hh - rr)
  shape.lineTo(-hw, -hh + rr)
  shape.quadraticCurveTo(-hw, -hh, -hw + rr, -hh)
  const hg = new T.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false })
  hg.rotateY(Math.PI / 2)
  hatch.add(mesh(hg, M.white))
  const edge = new T.Mesh(new T.EdgesGeometry(hg), new T.LineBasicMaterial({ color: 0x8b9095 }))
  hatch.add(edge)
  const hw0 = mesh(new T.CircleGeometry(0.13, 24).rotateY(Math.PI / 2).translate(0.035, 0.18, 0), M.glass)
  hatch.add(hw0)
  hatch.quaternion.setFromRotationMatrix(wallBasis(H.az))
  hatch.position.copy(onWall(H.az, H.y, 0.005))
  g.add(hatch)
  // side windows [E]
  for (const w of D.windows) {
    const win = new T.Group()
    win.add(mesh(new T.CircleGeometry(0.17, 28).rotateY(Math.PI / 2).translate(0.012, 0, 0), M.glass))
    win.add(mesh(new T.TorusGeometry(0.17, 0.025, 6, 28).rotateY(Math.PI / 2).translate(0.012, 0, 0), M.black))
    win.quaternion.setFromRotationMatrix(wallBasis(w.az))
    win.position.copy(onWall(w.az, w.y, 0))
    g.add(win)
  }
  // the umbilical fairing on the capsule's base edge (to the trunk) [M]
  g.add(mesh(new T.BoxGeometry(0.3, 0.16, 0.42).translate(-C.rBase + 0.08, 0.3, 0), M.black))
  return { g, shield, shell, pods, superdracos, dracos, hatch }
}

// ------------------------------------------------------------ docking system (IDSS, active) and the forward Dracos
function buildDock(M) {
  const P = D.dock
  const y0 = D.cap.ringTop
  const g = new T.Group()
  g.name = 'Docking system (IDSS)'
  g.position.y = y0
  // the adapter: a short cylinder with a flat mating face [M]
  g.add(mesh(lathe([[0.4, 0], [P.r, 0], [P.r, P.h * 0.75], [P.r - 0.06, P.h], [0.4, P.h]], 72), M.metal))
  g.add(mesh(new T.TorusGeometry(P.r - 0.03, 0.025, 8, 72).rotateX(Math.PI / 2).translate(0, P.h * 0.4, 0), M.red))
  // the 12 hooks round the mating face [S] count
  const hooks = []
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 360 + 15
    const h = new T.Group()
    const hk = mesh(new T.BoxGeometry(0.05, 0.12, 0.08).translate(0, 0.06, 0), M.dark)
    h.add(hk)
    h.position.copy(dirAz(a).multiplyScalar(P.r - 0.08)).setY(P.h)
    h.lookAt(new T.Vector3(0, P.h, 0))
    g.add(h)
    hooks.push(h)
  }
  // the soft-capture ring with 3 guide petals; it extends out on 6 actuators [S] (IDSS)
  const soft = new T.Group()
  soft.name = 'Soft-capture ring'
  soft.add(mesh(new T.TorusGeometry(P.ring, 0.035, 10, 72).rotateX(Math.PI / 2), M.metal))
  for (let i = 0; i < 3; i++) {
    const a = i * 120 + 30
    const s = new T.Shape()
    s.moveTo(-0.2, 0)
    s.lineTo(0.2, 0)
    s.lineTo(0.04, P.petal)
    s.lineTo(-0.04, P.petal)
    s.closePath()
    const pg = new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015)
    const petal = mesh(pg, M.metal)
    const holder = new T.Group()
    holder.add(petal)
    holder.position.copy(dirAz(a).multiplyScalar(P.ring - 0.02))
    holder.lookAt(new T.Vector3(0, 0, 0))
    holder.rotateY(Math.PI / 2)
    holder.rotateX(-0.35) // leaning in toward the axis [M]
    soft.add(holder)
  }
  const acts = []
  for (let i = 0; i < 6; i++) {
    const r = mesh(new T.CylinderGeometry(0.02, 0.02, 1, 8).translate(0, 0.5, 0), M.metal)
    g.add(r)
    acts.push({ r, a: i * 60 + 10 })
  }
  g.add(soft)
  // the passage (dark) [S] Ø 0.8 m
  g.add(mesh(new T.CircleGeometry(0.4, 48).rotateX(-Math.PI / 2).translate(0, P.h + 0.002, 0), M.dark))
  // 4 forward Dracos on the bulkhead round the adapter [S] (used for the deorbit burn); a GNC sensor pod [M]
  const fwd = []
  for (const a of [45, 135, 225, 315]) {
    const n = mesh(lathe([[0.07, 0], [0.05, 0.05], [0.035, 0.14], [0.04, 0.18]], 20), M.draco)
    n.rotation.x = 0
    n.position.copy(dirAz(a).multiplyScalar(0.95)).setY(0)
    g.add(n)
    fwd.push(n)
  }
  g.add(mesh(new T.BoxGeometry(0.22, 0.14, 0.18).translate(0, 0.07, 0.95), M.dark))
  const setSoft = (k) => {
    const y = P.h + 0.03 + P.reach * k
    soft.position.y = y
    for (const { r, a } of acts) {
      const b = dirAz(a).multiplyScalar(P.r - 0.12).setY(P.h)
      const t = dirAz(a + 30).multiplyScalar(P.ring).setY(y)
      const d = t.clone().sub(b)
      r.position.copy(b)
      r.scale.set(1, d.length(), 1)
      r.quaternion.setFromUnitVectors(Y, d.normalize())
    }
  }
  setSoft(0)
  const setHooks = (k) => {
    for (const h of hooks) h.rotation.x = -0.9 * (1 - k)
  }
  setHooks(0)
  return { g, soft, hooks, fwd, setSoft, setHooks }
}

// ------------------------------------------------------------ nose cone (hinged at a = 180°)
function buildNose(M) {
  const C = D.cap
  const g = new T.Group()
  g.name = 'Nose cone'
  const pts = []
  for (let i = 0; i <= 24; i++) {
    const y = C.ringTop + (i / 24) * C.noseH
    pts.push([capR(y), y - C.ringTop])
  }
  const shell = mesh(lathe(pts, 96), M.nose)
  g.add(shell)
  g.add(mesh(new T.TorusGeometry(C.rTop - 0.07, 0.025, 8, 96).rotateX(Math.PI / 2), M.black))
  // the inside of the cone: grey
  const inner = mesh(lathe(pts.map(([r, y]) => [r - 0.03, y]), 96), M.dark)
  inner.material = M.dark
  g.add(inner)
  // the hinge on the a = 180° side
  const hinge = new T.Group()
  hinge.position.set(-(C.rTop - 0.05), C.ringTop, 0)
  g.position.set(C.rTop - 0.05, 0, 0)
  hinge.add(g)
  g.add(mesh(new T.BoxGeometry(0.16, 0.12, 0.3).translate(-(C.rTop - 0.05) - 0.03, 0.04, 0), M.dark))
  return { hinge, shell }
}

// ------------------------------------------------------------ cabin (only the section shows it)
function buildCabin(M) {
  const C = D.cap
  const g = new T.Group()
  g.name = 'Cabin'
  // the pressure vessel: an inner cone 0.18 m inside the wall [M]
  const v = []
  for (let i = 0; i <= 20; i++) {
    const y = 0.32 + (i / 20) * (C.ringTop - 0.42)
    v.push([capR(y) - 0.2, y])
  }
  g.add(mesh(lathe(v, 96), M.cabin, 'Pressure vessel (inner wall)'))
  g.add(mesh(new T.CircleGeometry(capR(0.32) - 0.2, 64).rotateX(-Math.PI / 2).translate(0, 0.32, 0), M.cabin))
  // propellant tanks in the service section (between vessel and wall) [S] location; shape [M]
  for (const a of [70, 110, 250, 290]) {
    const p = dirAz(a).multiplyScalar(1.6).setY(0.55)
    g.add(mesh(new T.SphereGeometry(0.22, 20, 14).scale(1, 1.25, 1).translate(p.x, p.y, p.z), M.tank, 'Propellant tank'))
  }
  // 4 seats in one row across z; the crew lie on their backs, head toward −x (away from the hatch), knees up, faces up
  // the axis toward the screens [S] webcast cabin camera; geometry [M]
  const seats = []
  const crew = []
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.64
    const s = new T.Group()
    s.add(mesh(new T.BoxGeometry(0.9, 0.07, 0.52).translate(-0.4, 0, 0).rotateZ(0.12), M.seat)) // back
    s.add(mesh(new T.BoxGeometry(0.5, 0.07, 0.52).translate(0.25, 0, 0).rotateZ(0.6).translate(0.05, 0.02, 0), M.seat)) // thighs
    s.add(mesh(new T.BoxGeometry(0.45, 0.07, 0.5).translate(0.68, 0.3, 0), M.seat)) // shins
    s.add(mesh(new T.BoxGeometry(0.06, 0.25, 0.52).translate(-0.88, 0.12, 0), M.seat)) // headrest
    s.add(mesh(new T.BoxGeometry(0.06, 0.55, 0.06).translate(-0.2, -0.3, 0.2), M.dark)) // strut
    s.add(mesh(new T.BoxGeometry(0.06, 0.55, 0.06).translate(-0.2, -0.3, -0.2), M.dark))
    s.position.set(0.05, 0.95, z)
    g.add(s)
    seats.push(s)
    // Hurley and Behnken in the centre seats [S]/[E]
    if (i === 1 || i === 2) {
      const f = new T.Group()
      f.add(mesh(new T.CapsuleGeometry(0.16, 0.42, 6, 12).rotateZ(Math.PI / 2 + 0.12).translate(-0.4, 0.17, 0), M.suit)) // torso
      f.add(mesh(new T.SphereGeometry(0.15, 18, 12).translate(-0.82, 0.24, 0), M.suit)) // helmet
      f.add(mesh(new T.SphereGeometry(0.153, 18, 12, 0, Math.PI, 0, Math.PI / 2).rotateZ(-0.2).translate(-0.82, 0.25, 0), M.visor))
      for (const dz of [-0.11, 0.11]) {
        f.add(mesh(new T.CapsuleGeometry(0.075, 0.38, 4, 8).rotateZ(Math.PI / 2 + 0.6).translate(0.22, 0.2, dz), M.suit)) // thigh
        f.add(mesh(new T.CapsuleGeometry(0.065, 0.36, 4, 8).rotateZ(Math.PI / 2).translate(0.66, 0.38, dz), M.suit)) // shin
        f.add(mesh(new T.BoxGeometry(0.12, 0.2, 0.1).translate(0.92, 0.42, dz), M.suitDark)) // boot
        f.add(mesh(new T.CapsuleGeometry(0.055, 0.34, 4, 8).rotateZ(Math.PI / 2 - 0.25).translate(-0.35, 0.3, dz * 2.1), M.suit)) // arm
      }
      f.position.copy(s.position)
      g.add(f)
      crew.push(f)
    }
  }
  // 3 large touchscreens side by side above the centre seats, a row of buttons under them [S]
  const panel = new T.Group()
  panel.name = 'Display panel (3 touchscreens)'
  for (let i = 0; i < 3; i++) {
    panel.add(mesh(new T.BoxGeometry(0.03, 0.42, 0.56).translate(0, 0, (i - 1) * 0.6), M.dark))
    panel.add(mesh(new T.PlaneGeometry(0.52, 0.38).rotateY(-Math.PI / 2).translate(-0.017, 0, (i - 1) * 0.6), M.screen))
  }
  panel.add(mesh(new T.BoxGeometry(0.05, 0.1, 1.7).translate(0, -0.28, 0), M.dark))
  panel.position.set(-0.2, 2.25, 0)
  panel.rotation.z = Math.PI / 2 - 0.35 // facing down at the crew [M]
  g.add(panel)
  return { g, seats, crew, panel }
}

// ------------------------------------------------------------ trunk
function buildTrunk(M) {
  const P = D.trunk
  const g = new T.Group()
  g.name = 'Trunk'
  const cyl = new T.CylinderGeometry(P.r, P.r, P.H - 0.05, 128, 1, true).translate(0, (P.H - 0.05) / 2, 0)
  g.add(mesh(cyl, M.trunk, 'Trunk skin (half solar, half radiator)'))
  g.add(mesh(new T.TorusGeometry(P.r, 0.03, 8, 128).rotateX(Math.PI / 2).translate(0, P.H - 0.05, 0), M.black))
  g.add(mesh(new T.TorusGeometry(P.r, 0.04, 8, 128).rotateX(Math.PI / 2).translate(0, 0.02, 0), M.metal))
  // the inside: a dark floor ring and the separation ring [M]
  g.add(mesh(new T.RingGeometry(0.4, P.r, 96).rotateX(-Math.PI / 2).translate(0, P.H - 0.06, 0), M.dark))
  // 4 fins in an X, 45° off the hatch line [S] count, [E] clocking and shape: the root up the skin, the leading edge
  // swept down to a square tip
  const fins = []
  const F2 = P.fin
  for (const a of [45, 135, 225, 315]) {
    const s = new T.Shape()
    s.moveTo(0, 0)
    s.lineTo(0, F2.root)
    s.lineTo(F2.span, F2.tip)
    s.lineTo(F2.span, 0)
    s.closePath()
    const geo = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025)
    const h = new T.Group()
    h.add(mesh(geo, M.white))
    h.position.copy(dirAz(a).multiplyScalar(P.r - 0.01)).setY(F2.y0)
    h.rotation.y = -a * D2R
    g.add(h)
    fins.push(h)
  }
  return { g, fins }
}

// ------------------------------------------------------------ parachutes
function canopy(R, depth, lineL, nGores, cols, name, ringSail = true) {
  const g = new T.Group()
  g.name = name
  const pts = []
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * (Math.PI / 2) * 0.95 + 0.05
    pts.push(new T.Vector2(R * Math.sin(a), depth * Math.cos(a)))
  }
  const geo = new T.LatheGeometry(pts, nGores * 4)
  const colors = []
  const pos = geo.attributes.position
  const ca = new T.Color(cols[0])
  const cb = new T.Color(cols[1])
  const cg = new T.Color(0x000000)
  for (let i = 0; i < pos.count; i++) {
    const ang = Math.atan2(pos.getX(i), pos.getZ(i)) + Math.PI
    const gore = Math.floor((ang / TAU) * nGores + 1e-4)
    const r = Math.hypot(pos.getX(i), pos.getZ(i)) / R
    // ring-sail: concentric rings with slots between them [S] type; the orange/white pattern [S] colours, layout [M]
    const ringIdx = Math.floor(r * 7)
    let c = (gore + (ringSail ? (ringIdx >> 1) : 0)) % 2 ? ca : cb
    if (ringSail && (r * 7) % 1 > 0.88 && r > 0.25) c = cg.clone().lerp(c, 0.35)
    colors.push(c.r, c.g, c.b)
    const fr = ((ang / TAU) * nGores) % 1
    const k = 1 - 0.04 * Math.sin(fr * Math.PI) * r
    pos.setX(i, pos.getX(i) * k)
    pos.setZ(i, pos.getZ(i) * k)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: T.DoubleSide }))
  m.name = `${name} canopy`
  m.position.y = lineL
  m.castShadow = true
  g.add(m)
  const parts = []
  for (let k = 0; k < nGores; k++) {
    const a = (k / nGores) * TAU
    const top = new T.Vector3(Math.sin(a) * R * 0.99, lineL + depth * 0.06, Math.cos(a) * R * 0.99)
    parts.push(rodGeo(new T.Vector3(), top, Math.max(0.006, R * 0.0016), 4))
  }
  const lines = new T.Mesh(merge(parts), new T.MeshStandardMaterial({ color: 0xd9d4c6, roughness: 0.9 }))
  g.add(lines)
  g.userData.canopy = m
  return g
}
export function buildChutes() {
  const P = D.chutes
  const g = new T.Group()
  g.name = 'Parachutes'
  const drogues = [0, 1].map((i) => canopy(P.drogueR, P.drogueR * 0.7, P.drogueR * 4.5, P.drogueLines, ['#f2efe6', '#e2642a'], `Drogue ${i + 1}`))
  const mains = [0, 1, 2, 3].map((i) => canopy(P.mainR, P.mainR * 0.62, P.mainR * 1.7, P.mainLines, ['#f4f1ea', '#e2642a'], `Main ${i + 1}`))
  for (const c of [...drogues, ...mains]) g.add(c)
  // a cluster: the 4 mains splay out ~12° each from the riser point [M]; the 2 drogues ~10° [M]
  const tilt = (c, az, deg) => {
    c.rotation.set(0, 0, 0)
    c.rotateY(az * D2R)
    c.rotateX(deg * D2R)
  }
  const setDrogues = (k, t = 0) => {
    drogues.forEach((c, i) => {
      c.visible = k > 0.001
      const s = Math.max(0.02, k)
      c.scale.set(0.25 + 0.75 * s, s, 0.25 + 0.75 * s)
      tilt(c, i * 180 + 8 * Math.sin(t * 0.9 + i), 16 + 2 * Math.sin(t * 1.3 + 2 * i))
    })
  }
  // k 0..1 the line stretch; reef 0..1 the canopy opening (reefed first, then disreefed) [S] reefing, [M] values
  const setMains = (k, reef = 1, t = 0) => {
    mains.forEach((c, i) => {
      c.visible = k > 0.001
      const open = 0.18 + 0.82 * reef
      c.scale.set(open * (0.3 + 0.7 * k), Math.max(0.02, k), open * (0.3 + 0.7 * k))
      tilt(c, i * 90 + 45 + 4 * Math.sin(t * 0.4 + i * 1.7), (24 + 2 * Math.sin(t * 0.6 + i)) * (0.5 + 0.5 * reef))
    })
  }
  setDrogues(0)
  setMains(0)
  return { g, drogues, mains, setDrogues, setMains }
}

// ------------------------------------------------------------ the whole spacecraft
export function buildDragon(opts = {}) {
  const M = opts.mat ?? MATS()
  const root = new T.Group()
  root.name = 'Crew Dragon C206 Endeavour'
  const trunk = buildTrunk(M)
  root.add(trunk.g)
  const capsule = new T.Group()
  capsule.name = 'Capsule assembly'
  capsule.position.y = D.trunk.H
  root.add(capsule)
  const cap = buildCapsule(M)
  capsule.add(cap.g)
  const dock = buildDock(M)
  capsule.add(dock.g)
  const nose = buildNose(M)
  capsule.add(nose.hinge)
  const cabin = buildCabin(M)
  capsule.add(cabin.g)
  cabin.g.visible = opts.cabin ?? true
  // anchors (capsule frame unless noted)
  const anchors = {}
  const at = (name, parent, x, y, z) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    parent.add(o)
    anchors[name] = o
  }
  const C = D.cap
  at('nose', nose.hinge.children[0], 0, C.noseH * 0.7, 0)
  at('hinge', capsule, -(C.rTop - 0.05), C.ringTop, 0)
  at('dock', capsule, 0, C.ringTop + D.dock.h + 0.1, 0)
  at('softRing', dock.soft, D.dock.ring, 0, 0)
  at('fwdDraco', capsule, Math.cos(45 * D2R) * 0.95, C.ringTop + 0.15, Math.sin(45 * D2R) * 0.95)
  const p0 = onWall(45, D.pods.y0 + 0.2, 0.25)
  at('superdraco', capsule, p0.x, p0.y, p0.z)
  const d0 = onWall(22, 2.85, 0.05)
  at('draco', capsule, d0.x, d0.y, d0.z)
  const h0 = onWall(0, D.hatch.y, 0.05)
  at('hatch', capsule, h0.x, h0.y, h0.z)
  at('shield', capsule, 0, 0.02, C.rBase * 0.6)
  at('seat', capsule, -0.4, 1.15, -0.32)
  at('screens', capsule, -0.2, 2.25, 0.3)
  at('window', capsule, onWall(90, 2.2).x, 2.2, onWall(90, 2.2).z)
  at('trunkSolar', root, -D.trunk.r, D.trunk.H * 0.55, 0)
  at('trunkRad', root, D.trunk.r, D.trunk.H * 0.55, 0)
  at('fin', root, Math.cos(45 * D2R) * (D.trunk.r + 0.4), 0.6, Math.sin(45 * D2R) * (D.trunk.r + 0.4))
  const setNose = (k) => {
    nose.hinge.rotation.z = 1.85 * Math.min(1, Math.max(0, k)) // ~106° open [E]
  }
  const setTrunk = (on) => {
    trunk.g.visible = on
  }
  return {
    root, capsule, cap, trunk, nose, dock, cabin, anchors, mats: M, D,
    setNose, setSoftCapture: dock.setSoft, setHooks: dock.setHooks, setTrunk,
  }
}

// ------------------------------------------------------------ the recovery ship GO Navigator
/**
 * GO Navigator (DRAGON-FACTS §11): a 49.85 m × 11 m platform supply vessel [S]; the bridge and the helipad forward
 * ("in the centre of the vessel" [S]; placed on the superstructure roof [M]), the open aft deck with the "Dragon's nest"
 * cradle [E] and the stern lifting frame [S] (an A-frame hinged at the transom, shape and colour [M]).
 * Frame: bow on +x, the waterline at y = 0, the deck at y = 2.1. setFrame(k 0 upright → 1 out over the stern),
 * the hook at anchors.hook (follow it to lift the capsule).
 */
export function buildGoNavigator() {
  const std = (name, color, roughness, metalness = 0) => new T.MeshStandardMaterial({ name, color, roughness, metalness })
  const M = {
    hull: std('Hull (dark blue)', 0x1d2f4e, 0.6, 0.3),
    boot: std('Boot top (red)', 0x8f2b25, 0.7, 0.1),
    white: std('Superstructure', 0xe8e9ea, 0.6, 0.1),
    deck: std('Deck', 0x55585b, 0.85, 0.3),
    frame: std('Lifting frame', 0xd9dadb, 0.5, 0.4),
    pad: std('Helipad', 0x3f6b4a, 0.8, 0.1),
    dark: std('Dark', 0x26292c, 0.6, 0.4),
    glass: std('Bridge windows', 0x101820, 0.1, 0.3),
    nest: std('Nest (yellow pads)', 0xd2a53a, 0.6, 0.2),
  }
  const g = new T.Group()
  g.name = 'GO Navigator'
  const hs = new T.Shape()
  hs.moveTo(-24.9, -5.5)
  hs.lineTo(17, -5.5)
  hs.quadraticCurveTo(24, -3.5, 24.95, 0)
  hs.quadraticCurveTo(24, 3.5, 17, 5.5)
  hs.lineTo(-24.9, 5.5)
  hs.closePath()
  g.add(mesh(new T.ExtrudeGeometry(hs, { depth: 5.1, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -3, 0), M.hull))
  g.add(mesh(new T.ExtrudeGeometry(hs, { depth: 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(1.002, 1, 1.004).translate(0, -0.4, 0), M.boot))
  g.add(mesh(new T.BoxGeometry(41, 0.2, 10.6).translate(-4.3, 2.05, 0), M.deck))
  // bulwarks
  for (const s of [-1, 1]) g.add(mesh(new T.BoxGeometry(30, 1.0, 0.15).translate(-10, 2.6, s * 5.4), M.hull))
  // the superstructure forward: two decks, the bridge, the helipad on the roof [M]
  g.add(mesh(new T.BoxGeometry(12, 3.2, 10).translate(15.5, 3.7, 0), M.white))
  g.add(mesh(new T.BoxGeometry(9, 2.8, 9.6).translate(16.5, 6.7, 0), M.white))
  g.add(mesh(new T.BoxGeometry(0.1, 1.0, 8.6).translate(21.05, 7.0, 0), M.glass))
  g.add(mesh(new T.BoxGeometry(12.5, 0.3, 11.2).translate(15.5, 8.3, 0), M.pad))
  g.add(mesh(new T.RingGeometry(3.2, 3.6, 40).rotateX(-Math.PI / 2).translate(15.5, 8.46, 0), M.white))
  g.add(mesh(new T.CylinderGeometry(0.12, 0.12, 5, 8).translate(13, 10.8, 3), M.dark))
  // the nest on the aft deck: four padded cradle arms round a ring [E]
  const nest = new T.Group()
  nest.position.set(-12, 2.15, 0)
  nest.add(mesh(new T.TorusGeometry(1.6, 0.18, 8, 40).rotateX(Math.PI / 2).translate(0, 0.5, 0), M.dark))
  for (const a of [0, 90, 180, 270]) nest.add(mesh(new T.BoxGeometry(0.5, 0.9, 0.5).translate(Math.cos(a * D2R) * 1.9, 0.45, Math.sin(a * D2R) * 1.9), M.nest))
  g.add(nest)
  // the stern lifting frame: two legs at the transom and a cross beam, a block and a hook [S] look
  const frame = new T.Group()
  frame.name = 'Stern lifting frame'
  frame.position.set(-23.6, 2.1, 0)
  const H = 11
  frame.add(mesh(rodGeo(new T.Vector3(0, 0, -4.2), new T.Vector3(0, H, -2.6), 0.32, 10), M.frame))
  frame.add(mesh(rodGeo(new T.Vector3(0, 0, 4.2), new T.Vector3(0, H, 2.6), 0.32, 10), M.frame))
  frame.add(mesh(new T.BoxGeometry(0.8, 0.8, 6.0).translate(0, H, 0), M.frame))
  frame.add(mesh(new T.BoxGeometry(0.6, 0.9, 0.6).translate(0, H - 0.8, 0), M.dark))
  const hookAt = new T.Object3D()
  hookAt.position.set(0, H - 1.3, 0)
  frame.add(hookAt)
  g.add(frame)
  // the frame's rams [M]
  for (const s of [-1, 1]) g.add(mesh(rodGeo(new T.Vector3(-19, 2.1, s * 3.6), new T.Vector3(-23.4, 6.5, s * 3.3), 0.15, 8), M.dark))
  const anchors = { hook: hookAt }
  const at = (name, x, y, z) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    g.add(o)
    anchors[name] = o
  }
  at('nest', -12, 3.2, 0)
  at('frame', -23.6, 8, 3)
  at('helipad', 15.5, 8.8, 0)
  at('bridge', 21, 7, 0)
  const setFrame = (k) => {
    // tips aft (−x) out over the water: rotation about z, positive raises +x... aft tilt = positive angle [M] 0..40°
    frame.rotation.z = 40 * D2R * Math.min(1, Math.max(0, k))
  }
  setFrame(0)
  return { g, frame, nest, anchors, setFrame }
}
