// Crew Dragon Demo-2 (C206 Endeavour, 30 May – 2 Aug 2020) as functions of one number: t, seconds from liftoff
// (T+0 = 19:22:45 UTC, 30/05/2020). Three stretches of the 64-day flight carry the film:
//  - the ascent: the stack's speed and height are the SpaceX webcast's Stage 2 readout (FACTS §3 [WC]; it shows the
//    upper stack from liftoff), monotone-interpolated; the downrange track integrated from speed and climb [D];
//  - the rendezvous (31/05): Dragon's docking-ring tip relative to IDA-2 in the station's orbital frame (x ahead along
//    the velocity, y up), through the waypoints of FACTS §4 at their published minutes [S]; the paths between are a
//    model [M] (a quarter ellipse from 400 m below to 220 m ahead, a decelerating run-in, ~0.08 m/s at the end [D]);
//  - the return (02/08): trunk off, the 11 min 22 s deorbit burn on 4 forward Dracos, the nose cone shut, entry
//    interface at 18:36 [S], then a point-mass entry (exponential air, CdA, L/D 0.25 with a constant bank [M]) tuned
//    so the drogues fire at ~5.5 km near 18:43 [S]; the drogue and main phases are tied to the published heights and
//    speeds and to the splash at 18:47:50 [S] ±20 s; the lift onto GO Navigator at 19:17 and the hatch at 19:59 [S].
// No three.js here.

export const T0_UTC = Date.UTC(2020, 4, 30, 19, 22, 45);
const KMH = 1 / 3.6;
const D2R = Math.PI / 180;
const utc = (mo, d, h, m, s = 0) => (Date.UTC(2020, mo - 1, d, h, m, s) - T0_UTC) / 1000;
const mmss = (m, s) => m * 60 + s;
const smooth01 = (u) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};
const clamp01 = (u) => Math.min(1, Math.max(0, u));

// ------------------------------------------------------------ the marks (s from liftoff)
export const EV = {
  // pad
  armRetract: -42 * 60, // [S] plan (and the NASA blog)
  lesArm: -37 * 60, // [S]
  ign: -3, // [S]
  liftoff: 0,
  maxq: 58, // [S] plan; ~20 kPa [D]
  meco: mmss(2, 36), // [S] HUD
  sep: 157, // [S] plan 2:36, [E] second
  s2ign: mmss(2, 44), // [S] plan
  seco: mmss(8, 53), // [S] HUD
  dragonSep: mmss(12, 0), // [S]
  noseOpen: mmss(12, 46), // [S] plan
  // rendezvous (31/05)
  approach: utc(5, 31, 12, 11), // [S] Approach Initiation, 7.5 km behind and below
  wp0: utc(5, 31, 12, 57), // [S] 400 m below
  wp0Leave: utc(5, 31, 13, 1), // [M]
  wp1: utc(5, 31, 13, 22), // [S] 220 m ahead
  wp1Leave: utc(5, 31, 13, 40), // after the crew's manual flight test [M]
  softExtend: utc(5, 31, 13, 55), // the soft-capture ring out before the run-in [M]
  wp2: utc(5, 31, 14, 10), // [S] 20 m
  wp2Leave: utc(5, 31, 14, 12), // [S]
  contact: utc(5, 31, 14, 16), // [S] soft capture
  retract: utc(5, 31, 14, 20), // the ring pulls the vehicles together [M]
  hard: utc(5, 31, 14, 27), // [S] 12 hooks
  // return (02/08)
  undock: utc(8, 1, 23, 35), // [S]
  trunk: utc(8, 2, 17, 52), // [S]
  deorbit: utc(8, 2, 17, 56), // [S]
  deorbitOff: utc(8, 2, 18, 7, 22), // [S] 11 min 22 s
  noseClose: utc(8, 2, 18, 10), // [S]
  ei: utc(8, 2, 18, 29, 45), // 121.9 km in the model [M] (GEOMETRY.md §3); NASA's "entry" mark 18:36 [S] falls at ~67 km
  eiNasa: utc(8, 2, 18, 36), // [S]
  splash: utc(8, 2, 18, 47, 50), // [S] ±20 s
  hoist: utc(8, 2, 19, 17), // [S]
  hatch: utc(8, 2, 19, 59), // [S]
};
export const T_START = EV.armRetract - 60;

