// Falcon 9 Block 5 (B1069, Starlink Group 5-12, 23 Jun 2023): the first stage with its landing gear, the second stage
// and the standard fairing, in true metres, browser-safe (three.js; canvas maps only when a DOM exists).
// Numbers: scripts/crafts/FALCON9-FACTS.md (tags [S] sourced, [D] derived, [E] estimate, [M] model, in the comments).
// Frame of the first stage: +y up its axis, y = 0 at the Merlin exit plane. The four legs sit at azimuth 0/90/180/270°
// (+x, +z, −x, −z), the four grid fins 45° from them [E]; azimuth a means the direction (cos a, 0, sin a).
//  - Stage 1 (42.6 m + 4.5 m interstage [S]): 9 Merlin 1D in the Octaweb (8 round 1 [S], ring r 1.32 m [M]), the
//    heat shield, RP-1 tank below and LOX tank above with a common dome [S], the LOX transfer tube down through the
//    RP-1 tank [S], helium COPVs in the LOX tank [S]/[E], the black interstage with 4 titanium grid fins hinged on
//    their lower edge [E] and two nitrogen thruster pods [E], 4 carbon/honeycomb legs (A-frame, helium pusher,
//    crush core in the boom tip [S]/[E]) stowed flat up the side.
//  - Stage 2 (12.6 m [S]): the MVac bell inside the interstage, LOX/RP-1 tanks, the payload adapter.
//  - Fairing: Ø 5.2 m × 13.2 m [S], two halves.
// buildFalcon9() -> {root, s1, s2, fairing, legs, fins, engines, mvac, tanks, anchors, mats, F}; nothing moves here
// except through the pose helpers: setLegs(k 0..1), setFins(k 0..1), setFairing(k 0..1).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = Math.PI * 2
const D2R = Math.PI / 180
const DOM = typeof document !== 'undefined'

export const F = {
  r: 1.83, // Ø 3.66 m [S]
  s1: {
    H: 42.6, // tank + engine section [S]/[!]
    top: 47.1, // with the 4.5 m interstage [D]
    shield: 1.25, // heat shield plane above the exits [M] (the bells hang ~1.2 m below the base)
    rp: { aft: 3.2, rim0: 3.9, rim1: 18.6 }, // RP-1 ~14 m of barrel [D]
    common: 19.4, // the common dome's apex (bulging down into the RP-1 tank) [M]
    lox: { rim0: 19.9, rim1: 41.4, fwd: 42.3 }, // LOX ~22 m of barrel [D]
    fins: { y: 45.6, az: [45, 135, 225, 315], out: 1.5, w: 1.2, depth: 0.25 }, // [E] size, [M] hinge height
    legs: { az: [0, 90, 180, 270], pivotY: 1.2, pivotR: 1.95, L: 7.8, down: 24 }, // [M] (span 18 m [S])
    pods: { y: 46.5, az: [0, 180] }, // N2 thruster pods [E]
  },
  merlin: { L: 2.9, exit: 0.46, ring: 1.32, thrust: 845e3 }, // exit Ø 0.92 m [S], length [E], ring [M]
  s2: { base: 47.1, H: 12.6, mvacExit: 1.65, mvacL: 5.6 }, // 12.6 m [S]; MVac Ø ~3.3 m [S], length [E]
  fairing: { r: 2.6, H: 13.2, base: 56.8 }, // [S]; base 70 − 13.2 [D]
  side: { nose: 4.6 }, // Falcon Heavy side-booster nose cone height [M] (FALCONHEAVY-FACTS §3: not published, photos ~4.5–5 m)
}
F.H = F.fairing.base + F.fairing.H // 70.0 m [S]

