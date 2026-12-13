// Chandrayaan-3, the numbers (chandrayaan3-shared/FACTS.md). Clock: seconds after launch, 14/07/2023 09:05:17 UTC.
//  - the separation in lunar orbit, 17/08 07:45 UTC [S], ~153 x 163 km [S];
//  - the powered descent 23/08 from 30 km at 1,680 m/s [S] to touchdown 12:32:50 UTC [S GCAT]: the anchors of FACTS
//    §3.1 (rough braking to 7.42 km / 358 m/s at PD+690 s, the 10 s attitude hold, fine braking to 800 m above the site
//    at PD+875 s, 2 engines off, the 150 m hover, the 60 m retarget point, −1 m/s from 10 m) with the model rows of §3.2
//    between them (MODEL: cubic Hermite on altitude/speed);
//  - the surface: the ramp and the roll-out on the night of 23→24/08 [S], ChaSTE, ILSA and RAMBHA out on 24/08 [S],
//    the drives (8 m the first day, the 4 m crater 3 m ahead on 27/08, LIBS sulphur 28/08, parked 02/09 after ~103 m
//    [S]); the times inside each day are MODEL;
//  - the hop 03/09: up ~40 cm, across 30–40 cm [S], 5 s (MODEL); the lander's sleep 04/09 02:30 UTC [S]; sunset ~16 UTC [D].
const D2R = Math.PI / 180;
export const RM = 1737400;
export const RE = 6378137;
const GM_M = 4902.8e9;
const GL = GM_M / (RM * RM); // 1.624 m/s^2
export const T0 = Date.UTC(2023, 6, 14, 9, 5, 17) / 1000;
const at = (mo, d, h, m, s = 0) => Date.UTC(2023, mo - 1, d, h, m, s) / 1000 - T0;
export const T = {
  loi: at(8, 5, 13, 42), // [S]
  sep: at(8, 17, 7, 45), // [S]
  pdi: at(8, 23, 12, 14, 59), // [D] = touchdown − 1,071 s
  td: at(8, 23, 12, 32, 50), // [S GCAT]
  ramp: at(8, 23, 21, 0), // MODEL (night of 23→24 Aug [S])
  roll: at(8, 23, 23, 0), // MODEL
  chaste: at(8, 24, 3, 0), // [S day] arm out; the probe goes in over an hour (MODEL)
  ilsa: at(8, 24, 6, 0), // [S day]
  rambha: at(8, 24, 7, 0), // [S day]
  drive0: at(8, 24, 9, 0), // MODEL
  day1: at(8, 25, 18, 0), // ~8 m by then [S]
  crater: at(8, 27, 6, 0), // [S day] the 4 m crater 3 m ahead
  libs: at(8, 28, 12, 0), // [S day] sulphur
  park: at(8, 31, 18, 0), // the rover parks on 2 Sep [S]; the drive ends earlier (MODEL)
  sleepR: at(9, 2, 12, 0), // [S day] the rover sleeps
  fold: at(9, 3, 4, 0), // MODEL: ramp, ChaSTE, ILSA folded
  hop: at(9, 3, 6, 0), // [S day] MODEL hour
  redeploy: at(9, 3, 8, 0), // MODEL
  sleep: at(9, 4, 2, 30), // [S]
  sunset: at(9, 4, 15, 40), // [D]
};
export const SITE = {lat: -69.37356, lon: 32.31975, elev: 532}; // [S]
export const HEADING = 180; // the approach from the north along 32.3°E (MODEL)
export const SAMPLE = {}; // (no sample return)
export const HOP = {up: 0.4, across: 0.35, dur: 5}; // [S 40 cm / 30–40 cm, M 5 s]
export const RAMP_DUR = 900; // s, the ramp unfolds (MODEL)
export const ROLL_DUR = 1500; // s, bay → ramp foot at ~2 mm/s (MODEL; 1 cm/s on the ground [S])
export const TRAVERSE = 103; // m [S ~103]

