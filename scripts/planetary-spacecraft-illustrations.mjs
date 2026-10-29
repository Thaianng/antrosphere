// Rebuild the attributed illustrations: node scripts/planetary-spacecraft-illustrations.mjs
// Hardware silhouettes follow the agency references in PLANETARY-SPACECRAFT-SOURCES.md.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { craft, metal, foil, white, dark, blue, exportCraft } from './spacecraft-geometry.mjs'
const models = []
const create = id => { const c = craft(id); models.push([id, c.root]); return c }
function panel(c, name, sx, sz, at, upright = false) {
  const group = new T.Group(); group.name = name; group.position.set(...at)
  const frame = new T.Mesh(new T.BoxGeometry(sx, .045, sz), dark); group.add(frame)
  const nx = Math.max(2, Math.round(sx / .13)), nz = Math.max(2, Math.round(sz / .13)), cells = []
  for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) cells.push(new T.PlaneGeometry(sx / nx * .94, sz / nz * .94).rotateX(-Math.PI / 2).translate((x + .5) * sx / nx - sx / 2, .025, (z + .5) * sz / nz - sz / 2))
  group.add(new T.Mesh(mergeGeometries(cells), blue)); cells.forEach(g => g.dispose())
  if (upright) group.rotation.x = Math.PI / 2
  c.root.add(group); return group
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
    for (const [x, z] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) panel(c, 'Cross array segment', spacing * .97, spacing * .97, [side * center + x * spacing, 0, z * spacing])
  }
}
function optics(c, x, y, z, count = 2) {
  for (let i = 0; i < count; i++) {
    c.box('Camera housing', [.19, .22, .19], white, [x + i * .24, y, z])
    const tube = c.add('Optical baffle', new T.CylinderGeometry(.065, .075, .16, 24), dark, [x + i * .24, y, z + .14]); tube.rotation.x = Math.PI / 2
  }
}
function legs(c, count, reach, deckY = -.3, groundY = -1.6) {
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count + Math.PI / 4, x = Math.cos(a), z = Math.sin(a)
    c.rod('Landing leg main strut', [x * .55, deckY, z * .55], [x * reach, groundY, z * reach], .055)
    c.rod('Landing leg brace', [x * .8, deckY - .4, z * .8], [x * reach * .8, groundY + .25, z * reach * .8], .025)
    c.add('Landing footpad', new T.CylinderGeometry(.25, .27, .055, 32), metal, [x * reach, groundY, z * reach])
  }
}
function rover(c, { w, length, wheel, mast, solar }) {
  c.blanket([w, .36, length], [0, .2, 0])
  for (const side of [-1, 1]) for (const z of [-length * .44, 0, length * .44]) {
    const x = side * (w * .6 + wheel * .25)
    c.rod('Rocker bogie suspension', [side * w * .4, .1, 0], [x, -.15, z], .03)
    const tire = c.add('Rover wheel', new T.CylinderGeometry(wheel, wheel, wheel * .7, 32), dark, [x, -.17, z]); tire.rotation.z = Math.PI / 2
    const hub = c.add('Wheel hub', new T.CylinderGeometry(wheel * .4, wheel * .4, wheel * .75, 24), metal, [x, -.17, z]); hub.rotation.z = Math.PI / 2
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, cleat = c.box('Wheel tread', [wheel * .76, .028, .04], metal, [x, -.17 + Math.cos(a) * wheel, z + Math.sin(a) * wheel]); cleat.rotation.x = -a
    }
  }
  if (mast) { c.rod('Camera mast', [0, .4, length * .3], [0, mast, length * .3], .035); optics(c, -.12, mast, length * .3, 2) }
  if (solar === 'wings') for (const side of [-1, 1]) panel(c, 'Deployed solar wing', w * .85, length * .85, [side * w * .9, .42, 0])
  if (solar === 'vertical') panel(c, 'Rover solar panel', w * .95, length * .9, [0, .9, -length * .35], true)
}
const juice = create('juice')
juice.blanket([2.5, 2.8, 2], [0, 0, 0]); crossArrays(juice, 2.95, 9.2); juice.dish(1.2, [0, 1.8, .15]); optics(juice, -.3, .5, 1.12)
juice.rod('Magnetometer boom', [0, -.5, -1], [0, -.5, -9], .04)
for (const z of [-5, -9]) juice.box('J-MAG sensor', [.18, .2, .2], dark, [0, -.5, z])
for (const side of [-1, 1]) juice.rod('RIME radar antenna', [side * 1.25, -.5, 0], [side * 8.25, -.5, 0], .014)
juice.thrusters(1.2, 1.35, .9)
const clipper = create('europaclipper')
clipper.blanket([2.8, 3, 2], [0, 0, 0]); clipper.dish(1.45, [0, 1.9, 0]); optics(clipper, -.35, .4, 1.15)
for (const side of [-1, 1]) {
  clipper.rod('Solar wing support', [side * 1.3, 0, 0], [side * 3, 0, 0], .05)
  for (let i = 0; i < 5; i++) panel(clipper, 'Five-panel solar wing', 2.25, 3.5, [side * (3.1 + i * 2.28), 0, 0])
  clipper.rod('Radar dipole', [side, -1, 0], [side * 9, -1, -1.8], .014)
}
clipper.rod('Magnetometer boom', [0, -.7, -1], [0, -.7, -7], .03)
const lucy = create('lucy')
lucy.blanket([1.9, 2.2, 1.5], [0, 0, 0]); lucy.dish(.7, [0, 1.3, 0]); optics(lucy, -.3, .3, .85, 3)
for (const side of [-1, 1]) { lucy.rod('Circular array deployment arm', [side * .9, 0, 0], [side * 4.6, 0, 0], .04); roundArray(lucy, 3.65, [side * 4.6, 0, 0]) }
const psyche = create('psyche')
psyche.blanket([2.4, 2.3, 1.8], [0, 0, 0]); crossArrays(psyche, 2.7, 8.5); psyche.dish(.95, [0, 1.45, 0]); optics(psyche, -.2, .5, 1.02)
for (const side of [-1, 1]) for (const z of [-.55, .55]) psyche.add('Hall-effect thruster bell', new T.CylinderGeometry(.12, .22, .24, 32, 1, true), metal, [side * .85, -1.3, z])
const mex = create('marsexpress')
mex.blanket([1.7, 1.8, 1.6], [0, 0, 0]); for (const side of [-1, 1]) mex.wing(side, 3.5, 1.5, 2.8); mex.dish(.8, [0, 1.1, 0]); optics(mex, -.2, 0, .9)
for (const side of [-1, 1]) mex.rod('MARSIS radar boom', [side * .8, -.8, 0], [side * 20.8, -.8, 0], .012)
mex.rod('MARSIS monopole', [0, -.8, -.8], [0, -.8, -7.8], .012)
function asteroidSampler(id, flat) {
  const c = create(id); c.blanket([1, 1.1, 1.1], [0, 0, 0]); for (const side of [-1, 1]) c.wing(side, 1.7, 1.1, 1.8)
  if (flat) for (const x of [-.32, .32]) c.add('Flat high-gain antenna', new T.CylinderGeometry(.29, .29, .035, 48), white, [x, .64, 0])
  else c.dish(.55, [0, .7, 0])
  c.add('Sample collection horn', new T.CylinderGeometry(.07, .2, 1.1, 32, 1, true), dark, [0, -1.1, 0]); optics(c, -.2, -.2, .65)
  for (const x of [-.23, .23]) for (const y of [-.23, .23]) { const t = c.add('Ion engine', new T.CylinderGeometry(.1, .11, .1, 24), metal, [x, y, -.62]); t.rotation.x = Math.PI / 2 }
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
const philae = create('philae')
philae.add('Lander instrument housing', new T.CylinderGeometry(.46, .52, .65, 6), white, [0, .1, 0]); legs(philae, 3, 1, -.2, -.8)
panel(philae, 'Solar-cell roof', .65, .65, [0, .45, 0]); optics(philae, -.2, .1, .5)
philae.add('SD2 sample drill', new T.CylinderGeometry(.03, .05, .5, 16), metal, [.28, -.42, 0])
const surveyor = create('surveyor3')
legs(surveyor, 3, 1.65, -.05, -1.4)
for (let i = 0; i < 3; i++) {
  const a = i * Math.PI * 2 / 3, b = (i + 1) * Math.PI * 2 / 3
  surveyor.rod('Triangular aluminium frame', [Math.cos(a) * .75, 0, Math.sin(a) * .75], [Math.cos(b) * .75, 0, Math.sin(b) * .75], .04)
  surveyor.rod('Pyramid support', [Math.cos(a) * .75, 0, Math.sin(a) * .75], [0, 1.2, 0], .03)
}
surveyor.box('Electronics compartment', [.65, .45, .5], white, [0, .05, 0]); surveyor.rod('Antenna and array mast', [0, 0, 0], [0, 2, 0], .04)
panel(surveyor, 'Solar panel', .9, .65, [0, 1.25, 0]); surveyor.dish(.35, [0, 2, 0]); optics(surveyor, .42, .7, .28, 1)
surveyor.rod('Soil mechanics arm', [.4, -.1, .35], [1.5, -.95, 1]); surveyor.box('Soil scoop', [.2, .12, .3], metal, [1.5, -.95, 1])
const vikram = create('chandrayaan3')
vikram.blanket([1.7, 1.05, 1.7], [0, .05, 0]); legs(vikram, 4, 1.75, -.25, -1.4)
for (const side of [-1, 1]) panel(vikram, 'Side-mounted photovoltaic panel', 1.45, .8, [0, .1, side * .88], true)
optics(vikram, -.25, -.1, .99)
for (const x of [-.55, .55]) for (const z of [-.55, .55]) vikram.add('Throttleable descent engine', new T.CylinderGeometry(.07, .17, .3, 24, 1, true), dark, [x, -.65, z])
vikram.rod('Langmuir probe deployment', [.7, .3, 0], [1.2, .3, 0], .015)
const change = create('change4')
change.blanket([1.5, 1.15, 1.4], [0, .05, 0]); legs(change, 4, 1.6, -.25, -1.45)
for (const side of [-1, 1]) change.wing(side, 1.4, 1, 1.65)
change.dish(.36, [.25, .85, 0]); optics(change, -.25, .3, .84); change.rod('Lander antenna', [-.5, .6, 0], [-.5, 1.7, 0], .014)
const pragyan = create('pragyan'); rover(pragyan, { w: .7, length: .9, wheel: .1, mast: 0, solar: 'vertical' }); optics(pragyan, -.12, .4, .5)
const yutu = create('yutu2'); rover(yutu, { w: .75, length: 1.1, wheel: .14, mast: 1.1, solar: 'wings' }); yutu.dish(.15, [.2, .62, -.3])
const zhurong = create('zhurong'); rover(zhurong, { w: 1.3, length: 2, wheel: .22, mast: 1.8, solar: 'wings' }); zhurong.dish(.28, [.3, .85, -.5])
for (const side of [-1, 1]) panel(zhurong, 'Front folding solar segment', 1, .75, [side * 1.2, .4, 1.15])
const tianwen = create('tianwen1')
tianwen.add('Orbiter hexagonal bus', new T.CylinderGeometry(1.1, 1.1, 1.5, 6), foil); for (const side of [-1, 1]) tianwen.wing(side, 3.2, 1.3, 2.9); tianwen.dish(.95, [0, 1.1, 0]); optics(tianwen, -.3, .2, 1.1)
const hope = create('hope')
hope.blanket([1.7, 1.7, 1.5], [0, 0, 0]); for (const side of [-1, 1]) hope.wing(side, 2.3, 1.8, 2.3); hope.dish(.8, [0, 1.1, 0]); optics(hope, -.2, -.1, .87)
const mom = create('mangalyaan')
mom.blanket([1.5, 1.4, 1.5], [0, 0, 0]); mom.wing(1, 3.2, 1.5, 2.5); mom.dish(.85, [0, .95, 0]); optics(mom, -.2, 0, .85)
const phoenix = create('phoenix')
phoenix.add('Lander deck', new T.CylinderGeometry(.9, .9, .22, 6), metal); phoenix.blanket([1.2, .45, .7], [0, .3, 0]); legs(phoenix, 3, 1.3, -.1, -1.1)
for (const side of [-1, 1]) { phoenix.rod('Array deployment arm', [side * .7, 0, 0], [side * 1.6, 0, 0], .03); roundArray(phoenix, .85, [side * 1.7, .07, 0]) }
phoenix.rod('Robotic sample arm', [.5, .3, .2], [1.5, .6, 1]); phoenix.rod('Arm forearm', [1.5, .6, 1], [1.8, -.5, 1.5]); phoenix.box('Sample scoop', [.25, .12, .25], metal, [1.8, -.5, 1.5]); optics(phoenix, -.3, .95, .25)
phoenix.rod('Meteorology mast', [-.5, .3, -.4], [-.5, 1.5, -.4], .025)
const venera = create('venera13')
venera.add('Circular landing crush ring', new T.TorusGeometry(.92, .1, 16, 96), metal, [0, -.65, 0]).rotation.x = Math.PI / 2
venera.add('Pressure vessel', new T.SphereGeometry(.55, 48, 32), foil, [0, -.1, 0]); venera.add('Thermal insulation drum', new T.CylinderGeometry(.5, .5, .65, 48), white, [0, .25, 0])
venera.add('Aerodynamic braking disc', new T.CylinderGeometry(1.1, 1.1, .04, 96), metal, [0, .67, 0]); venera.rod('Antenna mast', [0, .67, 0], [0, 1.7, 0], .035)
venera.add('Helical antenna cover', new T.CylinderGeometry(.12, .12, .45, 24), white, [0, 1.7, 0]); optics(venera, -.15, -.25, .58, 1)
for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; venera.rod('Ring support', [Math.cos(a) * .4, -.2, Math.sin(a) * .4], [Math.cos(a) * .9, -.65, Math.sin(a) * .9], .035) }
const hera = create('hera')
hera.blanket([1.5, 1.5, 1.3], [0, 0, 0]); for (const side of [-1, 1]) hera.wing(side, 2.5, 1.2, 2.2); hera.dish(.55, [0, .95, 0]); optics(hera, -.3, .2, .8, 2)
const giotto = create('giotto')
giotto.add('Spinning cylindrical bus', new T.CylinderGeometry(.85, .85, 1.2, 64), dark); giotto.add('Dust impact shield', new T.CylinderGeometry(.9, .9, .06, 64), metal, [0, -.64, 0]); giotto.add('Upper thermal blanket', new T.CylinderGeometry(.85, .85, .12, 64), foil, [0, .65, 0]); giotto.dish(.7, [0, .85, 0]); optics(giotto, .5, 0, .6, 1)
for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, p = panel(giotto, 'Body solar-cell strip', .27, .9, [Math.sin(a) * .86, 0, Math.cos(a) * .86], true); p.rotation.y = a }
const luna = create('luna9')
luna.add('Landing capsule', new T.SphereGeometry(.3, 48, 32), white, [0, .25, 0]); luna.add('Instrument housing', new T.CylinderGeometry(.23, .25, .2, 32), metal, [0, .38, 0])
for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, petal = luna.add('Deployed stabilising petal', new T.SphereGeometry(.36, 24, 16, 0, Math.PI, 0, Math.PI / 2), metal, [Math.cos(a) * .32, .02, Math.sin(a) * .32]); petal.scale.set(1, .18, 1); petal.rotation.y = a; luna.rod('Radio antenna', [0, .4, 0], [Math.cos(a) * .6, 1, Math.sin(a) * .6], .006) }
for (const [id, root] of models) await exportCraft(id, root)
