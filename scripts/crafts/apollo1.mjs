// Apollo 1 (AS-204): Block I command module CM-012 on its service module, the launch escape system with the boost
// protective cover, the Saturn IB, for Antrosphere and the teardown page (browser-safe: three.js only). Metres.
// Numbers: teardown/apollo1-shared/FACTS.md.
// The CM frame: origin on the axis at the aft heat shield's lowest point; +y = CM +X (toward the apex); +z = CM -Z (the
// side hatch, the crew's heads); +x = CM +Y (the crew's right, Chaffee's side). So the fire's origin (-Y, +Z) is at
// (-x, -z), low: the lower forward left-hand equipment bay.
//  - outer shell: the aft heat shield (a shallow spherical cap) and the crew-compartment heat shield, a 33 deg cone, up to
//    the rounded forward heat shield (Block I: no docking tunnel); 3.23 m tall, 3.91 m across [S]; brazed steel honeycomb
//    under Avco 5026-39G ablator [S], drawn as one skin;
//  - inner structure: the aluminium pressure vessel (the cabin), ~0.15 m inside the shell [E], its aft bulkhead under the
//    couches and its forward bulkhead under the forward compartment (parachutes) [S];
//  - the cabin: three couches side by side (left: command pilot; centre: senior pilot; right: pilot), backs to the aft
//    bulkhead, heads to the hatch [S]; the main display console across the cabin above them [S]; the lower equipment bay
//    at their feet, the left- and right-hand bays on the walls [S]; the ECU low in the forward end of the left bay [S];
//    the Raschel nets and Velcro patches [S] drawn as panels;
//  - the hatch, three pieces in line: the inner plug (6 latches, opens INTO the cabin), the outer ablative hatch
//    (22 latches) and the boost-protective-cover hatch [S]; their size is not published: 0.74 x 0.86 m like the Block II
//    hatch [E]; five windows [S];
//  - the Block I SM (3.94 m of honeycomb cylinder, 6 sectors, radiators, 4 RCS quads, the SPS bell) [S]/[E];
//  - the LES tower and motor over the BPC [E sizes from the Saturn V model]; the Saturn IB [E silhouette: S-IB 6.53 m with
//    its 9-tank cluster and 8 fins, S-IVB 6.60 m, IU, SLA 8.53 m] [S]/[D].
// buildApollo1() returns named groups, the moving pieces and anchors; nothing moves by itself.
import * as T from 'three'
import { finish, markPivot } from './finish.mjs'

const D2R = Math.PI / 180
export const A1 = {
  cm: {h: 3.23, R: 1.955, cone: 33, shield: 0.32, top: 2.42, rTop: 0.62, t: 0.16},
  sm: {y0: -4.11, y1: -0.18, R: 1.955, bell: 2.9, rExit: 1.25},
  les: {base: 3.1, tower: [3.4, 6.9], motor: [6.9, 11.4], tip: 13.2},
  couches: [-0.66, 0, 0.66], // x of left (Grissom), centre (White), right (Chaffee)
  hatch: {w: 0.74, h: 0.86, y: 1.45},
  origin: [-1.05, 0.55, -0.62], // the fire's most probable origin, lower forward LHEB (-Y, +Z) [S place, E point]
  // Saturn IB, y measured down from the CM base: SLA, IU, S-IVB, S-IB (lengths [D]/[E] from FACTS 7)
  sib: {sla: 8.53, iu: 0.91, sivb: 17.8, sib: 25.0, r4: 3.3, r1: 3.265},
}
/** outer radius of the CM at height y (for placing things on the wall) */
export const cmR = (y) => {
  const C = A1.cm
  if (y < C.shield) return Math.min(C.R, Math.sqrt(Math.max(0, y * (2 * 4.69 - y))) * 1.0)
  if (y < C.top) return C.R - (y - C.shield) * Math.tan(C.cone * D2R)
  const u = (y - C.top) / (C.h - C.top)
  return C.rTop * Math.sqrt(Math.max(0, 1 - u * u))
}

function canvasTex(w, h, draw, srgb = true, rep = [1, 1]) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(...rep)
  t.anisotropy = 8
  return t
}

