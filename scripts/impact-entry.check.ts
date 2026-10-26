import assert from 'node:assert/strict'
import { createEncounter, DEFAULT_IMPACT } from '../src/impact-physics.ts'
import { calculateOutcome } from '../src/impact-outcome.ts'
import { sampleLabContact } from '../src/impact-contact.ts'
import { impactDisplay } from '../src/impact-display.ts'
import { integrateEntry } from '../src/impact-entry.ts'
import { applyProjectilePreset } from '../src/projectile-presets.ts'

const solve = (target: string, preset = '67p') => calculateOutcome(createEncounter({ ...applyProjectilePreset(DEFAULT_IMPACT, preset), target }), ['jupiter', 'saturn', 'uranus', 'neptune'].includes(target) ? 'atmosphere' : 'rock')
const earth = solve('earth'), moon = solve('moon')
assert(earth.entry.points.length > 100, 'Atmospheric entry needs a physical trajectory, not only a final estimate')
assert.equal(moon.entry.ablatedMassKg, 0, 'A vacuum cannot ablate the projectile')
assert.equal(moon.entry.depositedEnergyJ, 0)
for (const target of ['earth', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
  const result = solve(target), entry = result.entry
  let mass = entry.initialMassKg, deposited = 0, time = -1
  for (const point of entry.points) {
    assert(point.massKg <= mass && point.massKg >= 0)
    assert(point.depositedEnergyJ >= deposited && point.seconds > time)
    const available = entry.initialEnergyJ + point.gravityWorkJ
    assert(Math.abs(available - point.kineticEnergyJ - point.depositedEnergyJ) / available < 1e-10, 'Kinetic + transferred energy must account for gravity work')
    assert(Math.abs(entry.initialMomentumKgMS + point.gravityImpulseKgMS - point.massKg * point.speedKmS * 1000 - point.transferredMomentumKgMS) / entry.initialMomentumKgMS < 1e-10)
    for (const [velocity, gravityImpulse, transfer, initial] of [[point.vx * 1000, point.gravityImpulseX, point.transferredMomentumX, entry.initialVelocity[0]], [point.vy * 1000, point.gravityImpulseY, point.transferredMomentumY, entry.initialVelocity[1]]]) {
      assert(Math.abs(entry.initialMassKg * initial + gravityImpulse - point.massKg * velocity - transfer) / entry.initialMomentumKgMS < 1e-10, 'Each component of the impulse ledger must balance')
    }
    mass = point.massKg; deposited = point.depositedEnergyJ; time = point.seconds
  }
  assert(entry.ablatedMassKg > 0)
  const before = sampleLabContact(12, result), during = sampleLabContact(18, result), late = sampleLabContact(60, result)
  assert(before.massKg >= during.massKg)
  assert(late.physicalSeconds > during.physicalSeconds)
  assert.deepEqual(sampleLabContact(18, result), during, 'Seeking must be deterministic and independent of frame rate')
  if (result.family !== 'rocky') { assert.equal(result.transientCraterKm, null); assert.equal(during.rockEjecta, false) }
}
const giantEncounter = createEncounter({ ...DEFAULT_IMPACT, target: 'jupiter' })
const giantDisplay = impactDisplay(giantEncounter, calculateOutcome(giantEncounter, 'atmosphere'), 1, true)
assert(giantDisplay.disturbanceRadius / 2.8 < .01, 'Metres must be converted to km before mapping a local plume onto a planet')
assert.equal(giantDisplay.projectileScale, 1)
const small = solve('earth', 'chelyabinsk')
assert.equal(small.regime, 'airburst')
assert.equal(sampleLabContact(30, small).rockEjecta, false)
const lunar = solve('moon', 'chicxulub')
const first = sampleLabContact(16, lunar), contact = sampleLabContact(18, lunar), settled = sampleLabContact(60, lunar)
assert.equal(first.targetEnergyJ, 0, 'Finite contact must not transfer all kinetic energy instantaneously')
assert(contact.targetEnergyJ > 0 && contact.targetEnergyJ < lunar.remainingEnergyJ)
assert(settled.targetEnergyJ > contact.targetEnergyJ)
assert(contact.speedKmS < first.speedKmS)
assert.equal(contact.rockEjecta, true)
assert(Math.abs(contact.kineticEnergyJ + contact.targetEnergyJ - lunar.remainingEnergyJ) / lunar.remainingEnergyJ < 1e-10)
assert(sampleLabContact(15.99999, earth).physicalSeconds <= sampleLabContact(16, earth).physicalSeconds)
const scenario = createEncounter(applyProjectilePreset(DEFAULT_IMPACT, 'chelyabinsk'))
const grazing = integrateEntry(createEncounter({ ...DEFAULT_IMPACT, target: 'jupiter', angleDeg: 5 }))
assert(grazing.points.length < 20000, 'A valid grazing entry must resolve density changes without exhausting the path-length budget')
const coarse = integrateEntry(scenario), fine = integrateEntry(scenario, 320)
assert(Math.abs(coarse.final.depositedEnergyJ / fine.final.depositedEnergyJ - 1) < .02, 'Entry result must converge when spatial resolution doubles')
assert(Math.abs(coarse.points[coarse.peakIndex].altitudeKm - fine.points[fine.peakIndex].altitudeKm) < .3)
const tiny = calculateOutcome(createEncounter({ ...DEFAULT_IMPACT, target: 'moon', massKg: 1000, speedKmS: 120 }), 'rock')
assert(tiny.shockSeconds < .0001, 'The physical clock must retain sub-millisecond crossings instead of an arbitrary visual minimum')
console.log('PASS: continuous entry mass/energy/momentum accounting, ablation, finite contact, environment-specific aftermath and deterministic seeking.')
