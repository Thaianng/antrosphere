// Rebuild: node scripts/spacecraft-illustrations.mjs
// Illustrative deployed configurations, from the ESA and JAXA diagrams linked in SPACECRAFT-SOURCES.md.
// These are not engineering meshes and must retain the illustration label in the gallery.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { writeFile } from 'node:fs/promises'
globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.() }) }
  readAsDataURL(blob) { blob.arrayBuffer().then(result => { this.result = `data:${blob.type};base64,${Buffer.from(result).toString('base64')}`; this.onloadend?.() }) }
}
const metal = new T.MeshStandardMaterial({ name: 'Brushed aluminium', color: 0xc2c8cf, metalness: .8, roughness: .35 })
const foil = new T.MeshStandardMaterial({ name: 'Multilayer gold insulation', color: 0xb28b35, metalness: .78, roughness: .44 })
const white = new T.MeshStandardMaterial({ name: 'White thermal blanket', color: 0xdfded1, roughness: .74 })
const dark = new T.MeshStandardMaterial({ name: 'Instrument baffles', color: 0x171c23, roughness: .6 })
const blue = new T.MeshStandardMaterial({ name: 'Photovoltaic cells', color: 0x172f56, metalness: .55, roughness: .27 })
function craft(name) {
  const root = new T.Group(); root.name = `${name} · illustrative reconstruction`
  const add = (name, geometry, material, at = [0, 0, 0]) => { const mesh = new T.Mesh(geometry, material); mesh.name = name; mesh.position.set(...at); root.add(mesh); return mesh }
  const box = (name, size, material, at) => add(name, new T.BoxGeometry(...size), material, at)
  const rod = (name, from, to, radius = .025) => {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), d = b.clone().sub(a)
    const mesh = add(name, new T.CylinderGeometry(radius, radius, d.length(), 10), metal, a.clone().add(b).multiplyScalar(.5).toArray())
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return mesh
  }
  const blanket = (size, at) => {
    const geometry = new T.BoxGeometry(...size, 18, 18, 18), p = geometry.attributes.position
    // A continuous deterministic field on all faces: no random seams or cracks.
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), wave = 1 + .008 * Math.sin(x * 43 + y * 19) * Math.sin(z * 37 - y * 29)
      p.setXYZ(i, x * wave, y * wave, z * wave)
    }
    geometry.computeVertexNormals(); return add('Crinkled thermal blanket', geometry, foil, at)
  }
  const wing = (side, span, length, center, mirrorStrips = false) => {
    rod('Solar array hinge', [side * .58, 0, 0], [side * (center - span / 2), 0, 0], .04)
    box('Solar array frame', [span, .055, length], metal, [side * center, 0, 0])
    const cells = [], reflectors = []
    const nx = Math.floor(span / .12), nz = Math.floor(length / .12)
    for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) {
      const g = new T.BoxGeometry(span / nx * .91, .01, length / nz * .89).translate(side * center + (x + .5) * span / nx - span / 2, .033, (z + .5) * length / nz - length / 2)
      ;(mirrorStrips && z % 2 ? reflectors : cells).push(g)
    }
    for (const [parts, mat, name] of [[cells, blue, 'Individual photovoltaic cells'], [reflectors, metal, 'Reflective aluminium strips']]) if (parts.length) {
      add(name, mergeGeometries(parts), mat); parts.forEach(g => g.dispose())
    }
    for (let x = -1; x <= 1; x++) box('Array crossbar', [.025, .065, length], metal, [side * center + x * span / 3, -.015, 0])
  }
  const dish = (radius, at) => {
    const profile = Array.from({ length: 20 }, (_, i) => { const r = radius * i / 19; return new T.Vector2(r, r * r / (radius * 2)) })
    const mesh = add('Parabolic high-gain antenna', new T.LatheGeometry(profile, 64), white, at)
    mesh.material = white.clone(); mesh.material.side = T.DoubleSide
    for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3; rod('Antenna feed strut', [at[0] + Math.cos(a) * radius * .9, at[1] + radius * .4, at[2] + Math.sin(a) * radius * .9], [at[0], at[1] + radius * .88, at[2]], .012) }
    add('Antenna feed', new T.CylinderGeometry(.045, .07, .13, 16), metal, [at[0], at[1] + radius * .88, at[2]])
  }
  const thrusters = (w, h, d) => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const nozzle = add('Attitude control thruster', new T.CylinderGeometry(.032, .068, .13, 12, 1, true), dark, [x * w, -h, z * d]); nozzle.rotation.z = x * .4
      box('Thruster mounting', [.13, .06, .13], metal, [x * w, -h + .08, z * d])
    }
  }
  return { root, add, box, rod, blanket, wing, dish, thrusters }
}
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
const solo = craft('Solar Orbiter')
solo.blanket([2.2, 2.5, 1.7], [0, 0, 0])
solo.box('Black multilayer heat shield', [2.48, 2.8, .18], dark, [0, 0, 1.06])
for (let i = 0; i < 5; i++) {
  const x = (i % 3 - 1) * .55, y = i < 3 ? .6 : -.45
  const aperture = solo.add('Remote sensing feed-through', new T.CylinderGeometry(.13, .13, .12, 24), metal, [x, y, 1.18]); aperture.rotation.x = Math.PI / 2
  const cover = solo.add('Heat shield aperture door', new T.CylinderGeometry(.16, .16, .02, 24), dark, [x + .19, y, 1.2]); cover.rotation.x = Math.PI / 2
}
for (const side of [-1, 1]) solo.wing(side, 2.8, 1.45, 3.2, true)
solo.rod('Instrument boom', [0, -.7, -.8], [0, -.7, -5.2], .035)
for (const z of [-2.5, -5.2]) solo.box('Boom sensor', [.18, .2, .24], dark, [0, -.7, z])
solo.dish(.6, [.5, 1.65, -.4])
for (const [x, y, z] of [[-5.5, -2.8, -3.5], [5.5, -2.8, -3.5], [0, 6.1, -3.5]]) solo.rod('Radio and plasma wave antenna', [0, .2, -.85], [x, y, z], .009)
solo.thrusters(1.08, 1.2, .8)
const iris = craft('IRIS')
iris.blanket([.68, .65, .62], [0, -.6, 0])
iris.add('UV telescope tube', new T.CylinderGeometry(.15, .15, 1.45, 48), white, [0, .34, 0])
iris.add('20 cm telescope aperture', new T.CylinderGeometry(.1, .1, .06, 48), dark, [0, 1.08, 0])
iris.add('Aperture door', new T.CylinderGeometry(.16, .16, .025, 48), metal, [.24, 1.08, 0]).rotation.z = .3
iris.box('Imaging spectrograph', [.55, .75, .35], white, [.35, .18, 0])
for (const side of [-1, 1]) iris.wing(side, 1.25, .65, 1.22)
iris.rod('Low gain antenna', [0, -.85, 0], [0, -1.2, 0], .012)
for (const [id, { root }] of [['venusexpress', vex], ['akatsuki', aka], ['solarorbiter', solo], ['iris', iris]]) {
  const binary = await new GLTFExporter().parseAsync(root, { binary: true })
  await writeFile(new URL(`../public/models/${id}.glb`, import.meta.url), Buffer.from(binary)); console.log(id, binary.byteLength)
}