export const A1_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({name, color, roughness, metalness, ...extra})
  let s = 67
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  // ablator: warm grey with the honeycomb's faint cells and blotches
  const abl = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#c9c4ba'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${90 + rnd() * 40},${85 + rnd() * 30},${70 + rnd() * 30},${0.015 + rnd() * 0.025})`
      g.beginPath()
      g.arc(rnd() * w, rnd() * h, 4 + rnd() * 26, 0, 7)
      g.fill()
    }
    g.strokeStyle = 'rgba(70,64,55,.10)'
    g.lineWidth = 1
    const c = 9
    for (let y = 0; y < h + c; y += c * 1.5)
      for (let x = 0; x < w + c; x += c * 1.732) {
        const ox = (Math.round(y / (c * 1.5)) % 2) * c * 0.866
        g.beginPath()
        for (let k = 0; k < 7; k++) g.lineTo(x + ox + c * Math.cos((k * 60 + 30) * D2R), y + c * Math.sin((k * 60 + 30) * D2R))
        g.stroke()
      }
  }, true, [4, 2])
  // a switch panel
  const panel = canvasTex(1024, 384, (g, w, h) => {
    g.fillStyle = '#4b5056'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#2f3338'
    g.lineWidth = 3
    for (let i = 0; i < 9; i++) g.strokeRect(6 + i * 113, 6, 107, h - 12)
    for (let i = 0; i < 260; i++) {
      const x = 16 + rnd() * (w - 32)
      const y = 16 + rnd() * (h - 32)
      if (rnd() < 0.18) {
        g.fillStyle = '#e8e6df'
        g.beginPath()
        g.arc(x, y, 11, 0, 7)
        g.fill()
        g.fillStyle = '#20242a'
        g.beginPath()
        g.arc(x, y, 9, 0, 7)
        g.fill()
        g.strokeStyle = '#f2f0ea'
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + 6, y - 5)
        g.stroke()
      } else {
        g.fillStyle = '#d9d6cf'
        g.fillRect(x - 2, y - 7, 4, 10)
        g.fillStyle = '#9da2a8'
        g.fillRect(x - 5, y + 3, 10, 3)
      }
    }
  })
  const net = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h)
    g.strokeStyle = 'rgba(245,243,236,.95)'
    g.lineWidth = 3
    for (let i = -h; i < w + h; i += 22) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i + h, h)
      g.stroke()
      g.beginPath()
      g.moveTo(i + h, 0)
      g.lineTo(i, h)
      g.stroke()
    }
  }, true, [3, 3])
  return {
    ablator: std('Ablator (Avco 5026-39G over steel honeycomb)', 0xffffff, 0.86, 0.0, {map: abl, side: T.DoubleSide}),
    aftShield: std('Aft heat shield ablator', 0x9a8f80, 0.9, 0.0, {side: T.DoubleSide}),
    vessel: std('Pressure vessel (aluminium honeycomb)', 0xb3b8bc, 0.45, 0.6, {side: T.DoubleSide}),
    insul: std('Fibrous insulation (TG15000)', 0xe8dcc0, 0.95, 0.0, {side: T.DoubleSide}),
    cabin: std('Cabin wall (grey)', 0x9aa0a4, 0.7, 0.15, {side: T.DoubleSide}),
    panel: std('Main display console', 0xffffff, 0.6, 0.25, {map: panel}),
    bay: std('Equipment bay panels', 0x7d848a, 0.6, 0.3),
    ecu: std('Environmental control unit', 0x6a7076, 0.5, 0.45),
    pipe: std('Stainless line', 0xb5b9bc, 0.3, 0.9),
    couch: std('Couch frame (aluminium)', 0x9ea4a9, 0.4, 0.75),
    fabric: std('Couch fabric', 0xc7bfae, 0.9, 0.0),
    suit: std('A1C pressure suit', 0xe7e6e0, 0.75, 0.05),
    visor: std('Helmet visor', 0x22262b, 0.15, 0.6),
    netting: std('Raschel nylon net', 0xffffff, 0.9, 0.0, {map: net, transparent: true, alphaTest: 0.3, side: T.DoubleSide}),
    velcro: std('Velcro patches', 0xd8d2c2, 0.95, 0.0),
    window: std('Window (fused silica)', 0x1c2a36, 0.06, 0.2, {transparent: true, opacity: 0.85}),
    hatchIn: std('Inner hatch (pressure plug)', 0xa7adb2, 0.4, 0.7),
    latch: std('Latch', 0x5d6166, 0.4, 0.8),
    smSkin: std('SM aluminium skin', 0xc9ccd0, 0.3, 0.85, {side: T.DoubleSide}),
    radiator: std('SM radiator panels', 0xe9ebec, 0.45, 0.2),
    rcs: std('RCS quad', 0xc4c7ca, 0.35, 0.8),
    dark: std('Dark grey', 0x34373b, 0.6, 0.3),
    sps: std('SPS nozzle extension', 0x3a3734, 0.55, 0.5),
    bpc: std('Boost protective cover', 0xf2f2ee, 0.6, 0.0, {side: T.DoubleSide}),
    tower: std('LES tower truss', 0xe9e9e4, 0.55, 0.1),
    les: std('LES motor', 0xeeeee9, 0.5, 0.05),
    white: std('Saturn IB white paint', 0xeeeee9, 0.56, 0.02, {side: T.DoubleSide}),
    black: std('Saturn IB black paint', 0x18191b, 0.6, 0.02, {side: T.DoubleSide}),
    engine: std('H-1 engine', 0x4a4844, 0.5, 0.7),
    sla: std('SLA panels', 0xece9e1, 0.62, 0.0, {side: T.DoubleSide}),
    newHatch: std('Block II unified hatch', 0xd6d9dc, 0.3, 0.8),
  }
}

