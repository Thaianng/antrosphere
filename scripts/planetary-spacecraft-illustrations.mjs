// Rebuild the attributed illustrations: node scripts/planetary-spacecraft-illustrations.mjs
// Hardware silhouettes follow the agency references in PLANETARY-SPACECRAFT-SOURCES.md.
import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { craft, metal, foil, white, dark, blue, exportCraft, solarPanel } from './spacecraft-geometry.mjs'
const models = []
const create = id => { const c = craft(id); models.push([id, c.root]); return c }
function panel(c, name, sx, sz, at, upright = false) {
  const group = new T.Group(); group.name = name; group.position.set(...at)
  const frame = new T.Mesh(new T.BoxGeometry(sx, .045, sz), dark); group.add(frame)
  const nx = Math.max(2, Math.round(sx / .13)), nz = Math.max(2, Math.round(sz / .13)), cells = []
  for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) cells.push(new T.PlaneGeometry(sx / nx * .94, sz / nz * .94).rotateX(-Math.PI / 2).translate((x + .5) * sx / nx - sx / 2, .025, (z + .5) * sz / nz - sz / 2))
  group.add(new T.Mesh(mergeGeometries(cells), blue)); cells.forEach(g => g.dispose())
  // YXZ: a later rotation.y yaws the standing panel instead of tilting it.
  if (upright) { group.rotation.order = 'YXZ'; group.rotation.x = Math.PI / 2 }
  c.root.add(group); return group
}
const silverFoil = foil.clone(); silverFoil.name = 'Silver multilayer insulation'; silverFoil.color.set(0xb9bdbf); silverFoil.roughness = .4
const tiled = (geometry, w, h) => { const uv = geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 2.2, uv.getY(i) * h * 2.2); return geometry }
/** Blanket panels stitched over one side of a body: edge-on seams, gold and silver patches, tie points. `yaw` turns the side about the craft's axis. */
function quilt(c, width, height, at, yaw, columns = 3, rows = 2, silverEvery = 6) {
  const cw = width / columns, ch = height / rows, s = Math.sin(yaw), k = Math.cos(yaw), ties = []
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
    const u = (i + .5) * cw - width / 2, v = (j + .5) * ch - height / 2, wiggle = ((i * 7 + j * 3) % 5 - 2) * .004
    const mat = (i * 2 + j * 3) % silverEvery === 0 ? silverFoil : foil
    const m = c.add('Multilayer insulation panel', tiled(new T.BoxGeometry(cw * .965, ch * .95, .03), cw, ch), mat, [at[0] + k * u + s * wiggle, at[1] + v, at[2] - s * u + k * wiggle])
    m.rotation.y = yaw
    for (const [a, b] of [[-.42, -.42], [.42, -.42], [-.42, .42], [.42, .42]]) {
      const x = u + a * cw, y = v + b * ch
      ties.push(new T.CylinderGeometry(.012, .012, .014, 8).rotateX(Math.PI / 2).rotateY(yaw).translate(at[0] + k * x + s * .018, at[1] + y, at[2] - s * x + k * .018))
    }
  }
  c.add('Blanket tie points', mergeGeometries(ties), metal); ties.forEach(t => t.dispose())
}
/** Quilt the four sides of a box of size [w, h, d] centred at `at`. */
const quiltBox = (c, [w, h, d], at, columns, rows) => {
  quilt(c, w, h, [at[0], at[1], at[2] + d / 2], 0, columns, rows); quilt(c, w, h, [at[0], at[1], at[2] - d / 2], Math.PI, columns, rows)
  quilt(c, d, h, [at[0] + w / 2, at[1], at[2]], Math.PI / 2, columns, rows); quilt(c, d, h, [at[0] - w / 2, at[1], at[2]], -Math.PI / 2, columns, rows)
}
/** Small instrument on a deck: blanket housing on a plate with a radiator lid. */
function instrument(c, name, size, at, material = white) {
  c.box(name, size, material, at)
  c.box(name + ' mounting plate', [size[0] * 1.2, .02, size[2] * 1.2], metal, [at[0], at[1] - size[1] / 2 - .01, at[2]])
  c.box(name + ' radiator', [size[0] * .9, .014, size[2] * .9], dark, [at[0], at[1] + size[1] / 2 + .007, at[2]])
}
function roundArray(c, radius, at) {
  const group = new T.Group(); group.name = 'Radial folding photovoltaic array'; group.position.set(...at)
  const disc = new T.Mesh(new T.CylinderGeometry(radius, radius, .03, 96), blue); group.add(disc)
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24, spoke = new T.Mesh(new T.BoxGeometry(.012, .014, radius), metal)
    spoke.position.set(Math.sin(a) * radius / 2, .023, Math.cos(a) * radius / 2); spoke.rotation.y = a; group.add(spoke)
  }
  c.root.add(group)
}
function crossArrays(c, spacing = 1.8, center = 4.5) {
  for (const side of [-1, 1]) {
    c.rod('Solar array deployment yoke', [side * .8, 0, 0], [side * center, 0, 0], .045)
    for (const [x, z] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) panel(c, 'Cross array segment', spacing - .02, spacing - .02, [side * center + x * spacing, 0, z * spacing])
  }
}
function optics(c, x, y, z, count = 2) {
  for (let i = 0; i < count; i++) {
    c.camera('Camera', [x + i * .24, y, z - .08])
  }
}
function legs(c, count, reach, deckY = -.3, groundY = -1.6, hub = .55, turn = Math.PI / 4) {
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count + turn, x = Math.cos(a), z = Math.sin(a), mid = (hub + reach) / 2
    const top = new T.Vector3(x * hub, deckY, z * hub), foot = new T.Vector3(x * reach, groundY + .07, z * reach)
    c.box('Landing leg deck bracket', [.18, .12, .18], metal, [x * hub, deckY + .03, z * hub])
    c.rod('Landing leg main strut', top.toArray(), foot.toArray(), .045)
    // crushable shock absorber over the upper half of the strut
    c.rod('Landing leg shock absorber', top.clone().lerp(foot, .06).toArray(), top.clone().lerp(foot, .52).toArray(), .075, false)
    // The brace runs from under the deck to the middle of the main strut.
    c.rod('Landing leg brace', [x * hub * .6, deckY - .3, z * hub * .6], [x * mid, (deckY + groundY) / 2, z * mid], .025)
    c.add('Footpad ball joint', new T.SphereGeometry(.07, 20, 14), metal, foot.toArray())
    c.add('Landing footpad', new T.LatheGeometry([[0, 0], [.24, 0], [.27, .045], [.25, .06], [.08, .06], [0, .05]].map(([r, y]) => new T.Vector2(r, y)), 40), metal, [x * reach, groundY - .03, z * reach])
  }
}
// Rover wheel: thin aluminium skin with chevron grousers, rim lips, flexure spokes on the open outer face, hub motor inboard.
const wheelSkin = metal.clone(); wheelSkin.side = T.DoubleSide
function roverWheel(c, side, wheel, at) {
  const [x, y, z] = at, width = wheel * .7, grousers = [], spokes = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler()
  const skin = c.add('Rover wheel skin', new T.CylinderGeometry(wheel, wheel, width, 48, 1, true), wheelSkin, at); skin.rotation.z = Math.PI / 2
  for (const dx of [-1, 1]) c.add('Wheel rim lip', new T.TorusGeometry(wheel, wheel * .035, 8, 48).rotateY(Math.PI / 2), metal, [x + dx * width / 2, y, z])
  const inner = c.add('Wheel inner disc', new T.CylinderGeometry(wheel * .98, wheel * .98, .01, 48), dark, [x - side * width * .45, y, z]); inner.rotation.z = Math.PI / 2
  for (let i = 0; i < 18; i++) {
    const a = i * Math.PI / 9, r = wheel + .008
    for (const k of [-1, 1]) { // the two arms of one chevron meet on the centre line
      m.compose(new T.Vector3(x + k * width * .24, y + Math.cos(a) * r, z + Math.sin(a) * r), q.setFromEuler(e.set(-a, k * .45, 0, 'XYZ')), new T.Vector3(1, 1, 1))
      grousers.push(new T.BoxGeometry(width * .52, .016, wheel * .07).applyMatrix4(m))
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3
    m.compose(new T.Vector3(x + side * width * .3, y + Math.cos(a) * wheel * .55, z + Math.sin(a) * wheel * .55), q.setFromEuler(e.set(-a, 0, 0)), new T.Vector3(1, 1, 1))
    spokes.push(new T.BoxGeometry(.012, wheel * .9, wheel * .1).applyMatrix4(m))
  }
  c.add('Wheel grousers', mergeGeometries(grousers), metal); c.add('Wheel flexure spokes', mergeGeometries(spokes), metal)
  ;[...grousers, ...spokes].forEach(g => g.dispose())
  const hub = c.add('Wheel hub', new T.CylinderGeometry(wheel * .22, wheel * .22, width * 1.05, 24), metal, at); hub.rotation.z = Math.PI / 2
  const motor = c.add('Wheel drive motor', new T.CylinderGeometry(wheel * .3, wheel * .3, width * .5, 24), dark, [x - side * width * .6, y, z]); motor.rotation.z = Math.PI / 2
}
// Robotic arm: tubes between joint actuators (axes across the arm's plane), a scoop with teeth at the end.
function arm(c, name, points, r = .03) {
  const P = points.map(p => new T.Vector3(...p)), Y = new T.Vector3(0, 1, 0)
  for (let i = 0; i < P.length - 1; i++) c.rod(name + (i ? ' forearm' : ' upper arm'), points[i], points[i + 1], r)
  const bend = new T.Vector3().crossVectors(P[1].clone().sub(P[0]), P[P.length - 1].clone().sub(P[0])).normalize()
  P.forEach((p, i) => {
    const j = c.add(name + ' joint actuator', new T.CylinderGeometry(r * 2, r * 2, r * 4.5, 24), i ? metal : dark, p.toArray()); j.quaternion.setFromUnitVectors(Y, bend)
  })
  const end = P[P.length - 1], down = end.clone().sub(P[P.length - 2]).normalize()
  const scoop = new T.Group(); scoop.name = name + ' scoop'; scoop.position.copy(end).addScaledVector(down, r * 3); scoop.quaternion.setFromUnitVectors(Y, down.clone().negate())
  const shell = new T.Mesh(new T.CylinderGeometry(r * 3, r * 3, r * 7, 20, 1, true, 0, Math.PI), wheelSkin); shell.rotation.z = Math.PI / 2; scoop.add(shell)
  for (const dx of [-1, 1]) { const cap = new T.Mesh(new T.CircleGeometry(r * 3, 20, 0, Math.PI), wheelSkin); cap.position.x = dx * r * 3.5; cap.rotation.set(Math.PI / 2, dx * Math.PI / 2, 0); scoop.add(cap) }
  for (let i = 0; i < 4; i++) { const tooth = new T.Mesh(new T.ConeGeometry(r * .5, r * 1.4, 8), metal); tooth.position.set((i - 1.5) * r * 1.7, -r * .7, r * 3); tooth.rotation.x = Math.PI / 2; scoop.add(tooth) }
  scoop.traverse(o => { if (o.isMesh) o.name = name + ' scoop' })
  c.root.add(scoop)
}
function rover(c, { w, length, wheel, mast, solar }) {
  c.blanket([w, .36, length], [0, .2, 0])
  const hubY = -.17, beamY = .06
  for (const side of [-1, 1]) {
    const x = side * (w * .6 + wheel * .25), beamX = x - side * (wheel * .7 + .06)
    // rocker-bogie: a rocker pivoting on the body, a bogie pivoting on the rocker, struts down to the wheels
    c.box('Rocker beam', [.05, .06, length * .62], metal, [beamX, beamY, -length * .13])
    c.box('Bogie beam', [.05, .06, length * .5], metal, [beamX, beamY - .05, length * .22])
    for (const [z, name] of [[0, 'Rocker body pivot'], [length * .2, 'Bogie pivot']]) { const j = c.add(name, new T.CylinderGeometry(.045, .045, .12, 20), metal, [beamX, z ? beamY - .02 : beamY, z]); j.rotation.z = Math.PI / 2 }
    c.rod('Differential link', [side * w * .5, beamY, 0], [beamX, beamY, 0], .03)
    for (const z of [-length * .44, 0, length * .44]) {
      c.box('Wheel strut', [.045, beamY - hubY + .03, .05], metal, [beamX, (beamY + hubY) / 2 - (z > 0 ? .025 : 0), z])
      c.rod('Axle', [beamX, hubY, z], [x, hubY, z], .022, false)
      roverWheel(c, side, wheel, [x, hubY, z])
    }
  }
  if (mast) {
    const at = length * .3
    const knuckle = c.add('Mast deploy hinge', new T.CylinderGeometry(.05, .05, .14, 20), metal, [0, .4, at]); knuckle.rotation.z = Math.PI / 2
    c.rod('Camera mast', [0, .4, at], [0, mast - .2, at], .035)
    // pan joint, then a tilt bar carrying the camera pair
    c.add('Mast pan actuator', new T.CylinderGeometry(.06, .06, .08, 24), metal, [0, mast - .19, at])
    const tilt = c.add('Mast tilt actuator', new T.CylinderGeometry(.04, .04, .52, 20), metal, [0, mast - .14, at]); tilt.rotation.z = Math.PI / 2
    optics(c, -.12, mast, at, 2)
  }
  if (solar === 'wings') for (const side of [-1, 1]) panel(c, 'Deployed solar wing', w * .85, length * .85, [side * w * .9, .42, 0])
  if (solar === 'vertical') panel(c, 'Rover solar panel', w * .95, length * .9, [0, .37 + length * .45, -length * .35], true)
}
const juice = create('juice')
juice.blanket([2.5, 2.8, 2], [0, 0, 0]); crossArrays(juice, 2.95, 9.2); juice.dish(1.2, [0, 1.8, .15]); optics(juice, -.3, .5, 1.12)
juice.engine('Main engine', [0, -1.7, 0], 0.3, 0.6); juice.underside(-1.4, 0.6)
juice.rod('Magnetometer boom', [0, -.5, -1], [0, -.5, -9], .04)
for (const z of [-5, -9]) juice.box('J-MAG sensor', [.18, .2, .2], dark, [0, -.5, z])
for (const side of [-1, 1]) juice.rod('RIME radar antenna', [side * 1.25, -.5, 0], [side * 8.25, -.5, 0], .014)
juice.thrusters(1.2, 1.35, .9)
const clipper = create('europaclipper')
clipper.blanket([2.8, 3, 2], [0, 0, 0]); clipper.dish(1.45, [0, 1.9, 0]); optics(clipper, -.35, .4, 1.15)
clipper.engine('Main engine', [0, -1.8, 0], 0.3, 0.6); clipper.underside(-1.5, 0.6)
for (const side of [-1, 1]) {
  clipper.rod('Solar wing support', [side * 1.3, 0, 0], [side * 3, 0, 0], .05)
  for (let i = 0; i < 5; i++) panel(clipper, 'Five-panel solar wing', 2.25, 3.5, [side * (3.1 + i * 2.26), 0, 0])
  clipper.rod('Radar dipole', [side, -1, 0], [side * 9, -1, -1.8], .014)
}
clipper.rod('Magnetometer boom', [0, -.7, -1], [0, -.7, -7], .03)
const lucy = create('lucy')
lucy.blanket([1.9, 2.2, 1.5], [0, 0, 0]); lucy.dish(.7, [0, 1.3, 0]); optics(lucy, -.3, .3, .85, 3)
lucy.engine('Main engine', [0, -1.325, 0], 0.22, 0.45); lucy.underside(-1.1, 0.45)
for (const side of [-1, 1]) { lucy.rod('Circular array deployment arm', [side * .9, 0, 0], [side * 4.6, 0, 0], .04); roundArray(lucy, 3.65, [side * 4.6, 0, 0]) }
const psyche = create('psyche')
psyche.blanket([2.4, 2.3, 1.8], [0, 0, 0]); crossArrays(psyche, 2.7, 8.5); psyche.dish(.95, [0, 1.45, 0]); optics(psyche, -.2, .5, 1.02)
for (const side of [-1, 1]) for (const z of [-.55, .55]) psyche.hall('Hall-effect thruster', [side * .85, -1.21, z], .2)
const mex = create('marsexpress')
mex.blanket([1.7, 1.8, 1.6], [0, 0, 0]); for (const side of [-1, 1]) mex.wing(side, 3.5, 1.5, 2.8); mex.dish(.8, [0, 1.1, 0]); optics(mex, -.2, 0, .9)
mex.engine('Main engine', [0, -1.1, 0], 0.2, 0.4); mex.underside(-0.9, 0.4)
for (const side of [-1, 1]) mex.rod('MARSIS radar boom', [side * .8, -.8, 0], [side * 20.8, -.8, 0], .012)
mex.rod('MARSIS monopole', [0, -.8, -.8], [0, -.8, -7.8], .012)
function asteroidSampler(id, flat) {
  const c = create(id); c.blanket([1, 1.1, 1.1], [0, 0, 0]); for (const side of [-1, 1]) c.wing(side, 1.7, 1.1, 1.8)
  if (flat) for (const x of [-.32, .32]) c.add('Flat high-gain antenna', new T.CylinderGeometry(.29, .29, .035, 48), white, [x, .565, 0])
  else c.dish(.55, [0, .7, 0])
  c.add('Sample collection horn', new T.CylinderGeometry(.07, .2, 1.1, 32, 1, true), dark, [0, -1.1, 0]); optics(c, -.2, -.2, .65)
  for (const x of [-.23, .23]) for (const y of [-.23, .23]) c.ion('Ion engine', [x, y, -.55], [0, 0, -1], .1)
}
asteroidSampler('hayabusa2', true); asteroidSampler('hayabusa', false)
const dart = create('dart')
dart.blanket([1.2, 1.2, 1.3], [0, 0, 0]); optics(dart, -.1, .1, .85, 1)
for (const side of [-1, 1]) {
  dart.rod('ROSA deployment boom', [side * .6, 0, 0], [side * 9, 0, 0], .025)
  panel(dart, 'Roll-out solar array blanket', 8.2, 1.2, [side * 5, 0, 0])
}
const galileo = create('galileo-probe')
galileo.add('Entry heat shield', new T.ConeGeometry(.64, .38, 64), dark, [0, -.35, 0]).rotation.z = Math.PI
galileo.add('Aft aerodynamic shell', new T.CylinderGeometry(.33, .64, .43, 64), white, [0, .04, 0])
galileo.add('Descent module pressure vessel', new T.SphereGeometry(.3, 48, 32), metal, [0, .22, 0])
for (let i = 0; i < 8; i++) galileo.rod('Backshell structural rib', [.3 * Math.cos(i * Math.PI / 4), .24, .3 * Math.sin(i * Math.PI / 4)], [.61 * Math.cos(i * Math.PI / 4), -.18, .61 * Math.sin(i * Math.PI / 4)], .012)
// Galileo probe descent module under its main parachute (7 Dec 1995), after the deceleration module fell away.
// Flattened pressure vessel in blanket, instrument deck and L-band antenna on top; nephelometer, ASI and net-flux sensors poke out below and
// at the side. Main chute: conical ribbon, 2.5 m across, 20 gores of Dacron ribbons with gaps, lines to a confluence and a three-leg bridle.
const galDesc = create('galileo-probe-descent'), GD = { r: .33, h: .34 }
const dacron = new T.MeshStandardMaterial({ name: 'Parachute white Dacron fabric', color: 0xeae4d6, roughness: .9, side: T.DoubleSide })
const tan = new T.MeshStandardMaterial({ name: 'Parachute tan reinforcing tape', color: 0xb69a6a, roughness: .85, side: T.DoubleSide })
const lath = (pts, seg = 64) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg)
galDesc.add('Descent module pressure vessel blanket', lath([[0, -.2], [.18, -.2], [.29, -.17], [GD.r, -.1], [GD.r, .08], [.31, .12], [0, .12]]), foil)
galDesc.add('Lower equipment shelf ring', new T.TorusGeometry(GD.r + .006, .012, 8, 72).rotateX(Math.PI / 2), metal, [0, -.1, 0])
galDesc.add('Upper shelf ring', new T.TorusGeometry(GD.r + .006, .012, 8, 72).rotateX(Math.PI / 2), metal, [0, .08, 0])
galDesc.add('Instrument deck', new T.CylinderGeometry(.3, .31, .025, 64), metal, [0, .135, 0])
galDesc.add('Blanket edge binding', new T.TorusGeometry(.305, .008, 6, 72).rotateX(Math.PI / 2), dark, [0, .123, 0])
galDesc.add('L-band relay antenna radome', lath([[0, .12], [.07, .12], [.085, .07], [.075, .02], [0, 0]], 40), white, [0, .148, 0])
galDesc.add('Antenna base ring', new T.CylinderGeometry(.095, .1, .02, 40), metal, [0, .155, 0])
for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + .3; galDesc.box('Bridle attach fitting', [.04, .05, .03], metal, [Math.cos(a) * .25, .17, Math.sin(a) * .25]).rotation.y = -a }
for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .15; galDesc.box('Deck electronics unit', [.07, .04, .05], i % 2 ? white : foil, [Math.cos(a) * .19, .168, Math.sin(a) * .19]).rotation.y = -a }
// Below: nephelometer on two arms (cloud particles scatter a laser between them), the net-flux radiometer head, an inlet for the mass spectrometer.
galDesc.rod('Nephelometer arm', [.08, -.19, .02], [.18, -.33, .02], .012); galDesc.rod('Nephelometer arm', [-.06, -.19, .02], [.04, -.33, .02], .012)
galDesc.box('Nephelometer scattering head', [.17, .03, .05], white, [.11, -.345, .02])
galDesc.add('Net flux radiometer head', new T.CylinderGeometry(.03, .035, .07, 20), metal, [-.15, -.23, -.08])
galDesc.add('Radiometer window', new T.SphereGeometry(.028, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), dark, [-.15, -.27, -.08]).rotation.x = Math.PI
galDesc.add('Mass spectrometer inlet', new T.CylinderGeometry(.018, .022, .06, 16), metal, [.05, -.225, -.14])
galDesc.rod('Atmospheric structure temperature sensor boom', [GD.r - .01, -.02, .05], [GD.r + .18, -.05, .09], .008)
galDesc.add('Temperature sensor', new T.CylinderGeometry(.012, .012, .05, 10), metal, [GD.r + .19, -.05, .09]).rotation.z = Math.PI / 2
for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .7; galDesc.add('Pressure vent port', new T.CylinderGeometry(.012, .012, .02, 12), dark, [Math.cos(a) * (GD.r + .004), 0, Math.sin(a) * (GD.r + .004)]).rotation.set(Math.PI / 2, 0, -a + Math.PI / 2) }
// Chute geometry: skirt 1.25 m radius, conical with a shallow crown; ribbons are separate thin bands so sky shows through the gaps.
const PR = 1.25, PHI = 75 * Math.PI / 180, RD = PR / Math.sin(PHI), skirtY = 3.9, apexY = skirtY + RD * (1 - Math.cos(PHI)), PG = 20
const prof = f => { const a = f * PHI; return [RD * Math.sin(a), apexY - RD * (1 - Math.cos(a))] } // f: 0 apex .. 1 skirt
const cone = r => prof(Math.asin(Math.min(1, r / RD)) / PHI)[1]
const ribbons = [], NB = 15, F0 = .09
for (let k = 0; k < NB; k++) { const f0 = F0 + (1 - F0) * k / NB, f1 = F0 + (1 - F0) * (k + .8) / NB; for (let i = 0; i < PG; i++) {
  const a0 = i * 2 * Math.PI / PG + .006, a1 = (i + 1) * 2 * Math.PI / PG - .006, g = new T.BufferGeometry(), pos = [], ids = [], n = 4
  for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * j / n, bulge = 1 + Math.sin(Math.PI * j / n) * .03; for (const f of [f0, f1]) { const [r, y] = prof(f); pos.push(Math.cos(a) * r * bulge, y + (bulge - 1) * r * .3, Math.sin(a) * r * bulge) } }
  for (let j = 0; j < n; j++) { const m = j * 2; ids.push(m, m + 2, m + 1, m + 1, m + 2, m + 3) }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ids); g.computeVertexNormals(); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); ribbons.push(g) } }
