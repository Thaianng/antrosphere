import assert from 'node:assert/strict'
import { IMPACT_DURATION, IMPACT_CONTACT, sampleImpact, advanceImpact } from '../src/cinematic-impact.ts'

const start = sampleImpact(0), contact = sampleImpact(IMPACT_CONTACT), peak = sampleImpact(24), end = sampleImpact(IMPACT_DURATION)
assert.equal(start.phase, 'approach')
assert.equal(start.ejecta, 0)
assert.equal(start.heat, 0)
assert.equal(contact.phase, 'contact')
assert(peak.heat > 0.5 && peak.ejecta > 0)
assert.equal(end.phase, 'aftermath')
assert(end.heat < peak.heat)
assert(end.separation < start.separation)
for (let seconds = 0; seconds <= IMPACT_DURATION; seconds += 0.25) {
  const frame = sampleImpact(seconds)
  assert(Number.isFinite(frame.separation) && frame.separation > 0)
  for (const value of [frame.heat, frame.ejecta, frame.flash, frame.fracture]) assert(Number.isFinite(value) && value >= 0 && value <= 1)
}
// Seeking backwards reconstructs exactly the same scene, independent of playback history.
sampleImpact(55)
assert.deepEqual(sampleImpact(24), peak)
assert.equal(advanceImpact({ seconds: 12, paused: true }, 3), 12)
assert.equal(advanceImpact({ seconds: 12, paused: false }, 3), 15)
assert.equal(advanceImpact({ seconds: 59, paused: false }, 3), IMPACT_DURATION)
for (const invalid of [-1, IMPACT_DURATION + 1, NaN, Infinity]) assert.throws(() => sampleImpact(invalid), RangeError)
assert.throws(() => advanceImpact({ seconds: 1, paused: false }, -1), RangeError)
assert.throws(() => advanceImpact({ seconds: 1, paused: true }, NaN), RangeError)
console.log('PASS: impact phases, bounded effects, cooling, deterministic seeking, pause and end-of-playback.')
