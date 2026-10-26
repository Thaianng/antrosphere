import assert from 'node:assert/strict'
import { PLANET_VISUALS, imageVortex, visualSite, detailTexture } from '../src/planet-visuals.ts'

assert.equal(Object.keys(PLANET_VISUALS).filter(id => ['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'].includes(id)).length, 8)
const jupiter = imageVortex(.366, .609, .03, .024, 1), neptune = imageVortex(.547, .586, .05, .025, .4)
assert(jupiter[1] < .5 && neptune[1] < .5, 'Both mapped storms belong in the southern hemisphere; image rows are not sphere UVs')
const body = { radius: 71492, weather: { bands: [[-90, 10], [90, 10]] as [number, number][], edge: .7 } }
const initial = visualSite('jupiter', body, 0, 1), later = visualSite('jupiter', body, 10, 1)
assert(Math.abs(initial.latitude - (90 - .609 * 180)) < 1e-10)
assert.notEqual(initial.longitude, later.longitude, 'Feature navigation must follow the same zonal drift as its texture')
const expectedDrift = 10 * 86400 / (2 * Math.PI * body.radius * 1000) * 10 * 360
assert(Math.abs(later.longitude - initial.longitude - expectedDrift) < 1e-10, 'Convert a known equatorial band speed from m/s to mapped longitude correctly')
assert.equal(visualSite('uranus', body, 0, -1).latitude, -70)
assert.equal(visualSite('uranus', body, 0, 1).latitude, 70)
for (const [id, detail] of Object.entries(PLANET_VISUALS)) {
  assert(detail.label.every(Boolean) && detail.note.every(Boolean))
  assert.equal(new URL(detail.source).protocol, 'https:')
  const site = visualSite(id, body, 0, 1)
  assert(Math.abs(site.latitude) <= 90 && Math.abs(site.longitude) <= 180)
  assert(detail.altitude > .12)
}
assert.equal(detailTexture('jupiter', 'lite', false, 8192), null)
assert.equal(detailTexture('jupiter', 'balanced', false, 8192), null)
assert.equal(detailTexture('jupiter', 'cinematic', true, 8192), null)
assert.equal(detailTexture('jupiter', 'cinematic', false, 2048), null)
assert.equal(detailTexture('jupiter', 'cinematic', false, 4096), '4k_jupiter.webp')
assert.equal(detailTexture('neptune', 'cinematic', false, 8192), null, 'Do not claim extra source detail by upscaling a 2K map')
console.log('PASS: planet detail coverage, flipped image rows, advected storm navigation, polar seasons and bounded high-resolution selection.')
