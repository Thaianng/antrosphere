// R-7 8K71PS (M1-1PS), 4 Oct 1957: one clock, T = seconds from the lift-off contact (22:28:34 Moscow time). Everything
// the page shows reads from here.
//  - the pad: the start command at T-16 fires the pyrotechnic igniters in all 32 chambers; T-15 the preliminary stage
//    (tank pressure and gravity, small smoky torches); T-5.5 intermediate stage 1, the strap-on turbopumps spin up to
//    73 %; T 0 the core straight to main stage, the strap-ons to 85 %: the rocket rises out of the Tulpan supports;
//    T+6 strap-ons to main stage (M1-1PS: Block G late, the verniers of V and D swung 17-18 deg, the rudders 10 deg);
//    T+16 the tank-emptying system (SOB) fails, the core burns 4 % more kerosene; T+101.8 strap-ons to 73 %;
//    T+116.38 separation (the Korolev cross); T+295.4 core cutoff, 1 s early: out of kerosene; T+314.5 cap off, PS-1 out.
//  - the flight: a port of teardown/r7-shared/r7_trajectory_sim.py (FACTS.md 4): a point mass in the orbital plane,
//    inertial, round Earth, the 196 m/s in-plane rotation, US76 air, Cd(Mach), the calibrated pitch program. Integrated
//    once at load; stateAt(t) interpolates. A MODEL (labelled MÔ HÌNH): its inputs are the sourced thrusts, masses and
//    event times; it lands on the telemetry (228.6 km, 7,780 m/s at cutoff) and the 228 x 947 km orbit.
export const G0 = 9.80665;
const RE = 6371e3;
const MU = 3.986004e14;
const D2R = Math.PI / 180;

export const P = {
  lat: 45.92, inc: 65.1,
  vRot: 0, // set below
  Aex: Math.PI / 4 * 0.72 ** 2, Avern: Math.PI / 4 * 0.31 ** 2,
  FbVac: 99.4 * 1000 * G0, // per strap-on, N [S RSW]
  IspB: 3067 - 5 * G0, // 8D74PS
  IspA: 3087 - 6 * G0, // 8D75PS
  mdotA: 298.8, // core, nominal [D]
  sob: 1.04, // +4 % after the SOB failure at T+16 [S]
  mBoost: 42.0e3, // each at lift-off
  mCore: 99.1e3, // with PS-1 and the nose
  propB: 38.3e3, propA: 91.8e3, // at lift-off
  ofB: 2.47, ofA: 2.39,
  loxLeft: 375, // kg of LOX in the core at cutoff [S]
  tSep: 116.38, tCut: 295.4, tPs: 314.5, tThr: 101.8,
  tCmd: -16, tPre: -15, tInter: -5.5, tMain: 6, // start sequence
  tVert: 10, thSep: 65.38, k: 1.445, c: 0.003921, // pitch program (calibrated, FACTS 4a)
  rpm: 8300,
  tEnd: 345,
};
{
  const az = Math.asin(Math.cos(P.inc * D2R) / Math.cos(P.lat * D2R));
  P.az = az / D2R; // launch azimuth ~37 deg
  P.vRot = 465.1 * Math.cos(P.lat * D2R) * Math.sin(az);
}
P.mdotB = P.FbVac / P.IspB;
P.FaVac = P.mdotA * P.IspA;
P.AeB = 4 * P.Aex + 2 * P.Avern;
P.AeA = 4 * P.Aex + 4 * P.Avern;

