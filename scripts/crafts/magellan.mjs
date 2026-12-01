// Magellan (Venus Radar Mapper, 1989-94), shared by Antrosphere and the teardown page (browser-safe: three.js only).
// Numbers: teardown/magellan-shared/FACTS.md. Metres.
// Frame (FACTS 0a): +y = the spacecraft's +Z (the stack axis; the HGA's boresight; thrust direction), origin at the
// bottom of the Star 48B nozzle exit; the solar-array axis along ±x (MODEL); the altimeter horn on the -z side of the
// forward equipment module (MODEL azimuth), canted 25 deg off +y toward -z (MODEL: a fan beam that keeps a part on
// nadir while the HGA looks 13-47 deg off it).
// Stack, bottom -> top: Star 48B (≈1.24 m x ≈2.0 m [E]) in its support truss; the propulsion module (graphite-epoxy
// truss, four outrigger booms on a ≈4.4 m circle [E], each with a rocket engine module of 2 x 445 N + 1 x 22 N + 3 x
// 0.9 N); the 10-sided Voyager-spare bus (0.424 m high, ≈2.0 m across, the hydrazine sphere ≈0.71 m in its middle);
// the forward equipment module (1.7 x 1.0 x 1.3 m, louvers on two sides, the star-scanner barrel); the 3.7 m Voyager-
// spare dish, white; the LGA on struts above its centre. Two 2.5 x 2.5 m arrays on arms, 10 m tip to tip.
import * as T from 'three'
import { finish, blanketTex, metresTex, markPivot, markCutaway } from './finish.mjs'

export const MGN = {
  srm: { r: 0.62, y0: 0.0, y1: 2.0 },
  prop: { y0: 2.0, y1: 2.55, remR: 2.2 },
  bus: { R: 1.0, y0: 2.55, y1: 2.974 },
  fem: { w: 1.7, d: 1.0, h: 1.3, y0: 2.974 },
  hga: { D: 3.7, depth: 0.55, y0: 4.3 },
  lga: { y: 5.35 },
  panel: { s: 2.5, armR: 2.5, y: 2.78 },
  alta: { len: 1.5, w: 0.6, h: 0.3, cant: 25 },
}

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
function canvasTex(w, h, draw, srgb = true, rep = [1, 1]) {
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null
  if (!c) return null
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(...rep)
  t.anisotropy = 8
  return t
}
/** Astroquartz blanket: off-white cloth with stitched quilting and soft creases */
function quartzMap() {
  if (typeof document !== 'undefined') return blanketTex({ base: '#e9e3d4', seed: 17, tileM: 1.1 })
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e9e3d4'; g.fillRect(0, 0, w, h)
    const r = rng(17)
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,250' : '150,140,120'},${0.04 + 0.06 * r()})`; g.fillRect(r() * w, r() * h, 6 + r() * 60, 1 + r() * 3) }
    g.strokeStyle = 'rgba(120,110,95,.35)'; g.lineWidth = 1.5
    for (let x = 32; x < w; x += 64) for (let y = 0; y < h; y += 8) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 4); g.stroke() }
    for (let y = 32; y < h; y += 64) for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y); g.stroke() }
  }, true, [2, 2])
}
/** the arrays: dark blue cells (2 x 2 cm) with light mirror strips (≈35 % of the front: a 8.75 cm strip every 25 cm);
 *  one 1024 px tile = 0.5 m, a metres texture on uv1 (the panel frame is its own mesh) */
function arrayMap() {
  return metresTex(canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#16233f'; g.fillRect(0, 0, w, h)
    const c = w / 25 // 2 cm cells
    for (let y = 0; y < h; y += c) for (let x = 0; x < w; x += c) { g.fillStyle = (Math.round(x / c) + Math.round(y / c)) % 2 ? '#1d2e55' : '#1a2a4c'; g.fillRect(x + 2, y + 2, c - 4, c - 4) }
    for (let i = 0; i < 2; i++) { const x = i * (w / 2) + 10; g.fillStyle = '#c9d2dc'; g.fillRect(x, 0, w * 0.175, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 12, 0, 10, h) }
  }, true), 0.5)
}
/** thermal-control louvers: polished blades ~9 cm apart in a frame; one 1024 px tile = 0.45 m */
function louverMap() {
  return metresTex(canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#5c636b'; g.fillRect(0, 0, w, h)
    const n = 5, p = h / n
    for (let i = 0; i < n; i++) { const y = i * p + p * 0.12; const gr = g.createLinearGradient(0, y, 0, y + p * 0.76); gr.addColorStop(0, '#f2f5f8'); gr.addColorStop(1, '#8d969f'); g.fillStyle = gr; g.fillRect(0, y, w, p * 0.76) }
    g.fillStyle = 'rgba(40,44,48,.8)'; g.fillRect(w / 2 - 6, 0, 12, h) // the blade shaft bearing line
  }, true), 0.45)
}

