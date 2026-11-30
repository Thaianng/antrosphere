// Gemini 6A on Titan II GLV-6 (Schirra, Stafford) as three clocks; facts: teardown/gemini-shared/FACTS.md.
//  1. ABORT, 12 Dec 1965 09:54 EST: t = seconds from ignition. The engines come up (77 % in ~1.1 s), an electrical tail plug
//     drops out early at ~1.2 s, the MDS shuts them down; the rocket never moves. Schirra does not pull the D-ring [S 3b].
//  2. ASCENT, 15 Dec 1965: T = seconds from lift-off (13:37:26.471 UTC). A point mass in the trajectory plane over a round
//     Earth (polar, inertial, the Earth's spin along the launch azimuth), integrated at load: stage I (2 x LR87, 1.893 MN SL /
//     2.172 MN vac, 747.5 kg/s) to depletion, fire-in-the-hole staging, stage II (LR91, 444.8 kN vac, 146 kg/s) to SECO at
//     T+338.73, the spacecraft off at T+359 [S 1c, 3c, 6]. The published pitch programme is three open-loop steps (rates not
//     published) then radio guidance: the model flies two linear pitch ramps, fitted with a thrust scale so it meets the
//     published insertion (161 km, ~7.83 km/s inertial, flight path ~0) [MÔ HÌNH].
//  3. RENDEZVOUS: s = seconds of ground elapsed time (GET). Braking from 914 m at 5:48 (closure 41 -> 6 ft/s in 80 s),
//     the stop 37 m directly below Gemini 7 at 5:55, then the station keeping that closed to 0.3 m [S 3d, 3e]; the range in
//     between is a smooth curve through those marks [E].
export const G0 = 9.80665;
export const RE = 6371e3;
const MU = 3.986004418e14;
const D2R = Math.PI / 180;
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
const pad2 = (n) => String(Math.floor(n)).padStart(2, '0');
const hms = (h, m, s) => h * 3600 + m * 60 + s;
/** wall clock "hh:mm:ss" for seconds-of-day s in a zone (hours from UTC) */
export const wall = (s, zone = 0) => {
  const x = (((s + zone * 3600) % 86400) + 86400) % 86400;
  return `${pad2(x / 3600)}:${pad2((x % 3600) / 60)}:${pad2(x % 60)}`;
};
export const T0 = hms(13, 37, 26.471); // 15 Dec lift-off UTC [S]
export const T0_ABORT = hms(14, 54, 6); // 12 Dec ignition UTC (09:54:06 EST) [S/?]

export const P = {
  m0: 154500, // lift-off [D FACTS 6]
  mProp1: 115300, // stage I propellant used [D]
  mDrop: 5860, // stage I dry + residuals + interstage [D]
  mSC: 3546, // Gemini 6 at launch [S]
  s1: {Fv: 2 * 1086e3, Fsl: 2 * 946.7e3, mdot: 747.5}, // 2 x 244,165 / 212,827 lbf per chamber [S]
  s2: {Fv: 444.8e3, mdot: 146.0}, // [S]
  tRoll0: 4, tRoll1: 20.5, // [S GLVP]
  tPitch0: 10, // [E]
  seco: 338.73, // [S SUP5]
  tSep: 358.7, // SECO + 20 s [S]
  tEnd: 400,
  az: 83.0, // GT-7 flew 83.6 deg; GT-6A's dog-leg azimuth is not published [E]
  latPad: 28.5067, // LC-19 [S]
};
P.Ae1 = (P.s1.Fv - P.s1.Fsl) / 101325;
P.beco = P.mProp1 / P.s1.mdot; // ~154.2 s: stage I to depletion [D]
// [thrust scale, pitch from vertical at BECO (deg), at SECO (deg)]; fitted by teardown-out/_gfit.mjs (see the README)
export const FIT = [1.0, 75.89324, 96.72209]; // -> SECO 161.06 km, 7,834 m/s, gamma 0.004 deg, 7.07 g; BECO 65.9 km, 2,670 m/s, 5.63 g (published ~72 km, >2.7 km/s, nearly 6 g)
const V_ROT = 465.1 * Math.cos(P.latPad * D2R) * Math.sin(P.az * D2R);

export function atm(h) {
  const hh = Math.max(0, h);
  const rho = hh < 10000 ? 1.225 * Math.exp(-hh / 9000) : 0.4026 * Math.exp(-(hh - 10000) / 6600);
  const Tk = h < 11000 ? 288.15 - 0.0065 * h : h < 20000 ? 216.65 : 216.65 + 0.001 * (h - 20000);
  return {rho, p: 101325 * Math.exp(-hh / 7400), a: Math.sqrt(1.4 * 287 * Math.max(180, Tk))};
}
const cd = (M) => (M < 0.8 ? 0.3 : M < 1.1 ? 0.3 + (0.25 * (M - 0.8)) / 0.3 : Math.max(0.25, 0.55 - 0.1 * (M - 1.1)));
const AREA = Math.PI * 1.525 * 1.525;

