// Viking 1 Orbiter (VO-1), the numbers. Every time and value from vikingorb-shared/FACTS.md ([S] sourced, [D] derived,
// MODEL = a modelling choice, never captioned as fact). Times are SCET (UTC at the spacecraft) in Unix seconds.
//  - MOI 19/06/1976 22:20:43, 2,256.3 s, 1,097.27 m/s, 3,333 -> 2,276 kg [S]; the approach hyperbola (periapsis 2,168 km
//    at 22:54:06, v_inf 2.61 km/s) gives the altitude during the burn (MODEL: the burn bends the path; shown as the
//    hyperbola);
//  - the orbits from O'Neil et al. (JPL 78-38) Table 1: a, e, i, omega, the periapsis latitude [S]; their body-fixed
//    longitude is not sourced (MODEL), so the ellipses are drawn as illustrations (MINH HỌA);
//  - 20/07: separation 08:32:15, touchdown 11:53:06, the orbiter at ~1,760 km then, periapsis ~10 min later [S/D];
//  - 25/07 15:25:14 frame 35A72 over Cydonia from 1,873 km [S/E]; 20/02/1977 Phobos at 88 km, 2.2 km/s [S].
export const RM = 3394e3; // the navigators' Mars radius [S NAV]
export const GM = 4.2828e13;
export const D2R = Math.PI / 180;
const U = (y, mo, d, h = 0, mi = 0, s = 0) => Date.UTC(y, mo - 1, d, h, mi, s) / 1000;

export const T = {
  moiIgn: U(1976, 6, 19, 22, 20, 43),
  moiDur: 2256.3,
  moiPeri: U(1976, 6, 19, 22, 54, 6),
  // MOT-1: 17:43:55 ERT on 21/06, one-way light time ~17.5 min (MOI: 1,048 s) [S/D]
  mot1: U(1976, 6, 21, 17, 43, 55) - 1050,
  mot1Dur: 130.6,
  pic1: U(1976, 6, 23, 1, 9, 0), // 22/06 6:09 p.m. PDT, the first Chryse frame on the monitor (ERT) [S]
  sep: U(1976, 7, 20, 8, 32, 15),
  td: U(1976, 7, 20, 11, 53, 6),
  tdErt: U(1976, 7, 20, 12, 12, 7),
  img1Ert: U(1976, 7, 20, 12, 38, 2),
  face: U(1976, 7, 25, 15, 25, 14),
  phobos: U(1977, 2, 20, 12, 0, 0), // the date [S]; the hour MODEL
  end: U(1980, 8, 7),
};
T.moiEnd = T.moiIgn + T.moiDur;
T.mot1End = T.mot1 + T.mot1Dur;
export const MOI = {dv: 1097.27, m0: 3333, m1: 2276, prop: 1057, isp: 293};
export const MOT1 = {dv: 80.05};