// ------------------------------------------------------------ paint and soot (canvas maps, page only)
let TEX = null
function paintTex() {
  // white paint over aluminium-lithium, faint panel lines every ~2.4 m round, the RP-1 soot of an 8th flight
  // streaked down from the top (darkest high up, lighter low down) [S] B1069 at landing
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 2048
  const g = c.getContext('2d')
  g.fillStyle = '#eceeee'
  g.fillRect(0, 0, 512, 2048)
  let s = 11
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  // soot: v = 0 at the bottom of the map (the base), 1 at the top (the interstage)
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 512
    const top = rnd() * 2048 * 0.55
    const len = 200 + rnd() * 1400
    const a = 0.04 + 0.1 * rnd()
    const gr = g.createLinearGradient(0, top, 0, top + len)
    gr.addColorStop(0, `rgba(28,26,24,${a})`)
    gr.addColorStop(1, 'rgba(28,26,24,0)')
    g.fillStyle = gr
    g.fillRect(x, top, 3 + rnd() * 18, len)
  }
  const gr = g.createLinearGradient(0, 0, 0, 2048)
  gr.addColorStop(0, 'rgba(30,28,26,.62)')
  gr.addColorStop(0.45, 'rgba(30,28,26,.22)')
  gr.addColorStop(1, 'rgba(30,28,26,0.02)')
  g.fillStyle = gr
  g.fillRect(0, 0, 512, 2048)
  for (let i = 0; i < 5; i++) {
    g.fillStyle = 'rgba(80,84,88,.10)'
    g.fillRect(i * 102, 0, 2, 2048)
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = T.RepeatWrapping
  t.anisotropy = 8
  return t
}

export const MATS = () => {
  if (DOM && !TEX) TEX = { paint: paintTex() }
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  return {
    paint: std('White paint, sooty (S1)', 0xffffff, 0.62, 0.05, { map: TEX?.paint, side: T.DoubleSide, envMapIntensity: 0.6 }),
    white: std('White paint', 0xf1f2f2, 0.55, 0.05, { side: T.DoubleSide, envMapIntensity: 0.6 }),
    black: std('Black TPS (interstage, legs)', 0x18191b, 0.72, 0.1, { side: T.DoubleSide }),
    legFace: std('Leg outer face', 0x9a9c9e, 0.65, 0.1, { side: T.DoubleSide }),
    alInside: std('Tank wall inside (Al-Li)', 0xa5a9ad, 0.45, 0.7, { side: T.DoubleSide }),
    dome: std('Dome (Al)', 0xb7bbbf, 0.4, 0.8, { side: T.DoubleSide }),
    copv: std('COPV (carbon overwrap)', 0x2a2a2c, 0.5, 0.2),
    titanium: std('Grid fin titanium', 0x6f6c68, 0.45, 0.85, { side: T.DoubleSide }),
    piston: std('Leg pusher', 0xb9bdc0, 0.3, 0.9),
    crush: std('Crush core (Al honeycomb)', 0xc9b27a, 0.55, 0.5),
    grey: std('Grey equipment', 0x5e6368, 0.5, 0.6),
    dark: std('Dark equipment', 0x2c2f33, 0.6, 0.4),
    shield: std('Base heat shield', 0x3a3633, 0.8, 0.2),
    bell: std('Merlin nozzle (regen)', 0x4b3e36, 0.45, 0.8),
    bellIn: std('Merlin nozzle inside', 0x1b1a19, 0.9, 0.0, { side: T.BackSide, emissive: new T.Color(0xff8a4a), emissiveIntensity: 0, userData: { glow: 1 } }),
    engine: std('Merlin powerhead', 0x8b8f94, 0.4, 0.85),
    niobium: std('MVac niobium extension', 0x3b3631, 0.5, 0.75, { side: T.DoubleSide }),
    lox: std('Liquid oxygen', 0x6fa9e0, 0.25, 0.0, { transparent: true, opacity: 0.6, side: T.DoubleSide }),
    rp1: std('RP-1 kerosene', 0xd9a35a, 0.3, 0.0, { transparent: true, opacity: 0.55, side: T.DoubleSide }),
  }
}