galDesc.add('Parachute conical ribbons', mergeGeometries(ribbons), dacron); ribbons.forEach(g => g.dispose())
galDesc.add('Vent band', new T.TorusGeometry(prof(F0)[0], .01, 6, 40).rotateX(Math.PI / 2), tan, [0, prof(F0)[1], 0])
galDesc.add('Skirt band', new T.TorusGeometry(PR, .012, 6, 96).rotateX(Math.PI / 2), tan, [0, skirtY, 0])
const confl = new T.Vector3(0, 1.55, 0), tapes = [], lines08 = []
const tube = (a, b, r, list) => { const d = b.clone().sub(a), L = d.length(), m = new T.Matrix4().compose(a.clone().lerp(b, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)); const g = new T.CylinderGeometry(r, r, L, 5).applyMatrix4(m); g.deleteAttribute('uv'); list.push(g) }
for (let i = 0; i < PG; i++) { const a = i * 2 * Math.PI / PG, sk = new T.Vector3(Math.cos(a) * PR, skirtY, Math.sin(a) * PR)
  tube(sk, confl, .0032, lines08)
  // radial tape over the crown along each gore seam
  for (let k = 0; k < 12; k++) { const [r0, y0] = prof(F0 + (1 - F0) * k / 12), [r1, y1] = prof(F0 + (1 - F0) * (k + 1) / 12); tube(new T.Vector3(Math.cos(a) * r0, y0, Math.sin(a) * r0), new T.Vector3(Math.cos(a) * r1, y1, Math.sin(a) * r1), .006, tapes) } }
galDesc.add('Parachute radial tapes', mergeGeometries(tapes), tan); tapes.forEach(g => g.dispose())
galDesc.add('Parachute suspension lines', mergeGeometries(lines08), dacron); lines08.forEach(g => g.dispose())
galDesc.add('Confluence ring', new T.TorusGeometry(.03, .008, 6, 20), metal, confl.toArray())
const riser = []; for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + .3; tube(confl, new T.Vector3(Math.cos(a) * .25, .19, Math.sin(a) * .25), .008, riser) }
galDesc.add('Three-leg bridle', mergeGeometries(riser), tan); riser.forEach(g => g.dispose())
const philae = create('philae')
philae.add('Lander instrument housing', new T.CylinderGeometry(.46, .52, .65, 6), white, [0, .1, 0]); legs(philae, 3, 1, -.2, -.8, .4)
panel(philae, 'Solar-cell roof', .65, .65, [0, .45, 0]); optics(philae, -.2, .1, .5)
philae.add('SD2 sample drill', new T.CylinderGeometry(.03, .05, .5, 16), metal, [.28, -.42, 0])
const surveyor = create('surveyor3')
legs(surveyor, 3, 1.65, 0, -1.4, .75, 0)
for (let i = 0; i < 3; i++) {
  const a = i * Math.PI * 2 / 3, b = (i + 1) * Math.PI * 2 / 3
  surveyor.rod('Triangular aluminium frame', [Math.cos(a) * .75, 0, Math.sin(a) * .75], [Math.cos(b) * .75, 0, Math.sin(b) * .75], .04)
  surveyor.rod('Pyramid support', [Math.cos(a) * .75, 0, Math.sin(a) * .75], [0, 1.2, 0], .03)
}
surveyor.box('Electronics compartment', [.65, .45, .5], white, [0, .05, 0]); surveyor.rod('Antenna and array mast', [0, 0, 0], [0, 2, 0], .04)
panel(surveyor, 'Solar panel', .9, .65, [0, 1.25, 0]); surveyor.dish(.35, [0, 2, 0]); optics(surveyor, .42, .7, .28, 1)
arm(surveyor, 'Soil mechanics arm', [[.3, -.1, .2], [1.1, -.2, .75], [1.5, -.85, 1]], .028)
// Vikram: gold and silver quilted bus, four legs and engines, rover bay and ramp on the front, panels on the other sides, sensor deck on top.
const vikram = create('chandrayaan3'), VB = [1.9, 1.05, 1.9], VY = .05
vikram.blanket(VB, [0, VY, 0]); quiltBox(vikram, VB, [0, VY, 0], 4, 2); legs(vikram, 4, 1.85, -.25, -1.4)
vikram.box('Top deck', [1.72, .05, 1.72], metal, [0, VY + .54, 0])
vikram.box('Lower deck', [1.72, .05, 1.72], metal, [0, VY - .54, 0])
panel(vikram, 'Side-mounted photovoltaic panel', 1.45, .8, [0, .1, -1.0], true).rotation.y = Math.PI // cells face outward
for (const side of [-1, 1]) { const q = panel(vikram, 'Side-mounted photovoltaic panel', 1.45, .8, [side * 1.0, .1, 0], true); q.rotation.y = side * Math.PI / 2 }
for (const [x, z] of [[-.75, -.97], [.75, -.97]]) vikram.rod('Panel standoff', [x, .1, -.93], [x, .1, z - .03], .02, false)
for (const [x, z] of [[.97, -.75], [.97, .75], [-.97, -.75], [-.97, .75]]) vikram.rod('Panel standoff', [Math.sign(x) * .93, .1, z], [x + Math.sign(x) * .03, .1, z], .02, false)
// Rover bay on the front face, with the folded ramp in front of it.
vikram.box('Rover bay recess', [.86, .62, .08], dark, [.22, .02, .94])
vikram.box('Folded rover ramp', [.74, .54, .03], metal, [.22, .02, 1.0])
for (const x of [-.13, .57]) vikram.rod('Ramp hinge rail', [.22 + (x - .22), -.25, 1.0], [.22 + (x - .22), .3, 1.0], .02)
for (let i = 0; i < 4; i++) vikram.box('Ramp cross brace', [.72, .018, .02], dark, [.22, -.16 + i * .12, 1.018])
vikram.camera('Lander imaging camera', [-.62, .34, 1.08], .15, .17, .24, .05)
vikram.camera('Hazard detection camera', [-.62, -.16, 1.08], .15, .17, .24, .05)
for (const x of [-.55, .55]) for (const z of [-.55, .55]) vikram.engine('Throttleable descent engine', [x, -.65, z], .17, .3)
vikram.engine('Central descent engine fairing', [0, -.65, 0], .12, .24); vikram.thrusters(.82, .42, .82)
// Sensor deck: altimeters, laser velocimeter cluster, antenna, retroreflector, surface probes.
const VT = VY + .565
instrument(vikram, 'Ka-band altimeter', [.32, .16, .32], [-.46, VT + .09, -.45], silverFoil)
instrument(vikram, 'ILSA seismometer box', [.26, .13, .26], [.5, VT + .075, -.5], foil)
instrument(vikram, 'RAMBHA electronics', [.24, .1, .34], [-.5, VT + .06, .42], white)
vikram.add('Laser Doppler velocimeter mount', new T.CylinderGeometry(.16, .18, .08, 24), metal, [.1, VT + .04, .1])
for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3; const t = vikram.add('Laser Doppler telescope', new T.CylinderGeometry(.05, .05, .2, 20), dark, [.1 + Math.cos(a) * .09, VT + .17, .1 + Math.sin(a) * .09]); t.rotation.x = Math.sin(a) * .22; t.rotation.z = -Math.cos(a) * .22 }
vikram.dish(.2, [.56, VT + .3, .42], .3)
vikram.add('Laser retroreflector array', new T.SphereGeometry(.09, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), foil, [-.08, VT, -.62])
vikram.rod('Langmuir probe boom', [.92, VT - .1, .5], [1.5, VT - .02, .68], .015); vikram.add('Langmuir probe sphere', new T.SphereGeometry(.045, 18, 12), metal, [1.5, VT - .02, .68])
vikram.rod('ChaSTE thermal probe', [.86, VT + .1, -.2], [.86, VT - 1.1, -.2], .018)
vikram.rod('Mast for low-gain antenna', [-.1, VT, .55], [-.1, VT + .4, .55], .014, false)
const change = create('change4')
change.blanket([1.5, 1.15, 1.4], [0, .05, 0]); legs(change, 4, 1.6, -.25, -1.45)
for (const side of [-1, 1]) change.wing(side, 1.4, 1, 1.65)
change.dish(.36, [.25, .85, 0], .24); optics(change, -.25, .3, .84); change.rod('Lander antenna', [-.5, .6, 0], [-.5, 1.7, 0], .014)
const pragyan = create('pragyan'); rover(pragyan, { w: .7, length: .9, wheel: .1, mast: 0, solar: 'vertical' }); optics(pragyan, -.12, .4, .5)
const yutu = create('yutu2'); rover(yutu, { w: .75, length: 1.1, wheel: .14, mast: 1.1, solar: 'wings' }); yutu.dish(.15, [.2, .62, -.3], .25)
const zhurong = create('zhurong'); rover(zhurong, { w: 1.3, length: 2, wheel: .22, mast: 1.8, solar: 'wings' }); zhurong.dish(.28, [.3, .85, -.5], .48)
for (const side of [-1, 1]) panel(zhurong, 'Front folding solar segment', 1, .75, [side * 1.2, .4, 1.15])
const tianwen = create('tianwen1')
tianwen.add('Orbiter hexagonal bus', new T.CylinderGeometry(1.1, 1.1, 1.5, 6), foil); for (const side of [-1, 1]) tianwen.wing(side, 3.2, 1.3, 2.9); tianwen.dish(.95, [0, 1.1, 0]); optics(tianwen, -.3, .2, 1.1)
tianwen.engine('Main engine', [0, -1.0, 0], 0.25, 0.5); tianwen.underside(-0.75, 0.45)
const hope = create('hope')
hope.blanket([1.7, 1.7, 1.5], [0, 0, 0]); for (const side of [-1, 1]) hope.wing(side, 2.3, 1.8, 2.3); hope.dish(.8, [0, 1.1, 0]); optics(hope, -.2, -.1, .87)
hope.engine('Main engine', [0, -1.075, 0], 0.22, 0.45); hope.underside(-0.85, 0.42)
const mom = create('mangalyaan')
mom.blanket([1.5, 1.4, 1.5], [0, 0, 0]); mom.wing(1, 3.2, 1.5, 2.5); mom.dish(.85, [0, .95, 0]); optics(mom, -.2, 0, .85)
mom.engine('Main engine', [0, -0.9, 0], 0.2, 0.4); mom.underside(-0.7, 0.4)
const phoenix = create('phoenix')
phoenix.add('Lander deck', new T.CylinderGeometry(.9, .9, .22, 6), metal); phoenix.blanket([1.2, .45, .7], [0, .3, 0]); legs(phoenix, 3, 1.3, -.1, -1.1)
for (const side of [-1, 1]) { phoenix.rod('Array deployment arm', [side * .7, 0, 0], [side * 1.6, 0, 0], .03); roundArray(phoenix, .85, [side * 1.7, .07, 0]) }
arm(phoenix, 'Robotic sample arm', [[.5, .3, .2], [1.5, .6, 1], [1.8, -.35, 1.5]], .035); optics(phoenix, -.3, .95, .25)
phoenix.rod('Stereo imager mast', [-.18, .5, .17], [-.18, .85, .17], .03); phoenix.rod('Meteorology mast', [-.5, .3, -.4], [-.5, 1.5, -.4], .025)
const venera = create('venera13')
venera.add('Circular landing crush ring', new T.TorusGeometry(.92, .1, 16, 96), metal, [0, -.65, 0]).rotation.x = Math.PI / 2
venera.add('Pressure vessel', new T.SphereGeometry(.55, 48, 32), foil, [0, -.1, 0]); venera.add('Thermal insulation drum', new T.CylinderGeometry(.5, .5, .65, 48), white, [0, .25, 0])
venera.add('Aerodynamic braking disc', new T.CylinderGeometry(1.1, 1.1, .04, 96), metal, [0, .595, 0]); venera.rod('Antenna mast', [0, .595, 0], [0, 1.7, 0], .035)
venera.add('Helical antenna cover', new T.CylinderGeometry(.12, .12, .45, 24), white, [0, 1.7, 0]); optics(venera, -.15, -.25, .58, 1)
for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; venera.rod('Ring support', [Math.cos(a) * .4, -.2, Math.sin(a) * .4], [Math.cos(a) * .9, -.65, Math.sin(a) * .9], .035) }
const hera = create('hera')
hera.blanket([1.5, 1.5, 1.3], [0, 0, 0]); for (const side of [-1, 1]) hera.wing(side, 2.5, 1.2, 2.2); hera.dish(.55, [0, .95, 0]); optics(hera, -.3, .2, .8, 2)
hera.engine('Main engine', [0, -0.95, 0], 0.2, 0.4); hera.underside(-0.75, 0.4)
const giotto = create('giotto')
giotto.add('Spinning cylindrical bus', new T.CylinderGeometry(.85, .85, 1.2, 64), dark); giotto.add('Dust impact shield', new T.CylinderGeometry(.9, .9, .06, 64), metal, [0, -.64, 0]); giotto.add('Upper thermal blanket', new T.CylinderGeometry(.85, .85, .12, 64), foil, [0, .65, 0]); giotto.dish(.7, [0, .85, 0]); optics(giotto, .5, 0, .6, 1)
for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, p = panel(giotto, 'Body solar-cell strip', .27, .9, [Math.sin(a) * .86, 0, Math.cos(a) * .86], true); p.rotation.y = a }
const luna = create('luna9')
luna.add('Landing capsule', new T.SphereGeometry(.3, 48, 32), white, [0, .25, 0]); luna.add('Instrument housing', new T.CylinderGeometry(.23, .25, .2, 32), metal, [0, .38, 0])
for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, petal = luna.add('Deployed stabilising petal', new T.SphereGeometry(.36, 24, 16, 0, Math.PI, 0, Math.PI / 2), metal, [Math.cos(a) * .32, .02, Math.sin(a) * .32]); petal.scale.set(1, .18, 1); petal.rotation.y = a; luna.rod('Radio antenna', [0, .4, 0], [Math.cos(a) * .6, 1, Math.sin(a) * .6], .006) }
// Genesis: bus with two wings; the sample return capsule's backshell hinged open to expose the stacked collector arrays.
const genesis = create('genesis')
genesis.blanket([1.9, 1, 1.9], [0, -.6, 0]); for (const side of [-1, 1]) genesis.wing(side, 2.4, 1.3, 2.25)
genesis.add('Blunt-cone heat shield', new T.CylinderGeometry(.78, .25, .3, 64), white, [0, .05, 0])
genesis.add('Science canister', new T.CylinderGeometry(.6, .6, .5, 64), metal, [0, .45, 0])
const wafers = []
for (let tray = 0; tray < 3; tray++) for (let i = 0; i < 37; i++) {
  const ring = i === 0 ? 0 : i < 7 ? 1 : i < 19 ? 2 : 3, k = i - [0, 1, 7, 19][ring], n = Math.max(1, ring * 6), a = k * Math.PI * 2 / n
  wafers.push(new T.CylinderGeometry(.075, .075, .012, 6).translate(Math.cos(a) * ring * .16, .72 + tray * .13, Math.sin(a) * ring * .16))
}
genesis.add('Hexagonal solar-wind collector wafers', mergeGeometries(wafers), blue); wafers.forEach(g => g.dispose())
for (let tray = 0; tray < 3; tray++) genesis.add('Collector array tray', new T.TorusGeometry(.6, .02, 8, 64), metal, [0, .71 + tray * .13, 0]).rotation.x = Math.PI / 2
genesis.add('Electrostatic solar-wind concentrator', new T.CylinderGeometry(.18, .26, .2, 32, 1, true), foil, [0, 1.05, 0])
// The backshell pivots about its rear rim, which stays on the canister hinge.
const hinge = new T.Group(); hinge.name = 'Backshell hinge'; hinge.position.set(0, .72, -.66); hinge.rotation.x = -1.9; genesis.root.add(hinge)
const backshell = new T.Mesh(new T.SphereGeometry(.78, 48, 16, 0, Math.PI * 2, 0, Math.PI / 3), white.clone()); backshell.name = 'Open capsule backshell'
backshell.material.side = T.DoubleSide; backshell.position.set(0, -.39, .675); hinge.add(backshell)
genesis.box('Backshell hinge bracket', [.3, .1, .12], metal, [0, .7, -.62])
genesis.rod('Medium-gain antenna mast', [.7, -.1, .7], [.7, .5, .7], .02); genesis.add('Medium-gain antenna', new T.CylinderGeometry(.09, .12, .15, 24), white, [.7, .55, .7])
genesis.thrusters(.85, 1.1, .85)
// --- Historical firsts and recent missions; silhouettes follow PLANETARY-SPACECRAFT-SOURCES.md ---
function link(group, name, a, b, radius) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b), d = to.clone().sub(from)
  const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, d.length(), 12), metal); mesh.name = name
  mesh.position.copy(from).add(to).multiplyScalar(.5); mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); group.add(mesh)
}
/** A parabolic reflector whose vertex sits at `at`; rx/rz turn its axis away from +y. */
function turnedDish(c, name, radius, at, rx = 0, rz = 0, depth = .5) {
  const group = new T.Group(); group.name = name; group.position.set(...at); group.rotation.set(rx, 0, rz)
  const profile = Array.from({ length: 32 }, (_, i) => { const r = radius * i / 31; return new T.Vector2(r, depth * r * r / (radius * 2)) })
  const reflector = new T.Mesh(new T.LatheGeometry(profile, 128), white.clone()); reflector.name = name; reflector.material.side = T.DoubleSide; group.add(reflector)
  const rim = new T.Mesh(new T.TorusGeometry(radius, Math.max(.008, radius * .018), 8, 128), metal); rim.name = name + ' rim'; rim.rotation.x = Math.PI / 2; rim.position.y = depth * radius / 2; group.add(rim)
  const focus = [0, radius / (2 * depth) * .8, 0]
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; link(group, 'Feed support strut', [Math.cos(a) * radius * .97, depth * radius / 2, Math.sin(a) * radius * .97], focus, Math.max(.006, radius * .012)) }
  const feed = new T.Mesh(new T.CylinderGeometry(radius * .06, radius * .1, radius * .16, 24), metal); feed.name = 'Antenna feed horn'; feed.position.set(...focus); group.add(feed)
  c.root.add(group); return group
}
function bodyCells(c, radius, height, strips, y = 0) {
  for (let i = 0; i < strips; i++) {
    const a = i * Math.PI * 2 / strips, p = panel(c, 'Body-mounted solar cells', 2 * Math.PI * radius / strips * .93, height, [Math.sin(a) * (radius + .006), y, Math.cos(a) * (radius + .006)], true)
    p.rotation.y = a
  }
}
function helix(c, name, radius, height, turns, at) {
  const points = Array.from({ length: turns * 24 + 1 }, (_, i) => { const t = i / (turns * 24), a = t * turns * Math.PI * 2; return new T.Vector3(at[0] + Math.cos(a) * radius, at[1] + t * height, at[2] + Math.sin(a) * radius) })
  c.add(name, new T.TubeGeometry(new T.CatmullRomCurve3(points), turns * 48, Math.max(.006, radius * .08), 8), metal)
}
const ablative = new T.MeshStandardMaterial({ name: 'Ablative heat shield', color: 0x5b4636, roughness: .82 })

// Mariner 2: hexagonal bus, pyramidal instrument truss, radiometer dish and two solar panels.
const m2 = create('mariner2')
m2.add('Hexagonal magnesium bus', new T.CylinderGeometry(.75, .75, .38, 6), foil)
for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; m2.box('Electronics bay radiator', [.62, .3, .02], metal, [Math.sin(a) * .655, 0, Math.cos(a) * .655]).rotation.y = a }
m2.rod('Truss centre mast', [0, .19, 0], [0, 2.15, 0], .025)
const m2Legs = [0, 1, 2, 3].map(i => i * Math.PI / 2 + Math.PI / 4)
for (const a of m2Legs) m2.rod('Pyramidal instrument truss', [Math.sin(a) * .55, .19, Math.cos(a) * .55], [0, 2.1, 0], .028)
for (const y of [.8, 1.4]) {
  const r = .55 * (1 - (y - .19) / 1.91)
  m2Legs.forEach((a, i) => { const b = m2Legs[(i + 1) % 4]; m2.rod('Truss cross brace', [Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(b) * r, y, Math.cos(b) * r], .014) })
}
m2.add('Omnidirectional antenna', new T.ConeGeometry(.14, .4, 32), white, [0, 2.35, 0])
m2.box('Fluxgate magnetometer', [.16, .16, .16], white, [0, 1.75, 0]); m2.box('Ion chamber and particle detector', [.12, .2, .12], metal, [0, 1.15, 0])
turnedDish(m2, 'Microwave radiometer', .25, [0, .95, .025], Math.PI / 2)
for (const side of [-1, 1]) panel(m2, 'Solar panel', 1.83, .76, [side * 1.55, 0, 0])
m2.rod('High-gain antenna arm', [0, -.19, .45], [0, -.8, .75], .025); turnedDish(m2, 'High-gain antenna', .26, [0, -.8, .75], Math.PI * .8)

// Mariner 4 and 9: octagonal bus with four cross-mounted solar panels.
function marinerBus(id, panelLength, vanes) {
  const c = create(id)
  c.add('Octagonal magnesium bus', new T.CylinderGeometry(.69, .69, .46, 8), foil)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8
    c.box('Electronics bay panel', [.44, .32, .02], metal, [Math.sin(a) * .645, 0, Math.cos(a) * .645]).rotation.y = a
    for (let k = 0; k < 6; k++) c.box('Thermal-control louvre', [.38, .018, .03], white, [Math.sin(a) * .665, -.13 + k * .052, Math.cos(a) * .665]).rotation.y = a
  }
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, x = Math.sin(a), z = Math.cos(a), mid = .6 + panelLength / 2
    panel(c, 'Solar panel', .9, panelLength, [x * mid, 0, z * mid]).rotation.y = a
    c.rod('Solar panel damper', [x * .55, -.2, z * .55], [x * (.6 + panelLength * .4), -.02, z * (.6 + panelLength * .4)], .015)
    if (vanes) {
      const vane = c.box('Solar pressure vane', [.9, .02, .55], white, [x * (.6 + panelLength + .26), .09, z * (.6 + panelLength + .26)])
      vane.rotation.order = 'YXZ'; vane.rotation.set(-.35, a, 0)
    }
  }
  return c
}
const m4 = marinerBus('mariner4', 1.76, true)
turnedDish(m4, 'Elliptical high-gain antenna', .58, [0, .23, 0]).scale.set(1, 1, .62)
m4.rod('Low-gain antenna mast', [.35, .23, -.35], [.35, 1.45, -.35], .03); m4.add('Low-gain antenna', new T.CylinderGeometry(.07, .07, .14, 24), white, [.35, 1.52, -.35])
m4.box('Helium magnetometer', [.1, .14, .1], white, [.35, 1.1, -.35])
m4.box('Planetary scan platform', [.36, .14, .36], metal, [0, -.3, 0])
m4.add('Television camera', new T.CylinderGeometry(.075, .075, .4, 32), dark, [0, -.53, .05]).rotation.x = .3
m4.engine('Midcourse rocket nozzle', [.4, -.3, .3], .1, .18)
const m9 = marinerBus('mariner9', 2.15, false)
for (const x of [-.33, .33]) m9.add('Propellant tank', new T.SphereGeometry(.32, 48, 24), metal, [x, .52, 0])
m9.rod('Engine mount', [0, .23, 0], [0, .82, 0], .05); m9.jet('Orbit insertion engine nozzle', [0, .84, 0], [0, 1, 0], .2, .42)
turnedDish(m9, 'High-gain antenna', .5, [0, .23, -.55], -.6)
m9.rod('Low-gain antenna mast', [.45, .23, .45], [.45, 1.5, .45], .03); m9.add('Low-gain antenna', new T.CylinderGeometry(.07, .07, .14, 24), white, [.45, 1.57, .45])
m9.box('Scan platform', [.7, .2, .45], metal, [0, -.35, 0]); optics(m9, -.15, -.55, .1, 2)
m9.box('Infrared interferometer spectrometer', [.22, .2, .3], white, [.25, -.55, -.05])

// Pioneer Venus Orbiter: spinning cell-covered drum, despun dish on a mast, magnetometer boom.
const pv = create('pioneervenus')
pv.add('Spinning drum structure', new T.CylinderGeometry(1.2, 1.2, 1.2, 64), dark); bodyCells(pv, 1.2, 1.05, 24)
pv.add('Equipment shelf', new T.CylinderGeometry(1.22, 1.22, .05, 64), metal, [0, .6, 0]); pv.add('Lower thermal closure', new T.CylinderGeometry(1.22, 1.22, .05, 64), foil, [0, -.6, 0])
for (let i = 0; i < 5; i++) { const a = i * 1.25; pv.box(['Radar mapper', 'Neutral mass spectrometer', 'Ultraviolet spectrometer', 'Plasma analyser', 'Electric field detector'][i], [.3, .22, .25], i % 2 ? white : foil, [Math.sin(a) * .7, .73, Math.cos(a) * .7]) }
pv.rod('Despun antenna mast', [0, .6, 0], [0, 2.0, 0], .07)
turnedDish(pv, 'Despun high-gain antenna', .55, [0, 1.65, .07], Math.PI / 2)
pv.add('Omnidirectional antenna', new T.CylinderGeometry(.05, .05, .3, 16), white, [0, 2.15, 0])
pv.rod('Magnetometer boom', [1.2, .2, 0], [4.7, .2, 0], .025); pv.box('Fluxgate magnetometer', [.14, .14, .14], white, [4.7, .2, 0])
pv.engine('Orbit insertion solid motor', [0, -.82, 0], .32, .45)

