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

// Meeus, Astronomical Algorithms ch. 47 (ELP-2000/82 truncated): ~10" in longitude, good enough to put an
// eclipse shadow on the right country. Rows: D, M, M', F, Σl (1e-6°), Σr (1e-3 km) / Σb (1e-6°).
const MOON_LR = [
  [0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],[0,1,0,0,-185116,48888],
  [0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],[2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],
  [0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],[0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],
  [0,0,1,-2,10980,79661],[4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],
  [2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],[2,0,2,0,3994,-10445],
  [4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],[2,0,-1,2,-2602,0],[2,-1,-2,0,2390,10056],
  [1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884],[0,1,2,0,-2120,5751],[0,2,0,0,-2069,0],[2,-2,-1,0,2048,-4950],
  [2,0,1,-2,-1773,4130],[2,0,0,2,-1595,0],[4,-1,-1,0,1215,-3958],[0,0,2,2,-1110,0],[3,0,-1,0,-892,3258],
  [2,1,1,0,-810,2616],[4,-1,-2,0,759,-1897],[0,2,-1,0,-713,-2117],[2,2,-1,0,-700,2354],[2,1,-2,0,691,0],
  [2,-1,0,-2,596,0],[4,0,1,0,549,-1423],[0,0,4,0,537,-1117],[4,-1,0,0,520,-1571],[1,0,-2,0,-487,-1739],
  [2,1,0,-2,-399,0],[0,0,2,-2,-381,-4421],[1,1,1,0,351,0],[3,0,-2,0,-340,0],[4,0,-3,0,330,0],
  [2,-1,2,0,327,0],[0,2,1,0,-323,1165],[1,1,-1,0,299,0],[2,0,3,0,294,0],[2,0,-1,-2,0,8752],
]
const MOON_B = [
  [0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],
  [2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],
  [2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],[2,-1,-1,-1,2065],[0,1,-1,-1,-1870],
  [4,0,-1,-1,1828],[0,1,0,1,-1794],[0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],
  [0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],[4,0,0,-1,1021],[4,0,-1,1,833],
  [0,0,1,-3,777],[4,0,-2,1,671],[2,0,0,-3,607],[2,0,2,-1,596],[2,-1,1,-1,491],[2,0,-2,1,-451],
  [0,0,3,-1,439],[2,0,2,1,422],[2,0,-3,-1,421],[2,1,-1,1,-366],[2,1,0,1,-351],[4,0,0,1,331],
  [2,-1,1,1,315],[2,-2,0,-1,302],[0,0,1,3,-283],[2,1,1,-1,-229],[1,1,0,-1,223],[1,1,0,1,223],
  [0,1,-2,-1,-220],[2,1,-1,-1,-220],[1,0,1,1,-185],[2,-1,-2,-1,181],[0,1,2,1,-177],[4,0,-2,-1,176],
  [4,-1,-1,-1,166],[1,0,1,-1,-164],[4,0,1,-1,132],[1,0,-1,-1,-119],[4,-1,0,-1,115],[2,-2,0,1,107],
]
const DELTA_T = 69 / 86400 // TT − UT in days (~69 s in the 2020s); the Moon moves its own width in an hour
/** Geocentric ecliptic (J2000) Moon position in km. */
export function moonGeo(jd: number): [number, number, number] {
  const T = (jd + DELTA_T - J2000) / 36525, T2 = T * T, T3 = T2 * T, T4 = T3 * T
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000
  const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.29 * T, A3 = 313.45 + 481266.484 * T
  const E = 1 - 0.002516 * T - 0.0000074 * T2
  const s = (d: number) => Math.sin(d * DEG), c = (d: number) => Math.cos(d * DEG)
  let sl = 0, sr = 0, sb = 0
  for (const [d, m, mp, f, l, r] of MOON_LR) {
    const arg = d * D + m * M + mp * Mp + f * F, e = m ? Math.pow(E, Math.abs(m)) : 1
    sl += l * e * s(arg); sr += r * e * c(arg)
  }
  for (const [d, m, mp, f, b] of MOON_B) sb += b * (m ? Math.pow(E, Math.abs(m)) : 1) * s(d * D + m * M + mp * Mp + f * F)
  sl += 3958 * s(A1) + 1962 * s(Lp - F) + 318 * s(A2)
  sb += -2235 * s(Lp) + 382 * s(A3) + 175 * s(A1 - F) + 175 * s(A1 + F) + 127 * s(Lp - Mp) - 115 * s(Lp + Mp)
  const r = 385000.56 + sr / 1000
  // λ is referred to the mean equinox of date; precess back to J2000 (5029.0966"/century in longitude).
  const l = (Lp + sl / 1e6 - 1.396971 * T) * DEG, b = (sb / 1e6) * DEG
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
