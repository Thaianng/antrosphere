import assert from 'node:assert/strict'
import { SOLAR_DETAIL, solarLoops, solarLoopPoint, solarActivity, createSolarRegion, evolveSolarRegion } from '../src/solar-detail.ts'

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
    assert(1.004 + loop.height * 1.2 + loop.width < 1.4, 'All animated poses must fit the conservative GPU culling bound')
  }
}
assert(SOLAR_DETAIL.cinematic.regions * SOLAR_DETAIL.cinematic.strands > SOLAR_DETAIL.balanced.regions * SOLAR_DETAIL.balanced.strands)
assert.equal(solarActivity(1), 1)
assert.equal(solarActivity(.012), 0, 'White dwarfs must not keep solar prominences')
assert.equal(solarActivity(0), 0)
assert(solarActivity(200) > 0 && solarActivity(200) < .1, 'Expanded future stars do not keep full-strength solar arches')
for (let slot = 0; slot < 8; slot++) {
  const region = createSolarRegion(slot), replay = createSolarRegion(slot)
  const initial = [...region.centre]
  let previous = { opacity: region.opacity, growth: region.growth, generation: region.generation, centre: [...region.centre] }, changes = 0
  for (let seconds = 0; seconds <= 160; seconds += .025) {
    evolveSolarRegion(region, seconds); evolveSolarRegion(replay, seconds)
    assert.deepEqual(region, replay, 'The random sequence must support deterministic replay and quality restoration')
    assert(region.opacity >= 0 && region.opacity <= 1 && region.growth >= 0 && region.growth <= 1.2)
    assert(Math.abs(Math.hypot(...region.centre) - 1) < 1e-10)
    assert(Math.abs(region.centre.reduce((n, c, i) => n + c * region.tangent[i], 0)) < 1e-10)
    if (region.generation !== previous.generation) {
      changes++
      assert.equal(region.opacity, 0); assert.equal(previous.opacity, 0, 'Relocation may only happen while the old and new region are invisible')
      assert.notDeepEqual(region.centre, previous.centre)
    } else {
      assert.deepEqual(region.centre, previous.centre, 'Visible magnetic footpoints must stay anchored, not slide around the Sun')
      assert(Math.abs(region.growth - previous.growth) < .015, 'An arch must rise continuously instead of appearing at full height')
    }
    if (region.age > .03 && region.age < .1) assert(region.growth < region.amplitude * .25)
    assert(Math.abs(region.opacity - previous.opacity) < .02, 'Birth and fade must be continuous')
    previous = { opacity: region.opacity, growth: region.growth, generation: region.generation, centre: [...region.centre] }
  }
  assert(changes >= 3)
  assert.notDeepEqual(region.centre, initial, 'A slot cannot keep the same location forever')
  evolveSolarRegion(region, 0); assert.deepEqual(region, createSolarRegion(slot), 'Seeking backwards must recover the original field')
}
console.log('PASS: bounded solar geometry, replayable births/growth/fades, invisible relocation, anchored feet and remnant fading.')