// Vega: Venera-derived bus, descent sphere on top, twin wings, Whipple dust shield and scan platform.
const vega = create('vega')
vega.add('Pressurised instrument compartment', new T.CylinderGeometry(.6, .6, 1.7, 48), white)
for (const y of [-.6, 0, .6]) vega.add('Toroidal frame ring', new T.TorusGeometry(.62, .03, 10, 64), metal, [0, y, 0]).rotation.x = Math.PI / 2
vega.add('Descent module sphere', new T.SphereGeometry(.95, 64, 48), white, [0, 1.65, 0])
vega.add('Descent module separation band', new T.TorusGeometry(.95, .04, 10, 96), metal, [0, 1.65, 0]).rotation.x = Math.PI / 2
for (const side of [-1, 1]) vega.wing(side, 2.6, 1.5, 2.25)
for (const x of [-.7, .7]) for (const z of [-.55, .55]) vega.rod('Dust shield standoff', [x * .6, -.85, z * .6], [x, -1.25, z], .02)
vega.box('Whipple dust shield inner sheet', [1.9, .03, 1.5], foil, [0, -1.0, 0]); vega.box('Whipple dust shield outer sheet', [1.9, .03, 1.5], white, [0, -1.25, 0])
vega.box('Automated scan platform', [.55, .4, .4], metal, [0, -.55, .78]); optics(vega, -.12, -.55, 1.06, 2)
turnedDish(vega, 'Parabolic high-gain antenna', .75, [-.6, .2, 0], 0, Math.PI / 2)

// Luna 2 and Luna 3: early Soviet pressurised probes.
const l2 = create('luna2')
l2.add('Pressurised spherical body', new T.SphereGeometry(.6, 64, 48), metal)
l2.add('Equatorial flange', new T.TorusGeometry(.6, .025, 10, 96), metal).rotation.x = Math.PI / 2
for (let i = 0; i < 4; i++) {
  const a = i * Math.PI / 2 + Math.PI / 4, x = Math.sin(a), z = Math.cos(a)
  l2.rod('Whip antenna', [x * .45, .4, z * .45], [x * 1.5, 1.6, z * 1.5], .012)
  l2.add('Sensor port', new T.SphereGeometry(.08, 24, 12), dark, [x * .55, -.2, z * .55])
}
l2.rod('Magnetometer boom', [0, .6, 0], [0, 1.4, 0], .03); l2.add('Fluxgate magnetometer', new T.CylinderGeometry(.07, .07, .25, 24), white, [0, 1.5, 0])
const l3 = create('luna3')
l3.add('Cylindrical pressurised body', new T.CylinderGeometry(.6, .6, 1.1, 64), metal)
l3.add('Upper dome', new T.SphereGeometry(.6, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), metal, [0, .55, 0])
l3.add('Lower dome', new T.SphereGeometry(.6, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), metal, [0, -.55, 0]).rotation.x = Math.PI
l3.add('Solar cell band', new T.CylinderGeometry(.606, .606, .3, 64, 1, true), blue, [0, .25, 0])
for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; l3.box('Thermal shutter', [.26, .2, .02], white, [Math.sin(a) * .61, -.25, Math.cos(a) * .61]).rotation.y = a }
l3.add('Yenisey-2 camera port', new T.CylinderGeometry(.13, .13, .06, 32), dark, [0, -.85, 0])
for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; l3.rod('Telemetry antenna', [Math.sin(a) * .35, .95, Math.cos(a) * .35], [Math.sin(a) * .9, 1.9, Math.cos(a) * .9], .012) }
for (const s of [-1, 1]) l3.rod('Lower whip antenna', [s * .4, -.9, 0], [s * 1.2, -1.6, 0], .012)

// Lunokhod 1: pressurised tub on eight wire wheels, hinged solar lid, antennas and polonium heater.
const lk = create('lunokhod1')
lk.add('Pressurised instrument tub', new T.CylinderGeometry(1.05, .8, .85, 64), metal, [0, .6, 0]).scale.set(1, 1, .72)
const tubRim = lk.add('Tub rim', new T.TorusGeometry(1.05, .03, 10, 96), metal, [0, 1.025, 0]); tubRim.rotation.x = Math.PI / 2; tubRim.scale.set(1, .72, 1)
lk.add('Radiator top', new T.CylinderGeometry(1.03, 1.03, .03, 64), white, [0, 1.03, 0]).scale.set(1, 1, .72)
const lid = new T.Group(); lid.name = 'Solar lid hinge'; lid.position.set(0, 1.04, -.74); lid.rotation.x = -2.0; lk.root.add(lid)
const lidCells = new T.Mesh(new T.CylinderGeometry(1.05, 1.05, .04, 64), blue); lidCells.name = 'Hinged lid solar array'; lidCells.scale.set(1, 1, .72); lidCells.position.set(0, 0, .75); lid.add(lidCells)
const lidBack = new T.Mesh(new T.CylinderGeometry(1.05, 1.05, .02, 64), metal); lidBack.name = 'Lid outer face'; lidBack.scale.set(1, 1, .72); lidBack.position.set(0, .03, .75); lid.add(lidBack)
for (const side of [-1, 1]) for (const z of [-.75, -.25, .25, .75]) {
  const x = side * 1.0
  lk.rod('Wheel suspension arm', [side * .6, .35, z], [x - side * .1, .25, z], .035)
  const tire = lk.add('Wire-mesh wheel rim', new T.TorusGeometry(.25, .025, 8, 48), metal, [x, .25, z]); tire.rotation.y = Math.PI / 2
  const mesh = lk.add('Wire-mesh wheel', new T.CylinderGeometry(.24, .24, .2, 32, 1, true), dark, [x, .25, z]); mesh.rotation.z = Math.PI / 2
  lk.add('Wheel hub motor', new T.CylinderGeometry(.07, .07, .24, 16), metal, [x, .25, z]).rotation.z = Math.PI / 2
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; lk.box('Wheel grouser', [.2, .02, .04], metal, [x, .25 + Math.cos(a) * .25, z + Math.sin(a) * .25]).rotation.x = -a }
}
for (const x of [-.25, .25]) lk.box('Television camera', [.14, .14, .2], dark, [x, .75, .7])
lk.rod('Conical antenna mast', [.5, 1.03, .3], [.5, 1.5, .3], .02); lk.add('Conical antenna', new T.ConeGeometry(.13, .4, 32, 1, true), metal, [.5, 1.68, .3]).rotation.x = Math.PI
lk.rod('Directional antenna mast', [-.4, 1.03, .2], [-.4, 1.45, .2], .025); helix(lk, 'Helical directional antenna', .06, .6, 8, [-.4, 1.45, .2])
lk.add('Polonium-210 heat source', new T.CylinderGeometry(.14, .14, .35, 24), foil, [0, .45, -.75]).rotation.x = Math.PI / 2
lk.box('Laser retroreflector', [.3, .14, .08], metal, [0, .95, .72])

// Lunar Prospector: spinning cell-covered drum with three instrument booms.
const lp = create('lunarprospector')
lp.add('Graphite-epoxy drum', new T.CylinderGeometry(.68, .68, 1.28, 64), dark); bodyCells(lp, .68, 1.15, 20)
for (const y of [-.64, .64]) lp.add('Drum deck', new T.CylinderGeometry(.69, .69, .03, 64), foil, [0, y, 0])
for (let i = 0; i < 3; i++) {
  const a = i * Math.PI * 2 / 3, x = Math.sin(a), z = Math.cos(a), tx = Math.cos(a), tz = -Math.sin(a)
  for (const s of [-1, 1]) lp.rod('Instrument boom longeron', [x * .68 + tx * s * .06, .2, z * .68 + tz * s * .06], [x * 3.1 + tx * s * .06, .2, z * 3.1 + tz * s * .06], .015)
  for (let k = 0; k < 6; k++) { const r0 = .68 + k * .4, r1 = r0 + .4; lp.rod('Boom diagonal', [x * r0 - tx * .06, .2, z * r0 - tz * .06], [x * r1 + tx * .06, .2, z * r1 + tz * .06], .008) }
  lp.add(['Gamma-ray spectrometer', 'Neutron and alpha particle spectrometers', 'Magnetometer and electron reflectometer'][i], new T.CylinderGeometry(.11, .11, .4, 24), white, [x * 3.25, .2, z * 3.25]).rotation.set(Math.PI / 2, 0, 0)
}
lp.add('Helical antenna radome', new T.CylinderGeometry(.06, .06, .7, 24), white, [0, 1.0, 0]); helix(lp, 'Medium-gain helical antenna', .08, .65, 9, [0, .66, 0])
lp.add('Omnidirectional antenna', new T.CylinderGeometry(.05, .05, .3, 16), white, [0, -.8, 0])

// GRAIL (Ebb and Flow): compact bus with two fixed, canted solar arrays and ranging horn.
const gr = create('grail'); gr.blanket([1.09, .95, .76], [0, 0, 0])
for (const side of [-1, 1]) { gr.rod('Array hinge', [side * .5, .1, 0], [side * .62, .1, 0], .03); panel(gr, 'Fixed solar array', 1.35, .75, [side * 1.27, .1, 0]).rotation.z = side * .3 }
gr.add('Ka-band lunar gravity ranging horn', new T.CylinderGeometry(.06, .14, .26, 32, 1, true), dark, [0, 0, .5]).rotation.x = Math.PI / 2
gr.add('Radio science beacon', new T.CylinderGeometry(.05, .05, .12, 16), white, [.35, -.25, .44]).rotation.x = Math.PI / 2
optics(gr, .25, .3, .45, 1); gr.thrusters(.5, .47, .33)
for (const x of [-.3, .3]) gr.add('X-band low-gain antenna', new T.CylinderGeometry(.06, .06, .1, 16), white, [x, .52, 0])

// Kaguya (SELENE): tall box, single paddle, gimballed dish, long radar sounder and magnetometer masts.
const kg = create('kaguya'); kg.blanket([2.1, 3.0, 2.1], [0, .3, 0]); kg.box('Propulsion module', [2.05, 1.2, 2.05], white, [0, -1.8, 0])
kg.wing(1, 5.2, 2.2, 3.7)
kg.rod('High-gain antenna boom', [-1.05, 1.2, 0], [-2.0, 1.6, 0], .05); turnedDish(kg, 'High-gain antenna', .65, [-2.0, 1.6, 0], 0, Math.PI / 2)
for (const x of [-1, 1]) for (const z of [-1, 1]) kg.rod('Lunar radar sounder antenna', [x * .95, 1.8, z * .95], [x * 5.5, 2.6, z * 5.5], .015)
kg.rod('Lunar magnetometer mast', [0, 1.8, 0], [0, 9, 0], .03); kg.box('Magnetometer sensor', [.15, .2, .15], white, [0, 9.05, 0])
optics(kg, -.6, .2, 1.13, 3); kg.box('Laser altimeter', [.35, .3, .4], metal, [.55, -.3, 1.15]); kg.box('Gamma-ray spectrometer', [.4, .4, .4], white, [.6, .9, 1.2])
kg.thrusters(1, 2.45, 1)

// Chandrayaan-1: truly a cuboid bus. Quilted blanket, single wing, gimballed dish, the Moon Impact Probe and the instrument deck that carried M3.
const CB = [1.5, 1.5, 1.5]
const ch1 = create('chandrayaan1'); ch1.blanket(CB, [0, 0, 0]); quiltBox(ch1, CB, [0, 0, 0], 3, 3)
ch1.wing(1, 2.15, 1.8, 1.9)
ch1.rod('High-gain antenna gimbal boom', [-.75, .3, 0], [-1.5, .8, 0], .04); turnedDish(ch1, 'Dual-gimballed high-gain antenna', .35, [-1.5, .8, 0], 0, Math.PI / 2)
ch1.box('Moon Impact Probe', [.375, .375, .375], white, [0, .9375, 0])
ch1.box('Top deck', [1.34, .04, 1.34], metal, [0, .77, 0])
instrument(ch1, 'Moon Mineralogy Mapper (M3)', [.3, .22, .36], [.42, .9, .38], foil)
instrument(ch1, 'Terrain Mapping Camera', [.22, .18, .26], [-.42, .88, .38], silverFoil)
instrument(ch1, 'Hyperspectral Imager', [.2, .16, .22], [-.42, .87, -.38], white)
for (const x of [.3, .55]) { ch1.add('Star sensor baffle', new T.CylinderGeometry(.075, .05, .2, 20), dark, [x, .89, -.42]) }
optics(ch1, -.3, -.1, .83, 3); ch1.box('Mini-SAR antenna', [.6, .4, .04], white, [0, .2, -.77])
ch1.engine('Liquid apogee motor', [0, -.92, 0], .2, .35); ch1.thrusters(.75, .75, .75)

// Chang'e 5 (shared by Chang'e 6): octagonal lander with a stacked ascender, tanks, drill, jointed sampling arm and a panoramic camera mast.
const OCT = 1.3, OCTa = OCT * Math.cos(Math.PI / 8), c5 = create('change5')
c5.add('Lander body', tiled(new T.CylinderGeometry(OCT, OCT, .95, 8), 7, 1), foil).rotation.y = Math.PI / 8
for (let i = 0; i < 8; i++) {
  const a = i * Math.PI / 4
  quilt(c5, OCT * .72, .86, [Math.sin(a) * OCTa, 0, Math.cos(a) * OCTa], a, 3, 2, 4)
}
for (const y of [.5, -.5]) c5.add('Deck plate', new T.CylinderGeometry(OCT * .97, OCT * .97, .05, 8), metal, [0, y, 0]).rotation.y = Math.PI / 8
legs(c5, 4, 2.05, -.3, -1.5)
for (const side of [-1, 1]) c5.wing(side, 1.6, 1.2, 2.2)
for (const side of [-1, 1]) c5.rod('Wing root strut', [side * 1.1, 0, -.35], [side * 1.38, 0, -.42], .02, false)
// Ascender: smaller octagon, four tanks, small arrays, sample canister on top.
c5.add('Ascender body', tiled(new T.CylinderGeometry(.68, .72, .72, 8), 4, .8), foil, [0, .92, 0]).rotation.y = Math.PI / 8
for (const y of [.56, 1.28]) c5.add('Ascender ring', new T.CylinderGeometry(.74, .74, .035, 8), metal, [0, y, 0]).rotation.y = Math.PI / 8
for (const [x, z] of [[.56, .56], [-.56, .56], [.56, -.56], [-.56, -.56]]) c5.add('Ascender propellant tank', new T.SphereGeometry(.23, 32, 18), metal, [x, .92, z])
for (const side of [-1, 1]) { panel(c5, 'Ascender solar panel', .7, .52, [0, .95, side * .82], true).rotation.y = side > 0 ? 0 : Math.PI }
c5.add('Sample return canister', new T.CylinderGeometry(.24, .3, .32, 24), silverFoil, [0, 1.46, 0])
c5.add('Canister cap', new T.SphereGeometry(.24, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), white, [0, 1.62, 0])
for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3 + .4; c5.rod('Docking target rod', [Math.cos(a) * .42, 1.3, Math.sin(a) * .42], [Math.cos(a) * .42, 1.72, Math.sin(a) * .42], .018) }
c5.dish(.26, [.5, 1.68, -.28], .38)
// Drill under the body, jointed arm on the deck with a scoop, mast with a pair of cameras.
c5.box('Drill drive unit', [.28, .36, .28], metal, [.78, -.68, .78]); c5.rod('Surface sampling drill', [.78, -.52, .78], [.78, -1.5, .78], .05)
c5.box('Drill mounting bracket', [.5, .06, .5], metal, [.68, -.54, .68])
const SH = [-.96, .55, .62], EL = [-1.75, 1.25, 1.32], WR = [-2.2, .25, 1.9]
c5.box('Arm shoulder base', [.24, .1, .24], metal, SH)
c5.rod('Robotic sampling upper arm', SH, EL, .05); c5.rod('Robotic sampling forearm', EL, WR, .042)
for (const at of [SH, EL, WR]) c5.add('Arm joint', new T.SphereGeometry(.085, 20, 14), white, at)
c5.box('Sampling scoop', [.28, .13, .3], metal, [WR[0], WR[1] - .13, WR[2]])
c5.rod('Camera mast', [.62, .52, .72], [.62, 1.25, .72], .022); c5.box('Camera mast head', [.32, .07, .1], metal, [.62, 1.27, .72])
c5.camera('Panoramic camera', [.5, 1.36, .72], .1, .12, .16, .035); c5.camera('Panoramic camera', [.74, 1.36, .72], .1, .12, .16, .035)
c5.camera('Landing camera', [-.2, .1, OCTa + .1], .16, .18, .22, .05)
c5.engine('Variable-thrust descent engine', [0, -.78, 0], .35, .45); c5.thrusters(.8, .46, .8)

// SLIM: compact pinpoint lander with crushable lattice legs and thin-film side cells.
const slim = create('slim'); slim.blanket([1.5, 1.6, 1.3], [0, 0, 0])
legs(slim, 5, 1.05, -.6, -1.35, .45, 0)
for (const side of [-1, 1]) panel(slim, 'Thin-film solar cells', 1.3, 1.4, [0, 0, side * .665], true)
slim.add('Propellant tank', new T.SphereGeometry(.32, 48, 24), metal, [0, .9, 0])
for (const x of [-.35, .35]) slim.engine('Main engine', [x, -.95, 0], .18, .3)
slim.box('Multi-band spectral camera', [.25, .25, .3], white, [.6, .55, .3]); slim.box('LEV-1 hopping rover', [.25, .25, .2], metal, [-.85, .2, 0])

// Orion (Artemis I): crew module, adapter, European Service Module and four X-wing arrays.
const orion = create('orion')
orion.add('Crew module backshell', new T.CylinderGeometry(.9, 2.5, 2.2, 96), white, [0, 1.3, 0])
for (let k = 1; k < 6; k++) { const y = .2 + k * .366, r = 2.5 - (2.5 - .9) * (y - .2) / 2.2; orion.add('Backshell tile seam', new T.TorusGeometry(r + .005, .012, 6, 128), metal, [0, y, 0]).rotation.x = Math.PI / 2 }
for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4, y = 1.7, r = 2.5 - 1.6 * 1.5 / 2.2 + .02; const w = orion.box('Crew window', [.24, .24, .03], dark, [Math.sin(a) * r, y, Math.cos(a) * r]); w.lookAt(0, y + 1.1, 0) }
orion.add('Ablative heat shield', new T.CylinderGeometry(2.5, 2.45, .18, 96), ablative, [0, .11, 0])
orion.add('Forward bay cover', new T.CylinderGeometry(.9, .9, .35, 64), white, [0, 2.57, 0]); orion.add('Docking system', new T.CylinderGeometry(.55, .6, .25, 48), metal, [0, 2.87, 0])
orion.add('Crew module adapter', new T.CylinderGeometry(2.45, 2.05, .35, 96), metal, [0, -.15, 0])
orion.add('European Service Module', new T.CylinderGeometry(2.05, 2.05, 2.4, 96), white, [0, -1.5, 0])
orion.add('Service module radiator panels', new T.CylinderGeometry(2.07, 2.07, 1.1, 96, 1, true), metal, [0, -1.15, 0])
orion.engine('Orbital manoeuvring engine', [0, -3.25, 0], .6, 1.1)
for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; orion.engine('Auxiliary thruster', [Math.sin(a) * 1.7, -2.8, Math.cos(a) * 1.7], .1, .2) }
for (let i = 0; i < 4; i++) {
  const a = Math.PI / 4 + i * Math.PI / 2, x = Math.sin(a), z = Math.cos(a)
  orion.rod('Solar array wing hinge', [x * 1.9, -1.9, z * 1.9], [x * 2.47, -1.9, z * 2.47], .06)
  for (let k = 0; k < 3; k++) { const r = 2.45 + 1.0 + k * 2.02; panel(orion, 'X-wing solar array panel', 2.0, 1.95, [x * r, -1.9, z * r]).rotation.y = a - Math.PI / 2 }
}

// Mars Pathfinder: opened tetrahedral lander, deflated airbags, imager mast and Sojourner on a petal.
const pf = create('pathfinder')
rover(pf, { w: .48, length: .63, wheel: .065, mast: 0, solar: null }); panel(pf, 'Sojourner solar panel', .48, .63, [0, .39, 0])
for (const child of [...pf.root.children]) child.position.add(new T.Vector3(0, .285, -1.15))
pf.add('Tetrahedral base petal', new T.CylinderGeometry(1, 1, .3, 3), foil, [0, .15, 0])
for (const a of [Math.PI / 3, Math.PI, Math.PI * 5 / 3]) pf.add('Opened side petal with solar cells', new T.CylinderGeometry(1, 1, .05, 3), blue, [Math.sin(a), .025, Math.cos(a)]).rotation.y = Math.PI / 3
for (const a of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) pf.add('Deflated airbag', new T.SphereGeometry(.38, 32, 16), white, [Math.sin(a) * 1.05, .05, Math.cos(a) * 1.05]).scale.set(1, .25, 1)
pf.rod('Imager for Mars Pathfinder mast', [0, .3, 0], [0, 1.3, 0], .03); pf.box('Stereo camera head', [.25, .15, .15], white, [0, 1.35, 0])
for (const x of [-.07, .07]) pf.add('Camera lens', new T.CylinderGeometry(.03, .03, .05, 16), dark, [x, 1.35, .09]).rotation.x = Math.PI / 2
turnedDish(pf, 'High-gain antenna', .15, [.4, .3, .2]); pf.rod('Meteorology mast', [-.4, .3, .1], [-.4, 1.1, .1], .015)
for (const y of [.6, .85, 1.05]) pf.box('Windsock', [.03, .08, .03], white, [-.4, y, .13])
for (const x of [-.15, .15]) pf.box('Rover egress ramp', [.06, .02, .8], metal, [x, .03, -2.15])

// ExoMars Trace Gas Orbiter: quilted gold bus, 17.5 m wings, side dish, nadir science deck with its four instruments.
const TB = [3.2, 2.0, 2.0], tgo = create('tgo'); tgo.blanket(TB, [0, 0, 0]); quiltBox(tgo, TB, [0, 0, 0], 6, 3)
for (const y of [1.02, -1.02]) tgo.box('Bus deck plate', [3.06, .05, 1.88], metal, [0, y, 0])
for (const side of [-1, 1]) tgo.wing(side, 6.4, 2.1, 4.95)
for (const side of [-1, 1]) { const d = tgo.add('Solar array drive', new T.CylinderGeometry(.16, .16, .3, 24), metal, [side * 1.72, 0, 0]); d.rotation.z = Math.PI / 2 }
turnedDish(tgo, 'High-gain antenna', 1.1, [0, 0, -1.05], -Math.PI / 2)
// The science deck looks at Mars (+z): a raised plate carrying the instruments, then baffles and radiators.
tgo.box('Science deck', [2.5, 1.5, .06], metal, [0, 0, 1.06])
tgo.camera('CaSSIS stereo camera', [.72, .34, 1.32], .34, .34, .44, .1)
instrument(tgo, 'NOMAD spectrometer', [.6, .3, .42], [.7, -.42, 1.3], silverFoil)
tgo.camera('ACS atmospheric suite', [-.72, .34, 1.3], .42, .3, .4, .08)
instrument(tgo, 'FREND neutron detector', [.42, .34, .42], [-.74, -.42, 1.32], white)
for (const x of [-.14, .14]) tgo.add('Star tracker baffle', new T.CylinderGeometry(.09, .06, .24, 24), dark, [x, .5, 1.2]).rotation.x = Math.PI / 2
for (const x of [-.32, 0, .32]) tgo.box('Instrument radiator', [.24, .34, .025], white, [x, -.42, 1.1])
instrument(tgo, 'Electra UHF relay electronics', [.42, .16, .32], [-1.12, 1.13, .42], silverFoil)
tgo.add('Electra UHF relay antenna', new T.CylinderGeometry(.16, .16, .4, 32), white, [-1.12, 1.42, .42])
tgo.engine('Main engine', [0, -1.3, 0], .3, .5); tgo.underside(-1.05, .46); tgo.thrusters(1.42, 1.0, .85)

