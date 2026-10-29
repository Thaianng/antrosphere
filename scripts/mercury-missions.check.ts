import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MERCURY_MISSIONS } from '../src/mercury-missions.ts'

assert.deepEqual(MERCURY_MISSIONS.map(m => m.id), ['mariner10', 'messenger', 'bepicolombo'])
for (const mission of MERCURY_MISSIONS) {
  assert(mission.summary.every(text => text.length > 30))
  assert(mission.details.length >= 3)
  assert(/^https:\/\/(science\.nasa\.gov|www\.esa\.int)\//.test(mission.source))
  const file = readFileSync(new URL('../public/' + mission.model, import.meta.url))
  assert.equal(file.readUInt32LE(0), 0x46546c67, `${mission.id}: valid glTF container`)
  assert.equal(file.readUInt32LE(4), 2)
  assert.equal(file.readUInt32LE(8), file.length)
  const doc = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString())
  let triangles = 0
  for (const mesh of doc.meshes) for (const primitive of mesh.primitives) {
    triangles += doc.accessors[primitive.indices ?? primitive.attributes.POSITION].count / 3
  }
  assert(triangles > 1000 && triangles < 150000, `${mission.id}: recognizable, bounded spacecraft geometry`)
  assert(doc.meshes.length > 2, `${mission.id}: separate instruments and spacecraft parts`)
  for (const buffer of doc.buffers) assert(!buffer.uri, `${mission.id}: geometry must work offline`)
  for (const image of doc.images ?? []) assert(image.bufferView !== undefined, `${mission.id}: no missing external textures`)
  if (mission.id === 'bepicolombo') {
    assert.equal(doc.images.length, 4, 'The ESA spacecraft must retain its four real surface atlases')
    assert(doc.materials.every((m: { pbrMetallicRoughness: { baseColorTexture?: unknown } }) => m.pbrMetallicRoughness.baseColorTexture), 'Do not render an untextured white BepiColombo')
  }
}
console.log('PASS: all three Mercury missions have attributed, self-contained 3D models with bounded geometry.')
