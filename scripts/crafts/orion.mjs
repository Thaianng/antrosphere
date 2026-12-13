// Orion on Artemis I (NASA / ESA, 2022) for the teardown page (browser-safe: three.js only). Metres; +y up.
// Numbers and tags: teardown/orion-shared/FACTS.md ([S] sourced, [D] derived, [E] estimate, [M] MODEL).
// Sourced: the crew module Ø 5.02 m x 3.3 m with a 57.5° frustum (sidewall 32.5° to the axis), the heat shield Ø 5.03 m
// in 186 Avcoat blocks, ~1,300 silver back-shell tiles of ~20 cm, 4 cone windows, the side hatch, 12 RCS thrusters, the
// forward bay cover, 5 orange uprighting bags; the crew module adapter with the NASA worm; the European Service Module
// Ø 4.1 m, 4 m long with the engine: OMS-E 26.6 kN + 8 auxiliary engines + 24 RCS in 6 pods of 4, 4 solar wings of
// 3 panels (~2 x 2 m, span 19 m); 3 fairing panels (Ø 5.2 m), the spacecraft adapter cone, the Orion stage adapter
// (Ø 5.5 x 1.5 m); the launch abort system 15.24 m from tip to the SM interface (abort motor 5.2 x 0.9 m with 4 nozzles,
// attitude control motor with 8 valves, jettison motor); the ICPS (Ø 5.1 m, RL10B-2), the LVSA (Ø 8.4 -> 5 m, 8.4 m)
// and the core stage (Ø 8.4 x 64.6 m, 4 RS-25). Everything else is [E/M].
//
// Frame: y = 0 at the bottom of the heat shield (the LAS/SM interface), the docking tunnel at +y. +z = the window side
// of the crew module, +x = the side hatch [M]. The launch stack continues down -y: CMA, ESM, SA cone, OSA, ICPS, LVSA,
// core stage (its engine exits at y = CORE_BASE).
// buildOrion(opts) -> {root, groups, pivots, anchors, mat, dims, setWings(k), setSaj(k), setLas(k), setFbc(k),
// setBags(k), setChar(k), setNozzle(k)}.
import * as T from 'three'
import { finish, markCutaway, pivot, kaptonTex, foilTex, paintPanelTex, blanketTex } from './finish.mjs'

const PI = Math.PI
const Yv = new T.Vector3(0, 1, 0)

export const ORI = {
  cm: { rim: 2.51, R: 6.04, cap: 0.55, sh: 0.7, top: 2.95, topR: 1.045, fbc: 3.3 }, // [S Ø, h; E proportions]
  cma: { r: 2.5, y0: -0.7 }, // [D]
  esm: { r: 2.05, y0: -3.2, y1: -0.7, wingY: -0.75, wing: { yoke: 0.6, L: 2.2, W: 2.0 } }, // [S Ø, E split]
  oms: { y0: -3.2, throat: -3.55, exit: -4.9, re: 0.6 }, // [E photos]
  saj: { r: 2.6, y0: -3.2, y1: -0.7 }, // [S Ø 5.2]
  sa: { y0: -5.3, y1: -3.2, r0: 2.75, r1: 2.6 }, // [S Ø 5.2 -> 5.5, E height]
  osa: { y0: -6.8, y1: -5.3, r: 2.75 }, // [S]
  icps: { r: 2.55, y1: -6.8, lh2: -11.6, lox: -14.6, rl10: -18.8 }, // [S Ø 5.1, E split]
  lvsa: { y0: -18.7, y1: -10.3, r0: 4.2, r1: 2.5 }, // [S]
  core: { r: 4.2, y1: -18.7, L: 64.6 }, // [S]
  las: { tip: 15.24, ogive: 5.2, abort: [5.2, 10.4], man: [10.4, 11.0], acm: [11.0, 11.9], jet: [11.9, 13.7] }, // [S total, E split]
}
export const CORE_BASE = ORI.core.y1 - ORI.core.L

