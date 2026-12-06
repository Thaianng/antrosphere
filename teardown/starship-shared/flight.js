// Starship Flight 5 (13 Oct 2024) as functions of one number: t, seconds from T0 = 12:25:00 UTC (the published minute;
// liftoff at T+2 s). Speeds and altitudes are the SpaceX webcast's own HUD, read frame by frame (FACTS.md §2–§8, tag
// [WEB]); engine counts are the HUD's engine icons; event times are SpaceX's timeline where it agrees with the HUD.
// Between the HUD samples the curves are smooth interpolations; the horizontal track (how far out to sea, how the
// booster comes back to the tower) is integrated from speed and climb rate and closed onto the tower: that part is a
// model and the panels say so. No three.js here.

export const T0_UTC = Date.UTC(2024, 9, 13, 12, 25, 0);
const KMH = 1 / 3.6;
export const G0 = 9.80665;

// ------------------------------------------------------------ the marks (s from T0)
const mmss = (m, s) => m * 60 + s;
export const EV = {
  deluge: -10, // flame deflector water on [S]
  ign: -2, // first engines lit on the HUD
  liftoff: 2,
  maxq: 62,
  meco1: mmss(2, 34), // outer 20 off
  meco: mmss(2, 35), // middle 10 off: 3 centre engines left
  hot: mmss(2, 40), // ship engines light, stage separation [S]
  bb: mmss(2, 45), // boostback, 13 engines
  bb3: mmss(3, 30), // 3 engines
  bbOff: mmss(3, 41),
  hsr: mmss(3, 43), // hot-staging ring jettison [S]
  apo: mmss(3, 55), // apogee 96 km (3:47–4:02)
  vmax: mmss(5, 56), // fastest fall 4,395 km/h
  land: mmss(6, 30), // landing burn, 13 engines
  land3: mmss(6, 37),
  divert: mmss(6, 43),
  close: mmss(6, 51), // the arms close in the last seconds of the descent [S] (exact time not readable: [M])
  catch: mmss(6, 54), // shutdown and catch [S]
  still: mmss(6, 56),
  rvacOff: mmss(7, 59),
  seco: mmss(8, 28),
  sapo: mmss(24, 5), // ship apogee 212 km
  entry: mmss(45, 45), // 100 km
  vpeak: mmss(47, 5),
  plateau: mmss(50, 25),
  subsonic: mmss(63, 43),
  flip: mmss(65, 23), // webcast (SpaceX: 1:05:15 flip, 1:05:20 burn)
  splash: mmss(65, 42),
  boom: mmss(65, 58), // the fireball ~16 s after water contact
};
export const T_START = -12;
export const T_END = EV.boom + 12;