// Tianwen-3 (planned, launch about 2028). CNSA has published the architecture, not the hardware: lander + ascender on one launch, Earth orbiter + re-entry module on the other,
// sampling with a drill and a small aerial drone, no rover. Sizes, leg count, arrays and colours here are assumptions; always show as a concept illustration.
const T3 = 1.75, T3a = T3 * Math.cos(Math.PI / 8), tw3l = create('tianwen3-lander')
tw3l.add('Lander body', tiled(new T.CylinderGeometry(T3, T3, 1.1, 8), 9, 1.2), foil).rotation.y = Math.PI / 8
for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; quilt(tw3l, T3 * .72, 1, [Math.sin(a) * T3a, 0, Math.cos(a) * T3a], a, 3, 2, 4) }
for (const y of [.58, -.58]) tw3l.add('Deck plate', new T.CylinderGeometry(T3 * .97, T3 * .97, .06, 8), metal, [0, y, 0]).rotation.y = Math.PI / 8
legs(tw3l, 4, 2.9, -.3, -2.05, .85)
tw3l.engine('Variable-thrust descent engine', [0, -1, 0], .5, .72); tw3l.thrusters(1.1, .56, 1.1)
for (const side of [-1, 1]) tw3l.wing(side, 2.3, 1.5, 3.05)
// The ascender stands on the deck inside a support truss: a slim rocket with the sample canister in its nose.
tw3l.add('Ascender interface ring', new T.CylinderGeometry(.72, .78, .16, 48), metal, [0, .69, 0])
tw3l.jet('Ascent engine', [0, 1.12, 0], [0, -1, 0], .28, .36)
tw3l.add('Ascender aft skirt', new T.CylinderGeometry(.58, .66, .42, 48, 1, true), white, [0, .98, 0]).material.side = T.DoubleSide
tw3l.add('Ascender lower stage', tiled(new T.CylinderGeometry(.58, .58, 1.5, 48), 3.6, 1.5), silverFoil, [0, 1.94, 0])
for (const y of [1.28, 1.94, 2.6]) tw3l.add('Stage stiffener ring', new T.TorusGeometry(.59, .018, 8, 64).rotateX(Math.PI / 2), metal, [0, y, 0])
tw3l.add('Stage separation ring', new T.CylinderGeometry(.5, .58, .16, 48), metal, [0, 2.77, 0])
tw3l.add('Ascender upper stage', tiled(new T.CylinderGeometry(.5, .5, .7, 48), 3, .7), foil, [0, 3.2, 0])
tw3l.add('Sample canister housing', new T.CylinderGeometry(.34, .5, .36, 48), white, [0, 3.73, 0])
tw3l.add('Sample canister nose', new T.SphereGeometry(.34, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), white, [0, 3.91, 0])
for (const a of [.4, 2.5, 4.6]) tw3l.camera('Rendezvous sensor', [Math.cos(a) * .55, 3.2, Math.sin(a) * .55], .1, .1, .12, .03)
for (let i = 0; i < 4; i++) {
  const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a), z = Math.sin(a)
  tw3l.rod('Ascender support truss', [x * 1.3, .62, z * 1.3], [x * .6, 2.1, z * .6], .032)
  tw3l.rod('Ascender support truss', [x * 1.3, .62, z * 1.3], [x * .6, 1.2, z * .6], .026)
}
// Deck: drone on its pad, sampling arm, panoramic mast, relay dish, sample transfer box.
tw3l.add('Aerial drone pad', new T.CylinderGeometry(.42, .42, .03, 32), metal, [-1.05, .63, -.7])
tw3l.box('Aerial drone body', [.2, .08, .2], dark, [-1.05, .72, -.7])
for (let i = 0; i < 4; i++) {
  const a = i * Math.PI / 2 + Math.PI / 4, x = -1.05 + Math.cos(a) * .3, z = -.7 + Math.sin(a) * .3
  tw3l.rod('Drone rotor arm', [-1.05, .72, -.7], [x, .74, z], .009, false); tw3l.add('Drone rotor', new T.CylinderGeometry(.14, .14, .006, 24), metal, [x, .77, z])
  tw3l.rod('Drone landing strut', [x, .74, z], [x, .645, z], .006, false)
}
const TS = [-1.05, .62, .75], TE = [-1.95, 1.42, 1.45], TW = [-2.55, .35, 2]
tw3l.box('Arm shoulder base', [.26, .1, .26], metal, TS); tw3l.rod('Robotic sampling upper arm', TS, TE, .055); tw3l.rod('Robotic sampling forearm', TE, TW, .045)
for (const at of [TS, TE, TW]) tw3l.add('Arm joint', new T.SphereGeometry(.09, 20, 14), white, at)
tw3l.box('Sampling scoop', [.3, .14, .32], metal, [TW[0], TW[1] - .14, TW[2]])
tw3l.box('Drill drive unit', [.34, .44, .34], metal, [1.05, -.86, 1.05]); tw3l.box('Drill mounting bracket', [.56, .06, .56], metal, [1.05, -.64, 1.05]); tw3l.rod('Surface sampling drill', [1.05, -.66, 1.05], [1.05, -2.05, 1.05], .055)
tw3l.rod('Camera mast', [.95, .6, -.95], [.95, 1.8, -.95], .026); tw3l.box('Camera mast head', [.38, .08, .12], metal, [.95, 1.82, -.95])
for (const x of [.82, 1.08]) tw3l.camera('Panoramic camera', [x, 1.92, -.95], .11, .12, .16, .035)
tw3l.dish(.4, [1.15, 1.22, .55], .62)
instrument(tw3l, 'Sample transfer unit', [.46, .3, .36], [.62, .78, 1.2], silverFoil)
tw3l.camera('Landing camera', [0, .12, T3a + .12], .18, .2, .24, .055)

// Earth orbiter with the re-entry module on top: waits in Mars orbit, catches the sample canister, flies it home.
const TO = [2.4, 1.8, 1.8], tw3o = create('tianwen3-orbiter'); tw3o.blanket(TO, [0, 0, 0]); quiltBox(tw3o, TO, [0, 0, 0], 4, 3)
for (const y of [.92, -.92]) tw3o.box('Bus deck plate', [2.28, .05, 1.68], metal, [0, y, 0])
for (const side of [-1, 1]) { tw3o.wing(side, 4.3, 2, 3.6); tw3o.add('Solar array drive', new T.CylinderGeometry(.15, .15, .3, 24), metal, [side * 1.32, 0, 0]).rotation.z = Math.PI / 2 }
turnedDish(tw3o, 'High-gain antenna', 1, [0, 0, -.95], -Math.PI / 2)
tw3o.engine('Main engine', [0, -1.2, 0], .34, .55); tw3o.underside(-.95, .46); tw3o.thrusters(1.02, .9, .72)
// Capsule: blunt heat shield with a conical back shell, like other Chinese sample return capsules.
const shieldBase = 1.32
tw3o.add('Re-entry module adapter', new T.CylinderGeometry(.62, .78, .36, 48), metal, [0, 1.12, 0])
tw3o.add('Re-entry module heat shield', new T.CylinderGeometry(.72, .64, .14, 64), ablative, [0, shieldBase + .07, 0])
tw3o.add('Re-entry module back shell', new T.CylinderGeometry(.34, .72, .78, 64), white, [0, shieldBase + .53, 0])
tw3o.add('Re-entry module top', new T.CylinderGeometry(.2, .34, .14, 48), metal, [0, shieldBase + .99, 0])
for (let k = 1; k < 4; k++) { const y = shieldBase + .14 + k * .195, r = .72 - .38 * k / 4 + .004; tw3o.add('Back shell seam', new T.TorusGeometry(r, .006, 6, 64).rotateX(Math.PI / 2), metal, [0, y, 0]) }
// Capture mechanism: a docking ring on arms beside the capsule, facing the incoming canister.
tw3o.rod('Capture arm', [.95, .92, .55], [1.02, 1.62, .55], .03); tw3o.rod('Capture arm', [.6, .92, .55], [.68, 1.62, .55], .03)
tw3o.add('Sample capture ring', new T.TorusGeometry(.32, .03, 12, 48).rotateX(Math.PI / 2), metal, [.85, 1.65, .55])
tw3o.camera('Rendezvous camera', [-.7, 1.1, .4], .24, .22, .3, .07); tw3o.rod('Rendezvous antenna', [-.7, .92, -.45], [-.7, 1.5, -.45], .015, false)
tw3o.add('Rendezvous antenna head', new T.ConeGeometry(.08, .12, 20), white, [-.7, 1.56, -.45])
for (const side of [-1, 1]) instrument(tw3o, 'Star tracker electronics', [.3, .14, .26], [side * .85, 1.02, -.5], silverFoil)

// Mars Exploration Rover (Spirit and Opportunity), after NASA/JPL rover diagrams. Ground at y = 0, front is +z.
// Gold warm electronics box under the winged solar deck, rocker-bogie suspension, camera mast, arm with its four-tool turret.
const mer = create('mer'), MB = [.92, .4, 1.1], MY = .46
mer.blanket(MB, [0, MY, 0]); quiltBox(mer, MB, [0, MY, 0], 3, 1)
const deckY = MY + .25
mer.box('Deck support plate', [.98, .05, 1.16], metal, [0, deckY - .03, 0])
const wingOutline = [[-.5, .68], [.5, .68], [.72, .46], [1.32, .3], [1.32, -.32], [.82, -.82], [.3, -1.08], [-.3, -1.08], [-.82, -.82], [-1.32, -.32], [-1.32, .3], [-.72, .46]]
const deckShape = new T.Shape(wingOutline.map(([x, z]) => new T.Vector2(x, z)))
mer.add('Solar deck backing', new T.ExtrudeGeometry(deckShape, { depth: .03, bevelEnabled: false }).rotateX(Math.PI / 2), dark, [0, deckY + .05, 0])
const inside = (x, z) => { let c = false; for (let i = 0, j = wingOutline.length - 1; i < wingOutline.length; j = i++) { const [a, b] = wingOutline[i], [e, f] = wingOutline[j]; if ((b > z) !== (f > z) && x < (e - a) * (z - b) / (f - b) + a) c = !c } return c }
const merCells = []
for (let x = -1.3; x < 1.31; x += .09) for (let z = -1.06; z < .68; z += .09) if ([[-.04, -.04], [.04, -.04], [-.04, .04], [.04, .04]].every(([a, b]) => inside(x + a, z + b))) merCells.push(new T.PlaneGeometry(.083, .083).rotateX(-Math.PI / 2).translate(x, deckY + .055, z))
mer.add('Individual photovoltaic cells', mergeGeometries(merCells), blue); merCells.forEach(g => g.dispose())
wingOutline.forEach(([x, z], i) => { const [e, f] = wingOutline[(i + 1) % wingOutline.length]; mer.rod('Solar deck edge frame', [x, deckY + .045, z], [e, deckY + .045, f], .012, false) })
for (const side of [-1, 1]) { mer.rod('Solar wing hinge', [side * .5, deckY + .058, .66], [side * .5, deckY + .058, -1.0], .012, false); mer.rod('Solar wing brace', [side * .46, deckY - .03, .1], [side * 1.1, deckY + .03, 0], .014) }
// Suspension: rocker from the body pivot to the rear wheel, bogie to the middle and front wheels.
const MW = .19, wheelZ = [.66, .0, -.68], beamX = .66, pivot = [beamX, MY + .08, -.12], bogie = [beamX, MY - .1, .3]
mer.rod('Differential bar', [-.5, MY + .25, -.12], [.5, MY + .25, -.12], .018)
for (const side of [-1, 1]) {
  const at = ([x, y, z]) => [side * x, y, z], wheelX = beamX + .16
  mer.rod('Differential link', at([.5, MY + .25, -.12]), at(pivot), .016)
  mer.rod('Rocker body shaft', at([.44, MY + .08, -.12]), at(pivot), .03)
  mer.rod('Rocker to rear wheel', at(pivot), at([beamX, MW + .02, wheelZ[2]]), .026)
  mer.rod('Rocker to bogie', at(pivot), at(bogie), .026)
  mer.rod('Bogie to front wheel', at(bogie), at([beamX, MW + .02, wheelZ[0]]), .024)
  mer.rod('Bogie to middle wheel', at(bogie), at([beamX, MW + .02, wheelZ[1]]), .024)
  for (const [q, name] of [[pivot, 'Rocker pivot'], [bogie, 'Bogie pivot']]) mer.add(name, new T.CylinderGeometry(.045, .045, .1, 20), metal, at(q)).rotation.z = Math.PI / 2
  for (const z of wheelZ) { mer.rod('Axle', at([beamX, MW, z]), at([wheelX, MW, z]), .02, false); roverWheel(mer, side, MW, at([wheelX, MW, z])) }
}
// Pancam mast at the front of the deck: lens bar with the paired cameras, navigation cameras under them.
mer.add('Mast deploy hinge', new T.CylinderGeometry(.05, .05, .13, 20), metal, [0, deckY + .1, .5]).rotation.z = Math.PI / 2
mer.rod('Pancam mast', [0, deckY + .1, .5], [0, 1.72, .5], .04)
mer.add('Mast pan actuator', new T.CylinderGeometry(.065, .065, .09, 24), metal, [0, 1.72, .5])
mer.box('Camera bar', [.54, .11, .15], white, [0, 1.81, .5])
for (const x of [-.22, .22]) mer.add('Panoramic camera lens', new T.CylinderGeometry(.034, .04, .07, 24), dark, [x, 1.82, .6]).rotation.x = Math.PI / 2
for (const x of [-.09, .09]) mer.add('Navigation camera lens', new T.CylinderGeometry(.02, .024, .05, 20), dark, [x, 1.79, .59]).rotation.x = Math.PI / 2
mer.box('Mini-TES periscope housing', [.1, .13, .1], metal, [0, 1.66, .5])
// Antennas and the sundial on the rear deck.
mer.rod('High-gain antenna mast', [.46, deckY + .06, -.72], [.46, deckY + .36, -.72], .022)
mer.add('Antenna gimbal', new T.SphereGeometry(.05, 20, 14), metal, [.46, deckY + .38, -.72])
const merDish = mer.add('Flat high-gain antenna', new T.CylinderGeometry(.14, .14, .03, 40), white, [.46, deckY + .42, -.7]); merDish.rotation.x = .55
mer.rod('Low-gain antenna', [-.36, deckY + .06, -.82], [-.36, deckY + .58, -.82], .01, false); mer.add('Low-gain antenna base', new T.CylinderGeometry(.03, .03, .05, 16), metal, [-.36, deckY + .08, -.82])
mer.rod('UHF relay antenna', [-.52, deckY + .06, -.66], [-.52, deckY + .4, -.66], .014, false); mer.add('UHF antenna base', new T.CylinderGeometry(.03, .03, .05, 16), metal, [-.52, deckY + .08, -.66])
mer.add('Marscam calibration sundial', new T.CylinderGeometry(.05, .05, .05, 24), white, [.2, deckY + .08, -.5]); mer.rod('Sundial gnomon', [.2, deckY + .1, -.5], [.2, deckY + .2, -.5], .006, false)
// Instrument arm reaching forward, with the four-tool turret at its wrist.
const armPts = [[.28, MY - .05, .55], [.34, MY - .14, .95], [.1, MY - .08, 1.3]]
for (let i = 0; i < 2; i++) mer.rod(i ? 'Arm forearm' : 'Arm upper arm', armPts[i], armPts[i + 1], .024)
mer.box('Arm shoulder bracket', [.14, .12, .14], metal, armPts[0])
armPts.slice(1).forEach(q => { mer.add('Arm joint actuator', new T.CylinderGeometry(.044, .044, .1, 20), metal, q) })
const wrist = armPts[2]
mer.add('Turret hub', new T.CylinderGeometry(.06, .06, .08, 24), metal, wrist)
for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; mer.add(['Rock abrasion tool', 'Microscopic imager', 'Mössbauer spectrometer', 'Alpha particle spectrometer'][i], new T.CylinderGeometry(.04, .05, .15, 20), i % 2 ? dark : metal, [wrist[0] + Math.cos(a) * .11, wrist[1], wrist[2] + Math.sin(a) * .11]).rotation.set(Math.PI / 2 * Math.sin(a), 0, -Math.PI / 2 * Math.cos(a)) }

// Perseverance's entry, descent and landing stack, in metres, one model per part so a film can separate them in order.
// References: NASA Mars 2020 landing press kit and JPL diagrams. y is the flight axis; the heat shield faces -y.
const tile = new T.MeshStandardMaterial({ name: 'Ablative heat shield tiles', color: 0x4a3324, roughness: .92 })
const tileDark = new T.MeshStandardMaterial({ name: 'Heat shield tile gaps', color: 0x1e1510, roughness: .95 })
const shellCoat = new T.MeshStandardMaterial({ name: 'Backshell thermal coating', color: 0xcbbfa6, roughness: .72, side: T.DoubleSide })
const RS = 2.25, slope = Math.tan(20 * Math.PI / 180), shieldY = r => r * slope
const shield = create('edl-heatshield')
const shieldProfile = [...Array.from({ length: 28 }, (_, i) => { const r = RS * i / 27; return [r, shieldY(r)] }), [RS + .02, shieldY(RS) + .05], [RS - .02, shieldY(RS) + .11], [RS - .2, shieldY(RS) + .05]]
shield.add('Heat shield shell', new T.LatheGeometry(shieldProfile.map(([r, y]) => new T.Vector2(r, y)), 96).scale(1, 1, 1), Object.assign(tile.clone(), { side: T.DoubleSide }))
for (let k = 1; k <= 7; k++) { const r = RS * k / 8; shield.add('Heat shield tile seam', new T.TorusGeometry(r, .006, 5, 96).rotateX(Math.PI / 2), tileDark, [0, shieldY(r) - .005, 0]) }
for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, inner = i % 2 ? .28 : .56; shield.rod('Heat shield tile seam', [Math.cos(a) * inner, shieldY(inner) - .005, Math.sin(a) * inner], [Math.cos(a) * RS * .98, shieldY(RS * .98) - .005, Math.sin(a) * RS * .98], .005, false).material = tileDark }
shield.add('Heat shield structural ring', new T.TorusGeometry(RS - .12, .035, 8, 96).rotateX(Math.PI / 2), metal, [0, shieldY(RS) + .1, 0])
for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; shield.rod('Heat shield truss', [Math.cos(a) * 1.0, shieldY(1) + .03, Math.sin(a) * 1.0], [Math.cos(a) * (RS - .12), shieldY(RS) + .09, Math.sin(a) * (RS - .12)], .025) }

const shell = create('edl-backshell'), shellBase = shieldY(RS) + .1
const shellProfile = [[RS, 0], [RS - .03, .05], [1.05, 1.5], [.98, 1.55], [.9, 2.3], [.6, 2.38], [.0, 2.42]]
shell.add('Backshell', new T.LatheGeometry(shellProfile.map(([r, y]) => new T.Vector2(r, y)), 96), shellCoat, [0, shellBase, 0])
shell.add('Backshell interface ring', new T.TorusGeometry(RS, .03, 8, 96).rotateX(Math.PI / 2), metal, [0, shellBase, 0])
shell.add('Parachute cone ring', new T.TorusGeometry(1.02, .03, 8, 72).rotateX(Math.PI / 2), metal, [0, shellBase + 1.52, 0])
shell.add('Parachute mortar cover', new T.CylinderGeometry(.42, .46, .1, 40), metal, [0, shellBase + 2.44, 0])
for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, t = 1.5 / 1.5; shell.rod('Backshell stringer', [Math.cos(a) * (RS - .05), shellBase + .03, Math.sin(a) * (RS - .05)], [Math.cos(a) * 1.05, shellBase + 1.5, Math.sin(a) * 1.05], .012 * t, false) }
for (let i = 0; i < 4; i++) for (const k of [-.14, .14]) { const a = i * Math.PI / 2 + Math.PI / 4 + k, x = Math.cos(a), z = Math.sin(a); shell.jet('Reaction control thruster', [x * 1.6, shellBase + .72, z * 1.6], [x, .25, z], .05, .12) }
for (const a of [.4, 3.4]) shell.box('Balance mass bay cover', [.3, .22, .05], metal, [Math.cos(a) * 1.72, shellBase + .55, Math.sin(a) * 1.72]).rotation.y = Math.PI / 2 - a

// Disc-gap-band parachute, 21.5 m across: orange and white gores, 80 suspension lines to the backshell attachment.
const chute = create('edl-parachute'), CR = 10.75, gores = 80, orange = new T.MeshStandardMaterial({ name: 'Parachute orange nylon', color: 0xd9531a, roughness: .85, side: T.DoubleSide }), nylon = new T.MeshStandardMaterial({ name: 'Parachute white nylon', color: 0xece9e0, roughness: .85, side: T.DoubleSide })
const domeY = r => 24 + 4.2 * Math.cos(Math.min(1, r / CR) * Math.PI / 2)
const goreBand = (r0, r1, y0, y1, index, parts) => { const a0 = index * 2 * Math.PI / gores + .004, a1 = (index + 1) * 2 * Math.PI / gores - .004, g = new T.BufferGeometry(), steps = 5, pos = [], ids = []; for (let i = 0; i <= steps; i++) for (const a of [a0, a1]) { const t = i / steps, r = r0 + (r1 - r0) * t; pos.push(Math.cos(a) * r, y0 + (y1 - y0) * t, Math.sin(a) * r) } for (let i = 0; i < steps; i++) { const n = i * 2; ids.push(n, n + 1, n + 2, n + 1, n + 3, n + 2) } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ids); g.computeVertexNormals(); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); parts.push(g) }
const bandOf = [[.12, .36], [.36, .6], [.6, .86]], parts = { o: [], w: [] }
bandOf.forEach(([a, b], ring) => { for (let i = 0; i < gores; i++) goreBand(CR * a, CR * b, domeY(CR * a), domeY(CR * b), i, (i + ring * 5) % 10 < 3 ? parts.o : parts.w) })
for (let i = 0; i < gores; i++) goreBand(CR * .9, CR, 24.0, 21.6, i, i % 10 < 3 ? parts.o : parts.w)
chute.add('Parachute canopy orange gores', mergeGeometries(parts.o), orange); chute.add('Parachute canopy white gores', mergeGeometries(parts.w), nylon)
const lines = [], up = new T.Vector3(0, 1, 0), lineMatrix = new T.Matrix4()
for (let i = 0; i < gores; i += 1) { const a = i * 2 * Math.PI / gores, top = new T.Vector3(Math.cos(a) * CR, 21.6, Math.sin(a) * CR), low = new T.Vector3(0, 0, 0), d = top.clone().sub(low), L = d.length(); lineMatrix.compose(low.clone().lerp(top, .5), new T.Quaternion().setFromUnitVectors(up, d.normalize()), new T.Vector3(1, 1, 1)); lines.push(new T.CylinderGeometry(.012, .012, L, 5).applyMatrix4(lineMatrix)) }
for (const g of [...lines]) g.deleteAttribute('uv')
chute.add('Parachute suspension lines', mergeGeometries(lines), nylon); lines.forEach(g => g.dispose())
for (let i = 0; i < gores; i += 2) { const a = i * 2 * Math.PI / gores; chute.rod('Band to disc tape', [Math.cos(a) * CR * .86, domeY(CR * .86), Math.sin(a) * CR * .86], [Math.cos(a) * CR * .9, 24.0, Math.sin(a) * CR * .9], .012, false).material = nylon }
for (let i = 0; i < gores; i += 2) { const a = i * 2 * Math.PI / gores; chute.rod('Vent to disc tape', [Math.cos(a) * CR * .12, domeY(CR * .12), Math.sin(a) * CR * .12], [Math.cos(a) * CR * .86, domeY(CR * .86), Math.sin(a) * CR * .86], .01, false).material = nylon }

// Descent stage: open frame, quilted core, three propellant spheres, eight retrorockets in four pairs angled out, landing radar, bridle device.
const ds = create('edl-descent-stage'), FR = 1.15, FH = .55
ds.blanket([1.1, .5, 1.1], [0, 0, 0]); quiltBox(ds, [1.1, .5, 1.1], [0, 0, 0], 2, 1)
for (const y of [FH / 2, -FH / 2]) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, b = a + Math.PI / 4; ds.rod('Frame tube', [Math.cos(a) * FR, y, Math.sin(a) * FR], [Math.cos(b) * FR, y, Math.sin(b) * FR], .03) } }
for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; ds.rod('Frame post', [Math.cos(a) * FR, -FH / 2, Math.sin(a) * FR], [Math.cos(a) * FR, FH / 2, Math.sin(a) * FR], .026); ds.rod('Frame spoke', [Math.cos(a) * .55, FH / 2 - .05, Math.sin(a) * .55], [Math.cos(a) * FR, FH / 2, Math.sin(a) * FR], .022); ds.rod('Frame spoke', [Math.cos(a) * .55, -FH / 2 + .05, Math.sin(a) * .55], [Math.cos(a) * FR, -FH / 2, Math.sin(a) * FR], .022) }
for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3 + .3, x = Math.cos(a) * .74, z = Math.sin(a) * .74; ds.add('Propellant tank', new T.SphereGeometry(.34, 40, 24), silverFoil, [x, FH / 2 + .2, z]); for (let k = 0; k < 3; k++) { const b = k * 2 * Math.PI / 3; ds.rod('Tank strut', [x + Math.cos(b) * .28, FH / 2 + .03, z + Math.sin(b) * .28], [x + Math.cos(b) * .26, FH / 2 + .18, z + Math.sin(b) * .26], .012, false) } }
ds.add('Pressurant tank', new T.SphereGeometry(.2, 32, 20), metal, [0, FH / 2 + .22, 0]); ds.add('Pressurant tank saddle', new T.CylinderGeometry(.2, .24, .1, 24), metal, [0, FH / 2 + .04, 0])
for (let i = 0; i < 4; i++) for (const k of [-.23, .23]) { const a = i * Math.PI / 2 + Math.PI / 4 + k, x = Math.cos(a), z = Math.sin(a), at = [x * (FR + .16), -.1, z * (FR + .16)]; ds.rod('Engine mount', [x * FR, 0, z * FR], at, .028); ds.box('Engine valve block', [.15, .15, .15], metal, at); ds.jet('Mars landing engine', [at[0], at[1] - .06, at[2]], [x * .3, -1, z * .3], .1, .36) }
for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ds.box('Landing radar antenna', [.2, .03, .2], white, [Math.cos(a) * .42, -.265, Math.sin(a) * .42]) }
ds.box('Bridle device', [.4, .2, .4], metal, [0, -.35, 0]); ds.add('Bridle spool', new T.CylinderGeometry(.13, .13, .44, 24), dark, [0, -.35, 0]).rotation.z = Math.PI / 2

