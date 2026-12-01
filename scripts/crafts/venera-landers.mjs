// Venera descent vehicles, generation by generation (1962-1985), for the "Tiến hoá Venera" page (browser-safe: three.js
// only). Numbers: teardown/venera-evo-shared/FACTS.md §2 (build sheets). Metres. Every builder puts its lowest point on
// y = 0 and its axis on y (the end that faces up under the parachute is +y), so the page can stand them side by side.
// MODEL (no source gives it; drawn, labelled on the page): every outer profile below the size class (3MV 0.9 m sphere,
// V-67/V-69 Ø 1.03 m with a flat lid, V-70/V-72 an egg 1.0 x 1.1 m), wall thicknesses except V-70/V-72's titanium
// (25 -> 12 mm, [E]), the placement of every antenna, port, bolt row and box round the axis, panel and gore layouts on
// the shells (drawn at the scale of museum hardware: ~0.3-0.4 m gores, fastener rows at 4-5 cm), Vega's blades and
// sleeve, the 4V-2 radar's structure (the 6 x 1.4 m size is NSSDC's, [E]).
// The 4V landers reuse buildVenera13 (venera13.mjs) and take off or add what each pair of flights did not / did carry:
// 9/10 four halogen lamps + a cup anemometer, no drill; 11/12 drill, PrOP-V, Groza, no lamps, no crowns; 13/14 as built;
// Vega no cameras, blades under the brake, a sleeve, the ISAV-S gas pipe down to the landing ring.
// Export (Unreal): every lid, cover, chute pack, ejectable antenna and hinge is a pivot_* at its hinge / separation plane;
// everything inside a pressure hull is cutaway-only.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { finish, paintPanelTex, pivot, markCutaway } from './finish.mjs'
import { V13, V13_MAT, buildVenera13 } from './venera13.mjs'

const D2R = Math.PI / 180
const Y = new T.Vector3(0, 1, 0)

export const VL_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, side: T.DoubleSide, ...extra })
  // a textured paint: map from paintPanelTex (null without a DOM -> flat colour), relief as soft paint unless told
  const tex = (name, base, roughness, metalness, p, kind = 'paint') => ((t) => std(name, t ? 0xffffff : new T.Color(base).getHex(), roughness, metalness, { map: t, userData: { kind } }))(paintPanelTex({ base, ...p }))
  return {
    ...V13_MAT(),
    // moulded glass-textolite heat shields (Mitchell: the flown capsules sat in "a thick dark-colored heat shield"): big
    // moulded segments, no rivets, a mottled resin tone
    ablative: tex('Ablative heat shield (dark glass-textolite)', '#4a3b30', 0.85, 0.05, { panelW: 0.27, panelH: 0.27, seam: 0.3, rivets: false, grime: 0.55, streaks: 0, tone: 0.07, stagger: true, seed: 41, tileM: 0.54 }),
    ablativeDark: tex('Ablative heat shield, thicker (V-69)', '#34291f', 0.88, 0.05, { panelW: 0.27, panelH: 0.27, seam: 0.3, rivets: false, grime: 0.6, streaks: 0, tone: 0.07, stagger: true, seed: 43, tileM: 0.54 }),
    // V-67/V-69 parachute compartment: white thermal coating over riveted gores (~0.4 m x 0.32 m), fasteners at 4.5 cm
    coat: tex('Upper shell (white thermal coating)', '#dedbd2', 0.6, 0.1, { panelW: 0.405, panelH: 0.32, seam: 0.45, rivets: true, rivetPitch: 0.045, grime: 0.22, streaks: 0.08, tone: 0.03, stagger: false, seed: 37, tileM: 0.81 }),
    // 3MV: Siddiqi has one "thermal coating" over the pressurised lander; colour and gores MODEL (dark, as flown heat shields)
    coat3: tex('Heat-protective coating (3MV, colour MODEL)', '#5b4e43', 0.8, 0.05, { panelW: 0.354, panelH: 0.354, seam: 0.3, rivets: false, grime: 0.45, streaks: 0, tone: 0.05, stagger: false, seed: 47, tileM: 0.708 }),
    // V-70/V-72: painted glass-honeycomb tiles bonded edge to edge (no rivets [E]), each tile its own tone, filled joints
    coatGrey: tex('Insulation shell (glass honeycomb, grey paint)', '#c4c3bd', 0.62, 0.15, { panelW: 0.262, panelH: 0.26, seam: 0.6, rivets: false, grime: 0.32, streaks: 0.05, tone: 0.06, stagger: true, seed: 23, tileM: 0.524 }),
    // moulded fibreglass-plastic: a resin laminate in big gores, the glass weave as relief (kind cloth) [E]
    lowerShell: tex('Lower insulation (fibreglass-plastic)', '#6d6255', 0.75, 0.1, { panelW: 0.393, panelH: 0.43, seam: 0.35, rivets: false, grime: 0.55, streaks: 0, tone: 0.06, stagger: false, seed: 29, tileM: 0.786 }, 'cloth'),
    alu: std('AMg-6 pressure hull (aluminium-magnesium)', 0xa7abb0, 0.4, 0.85),
    alu3: std('Pressurised hull (aluminium alloy, MODEL)', 0xa9adb1, 0.42, 0.85),
    tiShell: std('Titanium pressure sphere (VT-6)', 0x8d9298, 0.35, 0.9),
    band: std('Joint band (steel)', 0x9a9ea3, 0.4, 0.85),
    bolt: std('Fastener heads (cadmium-plated steel)', 0x8e9195, 0.38, 0.85),
    lid: std('Parachute compartment lid', 0xcfcdc5, 0.55, 0.3, { userData: { kind: 'paint' } }),
    // V-72's photometers and ammonia analyser: bare metal housings with a glass window on the photometers (Mitchell's
    // "red and blue cylinders" describe a museum model's colour coding, not flight finish; MODEL)
    sensor: std('Sensor housing (stainless steel)', 0xa4a7ab, 0.32, 0.85),
    sensorWin: std('Photometer window (glass)', 0x1d2731, 0.08, 0.4),
    lampGlass: std('Halogen lamp glass', 0xfff2c8, 0.15, 0.1, { emissive: 0x6b5a2a }),
    balloon: std('Balloon envelope (Ftorlon cloth + film)', 0xf2f0ea, 0.55, 0.05),
    tether: std('Kapron tether', 0xd8d2c0, 0.8, 0),
    // Polyus-V: a solid reflector of painted panels (1 m along the antenna x 0.35 m across), its back skin and frame
    sar: tex('SAR reflector face (white paint, bonded panels)', '#dedcd5', 0.5, 0.15, { panelW: 0.35, panelH: 1.0, seam: 0.4, rivets: true, rivetPitch: 0.05, grime: 0.12, streaks: 0, tone: 0.02, stagger: false, seed: 53, tileM: 1.4 }),
    sarBack: std('SAR reflector back skin (aluminium)', 0x9fa3a8, 0.45, 0.75),
    sarFrame: std('SAR frame (aluminium alloy)', 0xb5b8bb, 0.4, 0.8),
    feed: std('SAR feed waveguide (silver-plated)', 0xc9ccd0, 0.28, 0.9),
    pennant: std('Pennant globe (Soviet coat of arms)', 0xc9a23a, 0.3, 0.9),
  }
}

