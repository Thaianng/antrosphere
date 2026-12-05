// Mariner 4 (Mariner Mars 1964, flight spacecraft MC-3), shared by Antrosphere and the teardown page (browser-safe:
// three.js only). Numbers: teardown/mariner4-shared/FACTS.md (JPL TR 32-740 / 32-813, NSSDC). Metres.
// Frame (FACTS 0a): three +y = the spacecraft's -Z (toward the Sun, "top"); +x = spacecraft +X; +z = spacecraft +Y.
// Origin: the centre of the octagon's bottom ring.
//  - octagon: magnesium, 1.384 m across the corners, 1.279 m across the flats, 0.457 m high [S/D]; flats face ±x, ±z
//    (Bays I, III, V, VII: the panel bays; Bay I on +x, counted counter-clockwise seen from the Sun: MODEL) and the four
//    diagonals (II, IV, VI, VIII). Louvers on six bays; polished aluminium shields on Bays IV and VIII (MODEL which two);
//    dark blankets on the top and bottom [S].
//  - four panels 1.814 x 0.902 m, hinged at the top edge of the panel bays, stowed folded up near-vertical, deployed
//    flat (normal to the Sun line) [S]; a 0.65 m² solar-pressure vane at each tip, folded along the panel's back for
//    launch, erected to 35 deg [S] (trapezoid 1.0 m long x 0.8 / 0.5 m: MODEL from the 6.9 m span); gas-jet manifolds at
//    the tips (4 jets on ±x, 2 on ±z) [S].
//  - HGA: elliptical dish 1.168 x 0.533 m, on-axis feed, fixed, its axis 38 deg from the roll axis [S]; on a truss over
//    the top (offset, height and clock angle: MODEL).
//  - LGA: a 0.102 m aluminium tube 2.235 m tall near the axis (0.20 m off: MODEL), a cruciform aperture under a 0.178 m
//    ground plane, two struts [S]; the magnetometer near its top, the ion chamber and Geiger counter on it [S].
//  - scan platform at the bottom centre: the TV camera (Cassegrain f/8, 305 mm), the wide-angle and narrow-angle Mars
//    sensors, aimed 120 deg from the Sun line, turning 180 deg in roll [S]; sizes MODEL.
//  - the midcourse motor in Bay VIII, thrust normal to the roll axis, jet vanes in its exhaust [S].
import * as T from 'three'
import { finish, metresTex, markPivot, markCutaway, blanketTex } from './finish.mjs'

export const M4 = {
  bus: { Rc: 0.692, Rf: 0.6395, h: 0.457 },
  panel: { L: 1.814, W: 0.902, t: 0.03, stowTilt: 0.6 * 0.0254 }, // stowed tips 0.6 in inboard of vertical [S]
  vane: { L: 1.0, w0: 0.5, w1: 0.8, tilt: 35 },
  hga: { a: 1.168, b: 0.533, depth: 0.12, tilt: 38, clock: -135, off: 0.45, y: 0.457 + 0.55 },
  lga: { r: 0.051, L: 2.235, off: 0.2, ground: 0.089 },
  scan: { cam: 120 },
}

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
function canvasTex(w, h, draw, srgb = true) {
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null
  if (!c) return null
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
/** the cells: 28,224 on 6.5 m² -> about 2 x 2 cm each, deep blue-violet, in strings with bright bus bars (the photos);
 *  one 1024 px tile = 0.45 x 0.45 m */
function cellMap() {
  return metresTex(canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#5d6270'; g.fillRect(0, 0, w, h)
    const n = 22, c = w / n, r = rng(64)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = r()
      g.fillStyle = k < 0.33 ? '#232a5c' : k < 0.66 ? '#262d63' : '#202656'
      g.fillRect(x * c + 2.5, y * c + 2.5, c - 5, c - 5)
      g.fillStyle = 'rgba(160,170,210,.10)'; g.fillRect(x * c + 2.5, y * c + 2.5, c - 5, 3)
      g.fillStyle = 'rgba(200,205,215,.55)'
      for (let i = 1; i < 4; i++) g.fillRect(x * c + 2.5, y * c + (i * c) / 4, c - 5, 0.8)
    }
    g.fillStyle = 'rgba(215,220,226,.9)'
    for (let x = 0; x < n; x += 11) g.fillRect(x * c - 1, 0, 3, h)
  }), 0.45)
}
/** louvers: polished blades in a frame, ~6 cm pitch, a tile = 0.36 m */
function louverMap() {
  return metresTex(canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#4c5258'; g.fillRect(0, 0, w, h)
    const n = 6, p = h / n
    for (let i = 0; i < n; i++) {
      const y = i * p + p * 0.1
      const gr = g.createLinearGradient(0, y, 0, y + p * 0.8); gr.addColorStop(0, '#f4f6f8'); gr.addColorStop(0.5, '#c6ccd2'); gr.addColorStop(1, '#7f878f')
      g.fillStyle = gr; g.fillRect(14, y, w - 28, p * 0.8)
    }
    g.fillStyle = '#2b2f33'; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h)
  }), 0.36)
}

