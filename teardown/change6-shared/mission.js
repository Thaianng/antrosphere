// Chang'e 6, the numbers (change6-shared/FACTS.md). Clock: seconds after launch, 03/05/2024 09:27:29 UTC.
//  - the descent, 01/06 22:09:00 UTC [S] from ~18 km [S] to touchdown 22:23:16 [S] (856 s): main braking at full
//    7,500 N [S] (the horizontal 1,714 m/s [D 15 x 200 km orbit] killed by the rocket equation, Isp 315 s [E]), the fast
//    pitch-up, the approach, the hover at 100 m [S] (25 s [E]), the avoidance shift and slow descent, engine off ~3 m
//    above the ground [E], a free drop; altitude a smooth curve between the phases (MODEL);
//  - on the surface (49 h [S]): the drill to 1.1 m [S], 8 scoops [S], the container sealed, Jinchan's photo and the
//    flag on 3 Jun [S]; the times between are MODEL;
//  - the ascent 03/06 23:38:10 [S]: 3,000 N for ~6 min [S] from ~700 kg [D], vertical rise then pitch-over (MODEL);
//  - the rendezvous: the range MODEL (50 km ahead, 10 km above at the hand-over [S]), docking 06/06 06:48 [S], the claws
//    21 s [S], the container in the returner by 07:24 [S];
//  - the return 25/06: the returner off at 05:22 ~5,000 km up [S], the entry at 05:41, 120 km, 10.66 km/s, −5.75° [S],
//    a skip out at 7.04 km/s [S] and back in, the drogue at ~10 km, the main chute, the ground at 06:07 [S]; the
//    altitude, speed and load curves are fitted to those points (MODEL, CCL21 Fig. 6 shape).
const D2R = Math.PI / 180;
export const RM = 1737400;
export const RE = 6378137;
const GM_M = 4902.8e9;
const GL = GM_M / (RM * RM); // 1.624 m/s^2
export const T0 = Date.UTC(2024, 4, 3, 9, 27, 29) / 1000;
const at = (mo, d, h, m, s = 0) => Date.UTC(2024, mo - 1, d, h, m, s) / 1000 - T0;
export const T = {
  loi: at(5, 8, 2, 12), // [S]
  split: at(5, 30, 12, 0), // [S day, M hour]
  pdi: at(6, 1, 22, 9, 0), // [S]
  td: at(6, 1, 22, 23, 16), // [S]
  drill0: at(6, 2, 0, 30), // MODEL
  drill1: at(6, 2, 2, 30), // MODEL (1.1 m [S])
  scoop0: at(6, 2, 4, 0), // MODEL
  scoop1: at(6, 3, 8, 0), // MODEL (8 scoops [S])
  seal: at(6, 3, 10, 0), // MODEL
  jinchan: at(6, 3, 12, 0), // [S day] Jinchan drives off and takes the photo
  flag: at(6, 3, 14, 0), // [S day 3 Jun BJT]
  lift: at(6, 3, 23, 38, 10), // [S]
  burn: 360, // s [S ~6 min]
  dock: at(6, 6, 6, 48, 0), // [S]
  claws: 21, // s [S]
  moved: at(6, 6, 7, 24, 0), // [S]
  drop: at(6, 7, 3, 0), // [S day] the ascender + truss released
  tei: at(6, 20, 15, 38), // [S "?"]
  sep: at(6, 25, 5, 22, 0), // [S]
  entry: at(6, 25, 5, 41, 0), // [S]
  land: at(6, 25, 6, 7, 0), // [S]
};
export const SITE = {lat: -41.6385, lon: -153.9852, elev: -5256}; // [S LROC]
export const LAND = {lat: 42.3453, lon: 111.4181}; // Siziwang Banner [S]
export const ENTRY_SUB = {lat: 2.0, lon: 63.0}; // MODEL: ~6,500 km up-range of the landing on the great circle
export const SEP_SUB = {lat: -32.0, lon: -12.0}; // MODEL: over the South Atlantic [S region]
export const V_ENTRY = 10660;
export const ENTRY_H = 120e3;
export const DRILL = {depth: 1.1};
export const SAMPLE_G = 1935.3;
export const HEADING = 300; // the descent track over the site (deg from north): MODEL (137° retrograde orbit)