// ------------------------------------------------------------ small kit
function kit(g) {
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
  // many small heads in ONE mesh: spots = [[point, outward normal]], each a hexagonal head r x h, sunk `sink`
  const bolts = (p, name, spots, r, h, mat, sink = 0.003) => {
    const q = new T.Quaternion()
    const geos = spots.map(([at, n]) => {
      const g = new T.CylinderGeometry(r, r, h, 6).translate(0, h / 2 - sink, 0)
      g.applyQuaternion(q.setFromUnitVectors(Y, n.clone().normalize()))
      return g.translate(at.x, at.y, at.z)
    })
    return add(p, name, mergeGeometries(geos), mat)
  }
  return { add, tube, radial, bolts }
}
/** n spots round a body of revolution: radius rr at height y, normal (nx outward, ny up) */
function ringSpots(n, rr, y, ny = 0, phase = 0) {
  const out = []
  for (let i = 0; i < n; i++) {
    const a = phase + (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    out.push([new T.Vector3(c * rr, y, s * rr), new T.Vector3(c, ny, s)])
  }
  return out
}
/** a thick shell of revolution: outer arc then inner arc back (closed), so a cut shows its wall */
function shell(rO, rI, th0, th1, n = 40, ey = 1) {
  const pts = []
  for (let i = 0; i <= n; i++) { const t = th0 + ((th1 - th0) * i) / n; pts.push(new T.Vector2(rO * Math.sin(t), ey * rO * Math.cos(t))) }
  for (let i = n; i >= 0; i--) { const t = th0 + ((th1 - th0) * i) / n; pts.push(new T.Vector2(rI * Math.sin(t), ey * rI * Math.cos(t))) }
  pts.push(pts[0].clone())
  return new T.LatheGeometry(pts, 72)
}
/** a closed rectangular ring section (r0..r1 x h), swept phi0..phi0+dphi round y, base at y = 0 */
function annulus(r0, r1, h, phi0 = 0, dphi = Math.PI * 2, seg = 48) {
  const pts = [new T.Vector2(r0, 0), new T.Vector2(r1, 0), new T.Vector2(r1, h), new T.Vector2(r0, h), new T.Vector2(r0, 0)]
  return new T.LatheGeometry(pts, seg, phi0, dphi)
}
/** stand the content on y = 0 */
function ground(root, body) {
  root.updateMatrixWorld(true)
  const b = new T.Box3().setFromObject(body)
  body.position.y -= b.min.y
  return b.max.y - b.min.y
}
/** the inside of a pressure sphere: lining, a deck, boxes on it (all touching); yCut: the lining stops below that height */
function insides(K, p, M, ri, deckY, boxes, yCut = null) {
  const th0 = yCut == null ? 0 : Math.acos(Math.min(1, yCut / (ri - 0.008)))
  K.add(p, 'Inner lining (fibreglass + foil)', new T.SphereGeometry(ri - 0.008, 40, 20, 0, Math.PI * 2, th0, Math.PI - th0), M.inner)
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
/** the group of everything inside the pressure hull: cutaway-only */
function inside(body) {
  const p = new T.Group(); p.name = 'inside'; body.add(p)
  return markCutaway(p)
}
function done(o, opts) {
  o.height = ground(o.root, o.body)
  finish(o.root, opts.finish)
  return { root: o.root, mat: o.M, height: o.height, info: o.info }
}

// ============================================================ 2MV / 3MV capsule (1962-1965): a 0.9 m sphere built to float
// Power on descent: chemical batteries only (TASS/Pravda 6 Mar 1966; Siddiqi): the solar panels were on the bus's two
// wings. One heat-protective coating over the whole sphere (no source splits it into an ablative half and a white half).
export function build3MV(opts = {}) {
  const o = wrap('3MV descent capsule', opts.mat ?? VL_MAT(), { gen: '3MV', size: 'Ø 0,9 m', mass: '≈ 300 kg' })
  const { K, M, body } = o
  const R = 0.45, ri = 0.4
  K.add(body, 'Heat-protective coating (whole sphere)', shell(R, ri, 0, Math.PI, 72), M.coat3)
  // MODEL: an equator joint (two half-shells) with its bolt ring
  K.add(body, 'Equator joint band', new T.TorusGeometry(R, 0.012, 8, 96).rotateX(Math.PI / 2), M.band)
  K.bolts(body, 'Equator joint bolts (×32)', ringSpots(32, R + 0.01, 0), 0.007, 0.008, M.bolt)
  // MODEL: the parachute hatch at the top (pivot at its seat) and two stub antennas of the 32 cm band beside it
  const hatch = pivot(body, 'parachute_hatch', [0, R - 0.01, 0], [0, 1, 0])
  K.add(hatch, 'Parachute hatch boss (MODEL)', new T.CylinderGeometry(0.08, 0.09, 0.06, 24), M.lid, [0, 0.03, 0])
  K.bolts(hatch, 'Hatch pyro bolts (×6)', ringSpots(6, 0.068, 0.06, 1, 0.3).map(([p]) => [p, Y.clone()]), 0.008, 0.01, M.bolt)
  for (const s of [1, -1]) {
    const x = s * 0.14, y = Math.sqrt(R * R - x * x)
    K.add(body, 'Stub antenna base (MODEL)', new T.CylinderGeometry(0.018, 0.022, 0.03, 12), M.band, [x, y + 0.008, 0])
    K.tube(body, 'Stub antenna (32 cm band, MODEL)', [x, y + 0.015, 0], [s * 0.22, y + 0.24, 0], 0.008, M.strut, 6)
  }
  // inside: the hull, the 3-stage chute pack under the hatch, ammonia cooling, the wave-motion switch, the pennant
  const p = inside(body)
  const rh = ri - 0.004
  K.add(p, 'Pressurised hull (aluminium alloy, MODEL)', new T.SphereGeometry(rh, 40, 20), M.alu3)
  insides(K, p, M, rh, -0.04, [
    ['Chemical batteries (sole power on descent)', 0.13, 0.1, 0.16, 0.14, 0.16, M.boxG],
    ['Transmitter 1 (32 cm band)', -0.13, 0.1, 0.14, 0.12, 0.14, M.box],
    ['Transmitter 2 (32 cm band)', -0.13, -0.08, 0.14, 0.12, 0.14, M.box],
    ['Timer and two crystal oscillators', 0.1, -0.16, 0.18, 0.1, 0.1, M.box],
  ])
  K.add(p, 'Parachute pack (3-stage)', new T.CylinderGeometry(0.12, 0.12, 0.16, 32), M.chute, [0, 0.29, 0])
  K.add(p, 'Ammonia coolant tank', new T.SphereGeometry(0.07, 20, 10), M.salt, [0.02, 0.1, 0.04])
  K.tube(p, 'Ammonia tank strut', [0.02, -0.032, 0.04], [0.02, 0.035, 0.04], 0.012, M.strut)
  K.add(p, 'Mercury level switch (wave motion)', new T.CylinderGeometry(0.025, 0.025, 0.08, 12), M.drill, [-0.02, -0.032 + 0.04, -0.25])
  // the pennant: a 70 mm globe with the Soviet coat of arms
  K.add(p, 'Pennant: globe with the Soviet coat of arms (70 mm)', new T.SphereGeometry(0.035, 24, 12), M.pennant, [0.06, -0.032 + 0.035, 0.24])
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
  // the lid (pyro-ejected at 0.6 atm): an annulus round the antenna's seat, its pyro ring and explosive bolts (MODEL: 8)
  {
    const lid = pivot(body, 'lid', [0, yLid, 0], [0, 1, 0])
    K.add(lid, 'Flat lid (pyro-ejected at 0.6 atm)', annulus(0.135, rLid - 0.01, 0.02, 0, Math.PI * 2, 72), M.lid)
    K.add(lid, 'Lid pyro ring', new T.TorusGeometry(rLid - 0.01, 0.012, 8, 72).rotateX(Math.PI / 2), M.band, [0, 0.01, 0])
    K.bolts(lid, 'Lid explosive bolts (×8)', ringSpots(8, rLid - 0.05, 0.02, 0, 0.2).map(([p]) => [p, Y.clone()]), 0.012, 0.014, M.bolt)
  }
  K.add(body, 'Compartment joint band', new T.TorusGeometry(R, 0.014, 8, 96).rotateX(Math.PI / 2), M.band)
  K.bolts(body, 'Joint band bolts (×40)', ringSpots(40, R + 0.012, 0), 0.007, 0.008, M.bolt)
  if (v69) for (const y of [-0.16, 0.16]) {
    const rr = Math.sqrt(R * R - y * y)
    K.add(body, 'Reinforcing band (+27 kg of structure)', new T.TorusGeometry(rr, 0.012, 8, 96).rotateX(Math.PI / 2), M.band, [0, y, 0])
    K.bolts(body, 'Reinforcing band rivets (×48)', ringSpots(48, rr + 0.01, y, y / rr, 0.06), 0.005, 0.006, M.bolt)
  }
  // the 922 MHz helical antenna on the compartment's centre (inside the lid's ring), its ground plane
  K.add(body, 'Antenna ground plane', new T.CylinderGeometry(0.13, 0.13, 0.012, 32), M.band, [0, yLid + 0.006, 0])
  K.add(body, 'Antenna mast', new T.CylinderGeometry(0.05, 0.05, 0.32, 16), M.lid, [0, yLid + 0.012 + 0.16, 0])
  helix(K, body, 'Helical antenna (922 MHz, to the zenith)', 0.058, yLid + 0.03, yLid + 0.32, 6, 0.006, M.helix)
  // the two radar-altimeter antennas, stowed flat against the upper shell; they swing out with the main chute (pivot at
  // the hinge on their upper edge, axis along the shell's tangent)
  for (const s of [1, -1]) {
    const th = 62 * D2R
    const n = new T.Vector3(s * Math.sin(th), Math.cos(th), 0)
    const up = new T.Vector3(-s * Math.cos(th), Math.sin(th), 0) // along the shell toward the pole
    const c = n.clone().multiplyScalar(R + 0.004)
    const hinge = c.clone().addScaledVector(up, 0.1).addScaledVector(n, 0.012)
    K.add(body, 'Altimeter antenna hinge knuckle', new T.CylinderGeometry(0.012, 0.012, 0.12, 12).rotateX(Math.PI / 2), M.band, hinge.toArray())
    const pv = pivot(body, `altimeter_antenna_${s > 0 ? '+x' : '-x'}`, hinge.toArray(), [0, 0, 1])
    const m = K.add(pv, 'Radar-altimeter antenna (stowed)', new T.BoxGeometry(0.2, 0.024, 0.16), M.lid, c.clone().sub(hinge).toArray())
    m.quaternion.setFromUnitVectors(Y, n)
  }
  // ports round the upper shell (thermometers, barometers; V-69 had six barometers in three ranges), each in a flange
  const nP = v69 ? 6 : 3
  for (let i = 0; i < nP; i++) {
    const a = (i / nP) * Math.PI * 2 + 0.5, th = 75 * D2R
    const dir = [Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a)]
    K.radial(body, 'Port flange', dir, R, 0.034, 0.012, M.band, 0.006)
    K.radial(body, v69 ? 'Barometer port' : 'Sensor port (thermometer / barometer)', dir, R, 0.02, 0.05, M.drill)
  }
  // inside: the AMg-6 hull, a bulkhead, the parachute pack above it, the damper and electronics below
  const p = inside(body)
  K.add(p, 'AMg-6 pressure hull', new T.SphereGeometry(ri - 0.005, 48, 24, 0, Math.PI * 2, thLidIn, Math.PI - thLidIn), M.alu)
  insides(K, p, M, ri - 0.005, -0.08, [
    // Mitchell: "100 minutes of battery life"; the 84 Ah NiCd battery belonged to the bus, not the capsule
    ['Batteries (≈100 min)', 0.14, 0.06, 0.18, 0.16, 0.18, M.boxG], ['Transmitters (1 bit/s)', -0.14, 0.04, 0.16, 0.14, 0.16, M.box],
    [v69 ? 'Improved gas analysers' : 'Gas analysers G-8 / G-10', 0.02, -0.18, 0.22, 0.12, 0.1, M.box],
  ], 0.32)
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
  // a point on the egg at polar angle t, azimuth az (degrees), and its outward normal
  const onEgg = (t, az) => {
    const ca = Math.cos(az * D2R), sa = Math.sin(az * D2R)
    return [new T.Vector3(a * Math.sin(t) * ca, c * Math.cos(t), a * Math.sin(t) * sa), new T.Vector3(Math.sin(t) * ca / a, Math.cos(t) / c, Math.sin(t) * sa / a).normalize()]
  }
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
  K.bolts(body, 'Joint band bolts (×40)', ringSpots(40, a + 0.01, 0), 0.007, 0.008, M.bolt)
  // MODEL: three hoisting lugs on the upper shoulder (how the capsule is lifted onto the bus), fastened through the shell
  for (const az of [30, 150, 270]) {
    const [pt, n] = onEgg(50 * D2R, az)
    const m = K.add(body, 'Hoisting lug (MODEL)', new T.BoxGeometry(0.05, 0.03, 0.07), M.band, pt.clone().addScaledVector(n, 0.01).toArray())
    m.quaternion.setFromUnitVectors(Y, n)
    K.bolts(body, 'Lug fasteners', [-1, 1].map((k) => { const [q, nq] = onEgg(50 * D2R + k * 0.075, az); return [q, nq] }), 0.007, 0.008, M.bolt)
  }
  // thermometer / barometer ports through the upper insulation (V-70 T and p; V-72 4 thermometers + 4 barometers)
  for (let i = 0; i < (v72 ? 4 : 3); i++) {
    const az = 200 + i * (v72 ? 32 : 40)
    const [pt, n] = onEgg(68 * D2R, az)
    const f = K.add(body, 'Port flange', new T.CylinderGeometry(0.032, 0.032, 0.012, 16), M.band, pt.clone().addScaledVector(n, 0.0).toArray())
    f.quaternion.setFromUnitVectors(Y, n)
    const s = K.add(body, 'Sensor port (thermometer / barometer)', new T.CylinderGeometry(0.018, 0.018, 0.05, 12), M.drill, pt.clone().addScaledVector(n, 0.02).toArray())
    s.quaternion.setFromUnitVectors(Y, n)
  }
  // the titanium sphere: 25 mm walls on V-70, 12 mm on V-72 ([E] RUW-8)
  const p = inside(body)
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
  // the parachute housing on top: a fixed base and a post that carries the antenna; the chute leaves through two
  // half-ring covers that swing open outward (MODEL), pivots at their lower outer edge
  const yTop = c, yB = yTop + 0.07, yH = yTop + 0.12
  K.add(body, v72 ? 'Parachute housing (drogue + main)' : 'Parachute housing (2.8 m² reefed chute)', new T.CylinderGeometry(0.17, 0.18, 0.09, 40), M.lid, [0, yTop + 0.025, 0])
  K.add(body, 'Antenna post', new T.CylinderGeometry(0.1, 0.1, yH - yB, 32), M.lid, [0, (yB + yH) / 2, 0])
  for (const s of [1, -1]) {
    const pv = pivot(body, `parachute_cover_${s > 0 ? '+x' : '-x'}`, [s * 0.165, yB, 0], [0, 0, 1])
    K.add(pv, 'Parachute cover (half ring)', annulus(0.1, 0.165, yH - yB, s > 0 ? 0 : Math.PI, Math.PI, 24).translate(-s * 0.165, 0, 0), M.lid)
  }
  K.bolts(body, 'Housing bolts (×16)', ringSpots(16, 0.18, yTop + 0.01, 0), 0.007, 0.008, M.bolt)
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
    // the ejectable flat-disc antenna (spirals on both faces), stowed on the side (pivot at its seat), its cable
    const th = 40 * D2R
    const [at, n] = onEgg(th, 0)
    const pd = pivot(body, 'disc_antenna', at.toArray(), n.toArray())
    const disc = K.add(pd, 'Ejectable disc antenna (stowed)', new T.CylinderGeometry(0.16, 0.16, 0.03, 40), M.cyl, n.clone().multiplyScalar(0.012).toArray())
    disc.quaternion.setFromUnitVectors(Y, n)
    K.tube(body, 'Disc antenna cable', at.clone().addScaledVector(n, 0.03).toArray(), [0.17, yTop + 0.04, 0], 0.006, M.box)
    // round the rim: photometer, ammonia analyser, the radar-altimeter antenna; the second photometer 180 degrees from
    // the first (Mitchell's layout). Bare metal housings emerging from the hull, a glass window on each photometer.
    for (const [az, kind, nm] of [[100, 'photo', 'Photometer IOV-72'], [140, 'nh3', 'Ammonia analyser IAV-72'], [280, 'photo', 'Photometer IOV-72 (second)']]) {
      const [pt, nn] = onEgg(80 * D2R, az)
      const f = K.add(body, 'Sensor flange', new T.CylinderGeometry(0.05, 0.05, 0.012, 20), M.band, pt.toArray())
      f.quaternion.setFromUnitVectors(Y, nn)
      const m2 = K.add(body, nm, new T.CylinderGeometry(0.035, 0.035, 0.12, 20), M.sensor, pt.clone().addScaledVector(nn, 0.04).toArray())
      m2.quaternion.setFromUnitVectors(Y, nn)
      const end = pt.clone().addScaledVector(nn, 0.1)
      const cap = K.add(body, kind === 'photo' ? 'Photometer window (CdS cell behind)' : 'Analyser gas inlet cap', kind === 'photo' ? new T.CylinderGeometry(0.026, 0.026, 0.006, 20) : new T.CylinderGeometry(0.02, 0.028, 0.02, 16), kind === 'photo' ? M.sensorWin : M.sensor, end.toArray())
      cap.quaternion.setFromUnitVectors(Y, nn)
    }
    {
      const [pt, nn] = onEgg(78 * D2R, 200)
      const m = K.add(body, 'Radar-altimeter antenna', new T.BoxGeometry(0.16, 0.03, 0.12), M.lid, pt.clone().addScaledVector(nn, 0.01).toArray())
      m.quaternion.setFromUnitVectors(Y, nn)
    }
    // MODEL: the cooling-conduit connector from the bus (pre-cooling before separation), capped
    {
      const [pt, nn] = onEgg(32 * D2R, 230)
      const m = K.add(body, 'Cooling conduit connector (from the bus)', new T.CylinderGeometry(0.03, 0.035, 0.05, 16), M.band, pt.clone().addScaledVector(nn, 0.015).toArray())
      m.quaternion.setFromUnitVectors(Y, nn)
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
/** the builder's group as the body of another craft: drop the Venera 13 separation pivot flag it carries */
function unpivot(g) { delete g.userData.pivot; delete g.userData.pivotAt; delete g.userData.axis }
function from13(name, opts, info, edit) {
  const M = opts.mat ?? VL_MAT()
  const v = buildVenera13({ mat: M, finish: false })
  for (const k of ['entryTop', 'entryBot', 'bus', 'chute']) v.root.remove(v.groups[k])
  const root = new T.Group(); root.name = name
  const body = v.groups.lander; body.name = 'body'; unpivot(body)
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
  // ISAV-S unit K: the 85 cm external pipe the atmosphere flows through, from the hull "extending down to the landing
  // ring" (Mitchell, Vega page). It runs down and round the axis (toward -z, clear of the drill on +z) to a foot on the
  // ring's top: 0.85 m long, a gas inlet at the top, the outlet at the foot.
  {
    const A = [xs + 0.035, V13.camY - 0.065, 0]
    const az = -65 * D2R, B = [Math.cos(az) * V13.ring.R, ringTop - 0.005, Math.sin(az) * V13.ring.R]
    K.tube(body, 'ISAV-S gas pipe (unit K, 85 cm, down to the landing ring)', A, B, 0.03, M.sensor, 16)
    K.add(body, 'ISAV-S pipe foot', new T.CylinderGeometry(0.042, 0.05, 0.03, 16), M.sensor, [B[0], ringTop + 0.008, B[2]])
    K.add(body, 'ISAV-S gas inlet', new T.CylinderGeometry(0.04, 0.04, 0.03, 16), M.sensor, [A[0], A[1] + 0.012, A[2]])
  }
  // damping blades under the aerobrake (anti-spin) and the sleeve that calms the wake of the outside instruments
  const { y: py, rIn, R: pR } = V13.plate
  const under = (r) => py + 0.02 - (0.095 * (r - rIn)) / (pR - rIn)
  const slope = Math.atan(0.095 / (pR - rIn))
  for (let i = 0; i < 8; i++) {
    const az = (i / 8) * Math.PI * 2 + 0.2, r0 = 0.62, r1 = 0.98, rm = (r0 + r1) / 2, h = 0.11
    const f = new T.Group(); f.name = 'Damping blade mount'; f.position.set(Math.cos(az) * rm, under(rm), Math.sin(az) * rm); f.rotation.y = -az; body.add(f)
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
// Polyus-V: NSSDC gives "a 6 m diameter, 1.4 m tall parabolic dish" at one end of the cylinder ([E]; read as a 6 m long,
// 1.4 m wide parabolic-cylinder reflector, the shape every photo shows) with a 1 m radio-altimeter dish at the same end.
// MODEL: focal length 0.5 m, a solid reflector of bonded panels on nine curved ribs (two of them the end frames), two
// back beams and a keel down to the deck, edge rails, a line feed (slotted waveguide) on the focal line held by V struts
// at five stations, the waveguide run down to the bus. Fixed (not deployed), so no pivot.
export function build4V2(opts = {}) {
  const M = opts.mat ?? VL_MAT()
  const v = buildVenera13({ mat: M, finish: false })
  for (const k of ['entryTop', 'entryBot', 'chute', 'lander']) v.root.remove(v.groups[k])
  const root = new T.Group(); root.name = '4V-2 (Venera 15/16)'
  const body = v.groups.bus; body.name = 'body'; unpivot(body)
  v.root.remove(body); root.add(body)
  const K = kit(body)
  // much larger solar batteries (MODEL: the wings 1.6x longer), rebuilt at length (not scaled, so the textures stay true)
  const k = 1.6, { wingL, wingW } = V13.bus
  body.traverse((w) => {
    if (w.name !== 'Solar wing') return
    const s = Math.sign(w.position.x)
    for (const c of w.children) {
      if (/^Solar panel|^Panel back/.test(c.name)) {
        c.geometry.dispose()
        c.geometry = new T.PlaneGeometry(wingL * k, wingW); if (/^Panel back/.test(c.name)) c.geometry.rotateY(Math.PI)
        c.position.x = s * (0.3 + (wingL * k) / 2)
        if (/^Solar panel/.test(c.name)) c.name = 'Solar panel (MODEL 1.6× longer)'
      } else if (/^Micro-thruster/.test(c.name)) c.position.x = s * (0.3 + wingL * k)
      else if (/^Relay helix/.test(c.name)) c.position.x = s * (0.3 + wingL * k * 0.6)
    }
  })
  // the deck on the adapter's top ring (where the entry sphere sat on 4V-1/4V-1M)
  const yAd = V13.entry.cy - Math.sqrt(V13.entry.R ** 2 - 0.36)
  K.add(body, 'SAR mounting deck', new T.CylinderGeometry(0.62, 0.62, 0.04, 48), M.busPaint, [0, yAd + 0.02, 0])
  const yD = yAd + 0.04, y0 = yD + 0.31, L = 6.0, W = 1.4, f = 0.5, t = 0.012, xv = -0.1, ribD = 0.08
  const px = (w) => xv + (w * w) / (4 * f) // the reflector's face at w across the aperture (world z = -w), opening +x
  // reflector face (panels) and its back skin: two grids t apart
  const grid = (off, name, mat) => {
    const nx = 28, ny = 24, pos = [], uv = [], idx = []
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const w = -W / 2 + (W * i) / nx
      pos.push(px(w) - off, y0 + (L * j) / ny, -w); uv.push(i / nx, j / ny)
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; idx.push(q, q + nx + 2, q + 1, q, q + nx + 1, q + nx + 2) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
    return K.add(body, name, g, mat)
  }
  grid(0, 'Polyus-V SAR reflector face (6 × 1.4 m)', M.sar)
  grid(t, 'SAR reflector back skin', M.sarBack)
  // nine curved ribs behind the skin (constant depth), the first and last close the trough's ends
  const ribShape = () => {
    const s = new T.Shape(), n = 24
    for (let i = 0; i <= n; i++) { const w = -W / 2 + (W * i) / n; i ? s.lineTo(px(w) - t, w) : s.moveTo(px(w) - t, w) }
    for (let i = n; i >= 0; i--) { const w = -W / 2 + (W * i) / n; s.lineTo(px(w) - t - ribD, w) }
    return s
  }
  for (let i = 0; i <= 8; i++) {
    const g = new T.ExtrudeGeometry(ribShape(), { depth: 0.02, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2)
    // after the rotation the shape's y (= w) runs along -z and the extrusion along +y: world z = -w as for the face
    const yy = i === 8 ? y0 + L - 0.02 : y0 + (L * i) / 8 - (i ? 0.01 : 0)
    K.add(body, i === 0 || i === 8 ? 'Reflector end frame' : 'Reflector rib', g, M.sarFrame, [0, yy, 0])
  }
  // edge rails along both long edges, two back beams and a keel (from the deck to the top)
  for (const s of [1, -1]) K.tube(body, 'Reflector edge rail', [px(W / 2) - t / 2, y0, -s * W / 2], [px(W / 2) - t / 2, y0 + L, -s * W / 2], 0.018, M.sarFrame, 10)
  const yTopS = y0 + L
  for (const w of [0.35, -0.35]) K.add(body, 'Reflector back beam', new T.BoxGeometry(0.06, yTopS - yD, 0.06), M.sarFrame, [px(w) - t - ribD - 0.03, (yD + yTopS) / 2, -w])
  const xKeel = xv - t - ribD - 0.05
  K.add(body, 'Reflector keel', new T.BoxGeometry(0.1, yTopS - yD, 0.08), M.sarFrame, [xKeel, (yD + yTopS) / 2, 0])
  // braces from the deck's rim to the keel and the back beams
  for (const s of [1, -1]) {
    K.tube(body, 'Deck brace', [-0.5, yD, s * 0.3], [xKeel - 0.05, 1.5, 0], 0.022, M.strut, 8)
    K.tube(body, 'Deck brace', [0.1, yD, s * 0.58], [px(0.35) - t - ribD - 0.03, 1.2, s * 0.38], 0.022, M.strut, 8)
  }
  // the line feed on the focal line: slotted waveguide sections with flanges, V struts from the edge rails
  const xF = xv + f, nSec = 5, fy0 = y0 + 0.2, fy1 = y0 + L - 0.2, secL = (fy1 - fy0) / nSec
  for (let i = 0; i < nSec; i++) {
    K.add(body, 'Slotted-waveguide feed section (MODEL)', new T.BoxGeometry(0.08, secL, 0.045), M.feed, [xF, fy0 + secL * (i + 0.5), 0])
    if (i) K.add(body, 'Feed flange', new T.BoxGeometry(0.1, 0.02, 0.065), M.feed, [xF, fy0 + secL * i, 0])
  }
  for (let i = 0; i < 5; i++) {
    const yy = fy0 + 0.3 + ((fy1 - fy0 - 0.6) * i) / 4
    for (const s of [1, -1]) K.tube(body, 'Feed strut', [px(W / 2) - t / 2, yy, -s * W / 2], [xF - 0.03, yy, -s * 0.018], 0.012, M.sarFrame, 8)
  }
  K.add(body, 'Waveguide run to the transmitter', new T.BoxGeometry(0.08, fy0 - yD, 0.045), M.feed, [xF, (fy0 + yD) / 2, 0])
  // the 1 m radio-altimeter dish on the keel's back
  {
    const dg = new T.Group(); dg.name = 'Altimeter'; dg.position.set(xKeel - 0.05, y0 + 1.0, 0); body.add(dg)
    K.tube(dg, 'Altimeter mast', [0.005, 0, 0], [-0.35, 0, 0], 0.025, M.strut, 8)
    const pts = []; for (let i = 0; i <= 12; i++) { const rr = (0.5 * i) / 12; pts.push(new T.Vector2(rr, (rr * rr) / (4 * 0.35))) }
    const d = K.add(dg, 'Radio-altimeter dish (1 m)', new T.LatheGeometry(pts, 40), M.dish, [-0.35, 0, 0])
    d.rotation.z = Math.PI / 2
  }
  const o = { root, body, K, M, info: { gen: '4V-2', size: 'radar 6 × 1,4 m', mass: '5.250 kg', design: '—' } }
  return done(o, opts)
}

export const BUILDERS = { '3MV': build3MV, 'V-67': buildV67, 'V-69': buildV69, 'V-70': buildV70, 'V-72': buildV72, '4V-1': build4V1, '4V-1b': build4V1b, '4V-1M': build4V1M, '5VK': build5VK, balloon: buildVegaBalloon, '4V-2': build4V2 }