// MMX in its Phobos configuration (propulsion module already jettisoned), after JAXA's mission-page renders:
// return module = yellow-gold bus with two three-panel wings, a side dish and the capsule on top;
// exploration module below it with four black A-frame landing legs, the C-SMP coring arm and the rover. +y points away from Phobos.
const mmx = create('mmx')
const mmxGold = foil.clone(); mmxGold.color.set(0xc9a838)
const mmxCopper = foil.clone(); mmxCopper.name = 'Copper insulation foil'; mmxCopper.color.set(0xb8673a)
const mmxLeg = dark.clone(); mmxLeg.name = 'Black wrapped landing leg'; mmxLeg.color.set(0x16171a); mmxLeg.roughness = .8
const mmxCells = blue.clone(); mmxCells.color.set(0x111419)
mmx.blanket([1.9, 1.3, 1.7], [0, .9, 0]).material = mmxGold
mmx.blanket([1.7, .4, 1.7], [0, .05, 0]).material = mmxGold
mmx.add('Module interface ring', new T.TorusGeometry(.62, .035, 8, 64).rotateX(Math.PI / 2), metal, [0, .25, 0])
mmx.add('Upper interface copper cover', new T.CylinderGeometry(.6, .6, .03, 64), mmxCopper, [-.2, 1.565, .1])
mmx.add('Upper interface ring', new T.TorusGeometry(.6, .03, 8, 64).rotateX(Math.PI / 2), dark, [-.2, 1.58, .1])
// Sample return capsule: blunt heat-shield cone on the return module's upper deck.
mmx.add('Sample return capsule', new T.LatheGeometry([[0, .3], [.2, .27], [.36, .17], [.4, .08], [.4, 0], [.3, -.05], [0, -.05]].map(([r, y]) => new T.Vector2(r, y)), 48), mmxGold, [.5, 1.6, -.45])
for (const [x, z] of [[-.75, -.6], [-.55, -.7]]) { mmx.box('Star tracker', [.14, .14, .14], dark, [x, 1.62, z]); mmx.add('Star tracker baffle', new T.CylinderGeometry(.05, .07, .16, 20), dark, [x, 1.77, z]) }
mmx.rod('Antenna boom', [0, .95, -.85], [0, .95, -1.13], .05)
turnedDish(mmx, 'High-gain antenna', .55, [0, .95, -1.12], -Math.PI / 2)
mmx.add('Medium-gain antenna', new T.CylinderGeometry(.16, .16, .16, 32), mmxGold, [-.45, 1.0, .93]).rotation.x = Math.PI / 2
mmx.add('Medium-gain antenna radome', new T.SphereGeometry(.15, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), white, [-.45, 1.0, 1.01]).rotation.x = Math.PI / 2
for (const x of [-1, 1]) for (const z of [-1, 1]) mmx.jet('Return module thruster', [x * .85, .3, z * .78], [x * .3, -1, z * .3], .07, .16)
// Wings: drive on the bus side, yoke, three hinged panels standing in the xy plane (cells face +z).
for (const side of [-1, 1]) {
  mmx.rod('Solar array drive', [side * .95, .9, 0], [side * 1.25, .9, 0], .05)
  for (const y of [.45, 1.35]) mmx.rod('Solar array yoke', [side * 1.25, .9, 0], [side * 1.5, y, 0], .025)
  for (let k = 0; k < 3; k++) {
    const p = solarPanel(mmx, 1.1, 1.6, [side * (2.07 + k * 1.14), .9, 0], true)
    p.children[1].material = mmxCells
    if (k) mmx.rod('Panel hinge', [side * (1.5 + k * 1.14), .2, 0], [side * (1.5 + k * 1.14), 1.6, 0], .018, false)
  }
}
// Four legs on the diagonals, each an A-frame of two black struts to a white footpad below the exploration module.
const feet = []
for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
  const foot = [x * 1.75, -1.55, z * 1.75]; feet.push(foot)
  for (const top of [[x * .85, -.1, z * .3], [x * .3, -.1, z * .85]]) mmx.rod('Landing leg strut', top, foot, .055).material = mmxLeg
  mmx.rod('Landing leg brace', [x * .6, -.15, z * .6], [x * 1.2, -.95, z * 1.2], .035).material = mmxLeg
  mmx.add('Landing footpad', new T.CylinderGeometry(.22, .19, .06, 40), white, [foot[0], foot[1] - .02, foot[2]])
}
mmx.add('P-SMP pneumatic sampler', new T.CylinderGeometry(.06, .06, .18, 20), metal, [feet[0][0] - .1, feet[0][1] + .09, feet[0][2] - .1])
// C-SMP coring sampler on a two-segment arm under the exploration deck, reaching toward the surface.
mmx.add('Sampler arm shoulder', new T.CylinderGeometry(.08, .08, .14, 24), metal, [.35, -.2, -.2]).rotation.z = Math.PI / 2
mmx.rod('Sampler arm upper link', [.35, -.2, -.2], [.65, -.75, -.55], .045)
mmx.add('Sampler arm elbow', new T.SphereGeometry(.07, 20, 14), metal, [.65, -.75, -.55])
mmx.rod('Sampler arm lower link', [.65, -.75, -.55], [.45, -1.2, -.75], .04)
mmx.add('C-SMP coring sampler', new T.CylinderGeometry(.075, .075, .28, 24), mmxCopper, [.45, -1.3, -.75])
mmx.add('Coring bit', new T.CylinderGeometry(.05, .03, .1, 20), metal, [.45, -1.48, -.75])
for (const [x, z] of [[-.5, -.4], [.1, .45]]) mmx.box('Exploration deck instrument', [.3, .2, .25], mmxCopper, [x, -.25, z])
optics(mmx, -.3, -.05, .85, 2)
mmx.box('IDEFIX rover', [.5, .26, .42], white, [-.98, .05, .2]); panel(mmx, 'Rover solar panel', .44, .36, [-1.0, .2, .2])

