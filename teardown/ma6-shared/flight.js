// Friendship 7 (Mercury-Atlas 6, John Glenn, 20 Feb 1962) as one clock: T = seconds from lift-off (14:47:39 UTC).
// Facts: teardown/mercury-shared/FACTS.md sections 1, 3 and 6. The rocket: two LR89 boosters (154,000 lbf SL each,
// Isp 248/287 s), the LR105 sustainer (57,000 lbf SL, 213/305 s) and two 1,000 lbf verniers, all lit on the pad; BECO at
// T+129.6, the booster section (3,193 kg) slides off 3 s later, the tower goes at T+153.4, SECO at T+301.4 at 161 km.
// The path is a point mass in the trajectory plane over a round Earth (polar, inertial, the Earth's spin along the 73.5 deg
// azimuth added at the start), integrated at load from lift-off through three orbits to the splash. Three numbers (a thrust
// scale and the pitch at BECO and at SECO) are fitted so the model meets the published insertion (161.0 km, 7,843 m/s
// inertial, flight path -0.047 deg); one more (a retro scale) so the drogue comes at the published 4:49:17. The ground
// track comes from the trajectory plane through the pad at the inclination 32.54 deg. MÔ HÌNH, not the published steering.
export const G0 = 9.80665;
export const RE = 6371e3;
const MU = 3.986004418e14;
const D2R = Math.PI / 180;
export const T0_UTC = 14 * 3600 + 47 * 60 + 39; // lift-off, seconds into 20 Feb 1962 UTC
const pad = (n) => String(Math.floor(n)).padStart(2, '0');
/** wall clock at T in a zone (hours from UTC): EST -5, Hà Nội +7 */
export const clockAt = (t, zone = -5) => {
  const s = (((T0_UTC + t + zone * 3600) % 86400) + 86400) % 86400;
  return `${pad(s / 3600)}:${pad((s % 3600) / 60)}:${pad(s % 60)}`;
};
/** mission elapsed time h:mm:ss */
export const metAt = (t) => {
  const s = Math.max(0, Math.abs(t));
  return `${Math.floor(s / 3600)}:${pad((s % 3600) / 60)}:${pad(s % 60)}`;
};
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
const hms = (h, m, s) => h * 3600 + m * 60 + s;

export const P = {
  m0: 118700, // [D] FACTS 6d (fits 6.7 g at BECO, 1.4 g after, 7.7 g at SECO)
  mCap: 1935, // spacecraft at launch with the tower [S]
  mTowerOff: 580, // tower + clamp ring + consumables dropped [D]
  mOrbit: 1355, // in orbit [S]
  mSplash: 1131, // [S]
  mBoosterSec: 3193, // [S]
  // engines: vacuum thrust, vacuum Isp, exit area (vac - SL = p0 * Ae)
  boost: {Fv: 2 * 793e3, isp: 287, Ae: 2 * 1.07}, // 2 x LR89: 154 klbf SL, 248/287 s [S/D]
  sus: {Fv: 363e3, isp: 305, Ae: 1.08}, // LR105: 57 klbf SL, 213/305 s [S/D]
  vern: {Fv: 2 * 4.45e3, isp: 230}, // 2 x LR101 [S/E]
  tRoll0: 2, tRoll1: 15, // roll 105 -> 75 deg [S]
  tPitch0: 15,
  beco: 129.6, // [S]
  tStage: 132.6, // booster section off ~3 s later [E]
  tTower: 153.4, // [S]
  tGuid: 155, // ground steering begins [S]
  seco: 301.4, // [S]
  tSep: 303.6, // separation, posigrades [S]
  tTurn: 304, tTurnEnd: 340, // turnaround to retro attitude [E]
  incl: 32.54, // [S]
  latPad: 28.4911, lonPad: -80.5469, // LC-14 [S]
  tRetro: hms(4, 33, 8), retroDur: 20, Fretro: 4448, // three 1,000 lbf x 10 s, 5 s apart [S]
  tSeg51: hms(4, 22, 45), // Hawaii asks Glenn to test the landing-bag switch [S]
  tDrogue: hms(4, 49, 17.2), // [S]
  tMain: hms(4, 50, 11), // [S]
  tSplash: hms(4, 55, 23), // 19:43:02 UTC [S]
  hDrogue: 6550, hMain: 3048, // a little above 21,000 ft; 10,000 ft [S]
  splash: {lat: 21 + 20 / 60, lon: -(68 + 40 / 60)}, // [S]
  tEnd: hms(4, 55, 45),
};
// fitted [thrust scale, pitch from vertical at BECO (deg), at SECO (deg), retro scale] (scratch fit, see FACTS 6e / the README)
export const FIT = [0.99489, 79.14346, 97.31823, 1.372]; // -> SECO 161.0 km, 7,843 m/s, -0.047 deg; retro scale 1.372 = delta-v ~136 m/s (design 137 m/s [S]): the drogue at 4:49:17

