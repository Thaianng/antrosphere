// Freedom 7 (Mercury-Redstone 3, Alan Shepard, 5 May 1961) as one clock: T = seconds from lift-off (14:34:13 UTC).
// Facts: teardown/mercury-shared/FACTS.md sections 1-2. The rocket: 78,000 lbf at sea level (A-7, alcohol/LOX, Isp 215 s
// SL), pitch program 90 -> 41 deg from T+24 to T+132, cutoff T+142 (MR3C). The path is a point mass in the trajectory
// plane over a round Earth, integrated at load (polar coordinates, inertial, the Earth's spin along the 105 deg azimuth
// added at the start); two numbers (the thrust scale and the vacuum gain) are fitted so the model meets the published
// cutoff speed (2,252 m/s inertial) and the apogee (187.5 km at T+311). The capsule then flies alone: posigrades, the
// turnaround, retrofire at T+314 (3 x 1,000 lbf x 10 s, 5 s apart), retropack off at T+374, entry (peak 11.0 g), drogue
// at 21,000 ft, main at 10,000 ft, splashdown T+922 at 487 km (the canopy descent is timed to the published splash).
export const G0 = 9.80665;
export const RE = 6371e3;
const MU = 3.986004418e14;
export const T0_UTC = 14 * 3600 + 34 * 60 + 13; // lift-off, seconds into 5 May 1961 UTC
const pad = (n) => String(Math.floor(n)).padStart(2, '0');
/** wall clock at T in a zone (hours from UTC): EST -5, Hà Nội +7 */
export const clockAt = (t, zone = -5) => {
  const s = (((T0_UTC + t + zone * 3600) % 86400) + 86400) % 86400;
  return `${pad(s / 3600)}:${pad((s % 3600) / 60)}:${pad(s % 60)}`;
};
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

export const P = {
  m0: 29937, // 66,000 lb with the spacecraft [S]
  mCap: 1833, // spacecraft at launch with the tower [S]
  mTower: 480, // escape system [E]
  mSplash: 1051, // [S]
  F0: 346.96e3, // 78,000 lbf sea level [S]
  isp0: 215, // SL [S]
  Ae: 0.43, // nozzle exit area [E] (0.74 m exit)
  cut: 142.0, // T+2:22 [S MR3C]
  tPitch0: 24, tPitch1: 132, pitchEnd: 41, // [S WP-MR3]
  tTower: 142.0, // escape motor fired at cutoff, tower released [S MR3C]
  tSep: 152.0, // capsule separation + posigrades [S MR3C]
  tTurn: 157, tTurnEnd: 172, // the 180 deg turnaround [S]
  tManual: 190, // Shepard takes manual control [S]
  tRetroAtt: 284, // retro attitude -34 deg [S]
  tApogee: 311, // 187.5 km [S]
  tRetro: 314, retroDur: 20, Fretro: 4448, // three 1,000 lbf x 10 s, 5 s apart [S]
  tPack: 374, // retropack jettisoned [S]
  tEntryAtt: 380,
  tDrogue: 578, // 21,000 ft [S]
  tMain: 615, // 10,000 ft [S]
  tSplash: 922, // 15:22 [S]
  hDrogue: 6400, hMain: 3048,
  range: 487e3, // splashdown [S]
  tEnd: 945,
};
// fitted: [thrust scale, pitch-end scale] by Nelder-Mead on the cutoff speed and the apogee
export const FIT = [0.98176, 1.24726]; // -> cutoff 2,252 m/s inertial, apogee 187.5 km at T+309, max q 27.3 kPa at T+75, peak 10.6 g at 26 km, drogue T+580 at 469 km (x stretched 3.8 % to the 487 km splash). The fit needs the pitch to end near 51 deg, not the 41 deg quoted (WP): the 41 is likely another reference [?]

export function atm(h) {
  const hh = Math.max(0, h);
  const rho = hh < 10000 ? 1.225 * Math.exp(-hh / 9000) : 0.4026 * Math.exp(-(hh - 10000) / 6600);
  const T = h < 11000 ? 288.15 - 0.0065 * h : h < 20000 ? 216.65 : 216.65 + 0.001 * (h - 20000);
  return {rho, p: 101325 * Math.exp(-Math.max(0, h) / 7400), a: Math.sqrt(1.4 * 287 * Math.max(180, T))};
}
const cdRocket = (M) => (M < 0.8 ? 0.3 : M < 1.1 ? 0.3 + 0.25 * (M - 0.8) / 0.3 : Math.max(0.25, 0.55 - 0.1 * (M - 1.1)));
const AREA = Math.PI * 0.89 * 0.89;
const ACAP = Math.PI * 0.946 * 0.946;
const V_ROT = 465.1 * Math.cos(28.44 * Math.PI / 180) * Math.sin(105 * Math.PI / 180); // the Earth's spin along the track