// ------------------------------------------------------------ directions in the site frame (x west, y up, z north)
export const dirAzEl = (A, e, out = [0, 0, 0]) => {
  out[0] = -Math.sin(A * D2R) * Math.cos(e * D2R);
  out[1] = Math.sin(e * D2R);
  out[2] = Math.cos(A * D2R) * Math.cos(e * D2R);
  return out;
};
// the Sun from the site latitude, the Sun's latitude in the site's frame (+1.2°, so the noon maximum is 19.4° [D SKY])
// and the local hour angle; local noon 28/08 13:00 UTC [D SKY]. Check: touchdown → el 8.6°, az 62° [D SKY].
const PHI = SITE.lat * D2R;
const DEC = 1.2 * D2R;
const NOON = at(8, 28, 13, 0);
const SYNODIC = 29.530589 * 86400;
export function sunAzEl(t) {
  const H = ((t - NOON) / SYNODIC) * 2 * Math.PI;
  const east = -Math.cos(DEC) * Math.sin(H);
  const north = Math.cos(PHI) * Math.sin(DEC) - Math.sin(PHI) * Math.cos(DEC) * Math.cos(H);
  const up = Math.sin(PHI) * Math.sin(DEC) + Math.cos(PHI) * Math.cos(DEC) * Math.cos(H);
  return {az: ((Math.atan2(east, north) / D2R) + 360) % 360, el: Math.asin(Math.max(-1, Math.min(1, up))) / D2R};
}
// the Earth low in the NW: 13° up at touchdown, 17–20° by the end of the day (libration) [D SKY]
export function earthAzEl(t) {
  const k = Math.min(1, Math.max(0, (t - T.td) / (12 * 86400)));
  return {az: 319, el: 13 + 6 * k};
}
export function skyAt(t) {
  const s = sunAzEl(t);
  const e = earthAzEl(t);
  return {sun: dirAzEl(s.az, s.el), sunEl: s.el, sunAz: s.az, earth: dirAzEl(e.az, e.el), earthEl: e.el, earthR: Math.asin(RE / 380e6)};
}

// ------------------------------------------------------------ the Sun and the Moon from the Earth (Almanac low precision)
const jd = (t) => (T0 + t) / 86400 + 2440587.5;
const eqOf = (lam, bet, eps) => [Math.cos(bet) * Math.cos(lam), Math.cos(eps) * Math.cos(bet) * Math.sin(lam) - Math.sin(eps) * Math.sin(bet), Math.sin(eps) * Math.cos(bet) * Math.sin(lam) + Math.cos(eps) * Math.sin(bet)];
export function sunEci(t) {
  const d = jd(t) - 2451545.0;
  const L = ((280.46 + 0.9856474 * d) % 360) * D2R;
  const g = ((357.528 + 0.9856003 * d) % 360) * D2R;
  const lam = L + 1.915 * D2R * Math.sin(g) + 0.02 * D2R * Math.sin(2 * g);
  return eqOf(lam, 0, (23.439 - 4e-7 * d) * D2R);
}
export function moonEci(t) {
  const d = jd(t) - 2451545.0;
  const Tc = d / 36525;
  const s = (a, b) => Math.sin((a + b * Tc) * D2R);
  const lam = (218.32 + 481267.881 * Tc + 6.29 * s(135.0, 477198.87) - 1.27 * s(259.3, -413335.36) + 0.66 * s(235.7, 890534.22) + 0.21 * s(269.9, 954397.74) - 0.19 * s(357.5, 35999.05) - 0.11 * s(186.5, 966404.03)) * D2R;
  const bet = (5.13 * s(93.3, 483202.02) + 0.28 * s(228.2, 960400.89) - 0.28 * s(318.3, 6003.15) - 0.17 * s(217.6, -407332.21)) * D2R;
  return eqOf(lam, bet, (23.439 - 4e-7 * d) * D2R);
}
export const gmst = (t) => (((280.46061837 + 360.98564736629 * (jd(t) - 2451545.0)) % 360) + 360) % 360;
const v3 = {
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]);
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
};
const triad = (a, b) => {
  const t1 = v3.norm(a);
  const t2 = v3.norm(v3.cross(a, b));
  return [t1, t2, v3.cross(t1, t2)];
};
/** row-major 3x3: the site frame -> the Earth's body frame (x to 0° lon, z north), TRIAD on the Earth + Sun directions */
export function earthBodyFromSite(t) {
  const sky = skyAt(t);
  const m = moonEci(t);
  const Ei = [-m[0], -m[1], -m[2]];
  const Si = sunEci(t);
  const [a1, a2, a3] = triad(sky.earth, sky.sun);
  const [b1, b2, b3] = triad(Ei, Si);
  const R = [0, 1, 2].map((i) => [0, 1, 2].map((j) => b1[i] * a1[j] + b2[i] * a2[j] + b3[i] * a3[j]));
  const g = gmst(t) * D2R;
  const c = Math.cos(g);
  const s = Math.sin(g);
  const J = [0, 1, 2];
  return [...J.map((j) => c * R[0][j] + s * R[1][j]), ...J.map((j) => -s * R[0][j] + c * R[1][j]), ...J.map((j) => R[2][j])];
}
/** the sub-Moon point on the Earth (the middle of the face the lander sees) */
export function subMoon(t) {
  const m = moonEci(t);
  const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
  return {lat: Math.asin(m[2]) / D2R, lon: wrap(Math.atan2(m[1], m[0]) / D2R - gmst(t))};
}