const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
/** strap-on flow fraction (main stage = 1); `lagG` = Block G's late climb to main stage on M1-1PS */
export function boosterLevel(t, lagG = false) {
  if (t < P.tInter) return 0;
  if (t < 0) return 0.73 * smooth((t - P.tInter) / 1.6);
  if (t < 1) return 0.8 + 0.05 * t;
  const t6 = lagG ? P.tMain + 2.2 : P.tMain;
  if (t < t6) return 0.85;
  if (t < t6 + 1) return 0.85 + 0.15 * (t - t6);
  if (t < P.tThr) return 1;
  if (t < P.tThr + 1) return 1 - 0.27 * (t - P.tThr);
  if (t < P.tSep + 0.33) return 0.73;
  return 0.73 * (1 - smooth((t - P.tSep - 0.33) / 0.7)); // shutdown command at 116.71, tail-off
}
export function coreLevel(t) {
  if (t < -0.7) return 0;
  if (t < 0) return smooth((t + 0.7) / 0.7);
  if (t < 16) return 1;
  if (t < 17) return 1 + (P.sob - 1) * (t - 16);
  // the shutdown ramp is centred on the cutoff (the same impulse as a clean cut, as the sim has it)
  return P.sob * (1 - smooth((t - P.tCut + 0.2) / 0.4));
}
/** the preliminary stage's flame 0..1 (the 32 small torches before the pumps take over) */
export function preLevel(t) {
  if (t < P.tPre) return 0;
  const on = smooth((t - P.tPre) / 1.5);
  return on * (1 - smooth((t - P.tInter) / 1.5) * 0.65) * (1 - smooth(t / 0.8));
}
function atm(h) {
  let T;
  let p;
  if (h < 11000) { T = 288.15 - 0.0065 * h; p = 101325 * (T / 288.15) ** 5.2559; }
  else if (h < 20000) { T = 216.65; p = 22632 * Math.exp(-(h - 11000) / 6341.6); }
  else if (h < 32000) { T = 216.65 + 0.001 * (h - 20000); p = 5474.9 * (T / 216.65) ** -34.163; }
  else if (h < 47000) { T = 228.65 + 0.0028 * (h - 32000); p = 868.02 * (T / 228.65) ** -12.201; }
  else if (h < 51000) { T = 270.65; p = 110.91 * Math.exp(-(h - 47000) / 7922); }
  else if (h < 71000) { T = 270.65 - 0.0028 * (h - 51000); p = 66.939 * (T / 270.65) ** 12.201; }
  else if (h < 86000) { T = 214.65 - 0.002 * (h - 71000); p = 3.9564 * Math.exp(-(h - 71000) / 5800); }
  else { T = 186.9; p = 0.3734 * Math.exp(-(h - 86000) / 6500); }
  return {p, rho: p / (287.05 * T), a: Math.sqrt(1.4 * 287.05 * T)};
}
export const air = atm;
const CD = [[0, 0.3], [0.8, 0.32], [1.05, 0.55], [1.3, 0.5], [2, 0.38], [3, 0.3], [5, 0.25], [10, 0.22]];
const cd = (M) => {
  for (let i = 0; i < CD.length - 1; i++) if (M <= CD[i + 1][0]) return CD[i][1] + ((CD[i + 1][1] - CD[i][1]) * (M - CD[i][0])) / (CD[i + 1][0] - CD[i][0]);
  return CD[CD.length - 1][1];
};
const S1 = (Math.PI / 4) * (2.95 ** 2 + 4 * 2.68 ** 2);
const S2 = (Math.PI / 4) * 2.95 ** 2;
/** pitch from the vertical (rad) */
function pitchOf(t) {
  if (t < P.tVert) return 0;
  if (t < P.tSep) return P.thSep * D2R * ((t - P.tVert) / (P.tSep - P.tVert)) ** P.k;
  const phi0 = (90 - P.thSep) * D2R;
  const tt = Math.min(t, P.tCut);
  return Math.PI / 2 - Math.atan(Math.tan(phi0) - P.c * (tt - P.tSep));
}
/** a block's thrust at ambient pressure p for flow fraction k (an overexpanded nozzle at low flow separates: no
 *  negative thrust on the pad) */
const thrust = (k, Fvac, Ae, p) => (k <= 0 ? 0 : Math.max(k * Fvac * 0.35, k * Fvac - p * Ae * Math.min(1, k / 0.6)));

