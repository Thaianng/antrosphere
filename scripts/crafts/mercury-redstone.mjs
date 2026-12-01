// Mercury-Redstone launch vehicle (MRLV, MR-7 for Freedom 7, 5 May 1961) with the Mercury spacecraft on top, shared by
// Antrosphere and the teardown page (browser-safe: three.js only). Metres; +y up, y = 0 at the bottom of the fins.
// Numbers: teardown/mercury-shared/FACTS.md section 2. 70 in (1.78 m) body; 18.0 m booster with the adapter; 25.3 m with
// the spacecraft (the retropack sits ~0.6 m down inside the adapter). One piece: no warhead separation, the capsule leaves
// at the adapter clamp ring.
//  - aft unit: four fixed fins with air rudders on their tips, four graphite jet vanes in the exhaust, the A-7 engine
//    (78,000 lbf, alcohol/LOX, steam turbopump from H2O2) [section lengths E];
//  - the tanks: 75 % ethyl alcohol forward, liquid oxygen aft (the V-2 order [E]), stretched 6 ft over the missile;
//  - the pressurised instrument compartment (guidance, abort sensing, 340 lb of ballast in the adapter);
//  - the adapter flaring to the capsule's 1.89 m clamp ring.
// Paint: white with black roll-pattern quadrants on the aft unit and the instrument compartment, "UNITED STATES" down the
// tank [? from launch photos, FACTS 2]. buildMercuryRedstone() returns named groups; nothing moves by itself.
import * as T from 'three'
import { finish, markPivot, markCutaway, metresTex } from './finish.mjs'
import { buildMercury, MC, MERCURY_MAT, latheDecal, drawText } from './mercury.mjs'

const D2R = Math.PI / 180
export const MR = {
  r: 0.89, // 70 in
  yExit: 0.45, // A-7 nozzle exit [E]
  tail: [0, 3.6], // aft unit [E]
  lox: [3.75, 8.6], // [E]
  alc: [8.75, 13.9], // [E]
  inst: [14.3, 16.3], // instrument compartment [E]
  adapter: [16.3, 18.06], // to the clamp ring (= spacecraft y0 + 0.658)
  sc: 17.4, // spacecraft y = 0 (the retropack aft face)
  fin: { root: 3.0, tip: 1.3, span: 0.98, sweep: 1.5 }, // ~3.7 m across the fin tips [?]
  H: 17.4 + MC.yTip, // 25.31
}
export const redstoneR = (y) => (y < MR.adapter[0] ? MR.r : MR.r + (MC.rMax + 0.01 - MR.r) * Math.min(1, (y - MR.adapter[0]) / (MR.adapter[1] - MR.adapter[0])))

function canvasTex(w, h, draw, srgb = true) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}

export const REDSTONE_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  // quadrant roll pattern: black on two opposite quadrants; `flip` swaps them (aft unit vs instrument compartment). One
  // map round the whole section (uv0), 4096 px round so the quadrant edges stay sharp (1.4 mm a pixel)
  const quads = (flip) => canvasTex(4096, 64, (g, w, h) => {
    for (let i = 0; i < 4; i++) { g.fillStyle = (i + (flip ? 1 : 0)) % 2 ? '#1d1e20' : '#eeeeea'; g.fillRect(i / 4 * w, 0, w / 4, h) }
  })
  // the tank: white paint over the welded aluminium, a faint ring seam every 1.34 m (8 over the tank) [E]; the lettering
  // is a decal (buildMercuryRedstone). A metres texture on uv1: one tile = a quarter round x one ring.
  const tank = (() => {
    const t = canvasTex(1024, 1024, (g, w, h) => {
      g.fillStyle = '#eeeeea'; g.fillRect(0, 0, w, h)
      let k = 23
      const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647)
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '150,148,140'},${0.02 + 0.03 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 160, 60 + rnd() * 400) }
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 1, w, 1)
    })
    return metresTex(t, [2 * Math.PI * MR.r / 4, (MR.inst[0] - MR.tail[1]) / 8])
  })()
  return {
    tank: std('Redstone tank (white)', 0xffffff, 0.45, 0.15, { map: tank }),
    tail: std('Redstone aft unit (roll pattern)', 0xffffff, 0.5, 0.15, { map: quads(false) }),
    inst: std('Redstone instrument compartment (roll pattern)', 0xffffff, 0.5, 0.15, { map: quads(true) }),
    white: std('Redstone white paint', 0xeeeeea, 0.5, 0.15),
    black: std('Redstone black paint', 0x1d1e20, 0.5, 0.2),
    adapter: std('Redstone spacecraft adapter', 0xd9dbd8, 0.45, 0.4),
    inside: std('Redstone inside (aluminium)', 0x9ea3a6, 0.5, 0.6, { side: T.BackSide }),
    dome: std('Redstone tank bulkhead', 0xb5babd, 0.4, 0.7, { side: T.DoubleSide }),
    alc: std('75 % ethyl alcohol', 0xd7dfcf, 0.15, 0.0, { transparent: true, opacity: 0.55 }),
    lox: std('Liquid oxygen', 0x8fb5e6, 0.12, 0.0, { transparent: true, opacity: 0.6 }),
    engine: std('A-7 engine', 0x2f3033, 0.45, 0.75),
    nozzleIn: std('A-7 nozzle (inside)', 0x3a2c22, 0.6, 0.6, { side: T.DoubleSide }),
    pipe: std('Propellant line', 0x9aa0a4, 0.35, 0.85),
    vane: std('Graphite jet vane', 0x232323, 0.8, 0.1),
    box: std('Guidance equipment', 0x5d665c, 0.6, 0.3),
    h2o2: std('H2O2 tank', 0xb9bec2, 0.35, 0.8),
    ballast: std('Ballast (lead-filled plastic)', 0x4b4b48, 0.8, 0.1),
  }
}

