// Viking Lander (VL-1, Viking 1, landed 20 July 1976), shared by the teardown page (browser-safe: three.js only).
// Numbers: teardown/viking1-shared/FACTS.md ([S] sourced, [D] derived, [E] estimate, MODEL = a modelling choice). Metres.
// Frame (FACTS 0a, MODEL): origin on the ground plane under the body centre, +y up. Leg 1 at azimuth 0 on +z, Legs 2
// and 3 at 120 and 240 deg (azimuth measured from +z toward +x). The sampler and both cameras on the long face between
// Legs 2 and 3 (azimuth 180, -z) [S NSSDC / CR Fig. VI-17]; the meteorology mast near Leg 1; the RTG wind covers on the
// two other long faces (60 and 300 deg), one each side [S].
//  - body: a six-sided aluminium base, alternate sides 1.09 m and 0.56 m [S]: an equilateral triangle of side
//    1.09 + 2 x 0.56 = 2.21 m with its corners cut [D] - the same 2.21 m as the footpad triangle [S], so each pad sits
//    under the corner its leg comes from [D]. 0.46 m thick (MODEL), underside 0.22 m above the ground [S].
//  - three legs: a main strut with the crushable shock absorber, its housing standing above the deck, and an A-frame
//    to the footpad [S]; pads 0.305 m [E] on a 1.276 m circle [D]; setLegs(0 stowed .. 1 deployed).
//  - three terminal descent engines with 18 small nozzles each [S] under the long faces (placement MODEL), 4 roll
//    engines [S], 2 spherical hydrazine tanks [S] (0.48 m: MODEL from 84 kg of hydrazine [D]).
//  - two SNAP-19 RTGs under finned wind covers [S] (sizes MODEL); 2.5 ft HGA [E] on a two-axis mast; UHF turnstile
//    over a ground-plane grid [S]; S-band low-gain antenna [S].
//  - two facsimile cameras 1.3 m above the ground, 0.8 m apart [S], turrets on posts; the 3 m furlable sampler boom [S]
//    with its collector head; the meteorology boom (deployed after landing) [S]; inside (cutaway): GCMS, the biology
//    processor, XRFS, the GCSC computers, the tape recorder, 4 NiCd batteries [S]; the XRFS funnel on the deck [S].
// buildVikingLander(opts) -> {root, groups, parts, anchors, mat, setLegs, setHga, setMeteo, setBoom, setCam, dims}
import * as T from 'three'
import { finish, metresTex, markCutaway, blanketTex, foilTex } from './finish.mjs'

const PI = Math.PI
const D2R = PI / 180
export const VK = {
  body: { side: 2.21, cut: 0.56, y0: 0.22, h: 0.46 }, // [D triangle, S cut/long sides, S clearance, MODEL h]
  pad: { R: 1.276, d: 0.305, y: 0.03 }, // [D circle, E pad]
  leg: { strutTop: 1.02, strutR: 0.84, house: 0.065 }, // MODEL
  cam: { y: 1.3, sep: 0.8, r: 0.115, h: 0.34 }, // [S height and spacing, MODEL turret]
  hga: { D: 0.76, mast: 1.45 }, // [E dish, MODEL mast; top ~2.0 m S]
  boom: { L: 3.05, r: 0.022 }, // [S 10 ft]
  tank: { R: 0.24 }, // MODEL [D 84 kg hydrazine + ullage]
}
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const hasDOM = () => typeof document !== 'undefined'
const az = (a, r = 1) => [Math.sin(a * D2R) * r, Math.cos(a * D2R) * r] // (x, z) at azimuth a

function canvasTex(w, h, draw) {
  if (!hasDOM()) return null
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
/** the ground-plane grid under the UHF turnstile, a tile = 0.3 m */
function gridTex() {
  return metresTex(canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h)
    g.strokeStyle = '#d8d9d6'; g.lineWidth = 7
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 8); g.lineTo(w, i * h / 8); g.stroke() }
  }), 0.3)
}
/** the RTG wind cover: ribbed dark grey, a tile = 0.4 m */
function ribTex() {
  return metresTex(canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5a5c60'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 8; i++) {
      const x = (i + 0.5) * w / 8
      const gr = g.createLinearGradient(x - 18, 0, x + 18, 0)
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,.25)'); gr.addColorStop(0.55, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = gr; g.fillRect(x - 18, 0, 36, h)
    }
  }), 0.4)
}