function simulate(DT = 0.02) {
  let r = RE;
  let th = 0;
  let vr = 0;
  let vt = P.vRot;
  let mb = P.mBoost;
  let ma = P.mCore;
  let t = 0;
  const rows = [];
  const REC = 0.1;
  let next = 0;
  let usedA = 0;
  let usedB = 0;
  while (t <= P.tEnd + 1e-9) {
    const h = r - RE;
    const {p, rho, a} = atm(Math.max(h, 0));
    const st1 = t < P.tSep + 1.2;
    const ur = vr;
    const ut = vt - (P.vRot * r) / RE;
    const vrel = Math.hypot(ur, ut);
    const la = coreLevel(t);
    const Fa = thrust(la, P.FaVac, P.AeA, p);
    const mda = la * P.mdotA;
    const lb = st1 ? boosterLevel(t) : 0;
    const Fb = st1 ? 4 * thrust(lb, P.FbVac, P.AeB, p) : 0;
    const mdb = st1 ? 4 * lb * P.mdotB : 0;
    const attached = t < P.tSep;
    const m = ma + (attached ? 4 * mb : 0);
    const F = Fa + (attached ? Fb : 0);
    const S = attached ? S1 : S2;
    const q = 0.5 * rho * vrel * vrel;
    const D = vrel > 0 ? q * S * cd(vrel / a) : 0;
    const thp = pitchOf(t);
    const Fr = F * Math.cos(thp);
    const Ft = F * Math.sin(thp);
    const Dr = vrel > 0 ? (-D * ur) / vrel : 0;
    const Dt = vrel > 0 ? (-D * ut) / vrel : 0;
    const ar = (Fr + Dr) / m - MU / (r * r) + (vt * vt) / r;
    const at = (Ft + Dt) / m - (vr * vt) / r;
    if (t + 1e-9 >= next) {
      const gam = vrel > 1 ? Math.atan2(ur, ut) / D2R : 90;
      rows.push([t, RE * th - P.vRot * t, h, vrel, Math.hypot(vr, vt), gam, thp / D2R, m, F, Math.hypot(Fr + Dr, Ft + Dt) / m / G0, q, vrel / a, usedA, usedB, ma, vr, vt, r]);
      next += REC;
    }
    vr += ar * DT;
    vt += at * DT;
    r += vr * DT;
    th += (vt / r) * DT;
    ma -= mda * DT;
    usedA += mda * DT;
    if (st1) {
      mb -= (mdb / 4) * DT;
      usedB += (mdb / 4) * DT;
    }
    t += DT;
  }
  return {rows, REC};
}
export const SIM = simulate();
export const T_SEP = P.tSep;
export const T_CUT = P.tCut;
export const T_PS = P.tPs;
export const T_END = P.tEnd;

/** the orbit from the state at time t (perigee, apogee km, period min) */
export function orbitAt(t) {
  const R = SIM.rows[Math.min(SIM.rows.length - 1, Math.round(t / SIM.REC))];
  const [vr, vt, r] = [R[15], R[16], R[17]];
  const v2 = vr * vr + vt * vt;
  const en = v2 / 2 - MU / r;
  const a = -MU / (2 * en);
  const hm = r * vt;
  const e = Math.sqrt(Math.max(0, 1 + (2 * en * hm * hm) / (MU * MU)));
  return {per: (a * (1 - e) - RE) / 1000, apo: (a * (1 + e) - RE) / 1000, T: (2 * Math.PI * Math.sqrt(a ** 3 / MU)) / 60};
}
export const ORBIT = orbitAt(T_PS);
// pre-launch consumption: the strap-ons at intermediate stage from T-5.5 (adds back to the lift-off loads)
const PRE_B = (() => {
  let s = 0;
  for (let t = P.tInter; t < 0; t += 0.01) s += boosterLevel(t) * P.mdotB * 0.01;
  return s;
})();

export const MARKS = (() => {
  const R = SIM.rows;
  const at = (t) => R[Math.min(R.length - 1, Math.round(t / SIM.REC))];
  let maxq = R[0];
  for (const r of R) if (r[10] > maxq[10]) maxq = r;
  const sonic = R.find((r) => r[11] >= 1);
  const sep = at(P.tSep);
  const cut = at(P.tCut);
  return {
    maxq: {t: maxq[0], h: maxq[2], q: maxq[10]},
    sonic: {t: sonic[0], h: sonic[2]},
    sep: {t: P.tSep, h: sep[2], x: sep[1], v: sep[3]},
    cut: {t: P.tCut, h: cut[2], x: cut[1], v: cut[3], vi: cut[4]},
  };
})();

