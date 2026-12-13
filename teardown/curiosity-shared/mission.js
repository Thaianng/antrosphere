// Curiosity / MSL, 6 August 2012, everything as a function of one clock per sequence (sources: FACTS.md in this folder).
// The clock is UTC seconds of 6 Aug 2012 at Mars (SCET; Earth heard everything 13 min 48 s later [S]).
//  arrive(c): the cruise stage leaves 10 min before entry [S]; the 2 cruise balance masses go at E−489 s [S]; the
//    approach is a radial hyperbola pinned to the entry speed (MODEL path).
//  edl(c): entry from the flown interface (05:10:45.7, 131.1 km above the site, 5,845 m/s, −15.5° [S]) along the FACTS
//    §3.2 point-mass profile (speed, deceleration scaled to the flown 12.61 g peak, heating) with the loft capped as the
//    guided flight flew (MODEL); the chute from Mach 1.76 / 406 m/s / ~12 km [S] to back-shell separation at 1,674 m and
//    78.6 m/s [S] (the curve between: MODEL); the powered descent: approach to 248 m at 32 m/s, constant 32 m/s to 142.7 m,
//    constant deceleration to 0.75 m/s at 21.5 m [S]; the 300 m divert [S] (shape MODEL); the sky crane: 7.5 m bridles out
//    in 5.3 s [S], touchdown at 0.6 m/s at 05:17:57.3 [S]; the flyaway at 45° [S] to an impact ~650 m away [S] (burn and
//    arc MODEL, fitted to the 650 m).
//  drill(s), laser(s): the first drilling (John Klein, sol 182, 8 Feb 2013: Ø 1.6 cm, 6.4 cm deep [S]) and ChemCam's
//    first shots (Coronation, sol 13, 30 shots [S]); their minutes and the Sun's place in the sky: MODEL.
export const RM = 3389.5e3;
export const GM = 4.2828e13;
export const G0 = 3.711;
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const pad = (n) => String(n).padStart(2, '0');
export const hms = (c) => {
  const x = ((Math.floor(c) % 86400) + 86400) % 86400;
  return `${pad(Math.floor(x / 3600))}:${pad(Math.floor((x % 3600) / 60))}:${pad(x % 60)}`;
};
export const mmss = (s) => {
  const a = Math.abs(Math.round(s));
  const h = Math.floor(a / 3600);
  return h ? `${h}:${pad(Math.floor((a % 3600) / 60))}:${pad(a % 60)}` : `${Math.floor(a / 60)}:${pad(a % 60)}`;
};
export const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});

// ------------------------------------------------------------ the clock [S WAY, JPL]
export const EI = 5 * 3600 + 10 * 60 + 45.7;
export const E = {
  csSep: EI - 600,
  cbm: EI - 489.4,
  peakHeat: EI + 75,
  peak: EI + 85,
  bank: [EI + 72.9, EI + 93.9, EI + 123.4],
  hda: EI + 135.6,
  sufr: EI + 239.9,
  mortar: EI + 259.2,
  chute: EI + 260.1, // the canopy full ~1 s after the mortar [E]
  hs: EI + 278.9,
  radar: EI + 297.1,
  bss: EI + 375.9,
  rsep: EI + 412.9,
  td: EI + 431.6,
};
E.bridle = E.rsep + 5.3; // [S]
E.light = E.bss + 1.0; // free fall, then the engines throttle up [E]
E.cv = E.bss + 26.3; // 248 m [S], time [D]
E.cd = E.cv + 3.3; // 142.7 m [S], time [D]
E.cut = E.td + 1.0; // [E]
E.pitch = E.cut + 1.0; // [E]
E.burnEnd = E.pitch + 3.75; // MODEL: fitted to the 650 m
export const SITE = {lat: -4.5895, lonE: 137.4417}; // Bradbury Landing [S]
export const HEAD_AZ = 90; // the entry track, roughly due east (EI ~10.7° of longitude west [D]) [E]
export const LAND_UTC = '05:17:57';
export const ERT_LAG = 828.1; // s [D]

