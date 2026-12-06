// Voskhod 2, the numbers (voskhod2-shared/FACTS.md). Clock: seconds after lift-off, 18/03/1965 07:00:00 UTC.
//  - the orbit: 173 x 498 km, i = 64.8 deg, the plane through pad 1/5 at lift-off, insertion T+526 s 1,850 km downrange
//    taken as perigee (MODEL), J2 drift and the Earth's turn (a port of groundtrack.py); the Sun from the Almanac formula;
//  - the airlock: 7 min to inflate on orbit 1 (clock time unknown: MODEL 07:10); depressurised 08:28:13; hatch command
//    08:32:31, open 08:32:54; Leonov out 08:34:51, back in head-first 08:47:00 (12 min 09 s); hatch closed 08:48:34;
//    repressurisation from 08:51:54 (23 min 41 s in vacuum); the five trips out on the 5.35 m tether (times MODEL);
//  - the suit: 0.40 atm, bled to 0.27 atm before the way in (the minute unknown: MODEL 08:45:20-08:46:10);
//  - the jettison (time unknown: MODEL), the turn once per ~21 s after it;
//  - 19/03: automatic retrofire failed on orbit 17; manual on orbit 18, 46 s late: ≈08:36:30; touchdown 09:02:17 at
//    59°34'21" N 55°29'35" E, ≈870 km past the planned point near Kustanai.
const D2R = Math.PI / 180;
export const RE = 6378137;
const MU = 398600.4418e9;
const J2 = 1.08263e-3;
const WE = 7.292115e-5;
export const T0 = Date.UTC(1965, 2, 18, 7, 0, 0) / 1000;
const at = (d, h, m, s) => Date.UTC(1965, 2, d, h, m, s) / 1000 - T0;
export const T = {
  insert: 526,
  inflate0: at(18, 7, 10, 0), // MODEL: "orbit 1, right after insertion"
  inflate1: at(18, 7, 17, 0), // + 7 min [S]
  enter: at(18, 8, 14, 0), // Leonov floats into the airlock (MODEL clock)
  innerShut: at(18, 8, 16, 30), // the inner hatch shut (MODEL)
  dep0: at(18, 8, 18, 13), // depressurisation starts (unknown: MODEL, 10 min before the end)
  dep1: at(18, 8, 28, 13), // fully depressurised [S]
  hatchCmd: at(18, 8, 32, 31), // [S]
  hatchOpen: at(18, 8, 32, 54), // [S]
  out: at(18, 8, 34, 51), // [S]
  bleed0: at(18, 8, 45, 20), // MODEL
  bleed1: at(18, 8, 46, 10), // MODEL
  back: at(18, 8, 47, 0), // [S]
  hatchShut: at(18, 8, 48, 34), // [S]
  rep0: at(18, 8, 51, 54), // [S]
  rep1: at(18, 8, 53, 30), // MODEL
  innerOpen: at(18, 8, 55, 0), // MODEL
  jett: at(18, 9, 40, 0), // unknown: MODEL (after the EVA; put in sunlight, the shadow ends ≈09:29 [D])
  retroPlan: at(19, 8, 35, 44), // [S]
  retro: at(19, 8, 36, 30), // [D] +46 s
  retroDur: 40, // E (the TDU-1 burned 40.1 s on Vostok 1)
  td: at(19, 9, 2, 17), // [S]
};
export const SUIT = {p0: 0.4, p1: 0.27};
export const TETHER = 5.35;
export const LAND = {lat: 59 + 34 / 60 + 21 / 3600, lon: 55 + 29 / 60 + 35 / 3600};
export const PLAN = {lat: 53.11, lon: 63.44};
// Leonov's five trips (MODEL clock): [start, turn, end, reach m]; the first ≈1 m [S]
export const TRIPS = [
  [T.out + 20, T.out + 60, T.out + 100, 1.0],
  [T.out + 115, T.out + 175, T.out + 235, TETHER],
  [T.out + 250, T.out + 300, T.out + 350, TETHER],
  [T.out + 365, T.out + 410, T.out + 455, TETHER],
  [T.out + 470, T.out + 515, T.out + 560, TETHER],
];