/** steering: the vernier and rudder angles (deg) at T; the M1-1PS upset from T+6.5 to ~T+20 */
export function steerAt(t) {
  const upset = t > 6.5 && t < 21 ? Math.sin(((t - 6.5) / 14.5) * Math.PI) ** 1.4 : 0;
  const n = (a, b) => Math.sin(t * a + b);
  const base = t > 0 ? 1.5 : 0;
  return {
    core: [0, 1, 2, 3].map((i) => base * n(1.7 + i * 0.3, i) + (i % 2 ? 8 * upset * (i === 1 ? 1 : -1) : 0)),
    so: [0, 1, 2, 3].map((b) => [0, 1].map((s) => base * n(1.3 + b * 0.4 + s, b + s * 2) + (b % 2 ? 17.5 * upset * (s ? -1 : 1) : 0))),
    rudder: [0, 1, 2, 3].map((b) => (t > 0 && t < P.tSep ? 1.2 * n(0.9 + b * 0.2, b * 3) + (b % 2 ? 10 * upset : 0) : 0)),
    upset,
  };
}

/** the state at T (seconds from lift-off); before T 0 the rocket sits on the pad */
export function stateAt(t) {
  const R = SIM.rows;
  const tt = Math.max(0, Math.min(P.tEnd, t));
  const u = Math.min(R.length - 1.0001, tt / SIM.REC);
  const i = Math.floor(u);
  const f = u - i;
  const a = R[i];
  const b = R[i + 1];
  const L = (j) => a[j] + (b[j] - a[j]) * f;
  const h = t <= 0 ? 0 : L(2);
  const {p} = atm(h);
  const la = coreLevel(t);
  const lb = [0, 1, 2, 3].map((k) => boosterLevel(t, k === 2));
  const pre = preLevel(t);
  const attached = t < P.tSep;
  // the thrust the stack feels (strap-ons only while attached)
  const Fa = thrust(la, P.FaVac, P.AeA, p);
  const Fb = lb.map((k) => (attached ? thrust(k, P.FbVac, P.AeB, p) : 0));
  const F = t <= 0 && la < 0.01 ? Fb.reduce((x, y) => x + y, 0) : Fa + Fb.reduce((x, y) => x + y, 0);
  // propellant: strap-ons by their own flow (their pad burn added back before lift-off); the core in proportion to
  // its flow, so the kerosene runs out exactly at cutoff with 375 kg of LOX left (the SOB failure)
  const propB0 = P.propB + PRE_B;
  const bLeft = Math.max(0, t <= 0 ? propB0 - preUsedB(t) : P.propB - L(13));
  const usedA = t <= 0 ? 0 : L(12);
  const kerA0 = P.propA / (1 + P.ofA);
  const loxA0 = P.propA - kerA0;
  const kA = Math.min(1, usedA / (kerA0 + loxA0 - P.loxLeft));
  const coreKer = kerA0 * (1 - kA);
  const coreLox = loxA0 - (loxA0 - P.loxLeft) * kA;
  const soKer = bLeft / (1 + P.ofB);
  const soLox = bLeft - soKer;
  const m = t <= 0 ? P.mCore + 4 * (P.mBoost + PRE_B - preUsedB(t)) : L(7);
  const st = steerAt(t);
  return {
    t,
    x: t <= 0 ? 0 : L(1),
    h,
    v: t <= 0 ? 0 : L(3),
    vi: L(4),
    gamma: t <= 0 ? 90 : L(5),
    theta: 90 - (t <= 0 ? 0 : L(6)), // body angle above the local horizontal, deg
    m,
    thrust: F,
    acc: t <= 0 ? 1 : L(9),
    q: t <= 0 ? 0 : L(10),
    mach: t <= 0 ? 0 : L(11),
    kCore: la,
    kSo: lb,
    pre,
    igniter: t >= P.tCmd && t < P.tPre + 1.2 ? 1 - smooth((t - P.tPre - 0.4) / 0.8) : 0,
    lifted: t > 0,
    attached,
    sepT: t - P.tSep,
    cut: t >= P.tCut,
    psT: t - P.tPs,
    fillCoreLox: coreLox / loxA0,
    fillCoreKer: coreKer / kerA0,
    fillSoLox: soLox / (propB0 / (1 + 1 / P.ofB)),
    fillSoKer: soKer / (propB0 / (1 + P.ofB)),
    coreLoxKg: coreLox,
    coreKerKg: coreKer,
    soKg: bLeft,
    steer: st,
    tl: t,
  };
}
/** kg one strap-on burned on the pad by T (T <= 0) */
function preUsedB(t) {
  if (t <= P.tInter) return 0;
  let s = 0;
  for (let x = P.tInter; x < Math.min(0, t); x += 0.05) s += boosterLevel(x) * P.mdotB * 0.05;
  return s;
}