// Starship HLS (SpaceX lunar lander for Artemis), true metres, base at y = 0: 9 m stainless body ≈ 50 m tall, no flaps or tiles,
// white upper hull, a band of body-mounted solar arrays, a ring of landing thrusters below the crew deck, windows,
// the docking port on the nose (NASA: Orion docks at Starship's nose port in the Artemis III Earth-orbit test), six landing legs.
const hls = create('starship-hls'), R9 = 4.5
const steel = metal.clone(); steel.name = 'Brushed stainless steel hull'; steel.color.set(0xb9bec4); steel.roughness = .3
const hlsWhite = white.clone(); hlsWhite.name = 'White thermal coating'; hlsWhite.color.set(0xeceae4); hlsWhite.roughness = .6
const cells = blue.clone(); cells.name = 'Photovoltaic cells (body-mounted band)'
hls.add('Stainless booster-interface section', new T.CylinderGeometry(R9, R9, 22, 96, 1, true), steel, [0, 11, 0])
hls.add('White upper hull', new T.CylinderGeometry(R9, R9, 19, 96, 1, true), hlsWhite, [0, 31.5, 0])
hls.add('Solar array band', new T.CylinderGeometry(R9 + .03, R9 + .03, 4.2, 96, 1, true), cells, [0, 26.5, 0])
for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24; hls.box('Array band rib', [.05, 4.2, .08], metal, [Math.cos(a) * (R9 + .05), 26.5, Math.sin(a) * (R9 + .05)]).rotation.y = -a }
for (const y of [22.02, 40.98]) hls.add('Weld ring', new T.TorusGeometry(R9 + .01, .05, 6, 96).rotateX(Math.PI / 2), steel, [0, y, 0])
hls.add('Nose cone', new T.LatheGeometry([[R9, 0], [4.45, 1.6], [4.2, 3.4], [3.7, 5.2], [2.9, 6.8], [1.9, 8.1], [1.2, 8.8]].map(([r, y]) => new T.Vector2(r, y)), 96), hlsWhite, [0, 41, 0])
// docking port on the nose tip: adapter ring, soft-capture ring, guide petals
hls.add('Docking adapter', new T.CylinderGeometry(1.2, 1.25, .8, 48), steel, [0, 50.2, 0])
hls.add('Docking system soft-capture ring', new T.TorusGeometry(.85, .09, 10, 48).rotateX(Math.PI / 2), foil, [0, 50.65, 0])
for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3, p = hls.box('Docking guide petal', [.5, .55, .08], foil, [Math.cos(a) * .72, 50.85, Math.sin(a) * .72]); p.rotation.y = -a + Math.PI / 2 }
// crew deck windows and the landing-thruster ring below them
for (let i = 0; i < 6; i++) { const a = -.5 + i * .2; hls.box('Crew cabin window', [.5, .9, .1], dark, [Math.cos(a) * (R9 + .02), 37.5, Math.sin(a) * (R9 + .02)]).rotation.y = -a + Math.PI / 2 }
for (let i = 0; i < 12; i++) {
  const a = i * Math.PI / 6
  hls.box('Landing thruster pod', [.9, 1.6, 1.0], steel, [Math.cos(a) * (R9 + .35), 33.6, Math.sin(a) * (R9 + .35)]).rotation.y = -a
  hls.add('Landing thruster nozzle', new T.CylinderGeometry(.22, .34, .5, 20), dark, [Math.cos(a) * (R9 + .45), 32.6, Math.sin(a) * (R9 + .45)])
}
// six landing legs folded along the aft skirt, footpads at the base
for (let i = 0; i < 6; i++) {
  const a = i * Math.PI / 3 + Math.PI / 6, x = Math.cos(a), z = Math.sin(a)
  hls.rod('Landing leg (stowed)', [x * (R9 + .25), 9, z * (R9 + .25)], [x * (R9 + .55), .6, z * (R9 + .55)], .22)
  hls.add('Landing leg footpad', new T.CylinderGeometry(.75, .8, .25, 24), steel, [x * (R9 + .6), .35, z * (R9 + .6)])
}
// aft dome and Raptor bells
hls.add('Aft skirt floor', new T.CircleGeometry(R9, 96).rotateX(Math.PI / 2), dark, [0, .01, 0])
for (const [x, z, r] of [[0, 1.3, .65], [1.13, -.65, .65], [-1.13, -.65, .65], [2.9, 0, .9], [-1.45, 2.51, .9], [-1.45, -2.51, .9]]) hls.engine('Raptor engine', [x, .05, z], r, 1.6)
hls.root.traverse(o => { if (o.isMesh && o.material === white) o.material = hlsWhite })
// Saturn V (AS-506, Apollo 11), true metres, F-1 nozzle exits at y = 0, escape tower tip at 110.6 m. Each stage is its own group,
// named as in NASA SP-4029, so a film can drop stages in order. Livery follows NASA rollout/launch photos 624109main_1969-05-20-2
// and S69-39959: black/white roll pattern on the S-IC thrust section, intertank and forward skirt, the S-IC/S-II interstage and the
// S-II/S-IVB interstage; "USA" on the S-IC thrust section, flags on the S-IC forward tank, "UNITED STATES" down the S-II.
{
  const sv = create('saturn-v'), D10 = 5.03, D66 = 3.3, D39 = 1.96
  const paint = white.clone(); paint.name = 'White painted skin'; paint.color.set(0xefeee9); paint.roughness = .55
  const black = dark.clone(); black.name = 'Black coating roll pattern'; black.color.set(0x16181b); black.roughness = .5
  const red = white.clone(); red.name = 'Red painted lettering'; red.color.set(0xb3322b); red.roughness = .6
  const canton = white.clone(); canton.name = 'Flag canton blue'; canton.color.set(0x1f3270); canton.roughness = .6
  const smMetal = metal.clone(); smMetal.name = 'Brushed aluminium service module skin'; smMetal.color.set(0xc9ced4); smMetal.metalness = .85; smMetal.roughness = .3
  const stage = name => { const g = new T.Group(); g.name = name; sv.root.add(g); return g }
  const put = (g, name, geometry, material, at = [0, 0, 0]) => { const m = new T.Mesh(geometry, material); m.name = name; m.position.set(...at); g.add(m); return m }
  const adopt = (g, from) => { for (const o of sv.root.children.slice(from)) if (o !== g && !o.isGroup) g.add(o) }
  /** Open cylinder or frustum; optional corrugation (`ribs` crests round the circumference) moves the vertices radially. */
  const shell = (r0, r1, y0, y1, { ribs = 0, amp = .014, start = 0, length = Math.PI * 2, seg = 160 } = {}) => {
    const g = new T.CylinderGeometry(r1, r0, y1 - y0, ribs ? Math.max(seg, ribs * 4) : seg, 1, true, start, length).translate(0, (y0 + y1) / 2, 0)
    if (ribs) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), s = 1 + amp * Math.cos(a * ribs) / Math.hypot(x, z); p.setXYZ(i, x * s, p.getY(i), z * s) } g.computeVertexNormals() }
    return g
  }
  /** Roll pattern: four quarters, alternately black and white, starting at `phase`. */
  const quarters = (g, name, r0, r1, y0, y1, phase = 0, opts = {}) => { for (let q = 0; q < 4; q++) put(g, name, shell(r0, r1, y0, y1, { ...opts, start: phase + q * Math.PI / 2, length: Math.PI / 2, seg: 40 }), q % 2 ? paint : black) }
  const ring = (g, r, y, tube = .05, mat = paint) => put(g, 'Skin joint ring', new T.TorusGeometry(r, tube, 6, 160).rotateX(Math.PI / 2), mat, [0, y, 0])
  // Block lettering painted on the skin: strokes on a 2 × 4 grid, stacked down the stage like the real markings.
  const GLYPH = { U: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 0, 2, 0]], N: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 0]], I: [[1, 0, 1, 4], [.3, 0, 1.7, 0], [.3, 4, 1.7, 4]], T: [[1, 0, 1, 4], [0, 4, 2, 4]], E: [[0, 0, 0, 4], [0, 0, 2, 0], [0, 2, 1.5, 2], [0, 4, 2, 4]], D: [[0, 0, 0, 4], [0, 0, 1.3, 0], [0, 4, 1.3, 4], [2, .7, 2, 3.3], [1.3, 0, 2, .7], [1.3, 4, 2, 3.3]], S: [[0, 0, 2, 0], [2, 0, 2, 2], [0, 2, 2, 2], [0, 2, 0, 4], [0, 4, 2, 4]], A: [[0, 0, 0, 3], [2, 0, 2, 3], [0, 3, 1, 4], [1, 4, 2, 3], [0, 1.7, 2, 1.7]] }
  const letters = (g, text, r, top, angle, h) => {
    const parts = [], w = h * .55, k = h / 4, stroke = h * .16
    ;[...text].forEach((ch, i) => {
      const base = top - (i + 1) * h * 1.3
      for (const [x0, y0, x1, y1] of GLYPH[ch] ?? []) {
        const ax = (x0 - 1) * w / 2, ay = y0 * k, bx = (x1 - 1) * w / 2, by = y1 * k, len = Math.hypot(bx - ax, by - ay) + stroke
        const geo = new T.BoxGeometry(len, stroke, .02).rotateZ(Math.atan2(by - ay, bx - ax)).translate((ax + bx) / 2, base + (ay + by) / 2, r + .012)
        parts.push(geo.rotateY(angle))
      }
    })
    put(g, 'Painted lettering', mergeGeometries(parts), red); parts.forEach(p => p.dispose())
  }
  const flag = (g, r, y, angle) => {
    const parts = [], cant = [], w = 3.1, h = 1.65
    for (let i = 0; i < 13; i++) if (i % 2 === 0) parts.push(new T.BoxGeometry(i < 7 ? w * .6 : w, h / 13, .02).translate(i < 7 ? w * .2 : 0, y + h / 2 - (i + .5) * h / 13, r + .012).rotateY(angle))
    cant.push(new T.BoxGeometry(w * .4, h * 7 / 13, .022).translate(-w * .3, y + h / 2 - h * 3.5 / 13, r + .013).rotateY(angle))
    put(g, 'Flag stripes', mergeGeometries(parts), red); put(g, 'Flag canton', mergeGeometries(cant), canton)
  }

  // S-IC: five F-1s, thrust section with fairings and fins, RP-1 tank, intertank, LOX tank, forward skirt.
  const sic = stage('S-IC first stage')
  let mark = sv.root.children.length
  sv.engine('F-1 engine', [0, 2.9, 0], 1.88, 5.8)
  const OUT = [0, 1, 2, 3].map(i => Math.PI / 4 + i * Math.PI / 2)
  for (const a of OUT) sv.engine('F-1 engine', [Math.sin(a) * 4.0, 2.9, Math.cos(a) * 4.0], 1.88, 5.8)
  adopt(sic, mark)
  put(sic, 'Heat shield', new T.CircleGeometry(D10, 96).rotateX(Math.PI / 2), black, [0, 5.0, 0])
  quarters(sic, 'Thrust section skin', D10, D10, 5.0, 11.4, 0)
  put(sic, 'Fuel tank', shell(D10, D10, 11.4, 21.6), paint)
  quarters(sic, 'Intertank skin', D10, D10, 21.6, 24.8, 0, { ribs: 216 })
  put(sic, 'Oxidizer tank', shell(D10, D10, 24.8, 38.6), paint)
  quarters(sic, 'Forward skirt skin', D10, D10, 38.6, 42.0, 0, { ribs: 216 })
  for (const y of [11.4, 21.6, 24.8, 38.6]) ring(sic, D10 + .01, y)
  for (const a of OUT) {
    const x = Math.sin(a), z = Math.cos(a)
    put(sic, 'Engine fairing', new T.LatheGeometry([[1.95, 0], [1.95, .5], [.42, 6.6], [0, 6.9]].map(([r, y]) => new T.Vector2(r, y)), 48), paint, [x * 4.5, 4.8, z * 4.5])
    const fin = new T.Shape(); fin.moveTo(0, 0); fin.lineTo(3.4, -2.6); fin.lineTo(3.4, -.6); fin.lineTo(0, 4.2); fin.closePath()
    const f = put(sic, 'Stabilising fin', new T.ExtrudeGeometry(fin, { depth: .18, bevelEnabled: false }).translate(0, 0, -.09), black, [x * 6.2, 4.6, z * 6.2])
    f.rotation.y = a - Math.PI / 2
    for (const s of [-1, 1]) put(sic, 'Retro-rocket fairing cap', new T.ConeGeometry(.16, .5, 12), black, [x * 4.5 + z * s * .9, 10.9, z * 4.5 - x * s * .9])
  }
  // Markings: "USA" down the white quarters of the thrust section, flags on the forward LOX tank.
  for (const a of [Math.PI / 4, Math.PI * 5 / 4]) letters(sic, 'USA', D10, 11.1, a, 1.45)
  for (const a of [Math.PI / 4, Math.PI * 5 / 4]) flag(sic, D10, 34.5, a)

  // S-IC/S-II interstage: rides up with the S-II after the first separation, dropped about 30 s later.
  const inter = stage('S-IC/S-II interstage')
  quarters(inter, 'Interstage skin', D10, D10, 42.0, 47.5, Math.PI / 4, { ribs: 216 })
  for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; put(inter, 'Ullage motor fairing', new T.CapsuleGeometry(.17, 1.4, 4, 12), paint, [Math.sin(a) * (D10 + .1), 44.5, Math.cos(a) * (D10 + .1)]) }

  // S-II: five J-2s inside the aft skirt, the LH2/LOX tank, the forward skirt, and the conical S-II/S-IVB interstage.
  const s2 = stage('S-II second stage')
  mark = sv.root.children.length
  sv.engine('J-2 engine', [0, 45.8, 0], 1.0, 3.4)
  for (const a of OUT) sv.engine('J-2 engine', [Math.sin(a) * 2.7, 45.8, Math.cos(a) * 2.7], 1.0, 3.4)
  adopt(s2, mark)
  put(s2, 'Thrust structure', new T.CylinderGeometry(D10 - .3, 3.0, 1.2, 64), metal, [0, 48.0, 0])
  put(s2, 'Aft skirt', shell(D10, D10, 47.5, 49.6, { ribs: 216 }), paint)
  put(s2, 'Propellant tank', shell(D10, D10, 49.6, 64.4), paint)
  put(s2, 'Forward skirt', shell(D10, D10, 64.4, 66.9, { ribs: 216 }), paint)
  for (const y of [49.6, 55.4, 60.0, 64.4]) ring(s2, D10 + .01, y, .035)
  put(s2, 'Systems tunnel', new T.CylinderGeometry(.22, .22, 14.8, 20), paint, [Math.sin(Math.PI / 2) * (D10 + .2), 57.0, 0])
  letters(s2, 'UNITEDSTATES'.replace('DS', 'D S'), D10, 64.0, Math.PI / 4, 1.0)
  letters(s2, 'UNITEDSTATES'.replace('DS', 'D S'), D10, 64.0, Math.PI * 5 / 4, 1.0)
  quarters(s2, 'S-II/S-IVB interstage skin', D10, D66, 66.9, 72.5, Math.PI / 4, { ribs: 180 })

  // S-IVB: one J-2, the tank, two auxiliary propulsion modules on the aft skirt.
  const s4 = stage('S-IVB third stage')
  mark = sv.root.children.length
  sv.engine('J-2 engine', [0, 70.8, 0], 1.0, 3.4)
  adopt(s4, mark)
  put(s4, 'Aft skirt', shell(D66, D66, 72.5, 74.4, { ribs: 144 }), paint)
  put(s4, 'Tank', shell(D66, D66, 74.4, 83.5), paint)
  put(s4, 'Forward skirt', shell(D66, D66, 83.5, 84.7, { ribs: 144 }), paint)
  for (const y of [74.4, 79.0, 83.5]) ring(s4, D66 + .01, y, .03)
  for (const a of [Math.PI / 2, -Math.PI / 2]) {
    const m = put(s4, 'Auxiliary propulsion module', new T.CapsuleGeometry(.55, 1.3, 6, 20), paint, [Math.sin(a) * (D66 + .35), 73.4, Math.cos(a) * (D66 + .35)])
    m.scale.set(1, 1, .7); m.rotation.y = a
    put(s4, 'APS module nozzle cluster', new T.CylinderGeometry(.18, .26, .3, 12), black, [Math.sin(a) * (D66 + .5), 72.25, Math.cos(a) * (D66 + .5)])
  }
  put(s4, 'LOX/LH2 fill line fairing', new T.CylinderGeometry(.16, .16, 8.8, 14), paint, [0, 79.0, D66 + .14])

  // Instrument Unit, spacecraft-LM adapter (the LM inside is not shown), service module, command module under its cover, escape tower.
  const iu = stage('Instrument Unit')
  put(iu, 'Instrument Unit skin', shell(D66, D66, 84.7, 85.6), paint)
  ring(iu, D66 + .01, 84.7, .04); ring(iu, D66 + .01, 85.6, .04)
  const sla = stage('Spacecraft-LM adapter')
  put(sla, 'Adapter panels', shell(D66, D39, 85.6, 94.1), paint)
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, h = 8.5, slope = (D66 - D39) / h, m = put(sla, 'Panel joint', new T.BoxGeometry(.06, Math.hypot(h, D66 - D39), .06), black, [Math.sin(a) * ((D66 + D39) / 2 + .02), 89.85, Math.cos(a) * ((D66 + D39) / 2 + .02)]); m.rotation.order = 'YXZ'; m.rotation.y = a; m.rotation.x = -Math.atan(slope) }
  const sm = stage('Service module')
  put(sm, 'Service module skin', shell(D39, D39, 94.1, 101.5), smMetal)
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; const m = put(sm, 'Radiator panel', shell(D39 + .015, D39 + .015, 95.0, 100.6, { start: a, length: .2, seg: 6 }), paint) ; void m }
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, x = Math.sin(a), z = Math.cos(a)
    const q = put(sm, 'RCS quad housing', new T.BoxGeometry(.55, .9, .25), smMetal, [x * (D39 + .14), 99.6, z * (D39 + .14)]); q.rotation.y = a
    for (const [dx, dy] of [[-.32, 0], [.32, 0], [0, .52], [0, -.52]]) { const n = put(sm, 'RCS thruster', new T.ConeGeometry(.07, .18, 10), black, [x * (D39 + .2) + z * dx, 99.6 + dy, z * (D39 + .2) - x * dx]); n.rotation.z = dx ? Math.sign(dx) * Math.PI / 2 : dy > 0 ? 0 : Math.PI }
  }
  const cm = stage('Command module')
  put(cm, 'Boost protective cover', new T.LatheGeometry([[D39 + .03, 101.5], [D39 + .03, 101.75], [.62, 104.7], [.45, 104.9]].map(([r, y]) => new T.Vector2(r, y)), 96), paint)
  ring(cm, D39 + .04, 101.6, .05)
  const les = stage('Launch escape system')
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; sv.rod('Escape tower leg', [Math.sin(a) * .5, 104.85, Math.cos(a) * .5], [Math.sin(a) * .3, 108.0, Math.cos(a) * .3], .045) }
  for (const [y0, y1] of [[104.9, 106.0], [106.0, 107.0], [107.0, 108.0]]) for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, b = a + Math.PI / 2, r0 = .5 - (y0 - 104.85) * .064, r1 = .5 - (y1 - 104.85) * .064
    sv.rod('Escape tower brace', [Math.sin(a) * r0, y0, Math.cos(a) * r0], [Math.sin(b) * r1, y1, Math.cos(b) * r1], .025, false)
  }
  adopt(les, sv.root.children.indexOf(les) + 1)
  put(les, 'Escape motor', new T.CylinderGeometry(.33, .33, 2.2, 40), paint, [0, 109.1, 0])
  put(les, 'Pitch control motor', new T.CylinderGeometry(.24, .33, .3, 40), paint, [0, 110.35, 0])
  put(les, 'Q-ball nose', new T.ConeGeometry(.24, .35, 40), black, [0, 110.67, 0])
  put(les, 'Escape motor nozzle skirt', new T.CylinderGeometry(.36, .3, .25, 40), black, [0, 107.9, 0])
  sv.root.traverse(o => { if (o.isMesh && o.material === white) o.material = paint })
}
{ // Galileo orbiter as it flew 1989–1995: HGA furled under its sunshade (it never opened), probe still on the despun section.
  // Layout from JPL cruise drawing SDO/PAO-0040 fig. 80 (boom stations in cm) and KSC-89PC-0698; metres, +y = HGA boresight, +x = magnetometer boom.
  const gl = create('galileo-1990'), dir = t => new T.Vector3(Math.sin(t), 0, Math.cos(t)), deg = Math.PI / 180
  const blackMLI = foil.clone(); blackMLI.name = 'Black multilayer insulation'; blackMLI.color.set(0x15171d); blackMLI.metalness = .5; blackMLI.roughness = .48
  const shadeMat = new T.MeshStandardMaterial({ name: 'Black thermal blanket sunshade', color: 0x1a1e2b, roughness: .5, metalness: .25, side: T.DoubleSide })
  const strut = new T.MeshStandardMaterial({ name: 'Graphite epoxy strut black coating', color: 0x25272b, roughness: .5, metalness: .3 })
  const glass = new T.MeshStandardMaterial({ name: 'Fiberglass astromast', color: 0xcfc8b2, roughness: .55 })
  const mesh = new T.MeshStandardMaterial({ name: 'Furled reflector mesh black coating', color: 0x2e2a22, metalness: .55, roughness: .45 })
  const ribMat = new T.MeshStandardMaterial({ name: 'Graphite epoxy rib black coating', color: 0x55585e, metalness: .5, roughness: .4 })
  const heat = new T.MeshStandardMaterial({ name: 'Carbon phenolic heat shield black coating', color: 0x2c241f, roughness: .8 })
  const finMat = new T.MeshStandardMaterial({ name: 'RTG radiator black coating', color: 0x2b2d31, metalness: .4, roughness: .55 })
  /** Triangular lattice boom from a to b: three longerons, ring bays and diagonals, merged into one mesh. */
  const truss = (name, a, b, w, bays, mat = strut, r = .012) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length(); d.normalize()
    const u = new T.Vector3().crossVectors(d, Math.abs(d.y) < .9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)).normalize(), v = new T.Vector3().crossVectors(d, u)
    const corner = k => u.clone().multiplyScalar(Math.cos(k * 2 * Math.PI / 3) * w).addScaledVector(v, Math.sin(k * 2 * Math.PI / 3) * w)
    const at = i => A.clone().addScaledVector(d, L * i / bays), geos = []
    const seg = (p, q) => { const m = q.clone().sub(p), g = new T.CylinderGeometry(r, r, m.length(), 5); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), m.normalize())); g.translate(...p.clone().add(q).multiplyScalar(.5).toArray()); geos.push(g) }
    for (let k = 0; k < 3; k++) seg(A.clone().add(corner(k)), B.clone().add(corner(k)))
    for (let i = 0; i <= bays; i++) for (let k = 0; k < 3; k++) seg(at(i).add(corner(k)), at(i).add(corner(k + 1)))
    for (let i = 0; i < bays; i++) for (let k = 0; k < 3; k++) seg(at(i).add(corner(k)), at(i + 1).add(corner(k + 1)))
    const m = gl.add(name, mergeGeometries(geos), mat); geos.forEach(g => g.dispose()); return m
  }
  /** Group placed at `at` whose local +y runs along `axis`. */
  const along = (name, at, axis) => { const g = new T.Group(); g.name = name; g.position.set(...at); g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...axis).normalize()); gl.root.add(g); return g }
  const part = (g, name, geometry, material, at = [0, 0, 0]) => { const m = new T.Mesh(geometry, material); m.name = name; m.position.set(...at); g.add(m); return m }

  // Spun section. Ten-bay electronics ring in black blankets, louvers on alternate bays, star scanner and EUV on the rim.
  gl.add('Spun bus electronics bays', new T.CylinderGeometry(.95, .95, .55, 10), blackMLI, [0, .55, 0])
  gl.add('Bus upper deck', new T.CylinderGeometry(.97, .97, .03, 10), metal, [0, .84, 0])
  gl.add('Bus lower deck', new T.CylinderGeometry(.97, .97, .03, 10), metal, [0, .26, 0])
  const apothem = .95 * Math.cos(Math.PI / 10)
  for (let i = 0; i < 10; i += 2) {
    const t = (i + .5) * Math.PI / 5, p = dir(t)
    gl.box('Temperature control louver frame', [.4, .34, .03], metal, p.clone().multiplyScalar(apothem + .016).setY(.55).toArray()).rotation.y = t
    for (let s = 0; s < 8; s++) { const b = gl.box('Louver blade', [.36, .006, .034], metal, p.clone().multiplyScalar(apothem + .045).setY(.42 + s * .037).toArray()); b.rotation.order = 'YXZ'; b.rotation.y = t; b.rotation.x = .6 }
  }
  instrument(gl, 'Star scanner', [.16, .2, .16], dir(150 * deg).multiplyScalar(1.02).setY(.97).toArray())
  instrument(gl, 'Extreme ultraviolet spectrometer', [.22, .16, .3], dir(40 * deg).multiplyScalar(1.0).setY(.95).toArray())

  // Bus sunshade: black parasol on twelve ribs over the bus.
  gl.add('Bus sunshade', new T.LatheGeometry([[.36, 1.32], [1.0, 1.16], [1.72, .96], [1.74, .94]].map(([r, y]) => new T.Vector2(r, y)), 72), shadeMat)
  for (let i = 0; i < 12; i++) { const p = dir(i * Math.PI / 6); gl.rod('Sunshade rib', p.clone().multiplyScalar(.38).setY(1.33).toArray(), p.clone().multiplyScalar(1.73).setY(.965).toArray(), .012, false) }
  gl.add('Sunshade rim', new T.TorusGeometry(1.73, .014, 6, 96).rotateX(Math.PI / 2), metal, [0, .95, 0])
  for (const t of [20, 140, 260]) gl.rod('Sunshade support strut', dir(t * deg).multiplyScalar(.9).setY(.86).toArray(), dir(t * deg).multiplyScalar(1.2).setY(1.08).toArray(), .015)

  // Furled high-gain antenna: eighteen ribs closed like an umbrella around the tower, gold mesh gathered between them.
  gl.add('HGA tower base', new T.CylinderGeometry(.34, .4, .22, 32), metal, [0, 1.36, 0])
  gl.add('Furled HGA mesh', new T.LatheGeometry([[.34, 1.45], [.5, 1.7], [.52, 2.6], [.42, 3.2], [.3, 3.32]].map(([r, y]) => new T.Vector2(r, y)), 36), mesh)
  for (let i = 0; i < 18; i++) {
    const t = i * Math.PI / 9, p = dir(t), q = [[.36, 1.45], [.53, 1.72], [.545, 2.6], [.44, 3.2]]
    for (let k = 0; k < q.length - 1; k++) gl.rod('Furled HGA rib', p.clone().multiplyScalar(q[k][0]).setY(q[k][1]).toArray(), p.clone().multiplyScalar(q[k + 1][0]).setY(q[k + 1][1]).toArray(), .016, false).material = ribMat
  }
  for (const y of [1.9, 2.5, 3.0]) gl.add('Rib restraint band', new T.TorusGeometry(y > 2.8 ? .49 : .55, .012, 6, 48).rotateX(Math.PI / 2), metal, [0, y, 0])
  gl.add('HGA sunshade', new T.CylinderGeometry(.66, .62, .05, 48), white, [0, 3.36, 0])
  gl.add('HGA sunshade rim', new T.TorusGeometry(.66, .012, 6, 48).rotateX(Math.PI / 2), metal, [0, 3.385, 0])
  gl.add('LGA-1 ground plane', new T.CylinderGeometry(.2, .2, .02, 32), metal, [0, 3.41, 0])
  gl.add('Low-gain antenna 1', new T.LatheGeometry([[.09, 0], [.1, .05], [.07, .2], [0, .26]].map(([r, y]) => new T.Vector2(r, y)), 24), white, [0, 3.42, 0])

  // Retro-propulsion module under the bus: blanketed tank farm, two cantilevered booms of six 10 N thrusters.
  gl.add('Retro-propulsion module', new T.CylinderGeometry(.78, .82, .6, 24), blackMLI, [0, -.05, 0])
  for (let i = 0; i < 4; i++) { const tank = gl.add('Propellant tank under blanket', new T.SphereGeometry(.34, 32, 20), blackMLI, dir((45 + i * 90) * deg).multiplyScalar(.56).setY(-.05).toArray()); tank.scale.y = 1.15 }
  for (const t of [0, 180]) {
    const p = dir(t * deg), end = p.clone().multiplyScalar(2.05).setY(-.05)
    truss('10 N thruster boom', p.clone().multiplyScalar(.85).setY(-.05).toArray(), end.toArray(), .07, 6)
    gl.box('Thruster cluster', [.2, .16, .2], foil, end.clone().addScaledVector(p, .08).toArray())
    for (const d of [[0, 1, 0], [0, -1, 0], p.toArray(), dir((t + 90) * deg).toArray(), dir((t - 90) * deg).toArray(), [p.x * .7, -.7, p.z * .7]])
      gl.jet('10 N attitude thruster', end.clone().addScaledVector(p, .08).add(new T.Vector3(...d).multiplyScalar(.1)).toArray(), d, .035, .09)
  }

  // RTG booms at ±120° from the magnetometer boom, sloping down; finned RTG on each end, gold shield inboard.
  for (const t of [90 + 120, 90 - 120]) {
    const p = dir(t * deg), a = p.clone().multiplyScalar(.95).setY(.32), b = p.clone().multiplyScalar(4.3).setY(-.55)
    truss('RTG boom', a.toArray(), b.toArray(), .1, 16)
    gl.rod('Linear boom actuator', p.clone().multiplyScalar(.8).setY(-.3).toArray(), a.clone().lerp(b, .35).toArray(), .025)
    const axis = b.clone().sub(a).normalize(), rtg = along('Radioisotope thermoelectric generator', b.clone().addScaledVector(axis, .6).toArray(), axis.toArray())
    part(rtg, 'RTG heat source housing', new T.CylinderGeometry(.21, .21, 1.14, 32), finMat)
    for (let f = 0; f < 8; f++) { const fin = part(rtg, 'RTG radiator fin', new T.BoxGeometry(.012, 1.06, .2), finMat, [Math.sin(f * Math.PI / 4) * .3, 0, Math.cos(f * Math.PI / 4) * .3]); fin.rotation.y = f * Math.PI / 4 }
    for (const y of [-.6, .6]) part(rtg, 'RTG end flange', new T.CylinderGeometry(.24, .24, .05, 32), metal, [0, y, 0])
    part(rtg, 'RTG shield', new T.BoxGeometry(.7, .02, .7), foil, [0, -.85, 0])
    if (t > 180) { const m = a.clone().lerp(b, .55); gl.rod('LGA-2 mast', m.toArray(), m.clone().setY(m.y - .55).toArray(), .02); gl.add('Low-gain antenna 2', new T.ConeGeometry(.09, .2, 20), white, m.clone().setY(m.y - .64).toArray()).rotation.x = Math.PI }
  }

  // Science boom out to 3 m with the fields-and-particles instruments, then the 11.7 m magnetometer astromast.
  truss('Science boom', [.95, .62, 0], [3.2, .62, 0], .12, 7)
  gl.box('Science boom instrument plate', [.5, .04, .9], metal, [3.05, .45, 0])
  instrument(gl, 'Plasma instrument', [.3, .3, .26], [3.05, .62, .27])
  instrument(gl, 'Energetic particles detector', [.26, .24, .24], [3.05, .62, -.3], foil)
  gl.add('EPD rotating sensor head', new T.CylinderGeometry(.09, .09, .2, 24), metal, [3.05, .84, -.3])
  gl.box('Dust detector', [.22, .22, .2], white, [2.4, .4, .2])
  gl.box('Heavy ion counter', [.2, .18, .2], foil, [1.2, .92, .25])
  gl.add('Astromast canister', new T.CylinderGeometry(.2, .2, .45, 24), white, [3.4, .62, 0]).rotation.z = Math.PI / 2
  truss('Magnetometer boom', [3.62, .62, 0], [11.68, .62, 0], .1, 48, glass, .007)
  for (const x of [7.46, 11.68]) gl.add('Magnetometer sensor', new T.CylinderGeometry(.06, .06, .16, 20), white, [x, .62, 0]).rotation.z = Math.PI / 2
  for (const s of [-1, 1]) gl.rod('Plasma wave dipole element', [11.4, .62, 0], [11.4, .62 + s * 2.3, s * 2.3], .01, false)

  // Despun section below the spin bearing: probe on the axis, scan platform cantilevered opposite the magnetometer, radio relay antenna.
  gl.add('Spin bearing assembly', new T.CylinderGeometry(.42, .42, .26, 32), metal, [0, -.48, 0])
  gl.add('Despun section ring', new T.CylinderGeometry(.68, .68, .24, 24), blackMLI, [0, -.74, 0])
  gl.add('Probe adapter ring', new T.CylinderGeometry(.5, .55, .12, 48), metal, [0, -.92, 0])
  gl.add('Probe aft cover', new T.LatheGeometry([[.05, -.97], [.42, -1.02], [.6, -1.3], [.63, -1.4]].map(([r, y]) => new T.Vector2(r, y)), 64), blackMLI)
  gl.add('Probe heat shield', new T.LatheGeometry([[.63, -1.4], [.6, -1.44], [.25, -1.78], [0, -1.83]].map(([r, y]) => new T.Vector2(r, y)), 64), heat)
  const sp = dir(-90 * deg)
  gl.rod('Scan platform support arm', sp.clone().multiplyScalar(.65).setY(-.72).toArray(), sp.clone().multiplyScalar(1.45).setY(-1.08).toArray(), .05)
  gl.add('Scan platform actuator', new T.CylinderGeometry(.11, .11, .18, 24), metal, sp.clone().multiplyScalar(1.45).setY(-1.08).toArray()).rotation.x = Math.PI / 2
  const plat = sp.clone().multiplyScalar(1.62).setY(-1.3)
  gl.box('Scan platform', [.5, .5, .62], foil, plat.toArray())
  const look = along('Solid state imaging camera', plat.clone().add(new T.Vector3(.12, -.32, 0)).toArray(), [-.5, -1, 0])
  part(look, 'SSI telescope tube', new T.CylinderGeometry(.11, .11, .55, 32), white, [0, .1, 0])
  part(look, 'SSI sunshade baffle', new T.CylinderGeometry(.14, .12, .2, 32, 1, true), dark, [0, .45, 0])
  instrument(gl, 'Near-infrared mapping spectrometer', [.3, .26, .34], plat.clone().add(new T.Vector3(-.12, -.4, .12)).toArray(), white)
  instrument(gl, 'Ultraviolet spectrometer', [.16, .16, .3], plat.clone().add(new T.Vector3(.2, -.36, -.2)).toArray(), white)
  gl.box('Photopolarimeter radiometer', [.14, .14, .2], dark, plat.clone().add(new T.Vector3(-.2, -.3, -.24)).toArray())
  const shade = gl.box('Scan platform sunshade', [.9, .02, .8], foil, plat.clone().add(new T.Vector3(0, .38, 0)).toArray()); shade.rotation.z = -.35
  const rrh = along('Probe relay antenna', dir(90 * deg).multiplyScalar(.95).setY(-.95).toArray(), [.6, -1, 0])
  part(rrh, 'Relay antenna reflector', new T.LatheGeometry(Array.from({ length: 12 }, (_, i) => { const r = .55 * i / 11; return new T.Vector2(r, r * r / 1.4) }), 48), white).material = white.clone()
  rrh.children.at(-1).material.side = T.DoubleSide
  part(rrh, 'Relay antenna feed', new T.CylinderGeometry(.04, .06, .14, 16), metal, [0, .32, 0])
  gl.rod('Relay antenna mount', [.62, -.8, 0], dir(90 * deg).multiplyScalar(.95).setY(-.95).toArray(), .04)
}
// TT-09 Titan illustrations. Metres, +y up; shared Huygens origin is the descent-module centre.
// References, stage conventions and deliberate design approximations: PLANETARY-SPACECRAFT-SOURCES.md.
const titanFoam = new T.MeshStandardMaterial({ name: 'Light closed-cell insulation foam', color: 0xd9d4b9, roughness: .93 })
const titanShell = new T.MeshStandardMaterial({ name: 'Light grey composite shell', color: 0xe1e3df, roughness: .68 })
const carbon = new T.MeshStandardMaterial({ name: 'Carbon composite black coating', color: 0x252a2c, roughness: .65 })
const canopyFabric = new T.MeshStandardMaterial({ name: 'Parachute woven fabric', color: 0xe9e5d8, roughness: .92, side: T.DoubleSide })
const canopyTape = new T.MeshStandardMaterial({ name: 'Parachute reinforcing fabric tape', color: 0xb9ae94, roughness: .87, side: T.DoubleSide })
const opticalGlass = new T.MeshStandardMaterial({ name: 'Titan instrument optical glass', color: 0x102331, metalness: .7, roughness: .1 })
const titanRing = (c, name, radius, tube, y, material = metal) => c.add(name, new T.TorusGeometry(radius, tube, 8, 64).rotateX(Math.PI / 2), material, [0, y, 0])
// Smooth custom skins: indexed vertices shared along each curved surface, with useful metre-scaled UVs.
function radialPatch(r0, r1, angle0, angle1, height, steps = 10, sectors = 4) {
  const pos = [], uv = [], ids = []
  for (let j = 0; j <= steps; j++) for (let i = 0; i <= sectors; i++) {
    const t = j / steps, r = T.MathUtils.lerp(r0, r1, t), a = T.MathUtils.lerp(angle0, angle1, i / sectors)
    pos.push(r * Math.cos(a), height(r, t, a), r * Math.sin(a)); uv.push(a * r * 2, r * 2)
  }
  for (let j = 0; j < steps; j++) for (let i = 0; i < sectors; i++) { const n = j * (sectors + 1) + i; ids.push(n, n + sectors + 1, n + 1, n + 1, n + sectors + 1, n + sectors + 2) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ids); g.computeVertexNormals(); return g
}
function huygensParachute(c, diameter, skirtY, name) {
  const first = c.root.children.length, radius = diameter / 2, count = 24, vent = radius * .07
  const crownY = skirtY + radius * .60, discY = r => crownY - radius * .29 * (r / radius) ** 2
  const edge = radius * .88, gapTop = discY(edge), bandTop = gapTop - radius * .11
  const point = (r, y, a) => [r * Math.cos(a), y, r * Math.sin(a)]
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count, b = (i + 1) * Math.PI * 2 / count
    // Actual open vent and annular gap; the band is a short skirt, not a closed hemisphere.
    c.add('Disc-gap-band disc gore', radialPatch(vent, edge, a, b, (r, t, theta) => discY(r) + radius * .012 * Math.sin((theta - a) / (b - a) * Math.PI) * Math.sin(t * Math.PI)), canopyFabric)
    c.add('Disc-gap-band lower band gore', radialPatch(edge, radius, a, b, (_r, t) => T.MathUtils.lerp(bandTop, skirtY, t), 5), canopyFabric)
    c.rod('Disc radial reinforcing tape', point(vent, discY(vent), a), point(edge * .52, discY(edge * .52), a), .004, false).material = canopyTape
    c.rod('Disc outer reinforcing tape', point(edge * .52, discY(edge * .52), a), point(edge, gapTop, a), .004, false).material = canopyTape
    c.rod('Gap crossing load tape', point(edge, gapTop, a), point(edge, bandTop, a), .006, false).material = canopyTape
    c.rod('Band reinforcing tape', point(edge, bandTop, a), point(radius, skirtY, a), .005, false).material = canopyTape
    c.rod('Parachute suspension line', [0, 2.1, 0], point(radius, skirtY, a), .003, false).material = canopyTape
  }
  for (const [r, y, label] of [[vent, discY(vent), 'Vent binding'], [edge, gapTop, 'Disc edge binding'], [edge, bandTop, 'Band upper binding'], [radius, skirtY, 'Skirt binding']]) titanRing(c, label, r, .006, y, canopyTape)
  c.add('Suspension line confluence', new T.CylinderGeometry(.026, .018, .07, 16), metal, [0, 2.1, 0])
  c.rod('Parachute riser', [0, 1.18, 0], [0, 2.1, 0], .012, false).material = canopyTape
  c.add('Spin-decoupling swivel', new T.CylinderGeometry(.026, .026, .085, 20), metal, [0, 1.18, 0])
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + Math.PI / 6, at = point(.41, .30, a)
    c.rod('Three-leg parachute bridle', at, [0, 1.18, 0], .009, false).material = canopyTape
    c.add('Bridle clevis', new T.TorusGeometry(.022, .007, 6, 16), metal, at)
  }
  const group = new T.Group(); group.name = name
  group.userData = { nominalDiameterMetres: diameter, bridleOrigin: [0, 0, 0], illustration: 'Inflated shape and suspension routing approximated' }
  for (const part of c.root.children.slice(first)) group.add(part)
  c.root.add(group); return group
}
const hdesc = create('huygens-descent')
hdesc.root.userData = { units: 'metres', date: '2005-01-14', origin: 'Descent module centre', up: '+y', stage: 'Stabiliser descent; front shield and back cover jettisoned' }
hdesc.add('Insulated foredome', lath([[0, -.335], [.19, -.335], [.39, -.30], [.57, -.235], [.65, -.11], [.65, -.015], [.62, .015], [0, .015]], 80), titanFoam)
hdesc.add('Dark after-cone', lath([[.65, -.015], [.65, .035], [.54, .235], [.47, .275], [0, .275]], 80), carbon)
hdesc.add('Experiment platform edge - 73 mm honeycomb', new T.CylinderGeometry(.642, .642, .073, 80), metal, [0, -.015, 0])
hdesc.add('Top instrument platform - 25 mm honeycomb', new T.CylinderGeometry(.475, .475, .025, 72), metal, [0, .275, 0])
hdesc.add('Top platform thermal cover', new T.CylinderGeometry(.463, .463, .008, 72), titanFoam, [0, .292, 0])
for (const y of [-.058, .033]) titanRing(hdesc, 'Platform perimeter flange', .646, .009, y)
titanRing(hdesc, 'Top platform binding', .471, .009, .291, carbon)
for (let i = 0; i < 36; i++) {
  const a = i * Math.PI / 18, vane = hdesc.box('Foredome spin vane', [.078, .047, .008], metal, [.627 * Math.cos(a), -.20, .627 * Math.sin(a)])
  vane.rotation.set(.32, Math.PI / 2 - a, .24)
}
for (let i = 0; i < 12; i++) {
  const a = i * Math.PI / 6, x = Math.cos(a), z = Math.sin(a)
  hdesc.rod('After-cone panel seam', [x * .64, .04, z * .64], [x * .475, .273, z * .475], .004, false).material = dark
  hdesc.add('Platform fastener', new T.CylinderGeometry(.009, .009, .012, 6), metal, [x * .444, .302, z * .444])
}
for (let i = 0; i < 3; i++) {
  const a = i * Math.PI * 2 / 3 + Math.PI / 6, x = .41 * Math.cos(a), z = .41 * Math.sin(a)
  hdesc.box('Bridle platform hardpoint', [.06, .04, .055], metal, [x, .302, z])
  hdesc.rod('Platform load-transfer post', [x, -.02, z], [x, .302, z], .015, false)
}
for (const x of [-.22, .22]) {
  hdesc.add('S-band relay antenna base', new T.CylinderGeometry(.065, .07, .027, 24), metal, [x, .313, -.10])
  hdesc.add('S-band relay antenna radome', lath([[0, 0], [.058, 0], [.052, .06], [.025, .084], [0, .09]], 32), white, [x, .326, -.10])
}
hdesc.add('Descent control canister', new T.CylinderGeometry(.075, .075, .11, 32), metal, [0, .351, .13])
hdesc.box('SEPS interface block', [.14, .12, .09], metal, [-.48, .08, .25])
// DISR side-looking apertures, upward solar sensor and lower surface lamp; all seat in the foredome.
hdesc.box('DISR external optical head', [.18, .21, .15], titanShell, [.04, -.10, .614])
for (const [x, y, r] of [[-.006, -.065, .027], [.075, -.065, .022], [.038, -.148, .026]]) {
  hdesc.add('DISR side-looking optical baffle', new T.CylinderGeometry(r * 1.3, r * 1.3, .035, 24), carbon, [x, y, .701]).rotation.x = Math.PI / 2
  hdesc.add('DISR spectral radiometer window', new T.CylinderGeometry(r, r, .006, 24), opticalGlass, [x, y, .721]).rotation.x = Math.PI / 2
}
hdesc.add('DISR upward solar sensor', new T.CylinderGeometry(.025, .03, .025, 20), opticalGlass, [.04, .012, .614])
hdesc.box('DISR surface lamp housing', [.075, .05, .07], metal, [.14, -.232, .55])
hdesc.add('DISR surface lamp', new T.CylinderGeometry(.025, .025, .008, 20), white, [.14, -.26, .55])
for (const side of [-1, 1]) {
  const base = [side * .60, -.07, -.10], elbow = [side * .78, -.10, -.12], tip = [side * .99, -.16, -.12]
  hdesc.box('HASI deployed boom hinge', [.065, .08, .07], metal, base)
  hdesc.rod('HASI deployed boom inner', base, elbow, .009, false); hdesc.rod('HASI deployed boom outer', elbow, tip, .007, false)
  hdesc.add('HASI permittivity electrode', new T.SphereGeometry(.023, 16, 10), metal, tip)
  hdesc.rod('HASI temperature sensor', [side * .9, -.135, -.12], [side * .9, -.19, -.12], .003, false)
}
hdesc.add('GCMS inlet collar', new T.CylinderGeometry(.043, .05, .05, 24), metal, [-.29, -.28, .18])
hdesc.add('GCMS exposed inlet tube', new T.CylinderGeometry(.017, .023, .105, 20), metal, [-.29, -.347, .18])
hdesc.add('GCMS inlet aperture', new T.CylinderGeometry(.012, .012, .004, 16), dark, [-.29, -.402, .18])
hdesc.box('SSP bottom top-hat housing', [.20, .105, .18], titanShell, [.10, -.34, -.05])
hdesc.add('SSP acoustic transducer', new T.CylinderGeometry(.031, .036, .018, 24), dark, [.14, -.397, -.05])
hdesc.rod('SSP penetrometer - 55 mm protrusion', [.055, -.39, -.09], [.055, -.445, -.09], .012, false)
hdesc.add('SSP penetrometer tip', new T.ConeGeometry(.017, .02, 16), metal, [.055, -.449, -.09]).rotation.z = Math.PI
for (const side of [-1, 1]) {
  hdesc.box('Radar altimeter antenna', [.12, .03, .095], white, [side * .35, -.285, -.19]).rotation.z = side * .22
  hdesc.rod('Radar antenna feed', [side * .3, -.20, -.17], [side * .35, -.28, -.19], .007, false)
}
huygensParachute(hdesc, 3.03, 11.45, 'Huygens stabiliser parachute - hide for main-chute variant')
const hmain = create('huygens-main-chute')
hmain.root.userData = { units: 'metres', origin: 'Same descent-module centre as huygens-descent', use: 'Hide stabiliser group in huygens-descent; overlay this model with identity transform' }
huygensParachute(hmain, 8.3, 25.6, 'Huygens 8.3 m main parachute')
const hshield = create('huygens-heatshield'), HS = 1.35, nose = .36, join = nose * .5
const noseY = r => -.72 + nose - Math.sqrt(nose ** 2 - r ** 2)
const heatY = r => r < join ? noseY(r) : noseY(join) + (r - join) / Math.tan(Math.PI / 3)
const hAblator = new T.MeshStandardMaterial({ name: 'AQ60 heatshield ablative ceramic', color: 0x9d8a72, roughness: .94, side: T.DoubleSide })
const hGaps = new T.MeshStandardMaterial({ name: 'Heatshield tile joints black coating', color: 0x41392e, roughness: .95, side: T.DoubleSide })
hshield.root.userData = { units: 'metres', origin: 'Same descent-module centre as huygens-descent, before release', halfAngleDegrees: 60, diameterMetres: 2.7, stage: 'Detached front shield; animate down -y' }
const hsProfile = [...Array.from({ length: 36 }, (_, i) => { const r = HS * i / 35; return [r, heatY(r)] }), [HS, heatY(HS) + .048], ...Array.from({ length: 36 }, (_, i) => { const r = HS * (35 - i) / 35; return [r, heatY(r) + .048] })]
hshield.add('60 degree sphere-cone heatshield shell', lath(hsProfile, 96), hGaps)
// Small separated tile faces follow the true spherical nose and tangent cone rather than straight seam rods.
for (let row = 0; row < 6; row++) {
  const r0 = HS * row / 6 + .002, r1 = HS * (row + 1) / 6 - .002, count = row ? (row + 1) * 8 : 8
  for (let i = 0; i < count; i++) {
    const a = (i + (row % 2) * .5) * Math.PI * 2 / count, gap = .002 / Math.max(.1, r0)
    hshield.add('AQ60 heatshield tile', radialPatch(r0, r1, a + gap, a + Math.PI * 2 / count - gap, r => heatY(r) - .0015, 4, 3), hAblator)
  }
}
titanRing(hshield, 'Heatshield structural rim', 1.30, .025, heatY(1.30) + .058)
for (let i = 0; i < 12; i++) {
  const a = i * Math.PI / 6, r0 = .32, r1 = 1.30
  hshield.rod('Heatshield inner stiffening rib', [r0 * Math.cos(a), heatY(r0) + .065, r0 * Math.sin(a)], [r1 * Math.cos(a), heatY(r1) + .065, r1 * Math.sin(a)], .014, false)
}
for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; hshield.box('Released heatshield attachment fitting', [.075, .065, .075], metal, [.78 * Math.cos(a), heatY(.78) + .07, .78 * Math.sin(a)]) }