const lathe = (pts, seg = 64) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
const hasDOM = () => typeof document !== 'undefined'
const cvTex = (w, h, draw, srgb = true) => {
  if (!hasDOM()) return null
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

/** the heat shield as a polar texture (u = angle, v = radius): 186 blocks in rings, white paint + aluminised tape */
function shieldTex(char = false) {
  return cvTex(2048, 1024, (g, w, h) => {
    const R = rnd(char ? 41 : 17)
    g.fillStyle = char ? '#2a2420' : '#e9e7e1'
    g.fillRect(0, 0, w, h)
    // rings (v from the centre at the top edge to the rim at the bottom) and blocks per ring: 1 + 9 + 18 + 30 + 42 + 42 + 44 = 186 [S count, M layout]
    const rings = [[0, 0.1, 1], [0.1, 0.26, 9], [0.26, 0.42, 18], [0.42, 0.58, 30], [0.58, 0.74, 42], [0.74, 0.88, 42], [0.88, 1.0, 44]]
    for (const [a, b, n] of rings) {
      for (let i = 0; i < n; i++) {
        const x0 = (i / n) * w, x1 = ((i + 1) / n) * w
        if (char) {
          const v = 0.7 + R() * 0.5
          g.fillStyle = `rgb(${(48 * v) | 0},${(40 * v) | 0},${(34 * v) | 0})`
        } else {
          const v = 0.95 + R() * 0.05
          g.fillStyle = R() < 0.35 ? `rgb(${(205 * v) | 0},${(208 * v) | 0},${(212 * v) | 0})` : `rgb(${(236 * v) | 0},${(234 * v) | 0},${(228 * v) | 0})`
        }
        g.fillRect(x0 + 1, a * h + 1, x1 - x0 - 2, (b - a) * h - 2)
      }
      g.fillStyle = char ? '#14100d' : '#9a9690'
      g.fillRect(0, b * h - 1.5, w, 3)
      for (let i = 0; i < n; i++) g.fillRect((i / n) * w - 1, a * h, 2.5, (b - a) * h)
    }
    if (char) {
      // lighter pits where char came off unevenly (> 100 spots) [S count, M look]
      for (let i = 0; i < 140; i++) {
        g.fillStyle = `rgba(${150 + R() * 40},${120 + R() * 30},${90 + R() * 20},${0.35 + R() * 0.35})`
        g.beginPath(); g.ellipse(R() * w, (0.15 + R() * 0.83) * h, 3 + R() * 10, 2 + R() * 7, 0, 0, 7); g.fill()
      }
    }
    // 4 recessed CM/SM separation bolts near the rim [S]
    g.fillStyle = char ? '#0c0a08' : '#6c6a66'
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(((i + 0.125) / 4) * w, 0.93 * h, 9, 0, 7); g.fill() }
  })
}
/** the back shell: ~20 cm silver tiles in rows (u around, v up the slant) */
function tileTex() {
  return cvTex(1024, 512, (g, w, h) => {
    const R = rnd(23)
    g.fillStyle = '#9fa3a7'; g.fillRect(0, 0, w, h)
    const nx = 32, ny = 16
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = 0.86 + R() * 0.14
      g.fillStyle = `rgb(${(196 * v) | 0},${(200 * v) | 0},${(204 * v) | 0})`
      g.fillRect((i / nx) * w + 1.5, (j / ny) * h + 1.5, w / nx - 3, h / ny - 3)
    }
  })
}
/** the crew module adapter band: white with the red NASA worm (u around, v up) */
function wormTex() {
  return cvTex(2048, 256, (g, w, h) => {
    g.fillStyle = '#ecebe6'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#d6d5cf'
    for (let i = 0; i < 24; i++) g.fillRect((i / 24) * w, 0, 2, h)
    g.fillStyle = '#e03c31'
    g.font = 'bold 150px Arial Black, Arial, sans-serif'
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.save(); g.translate(w * 0.25, h * 0.52); g.scale(1.25, 1); g.fillText('NASA', 0, 0); g.restore()
  })
}
/** a decal: the NASA meatball (MODEL drawing) */
function meatballTex() {
  return cvTex(256, 256, (g, w) => {
    g.clearRect(0, 0, w, w)
    g.fillStyle = '#0b3d91'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill()
    g.fillStyle = '#fff'
    const R = rnd(5)
    for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(30 + R() * 196, 30 + R() * 196, 1.5, 0, 7); g.fill() }
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.ellipse(128, 132, 92, 34, -0.35, 0, 7); g.stroke()
    g.fillStyle = '#fc3d21'; g.beginPath(); g.moveTo(26, 190); g.quadraticCurveTo(120, 120, 236, 64); g.quadraticCurveTo(130, 140, 40, 200); g.fill()
    g.fillStyle = '#fff'; g.font = 'bold 64px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NASA', 128, 132)
  })
}
function flagTex() {
  return cvTex(380, 200, (g, w, h) => {
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#b22234'; g.fillRect(0, (i * h) / 13, w, h / 13 + 1) }
    g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, w * 0.4, (h * 7) / 13)
    g.fillStyle = '#fff'
    for (let j = 0; j < 9; j++) for (let i = 0; i < (j % 2 ? 5 : 6); i++) { g.beginPath(); g.arc(12 + i * 24 + (j % 2) * 12, 9 + j * 10.5, 2.6, 0, 7); g.fill() }
  })
}
function esaTex() {
  return cvTex(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h)
    g.fillStyle = '#003247'; g.font = 'bold 96px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('esa', w / 2, h / 2)
  })
}
/** the core stage's orange foam: streaks and patches (u around, v up) */
function foamTex() {
  return cvTex(512, 2048, (g, w, h) => {
    const R = rnd(61)
    g.fillStyle = '#c86a2a'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 3000; i++) {
      const v = 0.85 + R() * 0.3
      g.fillStyle = `rgba(${(205 * v) | 0},${(112 * v) | 0},${(48 * v) | 0},.35)`
      g.fillRect(R() * w, R() * h, 2 + R() * 18, 1 + R() * 5)
    }
    for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(120,60,20,.18)'; g.fillRect(0, R() * h, w, 2) }
  })
}