// ------------------------------------------------------------ the orbit (groundtrack.py)
const hp = 173e3;
const ha = 498e3;
const inc = 64.8 * D2R;
const rp = RE + hp;
const ra = RE + ha;
export const A = (rp + ra) / 2;
const E = (ra - rp) / (ra + rp);
const N = Math.sqrt(MU / A ** 3);
export const PERIOD = (2 * Math.PI) / N;
const Pp = A * (1 - E * E);
const dOm = -1.5 * N * J2 * (RE / Pp) ** 2 * Math.cos(inc);
const dw = 0.75 * N * J2 * (RE / Pp) ** 2 * (5 * Math.cos(inc) ** 2 - 1);
const lat0 = 45.92 * D2R;
const lon0 = 63.342 * D2R;
const u0 = Math.asin(Math.sin(lat0) / Math.sin(inc));
const node0 = lon0 - Math.atan2(Math.cos(inc) * Math.sin(u0), Math.cos(u0));
const uIns = u0 + 1850e3 / RE;
function kep(M) {
  let e = M;
  for (let i = 0; i < 20; i++) e -= (e - E * Math.sin(e) - M) / (1 - E * Math.cos(e));
  return [2 * Math.atan2(Math.sqrt(1 + E) * Math.sin(e / 2), Math.sqrt(1 - E) * Math.cos(e / 2)), A * (1 - E * Math.cos(e))];
}
function raw(t) {
  const [nu, r] = kep(N * (t - T.insert));
  const u = uIns + nu + dw * (t - T.insert);
  const node = node0 - WE * t + dOm * (t - T.insert);
  const lat = Math.asin(Math.sin(inc) * Math.sin(u));
  const lon = node + Math.atan2(Math.cos(inc) * Math.sin(u), Math.cos(u));
  return [lat, lon, r];
}
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
/** the sub-point (deg), altitude (m), heading (deg from north) at t */
export function ground(t) {
  const [la, lo, r] = raw(t);
  const [la2, lo2] = raw(t + 1);
  const dN = la2 - la;
  const dE = (lo2 - lo) * Math.cos(la);
  return {lat: la / D2R, lon: wrap(lo / D2R), alt: r - RE, h: ((Math.atan2(dE, dN) / D2R) + 360) % 360};
}
/** the subsolar point (deg) at t (Astronomical Almanac low-precision) */
export function subsolar(t) {
  const d = 2438837.5 + 7 / 24 + t / 86400 - 2451545.0;
  const L = ((280.46 + 0.9856474 * d) % 360) * D2R;
  const g = ((357.528 + 0.9856003 * d) % 360) * D2R;
  const lam = L + 1.915 * D2R * Math.sin(g) + 0.02 * D2R * Math.sin(2 * g);
  const eps = (23.439 - 4e-7 * d) * D2R;
  const ra_ = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const gmst = ((280.46061837 + 360.98564736629 * d) % 360) * D2R;
  return {lat: dec / D2R, lon: wrap((ra_ - gmst) / D2R)};
}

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
export const dmy = (t) => (t < at(19, 0, 0, 0) ? '18/03/1965' : '19/03/1965');
export const mmss = (s) => `${p2(Math.max(0, s) / 60)}:${p2(Math.max(0, s) % 60)}`;
// orbits counted from lift-off (the EVA at the start of orbit 2 [S])
export const orbitNo = (t) => 1 + Math.floor(Math.max(0, t) / PERIOD);

// ------------------------------------------------------------ the state at a time
const sm = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** the tether out (m from the hatch) at t */
export function reach(t) {
  for (const [a, b, c, m] of TRIPS) {
    if (t >= a && t <= c) return t <= b ? 0.4 + (m - 0.4) * sm(a, b, t) : 0.4 + (m - 0.4) * (1 - sm(b, c, t));
  }
  return 0.4;
}
export function stateAt(t) {
  const g = ground(t);
  const x = {t, clock: hms(t), date: dmy(t), ground: g, orbit: orbitNo(t)};
  x.airlock = sm(T.inflate0, T.inflate1, t);
  x.len = 0.74 + (2.5 - 0.74) * x.airlock;
  // the airlock's pressure (mm Hg): the cabin's ≈760 until the bleed, MODEL exponential to the sourced zero at 08:28:13
  const dk = Math.min(1, Math.max(0, (t - T.dep0) / (T.dep1 - T.dep0)));
  x.pAir = t < T.dep0 ? 760 : t < T.rep0 ? 760 * Math.max(0, (Math.exp(-4.5 * dk) - Math.exp(-4.5)) / (1 - Math.exp(-4.5))) : 760 * sm(T.rep0, T.rep1, t);
  x.suit = t < T.bleed0 ? SUIT.p0 : SUIT.p0 - (SUIT.p0 - SUIT.p1) * sm(T.bleed0, T.bleed1, t);
  x.outside = Math.max(0, Math.min(t, T.back) - T.out);
  x.vac = Math.max(0, Math.min(t, T.rep0) - T.dep1);
  x.reach = reach(t);
  x.hatch = sm(T.hatchCmd, T.hatchOpen, t) * (1 - sm(T.hatchShut - 20, T.hatchShut, t));
  // the inner (transfer) hatch: open for Leonov's way in and out of the cabin (MODEL clock)
  x.inner = sm(T.enter - 90, T.enter - 30, t) * (1 - sm(T.innerShut - 40, T.innerShut, t)) + sm(T.innerOpen - 60, T.innerOpen, t) * (1 - sm(T.innerOpen + 300, T.innerOpen + 360, t));
  x.jett = Math.max(0, t - T.jett);
  x.burn = t >= T.retro && t <= T.retro + T.retroDur ? 1 : 0;
  // the retro Δv (ESTIMATE): 15.83 kN [S] on ≈5,430 kg (5,682 less the airlock) [D]
  x.dv = (15830 / 5430) * Math.min(T.retroDur, Math.max(0, t - T.retro));
  return x;
}