// Dragonfly: requested two-blade variant. The Phase C three-blade update is documented in the sources.
// +x forward, +z starboard. Shell plus rear MMRTG envelope ~3.85 m; rotor swept envelope ~4.4 m.
const df = create('dragonfly')
df.root.userData = { units: 'metres', origin: 'Body centre', up: '+y', forward: '+x', status: 'planned', launch: 'NET July 2028', rotorDiameterMetres: 1.35, bladesPerRotor: 2, design: 'Illustrative 2023-2025 exterior with requested two-blade Phase B rotor variant' }
// Rounded, tapered loft around x. Shared vertices and recomputed smooth normals eliminate faceted curved skins.
function dragonflyHull() {
  const stations = [[-1.60, .23, .29], [-1.45, .45, .39], [-.95, .60, .45], [.70, .59, .43], [1.28, .43, .34], [1.65, .18, .22], [1.74, .035, .11]], n = 32, pos = [], uv = [], ids = []
  stations.forEach(([x, w, h], j) => { for (let i = 0; i <= n; i++) { const a = i * Math.PI * 2 / n; pos.push(x, Math.cos(a) * h, Math.sin(a) * w); uv.push(x * 2, i / n * 4) } })
  for (let j = 0; j < stations.length - 1; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; ids.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1) }
  for (const j of [0, stations.length - 1]) { const cap = pos.length / 3; pos.push(stations[j][0], 0, 0); uv.push(0, 0); for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; if (j) ids.push(cap, k, k + 1); else ids.push(cap, k + 1, k) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ids)
  // Weld across the UV seam for normal calculation, then retain the useful original UVs.
  const welded = g.clone(); welded.deleteAttribute('uv'); const smooth = mergeVertices(welded); smooth.computeVertexNormals()
  const key = (p, i) => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e4)).join(',')
  const normals = new Map(); for (let i = 0; i < smooth.attributes.position.count; i++) { const p = smooth.attributes.position, nn = smooth.attributes.normal; normals.set(key(p, i), [nn.getX(i), nn.getY(i), nn.getZ(i)]) }
  const nn = []; for (let i = 0; i < g.attributes.position.count; i++) nn.push(...normals.get(key(g.attributes.position, i)))
  g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); welded.dispose(); smooth.dispose(); return g
}
df.add('Insulated composite aerodynamic fuselage', dragonflyHull(), titanShell)
df.box('Upper avionics access deck', [1.75, .045, .83], titanShell, [-.10, .427, 0])
df.box('Belly instrument panel', [1.9, .045, .72], carbon, [-.05, -.42, 0])
for (const side of [-1, 1]) {
  for (const x of [-.78, .02, .73]) {
    df.box('Composite side access panel', [.56, .25, .024], carbon, [x, .035, side * .588])
    for (const dx of [-.24, .24]) for (const y of [-.09, .13]) df.add('Access panel captive fastener', new T.SphereGeometry(.009, 8, 6), metal, [x + dx, y, side * .605])
  }
  df.rod('Shell lower longitudinal rail', [-1.15, -.26, side * .46], [1.06, -.26, side * .46], .012, false)
  for (const x of [-1.05, 1.05]) {
    const hub = [x * 1.45, .04, side * 1.28], inner = [x * .70, .12, side * .45]
    df.rod('Rotor arm primary spar', inner, hub, .055)
    df.rod('Rotor arm triangulating brace', [x * .27, -.17, side * .49], [hub[0], .01, hub[2]], .027)
    df.box('Rotor arm shell hardpoint', [.19, .20, .15], metal, inner)
    df.add('Coaxial motor nacelle', new T.CylinderGeometry(.093, .12, .25, 32), titanShell, [hub[0], .08, hub[2]])
    df.add('Upper coaxial rotor motor', new T.CylinderGeometry(.062, .068, .13, 28), titanShell, [hub[0], .48, hub[2]])
    df.add('Coaxial drive shaft', new T.CylinderGeometry(.018, .018, .58, 20), metal, [hub[0], .31, hub[2]])
    for (const level of [0, 1]) {
      const y = .22 + level * .3375, group = new T.Group(); group.name = 'Coaxial rotor ' + (level ? 'upper' : 'lower') + ' - two blades'; group.position.set(hub[0], y, hub[2]); group.rotation.y = level ? -.26 : .26; df.root.add(group)
      const bearing = new T.Mesh(new T.CylinderGeometry(.065, .065, .055, 24), metal); bearing.name = 'Rotor bearing and hub'; group.add(bearing)
      for (const direction of [-1, 1]) {
        // Thin cambered airfoil with twist, tapered planform and rounded tip; radius exactly .675 m.
        const pos = [], uv = [], ids = [], spans = 18, section = 12
        for (let j = 0; j <= spans; j++) {
          const t = j / spans, r = .045 + .630 * t, chord = .145 * (1 - .56 * t) * Math.sqrt(Math.max(.025, 1 - t ** 12)), pitch = (.23 - .17 * t) * (level ? -1 : 1)
          for (let k = 0; k <= section; k++) { const a = k / section * Math.PI * 2, z = Math.cos(a) * chord / 2, thickness = Math.sin(a) * chord * .055, camber = chord * .025 * Math.sin(a) ** 2; pos.push(direction * r, thickness + camber + z * Math.sin(pitch), direction * (z * Math.cos(pitch) + .045 * t * t)); uv.push(t * 2, k / section) }
        }
        for (let j = 0; j < spans; j++) for (let k = 0; k < section; k++) { const n = j * (section + 1) + k; ids.push(n, n + section + 1, n + 1, n + 1, n + section + 1, n + section + 2) }
        const tip = pos.length / 3; pos.push(direction * .675, 0, direction * .045); uv.push(2, .5)
        for (let k = 0; k < section; k++) ids.push(tip, spans * (section + 1) + k + 1, spans * (section + 1) + k)
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ids); g.computeVertexNormals()
        const blade = new T.Mesh(g, carbon); blade.name = 'Thin tapered rotor blade'; group.add(blade)
        const grip = new T.Mesh(new T.BoxGeometry(.09, .025, .05), metal); grip.name = 'Rotor blade root grip'; grip.position.x = direction * .055; group.add(grip)
      }
      const cap = new T.Mesh(new T.SphereGeometry(.046, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), titanShell); cap.name = 'Rotor hub cap'; cap.position.y = .028; group.add(cap)
    }
    for (let i = 0; i < 5; i++) df.add('Motor cooling ring', new T.TorusGeometry(.099, .006, 6, 24).rotateX(Math.PI / 2), metal, [hub[0], .025 + i * .025, hub[2]])
  }
  // Continuous sled-shaped skid, raised at the nose, with two shock struts and diagonal braces.
  const z = side * .84, skidPoints = [[-1.5, -.79, z], [-1.34, -.90, z], [1.27, -.90, z], [1.54, -.74, z]]
  for (let i = 0; i < skidPoints.length - 1; i++) df.rod('Landing skid tube', skidPoints[i], skidPoints[i + 1], .034)
  df.box('Skid ground wear strip', [2.65, .018, .065], carbon, [-.03, -.934, z])
  for (const x of [-.92, .94]) {
    const from = [x * .85, -.26, side * .44], to = [x, -.87, z]
    df.rod('Skid shock strut', from, to, .033)
    df.rod('Skid shock absorber sleeve', from, new T.Vector3(...from).lerp(new T.Vector3(...to), .56).toArray(), .05, false)
    df.rod('Skid diagonal brace', [x * .42, -.35, side * .36], to, .019)
  }
  // DrACO mechanisms at the skids; sample transfer hoses return to the belly/DraMS inlet.
  const drillX = .37, drillZ = side * .78
  df.rod('DrACO drill carriage support', [drillX, -.37, side * .45], [drillX, -.56, drillZ], .027)
  df.box('DrACO drill carriage', [.18, .16, .15], titanShell, [drillX, -.58, drillZ])
  df.add('DrACO spindle motor', new T.CylinderGeometry(.052, .052, .18, 24), metal, [drillX, -.62, drillZ])
  df.rod('DrACO coring bit', [drillX, -.69, drillZ], [drillX, -.91, drillZ], .016, false)
  for (let i = 0; i < 7; i++) df.add('DrACO bit cutting collar', new T.TorusGeometry(.018, .004, 5, 16).rotateX(Math.PI / 2), metal, [drillX, -.75 - i * .023, drillZ])
  const hoseCurve = new T.CatmullRomCurve3([new T.Vector3(drillX, -.55, drillZ), new T.Vector3(.17, -.40, side * .68), new T.Vector3(-.20, -.36, side * .45)])
  df.add('DrACO pneumatic sample transfer hose', new T.TubeGeometry(hoseCurve, 28, .016, 8, false), carbon)
}
// Rear MMRTG in a tilted cradle, with eight longitudinal fins and hot-end rings.
const rtg = new T.Group(); rtg.name = 'Rear angled MMRTG'; rtg.position.set(-1.67, .08, 0); rtg.rotation.z = -.96; df.root.add(rtg)
const rtgPart = (name, geometry, material, at = [0, 0, 0]) => { const m = new T.Mesh(geometry, material); m.name = name; m.position.set(...at); rtg.add(m); return m }
rtgPart('MMRTG finned cylindrical housing', new T.CylinderGeometry(.18, .18, .65, 48), metal)
for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const fin = rtgPart('MMRTG longitudinal heat rejection fin', new T.BoxGeometry(.16, .61, .014), metal, [.235 * Math.cos(a), 0, .235 * Math.sin(a)]); fin.rotation.y = -a }
for (const y of [-.32, .32]) rtgPart('MMRTG end ring', new T.TorusGeometry(.181, .014, 8, 48).rotateX(Math.PI / 2), metal, [0, y, 0])
rtgPart('MMRTG end cap', new T.SphereGeometry(.178, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .25, 1), metal, [0, .325, 0])
for (const side of [-1, 1]) {
  df.rod('MMRTG cradle diagonal', [-1.22, -.27, side * .31], [-1.73, -.05, side * .16], .03)
  df.rod('MMRTG upper cradle', [-1.31, .27, side * .28], [-1.55, .22, side * .16], .025)
}
df.rod('MMRTG power and thermal conduit', [-1.64, -.10, 0], [-1.13, -.27, 0], .036, false)
// Supported HGA with a gimbal; shallow dish points obliquely forward/up, its back connects to the mast.
df.add('HGA pedestal', new T.CylinderGeometry(.09, .12, .08, 28), metal, [-.40, .485, 0])
df.rod('HGA mast', [-.40, .48, 0], [-.40, .85, 0], .032)
df.add('HGA elevation gimbal', new T.CylinderGeometry(.058, .058, .17, 24), metal, [-.40, .85, 0]).rotation.x = Math.PI / 2
const dfDish = turnedDish(df, 'Dragonfly high-gain antenna dish', .26, [-.40, .88, 0], 0, -.48, .65)
dfDish.children[0].material.name = 'White composite antenna dish'
df.add('HGA rear hub', new T.CylinderGeometry(.066, .08, .07, 24), metal, [-.40, .871, 0])
df.rod('DragonCam camera mast', [1.05, .28, 0], [1.16, .79, 0], .026)
df.add('DragonCam pan gimbal', new T.CylinderGeometry(.05, .055, .065, 24), metal, [1.16, .80, 0])
df.box('DragonCam panoramic camera bar', [.13, .12, .35], titanShell, [1.16, .88, 0])
for (const z of [-.115, .115]) {
  df.add('DragonCam forward optical barrel', new T.CylinderGeometry(.025, .032, .085, 24), carbon, [1.255, .885, z]).rotation.z = Math.PI / 2
  df.add('DragonCam forward objective', new T.CylinderGeometry(.022, .022, .006, 24), opticalGlass, [1.301, .885, z]).rotation.z = Math.PI / 2
}
for (const z of [-.11, .11]) {
  df.add('Forward navigation camera baffle', new T.CylinderGeometry(.025, .032, .08, 24), carbon, [1.69, .08, z]).rotation.z = Math.PI / 2
  df.add('Navigation camera glass', new T.CylinderGeometry(.023, .023, .008, 24), opticalGlass, [1.734, .08, z]).rotation.z = Math.PI / 2
}
df.box('DraGNS belly spectrometer head', [.26, .13, .25], titanShell, [-.45, -.49, 0])
df.add('DraGNS sensor face', new T.CylinderGeometry(.065, .065, .012, 28), carbon, [-.45, -.562, 0])
df.rod('DraGMet meteorology stalk', [.02, .44, -.25], [.02, .78, -.25], .009, false)
df.add('DraGMet atmospheric sensor', new T.SphereGeometry(.027, 16, 12), metal, [.02, .79, -.25])
df.add('Medium-gain antenna', new T.CylinderGeometry(.07, .09, .09, 24), titanShell, [-.92, .465, .18])
// TT-09: Cassini after Huygens release. Metres; body-centred, +y HGA, +z optical pallet.
// Fixed HGA and pallets, deployed MAG/RPWS. Sources and approximation boundaries are in the model ledger.
{
  const ca = create('cassini-orbiter')
  ca.root.userData = { units: 'metres', origin: 'Geometric centre of main body (equipment stack -2.55 to +2.55 m)', up: '+y', remoteSensingSide: '+z', configuration: '2005-2017 after Huygens release; engine cover retracted', heightMetres: 6.8, hgaDiameterMetres: 4, magBoomLengthMetres: 11, rpwsElementLengthMetres: 10, illustration: 'Agency-reference exterior, not engineering CAD; small fittings and blanket layout approximated' }
  const amber = foil.clone(); amber.name = 'Cassini amber Kapton multilayer foil insulation'; amber.color.set(0xc08a2c)
  const gold = foil.clone(); gold.name = 'Cassini gold multilayer foil insulation'; gold.color.set(0xc7a24e)
  const black = foil.clone(); black.name = 'Cassini black multilayer foil insulation'; black.color.set(0x161719); black.metalness = .18; black.roughness = .78
  const seam = dark.clone(); seam.name = 'Cassini thermal blanket seam binding'; seam.color.set(0x4a3820)
  const dishWhite = white.clone(); dishWhite.name = 'Cassini HGA white painted dish'; dishWhite.color.set(0xf1eee3); dishWhite.roughness = .64; dishWhite.side = T.DoubleSide
  const carbon = dark.clone(); carbon.name = 'Cassini RTG black coating'; carbon.color.set(0x24272a); carbon.metalness = .28
  const baffle = dark.clone(); baffle.name = 'Cassini instrument black baffles'; baffle.side = T.DoubleSide
  const glass = new T.MeshStandardMaterial({ name: 'Cassini optical glass', color: 0x09141b, metalness: .65, roughness: .09 })
  const graphite = new T.MeshStandardMaterial({ name: 'Cassini MAG composite black coating', color: 0x3c3530, roughness: .72 })
  const V = a => new T.Vector3(...a), Y = new T.Vector3(0, 1, 0)
  const main = craft('Cassini_main_assembly'); main.root.name = 'Cassini_main_assembly'; ca.root.add(main.root)
  const assembly = (name, at, parent = main, axis = null) => {
    const c = craft(name); c.root.name = name; c.root.position.set(...at)
    if (axis) c.root.quaternion.setFromUnitVectors(Y, V(axis).normalize())
    parent.root.add(c.root); return c
  }
  const ring = (c, name, r, tube, y, mat = metal, segments = 48) => c.add(name, new T.TorusGeometry(r, tube, 6, segments).rotateX(Math.PI / 2), mat, [0, y, 0])
  const tube = (c, name, a, b, radius, mat = metal, sides = 8) => {
    const d = V(b).sub(V(a)), mesh = c.add(name, new T.CylinderGeometry(radius, radius, d.length(), sides), mat, V(a).add(V(b)).multiplyScalar(.5).toArray())
    mesh.quaternion.setFromUnitVectors(Y, d.normalize()); return mesh
  }
  // Batch small fasteners without flattening independently labelable instrument assemblies.
  const bolts = [], clamps = []
  const bolt = (at, axis = [0, 1, 0], r = .012) => bolts.push(new T.CylinderGeometry(r, r, .018, 6).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, V(axis).normalize())).translate(...at))
  const blanket = (c, name, r, low, high, sectors = 24, rows = 4) => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < sectors; i++) {
      const start = i * Math.PI * 2 / sectors, dh = (high - low) / rows, h = dh - .013
      const g = new T.CylinderGeometry(r, r, h, 4, 4, true, start + .003, Math.PI * 2 / sectors - .006)
      // A few mm of deterministic fold relief; smooth normals, real metre UV density.
      const p = g.attributes.position
      for (let k = 0; k < p.count; k++) {
        const a = Math.atan2(p.getX(k), p.getZ(k)), fold = .003 * Math.sin(a * 31 + p.getY(k) * 27 + j * 2) * Math.sin(Math.PI * (p.getY(k) / h + .5))
        p.setX(k, p.getX(k) + Math.sin(a) * fold); p.setZ(k, p.getZ(k) + Math.cos(a) * fold)
      }
      g.computeVertexNormals()
      const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (r * 2 * Math.PI / sectors) * 2.2, uv.getY(k) * h * 2.2)
      c.add(name + ' panel ' + (j * sectors + i + 1), g, (i + j * 3) % 11 === 0 ? black : (i + j) % 3 === 0 ? gold : amber, [0, low + (j + .5) * dh, 0])
    }
    for (let j = 0; j <= rows; j++) ring(c, name + ' circumferential seam', r + .002, .007, low + j * (high - low) / rows, seam)
    for (let i = 0; i < sectors; i++) {
      const a = i * Math.PI * 2 / sectors, x = Math.sin(a) * r, z = Math.cos(a) * r
      tube(c, name + ' longitudinal seam', [x, low, z], [x, high, z], .006, seam, 6)
      for (let j = 0; j <= rows; j++) c.add(name + ' blanket tie', new T.SphereGeometry(.013, 6, 4), metal, [x, low + j * (high - low) / rows, z])
    }
  }
  const body = assembly('Cassini_main_body', [0, 0, 0])
  body.root.userData = { heightMetres: 5.1, centre: [0, 0, 0] }
  // Two stacked large tanks remain inside the four-metre propulsion module, beneath its blankets.
  for (const [y, label] of [[-.25 - .95, 'MMH fuel'], [-.25 + .95, 'NTO oxidizer']]) {
    const tank = body.add('Cassini internal ' + label + ' tank', new T.SphereGeometry(.84, 24, 16), metal, [0, y, 0]); tank.scale.y = 1.1
    ring(body, 'Internal tank equatorial weld', .842, .008, y)
  }
  body.add('Propulsion module cylindrical backing', new T.CylinderGeometry(.923, .923, 4, 48), black, [0, -.25, 0])
  blanket(body, 'Propulsion MLI', .94, -2.25, 1.75)
  for (const y of [-2.25, 1.75]) body.add('Propulsion module end deck', new T.CylinderGeometry(.96, .96, .055, 48), metal, [0, y, 0])
  body.add('Upper equipment module', new T.CylinderGeometry(1.03, .96, .2, 12), black, [0, 1.85, 0])
  body.add('Twelve bay electronics bus core', new T.CylinderGeometry(1.06, 1.06, .6, 12), black, [0, 2.25, 0])
  // Twelve individually framed equipment bays, alternating blanket covers and thermal louvers.
  for (let i = 0; i < 12; i++) {
    const a = (i + .5) * Math.PI / 6, radial = 1.026, bay = assembly('Electronics_bay_' + (i + 1), [Math.sin(a) * radial, 2.25, Math.cos(a) * radial], body)
    bay.root.rotation.y = a
    bay.box('Bus bay MLI cover', [.52, .56, .045], [1, 4, 8, 10].includes(i) ? black : amber, [0, 0, 0])
    for (const x of [-.257, .257]) bay.box('Electronics bay edge frame', [.014, .6, .05], metal, [x, 0, 0])
    if ([0, 2, 5, 7, 9].includes(i)) {
      bay.box('Thermal louver black cavity', [.43, .45, .018], baffle, [0, 0, .031])
      for (let j = 0; j < 8; j++) bay.box('Reflective thermal louver blade', [.42, .018, .055], metal, [0, -.196 + j * .056, .055]).rotation.x = -.32
    }
    for (const dx of [-.23, .23]) for (const dy of [-.255, .255]) bolt([Math.sin(a) * (radial + .035) + Math.cos(a) * dx, 2.25 + dy, Math.cos(a) * (radial + .035) - Math.sin(a) * dx], [Math.sin(a), 0, Math.cos(a)])
  }
  for (const y of [1.95, 2.55]) ring(body, 'Electronics bus deck flange', 1.025, .018, y)
  body.add('Lower equipment module', new T.CylinderGeometry(1.04, 1.04, .3, 12), black, [0, -2.4, 0])
  for (const y of [-2.55, -2.25]) ring(body, 'Lower equipment deck flange', 1.01, .018, y)
  for (let i = 0; i < 12; i++) {
    const a = (i + .5) * Math.PI / 6, p = body.box('Lower equipment MLI panel', [.51, .25, .035], i % 3 ? amber : black, [Math.sin(a) * 1.006, -2.4, Math.cos(a) * 1.006]); p.rotation.y = a
  }
  // Longitudinal harness trunks, branching into the equipment bays and pallet connectors.
  for (const a of [.6, 2.7, 4.0, 5.4]) for (let k = 0; k < 3; k++) {
    const r = .96 + k * .011, x = Math.sin(a) * r, z = Math.cos(a) * r
    tube(body, 'Propulsion harness bundle', [x, -2.27, z], [x, 1.88, z], .009, k === 1 ? black : gold)
    for (const y of [-1.8, -.9, 0, .9, 1.6]) clamps.push(new T.BoxGeometry(.06, .023, .025).rotateY(a).translate(x, y, z))
  }
  // Fixed Cassegrain HGA: shallow white paraboloid, back ribs, central RF feed, tripod and LGA1.
  const hga = assembly('Cassini_HGA_Cassegrain', [0, 2.58, 0])
  hga.root.userData = { diameterMetres: 4, fixed: true, alsoUsedBy: ['RADAR', 'RSS'] }
  hga.add('HGA fixed support pedestal', new T.CylinderGeometry(.28, .34, .14, 32), metal, [0, -.05, 0])
  const profile = Array.from({ length: 27 }, (_, i) => { const r = 2 * i / 26; return [r, .125 * r * r] })
  hga.add('HGA 4m white parabolic reflector', lath(profile, 96), dishWhite)
  ring(hga, 'HGA white outer rim', 1.986, .014, .5, dishWhite, 96)
  ring(hga, 'HGA rear stiffener ring', 1.24, .018, .165, metal, 72)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    const curve = new T.CatmullRomCurve3([.22, .65, 1.24, 1.98].map(r => new T.Vector3(Math.sin(a) * r, .125 * r * r - .025, Math.cos(a) * r)))
    hga.add('HGA curved back rib', new T.TubeGeometry(curve, 12, .016, 6, false), metal)
    bolt([Math.sin(a) * 1.974, 3.075, Math.cos(a) * 1.974])
  }
  hga.add('HGA central multiband feed', new T.CylinderGeometry(.1, .14, .12, 32), metal, [0, .045, 0])
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + Math.PI / 6
    tube(hga, 'HGA Cassegrain subreflector support strut', [Math.sin(a) * 1.72, .37, Math.cos(a) * 1.72], [Math.sin(a) * .145, .64, Math.cos(a) * .145], .018, dishWhite)
  }
  hga.add('HGA Cassegrain subreflector', lath([[0, .565], [.13, .59], [.19, .64], [.19, .661], [0, .68]], 48), dishWhite)
  hga.add('LGA1 on subreflector', lath([[0, .66], [.045, .66], [.045, .73], [.025, .79], [0, .82]], 32), dishWhite)
  // Remote sensing pallet on +z, with optical axes +x. Mission-plan +X maps to our +z;
  // mission-plan -Z maps to our +y, and instrument -Y maps to our +x. No scan platform.
  const rsp = assembly('Cassini_remote_sensing_pallet', [0, .65, .75])
  rsp.root.userData = { side: '+z', opticalBoresight: '+x', fixed: true }
  rsp.box('Remote sensing pallet structural deck', [1.8, .10, .98], metal, [0, -.38, .48])
  for (const x of [-.78, .78]) rsp.box('Remote sensing pallet vertical frame', [.045, 1.10, .08], metal, [x, .12, .20])
  for (const y of [-.16, .26, .62]) rsp.box('Remote sensing pallet instrument mounting rail', [1.60, .04, .10], metal, [0, y, .20])
  for (const x of [-.7, .7]) {
    tube(rsp, 'Remote pallet diagonal support', [x * .7, -.85, -.3], [x, -.38, .85], .035)
    rsp.box('Remote pallet connector block', [.2, .12, .16], gold, [x, -.28, .18])
  }
  const optical = (name, at) => {
    const c = assembly(name, at, rsp); c.root.rotation.y = Math.PI / 2; c.root.userData = { boresight: '+x' }
    rsp.box('Optical instrument mounting crossrail', [1.6, .035, .08], metal, [0, at[1], .20])
    tube(rsp, 'Optical instrument mounting standoff', [at[0], at[1], .20], at, .035)
    return c
  }
  const nac = optical('Cassini_ISS_NAC', [0, .03, .71])
  nac.camera('ISS narrow angle camera', [0, 0, 0], .40, .45, .72, .15)
  const wac = optical('Cassini_ISS_WAC', [0, -.02, .29])
  wac.camera('ISS wide angle camera', [0, 0, 0], .32, .35, .44, .105)
  const vims = optical('Cassini_VIMS', [0, -.40, .60])
  vims.box('VIMS dual channel instrument housing', [.56, .43, .43], black, [0, 0, 0])
  for (const [x, r] of [[-.14, .10], [.14, .065]]) {
    vims.add('VIMS telescope sunshade', new T.CylinderGeometry(r, r * 1.12, .28, 32, 1, true), baffle, [x, .06, .34]).rotation.x = Math.PI / 2
    vims.add('VIMS recessed objective', new T.CircleGeometry(r * .88, 32), glass, [x, .06, .22])
  }
  const cirs = optical('Cassini_CIRS', [0, .66, .65])
  cirs.box('CIRS spectrometer insulated body', [.64, .53, .55], gold, [0, 0, 0])
  cirs.add('CIRS telescope black sunshade', new T.CylinderGeometry(.23, .25, .34, 48, 1, true), baffle, [0, .02, .44]).rotation.x = Math.PI / 2
  cirs.add('CIRS recessed telescope mirror', new T.CircleGeometry(.213, 40), glass, [0, .02, .28])
  const uvis = optical('Cassini_UVIS', [0, .27, .22])
  uvis.box('UVIS spectrograph housing', [.55, .24, .53], gold, [0, 0, 0])
  for (const x of [-.145, .145]) {
    uvis.box('UVIS rectangular sunshade', [.14, .17, .23], baffle, [x, .02, .38])
    uvis.box('UVIS entrance slit', [.05, .11, .008], glass, [x, .02, .498])
  }
  for (const x of [-.78, .78]) tube(rsp, 'Remote sensing pallet harness', [x, -.29, -.12], [x, -.23, .68], .018, black)
  // Side pallet with CAPS, MIMI sensors and a separately named INMS for film labels.
  const fp = assembly('Cassini_fields_and_particles_pallet', [-.91, -.05, .05])
  fp.box('Fields and particles pallet deck', [.65, .09, 1.14], metal, [-.30, -.27, 0])
  for (const z of [-.42, .42]) tube(fp, 'Fields pallet diagonal support', [.12, -.65, z], [-.5, -.27, z], .03)
  fp.add('CAPS actuator turntable', new T.CylinderGeometry(.22, .22, .13, 32), metal, [-.37, -.17, -.20])
  fp.box('CAPS plasma spectrometer body', [.43, .36, .44], black, [-.37, .05, -.20])
  for (const [y, z] of [[.16, -.34], [.16, -.08], [-.03, -.2]]) {
    fp.add('CAPS sensor aperture rim', new T.CylinderGeometry(.075, .09, .13, 24), metal, [-.64, y, z]).rotation.z = Math.PI / 2
    fp.add('CAPS sensor dark aperture', new T.CircleGeometry(.064, 24).rotateY(-Math.PI / 2), baffle, [-.71, y, z])
  }
  const inms = assembly('Cassini_INMS', [-.43, .11, .40], fp)
  inms.root.userData = { instrument: 'Ion and Neutral Mass Spectrometer', labelAnchorLocal: [0, .06, .31] }
  inms.box('INMS insulated electronics body', [.31, .34, .30], gold, [0, 0, 0])
  inms.add('INMS cylindrical inlet', new T.CylinderGeometry(.066, .077, .22, 32), metal, [0, .06, .25]).rotation.x = Math.PI / 2
  inms.add('INMS inlet aperture', new T.CircleGeometry(.052, 32), baffle, [0, .06, .363])
  inms.add('INMS inlet mounting flange', new T.TorusGeometry(.077, .009, 6, 32), metal, [0, .06, .16])
  for (const x of [-.11, .11]) inms.box('INMS support foot', [.05, .08, .35], metal, [x, -.19, 0])
  inms.box('INMS pallet mounting pedestal', [.26, .16, .27], metal, [0, -.28, 0])
  fp.box('MIMI LEMMS sensor body', [.29, .3, .4], black, [-.30, .10, -.65])
  fp.add('MIMI LEMMS telescope', new T.CylinderGeometry(.11, .12, .26, 32), gold, [-.49, .1, -.68]).rotation.z = Math.PI / 2
  fp.add('MIMI LEMMS dark aperture', new T.CircleGeometry(.085, 24).rotateY(-Math.PI / 2), baffle, [-.625, .1, -.68])
  main.box('MIMI INCA insulated head', [.4, .36, .3], black, [-.53, -.75, -.96])
  main.box('MIMI INCA aperture', [.27, .20, .02], baffle, [-.53, -.75, -1.12])
  main.box('MIMI CHEMS head', [.31, .3, .35], gold, [.75, -.45, -.62])
  // CDA: articulated drum on a turntable, open recessed aperture with impact target and charge grids.
  const cda = assembly('Cassini_CDA', [1.05, -.05, .12])
  cda.root.userData = { instrument: 'Cosmic Dust Analyzer', diameterMetres: .8, labelAnchorLocal: [.48, .15, 0], pose: 'Representative articulated orientation' }
  cda.box('CDA spacecraft mounting bracket', [.30, .35, .46], metal, [0, -.2, 0])
  cda.add('CDA articulation turntable', new T.CylinderGeometry(.24, .24, .16, 40), metal, [.20, -.09, 0])
  const drum = assembly('CDA_sensor_drum', [.33, .16, 0], cda, [1, .22, .32])
  drum.add('CDA 0.8m drum blanket', new T.CylinderGeometry(.4, .4, .42, 64, 1, true), gold)
  drum.add('CDA rear electronics cap', new T.CylinderGeometry(.39, .35, .05, 48), black, [0, -.21, 0])
  ring(drum, 'CDA aperture rim', .387, .013, .21, metal, 64)
  drum.add('CDA aperture inner wall', new T.CylinderGeometry(.365, .29, .25, 48, 1, true), baffle, [0, .072, 0])
  drum.add('CDA recessed impact target', new T.CylinderGeometry(.287, .287, .014, 48), carbon, [0, -.05, 0])
  drum.add('CDA central chemical analyzer target', new T.CylinderGeometry(.11, .11, .015, 32), metal, [0, -.039, 0])
  for (let i = -4; i <= 4; i++) {
    const s = i * .072, d = Math.sqrt(.36 ** 2 - s ** 2)
    tube(drum, 'CDA charge detection grid', [-d, .19, s], [d, .19, s], .002, metal, 4)
    tube(drum, 'CDA charge detection grid', [s, .195, -d], [s, .195, d], .002, metal, 4)
  }
  // Retained side probe-support adapter: open triangle, umbilical and three release sockets. Huygens is absent.
  const pse = assembly('Cassini_Huygens_support_empty', [.20, -.85, -.93])
  const pads = [[-.62, -.60, -.36], [.62, -.60, -.36], [0, .64, -.36]]
  for (let i = 0; i < 3; i++) {
    const p = pads[i]; tube(pse, 'Huygens empty adapter triangular beam', p, pads[(i + 1) % 3], .035)
    tube(pse, 'Huygens support standoff', [p[0] * .65, p[1] * .65, .13], p, .035)
    pse.add('Huygens released separation socket', new T.CylinderGeometry(.075, .075, .08, 24), metal, p).rotation.x = Math.PI / 2
  }
  pse.box('Probe support equipment avionics', [.30, .28, .18], gold, [.39, -.15, -.12])
  tube(pse, 'Released Huygens umbilical harness', [.39, -.15, -.15], [.15, -.30, -.34], .025, black)
  // Three longitudinal eight-fin GPHS RTGs supported by lower-deck bipods; no solar arrays.
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + Math.PI / 6, x = Math.sin(a), z = Math.cos(a), r = 1.65
    const rtg = assembly('Cassini_RTG_' + (i + 1), [x * r, -2.28, z * r])
    rtg.root.userData = { generator: 'GPHS RTG', coreDiameterMetres: .252, finEnvelopeDiameterMetres: .422, lengthMetres: 1.14, finCount: 8 }
    rtg.add('GPHS RTG black cylindrical housing', new T.CylinderGeometry(.126, .126, 1.1, 40), carbon)
    for (let j = 0; j < 8; j++) {
      const b = j * Math.PI / 4, fin = rtg.box('GPHS RTG longitudinal radiator fin', [.012, 1.02, .086], carbon, [Math.sin(b) * .168, 0, Math.cos(b) * .168]); fin.rotation.y = b
    }
    for (const y of [-.54, -.42, .42, .54]) ring(rtg, 'RTG end collar', .13, .009, y, carbon, 40)
    for (const y of [-.55, .55]) rtg.add('RTG end boss', new T.CylinderGeometry(.08, .08, .04, 24), metal, [0, y, 0])
    for (const side of [-1, 1]) {
      const tangent = [Math.cos(a) * side * .30, 0, -Math.sin(a) * side * .30]
      tube(main, 'RTG lower deck bipod', [x * .85 + tangent[0], -2.4, z * .85 + tangent[2]], [x * r, -2.22, z * r], .035)
      tube(main, 'RTG upper support brace', [x * .9 + tangent[0], -1.95, z * .9 + tangent[2]], [x * r, -2.45, z * r], .026)
    }
    tube(main, 'RTG power harness', [x * 1.01, -2.4, z * 1.01], [x * r, -2.53, z * r], .022, black)
  }
  // Main propulsion: separate prime/backup engines, gimbals, feed lines and exposed bell interiors.
  const engines = assembly('Cassini_twin_main_engines', [0, 0, 0])
  engines.box('Twin engine support crossbeam', [1.28, .12, .38], metal, [0, -2.59, 0])
  for (const [x, name] of [[-.39, 'prime'], [.39, 'backup']]) {
    engines.engine('Cassini 445N ' + name + ' main engine nozzle', [x, -3.10, 0], .235, .60)
    engines.add('Main engine gimbal bearing', new T.SphereGeometry(.11, 24, 16), metal, [x, -2.60, 0])
    for (const z of [-.14, .14]) tube(engines, 'Main engine propellant feed line', [x * 1.8, -2.28, z * 2], [x, -2.68, z], .018, gold)
  }
  // Retracted flexible cover stays off the engine exits, with its rails and folding canopy visible aft.
  const cover = assembly('Cassini_engine_cover_retracted', [0, -2.72, -.52])
  cover.box('Engine cover retraction crossbar', [1.35, .06, .08], metal, [0, 0, 0])
  for (const x of [-.64, .64]) tube(cover, 'Engine cover retracting rail', [x, .19, .19], [x, -.24, -.13], .021)
  for (let i = 0; i < 6; i++) cover.box('Retracted engine canopy folded MLI', [1.29, .025, .10], i % 2 ? black : amber, [0, -.035 - i * .033, -.025 + i * .012]).rotation.x = -.38
  // Four four-nozzle RCS clusters (16 thrusters), supported at lower equipment module corners.
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, x = Math.sin(a), z = Math.cos(a), at = [x * 1.12, -2.28, z * 1.12]
    const rcs = assembly('Cassini_RCS_cluster_' + (i + 1), at)
    tube(main, 'RCS cluster support', [x * .92, -2.27, z * .92], at, .045)
    rcs.box('RCS thruster mounting block', [.16, .13, .16], gold, [0, 0, 0])
    for (const [j, dir] of [[0, [x, 0, z]], [1, [-z, 0, x]], [2, [0, -1, 0]], [3, [0, 1, 0]]]) rcs.jet('Cassini RCS hydrazine nozzle ' + (j + 1), V(dir).multiplyScalar(.08).toArray(), dir, .036, .10)
  }
  // Aft low-gain antenna, star trackers, reaction wheels and sun sensors.
  tube(main, 'LGA2 support mast', [.70, -2.4, -.65], [.84, -2.88, -.76], .016)
  main.add('LGA2 antenna', new T.ConeGeometry(.065, .14, 24), dishWhite, [.84, -2.93, -.76]).rotation.x = Math.PI
  for (const x of [-.48, .48]) {
    main.box('Stellar reference unit housing', [.25, .23, .29], black, [x, 1.55, -.86])
    main.add('Star tracker open baffle', new T.CylinderGeometry(.075, .10, .19, 24, 1, true), baffle, [x, 1.55, -1.08]).rotation.x = Math.PI / 2
    main.add('Star tracker recessed lens', new T.CircleGeometry(.065, 24).rotateY(Math.PI), glass, [x, 1.55, -1.0])
  }
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3, x = Math.sin(a), z = Math.cos(a)
    main.add('Reaction wheel housing', new T.CylinderGeometry(.17, .17, .13, 28), metal, [x * .92, -1.8, z * .92]).quaternion.setFromUnitVectors(Y, V([x, 0, z]))
    main.box('Sun sensor mounting block', [.14, .12, .10], gold, [x * 1.02, 1.75, z * 1.02]).rotation.y = a
    main.box('Sun sensor black window', [.09, .06, .012], glass, [x * 1.08, 1.75, z * 1.08]).rotation.y = a
  }
  main.add('Small harness clamps', mergeGeometries(clamps), metal); clamps.forEach(g => g.dispose())
  main.add('Cassini attachment bolts', mergeGeometries(bolts), metal); bolts.forEach(g => g.dispose())
  // Triangular non-metallic Astromast: 44 braced bays, three longerons, mid-boom FGM and tip V/SHM.
  const mag = assembly('Cassini_MAG_11m_boom', [-.93, 1.64, 0], ca, [-1, 0, 0])
  mag.root.userData = { deployedLengthMetres: 11, sensorStationsMetres: [5.5, 11] }
  mag.add('MAG deployment canister', new T.CylinderGeometry(.19, .19, .34, 32), black, [0, .05, 0])
  const lattice = [], radius = .10, n = 44, step = 11 / n
  const point = (j, y) => [Math.sin(j * Math.PI * 2 / 3) * radius, y, Math.cos(j * Math.PI * 2 / 3) * radius]
  const beam = (a, b, r) => { const d = V(b).sub(V(a)); lattice.push(new T.CylinderGeometry(r, r, d.length(), 5).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, d.normalize())).translate(...V(a).add(V(b)).multiplyScalar(.5).toArray())) }
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    beam(point(j, i * step), point(j, (i + 1) * step), .006)
    beam(point(j, i * step), point((j + 1) % 3, i * step), .004)
    beam(point(j, i * step), point((j + 1) % 3, (i + 1) * step), .0035)
  }
  mag.add('MAG triangular Astromast lattice', mergeGeometries(lattice), graphite); lattice.forEach(g => g.dispose())
  for (const [station, label] of [[5.5, 'FGM_mid_boom_sensor'], [11, 'VSHM_tip_sensor']]) {
    mag.box('MAG ' + label + ' bracket', [.27, .055, .20], metal, [0, station - .04, 0])
    mag.box('MAG ' + label, [.19, .15, .16], black, [0, station + .035, 0])
  }
  tube(mag, 'MAG sensor harness', [.04, 0, -.055], [.04, 11, -.055], .004, gold, 6)
  // RPWS triad on an aft bracket 1.1 m below MAG. 28.6 mm diameter elements, exact ten-metre centre lines.
  const rpws = assembly('Cassini_RPWS_antenna_bracket', [-1.01, .54, 0], ca)
  rpws.root.rotation.y = Math.PI / 2
  rpws.box('RPWS boom deployment mounting', [.42, .28, .27], black, [0, 0, 0])
  tube(main, 'RPWS bracket support', [-.9, .54, 0], [-1.10, .54, 0], .055)
  // Viewer axes differ from SPICE: a representative deployed triad, not SPICE pointing data.
  const dirs = [[.8660254, .30, -.40], [-.8660254, .30, -.40], [0, -.8, -.6]]
  for (let i = 0; i < 3; i++) {
    const dir = V(dirs[i]).normalize(), start = dir.clone().multiplyScalar(.12), end = start.clone().addScaledVector(dir, 10)
    const element = tube(rpws, 'RPWS 10m electric antenna ' + (i + 1), start.toArray(), end.toArray(), .0143, metal, 8)
    element.userData = { lengthMetres: 10, diameterMetres: .0286, element: ['Eu', 'Ev', 'Ew'][i] }
    tube(rpws, 'RPWS antenna root insulator', [0, 0, 0], start.clone().addScaledVector(dir, .09).toArray(), .035, dishWhite)
  }
  // RPWS Langmuir probe and magnetic/search-coil heads are distinct from its long electric antennas.
  tube(main, 'RPWS Langmuir probe stalk', [.65, 1.35, -.65], [1.2, 1.4, -1.12], .012)
  main.add('RPWS Langmuir probe sphere', new T.SphereGeometry(.025, 16, 12), metal, [1.2, 1.4, -1.12])
  main.box('RPWS search coil sensor', [.16, .14, .22], black, [.78, 1.16, -.61])
}
for (const [id, root] of models) if (process.argv.length < 3 || process.argv.includes(id)) await exportCraft(id, root)
