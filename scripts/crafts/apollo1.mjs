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
import { finish, markPivot, markCutaway, metresTex, paintPanelTex } from './finish.mjs'
import { finGeo, paintedSkin, pressStringers } from './saturn-v.mjs'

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
  // the aft heat shield: a shallow spherical cap meeting the cone at its widest (no step at the rim)
  if (y < C.shield) { const Rs = (C.R * C.R / C.shield + C.shield) / 2; return Math.min(C.R, Math.sqrt(Math.max(0, y * (2 * Rs - y)))) }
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

let TEX = null
export const A1_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({name, color, roughness, metalness, ...extra})
  let s = 67
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  // the CM's outer surface, Block I as on the pad and in the altitude chamber: the Avco ablator bonded on in segments
  // over the steel honeycomb, sealed and given a white moisture-barrier coat (no Mylar tape on CM-012). Fine: segment
  // joints only, the coat's soft orange-peel and mottling; 2 m tile at 2048 px (1 mm per pixel)
  // the textures are made once per page (every build shares them)
  const {abl, aft, smT, radT, tankW, skirtW, suitT} = (TEX ??= (() => {
    const P = (o) => paintPanelTex({ size: 2048, ...o })
    const abl = P({ base: '#dcd9cf', panelW: 0.66, panelH: 0.5, seam: 0.18, rivets: false, grime: 0.3, tone: 0.02, stagger: true, seed: 21, tileM: 2 })
    const aft = P({ size: 1024, base: '#8f8271', panelW: 0.5, panelH: 0.5, seam: 0.25, rivets: false, grime: 0.5, tone: 0.04, stagger: false, seed: 22, tileM: 2 })
    const smT = P({ size: 1024, base: '#cdd0d3', panelW: 1.03, panelH: 1.3, seam: 0.55, rivets: true, rivetPitch: 0.04, grime: 0.3, streaks: 0.25, tone: 0.03, seed: 24, tileM: 2.06 })
    const radT = P({ base: '#eceeee', panelW: 0.21, panelH: 1.4, seam: 0.5, rivets: false, grime: 0.15, tone: 0.015, stagger: false, seed: 25, tileM: 1.4, size: 1024 })
    // Saturn IB: tank walls welded (faint gores), skirts, interstage and the S-IB tail riveted on stringers
    const tankW = P({ size: 1024, base: '#eeeee9', panelW: 2.6, panelH: 2.4, seam: 0.22, rivets: false, grime: 0.28, tone: 0.018, seed: 26, tileM: 5.2 })
    const skirtW = P({ size: 1024, base: '#ecece6', panelW: 1.15, panelH: 1.4, seam: 0.45, rivets: true, rivetPitch: 0.045, grime: 0.4, streaks: 0.35, tone: 0.025, seed: 28, tileM: 2.8 })
    // suit fabric: a fine weave (finish's cloth grain fitted into a 10 cm tile: ~2 mm threads) with a faint soil
    const suitT = typeof document === 'undefined' ? null : (() => {
      const N = 256, c = document.createElement('canvas'); c.width = c.height = N
      const g = c.getContext('2d'); g.fillStyle = '#ecebe5'; g.fillRect(0, 0, N, N)
      let q = 5; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647)
      for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(${150 + r() * 40},${145 + r() * 40},${130 + r() * 40},${0.03 * r()})`; const x = r() * N, y = r() * N, w = 2 + r() * 20; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) g.fillRect(x + dx, y + dy, w, w * (0.3 + r())) }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
      return metresTex(t, 0.1)
    })()
    return {abl, aft, smT, radT, tankW, skirtW, suitT}
  })())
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
    ablator: std('Ablator (Avco 5026-39G over steel honeycomb)', abl ? 0xffffff : 0xdcd9cf, 0.8, 0.0, {map: abl, side: T.DoubleSide}),
    aftShield: std('Aft heat shield ablator', aft ? 0xffffff : 0x8f8271, 0.9, 0.0, {map: aft, side: T.DoubleSide}),
    vessel: std('Pressure vessel (aluminium honeycomb)', 0xb3b8bc, 0.45, 0.6, {side: T.DoubleSide}),
    insul: std('Fibrous insulation (TG15000)', 0xe8dcc0, 0.95, 0.0, {side: T.DoubleSide, userData: {kind: 'cloth'}}), // section-only: the plain cloth grain
    cabin: std('Cabin wall (grey)', 0x9aa0a4, 0.7, 0.15, {side: T.DoubleSide}),
    panel: std('Main display console', 0xffffff, 0.6, 0.25, {map: panel}),
    bay: std('Equipment bay panels', 0x7d848a, 0.6, 0.3),
    ecu: std('Environmental control unit', 0x6a7076, 0.5, 0.45),
    pipe: std('Stainless line', 0xb5b9bc, 0.3, 0.9),
    couch: std('Couch frame (aluminium)', 0x9ea4a9, 0.4, 0.75),
    fabric: std('Couch fabric', 0xc7bfae, 0.9, 0.0),
    suit: std('A1C pressure suit outer layer (cloth)', suitT ? 0xffffff : 0xe9e8e2, 0.85, 0.0, {map: suitT}),
    suitDark: std('Suit restraint webbing (cloth)', 0x6d6a62, 0.9, 0.0),
    glove: std('Pressure glove (rubberised cloth)', 0xd9d7d0, 0.7, 0.0, {map: suitT}),
    sole: std('Boot sole (rubber)', 0x2b2b2a, 0.85, 0.0, {userData: {kind: 'paint'}}),
    ringMetal: std('Suit disconnect rings (anodised aluminium)', 0x9aa3ad, 0.32, 0.85),
    blue: std('Suit oxygen inlet connector (blue anodised)', 0x2d58a8, 0.35, 0.7),
    red: std('Suit oxygen outlet connector (red anodised)', 0xb03228, 0.35, 0.7),
    hose: std('Suit oxygen hose (corrugated, grey)', 0x8e9296, 0.55, 0.15, {userData: {kind: 'paint'}}),
    helmet: std('Helmet shell (white fibreglass, painted)', 0xeeeeea, 0.35, 0.0),
    visor: std('Helmet visor (tinted polycarbonate)', 0x1b2026, 0.06, 0.5, {userData: {kind: null}}),
    netting: std('Raschel nylon net', 0xffffff, 0.9, 0.0, {map: net, transparent: true, depthWrite: false, side: T.DoubleSide}),
    velcro: std('Velcro patches', 0xd8d2c2, 0.95, 0.0),
    window: std('Window (fused silica)', 0x1c2a36, 0.06, 0.2, {transparent: true, opacity: 0.85}),
    hatchIn: std('Inner hatch (pressure plug)', 0xa7adb2, 0.4, 0.7),
    latch: std('Latch', 0x5d6166, 0.4, 0.8),
    smSkin: std('SM aluminium skin', smT ? 0xffffff : 0xc9ccd0, 0.34, 0.8, {map: smT, side: T.DoubleSide}),
    radiator: std('SM radiator panels', radT ? 0xffffff : 0xe9ebec, 0.45, 0.2, {map: radT}),
    rcs: std('RCS quad', 0xc4c7ca, 0.35, 0.8),
    dark: std('Dark grey', 0x34373b, 0.6, 0.3),
    sps: std('SPS nozzle extension', 0x3a3734, 0.55, 0.5),
    bpc: std('Boost protective cover', abl ? 0xfcfcf8 : 0xf2f2ee, 0.6, 0.0, {map: abl, side: T.DoubleSide}), // shares the CM coat's map
    tower: std('LES tower truss', 0xe9e9e4, 0.55, 0.1),
    les: std('LES motor', 0xeeeee9, 0.5, 0.05),
    white: std('Saturn IB white paint', tankW ? 0xffffff : 0xeeeee9, 0.56, 0.02, {map: tankW, side: T.DoubleSide}),
    black: std('Saturn IB black paint', tankW ? 0x1e1f21 : 0x18191b, 0.6, 0.02, {map: tankW, side: T.DoubleSide}), // the white map tinted
    whiteSkirt: std('Saturn IB white paint (riveted skirts)', skirtW ? 0xffffff : 0xeeeee9, 0.58, 0.02, {map: skirtW, side: T.DoubleSide}),
    blackSkirt: std('Saturn IB black paint (riveted skirts)', skirtW ? 0x1e1f21 : 0x18191b, 0.62, 0.02, {map: skirtW, side: T.DoubleSide}),
    engine: std('H-1 engine', 0x4a4844, 0.5, 0.7),
    sla: std('SLA panels', skirtW ? 0xfbf9f2 : 0xece9e1, 0.62, 0.0, {map: skirtW, side: T.DoubleSide}),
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
    // the CM's twelve RCS engines (Block I): pitch pair high on the -z side, yaw pairs on the sides, roll pairs low;
    // drawn as dark nozzle throats in shallow recesses flush with the ablator [S Block I layout, E positions]
    for (const [az, y] of [[160, 2.05], [200, 2.05], [90, 1.15], [270, 1.15], [70, 0.62], [110, 0.62], [250, 0.62], [290, 0.62], [150, 0.62], [210, 0.62], [180, 2.2], [0, 2.2]]) {
      const a = az * D2R, r = cmR(y)
      const pt = new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)
      const nrm = new T.Vector3(Math.sin(a) * Math.cos(C.cone * D2R), Math.sin(C.cone * D2R), Math.cos(a) * Math.cos(C.cone * D2R))
      const port = add(g, 'CM RCS engine port', new T.CylinderGeometry(0.055, 0.04, 0.03, 20), M.dark)
      port.position.copy(pt).addScaledVector(nrm, -0.008)
      port.quaternion.setFromUnitVectors(Y, nrm)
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
    const nIns = g.children.length
    holed('Insulation between shell and vessel', pv.map(([r, y]) => [r + 0.06, y]), M.insul)
    for (const m of g.children.slice(nIns)) markCutaway(m) // only ever seen in the section
    add(g, 'Aft bulkhead', new T.CircleGeometry(cmR(0.4) - t, 64).rotateX(-Math.PI / 2), M.vessel, [0, 0.4, 0])
    add(g, 'Forward bulkhead', new T.CircleGeometry(cmR(C.top - 0.15) - t, 48).rotateX(Math.PI / 2), M.vessel, [0, C.top - 0.15, 0])
    markCutaway(add(g, 'Forward compartment (parachutes)', new T.CylinderGeometry(0.42, 0.5, 0.55, 24), M.insul, [0, C.top + 0.135, 0])) // 1 cm above the bulkhead: its cap z-fought with it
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
    const V = (...a) => new T.Vector3(...a)
    /** a capsule limb between two points (the figure's couch frame) */
    const limb = (p, name, A, B, r, mat, sides = 20) => {
      const m = add(p, name, new T.CapsuleGeometry(r, Math.max(0.01, A.distanceTo(B)), 6, sides), mat)
      m.position.copy(A).add(B).multiplyScalar(0.5)
      m.quaternion.setFromUnitVectors(Y, B.clone().sub(A).normalize())
      return m
    }
    /** n convolute rings round a joint, along the limb direction d */
    const convolutes = (p, name, at, d, r, n = 3, mat = M.suit) => {
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d.clone().normalize())
      for (let k = 0; k < n; k++) {
        const m = add(p, name, new T.TorusGeometry(r, r * 0.2, 8, 28), mat)
        m.quaternion.copy(q)
        m.position.copy(at).addScaledVector(d.clone().normalize(), (k - (n - 1) / 2) * r * 0.42)
      }
    }
    /** a flat strap between two points, its broad side facing `up` */
    const strap = (p, name, A, B, w, up) => {
      const m = add(p, name, new T.BoxGeometry(w, 0.008, A.distanceTo(B)), M.suitDark)
      m.position.copy(A).add(B).multiplyScalar(0.5)
      const z = B.clone().sub(A).normalize(), y = up.clone().addScaledVector(z, -up.dot(z)).normalize()
      m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(y, z), y, z))
      return m
    }
    /** a corrugated hose through points (a ring every 12 mm) */
    const hose = (p, name, pts, r, mat = M.hose) => {
      const curve = new T.CatmullRomCurve3(pts)
      const L = curve.getLength()
      const geo = new T.TubeGeometry(curve, Math.max(24, Math.round(L / 0.006)), r, 10, false)
      const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv
      for (let k = 0; k < P.count; k++) {
        const e = 0.12 * r * Math.sin(U.getX(k) * L / 0.012 * Math.PI * 2)
        P.setXYZ(k, P.getX(k) + N.getX(k) * e, P.getY(k) + N.getY(k) * e, P.getZ(k) + N.getZ(k) * e)
      }
      geo.computeVertexNormals()
      return add(p, name, geo, mat)
    }
    const crewFigure = (f) => {
      // torso: chest and abdomen, wider at the shoulders; back on the couch back
      const torso = add(f, 'Suit torso', new T.CapsuleGeometry(0.15, 0.36, 8, 28), M.suit, [0, 0.19, 0.32])
      torso.rotation.x = Math.PI / 2
      torso.scale.set(1.18, 1, 0.95)
      add(f, 'Suit shoulder yoke', new T.CapsuleGeometry(0.1, 0.26, 6, 20), M.suit, [0, 0.2, 0.52]).rotation.z = Math.PI / 2
      add(f, 'Suit pelvis', new T.SphereGeometry(0.16, 24, 14), M.suit, [0, 0.18, 0.04]).scale.set(1.12, 0.85, 0.8)
      // neck ring, helmet, visor (down), visor pivots, tie-downs
      const neck = add(f, 'Neck disconnect ring', new T.TorusGeometry(0.112, 0.016, 10, 40), M.ringMetal, [0, 0.235, 0.655])
      neck.rotation.x = -0.25
      const helm = add(f, 'Helmet shell', new T.SphereGeometry(0.148, 36, 24), M.helmet, [0, 0.27, 0.83])
      helm.scale.set(1, 1, 1.12)
      const vis = add(f, 'Helmet visor', new T.SphereGeometry(0.153, 36, 16, 0, Math.PI * 2, 0, 1.05), M.visor, [0, 0.27, 0.83])
      vis.scale.set(1.0, 1, 1.12)
      vis.rotation.x = -0.32
      for (const sx of [-1, 1]) {
        add(f, 'Visor pivot', new T.CylinderGeometry(0.022, 0.022, 0.02, 16), M.ringMetal, [sx * 0.147, 0.28, 0.82]).rotation.z = Math.PI / 2
        add(f, 'Helmet tie-down', new T.CylinderGeometry(0.008, 0.008, 0.16, 8), M.suitDark, [sx * 0.11, 0.21, 0.73]).rotation.x = Math.PI / 2 - 0.5
      }
      // oxygen connectors on the torso front (inlet blue, outlet red) and their hoses to the suit loop on the couch
      for (const [sx, mat, nm] of [[-1, M.blue, 'Suit oxygen inlet'], [1, M.red, 'Suit oxygen outlet']]) {
        const cx = sx * 0.085, cy = 0.345, cz = 0.25
        const cn = add(f, nm + ' connector', new T.CylinderGeometry(0.026, 0.03, 0.06, 18), mat, [cx, cy, cz])
        cn.rotation.x = -0.25
        add(f, nm + ' locking ring', new T.TorusGeometry(0.03, 0.006, 8, 24), M.ringMetal, [cx, cy + 0.02, cz - 0.005]).rotation.x = Math.PI / 2 - 0.25
        hose(f, nm + ' hose', [V(cx, cy + 0.03, cz), V(cx * 1.6, cy + 0.09, cz - 0.02), V(sx * 0.27, 0.3, 0.12), V(sx * 0.33, 0.12, 0.06), V(sx * 0.3, 0.0, 0.0)], 0.019)
      }
      // communications cable from the left chest
      hose(f, 'Communications cable', [V(-0.13, 0.31, 0.43), V(-0.2, 0.32, 0.5), V(-0.3, 0.2, 0.6), V(-0.3, 0.02, 0.62)], 0.008, M.suitDark)
      // restraint harness: lap belt and shoulder straps to the buckle
      strap(f, 'Lap belt', V(-0.27, 0.315, 0.06), V(0.27, 0.315, 0.06), 0.05, Y)
      for (const sx of [-1, 1]) strap(f, 'Shoulder harness', V(sx * 0.14, 0.305, 0.6), V(sx * 0.03, 0.33, 0.12), 0.045, Y)
      add(f, 'Harness buckle', new T.BoxGeometry(0.07, 0.02, 0.06), M.ringMetal, [0, 0.335, 0.1])
      // legs: thighs up the seat pan, convolute knees, lower legs on the leg pan, boots
      for (const sx of [-1, 1]) {
        const hip = V(sx * 0.1, 0.15, 0.0), knee = V(sx * 0.11, 0.53, -0.33), ankle = V(sx * 0.11, 0.49, -0.76)
        limb(f, 'Suit thigh', hip, knee, 0.082, M.suit)
        limb(f, 'Suit lower leg', knee, ankle, 0.066, M.suit)
        convolutes(f, 'Knee convolute', knee, ankle.clone().sub(hip), 0.074)
        add(f, 'Thigh pocket', new T.BoxGeometry(0.09, 0.03, 0.12), M.suit, [sx * 0.17, 0.4, -0.18]).rotation.set(-0.85, 0, sx * 0.5)
        const boot = new T.Group(); boot.name = 'Boot'; boot.position.copy(ankle); f.add(boot)
        add(boot, 'Boot shaft', new T.CylinderGeometry(0.07, 0.072, 0.14, 20), M.suit, [0, 0.0, 0.02]).rotation.x = Math.PI / 2 + 0.09
        add(boot, 'Boot foot', new T.CapsuleGeometry(0.052, 0.15, 6, 16), M.suit, [0, 0.07, -0.07]).scale.set(1.15, 1, 1)
        add(boot, 'Boot sole', new T.BoxGeometry(0.115, 0.27, 0.02), M.sole, [0, 0.07, -0.122])
      }
      // arms: convolute shoulders and elbows, wrist rings, gloves resting over the lap
      for (const sx of [-1, 1]) {
        const sh = V(sx * 0.215, 0.21, 0.52), el = V(sx * 0.275, 0.25, 0.27), wr = V(sx * 0.16, 0.36, 0.03)
        limb(f, 'Suit upper arm', sh, el, 0.062, M.suit)
        limb(f, 'Suit forearm', el, wr, 0.054, M.suit)
        convolutes(f, 'Shoulder convolute', sh.clone().lerp(el, 0.15), el.clone().sub(sh), 0.068)
        convolutes(f, 'Elbow convolute', el, wr.clone().sub(sh), 0.06)
        const d = wr.clone().sub(el).normalize()
        add(f, 'Wrist disconnect ring', new T.TorusGeometry(0.052, 0.012, 8, 28), M.ringMetal, wr.toArray()).quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d)
        // the hand lies on the thigh, palm down: local y along the forearm (tilted down onto the thigh), local z = palm normal up
        const hd = d.clone().add(V(0, -0.35, 0)).normalize()
        const hz = Y.clone().addScaledVector(hd, -Y.dot(hd)).normalize(), hx = new T.Vector3().crossVectors(hd, hz)
        const hand = new T.Group(); hand.name = 'Glove'; hand.position.copy(wr).addScaledVector(d, 0.02)
        hand.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(hx, hd, hz)); f.add(hand)
        add(hand, 'Glove gauntlet', new T.CylinderGeometry(0.044, 0.05, 0.06, 18), M.glove, [0, 0.03, 0])
        add(hand, 'Glove palm', new T.BoxGeometry(0.085, 0.1, 0.034), M.glove, [0, 0.1, 0])
        for (let k = 0; k < 4; k++) {
          const fg = add(hand, 'Glove finger', new T.CapsuleGeometry(0.0095, 0.05 - Math.abs(k - 1.5) * 0.008, 4, 10), M.glove, [-0.03 + k * 0.02, 0.165, -0.008])
          fg.rotation.x = -0.35
        }
        add(hand, 'Glove thumb', new T.CapsuleGeometry(0.011, 0.04, 4, 10), M.glove, [-sx * 0.045, 0.1, -0.012]).rotation.set(-0.3, 0, sx * 0.7)
      }
    }
    A1.couches.forEach((x, i) => {
      const c = new T.Group()
      c.name = ['Left couch (Command Pilot)', 'Centre couch (Senior Pilot)', 'Right couch (Pilot)'][i]
      c.position.set(x, 0.62, 0.1)
      G.cabin.add(c)
      // back along +z (head to the hatch), seat, legs up toward -z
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
      // the figure: an A1C pressure suit (the Block I suit, Gemini G4C heritage) lying in the couch: helmet with the
      // tinted visor down (no faces), neck and wrist disconnect rings, the blue inlet / red outlet oxygen connectors
      // on the torso with their corrugated hoses to the suit loop, restraint harness, convolutes at shoulders,
      // elbows and knees, gloves, boots on the leg pan [S photos of the crew in CM-012; sizes E]
      const f = new T.Group()
      f.name = ['Command Pilot (Grissom)', 'Senior Pilot (White)', 'Pilot (Chaffee)'][i]
      c.add(f)
      crewFigure(f, i)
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
    uniHinge.name = 'Unified hatch hinge'
    uniHinge.position.set(-H.w / 2, 0, 0)
    uni.add(uniHinge)
    markPivot(uniHinge, 'unified_hatch')
    add(uniHinge, 'Unified hatch', new T.BoxGeometry(H.w, H.h, 0.12), M.newHatch, [H.w / 2, 0, 0])
    add(uniHinge, 'Unified hatch window', new T.PlaneGeometry(0.2, 0.2), M.window, [H.w / 2, 0.1, 0.062])
    add(uniHinge, 'Counterbalance cylinder', new T.CylinderGeometry(0.03, 0.03, 0.5, 10), M.pipe, [0.08, 0, -0.08])
    anchor('uni', uniHinge, H.w * 0.8, 0.3, 0.07)
    uni.visible = false
    // the three Block I hatch layers come off as rigid pieces: each frame is its node (origin on the hatch's centre)
    markPivot(inner, 'hatch_inner_plug')
    markPivot(outer, 'hatch_outer_ablative')
    markPivot(bpc, 'hatch_BPC')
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
    add(g, 'CM-SM fairing', lathe([[S.R, S.y1], [S.R - 0.012, A1.cm.shield - 0.04]], 96), M.smSkin)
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
    // three separating pieces, each its own node: the SLA, the S-IVB with the IU, the S-IB with the interstage
    const sub = (name) => { const s = new T.Group(); s.name = name; g.add(s); return s }
    const gSla = sub('SLA'), gSivb = sub('S-IVB and IU'), gSib = sub('S-IB')
    const skin = (p, bands, paints) => paintedSkin(p, bands, paints, (b, black) => b.n ? (black ? M.blackSkirt : M.whiteSkirt) : (black ? M.black : M.white))
    let y = S.y0
    const slaTop = y
    y -= B.sla
    add(gSla, 'Spacecraft-LM adapter (SLA)', lathe([[B.r4, y], [S.R, slaTop]], 128), M.sla)
    add(gSla, 'SLA/SM joint ring', new T.TorusGeometry(S.R, 0.025, 8, 96).rotateX(Math.PI / 2), M.dark, [0, slaTop - 0.02, 0])
    const iuTop = y
    y -= B.iu
    const sivbTop = y
    y -= B.sivb
    const ySivb = y
    // S-IVB (200 series): aft skirt on hat stringers with the black roll pattern, the welded tank wall, the forward
    // skirt on stringers; the IU a smooth honeycomb ring
    skin(gSivb, [
      { name: 'S-IVB aft skirt (stringers)', y0: ySivb, y1: ySivb + 3.2, r0: B.r4, r1: B.r4, n: 108, depth: 0.03 },
      { name: 'S-IVB tank wall (outside)', y0: ySivb + 3.2, y1: sivbTop - 3.1, r0: B.r4, r1: B.r4, seg: 160 },
      { name: 'S-IVB forward skirt (stringers)', y0: sivbTop - 3.1, y1: sivbTop, r0: B.r4, r1: B.r4, n: 108, depth: 0.03 },
      { name: 'Instrument unit', y0: sivbTop, y1: iuTop, r0: B.r4, r1: B.r4, seg: 160 },
    ], [{ y0: ySivb, y1: ySivb + 3.2, centres: [45, 225], width: 90 }])
    for (const yy of [ySivb + 3.2, sivbTop - 3.1, sivbTop, iuTop]) add(gSivb, 'S-IVB joint ring', new T.TorusGeometry(B.r4, 0.018, 6, 128).rotateX(Math.PI / 2), M.dark, [0, yy, 0])
    // interstage (stays with the S-IB): a cone on hat stringers
    skin(gSib, [{ name: 'S-IB/S-IVB interstage (stringers)', y0: y - 1.8, y1: y, r0: B.r1, r1: B.r4, n: 108, depth: 0.03 }], [])
    y -= 1.8
    const sibTop = y
    y -= B.sib - 1.8
    const ySib = y
    // the S-IB's nine tanks: a 105 in centre tank, eight 70 in round it, alternately LOX (white) and RP-1 (black)
    add(gSib, 'S-IB centre LOX tank (105 in)', new T.CylinderGeometry(1.33, 1.33, sibTop - ySib - 2.2, 64), M.white, [0, (sibTop + ySib) / 2 + 0.15, 0])
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 22.5) * D2R
      const L = sibTop - ySib - 2.6
      const t = add(gSib, i % 2 ? 'S-IB RP-1 tank (70 in)' : 'S-IB LOX tank (70 in)', new T.CylinderGeometry(0.89, 0.89, L, 64), i % 2 ? M.black : M.white, [Math.cos(a) * 2.35, (sibTop + ySib) / 2 + 0.2, Math.sin(a) * 2.35])
      // the welded ring joints of each barrel
      for (let k = 1; k < 6; k++) add(gSib, 'S-IB tank weld ring', new T.TorusGeometry(0.892, 0.008, 6, 64).rotateX(Math.PI / 2), i % 2 ? M.black : M.white, [t.position.x, t.position.y - L / 2 + (k * L) / 6, t.position.z])
    }
    // the spider beam fairing (stringers) and its deck, the tail on stringers
    skin(gSib, [{ name: 'S-IB spider beam fairing (stringers)', y0: sibTop - 1.0, y1: sibTop, r0: B.r1, r1: B.r1, n: 108, depth: 0.03 }], [])
    add(gSib, 'S-IB spider beam deck', new T.CylinderGeometry(B.r1 - 0.005, B.r1 - 0.005, 0.2, 64), M.dark, [0, sibTop - 0.85, 0])
    skin(gSib, [{ name: 'S-IB tail section (stringers)', y0: ySib, y1: ySib + 1.6, r0: B.r1 - 0.2, r1: B.r1, n: 96, depth: 0.03 }], [])
    add(gSib, 'S-IB heat shield', new T.CircleGeometry(B.r1 - 0.21, 96).rotateX(Math.PI / 2), M.dark, [0, ySib + 0.02, 0])
    // eight fins, swept, a double-wedge section with a thick root; a root fairing along each
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 22.5) * D2R
      const fin = new T.Group()
      fin.name = 'S-IB fin'
      fin.rotation.y = -a
      gSib.add(fin)
      const r0 = B.r1 - 0.24, r1 = B.r1 + 1.6
      add(fin, 'S-IB fin (double wedge)', finGeo({ span: r1 - r0, root: [ySib + 3.0, ySib - 0.25], tip: [ySib + 0.75, ySib - 0.25], t0: 0.22, t1: 0.06, peak: 0.42, blunt: 0.2, ns: 8, nc: 22, le: 0.006 }).translate(r0, 0, 0), M.whiteSkirt)
      const fr = add(fin, 'S-IB fin root fairing', new T.CapsuleGeometry(0.1, 2.9, 6, 16), M.whiteSkirt, [B.r1 - 0.12, ySib + 1.35, 0])
      fr.scale.set(1, 1, 1.45)
    }
    // the thrust structure the eight H-1s hang from; four inboard fixed, four outboard gimballed
    add(gSib, 'S-IB thrust structure', new T.CylinderGeometry(B.r1 - 0.25, B.r1 - 0.25, 0.12, 64), M.dark, [0, ySib + 0.26, 0])
    for (let i = 0; i < 8; i++) {
      const a = (i * 45) * D2R
      const rr = i % 2 ? 1.6 : 0.75
      add(gSib, 'H-1 engine', lathe([[0.18, ySib + 0.2], [0.25, ySib - 0.3], [0.52, ySib - 1.6]].reverse(), 48), M.engine, [Math.cos(a) * rr, 0, Math.sin(a) * rr])
    }
    anchor('sib', g, B.r1 * 0.72, ySib + 12, B.r1 * 0.72)
    root.userData.stackBase = ySib - 1.6
    markPivot(gSla, 'stage_SLA', [0, slaTop, 0])
    markPivot(gSivb, 'stage_S-IVB', [0, ySivb, 0])
    markPivot(gSib, 'stage_S-IB', [0, sibTop + 1.8, 0])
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
  // separation planes: the SM leaves at the CM's aft heat shield, the LES (with the BPC) lifts off the CM
  markPivot(G.sm, 'stage_SM', [0, A1.sm.y1, 0])
  markPivot(G.les, 'stage_LES_and_BPC', [0, 0.25, 0])
  if (opts.les === false) {
    // the CSM on its own: no tower, no BPC (and so no BPC hatch)
    root.remove(G.les)
    parts.hatch.bpc.visible = false
  }
  finish(root, opts.finish)
  return {root, groups: G, parts, anchors, mat: M, setHatch, setUnified}
}

/**
 * CSM-012 alone: the Block I command module (crew in their couches, the three-layer hatch) on its service module, no
 * launch escape system, no boost protective cover, no Saturn IB. Same frame and detail as buildApollo1() (origin on
 * the axis at the aft heat shield's lowest point, +y toward the apex); returns the same object.
 */
export function buildApollo1CSM(opts = {}) {
  const B = buildApollo1({...opts, stack: false, les: false})
  B.root.name = 'Apollo 1 CSM-012 (Block I CM + SM)'
  return B
}
