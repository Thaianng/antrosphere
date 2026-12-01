// Venera descent vehicles, generation by generation (1962-1985), for the "Tiến hoá Venera" page (browser-safe: three.js
// only). Numbers: teardown/venera-evo-shared/FACTS.md §2 (build sheets). Metres. Every builder puts its lowest point on
// y = 0 and its axis on y (the end that faces up under the parachute is +y), so the page can stand them side by side.
// MODEL (no source gives it; drawn, labelled on the page): every outer profile below the size class (3MV 0.9 m sphere,
// V-67/V-69 Ø 1.03 m with a flat lid, V-70/V-72 an egg 1.0 x 1.1 m), wall thicknesses except V-70/V-72's titanium
// (25 -> 12 mm, [E]), the placement of every antenna, port and box round the axis, Vega's blades and sleeve, the 4V-2
// radar reflector (6.0 x 1.4 m).
// The 4V landers reuse buildVenera13 (venera13.mjs) and take off or add what each pair of flights did not / did carry:
// 9/10 four halogen lamps + a cup anemometer, no drill; 11/12 drill, PrOP-V, Groza, no lamps, no crowns; 13/14 as built;
// Vega no cameras, blades under the brake, a sleeve, the ISAV-S tube.
import * as T from 'three'
import { finish, paintPanelTex } from './finish.mjs'
import { V13, V13_MAT, buildVenera13 } from './venera13.mjs'

const D2R = Math.PI / 180

export const VL_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, side: T.DoubleSide, ...extra })
  return {
    ...V13_MAT(),
    ablative: std('Ablative heat shield (charred textolite)', 0x4a3b30, 0.85, 0.05),
    ablativeDark: std('Ablative heat shield, thicker (V-69)', 0x34291f, 0.88, 0.05),
    coat: std('Upper shell (white thermal coating)', 0xdedbd2, 0.6, 0.1),
    // painted glass-honeycomb tiles bonded edge to edge, no rivets [E]; relief as paint, not foil
    coatGrey: ((t) => std('Insulation shell (glass honeycomb, grey paint)', t ? 0xffffff : 0xc4c3bd, 0.62, 0.15, { map: t, userData: { kind: 'paint' } }))(paintPanelTex({ base: '#c4c3bd', panelW: 0.35, panelH: 0.35, seam: 0.25, rivets: false, grime: 0.35, streaks: 0, stagger: false, seed: 23, tileM: 0.7 })),
    // moulded fibreglass-plastic: a resin laminate in a few big gores, the glass weave as relief (kind cloth) [E]
    lowerShell: ((t) => std('Lower insulation (fibreglass-plastic)', t ? 0xffffff : 0x6d6255, 0.75, 0.1, { map: t, userData: { kind: 'cloth' } }))(paintPanelTex({ base: '#6d6255', panelW: 0.6, panelH: 0.6, seam: 0.2, rivets: false, grime: 0.5, streaks: 0, tone: 0.05, seed: 29, tileM: 1.2 })),
    alu: std('AMg-6 pressure hull (aluminium-magnesium)', 0xa7abb0, 0.4, 0.85),
    tiShell: std('Titanium pressure sphere (VT-6)', 0x8d9298, 0.35, 0.9),
    band: std('Joint band (steel)', 0x9a9ea3, 0.4, 0.85),
    lid: std('Parachute compartment lid', 0xcfcdc5, 0.55, 0.3),
    photoRed: std('Photometer IOV-72 (red)', 0xb3261e, 0.5, 0.15),
    photoBlue: std('Ammonia analyser IAV-72 (blue)', 0x2c5fa8, 0.5, 0.15),
    lampGlass: std('Halogen lamp glass', 0xfff2c8, 0.15, 0.1, { emissive: 0x6b5a2a }),
    balloon: std('Balloon envelope (Ftorlon cloth + film)', 0xf2f0ea, 0.55, 0.05),
    tether: std('Kapron tether', 0xd8d2c0, 0.8, 0),
    sar: std('SAR reflector (Polyus-V, mesh on ribs)', 0xd7d5cf, 0.45, 0.5),
    pennant: std('Pennant globe (Soviet coat of arms)', 0xc9a23a, 0.3, 0.9),
  }
}

