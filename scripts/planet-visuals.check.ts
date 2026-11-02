import assert from 'node:assert/strict'
import { PLANET_VISUALS, imageVortex, visualSite, detailTexture, detailTextureProfile } from '../src/planet-visuals.ts'

assert.equal(Object.keys(PLANET_VISUALS).filter(id => ['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'].includes(id)).length, 8)
const jupiter = imageVortex(.6039, .6238, .026, .03, 1), neptune = imageVortex(.547, .586, .05, .025, .4)
assert(jupiter[1] < .5 && neptune[1] < .5, 'Both mapped storms belong in the southern hemisphere; image rows are not sphere UVs')
const body = { radius: 71492, weather: { bands: [[-90, 10], [90, 10]] as [number, number][], edge: .7 } }
const initial = visualSite('jupiter', body, 0, 1), later = visualSite('jupiter', body, 10, 1)
assert(Math.abs(initial.latitude - (90 - .6238 * 180)) < 1e-10)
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
for (const id of ['mercury', 'mars']) {
  assert.equal(detailTexture(id, 'cinematic', false, 8192), `8k_${id}.webp`, 'Use genuine source pixels on capable Cinematic devices')
  assert.deepEqual(detailTextureProfile(id, 'cinematic', false, 8192), { file: `8k_${id}.webp`, width: 8192, height: 4096, fallbacks: [`4k_${id}.webp`] })
  assert.deepEqual(detailTextureProfile(id, 'cinematic', false, 8191), { file: `4k_${id}.webp`, width: 4096, height: 2048, fallbacks: [] })
  for (const quality of ['lite', 'balanced']) assert.equal(detailTextureProfile(id, quality, false, 16384), null)
  assert.equal(detailTextureProfile(id, 'cinematic', true, 16384), null)
  for (const cap of [0, 2048, 4095, NaN]) assert.equal(detailTextureProfile(id, 'cinematic', false, cap), null)
}
for (const id of ['jupiter', 'saturn', 'venus']) assert.equal(detailTextureProfile(id, 'cinematic', false, 16384)?.width, 4096, 'Never upscale a source to advertise an 8K tier')
assert.equal(detailTextureProfile('earth', 'cinematic', false, 16384), null, 'Earth keeps its independent seasonal imagery')
assert.equal(detailTextureProfile('missing', 'cinematic', false, 16384), null)
assert.equal(detailTextureProfile('moon', 'cinematic', false, 16384), null, 'Moon uses its existing 2K base and measured terrain tiles without a duplicate resident map')
assert.match(PLANET_VISUALS.moon.source, /^https:\/\/trek\.nasa\.gov\/moon\//)
console.log('PASS: planet detail coverage, flipped image rows, advected storm navigation, polar seasons and bounded high-resolution selection.')
