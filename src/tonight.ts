// What's up tonight from a place: when the Sun sets and the sky gets dark, and when the Moon, the naked-eye planets and
// the best deep-sky objects stand high enough to see. Same ephemeris as the 3D view; altitudes sampled every 5 minutes,
// edges interpolated (good to about a minute). ponytail: no topocentric Moon parallax (≤ 1°), fine for "when can I see it".
import { PLANET_EL, planetPos, moonGeo, eqToEcl, toJD, J2000, OBLIQ, DEG } from './astro.ts'
import { NEBULAE, GALAXIES } from './deepsky.ts'

type V = [number, number, number] | number[]
/** Something in the sky: a Solar System body id, or fixed J2000 RA/Dec in degrees. */
export type Src = string | [number, number]

function geoEcl(id: string, jd: number): V {
  if (id === 'moon') return moonGeo(jd)
  const e = planetPos(PLANET_EL.earth, jd)
  if (id === 'sun') return [-e[0], -e[1], -e[2]]
  const p = planetPos(PLANET_EL[id], jd)
  return [p[0] - e[0], p[1] - e[1], p[2] - e[2]]
}
/** J2000 ecliptic vector → RA/Dec of date (radians), precessed in longitude so it matches sidereal time of date. */
function raDec(v: V, jd: number): [number, number] {
  const p = 1.396971 * DEG * ((jd - J2000) / 36525), c = Math.cos(p), s = Math.sin(p)
  const x = v[0] * c - v[1] * s, y = v[0] * s + v[1] * c, z = v[2]
  const ce = Math.cos(OBLIQ), se = Math.sin(OBLIQ), ye = y * ce - z * se, ze = y * se + z * ce
  return [Math.atan2(ye, x), Math.atan2(ze, Math.hypot(x, ye))]
}
const eclOf = (ra: number, dec: number) => eqToEcl(Math.cos(dec * DEG) * Math.cos(ra * DEG), Math.cos(dec * DEG) * Math.sin(ra * DEG), Math.sin(dec * DEG))
/** Altitude and azimuth (degrees; azimuth from north through east) of a source at time ms. */
export function altAz(src: Src, lat: number, lon: number, ms: number): [number, number] {
  const jd = toJD(ms)
  return horizon(raDec(typeof src === 'string' ? geoEcl(src, jd) : eclOf(src[0], src[1]), jd), lat, lon, jd)
}
/** Altitude and azimuth of a point on the ecliptic of date (longitude in degrees, as the birth chart's AC and MC). */
export function eclAltAz(l: number, lat: number, lon: number, ms: number): [number, number] {
  const jd = toJD(ms), a = (l - 1.396971 * ((jd - J2000) / 36525)) * DEG // back to J2000; raDec precesses it again
  return horizon(raDec([Math.cos(a), Math.sin(a), 0], jd), lat, lon, jd)
}
function horizon([ra, dec]: [number, number], lat: number, lon: number, jd: number): [number, number] {
  const lst = (280.46061837 + 360.98564736629 * (jd - J2000) + lon) * DEG, H = lst - ra, f = lat * DEG
  const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H))
  const az = Math.atan2(-Math.sin(H) * Math.cos(dec), Math.cos(f) * Math.sin(dec) - Math.sin(f) * Math.cos(dec) * Math.cos(H))
  return [alt / DEG, ((az / DEG) % 360 + 360) % 360]
}

const STEP = 5 * 60e3
/** Intervals in [from, to] where f > 0, sampled every 5 min with edges interpolated. */
export function runs(f: (ms: number) => number, from: number, to: number): [number, number][] {
  const out: [number, number][] = []
  let t = from, v = f(t), start = v > 0 ? t : NaN
  while (t < to) {
    const t2 = Math.min(t + STEP, to), v2 = f(t2), x = t + ((t2 - t) * v) / (v - v2)
    if (v <= 0 && v2 > 0) start = x
    if (v > 0 && v2 <= 0) out.push([start, x])
    t = t2; v = v2
  }
  if (v > 0) out.push([start, to])
  return out
}

