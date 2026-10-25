import assert from 'node:assert/strict'
import * as THREE from 'three'
import { DEFAULT_IMPACT, createEncounter } from '../src/impact-physics.ts'
import { applyProjectilePreset, PROJECTILE_PRESETS } from '../src/projectile-presets.ts'
import { calculateOutcome } from '../src/impact-outcome.ts'
import { createProjectileGeometry } from '../src/projectile-shape.ts'

const solve = (target: string, preset: string) => calculateOutcome(createEncounter({ ...applyProjectilePreset(DEFAULT_IMPACT, preset), target }), target === 'earth' ? 'rock' : target === 'jupiter' || target === 'uranus' ? 'atmosphere' : 'rock')
const small = solve('earth', 'chelyabinsk'), large = solve('earth', 'chicxulub'), lunar = solve('moon', 'chicxulub')
assert.equal(small.regime, 'airburst', 'Small stony objects must not always leave a ground crater')
assert(small.eventAltitudeKm > 0)
assert.equal(small.transientCraterKm, null)
assert.equal(small.groundSpeedKmS, null, 'An airburst estimate must not report an uncomputed remnant landing speed')
assert.equal(large.regime, 'crater')
assert(large.transientCraterKm! > 30 && large.transientCraterKm! < 200)
assert(lunar.transientCraterKm! > large.transientCraterKm!, 'Weaker gravity permits a larger excavation')
for (const target of ['jupiter', 'uranus']) {
  const result = solve(target, '67p')
  assert.equal(result.regime, 'atmospheric-entry')
  assert.equal(result.transientCraterKm, null, 'Neither giant family has an exposed solid floor')
  assert(result.depositedEnergyJ > 0)
  assert(Math.abs(result.depositedEnergyJ + result.remainingEnergyJ - result.initialEnergyJ) / result.initialEnergyJ < 1e-12)
}
assert.notEqual(solve('jupiter', '67p').family, solve('uranus', '67p').family)
const ocean = calculateOutcome(createEncounter(applyProjectilePreset(DEFAULT_IMPACT, 'chicxulub')), 'water')
assert.equal(ocean.regime, 'water-impact'); assert.equal(ocean.transientCraterKm, null)
const extreme = calculateOutcome(createEncounter({ ...DEFAULT_IMPACT, target: 'ceres', massKg: 1e18, speedKmS: 120 }), 'rock')
assert.equal(extreme.regime, 'outside-model', 'A global-scale collision must not be rendered as an intact local crater')

for (const { id, kind } of [...PROJECTILE_PRESETS, ...(['comet', 'rock', 'iron'] as const).map(kind => ({ id: 'custom', kind }))]) {
  const { geometry, volume, aspectRatio, fragments } = createProjectileGeometry(id, kind)
  assert.equal(fragments, 32)
  assert(Math.abs(volume - 4 * Math.PI / 3) < 1e-5, 'Morphology must preserve the mass/density equivalent volume')
  assert(aspectRatio > 1.1, `${id} must retain its non-spherical silhouette`)
  const pos = geometry.getAttribute('position'), center = geometry.getAttribute('fragmentCenter')
  assert.equal(pos.count, center.count)
  let measuredVolume = 0
  const measuredMoment = new THREE.Vector3()
  for (let i = 0; i < pos.count; i += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(pos, i), b = new THREE.Vector3().fromBufferAttribute(pos, i + 1), c = new THREE.Vector3().fromBufferAttribute(pos, i + 2)
    const v = a.dot(new THREE.Vector3().crossVectors(b, c)) / 6
    measuredVolume += v; measuredMoment.addScaledVector(a.clone().add(b).add(c), v / 4)
  }
  assert(Math.abs(measuredVolume - 4 * Math.PI / 3) < 1e-5, 'Closed fragments must partition the actual original volume')
  assert(measuredMoment.length() < 1e-5, 'Normalizing shape must retain its centre of mass')
  assert(Array.from(pos.array).every(Number.isFinite))
  assert(Array.from(center.array).every(Number.isFinite))
  geometry.dispose()
}
const longBody = createProjectileGeometry('halley', 'comet'), topBody = createProjectileGeometry('bennu', 'rock')
assert(longBody.aspectRatio > topBody.aspectRatio); longBody.geometry.dispose(); topBody.geometry.dispose()
console.log('PASS: atmospheric airburst vs ground cratering, three planet families, energy budget, applicability limits and volume-preserving non-spherical nuclei.')