// ------------------------------------------------------------ HUD tables [t, km/h, km]
// booster, ascent through landing (FACTS §2, §4, §5)
const BOOST = [
  [-12, 0, 0], [2, 0, 0], [3, 12, null], [4.5, 37, null], [12, 187, null], [22, 376, 1], [32, 581, 2], [42, 800, 4], [52, 988, 6],
  [62, 1160, 9], [67, 1266, 11], [77, 1520, 14], [92, 2025, 21], [107, 2688, 29], [122, 3458, 39], [137, 4273, 50], [147, 4833, 58],
  [153, 5181, 62], [155, 5273, 64], [160, 5220, 67], [164, 5173, 70], [165, 5166, 71], [172, 4836, 76], [182, 3326, 82], [192, 1864, 87],
  [202, 1206, 91], [210, 1668, 93], [221, 1900, 95], [235, 1869, 96], [242, 1871, 96], [272, 2260, 89], [302, 2966, 74], [332, 3819, 51],
  [356, 4395, 26], [364, 4056, 17], [372, 2856, 10], [380, 1856, 5], [389, 1281, 2.1],
  // the landing burn: speeds only (the altitude below comes from integrating them back up from the catch)
  [390, 1242, null], [391, 1158, null], [392, 1020, null], [393, 842, null], [394, 652, null], [395, 472, null], [396, 294, null],
  [397, 230, null], [400, 183, null], [403, 136, null], [406, 85, null], [408, 55, null], [410, 27, null], [412, 9, null], [413, 9, null],
  [414, 2, null], [416, 0, null], [EV.boom + 20, 0, null],
];
// ship after separation (FACTS §6–§8)
const SHIP = [
  [164, 5180, 70], [167, 5300, 73], [182, 5574, 83], [212, 6281, 94], [242, 7189, 115], [272, 8299, 126], [302, 9630, 134], [332, 11199, 140],
  [362, 13069, 143], [392, 15313, 144], [422, 18080, 144], [452, 21543, 145], [478, 24770, 146], [479, 24861, 147], [506, 26427, 149],
  [508, 26501, 150], [590, 26464, 159], [770, 26379, 178], [950, 26308, 194], [1130, 26258, 205], [1310, 26229, 211], [1445, 26223, 212],
  [1670, 26240, 208], [1850, 26279, 199], [2030, 26339, 186], [2210, 26419, 169], [2390, 26514, 148], [2570, 26622, 124], [2660, 26677, 112],
  [2745, 26728, 100], [2785, 26748, 95], [2825, 26755, 89], [2883, 26690, 81], [2945, 26390, 74], [3005, 25602, 70], [3025, 25252, 69],
  [3205, 22587, 69], [3265, 21710, 66], [3365, 19196, 59], [3485, 15228, 55], [3545, 12756, 50], [3605, 9803, 46], [3665, 6634, 40],
  [3725, 3384, 32], [3765, 1485, 24], [3785, 980, 20], [3825, 631, 12], [3840, 553, 10], [3870, 444, 6], [3900, 370, 2], [3920, 335, 0.55],
  [3923, 332, 0.42], [3926, 313, 0.3], [3929, 190, 0.18], [3931, 115, 0.12], [3933, 56, 0.07], [3936, 52, 0.035], [3940, 43, 0.012],
  [3941, 22, 0.005], [3942, 8, 0], [3950, 0, 0], [T_END + 5, 0, 0],
];

// ------------------------------------------------------------ smooth interpolation (monotone cubic)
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
      const w2 = (xs[i + 1] - xs[i]) + 2 * (xs[i] - xs[i - 1]);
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
    const t = (x - xs[lo]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[lo] + (t3 - 2 * t2 + t) * h * d[lo] + (-2 * t3 + 3 * t2) * ys[hi] + (t3 - t2) * h * d[hi];
  };
}
const bV = pchip(BOOST.map((r) => r[0]), BOOST.map((r) => r[1] * KMH));
const sV = pchip(SHIP.map((r) => r[0]), SHIP.map((r) => r[1] * KMH));
const sH = (() => {
  const f = pchip(SHIP.map((r) => r[0]), SHIP.map((r) => r[2] * 1000));
  return f;
})();

