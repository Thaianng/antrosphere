// Run: npm run check:nebula — validate the shipped NASA geometry and its runtime decoder.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { DataUtils } from 'three'
import { decodePillarsClouds, decodePillarsVolume } from './pillars.ts'

const bytes = Uint8Array.from(gunzipSync(readFileSync(new URL('../public/nebulae/m16-sdf.bin', import.meta.url))))
const volume = decodePillarsVolume(bytes.buffer)
const solid = volume.reduce((count, distance) => count + Number(DataUtils.fromHalfFloat(distance) < 0.5), 0)
assert(solid > 200_000 && solid < 500_000, `Invalid M16 interior volume: ${solid} samples`)
// All six outer faces must be empty: clamping the 3D texture must not extend dust outside the volume.
for (let a = 0; a < 256; a++) for (let b = 0; b < 256; b++) {
  for (const index of [a * 256 + b, 255 * 256 ** 2 + a * 256 + b, a * 256 ** 2 + b, a * 256 ** 2 + 255 * 256 + b, a * 256 ** 2 + b * 256, a * 256 ** 2 + b * 256 + 255])
    assert(DataUtils.fromHalfFloat(volume[index]) >= 0.5, 'M16 dust touches the texture boundary')
}
assert.throws(() => decodePillarsVolume(new ArrayBuffer(0)), TypeError)
assert.throws(() => decodePillarsVolume(bytes.buffer.slice(0, -1)), RangeError)
const invalid = bytes.slice(0, 8)
new DataView(invalid.buffer).setUint32(4, 512, true)
assert.throws(() => decodePillarsVolume(invalid.buffer), RangeError)
console.log(`M16 NASA volume: ${solid.toLocaleString('en')} interior samples; six clear boundaries; corrupt payloads rejected`)

const cloudBytes = Uint8Array.from(gunzipSync(readFileSync(new URL('../public/nebulae/m16-clouds.bin', import.meta.url))))
const clouds = decodePillarsClouds(cloudBytes.buffer)
let dusty = 0, shaded = 0, gaseous = 0
for (let index = 0; index < clouds.length; index += 4) {
  if (clouds[index] > 0) dusty++
  if (clouds[index + 1] > 0) gaseous++
  if (clouds[index] > 0 && clouds[index + 2] < 200) shaded++
}
assert(dusty > 5_000 && dusty < 500_000, `Invalid M16 cloud scaffold: ${dusty} occupied samples`)
assert(shaded > 1_000, `M16 dust has no transmitted-light shadows: ${shaded} shaded samples`)
assert(gaseous > dusty, `M16 has no surrounding gas layers: ${gaseous} gaseous samples`)
for (let a = 0; a < 160; a++) for (let b = 0; b < 160; b++) {
  for (const voxel of [a * 160 + b, 159 * 160 ** 2 + a * 160 + b, a * 160 ** 2 + b, a * 160 ** 2 + 159 * 160 + b, a * 160 ** 2 + b * 160, a * 160 ** 2 + b * 160 + 159]) {
    assert.equal(clouds[voxel * 4], 0, 'M16 dust touches the cloud boundary')
    assert.equal(clouds[voxel * 4 + 1], 0, 'M16 gas touches the cloud boundary')
  }
}
assert.throws(() => decodePillarsClouds(new ArrayBuffer(0)), TypeError)
assert.throws(() => decodePillarsClouds(cloudBytes.buffer.slice(0, -1)), RangeError)
console.log(`M16 clouds: ${dusty} dust samples, ${gaseous} gas samples, ${shaded} shaded samples; six clear boundaries`)