// ------------------------------------------------------------ the webcast readouts [t, km/h, km] (FACTS §3)
const HUD = [
  [29, 452, 1.6], [44, 788, 4.2], [57, 959, 7.3], [69, 1162, 10.7], [89, 1917, 18.7], [119, 3652, 38.8], [137, 5114, 55.8],
  [147, 5964, 66.7], [152, 6432, 72.5], [156, 6760, 78.6], [158, 6780, 79.8], [160, 6744, 82.3], [168, 6602, 91.6],
  [170, 6613, 93.8], [179, 6690, 104], [209, 7060, 134], [239, 7623, 158], [299, 9426, 189], [359, 12012, 201],
  [419, 15453, 200], [479, 20376, 198], [520, 25254, 197], [532, 26957, 197], [533, 26996, 198], [534, 27007, 198],
  [536, 27012, 198], [599, 27008, 199], [659, 27003, 200], [719, 26998, 201], [900, 26990, 202],
];
function pchip(xs, ys) {
  const n = xs.length;
  const d = new Array(n).fill(0);
  const m = [];
  for (let i = 0; i < n - 1; i++) m.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  d[0] = m[0];
  d[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) d[i] = 0;
    else {
      const w1 = 2 * (xs[i + 1] - xs[i]) + (xs[i] - xs[i - 1]);
      const w2 = xs[i + 1] - xs[i] + 2 * (xs[i] - xs[i - 1]);
      d[i] = (w1 + w2) / (w1 / m[i - 1] + w2 / m[i]);
    }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (xs[mid] <= x) lo = mid;
      else hi = mid;
    }
    const h = xs[hi] - xs[lo];
    const u = (x - xs[lo]) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[lo] + (u3 - 2 * u2 + u) * h * d[lo] + (-2 * u3 + 3 * u2) * ys[hi] + (u3 - u2) * h * d[hi];
  };
}
// the first 29 s: speed as a power of time to the first readout [M]
const vEarly = (t) => (t <= 0 ? 0 : 452 * KMH * Math.pow(Math.min(t, 29) / 29, 1.25));
const vHud = pchip(HUD.map((r) => r[0]), HUD.map((r) => r[1] * KMH));
const hHud = pchip(HUD.map((r) => r[0]), HUD.map((r) => r[2] * 1000));
export const ASC_END = 900;
const DT = 0.1;
const NA = Math.round(ASC_END / DT) + 1;
const AT = {h: new Float64Array(NA), v: new Float64Array(NA), x: new Float64Array(NA), dh: new Float64Array(NA), vx: new Float64Array(NA)};
{
  let h = 0;
  for (let i = 0; i < NA; i++) {
    const t = i * DT;
    const vE = vEarly(t);
    if (t < 29) {
      AT.h[i] = h;
      AT.v[i] = vE;
      h += vEarly(t + DT / 2) * DT;
    } else {
      const k = smooth01((t - 29) / 12);
      AT.v[i] = t < 41 ? vE + (vHud(t) - vE) * k : vHud(t);
      AT.h[i] = t < 41 ? h + (hHud(t) - h) * k : hHud(t);
      if (t < 41) h += AT.v[i] * DT * 0.97;
    }
  }
  for (let i = 0; i < NA; i++) {
    const a = Math.max(0, i - 10);
    const b = Math.min(NA - 1, i + 10);
    AT.dh[i] = (AT.h[b] - AT.h[a]) / ((b - a) * DT);
    // the first seconds go straight up [M]
    const vh = Math.sqrt(Math.max(0, AT.v[i] ** 2 - AT.dh[i] ** 2));
    AT.vx[i] = vh * smooth01((i * DT - 8) / 20);
  }
  let x = 0;
  for (let i = 1; i < NA; i++) {
    x += 0.5 * (AT.vx[i] + AT.vx[i - 1]) * DT;
    AT.x[i] = x;
  }
}
const atA = (arr, t) => {
  const u = Math.min(NA - 1.0001, Math.max(0, t / DT));
  const i = Math.floor(u);
  return arr[i] + (arr[i + 1] - arr[i]) * (u - i);
};
/** the stack's height (m) at t, cheap (the smoke follows it) */
export const ascH = (t) => (t <= 0 ? 0 : atA(AT.h, Math.min(ASC_END, t)));
export const ascX = (t) => (t <= 0 ? 0 : atA(AT.x, Math.min(ASC_END, t)));
export const ascTilt = (t) => pathTilt(Math.min(ASC_END, Math.max(0, t)));
/** the flight-path angle from vertical (the stack's tilt toward +x, downrange) */
const pathTilt = (t) => (t < 2 ? 0 : Math.atan2(atA(AT.vx, t), Math.max(1, atA(AT.dh, t))));
/** the booster after separation: a ballistic arc falling behind (it lands on OCISLY ~510 km out, not followed) [M] */
function boosterAt(t) {
  if (t < EV.sep) return null;
  const dt = t - EV.sep;
  const h0 = atA(AT.h, EV.sep);
  const x0 = atA(AT.x, EV.sep);
  const vh0 = atA(AT.dh, EV.sep);
  const vx0 = atA(AT.vx, EV.sep);
  return {h: h0 + vh0 * dt - 4.9 * dt * dt, x: x0 + vx0 * dt * 0.98 - 1.5 * dt * dt, tilt: pathTilt(EV.sep) + Math.min(2.6, dt * 0.25)};
}