export const ORI_MAT = () => {
  const std = (name, color, roughness, metalness, kind, extra = {}) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    m.userData.kind = kind
    return m
  }
  const sh = shieldTex(false), shc = shieldTex(true), tiles = tileTex(), worm = wormTex(), foam = foamTex()
  if (tiles) { tiles.wrapS = tiles.wrapT = T.RepeatWrapping; tiles.repeat.set(2, 1) }
  const gold = kaptonTex({ base: '#cf9a3a', seed: 51, tileM: 0.9, wrinkles: 1.0 })
  const silver = foilTex({ base: '#c3c6c9', seed: 13, tileM: 1.0 })
  const white = blanketTex({ base: '#e9e8e2', seed: 9, tileM: 1.2 })
  const cells = paintPanelTex({ base: '#1a2a5c', panelW: 0.25, panelH: 0.25, seam: 0.5, rivets: false, grime: 0, streaks: 0, tone: 0.05, stagger: false, seed: 4, tileM: 1.0, size: 512 })
  const mb = meatballTex(), fl = flagTex(), es = esaTex()
  const decal = (name, map) => std(name, map ? 0xffffff : 0x0b3d91, 0.55, 0.0, 'paint', { map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })
  return {
    shield: std('Heat shield (Avcoat, white paint + aluminised tape)', sh ? 0xffffff : 0xe9e7e1, 0.62, 0.05, 'paint', { map: sh, side: T.DoubleSide }),
    shieldChar: shc,
    shieldWhite: sh,
    tiles: std('Back-shell tiles (AETB-8, silver coating)', tiles ? 0xffffff : 0xc4c8cc, 0.42, 0.55, 'paint', { map: tiles }),
    fbc: std('Forward bay cover (silver tiles)', tiles ? 0xffffff : 0xc4c8cc, 0.42, 0.55, 'paint', { map: tiles }),
    window: std('Window (fused silica)', 0x0d1418, 0.06, 0.6, null),
    hatch: std('Side hatch frame', 0xb9bdc1, 0.45, 0.5, 'brushed'),
    rcs: std('RCS thruster port (black)', 0x18191b, 0.7, 0.2, 'paint'),
    bag: std('Uprighting bag (orange)', 0xff6a14, 0.55, 0.0, 'paint'),
    tunnel: std('Docking tunnel (aluminium)', 0x9aa0a6, 0.4, 0.8, 'brushed'),
    chuteBag: std('Parachute bag (Kevlar, tan)', 0xc9b58a, 0.8, 0.0, 'paint'),
    cma: std('Crew module adapter (white, NASA worm)', worm ? 0xffffff : 0xecebe6, 0.55, 0.05, 'paint', { map: worm }),
    esmWhite: std('ESM radiator / blanket (white)', white ? 0xffffff : 0xe9e8e2, 0.6, 0.0, 'paint', { map: white }),
    esmGold: std('ESM thermal blanket (gold)', gold ? 0xffffff : 0xcf9a3a, 0.4, 0.8, 'foil', { map: gold }),
    esmSilver: std('ESM blanket (silver)', silver ? 0xffffff : 0xc3c6c9, 0.42, 0.8, 'foil', { map: silver }),
    deck: std('Aft bulkhead (aluminium)', 0x8d9298, 0.45, 0.75, 'brushed'),
    engine: std('Engine hardware (steel)', 0x6e7176, 0.4, 0.85, 'brushed'),
    bell: std('OMS-E nozzle (niobium)', 0x8b8781, 0.38, 0.85, 'brushed', { side: T.DoubleSide }),
    soot: std('Nozzle inside (soot)', 0x22201e, 0.8, 0.3, 'paint', { side: T.FrontSide, polygonOffset: true, polygonOffsetFactor: -1 }),
    cells: std('Solar cells (GaAs, dark blue)', cells ? 0xffffff : 0x1a2a5c, 0.3, 0.45, 'paint', { map: cells }),
    panelBack: std('Solar panel back (white)', 0xdedcd6, 0.6, 0.0, 'paint'),
    frame: std('Structure (aluminium)', 0x9a9fa5, 0.4, 0.8, 'brushed'),
    tankMmh: std('Propellant tank, MMH (titanium)', 0xb8bcc0, 0.35, 0.8, 'brushed'),
    fuel: std('MMH (fuel)', 0xe8e2b0, 0.12, 0.0, null, { transparent: true, opacity: 0.55, side: T.DoubleSide }),
    ox: std('MON-3 (oxidizer)', 0x9c4a1e, 0.12, 0.0, null, { transparent: true, opacity: 0.6, side: T.DoubleSide }),
    saj: std('Fairing panel (white composite)', 0xf0efea, 0.5, 0.0, 'paint', { side: T.DoubleSide }),
    adapter: std('Spacecraft adapter (white)', 0xe6e5e0, 0.55, 0.05, 'paint', { side: T.DoubleSide }),
    lasWhite: std('Launch abort system (white)', 0xf2f1ec, 0.5, 0.0, 'paint', { side: T.DoubleSide }),
    lasInside: std('Ogive inside (grey composite)', 0x55585c, 0.8, 0.0, 'paint', { side: T.BackSide }),
    lasNozzle: std('Abort nozzle (dark)', 0x2b2c2e, 0.55, 0.4, 'paint', { side: T.DoubleSide }),
    icps: std('ICPS (white insulation)', 0xe7e6e1, 0.6, 0.0, 'paint'),
    icpsDark: std('ICPS intertank truss (grey)', 0x5d6166, 0.5, 0.6, 'brushed'),
    rl10: std('RL10B-2 nozzle extension (carbon-carbon)', 0x2d2b29, 0.5, 0.35, 'paint', { side: T.DoubleSide }),
    foam: std('Core stage foam (orange)', foam ? 0xffffff : 0xc86a2a, 0.8, 0.0, 'paint', { map: foam }),
    rs25: std('RS-25 nozzle (steel)', 0x9b968f, 0.4, 0.85, 'brushed', { side: T.DoubleSide }),
    meatball: decal('NASA meatball', mb),
    flag: decal('US flag', fl),
    esa: decal('ESA logo', es),
  }
}