/** pitch of the rocket's axis from the local horizontal, deg */
export const pitchAt = (t, pe = P.pitchEnd) => (t < P.tPitch0 ? 90 : t > P.tPitch1 ? pe : 90 - (90 - pe) * smooth((t - P.tPitch0) / (P.tPitch1 - P.tPitch0)) );
const mdot0 = () => P.F0 / (P.isp0 * G0);

/** integrate the whole flight; rows [t, x, h, vrel, vi, gamma, pitch, m, F, acc_g, q, mach] */
export function simulate(fit = FIT, DT = 0.05) {
  const [kF, pe] = [fit[0], P.pitchEnd * fit[1]];
  let r = RE, th = 0, vr = 0, vt = V_ROT; // inertial polar
  let m = P.m0;
  const rows = [];
  let retroDv = 0;
  for (let t = 0; t <= P.tEnd + 1e-9; t += DT) {
    const h = r - RE;
    const vrel_t = vt - V_ROT * (r / RE);
    const vrel = Math.hypot(vr, vrel_t);
    const gam = Math.atan2(vr, Math.max(1e-6, vrel_t));
    const A = atm(h);
    const mach = vrel / A.a;
    const q = 0.5 * A.rho * vrel * vrel;
    let F = 0;
    let ax = 0; // along the axis direction
    let dirA = 0;
    const boosting = t < P.cut;
    const onCap = t >= P.tSep;
    if (boosting) {
      F = kF * (P.F0 + (101325 - A.p) * P.Ae);
      m -= kF * mdot0() * DT;
      dirA = (t < 2 ? 90 : pitchAt(t, pe)) * Math.PI / 180;
      ax = F / m;
    } else if (onCap) {
      if (t < P.tSep + DT) m = P.mCap - P.mTower;
      // retros: thrust opposite the velocity (heat shield forward, tilted 34 deg)
      const n = [0, 5, 10].filter((s) => t >= P.tRetro + s && t < P.tRetro + s + 10).length;
      F = n * P.Fretro;
      if (t >= P.tRetro && t < P.tRetro + P.retroDur) {
        m -= (n * P.Fretro) / (230 * G0) * DT;
        retroDv += (F / m) * DT;
      }
      if (t >= P.tPack && m > P.mSplash + 160) m = P.mSplash + 125; // retropack off (~75 kg) and propellant used [E]
      dirA = Math.PI + gam;
      ax = F / m;
    } else {
      dirA = pitchAt(t, pe) * Math.PI / 180; // coasting to separation: the rocket holds its last attitude
    }
    // drag
    let D = 0;
    if (vrel > 0.01) {
      if (!onCap) D = q * cdRocket(mach) * AREA;
      else D = q * (mach > 1.2 ? 1.6 : 1.1) * ACAP;
    }
    const g = MU / (r * r);
    // thrust direction in the local frame (radial up, tangential downrange): angle dirA from the horizontal
    const ar = ax * Math.sin(dirA) - (D / m) * Math.sin(gam) - g + (vt * vt) / r;
    const at = ax * Math.cos(dirA) - (D / m) * Math.cos(gam) - (vr * vt) / r;
    const lifted = t > 0.05;
    const acc = Math.hypot(ax * Math.cos(dirA) - (D / m) * Math.cos(gam), ax * Math.sin(dirA) - (D / m) * Math.sin(gam)) / G0;
    rows.push([t, th * RE - V_ROT * t, h, vrel, Math.hypot(vr, vt), gam * 180 / Math.PI, dirA * 180 / Math.PI, m, F, lifted ? acc : 1, q, mach]);
    if (!lifted) continue;
    if (h < 0 && t > 10) break;
    vr += ar * DT;
    vt += at * DT;
    r += vr * DT;
    th += (vt / r) * DT;
  }
  return {rows, retroDv, DT};
}
export const SIM = simulate();
const rowAt = (t) => {
  const R = SIM.rows;
  const i = Math.min(R.length - 2, Math.max(0, Math.floor(t / SIM.DT)));
  const a = R[i];
  const b = R[i + 1];
  const k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  return a.map((v, j) => v + (b[j] - v) * k);
};
export const MARKS = (() => {
  const R = SIM.rows;
  let maxq = R[0];
  let apo = R[0];
  let gmax = R[0];
  let gIn = R[0];
  for (const r of R) {
    if (r[0] < P.cut && r[10] > maxq[10]) maxq = r;
    if (r[2] > apo[2]) apo = r;
    if (r[0] > P.tPack && r[0] < P.tDrogue && r[9] > gmax[9]) gmax = r;
    if (r[0] < P.cut && r[9] > gIn[9]) gIn = r;
  }
  const cut = rowAt(P.cut);
  const sonic = R.find((r) => r[11] > 1);
  return {maxq: {t: maxq[0], q: maxq[10], h: maxq[2]}, apo: {t: apo[0], h: apo[2], x: apo[1]}, gmax: {t: gmax[0], g: gmax[9], h: gmax[2]}, gCut: gIn[9], cut: {t: P.cut, h: cut[2], vi: cut[4], x: cut[1]}, sonic: {t: sonic[0]}};
})();
// the last rows before the drogue: the descent under canopies is timed to the published events
const DROGUE = (() => {
  const R = SIM.rows;
  const r = R.find((x) => x[0] > P.tPack && x[2] < P.hDrogue) ?? R[R.length - 1];
  return {t: r[0], x: r[1], v: r[3]};
})();
export const T_END = P.tEnd;