// ------------------------------------------------------------ helpers
const lathe = (pts, seg = 72, a0 = 0, a = TAU) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg, a0, a)
const mesh = (geo, mat) => {
  const m = new T.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  return m
}
function domePts(r, y0, y1, n = 20) {
  const out = []
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2)
    out.push([r * Math.cos(a), y0 + (y1 - y0) * Math.sin(a)])
  }
  return out
}
/** open cylinder with v = 0..1 over [y0, y1] (the soot map runs base → top) */
function skin(r, y0, y1, seg = 96, a0 = 0, a = TAU, vmap = [0, 1]) {
  const g = new T.CylinderGeometry(r, r, y1 - y0, seg, Math.max(1, Math.round((y1 - y0) / 2)), true, a0, a)
  g.translate(0, (y0 + y1) / 2, 0)
  const uv = g.attributes.uv
  const p = g.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, vmap[0] + ((p.getY(i) - y0) / (y1 - y0)) * (vmap[1] - vmap[0]))
  return g
}
const Y = new T.Vector3(0, 1, 0)
function rodGeo(a, b, r, seg = 10) {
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
/** a mesh along a rod that can be re-aimed each frame */
function rodMesh(mat, r) {
  const m = mesh(new T.CylinderGeometry(r, r, 1, 12, 1).translate(0, 0.5, 0), mat)
  m.userData.aim = (a, b) => {
    const d = new T.Vector3().subVectors(b, a)
    m.position.copy(a)
    m.scale.set(1, Math.max(1e-3, d.length()), 1)
    m.quaternion.setFromUnitVectors(Y, d.normalize())
  }
  return m
}

// ------------------------------------------------------------ Merlin 1D and MVac
export function merlin(M, vac = false) {
  const L = vac ? F.s2.mvacL : F.merlin.L
  const re = vac ? F.s2.mvacExit : F.merlin.exit
  const g = new T.Group()
  const throatY = vac ? L - 1.3 : L - 1.05
  const pts = []
  for (let i = 0; i <= 18; i++) {
    const u = i / 18
    pts.push([0.13 + (re - 0.13) * Math.pow(1 - u, vac ? 2.2 : 1.5), u * throatY])
  }
  const outer = pts.map(([r, y]) => [r + 0.015, y])
  if (vac) {
    // the radiatively cooled niobium extension (dark) and the regen-cooled top (copper-brown)
    g.add(mesh(lathe(outer.filter(([, y]) => y <= throatY * 0.8 + 1e-6), 64), M.niobium))
    g.add(mesh(lathe(outer.filter(([, y]) => y >= throatY * 0.8 - 0.15), 48), M.bell))
  } else g.add(mesh(lathe(outer, 40), M.bell))
  const inner = mesh(lathe(pts, 40), M.bellIn)
  inner.castShadow = false
  g.add(inner)
  // chamber, the single-shaft turbopump to one side, the gas-generator exhaust duct down beside the bell [S] (GG cycle)
  const parts = []
  parts.push(lathe([[0.13, throatY], [0.2, throatY + 0.15], [0.2, throatY + 0.5], [0.25, throatY + 0.56], [0.12, L - 0.08], [0.05, L]], 24))
  const tp = new T.CylinderGeometry(0.15, 0.15, 0.55, 16)
  tp.rotateZ(Math.PI / 2)
  tp.translate(0.33, throatY + 0.62, 0.05)
  parts.push(tp)
  parts.push(rodGeo(new T.Vector3(0.34, throatY + 0.45, 0.05), new T.Vector3(re * 0.75 + 0.1, throatY * 0.35, 0.05), 0.055))
  parts.push(rodGeo(new T.Vector3(0.12, throatY + 0.9, -0.2), new T.Vector3(0.0, throatY + 0.55, -0.2), 0.05))
  g.add(mesh(merge(parts), M.engine))
  g.userData = { L, exit: re }
  return g
}

// ------------------------------------------------------------ grid fin (cast titanium, ~1.5 m out × 1.2 m × 0.25 m)
function gridFin(M, fins = F.s1.fins) {
  const { out, w, depth } = fins
  const parts = []
  const th = 0.028
  const box = (a, b, c, x, y, z) => new T.BoxGeometry(a, b, c).translate(x, y, z)
  // frame: the panel lies in the x-z plane (x out from the hinge, z along the hinge), depth along y
  parts.push(box(out, depth, 0.07, out / 2, 0, -w / 2), box(out, depth, 0.07, out / 2, 0, w / 2))
  parts.push(box(0.09, depth, w, 0.045, 0, 0), box(0.09, depth, w, out - 0.045, 0, 0))
  const n = 9
  for (let i = -n; i <= n; i++)
    for (const s of [1, -1]) {
      const x0 = (i * out) / n
      const ta = Math.max(-x0, -w / 2)
      const tb = Math.min(out - x0, w / 2)
      if (tb - ta < 0.05) continue
      const b = new T.BoxGeometry((tb - ta) * Math.SQRT2, depth * 0.96, th)
      b.rotateY((-s * Math.PI) / 4)
      const tm = (ta + tb) / 2
      b.translate(x0 + tm, 0, s * tm)
      parts.push(b)
    }
  // hinge lug and the actuator boss
  parts.push(new T.CylinderGeometry(0.09, 0.09, w * 0.7, 12).rotateX(Math.PI / 2).translate(-0.06, 0, 0))
  const g = new T.Group()
  g.add(mesh(merge(parts), M.titanium))
  return g
}

// ------------------------------------------------------------ landing leg: an A-frame of two booms, the foot, the pusher
function buildLeg(M) {
  const { L } = F.s1.legs
  // in the leg frame: x along the leg from the pivot (0) to the foot (L); the hinge axis is z (tangent)
  const g = new T.Group()
  const parts = []
  // two booms converging from a 1.1 m wide base to the foot, a flat outer skin between them [E] shape
  const A = new T.Vector3(0, 0, -0.55)
  const B = new T.Vector3(0, 0, 0.55)
  const Ft = new T.Vector3(L, 0, 0)
  parts.push(rodGeo(A, Ft, 0.17, 12), rodGeo(B, Ft, 0.17, 12))
  const sh = new T.Shape()
  sh.moveTo(0, -0.62)
  sh.lineTo(L * 0.94, -0.12)
  sh.lineTo(L * 0.94, 0.12)
  sh.lineTo(0, 0.62)
  sh.closePath()
  const skinGeo = new T.ShapeGeometry(sh).rotateX(Math.PI / 2).translate(0, 0.17, 0)
  g.add(mesh(merge(parts), M.black))
  g.add(mesh(skinGeo, M.legFace))
  // the foot: a round pad with the steel hold-down fitting [S]
  const foot = new T.Group()
  foot.position.copy(Ft)
  foot.add(mesh(new T.CylinderGeometry(0.42, 0.48, 0.16, 24), M.grey))
  foot.add(mesh(new T.BoxGeometry(0.3, 0.12, 0.3).translate(0.2, -0.1, 0), M.dark))
  g.add(foot)
  g.userData.foot = foot
  // the crush core inside the boom tip [S]/[E]: a honeycomb slug shown when the section is on
  const crush = mesh(new T.CylinderGeometry(0.13, 0.13, 0.9, 12).rotateZ(Math.PI / 2).translate(L - 0.7, 0, 0), M.crush)
  g.add(crush)
  g.userData.crush = crush
  return g
}

// ------------------------------------------------------------ stage 1
function buildS1(M, side = false) {
  const P = side ? { ...F.s1, fins: { ...F.s1.fins, y: F.s1.H - 1.1, out: 1.75, w: 1.4 }, pods: { ...F.s1.pods, y: F.s1.H - 2.2 }, top: F.s1.H + F.side.nose } : F.s1
  const r = F.r
  const g = new T.Group()
  g.name = 'Falcon 9 first stage'
  const anchors = {}
  const at = (name, x, y, z, parent = g) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    parent.add(o)
    anchors[name] = o
    return o
  }
  const shell = new T.Group()
  g.add(shell)
  shell.add(mesh(skin(r, P.shield - 0.05, P.H, 96, 0, TAU, [0, 0.98]), M.paint))
  if (side) {
    // a Falcon Heavy side booster: an aerodynamic nose cone in place of the interstage [S]; 4.6 m tall [M], white
    // composite [M], an ogive to a rounded tip
    const pts = [[r, P.H]]
    for (let i = 1; i <= 24; i++) {
      const u = i / 24
      // a tangent-ogive-like taper to a small round tip [M]
      pts.push([0.16 + (r - 0.16) * Math.pow(Math.max(0, 1 - u * u), 0.5) * (1 - 0.55 * u), P.H + u * (F.side.nose - 0.16)])
    }
    pts.push([0, P.H + F.side.nose])
    shell.add(mesh(lathe(pts, 64), M.white))
    shell.add(mesh(skin(r + 0.004, P.H - 0.25, P.H + 0.05, 96), M.black))
  } else {
    // the interstage: black TPS [S]
    shell.add(mesh(skin(r, P.H, P.top, 96), M.black))
    shell.add(mesh(new T.RingGeometry(1.2, r, 64).rotateX(-Math.PI / 2).translate(0, P.top - 0.02, 0), M.black))
  }
  // the raceway (cable tunnel) up the side at az 315 [E], black
  {
    const a = 315 * D2R
    const rw = mesh(new T.BoxGeometry(0.26, P.H - 3, 0.16).translate(0, (P.H + 3) / 2, 0), M.black)
    rw.position.set(Math.cos(a) * (r + 0.07), 0, Math.sin(a) * (r + 0.07))
    rw.rotation.y = -a + Math.PI / 2
    shell.add(rw)
  }
  // base heat shield (Block 5: reusable blanket over the plumbing [S]) with a hole per engine
  {
    const sh = new T.Shape()
    sh.absarc(0, 0, r, 0, TAU, false)
    const pos = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos((i * 45 + 22.5) * D2R) * F.merlin.ring, Math.sin((i * 45 + 22.5) * D2R) * F.merlin.ring])]
    for (const [x, z] of pos) {
      const h = new T.Path()
      h.absarc(x, z, 0.3, 0, TAU, true)
      sh.holes.push(h)
    }
    shell.add(mesh(new T.ShapeGeometry(sh, 24).rotateX(Math.PI / 2).translate(0, P.shield, 0), M.shield))
    // the Octaweb structure above the shield
    shell.add(mesh(new T.CylinderGeometry(r - 0.05, r - 0.05, 0.5, 64).translate(0, P.shield + 1.4, 0), M.grey))
  }
  // tanks
  const tanks = {}
  {
    tanks.rpAft = mesh(lathe(domePts(r - 0.02, P.rp.rim0, P.rp.aft)), M.dome)
    tanks.common = mesh(lathe(domePts(r - 0.02, P.rp.rim1 + 0.8, P.common - 0.6)), M.dome)
    tanks.loxFwd = mesh(lathe(domePts(r - 0.02, P.lox.rim1, P.lox.fwd)), M.dome)
    for (const k of ['rpAft', 'common', 'loxFwd']) shell.add(tanks[k])
    shell.add(mesh(skin(r - 0.025, P.rp.rim0, P.lox.rim1, 72), M.alInside))
    // the double-wall LOX transfer tube down through the RP-1 tank [S]
    shell.add(mesh(new T.CylinderGeometry(0.2, 0.2, P.common - 0.6 - (P.shield + 1.6), 20).translate(0, (P.common - 0.6 + P.shield + 1.6) / 2, 0), M.dome))
    at('downcomer', 0.22, 11, 0)
    // helium COPVs inside the LOX tank [S]/[E]: a ring of 3 bottles near the top
    const cp = []
    for (let i = 0; i < 3; i++) {
      const a = (i * 120 + 60) * D2R
      const b = new T.CapsuleGeometry(0.35, 1.3, 6, 16)
      b.translate(Math.cos(a) * 1.0, 38.2, Math.sin(a) * 1.0)
      cp.push(b)
    }
    shell.add(mesh(merge(cp), M.copv))
    at('copv', Math.cos(60 * D2R) * 1.0, 38.2, Math.sin(60 * D2R) * 1.0 + 0.3)
  }
  // engines: centre + 8 round, the outer ones clocked 22.5° off the legs [M]
  const engines = []
  {
    const e = merlin(M)
    g.add(e)
    e.userData.slot = 0
    engines.push(e)
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 22.5) * D2R
      const o = merlin(M)
      o.position.set(Math.cos(a) * F.merlin.ring, 0, Math.sin(a) * F.merlin.ring)
      o.rotation.y = -a
      o.userData.slot = i + 1
      g.add(o)
      engines.push(o)
    }
  }
  at('engC', 0, 0.4, 0.2)
  at('engOut', Math.cos(22.5 * D2R) * (F.merlin.ring + 0.5), 0.3, Math.sin(22.5 * D2R) * (F.merlin.ring + 0.5))
  at('shield', -1.4, P.shield + 0.1, 0.9)
  // grid fins: hinge on the lower edge, axis tangent; stowed folded down along the body, deployed straight out
  const fins = []
  for (const az of P.fins.az) {
    const a = az * D2R
    const piv = new T.Group()
    piv.position.set(Math.cos(a) * (r + 0.08), P.fins.y, Math.sin(a) * (r + 0.08))
    piv.rotation.y = -a
    const hinge = new T.Group() // rotation.z: −90° stowed (panel pointing down), 0 deployed
    const f = gridFin(M, P.fins)
    // the panel's depth (0.25 m) lies along y when deployed; offset so the hinge sits at the inner edge
    f.position.set(0.12, 0, 0)
    hinge.add(f)
    piv.add(hinge)
    g.add(piv)
    fins.push(hinge)
  }
  at('fin', Math.cos(45 * D2R) * (r + 1.0), P.fins.y + 0.2, Math.sin(45 * D2R) * (r + 1.0))
  // nitrogen thruster pods [E]
  for (const az of P.pods.az) {
    const a = az * D2R
    const pod = mesh(new T.BoxGeometry(0.35, 0.6, 0.5).translate(0, P.pods.y, 0), M.dark)
    pod.position.set(Math.cos(a) * (r + 0.12), 0, Math.sin(a) * (r + 0.12))
    pod.rotation.y = -a
    g.add(pod)
  }
  at('pods', r + 0.35, P.pods.y, 0)
  // legs
  const legs = []
  const pushers = []
  for (const az of P.legs.az) {
    const a = az * D2R
    const piv = new T.Group()
    piv.position.set(Math.cos(a) * P.legs.pivotR, P.legs.pivotY, Math.sin(a) * P.legs.pivotR)
    piv.rotation.y = -a
    const hinge = new T.Group() // rotation.z: +90° stowed (leg up the side), −24° deployed
    const leg = buildLeg(M)
    hinge.add(leg)
    piv.add(hinge)
    g.add(piv)
    // the pusher: from the stage wall 4.6 m up [M] to the leg at 0.42 L; outer tube on the wall, inner rod on the leg
    const tube = rodMesh(M.dark, 0.13)
    const rod = rodMesh(M.piston, 0.08)
    piv.add(tube, rod)
    legs.push({ piv, hinge, leg, tube, rod, az })
    pushers.push(tube)
  }
  at('leg', P.legs.pivotR + 3.5, P.legs.pivotY - 0.8, 0.4)
  at('foot', P.legs.pivotR + 7.2, P.legs.pivotY - 3.0, 0)
  at('pusher', P.legs.pivotR + 1.2, 3.2, 0.3)
  at('rp1', 0, 11, r * 0.6)
  at('lox', 0, 31, r * 0.6)
  at('commonDome', 0.9, P.common, 0)
  at('interstage', r + 0.1, side ? P.H + 1.5 : 44.5, 0)
  at('top', 0, P.top, 0)
  return { g, shell, engines, fins, legs, tanks, anchors }
}