// ------------------------------------------------------------ the booster's track, tabulated once
// The catch geometry: the pins land on the rails 95 m up; the engine plane then hangs ~30.7 m over the ground
// (starbase-pad.mjs). The HUD altitude of the landing burn is truncated to whole km, so below 2 km the height comes
// from integrating the HUD speeds back up from the catch, with the flight path tipped 30° from vertical at 6:30
// easing to vertical by 6:37 and a 40 m sideways divert onto the tower from 6:43 to 6:50 [M].
export const CATCH = {y: 95 - (64.6 - 0.31), divert: 40};
const DT = 0.05;
const NB = Math.round((EV.boom + 20 - T_START) / DT) + 1;
export const BT = {h: new Float64Array(NB), x: new Float64Array(NB), v: new Float64Array(NB), dh: new Float64Array(NB), vx: new Float64Array(NB)};
const smooth01 = (u) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};
{
  // 1. altitude: the HUD altitudes (km, rounded) through a smooth curve from 22 s to 6:29, the first 20 s from the
  //    speed (straight up), the landing from the speed integrated up from the catch
  const AH = BOOST.filter((r) => r[2] !== null && r[0] >= 22);
  const hFit = pchip([2, 12, ...AH.map((r) => r[0])], [0, 0, ...AH.map((r) => r[2] * 1000)]);
  // early climb: integrate the speed
  const early = [];
  let h = 0;
  for (let t = 2; t <= 22 + 1e-9; t += DT) {
    early.push([t, h]);
    h += bV(t + DT / 2) * DT;
  }
  const hEarly = (t) => early[Math.min(early.length - 1, Math.max(0, Math.round((t - 2) / DT)))][1];
  // landing: path speed integrated back from the catch; vertical share cos(tilt)
  const tilt = (t) => (t < EV.land ? 30 : t < EV.land3 ? 30 * (1 - smooth01((t - EV.land) / (EV.land3 - EV.land))) : 0) * (Math.PI / 180);
  const land = [];
  let hl = CATCH.y;
  let xl = 0;
  for (let t = EV.catch + 2; t >= EV.land - 1e-9; t -= DT) {
    land.push([t, hl, xl]);
    const v = bV(t - DT / 2);
    hl += v * Math.cos(tilt(t)) * DT;
    xl += v * Math.sin(tilt(t)) * DT;
  }
  land.reverse();
  const hLand = (t) => land[Math.min(land.length - 1, Math.max(0, Math.round((t - land[0][0]) / DT)))];
  const H6 = land[0][1]; // the integrated height at 6:30
  const X6 = land[0][2];
  // the ascent: the HUD altitude is whole km, too coarse to differentiate against the speed. So the climb is integrated
  // from the HUD speed with a pitch programme (tilt knots, fitted once here) whose altitudes pass through the HUD's.
  // The HUD seems to truncate (the landing burn's speeds integrate to 1.9 km where it shows "1"), so each reading is
  // taken as the middle of its kilometre (+0.45 km); the pitch-over starts after the tower is cleared (≤ 3° at 14 s) [M]
  void hEarly;
  const KN = [2, 14, 40, 70, 100, 130, 166];
  const AS = BOOST.filter((r) => r[2] !== null && r[0] >= 22 && r[0] <= 166);
  const climb = (th) => {
    const tilt = (t) => {
      if (t <= KN[0]) return 0;
      let i = 0;
      while (i < KN.length - 2 && t > KN[i + 1]) i++;
      const u = Math.min(1, (t - KN[i]) / (KN[i + 1] - KN[i]));
      return th[i] + (th[i + 1] - th[i]) * u;
    };
    const out = [];
    let hh = 0;
    let xx = 0;
    for (let t = 2; t <= 170; t += 0.1) {
      out.push([hh, xx, tilt(t)]);
      const v = bV(t + 0.05);
      const a = tilt(t + 0.05);
      hh += v * Math.cos(a) * 0.1;
      xx += v * Math.sin(a) * 0.1;
    }
    return out;
  };
  const err = (th) => {
    const c = climb(th);
    let e = 0;
    for (const [t, , hk] of AS) e += (c[Math.round((t - 2) / 0.1)][0] / 1000 - (hk + 0.45)) ** 2;
    return e;
  };
  const th = [0, 0.05, 0.3, 0.55, 0.8, 1.0, 1.1];
  for (let it = 0; it < 60; it++)
    for (let k = 1; k < th.length; k++)
      for (const st of [0.04, -0.04, 0.01, -0.01, 0.003, -0.003]) {
        const e0 = err(th);
        th[k] += st;
        const okMono = th.every((v, i) => !i || v >= th[i - 1] - 1e-9) && th[1] <= 0.052;
        if (!okMono || err(th) >= e0) th[k] -= st;
      }
  const ASC = climb(th);
  BT.ascTilt = th;
  const ascAt = (t) => ASC[Math.min(ASC.length - 1, Math.max(0, Math.round((t - 2) / 0.1)))];
  for (let i = 0; i < NB; i++) {
    const t = T_START + i * DT;
    let hh;
    if (t < 2) hh = 0;
    else if (t < 160) hh = ascAt(t)[0];
    else if (t < 166) hh = ascAt(t)[0] + (hFit(t) - ascAt(t)[0]) * smooth01((t - 160) / 6);
    else if (t < EV.land - 6) hh = hFit(t);
    else if (t < EV.land) hh = hFit(t) + (H6 - hFit(EV.land)) * smooth01((t - (EV.land - 6)) / 6);
    else hh = hLand(t)[1];
    BT.h[i] = hh;
    BT.v[i] = bV(t);
  }
  // 2. climb rate, then the horizontal speed sqrt(v² − ḣ²): outward until the speed minimum of the boostback (3:22),
  //    back toward the tower after
  for (let i = 0; i < NB; i++) {
    const a = Math.max(0, i - 4);
    const b = Math.min(NB - 1, i + 4);
    BT.dh[i] = (BT.h[b] - BT.h[a]) / ((b - a) * DT);
  }
  const T_REV = 202;
  for (let i = 0; i < NB; i++) {
    const t = T_START + i * DT;
    const vh = Math.sqrt(Math.max(0, BT.v[i] ** 2 - BT.dh[i] ** 2));
    BT.vx[i] = t < T_REV ? vh : -vh;
  }
  // 3. integrate x; close the return onto the tower: after the reversal the horizontal speed is scaled by one number
  //    so the booster arrives over its 6:30 point (X6 east of the catch + the divert) [M]
  let x = 0;
  const xs = new Float64Array(NB);
  for (let i = 1; i < NB; i++) {
    x += 0.5 * (BT.vx[i] + BT.vx[i - 1]) * DT;
    xs[i] = x;
  }
  const iRev = Math.round((T_REV - T_START) / DT);
  const iL = Math.round((EV.land - T_START) / DT);
  const out = xs[iRev];
  const back = xs[iRev] - xs[iL]; // what the integration brings back
  const want = out - (X6 + CATCH.divert);
  BT.k = want / back;
  for (let i = 0; i < NB; i++) {
    const t = T_START + i * DT;
    if (i <= iRev) BT.x[i] = xs[i];
    else if (t < EV.land) BT.x[i] = out - (out - xs[i]) * BT.k;
    else {
      const [, , xl] = hLand(t);
      // divert: the last 40 m sideways onto the tower, 6:43 → 6:50
      BT.x[i] = xl + CATCH.divert * (1 - smooth01((t - EV.divert) / (EV.close - 1 - EV.divert)));
    }
  }
}
const at = (arr, t) => {
  const u = Math.min(NB - 1.0001, Math.max(0, (t - T_START) / DT));
  const i = Math.floor(u);
  return arr[i] + (arr[i + 1] - arr[i]) * (u - i);
};

