import assert from 'node:assert/strict'
import { detailTexture, detailTextureProfile } from '../src/planet-visuals.ts'

assert.equal(detailTexture('mercury', 'cinematic', false, 8192), '8k_mercury.webp', 'Capable Cinematic devices must see the genuine 8K Mercury source')
assert.equal(detailTexture('mercury', 'cinematic', false, 8191), '4k_mercury.webp')
assert.equal(detailTexture('mercury', 'cinematic', false, 4096), '4k_mercury.webp')
for (const quality of ['lite', 'balanced']) assert.equal(detailTexture('mercury', quality, false, 16384), null)
assert.equal(detailTexture('mercury', 'cinematic', true, 16384), null)
assert.equal(detailTexture('mercury', 'cinematic', false, 2048), null)
assert.deepEqual(detailTextureProfile('mercury', 'cinematic', false, 8192)?.fallbacks, ['4k_mercury.webp'])
assert.deepEqual(detailTextureProfile('mercury', 'cinematic', false, 4096)?.fallbacks, [])
console.log('PASS: Mercury source resolution respects quality, Save-Data and device limits.')
