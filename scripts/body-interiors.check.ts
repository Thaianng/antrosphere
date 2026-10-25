import assert from 'node:assert/strict'
import { BODY_INTERIORS } from '../src/body-interiors.ts'

assert.deepEqual(BODY_INTERIORS.sun.layers.map(layer => layer.id), ['core', 'radiative', 'convection', 'photosphere'])
assert(BODY_INTERIORS.sun.layers[0].description[1].includes('15 triệu'))
for (const id of ['uranus', 'neptune'] as const) {
  const body = BODY_INTERIORS[id]
  assert(body.layers.some(layer => layer.id === 'fluid'))
  assert(body.layers.some(layer => layer.id === 'atmosphere'))
  assert(body.caveat[1].includes('mô hình'))
  assert(body.layers.find(layer => layer.id === 'fluid')!.description[1].includes('nóng'))
}
for (const body of Object.values(BODY_INTERIORS)) {
  let previous = 0
  for (const layer of body.layers) {
    assert(layer.radius > previous && layer.radius <= 1)
    previous = layer.radius
  }
  assert.equal(previous, 1)
  assert(body.source.startsWith('https://science.nasa.gov/'))
}
console.log('PASS: Sun plasma layers, ice-giant hot fluids, illustrative boundaries and NASA source links.')
