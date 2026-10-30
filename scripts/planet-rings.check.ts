import assert from 'node:assert/strict'
import { PLANET_RINGS, ringTextureData } from '../src/planet-rings.ts'
for (const [id, system] of Object.entries(PLANET_RINGS)) {
  const expected = system.bands.reduce((sum, b) => sum + b.width * -Math.expm1(-b.tau), 0)
  for (const width of [256, 4096]) {
    const data = ringTextureData(id, width)
    let integral = 0
    for (let i = 3; i < data.length; i += 4) { assert(data[i] >= 0 && data[i] <= 1); integral += data[i] }
    integral *= (system.bounds[1] - system.bounds[0]) / width
    assert(Math.abs(integral - expected) < expected * 1e-6, `${id}: thin-ring opacity must survive texture sampling without widened rings`)
  }
}
assert(PLANET_RINGS.uranus.bands.some(b => b.radius === 51149), 'Epsilon must be at its measured radius')
assert(PLANET_RINGS.neptune.bands.some(b => b.radius === 62933), 'Adams must be at its measured radius')
assert(Math.max(...ringTextureData('jupiter').filter((_, i) => i % 4 === 3)) < .00001, 'Jupiter must retain its very faint dust rings')
assert.throws(() => ringTextureData('uranus', 0), RangeError)
assert.throws(() => ringTextureData('constructor'), RangeError)
console.log('PASS: ring radii, faint dust, and conserved subpixel ring opacity.')