// ------------------------------------------------------------ stage 2 and the fairing
function buildS2(M) {
  const P = F.s2
  const r = F.r
  const g = new T.Group()
  g.name = 'Falcon 9 second stage'
  const anchors = {}
  const at = (name, x, y, z) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    g.add(o)
    anchors[name] = o
  }
  // the frame: y = 0 at the S1 top (the separation plane); the MVac hangs 4.3 m down into the interstage
  const mvac = merlin(M, true)
  mvac.position.y = -4.3
  g.add(mvac)
  const shell = new T.Group()
  g.add(shell)
  const top = F.fairing.base - P.base // 9.7 m exposed [D]
  shell.add(mesh(skin(r, 0, top - 0.4, 64), M.white))
  shell.add(mesh(new T.CylinderGeometry(r * 0.75, r, 0.4, 48).translate(0, top - 0.2, 0), M.grey))
  shell.add(mesh(new T.CircleGeometry(r, 48).rotateX(Math.PI / 2), M.dark))
  const tanks = {}
  tanks.rpAft = mesh(lathe(domePts(r - 0.02, 1.6, 0.9)), M.dome)
  tanks.common = mesh(lathe(domePts(r - 0.02, 3.6, 3.0)), M.dome)
  tanks.loxFwd = mesh(lathe(domePts(r - 0.02, 8.6, 9.2)), M.dome)
  for (const k of ['rpAft', 'common', 'loxFwd']) shell.add(tanks[k])
  at('mvac', P.mvacExit * 0.6, -3.4, 0.6)
  at('s2', r, 5.5, 0)
  return { g, shell, mvac, tanks, anchors, top }
}
function buildFairing(M) {
  const P = F.fairing
  const g = new T.Group()
  g.name = 'Fairing'
  // the profile: a 1.6 m boat-tail from the 3.66 m stage to 5.2 m, the barrel, the ogive to a small round tip [E]
  const pts = [[F.r, 0], [P.r, 1.6], [P.r, 6.4]]
  for (let i = 1; i <= 24; i++) {
    const u = i / 24
    pts.push([P.r * Math.sqrt(Math.max(0, 1 - Math.pow(u, 1.9))) * (1 - 0.05 * u) + 0.25 * u * u, 6.4 + u * (P.H - 6.4 - 0.25)])
  }
  pts.push([0, P.H])
  const halves = []
  for (const s of [0, 1]) {
    const h = new T.Group()
    const half = mesh(lathe(pts, 64, s * Math.PI, Math.PI), M.white)
    h.add(half)
    g.add(h)
    halves.push(h)
  }
  return { g, halves }
}