export const MGN_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const kind = (m, k) => { m.userData.kind = k; return m } // relief kind for finish() (cells: a faint orange-peel, not cloth)
  return {
    white: std('White paint (GSFC inorganic)', 0xeeece6, 0.55, 0.05, { side: T.DoubleSide }),
    dishBack: std('Dish back (graphite-epoxy)', 0xd9d6cf, 0.6, 0.1, { side: T.DoubleSide }),
    quartz: std('Astroquartz blanket', 0xffffff, 0.92, 0.0, { map: quartzMap(), side: T.DoubleSide }),
    louver: std('Louvers (mirror covers)', 0xffffff, 0.18, 0.9, { map: louverMap() }),
    alu: std('Aluminium', 0xb8bcc0, 0.35, 0.85, { side: T.DoubleSide }),
    truss: std('Graphite-epoxy truss (white)', 0xe7e5df, 0.5, 0.1),
    ti: std('Titanium fittings', 0x8f949a, 0.35, 0.85),
    cells: kind(std('Solar array front', 0xffffff, 0.3, 0.55, { map: arrayMap(), side: T.FrontSide }), 'paint'),
    mirror: std('Solar array back (mirrors)', 0xdfe6ec, 0.08, 1.0, { side: T.FrontSide }),
    black: std('Black hardware', 0x26282c, 0.55, 0.3),
    nozzle: std('Nozzle', 0x55524e, 0.45, 0.8, { side: T.DoubleSide }),
    carbon: std('Carbon-phenolic nozzle', 0x2b2a29, 0.7, 0.2, { side: T.DoubleSide }),
    srm: std('Star 48B case (blanketed)', 0xffffff, 0.9, 0.0, { map: quartzMap() }),
    gold: std('Gold foil', 0xc9a24a, 0.35, 0.9, { side: T.DoubleSide }),
    lens: std('Star scanner optics', 0x0a0d12, 0.08, 0.6),
  }
}

/**
 * returns {root, groups:{core, hga, panels:[L,R], srm, rems}, parts, anchors, mat,
 *          setPanels(degL, degR), setSrm(k), setHga(open)}
 */