export function buildOrion(opts = {}) {
  const M = opts.mat ?? ORI_MAT()
  const D = ORI
  const root = new T.Group(); root.name = 'Orion (Artemis I)'
  root.userData = { units: 'metres', origin: 'bottom of the heat shield, on the axis', up: '+y' }
  const G = {}, pivots = {}, anchors = {}
  const grp = (k, name, parent = root, y = 0) => { const g = new T.Group(); g.name = name; g.position.y = y; parent.add(g); G[k] = g; return g }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const V = (a) => (a.isVector3 ? a.clone() : new T.Vector3(...a))
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = V(a), B = V(b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Yv, d.normalize()); return m
  }
  const anchor = (k, g, p) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.copy(V(p)); g.add(o); anchors[k] = o }
  const cut = (m) => markCutaway(m)
  const polar = (r, a, y) => [r * Math.sin(a), y, r * Math.cos(a)]
  /** place a thin mesh on a cone/cylinder surface at azimuth a: its +z along the outward normal, tilted by `lean` */
  const onSurf = (g, name, geo, mat, r, a, y, lean = 0) => {
    const m = add(g, name, geo, mat, polar(r, a, y))
    m.rotation.set(0, 0, 0, 'YXZ'); m.rotation.y = a; m.rotation.x = -lean
    return m
  }

  // =================================================================== crew module
  const C = D.cm
  const cm = grp('cm', 'Crew module')
  {
    // heat shield: a spherical cap R 6.04 m, rim Ø 5.03 m, 0.55 m deep [S Ø, E R]
    const pts = []
    for (let i = 0; i <= 24; i++) { const r = (C.rim * i) / 24; pts.push([r, C.R - Math.sqrt(C.R * C.R - r * r)]) }
    add(cm, 'Heat shield (186 Avcoat blocks)', lathe(pts, 96), M.shield)
    anchor('heatshield', cm, [0, 0.05, 0])
    // the shoulder and the back shell cone (32.5° to the axis) [S]
    add(cm, 'Shoulder (tiles)', lathe([[C.rim, C.cap], [C.rim + 0.02, C.cap + 0.06], [C.rim + 0.005, C.cap + 0.12], [C.rim - 0.04, C.sh]], 96), M.tiles)
    const bs = add(cm, 'Back shell (~1,300 silver tiles)', lathe([[C.rim - 0.04, C.sh], [C.topR, C.top]], 96), M.tiles)
    bs.userData.cutawayShell = true
    add(cm, 'Top deck ring', lathe([[C.topR, C.top], [C.topR - 0.08, C.top + 0.02]], 64), M.tiles)
    add(cm, 'Forward bulkhead (top deck)', new T.CircleGeometry(C.topR, 64).rotateX(-PI / 2), M.tunnel, [0, C.top, 0])
    // pressure vessel inside (cutaway) [S 7 welded pieces, M shape]
    cut(add(cm, 'Pressure vessel (Al-Li, cutaway)', lathe([[0.01, 0.62], [2.15, 0.7], [2.25, 0.85], [1.0, 2.75], [0.62, 2.78], [0.62, 3.05], [0.01, 3.05]], 48), M.tunnel))
  }
  // forward bay cover and what is under it [S]
  const fbc = grp('fbc', 'Forward bay cover', cm)
  add(fbc, 'Forward bay cover (tiles)', lathe([[C.topR - 0.06, C.top + 0.02], [0.95, C.top + 0.12], [0.75, C.top + 0.24], [0.45, C.fbc - 0.03], [0.0, C.fbc]], 64), M.fbc)
  anchor('fbc', fbc, [0, C.fbc, 0])
  add(cm, 'Docking tunnel (no docking system on Artemis I)', new T.CylinderGeometry(0.6, 0.62, 0.22, 32), M.tunnel, [0, C.top + 0.11, 0])
  for (let i = 0; i < 3; i++) add(cm, 'Main parachute bag', new T.CylinderGeometry(0.22, 0.22, 0.24, 20), M.chuteBag, polar(0.72, (i * 2 * PI) / 3 + 0.5, C.top + 0.12))
  for (const a of [PI * 0.12, PI * 1.12]) add(cm, 'Drogue mortar', new T.CylinderGeometry(0.12, 0.12, 0.26, 16), M.frame, polar(0.76, a, C.top + 0.13))
  anchor('chutes', cm, [0, C.top + 0.3, 0])
  // 5 uprighting bags (CMUS), hidden until splashdown [S]
  const bags = []
  for (let i = 0; i < 5; i++) {
    const b = add(cm, 'Uprighting bag (CMUS, helium)', new T.SphereGeometry(0.5, 24, 16), M.bag, polar(0.62, (i * 2 * PI) / 5, C.top + 0.4))
    bags.push(b)
  }
  anchor('bags', cm, [0, C.top + 0.8, 0])
  // windows: 4 on one cone panel facing +z, plus the side hatch on +x with its window [S count, E size]
  const slant = Math.atan2(C.rim - 0.04 - C.topR, C.top - C.sh) // 32.5°
  const rAt = (y) => C.rim - 0.04 - (y - C.sh) * Math.tan(slant)
  for (const a of [-0.52, -0.18, 0.18, 0.52]) {
    const y = 2.35
    onSurf(cm, 'Cone window (3 panes)', new T.BoxGeometry(0.28, 0.3, 0.02), M.window, rAt(y) + 0.005, a, y, slant)
    onSurf(cm, 'Window frame', new T.BoxGeometry(0.34, 0.36, 0.012), M.hatch, rAt(y) - 0.0, a, y, slant)
  }
  anchor('windows', cm, polar(rAt(2.35) + 0.1, 0, 2.35))
  onSurf(cm, 'Side hatch', new T.BoxGeometry(1.0, 1.05, 0.03), M.hatch, rAt(1.55) + 0.005, PI / 2, 1.55, slant)
  onSurf(cm, 'Side hatch window', new T.BoxGeometry(0.22, 0.22, 0.02), M.window, rAt(1.75) + 0.025, PI / 2, 1.75, slant)
  anchor('hatch', cm, polar(rAt(1.55) + 0.1, PI / 2, 1.55))
  // 12 RCS thrusters: pitch/yaw pairs high on the cone, roll pairs low [S 12 x 712 N, M places]
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2
    for (const [y, da] of [[2.55, -0.06], [2.55, 0.06], [1.15, 0.0]]) onSurf(cm, 'RCS thruster (712 N)', new T.CylinderGeometry(0.06, 0.06, 0.03, 14).rotateX(PI / 2), M.rcs, rAt(y) + 0.005, a + da, y, slant)
  }
  anchor('rcs_cm', cm, polar(rAt(2.55) + 0.08, PI / 4, 2.55))
  // livery: the meatball and the flag on the -x side [S]
  onSurf(cm, 'NASA meatball', new T.PlaneGeometry(0.6, 0.6), M.meatball, rAt(1.9) + 0.006, -PI / 2 - 0.25, 1.9, slant)
  onSurf(cm, 'US flag', new T.PlaneGeometry(0.76, 0.4), M.flag, rAt(1.9) + 0.006, -PI / 2 + 0.25, 1.9, slant)
  anchor('cm', cm, polar(rAt(1.6) + 0.1, -PI / 2, 1.6))

  // =================================================================== crew module adapter
  const sm = grp('sm', 'Service module')
  const cma = grp('cma', 'Crew module adapter', sm)
  add(cma, 'Crew module adapter (NASA worm)', new T.CylinderGeometry(D.cma.r, D.cma.r, -D.cma.y0, 96, 1, true), M.cma, [0, D.cma.y0 / 2, 0]).material.side = T.DoubleSide
  add(cma, 'CMA top ring', new T.RingGeometry(0.62, D.cma.r, 64).rotateX(-PI / 2), M.deck, [0, -0.005, 0])
  add(cma, 'CM/SM umbilical', new T.BoxGeometry(0.4, 0.22, 0.3), M.engine, [0, 0.0, -D.cma.r + 0.2])
  add(cma, 'CMA bottom ring', new T.CylinderGeometry(D.cma.r + 0.02, D.cma.r + 0.02, 0.06, 96), M.deck, [0, D.cma.y0, 0])
  anchor('cma', cma, [0, D.cma.y0 / 2, D.cma.r])

  // =================================================================== European Service Module
  const E = D.esm
  const esm = grp('esm', 'European Service Module', sm)
  const eh = E.y1 - E.y0
  // the body in 12 facets: radiators (white) and blankets (gold / silver) [E photos]
  for (let i = 0; i < 12; i++) {
    const a0 = (i * 2 * PI) / 12
    const mat = i % 3 === 0 ? M.esmGold : i % 3 === 1 ? M.esmWhite : M.esmSilver
    const m = add(esm, i % 3 === 1 ? 'ESM radiator panel' : 'ESM thermal blanket', new T.CylinderGeometry(E.r, E.r, eh, 8, 1, true, a0, (2 * PI) / 12), mat, [0, (E.y0 + E.y1) / 2, 0])
    m.userData.cutawayShell = true
  }
  add(esm, 'ESM top deck', new T.CircleGeometry(E.r, 64).rotateX(-PI / 2), M.deck, [0, E.y1, 0])
  add(esm, 'ESM aft bulkhead', new T.CircleGeometry(E.r, 64).rotateX(PI / 2), M.deck, [0, E.y0, 0])
  tube(esm, 'CMA/ESM interface ring', [0, E.y1, 0], [0, D.cma.y0, 0], E.r + 0.03, M.frame, 64)
  // 4 tanks inside (2 MMH, 2 MON-3, 2,000 L each) [S], cutaway
  ;[[1, 0, 'MMH'], [-1, 0, 'MMH'], [0, 1, 'MON-3'], [0, -1, 'MON-3']].forEach(([sx, sz, kind]) => {
    const p = [sx * 1.05, (E.y0 + E.y1) / 2, sz * 1.05]
    cut(add(esm, `Propellant tank, ${kind} (2,000 L)`, new T.CapsuleGeometry(0.62, 0.95, 8, 24), M.tankMmh, p))
    cut(add(esm, kind === 'MMH' ? 'MMH (fuel)' : 'MON-3 (oxidizer)', new T.CapsuleGeometry(0.6, 0.6, 8, 24), kind === 'MMH' ? M.fuel : M.ox, [p[0], p[1] - 0.17, p[2]]))
    tube(esm, 'Tank strut', [p[0], E.y0, p[2]], [p[0], E.y0 + 0.2, p[2]], 0.05, M.frame, 8)
    tube(esm, 'Tank strut', [p[0], E.y1 - 0.2, p[2]], [p[0], E.y1, p[2]], 0.05, M.frame, 8)
  })
  anchor('tanks', esm, [1.05, (E.y0 + E.y1) / 2 + 0.5, 0])
  // OMS-E (26.6 kN) under the aft bulkhead, its bell down into the SA cone [S]
  const O = D.oms
  const omsG = pivot(esm, 'oms', [0, O.y0, 0])
  add(omsG, 'OMS-E (AJ10-190) chamber', new T.CylinderGeometry(0.22, 0.26, 0.35, 24), M.engine, [0, -0.175, 0])
  add(omsG, 'OMS-E valves', new T.BoxGeometry(0.5, 0.18, 0.35), M.engine, [0, -0.09, 0])
  const bell = lathe([[0.2, O.throat - O.y0], [0.32, O.throat - O.y0 - 0.25], [0.48, O.throat - O.y0 - 0.75], [O.re, O.exit - O.y0]], 40)
  add(omsG, 'OMS-E nozzle (26.6 kN)', bell, M.bell)
  add(omsG, 'OMS-E nozzle inside', bell.clone(), M.soot)
  anchor('omse', omsG, [0, O.exit - O.y0, 0])
  pivots.oms = omsG
  // 8 auxiliary engines (490 N) in 4 pairs; 6 RCS pods of 4 (220 N) on the upper body [S]
  const auxG = []
  for (let i = 0; i < 4; i++) for (const da of [-0.12, 0.12]) {
    const a = PI / 4 + (i * PI) / 2 + da
    const p = polar(1.55, a, E.y0)
    add(esm, 'Auxiliary engine mount', new T.CylinderGeometry(0.05, 0.05, 0.08, 10), M.engine, [p[0], E.y0 - 0.04, p[2]])
    const b = add(esm, 'Auxiliary engine (R-4D-11, 490 N)', lathe([[0.04, 0], [0.07, -0.14], [0.11, -0.32]], 18), M.bell, [p[0], E.y0 - 0.08, p[2]])
    auxG.push(b)
  }
  anchor('aux', esm, [polar(1.55, PI / 4, 0)[0], E.y0 - 0.3, polar(1.55, PI / 4, 0)[2]])
  for (let i = 0; i < 6; i++) {
    const a = (i * 2 * PI) / 6 + PI / 6
    const pod = new T.Group(); pod.name = 'RCS pod (4 x 220 N)'; pod.position.set(...polar(E.r + 0.12, a, E.y1 - 0.42)); pod.rotation.y = a; esm.add(pod)
    add(pod, 'RCS pod body', new T.BoxGeometry(0.34, 0.3, 0.24), M.esmSilver)
    for (const [x, y, rx, rz] of [[0.17, 0, 0, -PI / 2], [-0.17, 0, 0, PI / 2], [0, 0.15, 0, 0], [0, -0.15, PI, 0]]) {
      const n = add(pod, 'RCS thruster (220 N)', lathe([[0.02, 0], [0.035, 0.05], [0.05, 0.1]], 12), M.bell, [x, y, 0])
      n.rotation.set(rx, 0, rz)
    }
  }
  anchor('rcs_esm', esm, polar(E.r + 0.3, PI / 6, E.y1 - 0.42))
  // 4 solar wings in an "X", each a yoke + 3 panels (~2 x 2 m) in a Z-fold [S]
  const W = E.wing
  const wings = []
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2
    const base = new T.Group(); base.name = `Solar wing ${i + 1}`; base.rotation.y = a; esm.add(base)
    // in `base` the wing grows along +z (radial), the hinge axis is x (tangent)
    add(base, 'Wing root fitting', new T.BoxGeometry(0.3, 0.3, 0.14), M.frame, [0, E.wingY, E.r + 0.07])
    const root = pivot(base, `wing${i}_root`, [0, E.wingY, E.r + 0.14], [1, 0, 0])
    const gim = pivot(root, `wing${i}_gimbal`, [0, 0, 0], [0, 0, 1])
    tube(gim, 'Wing yoke', [0, 0, 0], [0, 0, W.yoke], 0.045, M.frame, 10)
    const panels = []
    let parent = gim, z0 = W.yoke
    for (let k = 0; k < 3; k++) {
      const hinge = pivot(parent, `wing${i}_p${k}`, [0, 0, z0], [1, 0, 0])
      add(hinge, 'Solar panel (GaAs cells)', new T.BoxGeometry(W.W, 0.025, W.L - 0.03), M.cells, [0, 0.0125, W.L / 2])
      add(hinge, 'Solar panel back', new T.BoxGeometry(W.W, 0.012, W.L - 0.03), M.panelBack, [0, -0.006, W.L / 2])
      add(hinge, 'Panel hinge', new T.CylinderGeometry(0.02, 0.02, W.W * 0.9, 8).rotateZ(PI / 2), M.frame, [0, 0, 0.0])
      panels.push(hinge); parent = hinge; z0 = W.L
    }
    anchor(`wingTip${i}`, panels[2], [0, 0.06, W.L])
    // the wing-tip camera (one per wing, took the "selfies") [S]
    add(panels[2], 'Wing-tip camera', new T.BoxGeometry(0.12, 0.1, 0.1), M.engine, [0, 0.06, W.L - 0.04])
    wings.push({ base, root, gim, panels })
  }
  pivots.wings = wings
  anchor('wing', wings[0].panels[1], [0, 0.05, W.L / 2])

  // =================================================================== fairings, adapters
  const S = D.saj
  const sajs = []
  for (let i = 0; i < 3; i++) {
    const a0 = (i * 2 * PI) / 3
    const g = new T.Group(); g.name = `Fairing panel ${i + 1} (SAJ)`; root.add(g)
    const hinge = pivot(g, `saj${i}`, polar(S.r, a0 + PI / 3, S.y0), [Math.cos(a0 + PI / 3), 0, -Math.sin(a0 + PI / 3)])
    const shell = add(hinge, 'Fairing panel (SAJ, composite)', new T.CylinderGeometry(S.r, S.r, S.y1 - S.y0, 32, 1, true, a0 + 0.004, (2 * PI) / 3 - 0.008), M.saj)
    shell.position.set(-polar(S.r, a0 + PI / 3, 0)[0], (S.y1 - S.y0) / 2, -polar(S.r, a0 + PI / 3, 0)[2])
    if (i === 0) {
      const mb = onSurf(hinge, 'NASA meatball (fairing)', new T.PlaneGeometry(1.0, 1.0), M.meatball, S.r + 0.006, a0 + PI / 3 - 0.25, 1.9, 0)
      mb.position.x -= polar(S.r, a0 + PI / 3, 0)[0]; mb.position.z -= polar(S.r, a0 + PI / 3, 0)[2]
      const es = onSurf(hinge, 'ESA logo (fairing)', new T.PlaneGeometry(1.0, 0.5), M.esa, S.r + 0.006, a0 + PI / 3 + 0.25, 1.9, 0)
      es.position.x -= polar(S.r, a0 + PI / 3, 0)[0]; es.position.z -= polar(S.r, a0 + PI / 3, 0)[2]
    }
    sajs.push({ g, hinge, a: a0 + PI / 3 })
  }
  G.saj = sajs.map((s) => s.g)
  anchor('saj', sajs[0].hinge, [0, (S.y1 - S.y0) * 0.6, 0.0])
  const sa = grp('sa', 'Spacecraft adapter', root)
  add(sa, 'Spacecraft adapter cone (SA)', new T.CylinderGeometry(D.sa.r1, D.sa.r0, D.sa.y1 - D.sa.y0, 64, 1, true), M.adapter, [0, (D.sa.y0 + D.sa.y1) / 2, 0])
  tube(sa, 'SA/ESM ring', [0, D.sa.y1 - 0.03, 0], [0, D.sa.y1, 0], D.sa.r1, M.frame, 64)
  add(sa, 'SA/ESM interface ring', new T.RingGeometry(E.r - 0.05, D.sa.r1, 64).rotateX(PI / 2), M.frame, [0, D.sa.y1 - 0.004, 0]).material.side = T.DoubleSide
  anchor('sa', sa, [0, (D.sa.y0 + D.sa.y1) / 2, D.sa.r0])

  // =================================================================== the launch abort system [S]
  const L = D.las
  const las = grp('las', 'Launch abort system', root)
  {
    const og = [[2.62, 0], [2.62, 0.72], [1.06, 3.2], [0.74, 3.95], [0.56, 4.65], [0.46, L.ogive]]
    add(las, 'Ogive fairing (composite)', lathe(og, 96), M.lasWhite)
    add(las, 'Ogive inside', lathe(og.map(([r, y]) => [r - 0.02, y]), 96), M.lasInside)
    add(las, 'LAS/SM interface ring', new T.CylinderGeometry(2.63, 2.63, 0.04, 96, 1, true), M.lasWhite, [0, 0.02, 0])
    add(las, 'LAS/SM interface ring (floor)', new T.RingGeometry(D.cma.r - 0.05, 2.63, 96).rotateX(-PI / 2), M.lasInside, [0, 0.004, 0]).material.side = T.DoubleSide
    add(las, 'Ogive top cap', new T.CircleGeometry(0.46, 32).rotateX(-PI / 2), M.lasWhite, [0, L.ogive, 0])
    add(las, 'Abort motor (5.2 x 0.9 m)', new T.CylinderGeometry(0.45, 0.45, L.abort[1] - L.abort[0], 40), M.lasWhite, [0, (L.abort[0] + L.abort[1]) / 2, 0])
    add(las, 'Abort motor manifold', new T.CylinderGeometry(0.5, 0.45, L.man[1] - L.man[0], 40), M.lasWhite, [0, (L.man[0] + L.man[1]) / 2, 0])
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4
      const n = add(las, 'Abort motor nozzle (4, 1,779 kN together)', lathe([[0.1, 0], [0.16, -0.25], [0.24, -0.55]], 24), M.lasNozzle, polar(0.42, a, (L.man[0] + L.man[1]) / 2))
      n.rotation.set(0, 0, 0, 'YXZ'); n.rotation.y = a; n.rotation.x = -0.55
    }
    anchor('abort', las, polar(0.9, PI / 4, L.man[0] - 0.3))
    add(las, 'Attitude control motor', new T.CylinderGeometry(0.5, 0.5, L.acm[1] - L.acm[0], 40), M.lasWhite, [0, (L.acm[0] + L.acm[1]) / 2, 0])
    for (let i = 0; i < 8; i++) onSurf(las, 'ACM valve (8)', new T.CylinderGeometry(0.06, 0.08, 0.06, 12).rotateX(PI / 2), M.lasNozzle, 0.51, (i * PI) / 4, (L.acm[0] + L.acm[1]) / 2, 0)
    anchor('acm', las, polar(0.6, 0, (L.acm[0] + L.acm[1]) / 2))
    add(las, 'Jettison motor', new T.CylinderGeometry(0.38, 0.5, L.jet[1] - L.jet[0], 40), M.lasWhite, [0, (L.jet[0] + L.jet[1]) / 2, 0])
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2
      const n = add(las, 'Jettison motor nozzle (178 kN)', lathe([[0.05, 0], [0.08, -0.12], [0.12, -0.25]], 16), M.lasNozzle, polar(0.43, a, L.jet[0] + 0.45))
      n.rotation.set(0, 0, 0, 'YXZ'); n.rotation.y = a; n.rotation.x = -0.7
    }
    anchor('jettison', las, polar(0.55, 0, L.jet[0] + 0.45))
    add(las, 'Nose cone', lathe([[0.38, 0], [0.34, 0.5], [0.22, 1.1], [0.02, L.tip - L.jet[1]]], 32), M.lasWhite, [0, L.jet[1], 0])
    anchor('las', las, [0.6, 8, 0])
  }

  // =================================================================== the rocket below (ICPS, OSA, LVSA, core stage) [S sizes]
  const sls = grp('sls', 'SLS upper stack', root)
  const I = D.icps
  const icps = grp('icps', 'Interim Cryogenic Propulsion Stage', sls)
  add(icps, 'Orion stage adapter (OSA, 10 CubeSats)', new T.CylinderGeometry(D.osa.r, D.osa.r, D.osa.y1 - D.osa.y0, 64, 1, true), M.adapter, [0, (D.osa.y0 + D.osa.y1) / 2, 0])
  add(icps, 'OSA top ring', new T.RingGeometry(0.4, D.osa.r, 64).rotateX(-PI / 2), M.deck, [0, D.osa.y1, 0])
  add(icps, 'ICPS LH2 tank (Ø 5.1 m)', new T.CylinderGeometry(I.r, I.r, I.y1 - 0.3 - I.lh2, 64), M.icps, [0, (I.y1 - 0.3 + I.lh2) / 2, 0])
  add(icps, 'ICPS forward dome', new T.SphereGeometry(I.r, 48, 12, 0, 2 * PI, 0, PI / 2).scale(1, 0.12 / I.r * 2.5, 1), M.icps, [0, I.y1 - 0.3, 0])
  tube(icps, 'OSA/ICPS ring', [0, D.osa.y0, 0], [0, I.y1 - 0.3, 0], D.osa.r - 0.15, M.frame, 64)
  add(icps, 'ICPS LOX tank', new T.SphereGeometry(1.6, 40, 20).scale(1, 0.85, 1), M.icps, [0, I.lh2 - 1.45, 0])
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    tube(icps, 'Intertank truss', polar(I.r - 0.05, a, I.lh2), polar(1.45, a + 0.3, I.lh2 - 1.3), 0.05, M.icpsDark, 8)
  }
  add(icps, 'RL10B-2 engine', new T.CylinderGeometry(0.25, 0.35, 0.8, 24), M.engine, [0, I.lox + 0.3, 0])
  tube(icps, 'RL10 thrust frame', [0, I.lh2 - 2.7, 0], [0, I.lox + 0.7, 0], 0.3, M.icpsDark, 16)
  const rl = lathe([[0.3, 0], [0.55, -0.9], [0.85, -2.2], [1.07, I.rl10 - I.lox + 0.1]], 40)
  add(icps, 'RL10B-2 nozzle extension (110 kN)', rl, M.rl10, [0, I.lox - 0.1, 0])
  anchor('rl10', icps, [0, I.rl10 + 0.1, 0])
  anchor('icps', icps, [0, (I.y1 + I.lh2) / 2, I.r])
  const core = grp('core', 'Core stage', sls)
  // the LVSA stays on the core stage at separation [S]
  const lv = D.lvsa
  add(core, 'Launch vehicle stage adapter (LVSA)', new T.CylinderGeometry(lv.r1, lv.r0, lv.y1 - lv.y0, 64, 1, true), M.icps, [0, (lv.y0 + lv.y1) / 2, 0])
  tube(core, 'LVSA/ICPS ring', [0, lv.y1 - 0.05, 0], [0, lv.y1, 0], lv.r1 + 0.02, M.frame, 64)
  const K = D.core
  add(core, 'Core stage (foam, Ø 8.4 m)', new T.CylinderGeometry(K.r, K.r, K.L - 2.0, 96), M.foam, [0, K.y1 - (K.L - 2.0) / 2, 0])
  add(core, 'Core stage top (forward skirt)', new T.CircleGeometry(K.r, 64).rotateX(-PI / 2), M.icps, [0, K.y1, 0])
  add(core, 'Engine section', new T.CylinderGeometry(K.r, K.r - 0.3, 2.0, 64), M.icps, [0, CORE_BASE + 3.4, 0])
  add(core, 'Boat tail', new T.CircleGeometry(K.r - 0.3, 64).rotateX(PI / 2), M.deck, [0, CORE_BASE + 2.4, 0])
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const p = [sx * 1.5, CORE_BASE + 2.4, sz * 1.5]
    add(core, 'RS-25 powerhead', new T.CylinderGeometry(0.5, 0.6, 0.8, 20), M.engine, [p[0], CORE_BASE + 2.0, p[2]])
    add(core, 'RS-25 nozzle (2,279 kN vac)', lathe([[0.3, 0], [0.7, -0.5], [1.0, -1.2], [1.15, -1.6]], 32), M.rs25, [p[0], CORE_BASE + 1.6, p[2]])
  }
  anchor('core', core, [0, K.y1 - 6, K.r])
  anchor('rs25', core, [1.5, CORE_BASE, 1.5])

  // =================================================================== poses
  const k01 = (k) => Math.max(0, Math.min(1, k))
  const sm2 = (x) => { const u = k01(x); return u * u * (3 - 2 * u) }
  // wings: 0 folded flat against the ESM (pointing down), 1 straight out; the panels unfold after the root swings out
  const setWings = (k, point = 0) => {
    const e = k01(k)
    const uRoot = sm2(e / 0.45), uP = sm2((e - 0.35) / 0.65)
    const gap = 0.04
    for (const w of wings) {
      w.root.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), (1 - uRoot) * (PI / 2))
      w.gim.quaternion.setFromAxisAngle(new T.Vector3(0, 0, 1), point)
      w.panels[1].quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), (1 - uP) * PI)
      w.panels[1].position.y = (1 - uP) * gap
      w.panels[2].quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), -(1 - uP) * PI)
      w.panels[2].position.y = -(1 - uP) * gap
    }
  }
  // fairing panels: k 0 closed, 1 hinged 30° out at their foot and pushed 6 m away (the film adds more)
  const setSaj = (k) => {
    const e = k01(k)
    for (const s of sajs) {
      s.hinge.quaternion.setFromAxisAngle(V(s.hinge.userData.axis ?? [1, 0, 0]), sm2(e / 0.4) * 0.5)
      const out = sm2((e - 0.2) / 0.8) * 6
      s.g.position.set(Math.sin(s.a) * out, out * 0.3, Math.cos(s.a) * out)
      s.g.visible = e < 0.999
    }
  }
  // the LAS: k metres up (the film flies it away)
  const setLas = (k) => { las.position.y = Math.max(0, k); las.visible = k < 4000 }
  const setFbc = (k) => { fbc.position.y = k01(k) * 6; fbc.position.x = k01(k) * 2.5; fbc.rotation.z = -k01(k) * 0.8; fbc.visible = k < 0.999 }
  const setBags = (k) => { for (const b of bags) { b.scale.setScalar(Math.max(0.001, k01(k))); b.visible = k > 0.002 } }
  // the heat shield after entry: char texture swapped in at k > 0.5, darkening before
  const setChar = (k) => {
    const c = k01(k)
    M.shield.map = c > 0.5 && M.shieldChar ? M.shieldChar : M.shieldWhite
    M.shield.color.setRGB(1 - 0.55 * Math.min(1, c * 2) * (c > 0.5 ? 0 : 1), 1 - 0.6 * Math.min(1, c * 2) * (c > 0.5 ? 0 : 1), 1 - 0.65 * Math.min(1, c * 2) * (c > 0.5 ? 0 : 1))
    M.shield.needsUpdate = true
  }
  const setNozzle = (a) => { omsG.rotation.x = a }
  setWings(0); setSaj(0); setLas(0); setFbc(0); setBags(0)

  finish(root, opts.finish)
  return { root, groups: G, pivots, anchors, mat: M, dims: D, setWings, setSaj, setLas, setFbc, setBags, setChar, setNozzle }
}