export function atm(h) {
  const hh = Math.max(0, h);
  const rho = hh < 10000 ? 1.225 * Math.exp(-hh / 9000) : 0.4026 * Math.exp(-(hh - 10000) / 6600);
  const T = h < 11000 ? 288.15 - 0.0065 * h : h < 20000 ? 216.65 : 216.65 + 0.001 * (h - 20000);
  return {rho, p: 101325 * Math.exp(-hh / 7400), a: Math.sqrt(1.4 * 287 * Math.max(180, T))};
}
const cdRocket = (M) => (M < 0.8 ? 0.3 : M < 1.1 ? 0.3 + 0.25 * (M - 0.8) / 0.3 : Math.max(0.25, 0.55 - 0.1 * (M - 1.1)));
const AREA = Math.PI * 1.525 * 1.525;
const ACAP = Math.PI * 0.946 * 0.946;
export const AZ = Math.asin(Math.cos(P.incl * D2R) / Math.cos(P.latPad * D2R)) / D2R; // 73.5 deg
const V_ROT = 465.1 * Math.cos(P.latPad * D2R) * Math.sin(AZ * D2R);

/** pitch of the axis from the local horizontal (deg): vertical, then linear ramps to BECO and to SECO [model, FACTS 6e] */
export const pitchAt = (t, fit = FIT) => {
  if (t < P.tPitch0) return 90;
  if (t < P.beco) return 90 - fit[1] * (t - P.tPitch0) / (P.beco - P.tPitch0);
  return 90 - fit[1] - (fit[2] - fit[1]) * Math.min(1, (t - P.beco) / (P.seco - P.beco));
};