// ------------------------------------------------------------ approach (MODEL radial hyperbola)
export const ENTRY = {h: 131.1e3, v: 5845.4};
const R_E = RM + ENTRY.h;
export const VINF = Math.sqrt(ENTRY.v ** 2 - (2 * GM) / R_E);
const vOfR = (r) => Math.sqrt(VINF * VINF + (2 * GM) / r);
const APP = (() => {
  const rows = [[R_E, 0]];
  let r = R_E;
  let t = 0;
  while (t < 1200) {
    const r2 = r * 1.001;
    t += ((r2 - r) * (1 / vOfR(r) + 1 / vOfR(r2))) / 2;
    r = r2;
    rows.push([r, t]);
  }
  return rows;
})();
export function rAt(c) {
  const tt = EI - c;
  if (tt <= 0) return R_E;
  let lo = 0;
  let hi = APP.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (APP[m][1] < tt) lo = m;
    else hi = m;
  }
  const [r0, t0] = APP[lo];
  const [r1, t1] = APP[hi];
  return r0 + ((r1 - r0) * (tt - t0)) / (t1 - t0);
}
export function arriveAt(c) {
  const h = rAt(c) - RM;
  return {
    c,
    h,
    v: vOfR(rAt(c)),
    sep: c >= E.csSep ? c - E.csSep : -1,
    cbm: c >= E.cbm ? c - E.cbm : -1,
    spin: c < E.csSep + 60 ? ((c - E.csSep) * 2 * Math.PI * 2) / 60 : (60 * 2 * Math.PI * 2) / 60, // 2 rpm, despun at E−540 [S]
    phase: c < E.csSep ? 'cruise' : c < E.csSep + 40 ? 'sep' : c < E.cbm ? 'turn' : c < E.cbm + 30 ? 'cbm' : 'coast',
  };
}

