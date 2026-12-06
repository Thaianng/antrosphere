// Falcon Heavy FH-1 (06/02/2018, LC-39A) as functions of one number: t, seconds from liftoff (T+0 = 20:45:00 UTC).
// The stack's speed and altitude are the SpaceX webcast's own readout (FACTS.md §4, tag [WC]: the whole vehicle until
// the centre core separates at T+3:07, then the second stage). After separation nothing was published for the three
// first stages (FACTS "Unknown"), so their paths are a MODEL: a point mass with gravity, a simple drag law and the
// burns at the press-kit times (boostback 2:50 / 3:24, entry 6:41 / 6:47), solved once at load so that
//  - the side boosters touch down on LZ-1 and LZ-2 (14.9 / 14.6 km SSE of the pad [D]) at the kit's T+7:58 [S];
//  - the centre core's landing burn has 1 engine instead of the 3 it planned [S] and it hits the sea at ~480 km/h [S]
//    ~100 m from OCISLY [S] (the ship's position is a model: placed 100 m beyond the impact).
// World frame: x east (the launch heading, ~90° [E]), y up, z south. No three.js here.

export const T0_UTC = Date.UTC(2018, 1, 6, 20, 45, 0);
const KMH = 1 / 3.6;
const mmss = (m, s) => m * 60 + s;
const D2R = Math.PI / 180;
const G0 = 9.80665;
const RE = 6371e3;

// ------------------------------------------------------------ the marks (s from liftoff), press kit [S] unless noted
export const EV = {
  teRetract: -240, // strongback back by T−3:34 [S] (frames), the move itself [E]
  startup: -60, // [S]
  ignSide: -5, // side boosters' ignition sequence [S]
  ignCore: -3, // centre core [S]
  liftoff: 0,
  maxq: mmss(1, 6),
  throttle: 30, // centre core throttled down after the first seconds [S], time [M]
  beco: mmss(2, 29),
  sideSep: mmss(2, 33),
  sideBB: mmss(2, 50),
  meco: mmss(3, 4),
  coreSep: mmss(3, 7),
  s2ign: mmss(3, 15),
  coreBB: mmss(3, 24),
  fairing: mmss(3, 49),
  sideEntry: mmss(6, 41),
  coreEntry: mmss(6, 47),
  sideTouch: mmss(7, 58), // [S] kit (webcast camera ≈ 8:05, FACTS §5 [!])
  coreLandPlan: mmss(8, 19), // planned [S]
  seco: mmss(8, 31),
};
export const T_START = -12;
export const LZ1 = {x: 6060, z: 13600}; // 14.9 km at 156° [D] → east 6.06 km, south 13.6 km
export const LZ2 = {x: LZ1.x - 197, z: LZ1.z - 226}; // 300 m at 319° from LZ-1 [D]
export const SPACING = 4.27;

// ------------------------------------------------------------ the webcast readout [t, km/h, km] (FACTS §4)
const HUD = [
  [-12, 0, 0], [0, 0, 0], [2, 1, 0], [3, 8, 0], [5, 31, 0.0], [10, 127, 0.2], [15, 226, 0.4], [20, 336, 0.8], [25, 444, 1.3], [30, 551, 2.0],
  [35, 666, 2.8], [40, 776, 3.8], [45, 844, 4.9], [50, 919, 6.1], [55, 1006, 7.3], [60, 1101, 8.7], [66, 1231, 10.4], [70, 1325, 11.7],
  [75, 1483, 13.4], [80, 1678, 15.2], [85, 1889, 17.2], [90, 2119, 19.3], [95, 2380, 21.8], [100, 2658, 24.3], [105, 2969, 27.0],
  // T+1:46–2:03 the stream stuttered (FACTS §3): straight through
  [125, 4429, 39.2], [140, 5711, 50.0], [145, 6189, 53.9], [149, 6563, 56.8], [151, 6740, 58.4], [153, 6850, 60.0], [160, 7186, 65.4],
  [170, 8030, 73.2], [180, 8990, 81.1], [187, 9539, 86.8], [196, 9462, 93.7], [202, 9572, 98.1], [242, 10537, 122], [302, 12471, 147],
  [362, 15003, 160], [422, 18301, 170], [482, 23163, 178], [512, 26528, 179], [516, 26603, 179], [700, 26603, 179],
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
const smooth01 = (u) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};
const sV = pchip(HUD.map((r) => r[0]), HUD.map((r) => r[1] * KMH));
const sHfit = pchip(HUD.filter((r) => r[0] >= 10 || r[0] <= 0).map((r) => r[0]), HUD.filter((r) => r[0] >= 10 || r[0] <= 0).map((r) => r[2] * 1000));