/** pitch of the axis from the local horizontal (deg) */
export const pitchAt = (t, fit = FIT) => {
  if (t < P.tPitch0) return 90;
  if (t < P.beco) return 90 - (fit[1] * (t - P.tPitch0)) / (P.beco - P.tPitch0);
  return 90 - fit[1] - (fit[2] - fit[1]) * Math.min(1, (t - P.beco) / (P.seco - P.beco));
};

/** rows [t, x(ground m), h, vrel, vi, gamma, pitch, m, F, acc_g, q, mach] */
export function simulate(fit = FIT, DT = 0.02) {
  let r = RE, th = 0, vr = 0, vt = V_ROT;
  let m = P.m0;
  const rows = [];
  let next = 0, t = 0, staged = false, sep = false;
  while (t <= P.tEnd + 1e-9) {
    const h = r - RE;
    const vrt = vt - V_ROT * (r / RE);
    const vrel = Math.hypot(vr, vrt);
    const gam = Math.atan2(vr, Math.max(1e-6, vrt));
    const A = atm(h);
    const mach = vrel / A.a;
    const q = 0.5 * A.rho * vrel * vrel;
    let F = 0, mdot = 0;
    if (t < P.beco) {
      F = fit[0] * (P.s1.Fv - A.p * P.Ae1);
      mdot = fit[0] * P.s1.mdot;
    } else if (t < P.seco) {
      F = fit[0] * P.s2.Fv;
      mdot = fit[0] * P.s2.mdot;
    }
    if (!staged && t >= P.beco) { m -= P.mDrop; staged = true; }
    if (!sep && t >= P.tSep) { m = P.mSC - 300; sep = true; } // nose fairing + adapter ring off [E]
    const dirA = pitchAt(Math.min(t, P.seco), fit) * D2R;
    const D = vrel > 0.01 && h < 150e3 ? q * cd(mach) * AREA : 0;
    const ax = F / m;
    const g = MU / (r * r);
    const ar = ax * Math.sin(dirA) - (D / m) * Math.sin(gam) - g + (vt * vt) / r;
    const at = ax * Math.cos(dirA) - (D / m) * Math.cos(gam) - (vr * vt) / r;
    const acc = Math.hypot(ax * Math.cos(dirA) - (D / m) * Math.cos(gam), ax * Math.sin(dirA) - (D / m) * Math.sin(gam)) / G0;
    if (t >= next - 1e-9) {
      rows.push([t, th * RE - V_ROT * t, h, vrel, Math.hypot(vr, vt), gam / D2R, dirA / D2R, m, F, t > 0.05 ? acc : 1.25, q, mach]);
      next += 0.1;
    }
    m -= mdot * DT;
    vr += ar * DT;
    vt += at * DT;
    r += vr * DT;
    th += (vt / r) * DT;
    t += DT;
  }
  return rows;
}
export const ROWS = simulate();
export const rowAt = (t) => {
  const R = ROWS;
  if (t <= 0) return R[0].slice();
  const i = Math.min(R.length - 2, Math.floor(t * 10));
  const a = R[i], b = R[i + 1];
  const k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  return a.map((v, j) => v + (b[j] - v) * k);
};
export const MARKS = (() => {
  let maxq = ROWS[0];
  for (const r of ROWS) if (r[0] < P.beco && r[10] > maxq[10]) maxq = r;
  const b = rowAt(P.beco - 0.05), s = rowAt(P.seco - 0.05);
  return {maxq: {t: maxq[0], q: maxq[10], h: maxq[2]}, beco: {h: b[2], v: b[3], x: b[1], g: b[9]}, seco: {h: s[2], vi: s[4], gamma: s[5], x: s[1], g: s[9]}};
})();

/** the engines' thrust fraction: {k1 (stage I), k2 (stage II)} at ascent T (from T-3 at ignition) */
export const enginesAt = (t) => {
  // ignition ~T-3 s, 77 % in ~1.1 s, full before the hold-down bolts blow [S SEDR]
  const k1 = t < -3 ? 0 : t < 0 ? Math.min(1, 0.77 * smooth((t + 3) / 1.1) + 0.23 * smooth((t + 1.9) / 1.6)) : t < P.beco ? 1 : Math.max(0, 1 - (t - P.beco) / 0.6);
  // stage II lights ~0.6 s before stage I is cut loose (fire in the hole), runs to SECO [S]
  const k2 = t < P.beco - 0.6 ? 0 : t < P.seco ? smooth((t - P.beco + 0.6) / 0.5) : Math.max(0, 1 - (t - P.seco) / 0.3);
  return {k1, k2};
};
/** the 12 Dec start: t from ignition; up to 77 % at ~1.1 s, the plug drops at 1.2 s, the MDS cuts the engines [S] */
export const abortAt = (t) => {
  const up = t < 0 ? 0 : Math.min(0.77, 0.77 * smooth(t / 1.1));
  const k1 = t < 1.2 ? up : Math.max(0, 0.77 * (1 - (t - 1.2) / 0.35));
  return {k1, k2: 0, plug: t >= 1.2};
};

