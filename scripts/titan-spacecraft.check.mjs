// Validate film-stage geometry as well as the catalogue entries. Runs from spacecraft-catalogue.check.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { PLANETARY_MISSIONS } from '../src/planetary-missions.ts'
import { prepareSpacecraft } from '../src/spacecraft-materials.ts'

const scenes = new Map(), bounds = o => new T.Box3().setFromObject(o, true), size = o => bounds(o).getSize(new T.Vector3())
const close = (a, b, tolerance = .015) => assert(Math.abs(a - b) <= tolerance, `${a} should be within ${tolerance} of ${b}`)
const parts = (root, prefix) => { const found = [], name = T.PropertyBinding.sanitizeNodeName(prefix); root.traverse(o => { if (o.name.startsWith(name) && !o.name.includes('_end_fitting')) found.push(o) }); return found }
for (const id of ['huygens-descent', 'huygens-main-chute', 'huygens-heatshield', 'dragonfly']) {
  const b = readFileSync(`public/models/${id}.glb`)
  assert(b.length < 3_000_000, id + ': below 3 MB'); assert.equal(b.readUInt32LE(0), 0x46546c67); assert.equal(b.readUInt32LE(8), b.length)
  const doc = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)))
  assert(doc.buffers.every(b => !b.uri), id + ': standalone geometry')
  assert((doc.images ?? []).every(i => i.bufferView !== undefined), id + ': embedded images')
  const root = (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '')).scene
  root.updateMatrixWorld(true); scenes.set(id, root)
  const triangles = doc.meshes.flatMap(m => m.primitives).reduce((sum, p) => sum + doc.accessors[p.indices ?? p.attributes.POSITION].count / 3, 0)
  assert(triangles > 500 && triangles < 150000, id + ': detailed, bounded geometry')
  assert.equal(root.children[0].userData.units, 'metres')
  assert(root.children[0].position.length() === 0 && root.children[0].scale.equals(new T.Vector3(1, 1, 1)), id + ': preserve shared metre-space origin')
  root.traverse(o => { if (o.isMesh) {
    const g = o.geometry; assert(g.attributes.uv && g.attributes.normal, o.name + ': UVs and normals')
    for (const a of [g.attributes.position, g.attributes.normal]) assert(Array.from(a.array).every(Number.isFinite), o.name + ': finite geometry')
  } })
  console.log(`PASS: ${id}: ${b.length} bytes; ${triangles} triangles; bounds ${size(root).toArray().map(v => v.toFixed(3)).join(' x ')} m.`)
}
const desc = scenes.get('huygens-descent'), main = scenes.get('huygens-main-chute'), shield = scenes.get('huygens-heatshield'), df = scenes.get('dragonfly')
assert.equal(parts(desc, 'Foredome spin vane').length, 36)
assert.equal(parts(desc, 'HASI deployed boom outer').length, 2)
for (const instrument of ['DISR external optical head', 'GCMS exposed inlet tube', 'SSP bottom top-hat housing', 'Top instrument platform', 'Experiment platform']) assert(parts(desc, instrument).length, instrument)
close(size(parts(desc, 'Insulated foredome')[0]).x, 1.3)
assert(!parts(desc, '60 degree sphere-cone').length, 'The jettisoned shield must stay out of the descent model')
for (const [root, diameter] of [[desc, 3.03], [main, 8.3]]) {
  const canopy = new T.Box3(); for (const o of parts(root, 'Disc-gap-band')) canopy.union(bounds(o))
  close(canopy.getSize(new T.Vector3()).x, diameter)
  const disc = new T.Box3(), band = new T.Box3()
  for (const o of parts(root, 'Disc-gap-band disc gore')) disc.union(bounds(o))
  for (const o of parts(root, 'Disc-gap-band lower band gore')) band.union(bounds(o))
  assert(disc.min.y > band.max.y + .1, 'DGB annular gap remains open')
  assert.equal(parts(root, 'Three-leg parachute bridle').length, 3)
  assert.equal(parts(root, 'Parachute suspension line').length, 24)
}
for (let i = 0; i < 3; i++) assert(bounds(parts(desc, 'Three-leg parachute bridle')[i]).equals(bounds(parts(main, 'Three-leg parachute bridle')[i])), 'Main and stabiliser share bridle attachments')
close(size(shield).x, 2.7)
const shell = parts(shield, '60 degree sphere-cone')[0], p = shell.geometry.attributes.position
const sample = r => { let best; for (let i = 0; i < p.count; i++) { const rr = Math.hypot(p.getX(i), p.getZ(i)); if (Math.abs(rr - r) < .04 && (!best || p.getY(i) < best[1])) best = [rr, p.getY(i)] } return best }
const a = sample(.77), b = sample(1.2); close(Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI, 60, .1)
assert.equal(parts(df, 'Coaxial rotor ').length, 8)
assert.equal(parts(df, 'Thin tapered rotor blade').length, 16)
assert.equal(parts(df, 'Rotor arm primary spar').length, 4)
assert.equal(parts(df, 'MMRTG longitudinal heat rejection fin').length, 8)
assert.equal(parts(df, 'DrACO coring bit').length, 2)
assert.equal(parts(df, 'HGA mast').length, 1)
for (const rotor of parts(df, 'Coaxial rotor ')) {
  assert.equal(parts(rotor, 'Thin tapered rotor blade').length, 2)
  const blades = parts(rotor, 'Thin tapered rotor blade')
  // Both blades together define a 1.35 m rotor along the local blade-span axis; thickness remains millimetric.
  const local = new T.Box3(); for (const blade of blades) { blade.geometry.computeBoundingBox(); local.union(blade.geometry.boundingBox) }
  close(local.getSize(new T.Vector3()).x, 1.35, .001); assert(local.getSize(new T.Vector3()).y < .055)
  for (const blade of blades) { const p = blade.geometry.attributes.position, n = blade.geometry.attributes.normal; let top = 0; for (let i = 1; i < 12; i++) if (p.getY(i) > p.getY(top)) top = i; assert(n.getY(top) > .5, 'Blade top has outward smooth normals') }
}
close(size(parts(df, 'Dragonfly high-gain antenna dish')[0]).z, .536, .02)
assert(size(df).x > 4.2 && size(df).x < 4.5, 'Approximately 4.4 m rotor envelope')
assert.equal(PLANETARY_MISSIONS.find(m => m.id === 'dragonfly').status, 'planned')
assert(PLANETARY_MISSIONS.find(m => m.id === 'dragonfly').destinations.includes('titan'))
assert(PLANETARY_MISSIONS.some(m => m.id === 'huygens-descent'))
// Check the actual loader/material path: foam must stay matte, rather than acquiring metallic-foil detail.
prepareSpacecraft(desc, 'huygens-descent')
const foam = parts(desc, 'Insulated foredome')[0].material
assert.equal(foam.metalness, 0); assert(foam.normalMap && foam.roughnessMap); close(foam.normalScale.x, .22, .001)
prepareSpacecraft(df, 'dragonfly')
assert(parts(df, 'Insulated composite aerodynamic fuselage')[0].material.normalMap)
console.log('PASS: Titan stage origins, parachute gaps, dimensions, spin vanes, rotor blades, surfaces and planned mission registration.')
