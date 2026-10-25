import assert from 'node:assert/strict'
import { PROJECTILE_PRESETS, applyProjectilePreset } from '../src/projectile-presets.ts'
import { PHYSICAL_BODIES } from '../src/body-physics.ts'
import { DEFAULT_IMPACT, createEncounter } from '../src/impact-physics.ts'

const input = { ...DEFAULT_IMPACT, target: 'mars', speedKmS: 37, angleDeg: 23, azimuthDeg: -72 }
const original = { ...input }
assert.equal(PROJECTILE_PRESETS.length, 10)
assert.equal(new Set(PROJECTILE_PRESETS.map(p => p.id)).size, 10)
assert.deepEqual(new Set(PROJECTILE_PRESETS.map(p => p.category)), new Set(['asteroid', 'comet', 'impactor']))
for (const preset of PROJECTILE_PRESETS) {
  const selected = applyProjectilePreset(input, preset.id)
  assert.equal(selected.projectileId, preset.id, 'The named shape must reach the scene with its physical properties')
  assert.equal(selected.target, 'mars', 'A projectile must not change the chosen target')
  assert.equal(selected.speedKmS, 37, 'A comet orbital speed is not a target-relative encounter speed')
  assert.equal(selected.angleDeg, 23)
  assert.equal(selected.azimuthDeg, -72)
  assert.equal(selected.latitudeDeg, input.latitudeDeg)
  assert.equal(selected.longitudeDeg, input.longitudeDeg)
  assert(preset.note.every(note => note.length > 35), 'Each preset explains its reference values and assumptions')
  assert(new URL(preset.source).protocol === 'https:')
  for (const target of Object.keys(PHYSICAL_BODIES)) createEncounter({ ...selected, target })
}
assert.deepEqual(input, original, 'Choosing an object must not mutate the existing scenario')
const bennu = applyProjectilePreset(input, 'bennu'), ryugu = applyProjectilePreset(input, 'ryugu')
assert.equal(bennu.massKg, 7.329e10)
assert.equal(bennu.densityKgM3, 1190, 'Bulk density must be converted from g/cm³ to kg/m³')
assert.equal(ryugu.massKg, 4.5e11)
const comet = applyProjectilePreset(input, '67p')
assert.equal(comet.kind, 'comet'); assert.equal(comet.massKg, 9.982e12); assert.equal(comet.densityKgM3, 533)
assert.equal(applyProjectilePreset(input, 'meteor-crater').kind, 'iron')
for (const [id, diameter] of [['apophis', .34], ['tunguska', .06], ['meteor-crater', .05], ['chicxulub', 12]] as const) {
  const result = createEncounter(applyProjectilePreset(input, id)).summary
  assert(Math.abs(result.projectileRadiusKm * 2 - diameter) < 1e-9, `${id}: scenario mass must match its stated size`)
}
assert.throws(() => applyProjectilePreset(input, 'invented'), RangeError)
assert.throws(() => applyProjectilePreset(input, '__proto__'), RangeError)
console.log('PASS: famous projectiles, source units, equivalent sizes, valid encounters on all targets and preserved user trajectory.')
