/** Selected main rings; radii/widths in km, optical depths from NASA/PDS tables.
 * Circular, azimuthally averaged illustrations: no reconstruction of live arcs,
 * eccentricity, vertical halo or the faint outer Uranian rings.
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranringfact.html
 * https://pds-rings.seti.org/neptune/neptune_rings_table.html
 * https://pds-rings.seti.org/jupiter/jupiter_rings_table.html
 */
type Band = { radius: number; width: number; tau: number }
type RingSystem = { bounds: readonly [number, number]; color: readonly [number, number, number]; bands: readonly Band[] }
export const PLANET_RINGS: Readonly<Record<string, RingSystem>> = {
  jupiter: { bounds: [100000, 129100], color: [.12, .10, .08], bands: [
    { radius: 111200, width: 22400, tau: 1e-6 }, { radius: 125750, width: 6700, tau: 8e-6 },
  ] },
  uranus: { bounds: [41500, 51400], color: [.11, .105, .10], bands: [
    { radius: 41837, width: 1.5, tau: .3 }, { radius: 42234, width: 2, tau: .5 },
    { radius: 42571, width: 2, tau: .3 }, { radius: 44718, width: 7, tau: .4 },
    { radius: 45661, width: 8, tau: .3 }, { radius: 47176, width: 1.6, tau: .4 },
    { radius: 47627, width: 2.5, tau: .3 }, { radius: 48300, width: 5, tau: .5 },
    { radius: 50024, width: 2, tau: .1 }, { radius: 51149, width: 58, tau: 1.4 },
  ] },
  neptune: { bounds: [41000, 63100], color: [.10, .095, .085], bands: [
    { radius: 42000, width: 2000, tau: 1e-4 }, { radius: 53200, width: 50, tau: .003 },
    { radius: 55200, width: 4000, tau: 1e-4 }, { radius: 62933, width: 15, tau: .003 },
  ] },
}

/** Area-average each texel, preserving thin rings instead of widening them for visibility. */
export function ringTextureData(id: string, width = 4096): Float32Array {
  const system = Object.hasOwn(PLANET_RINGS, id) ? PLANET_RINGS[id] : null
  if (!system || !Number.isInteger(width) || width < 1) throw new RangeError('Invalid ring texture')
  const data = new Float32Array(width * 4), [inner, outer] = system.bounds
  const step = (outer - inner) / width
  for (let i = 0; i < width; i++) {
    const lo = inner + i * step, hi = lo + step
    let opacity = 0
    for (const b of system.bands) {
      const overlap = Math.max(0, Math.min(hi, b.radius + b.width / 2) - Math.max(lo, b.radius - b.width / 2))
      opacity += overlap / step * -Math.expm1(-b.tau)
    }
    data.set([...system.color, Math.min(1, opacity)], i * 4)
  }
  return data
}