// ------------------------------------------------------------ the ship's track (only the altitude and the speed are
// drawn; its downrange runs into thousands of km): stacked with the booster until separation
const shipH = (t) => (t < EV.hot ? at(BT.h, t) : t < 167 ? at(BT.h, t) + (sH(t) - at(BT.h, t)) * smooth01((t - EV.hot) / 7) : sH(t));
const shipV = (t) => (t < EV.hot ? at(BT.v, t) : t < 167 ? at(BT.v, t) + (sV(t) - at(BT.v, t)) * smooth01((t - EV.hot) / 7) : sV(t));

// the ship's last hour, in a frame on the sea: x along its track (0 at the splashdown), from the HUD speed and climb
// rate; only the shape of the descent is used (entry, plateau, belly-flop, the flip over the buoy)
const SX = (() => {
  const t0 = 2700;
  const n = Math.round((EV.splash + 30 - t0) / 0.25) + 1;
  const x = new Float64Array(n);
  const vh = (t) => {
    const dh = (sH(t + 0.5) - sH(t - 0.5));
    return Math.sqrt(Math.max(0, sV(t) ** 2 - dh * dh));
  };
  for (let i = n - 2; i >= 0; i--) {
    const t = t0 + i * 0.25;
    x[i] = t >= EV.splash ? 0 : x[i + 1] - vh(t + 0.125) * 0.25;
  }
  return {t0, x, n};
})();
export const shipSea = (t) => {
  const u = Math.min(SX.n - 1.0001, Math.max(0, (t - SX.t0) / 0.25));
  const i = Math.floor(u);
  return {x: SX.x[i] + (SX.x[i + 1] - SX.x[i]) * (u - i), h: Math.max(0, sH(t)), v: sV(t)};
};