/** the capsule's altitude after the drogue: drogue -> main (fast), main -> splash at the published times */
function descent(t) {
  const t0 = DROGUE.t;
  const hAtMain = P.hMain;
  if (t < P.tMain) return P.hDrogue + (hAtMain - P.hDrogue) * (t - t0) / (P.tMain - t0);
  return Math.max(0, hAtMain * (1 - (t - P.tMain) / (P.tSplash - P.tMain)));
}
// downrange stretch so the splash lands at the published 487 km (the model's drag is approximate)
const X_SCALE = (() => {
  const xs = DROGUE.x;
  return xs > 0 ? P.range / xs : 1;
})();
export const fillAt = (t) => {
  const used = Math.min(P.cut, Math.max(0, t)) / P.cut;
  return Math.max(0, 1 - used);
};

/** the state at T; the console and the poses read only this */
export function stateAt(t) {
  const tt = Math.max(0, Math.min(P.tEnd, t));
  const r = rowAt(Math.min(tt, DROGUE.t));
  let h = r[2];
  let x = r[1] * X_SCALE;
  let v = r[3];
  let acc = r[9];
  if (t > DROGUE.t) {
    h = descent(Math.min(t, P.tSplash));
    v = t < P.tMain ? (P.hDrogue - P.hMain) / (P.tMain - DROGUE.t) : t < P.tSplash ? P.hMain / (P.tSplash - P.tMain) : 0;
    acc = t > P.tMain && t < P.tMain + 3 ? 3.5 : 1;
    x = DROGUE.x * X_SCALE + Math.min(1, (t - DROGUE.t) / 40) * 200;
  }
  if (t <= 0) {
    h = 0;
    x = 0;
    v = 0;
    acc = 1;
  }
  const burning = t > 0 && t < P.cut;
  const pre = t > -3 && t <= 0 ? smooth((t + 3) / 2) : 0;
  const kEng = t <= -3 ? 0 : t < P.cut ? (t < 0 ? 0.3 * pre : 1) * (1 - smooth((t - P.cut + 0.2) / 0.3)) : 0;
  const fill = t <= 0 ? 1 : fillAt(t);
  // the capsule's attitude (its +y axis, from the local horizontal toward downrange, deg) after separation
  let att = t < P.tSep ? (t <= 2 ? 90 : pitchAt(Math.min(t, P.cut), P.pitchEnd * FIT[1])) : null;
  if (t >= P.tSep) {
    const asc = pitchAt(P.cut, P.pitchEnd * FIT[1]);
    const turned = 180 + 34; // heat shield forward, tilted up 34 deg
    att = asc + (turned - asc) * smooth((t - P.tTurn) / (P.tTurnEnd - P.tTurn));
    if (t > P.tPack) att = turned + (180 + r[5] - turned) * smooth((t - P.tPack) / 30);
    if (t > DROGUE.t) att = 180 + r[5] + (90 - (180 + r[5])) * smooth((t - DROGUE.t) / 6);
    // manual control: Shepard's small pitch / yaw / roll tests
    if (t > P.tManual && t < P.tRetroAtt) att += 6 * Math.sin((t - P.tManual) * 0.25);
  }
  const retroN = [0, 5, 10].filter((s) => t >= P.tRetro + s && t < P.tRetro + s + 10).length;
  return {
    t,
    x,
    h,
    v,
    vi: r[4],
    gamma: r[5],
    theta: t <= 2 ? 90 : pitchAt(Math.min(t, P.cut), P.pitchEnd * FIT[1]), // the rocket frame keeps the booster's last attitude
    att,
    m: t <= 0 ? P.m0 : r[7],
    thrust: burning ? r[8] : t >= P.tRetro && t < P.tRetro + P.retroDur ? retroN * P.Fretro : 0,
    acc: t > P.cut && t < P.tSep ? 0 : t >= P.tSep && t < P.tRetro ? 0 : acc,
    q: r[10],
    mach: r[11],
    kEng,
    pre,
    lifted: t > 0,
    fillLox: fill,
    fillAlc: fill,
    tower: t < P.tTower ? 0 : t - P.tTower, // seconds since the escape motor fired
    sepT: t - P.tSep,
    retroN,
    retroT: t - P.tRetro,
    packT: t - P.tPack,
    drogueT: t - DROGUE.t,
    mainT: t - P.tMain,
    splashT: t - P.tSplash,
    tDrogue: DROGUE.t,
  };
}