export const VK_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const kind = (m, k) => { m.userData.kind = k; return m }
  const tan = hasDOM() ? blanketTex({ base: '#cdb68a', seed: 17, tileM: 0.7 }) : null
  const white = hasDOM() ? blanketTex({ base: '#e8e6df', seed: 23, tileM: 0.9, tape: false }) : null
  const foil = hasDOM() ? foilTex({ base: '#c79a45', seed: 9, tileM: 0.9, facets: 380, contrast: 0.7 }) : null
  return {
    body: std('Body side blanket (gold-tinted)', tan ? 0xffffff : 0xcdb68a, 0.62, 0.25, { map: tan, side: T.DoubleSide }),
    deck: std('Top deck (white paint)', white ? 0xffffff : 0xe8e6df, 0.55, 0.02, { map: white, side: T.DoubleSide }),
    under: std('Underside blanket', 0x8d8a84, 0.8, 0.1, { side: T.DoubleSide }),
    alu: std('Aluminium structure', 0xc4c8cc, 0.34, 0.85),
    strut: std('Leg strut (aluminium)', 0xc9cdd1, 0.3, 0.9),
    house: std('Shock absorber housing (white paint)', 0xe6e5e0, 0.45, 0.05),
    pad: std('Footpad (aluminium)', 0xb7b9b6, 0.42, 0.75, { side: T.DoubleSide }),
    rtg: std('RTG wind cover', 0xffffff, 0.6, 0.35, { map: ribTex(), side: T.DoubleSide }),
    rtgCore: std('SNAP-19 RTG fins (black)', 0x26272a, 0.5, 0.4),
    pu: std('Plutonium heat source (glowing)', 0xff7a2a, 0.6, 0.0, { emissive: 0xff5a10, emissiveIntensity: 0.5 }),
    dish: std('HGA dish (white paint)', 0xefeeea, 0.5, 0.02, { side: T.DoubleSide }),
    dishBack: std('HGA dish back (honeycomb)', 0xd2d1cc, 0.6, 0.05, { side: T.DoubleSide }),
    grid: std('UHF ground-plane grid', 0xffffff, 0.4, 0.8, { map: gridTex(), transparent: true, alphaTest: 0.4, side: T.DoubleSide }),
    camera: std('Camera housing (light grey paint)', 0xcfcec8, 0.5, 0.05),
    window: std('Camera window (glass)', 0x0b0f16, 0.05, 0.6),
    boom: kind(std('Sampler boom (furlable steel tube)', 0xdfe2e6, 0.16, 1.0), null),
    head: std('Collector head (aluminium)', 0x9fa3a6, 0.4, 0.8),
    gold: std('Gold foil insulation', foil ? 0xffffff : 0xc79a45, 0.3, 1.0, { map: foil }),
    box: std('Instrument box (grey paint)', 0x8e9196, 0.5, 0.2),
    darkBox: std('Black electronics box', 0x2b2d31, 0.55, 0.3),
    tank: std('Propellant tank (titanium)', 0xa1a6ab, 0.3, 0.85),
    nozzle: std('Engine nozzle (dark metal)', 0x4b4844, 0.45, 0.8, { side: T.DoubleSide }),
    engine: std('Engine body (aluminium)', 0x9ea2a6, 0.4, 0.8),
    harness: std('Orange wiring harness', 0xa8481c, 0.65, 0.05),
    black: std('Black hardware', 0x202124, 0.55, 0.3),
    battery: std('NiCd battery case', 0x5d6066, 0.5, 0.4),
    flag: std('Flag and bicentennial plate (paint)', 0xffffff, 0.5, 0.05, { map: flagTex() }),
    target: std('Camera test chart (colour patches)', 0xffffff, 0.6, 0.0, { map: chartTex() }),
  }
}
function flagTex() {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h)
    const fw = w * 0.52, fh = h * 0.78, ox = 6, oy = 8
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f5f5f5' : '#b5283a'; g.fillRect(ox, oy + i * fh / 13, fw, fh / 13 + 0.5) }
    g.fillStyle = '#2b3a78'; g.fillRect(ox, oy, fw * 0.42, fh * 7 / 13)
    g.fillStyle = '#ddd'; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) g.fillRect(ox + 4 + x * 8, oy + 4 + y * 8, 2, 2)
    g.fillStyle = '#7a1f2a'; g.font = 'bold 18px sans-serif'; g.fillText('1776', w * 0.62, h * 0.38); g.fillText('1976', w * 0.62, h * 0.72)
  })
}
function chartTex() {
  return canvasTex(256, 128, (g, w, h) => {
    const cols = ['#202020', '#5a5a5a', '#9a9a9a', '#e6e6e6', '#b02a2a', '#2a8a3a', '#2a4ab0', '#d8c030', '#c05a20', '#40a0a0', '#8a3a9a', '#f0f0f0']
    cols.forEach((c, i) => { g.fillStyle = c; g.fillRect((i % 6) * w / 6, Math.floor(i / 6) * h / 2, w / 6, h / 2) })
  })
}

/**
 * returns {root, groups:{core, legs, power, comms, cameras, sampler, meteo, descent, science}, parts, anchors, mat,
 *          setLegs(k), setHga(k, azDeg, elDeg), setMeteo(k), setBoom(ext m, azDeg, elDeg, scoop 0..1), setCam(i, azDeg), dims}
 */