// ------------------------------------------------------------ the stack (then S2), tabulated: h, x, v, climb, vx
const DT = 0.05;
const T_TAB = 720;
const NS = Math.round((T_TAB - T_START) / DT) + 1;
const ST = {h: new Float64Array(NS), x: new Float64Array(NS), v: new Float64Array(NS), dh: new Float64Array(NS), vx: new Float64Array(NS)};
{
  // the first seconds: the speed integrated straight up
  let he = 0;
  const early = [];
  for (let t = 0; t <= 20 + 1e-9; t += DT) {
    early.push(he);
    he += sV(t + DT / 2) * DT;
  }
  for (let i = 0; i < NS; i++) {
    const t = T_START + i * DT;
    const e = early[Math.min(early.length - 1, Math.max(0, Math.round(t / DT)))];
    ST.h[i] = t < 0 ? 0 : t < 12 ? e : t < 20 ? e + (sHfit(t) - e) * smooth01((t - 12) / 8) : sHfit(t);
    ST.v[i] = sV(t);
  }
  for (let i = 0; i < NS; i++) {
    const a = Math.max(0, i - 6);
    const b = Math.min(NS - 1, i + 6);
    ST.dh[i] = (ST.h[b] - ST.h[a]) / ((b - a) * DT);
  }
  let x = 0;
  for (let i = 0; i < NS; i++) {
    ST.vx[i] = Math.sqrt(Math.max(0, ST.v[i] ** 2 - ST.dh[i] ** 2));
    if (i) x += 0.5 * (ST.vx[i] + ST.vx[i - 1]) * DT;
    ST.x[i] = x;
  }
}
const atS = (arr, t) => {
  const u = Math.min(NS - 1.0001, Math.max(0, (t - T_START) / DT));
  const i = Math.floor(u);
  return arr[i] + (arr[i + 1] - arr[i]) * (u - i);
};