/** opts.mat; opts.stack (Saturn IB below); returns {root, groups, parts, anchors, mat, setHatch, setUnified} */
export function buildApollo1(opts = {}) {
  const M = opts.mat ?? A1_MAT()
  const root = new T.Group()
  root.name = 'Apollo 1 (AS-204, CSM-012)'
  root.userData = {units: 'metres', origin: 'CM aft heat shield, on the axis', up: '+y (CM +X)', illustration: 'teardown/apollo1-shared/FACTS.md'}
  const G = {}
  for (const k of ['shell', 'cabin', 'crew', 'hatch', 'sm', 'les', 'sib']) {
    G[k] = new T.Group()
    G[k].name = k
    root.add(G[k])
  }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => {
    const m = new T.Mesh(geo, mat)
    m.name = name
    m.position.set(...at)
    m.castShadow = true
    m.receiveShadow = true
    g.add(m)
    return m
  }
  const lathe = (pts, seg = 96, a0 = 0, a = Math.PI * 2) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0.0005, r), y)), seg, a0, a)
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 8) => {
    const A = new T.Vector3(...a)
    const B = new T.Vector3(...b)
    const m = add(g, name, new T.CylinderGeometry(r, r, A.distanceTo(B), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, B.clone().sub(A).normalize())
    return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => {
    const o = new T.Object3D()
    o.name = `anchor:${k}`
    o.position.set(x, y, z)
    g.add(o)
    anchors[k] = o
    return o
  }
  const C = A1.cm
  const parts = {}

  // ===================================================================== the shell (outer heat shields)
  {
    const g = G.shell
    const prof = []
    for (let i = 0; i <= 12; i++) {
      const y = (i / 12) * C.shield
      prof.push([cmR(y), y])
    }
    add(g, 'Aft heat shield', lathe(prof, 96), M.aftShield)
    // the crew-compartment heat shield with a hole for the hatch (on +z): built as a lathe with a gap of 26 deg
    const cone = [[C.R, C.shield], [C.R - 0.01, C.shield + 0.04], ...[0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((u) => {
      const y = C.shield + 0.04 + u * (C.top - C.shield - 0.04)
      return [cmR(y), y]
    })]
    const gap = 34 * D2R
    // LatheGeometry phi starts at +z going toward +x: leave the hatch out of the band where the hatch sits
    const hy0 = A1.hatch.y - A1.hatch.h / 2 - 0.04
    const hy1 = A1.hatch.y + A1.hatch.h / 2 + 0.04
    const below = cone.filter(([, y]) => y <= hy0).concat([[cmR(hy0), hy0]])
    const band = [[cmR(hy0), hy0], ...cone.filter(([, y]) => y > hy0 && y < hy1), [cmR(hy1), hy1]]
    const above = [[cmR(hy1), hy1], ...cone.filter(([, y]) => y >= hy1)]
    add(g, 'Crew-compartment heat shield', lathe(below, 128), M.ablator)
    add(g, 'Crew-compartment heat shield', lathe(band, 128, gap / 2, Math.PI * 2 - gap), M.ablator)
    add(g, 'Crew-compartment heat shield', lathe(above, 128), M.ablator)
    const fwd = []
    for (let i = 0; i <= 10; i++) {
      const y = C.top + (i / 10) * (C.h - C.top)
      fwd.push([cmR(y), y])
    }
    add(g, 'Forward heat shield (apex cover)', lathe(fwd, 96), M.ablator)
    // the umbilical (Block I: near the hatch) and two scimitar antennas on strakes
    add(g, 'CM-SM umbilical', new T.BoxGeometry(0.22, 0.18, 0.12), M.dark, [0.55, 0.42, cmR(0.42) - 0.02])
    for (const sx of [1, -1]) {
      const sc = add(g, 'Scimitar antenna (Block I)', new T.TorusGeometry(0.28, 0.018, 6, 24, Math.PI), M.les, [sx * cmR(1.2) * 0.98, 1.2, -0.3])
      sc.rotation.set(0, Math.PI / 2, 0)
    }
    anchor('shell', g, cmR(1.0) * 0.7, 1.0, cmR(1.0) * 0.7)
    anchor('aftShield', g, 1.2, 0.12, 1.2)
  }

  // ===================================================================== the cabin (inner structure + contents)
  {
    const g = G.cabin
    const t = C.t
    const pv = []
    for (let i = 0; i <= 14; i++) {
      const y = 0.4 + (i / 14) * (C.top - 0.15 - 0.4)
      pv.push([Math.max(0.3, cmR(y) - t), y])
    }
    // both with the hatch opening (the same band as the heat shield's)
    const hy0 = A1.hatch.y - A1.hatch.h / 2 - 0.04
    const hy1 = A1.hatch.y + A1.hatch.h / 2 + 0.04
    const holed = (name, P, mat) => {
      const r = (y) => Math.max(0.3, cmR(y) - t) + (P === pv ? 0 : 0.06)
      const L = P.filter(([, y]) => y <= hy0).concat([[r(hy0), hy0]])
      const Bd = [[r(hy0), hy0], ...P.filter(([, y]) => y > hy0 && y < hy1), [r(hy1), hy1]]
      const U = [[r(hy1), hy1], ...P.filter(([, y]) => y >= hy1)]
      const gap = 40 * D2R
      add(g, name, lathe(L, 128), mat)
      add(g, name, lathe(Bd, 128, gap / 2, Math.PI * 2 - gap), mat)
      add(g, name, lathe(U, 128), mat)
    }
    holed('Pressure vessel wall (aluminium)', pv, M.vessel)
    holed('Insulation between shell and vessel', pv.map(([r, y]) => [r + 0.06, y]), M.insul)
    add(g, 'Aft bulkhead', new T.CircleGeometry(cmR(0.4) - t, 64).rotateX(-Math.PI / 2), M.vessel, [0, 0.4, 0])
    add(g, 'Forward bulkhead', new T.CircleGeometry(cmR(C.top - 0.15) - t, 48).rotateX(Math.PI / 2), M.vessel, [0, C.top - 0.15, 0])
    add(g, 'Forward compartment (parachutes)', new T.CylinderGeometry(0.42, 0.5, 0.55, 24), M.insul, [0, C.top + 0.125, 0])
    // the main display console: across the cabin above the crew's knees, tilted to face them
    // in front of the crew's faces, its face turned down toward their heads
    const mdc = add(g, 'Main display console', new T.BoxGeometry(1.8, 0.55, 0.08), M.panel, [0, 1.58, 0.0])
    mdc.rotation.x = 0.93
    anchor('mdc', g, 0.45, 1.5, 0.12)
    // lower equipment bay at the crew's feet (-z), the side bays on the walls
    add(g, 'Lower equipment bay (guidance, computer)', new T.BoxGeometry(1.1, 0.8, 0.3), M.bay, [0, 0.95, -0.98])
    add(g, 'LEB panel', new T.BoxGeometry(0.9, 0.4, 0.02), M.panel, [0, 1.05, -0.82])
    anchor('leb', g, 0.35, 1.1, -0.85)
    for (const sx of [-1, 1]) {
      const b = add(g, sx < 0 ? 'Left-hand equipment bay' : 'Right-hand equipment bay', new T.BoxGeometry(0.24, 0.72, 0.9), M.bay, [sx * 1.08, 0.88, 0.05])
      b.rotation.z = sx * 0.55
    }
    anchor('rheb', g, 1.0, 1.0, 0.2)
    // the ECU: low at the forward end of the left bay, with its lines and the access door of the LiOH compartment
    const ecu = new T.Group()
    ecu.name = 'Environmental control unit (ECU)'
    ecu.position.set(-0.92, 0.6, -0.62)
    g.add(ecu)
    add(ecu, 'ECU', new T.BoxGeometry(0.34, 0.3, 0.42), M.ecu)
    add(ecu, 'LiOH compartment door (aluminium)', new T.BoxGeometry(0.02, 0.22, 0.3), M.pipe, [0.22, -0.02, 0.05])
    add(ecu, 'Oxygen panel', new T.BoxGeometry(0.06, 0.3, 0.3), M.panel, [0.18, 0.12, 0.38])
    tube(ecu, 'Waste-management line (stainless)', [0.25, -0.17, -0.25], [0.25, -0.17, 0.4], 0.012, M.pipe)
    tube(ecu, 'Wire bundle (Teflon, no chafe guard)', [0.24, -0.15, -0.25], [0.24, -0.14, 0.45], 0.016, M.dark)
    tube(ecu, 'Oxygen line', [0.05, 0.16, -0.25], [0.05, 0.16, 0.42], 0.01, M.pipe)
    tube(ecu, 'Water-glycol line', [-0.05, 0.162, -0.25], [-0.05, 0.162, 0.42], 0.012, M.pipe)
    anchor('ecu', g, -0.92, 0.72, -0.55)
    anchor('origin', g, ...A1.origin)
    // the cabin pressure relief valve on a shelf above the left bay
    add(g, 'Cabin pressure relief valve', new T.CylinderGeometry(0.05, 0.05, 0.1, 12), M.pipe, [-0.95, 1.3, 0.15])
    anchor('relief', g, -0.95, 1.3, 0.15)
    // nets and Velcro: the combustibles over the walls
    const netG = new T.Group()
    netG.name = 'Raschel nets'
    g.add(netG)
    for (const [x, y, z, ry] of [[-0.85, 1.35, -0.45, 0.6], [0.85, 1.35, -0.45, -0.6], [-0.62, 1.85, 0.1, 0.9], [0.62, 1.85, 0.1, -0.9], [0, 1.55, -0.62, 0]]) {
      // hung on the wall: pushed out along its own direction until it meets the pressure vessel
      const dir = Math.hypot(x, z) > 1e-3 ? [x / Math.hypot(x, z), z / Math.hypot(x, z)] : [0, -1]
      const rr = cmR(y) - t - 0.02
      const n = add(netG, 'Raschel nylon debris net', new T.PlaneGeometry(0.8, 0.5), M.netting, [dir[0] * rr, y, dir[1] * rr])
      n.lookAt(0, y, 0)
      void ry
      n.castShadow = false
    }
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + 0.3
      const y = 1.0 + (i % 3) * 0.32
      const r = cmR(y) - t - 0.01
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.3 && y >= 1.0) continue
      const v = add(g, 'Velcro patch', new T.PlaneGeometry(0.12, 0.08), M.velcro, [Math.sin(a) * r, y, Math.cos(a) * r])
      v.lookAt(0, y, 0)
    }
    anchor('velcro', g, 0.9, 1.75, 0.35)
    // windows: two forward (rendezvous) and two side windows, plus the hatch window (with the hatch)
    for (const sx of [1, -1]) {
      const y = 1.9
      const a = sx * 62 * D2R
      const r = cmR(y) + 0.005
      const w = add(G.shell, 'Side window', new T.CircleGeometry(0.12, 4), M.window, [Math.sin(a) * r, y, Math.cos(a) * r])
      w.lookAt(Math.sin(a) * 3, y + Math.tan(C.cone * D2R) * 3 * 0.6, Math.cos(a) * 3)
      const y2 = 2.25
      const a2 = sx * 18 * D2R
      const r2 = cmR(y2) + 0.005
      const f = add(G.shell, 'Forward (rendezvous) window', new T.CircleGeometry(0.1, 3), M.window, [Math.sin(a2) * r2, y2, Math.cos(a2) * r2])
      f.lookAt(Math.sin(a2) * 3, y2 + 2, Math.cos(a2) * 3)
    }
  }

  // ===================================================================== the couches and the crew
  {
    const g = G.crew
    parts.couches = []
    parts.figures = []
    A1.couches.forEach((x, i) => {
      const c = new T.Group()
      c.name = ['Left couch (Command Pilot)', 'Centre couch (Senior Pilot)', 'Right couch (Pilot)'][i]
      c.position.set(x, 0.62, 0.1)
      G.cabin.add(c)
      // back along +z (head to the hatch), seat, legs up toward -z
      // a capsule (or a slab) between two points in the couch's frame
      const limb = (p, name, a, b, r, mat) => {
        const A = new T.Vector3(...a)
        const B = new T.Vector3(...b)
        const m = add(p, name, new T.CapsuleGeometry(r, Math.max(0.01, A.distanceTo(B)), 4, 12), mat)
        m.position.copy(A).add(B).multiplyScalar(0.5)
        m.quaternion.setFromUnitVectors(Y, B.clone().sub(A).normalize())
        return m
      }
      const pan = (name, a, b, w = 0.56) => {
        const A = new T.Vector3(...a)
        const B = new T.Vector3(...b)
        const m = add(c, name, new T.BoxGeometry(w, 0.05, A.distanceTo(B)), M.fabric)
        m.position.copy(A).add(B).multiplyScalar(0.5)
        m.lookAt(m.position.clone().add(B.clone().sub(A)))
        return m
      }
      // back along +z (head to the hatch), the seat pan up under the thighs, the leg pan under the shins
      pan('Couch back', [0, 0.02, -0.02], [0, 0.02, 0.98])
      pan('Couch seat pan', [0, 0.04, -0.02], [0, 0.44, -0.36])
      pan('Couch leg pan', [0, 0.44, -0.38], [0, 0.4, -0.86], 0.42)
      add(c, 'Couch headrest', new T.BoxGeometry(0.3, 0.1, 0.18), M.fabric, [0, 0.08, 0.9])
      for (const sx of [-0.3, 0.3]) {
        tube(c, 'Couch frame', [sx, -0.02, 0.95], [sx, -0.02, -0.02], 0.02, M.couch)
        tube(c, 'Couch frame', [sx, 0.0, -0.02], [sx * 0.85, 0.42, -0.38], 0.018, M.couch)
        tube(c, 'Couch strut (attenuator)', [sx, -0.02, 0.4], [sx * 1.25, -0.22, 0.4], 0.025, M.couch)
      }
      parts.couches.push(c)
      // the figure: suited, lying in the couch (no faces: the visor is dark)
      const f = new T.Group()
      f.name = ['Command Pilot (Grissom)', 'Senior Pilot (White)', 'Pilot (Chaffee)'][i]
      c.add(f)
      limb(f, 'Torso', [0, 0.19, 0.08], [0, 0.19, 0.6], 0.15, M.suit)
      add(f, 'Helmet', new T.SphereGeometry(0.14, 20, 14), M.suit, [0, 0.2, 0.86])
      const v = add(f, 'Visor', new T.SphereGeometry(0.128, 20, 14, -0.9, 1.8, 0.6, 1.2), M.visor, [0, 0.21, 0.87])
      v.rotation.x = -Math.PI / 2
      for (const sx of [-0.09, 0.09]) {
        limb(f, 'Thigh', [sx, 0.16, 0.0], [sx, 0.56, -0.33], 0.075, M.suit)
        limb(f, 'Shin', [sx, 0.56, -0.33], [sx, 0.5, -0.78], 0.062, M.suit)
        add(f, 'Boot', new T.BoxGeometry(0.1, 0.14, 0.09), M.suit, [sx, 0.55, -0.84])
      }
      for (const sx of [-0.22, 0.22]) {
        limb(f, 'Upper arm', [sx, 0.2, 0.56], [sx * 1.1, 0.24, 0.3], 0.055, M.suit)
        limb(f, 'Forearm', [sx * 1.1, 0.24, 0.3], [sx * 0.8, 0.34, 0.08], 0.05, M.suit)
      }
      parts.figures.push(f)
    })
    anchor('couches', G.cabin, 0.66, 0.9, 0.3)
    anchor('crewL', G.cabin, -0.66, 0.85, 0.95)
    anchor('crewC', G.cabin, 0, 0.85, 0.95)
    anchor('crewR', G.cabin, 0.66, 0.85, 0.95)
  }

  // ===================================================================== the hatch: three layers on +z
  {
    const g = G.hatch
    const H = A1.hatch
    const y = H.y
    const r = cmR(y)
    // the normal of the cone wall at the hatch (outward, tilted up by the cone angle)
    const n = new T.Vector3(0, Math.sin(C.cone * D2R), Math.cos(C.cone * D2R))
    const frame = (name, dist) => {
      const p = new T.Group()
      p.name = name
      p.position.set(0, y, 0).addScaledVector(new T.Vector3(0, 0, 1), r).addScaledVector(n, dist)
      p.lookAt(p.position.clone().add(n))
      g.add(p)
      return p
    }
    const slab = (p, name, w, h, d, mat) => add(p, name, new T.BoxGeometry(w, h, d), mat)
    // inner pressure plug (on the vessel, inside the shell), 6 latches, a round window
    const inner = frame('Inner hatch (pressure plug, opens inward)', -C.t - 0.02)
    slab(inner, 'Inner hatch', H.w * 0.92, H.h * 0.92, 0.06, M.hatchIn)
    add(inner, 'Inner hatch window', new T.CircleGeometry(0.1, 24), M.window, [0, 0.1, 0.035])
    for (const [lx, ly] of [[-0.36, 0.25], [-0.36, -0.25], [0.36, 0.25], [0.36, -0.25], [0, 0.42], [0, -0.42]]) add(inner, 'Inner hatch latch', new T.BoxGeometry(0.06, 0.04, 0.05), M.latch, [lx, ly, -0.03])
    add(inner, 'Ratchet drive', new T.BoxGeometry(0.08, 0.08, 0.12), M.latch, [0.2, -0.05, -0.08])
    // the outer ablative hatch, in the heat shield, square window, 22 latches
    const outer = frame('Outer hatch (ablative, 22 latches)', 0.0)
    slab(outer, 'Outer hatch', H.w, H.h, 0.1, M.ablator)
    add(outer, 'Outer hatch window', new T.PlaneGeometry(0.18, 0.18), M.window, [0, 0.1, 0.052])
    for (let i = 0; i < 22; i++) {
      const u = i / 22
      const per = 2 * (H.w + H.h)
      let d = u * per
      let lx
      let ly
      if (d < H.w) [lx, ly] = [-H.w / 2 + d, H.h / 2]
      else if ((d -= H.w) < H.h) [lx, ly] = [H.w / 2, H.h / 2 - d]
      else if ((d -= H.h) < H.w) [lx, ly] = [H.w / 2 - d, -H.h / 2]
      else [lx, ly] = [-H.w / 2, -H.h / 2 + (d - H.w)]
      add(outer, 'Outer hatch latch', new T.BoxGeometry(0.03, 0.03, 0.03), M.latch, [lx * 0.94, ly * 0.94, -0.06])
    }
    // the BPC hatch (only with the BPC on), round window
    const bpc = frame('BPC hatch', 0.12)
    slab(bpc, 'BPC hatch', H.w * 1.05, H.h * 1.05, 0.05, M.bpc)
    add(bpc, 'BPC hatch window', new T.CircleGeometry(0.08, 24), M.window, [0, 0.1, 0.03])
    // the Block II unified hatch (after the fire): one piece, hinged on its side, opens OUTWARD
    const uni = frame('Unified hatch (Block II, opens outward in 7 s)', 0.0)
    const uniHinge = new T.Group()
    uniHinge.position.set(-H.w / 2, 0, 0)
    uni.add(uniHinge)
    markPivot(uniHinge, 'unified_hatch')
    add(uniHinge, 'Unified hatch', new T.BoxGeometry(H.w, H.h, 0.12), M.newHatch, [H.w / 2, 0, 0])
    add(uniHinge, 'Unified hatch window', new T.PlaneGeometry(0.2, 0.2), M.window, [H.w / 2, 0.1, 0.062])
    add(uniHinge, 'Counterbalance cylinder', new T.CylinderGeometry(0.03, 0.03, 0.5, 10), M.pipe, [0.08, 0, -0.08])
    anchor('uni', uniHinge, H.w * 0.8, 0.3, 0.07)
    uni.visible = false
    parts.hatch = {inner, outer, bpc, uni, uniHinge, n, base: {inner: inner.position.clone(), outer: outer.position.clone(), bpc: bpc.position.clone()}}
    anchor('hatchIn', inner, 0.3, 0.3, -0.05)
    anchor('hatchOut', outer, -0.3, 0.3, 0.06)
    anchor('hatchBpc', bpc, 0.3, -0.3, 0.04)
    anchor('hatch', g, 0, y, r + 0.1)
  }

  // ===================================================================== the service module (Block I)
  {
    const g = G.sm
    const S = A1.sm
    add(g, 'SM skin (aluminium honeycomb)', new T.CylinderGeometry(S.R, S.R, S.y1 - S.y0, 96, 1, true), M.smSkin, [0, (S.y0 + S.y1) / 2, 0])
    add(g, 'SM aft bulkhead', new T.CircleGeometry(S.R, 64).rotateX(Math.PI / 2), M.smSkin, [0, S.y0 + 0.02, 0])
    add(g, 'CM-SM fairing', lathe([[S.R, S.y1], [S.R - 0.02, 0.05]], 64), M.smSkin)
    for (const a0 of [10, 190]) add(g, 'EPS radiator', new T.CylinderGeometry(S.R + 0.01, S.R + 0.01, 1.4, 24, 1, true, (90 - a0 - 50) * D2R, 50 * D2R), M.radiator, [0, S.y1 - 1.0, 0])
    for (const a0 of [80, 260]) add(g, 'ECS radiator', new T.CylinderGeometry(S.R + 0.01, S.R + 0.01, 1.0, 24, 1, true, (90 - a0 - 60) * D2R, 60 * D2R), M.radiator, [0, S.y0 + 0.8, 0])
    for (const az of [45, 135, 225, 315]) {
      const x = Math.cos(az * D2R) * (S.R + 0.18)
      const z = Math.sin(az * D2R) * (S.R + 0.18)
      const q = new T.Group()
      q.name = 'SM RCS quad'
      q.position.set(x, S.y1 - 1.1, z)
      q.rotation.y = -az * D2R
      g.add(q)
      add(q, 'RCS housing', new T.BoxGeometry(0.3, 0.55, 0.55), M.rcs)
      for (const [dy, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const e = add(q, 'RCS engine', new T.CylinderGeometry(0.03, 0.07, 0.2, 10), M.dark, [0.05, dy * 0.37, dz * 0.37])
        e.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(0, dy, dz))
      }
    }
    const prof = []
    for (let i = 0; i <= 16; i++) {
      const u = i / 16
      prof.push([0.18 + (S.rExit - 0.18) * (1 - (1 - u) ** 1.7), S.y0 - 0.1 - S.bell * u])
    }
    add(g, 'SPS engine bell (AJ10-137)', lathe([[0.3, S.y0 + 0.25], [0.24, S.y0], ...prof].reverse(), 48), M.sps)
    anchor('sm', g, S.R * 0.72, -1.6, S.R * 0.72)
    anchor('sps', g, 0.9, S.y0 - 1.5, 0.4)
  }

  // ===================================================================== LES + BPC
  {
    const g = G.les
    const L = A1.les
    const bpcProf = [[C.R + 0.05, 0.25], [C.R + 0.02, C.shield + 0.05], ...[0.2, 0.4, 0.6, 0.8, 1].map((u) => {
      const y = C.shield + u * (C.top - C.shield)
      return [cmR(y) + 0.09, y]
    }), [0.52, C.h - 0.05], [0.4, L.base]]
    add(g, 'Boost protective cover (BPC)', lathe(bpcProf, 96), M.bpc)
    const [t0, t1] = L.tower
    const w0 = 0.95
    const w1 = 0.42
    const cr = (y) => {
      const w = w0 + ((w1 - w0) * (y - t0)) / (t1 - t0)
      return [[w, w], [-w, w], [-w, -w], [w, -w]]
    }
    const lo = cr(t0)
    const up = cr(t1)
    for (let i = 0; i < 4; i++) tube(g, 'LES tower longeron', [lo[i][0] * 1.3, L.base, lo[i][1] * 1.3], [up[i][0], t1, up[i][1]], 0.05, M.tower)
    for (const [ya, yb] of [[L.base, 4.6], [4.6, 5.8], [5.8, t1]]) {
      const ca = cr(ya)
      const cb = cr(yb)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        tube(g, 'LES tower brace', [ca[i][0], ya, ca[i][1]], [cb[j][0], yb, cb[j][1]], 0.03, M.tower)
        tube(g, 'LES tower ring', [cb[i][0], yb, cb[i][1]], [cb[j][0], yb, cb[j][1]], 0.03, M.tower)
      }
    }
    const [m0, m1] = L.motor
    add(g, 'LES motor skirt', lathe([[0.62, m0], [0.6, m0 + 0.35], [0.36, m0 + 0.75]], 48), M.les)
    add(g, 'LES motor case', new T.CylinderGeometry(0.33, 0.33, m1 - m0 - 0.7, 48), M.les, [0, (m0 + 0.7 + m1) / 2, 0])
    add(g, 'Canard section and nose', lathe([[0.33, m1], [0.3, m1 + 0.6], [0.12, L.tip - 0.2], [0.001, L.tip]], 48), M.les)
    anchor('les', g, 0.6, 9.0, 0.5)
    anchor('bpc', g, 1.1, 1.5, 1.2)
  }

  // ===================================================================== Saturn IB below (only with opts.stack)
  if (opts.stack !== false) {
    const g = G.sib
    const B = A1.sib
    const S = A1.sm
    let y = S.y0
    const slaTop = y
    y -= B.sla
    add(g, 'Spacecraft-LM adapter (SLA)', lathe([[B.r4, y], [S.R, slaTop]], 96), M.sla)
    add(g, 'Instrument unit', new T.CylinderGeometry(B.r4, B.r4, B.iu, 96, 1, true), M.white, [0, y - B.iu / 2, 0])
    y -= B.iu
    const sivbTop = y
    y -= B.sivb
    add(g, 'S-IVB', new T.CylinderGeometry(B.r4, B.r4, B.sivb, 96, 1, true), M.white, [0, (y + sivbTop) / 2, 0])
    // the roll pattern: black quarters on the aft skirt
    for (let i = 0; i < 4; i += 2) add(g, 'S-IVB roll pattern', new T.CylinderGeometry(B.r4 + 0.01, B.r4 + 0.01, 3.2, 24, 1, true, i * (Math.PI / 2), Math.PI / 2), M.black, [0, y + 1.6, 0])
    add(g, 'Interstage', lathe([[B.r1, y - 1.8], [B.r4, y]], 96), M.white)
    y -= 1.8
    const sibTop = y
    y -= B.sib - 1.8
    const ySib = y
    // the S-IB's nine tanks: a 105 in centre tank, eight 70 in round it, alternately LOX (white) and RP-1 (black)
    add(g, 'S-IB centre LOX tank (105 in)', new T.CylinderGeometry(1.33, 1.33, sibTop - ySib - 2.2, 48), M.white, [0, (sibTop + ySib) / 2 + 0.15, 0])
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 22.5) * D2R
      add(g, i % 2 ? 'S-IB RP-1 tank (70 in)' : 'S-IB LOX tank (70 in)', new T.CylinderGeometry(0.89, 0.89, sibTop - ySib - 2.6, 32), i % 2 ? M.black : M.white, [Math.cos(a) * 2.35, (sibTop + ySib) / 2 + 0.2, Math.sin(a) * 2.35])
    }
    add(g, 'S-IB spider beam', new T.CylinderGeometry(B.r1, B.r1, 1.0, 64, 1, true), M.white, [0, sibTop - 0.5, 0])
    // the spider beam's deck: the nine tanks hang from it
    add(g, 'S-IB spider beam deck', new T.CylinderGeometry(B.r1 - 0.005, B.r1 - 0.005, 0.2, 64), M.dark, [0, sibTop - 0.85, 0])
    add(g, 'S-IB tail', new T.CylinderGeometry(B.r1 - 0.2, B.r1, 1.6, 64, 1, true), M.white, [0, ySib + 0.8, 0])
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 22.5) * D2R
      const f = add(g, 'S-IB fin', new T.BoxGeometry(0.08, 2.6, 1.6), M.white, [Math.cos(a) * (B.r1 + 0.7), ySib + 1.3, Math.sin(a) * (B.r1 + 0.7)])
      f.rotation.y = Math.PI / 2 - a // the fin's long side runs radially, its root in the tail skirt
    }
    // the thrust structure the eight H-1s hang from
    add(g, 'S-IB thrust structure', new T.CylinderGeometry(B.r1 - 0.05, B.r1 - 0.05, 0.12, 64), M.dark, [0, ySib + 0.26, 0])
    for (let i = 0; i < 8; i++) {
      const a = (i * 45) * D2R
      const rr = i % 2 ? 1.6 : 0.75
      add(g, 'H-1 engine', lathe([[0.18, ySib + 0.2], [0.25, ySib - 0.3], [0.52, ySib - 1.6]].reverse(), 32), M.engine, [Math.cos(a) * rr, 0, Math.sin(a) * rr])
    }
    anchor('sib', g, B.r1 * 0.72, ySib + 12, B.r1 * 0.72)
    root.userData.stackBase = ySib - 1.6
  }

  const setHatch = (inner = 0, outer = 0, bpc = 0) => {
    // 0 = closed; inner: unlatched, pushed off its dogs and dropped into the cabin; outer and BPC: lifted off and out
    const H = parts.hatch
    H.inner.position.copy(H.base.inner).addScaledVector(H.n, -0.35 * inner).add(new T.Vector3(0, -0.35 * Math.max(0, inner - 0.5) * 2, 0))
    H.inner.rotation.x = 0
    H.outer.position.copy(H.base.outer).addScaledVector(H.n, 0.9 * outer).add(new T.Vector3(0.6 * outer, 0, 0))
    H.bpc.position.copy(H.base.bpc).addScaledVector(H.n, 1.4 * bpc).add(new T.Vector3(-0.8 * bpc, 0, 0))
  }
  const setUnified = (on, open = 0) => {
    const H = parts.hatch
    H.uni.visible = !!on
    H.inner.visible = !on
    H.outer.visible = !on
    H.uniHinge.rotation.y = -open * 100 * D2R
  }
  finish(root, opts.finish)
  return {root, groups: G, parts, anchors, mat: M, setHatch, setUnified}
}
