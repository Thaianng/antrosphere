import assert from 'node:assert/strict'
import { SOLAR_DETAIL, SOLAR_GRAIN_SCALE, solarLoops, solarLoopPoint, solarRibbonWidth, solarActivity, solarSpotRadius, createSolarRegion, evolveSolarRegion } from '../src/solar-detail.ts'
import { solarRibbonGeometry } from '../src/solar-ribbons.ts'

assert(695700 / SOLAR_GRAIN_SCALE >= 800 && 695700 / SOLAR_GRAIN_SCALE <= 1800, 'Granules must have a representative ~1,000 km scale, not continent-sized cracked cells')

const spotSizes = new Set<number>()
for (let slot = 0; slot < 8; slot++) for (let generation = 0; generation < 6; generation++) {
  const primary = solarSpotRadius(slot, generation, 0), secondary = solarSpotRadius(slot, generation, 1)
  assert(primary >= .014 && primary <= .027, 'Active regions must not become identical oversized inkblots')
  assert(secondary >= .006 && secondary < primary * .8, 'Paired magnetic feet need distinct spot sizes')
  assert.equal(primary, solarSpotRadius(slot, generation, 0), 'Seeking back must restore the same sunspot')
  spotSizes.add(primary)
}
assert(spotSizes.size > 40, 'New regions need varied sizes across slots and lives')

for (const quality of ['lite', 'balanced', 'cinematic'] as const) {
  const profile = SOLAR_DETAIL[quality], loops = solarLoops(quality)
  assert.equal(loops.length, profile.regions * profile.strands)
  assert.deepEqual(loops, solarLoops(quality), 'Field geometry must remain deterministic across reloads')
  assert(loops.length <= 48 && profile.segments <= 80)
  assert(profile.regions <= 8, 'Two footpoints per region must fit the 16-region shader uniform budget')
  assert(loops.length * (profile.segments + 1) * profile.sheets * 2 < 30000, 'Crossed sheets must stay within the retained vertex budget')
  for (const loop of loops) {
    for (const t of [0, 1]) assert(Math.abs(Math.hypot(...solarLoopPoint(loop, t)) - .998) < 1e-8, 'Both feet must root just below the photosphere, not a camera-facing billboard')
    for (let t = 0; t <= 1; t += .05) {
      const r = Math.hypot(...solarLoopPoint(loop, t))
      assert(r >= .998 - 1e-8 && r < 1.4, 'Plasma rises from the surface with bounded arch height')
    }
    assert(loop.width >= .018 && loop.width < .04, 'Soft plasma sheets need a finite transverse volume, not a narrow constant-width wire')
    assert(solarRibbonWidth(loop, 0) > .15 * loop.width && solarRibbonWidth(loop, 0) < .5 * loop.width, 'Feet keep a body where they enter the surface instead of a needle tip')
    assert(solarRibbonWidth(loop, .5) > .2 * loop.width)
    const widths = Array.from({ length: 9 }, (_, i) => solarRibbonWidth(loop, (i + 1) / 10))
    assert(Math.max(...widths) - Math.min(...widths) > loop.width * .15, 'A plasma sheet varies in width along its path')
    assert(1.004 + loop.height * 1.2 + loop.width < 1.4, 'All animated poses must fit the conservative GPU culling bound')
    const geometry = solarRibbonGeometry(loop, profile.segments, profile.sheets)
    const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal')
    assert.equal(position.count, (profile.segments + 1) * 2 * profile.sheets)
    for (let v = 0; v < position.count; v++) {
      const radius = Math.hypot(position.getX(v), position.getY(v), position.getZ(v))
      assert(Number.isFinite(radius) && 1.004 + (radius - 1.004) * 1.2 < 1.4, 'All retained sheet vertices must fit the animated culling bound')
      assert(Math.abs(Math.hypot(normal.getX(v), normal.getY(v), normal.getZ(v)) - 1) < 1e-5, 'Tapered sheet feet must not produce invalid normals')
    }
    geometry.dispose()
  }
  const first = loops[0], across = (p: number[]) => {
    const b = [first.centre[1] * first.tangent[2] - first.centre[2] * first.tangent[1], first.centre[2] * first.tangent[0] - first.centre[0] * first.tangent[2], first.centre[0] * first.tangent[1] - first.centre[1] * first.tangent[0]]
    return p.reduce((v, x, i) => v + x * b[i], 0)
  }
  assert([.2, .4, .6, .8].some(t => Math.abs(across(solarLoopPoint(first, t))) > .002), 'An organic plasma strand must leave its perfectly planar arch')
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
