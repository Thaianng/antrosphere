import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { SphereGeometry, Vector3 } from 'three'
import { createMoonGeometry, createShapedMoonGeometry, moonShape, MOON_SHAPE_URL, moonPreviewTexture, moonDetailTexture } from './moon-visuals.ts'

const sphere = new SphereGeometry(1, 64, 32)
const positions = Array.from(sphere.getAttribute('position').array)
for (const [id, radius, axes] of [
  ['phobos', 11.27, [13, 9.1, 11.4]],
  ['deimos', 6.2, [7.8, 5.1, 6]],
] as const) {
  const geometry = createMoonGeometry(id, radius, sphere)
  assert.notEqual(geometry, sphere, 'Never distort shared geometry used by other moons')
  geometry.computeBoundingBox()
  const size = geometry.boundingBox!.getSize(new Vector3()).multiplyScalar(radius / 2)
  for (let i = 0; i < 3; i++) assert(Math.abs(size.getComponent(i) - axes[i]) < 1e-5, `${id}: published semiaxis ${i}`)
  assert.equal(geometry.getAttribute('position').count, sphere.getAttribute('position').count, 'No extra lite/balanced vertices')
  assert.deepEqual(geometry.getAttribute('uv').array, sphere.getAttribute('uv').array, 'Preserve map coordinates')
  // An ellipsoid normal is the normalized gradient (x/a²,y/b²,z/c²), not its radial direction.
  const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal')
  for (let i = 0; i < p.count; i += 31) {
    const expected = new Vector3(p.getX(i) / axes[0] ** 2, p.getY(i) / axes[1] ** 2, p.getZ(i) / axes[2] ** 2).normalize()
    const ellipsoid = (p.getX(i) * radius / axes[0]) ** 2 + (p.getY(i) * radius / axes[1]) ** 2 + (p.getZ(i) * radius / axes[2]) ** 2
    assert(Math.abs(ellipsoid - 1) < 1e-6, `${id}: vertex lies on the published ellipsoid`)
    const original = new Vector3().fromBufferAttribute(sphere.getAttribute('position'), i).normalize()
    assert(original.dot(new Vector3().fromBufferAttribute(p, i).normalize()) > 0.999999, `${id}: maps retain planetocentric longitude and latitude`)
    assert(expected.dot(new Vector3().fromBufferAttribute(n, i)) > 0.99999, `${id}: inverse-transpose surface normals`)
  }
  geometry.dispose()
}
assert.deepEqual(Array.from(sphere.getAttribute('position').array), positions)
assert.equal(createMoonGeometry('constructor', 1, sphere), sphere)
assert.equal(createMoonGeometry('europa', 1560.8, sphere), sphere, 'Ordinary moons share the supplied resolution')
for (const name of ['phobos', 'deimos', 'umbriel', 'titan-haze', 'neutral']) {
  const file = `moons/${name}.webp`, preview = moonPreviewTexture(file)
  assert(preview && existsSync(new URL(`../public/textures/${preview}`, import.meta.url)), `${name}: startup preview exists`)
  assert(existsSync(new URL(`../public/textures/${file}`, import.meta.url)), `${name}: full texture exists`)
}
assert.equal(moonPreviewTexture('moons/europa.webp'), null)
assert.equal(moonPreviewTexture('2k_moon.webp'), null)
const bodies = readFileSync(new URL('./bodies.ts', import.meta.url), 'utf8')
const moonHelper = bodies.slice(bodies.indexOf('function moon('), bodies.indexOf('function asteroid('))
assert(!moonHelper.includes('2k_moon.webp'), 'An unmapped moon must never inherit terrestrial lunar landmarks')
assert(bodies.includes("tex: 'moons/titan-haze.webp'"), 'Visible Titan must not show the infrared ground mosaic')
assert.equal(moonDetailTexture('moon', 'cinematic', false, 4096), 'moons/luna-4k.webp')
assert.equal(moonDetailTexture('moon', 'cinematic', false, 8192), 'moons/luna-8k.webp')
for (const quality of ['lite', 'balanced']) assert.equal(moonDetailTexture('moon', quality, false, 8192), null)
assert.equal(moonDetailTexture('moon', 'cinematic', true, 8192), null)
assert.equal(moonDetailTexture('moon', 'cinematic', false, 2048), null)
assert.equal(moonDetailTexture('europa', 'cinematic', false, 8192), null)
for (const [name, width, height] of [['phobos', 1440, 720], ['deimos', 1440, 720], ['umbriel', 1440, 720], ['luna-4k', 4096, 2048], ['luna-8k', 8192, 4096]] as const) {
  const bytes = readFileSync(new URL(`../public/textures/moons/${name}.webp`, import.meta.url))
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8 ', 'These delivered maps are standalone lossy VP8 WebP frames')
  assert.equal(bytes.readUInt16LE(26) & 0x3fff, width, `${name}: actual encoded width, not an upscale claim`)
  assert.equal(bytes.readUInt16LE(28) & 0x3fff, height, `${name}: actual encoded height`)
}
sphere.dispose()
// Measured Phobos: bounding box ~26 × 23 × 19 km around the 26.0 × 22.8 × 18.1 km best-fit ellipsoid (Willner et al. 2014), maps and normals intact.
{
  const bytes = readFileSync(new URL('../public/' + MOON_SHAPE_URL.phobos, import.meta.url))
  const shaped = createShapedMoonGeometry(moonShape(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)), 11.27, sphere)
  const size = shaped.boundingBox!.getSize(new Vector3()).multiplyScalar(11.27)
  assert(size.x > 25 && size.x < 27 && size.z > 21.5 && size.z < 24 && size.y > 17.5 && size.y < 20.5, `phobos extents ${size.toArray()}`)
  assert.deepEqual(shaped.getAttribute('uv').array, sphere.getAttribute('uv').array, 'Preserve map coordinates')
  const p = shaped.getAttribute('position'), n = shaped.getAttribute('normal')
  for (let i = 0; i < p.count; i += 17) { const v = new Vector3().fromBufferAttribute(n, i); assert(Math.abs(v.length() - 1) < 1e-5 && v.dot(new Vector3().fromBufferAttribute(p, i)) > 0, 'unit outward normals') }
  shaped.dispose()
}
console.log('PASS: moon reference ellipsoids, correct normals/UVs, shared geometry safety, bounded cost, native image dimensions, preview coverage and honest fallback.')