// ------------------------------------------------------------ the descent (seconds from PDI): FACTS §3.2
// [PD+ s, h (m above the site), x (m flown), vh, vv, mass kg, thrust N, tilt deg, engines]
const SITE_H = 500; // m: the §3 altitudes (above the mean radius) minus the site's height, so PD+875 = 800 m AGL [S]
const ROWS = [
  [0, 30000, 0, 1680, 0, 1729, 2916, 88.8, 4],
  [60, 30060, 96e3, 1577, 1.3, 1671, 2916, 85.2, 4],
  [120, 30070, 186e3, 1471, -1.8, 1614, 2916, 81.7, 4],
  [180, 29780, 270e3, 1363, -8.3, 1556, 2916, 78.1, 4],
  [240, 29020, 347e3, 1252, -17.2, 1499, 2916, 74.5, 4],
  [300, 27690, 417e3, 1140, -27.5, 1441, 2916, 70.9, 4],
  [360, 25720, 481e3, 1025, -38.0, 1384, 2916, 67.4, 4],
  [420, 23140, 539e3, 909, -48.0, 1326, 2916, 64.3, 4],
  [480, 20000, 589e3, 790, -56.4, 1269, 2916, 61.1, 4],
  [540, 16430, 632e3, 670, -61.9, 1211, 2916, 57.9, 4],
  [600, 12650, 669e3, 548, -62.9, 1153, 2916, 54.8, 4],
  [660, 9000, 698e3, 425, -57.7, 1096, 2916, 51.6, 4],
  [690, 7420, 713.5e3, 358, -61, 1063, 2960, 50, 4],
  [700, 6800, 716.9e3, 336, -59, 1063, 2938, 50, 4],
  [725, 5390, 721.3e3, 290, -54.0, 1040, 2537, 43, 4],
  [750, 4110, 728.0e3, 248, -48.1, 1019, 2638, 44, 4],
  [775, 3010, 733.6e3, 198, -39.6, 997, 2935, 47, 4],
  [800, 2150, 737.9e3, 140, -28.4, 972, 3120, 50, 4],
  [825, 1600, 740.6e3, 77, -15.9, 946, 3046, 49, 4],
  [850, 1340, 741.8e3, 24, -4.9, 922, 2405, 41, 4],
  [862.5, 1310, 741.98e3, 6.5, -1.4, 912, 1897, 29, 4],
  [875, 1300, 742.0e3, 0, 0, 904, 1465, 0, 2],
].map((r) => [r[0], r[1] - SITE_H, ...r.slice(2)]);
// the terminal phase above the local ground [S altitudes + hovers, M times]; the retarget shifts 30 m (MODEL)
const RETARGET = 30;
const X_END = 742.0e3;
ROWS.push(
  [887, 800, X_END, 0, 0, 898, 1455, 0, 2],
  [907, 700, X_END, 0, -10, 889, 1450, 0, 2],
  [952, 250, X_END, 0, -10, 868, 1410, 0, 2],
  [972, 150, X_END, 0, 0, 858, 1390, 0, 2],
  [994, 150, X_END, 0, 0, 848, 1380, 0, 2],
  [1024, 60, X_END + RETARGET, 0, 0, 834, 1350, 0, 2],
  [1061, 10, X_END + RETARGET, 0, -1, 816, 1320, 0, 2],
  [1071, 0, X_END + RETARGET, 0, -1, 805, 1320, 0, 2],
);
export const RANGE = X_END + RETARGET;
export const PD = {brakeEnd: 690, hold: 700, fineEnd: 875, twoOff: 875, hover150: 972, retarget: 994, at60: 1024, at10: 1061, td: 1071};
const herm = (u, p0, p1, m0, m1, D) => {
  const u2 = u * u;
  const u3 = u2 * u;
  return p0 * (2 * u3 - 3 * u2 + 1) + p1 * (-2 * u3 + 3 * u2) + m0 * D * (u3 - 2 * u2 + u) + m1 * D * (u3 - u2);
};
/** {h (m above the site), vv (up +), vh, x (m still to go), m, thrust (N), pitch (rad from vertical), engines, phase} */
export function descentAt(t) {
  const tau = t - T.pdi;
  if (tau <= 0) return {h: ROWS[0][1], vv: 0, vh: ROWS[0][3], x: RANGE - ROWS[0][3] * tau, m: 1729, thrust: 0, pitch: 88.8 * D2R, engines: 0, phase: 0};
  if (tau >= PD.td) return {h: 0, vv: 0, vh: 0, x: 0, m: 805, thrust: 0, pitch: 0, engines: 0, phase: 6};
  let i = 0;
  while (tau > ROWS[i + 1][0]) i++;
  const a = ROWS[i];
  const b = ROWS[i + 1];
  const D = b[0] - a[0];
  const u = (tau - a[0]) / D;
  // during the retarget the craft slides 30 m sideways at ≤ 5 m/s: x carries it (the track direction, MODEL)
  const vx0 = i >= 0 && a[0] === 994 ? 0 : a[3];
  const h = herm(u, a[1], b[1], a[4], b[4], D);
  const x = a[0] === 994 ? a[2] + (b[2] - a[2]) * (u * u * (3 - 2 * u)) : herm(u, a[2], b[2], vx0, b[3], D);
  const L = (k) => a[k] + (b[k] - a[k]) * u;
  const phase = tau < PD.brakeEnd ? 1 : tau < PD.hold ? 2 : tau < PD.fineEnd ? 3 : tau < PD.hover150 ? 4 : tau < PD.at60 ? 5 : 5.5;
  const u2 = u > 0.998 ? u - 0.002 : u + 0.002;
  const vv = (herm(u2, a[1], b[1], a[4], b[4], D) - h) / ((u2 - u) * D);
  return {h: Math.max(0, h), vv, vh: L(3), x: RANGE - x, m: L(5), thrust: L(6), pitch: L(7) * D2R, engines: a[8], phase};
}