// ------------------------------------------------------------ Kepler
/** an orbit: a (m), e, the periapsis latitude (deg), its longitude (MODEL), inclination; periapsis time tp */
const orbit = (a, e, latP, lonP, inc, tp) => {
  const n = Math.sqrt(GM / a ** 3);
  const rp = a * (1 - e);
  const ra = a * (1 + e);
  // the heading at periapsis: cos i = cos(lat) sin(A) [D]
  const A = Math.asin(Math.min(1, Math.cos(inc * D2R) / Math.cos(latP * D2R)));
  return {a, e, latP, lonP, inc, tp, n, P: (2 * Math.PI) / n, rp, ra, hp: rp - RM, ha: ra - RM, headA: A};
};
// MOI orbit: periapsis 1,513 km at 23.1° N [S]; periapsis time = the approach periapsis 22:54:06 (MODEL ~ burn centre)
export const ORB_MOI = orbit(29325.5e3, 0.8327, 23.1, -40, 37.87, T.moiPeri);
// after MOT-1 (a burn at periapsis): 1,513 x 32,596 km, 24.661 h [S]
export const ORB_SYNC = orbit(20448.9e3, 0.76, 23.2, -40, 37.88, ORB_MOI.tp + ORB_MOI.P);
// the landing orbit after MOT-6 [S]; periapsis over Chryse ~10 min after touchdown [D]
export const ORB_LAND = orbit(20443.4e3, 0.7602, 26.0, -48, 37.7, T.td + 600);
// February 1977: 1,485 x 30,724 km, P = 3 x Phobos's period [S]
export const ORB_PHO = orbit(19498.4e3, 0.7498, 38.8, -20, 39.3, 0);
/** state on an elliptic orbit at time c: {r, nu, v, h, E} */
export function kepler(o, c) {
  let M = o.n * (c - o.tp);
  M = ((((M + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  let E = M;
  for (let i = 0; i < 30; i++) E -= (E - o.e * Math.sin(E) - M) / (1 - o.e * Math.cos(E));
  const r = o.a * (1 - o.e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + o.e) * Math.sin(E / 2), Math.sqrt(1 - o.e) * Math.cos(E / 2));
  const v = Math.sqrt(GM * (2 / r - 1 / o.a));
  return {r, nu, v, h: r - RM, E};
}
/** in-plane point (periapsis along +p, motion along +q) at true anomaly nu: [x_p, x_q] in m */
export const planeXY = (o, nu) => {
  const r = (o.a * (1 - o.e * o.e)) / (1 + o.e * Math.cos(nu));
  return [r * Math.cos(nu), r * Math.sin(nu)];
};

// ------------------------------------------------------------ the arrival hyperbola and the burn
const HYP = (() => {
  const vinf = 2610;
  const rp = RM + 2168e3;
  const a = GM / vinf ** 2; // |a|
  const e = 1 + rp / a;
  return {a, e, rp, n: Math.sqrt(GM / a ** 3)};
})();
/** altitude and speed on the approach hyperbola at clock c (MODEL during the burn) */
export function hypAt(c) {
  const M = HYP.n * (c - T.moiPeri);
  let F = Math.asinh(M / HYP.e);
  for (let i = 0; i < 40; i++) F -= (HYP.e * Math.sinh(F) - F - M) / (HYP.e * Math.cosh(F) - 1);
  const r = HYP.a * (HYP.e * Math.cosh(F) - 1);
  return {r, h: r - RM, v: Math.sqrt(GM * (2 / r + 1 / HYP.a))};
}
/** the MOI burn at clock c: k 0..1, dv (m/s, linear ramp: MODEL), propellant (kg), mass */
export function moiAt(c) {
  const k = Math.min(1, Math.max(0, (c - T.moiIgn) / T.moiDur));
  const hy = hypAt(c);
  const on = c >= T.moiIgn && c < T.moiEnd;
  // the speed: the hyperbola's less what the burn has taken so far (MODEL)
  return {c, k, on, dv: MOI.dv * k, prop: MOI.prop * k, mass: MOI.m0 - (MOI.m0 - MOI.m1) * k, h: hy.h, v: hy.v - MOI.dv * k, burned: Math.max(0, Math.min(T.moiDur, c - T.moiIgn))};
}

// ------------------------------------------------------------ the 20 July relay
/** the lander's track (MINH HỌA): with the orbiter until the deorbit burn (S + 421 s), then ahead and down to Chryse;
 *  returns the lead in true anomaly (rad) and the altitude */
export const VL1 = {lat: 22.27, lonE: -47.95}; // the landing site [S, lander FACTS]
export const ENTRY = {c: T.td - 11 * 60 - 10, h: 243.8e3}; // ~11:42 at 243.8 km (Viking 1 page) [S/E]
export const DEORBIT = T.sep + 421;

// ------------------------------------------------------------ formatting
const pad = (n) => String(n).padStart(2, '0');
export const dmy = (c) => {
  const d = new Date(c * 1000);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};
export const hms = (c) => {
  const d = new Date(c * 1000);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
};
export const mmss = (s) => {
  const a = Math.max(0, Math.round(s));
  const h = Math.floor(a / 3600);
  const m = Math.floor((a % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(a % 60)}` : `${pad(m)}:${pad(a % 60)}`;
};
/** Vietnamese number: 1.234,5 */
export const vn = (x, d = 0) => {
  const s = Math.abs(x).toFixed(d);
  const [i, f] = s.split('.');
  return `${x < 0 ? '−' : ''}${i.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${f ? ',' + f : ''}`;
};
