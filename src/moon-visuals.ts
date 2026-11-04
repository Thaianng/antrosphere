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

/** Measured shape models: planetocentric radius grids (uint16 metres, rows south→north, columns 0→360°E at cell centres).
 * Phobos: Willner et al. 2014 (DLR), NAIF DSK phobos_2014_09_22.bds, sampled at 0.5° by ray casting. */
export const MOON_SHAPE_URL: Readonly<Record<string, string>> = { phobos: 'textures/moons/phobos-radius.bin' }
export type MoonShape = { radii: Uint16Array; width: number; height: number }
export function moonShape(buffer: ArrayBuffer): MoonShape {
  const radii = new Uint16Array(buffer), width = Math.round(Math.sqrt(radii.length * 2))
  return { radii, width, height: radii.length / width }
}
/** Body-fixed radius (km) toward a body-frame direction, bilinear over the grid. */
export function shapeRadius(shape: MoonShape, x: number, y: number, z: number): number {
  const { radii, width: W, height: H } = shape, r = Math.hypot(x, y, z)
  const u = ((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1) * W - .5, v = (Math.asin(z / r) / Math.PI + .5) * H - .5
  const i = Math.floor(u), j = Math.max(0, Math.min(H - 2, Math.floor(v))), fu = u - i, fv = Math.max(0, Math.min(1, v - j))
  const at = (a: number, b: number) => radii[b * W + ((a % W) + W) % W] / 1000
  return (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv
}
/** Same contract as createMoonGeometry, but each vertex moves to the measured surface along its own direction.
 * Local +X faces the parent (0°E), +Y north, +Z along the orbit (the leading apex, 270°E). */
export function createShapedMoonGeometry(shape: MoonShape, radiusKm: number, sphere: BufferGeometry): BufferGeometry {
  const geometry = sphere.clone(), p = geometry.getAttribute('position'), n = geometry.getAttribute('normal')
  const surface = (x: number, y: number, z: number): [number, number, number] => {
    const k = shapeRadius(shape, x, -z, y) / radiusKm / Math.hypot(x, y, z); return [x * k, y * k, z * k]
  }
  // Normals from the field itself (not computeVertexNormals), so the UV seam and the poles stay smooth.
  const e = .004
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = surface(x, y, z)
    const ax = Math.abs(y) < .9 ? [0, 1, 0] : [1, 0, 0]
    const t1 = [ax[1] * z - ax[2] * y, ax[2] * x - ax[0] * z, ax[0] * y - ax[1] * x], t2 = [y * t1[2] - z * t1[1], z * t1[0] - x * t1[2], x * t1[1] - y * t1[0]]
    const a = surface(x + t1[0] * e, y + t1[1] * e, z + t1[2] * e), b = surface(x - t1[0] * e, y - t1[1] * e, z - t1[2] * e)
    const c = surface(x + t2[0] * e, y + t2[1] * e, z + t2[2] * e), d = surface(x - t2[0] * e, y - t2[1] * e, z - t2[2] * e)
    const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]
    let nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]
    if (nx * x + ny * y + nz * z < 0) { nx = -nx; ny = -ny; nz = -nz }
    const l = Math.hypot(nx, ny, nz) || 1
    p.setXYZ(i, ...s); n.setXYZ(i, nx / l, ny / l, nz / l)
  }
  p.needsUpdate = n.needsUpdate = true
  geometry.computeBoundingBox(); geometry.computeBoundingSphere()
  return geometry
}

/** New assets keep previews inside the moon worker's texture ownership boundary. */
export function moonPreviewTexture(file: string): string | null {
  return /^moons\/(phobos|deimos|umbriel|titan-haze|neutral)\.webp$/.test(file) ? file.replace('moons/', 'moons/sm/') : null
}

/** Genuine LRO map detail, requested only for a focused cinematic Moon. */
export function moonDetailTexture(id: string, quality: string, metered: boolean, maxTextureSize: number): string | null {
  if (id !== 'moon' || quality !== 'cinematic' || metered) return null
  return maxTextureSize >= 8192 ? 'moons/luna-8k.webp' : maxTextureSize >= 4096 ? 'moons/luna-4k.webp' : null
}
/** The 8K map falls back to the 4K one if it fails to load. */
export const MOON_DETAIL_FALLBACKS: Readonly<Record<string, readonly string[]>> = { 'moons/luna-8k.webp': ['moons/luna-4k.webp'] }