export function buildVikingLander(opts = {}) {
  const M = opts.mat ?? VK_MAT()
  const root = new T.Group(); root.name = 'Viking Lander 1'
  const G = {}
  for (const k of ['core', 'legs', 'power', 'comms', 'cameras', 'sampler', 'meteo', 'descent', 'science']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  /** re-aim an existing unit cylinder (height 1) between two points */
  const aim = (m, a, b) => {
    const d = b.clone().sub(a), L = d.length()
    m.position.copy(a).add(b).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize())
    m.scale.set(1, L, 1)
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const P = {}
  const { side, cut, y0, h } = VK.body
  const y1 = y0 + h
  const Rt = side / Math.sqrt(3) // 1.276: triangle corner radius [D]
  // hexagon vertices: two on each triangle edge, `cut` from each corner; leg k's corner at azimuth 120k
  const corner = (k) => { const [x, z] = az(k * 120, Rt); return new T.Vector2(x, z) }
  const hex = []
  for (let k = 0; k < 3; k++) {
    const c = corner(k), n = corner(k + 1)
    const e = n.clone().sub(c).normalize()
    hex.push(c.clone().addScaledVector(e, cut), n.clone().addScaledVector(e, -cut))
  }
  // hex[2k+1] -> hex[2k+2] is the short face at corner k+1; hex[2k] -> hex[2k+1] a long face (azimuth 60 + 120k)
  const rShort = Rt - cut * Math.sqrt(3) / 2 // 0.791 [D]
  const rLong = side / (2 * Math.sqrt(3)) // 0.638 [D]

  // ============================================================ the body
  {
    const g = G.core
    const shape = new T.Shape(hex.map((p) => new T.Vector2(p.x, -p.y)))
    const slab = (y, t, mat, name) => {
      const geo = new T.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false }).rotateX(-PI / 2)
      return add(g, name, geo, mat, [0, y, 0])
    }
    slab(y1 - 0.025, 0.025, M.deck, 'Top deck plate (white paint)')
    slab(y0, 0.02, M.under, 'Bottom plate (underside blanket)')
    // the six side faces: blanket panels (the cut ones open in the section)
    for (let i = 0; i < 6; i++) {
      const a = hex[i], b = hex[(i + 1) % 6]
      const L = a.distanceTo(b)
      const mid = a.clone().add(b).multiplyScalar(0.5)
      const nrm = mid.clone().normalize()
      const f = add(g, i % 2 ? `Short face (Leg ${((i + 1) / 2) % 3 + 1}) blanket` : `Long face blanket`, new T.PlaneGeometry(L, h - 0.03), M.body, [mid.x + nrm.x * 0.004, y0 + h / 2, mid.y + nrm.y * 0.004])
      f.lookAt(mid.x * 5, y0 + h / 2, mid.y * 5)
      // the frame rails along the top and bottom edges
      for (const yy of [y0 + 0.012, y1 - 0.012]) tube(g, 'Body frame rail (aluminium)', [a.x, yy, a.y], [b.x, yy, b.y], 0.014, M.alu, 8)
    }
    for (const p of hex) tube(g, 'Body corner post (aluminium)', [p.x, y0, p.y], [p.x, y1, p.y], 0.018, M.alu, 8)
    anchor('body', g, 0, y0 + h * 0.6, rLong)
    // deck equipment (positions MODEL): the XRFS funnel, the seismometer, the biology PDA cover, the flag plate, a test chart
    add(g, 'XRFS sample funnel', new T.CylinderGeometry(0.09, 0.03, 0.12, 24, 1, true), M.alu, [0.12, y1 + 0.06, -0.38])
    add(g, 'XRFS funnel cap ring', new T.TorusGeometry(0.09, 0.008, 6, 24).rotateX(PI / 2), M.alu, [0.12, y1 + 0.12, -0.38])
    anchor('xrfs', g, 0.12, y1 + 0.1, -0.38)
    add(g, 'Seismometer (3-axis)', new T.BoxGeometry(0.16, 0.12, 0.16), M.gold, [-0.42, y1 + 0.06, 0.12])
    anchor('seis', g, -0.42, y1 + 0.12, 0.12)
    add(g, 'Biology processor cover (PDA)', new T.BoxGeometry(0.22, 0.05, 0.18), M.deck, [-0.12, y1 + 0.025, -0.3])
    add(g, 'GCMS inlet (oven hopper)', new T.CylinderGeometry(0.05, 0.03, 0.08, 16, 1, true), M.alu, [-0.12, y1 + 0.09, -0.3])
    add(g, 'GCMS hopper base', new T.CylinderGeometry(0.035, 0.035, 0.04, 12), M.alu, [-0.12, y1 + 0.03, -0.3])
    const fl = add(g, 'Flag and bicentennial plate (paint)', new T.PlaneGeometry(0.26, 0.13), M.flag)
    {
      const [x, z] = az(60, rLong + 0.006)
      fl.position.set(x, y0 + 0.12, z); fl.lookAt(x * 5, y0 + 0.12, z * 5)
      fl.position.x += Math.cos(60 * D2R) * 0.22; fl.position.z -= Math.sin(60 * D2R) * 0.22
    }
    const ch = add(g, 'Camera test chart (colour patches)', new T.PlaneGeometry(0.16, 0.08), M.target)
    ch.position.set(0, y1 + 0.004, -0.05); ch.rotation.x = -PI / 2
    // harness runs over the deck
    for (const [a, b] of [[[0.3, y1 + 0.01, 0.2], [-0.2, y1 + 0.01, 0.35]], [[-0.4, y1 + 0.01, -0.1], [0.05, y1 + 0.01, -0.45]]]) tube(g, 'Orange wiring harness', a, b, 0.012, M.harness, 6)
  }

  // ============================================================ inside (cutaway): the science and the avionics
  {
    const g = G.science
    const yc = y0 + 0.02
    const box = (name, w, hh, d, mat, x, z, rot = 0) => { const m = add(g, name, new T.BoxGeometry(w, hh, d), mat, [x, yc + hh / 2, z]); m.rotation.y = rot; markCutaway(m); return m }
    box('GCMS (gas chromatograph mass spectrometer)', 0.34, 0.3, 0.26, M.gold, -0.12, -0.22)
    anchor('gcms', g, -0.12, yc + 0.3, -0.22)
    box('Biology instrument (3 experiments)', 0.3, 0.38, 0.3, M.box, 0.25, -0.18)
    anchor('bio', g, 0.25, yc + 0.38, -0.18)
    box('XRFS electronics', 0.16, 0.16, 0.16, M.darkBox, 0.12, -0.42)
    box('GCSC computer A', 0.27, 0.27, 0.4, M.darkBox, -0.3, 0.25, 0.3)
    box('GCSC computer B', 0.27, 0.27, 0.4, M.darkBox, 0.0, 0.32, 0.3)
    anchor('gcsc', g, -0.15, yc + 0.27, 0.3)
    box('Tape recorder (40 Mbit)', 0.24, 0.16, 0.2, M.box, 0.32, 0.22)
    anchor('tape', g, 0.32, yc + 0.16, 0.22)
    for (let i = 0; i < 4; i++) box('NiCd battery (8 A·h)', 0.12, 0.2, 0.18, M.battery, -0.48 + (i % 2) * 0.14, -0.02 + Math.floor(i / 2) * 0.2)
    anchor('batt', g, -0.41, yc + 0.2, 0.08)
    box('Radio (S-band transponder + TWTA)', 0.22, 0.14, 0.18, M.gold, 0.45, -0.02)
    box('UHF relay transmitter', 0.16, 0.12, 0.14, M.gold, 0.28, 0.02)
  }

  // ============================================================ the legs (setLegs swings each A-frame about its body hinge)
  const legs = []
  {
    const g = G.legs
    const { R, d: pd, y: py } = VK.pad
    for (let k = 0; k < 3; k++) {
      const A = k * 120
      const [ox, oz] = az(A), [tx, tz] = [Math.cos(A * D2R), -Math.sin(A * D2R)] // outward, tangent
      // A-frame hinge: the bottom corners of the short face
      const ha = hex[(2 * k + 5) % 6], hb = hex[(2 * k) % 6] // the two vertices either side of corner k
      const hinge = new T.Vector3((ha.x + hb.x) / 2, y0, (ha.y + hb.y) / 2)
      const piv = new T.Group(); piv.name = `Leg ${k + 1} hinge`; piv.position.copy(hinge); g.add(piv)
      const padAt = new T.Vector3(ox * R, py, oz * R).sub(hinge) // deployed, in the hinge frame
      // the footpad: a shallow dish with a rim lip and a ring of rivets (the first picture), on a ball joint
      const pad = new T.Group(); pad.name = `Footpad ${k + 1}`; pad.position.copy(padAt); piv.add(pad)
      const prof = [[0, 0], [pd * 0.42, 0.004], [pd * 0.48, 0.03], [pd * 0.5, 0.05], [pd * 0.52, 0.052]].map(([r, y]) => new T.Vector2(r, y))
      add(pad, 'Footpad dish (aluminium)', new T.LatheGeometry(prof, 40), M.pad, [0, -py + 0.002, 0])
      add(pad, 'Footpad ball joint', new T.SphereGeometry(0.035, 16, 10), M.strut, [0, 0.04, 0])
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2
        add(pad, 'Footpad rivet', new T.SphereGeometry(0.006, 6, 4), M.pad, [Math.cos(a) * pd * 0.4, -py + 0.008, Math.sin(a) * pd * 0.4])
      }
      // the A-frame: from the two hinge corners to the knee over the pad
      const knee = padAt.clone().add(new T.Vector3(0, 0.07, 0))
      for (const hv of [ha, hb]) {
        const a = new T.Vector3(hv.x, y0, hv.y).sub(hinge)
        tube(piv, 'A-frame strut (aluminium)', a.toArray(), knee.toArray(), 0.022, M.strut, 10)
      }
      // the main strut: from its housing on the deck corner down to the knee (re-aimed every pose; it telescopes)
      const top = new T.Vector3(ox * VK.leg.strutR, VK.leg.strutTop, oz * VK.leg.strutR)
      const housing = tube(g, `Leg ${k + 1} shock absorber housing (white paint)`, [ox * VK.leg.strutR, y1 - 0.05, oz * VK.leg.strutR], [ox * VK.leg.strutR, VK.leg.strutTop + 0.08, oz * VK.leg.strutR], VK.leg.house, M.house, 16)
      add(g, 'Shock absorber cap', new T.SphereGeometry(VK.leg.house, 16, 8, 0, PI * 2, 0, PI / 2), M.house, [ox * VK.leg.strutR, VK.leg.strutTop + 0.08, oz * VK.leg.strutR])
      tube(g, 'Housing bracket (aluminium)', [ox * (rShort - 0.01), y1 - 0.02, oz * (rShort - 0.01)], [ox * VK.leg.strutR, y1 + 0.06, oz * VK.leg.strutR], 0.02, M.alu, 8)
      const strut = add(g, `Leg ${k + 1} main strut (crushable shock absorber)`, new T.CylinderGeometry(0.03, 0.03, 1, 12), M.strut)
      const rod = add(g, `Leg ${k + 1} strut piston`, new T.CylinderGeometry(0.02, 0.02, 1, 10), M.strut)
      legs.push({ piv, pad, knee, top, tangent: new T.Vector3(tx, 0, tz), strut, rod, hinge })
      anchor(`leg${k + 1}`, g, ox * 0.95, 0.6, oz * 0.95)
      anchor(`pad${k + 1}`, pad, 0, 0.06, 0)
    }
  }
  const _kw = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3()
  /** k 0 = stowed (pads swung up and in for the aeroshell), 1 = deployed and locked */
  const setLegs = (k = 1) => {
    for (const L of legs) {
      L.piv.quaternion.setFromAxisAngle(L.tangent, (1 - k) * 58 * D2R)
      L.piv.updateMatrix()
      _kw.copy(L.knee).applyMatrix4(L.piv.matrix)
      // the strut runs from the housing's foot to the knee: outer tube from the top, the piston the rest of the way
      _a.copy(L.top).setY(y1 + 0.02)
      const d = _kw.clone().sub(_a), len = d.length()
      _b.copy(_a).addScaledVector(d, Math.min(0.55, len * 0.6) / len)
      aim(L.strut, _a, _b)
      aim(L.rod, _b, _kw)
    }
  }

  // ============================================================ terminal descent: 3 engines, 4 roll engines, 2 tanks
  const engines = []
  {
    const g = G.descent
    for (let k = 0; k < 3; k++) {
      const A = 60 + k * 120
      if (A === 180) { /* the camera face: this engine sits a little in, under the sampler */ }
      const [ox, oz] = az(A, rLong - 0.16)
      const e = new T.Group(); e.name = `Terminal descent engine ${k + 1}`; e.position.set(ox, y0, oz)
      e.rotation.y = A * D2R
      g.add(e)
      add(e, 'TD engine body (aluminium)', new T.BoxGeometry(0.26, 0.08, 0.16), M.engine, [0, -0.04, 0])
      add(e, 'TD engine valve block', new T.BoxGeometry(0.1, 0.06, 0.08), M.darkBox, [0, 0.0, -0.1])
      // 18 nozzles in a 6 x 3 grid, spread to protect the site [S]
      const head = new T.Group(); head.name = 'TD engine nozzle head'; head.position.set(0, -0.08, 0); head.rotation.x = 10 * D2R; e.add(head)
      for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
        const n = add(head, 'TD engine nozzle (one of 18)', new T.CylinderGeometry(0.009, 0.016, 0.045, 10, 1, true), M.nozzle, [(i - 2.5) * 0.04, -0.022, (j - 1) * 0.045])
        n.userData.nozzle = true
      }
      const ex = anchor(`eng${k + 1}`, head, 0, -0.05, 0)
      engines.push({ group: e, head, exit: ex })
    }
    for (let k = 0; k < 4; k++) {
      const A = 30 + k * 90 + (k > 1 ? 30 : 0)
      const [ox, oz] = az(A, rShort * 0.82)
      const r = add(g, 'Roll engine', new T.CylinderGeometry(0.012, 0.022, 0.05, 10, 1, true), M.nozzle, [ox, y0 - 0.025, oz])
      r.rotation.z = PI / 2; r.rotation.y = A * D2R
    }
    for (const A of [60, 300]) {
      const [ox, oz] = az(A, rLong + 0.06)
      add(g, 'TD propellant tank (hydrazine, titanium)', new T.SphereGeometry(VK.tank.R, 32, 18), M.tank, [ox, y0 + 0.24, oz])
      tube(g, 'Tank mount strut', [ox * 0.88, y0 + 0.05, oz * 0.88], [ox, y0 + 0.24 - VK.tank.R + 0.01, oz], 0.012, M.alu, 6)
      anchor(A === 60 ? 'tankA' : 'tankB', g, ox, y0 + 0.24 + VK.tank.R, oz)
    }
  }

  // ============================================================ power: 2 SNAP-19 RTGs under wind covers, over the tanks
  {
    const g = G.power
    for (const A of [60, 300]) {
      const [ox, oz] = az(A, rLong - 0.08)
      const c = new T.Group(); c.name = 'RTG'; c.position.set(ox, y1, oz); c.rotation.y = A * D2R; g.add(c)
      // the cover: a half-cylinder hood lying along the face, domed ends (MODEL sizes ~0.6 x 0.42 x 0.36 m)
      const hood = new T.CylinderGeometry(0.2, 0.2, 0.46, 32, 1, true, -PI / 2, PI).rotateZ(PI / 2)
      add(c, 'RTG wind cover', hood, M.rtg, [0, 0.02, 0.02])
      for (const s of [-1, 1]) add(c, 'RTG wind cover end', new T.SphereGeometry(0.2, 24, 12, 0, PI, 0, PI).rotateZ(s * PI / 2), M.rtg, [s * 0.23, 0.02, 0.02])
      // the RTG inside (cutaway): finned cylinder, the glowing PuO2 source in its heart
      const core = add(c, 'SNAP-19 RTG (finned)', new T.CylinderGeometry(0.08, 0.08, 0.36, 16).rotateZ(PI / 2), M.rtgCore, [0, 0.04, 0.02])
      markCutaway(core)
      for (let i = 0; i < 6; i++) {
        const f = add(c, 'SNAP-19 RTG fin', new T.BoxGeometry(0.34, 0.006, 0.08), M.rtgCore, [0, 0.04, 0.02])
        f.rotation.x = (i / 6) * PI; f.translateZ(0.11); markCutaway(f)
      }
      markCutaway(add(c, 'Plutonium heat source (glowing)', new T.CylinderGeometry(0.035, 0.035, 0.22, 16).rotateZ(PI / 2), M.pu, [0, 0.04, 0.02]))
      add(c, 'RTG cover base', new T.BoxGeometry(0.62, 0.02, 0.36), M.alu, [0, 0.0, 0.02])
      anchor(A === 60 ? 'rtgA' : 'rtgB', c, 0, 0.24, 0.02)
    }
  }

  // ============================================================ comms: HGA on a two-axis mast, UHF turnstile, S-band LGA
  const hga = {}
  {
    const g = G.comms
    const [mx, mz] = az(25, 0.3)
    const base = new T.Group(); base.name = 'HGA mast'; base.position.set(mx, y1, mz); g.add(base)
    const fold = new T.Group(); fold.name = 'HGA mast hinge'; base.add(fold)
    tube(fold, 'HGA mast (aluminium)', [0, 0, 0], [0, VK.hga.mast - y1 - 0.15, 0], 0.03, M.alu, 12)
    const azG = new T.Group(); azG.name = 'HGA azimuth gimbal'; azG.position.set(0, VK.hga.mast - y1 - 0.15, 0); fold.add(azG)
    add(azG, 'HGA azimuth drive', new T.CylinderGeometry(0.05, 0.05, 0.08, 16), M.darkBox, [0, 0.04, 0])
    const elG = new T.Group(); elG.name = 'HGA elevation gimbal'; elG.position.set(0, 0.12, 0); azG.add(elG)
    add(elG, 'HGA elevation drive', new T.CylinderGeometry(0.04, 0.04, 0.12, 16).rotateZ(PI / 2), M.darkBox)
    // the dish looks along +z of elG
    const R = VK.hga.D / 2, f = 0.32
    const pts = []
    for (let i = 0; i <= 16; i++) { const r = (i / 16) * R; pts.push(new T.Vector2(r, (r * r) / (4 * f))) }
    const dish = new T.Group(); dish.name = 'HGA dish'; dish.position.set(0, 0, 0.06); dish.rotation.x = PI / 2; elG.add(dish)
    add(dish, 'HGA dish (white paint)', new T.LatheGeometry(pts, 48), M.dish)
    add(dish, 'HGA dish back (honeycomb)', new T.LatheGeometry(pts.map((p) => new T.Vector2(p.x * 0.995, p.y - 0.012)), 48), M.dishBack)
    add(dish, 'HGA rim', new T.TorusGeometry(R, 0.008, 6, 48).rotateX(PI / 2), M.alu, [0, (R * R) / (4 * f), 0])
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + 0.3
      tube(dish, 'HGA feed strut', [Math.cos(a) * R * 0.85, (R * R * 0.72) / (4 * f), Math.sin(a) * R * 0.85], [0, f - 0.04, 0], 0.006, M.alu, 6)
    }
    add(dish, 'HGA feed', new T.CylinderGeometry(0.035, 0.025, 0.08, 16), M.dish, [0, f - 0.02, 0])
    Object.assign(hga, { fold, azG, elG })
    anchor('hga', dish, 0, 0.1, 0)
    // UHF turnstile over its grid (on the deck toward Leg 3, MODEL)
    const [ux, uz] = az(240, 0.48)
    add(g, 'UHF ground-plane grid', new T.CircleGeometry(0.16, 32).rotateX(-PI / 2), M.grid, [ux, y1 + 0.1, uz])
    add(g, 'UHF antenna post', new T.CylinderGeometry(0.012, 0.012, 0.18, 8), M.alu, [ux, y1 + 0.09, uz])
    for (const r of [0, PI / 2]) { const b = add(g, 'UHF turnstile element', new T.BoxGeometry(0.3, 0.008, 0.02), M.alu, [ux, y1 + 0.19, uz]); b.rotation.y = r + 0.4 }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; tube(g, 'UHF grid support', [ux + Math.cos(a) * 0.14, y1, uz + Math.sin(a) * 0.14], [ux + Math.cos(a) * 0.14, y1 + 0.1, uz + Math.sin(a) * 0.14], 0.006, M.alu, 5) }
    anchor('uhf', g, ux, y1 + 0.2, uz)
    const [lx, lz] = az(120, 0.5)
    add(g, 'S-band low-gain antenna', new T.ConeGeometry(0.05, 0.12, 16), M.dish, [lx, y1 + 0.2, lz])
    add(g, 'S-band LGA post', new T.CylinderGeometry(0.012, 0.012, 0.14, 8), M.alu, [lx, y1 + 0.07, lz])
    anchor('lga', g, lx, y1 + 0.26, lz)
  }
  /** k 0 = mast folded flat for the capsule, 1 = up; dish azimuth / elevation in degrees */
  const setHga = (k = 1, azDeg = 0, elDeg = 30) => {
    hga.fold.rotation.x = (1 - k) * -88 * D2R
    hga.azG.rotation.y = azDeg * D2R
    hga.elG.rotation.x = -elDeg * D2R
  }

  // ============================================================ the two facsimile cameras (face 180, 0.8 m apart)
  const cams = []
  {
    const g = G.cameras
    const { y: cy, sep, r, h: ch } = VK.cam
    for (const s of [-1, 1]) {
      const x = s * sep / 2, z = -(rLong + 0.02)
      tube(g, 'Camera mounting mast', [x, y1 - 0.12, z], [x, cy - ch / 2, z], 0.035, M.alu, 12)
      add(g, 'Camera mast bracket', new T.BoxGeometry(0.12, 0.1, 0.05), M.alu, [x, y1 - 0.08, z + 0.03])
      const turret = new T.Group(); turret.name = `Camera ${s < 0 ? 2 : 1}`; turret.position.set(x, cy, z); g.add(turret)
      add(turret, 'Camera housing (light grey paint)', new T.CylinderGeometry(r, r, ch, 32), M.camera)
      add(turret, 'Camera dome top', new T.SphereGeometry(r, 32, 12, 0, PI * 2, 0, PI / 2), M.camera, [0, ch / 2, 0])
      // the window looks along -z of the turret; the nodding mirror and the photosensor array inside (cutaway)
      const win = add(turret, 'Camera window (glass)', new T.CylinderGeometry(r + 0.002, r + 0.002, 0.16, 24, 1, true, PI - 0.32, 0.64), M.window, [0, 0.02, 0])
      win.userData.noClip = true
      const post = add(turret, 'Protective post (dust jet nozzle)', new T.BoxGeometry(0.03, ch + 0.06, 0.03), M.alu, [0, 0.0, -(r + 0.016)])
      post.visible = true
      const m = add(turret, 'Nodding scan mirror', new T.BoxGeometry(0.06, 0.005, 0.07), M.alu, [0, 0.02, -0.04]); m.rotation.x = PI / 4; markCutaway(m)
      markCutaway(add(turret, 'Objective lens', new T.CylinderGeometry(0.025, 0.025, 0.09, 16).rotateX(PI / 2), M.window, [0, 0.02, 0.02]))
      markCutaway(add(turret, 'Photosensor array (12 diodes)', new T.BoxGeometry(0.04, 0.05, 0.02), M.gold, [0, 0.02, 0.07]))
      markCutaway(add(turret, 'Azimuth torque motor', new T.CylinderGeometry(0.06, 0.06, 0.05, 20), M.darkBox, [0, -ch / 2 + 0.03, 0]))
      cams.push(turret)
      anchor(`cam${s < 0 ? 2 : 1}`, turret, 0, ch / 2 + r * 0.6, 0)
    }
    // the stow post the dust jet blows from sits outboard; the window faces the post when stowed
  }
  const setCam = (i, azDeg = 0) => { if (cams[i]) cams[i].rotation.y = azDeg * D2R }

  // ============================================================ the sampler: housing between the cameras, boom, head
  const smp = {}
  {
    const g = G.sampler
    const z0 = -(rLong + 0.08), yH = y1 - 0.2
    const housing = add(g, 'Sampler boom housing (drum)', new T.BoxGeometry(0.3, 0.26, 0.22), M.box, [0, yH, z0 + 0.04])
    void housing
    add(g, 'Boom drum (furled steel ribbon)', new T.CylinderGeometry(0.1, 0.1, 0.2, 24).rotateZ(PI / 2), M.alu, [0, yH + 0.02, z0 + 0.06])
    const azG = new T.Group(); azG.name = 'Sampler azimuth'; azG.position.set(0, yH + 0.05, z0 - 0.08); g.add(azG)
    add(azG, 'Sampler azimuth drive', new T.CylinderGeometry(0.06, 0.06, 0.06, 16), M.darkBox)
    const elG = new T.Group(); elG.name = 'Sampler elevation'; azG.add(elG)
    // the boom leaves along -z of elG
    const boom = add(elG, 'Sampler boom (furlable steel tube)', new T.CylinderGeometry(VK.boom.r, VK.boom.r, 1, 16).rotateX(PI / 2), M.boom)
    const head = new T.Group(); head.name = 'Collector head'; elG.add(head)
    add(head, 'Collector head (aluminium)', new T.BoxGeometry(0.09, 0.08, 0.16), M.head, [0, 0, -0.06])
    const scoop = new T.Group(); scoop.name = 'Scoop lid'; scoop.position.set(0, -0.04, -0.13); head.add(scoop)
    add(scoop, 'Collector scoop (aluminium)', new T.BoxGeometry(0.08, 0.04, 0.1), M.head, [0, -0.02, -0.03])
    add(head, 'Backhoe tine', new T.BoxGeometry(0.06, 0.06, 0.012), M.alu, [0, 0.05, -0.02])
    add(head, 'Magnet array', new T.BoxGeometry(0.05, 0.012, 0.05), M.darkBox, [0, 0.046, -0.08])
    Object.assign(smp, { azG, elG, boom, head, scoop })
    anchor('sampler', head, 0, 0.0, -0.1)
    anchor('samplerBase', g, 0, yH + 0.15, z0)
  }
  /** ext: boom length out of the housing (m, 0.1 .. 3.05); az / el in degrees (0, 0 = straight out from the face) */
  const setBoom = (ext = 0.1, azDeg = 0, elDeg = 0, scoop = 0) => {
    const L = Math.max(0.08, ext)
    smp.azG.rotation.y = azDeg * D2R
    smp.elG.rotation.x = elDeg * D2R
    smp.boom.scale.set(1, L, 1)
    smp.boom.position.set(0, 0, -L / 2)
    smp.head.position.set(0, 0, -L)
    smp.scoop.rotation.x = scoop * 0.7
  }

  // ============================================================ meteorology boom (at Leg 1; folded until after landing)
  const met = {}
  {
    const g = G.meteo
    const [mx, mz] = az(0, rShort - 0.05)
    const [px, pz] = az(34, rShort - 0.1)
    const base = new T.Group(); base.name = 'Meteorology mast'; base.position.set(px, y1, pz); g.add(base)
    void mx; void mz
    add(base, 'Meteorology mast hinge', new T.BoxGeometry(0.06, 0.04, 0.06), M.darkBox, [0, 0.02, 0])
    const arm = new T.Group(); arm.name = 'Meteorology boom'; arm.position.set(0, 0.04, 0); base.add(arm)
    tube(arm, 'Meteorology mast tube', [0, 0, 0], [0, 0.88, 0], 0.016, M.alu, 10)
    const head = new T.Group(); head.name = 'Meteorology sensors'; head.position.set(0, 0.9, 0); arm.add(head)
    tube(head, 'Sensor crossbar', [-0.16, 0, 0], [0.16, 0, 0], 0.01, M.alu, 6)
    add(head, 'Wind sensor (hot film)', new T.CylinderGeometry(0.012, 0.012, 0.1, 8), M.gold, [-0.16, 0.04, 0])
    add(head, 'Wind direction sensor', new T.BoxGeometry(0.05, 0.03, 0.02), M.darkBox, [0.16, 0.02, 0])
    add(head, 'Air temperature thermocouples', new T.CylinderGeometry(0.004, 0.004, 0.08, 5), M.alu, [0, -0.04, 0])
    Object.assign(met, { arm, base })
    anchor('meteo', head, 0, 0.04, 0)
  }
  /** k 0 = folded flat on the deck, 1 = up (deployed by pin-puller after landing) */
  const setMeteo = (k = 1) => { met.arm.rotation.z = (1 - k) * 86 * D2R; met.base.rotation.y = -34 * D2R }

  setLegs(opts.legs ?? 1)
  setHga(opts.hga ?? 1, 30, 35)
  setMeteo(opts.meteo ?? 1)
  setBoom(0.1, 0, 0)
  if (opts.finish !== false) finish(root, opts.finish)
  return { root, groups: G, parts: G, anchors, mat: M, setLegs, setHga, setMeteo, setBoom, setCam, engines, dims: { y0, y1, rShort, rLong, Rt, hex } }
}