// ------------------------------------------------------------ engines
const ramp = (t, a, d = 0.6) => Math.min(1, Math.max(0, (t - a) / d));
const cut = (t, b, d = 0.4) => (t < b ? 1 : Math.max(0, 1 - (t - b) / d));
/** booster: [centre 3, middle 10, outer 20] lit fractions */
export function boosterRings(t) {
  const c = ramp(t, EV.ign - 0.2, 0.5) * cut(t, EV.hot + 4) + ramp(t, EV.bb - 0.6, 0.6) * cut(t, EV.bbOff) * (t > EV.hot + 3.5 ? 1 : 0) + ramp(t, EV.land - 0.5, 0.5) * cut(t, EV.catch) * (t > EV.bbOff + 10 ? 1 : 0);
  const m = ramp(t, EV.ign, 0.6) * cut(t, EV.meco) + (t > EV.hot + 3.5 ? ramp(t, EV.bb - 0.4, 0.6) * cut(t, EV.bb3) : 0) + (t > EV.bbOff + 10 ? ramp(t, EV.land - 0.3, 0.6) * cut(t, EV.land3) : 0);
  const o = ramp(t, EV.ign + 0.3, 0.6) * cut(t, EV.meco1);
  return [Math.min(1, c), Math.min(1, m), Math.min(1, o)];
}
export const boosterCount = (t) => {
  const [c, m, o] = boosterRings(t);
  return Math.round(3 * c + 10 * m + 20 * o);
};
/** ship: [3 sea-level, 3 RVac] */
export function shipRings(t) {
  const sl = ramp(t, EV.hot, 0.5) * cut(t, EV.seco) + ramp(t, EV.flip + 0.3, 0.5) * cut(t, EV.splash, 0.3);
  const vac = ramp(t, EV.hot + 0.2, 0.5) * cut(t, EV.rvacOff);
  return [Math.min(1, sl), vac];
}
export const shipCount = (t) => {
  const [a, b] = shipRings(t);
  return Math.round(3 * a + 3 * b);
};

// ------------------------------------------------------------ propellant [M]: per-engine flow fitted so the booster
// keeps what its boostback and landing burn need (FACTS: 3,400 t loaded; 2,661 LOX / 739 CH4), the ship ends with
// its landing reserve
export const PROP = {b: 3400e3, s: 1200e3, bDry: 275e3, sDry: 100e3};
const MD = {asc: 571, late: 650, ship: 585};
const NBT = Math.round((T_END - T_START) / 0.25) + 1;
const USED = {b: new Float64Array(NBT), s: new Float64Array(NBT)};
{
  let ub = 0;
  let us = 0;
  for (let i = 0; i < NBT; i++) {
    const t = T_START + i * 0.25;
    USED.b[i] = ub;
    USED.s[i] = us;
    const [c, m, o] = boosterRings(t + 0.125);
    ub += (3 * c + 10 * m + 20 * o) * (t < EV.hot ? MD.asc : MD.late) * 0.25;
    const [sl, vac] = shipRings(t + 0.125);
    us += 3 * (sl + vac) * MD.ship * 0.25;
  }
}
const usedAt = (arr, t) => arr[Math.min(NBT - 1, Math.max(0, Math.round((t - T_START) / 0.25)))];
export const propLeft = (t) => ({b: Math.max(0.02, 1 - usedAt(USED.b, t) / PROP.b), s: Math.max(0.02, 1 - usedAt(USED.s, t) / PROP.s)});

// ------------------------------------------------------------ attitude: the nose's tilt from vertical toward +x
// (east, out to sea), radians. Ascent along the velocity; the flip after staging; nose west for the boostback; engines
// first for the fall; vertical for the catch, leaning ~6° into the divert [M: the timings of the turns]
const D2R = Math.PI / 180;
const velAng = (t) => Math.atan2(at(BT.vx, t), at(BT.dh, t));
export function boosterTilt(t) {
  if (t < EV.hot + 1) return Math.max(0, velAng(t));
  const asc = velAng(EV.hot + 1);
  const bb = -80 * D2R;
  if (t < EV.bb + 2) return asc + (bb - asc) * smooth01((t - (EV.hot + 1)) / (EV.bb + 2 - (EV.hot + 1)));
  if (t < EV.bbOff) return bb;
  // retrograde: the nose against the velocity
  const retro = (tt) => Math.atan2(-at(BT.vx, tt), -at(BT.dh, tt));
  if (t < EV.bbOff + 40) {
    const k = smooth01((t - EV.bbOff) / 40);
    let r = retro(EV.bbOff + 40);
    return bb + (r - bb) * k;
  }
  if (t < EV.land) return retro(t) * (1 - smooth01((t - (EV.land - 10)) / 10)) + 0 * smooth01((t - (EV.land - 10)) / 10);
  // the landing burn: near vertical, the lean into the divert and back
  const d = Math.sin(Math.PI * smooth01((t - EV.divert) / (EV.close - 1 - EV.divert)));
  return -6 * D2R * d * (t < EV.close ? 1 : 0);
}
/** ship: tilt with the stack, then along its velocity; for the entry and the belly-flop the belly (+z) leads */
export function shipTilt(t) {
  if (t < EV.hot + 1) return boosterTilt(t);
  return Math.min(88 * D2R, boosterTilt(EV.hot + 1) + (t - EV.hot) * 0.07 * D2R * 10);
}

