// Optics sanity: node src/telescope.check.ts
import assert from 'node:assert/strict'
import { SCOPES, EYEPIECES, optics, usableEyepieces, cameraFov } from './telescope.ts'
const dob = SCOPES.find((s) => s.id === 'dob200')!, ep10 = EYEPIECES.find((e) => e.f === 10)!
const o = optics(dob, ep10)
assert.equal(o.mag, 120)
assert.ok(Math.abs(o.field - 52 / 120) < 1e-9) // true field = apparent / magnification
assert.ok(Math.abs(o.exitPupil - 200 / 120) < 1e-9)
assert.ok(Math.abs(o.dawes - 0.58) < 1e-9)
assert.ok(Math.abs(o.airySigma * 2.355 - 0.585) < 0.01) // Airy FWHM ≈ 1.03 λ/D at 550 nm
for (const s of SCOPES) for (const e of usableEyepieces(s)) { const x = optics(s, e); assert.ok(x.exitPupil <= 7.5 && x.mag <= 2.5 * s.D + 1e-9, s.id + ' ' + e.f) }
assert.equal(optics(SCOPES[0], EYEPIECES[0]).mag, 10) // binoculars ignore the eyepiece
// the field stop (90% of the short side) spans exactly the true field
const w = 1280, h = 800, fov = cameraFov(1, w, h), half = Math.tan((fov * Math.PI) / 360)
assert.ok(Math.abs((2 * Math.atan(half * (0.9 * h) / h) * 180) / Math.PI - 1) < 1e-9)
console.log('telescope ok')
