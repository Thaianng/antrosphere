import type { BufferGeometry } from 'three'

/** NASA NSSDCA Mars Fact Sheet reference ellipsoids, semiaxes in km.
 * Order: subplanetary, along orbit, polar. These are bulk shapes, not terrain models.
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html
 */
const MOON_AXES_KM: Readonly<Record<string, readonly [number, number, number]>> = {
  phobos: [13, 11.4, 9.1],
  deimos: [7.8, 6, 5.1],
}

/** Clone only irregular moons; preserve the selected tier's vertex count and UVs.
 * Local +X faces the parent, +Y is north, +Z lies along the orbit, matching main.ts.
 * Geometry deformation survives the renderer's per-frame uniform mesh radius scale.
 * Intersect each planetocentric map direction with the ellipsoid. Simple axis scaling
 * would shift the mapped longitudes/latitudes. Normals use the ellipsoid gradient.
 */
export function createMoonGeometry(id: string, radiusKm: number, sphere: BufferGeometry): BufferGeometry {
  const axes = Object.hasOwn(MOON_AXES_KM, id) ? MOON_AXES_KM[id] : undefined
  if (!axes) return sphere
  const geometry = sphere.clone(), p = geometry.getAttribute('position'), n = geometry.getAttribute('normal')
  const ax = axes[0] / radiusKm, ay = axes[2] / radiusKm, az = axes[1] / radiusKm
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const r = 1 / Math.sqrt((x / ax) ** 2 + (y / ay) ** 2 + (z / az) ** 2)
    p.setXYZ(i, x * r, y * r, z * r)
    const nx = x / ax ** 2, ny = y / ay ** 2, nz = z / az ** 2, length = Math.hypot(nx, ny, nz)
    n.setXYZ(i, nx / length, ny / length, nz / length)
  }
  p.needsUpdate = n.needsUpdate = true
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}

/** New assets keep previews inside the moon worker's texture ownership boundary. */
export function moonPreviewTexture(file: string): string | null {
  return /^moons\/(phobos|deimos|umbriel|titan-haze|neutral)\.webp$/.test(file) ? file.replace('moons/', 'moons/sm/') : null
}

/** Genuine LRO map detail, requested only for a focused cinematic Moon. */
export function moonDetailTexture(id: string, quality: string, metered: boolean, maxTextureSize: number): string | null {
  return id === 'moon' && quality === 'cinematic' && !metered && maxTextureSize >= 4096 ? 'moons/luna-4k.webp' : null
}