/** Where the Sun's disc touches the horizon, with refraction; the Moon's parallax lifts its line; points of light at −0.57°. */
const H0: Record<string, number> = { sun: -0.833, moon: 0.125 }
export interface Seen { from: number; to: number; best: number; alt: number; az: number }
/** The longest stretch of `win` where src is above minAlt while the Sun is below sunMax; its highest moment. */
function seen(src: Src, lat: number, lon: number, win: [number, number], minAlt: number, sunMax: number): Seen | null {
  const r = runs((t) => Math.min(altAz(src, lat, lon, t)[0] - minAlt, sunMax - altAz('sun', lat, lon, t)[0]), win[0], win[1])
  if (!r.length) return null
  const [from, to] = r.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a))
  let best = from, top = -90
  for (let t = from; t <= to; t += STEP) { const a = altAz(src, lat, lon, t)[0]; if (a > top) { top = a; best = t } }
  const [alt, az] = altAz(src, lat, lon, best)
  return { from, to, best, alt, az }
}

/** Apparent magnitude: V(1,0) + 5 log(r·Δ) + a polynomial in the phase angle (Explanatory Supplement, 1992); Saturn's rings left out. */
const MAG: Record<string, number[]> = {
  mercury: [-0.42, 0.038, -0.000273, 0.000002], venus: [-4.4, 0.0009, 0.000239, -0.00000065], mars: [-1.52, 0.016], jupiter: [-9.4, 0.005],
  saturn: [-8.88], uranus: [-7.19], neptune: [-6.87],
}
export function planetMag(id: string, jd: number) {
  const h = planetPos(PLANET_EL[id], jd), e = planetPos(PLANET_EL.earth, jd)
  const r = Math.hypot(...h), d = Math.hypot(h[0] - e[0], h[1] - e[1], h[2] - e[2]), R = Math.hypot(...e)
  const a = Math.acos(Math.min(1, Math.max(-1, (r * r + d * d - R * R) / (2 * r * d)))) / DEG, [V, ...k] = MAG[id]
  return V + 5 * Math.log10(r * d) + k.reduce((s, c, i) => s + c * a ** (i + 1), 0)
}
const NAKED = ['mercury', 'venus', 'mars', 'jupiter', 'saturn']
/** Showpieces and their visual magnitudes (< 5 naked eye, < 7 binoculars, else a telescope). */
const SHOWPIECES: [string, number][] = [
  ['lmc', 0.9], ['carina', 1], ['m45', 1.6], ['smc', 2.7], ['m31', 3.4], ['m42', 4], ['m24', 4.6], ['m8', 6], ['m17', 6], ['m16', 6.4], ['helix', 7.3], ['m54', 7.6], ['m1', 8.4], ['m57', 8.8],
]
const DEEP = [...NEBULAE, ...GALAXIES]

export interface Tonight {
  night: [number, number] | null // sunset → sunrise (null: the Sun never sets)
  dark: [number, number] | null // Sun more than 18° down (null: the sky never gets fully dark)
  moon: (Seen & { lit: number }) | null
  planets: (Seen & { id: string; mag: number })[]
  deep: (Seen & { id: string; mag: number })[]
}
export function tonight(lat: number, lon: number, ms: number): Tonight {
  const below = runs((t) => H0.sun - altAz('sun', lat, lon, t)[0], ms, ms + 36 * 3600e3)[0]
  const empty = { night: null, dark: null, moon: null, planets: [], deep: [] }
  if (!below) return empty
  const night: [number, number] = [below[0], Math.min(below[1], below[0] + 24 * 3600e3)]
  const dark = runs((t) => -18 - altAz('sun', lat, lon, t)[0], night[0], night[1])[0] ?? null
  const m = seen('moon', lat, lon, night, H0.moon, H0.sun)
  let moon: Tonight['moon'] = null
  if (m) {
    const jd = toJD(m.best), mv = geoEcl('moon', jd), sv = geoEcl('sun', jd)
    const cos = (mv[0] * sv[0] + mv[1] * sv[1] + mv[2] * sv[2]) / (Math.hypot(...mv) * Math.hypot(...sv))
    moon = { ...m, lit: (1 - cos) / 2 } // elongation from the Sun → lit fraction
  }
  const planets = NAKED.flatMap((id) => {
    const s = seen(id, lat, lon, night, 5, -6) // planets show in twilight
    return s ? [{ ...s, id, mag: planetMag(id, toJD(s.best)) }] : []
  }).sort((a, b) => a.mag - b.mag)
  const deep = SHOWPIECES.flatMap(([id, mag]) => {
    const d = DEEP.find((x) => x.id === id)
    const s = d && seen([d.ra, d.dec], lat, lon, night, 15, dark ? -18 : -12)
    return s ? [{ ...s, id, mag }] : []
  })
  return { night, dark, moon, planets, deep }
}