// ------------------------------------------------------------ engines
const ramp = (t, a, d = 0.5) => clamp01((t - a) / d);
const cut = (t, b, d = 0.4) => (t < b ? 1 : Math.max(0, 1 - (t - b) / d));
export const merlinLit = (t) => ramp(t, EV.ign, 0.6) * cut(t, EV.meco);
export const mvacLit = (t) => ramp(t, EV.s2ign, 0.8) * cut(t, EV.seco);
/** the 4 forward Dracos, the deorbit burn (pulsing [E] → shown steady) */
export const fwdDracoLit = (t) => ramp(t, EV.deorbit, 1) * cut(t, EV.deorbitOff, 1);

// ------------------------------------------------------------ the rendezvous: the ring tip relative to IDA-2 (m)
// x ahead of the station along the velocity, y up (zenith); Dragon's nose points at the port (−x) once on the axis.
const TIP = 0.0; // the ring tip touches the IDA face at x = 0
export function dockRel(t) {
  if (t < EV.approach) return {x: -7500, y: -2000, pitch: 0};
  if (t < EV.wp0) {
    // from 7.5 km behind and below, rising and closing to 400 m below [S] endpoints, [M] path
    const u = smooth01((t - EV.approach) / (EV.wp0 - EV.approach));
    return {x: -7500 * Math.pow(1 - u, 1.6), y: -2000 + (2000 - 400) * Math.pow(u, 0.8), pitch: 0};
  }
  if (t < EV.wp0Leave) return {x: 0, y: -400, pitch: 0};
  if (t < EV.wp1) {
    // a quarter ellipse up and ahead onto the docking axis [M]
    const th = (Math.PI / 2) * smooth01((t - EV.wp0Leave) / (EV.wp1 - EV.wp0Leave));
    return {x: 220 * Math.sin(th), y: -400 * Math.cos(th), pitch: 0};
  }
  if (t < EV.wp1Leave) return {x: 220, y: 0, pitch: 0};
  if (t < EV.wp2) {
    const u = (t - EV.wp1Leave) / (EV.wp2 - EV.wp1Leave);
    return {x: 20 + 200 * (1 - smooth01(u)), y: 0, pitch: 0};
  }
  if (t < EV.wp2Leave) return {x: 20, y: 0, pitch: 0};
  if (t < EV.contact) {
    // 20 m in 240 s: ~0.1 m/s at the start, ~0.05 at contact [D]/[M]
    const u = (t - EV.wp2Leave) / (EV.contact - EV.wp2Leave);
    return {x: TIP + 20 * (1 - (1.33 * u - 0.33 * u * u)), y: 0, pitch: 0};
  }
  return {x: TIP, y: 0, pitch: 0};
}
/** closing speed along the axis (m/s), from the path itself */
export const closing = (t) => {
  const a = dockRel(t - 1);
  const b = dockRel(t + 1);
  return -Math.hypot(b.x - a.x, b.y - a.y) / 2 * Math.sign(b.x - a.x || -1);
};
export const softAt = (t) => smooth01((t - EV.softExtend) / 40) * (1 - smooth01((t - EV.retract) / 300));
export const hooksAt = (t) => smooth01((t - (EV.hard - 40)) / 40);
/** how far the capsule body is pushed off the face while the ring is out (the ring's reach, m) */
export const ringGap = (t) => (t < EV.contact ? 0 : 0.35 * (1 - smooth01((t - EV.retract) / 300)));