// ------------------------------------------------------------ small kit
function kit(g) {
  const Y = new T.Vector3(0, 1, 0)
  const add = (p, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); p.add(m); return m }
  const tube = (p, name, a, b, r, mat, sides = 8) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(p, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  // a radial stub: a cylinder whose axis points from the origin through `dir`, its base `sink` inside radius `R`
  const radial = (p, name, dir, R, r, len, mat, sink = 0.01) => {
    const n = new T.Vector3(...dir).normalize()
    const m = add(p, name, new T.CylinderGeometry(r, r, len, 16), mat, n.clone().multiplyScalar(R - sink + len / 2).toArray())
    m.quaternion.setFromUnitVectors(Y, n); return m
  }
  return { add, tube, radial }
}
/** a thick shell of revolution: outer arc then inner arc back (closed), so a cut shows its wall */
function shell(rO, rI, th0, th1, n = 40, ey = 1) {
  const pts = []
  for (let i = 0; i <= n; i++) { const t = th0 + ((th1 - th0) * i) / n; pts.push(new T.Vector2(rO * Math.sin(t), ey * rO * Math.cos(t))) }
  for (let i = n; i >= 0; i--) { const t = th0 + ((th1 - th0) * i) / n; pts.push(new T.Vector2(rI * Math.sin(t), ey * rI * Math.cos(t))) }
  pts.push(pts[0].clone())
  return new T.LatheGeometry(pts, 72)
}
/** stand the content on y = 0 */
function ground(root, body) {
  root.updateMatrixWorld(true)
  const b = new T.Box3().setFromObject(body)
  body.position.y -= b.min.y
  return b.max.y - b.min.y
}
/** the inside of a pressure sphere: lining, a deck, boxes on it (all touching) */
function insides(K, p, M, ri, deckY, boxes) {
  K.add(p, 'Inner lining (fibreglass + foil)', new T.SphereGeometry(ri - 0.008, 40, 20), M.inner)
  const rd = Math.sqrt((ri - 0.008) ** 2 - deckY ** 2) - 0.004
  K.add(p, 'Instrument deck', new T.CylinderGeometry(rd, rd, 0.016, 40), M.box, [0, deckY, 0])
  for (const [name, x, z, w, h, d, m] of boxes) K.add(p, name, new T.BoxGeometry(w, h, d), m, [x, deckY + 0.008 + h / 2, z])
  return rd
}
function helix(K, p, name, r, y0, y1, turns, tubeR, mat) {
  const pts = []
  for (let i = 0; i <= 300; i++) { const u = i / 300, a = u * turns * Math.PI * 2; pts.push(new T.Vector3(Math.cos(a) * r, y0 + u * (y1 - y0), Math.sin(a) * r)) }
  return K.add(p, name, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 300, tubeR, 6), mat)
}
function wrap(name, M, info) {
  const root = new T.Group(); root.name = name
  const body = new T.Group(); body.name = 'body'; root.add(body)
  return { root, body, K: kit(body), M, info }
}
function done(o, opts) {
  o.height = ground(o.root, o.body)
  finish(o.root, opts.finish)
  return { root: o.root, mat: o.M, height: o.height, info: o.info }
}

// ============================================================ 2MV / 3MV capsule (1962-1965): a 0.9 m sphere built to float
export function build3MV(opts = {}) {
  const o = wrap('3MV descent capsule', opts.mat ?? VL_MAT(), { gen: '3MV', size: 'Ø 0,9 m', mass: '≈ 300 kg' })
  const { K, M, body } = o
  const R = 0.45, ri = 0.4
  K.add(body, 'Lower shell (ablative heat shield)', shell(R, ri, Math.PI / 2, Math.PI), M.ablative)
  K.add(body, 'Upper shell (thermal coating)', shell(R, ri, 0, Math.PI / 2), M.coat)
  K.add(body, 'Equator joint band', new T.TorusGeometry(R, 0.012, 8, 96).rotateX(Math.PI / 2), M.band)
  // solar cells on the upper half (for the floating phase)
  for (let i = 0; i < 4; i++) K.add(body, 'Solar cells (float phase)', new T.SphereGeometry(R + 0.003, 12, 6, (i * 90 + 20) * D2R, 50 * D2R, 40 * D2R, 35 * D2R), M.cells)
  // top boss and the two 32 cm-band stub antennas
  K.add(body, 'Top hatch boss', new T.CylinderGeometry(0.08, 0.09, 0.06, 24), M.lid, [0, R + 0.02, 0])
  for (const s of [1, -1]) K.tube(body, 'Stub antenna (32 cm band)', [s * 0.04, R + 0.04, 0], [s * 0.12, R + 0.26, 0], 0.008, M.strut, 6)
  // inside: the hull, ammonia cooling, the wave-motion switch, the pennant
  const p = new T.Group(); p.name = 'inside'; body.add(p)
  K.add(p, 'Pressurised hull', new T.SphereGeometry(ri - 0.004, 40, 20), M.ti)
  insides(K, p, M, ri - 0.004, -0.04, [
    ['Batteries', 0.12, 0.08, 0.16, 0.14, 0.16, M.boxG], ['Transmitter (32 cm band)', -0.12, 0.06, 0.14, 0.12, 0.14, M.box],
    ['Timer and oscillators', 0.0, -0.16, 0.18, 0.1, 0.1, M.box],
  ])
  K.add(p, 'Ammonia coolant tank', new T.SphereGeometry(0.08, 20, 10), M.salt, [0.02, 0.2, 0.04])
  K.tube(p, 'Ammonia tank strut', [0.02, -0.032, 0.04], [0.02, 0.13, 0.04], 0.012, M.strut)
  K.add(p, 'Mercury level switch (wave motion)', new T.CylinderGeometry(0.025, 0.025, 0.08, 12), M.drill, [-0.05, -0.032 + 0.04, -0.12])
  K.add(p, 'Pennant: globe with the Soviet coat of arms', new T.SphereGeometry(0.05, 24, 12), M.pennant, [-0.14, -0.032 + 0.05, -0.12])
  return done(o, opts)
}

