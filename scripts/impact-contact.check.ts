import assert from 'node:assert/strict'
import { normalAtSite, siteAtNormal, siteBasis, sampleWaterMask } from '../src/impact-site.ts'
import { sampleLabContact } from '../src/impact-contact.ts'
import { createEncounter, DEFAULT_IMPACT } from '../src/impact-physics.ts'
import { calculateOutcome } from '../src/impact-outcome.ts'

const dot = (a: readonly number[], b: readonly number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0)
for (const latitude of [-90, -45, 0, 65, 90]) for (const longitude of [-180, -70, 0, 90, 180]) {
  const normal = normalAtSite(latitude, longitude), site = siteAtNormal(normal)
  assert(Math.abs(dot(normal, normal) - 1) < 1e-12)
  assert(Math.abs(site.latitudeDeg - latitude) < 1e-8)
  if (Math.abs(latitude) < 90) assert(Math.abs(Math.sin((site.longitudeDeg - longitude) * Math.PI / 180)) < 1e-12)
  const { tangent, bitangent } = siteBasis(latitude, longitude, 72)
  assert(Math.abs(dot(normal, tangent)) < 1e-12)
  assert(Math.abs(dot(normal, bitangent)) < 1e-12)
  assert(Math.abs(dot(tangent, bitangent)) < 1e-12)
  assert(Math.abs(dot(tangent, tangent) - 1) < 1e-12)
}
assert.throws(() => normalAtSite(91, 0), RangeError)
assert.throws(() => siteAtNormal([0, 0, 0]), RangeError)
assert.throws(() => siteAtNormal([NaN, 0, 1]), RangeError)
const mask = { width: 2, height: 2, data: new Uint8ClampedArray([255,0,0,255, 0,0,0,255, 0,0,0,255, 255,0,0,255]) }
assert.equal(sampleWaterMask(mask, 45, -90), true, 'Map north and longitude must use the texture UV convention')
assert.equal(sampleWaterMask(mask, 45, 90), false)
assert.equal(sampleWaterMask(mask, -45, 90), true)
const outcome = calculateOutcome(createEncounter({ ...DEFAULT_IMPACT, target: 'moon' }), 'rock')
const sample = (seconds: number) => sampleLabContact(seconds, outcome)
const before = sample(15.999), at = sample(16), during = sample(18), late = sample(60)
assert.equal(before.breakup, 0); assert.equal(before.growth, 0); assert.equal(before.penetration, 0)
assert.equal(at.breakup, 0); assert.equal(at.penetration, 0)
assert(at.flash > .9, 'First contact must respond immediately, before penetration starts')
assert.equal(before.flash, 0, 'No ground-impact pulse during vacuum approach')
assert(during.breakup > 0 && during.breakup < 1)
assert(during.flash > 0 && during.heat > 0 && during.plume > 0)
assert(late.growth > .99, 'A cooled rock scar remains after the transient flash')
assert.equal('visible' in late, false, 'The state must not delete material on a timer')
assert(late.heat < during.heat)
assert.deepEqual(sample(18), during, 'Reverse seeking reproduces the same contact')
for (const seconds of [15.999, 16, 16.001, 16.3, 17, 18.5, 30, 60]) {
  const frame = sample(seconds)
  for (const key of ['breakup', 'penetration', 'growth', 'heat', 'flash', 'plume'] as const) assert(frame[key] >= 0 && frame[key] <= 1)
}
assert.throws(() => sampleLabContact(NaN), RangeError)
console.log('PASS: geographic picking, polar encounter bases, ocean-mask UVs, continuous contact, persistent scars and reversible seeking.')