// ------------------------------------------------------------ the boosters after separation: the MODEL
// Merlin 1D 845 kN, ~290 kg/s at full thrust [E]; drag F = ½ρv²·CdA with CdA = 11.5 m² supersonic, 15.8 m² subsonic
// (legs, fins, engines-first) [M]; an exponential atmosphere (8.5 km) [M]. The landing burn is a throttled suicide burn:
// it lights when the thrust needed to stop at the ground reaches 75 % of what the planned engines give, then follows it
// (40–100 % throttle) [M].
const T1 = 845e3;
const MDOT1 = 290;
const DRY = 22200; // [S] (SpaceX 2017 figures)
const rho = (h) => 1.225 * Math.exp(-Math.max(0, h) / 8500);
function fly(o) {
  let {x, h, vx, vh} = o;
  let t = o.t0;
  let m = o.m0;
  const rows = [];
  let landing = false;
  let tl = null;
  while (t < 760) {
    const v = Math.max(1e-6, Math.hypot(vx, vh));
    const D = 0.5 * rho(h) * v * v * (v < 340 ? 15.8 : 11.5);
    let ax = (-D / m) * (vx / v);
    let ah = (-D / m) * (vh / v) - G0 * (RE / (RE + h)) ** 2;
    let n = 0;
    let thr = 0;
    let dir = [0, 0];
    if (t >= o.bb && t < o.bb + o.bbDur) {
      n = 3;
      thr = 1;
      dir = [-Math.cos(o.bbPitch), Math.sin(o.bbPitch)];
    } else if (t >= o.entry && t < o.entry + o.entryDur) {
      n = 3;
      thr = 1;
      dir = [-vx / v, -vh / v];
    } else if (t > o.entry + o.entryDur && vh < 0) {
      // the decel needed to stop exactly at the ground, along the velocity
      const need = m * ((vh * vh) / (2 * Math.max(1, h)) + G0) - 0.3 * D * (-vh / v); // counts on a third of the drag [M]
      if (!landing && need >= (o.lightK ?? 0.75) * o.planN * T1) {
        landing = true;
        tl = t;
      }
      if (landing) {
        n = o.realN;
        thr = Math.min(1, Math.max(0.4, need / (o.realN * T1)));
        dir = [-vx / v, -vh / v];
      }
    }
    if (n && m > DRY + 300) {
      ax += ((n * T1 * thr) / m) * dir[0];
      ah += ((n * T1 * thr) / m) * dir[1];
      m -= n * MDOT1 * thr * DT;
    }
    vx += ax * DT;
    vh += ah * DT;
    x += vx * DT;
    h += vh * DT;
    t += DT;
    rows.push([t, x, h, vx, vh, m, n * thr]);
    if (h <= 0 || (landing && h < 0.5)) break;
    if (landing && vh > -0.3 && h < 3) break;
  }
  return {t, x, h, vx, vh, m, tl, rows};
}
const stackAt = (t) => {
  const v = atS(ST.v, t);
  const dh = atS(ST.dh, t);
  return {x: atS(ST.x, t), h: atS(ST.h, t), vx: Math.sqrt(Math.max(0, v * v - dh * dh)), vh: dh};
};
// the side boosters: the boostback's length lands them on LZ-1's x, its pitch on the kit's 7:58 (bisection on both)
const SIDE = (() => {
  const s0 = stackAt(EV.sideSep);
  const base = {...s0, t0: EV.sideSep, m0: DRY + 108000, bb: EV.sideBB, entry: EV.sideEntry, entryDur: 18, planN: 1, realN: 1};
  const forX = (p) => {
    let lo = 15;
    let hi = 140;
    for (let i = 0; i < 36; i++) {
      const mid = (lo + hi) / 2;
      if (fly({...base, bbDur: mid, bbPitch: p}).x > LZ1.x) lo = mid;
      else hi = mid;
    }
    return {...fly({...base, bbDur: (lo + hi) / 2, bbPitch: p}), bbDur: (lo + hi) / 2, bbPitch: p};
  };
  let lo = 0.05;
  let hi = 0.5;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (forX(mid).t < EV.sideTouch) lo = mid;
    else hi = mid;
  }
  return forX((lo + hi) / 2);
})();
// the centre core: a partial boostback [M] 20 s, entry 6:47 [S] (24 s [M]), a landing burn planned on 3, lit on 1 [S];
// the boostback's pitch puts the impact at T+8:30 [M] (planned landing 8:19 [S]; the deck camera whites out at 8:40 [E])
export const CORE_IMPACT_T = mmss(8, 30);
const CORE = (() => {
  const s0 = stackAt(EV.coreSep);
  // the entry burn 36 s [M]; when the landing burn lights (lightK) is set so the one engine leaves ~480 km/h [S]
  const go = (p, k) => ({...fly({...s0, t0: EV.coreSep, m0: DRY + 66000, bb: EV.coreBB, bbDur: 20, bbPitch: p, entry: EV.coreEntry, entryDur: 36, planN: 3, realN: 1, lightK: k}), bbPitch: p, bbDur: 20});
  const forT = (k) => {
    let lo = -0.6;
    let hi = 1.2;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (go(mid, k).t < CORE_IMPACT_T) lo = mid;
      else hi = mid;
    }
    return go((lo + hi) / 2, k);
  };
  let lo = 0.05;
  let hi = 1.5;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    const r = forT(mid);
    if (Math.hypot(r.vx, r.vh) < 480 / 3.6) lo = mid;
    else hi = mid;
  }
  return forT((lo + hi) / 2);
})();
export const MODEL = {
  side: {bbDur: SIDE.bbDur, bbPitch: SIDE.bbPitch, touch: SIDE.t, x: SIDE.x, vImpact: Math.hypot(SIDE.vx, SIDE.vh), apo: Math.max(...SIDE.rows.map((r) => r[2])), left: SIDE.m - DRY, light: SIDE.tl},
  core: {impact: CORE.t, x: CORE.x, vImpact: Math.hypot(CORE.vx, CORE.vh), apo: Math.max(...CORE.rows.map((r) => r[2])), light: CORE.tl},
};
// the drone ship: 100 m beyond the impact [S] miss distance, its position [M]
export const SHIP_X = CORE.x + 100;
EV.sideLight = SIDE.tl;
EV.coreLight = CORE.tl;
EV.coreImpact = CORE.t;
EV.sideApo = SIDE.rows.reduce((a, r) => (r[2] > a[1] ? [r[0], r[2]] : a), [0, 0])[0];
export const T_END = Math.ceil(EV.coreImpact + 20);