// ============================================================ V-67 / V-69 (Venera 4, 5, 6): Ø 1.03 m, flat lid
function v6x(name, opts, v69) {
  const o = wrap(name, opts.mat ?? VL_MAT(), v69
    ? { gen: 'V-69', size: 'Ø 1,03 m', mass: '405–410 kg', design: '25 atm' }
    : { gen: 'V-67', size: 'Ø 1,03 m', mass: '383 kg', design: '~10 atm' })
  const { K, M, body } = o
  const R = 0.515, ri = 0.45, yLid = 0.36
  const thLid = Math.acos(yLid / R), thLidIn = Math.acos(0.33 / ri)
  // lower: the instrument compartment under its ablative shield
  K.add(body, 'Instrument compartment heat shield (ablative)', shell(R, ri, Math.PI / 2, Math.PI), v69 ? M.ablativeDark : M.ablative)
  // upper: the parachute compartment, cut flat for the lid (profile: lid centre -> rim -> equator -> inside -> lid inside)
  {
    const pts = [new T.Vector2(0, yLid)]
    for (let i = 0; i <= 30; i++) { const t = thLid + ((Math.PI / 2 - thLid) * i) / 30; pts.push(new T.Vector2(R * Math.sin(t), R * Math.cos(t))) }
    for (let i = 30; i >= 0; i--) { const t = thLidIn + ((Math.PI / 2 - thLidIn) * i) / 30; pts.push(new T.Vector2(ri * Math.sin(t), ri * Math.cos(t))) }
    pts.push(new T.Vector2(0, 0.33))
    K.add(body, 'Parachute compartment (upper shell)', new T.LatheGeometry(pts, 72), M.coat)
  }
  const rLid = R * Math.sin(thLid)
  K.add(body, 'Flat lid (pyro-ejected at 0.6 atm)', new T.CylinderGeometry(rLid - 0.01, rLid - 0.01, 0.02, 48), M.lid, [0, yLid + 0.01, 0])
  K.add(body, 'Lid pyro ring', new T.TorusGeometry(rLid - 0.01, 0.012, 8, 72).rotateX(Math.PI / 2), M.band, [0, yLid + 0.01, 0])
  K.add(body, 'Compartment joint band', new T.TorusGeometry(R, 0.014, 8, 96).rotateX(Math.PI / 2), M.band)
  if (v69) for (const y of [-0.16, 0.16]) { const rr = Math.sqrt(R * R - y * y); K.add(body, 'Reinforcing band (+27 kg of structure)', new T.TorusGeometry(rr, 0.012, 8, 96).rotateX(Math.PI / 2), M.band, [0, y, 0]) }
  // the 922 MHz helical antenna on the lid, its ground plane
  K.add(body, 'Antenna ground plane', new T.CylinderGeometry(0.13, 0.13, 0.012, 32), M.band, [0, yLid + 0.026, 0])
  K.add(body, 'Antenna mast', new T.CylinderGeometry(0.05, 0.05, 0.32, 16), M.lid, [0, yLid + 0.032 + 0.16, 0])
  helix(K, body, 'Helical antenna (922 MHz, to the zenith)', 0.058, yLid + 0.05, yLid + 0.34, 6, 0.006, M.helix)
  // the two radar-altimeter antennas, stowed flat against the upper shell (they spring out with the main chute)
  for (const s of [1, -1]) {
    const th = 62 * D2R
    const n = new T.Vector3(s * Math.sin(th), Math.cos(th), 0)
    const m = K.add(body, 'Radar-altimeter antenna (stowed)', new T.BoxGeometry(0.2, 0.024, 0.16), M.lid, n.clone().multiplyScalar(R + 0.004).toArray())
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n)
    K.radial(body, 'Altimeter antenna hinge', [n.x, n.y + 0.22, 0.06], R, 0.012, 0.05, M.band, 0.012)
  }
  // ports round the upper shell (thermometers, barometers; V-69 had six barometers in three ranges)
  const nP = v69 ? 6 : 3
  for (let i = 0; i < nP; i++) {
    const a = (i / nP) * Math.PI * 2 + 0.5, th = 75 * D2R
    K.radial(body, v69 ? 'Barometer port' : 'Sensor port (thermometer / barometer)', [Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a)], R, 0.02, 0.05, M.drill)
  }
  // inside: the AMg-6 hull, a bulkhead, the parachute pack above it, the damper and electronics below
  const p = new T.Group(); p.name = 'inside'; body.add(p)
  K.add(p, 'AMg-6 pressure hull', new T.SphereGeometry(ri - 0.005, 48, 24, 0, Math.PI * 2, thLidIn, Math.PI - thLidIn), M.alu)
  insides(K, p, M, ri - 0.005, -0.08, [
    ['NiCd battery (≈100 min)', 0.14, 0.06, 0.18, 0.16, 0.18, M.boxG], ['Transmitters (1 bit/s)', -0.14, 0.04, 0.16, 0.14, 0.16, M.box],
    [v69 ? 'Improved gas analysers' : 'Gas analysers G-8 / G-10', 0.02, -0.18, 0.22, 0.12, 0.1, M.box],
  ])
  K.add(p, 'Anti-vibration damper', new T.CylinderGeometry(0.03, 0.03, 0.3, 12), M.drill, [0, -0.072 + 0.15, 0.17])
  const rb = Math.sqrt((ri - 0.013) ** 2 - 0.1 ** 2) - 0.004
  K.add(p, 'Parachute bulkhead', new T.CylinderGeometry(rb, rb, 0.014, 40), M.box, [0, 0.1, 0])
  K.add(p, v69 ? 'Parachute pack (1.9 + 12 m²)' : 'Parachute pack (2.2 + 55 m²)', new T.CylinderGeometry(v69 ? 0.13 : 0.2, v69 ? 0.13 : 0.2, 0.18, 32), M.chute, [0, 0.107 + 0.09, 0])
  return done(o, opts)
}
export const buildV67 = (opts = {}) => v6x('V-67 (Venera 4)', opts, false)
export const buildV69 = (opts = {}) => v6x('V-69 (Venera 5/6)', opts, true)