// ------------------------------------------------------------ the rover's path (craft frame before the yaw, metres)
// bay → ramp top → ramp foot → 8 m on day 1 → the 4 m crater 3 m ahead (27/08): back 2 m, new heading → ... (MODEL path,
// [S] distances). Points: [x, z, reverse?]
const PATH_PTS = [
  [0, 0.39], [0, 0.88], [0, 2.72],
  [0, 4.6], [0.9, 7.2], [2.0, 9.6], [2.9, 12.0], // the stop: crater rim 3 m ahead
  [2.3, 10.2, 1], // reversing 1.9 m
  [0.6, 12.4], [-1.8, 15.6], [-4.6, 20.2], [-8.2, 26.0], [-10.8, 33.5], [-10.2, 42.0], [-6.0, 50.5], [0.5, 56.8],
  [8.6, 60.2], [17.0, 59.0], [24.0, 54.0], [28.0, 46.0], [30.0, 38.0],
];
export const CRATER = {x: 2.9 + 0.36 * 5, z: 12.0 + 0.93 * 5, r: 2.0, d: 0.12}; // [S 4 m wide, 3 m ahead; M depth 0.5 m]
const SEGS = [];
{
  let s = 0;
  for (let i = 0; i < PATH_PTS.length - 1; i++) {
    const [x0, z0] = PATH_PTS[i];
    const [x1, z1, rev] = PATH_PTS[i + 1];
    const L = Math.hypot(x1 - x0, z1 - z0);
    SEGS.push({x0, z0, x1, z1, s0: s, L, rev: !!rev});
    s += L;
  }
}
export const PATH_LEN = SEGS[SEGS.length - 1].s0 + SEGS[SEGS.length - 1].L;
export const S_FOOT = SEGS[0].L + SEGS[1].L; // the ramp foot
const S_STOP = SEGS.slice(0, 6).reduce((a, g) => a + g.L, 0); // the crater stop
const S_BACK = S_STOP + SEGS[6].L;
/** {x, z, yaw (rad, about +y: heading of the rover's +z), seg, onRamp, rev} at path distance s */
export function pathAt(s) {
  const c = Math.max(0, Math.min(PATH_LEN, s));
  let i = 0;
  while (i < SEGS.length - 1 && c > SEGS[i].s0 + SEGS[i].L) i++;
  const g = SEGS[i];
  const u = (c - g.s0) / g.L;
  const dx = g.x1 - g.x0;
  const dz = g.z1 - g.z0;
  const yaw = Math.atan2(dx, dz) + (g.rev ? Math.PI : 0);
  return {x: g.x0 + dx * u, z: g.z0 + dz * u, yaw, seg: i, onRamp: i === 1, inBay: i === 0, rev: g.rev};
}
/** the path as a list of {x, z} every ds from s0 to s1 (for the tracks) */
export function pathSamples(s0, s1, ds = 0.1) {
  const out = [];
  for (let s = s0; s <= s1 + 1e-6; s += ds) out.push(pathAt(s));
  return out;
}
// distance along the path against the clock [S day totals, M in between]
const SK = [
  [T.roll, 0],
  [T.roll + ROLL_DUR, S_FOOT],
  [T.drive0, S_FOOT],
  [T.day1, S_FOOT + 8],
  [T.crater - 3 * 3600, S_FOOT + 8],
  [T.crater, S_STOP],
  [T.crater + 1800, S_STOP],
  [T.crater + 2 * 3600, S_BACK],
  [T.libs - 3 * 3600, S_BACK + 9],
  [T.libs, S_BACK + 9],
  [T.libs + 3600, S_BACK + 9],
  [T.park, S_FOOT + TRAVERSE],
];
export function roverS(t) {
  if (t <= SK[0][0]) return 0;
  if (t >= SK[SK.length - 1][0]) return SK[SK.length - 1][1];
  let i = 0;
  while (t > SK[i + 1][0]) i++;
  const [a, sa] = SK[i];
  const [b, sb] = SK[i + 1];
  const u = (t - a) / (b - a);
  return sa + (sb - sa) * (u * u * (3 - 2 * u));
}
/** the odometer shown (m on the ground, the reverse counted) [S ~103 m at the park] */
export const traverseAt = (t) => Math.max(0, roverS(t) - S_FOOT);