// ------------------------------------------------------------ the phase line
const PHASE = [
  [T_START, 'ĐẾM NGƯỢC · ĐẦY 4.600 T THUỐC'],
  [EV.deluge, 'BẬT NƯỚC LÀM MÁT TẤM CHẮN LỬA'],
  [EV.ign, '33 RAPTOR KHỞI ĐỘNG'],
  [EV.liftoff, 'RỜI BỆ · 20 KẸP GIỮ NHẢ RA'],
  [EV.maxq, 'ÁP SUẤT ĐỘNG CỰC ĐẠI (MAX Q)'],
  [EV.meco1, 'TẮT 20 ĐỘNG CƠ VÒNG NGOÀI'],
  [EV.meco, 'TẮT 10 ĐỘNG CƠ VÒNG GIỮA · CÒN 3'],
  [EV.hot, 'TÁCH TẦNG NÓNG: TÀU ĐỐT KHI CÒN DÍNH'],
  [EV.hot + 3, 'BOOSTER LẬT ĐẦU'],
  [EV.bb, 'ĐỐT QUAY VỀ · 13 ĐỘNG CƠ'],
  [EV.bb3, 'ĐỐT QUAY VỀ · 3 ĐỘNG CƠ'],
  [EV.bbOff, 'TẮT MÁY · BAY TRỚN VỀ THÁP'],
  [EV.hsr, 'BỎ VÀNH TÁCH TẦNG NÓNG'],
  [EV.apo + 10, 'ĐỈNH 96 KM · RƠI ĐUÔI XUỐNG TRƯỚC'],
  [300, 'CÁNH LƯỚI LÁI TRONG KHÔNG KHÍ'],
  [EV.land, 'ĐỐT HẠ CÁNH · 13 ĐỘNG CƠ'],
  [EV.land3, 'CÒN 3 ĐỘNG CƠ GIỮA'],
  [EV.divert, 'NẮN NGANG VÀO THÁP'],
  [EV.close, 'ĐÔI ĐŨA KHÉP LẠI'],
  [EV.catch, 'CHỐT TỰA LÊN RAY · TẮT MÁY'],
  [EV.still, 'BẮT ĐƯỢC BOOSTER'],
  [EV.rvacOff, 'TÀU: TẮT 3 RVAC'],
  [EV.seco, 'TÀU TẮT MÁY · BAY TRỚN 212 KM'],
  [EV.entry, 'TÀU VÀO KHÍ QUYỂN · 100 KM'],
  [EV.vpeak, 'TỐC ĐỘ ĐỈNH 26.755 KM/H'],
  [EV.plateau, 'LƯỚT NGANG Ở 69 KM'],
  [EV.subsonic, 'DƯỚI TỐC ĐỘ ÂM THANH · RƠI NGANG BỤNG'],
  [EV.flip, 'LẬT ĐỨNG · 3 ĐỘNG CƠ ĐỐT HẠ CÁNH'],
  [EV.splash, 'CHẠM NƯỚC ẤN ĐỘ DƯƠNG'],
  [EV.splash + 3, 'NGHIÊNG ĐỔ TRÊN MẶT BIỂN'],
  [EV.boom, 'BỐC CHÁY ~16 GIÂY SAU'],
];
export const phaseAt = (t) => PHASE.filter(([a]) => a <= t).pop()[1];