// ============================================================ V-70 / V-72 (Venera 7, 8): titanium sphere in an egg
function v7x(name, opts, v72) {
  const o = wrap(name, opts.mat ?? VL_MAT(), v72
    ? { gen: 'V-72', size: '1,0 × 1,1 m', mass: '495 kg', design: '105 atm' }
    : { gen: 'V-70', size: '1,0 × 1,1 m', mass: '490–500 kg', design: '180 atm' })
  const { K, M, body } = o
  const a = 0.5, c = 0.55, ey = c / a // ellipsoid 1.0 x 1.1, centre at 0
  const rCav = 0.335
  // the insulation: one solid shell from the egg outside to the cavity round the Ti sphere, upper and lower halves
  const egg = (t0, t1) => {
    const pts = []
    for (let i = 0; i <= 36; i++) { const t = t0 + ((t1 - t0) * i) / 36; pts.push(new T.Vector2(a * Math.sin(t), c * Math.cos(t))) }
    for (let i = 36; i >= 0; i--) { const t = t0 + ((t1 - t0) * i) / 36; pts.push(new T.Vector2(rCav * Math.sin(t), rCav * Math.cos(t))) }
    pts.push(pts[0].clone())
    return new T.LatheGeometry(pts, 72)
  }
  K.add(body, v72 ? 'Upper insulation (honeycomb composite)' : 'Upper insulation (glass wool in glass honeycomb)', egg(0, Math.PI / 2), M.coatGrey)
  K.add(body, 'Lower insulation (fibreglass-plastic)', egg(Math.PI / 2, Math.PI), M.lowerShell)
  K.add(body, 'Equator joint band', new T.TorusGeometry(a, 0.012, 8, 96).rotateX(Math.PI / 2), M.band)
  // the titanium sphere: 25 mm walls on V-70, 12 mm on V-72 ([E] RUW-8)
  const p = new T.Group(); p.name = 'inside'; body.add(p)
  const rTi = rCav - 0.004, wall = v72 ? 0.012 : 0.025
  K.add(p, v72 ? 'Titanium sphere (12 mm wall, 105 atm)' : 'Titanium sphere (25 mm wall, 180 atm)', shell(rTi, rTi - wall, 0, Math.PI), M.tiShell)
  const rIn = rTi - wall
  insides(K, p, M, rIn, -0.05, v72 ? [
    ['Gamma spectrometer GS-4', 0.12, 0.05, 0.14, 0.14, 0.14, M.boxG], ['Transmitter (922 MHz)', -0.12, 0.04, 0.14, 0.12, 0.14, M.box],
    ['Heat accumulator (lithium nitrate)', 0.0, -0.15, 0.2, 0.12, 0.08, M.salt],
  ] : [
    ['Lead–zinc battery', 0.12, 0.05, 0.14, 0.14, 0.14, M.boxG], ['Transmitter (922 MHz)', -0.12, 0.04, 0.14, 0.12, 0.14, M.box],
    ['Commutator (failed: temperature only)', 0.0, -0.15, 0.18, 0.1, 0.08, M.box],
  ])
  K.add(p, 'Circulation fan', new T.CylinderGeometry(0.05, 0.05, 0.04, 16), M.box, [0, -0.042 + 0.02, 0.16])
  // the parachute housing on top
  const yTop = c
  K.add(body, v72 ? 'Parachute housing (drogue + main)' : 'Parachute housing (2.8 m² reefed chute)', new T.CylinderGeometry(0.16, 0.18, 0.14, 40), M.lid, [0, yTop + 0.05, 0])
  const yH = yTop + 0.12
  if (!v72) {
    // hemispherical spiral antenna to the zenith
    K.add(body, 'Antenna dome', new T.SphereGeometry(0.14, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.cyl, [0, yH, 0])
    const pts = []
    for (let i = 0; i <= 300; i++) { const u = i / 300, th = (Math.PI / 2) * (1 - u) * 0.98, ph = u * 7 * Math.PI * 2; pts.push(new T.Vector3(0.143 * Math.sin(th) * Math.cos(ph), yH + 0.143 * Math.cos(th), 0.143 * Math.sin(th) * Math.sin(ph))) }
    K.add(body, 'Hemispherical spiral antenna (to the zenith)', new T.TubeGeometry(new T.CatmullRomCurve3(pts), 300, 0.005, 6), M.helix)
  } else {
    // conical spiral antenna (funnel pattern: Earth was low on the horizon at the dayside site)
    K.add(body, 'Antenna cone', new T.ConeGeometry(0.15, 0.3, 32, 1, true).rotateX(Math.PI), M.cyl, [0, yH + 0.15, 0])
    const pts = []
    for (let i = 0; i <= 300; i++) { const u = i / 300, rr = 0.006 + 0.15 * u, ph = u * 8 * Math.PI * 2; pts.push(new T.Vector3((rr + 0.004) * Math.cos(ph), yH + 0.3 * u, (rr + 0.004) * Math.sin(ph))) }
    K.add(body, 'Conical spiral antenna', new T.TubeGeometry(new T.CatmullRomCurve3(pts), 300, 0.005, 6), M.helix)
    // the ejectable flat-disc antenna (spirals on both faces), stowed on the side, its cable to the housing
    const th = 40 * D2R, n = new T.Vector3(Math.sin(th), (c / a) * Math.cos(th), 0).normalize()
    const at = new T.Vector3(a * Math.sin(th), c * Math.cos(th), 0)
    const disc = K.add(body, 'Ejectable disc antenna (stowed)', new T.CylinderGeometry(0.16, 0.16, 0.03, 40), M.cyl, at.clone().addScaledVector(n, 0.012).toArray())
    disc.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n)
    K.tube(body, 'Disc antenna cable', at.clone().addScaledVector(n, 0.03).toArray(), [0.17, yTop + 0.04, 0], 0.006, M.box)
    // red and blue instrument cylinders round the rim; the second red photometer 180 degrees away
    for (const [az, m, nm] of [[100, M.photoRed, 'Photometer IOV-72 (red)'], [140, M.photoBlue, 'Ammonia analyser IAV-72 (blue)'], [280, M.photoRed, 'Photometer IOV-72 (red, second)']]) {
      const t = 80 * D2R, dir = [Math.sin(t) * Math.cos(az * D2R), Math.cos(t) * ey, Math.sin(t) * Math.sin(az * D2R)]
      const pos = new T.Vector3(a * Math.sin(t) * Math.cos(az * D2R), c * Math.cos(t), a * Math.sin(t) * Math.sin(az * D2R))
      const nn = new T.Vector3(...dir).normalize()
      const m2 = K.add(body, nm, new T.CylinderGeometry(0.035, 0.035, 0.12, 16), m, pos.clone().addScaledVector(nn, 0.04).toArray())
      m2.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), nn)
    }
  }
  // the shock-absorber ring underneath
  {
    const sinT = 0.5, y = -c * Math.sqrt(1 - sinT * sinT)
    K.add(body, 'Shock-absorber ring', new T.TorusGeometry(a * sinT + 0.03, 0.045, 12, 64).rotateX(Math.PI / 2), M.strut, [0, y, 0])
  }
  return done(o, opts)
}
export const buildV70 = (opts = {}) => v7x('V-70 (Venera 7)', opts, false)
export const buildV72 = (opts = {}) => v7x('V-72 (Venera 8)', opts, true)

