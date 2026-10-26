import assert from 'node:assert/strict'
import { SOLAR_DETAIL, solarLoops, solarLoopPoint, solarActivity } from '../src/solar-detail.ts'

for (const quality of ['lite', 'balanced', 'cinematic'] as const) {
  const profile = SOLAR_DETAIL[quality], loops = solarLoops(quality)
  assert.equal(loops.length, profile.regions * profile.strands)
  assert.deepEqual(loops, solarLoops(quality), 'Field geometry must remain deterministic across reloads')
  assert(loops.length <= 48 && profile.segments <= 80)
  assert(profile.regions <= 8, 'Two footpoints per region must fit the 16-region shader uniform budget')
  for (const loop of loops) {
    for (const t of [0, 1]) assert(Math.abs(Math.hypot(...solarLoopPoint(loop, t)) - 1.004) < 1e-8, 'Both feet must be anchored to the photosphere, not a camera-facing billboard')
    for (let t = 0; t <= 1; t += .05) {
      const r = Math.hypot(...solarLoopPoint(loop, t))
      assert(r >= 1.004 - 1e-8 && r < 1.4, 'Plasma stays above the surface with bounded arch height')
    }
    assert(loop.width > 0 && loop.width < .012)
  }
}
assert(SOLAR_DETAIL.cinematic.regions * SOLAR_DETAIL.cinematic.strands > SOLAR_DETAIL.balanced.regions * SOLAR_DETAIL.balanced.strands)
assert.equal(solarActivity(1), 1)
assert.equal(solarActivity(.012), 0, 'White dwarfs must not keep solar prominences')
assert.equal(solarActivity(0), 0)
assert(solarActivity(200) > 0 && solarActivity(200) < .1, 'Expanded future stars do not keep full-strength solar arches')
console.log('PASS: deterministic solar loops, anchored feet, bounded geometry, quality budgets and remnant-stage fading.')
