// Orion on Artemis I, the numbers (orion-shared/FACTS.md). Clock: seconds after liftoff, 16/11/2022 06:47:44 UTC [S].
//  - the ascent: boosters off T+2:12, fairings T+3:11, LAS T+3:16 at ~90 km, core cut-off T+8:03 at ~157 km [S times,
//    E altitudes]; altitude, speed and downrange between are a smooth MODEL curve;
//  - the wings unfold T+18:09 in ~12 min [S]; TLI on the ICPS's RL10 ~18 min, 7.82 -> 10.10 km/s [S]; Orion/ICPS
//    separation T+1:57:36 [S]; the orbit between is a MODEL circle at the mean motion of the 185 x 1,805 km orbit [S];
//  - the outbound flyby 21/11: OMS-E 2 min 30 s from 12:44 UTC, closest 130 km at 12:57, 2.28 km/s [S]; the range a
//    straight-line MODEL around the closest point; DRO insertion 25/11 21:52, max distance 432,210 km 28/11 21:06 [S];
//  - the return 11/12: CM/SM separation 17:00:10, entry interface 17:20:14 at 121.9 km, 10.99 km/s, −5.66° [S]; the
//    skip: dive to ~60 km at 4.05 g, up to 87.6 km, second dive 3.89 g [S AAS]; the entry curve = FACTS §2.3 [E];
//    FBC + drogues EI+950/952 at 6.8 km, mains EI+1032 at 1.94 km [S], splashdown ~17:40 at 7.6 m/s [S].
const D2R = Math.PI / 180;
export const RE = 6378137;
export const RM = 1737400;
export const T0 = Date.UTC(2022, 10, 16, 6, 47, 44) / 1000;
const at = (mo, d, h, m, s = 0) => Date.UTC(2022, mo - 1, d, h, m, s) / 1000 - T0;
export const T = {
  srb: 132, // [S]
  saj: 191, // [S]
  las: 196, // [S]
  meco: 483, // [S]
  coreSep: 495, // [S]
  wings: 1089, // [S] T+18:09
  wingsDur: 720, // [S ~12 min]
  prm: 3176, // [S]
  tli: 5367, // [S] T+1:29:27
  tliDur: 1080, // [S ~18 min]
  oSep: 7056, // [S] T+1:57:36
  usb: 7138, // [S] upper-stage separation burn
  opf: at(11, 21, 12, 44), // [S]
  opfDur: 150, // [S]
  ca: at(11, 21, 12, 57), // [S] closest approach 130 km
  dro: at(11, 25, 21, 52), // [S]
  droDur: 88, // [S]
  maxd: at(11, 28, 21, 6), // [S]
  rpf: at(12, 5, 16, 43), // [S]
  rpfDur: 207, // [S]
  sep: at(12, 11, 17, 0, 10), // [S]
  raise: at(12, 11, 17, 3, 40), // [S AAS / D]
  ei: at(12, 11, 17, 20, 14), // [S]
}
T.fbc = T.ei + 950.1 // [S AAS]
T.drogue = T.ei + 952 // [S]
T.main = T.ei + 1032 // [S]
T.splash = T.ei + 1205 // [S ~17:40]
export const KSC = {lat: 28.627, lon: -80.621}; // LC-39B [S]
export const LAUNCH_AZ = 78.5; // [S]
export const ENTRY_SUB = {lat: -25.83, lon: -120.08}; // [S AAS]
export const SPLASH = {lat: 27.3485, lon: -118.1018}; // [S]
export const SEP_SUB = {lat: -50.0, lon: -128.0}; // MODEL: up-range of the entry point
export const SEP_ALT = 5500e3; // MODEL [E]: 20 min before the interface on the return hyperbola
export const CA_H = 130e3; // [S]
export const V_CA = 2280; // [S]
export const MAXD = 432210e3; // [S]