export const M4_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const kind = (m, k) => { m.userData.kind = k; return m }
  const dark = typeof document !== 'undefined' ? blanketTex({ base: '#2a2b2e', seed: 41, tileM: 0.6, tape: false }) : null
  return {
    shield: kind(std('Polished aluminium shield', 0xdfe3e7, 0.3, 0.95), 'brushed'),
    louver: std('Louvers (polished blades)', 0xffffff, 0.2, 0.9, { map: louverMap() }),
    blanket: std('Dark thermal blanket', dark ? 0xffffff : 0x2a2b2e, 0.85, 0.05, { map: dark, side: T.DoubleSide }),
    mg: std('Magnesium structure (painted)', 0xcfd0cc, 0.5, 0.2),
    cells: kind(std('Solar cells', 0xffffff, 0.28, 0.45, { map: cellMap() }), 'paint'),
    panelBack: std('Panel back (white paint)', 0xe6e5df, 0.6, 0.0),
    frame: std('Panel frame (aluminium)', 0xc4c8cc, 0.35, 0.85),
    vane: kind(std('Solar vane (aluminised sheet)', 0xcfd3d8, 0.5, 0.65, { side: T.DoubleSide }), null),
    white: std('White paint', 0xeeede8, 0.5, 0.02, { side: T.DoubleSide }),
    dishBack: std('Dish back (honeycomb, light grey)', 0xd6d6d2, 0.6, 0.05, { side: T.DoubleSide }),
    alu: std('Aluminium', 0xbfc3c7, 0.32, 0.9, { side: T.DoubleSide }),
    tube: std('LGA tube (bare aluminium)', 0xc9cdd1, 0.28, 0.95),
    black: std('Black hardware', 0x222326, 0.55, 0.3),
    gold: std('Gold-plated parts', 0xd4a548, 0.25, 1.0),
    nozzle: std('Motor nozzle', 0x5a5650, 0.4, 0.8, { side: T.DoubleSide }),
    lens: std('Optics', 0x0b0e14, 0.06, 0.6),
    ti: std('Tank (titanium)', 0x9a9fa5, 0.32, 0.85),
    box: std('Electronics chassis (gold iridite)', 0xb59a5a, 0.4, 0.7),
    tape: std('Tape transport', 0x3b3d41, 0.45, 0.4),
    reel: std('Tape (oxide brown)', 0x4a3424, 0.5, 0.1),
    battery: std('Battery (Ag-Zn)', 0x6b6f75, 0.5, 0.4),
  }
}

/**
 * returns {root, groups:{core, wings, hga, lga, scan, motor}, parts, anchors, mat,
 *          setPanels(k 0 stowed .. 1 deployed), setVanes(deg), setScan(deg), section planes are the page's}
 */