// ------------------------------------------------------------ the return: entry model, tabulated once
export const RE = 6371e3;
// EI at 400,000 ft (121.9 km) [S convention]; effective vertical L/D 0.15 (= 0.25 × cos 53°) [M] (GEOMETRY.md §3)
const ENTRY = {h0: 121.9e3, v0: 7850, gamma0: -1.3 * D2R, m: 9616, cda: 1.3 * Math.PI * 1.85 ** 2, ld: 0.25, bank: 53.13 * D2R};
const rho = (h) => 1.225 * Math.exp(-h / 7200) * (h > 80e3 ? Math.exp(-(h - 80e3) / 28000) : 1);
export const DROGUE = {h: 5500, v: 563 * KMH}; // [S]
export const MAIN = {h: 1830, v: 191 * KMH}; // [S] 6,000 ft
const VSPLASH = 7.0; // [S] ~7 m/s
const ET = {};
/** integrate from EI until the drogue height; returns the tables */
function integrate(gamma0) {
  const o = {t: [], h: [], v: [], x: [], g: [], gam: []};
  let h = ENTRY.h0;
  let v = ENTRY.v0;
  let gam = gamma0;
  let x = 0;
  let t = 0;
  const dt = 0.25;
  const g0 = 9.80665;
  while (h > DROGUE.h && t < 1500) {
    const r = RE + h;
    const g = g0 * (RE / r) ** 2;
    const D = 0.5 * rho(h) * v * v * ENTRY.cda / ENTRY.m;
    const Lf = D * ENTRY.ld * Math.cos(ENTRY.bank);
    o.t.push(t);
    o.h.push(h);
    o.v.push(v);
    o.x.push(x);
    o.g.push(Math.hypot(D, Lf) / g0);
    o.gam.push(gam);
    const dv = -D - g * Math.sin(gam);
    const dg = (Lf + (v * v / r - g) * Math.cos(gam)) / v;
    v += dv * dt;
    gam += dg * dt;
    h += v * Math.sin(gam) * dt;
    x += v * Math.cos(gam) * (RE / r) * dt;
    t += dt;
  }
  o.tDrogue = t;
  o.vAtDrogue = v;
  return o;
}
// the flight-path angle at 121.9 km is bisected so the drogues fire at 18:43:00 (published ~18:43) [M]
const T_DROGUE_PUB = utc(8, 2, 18, 43, 0);
{
  let lo = -0.3 * D2R;
  let hi = -4 * D2R;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (EV.ei + integrate(mid).tDrogue > T_DROGUE_PUB) lo = mid;
    else hi = mid;
  }
  ENTRY.gamma0 = (lo + hi) / 2;
  Object.assign(ET, integrate(ENTRY.gamma0));
}
// the published sequence after the drogue: drogues to 1.83 km, mains to the splash [S] heights/speeds; timings [D]
export const EVR = {};
{
  // the model reaches 5.5 km at EI + ET.tDrogue; pin the drogues there
  EVR.drogue = EV.ei + ET.tDrogue;
  // drogue phase: speed falls from v(5.5 km) to ~ main-deploy speed; the time is set by the main phase ending at the
  // splash: mains 1,830 m at ~7.6 m/s mean after the first ~8 s of disreef ⇒ ~245 s [D]
  EVR.main = EVR.drogue + 50; // "a minute later" [D]
  EVR.drogueModelGap = EVR.drogue - T_DROGUE_PUB;
}
const DRO = (() => {
  // h(t) between the drogues and the mains: from 5.5 km to 1.83 km in (main − drogue) s, the speed easing from
  // ~v at drogue to ~53 m/s [M] (a curve through the published endpoints)
  const t0 = EVR.drogue;
  const t1 = EVR.main;
  const v0 = ET.vAtDrogue;
  const v1 = MAIN.v;
  const T = t1 - t0;
  // v(t) = v1 + (v0 − v1)·e^(−t/τ); choose τ so ∫v = 5500 − 1830
  const need = DROGUE.h - MAIN.h;
  let tau = 5;
  for (let i = 0; i < 60; i++) {
    const s = v1 * T + (v0 - v1) * tau * (1 - Math.exp(-T / tau));
    tau *= s > need ? 0.9 : 1.08;
  }
  return {t0, t1, v0, v1, tau};
})();
function descent(t) {
  if (t < DRO.t1) {
    const s = t - DRO.t0;
    const v = DRO.v1 + (DRO.v0 - DRO.v1) * Math.exp(-s / DRO.tau);
    const fallen = DRO.v1 * s + (DRO.v0 - DRO.v1) * DRO.tau * (1 - Math.exp(-s / DRO.tau));
    return {h: Math.max(MAIN.h, DROGUE.h - fallen), v};
  }
  // mains: 53 → 7 m/s within ~12 s, then steady to the splash
  const s = t - DRO.t1;
  const T = EV.splash - DRO.t1;
  const v = VSPLASH + (MAIN.v - VSPLASH) * Math.exp(-s / 4);
  const raw = VSPLASH * s + (MAIN.v - VSPLASH) * 4 * (1 - Math.exp(-s / 4));
  const rawEnd = VSPLASH * T + (MAIN.v - VSPLASH) * 4 * (1 - Math.exp(-T / 4));
  return {h: Math.max(0, MAIN.h * (1 - raw / rawEnd)), v: s < T ? v : 0};
}
const etAt = (key, s) => {
  const u = Math.min(ET.t.length - 1.0001, Math.max(0, s / 0.25));
  const i = Math.floor(u);
  return ET[key][i] + (ET[key][i + 1] - ET[key][i]) * (u - i);
};
export const ENTRY_MODEL = {...ENTRY, tDrogue: ET.tDrogue, drogueAt: EVR.drogue, mainAt: EVR.main, gapToPublished: EVR.drogueModelGap, peakG: Math.max(...ET.g), downrange: ET.x[ET.x.length - 1]};
/** the return: altitude, speed, plasma 0..1, g, downrange from EI (m) */
export function returnAt(t) {
  if (t < EV.ei) return {h: 210e3 - (210e3 - ENTRY.h0) * smooth01((t - EV.deorbitOff) / (EV.ei - EV.deorbitOff)), v: 7600, plasma: 0, g: 0, x: 0};
  if (t < EVR.drogue) {
    const s = t - EV.ei;
    const h = etAt('h', s);
    const v = etAt('v', s);
    // heating ~ sqrt(rho)·v³, normalised to the model's peak [M]
    const q = Math.sqrt(rho(h)) * v ** 3;
    return {h, v, plasma: Math.min(1, q / QMAX), g: etAt('g', s), x: etAt('x', s), gamma: etAt('gam', s)};
  }
  const d = descent(t);
  return {...d, plasma: 0, g: 1, x: ET.x[ET.x.length - 1]};
}
const QMAX = Math.max(...ET.h.map((h, i) => Math.sqrt(rho(h)) * ET.v[i] ** 3));
/** the chutes: drogues line-stretch and inflate, cut at the mains; mains reefed then disreefed [S] reefing, [M] seconds */
export const droguesAt = (t) => (t < EVR.drogue || t > EVR.main + 1.5 ? 0 : smooth01((t - EVR.drogue) / 1.6));
// the mains are cut at the splash [S] and settle on the water [M]: shown fading over 6 s
export const mainsAt = (t) => (t < EVR.main ? 0 : smooth01((t - EVR.main) / 2.5) * (1 - smooth01((t - EV.splash) / 6)));
export const reefAt = (t) => smooth01((t - EVR.main - 4) / 4);