// ------------------------------------------------------------ directions in the site frame (x west, y up, z north)
export const dirAzEl = (A, e, out = [0, 0, 0]) => {
  out[0] = -Math.sin(A * D2R) * Math.cos(e * D2R);
  out[1] = Math.sin(e * D2R);
  out[2] = Math.cos(A * D2R) * Math.cos(e * D2R);
  return out;
};
// the Sun [D SKY]: touchdown 36.7° up in the NE (az 45°), lift-off 46.1° (az 14°); the Earth ~41° below the horizon
const SKY0 = {t: T.td, sun: [45, 36.7], earth: [20, -41]};
const SKY1 = {t: T.lift, sun: [14, 46.1], earth: [20, -41]};
export function skyAt(t) {
  const k = Math.min(1.2, Math.max(-0.2, (t - SKY0.t) / (SKY1.t - SKY0.t)));
  const L = (a, b) => a + (b - a) * k;
  return {sun: dirAzEl(L(SKY0.sun[0], SKY1.sun[0]), L(SKY0.sun[1], SKY1.sun[1])), earth: dirAzEl(20, -41), earthR: Math.asin(RE / 384e6)};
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
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
export function subsolar(t) {
  const s = sunEci(t);
  return {lat: Math.asin(s[2]) / D2R, lon: wrap(Math.atan2(s[1], s[0]) / D2R - gmst(t))};
}
/** row-major 3x3 for the dome's Earth map (the Earth is below the horizon at this site: identity is enough) */
export function earthBodyFromSite() {
  return [1, 0, 0, 0, 1, 0, 0, 0, 1];
}

// ------------------------------------------------------------ the descent (seconds from PDI)
const ISP_G = 315 * 9.80665; // [E]
const F_MAX = 7500; // N [S]
const M_PDI = 3670; // kg: lander + ascender [S CE-5 3.7 t]
const MDOT = F_MAX / ISP_G; // 2.43 kg/s at full thrust
const VH0 = 1714; // m/s [D]
const P = {brake: 660, adjust: 690, hover0: 785, hover1: 810, cut: 0, td: T.td - T.pdi}; // MODEL phase ends (s)
const H = {pdi: 18000, brake: 3000, adjust: 2400, hover: 100, cut: 3.0};
const V_CUT = 1.4; // m/s down at engine off [E]
P.cut = P.td - (Math.sqrt(V_CUT * V_CUT + 2 * GL * H.cut) - V_CUT) / GL;
const KH = (VH0 - 25) / (ISP_G * Math.log(M_PDI / (M_PDI - MDOT * P.brake))); // the thrust's horizontal share in braking
const herm = (s, h0, h1, v0, v1, D) => {
  const s2 = s * s;
  const s3 = s2 * s;
  const h = h0 * (2 * s3 - 3 * s2 + 1) + h1 * (-2 * s3 + 3 * s2) + v0 * D * (s3 - 2 * s2 + s) + v1 * D * (s3 - s2);
  const dh = (h0 * (6 * s2 - 6 * s) + h1 * (-6 * s2 + 6 * s) + v0 * D * (3 * s2 - 4 * s + 1) + v1 * D * (3 * s2 - 2 * s)) / D;
  const ddh = (h0 * (12 * s - 6) + h1 * (-12 * s + 6) + v0 * D * (6 * s - 4) + v1 * D * (6 * s - 2)) / (D * D);
  return [h, dh, ddh];
};
const massAt = (tau) => {
  // full thrust in braking; after that the thrust that holds the profile (≈ m(g + a)), integrated coarsely (MODEL)
  if (tau <= P.brake) return M_PDI - MDOT * Math.max(0, tau);
  const m1 = M_PDI - MDOT * P.brake;
  const u = Math.min(tau, P.td) - P.brake;
  return m1 - ((m1 * (GL + 0.4)) / ISP_G) * u;
};
// the horizontal distance still to go at each phase (integrated at load)
const RANGE_TAB = (() => {
  const out = [];
  let x = 0;
  for (let tau = 0; tau <= P.td + 1e-6; tau += 0.5) {
    out.push(x);
    x += vhAt(tau) * 0.5;
  }
  return {tab: out, total: x};
})();
function vhAt(tau) {
  if (tau <= 0) return VH0;
  if (tau < P.brake) return VH0 - KH * ISP_G * Math.log(M_PDI / (M_PDI - MDOT * tau));
  if (tau < P.adjust) return 25 - 15 * ((tau - P.brake) / (P.adjust - P.brake));
  if (tau < P.hover0) return 10 * (1 - (tau - P.adjust) / (P.hover0 - P.adjust));
  if (tau < P.hover1) return 0;
  if (tau < P.hover1 + 20) return 0.6 * Math.sin((Math.PI * (tau - P.hover1)) / 20); // the avoidance shift (≈8 m)
  return 0;
}
export const RANGE = RANGE_TAB.total;
/** {h, vv (up +), vh, x (m still to go), thrust (N), m (kg), pitch (rad from vertical, + = thrust back), phase 0..6} */
export function descentAt(t) {
  const tau = t - T.pdi;
  const xLeft = (u) => RANGE - (u <= 0 ? VH0 * u : RANGE_TAB.tab[Math.min(RANGE_TAB.tab.length - 1, Math.floor(u / 0.5))]);
  const out = (h, vv, phase, thrust, pitch) => ({h, vv, vh: vhAt(tau), x: xLeft(tau), thrust, m: massAt(tau), pitch, phase});
  if (tau < 0) return out(H.pdi, 0, 0, 0, (Math.PI / 2) * 0.96);
  if (tau < P.brake) {
    const [h, dh, ddh] = herm(tau / P.brake, H.pdi, H.brake, 0, -18, P.brake);
    const m = massAt(tau);
    const ah = (F_MAX * KH) / m;
    const vh = vhAt(tau);
    const up = ddh + GL - (vh * vh) / (RM + h);
    return {...out(h, dh, 1, F_MAX, Math.atan2(ah, Math.max(0.01, up))), vv: dh};
  }
  if (tau < P.adjust) {
    const [h, dh] = herm((tau - P.brake) / (P.adjust - P.brake), H.brake, H.adjust, -18, -20, P.adjust - P.brake);
    const k = (tau - P.brake) / (P.adjust - P.brake);
    const p0 = PITCH_BRAKE_END - 0.05;
    return out(h, dh, 2, massAt(tau) * (GL + 0.6), p0 * (1 - k * k * (3 - 2 * k)) + 0.05);
  }
  if (tau < P.hover0) {
    const [h, dh, ddh] = herm((tau - P.adjust) / (P.hover0 - P.adjust), H.adjust, H.hover, -20, 0, P.hover0 - P.adjust);
    return out(h, dh, 3, massAt(tau) * (GL + ddh), 0.05 * (1 - (tau - P.adjust) / (P.hover0 - P.adjust)));
  }
  if (tau < P.hover1) return out(H.hover, 0, 4, massAt(tau) * GL, 0);
  if (tau < P.cut) {
    const [h, dh, ddh] = herm((tau - P.hover1) / (P.cut - P.hover1), H.hover, H.cut, 0, -V_CUT, P.cut - P.hover1);
    const sh = tau < P.hover1 + 20 ? 0.04 * Math.sin((2 * Math.PI * (tau - P.hover1)) / 20) : 0;
    return out(h, dh, 5, massAt(tau) * (GL + ddh), sh);
  }
  if (tau < P.td) {
    const u = tau - P.cut;
    return out(Math.max(0, H.cut - V_CUT * u - (GL * u * u) / 2), -(V_CUT + GL * u), 5.5, 0, 0);
  }
  return out(0, 0, 6, 0, 0);
}
let PITCH_BRAKE_END = 1.0;
PITCH_BRAKE_END = descentAt(T.pdi + P.brake - 1e-3).pitch;
export const DESC = {P, H, M_PDI, F_MAX, td: P.td};

// ------------------------------------------------------------ the ascent (seconds after lift-off)
const ASC_M0 = 700; // kg [D]
const ASC_MDOT = 3000 / ISP_G; // 0.97 kg/s
/** {h (m), v (m/s), burning, acc (m/s^2), m (kg), pitch (rad from vertical)} */
export function ascentAt(u) {
  if (u <= 0) return {h: 0, v: 0, burning: false, acc: 0, m: ASC_M0, pitch: 0};
  const b = Math.min(u, T.burn);
  const m = ASC_M0 - ASC_MDOT * b;
  // speed from the rocket equation less the gravity and steering losses (×0.85, MODEL); 15 km perilune at cut-off
  const v = 0.85 * ISP_G * Math.log(ASC_M0 / m);
  const s = b / T.burn;
  const h = u < 10 ? 0.5 * (3000 / ASC_M0 - GL) * u * u : 31 + (15000 - 31) * (s * s * (3 - 2 * s));
  const pitch = u < 10 ? 0 : Math.min(1.45, ((u - 10) / 60) * 1.2);
  return {h, v, burning: u < T.burn, acc: u < T.burn ? 3000 / m : 0, m, pitch};
}

// ------------------------------------------------------------ the rendezvous: range to the orbiter (MODEL points, log)
const RV = [
  [T.dock - 3 * 3600, 50000],
  [T.dock - 3600, 5000],
  [T.dock - 1200, 1000],
  [T.dock - 300, 100],
  [T.dock - 60, 5],
  [T.dock - 8, 0.4],
  [T.dock, 0],
];
export function rangeAt(t) {
  if (t <= RV[0][0]) return RV[0][1];
  if (t >= T.dock) return 0;
  let i = 0;
  while (t > RV[i + 1][0]) i++;
  const [a, ra] = RV[i];
  const [b, rb] = RV[i + 1];
  const u = (t - a) / (b - a);
  if (rb <= 0) return ra * (1 - u);
  return Math.exp(Math.log(ra) + (Math.log(rb) - Math.log(ra)) * u);
}

// ------------------------------------------------------------ the skip entry (seconds after the 120 km interface)
// [t, h km, v m/s, g] fitted to CCL21 Fig. 6 shape and the sourced points (MODEL)
const ENT = [
  [0, 120, 10660, 0],
  [40, 92, 10640, 0.3],
  [80, 70, 10300, 1.6],
  [105, 62, 9500, 4.2],
  [130, 63, 8500, 3.6],
  [165, 75, 7600, 1.6],
  [200, 98, 7150, 0.4],
  [240, 120, 7040, 0.05],
  [400, 132, 6930, 0],
  [560, 125, 6990, 0],
  [640, 110, 7040, 0.05],
  [700, 85, 7000, 0.6],
  [760, 60, 5700, 2.8],
  [810, 45, 3300, 3.4],
  [860, 32, 1500, 1.8],
  [920, 22, 600, 0.9],
  [980, 13, 260, 0.8],
  [1000, 10.5, 200, 1.0], // the drogue (2 m²)
  [1015, 9.2, 60, 2.2], // the main canopy (~50 m²)
  [1040, 8.6, 22, 1.1],
  [1560, 0, 12.5, 1],
];
export const CHUTE = {drogue: T.entry + 1000, main: T.entry + 1015};
export function entryAt(u) {
  if (u <= 0) return {h: ENTRY_H - V_ENTRY * Math.sin(5.75 * D2R) * u, v: V_ENTRY, g: 0};
  if (u >= ENT[ENT.length - 1][0]) return {h: 0, v: 0, g: 1};
  let i = 0;
  while (u > ENT[i + 1][0]) i++;
  const a = ENT[i];
  const b = ENT[i + 1];
  const f = (u - a[0]) / (b[0] - a[0]);
  const e = f * f * (3 - 2 * f);
  // altitude and speed: smooth between the points; the chute descent linear in time
  const k = i >= ENT.length - 2 ? f : e;
  return {h: (a[1] + (b[1] - a[1]) * k) * 1000, v: a[2] + (b[2] - a[2]) * k, g: a[3] + (b[3] - a[3]) * e};
}
/** the downrange fraction from the interface to the ground (for the sub-point): ∝ distance flown (MODEL) */
const DR = (() => {
  const out = [];
  let s = 0;
  for (let u = 0; u <= 1560; u += 2) {
    out.push(s);
    s += entryAt(u).v * 2;
  }
  return {tab: out, total: s};
})();
export const downrange = (u) => (u <= 0 ? 0 : DR.tab[Math.min(DR.tab.length - 1, Math.floor(u / 2))] / DR.total);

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
  return `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}/2024`;
};
export const mmss = (s) => `${p2(Math.max(0, s) / 60)}:${p2(Math.max(0, s) % 60)}`;