/** integrate the flight; rows [t, x(ground, m), h, vrel, vi, gamma, pitch, m, F, acc_g, q, mach, th(inertial angle)] */
export function simulate(fit = FIT, {stopAt = P.tEnd, DT = 0.05} = {}) {
  let r = RE, th = 0, vr = 0, vt = V_ROT;
  let m = P.m0;
  const rows = [];
  let next = 0;
  let t = 0;
  let staged = false, towerOff = false, sep = false;
  while (t <= stopAt + 1e-9) {
    const h = r - RE;
    const vrel_t = vt - V_ROT * (r / RE);
    const vrel = Math.hypot(vr, vrel_t);
    const gam = Math.atan2(vr, Math.max(1e-6, vrel_t));
    const A = atm(h);
    const mach = vrel / A.a;
    const q = 0.5 * A.rho * vrel * vrel;
    let F = 0, mdot = 0, dirA = pitchAt(Math.min(t, P.seco), fit) * D2R;
    if (t < P.seco) {
      const kF = fit[0];
      if (t < P.beco) {
        F += kF * (P.boost.Fv - A.p * P.boost.Ae);
        mdot += (kF * P.boost.Fv) / (P.boost.isp * G0);
      }
      F += kF * (P.sus.Fv - A.p * P.sus.Ae) + P.vern.Fv;
      mdot += (kF * P.sus.Fv) / (P.sus.isp * G0) + P.vern.Fv / (P.vern.isp * G0);
    }
    if (!staged && t >= P.tStage) { m -= P.mBoosterSec; staged = true; }
    if (!towerOff && t >= P.tTower) { m -= P.mTowerOff; towerOff = true; }
    if (!sep && t >= P.tSep) { m = P.mOrbit; sep = true; }
    const onCap = t >= P.tSep;
    if (onCap) {
      const n = [0, 5, 10].filter((s) => t >= P.tRetro + s && t < P.tRetro + s + 10).length;
      F = n * P.Fretro * fit[3];
      mdot = F / (230 * G0);
      // retro attitude: blunt end forward, the axis 34 deg below the horizontal [S]; the retros push along the axis
      dirA = n > 0 ? (180 + 34) * D2R : Math.PI + gam;
    }
    let D = 0;
    if (vrel > 0.01 && h < 150e3) D = onCap ? q * (mach > 1.2 ? 1.6 : 1.1) * ACAP : q * cdRocket(mach) * AREA;
    const ax = F / m;
    const g = MU / (r * r);
    const ar = ax * Math.sin(dirA) - (D / m) * Math.sin(gam) - g + (vt * vt) / r;
    const at = ax * Math.cos(dirA) - (D / m) * Math.cos(gam) - (vr * vt) / r;
    const acc = Math.hypot(ax * Math.cos(dirA) - (D / m) * Math.cos(gam), ax * Math.sin(dirA) - (D / m) * Math.sin(gam)) / G0;
    if (t >= next) {
      rows.push([t, th * RE - V_ROT * t, h, vrel, Math.hypot(vr, vt), gam / D2R, dirA / D2R, m, F, t > 0.05 ? acc : 1, q, mach, th]);
      const coast = t > P.tSep + 60 && t < P.tRetro - 60;
      next += coast ? 2 : 0.1;
    }
    if (h < 0 && t > 10) break;
    const dt = t > P.tSep + 60 && t < P.tRetro - 60 ? 0.5 : DT;
    m -= mdot * dt;
    vr += ar * dt;
    vt += at * dt;
    r += vr * dt;
    th += (vt / r) * dt;
    t += dt;
  }
  return {rows};
}
export const SIM = simulate();
const R_ = SIM.rows;
export const rowAt = (t) => {
  let lo = 0, hi = R_.length - 1;
  if (t <= R_[0][0]) return R_[0].slice();
  if (t >= R_[hi][0]) return R_[hi].slice();
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (R_[mid][0] <= t) lo = mid; else hi = mid; }
  const a = R_[lo], b = R_[hi];
  const k = (t - a[0]) / (b[0] - a[0]);
  return a.map((v, j) => v + (b[j] - v) * k);
};
export const MARKS = (() => {
  let maxq = R_[0], gmax = R_[0], gBeco = R_[0], gSeco = R_[0], apo = R_[0], peri = null;
  for (const r of R_) {
    if (r[0] < P.beco && r[10] > maxq[10]) maxq = r;
    if (r[0] < P.beco + 0.5 && r[9] > gBeco[9]) gBeco = r;
    if (r[0] < P.seco && r[9] > gSeco[9]) gSeco = r;
    if (r[0] > P.tRetro && r[0] < P.tDrogue && r[9] > gmax[9]) gmax = r;
    if (r[0] > P.seco && r[0] < P.tRetro) {
      if (r[2] > apo[2]) apo = r;
      if (!peri || r[2] < peri[2]) peri = r;
    }
  }
  const seco = rowAt(P.seco);
  const beco = rowAt(P.beco);
  const drg = R_.find((x) => x[0] > P.tRetro && x[2] < P.hDrogue) ?? R_[R_.length - 1];
  return {
    maxq: {t: maxq[0], q: maxq[10], h: maxq[2]},
    beco: {t: P.beco, h: beco[2], vi: beco[4], x: beco[1], g: gBeco[9]},
    seco: {t: P.seco, h: seco[2], vi: seco[4], gamma: seco[5], x: seco[1], g: gSeco[9], m: seco[7]},
    apo: {h: apo[2]}, peri: {h: peri ? peri[2] : 0},
    gmax: {t: gmax[0], g: gmax[9], h: gmax[2]},
    drogue: {t: drg[0], x: drg[1], th: drg[12]},
  };
})();
export const T_END = P.tEnd;
// the retropack (kept on) breaks up early in the entry [S]: in the model, from the time the capsule sinks below 85 km
export const T_PACK = (R_.find((x) => x[0] > P.tRetro && x[2] < 85000) ?? R_[R_.length - 1])[0];
const ORBIT = 2 * Math.PI * Math.sqrt(((RE + (MARKS.apo.h + MARKS.peri.h) / 2) ** 3) / MU);
export const PERIOD = ORBIT;