// ------------------------------------------------------------ recovery [S] times; motions [M]
/** the capsule's place relative to the ship's stern hook: 0 in the water off the stern, 1 in the nest */
export const liftAt = (t) => smooth01((t - (EV.hoist - 240)) / 420);

// ------------------------------------------------------------ the phase line
const PHASE = [
  [T_START, 'PHI HÀNH ĐOÀN TRONG TÀU · CẦU DẪN NỐI CỬA'],
  [EV.armRetract, 'CẦU DẪN LÙI RA (T−42 PHÚT)'],
  [EV.lesArm, 'KÍCH HOẠT HỆ THOÁT HIỂM SUPERDRACO'],
  [-60, 'NẠP NHIÊN LIỆU XONG · ĐẾM NGƯỢC'],
  [EV.ign, '9 MERLIN KHỞI ĐỘNG'],
  [EV.liftoff, 'RỜI BỆ 39A'],
  [EV.maxq, 'ÁP SUẤT ĐỘNG CỰC ĐẠI (~20 KPA)'],
  [EV.meco, 'TẮT 9 ĐỘNG CƠ (MECO)'],
  [EV.sep, 'TÁCH TẦNG'],
  [EV.s2ign, 'TẦNG 2 ĐỐT · TẦNG 1 VỀ TÀU OCISLY'],
  [EV.seco, 'TẮT TẦNG 2 · VÀO QUỸ ĐẠO 190×211 KM'],
  [EV.dragonSep, 'DRAGON TÁCH KHỎI TẦNG 2'],
  [EV.noseOpen, 'MỞ NẮP MŨI'],
  [EV.noseOpen + 60, 'BAY ĐUỔI TRẠM 19 GIỜ · 5 LẦN ĐỐT DRACO'],
  [EV.approach, 'BẮT ĐẦU TIẾP CẬN · CÁCH 7,5 KM'],
  [EV.wp0, 'ĐIỂM CHỜ 0 · 400 M DƯỚI TRẠM'],
  [EV.wp0Leave, 'VÒNG LÊN TRỤC GHÉP'],
  [EV.wp1, 'ĐIỂM CHỜ 1 · 220 M TRƯỚC TRẠM'],
  [EV.wp1Leave, 'TIẾN VÀO DỌC TRỤC GHÉP'],
  [EV.wp2, 'ĐIỂM CHỜ 2 · 20 M · CHỜ LỆNH'],
  [EV.wp2Leave, 'CHẶNG CUỐI · ~0,1 M/S'],
  [EV.contact, 'BẮT MỀM (SOFT CAPTURE)'],
  [EV.retract, 'VÒNG BẮT KÉO HAI TÀU SÁT VÀO'],
  [EV.hard, '12 MÓC KHÓA · BẮT CỨNG'],
  [EV.hard + 600, '62 NGÀY TRÊN TRẠM'],
  [EV.undock, 'RỜI TRẠM'],
  [EV.trunk, 'BỎ THÂN ĐUÔI (TRUNK)'],
  [EV.deorbit, 'ĐỐT HÃM 4 DRACO MŨI · 11 PHÚT 22 GIÂY'],
  [EV.deorbitOff, 'TẮT MÁY · HẠ ĐIỂM THẤP XUỐNG ~42 KM'],
  [EV.noseClose, 'ĐÓNG NẮP MŨI'],
  [EV.ei, 'CHẠM RÌA KHÍ QUYỂN 122 KM · TRÊN THÁI BÌNH DƯƠNG'],
  [EV.ei + 240, 'PLASMA · MẤT LIÊN LẠC ~6 PHÚT'],
  [EV.eiNasa, 'QUA MIỀN NAM MEXICO · ~67 KM'],
  [EV.eiNasa + 150, 'KHIÊN NHIỆT ~1.930 °C · GIẢM TỐC MẠNH NHẤT'],
  [EV.eiNasa + 330, 'HẾT PLASMA · RƠI CHẬM DẦN'],
  [EVR.drogue, '2 DÙ PHANH · 5,5 KM'],
  [EVR.main, '4 DÙ CHÍNH · 1,8 KM'],
  [EV.splash, 'CHẠM BIỂN · VỊNH MEXICO'],
  [EV.splash + 60, 'XUỒNG NHANH KIỂM TRA HƠI NHIÊN LIỆU'],
  [EV.hoist - 240, 'TÀU GO NAVIGATOR NHẤC TÀU LÊN'],
  [EV.hoist, 'NẰM TRONG Ổ TRÊN BOONG'],
  [EV.hatch, 'MỞ CỬA HÔNG · PHI HÀNH ĐOÀN RA'],
];
export const phaseAt = (t) => (PHASE.filter(([a]) => a <= t).pop() ?? PHASE[0])[1];
export const EVENTS = [
  {t: EV.liftoff, key: 'liftoff', name: 'RỜI BỆ'},
  {t: EV.dragonSep, key: 'orbit', name: 'QUỸ ĐẠO'},
  {t: EV.contact, key: 'dock', name: 'GHÉP TRẠM'},
  {t: EV.deorbit, key: 'deorbit', name: 'ĐỐT HÃM'},
  {t: EV.ei, key: 'ei', name: 'KHÍ QUYỂN'},
  {t: EVR.main, key: 'main', name: 'DÙ'},
  {t: EV.splash, key: 'splash', name: 'CHẠM BIỂN'},
];

