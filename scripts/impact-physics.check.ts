import assert from 'node:assert/strict'
import { PHYSICAL_BODIES } from '../src/body-physics.ts'
import { createEncounter, sampleEncounter, impactSummary, DEFAULT_IMPACT, G } from '../src/impact-physics.ts'

const earth = PHYSICAL_BODIES.earth
const input = { ...DEFAULT_IMPACT, target: 'earth', massKg: 1e13, speedKmS: 20, angleDeg: 45 }
const flight = createEncounter(input), result = impactSummary(input), end = flight.points.at(-1)!
const radius = earth.radiusKm + result.projectileRadiusKm
assert(Math.abs(Math.hypot(end.x, end.y) - radius) < 1e-6)
assert(Math.abs(result.contactSpeedKmS ** 2 - (input.speedKmS ** 2 + 2 * G * earth.massKg / 1e9 / radius)) < 1e-8)
assert(Math.abs(result.contactAngleDeg - 45) < 1e-8)
assert(Math.abs(result.energyJ / (0.5 * input.massKg * (result.contactSpeedKmS * 1000) ** 2) - 1) < 1e-12)
assert(Math.abs(result.tntMegatons * 4.184e15 / result.energyJ - 1) < 1e-12)
assert(Math.abs(result.gravityMS2 - 9.82) < 0.03)
assert(flight.durationSeconds > 0 && flight.points.length > 50 && flight.points.length < 12000)
const mu = G * earth.massKg / 1e9, expectedEnergy = input.speedKmS ** 2 / 2
const angularMomentum = end.x * end.vy - end.y * end.vx
for (const point of flight.points) {
  const energy = (point.vx ** 2 + point.vy ** 2) / 2 - mu / Math.hypot(point.x, point.y)
  assert(Math.abs(energy - expectedEnergy) / expectedEnergy < 1e-4, 'Conserve orbital energy along the trajectory')
  assert(Math.abs((point.x * point.vy - point.y * point.vx) / angularMomentum - 1) < 1e-7, 'Conserve angular momentum')
}
assert.deepEqual(sampleEncounter(flight, 1), end)
assert.deepEqual(sampleEncounter(flight, 0), flight.points[0])
sampleEncounter(flight, .9)
assert.deepEqual(sampleEncounter(flight, .3), sampleEncounter(flight, .3))
const heavier = impactSummary({ ...input, massKg: input.massKg * 2 })
assert(heavier.projectileRadiusKm > result.projectileRadiusKm)
assert(heavier.energyJ > result.energyJ * 1.99)
assert(impactSummary({ ...input, target: 'jupiter' }).contactSpeedKmS > result.contactSpeedKmS)
assert.equal(impactSummary({ ...input, target: 'jupiter' }).surface, 'fluid')
for (const angle of [5, 45, 90]) for (const target of ['earth', 'uranus', 'moon']) {
  const encounter = createEncounter({ ...input, angleDeg: angle, target })
  assert(Math.abs(encounter.summary.contactAngleDeg - angle) < 1e-6)
}
for (const [target, body] of Object.entries(PHYSICAL_BODIES)) for (const speedKmS of [.1, 120]) for (const angleDeg of [5, 90]) {
  const encounter = createEncounter({ ...input, target, speedKmS, angleDeg })
  const mu = G * body.massKg / 1e9, last = encounter.points.at(-1)!
  const energyScale = encounter.summary.contactSpeedKmS ** 2 / 2
  const momentumScale = encounter.summary.contactRadiusKm * encounter.summary.contactSpeedKmS
  const momentum = last.x * last.vy - last.y * last.vx
  for (let i = 0; i < encounter.points.length; i += 50) {
    const p = encounter.points[i]
    const energy = (p.vx ** 2 + p.vy ** 2) / 2 - mu / Math.hypot(p.x, p.y)
    assert(Math.abs(energy - speedKmS ** 2 / 2) / energyScale < 1e-5, `${target}: energy at speed and angle limits`)
    assert(Math.abs(p.x * p.vy - p.y * p.vx - momentum) / momentumScale < 1e-7, `${target}: angular momentum at limits`)
  }
}
for (const field of ['massKg', 'densityKgM3', 'speedKmS', 'angleDeg', 'azimuthDeg', 'latitudeDeg', 'longitudeDeg']) {
  assert.throws(() => createEncounter({ ...input, [field]: NaN }), RangeError)
}
assert.throws(() => createEncounter({ ...input, target: 'invented' }), RangeError)
assert.throws(() => createEncounter({ ...input, target: 'toString' }), RangeError)
assert.throws(() => createEncounter({ ...input, target: '__proto__' }), RangeError)
assert.throws(() => createEncounter({ ...input, angleDeg: 0 }), RangeError)
assert.throws(() => createEncounter({ ...input, latitudeDeg: 91 }), RangeError)
assert.throws(() => createEncounter({ ...input, longitudeDeg: 181 }), RangeError)
assert.throws(() => createEncounter({ ...input, massKg: earth.massKg }), RangeError)
assert.throws(() => sampleEncounter(flight, 1.1), RangeError)
assert.equal(Object.keys(PHYSICAL_BODIES).length, 11)
console.log('PASS: NASA/JPL targets, units, Newtonian energy/momentum, contact angles, mass scaling, determinism and invalid inputs.')