// ------------------------------------------------------------ the state at a time
const sm = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export function stateAt(t) {
  const x = {t, clock: hms(t), date: dmy(t)};
  x.desc = descentAt(t);
  x.landed = t >= T.td;
  x.legs = sm(T.pdi - 1800, T.pdi - 1500, t); // deployed before the descent (MODEL time)
  // the drill: string down 0 -> 1.1 m [S]; the core bag stays in the string until the seal (MODEL)
  x.depth = t < T.drill1 ? DRILL.depth * Math.min(1, Math.max(0, (t - T.drill0) / (T.drill1 - T.drill0))) : DRILL.depth * (1 - sm(T.drill1, T.drill1 + 1800, t));
  x.drilling = t >= T.drill0 && t < T.drill1;
  x.cored = t < T.drill0 ? 0 : Math.min(DRILL.depth, x.depth + (t >= T.drill1 ? DRILL.depth : 0));
  // the scoops: 8 cycles reach -> lift -> pour between scoop0 and scoop1 [S 8, M times]
  const n = (t - T.scoop0) / ((T.scoop1 - T.scoop0) / 8);
  x.scoopN = Math.max(0, Math.min(8, Math.floor(n + 1e-9)));
  x.scoopPh = t >= T.scoop0 && t < T.scoop1 ? n - Math.floor(n) : -1;
  x.sealed = t >= T.seal;
  x.jinchan = sm(T.jinchan, T.jinchan + 1800, t);
  x.flag = sm(T.flag, T.flag + 60, t);
  // the ascent
  x.asc = ascentAt(t - T.lift);
  x.lifted = t >= T.lift;
  // the rendezvous and the transfer (4 ratchet strokes between dock + 30 min and 07:24, MODEL)
  x.range = rangeAt(t);
  x.docked = t >= T.dock;
  x.claws = sm(T.dock, T.dock + T.claws, t);
  const tr = Math.min(1, Math.max(0, (t - (T.moved - 360)) / 360));
  x.transfer = (Math.floor(tr * 4) + sm(0, 1, (tr * 4) % 1 * 1.4)) / 4;
  if (tr >= 1) x.transfer = 1;
  x.dropped = t >= T.drop;
  // the return
  x.ent = entryAt(t - T.entry);
  x.retFree = t >= T.sep;
  x.drogue = t >= CHUTE.drogue && t < CHUTE.main + 3 ? Math.min(1, (t - CHUTE.drogue) / 2) : 0;
  x.main = t >= CHUTE.main ? Math.min(1, (t - CHUTE.main) / 6) : 0;
  x.ground = t >= T.land;
  return x;
}