// tabulate a booster's path from its rows on the common grid
function tab(R, t0, s0) {
  const n = Math.round((T_TAB - T_START) / DT) + 1;
  const o = {x: new Float64Array(n), h: new Float64Array(n), vx: new Float64Array(n), vh: new Float64Array(n), thr: new Float64Array(n), m: new Float64Array(n)};
  let j = 0;
  for (let i = 0; i < n; i++) {
    const t = T_START + i * DT;
    if (t <= t0) {
      const s = stackAt(t);
      Object.assign(s, {});
      o.x[i] = s.x;
      o.h[i] = s.h;
      o.vx[i] = s.vx;
      o.vh[i] = s.vh;
      o.m[i] = s0;
      continue;
    }
    while (j < R.rows.length - 1 && R.rows[j][0] < t) j++;
    const r = R.rows[j];
    const end = t > R.rows[R.rows.length - 1][0];
    o.x[i] = r[1];
    o.h[i] = Math.max(0, r[2]);
    o.vx[i] = end ? 0 : r[3];
    o.vh[i] = end ? 0 : r[4];
    o.thr[i] = end ? 0 : r[6];
    o.m[i] = r[5];
  }
  return o;
}
const SB = tab(SIDE, EV.sideSep, DRY + 108000);
const CB = tab(CORE, EV.coreSep, DRY + 66000);
const at = (o, k, t) => atS(o[k], t);

// ------------------------------------------------------------ engines: [centre, outer 8] lit, per core
const ramp = (t, a, d = 0.5) => Math.min(1, Math.max(0, (t - a) / d));
const cut = (t, b, d = 0.4) => (t < b ? 1 : Math.max(0, 1 - (t - b) / d));
const nine = (asc, burn3, burn1) => {
  const lit = [Math.min(1, asc + burn3 + burn1)];
  for (let i = 1; i <= 8; i++) lit.push(Math.min(1, asc + (i === 1 || i === 5 ? burn3 : 0)));
  return lit;
};
const burnOf = (B, t, from, to) => (t >= from && t < to ? Math.min(1, at(B, 'thr', t)) : 0);
export function sideLit(t) {
  const asc = ramp(t, EV.ignSide, 0.6) * cut(t, EV.beco);
  const b3 = t > EV.sideSep && t < EV.sideLight - 1 ? (at(SB, 'thr', t) > 2 ? 1 : 0) : 0;
  const b1 = t >= EV.sideLight - 0.2 && t < EV.sideTouch + 0.3 ? 1 : 0;
  return nine(asc, b3, b1);
}
export function coreLit(t) {
  const asc = ramp(t, EV.ignCore, 0.6) * cut(t, EV.meco);
  const b3 = t > EV.coreSep && t < EV.coreLight - 1 ? (at(CB, 'thr', t) > 2 ? 1 : 0) : 0;
  // the landing burn: only the centre engine lit [S]
  const b1 = t >= EV.coreLight - 0.2 && t < EV.coreImpact ? 1 : 0;
  return nine(asc, b3, b1);
}
const count = (lit) => lit.reduce((a, b) => a + (b > 0.5 ? 1 : 0), 0);
export const mvacLit = (t) => ramp(t, EV.s2ign, 0.6) * cut(t, EV.seco);
/** the centre core's throttle in the ascent: full, down after ~30 s, back up after the side boosters go [S] shape, [M] levels */
export const coreThrottle = (t) => (t < EV.throttle ? 1 : t < EV.sideSep + 2 ? 0.7 + 0.3 * (1 - smooth01((t - EV.throttle) / 4)) : 0.7 + 0.3 * smooth01((t - EV.sideSep - 2) / 4));