// ------------------------------------------------------------------ the ground track
const I = P.incl * D2R;
const U0 = Math.asin(Math.sin(P.latPad * D2R) / Math.sin(I)); // argument of latitude of the pad on the ascending pass
const LON_NODE = P.lonPad * D2R - Math.atan2(Math.cos(I) * Math.sin(U0), Math.cos(U0));
const W_E = 7.2921159e-5;
// the entry lands where the model's drag puts it; the track's last stretch is bent onto the published splash point
const rawTrack = (th, t) => {
  const u = U0 + th;
  const lat = Math.asin(Math.sin(I) * Math.sin(u));
  const lon = LON_NODE + Math.atan2(Math.cos(I) * Math.sin(u), Math.cos(u)) - W_E * t;
  return [lat / D2R, ((((lon / D2R) + 180) % 360) + 360) % 360 - 180];
};
const SPLASH_RAW = rawTrack(MARKS.drogue.th, MARKS.drogue.t);
export const SPLASH_MODEL = SPLASH_RAW;
export function trackAt(t) {
  const tt = Math.min(t, MARKS.drogue.t);
  const r = rowAt(tt);
  let [lat, lon] = rawTrack(r[12], tt);
  if (t > P.tRetro) {
    const k = smooth((t - P.tRetro) / (MARKS.drogue.t - P.tRetro));
    lat += (P.splash.lat - SPLASH_RAW[0]) * k;
    lon += (P.splash.lon - SPLASH_RAW[1]) * k;
  }
  return {lat, lon};
}
/** the Sun's elevation (deg) seen from (lat, lon) at T: 20 Feb 1962, declination -11.0 deg, equation of time -13.9 min */
const DECL = -11.0 * D2R;
export function sunAt(t, lat, lon) {
  const utc = (T0_UTC + t) / 3600;
  const H = ((utc - 12) * 15 + lon - 13.9 / 4) * D2R;
  const la = lat * D2R;
  const sinEl = Math.sin(la) * Math.sin(DECL) + Math.cos(la) * Math.cos(DECL) * Math.cos(H);
  const el = Math.asin(sinEl);
  // azimuth from north, clockwise
  const az = Math.atan2(-Math.sin(H) * Math.cos(DECL), Math.cos(la) * Math.sin(DECL) - Math.sin(la) * Math.cos(DECL) * Math.cos(H));
  return {el: el / D2R, az: az / D2R};
}