/** opts: {mat, capsuleMat}; returns {root, groups, mercury, capsule, levels, anchors, vanes, rudders} */
export function buildMercuryRedstone(opts = {}) {
  const M = opts.mat ?? REDSTONE_MAT()
  const root = new T.Group(); root.name = 'Mercury-Redstone MR-7 + Freedom 7'
  root.userData = { units: 'metres', origin: 'bottom of the fins on the axis', up: '+y', heightMetres: MR.H, illustration: 'diameter, lengths and engine from FACTS 2 [S]; section lengths, fin shape, paint [E]/[?]' }
  const G = {}
  const grp = (k, name, parent = root) => { const g = new T.Group(); g.name = name; parent.add(g); G[k] = g; return g }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 8) => {
    const A = a.isVector3 ? a : new T.Vector3(...a), B = b.isVector3 ? b : new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o }
  const R = MR.r

  // ======================================================================= aft unit: skin, fins, rudders, vanes, engine
  const tail = grp('tail', 'Aft unit')
  add(tail, 'Aft unit skin (roll pattern)', lathe([[R - 0.03, MR.tail[0] + 0.35], [R, MR.tail[0] + 0.4], [R, MR.tail[1]]], 128), M.tail)
  markCutaway(add(tail, 'Aft unit inside', lathe([[R - 0.02, MR.tail[0] + 0.4], [R - 0.02, MR.tail[1]]], 64), M.inside))
  const rudders = []
  const vanes = []
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4
    const fg = new T.Group(); fg.name = 'Fin'; fg.rotation.y = -a; tail.add(fg)
    const f = MR.fin
    const sh = new T.Shape()
    sh.moveTo(0, 0); sh.lineTo(f.span, 0); sh.lineTo(f.span, f.tip); sh.lineTo(0, f.root); sh.lineTo(0, 0)
    const geo = new T.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }).translate(0, 0, -0.025)
    add(fg, 'Fixed fin', geo, k % 2 ? M.black : M.white, [R - 0.02, MR.tail[0], 0])
    // the air rudder: the aft corner of the fin tip, hinged
    const rg = new T.Group(); rg.name = 'Air rudder'; rg.position.set(R - 0.02 + f.span - 0.35, MR.tail[0], 0); fg.add(rg)
    add(rg, 'Air rudder', new T.BoxGeometry(0.34, 0.6, 0.05), M.black, [0.17, 0.3, 0])
    rudders.push(markPivot(rg, `air_rudder_${k}`))
    // the graphite jet vane in the exhaust, under this fin
    const vg = new T.Group(); vg.name = 'Jet vane'; vg.position.set(0.36, MR.yExit - 0.05, 0); fg.add(vg); markPivot(vg, `jet_vane_${k}`)
    add(vg, 'Graphite jet vane', new T.BoxGeometry(0.22, 0.36, 0.04), M.vane, [0.0, -0.18, 0])
    add(vg, 'Vane shaft', new T.CylinderGeometry(0.022, 0.022, 0.08, 10), M.pipe, [0.0, 0.03, 0])
    tube(fg, 'Vane actuator arm', [0.36, MR.yExit, 0], [R - 0.05, MR.yExit + 0.25, 0], 0.025, M.pipe, 6)
    vanes.push(vg)
  }
  anchor('fins', tail, (R + 0.5) * Math.cos(Math.PI / 4), 1.2, (R + 0.5) * Math.sin(Math.PI / 4))
  anchor('rudder', tail, (R + 0.8) * Math.cos(Math.PI / 4), 0.4, (R + 0.8) * Math.sin(Math.PI / 4))
  anchor('vane', tail, 0.36 * Math.cos(Math.PI / 4), MR.yExit - 0.2, 0.36 * Math.sin(Math.PI / 4))
  const eng = grp('eng', 'A-7 engine')
  {
    const yt = MR.yExit + 1.05 // throat [E]
    add(eng, 'A-7 nozzle (regenerative)', lathe([[0.37, MR.yExit], [0.3, MR.yExit + 0.5], [0.2, yt - 0.1], [0.16, yt], [0.22, yt + 0.25], [0.28, yt + 0.55], [0.18, yt + 0.75], [0.0, yt + 0.8]], 64), M.engine)
    add(eng, 'A-7 nozzle inside', lathe([[0.36, MR.yExit + 0.01], [0.29, MR.yExit + 0.5], [0.19, yt - 0.1], [0.15, yt]], 48), M.nozzleIn)
    add(eng, 'Turbopump (H2O2 steam)', new T.CylinderGeometry(0.2, 0.2, 0.5, 20), M.engine, [0.42, yt + 0.95, 0.1]).rotation.x = Math.PI / 2
    add(eng, 'H2O2 tank', new T.SphereGeometry(0.22, 20, 14), M.h2o2, [-0.45, yt + 1.2, 0.25])
    add(eng, 'Extra H2O2 tank (MRLV)', new T.SphereGeometry(0.18, 20, 14), M.h2o2, [-0.42, yt + 1.25, -0.35])
    add(eng, 'Nitrogen bottle', new T.CylinderGeometry(0.09, 0.09, 0.6, 16), M.pipe, [0.3, yt + 1.3, -0.5])
    // mounting struts out to the aft unit's frames
    const strut = (name, x, y, z, r) => { const d = Math.hypot(x, z), ux = x / d, uz = z / d; tube(eng, name, [x + ux * (r - 0.01), y, z + uz * (r - 0.01)], [ux * (R - 0.015), y, uz * (R - 0.015)], 0.022, M.pipe, 8) }
    strut('H2O2 tank strut', -0.45, yt + 1.2, 0.25, 0.22)
    strut('Extra H2O2 tank strut', -0.42, yt + 1.25, -0.35, 0.18)
    strut('Nitrogen bottle strap', 0.3, yt + 1.3, -0.5, 0.09)
    strut('Nitrogen bottle strap', 0.3, yt + 1.5, -0.5, 0.09)
    tube(eng, 'LOX line', [0.2, yt + 0.8, 0.1], [0.0, MR.lox[0], 0.0], 0.07, M.pipe, 12)
    tube(eng, 'Alcohol line', [-0.2, yt + 0.8, -0.1], [-0.42, MR.lox[0], -0.25], 0.06, M.pipe, 12)
    anchor('eng', eng, 0.3, MR.yExit + 0.3, 0.2)
    anchor('tpump', eng, 0.42, yt + 0.95, 0.35)
    anchor('h2o2', eng, -0.45, yt + 1.2, 0.47)
  }

  // ======================================================================= tanks (alcohol forward, LOX aft) with levels
  const tank = grp('tank', 'Propellant tanks')
  add(tank, 'Tank skin', lathe([[R, MR.tail[1]], [R, MR.inst[0]]], 160), M.tank).rotation.y = Math.PI / 2
  markCutaway(add(tank, 'Tank inside', lathe([[R - 0.015, MR.tail[1]], [R - 0.015, MR.inst[0]]], 96), M.inside))
  // UNITED STATES down the tank, reading from the top (MR-3 launch photos: one column below the instrument compartment);
  // a column on each side (+x, -x) [E: the far side is not in the photos]
  for (const phi of [Math.PI / 2, -Math.PI / 2]) {
    tank.add(latheDecal('Lettering UNITED STATES (black paint)', () => R, 7.55, 13.85, phi, 0.6 / R, 0.003, 512, 5376, (g, W, H) => {
      drawText(g, 'UNITED STATES', W / 2, H / 2, W * 0.74, { color: '#15161a', rot: Math.PI / 2, maxW: H * 0.98, spacing: 40 })
    }, { roughness: 0.5, metalness: 0.15 }))
  }
  const dome = (y, up) => lathe(Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [(R - 0.02) * Math.sin(u * Math.PI / 2), y + (up ? 1 : -1) * 0.35 * Math.cos(u * Math.PI / 2)] }), 64)
  markCutaway(add(tank, 'LOX tank aft bulkhead', dome(MR.lox[0] + 0.35, false), M.dome))
  markCutaway(add(tank, 'Intermediate bulkhead', dome(MR.lox[1] - 0.2, true), M.dome))
  markCutaway(add(tank, 'Alcohol tank aft bulkhead', dome(MR.alc[0] + 0.25, false), M.dome))
  markCutaway(add(tank, 'Alcohol tank forward bulkhead', dome(MR.alc[1] - 0.25, true), M.dome))
  markCutaway(tube(tank, 'Alcohol line through the LOX tank', [-0.42, MR.lox[0], -0.25], [-0.42, MR.alc[0] + 0.1, -0.25], 0.06, M.pipe, 12))
  const levels = {}
  for (const [k, [a, b], mat] of [['lox', MR.lox, M.lox], ['alc', MR.alc, M.alc]]) {
    const g = new T.Group(); g.name = `${k} level`; tank.add(g)
    const body = add(g, k === 'lox' ? 'Liquid oxygen' : 'Alcohol (75 %)', new T.CylinderGeometry(R - 0.03, R - 0.03, 1, 64), mat)
    levels[k] = { y0: a + 0.1, y1: b - 0.1, set(f) { const h = Math.max(0.001, (this.y1 - this.y0) * f); body.scale.y = h; body.position.y = this.y0 + h / 2; body.visible = f > 0.002 } }
    levels[k].set(1)
  }
  anchor('lox', tank, 0, (MR.lox[0] + MR.lox[1]) / 2, R)
  anchor('alc', tank, 0, (MR.alc[0] + MR.alc[1]) / 2, R)

  // ======================================================================= instrument compartment + adapter
  const inst = grp('inst', 'Instrument compartment')
  add(inst, 'Instrument compartment skin (roll pattern)', lathe([[R, MR.inst[0] - 0.4], [R, MR.inst[1]]], 128), M.inst)
  markCutaway(add(inst, 'Instrument compartment inside', lathe([[R - 0.015, MR.inst[0] - 0.4], [R - 0.015, MR.inst[1]]], 64), M.inside))
  add(inst, 'Compartment floor', new T.CylinderGeometry(R - 0.02, R - 0.02, 0.04, 48), M.dome, [0, MR.inst[0] - 0.3, 0])
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2
    add(inst, 'Guidance / abort-sensing package', new T.BoxGeometry(0.36, 0.42, 0.3), M.box, [(R - 0.195) * Math.cos(a), MR.inst[0] - 0.07 + (k % 2) * 0.46, (R - 0.195) * Math.sin(a)]).rotation.y = -a
  }
  add(inst, 'ST-80 stabilised platform', new T.SphereGeometry(0.2, 20, 14), M.pipe, [0, MR.inst[0] + 0.9, 0])
  add(inst, 'ST-80 pedestal', new T.CylinderGeometry(0.06, 0.1, 0.92, 16), M.pipe, [0, MR.inst[0] + 0.24, 0])
  anchor('inst', inst, 0.3, MR.inst[0] + 0.7, 0.55)
  const adapter = grp('adapter', 'Spacecraft adapter')
  add(adapter, 'Spacecraft adapter', lathe([[R, MR.adapter[0]], [MC.rMax + 0.01, MR.adapter[1]]], 128), M.adapter)
  add(adapter, 'Adapter inside', lathe([[R - 0.015, MR.adapter[0]], [MC.rMax - 0.005, MR.adapter[1]]], 64), M.inside)
  add(adapter, 'Clamp ring (Marman)', new T.TorusGeometry(MC.rMax + 0.015, 0.025, 8, 64).rotateX(Math.PI / 2), M.pipe, [0, MR.adapter[1] - 0.02, 0])
  { const yb = 0.25, rIn = (y) => (R - 0.015) + (MC.rMax - 0.005 - (R - 0.015)) * y / (MR.adapter[1] - MR.adapter[0])
    add(adapter, 'Ballast, 340 lb', new T.CylinderGeometry(rIn(yb + 0.06) - 0.002, rIn(yb - 0.06) - 0.002, 0.12, 48), M.ballast, [0, MR.adapter[0] + yb, 0]) }
  anchor('adapter', adapter, 0, MR.adapter[1] - 0.3, MC.rMax)

  // ======================================================================= the spacecraft
  const mercury = buildMercury({ flight: 'MR3', mat: opts.capsuleMat ?? MERCURY_MAT('MR3') })
  const capsule = new T.Group(); capsule.name = 'Spacecraft'; capsule.position.y = MR.sc; root.add(capsule)
  capsule.add(mercury.root)
  // the spacecraft leaves the adapter at the clamp ring (posigrades)
  markPivot(capsule, 'spacecraft', [0, MR.adapter[1], 0], [0, 1, 0])
  finish(root, opts.finish)
  return { root, groups: G, mercury, capsule, levels, anchors, vanes, rudders }
}
