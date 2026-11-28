// Huygens (TT-09 Titan illustrations), shared by the Antrosphere GLB export (planetary-spacecraft-illustrations.mjs) and
// the teardown page (teardown/cassini-shared). Metres, +y up; origin is the descent-module centre. No Node APIs here.
import * as T from 'three'
import { metal, white, dark } from '../spacecraft-parts.mjs'
const lath = (pts, seg = 64) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg)
// TT-09 Titan illustrations. Metres, +y up; shared Huygens origin is the descent-module centre.
// References, stage conventions and deliberate design approximations: PLANETARY-SPACECRAFT-SOURCES.md.
export const titanFoam = new T.MeshStandardMaterial({ name: 'Light closed-cell insulation foam', color: 0xd9d4b9, roughness: .93 })
export const titanShell = new T.MeshStandardMaterial({ name: 'Light grey composite shell', color: 0xe1e3df, roughness: .68 })
export const carbon = new T.MeshStandardMaterial({ name: 'Carbon composite black coating', color: 0x252a2c, roughness: .65 })
export const canopyFabric = new T.MeshStandardMaterial({ name: 'Parachute woven fabric', color: 0xe9e5d8, roughness: .92, side: T.DoubleSide })
export const canopyTape = new T.MeshStandardMaterial({ name: 'Parachute reinforcing fabric tape', color: 0xb9ae94, roughness: .87, side: T.DoubleSide })
export const opticalGlass = new T.MeshStandardMaterial({ name: 'Titan instrument optical glass', color: 0x102331, metalness: .7, roughness: .1 })
export const titanRing = (c, name, radius, tube, y, material = metal) => c.add(name, new T.TorusGeometry(radius, tube, 8, 64).rotateX(Math.PI / 2), material, [0, y, 0])
// Smooth custom skins: indexed vertices shared along each curved surface, with useful metre-scaled UVs.
export function radialPatch(r0, r1, angle0, angle1, height, steps = 10, sectors = 4) {
  const pos = [], uv = [], ids = []
  for (let j = 0; j <= steps; j++) for (let i = 0; i <= sectors; i++) {
    const t = j / steps, r = T.MathUtils.lerp(r0, r1, t), a = T.MathUtils.lerp(angle0, angle1, i / sectors)
    pos.push(r * Math.cos(a), height(r, t, a), r * Math.sin(a)); uv.push(a * r * 2, r * 2)
  }
  for (let j = 0; j < steps; j++) for (let i = 0; i < sectors; i++) { const n = j * (sectors + 1) + i; ids.push(n, n + sectors + 1, n + 1, n + 1, n + sectors + 1, n + sectors + 2) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ids); g.computeVertexNormals(); return g
}
export function huygensParachute(c, diameter, skirtY, name) {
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
export function buildHuygensDescent(hdesc) {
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
return hdesc
}
export function buildHuygensMainChute(hmain) {
hmain.root.userData = { units: 'metres', origin: 'Same descent-module centre as huygens-descent', use: 'Hide stabiliser group in huygens-descent; overlay this model with identity transform' }
huygensParachute(hmain, 8.3, 25.6, 'Huygens 8.3 m main parachute')
return hmain
}
export function buildHuygensHeatshield(hshield) {
const HS = 1.35, nose = .36, join = nose * .5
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
return hshield
}