// ------------------------------------------------------------ propellant left (fraction of a core's 410.9 t [S]) [M]
const PROP0 = 410.9e3;
export const sideLeft = (t) => (t < EV.sideSep ? Math.max(0, 1 - (1 - 108000 / PROP0) * smooth01(Math.max(0, t) / EV.beco) ** 0.92) : Math.max(0.003, (at(SB, 'm', t) - DRY) / PROP0));
export const coreLeft = (t) => (t < EV.coreSep ? Math.max(0, 1 - (1 - 66000 / PROP0) * (Math.max(0, t) / EV.meco) ** 1.05) : Math.max(0.003, (at(CB, 'm', t) - DRY) / PROP0));

// ------------------------------------------------------------ attitude (tilt from vertical toward +x), radians
const velAng = (vx, vh) => Math.atan2(vx, vh);
const stackTilt = (t) => (t < 2 ? 0 : Math.max(0, velAng(atS(ST.vx, t), Math.max(1, atS(ST.dh, t)))));
/** a booster after separation: turns engines-first (retro) over ~25 s, holds it through the burns, stands up to land */
const unwrap = (r, ref) => {
  while (r - ref > Math.PI) r -= 2 * Math.PI;
  while (r - ref < -Math.PI) r += 2 * Math.PI;
  return r;
};
/**
 * a booster after separation [M]: the cold-gas thrusters swing the nose over the top to the boostback attitude (the
 * thrust uprange), it holds that through the burn, turns engines-first for the entry, follows the airflow (the nose
 * opposite the velocity) and stands upright for the landing burn
 */
function boosterTilt(B, t, sep, R, entry, landT) {
  if (t < sep + 1) return stackTilt(t);
  const asc = stackTilt(sep + 1);
  const bbAng = Math.atan2(-Math.cos(R.bbPitch), Math.sin(R.bbPitch));
  if (t < R.bb) return asc + (bbAng - asc) * smooth01((t - sep - 1) / (R.bb - sep - 1));
  const retro = (tt) => Math.atan2(-at(B, 'vx', tt), -at(B, 'vh', tt));
  const rE = unwrap(retro(entry), bbAng);
  let a;
  if (t < R.bb + R.bbDur) a = bbAng;
  else if (t < entry) a = bbAng + (rE - bbAng) * smooth01((t - R.bb - R.bbDur) / Math.max(5, entry - R.bb - R.bbDur - 10));
  else a = unwrap(retro(t), rE);
  const up = Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
  return a + (up - a) * smooth01((t - (landT - 22)) / 16);
}
export const sideTilt = (t) => boosterTilt(SB, t, EV.sideSep, {bb: EV.sideBB, bbDur: SIDE.bbDur, bbPitch: SIDE.bbPitch}, EV.sideEntry, EV.sideTouch);
export const coreTilt = (t) => boosterTilt(CB, t, EV.coreSep, {bb: EV.coreBB, bbDur: CORE.bbDur, bbPitch: CORE.bbPitch}, EV.coreEntry, EV.coreImpact + 6);
export const s2Tilt = (t) => (t < EV.coreSep + 1 ? stackTilt(t) : Math.min(88 * D2R, stackTilt(EV.coreSep + 1) + (t - EV.coreSep) * 0.005));

