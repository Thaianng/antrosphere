// Rebuild: node scripts/spacecraft-illustrations.mjs
import * as T from 'three'
import { craft, metal, foil, white, dark, blue, exportCraft, solarPanel } from './spacecraft-geometry.mjs'
const vex = craft('Venus Express')
vex.blanket([1.65, 1.45, 1.7], [0, 0, 0]); vex.box('Upper instrument deck', [1.69, .05, 1.74], metal, [0, .75, 0])
for (const side of [-1, 1]) vex.wing(side, 1.8, 1.35, 2.25, true)
vex.dish(.72, [0, .83, 0])
vex.box('VIRTIS instrument radiator', [.75, .5, .04], white, [0, .15, .87])
vex.box('VMC camera housing', [.3, .3, .18], metal, [.53, .27, .96])
const lens = vex.add('VMC optical baffle', new T.CylinderGeometry(.065, .065, .2, 20), dark, [.53, .27, 1.1]); lens.rotation.x = Math.PI / 2
vex.rod('Magnetometer boom', [-.65, .4, -.65], [-1.3, 1.3, -1.4]); vex.box('MAG sensor', [.12, .12, .15], dark, [-1.3, 1.3, -1.4])
vex.thrusters(.79, .74, .79)
const aka = craft('Akatsuki')
aka.blanket([1.04, 1.45, 1.4], [0, 0, 0])
for (const side of [-1, 1]) aka.wing(side, 1.25, .83, 1.65)
// Akatsuki uses a flat antenna to avoid concentrating sunlight, not a parabola.
aka.add('Flat high-gain antenna', new T.CylinderGeometry(.46, .46, .045, 64), white, [0, .78, 0])
aka.add('Antenna rear mount', new T.CylinderGeometry(.22, .22, .09, 32), metal, [0, .72, 0])
for (let i = 0; i < 5; i++) {
  const x = (i % 3 - 1) * .27, y = i < 3 ? .18 : -.2
  aka.box('Camera thermal housing', [.2, .22, .18], white, [x, y, .78])
  const baffle = aka.add(['IR1', 'IR2', 'LIR', 'UVI', 'LAC'][i] + ' camera baffle', new T.CylinderGeometry(.063, .073, .16, 24), dark, [x, y, .91]); baffle.rotation.x = Math.PI / 2
}
aka.add('Main engine bell', new T.CylinderGeometry(.075, .18, .3, 32, 1, true), dark, [0, -.88, 0])
for (const side of [-1, 1]) { aka.rod('Medium-gain antenna support', [side * .5, -.4, 0], [side * .84, -.35, 0], .02); aka.add('Medium-gain flat antenna', new T.CylinderGeometry(.1, .1, .03, 24), white, [side * .84, -.35, 0]) }
aka.thrusters(.51, .71, .66)
// Solar Orbiter, after the ESA factsheet: layered sunshield on standoffs with instrument doors,
// two three-panel wings, steerable high-gain dish, shaded instrument boom and three RPW antennas.
const solo = craft('Solar Orbiter')
solo.blanket([2.2, 2.5, 1.7], [0, 0, 0])
solo.box('Spacecraft-facing shield backplate', [2.5, 2.85, .06], white, [0, 0, 1.05])
const solarBlack = dark.clone(); solarBlack.name = 'Calcium-phosphate black coating'
solo.box('Black titanium sunshield front layer', [2.62, 3.05, .07], solarBlack, [0, 0, 1.42])
for (const x of [-1.15, 0, 1.15]) for (const y of [-1.35, 0, 1.35]) solo.rod('Sunshield standoff', [x, y, 1.08], [x, y, 1.39], .028)
for (const x of [-.9, .9]) for (const y of [-1.1, 1.1]) solo.rod('Sunshield support strut', [x, y, .84], [x * 1.15, y * 1.15, 1.03], .04)
for (const side of [-1, 1]) solo.box('Sunshield edge cover', [.05, 3.05, .4], foil, [side * 1.31, 0, 1.23])
for (const [i, [x, y]] of [[-.65, .75], [0, .9], [.65, .75], [-.45, -.4], [.45, -.4], [0, -.95]].entries()) {
  const tunnel = solo.add('Instrument feed-through tunnel', new T.CylinderGeometry(.12, .12, .62, 32, 1, true), metal, [x, y, 1.15]); tunnel.rotation.x = Math.PI / 2
  tunnel.material = metal.clone(); tunnel.material.side = T.DoubleSide
  const opening = solo.add('Feed-through opening', new T.CylinderGeometry(.11, .11, .01, 32), dark, [x, y, 1.465]); opening.rotation.x = Math.PI / 2
  // Door hinged on the opening's outboard edge, swung 50° open.
  const door = solo.add(['EUI', 'Metis', 'PHI', 'SPICE', 'SoloHI', 'STIX'][i] + ' heat shield door', new T.CylinderGeometry(.13, .13, .025, 32), metal, [x + .12 + .13 * Math.cos(.87), y, 1.47 + .13 * Math.sin(.87)])
  door.rotation.x = Math.PI / 2; door.rotateOnWorldAxis(new T.Vector3(0, 1, 0), -.87)
}
for (const side of [-1, 1]) {
  solo.rod('Solar array yoke', [side * 1.1, 0, -.1], [side * 1.84, 0, -.1], .045)
  for (let i = 0; i < 3; i++) solarPanel(solo, 1.45, 1.35, [side * (2.55 + i * 1.52), 0, -.1], true)
  solo.box('Array panel hinge line', [4.6, .05, .05], metal, [side * 4.07, .7, -.1])
  solo.box('Array panel hinge line', [4.6, .05, .05], metal, [side * 4.07, -.7, -.1])
}
solo.rod('High-gain antenna mast', [.6, 1.25, -.4], [.6, 1.9, -.6], .04); solo.dish(.55, [.6, 1.9, -.6])
solo.rod('Medium-gain antenna mast', [-.7, 1.25, -.5], [-.7, 1.6, -.5], .025); solo.add('Medium-gain antenna', new T.CylinderGeometry(.12, .16, .2, 24), white, [-.7, 1.7, -.5])
solo.rod('Instrument boom', [0, -.7, -.85], [0, -.7, -5.2], .04)
for (const z of [-1.8, -3.5, -5.2]) solo.box(z === -5.2 ? 'Magnetometer outboard sensor' : 'Boom hinge and sensor', [.2, .2, .22], z === -1.8 ? metal : dark, [0, -.7, z])
for (const [x, y, z] of [[-5.5, -2.8, -3.5], [5.5, -2.8, -3.5], [0, 6.1, -3.5]]) solo.rod('Radio and plasma wave antenna', [0, .2, -.85], [x, y, z], .012)
solo.box('Solar wind analyser sensor', [.3, .25, .25], white, [-.95, -1.05, .5]); solo.box('Energetic particle detector', [.25, .25, .25], metal, [.95, -1.05, .4])
solo.thrusters(1.08, 1.2, .8)
const iris = craft('IRIS')
iris.blanket([.68, .65, .62], [0, -.6, 0])
iris.add('UV telescope tube', new T.CylinderGeometry(.15, .15, 1.45, 48), white, [0, .34, 0])
iris.add('20 cm telescope aperture', new T.CylinderGeometry(.1, .1, .06, 48), dark, [0, 1.08, 0])
iris.add('Aperture door', new T.CylinderGeometry(.16, .16, .025, 48), metal, [.24, 1.08, 0]).rotation.z = .3
iris.box('Imaging spectrograph', [.55, .75, .35], white, [.35, .18, 0])
for (const side of [-1, 1]) iris.wing(side, 1.25, .65, 1.22)
iris.rod('Solar array yoke', [-.62, 0, 0], [.1, 0, 0], .04)
iris.rod('Low gain antenna', [0, -.85, 0], [0, -1.2, 0], .012)
for (const [id, { root }] of [['venusexpress', vex], ['akatsuki', aka], ['solarorbiter', solo], ['iris', iris]]) await exportCraft(id, root)