// ============================================================ the 4V landers (from the Venera 13 builder)
function from13(name, opts, info, edit) {
  const M = opts.mat ?? VL_MAT()
  const v = buildVenera13({ mat: M, finish: false })
  for (const k of ['entryTop', 'entryBot', 'bus', 'chute']) v.root.remove(v.groups[k])
  const root = new T.Group(); root.name = name
  const body = v.groups.lander; body.name = 'body'
  v.root.remove(body); root.add(body)
  const kill = (re) => { const out = []; body.traverse((c) => { if (c !== body && re.test(c.name)) out.push(c) }); for (const c of out) c.parent?.remove(c) }
  const o = { root, body, K: kit(body), M, info }
  edit(o, kill)
  return done(o, opts)
}
const ringTop = V13.ring.y + V13.ring.r
const lamps = (K, body, M) => {
  // four halogen lamps on stalks from the landing ring, aimed at the ground the cameras see ("in case" it was dark)
  for (const az of [45, 135, 225, 315]) {
    const c = Math.cos(az * D2R), s = Math.sin(az * D2R), R = V13.ring.R
    K.tube(body, 'Lamp stalk', [c * R, ringTop - 0.01, s * R], [c * (R + 0.06), ringTop + 0.2, s * (R + 0.06)], 0.012, M.strut, 6)
    const h = K.add(body, 'Halogen lamp housing', new T.CylinderGeometry(0.04, 0.03, 0.08, 16), M.drill, [c * (R + 0.08), ringTop + 0.2, s * (R + 0.08)])
    h.rotation.set(s * 0.9, 0, -c * 0.9)
    K.add(h, 'Halogen lamp glass', new T.CircleGeometry(0.038, 16).rotateX(Math.PI / 2), M.lampGlass, [0, -0.041, 0])
  }
}
const anemometer = (K, body, M) => {
  // a cup anemometer on the drag plate ("on the brake")
  const { y: py, rIn, R: pR } = V13.plate, rr = 0.78, a = 200 * D2R
  const yS = py + 0.04 - (0.1 * (rr - rIn)) / (pR - rIn)
  const x = Math.cos(a) * rr, z = Math.sin(a) * rr
  K.tube(body, 'Anemometer mast', [x, yS - 0.008, z], [x, yS + 0.22, z], 0.01, M.strut, 6)
  K.add(body, 'Anemometer hub', new T.SphereGeometry(0.022, 12, 8), M.drill, [x, yS + 0.22, z])
  for (let i = 0; i < 3; i++) {
    const b = (i / 3) * Math.PI * 2, ex = x + Math.cos(b) * 0.09, ez = z + Math.sin(b) * 0.09
    K.tube(body, 'Anemometer arm', [x, yS + 0.22, z], [ex, yS + 0.22, ez], 0.004, M.strut, 6)
    const cup = K.add(body, 'Anemometer cup', new T.SphereGeometry(0.025, 12, 6, 0, Math.PI), M.drill, [ex, yS + 0.22, ez])
    cup.rotation.y = -b
  }
}
export const build4V1 = (opts = {}) => from13('4V-1 (Venera 9/10)', opts, { gen: '4V-1', size: 'cao 2,0 m', mass: '660 kg', design: '10 MPa ≈ 99 atm' }, (o, kill) => {
  kill(/^(Sawtooth crowns|GZU VB02 drill|PrOP-V arm|Colour chart|Groza-2)/)
  lamps(o.K, o.body, o.M)
  anemometer(o.K, o.body, o.M)
})
export const build4V1b = (opts = {}) => from13('4V-1 (Venera 11/12)', opts, { gen: '4V-1 (1978)', size: 'cao 2,0 m', mass: '750 kg', design: '10 MPa ≈ 99 atm' }, (o, kill) => {
  kill(/^(Sawtooth crowns|Colour chart)/)
})
export const build4V1M = (opts = {}) => from13('4V-1M (Venera 13/14)', opts, { gen: '4V-1M', size: 'cao 2,0 m', mass: '750–760 kg', design: '10 MPa ≈ 99 atm' }, () => {})
export const build5VK = (opts = {}) => from13('5VK lander (Vega 1/2)', opts, { gen: '5VK', size: 'cao 2,0 m', mass: '750 kg', design: '10 MPa ≈ 99 atm' }, (o, kill) => {
  const { K, body, M } = o
  // night side: no cameras (the windows, mounts, periscopes and caps go); ISAV-S sits where camera 1 was
  kill(/^(Camera mount|Quartz pressure window|Periscope|Lens cap|Colour chart)/)
  const { cy, rOut } = V13.sphere
  const dy = V13.camY - cy, xs = Math.sqrt(rOut * rOut - dy * dy)
  K.add(body, 'ISAV-S mount', new T.BoxGeometry(0.12, 0.14, 0.16), M.skin, [xs + 0.02, V13.camY, 0])
  K.tube(body, 'ISAV-S UV spectrometer tube (85 cm)', [xs + 0.07, V13.camY, 0], [xs + 0.07 + 0.85 * Math.cos(25 * D2R), V13.camY - 0.85 * Math.sin(25 * D2R), 0], 0.035, M.cyl, 16)
  // damping blades under the aerobrake (anti-spin) and the sleeve that calms the wake of the outside instruments
  const { y: py, rIn, R: pR } = V13.plate
  const under = (r) => py + 0.02 - (0.095 * (r - rIn)) / (pR - rIn)
  const slope = Math.atan(0.095 / (pR - rIn))
  for (let i = 0; i < 8; i++) {
    const az = (i / 8) * Math.PI * 2 + 0.2, r0 = 0.62, r1 = 0.98, rm = (r0 + r1) / 2, h = 0.11
    const f = new T.Group(); f.position.set(Math.cos(az) * rm, under(rm), Math.sin(az) * rm); f.rotation.y = -az; body.add(f)
    const m = K.add(f, 'Damping blade (anti-spin)', new T.BoxGeometry(r1 - r0, h, 0.012), M.plate, [0, -h / 2 + 0.006, 0])
    m.rotation.z = -slope
  }
  const rS = 0.56, yS = under(rS)
  K.add(body, 'Sleeve under the aerobrake', new T.CylinderGeometry(rS, rS, 0.26, 64, 1, true), M.plate, [0, yS - 0.13 + 0.004, 0])
})