// cross-range: the side boosters steer south to the landing zones over the boostback and the fall [M]
const sideZ = (t, which) => (which < 0 ? LZ2.z : LZ1.z) * smooth01((t - EV.sideBB) / (EV.sideTouch - 30 - EV.sideBB));
const sideX = (t, which) => at(SB, 'x', t) + (LZ1.x - SIDE.x + (which < 0 ? LZ2.x - LZ1.x : 0)) * smooth01((t - EV.sideBB) / (EV.sideTouch - 30 - EV.sideBB));

// ------------------------------------------------------------ poses
export const legsSide = (t) => smooth01((t - (EV.sideTouch - 8)) / 2.5);
export const legsCore = (t) => smooth01((t - (EV.coreImpact - 7)) / 2.5);
export const finsSide = (t) => smooth01((t - (EV.sideSep + 6)) / 2);
export const finsCore = (t) => smooth01((t - (EV.coreSep + 6)) / 2);
export const fairingAt = (t) => Math.max(0, t - EV.fairing);
export const pushersAt = (t, sep) => smooth01((t - sep) / 0.6);

// ------------------------------------------------------------ the phase line
const PHASE = [
  [-400, 'ĐỔ ĐẦY THUỐC · LÀM LẠNH 27 ĐỘNG CƠ'],
  [EV.teRetract, 'GIÀN DỰNG LÙI RA'],
  [EV.startup, 'MÁY TÍNH TÀU NHẬN ĐẾM NGƯỢC'],
  [EV.ignSide, 'HAI BOOSTER BÊN KHỞI ĐỘNG'],
  [EV.ignCore, 'LÕI GIỮA KHỞI ĐỘNG · 27 MERLIN'],
  [EV.liftoff, 'NHẢ KẸP · RỜI BỆ 39A'],
  [EV.throttle, 'LÕI GIỮA GIẢM GA ĐỂ DÀNH THUỐC'],
  [EV.maxq, 'ÁP SUẤT ĐỘNG CỰC ĐẠI (MAX Q)'],
  [EV.beco, 'HAI BOOSTER BÊN TẮT MÁY'],
  [EV.sideSep, 'TÁCH BOOSTER · 8 PISTON KHÍ ĐẨY RA'],
  [EV.sideBB, 'BOOSTER BÊN ĐỐT QUAY ĐẦU VỀ BỜ'],
  [EV.meco, 'LÕI GIỮA TẮT MÁY'],
  [EV.coreSep, 'TÁCH TẦNG 2'],
  [EV.s2ign, 'TẦNG 2 ĐỐT'],
  [EV.coreBB, 'LÕI GIỮA ĐỐT HÃM MỘT PHẦN'],
  [EV.fairing, 'TÁCH CHÓP MŨI · LỘ RA CHIẾC XE'],
  [EV.fairing + 40, 'BOOSTER BÊN RƠI VỀ PHÍA MŨI CANAVERAL'],
  [EV.sideEntry, 'BOOSTER BÊN ĐỐT VÀO KHÍ QUYỂN'],
  [EV.coreEntry, 'LÕI GIỮA ĐỐT VÀO KHÍ QUYỂN'],
  [EV.sideLight, 'ĐỐT HẠ CÁNH · 1 ĐỘNG CƠ MỖI CHIẾC'],
  [EV.sideTouch, 'CHẠM LZ-1 VÀ LZ-2 GẦN NHƯ CÙNG LÚC'],
  [EV.coreLight, 'LÕI GIỮA: CHỈ 1/3 ĐỘNG CƠ BẮT LỬA'],
  [EV.coreImpact, 'LÕI GIỮA ĐÂM XUỐNG BIỂN ~480 KM/H'],
];
export const phaseAt = (t) => (PHASE.filter(([a]) => a <= t).pop() ?? PHASE[0])[1];
export const EVENTS = [
  {t: EV.liftoff, key: 'liftoff', name: 'RỜI BỆ'},
  {t: EV.sideSep, key: 'sideSep', name: 'TÁCH BÊN'},
  {t: EV.coreSep, key: 'coreSep', name: 'TÁCH LÕI'},
  {t: EV.fairing, key: 'fairing', name: 'CHÓP MŨI'},
  {t: EV.sideEntry, key: 'sideEntry', name: 'VÀO KQ'},
  {t: EV.sideTouch, key: 'sideTouch', name: 'LZ-1/2'},
  {t: EV.coreImpact, key: 'coreImpact', name: 'LÕI RƠI'},
];
export const uOfT = (t) => Math.min(1, Math.max(0, (t - T_START) / (T_END - T_START)));
export const tOfU = (u) => T_START + Math.min(1, Math.max(0, u)) * (T_END - T_START);