// ------------------------------------------------------------ entry (FACTS §3.2, loft capped)
// [EI+ s, h km above the site, v m/s, deceleration g (scaled to the flown 12.61 g), heating W/cm² (laminar, shape only)]
const ENT = [
  [0, 131.1, 5845, 0, 0],
  [20, 101.0, 5863, 0, 1],
  [40, 73.3, 5876, 0.08, 8],
  [50, 60.3, 5864, 0.42, 19],
  [60, 48.1, 5782, 1.9, 38],
  [70, 37.0, 5439, 6.3, 61],
  [75, 32.3, 5100, 9.0, 64],
  [80, 28.0, 4644, 11.3, 60],
  [85, 24.6, 4000, 12.61, 47],
  [90, 21.8, 3548, 12.3, 36],
  [100, 18.6, 2572, 9.2, 16],
  [110, 17.4, 1912, 5.7, 7],
  [120, 17.1, 1504, 3.6, 4],
  [140, 17.0, 1066, 1.6, 1],
  [160, 17.0, 841, 0.95, 0.5],
  [180, 16.9, 701, 0.64, 0.2],
  [200, 16.6, 603, 0.53, 0],
  [220, 16.0, 525, 0.47, 0],
  [240, 14.6, 464, 0.42, 0],
  [259.2, 12.0, 406.3, 0.45, 0],
];
// monotone cubic (Fritsch–Carlson) through (u, h): smooth height, a smooth flight-path angle
const HSP = (() => {
  const x = ENT.map((r) => r[0]);
  const y = ENT.map((r) => r[1] * 1000);
  const n = x.length;
  const d = [];
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  const m = [d[0]];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  // the flown −22.5° at the mortar [S]: pin the last slope
  m[n - 1] = -406.3 * Math.sin(22.5 * D2R);
  return {x, y, m};
})();
const hermite = (u) => {
  const {x, y, m} = HSP;
  let i = 0;
  while (i < x.length - 2 && u > x[i + 1]) i++;
  const h = x[i + 1] - x[i];
  const t = clamp((u - x[i]) / h, 0, 1);
  const t2 = t * t;
  const t3 = t2 * t;
  const val = (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h * m[i + 1];
  const der = ((6 * t2 - 6 * t) * y[i] + (3 * t2 - 4 * t + 1) * h * m[i] + (-6 * t2 + 6 * t) * y[i + 1] + (3 * t2 - 2 * t) * h * m[i + 1]) / h;
  return [val, der];
};
const row = (u) => {
  let i = 0;
  while (i < ENT.length - 2 && u > ENT[i + 1][0]) i++;
  const a = ENT[i];
  const b = ENT[i + 1];
  const f = clamp((u - a[0]) / (b[0] - a[0]), 0, 1);
  return {v: Math.exp(Math.log(a[2]) + (Math.log(b[2]) - Math.log(a[2])) * f), g: a[3] + (b[3] - a[3]) * f, q: a[4] + (b[4] - a[4]) * f};
};
export const PEAK_G = 12.61;
export const HEAT_PEAK = 64;
/** the bank angle (deg): pre-bank 80°, three reversals, full lift-up after heading alignment, the 180° roll at SUFR (MODEL shape) */
export function bankAt(c) {
  const u = c - EI;
  const sm = (a, b) => {
    const x = clamp((u - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
  let s = 1;
  for (const t of E.bank) s *= 1 - 2 * sm(t - EI - 4, t - EI + 4);
  const hda = E.hda - EI;
  const mag = 80.3 - 30 * sm(40, 70) - 50.3 * sm(hda - 10, hda + 10);
  return s * Math.max(0, mag) + 180 * sm(E.sufr - EI + 6, E.sufr - EI + 16);
}

// ------------------------------------------------------------ the chute (tabulated at load)
const CH = (() => {
  const dt = 0.05;
  const rows = [];
  let drop = 0;
  const vAt = (c) => {
    const vt = c < E.mortar + 10 ? 92 : 92 + ((78.6 - 92) * (c - E.mortar - 10)) / (E.bss - E.mortar - 10);
    return vt + (406.3 - vt) * Math.exp(-(c - E.mortar) / 11);
  };
  const gAt = (c) => -Math.PI / 2 + 67.5 * D2R * Math.exp(-(c - E.mortar) / 42.7);
  for (let c = E.mortar; c <= E.bss + 1e-6; c += dt) {
    rows.push([c, drop, vAt(c), gAt(c)]);
    drop += -vAt(c) * Math.sin(gAt(c)) * dt;
  }
  const k = (12000 - 1674) / drop; // scaled to land on the flown 1,674 m at the back-shell separation [S]
  return {rows, k, dt, vAt, gAt};
})();
const chuteAt = (c) => {
  const i = clamp(Math.floor((c - E.mortar) / CH.dt), 0, CH.rows.length - 2);
  const [c0, d0] = CH.rows[i];
  const [, d1] = CH.rows[i + 1];
  const drop = d0 + ((d1 - d0) * (c - c0)) / CH.dt;
  return {h: 12000 - drop * CH.k, v: CH.vAt(c), gamma: CH.gAt(c)};
};

// ------------------------------------------------------------ powered descent and the sky crane [S points, D times]
const PA_T = E.cv - E.bss; // 26.3 s
const PA_P = 0.911; // v = 78.6 + (32 − 78.6) u^p puts 248 m at the end [D]
const CD_A = (32 * 32 - 0.75 * 0.75) / (2 * (142.7 - 21.5)); // 4.22 m/s² [D]
export const DIVERT = 300; // m [S]
const divertK = (c) => {
  const x = clamp((c - E.light) / 21, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
/** the stack offset between the descent stage's lower deck and the rover's ground plane (builder: dsY − rovY) */
export const DS_OFF = 1.48;
export const DS_V2 = (21.5 - 0.75 * 5.3 - 7.5 - DS_OFF) / (E.td - E.bridle); // ≈0.64 m/s: the rover touches at TD [D]
/** the descent stage's altitude (m, its lower deck) and speed during the powered descent and the sky crane */
function poweredAt(c) {
  const tau = c - E.bss;
  if (c < E.cv) {
    const u = tau / PA_T;
    const v = 78.6 + (32 - 78.6) * Math.pow(u, PA_P);
    const h = 1674 - PA_T * (78.6 * u - ((78.6 - 32) * Math.pow(u, PA_P + 1)) / (PA_P + 1));
    const acc = (-(32 - 78.6) * PA_P * Math.pow(Math.max(u, 1e-3), PA_P - 1)) / PA_T; // deceleration
    return {h, v, acc};
  }
  if (c < E.cd) return {h: 248 - 32 * (c - E.cv), v: 32, acc: 0};
  if (c < E.rsep) {
    const t = c - E.cd;
    return {h: 142.7 - 32 * t + 0.5 * CD_A * t * t, v: 32 - CD_A * t, acc: CD_A};
  }
  if (c < E.bridle) return {h: 21.5 - 0.75 * (c - E.rsep), v: 0.75, acc: 0};
  const hb = 21.5 - 0.75 * 5.3;
  return {h: hb - DS_V2 * (Math.min(c, E.td) - E.bridle), v: c < E.td ? DS_V2 : 0, acc: 0};
}
/** the bridle paid out (m) [S 7.5 m in 5.3 s] */
export const bridleAt = (c) => {
  const x = clamp((c - E.rsep) / 5.3, 0, 1);
  return 7.5 * (x < 0.15 ? (x / 0.15) ** 2 * 0.075 : 0.075 + (x - 0.15) / 0.85 * 0.925);
};
/** the wheels unfold while the bridles pay out [S], 0..1 */
export const mobilityAt = (c) => {
  const x = clamp((c - E.rsep - 1.4) / 2.6, 0, 1);
  return x * x * (3 - 2 * x);
};
/** the flyaway: cut, pitch to 45°, 3.9 s at full thrust, then a ballistic arc to the ground (MODEL fitted to ~650 m) */
const FLY = (() => {
  const a = (4 * 3300) / (829 + 117); // 13.95 m/s² [D]
  const ax = a * Math.sin(45 * D2R);
  const ay = a * Math.cos(45 * D2R) - G0;
  return {a, ax, ay};
})();
export function flyAt(c) {
  // relative to the rover's ground point: x along the flyaway direction, y up
  const h0 = poweredAt(E.td).h;
  if (c < E.cut) return {x: 0, y: poweredAt(Math.min(c, E.td)).h - DS_V2 * Math.max(0, c - E.td), pitch: 0, burn: 0.5, crashed: false};
  const yCut = h0 - DS_V2 * (E.cut - E.td);
  if (c < E.pitch) {
    const t = c - E.cut;
    return {x: 0.5 * 1.5 * t * t, y: yCut + 0.5 * 1.2 * t * t, pitch: 45 * (t * t * (3 - 2 * t)), burn: 0.75, crashed: false};
  }
  const y1 = yCut + 0.6;
  const x1 = 0.75;
  const tb = Math.min(c, E.burnEnd) - E.pitch;
  const x2 = x1 + 1.5 * tb + 0.5 * FLY.ax * tb * tb;
  const y2 = y1 + 1.2 * tb + 0.5 * FLY.ay * tb * tb;
  if (c < E.burnEnd) return {x: x2, y: y2, pitch: 45, burn: 1, crashed: false};
  const vx = 1.5 + FLY.ax * (E.burnEnd - E.pitch);
  const vy = 1.2 + FLY.ay * (E.burnEnd - E.pitch);
  const t = c - E.burnEnd;
  const tf = (vy + Math.sqrt(vy * vy + 2 * G0 * y2)) / G0;
  const tt = Math.min(t, tf);
  return {x: x2 + vx * tt, y: Math.max(0, y2 + vy * tt - 0.5 * G0 * tt * tt), pitch: 45 + 30 * Math.min(1, t / tf), burn: 0, crashed: t >= tf, tCrash: E.burnEnd + tf, tSince: t - tf};
}
export const CRASH = (() => {
  const f = flyAt(E.burnEnd + 60);
  return {x: f.x, t: f.tCrash};
})();
const SHELL_V = 76.5; // the back shell under its chute after the separation (MODEL, near the flown 78.6 m/s)

/** the descending vehicle at clock c (EI ≤ c): h (m: the vehicle above the site; after the rover's release, the descent
 *  stage), v (m/s), gamma (rad), accG, mach, the event offsets */
export function edlAt(c) {
  const u = c - EI;
  const after = (t) => (c >= t ? c - t : -1);
  let h;
  let v;
  let gamma;
  let accG = 0;
  let q = 0;
  let phase;
  if (c < E.mortar) {
    const [hh, dh] = hermite(u);
    const r = row(u);
    h = hh;
    v = r.v;
    gamma = Math.asin(clamp(dh / v, -1, 1));
    accG = r.g;
    q = r.q;
    phase = u < 40 ? 'entry' : c < E.peak + 15 ? 'peak' : c < E.hda ? 'bank' : c < E.sufr ? 'glide' : 'sufr';
  } else if (c < E.bss) {
    const x = chuteAt(c);
    h = x.h;
    v = x.v;
    gamma = x.gamma;
    const snatch = 6.07 * Math.exp(-(((c - E.chute) / 0.45) ** 2));
    const dv = ((406.3 - 92) * Math.exp(-(c - E.mortar) / 11)) / 11;
    accG = Math.max(snatch, dv / 9.80665 + G0 / 9.80665);
    phase = c < E.hs ? 'chute' : c < E.radar ? 'shield' : 'radar';
  } else {
    const p = poweredAt(c);
    h = p.h;
    v = p.v;
    gamma = -Math.PI / 2 + (4.4 * D2R) * Math.max(0, 1 - (c - E.bss) / 10);
    accG = c < E.light ? 0 : c < E.td ? (p.acc + G0) / 9.80665 : 0;
    phase = c < E.light ? 'free' : c < E.cv ? 'approach' : c < E.cd ? 'cv' : c < E.rsep ? 'cd' : c < E.bridle ? 'lower' : c < E.td ? 'crane' : c < E.cut ? 'touch' : 'fly';
  }
  return {
    c,
    h,
    v,
    gamma,
    accG,
    mach: v / 231,
    q,
    bank: c < E.mortar ? bankAt(c) : 180,
    aoa: c < E.sufr + 6 ? -16 : c < E.sufr + 16 ? -16 * (1 - (c - E.sufr - 6) / 10) : 0,
    heat: c > EI && c < E.mortar ? row(u).q : 0,
    divert: divertK(c),
    sep: after(E.csSep),
    ebm: after(E.sufr),
    mortar: after(E.mortar),
    chute: after(E.chute),
    hs: after(E.hs),
    bss: after(E.bss),
    light: after(E.light),
    rsep: after(E.rsep),
    td: after(E.td),
    cut: after(E.cut),
    bridle: bridleAt(c),
    mobility: mobilityAt(c),
    phase,
    toGo: E.td - c,
  };
}
/** the back shell + chute relative to the descent stage after the separation (m: up, and the divert's sideways) */
export function shellRel(c) {
  if (c < E.bss) return {up: 0, side: 0, landed: false};
  const t = c - E.bss;
  const n = 32;
  let integ = 0;
  for (let i = 0; i < n; i++) integ += ((poweredAt(E.bss + ((i + 0.5) * t) / n).v - SHELL_V) * t) / n;
  const hDS = poweredAt(c).h;
  // the descent stage drops ~2.5 m clear in its first second of free fall [E], then brakes while the shell falls on
  const up = Math.max(-hDS, integ + 2.5 * Math.min(1, t) ** 2);
  return {up, side: -DIVERT * divertK(c), landed: up <= -hDS + 0.01};
}

// ------------------------------------------------------------ on the surface (MODEL minutes)
export const DRILL = {unstow1: 90, place1: 150, drill0: 170, drill1: 170 + 600, retract1: 830, end: 870};
export const DRILL_DEPTH = 0.064; // m [S]
export function drillAt(s) {
  const k = (a, b) => clamp((s - a) / (b - a), 0, 1);
  const arm = k(0, DRILL.unstow1);
  const place = k(DRILL.unstow1, DRILL.place1);
  const d = k(DRILL.drill0, DRILL.drill1);
  const ret = k(DRILL.drill1 + 10, DRILL.retract1);
  const depth = DRILL_DEPTH * Math.pow(d, 0.85) * (1 - ret);
  return {s, arm, place, depth, drilling: s >= DRILL.drill0 && s < DRILL.drill1, ret, powder: d, hammer: s >= DRILL.drill0 && s < DRILL.drill1 ? 1 : 0};
}
export const LASER = {aim1: 40, shots0: 50, shots1: 60, end: 75, n: 30};
export function laserAt(s) {
  const k = (a, b) => clamp((s - a) / (b - a), 0, 1);
  const aim = k(0, LASER.aim1);
  const sk = k(LASER.shots0, LASER.shots1);
  const shot = Math.min(LASER.n, Math.floor(sk * LASER.n + 1e-6) + (s >= LASER.shots0 ? 1 : 0));
  // the flash of the current shot: 3 Hz; held ~150 ms (mission time) so a 2.5x film still shows it for ~4 frames
  const ph = s >= LASER.shots0 && s < LASER.shots1 ? ((s - LASER.shots0) * 3) % 1 : 1;
  return {s, aim, shot: Math.min(LASER.n, shot), flash: s >= LASER.shots0 && s < LASER.shots1 ? Math.max(0, 1 - ph / 0.45) : 0, done: s >= LASER.shots1};
}
// the Sun: at touchdown LTST 15:36, 33.7° high, azimuth 288° [D]
export const SUN_TD = {el: 33.7, az: 288};
export const SUN_DRILL = {el: 52, az: 300}; // sol 182, early afternoon: MODEL
export const SUN_LASER = {el: 40, az: 280}; // sol 13: MODEL
