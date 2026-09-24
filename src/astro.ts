// Pure astronomy math. Frames: J2000 ecliptic (x→vernal equinox, z→ecliptic north).
// Scene frame (three.js, Y up) = (x, z, -y) of ecliptic.
import { Quaternion, Vector3 } from 'three'

export const DEG = Math.PI / 180
export const AU = 149597870.7 // km
export const UNIT = 1e6 // km per scene unit
export const J2000 = 2451545.0
export const OBLIQ = 23.4392911 * DEG
export const GAUSS_K = 0.01720209895 // rad/day, n = k / a^1.5

export const toJD = (ms: number) => ms / 86400000 + 2440587.5
export const fromJD = (jd: number) => (jd - 2440587.5) * 86400000

export function eclToScene(x: number, y: number, z: number, out = new Vector3()) {
  return out.set(x, z, -y)
}

export function solveKepler(M: number, e: number) {
  M = ((M % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI // -π..π
  let E = e > 0.8 ? Math.PI * Math.sign(M) : M
  for (let k = 0; k < 30; k++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
    E -= d
    if (Math.abs(d) < 1e-12) break
  }
  return E
}

// Classical elements → ecliptic position (same unit as a). Angles in radians.
export function keplerPos(a: number, e: number, i: number, node: number, argp: number, M: number): [number, number, number] {
  const E = solveKepler(M, e)
  const xv = a * (Math.cos(E) - e)
  const yv = a * Math.sqrt(1 - e * e) * Math.sin(E)
  const cw = Math.cos(argp), sw = Math.sin(argp), cn = Math.cos(node), sn = Math.sin(node), ci = Math.cos(i), si = Math.sin(i)
  const xp = xv * cw - yv * sw, yp = xv * sw + yv * cw
  return [xp * cn - yp * sn * ci, xp * sn + yp * cn * ci, yp * si]
}

// JPL "Keplerian elements for approximate positions of the major planets" (Standish), 1800–2050.
// [a AU, e, I°, L°, ϖ°, Ω°] at J2000 and rates per Julian century.
export type PlanetEl = [number[], number[]]
export const PLANET_EL: Record<string, PlanetEl> = {
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418]],
  earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  mars: [[1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
  pluto: [[39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684], [-0.00031596, 0.0000517, 0.00004818, 145.20780515, -0.04062942, -0.01183482]],
}

/** Elements at date as [a AU, e, i, Ω, ω, M] (radians). */
export function planetElements(el: PlanetEl, jd: number) {
  const T = (jd - J2000) / 36525
  const [a, e, I, L, lp, node] = el[0].map((v, k) => v + el[1][k] * T)
  return [a, e, I * DEG, node * DEG, (lp - node) * DEG, (L - lp) * DEG]
}

/** Heliocentric ecliptic position in AU. */
export function planetPos(el: PlanetEl, jd: number) {
  const [a, e, i, n, w, M] = planetElements(el, jd)
  return keplerPos(a, e, i, n, w, M)
}

// Small bodies from JPL SBDB: [q AU, e, i°, Ω°, ω°, tp JD]
export type SmallEl = number[]
export function smallBodyElements(el: SmallEl, jd: number) {
  const [q, e, i, node, w, tp] = el
  const a = q / (1 - e)
  const M = (GAUSS_K / Math.pow(a, 1.5)) * (jd - tp)
  return [a, e, i * DEG, node * DEG, w * DEG, M]
}
export function smallBodyPos(el: SmallEl, jd: number) {
  const [a, e, i, n, w, M] = smallBodyElements(el, jd)
  return keplerPos(a, e, i, n, w, M)
}

/** Geocentric ecliptic Moon position in km (Astronomical Almanac low-precision series, ~0.3°). */
export function moonGeo(jd: number): [number, number, number] {
  const T = (jd - J2000) / 36525
  const s = (d: number) => Math.sin(d * DEG), c = (d: number) => Math.cos(d * DEG)
  const lam = 218.32 + 481267.881 * T + 6.29 * s(135.0 + 477198.87 * T) - 1.27 * s(259.3 - 413335.36 * T)
    + 0.66 * s(235.7 + 890534.22 * T) + 0.21 * s(269.9 + 954397.74 * T) - 0.19 * s(357.5 + 35999.05 * T) - 0.11 * s(186.5 + 966404.03 * T)
  const bet = 5.13 * s(93.3 + 483202.02 * T) + 0.28 * s(228.2 + 960400.89 * T) - 0.28 * s(318.3 + 6003.15 * T) - 0.17 * s(217.6 - 407332.21 * T)
  const par = 0.9508 + 0.0518 * c(135.0 + 477198.87 * T) + 0.0095 * c(259.3 - 413335.36 * T) + 0.0078 * c(235.7 + 890534.22 * T) + 0.0028 * c(269.9 + 954397.74 * T)
  const r = 6378.14 / Math.sin(par * DEG)
  // lam/bet are of-date; precess back to J2000 roughly (1.3970°/century in longitude).
  const l = (lam - 1.396971 * T) * DEG, b = bet * DEG
  return [r * Math.cos(b) * Math.cos(l), r * Math.cos(b) * Math.sin(l), r * Math.sin(b)]
}

/** Equatorial J2000 (TEME ≈) vector → ecliptic. */
export function eqToEcl(x: number, y: number, z: number): [number, number, number] {
  const c = Math.cos(OBLIQ), s = Math.sin(OBLIQ)
  return [x, y * c + z * s, -y * s + z * c]
}

const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1)
const qa = new Quaternion(), qb = new Quaternion()
/**
 * Body orientation from IAU pole (α0, δ0) and prime meridian W (degrees).
 * Mesh convention: +Y = north pole, +X = prime meridian (three.js SphereGeometry u=0.5).
 * scene = Rx(-90°-ε)·Rz(α0+90°)·Rx(90°-δ0)·Rz(W)·Rx(90°)·mesh
 */
export function iauQuat(ra: number, dec: number, W: number, out = new Quaternion()) {
  out.setFromAxisAngle(X, -Math.PI / 2 - OBLIQ)
  out.multiply(qa.setFromAxisAngle(Z, (ra + 90) * DEG))
  out.multiply(qa.setFromAxisAngle(X, (90 - dec) * DEG))
  out.multiply(qa.setFromAxisAngle(Z, W * DEG))
  return out.multiply(qb.setFromAxisAngle(X, Math.PI / 2))
}

// Galactic → equatorial J2000 (transpose of the standard eq→gal matrix), row-major.
export const GAL_TO_EQ = [
  -0.0548755604, 0.4941094279, -0.867666149,
  -0.8734370902, -0.44482963, -0.1980763734,
  -0.4838350155, 0.7469822445, 0.4559837762,
]

/** Sun's velocity around the Galactic centre, J2000 equatorial km/s.
 *  Circular 232.8 km/s + peculiar (U,V,W) = (11.1, 12.24, 7.25) km/s (Schönrich et al. 2010). */
export function sunGalacticVelocityEq(): [number, number, number] {
  const [U, V, W] = [11.1, 245.04, 7.25], g = GAL_TO_EQ
  return [g[0] * U + g[1] * V + g[2] * W, g[3] * U + g[4] * V + g[5] * W, g[6] * U + g[7] * V + g[8] * W]
}