// ------------------------------------------------------------ the ascent [t s, h km, v km/s, downrange km] (MODEL through the sourced events)
const ASC = [
  [120, 42, 1.25, 55],
  [132, 48, 1.4, 70], // boosters off
  [196, 90, 2.0, 180], // LAS off [S 90 km, 2 km/s ("?")]
  [260, 118, 2.7, 320],
  [330, 138, 3.7, 520],
  [400, 150, 5.0, 800],
  [483, 157, 7.6, 1180], // core cut-off [S 157 km, E speed]
  [495, 158, 7.65, 1270],
  [600, 175, 7.6, 2060],
];
export function ascentAt(t) {
  if (t <= ASC[0][0]) return {h: ASC[0][1] * 1000, v: ASC[0][2] * 1000, s: ASC[0][3] * 1000};
  if (t >= ASC[ASC.length - 1][0]) return {h: ASC[ASC.length - 1][1] * 1000, v: ASC[ASC.length - 1][2] * 1000, s: ASC[ASC.length - 1][3] * 1000 + 7600 * (t - 600)};
  let i = 0;
  while (t > ASC[i + 1][0]) i++;
  const a = ASC[i];
  const b = ASC[i + 1];
  const f = (t - a[0]) / (b[0] - a[0]);
  const e = f * f * (3 - 2 * f);
  return {h: (a[1] + (b[1] - a[1]) * e) * 1000, v: (a[2] + (b[2] - a[2]) * f) * 1000, s: (a[3] + (b[3] - a[3]) * f) * 1000};
}
// after the core: a circle at the mean motion of the 185 x 1,805 km orbit (P = 105 min [D]); TLI 7.82 -> 10.10 km/s [S]
const P_ORB = 6300;
export function orbitAt(t) {
  const u = ascentAt(Math.min(t, 600)).s / RE + (t > 600 ? ((t - 600) / P_ORB) * 2 * Math.PI : 0);
  let v = 7820;
  if (t > T.tli) v = 7820 + (10100 - 7820) * Math.min(1, (t - T.tli) / T.tliDur);
  // altitude: up toward the 1,805 km apogee and back to the perigee for TLI (MODEL shape)
  const ph = Math.min(1, Math.max(0, (t - 600) / (T.tli - 600)));
  const h = t < 600 ? ascentAt(t).h : 185e3 + 1620e3 * Math.sin(Math.PI * ph) ** 2 + (t > T.tli ? (t - T.tli) * 1500 : 0);
  return {u, v, h};
}