/** the capsule's altitude after the drogue, timed to the published main and splash */
function descent(t) {
  const t0 = MARKS.drogue.t;
  if (t < P.tMain) return P.hDrogue + (P.hMain - P.hDrogue) * (t - t0) / (P.tMain - t0);
  return Math.max(0, P.hMain * (1 - (t - P.tMain) / (P.tSplash - P.tMain)));
}
export const fillAt = (t) => {
  if (t <= 0) return {lox: 1, rp1: 1};
  const used = Math.min(1, t / (P.seco + 4));
  return {lox: Math.max(0, 1 - used), rp1: Math.max(0, 1 - used)};
};
export const orbitAt = (t) => (t < P.seco ? 0 : (t - P.seco) / ORBIT);

/** the state at T; the console and the poses read only this */
export function stateAt(t) {
  const tt = Math.max(0, Math.min(P.tEnd, t));
  const td = MARKS.drogue.t;
  const r = rowAt(Math.min(tt, td));
  let h = r[2];
  let v = r[3];
  let acc = r[9];
  if (t > td) {
    h = descent(Math.min(t, P.tSplash));
    v = t < P.tMain ? (P.hDrogue - P.hMain) / (P.tMain - td) : t < P.tSplash ? P.hMain / (P.tSplash - P.tMain) : 0;
    acc = t > P.tMain && t < P.tMain + 3 ? 3.5 : 1;
  }
  if (t <= 0) { h = 0; v = 0; acc = 1; }
  const pre = t > -3 && t <= 0 ? smooth((t + 3) / 2) : 0;
  const cut = (a, b) => (t < a ? 0 : 1 - smooth((t - b + 0.2) / 0.4));
  const kBoost = t <= -3 ? 0 : t < 0 ? 0.3 * pre : cut(0, P.beco);
  const kSus = t <= -3 ? 0 : t < 0 ? 0.3 * pre : cut(0, P.seco);
  const fill = fillAt(t);
  const tr = trackAt(tt);
  const sun = sunAt(tt, tr.lat, tr.lon);
  const tr2 = trackAt(tt + 60);
  const sunRising = sunAt(tt + 60, tr2.lat, tr2.lon).el > sun.el;
  // the capsule's attitude (its +y axis from the local horizontal toward downrange, deg)
  const asc = pitchAt(Math.min(t, P.seco));
  let att = t <= 2 ? 90 : asc;
  if (t >= P.tSep) {
    const orbitAtt = 180 + 34; // blunt end forward, nose 34 deg down [S]
    att = asc + (orbitAtt - asc) * smooth((t - P.tTurn) / (P.tTurnEnd - P.tTurn));
    if (t > P.tRetro + 25) att = orbitAtt + (180 + r[5] - orbitAtt) * smooth((t - P.tRetro - 25) / 60);
    if (t > td) att = 180 + r[5] + (90 - (180 + r[5])) * smooth((t - td) / 6);
  }
  const retroN = [0, 5, 10].filter((s) => t >= P.tRetro + s && t < P.tRetro + s + 10).length;
  const thrust = t > 0 && t < P.seco ? r[8] : retroN ? retroN * P.Fretro * FIT[3] : 0;
  return {
    t, x: r[1], h, v, vi: r[4], gamma: r[5], theta: t <= 2 ? 90 : asc, att,
    m: t <= 0 ? P.m0 : t > td ? P.mSplash : r[7],
    thrust, acc: t > P.seco && (t < P.tRetro || t > P.tRetro + P.retroDur) && h > 120e3 ? 0 : acc,
    q: r[10], mach: r[11], pre, kBoost, kSus, lifted: t > 0,
    fillLox: fill.lox, fillRp1: fill.rp1,
    th: r[12], lat: tr.lat, lon: tr.lon, sunEl: sun.el, sunAz: sun.az, sunRising, orbit: orbitAt(t),
    stageT: t - P.tStage, tower: t < P.tTower ? 0 : t - P.tTower, sepT: t - P.tSep,
    retroN, retroT: t - P.tRetro, burnT: t - T_PACK,
    drogueT: t - td, mainT: t - P.tMain, splashT: t - P.tSplash, tDrogue: td,
  };
}
