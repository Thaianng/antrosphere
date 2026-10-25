import assert from 'node:assert/strict'
import { GRAPHICS_PROFILES, resolveGraphicsQuality } from '../src/graphics-quality.ts'

assert.equal(resolveGraphicsQuality({ saved: 'cinematic', legacyLite: '1', saveData: true, memory: 2 }), 'cinematic')
assert.equal(resolveGraphicsQuality({ saved: 'lite', legacyLite: '0' }), 'lite')
assert.equal(resolveGraphicsQuality({ saved: null, legacyLite: '1' }), 'lite')
assert.equal(resolveGraphicsQuality({ saved: null, legacyLite: '0', memory: 2 }), 'balanced')
assert.equal(resolveGraphicsQuality({ saved: 'unknown', saveData: true }), 'lite')
assert.equal(resolveGraphicsQuality({ memory: 4 }), 'lite')
assert.equal(resolveGraphicsQuality({ memory: 8 }), 'balanced')
assert.equal(resolveGraphicsQuality({}), 'balanced')
assert(GRAPHICS_PROFILES.cinematic.environmentPixels > GRAPHICS_PROFILES.balanced.environmentPixels)
assert(GRAPHICS_PROFILES.cinematic.environmentSteps > GRAPHICS_PROFILES.balanced.environmentSteps)
assert.equal(GRAPHICS_PROFILES.lite.samples, 0)
assert.equal(GRAPHICS_PROFILES.lite.maxDpr, 1)
assert(GRAPHICS_PROFILES.cinematic.maxDpr <= 2)
assert(GRAPHICS_PROFILES.cinematic.debrisCount < 1000)
console.log('PASS: explicit graphics preferences, legacy Lite, automatic defaults and bounded quality budgets.')