/**
 * the whole stack. Poses: setLegs(k) 0 stowed → 1 locked out; setFins(k) 0 stowed → 1 out; setFairing(k) 0 closed →
 * 1 halves 20 m apart and turned out. Nothing else moves here.
 */
export function buildFalcon9(opts = {}) {
  const M = opts.mat ?? MATS()
  const root = new T.Group()
  root.name = opts.side ? 'Falcon Heavy side booster' : 'Falcon 9 Block 5'
  const s1 = buildS1(M, !!opts.side)
  const s2 = buildS2(M)
  const fair = buildFairing(M)
  root.add(s1.g)
  root.add(s2.g)
  s2.g.position.y = F.s2.base
  s2.g.add(fair.g)
  fair.g.position.y = s2.top
  const P = F.s1.legs
  const wallA = new T.Vector3()
  const legPt = new T.Vector3()
  const setLegs = (k) => {
    // the leg swings 114° from straight up the side to 24° below the horizontal [M]; the pusher follows
    const ang = (90 - (90 + P.down) * k) * D2R
    for (const l of s1.legs) {
      l.hinge.rotation.z = ang
      // in the pivot frame: x radial out, y up. Wall point 4.6 m above the pivot, 0.15 m inside it
      wallA.set(-0.15, 3.4, 0)
      const u = 0.42 * P.L
      legPt.set(Math.cos(ang) * u, Math.sin(ang) * u, 0)
      // telescoping: the tube 2.6 m from the wall, the rod the rest
      const d = legPt.clone().sub(wallA)
      const tubeEnd = wallA.clone().addScaledVector(d.clone().normalize(), Math.min(2.6, d.length() * 0.9))
      l.tube.userData.aim(wallA, tubeEnd)
      l.rod.userData.aim(tubeEnd.clone().addScaledVector(d.clone().normalize(), -0.3), legPt)
    }
  }
  const setFins = (k) => {
    for (const f of s1.fins) f.rotation.z = (-90 + 90 * k) * D2R
  }
  const setFairing = (k) => {
    fair.halves.forEach((h, i) => {
      const s = i === 0 ? 1 : -1
      // the lathe's first half spans +x, the second −x (seam in the y-z plane): they open on ±x and drift outward
      h.position.set(s * 10 * k, -1.5 * k, 0)
      h.rotation.z = -s * 0.5 * k
    })
  }
  setLegs(0)
  setFins(0)
  setFairing(0)
  const anchors = { ...s1.anchors, ...s2.anchors }
  {
    const o = new T.Object3D()
    o.position.set(0, F.fairing.H * 0.7, F.fairing.r)
    fair.g.add(o)
    anchors.fairing = o
  }
  return { root, s1: s1.g, s2: s2.g, fairing: fair.g, b: s1, u: s2, fair, legs: s1.legs, fins: s1.fins, engines: s1.engines, mvac: s2.mvac, mats: M, anchors, setLegs, setFins, setFairing, F }
}