export function buildMagellan(opts = {}) {
  const M = opts.mat ?? MGN_MAT()
  const root = new T.Group(); root.name = 'Magellan'
  const G = {}
  for (const k of ['core', 'hga', 'srm', 'rems', 'alta']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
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

  // ============================================================ Star 48B and its support (jettisoned after VOI)
  {
    const g = G.srm
    const { r, y0, y1 } = MGN.srm
    const cy = y0 + 0.5 + (y1 - y0 - 0.5) / 2
    const case_ = add(g, 'Star 48B case', new T.SphereGeometry(r, 48, 24), M.srm, [0, cy, 0])
    case_.scale.set(1, (y1 - y0 - 0.5) / (2 * r), 1)
    const prof = [new T.Vector2(0.17, 0.52), new T.Vector2(0.2, 0.42), new T.Vector2(0.28, 0.25), new T.Vector2(0.36, 0.08), new T.Vector2(0.4, 0.0)]
    add(g, 'Star 48B nozzle (carbon-phenolic)', new T.LatheGeometry(prof, 40), M.carbon)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      tube(g, 'SRM support strut', [Math.cos(a) * r * 0.75, y1 - 0.15, Math.sin(a) * r * 0.75], [Math.cos(a + 0.3) * 0.95, MGN.prop.y0 + 0.05, Math.sin(a + 0.3) * 0.95], 0.025, M.truss)
    }
    anchor('srm', g, r * 0.9, cy, r * 0.3)
    anchor('nozzle', g, 0.35, 0.15, 0.1)
  }

  // ============================================================ propulsion module: truss, booms, four REMs
  {
    const g = G.rems
    const { y0, y1, remR } = MGN.prop
    // the ring truss under the bus
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, b = ((i + 1) / 10) * Math.PI * 2
      tube(g, 'Propulsion truss', [Math.cos(a) * 0.95, y0, Math.sin(a) * 0.95], [Math.cos(b) * 0.95, y1, Math.sin(b) * 0.95], 0.03, M.truss)
      tube(g, 'Propulsion truss', [Math.cos(b) * 0.95, y0, Math.sin(b) * 0.95], [Math.cos(a) * 0.95, y1, Math.sin(a) * 0.95], 0.03, M.truss)
    }
    add(g, 'Truss ring', new T.TorusGeometry(0.95, 0.03, 8, 40).rotateX(Math.PI / 2), M.ti, [0, y0, 0])
    P.remTips = []
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i / 4) * Math.PI * 2
      const tip = [Math.cos(a) * remR, y0 + 0.2, Math.sin(a) * remR]
      tube(g, 'Outrigger boom', [Math.cos(a) * 0.95, y1, Math.sin(a) * 0.95], tip, 0.04, M.truss)
      tube(g, 'Outrigger boom', [Math.cos(a) * 0.95, y0, Math.sin(a) * 0.95], tip, 0.03, M.truss)
      const rem = new T.Group(); rem.name = 'Rocket engine module'; rem.position.set(...tip); rem.rotation.y = -a; g.add(rem)
      add(rem, 'REM housing', new T.BoxGeometry(0.28, 0.22, 0.24), M.quartz)
      for (const s of [-1, 1]) add(rem, '445 N thruster', new T.CylinderGeometry(0.035, 0.07, 0.2, 20, 1, true), M.nozzle, [0.0, -0.2, s * 0.07])
      add(rem, '22 N roll thruster', new T.CylinderGeometry(0.015, 0.035, 0.08, 14, 1, true).rotateX(Math.PI / 2), M.nozzle, [0.08, 0, 0.15])
      for (let k = 0; k < 3; k++) add(rem, '0.9 N thruster', new T.CylinderGeometry(0.008, 0.016, 0.04, 10, 1, true), M.nozzle, [0.12, -0.12, -0.06 + k * 0.06])
      P.remTips.push(rem)
      if (i === 0) anchor('rem', rem, 0, 0, 0)
    }
    // hydrazine sphere in the bus's middle (titanium, ≈0.71 m)
    markCutaway(add(G.core, 'Hydrazine tank (titanium)', new T.SphereGeometry(0.355, 32, 16), M.ti, [0, (MGN.bus.y0 + MGN.bus.y1) / 2 + 0.05, 0]))
    anchor('tank', G.core, 0.1, (MGN.bus.y0 + MGN.bus.y1) / 2 + 0.3, 0.2)
  }

  // ============================================================ the 10-sided bus (Voyager spare)
  {
    const g = G.core
    const { R, y0, y1 } = MGN.bus
    const h = y1 - y0
    add(g, 'Equipment bus (10 bays, Voyager spare)', new T.CylinderGeometry(R, R, h, 10, 1, true), M.quartz, [0, y0 + h / 2, 0])
    add(g, 'Bus top deck', new T.RingGeometry(0.38, R, 10, 1).rotateX(-Math.PI / 2), M.alu, [0, y1, 0])
    add(g, 'Bus bottom deck', new T.RingGeometry(0.38, R, 10, 1).rotateX(Math.PI / 2), M.alu, [0, y0, 0])
    // a few bays with louvers / gold faces
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 10
      const fx = Math.cos(a) * R * Math.cos(Math.PI / 10), fz = Math.sin(a) * R * Math.cos(Math.PI / 10)
      if (i % 3 === 0) {
        const m = add(g, 'Bay louvers', new T.PlaneGeometry(0.46, 0.32), M.louver, [fx * 1.01, y0 + h / 2, fz * 1.01])
        m.lookAt(fx * 3, y0 + h / 2, fz * 3)
      }
    }
    // MGA: a cone horn on the top deck beside the FEM (Mariner 9 spare); it stood inside the FEM box before
    const mga = add(g, 'Medium-gain antenna (cone, Mariner 9 spare)', new T.ConeGeometry(0.16, 0.42, 24, 1, true), M.white, [0.55, y1 + 0.24, 0.74])
    mga.rotation.z = Math.PI
    mga.rotation.x = -0.25
    add(g, 'MGA mount', new T.CylinderGeometry(0.03, 0.05, 0.08, 16), M.alu, [0.55, y1 + 0.04, 0.73])
    anchor('mga', g, 0.55, y1 + 0.35, 0.74)
    anchor('bus', g, R, y0 + h / 2, 0.2)
  }

  // ============================================================ forward equipment module (radar, wheels, gyros)
  {
    const g = G.core
    const { w, d, h, y0 } = MGN.fem
    add(g, 'Forward equipment module', new T.BoxGeometry(w, h, d), M.quartz, [0, y0 + h / 2, 0])
    for (const s of [-1, 1]) {
      const m = add(g, 'FEM louvers', new T.PlaneGeometry(d * 0.8, h * 0.75), M.louver, [s * (w / 2 + 0.006), y0 + h / 2, 0])
      m.rotation.y = s * Math.PI / 2
    }
    // star scanner barrel (+z side)
    const ss = add(g, 'Star scanner', new T.CylinderGeometry(0.09, 0.09, 0.45, 24), M.black, [0.45, y0 + h * 0.62, d / 2 + 0.2])
    ss.rotation.x = Math.PI / 2
    add(g, 'Star scanner optics', new T.CircleGeometry(0.075, 24), M.lens, [0.45, y0 + h * 0.62, d / 2 + 0.43])
    anchor('star', g, 0.45, y0 + h * 0.62, d / 2 + 0.4)
    // radar electronics shown through the cut: a rack inside the FEM
    markCutaway(add(g, 'Radar electronics (Hughes, 154 kg)', new T.BoxGeometry(1.5, 0.9, 0.3), M.black, [0, y0 + h / 2, -0.15]))
    // the three wheels sit on a mounting plate bolted to the FEM floor
    markCutaway(add(g, 'Wheel mounting plate', new T.BoxGeometry(1.5, 0.03, 0.42), M.alu, [0, y0 + 0.185, 0.22]))
    for (let i = 0; i < 3; i++) markCutaway(add(g, 'Reaction wheel', new T.CylinderGeometry(0.18, 0.18, 0.1, 28), M.alu, [-0.5 + i * 0.5, y0 + 0.25, 0.22]))
    for (const sx of [-0.7, 0.7]) markCutaway(add(g, 'Wheel plate leg', new T.BoxGeometry(0.04, 0.17, 0.04), M.alu, [sx, y0 + 0.085, 0.22]))
    anchor('fem', g, w / 2, y0 + h * 0.4, d / 2)
    anchor('radar', g, 0.2, y0 + h / 2, -0.1)
  }

  // ============================================================ altimeter horn (ALTA)
  {
    const g = G.alta
    const { len, w, h, cant } = MGN.alta
    const pivot = new T.Group(); pivot.name = 'ALTA'; pivot.position.set(-0.35, MGN.fem.y0 + MGN.fem.h * 0.55, -MGN.fem.d / 2 - 0.12); pivot.rotation.x = -(cant * Math.PI) / 180; g.add(pivot)
    // a rectangular horn flaring from 0.12 x 0.08 to 0.6 x 0.3 along +y
    const geo = new T.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2 * 0.18, len, 4, 1, true)
    geo.rotateY(Math.PI / 4)
    const horn = add(pivot, 'Altimeter horn (1.5 m, 0.6 x 0.3 m aperture)', geo, M.white, [0, len / 2, 0])
    horn.scale.set(w, 1, h)
    anchor('alta', pivot, w / 2, len * 0.8, 0)
    P.alta = pivot
    // the horn's bracket: from the FEM's -z face out to the horn's throat
    add(g, 'ALTA mounting bracket', new T.BoxGeometry(0.2, 0.12, 0.16), M.alu, [-0.35, MGN.fem.y0 + MGN.fem.h * 0.55, -MGN.fem.d / 2 - 0.07])
  }

  // ============================================================ the HGA (3.7 m, Voyager spare) and the LGA
  {
    const g = G.hga
    const { D, depth, y0 } = MGN.hga
    const R = D / 2
    const f = (R * R) / (4 * depth)
    const pts = []; for (let i = 0; i <= 24; i++) { const rr = (R * i) / 24; pts.push(new T.Vector2(rr, (rr * rr) / (4 * f))) }
    add(g, 'HGA 3.7 m (front, white)', new T.LatheGeometry(pts, 72), M.white, [0, y0, 0])
    const back = add(g, 'HGA back', new T.LatheGeometry(pts.map((p) => new T.Vector2(p.x, p.y - 0.02)), 72), M.dishBack, [0, y0, 0])
    back.material = M.dishBack
    add(g, 'HGA rim', new T.TorusGeometry(R, 0.025, 8, 96).rotateX(Math.PI / 2), M.white, [0, y0 + depth, 0])
    // back ribs down to the FEM top
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      tube(g, 'HGA back strut', [Math.cos(a) * 0.5, MGN.fem.y0 + MGN.fem.h, Math.sin(a) * 0.4], [Math.cos(a) * R * 0.75, y0 + depth * 0.56 - 0.02, Math.sin(a) * R * 0.75], 0.022, M.truss)
    }
    // the feed + subreflector of the Voyager dish, the LGA on its strut platform
    add(g, 'Feed horn', new T.CylinderGeometry(0.11, 0.16, 0.55, 24), M.white, [0, y0 + 0.27, 0])
    // the dish's hub ring seats on the FEM's top through a short adapter
    add(g, 'HGA hub adapter', new T.CylinderGeometry(0.42, 0.48, y0 - (MGN.fem.y0 + MGN.fem.h) + 0.02, 32), M.alu, [0, (y0 + MGN.fem.y0 + MGN.fem.h) / 2, 0])
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4
      tube(g, 'Subreflector strut', [Math.cos(a) * R * 0.62, y0 + depth * 0.4, Math.sin(a) * R * 0.62], [Math.cos(a) * 0.2, MGN.lga.y - 0.12, Math.sin(a) * 0.2], 0.018, M.truss)
    }
    add(g, 'Subreflector', new T.CylinderGeometry(0.28, 0.24, 0.06, 32), M.white, [0, MGN.lga.y - 0.12, 0])
    add(g, 'Low-gain antenna', new T.CylinderGeometry(0.07, 0.1, 0.22, 20), M.white, [0, MGN.lga.y + 0.02, 0])
    anchor('hga', g, R * 0.75, y0 + depth * 0.7, R * 0.3)
    anchor('lga', g, 0.05, MGN.lga.y + 0.1, 0)
  }

  // ============================================================ the two arrays (2.5 x 2.5 m) on arms along ±x
  {
    const { s, armR, y } = MGN.panel
    P.panels = [1, -1].map((side) => {
      const g = new T.Group(); g.name = side > 0 ? 'Array +x' : 'Array -x'; g.position.set(side * MGN.bus.R, y, 0); root.add(g)
      tube(g, 'Array arm', [0, 0, 0], [side * armR, 0, 0], 0.035, M.truss)
      const rot = new T.Group(); rot.name = 'Array drive'; rot.position.set(side * armR, 0, 0); g.add(rot); markPivot(rot, `array_${side > 0 ? '+x' : '-x'}`)
      add(rot, 'Array drive housing', new T.CylinderGeometry(0.07, 0.07, 0.16, 16).rotateZ(Math.PI / 2), M.quartz, [0, 0, 0])
      // the panel: cells on +z (facing the Sun in the default attitude), mirrors on -z
      add(rot, 'Solar array 2.5 x 2.5 m', new T.PlaneGeometry(s, s), M.cells, [side * (0.08 + s / 2), 0, 0.012])
      add(rot, 'Array back (mirrors)', new T.PlaneGeometry(s, s).rotateY(Math.PI), M.mirror, [side * (0.08 + s / 2), 0, -0.012])
      add(rot, 'Panel frame', new T.BoxGeometry(s + 0.04, s + 0.04, 0.02), M.alu, [side * (0.08 + s / 2), 0, 0]).scale.set(1, 1, 0.5)
      add(rot, 'Sun sensor', new T.BoxGeometry(0.07, 0.05, 0.05), M.black, [side * (0.08 + s), 0, 0.04])
      if (side > 0) anchor('panel', rot, 0.08 + s * 0.7, s * 0.3, 0.02)
      return { g, rot }
    })
  }

  // ------------------------------------------------------------ controls
  /** each array turns about its arm (x): 0 = cells facing +z */
  const setPanels = (degL = 0, degR = degL) => {
    P.panels[0].rot.rotation.x = (degL * Math.PI) / 180
    P.panels[1].rot.rotation.x = (degR * Math.PI) / 180
  }
  /** the Star 48B: 1 attached, then 0..-1 drifting away down (k < 0 = metres below) */
  const setSrm = (attached = true, drop = 0) => { G.srm.visible = attached || drop > 0; G.srm.position.y = -drop }
  // the Star 48B and its support truss come away at the truss's upper fittings under the propulsion module
  markPivot(G.srm, 'SRM_separation', [0, MGN.prop.y0, 0], [0, -1, 0])
  setPanels(0)
  setSrm(true)
  finish(root, opts.finish)
  return { root, groups: G, parts: P, anchors, mat: M, setPanels, setSrm }
}
