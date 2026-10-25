export type ImpactSurface = 'rock' | 'water' | 'atmosphere'
const DEG = Math.PI / 180
const coordinates = (latitude: number, longitude: number): void => {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) throw new RangeError('Invalid impact coordinates.')
}

/** The planet texture has north at +Y, longitude zero at +X, east towards -Z. */
export function normalAtSite(latitude: number, longitude: number): [number, number, number] {
  coordinates(latitude, longitude)
  const lat = latitude * DEG, lon = longitude * DEG
  return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)]
}

export function siteAtNormal(normal: readonly number[]): { latitudeDeg: number; longitudeDeg: number } {
  if (normal.length !== 3 || !normal.every(Number.isFinite)) throw new RangeError('Invalid surface normal.')
  const length = Math.hypot(...normal)
  if (length === 0) throw new RangeError('Surface normal cannot be zero.')
  return { latitudeDeg: Math.asin(Math.max(-1, Math.min(1, normal[1] / length))) / DEG, longitudeDeg: Math.atan2(-normal[2], normal[0]) / DEG }
}

/** An orthonormal contact frame, including at either pole; azimuth 0° is north, 90° east. */
export function siteBasis(latitude: number, longitude: number, azimuth: number) {
  const normal = normalAtSite(latitude, longitude)
  if (!Number.isFinite(azimuth) || Math.abs(azimuth) > 180) throw new RangeError('Invalid approach azimuth.')
  const lat = latitude * DEG, lon = longitude * DEG, a = azimuth * DEG
  const north = [-Math.sin(lat) * Math.cos(lon), Math.cos(lat), Math.sin(lat) * Math.sin(lon)]
  const east = [-Math.sin(lon), 0, -Math.cos(lon)]
  const tangent = north.map((x, i) => x * Math.cos(a) + east[i] * Math.sin(a))
  const [x, y, z] = normal, [tx, ty, tz] = tangent
  return { normal, tangent, bitangent: [y * tz - z * ty, z * tx - x * tz, x * ty - y * tx] }
}

export function sampleWaterMask(mask: { width: number; height: number; data: Uint8ClampedArray }, latitude: number, longitude: number): boolean {
  coordinates(latitude, longitude)
  const { width, height, data } = mask
  if (width < 1 || height < 1 || data.length < width * height * 4) throw new RangeError('Invalid ocean mask.')
  const x = ((Math.floor((longitude / 360 + .5) * width) % width) + width) % width
  const y = Math.min(height - 1, Math.max(0, Math.floor((.5 - latitude / 180) * height)))
  return data[(y * width + x) * 4] > 127
}