// ------------------------------------------------------------------ the rendezvous
export const RDV = {
  s0: hms(5, 48, 0), // braking starts at 3,000 ft [S]
  sBrake: hms(5, 49, 20), // 80 s later [S]
  sStop: hms(5, 55, 0), // zero relative motion, 120 ft below [S]
  sClose: hms(5, 59, 0), // closest 0.3 m during station keeping (time not published) [E]
  sEnd: hms(6, 1, 0),
  r0: 914, rBrake: 457, rStop: 37, rClose: 0.3,
  v0: 12.5, vBrake: 1.83, // 41 and 6 ft/s [S]
  sunrise: hms(5, 46, 0), // GT-7 lit by sunrise at ~0.74 nmi (1.37 km) [S]: sunrise a little before braking [E]
};
const hermite = (u, m0, m1) => {
  const u2 = u * u, u3 = u2 * u;
  return (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) + (u3 - u2) * m1;
};
const dHermite = (u, m0, m1) => {
  const u2 = u * u;
  return (3 * u2 - 4 * u + 1) * m0 + (-6 * u2 + 6 * u) + (3 * u2 - 2 * u) * m1;
};
/** range (m) and closing rate (m/s) at GET s */
export function rangeAt(s) {
  const R = RDV;
  if (s <= R.s0) return {r: R.r0 + R.v0 * (R.s0 - s), v: R.v0};
  if (s < R.sBrake) {
    const L = R.sBrake - R.s0, D = R.r0 - R.rBrake;
    const u = (s - R.s0) / L;
    const m0 = (R.v0 * L) / D, m1 = (R.vBrake * L) / D;
    return {r: R.r0 - D * hermite(u, m0, m1), v: (D / L) * dHermite(u, m0, m1)};
  }
  if (s < R.sStop) {
    const L = R.sStop - R.sBrake, D = R.rBrake - R.rStop;
    const u = (s - R.sBrake) / L;
    const m0 = (R.vBrake * L) / D;
    return {r: R.rBrake - D * hermite(u, m0, 0), v: (D / L) * dHermite(u, m0, 0)};
  }
  if (s < R.sClose) {
    const u = smooth((s - R.sStop) / (R.sClose - R.sStop));
    return {r: Math.exp(Math.log(R.rStop) + (Math.log(R.rClose) - Math.log(R.rStop)) * u), v: 0.03};
  }
  return {r: R.rClose, v: 0};
}
/** the rendezvous state at GET s: range, closure, the Sun's elevation at the crafts, OAMS used */
export function rdvAt(s) {
  const {r, v} = rangeAt(s);
  // the Sun climbs ~4.1 deg/min after orbital sunrise (an 89-minute orbit)
  const sunEl = ((s - RDV.sunrise) / 60) * (360 / 89);
  return {s, r, v, sunEl, utc: T0 + s, met: s, fuelLeft: 0.62}; // 62 % of the OAMS propellant left after the rendezvous [S]
}

/** the ascent state at T; the console and the poses read only this */
export function stateAt(t) {
  const tt = Math.max(-10, Math.min(P.tEnd, t));
  const r = rowAt(Math.max(0, tt));
  const e = enginesAt(tt);
  const lifted = tt > 0;
  const fill1 = tt <= 0 ? 1 : Math.max(0, 1 - (Math.min(tt, P.beco) * P.s1.mdot) / P.mProp1);
  const fill2 = tt <= P.beco ? 1 : Math.max(0, 1 - (Math.min(tt, P.seco) - P.beco) / (P.seco - P.beco));
  return {
    t: tt, x: lifted ? r[1] : 0, h: lifted ? r[2] : 0, v: lifted ? r[3] : 0, vi: r[4], gamma: r[5], theta: lifted ? r[6] : 90,
    m: r[7], F: tt > 0 ? r[8] : e.k1 * P.s1.Fsl, acc: lifted ? r[9] : 0, q: r[10], mach: r[11],
    k1: e.k1, k2: e.k2, lifted, fill1, fill2,
    stageT: tt - P.beco, sepT: tt - P.tSep, secoT: tt - P.seco,
    roll: tt < P.tRoll0 ? 0 : Math.min(1, (tt - P.tRoll0) / (P.tRoll1 - P.tRoll0)),
    utc: T0 + tt,
  };
}