// ------------------------------------------------------------ the Sun and the Moon (Almanac low precision)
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
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
export function subsolar(t) {
  const s = sunEci(t);
  return {lat: Math.asin(s[2]) / D2R, lon: wrap(Math.atan2(s[1], s[0]) / D2R - gmst(t))};
}
const unit = (lat, lon) => [Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** the point `dist` m along the great circle from (lat, lon) at azimuth az (deg) */
export function along(lat, lon, az, dist) {
  const p = unit(lat, lon);
  const E = [-Math.sin(lon * D2R), Math.cos(lon * D2R), 0];
  const N = [-Math.sin(lat * D2R) * Math.cos(lon * D2R), -Math.sin(lat * D2R) * Math.sin(lon * D2R), Math.cos(lat * D2R)];
  const d = [0, 1, 2].map((i) => Math.sin(az * D2R) * E[i] + Math.cos(az * D2R) * N[i]);
  const a = dist / RE;
  const q = [0, 1, 2].map((i) => p[i] * Math.cos(a) + d[i] * Math.sin(a));
  const qa = [0, 1, 2].map((i) => p[i] * Math.cos(a + 1e-4) + d[i] * Math.sin(a + 1e-4));
  const lat2 = Math.asin(q[2]) / D2R;
  const lon2 = Math.atan2(q[1], q[0]) / D2R;
  const E2 = [-Math.sin(lon2 * D2R), Math.cos(lon2 * D2R), 0];
  const N2 = [-Math.sin(lat2 * D2R) * Math.cos(lon2 * D2R), -Math.sin(lat2 * D2R) * Math.sin(lon2 * D2R), Math.cos(lat2 * D2R)];
  const dd = [0, 1, 2].map((i) => qa[i] - q[i]);
  return {lat: lat2, lon: lon2, heading: Math.atan2(dot(dd, E2), dot(dd, N2)) / D2R};
}
/** in the Earth's shadow? (cylinder model) for a sub-point (lat, lon) and altitude h at clock t */
export function inShadow(t, lat, lon, h) {
  const s = sunEci(t);
  const g = gmst(t);
  const r = unit(lat, lon + g).map((c) => c * (RE + h));
  const k = dot(r, s);
  if (k > 0) return 0;
  const perp = Math.hypot(r[0] - k * s[0], r[1] - k * s[1], r[2] - k * s[2]);
  return perp < RE ? 1 : 0;
}
/** the sub-point under the stack: the ascent track from LC-39B (azimuth 78.5°), then the MODEL circular orbit */
export function subAt(t) {
  if (t <= 600) return along(KSC.lat, KSC.lon, LAUNCH_AZ, ascentAt(t).s);
  // on the orbit: the inertial track (along the launch great circle) minus the Earth's turn since 600 s
  const o = orbitAt(t);
  const p = along(KSC.lat, KSC.lon, LAUNCH_AZ, o.u * RE);
  return {lat: p.lat, lon: wrap(p.lon - 360.98564736629 * ((t - 600) / 86400) - 360.98564736629 * (600 / 86400) * 0), heading: p.heading};
}

// ------------------------------------------------------------ the outbound flyby (MODEL range around 130 km at 2.28 km/s)
export function flybyAt(t) {
  const dt = t - T.ca;
  const x = V_CA * dt;
  const r = Math.hypot(RM + CA_H, x);
  return {h: r - RM, v: V_CA * (1 + 0.15 * Math.min(1, Math.abs(dt) / 1800) * 0)};
}

// ------------------------------------------------------------ the entry [EI+ s, h km, v km/s, g] (FACTS §2.3, [E] digitised + integrated)
const ENT = [
  [0, 121.9, 10.97, 0.0],
  [20, 105.2, 10.98, 0.02],
  [40, 89.9, 10.97, 0.2],
  [60, 76.8, 10.86, 1.3],
  [70, 71.0, 10.71, 2.2],
  [80, 65.2, 10.47, 3.1],
  [90, 63.6, 10.16, 3.6],
  [105, 61.4, 9.64, 4.05],
  [115, 60.4, 9.29, 3.6],
  [130, 61.0, 8.84, 2.9],
  [150, 64.0, 8.39, 2.0],
  [200, 71.9, 7.82, 0.65],
  [256, 79.8, 7.59, 0.23],
  [300, 84.1, 7.52, 0.1],
  [400, 87.6, 7.46, 0.05],
  [500, 82.9, 7.39, 0.12],
  [551, 76.7, 7.29, 0.36],
  [600, 69.5, 6.97, 1.1],
  [640, 62.2, 6.4, 2.1],
  [680, 55.6, 5.47, 3.1],
  [715, 50.1, 4.37, 3.89],
  [750, 45.7, 3.18, 3.65],
  [800, 37.2, 1.66, 3.0],
  [850, 25.9, 0.62, 2.0],
  [882, 19.5, 0.3, 1.2],
  [950, 7.0, 0.15, 1.1],
  [952, 6.79, 0.14, 1.6],
  [970, 5.4, 0.075, 1.2],
  [1032, 1.94, 0.052, 1.0],
  [1045, 1.5, 0.016, 2.45],
  [1205, 0.0, 0.0076, 1.0],
];
export const PEAK = {g1: 4.05, g2: 3.89, apo: 87.6, low: 60.4}; // [S AAS]
export function entryAt(u) {
  if (u <= 0) return {h: ENT[0][1] * 1000 - 10970 * Math.sin(5.66 * D2R) * u, v: 10970, g: 0};
  if (u >= ENT[ENT.length - 1][0]) return {h: 0, v: 0, g: 1};
  let i = 0;
  while (u > ENT[i + 1][0]) i++;
  const a = ENT[i];
  const b = ENT[i + 1];
  const f = (u - a[0]) / (b[0] - a[0]);
  // Catmull-Rom on altitude for a smooth curve through the rows; linear on speed and load
  const p0 = ENT[Math.max(0, i - 1)][1];
  const p3 = ENT[Math.min(ENT.length - 1, i + 2)][1];
  const cr = 0.5 * (2 * a[1] + (-p0 + b[1]) * f + (2 * p0 - 5 * a[1] + 4 * b[1] - p3) * f * f + (-p0 + 3 * a[1] - 3 * b[1] + p3) * f * f * f);
  const h = i >= ENT.length - 3 ? a[1] + (b[1] - a[1]) * f : cr;
  return {h: Math.max(0, h) * 1000, v: (a[2] + (b[2] - a[2]) * f) * 1000, g: a[3] + (b[3] - a[3]) * f};
}
/** the downrange fraction from the interface to the splash (∝ distance flown, MODEL) */
const DR = (() => {
  const out = [];
  let s = 0;
  for (let u = 0; u <= 1205; u += 1) {
    out.push(s);
    s += entryAt(u).v;
  }
  return {tab: out, total: s};
})();
export const downrange = (u) => (u <= 0 ? 0 : DR.tab[Math.min(DR.tab.length - 1, Math.floor(u))] / DR.total);
/** the stagnation heating (W/cm², FACTS §2.3 Sutton–Graves MODEL) from altitude and speed */
export function heatAt(u) {
  if (u <= 0 || u > 900) return 0;
  const e = entryAt(u);
  const rho = 1.225 * Math.exp(-e.h / 7200);
  return 1.74e-4 * Math.sqrt(rho / 6.04) * e.v ** 3 / 1e4;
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
export const dmy = (t) => {
  const d = new Date((T0 + t) * 1000);
  return `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}/2022`;
};
export const mmss = (s) => `${p2(Math.max(0, s) / 60)}:${p2(Math.max(0, s) % 60)}`;
/** mission elapsed time: "T+ d h m" */
export const met = (t) => {
  const d = Math.floor(t / 86400);
  const h = Math.floor((t % 86400) / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  return d > 0 ? `${d} N ${p2(h)}:${p2(m)}` : `${p2(h)}:${p2(m)}:${p2(s)}`;
};

// ------------------------------------------------------------ the state at a time
const sm = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** Earth distance (m) on the way out and back (MODEL: smooth through the flyby, the DRO max and the return) */
const DIST = [
  [T.oSep, 3.0e6],
  [T.opf - 86400 * 1.2, 330e6],
  [T.ca, 370e6],
  [T.dro, 400e6],
  [T.maxd, MAXD],
  [T.rpf, 372e6],
  [T.sep, 12e6],
  [T.ei, RE + 121.9e3 - RE],
];
export function earthDist(t) {
  if (t <= DIST[0][0]) return DIST[0][1];
  if (t >= DIST[DIST.length - 1][0]) return DIST[DIST.length - 1][1];
  let i = 0;
  while (t > DIST[i + 1][0]) i++;
  const a = DIST[i];
  const b = DIST[i + 1];
  const f = (t - a[0]) / (b[0] - a[0]);
  return a[1] + (b[1] - a[1]) * (f * f * (3 - 2 * f));
}
export function stateAt(t) {
  const x = {t, clock: hms(t), date: dmy(t), met: met(t)};
  x.asc = ascentAt(t);
  x.orb = orbitAt(t);
  x.saj = sm(T.saj, T.saj + 4, t);
  x.lasUp = t < T.las ? 0 : Math.min(4000, 0.5 * 25 * (t - T.las) ** 2); // jettison motor ~2.5 g (MODEL) relative to the stack
  x.coreOff = t >= T.meco;
  x.coreSep = t >= T.coreSep;
  x.wings = sm(T.wings, T.wings + T.wingsDur, t);
  x.tliBurn = t >= T.tli && t < T.tli + T.tliDur;
  x.oSep = t >= T.oSep;
  x.oSepDist = t < T.oSep ? 0 : Math.min(400, 0.3 * (t - T.oSep) + (t > T.usb ? 0.6 * (t - T.usb) : 0)); // m (MODEL)
  x.oms = (t >= T.opf && t < T.opf + T.opfDur) || (t >= T.dro && t < T.dro + T.droDur) || (t >= T.rpf && t < T.rpf + T.rpfDur);
  x.flyby = flybyAt(t);
  x.earthD = earthDist(t);
  x.cmSep = t >= T.sep;
  x.cmSepDist = t < T.sep ? 0 : 0.6 * (t - T.sep); // m (MODEL)
  x.raise = t >= T.raise && t < T.raise + 30;
  x.ent = entryAt(t - T.ei);
  x.heat = heatAt(t - T.ei);
  x.fbc = sm(T.fbc, T.fbc + 3, t);
  x.drogue = t >= T.drogue && t < T.main + 3 ? Math.min(1, (t - T.drogue) / 2) : 0;
  x.main = t >= T.main ? Math.min(1, (t - T.main) / 8) : 0;
  x.splashed = t >= T.splash;
  x.bags = sm(T.splash + 20, T.splash + 200, t); // upright in < 4 min [S]
  x.char = sm(T.ei + 60, T.ei + 140, t);
  return x;
}