// ============================================================ Vega's balloon (aerostat): 3.4 m envelope, 13 m tether, 1.2 m gondola
export function buildVegaBalloon(opts = {}) {
  const o = wrap('Vega aerostat', opts.mat ?? VL_MAT(), { gen: 'Vega · khí cầu', size: 'Ø 3,4 m · dây 13 m', mass: '21 kg' })
  const { K, M, body } = o
  // gondola, 1.2 m: sensor boom (bottom), the transmitter/battery section, the conical antenna on top
  K.tube(body, 'Gondola sensor boom (nephelometer, anemometer)', [0, 0, 0], [0, 0.36, 0], 0.012, M.strut, 6)
  K.add(body, 'Nephelometer', new T.BoxGeometry(0.06, 0.08, 0.06), M.box, [0, 0.06, 0.035])
  K.add(body, 'Electronics and 16 lithium cells (300 Wh)', new T.CylinderGeometry(0.065, 0.065, 0.42, 20), M.busPaint, [0, 0.36 + 0.21, 0])
  K.add(body, 'Transmitter antenna (cone, 18 cm band)', new T.ConeGeometry(0.11, 0.42, 24, 1, true), M.cyl, [0, 0.78 + 0.21, 0])
  K.add(body, 'Antenna base disc', new T.CylinderGeometry(0.11, 0.11, 0.01, 24), M.band, [0, 0.78, 0])
  // tether and envelope
  const yB = 1.2 + 13
  K.tube(body, 'Kapron tether (13 m)', [0, 1.19, 0], [0, yB + 0.02, 0], 0.005, M.tether, 6)
  K.add(body, 'Envelope fitting', new T.CylinderGeometry(0.06, 0.06, 0.1, 16), M.band, [0, yB + 0.05, 0])
  K.add(body, 'Balloon envelope (Ø 3.4 m, helium)', new T.SphereGeometry(1.7, 48, 24), M.balloon, [0, yB + 0.09 + 1.7, 0])
  return done(o, opts)
}