// ------------------------------------------------------------ ChaSTE: the temperature profile (FACTS §4.1)
// first graph (27/08): about +70 °C at the top, about −10 °C at 80 mm: T(z) = −10 + 80 e^(−z/18 mm) (MODEL)
export const chasteT = (zmm) => -10 + 80 * Math.exp(-zmm / 18);

// ------------------------------------------------------------ formatters
export const vn = (x, d = 0) => {
  const s = Math.abs(x).toFixed(d).split('.');
  s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (x < 0 ? '−' : '') + s.join(',');
};
const p2 = (n) => String(Math.floor(n)).padStart(2, '0');
export const hms = (t) => {
  const s = (((T0 + t) % 86400) + 86400) % 86400;
  return `${p2(s / 3600)}:${p2((s % 3600) / 60)}:${p2(s % 60)}`;
};
export const dmy = (t) => {
  const d = new Date((T0 + t) * 1000);
  return `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}/2023`;
};
/** India Standard Time (UTC+5:30) and Vietnam time (UTC+7) */
export const hmsOff = (t, h) => hms(t + h * 3600);
export const mmss = (s) => `${p2(Math.max(0, s) / 60)}:${p2(Math.max(0, s) % 60)}`;

// ------------------------------------------------------------ the state at a time
const sm = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export function stateAt(t) {
  const x = {t, clock: hms(t), date: dmy(t)};
  x.sky = skyAt(t);
  x.desc = descentAt(t);
  x.landed = t >= T.td;
  x.separated = t >= T.sep;
  x.sepDist = Math.max(0, t - T.sep) * 0.08; // m: the PM backs off at 8 cm/s (MODEL)
  // the ramp: down on the night of 23 Aug, folded for the hop and down again after it
  x.ramp = sm(T.ramp, T.ramp + RAMP_DUR, t) * (1 - sm(T.fold, T.fold + 1200, t)) + (t > T.redeploy ? sm(T.redeploy, T.redeploy + 1200, t) : 0);
  x.roverS = roverS(t);
  x.rover = pathAt(x.roverS);
  x.traverse = traverseAt(t);
  x.roverPanel = sm(T.roll + ROLL_DUR, T.roll + ROLL_DUR + 1200, t) * (1 - sm(T.sleepR - 1800, T.sleepR, t) * 0.0);
  x.roverMoving = t > T.roll && t < T.park && Math.abs(roverS(t + 60) - roverS(t - 60)) > 0.02;
  x.apxs = sm(T.drive0 + 4 * 3600, T.drive0 + 4 * 3600 + 600, t) * (1 - sm(T.drive0 + 7 * 3600, T.drive0 + 7 * 3600 + 600, t)) + sm(T.libs + 600, T.libs + 1200, t) * (1 - sm(T.libs + 3000, T.libs + 3600, t));
  x.libsShot = t >= T.libs - 600 && t < T.libs + 600 ? Math.max(0, Math.sin(((t - T.libs) / 600) * Math.PI * 30)) : 0;
  // the payloads: out on 24 Aug, folded for the hop, out again after it
  const back = (a) => (1 - sm(T.fold, T.fold + 900, t)) * sm(a, a + 600, t) + (t > T.redeploy ? sm(T.redeploy + 1200, T.redeploy + 2400, t) : 0);
  x.chaste = back(T.chaste);
  x.probe = 0.1 * sm(T.chaste + 900, T.chaste + 4500, t) * (t < T.fold ? 1 : 0) + (t > T.redeploy ? 0.1 * sm(T.redeploy + 2400, T.redeploy + 6000, t) : 0);
  x.ilsa = back(T.ilsa);
  x.rambha = back(T.rambha);
  // the hop: up 40 cm and across 35 cm in 5 s (MODEL path), engines on
  const u = (t - T.hop) / HOP.dur;
  x.hopUp = u > 0 && u < 1 ? HOP.up * Math.sin(Math.PI * u) : 0;
  x.hopX = HOP.across * sm(0, 1, u);
  x.hopping = u > -0.05 && u < 1.02;
  x.asleep = t >= T.sleep;
  x.roverAsleep = t >= T.sleepR;
  x.night = t >= T.sunset;
  return x;
}