export const EVENTS = [
  {t: EV.liftoff, key: 'liftoff', name: 'RỜI BỆ'},
  {t: EV.maxq, key: 'maxq', name: 'MAX Q'},
  {t: EV.hot, key: 'hot', name: 'TÁCH TẦNG'},
  {t: EV.bb, key: 'bb', name: 'QUAY VỀ'},
  {t: EV.apo, key: 'apo', name: '96 KM'},
  {t: EV.land, key: 'land', name: 'HẠ CÁNH'},
  {t: EV.catch, key: 'catch', name: 'BẮT'},
  {t: EV.seco, key: 'seco', name: 'TÀU TẮT MÁY'},
  {t: EV.sapo, key: 'sapo', name: '212 KM'},
  {t: EV.entry, key: 'entry', name: 'VÀO KHÍ QUYỂN'},
  {t: EV.splash, key: 'splash', name: 'CHẠM NƯỚC'},
];

// ------------------------------------------------------------ the console's clock scale: the booster gets most of the bar
const SEG = [
  [T_START, 0],
  [EV.still + 20, 0.62],
  [EV.seco + 30, 0.7],
  [EV.entry - 60, 0.78],
  [EV.subsonic, 0.9],
  [T_END, 1],
];
export const uOfT = (t) => {
  for (let i = 0; i < SEG.length - 1; i++) if (t <= SEG[i + 1][0]) return SEG[i][1] + ((SEG[i + 1][1] - SEG[i][1]) * (Math.max(T_START, t) - SEG[i][0])) / (SEG[i + 1][0] - SEG[i][0]);
  return 1;
};
export const tOfU = (u) => {
  for (let i = 0; i < SEG.length - 1; i++) if (u <= SEG[i + 1][1]) return SEG[i][0] + ((SEG[i + 1][0] - SEG[i][0]) * (Math.max(0, u) - SEG[i][1])) / (SEG[i + 1][1] - SEG[i][1]);
  return T_END;
};

// ------------------------------------------------------------ the state
const two = (n) => String(n).padStart(2, '0');
export function clockOf(t) {
  const a = Math.abs(t);
  const h = Math.floor(a / 3600);
  const m = Math.floor((a - h * 3600) / 60);
  const s = Math.floor(a - h * 3600 - m * 60);
  const sign = t < 0 ? '−' : '+';
  return h ? `T ${sign} ${h}:${two(m)}:${two(s)}` : `T ${sign} ${two(m)}:${two(s)}`;
}
export const utcOf = (t) => {
  const d = new Date(T0_UTC + t * 1000);
  return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())}`;
};
export function stateAt(t) {
  const bh = at(BT.h, t);
  const bx = at(BT.x, t);
  const bv = at(BT.v, t);
  const left = propLeft(t);
  const nb = boosterCount(t);
  const ns = shipCount(t);
  const sep = t >= EV.hot + 2;
  // the ship flies its own way after staging: in the booster's frame it pulls away up its axis for the first seconds
  const sepK = Math.max(0, t - EV.hot);
  // arms: open until the last seconds; the damper takes the pins over 0.8 s [M]
  const close = smooth01((t - (EV.close - 0.5)) / 3.2);
  const damp = t < EV.catch - 0.3 ? 0 : 0.35 * Math.sin(Math.min(Math.PI / 2, (t - (EV.catch - 0.3)) * 2.2)) - 0.12 * smooth01((t - EV.catch) / 1.5);
  return {
    t,
    clock: clockOf(t),
    utc: utcOf(t),
    phase: phaseAt(t),
    b: {h: bh, x: bx, v: bv, tilt: boosterTilt(t), n: nb, rings: boosterRings(t), left: left.b, dh: at(BT.dh, t), vx: at(BT.vx, t)},
    s: {h: shipH(t), v: shipV(t), tilt: shipTilt(t), n: ns, rings: shipRings(t), left: left.s},
    sep,
    sepK,
    hsrGone: Math.max(0, t - EV.hsr),
    arms: {open: 1 - close, damp: Math.max(0, damp), carY: 95},
    water: t > EV.deluge && t < EV.liftoff + 22 ? Math.min(1, (t - EV.deluge) / 1.5) * Math.min(1, (EV.liftoff + 22 - t) / 4) : 0,
    released: t >= EV.liftoff,
    caught: t >= EV.catch - 0.3,
    frost: t < EV.liftoff ? 1 : Math.max(0, 1 - (t - EV.liftoff) / 60),
  };
}
export const bAt = (t) => ({h: at(BT.h, t), x: at(BT.x, t), v: at(BT.v, t)});