// ============================================================ 4V-2 (Venera 15/16): the lander slot holds a radar
export function build4V2(opts = {}) {
  const M = opts.mat ?? VL_MAT()
  const v = buildVenera13({ mat: M, finish: false })
  for (const k of ['entryTop', 'entryBot', 'chute', 'lander']) v.root.remove(v.groups[k])
  const root = new T.Group(); root.name = '4V-2 (Venera 15/16)'
  const body = v.groups.bus; body.name = 'body'
  v.root.remove(body); root.add(body)
  const K = kit(body)
  // much larger solar batteries (MODEL: the wings 1.6x longer)
  body.traverse((c) => { if (c.name === 'Solar wing') c.scale.set(1.6, 1, 1) })
  // a deck on the adapter, the reflector's backbone, the 6.0 x 1.4 m parabolic-cylinder reflector looking sideways (+x)
  K.add(body, 'SAR mounting deck', new T.CylinderGeometry(0.62, 0.62, 0.04, 48), M.busPaint, [0, 0.02, 0])
  const y0 = 0.04, L = 6.0, W = 1.4, f = 0.55
  K.add(body, 'SAR backbone', new T.BoxGeometry(0.16, L, 0.16), M.strut, [-0.08, y0 + L / 2, 0])
  {
    const nx = 24, ny = 12, pos = [], idx = []
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const z = -W / 2 + (W * i) / nx, y = y0 + 0.05 + ((L - 0.1) * j) / ny
      pos.push((z * z) / (4 * f), y, z)
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    K.add(body, 'Polyus-V SAR reflector (MODEL 6.0 × 1.4 m)', g, M.sar)
    for (let j = 0; j <= 4; j++) {
      const y = y0 + 0.05 + ((L - 0.1) * j) / 4, pts = []
      for (let i = 0; i <= 16; i++) { const z = -W / 2 + (W * i) / 16; pts.push(new T.Vector3((z * z) / (4 * f) - 0.006, y, z)) }
      K.add(body, 'Reflector rib', new T.TubeGeometry(new T.CatmullRomCurve3(pts), 32, 0.01, 6), M.strut)
    }
    K.add(body, 'SAR feed', new T.BoxGeometry(0.06, L - 0.4, 0.06), M.box, [f, y0 + L / 2, 0])
    for (const yy of [0.6, L / 2, L - 0.6]) for (const s of [1, -1]) K.tube(body, 'Feed strut', [0.01, y0 + yy, s * 0.02], [f - 0.03, y0 + yy, s * 0.02], 0.01, M.strut, 6)
  }
  // the 1 m radio-altimeter dish on the backbone's back
  {
    const dg = new T.Group(); dg.name = 'Altimeter'; dg.position.set(-0.16, y0 + 1.2, 0); body.add(dg)
    K.tube(dg, 'Altimeter mast', [0.005, 0, 0], [-0.35, 0, 0], 0.025, M.strut, 8)
    const pts = []; for (let i = 0; i <= 12; i++) { const rr = (0.5 * i) / 12; pts.push(new T.Vector2(rr, (rr * rr) / (4 * 0.35))) }
    const d = K.add(dg, 'Radio-altimeter dish (1 m)', new T.LatheGeometry(pts, 40), M.dish, [-0.35, 0, 0])
    d.rotation.z = Math.PI / 2
  }
  const o = { root, body, K, M, info: { gen: '4V-2', size: 'radar 6,0 × 1,4 m (MÔ HÌNH)', mass: '5.250 kg', design: '—' } }
  return done(o, opts)
}

export const BUILDERS = { '3MV': build3MV, 'V-67': buildV67, 'V-69': buildV69, 'V-70': buildV70, 'V-72': buildV72, '4V-1': build4V1, '4V-1b': build4V1b, '4V-1M': build4V1M, '5VK': build5VK, balloon: buildVegaBalloon, '4V-2': build4V2 }