export function buildMariner4(opts = {}) {
  const M = opts.mat ?? M4_MAT()
  const root = new T.Group(); root.name = 'Mariner 4'
  const G = {}
  for (const k of ['core', 'wings', 'hga', 'lga', 'scan', 'motor']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 8) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const P = {}
  const { Rc, Rf, h } = M4.bus
  const side = 2 * Rc * Math.sin(Math.PI / 8) // 0.53 m
  // bay k (0..7) faces azimuth k * 45 deg from +x, counter-clockwise seen from +y (Bay I = k 0 on +x)
  const bayDir = (k) => { const a = (k * Math.PI) / 4; return [Math.cos(a), -Math.sin(a)] } // (x, z): ccw from above
  const bayName = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']

  // ============================================================ the octagon
  {
    const g = G.core
    // the frame: an octagonal prism shell (corners on the 45/2-deg lines so the flats face the bays)
    const ring = (y, name) => {
      const geo = new T.TorusGeometry(Rc - 0.012, 0.014, 6, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 8)
      add(g, name, geo, M.mg, [0, y, 0])
    }
    ring(0.012, 'Bottom ring (magnesium)')
    ring(h - 0.012, 'Top ring (magnesium)')
    for (let k = 0; k < 8; k++) {
      const [dx, dz] = bayDir(k)
      const a = Math.atan2(dz, dx)
      // corner posts
      const ca = a + Math.PI / 8
      tube(g, 'Corner longeron', [Math.cos(ca) * (Rc - 0.015), 0.01, Math.sin(ca) * (Rc - 0.015)], [Math.cos(ca) * (Rc - 0.015), h - 0.01, Math.sin(ca) * (Rc - 0.015)], 0.016, M.mg, 6)
      // the bay face: louvers on six bays, polished shields on IV and VIII (MODEL which), the motor's face on VIII
      const shield = k === 3 || k === 7
      const face = add(g, shield ? `Bay ${bayName[k]} shield` : `Bay ${bayName[k]} louvers`, new T.PlaneGeometry(side - 0.03, h - 0.03), shield ? M.shield : M.louver, [dx * (Rf + 0.004), h / 2, dz * (Rf + 0.004)])
      face.lookAt(dx * 5, h / 2, dz * 5)
      face.userData.bay = k
      // the chassis inside (cutaway): six standard 6 x 6 in sub-chassis stacks; Bay V with the battery inboard
      if (k !== 7) {
        const box = add(g, `Bay ${bayName[k]} electronics`, new T.BoxGeometry(side * 0.82, h * 0.78, 0.2), k === 4 ? M.battery : M.box, [dx * (Rf - 0.13), h / 2, dz * (Rf - 0.13)])
        box.lookAt(dx * 5, h / 2, dz * 5)
        markCutaway(box)
      }
    }
    // top and bottom blankets (an octagon ring each; the centre left open for the scan-platform drive tube)
    const oct = (r0, y, up, name) => {
      const geo = new T.RingGeometry(r0, Rc, 8, 1, Math.PI / 8).rotateX(up ? -Math.PI / 2 : Math.PI / 2)
      add(g, name, geo, M.blanket, [0, y, 0])
    }
    oct(0.08, h + 0.004, true, 'Top blanket')
    oct(0.08, -0.004, false, 'Bottom blanket')
    // the tape recorder (Bay III side, RF + video storage: MODEL bay): an endless-loop transport, two drums
    const tr = new T.Group(); tr.name = 'Tape recorder'; g.add(tr)
    const [tx, tz] = bayDir(2)
    tr.position.set(tx * 0.26, h * 0.5, tz * 0.26); tr.lookAt(tx * 5, h * 0.5, tz * 5)
    markCutaway(add(tr, 'Tape recorder case', new T.BoxGeometry(0.3, 0.3, 0.1), M.tape))
    for (const s of [-1, 1]) markCutaway(add(tr, 'Tape loop drum', new T.CylinderGeometry(0.06, 0.06, 0.04, 24).rotateX(Math.PI / 2), M.reel, [s * 0.075, 0.02, 0.07]))
    anchor('tape', tr, 0, 0.1, 0.1)
    // the two attitude-gas spheres (9 in, 2.5 lb N2 each) inside the octagon
    for (const s of [-1, 1]) markCutaway(add(g, 'Nitrogen sphere (9 in)', new T.SphereGeometry(0.114, 24, 12), M.ti, [s * 0.2, h * 0.5, 0.18]))
    for (const s of [-1, 1]) markCutaway(add(g, 'Sphere mount', new T.CylinderGeometry(0.02, 0.03, h * 0.5 - 0.114 + 0.01, 10), M.mg, [s * 0.2, (h * 0.5 - 0.114) / 2, 0.18]))
    anchor('n2', g, 0.2, h * 0.5 + 0.1, 0.18)
    anchor('bus', g, Rf * 0.7, h * 0.85, Rf * 0.7)
    anchor('louver', g, Rf, h * 0.55, 0.0)
    // Sun sensors on pedestals (Bays II and VI), Canopus sensor under Bay VIII
    for (const k of [1, 5]) {
      const [dx, dz] = bayDir(k)
      add(g, 'Sun sensor pedestal', new T.CylinderGeometry(0.018, 0.025, 0.16, 10), M.mg, [dx * 0.55, h + 0.08, dz * 0.55])
      add(g, 'Primary Sun sensor', new T.BoxGeometry(0.06, 0.04, 0.06), M.black, [dx * 0.55, h + 0.18, dz * 0.55])
      if (k === 5) add(g, 'Earth detector', new T.BoxGeometry(0.04, 0.035, 0.035), M.black, [dx * 0.55 + 0.04, h + 0.12, dz * 0.55])
    }
    {
      const [dx, dz] = bayDir(7)
      add(g, 'Canopus star sensor', new T.BoxGeometry(0.18, 0.1, 0.12), M.black, [dx * 0.48, -0.054, dz * 0.48]).lookAt(dx * 5, -0.054, dz * 5)
      add(g, 'Canopus sensor optics', new T.CircleGeometry(0.035, 20), M.lens, [dx * 0.542, -0.054, dz * 0.542]).lookAt(dx * 5, -0.054, dz * 5)
      anchor('canopus', g, dx * 0.5, -0.08, dz * 0.5)
    }
    // the solar plasma probe (a Faraday cup on the sunward rim) and the cosmic-dust plate (positions MODEL)
    {
      const [dx, dz] = bayDir(3)
      const cup = add(g, 'Solar plasma probe (Faraday cup)', new T.CylinderGeometry(0.05, 0.06, 0.08, 20), M.alu, [dx * 0.5, h + 0.08, dz * 0.5])
      cup.rotation.z = 0.17
      add(g, 'Plasma probe stand', new T.CylinderGeometry(0.015, 0.02, 0.04, 8), M.mg, [dx * 0.5, h + 0.02, dz * 0.5])
      anchor('plasma', g, dx * 0.5, h + 0.13, dz * 0.5)
      const [ex, ez] = bayDir(4)
      const dust = add(g, 'Cosmic-dust detector', new T.BoxGeometry(0.22, 0.16, 0.02), M.gold, [ex * (Rf + 0.02), h * 0.5, ez * (Rf + 0.02)])
      dust.lookAt(ex * 5, h * 0.5, ez * 5)
      anchor('dust', g, ex * (Rf + 0.03), h * 0.5, ez * (Rf + 0.03))
      const [fx, fz] = bayDir(6)
      const crt = add(g, 'Cosmic-ray telescope', new T.CylinderGeometry(0.04, 0.04, 0.16, 16), M.gold, [fx * (Rf + 0.06), h * 0.3, fz * (Rf + 0.06)])
      crt.rotation.x = Math.PI / 2; crt.lookAt(fx * 5, h * 0.3, fz * 5); crt.rotateX(Math.PI / 2)
      add(g, 'Trapped-radiation detector', new T.BoxGeometry(0.1, 0.08, 0.06), M.gold, [fx * (Rf + 0.03), h * 0.72, fz * (Rf + 0.03)]).lookAt(fx * 5, h * 0.72, fz * 5)
      anchor('crt', g, fx * (Rf + 0.12), h * 0.3, fz * (Rf + 0.12))
    }
  }

  // ============================================================ the four panels and vanes
  {
    const { L, W, t } = M4.panel
    const { L: VL, w0, w1 } = M4.vane
    P.panels = []
    for (let i = 0; i < 4; i++) {
      const k = i * 2 // Bays I, III, V, VII
      const [dx, dz] = bayDir(k)
      const az = Math.atan2(-dz, dx) // rotation.y that turns +x onto the bay direction
      const base = new T.Group(); base.name = `Panel ${bayName[k]} mount`; base.position.set(dx * Rf, h, dz * Rf); base.rotation.y = az; G.wings.add(base)
      // the hinge: two clevises on the top ring
      for (const s of [-1, 1]) add(base, 'Panel hinge clevis', new T.BoxGeometry(0.05, 0.05, 0.05), M.mg, [0.0, 0.0, s * W * 0.35])
      const hinge = new T.Group(); hinge.name = `Panel ${bayName[k]}`; hinge.position.set(0.02, 0.0, 0); base.add(hinge)
      markPivot(hinge, `panel_${bayName[k]}`)
      // the panel lies along +x of its hinge (radial), cells on +y (toward the Sun)
      add(hinge, 'Panel frame', new T.BoxGeometry(L, t, W), M.frame, [L / 2 + 0.02, 0, 0])
      add(hinge, 'Solar cells', new T.PlaneGeometry(L - 0.04, W - 0.04).rotateX(-Math.PI / 2), M.cells, [L / 2 + 0.02, t / 2 + 0.002, 0])
      add(hinge, 'Panel back', new T.PlaneGeometry(L - 0.04, W - 0.04).rotateX(Math.PI / 2), M.panelBack, [L / 2 + 0.02, -t / 2 - 0.002, 0])
      // spars underneath (the gas line runs along one)
      for (const s of [-1, 1]) add(hinge, 'Panel spar', new T.BoxGeometry(L, 0.04, 0.03), M.mg, [L / 2 + 0.02, -t / 2 - 0.02, s * W * 0.3])
      tube(hinge, 'Gas line', [0.05, -t / 2 - 0.045, W * 0.3], [L, -t / 2 - 0.045, W * 0.3], 0.006, M.alu, 6)
      // the cruise damper strut from the bottom of the bay to under the panel
      // (drawn as a link to the octagon's bottom corner region; it follows the panel only approximately when stowed)
      // gas-jet manifold at the tip: 4 jets on the ±x panels (roll + yaw), 2 on the ±z panels (pitch)
      const tip = new T.Group(); tip.name = 'Tip manifold'; tip.position.set(L + 0.03, 0, 0); hinge.add(tip)
      add(tip, 'Jet manifold', new T.BoxGeometry(0.06, 0.06, 0.22), M.alu)
      const nj = i % 2 === 0 ? 4 : 2
      for (let j = 0; j < nj; j++) {
        const zz = (j - (nj - 1) / 2) * 0.07
        const up = j % 2 === 0 ? 1 : -1
        add(tip, 'Cold-gas jet', new T.CylinderGeometry(0.006, 0.012, 0.03, 10), M.nozzle, [0.0, up * 0.045, zz]).rotation.x = up > 0 ? 0 : Math.PI
      }
      // the vane: hinged at the tip, a trapezoid (inner edge 0.5 m, outer 0.8 m, 1.0 m long), its inboard corners
      // tapered away from the jets; erected to 35 deg toward the Sun side (MODEL direction)
      const vh = new T.Group(); vh.name = `Vane ${bayName[k]}`; vh.position.set(0.05, -0.02, 0); tip.add(vh)
      markPivot(vh, `vane_${bayName[k]}`)
      const sh = new T.Shape()
      sh.moveTo(0.06, -w0 / 2); sh.lineTo(VL, -w1 / 2); sh.lineTo(VL, w1 / 2); sh.lineTo(0.06, w0 / 2); sh.lineTo(0.06, -w0 / 2)
      add(vh, 'Solar pressure vane (0.65 m²)', new T.ShapeGeometry(sh).rotateX(Math.PI / 2), M.vane, [0, 0, 0])
      // its frame tubes
      tube(vh, 'Vane frame', [0.0, 0, 0], [VL, 0, 0], 0.008, M.alu, 6)
      tube(vh, 'Vane frame', [VL, 0, -w1 / 2], [VL, 0, w1 / 2], 0.006, M.alu, 6)
      tube(vh, 'Vane frame', [0.06, 0, -w0 / 2], [VL, 0, -w1 / 2], 0.006, M.alu, 6)
      tube(vh, 'Vane frame', [0.06, 0, w0 / 2], [VL, 0, w1 / 2], 0.006, M.alu, 6)
      tube(vh, 'Vane frame', [0.06, 0, -w0 / 2], [0.06, 0, w0 / 2], 0.006, M.alu, 6)
      add(vh, 'Vane actuator', new T.CylinderGeometry(0.02, 0.02, 0.08, 12).rotateX(Math.PI / 2), M.black, [0, 0, 0])
      if (i === 0) { anchor('panel', hinge, L * 0.55, 0.02, W * 0.25); anchor('vane', vh, VL * 0.7, 0.0, 0.1); anchor('jets', tip, 0, 0.05, 0.1) }
      P.panels.push({ base, hinge, vh })
    }
  }

  // ============================================================ HGA (elliptical dish) on its truss
  {
    const g = G.hga
    const { a, b, depth, tilt, clock, off, y } = M4.hga
    // the dish: a paraboloid sector, elliptical rim a x b, built in its own frame (+y = boresight)
    const dish = new T.Group(); dish.name = 'HGA'; g.add(dish)
    const ca = (clock * Math.PI) / 180
    dish.position.set(Math.cos(ca) * off, y, -Math.sin(ca) * off)
    // tilt the boresight 38 deg from +y toward the clock direction
    const bore = new T.Vector3(Math.cos(ca) * Math.sin((tilt * Math.PI) / 180), Math.cos((tilt * Math.PI) / 180), -Math.sin(ca) * Math.sin((tilt * Math.PI) / 180))
    dish.quaternion.setFromUnitVectors(Y, bore)
    dish.rotateY(ca) // long axis across the clock direction (MODEL)
    const nu = 40, nv = 14
    const pos = [], idx = []
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const th = (i / nu) * Math.PI * 2, rr = j / nv
      const x = (a / 2) * rr * Math.cos(th), z = (b / 2) * rr * Math.sin(th)
      pos.push(x, depth * rr * rr, z)
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = j * (nu + 1) + i; idx.push(p, p + nu + 1, p + 1, p + 1, p + nu + 1, p + nu + 2) }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals()
    add(dish, 'HGA dish (front)', geo, M.white)
    const back = add(dish, 'HGA dish (back)', geo.clone(), M.dishBack, [0, -0.012, 0])
    back.geometry.index.array.reverse?.()
    // the rim
    const rim = []
    for (let i = 0; i <= 64; i++) { const th = (i / 64) * Math.PI * 2; rim.push(new T.Vector3((a / 2) * Math.cos(th), depth, (b / 2) * Math.sin(th))) }
    add(dish, 'HGA rim', new T.TubeGeometry(new T.CatmullRomCurve3(rim, true), 96, 0.01, 6, true), M.alu)
    // the on-axis feed on three legs
    const fy = (a / 2) ** 2 / (4 * depth) * 0.36
    add(dish, 'HGA feed', new T.CylinderGeometry(0.035, 0.045, 0.1, 16), M.black, [0, fy, 0])
    for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2; tube(dish, 'Feed leg', [Math.cos(t) * a * 0.35, depth * 0.49, Math.sin(t) * b * 0.35], [0, fy - 0.04, 0], 0.006, M.alu, 6) }
    tube(dish, 'Feed waveguide', [0, 0.0, 0], [0, fy - 0.05, 0], 0.012, M.alu, 8)
    anchor('hga', dish, a * 0.32, depth * 0.6, 0)
    // the support truss: three legs from the dish back to the octagon's top ring (3 points [S])
    dish.updateMatrix()
    const toBus = [[0.42, 0.38], [0.0, -0.6], [-0.55, 0.15]]
    const backPts = [[a * 0.28, 0], [-a * 0.18, b * 0.2], [-a * 0.18, -b * 0.2]]
    for (let i = 0; i < 3; i++) {
      const pb = new T.Vector3(backPts[i][0], -0.015 + depth * ((backPts[i][0] / (a / 2)) ** 2 + (backPts[i][1] / (b / 2)) ** 2), backPts[i][1]).applyMatrix4(dish.matrix)
      // the nearest top-ring point in the dish's quarter
      const ang = Math.atan2(pb.z, pb.x) + (toBus[i][0] - 0.0) * 0.4
      const rb = Rc * 0.86
      tube(g, 'HGA support truss', [Math.cos(ang) * rb, h + 0.005, Math.sin(ang) * rb], pb.toArray(), 0.012, M.mg, 6)
    }
    P.hga = dish
    P.hgaBore = bore
  }

  // ============================================================ LGA mast with the magnetometer and the ion chamber
  {
    const g = G.lga
    const { r, L, off, ground } = M4.lga
    const x0 = -off * 0.7, z0 = off * 0.7
    add(g, 'Low-gain antenna tube (waveguide + mast)', new T.CylinderGeometry(r, r, L, 24), M.tube, [x0, h + L / 2, z0])
    add(g, 'LGA base flange', new T.CylinderGeometry(r * 1.8, r * 2.2, 0.04, 20), M.mg, [x0, h + 0.02, z0])
    // the crimped cruciform top and its 7 in ground plane
    add(g, 'LGA ground plane', new T.CylinderGeometry(ground, ground, 0.006, 32), M.alu, [x0, h + L - 0.05, z0])
    for (const q of [0, Math.PI / 2]) add(g, 'LGA cruciform aperture', new T.BoxGeometry(0.1, 0.06, 0.012), M.tube, [x0, h + L - 0.02, z0]).rotation.y = q
    // the struts at a quarter height: one to an octagon corner, one to the superstructure (90 deg apart)
    const yb = h + L * 0.25
    for (const ca of [(3 * Math.PI) / 8 + Math.PI / 2, (5 * Math.PI) / 8 + Math.PI]) tube(g, 'LGA damped strut', [x0 + Math.cos(ca) * r, yb, z0 - Math.sin(ca) * r], [Math.cos(ca) * Rc * 0.95, h + 0.01, -Math.sin(ca) * Rc * 0.95], 0.01, M.alu, 6)
    // helium magnetometer near the top, ion chamber + GM tube on the waveguide
    add(g, 'Helium magnetometer', new T.SphereGeometry(0.07, 24, 12), M.white, [x0 + 0.11, h + L - 0.32, z0])
    add(g, 'Magnetometer arm', new T.BoxGeometry(0.05, 0.03, 0.03), M.alu, [x0 + 0.055 + 0.0, h + L - 0.32, z0])
    add(g, 'Ionization chamber', new T.SphereGeometry(0.06, 20, 12), M.gold, [x0 - 0.1, h + L * 0.55, z0])
    add(g, 'Ion chamber mount', new T.BoxGeometry(0.05, 0.03, 0.03), M.alu, [x0 - 0.05, h + L * 0.55, z0])
    add(g, 'Geiger counter', new T.CylinderGeometry(0.018, 0.018, 0.12, 12), M.gold, [x0, h + L * 0.55 - 0.03, z0 + 0.07])
    add(g, 'GM tube clamp', new T.BoxGeometry(0.03, 0.03, 0.03), M.alu, [x0, h + L * 0.55 - 0.03, z0 + 0.045])
    anchor('lga', g, x0, h + L - 0.02, z0)
    anchor('mag', g, x0 + 0.16, h + L - 0.32, z0)
    anchor('ion', g, x0 - 0.15, h + L * 0.55, z0)
    P.lgaTop = [x0, h + L, z0]
  }

  // ============================================================ the scan platform and the TV camera
  {
    const g = G.scan
    add(g, 'Scan drive tube', new T.CylinderGeometry(0.035, 0.035, h + 0.08, 16), M.alu, [0, h / 2 - 0.02, 0])
    add(g, 'Scan platform bearing', new T.CylinderGeometry(0.09, 0.11, 0.05, 24), M.mg, [0, -0.04, 0])
    const plat = new T.Group(); plat.name = 'Scan platform'; plat.position.set(0, -0.07, 0); g.add(plat)
    markPivot(plat, 'scan_platform')
    add(plat, 'Platform arm', new T.BoxGeometry(0.34, 0.03, 0.12), M.mg, [0.12, -0.01, 0])
    // the instruments' common axis: 120 deg from the Sun line (+y), i.e. 30 deg below the panel plane, along +x of the platform
    const cant = ((M4.scan.cam - 90) * Math.PI) / 180
    const inst = new T.Group(); inst.name = 'Instrument bracket'; inst.position.set(0.18, -0.07, 0); inst.rotation.z = -cant; plat.add(inst)
    add(inst, 'Bracket', new T.BoxGeometry(0.05, 0.08, 0.2), M.mg, [-0.06, 0.04, 0])
    const cam = add(inst, 'TV camera (Cassegrain f/8, 305 mm)', new T.CylinderGeometry(0.05, 0.05, 0.34, 24).rotateZ(-Math.PI / 2), M.white, [0.08, 0, 0])
    add(inst, 'Camera sunshade', new T.CylinderGeometry(0.058, 0.052, 0.08, 24, 1, true).rotateZ(-Math.PI / 2), M.black, [0.28, 0, 0])
    add(inst, 'Camera aperture', new T.CircleGeometry(0.045, 24).rotateY(Math.PI / 2), M.lens, [0.25, 0, 0])
    add(inst, 'Shutter / filter wheel housing', new T.CylinderGeometry(0.065, 0.065, 0.04, 24).rotateZ(-Math.PI / 2), M.black, [-0.07, 0, 0])
    add(inst, 'Narrow-angle Mars gate', new T.CylinderGeometry(0.018, 0.018, 0.18, 12).rotateZ(-Math.PI / 2), M.black, [0.06, 0.07, 0.04])
    add(inst, 'Wide-angle acquisition sensor', new T.CylinderGeometry(0.022, 0.022, 0.12, 12).rotateZ(-Math.PI / 2), M.black, [0.03, 0.07, -0.05])
    add(inst, 'Thermal simulator', new T.BoxGeometry(0.06, 0.05, 0.05), M.gold, [-0.02, -0.06, 0.07])
    void cam
    anchor('camera', inst, 0.2, 0.05, 0)
    anchor('gate', inst, 0.12, 0.08, 0.04)
    P.scan = plat
    P.camAxis = inst
  }

  // ============================================================ the midcourse motor (Bay VIII)
  {
    const g = G.motor
    const [dx, dz] = bayDir(7)
    const m = new T.Group(); m.name = 'Midcourse propulsion'; m.position.set(dx * 0.32, h * 0.5, dz * 0.32); m.lookAt(dx * 5, h * 0.5, dz * 5); g.add(m)
    // hydrazine tank (a bladdered sphere, ≈0.3 m: MODEL), the N2O4 start cartridge, the 50 lbf chamber, the jet vanes
    markCutaway(add(m, 'Hydrazine tank', new T.SphereGeometry(0.15, 24, 12), M.ti, [0, 0, -0.08]))
    markCutaway(add(m, 'N2O4 starting cartridge', new T.CylinderGeometry(0.03, 0.03, 0.14, 12), M.alu, [0.12, -0.08, -0.05]))
    add(m, 'Propellant valve block', new T.BoxGeometry(0.06, 0.06, 0.05), M.alu, [0, 0, 0.085])
    add(m, 'Motor chamber', new T.CylinderGeometry(0.04, 0.04, 0.12, 16).rotateX(Math.PI / 2), M.nozzle, [0, 0, 0.15])
    const noz = add(m, 'Motor nozzle (50 lbf)', new T.CylinderGeometry(0.03, 0.075, 0.12, 24, 1, true).rotateX(Math.PI / 2), M.nozzle, [0, 0, 0.27])
    void noz
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2
      add(m, 'Jet vane', new T.BoxGeometry(0.008, 0.05, 0.05), M.black, [Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.34]).rotation.z = a
    }
    add(m, 'Jet vane ring', new T.TorusGeometry(0.075, 0.006, 6, 24), M.alu, [0, 0, 0.33])
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; tube(m, 'Vane ring strut', [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.25], [Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.33], 0.004, M.alu, 6) }
    anchor('motor', m, 0, 0.06, 0.3)
    anchor('tank', m, 0, 0.1, -0.08)
    P.motor = m
  }

  // ------------------------------------------------------------ controls
  /** k: 0 stowed (folded up beside the LGA, tips 0.6 in inboard of vertical), 1 deployed flat */
  const stowAng = Math.PI / 2 + Math.atan2(M4.panel.stowTilt, M4.panel.L)
  const setPanels = (k = 1) => { for (const p of P.panels) p.hinge.rotation.z = stowAng * (1 - k) }
  /** the vanes: 0 = folded under the panel (along its back), 1 = erected to 35 deg */
  const setVanes = (k = 1) => {
    for (const p of P.panels) p.vh.rotation.z = -Math.PI + (Math.PI - (M4.vane.tilt * Math.PI) / 180) * k
  }
  /** the scan platform's roll (deg) */
  const setScan = (deg = 0) => { P.scan.rotation.y = (deg * Math.PI) / 180 }
  setPanels(1); setVanes(1); setScan(0)
  finish(root, opts.finish)
  return { root, groups: G, parts: P, anchors, mat: M, setPanels, setVanes, setScan }
}