// ------------------------------------------------------------ the console's clock scale: three stretches side by side
const SEGS = [
  [T_START, 900, 0, 0.34],
  [EV.approach - 600, EV.hard + 600, 0.36, 0.64],
  [EV.trunk - 300, EV.hatch + 60, 0.66, 1],
];
export const uOfT = (t) => {
  for (let i = 0; i < SEGS.length; i++) {
    const [a, b, u0, u1] = SEGS[i];
    if (t <= b) return t < a ? (i ? SEGS[i - 1][3] + (u0 - SEGS[i - 1][3]) * 0.5 : u0) : u0 + ((t - a) / (b - a)) * (u1 - u0);
  }
  return 1;
};
export const tOfU = (u) => {
  for (const [a, b, u0, u1] of SEGS) if (u <= u1) return u < u0 ? a : a + ((u - u0) / (u1 - u0)) * (b - a);
  return SEGS[SEGS.length - 1][1];
};

// ------------------------------------------------------------ the state
const two = (n) => String(n).padStart(2, '0');
export function clockOf(t) {
  const a = Math.abs(t);
  const d = Math.floor(a / 86400);
  const h = Math.floor((a - d * 86400) / 3600);
  const m = Math.floor((a - d * 86400 - h * 3600) / 60);
  const s = Math.floor(a - d * 86400 - h * 3600 - m * 60);
  const sign = t < 0 ? '−' : '+';
  if (a < 3600) return `T ${sign} ${two(m)}:${two(s)}`;
  if (d === 0) return `T ${sign} ${h}:${two(m)}:${two(s)}`;
  return `T ${sign} ${d}N ${two(h)}:${two(m)}`;
}
export const dateOf = (t) => {
  const d = new Date(T0_UTC + t * 1000);
  return `${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};
export const utcOf = (t) => {
  const d = new Date(T0_UTC + t * 1000);
  return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())}`;
};
/** which stretch t belongs to */
export const legOf = (t) => (t < EV.approach - 3600 ? 'ascent' : t < EV.undock ? 'dock' : 'return');
export function stateAt(t) {
  const leg = legOf(t);
  const tt = Math.min(ASC_END, Math.max(0, t));
  const asc = {h: atA(AT.h, tt), v: atA(AT.v, tt), x: atA(AT.x, tt), dh: atA(AT.dh, tt), tilt: pathTilt(tt)};
  const ret = leg === 'return' ? returnAt(t) : null;
  const dk = leg === 'dock' ? dockRel(t) : null;
  return {
    t,
    leg,
    clock: clockOf(t),
    date: dateOf(t),
    utc: utcOf(t),
    phase: phaseAt(t),
    asc,
    booster: boosterAt(tt),
    merlin: merlinLit(t),
    mvac: mvacLit(t),
    sep: t >= EV.sep,
    dragonSep: t >= EV.dragonSep,
    nose: leg === 'ascent' ? smooth01((t - EV.noseOpen) / 20) : leg === 'dock' ? 1 : 1 - smooth01((t - EV.noseClose) / 20),
    arm: smooth01((t - EV.armRetract) / 240),
    released: t >= EV.liftoff,
    dock: dk,
    closing: leg === 'dock' && t > EV.wp1 && t < EV.contact ? Math.abs(closing(t)) : 0,
    soft: leg === 'dock' ? softAt(t) : 0,
    hooks: leg === 'dock' ? hooksAt(t) : leg === 'return' ? (t < EV.undock + 1 ? 1 : 0) : 0,
    gap: leg === 'dock' ? ringGap(t) : 0,
    trunk: !(leg === 'return' && t >= EV.trunk),
    fwdDraco: leg === 'return' ? fwdDracoLit(t) : 0,
    ret,
    drogues: leg === 'return' ? droguesAt(t) : 0,
    mains: leg === 'return' ? mainsAt(t) : 0,
    reef: leg === 'return' ? reefAt(t) : 0,
    splashed: t >= EV.splash,
    lift: leg === 'return' ? liftAt(t) : 0,
    hatchOpen: t >= EV.hatch,
    g: leg === 'return' && ret ? ret.g : leg === 'ascent' ? gAsc(tt) : 0,
  };
}
/** the ascent's load along the path (the speed's rate plus gravity's component), g [D] */
function gAsc(t) {
  if (t < 0.5 || t > EV.seco + 1) return t < 0.5 ? 1 : 0;
  const a = (atA(AT.v, t + 1) - atA(AT.v, t - 1)) / 2;
  const sinG = atA(AT.dh, t) / Math.max(1, atA(AT.v, t));
  return Math.max(0, (a + 9.80665 * sinG) / 9.80665);
}