const two = (n) => String(n).padStart(2, '0');
export function clockOf(t) {
  const a = Math.abs(t);
  const m = Math.floor(a / 60);
  const s = Math.floor(a - m * 60);
  return `T ${t < 0 ? '−' : '+'} ${two(m)}:${two(s)}`;
}
export const utcOf = (t) => {
  const d = new Date(T0_UTC + t * 1000);
  return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())}`;
};
/** decel in g along the path, from the model's speeds */
const gOf = (B, t) => {
  const v = (tt) => Math.hypot(at(B, 'vx', tt), at(B, 'vh', tt));
  return Math.max(0, -(v(t + 0.5) - v(t - 0.5)) / G0);
};
export function stateAt(t) {
  const sLit = sideLit(t);
  const cLit = coreLit(t);
  const st = {x: atS(ST.x, t), h: atS(ST.h, t), v: atS(ST.v, t)};
  const side = (w) => {
    const pre = t < EV.sideSep;
    return {
      x: pre ? st.x : sideX(t, w),
      h: pre ? st.h : at(SB, 'h', t),
      z: pre ? 0 : sideZ(t, w),
      v: pre ? st.v : Math.hypot(at(SB, 'vx', t), at(SB, 'vh', t)),
      vx: at(SB, 'vx', t),
      vh: at(SB, 'vh', t),
      tilt: pre ? stackTilt(t) : sideTilt(t),
      lit: sLit,
      n: count(sLit),
      left: sideLeft(t),
      g: pre ? 0 : gOf(SB, t),
      legs: legsSide(t),
      fins: finsSide(t),
    };
  };
  const preC = t < EV.coreSep;
  return {
    t,
    clock: clockOf(t),
    utc: utcOf(t),
    phase: phaseAt(t),
    stack: st,
    sides: [side(-1), side(1)],
    core: {
      x: preC ? st.x : at(CB, 'x', t),
      h: preC ? st.h : at(CB, 'h', t),
      v: preC ? st.v : t >= EV.coreImpact ? 0 : Math.hypot(at(CB, 'vx', t), at(CB, 'vh', t)),
      vx: at(CB, 'vx', t),
      vh: at(CB, 'vh', t),
      tilt: preC ? stackTilt(t) : coreTilt(t),
      lit: cLit,
      n: count(cLit),
      left: coreLeft(t),
      g: preC ? 0 : gOf(CB, t),
      legs: legsCore(t),
      fins: finsCore(t),
      throttle: coreThrottle(t),
      lost: t >= EV.coreImpact,
    },
    s2: {x: st.x, h: atS(ST.h, t) + (preC ? 47 : 0), v: st.v, tilt: s2Tilt(t), lit: mvacLit(t)},
    sideSep: t >= EV.sideSep,
    coreSep: t >= EV.coreSep,
    pushers: pushersAt(t, EV.sideSep),
    fairing: fairingAt(t),
    released: t >= EV.liftoff,
    sideLanded: t >= EV.sideTouch,
    frost: t < EV.liftoff ? 1 : Math.max(0, 1 - t / 40),
  };
}
