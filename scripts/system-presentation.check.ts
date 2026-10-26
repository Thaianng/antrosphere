import assert from 'node:assert/strict'
import { presentationRadius, inertialDays } from '../src/system-presentation.ts'

assert.equal(presentationRadius(1, 100, 1000, 14), 1.4, 'A tiny body must become a resolved globe')
assert.equal(presentationRadius(10, 100, 1000, 14), 10, 'A resolved close-up must keep its radius')
assert.equal(presentationRadius(1, 100, 1000, 0), 1, 'Real scale must bypass enlargement')
assert.equal(presentationRadius(.1, 100, 1000, 6, .3), .3, 'Moons must respect available orbit separation')
assert.equal(presentationRadius(1, 100, 1000, 6, .3), 1, 'A visual cap must never shrink a physical body')
for (const depth of [1, 100, 10000]) assert(Math.abs(presentationRadius(.001, depth, 800, 14) / depth * 800 - 14) < 1e-8)
assert.equal(inertialDays(.7, 21, 2000), .7, 'Continuous Galactic travel stays visible in the fixed frame')
assert.equal(inertialDays(-.7, 21, 2000), -.7, 'Reversing the clock must reverse Galactic travel')
assert.equal(inertialDays(365, 21, 2000), 0, 'Jumping a year must follow the system rather than lose it off screen')
console.log('PASS: readable globe sizes, unmodified close-ups, real scale and bounded moon enlargement.')
