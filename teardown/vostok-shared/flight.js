// Vostok 1, 12 Apr 1961: one clock, T = seconds from lift-off (09:06:59.7 Moscow time = 06:06:59.7 UTC = 13:06:59.7
// Hà Nội). Everything the page shows reads from here. FACTS.md 4 (this folder) on top of r7-shared/FACTS.md.
//  - the pad: the R-7 start (T-16 command, preliminary stage, intermediate stage, lift-off; teardown/r7-shared).
//  - the ascent: a port of the R-7 model (r7-shared/flight.js: point mass in the orbital plane, inertial, round Earth,
//    the in-plane rotation, US76 air, Cd(Mach)) with the 8K72K masses and the R-7A engines (8D74 / 8D75, FACTS 0a);
//    strap-ons off at T+119; fairing at T+155; the core's main chambers cut at T+298.6 (0.46 s late: the RUP
//    radio-control antennas' power unit failed at T+156, the backup cut it, +22 m/s), its verniers run on 3 s;
//    Block E lights at T+299.2 inside the truss (hot staging), the core drops at T+300; Block E cuts at T+676 (2.4 s late),
//    the spacecraft separates at T+686. The pitch programme is fitted (Nelder-Mead, scratch fit script) to the FACTS marks:
//    ~50 km at strap-on separation, ~158 km at core cutoff, insertion at 181 km, flight path 0, 7,843 m/s inertial
//    (181 x 327 km). A MODEL (labelled MÔ HÌNH).
//  - the return (FACTS 4d-e): TDU-1 from 10:25:04 for 40.1 s (132 m/s instead of 136), the separation that never came,
//    the joined craft tumbling ~30 deg/s for ~10 min, the backup separation at ~10:35:50, a ballistic entry of the sphere
//    integrated through the same air (beta ~640 kg/m2), the hatch and the seat at 7 km, the canopies; altitudes between
//    the published marks are a MODEL.
export const G0 = 9.80665;
export const RE = 6371e3;
const MU = 3.986004e14;
const D2R = Math.PI / 180;
export const T0_UTC = 6 * 3600 + 6 * 60 + 59.7; // lift-off, seconds into 12 Apr 1961 UTC
/** clock time at T in a zone (hours from UTC): 'hh:mm:ss' */
export const clockAt = (t, zone = 3) => {
  const s = (((T0_UTC + t + zone * 3600) % 86400) + 86400) % 86400;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s - h * 3600) / 60);
  const x = Math.floor(s - h * 3600 - m * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`;
};
const msk = (h, m, s) => h * 3600 + m * 60 + s - 3 * 3600 - T0_UTC; // a Moscow clock time -> T

export const P = {
  lat: 45.92, inc: 64.95,
  Aex: (Math.PI / 4) * 0.72 ** 2, Avern: (Math.PI / 4) * 0.31 ** 2,
  FbVac: 101.5 * 1000 * G0, IspB: 308 * G0, // 8D74 per strap-on [S KOV]
  FaVac: 95.9 * 1000 * G0, IspA: 309 * G0, // 8D75 [S KOV]
  FvVac: 16 * 1000 * G0, // the core's 4 verniers alone after the main cut [E FACTS 1c]
  FeVac: 54.5e3, IspE: 323.5 * G0, // RD-0109 [S]
  mBoost: 43.25e3, propB: 39.5e3,
  mCore: 100.8e3, propA: 93.4e3,
  mE: 7.82e3, propE: 6.39e3,
  mSc: 4725, mFair: 650,
  ofB: 2.47, ofA: 2.39, ofE: 2.4,
  tCmd: -16, tPre: -15, tInter: -5.5, tMain: 6,
  tVert: 10,
  tSep: 119, tFair: 155, tRup: 156, tCut: 298.6, tVernEnd: 301.6, tEIgn: 299.2, tCoreSep: 300.0, tECut: 676.0, tScSep: 686.0,
  // the return (Moscow clock -> T)
  tRetro: msk(10, 25, 4), retroDur: 40.1, retroDv: 132, tSplit: msk(10, 35, 50),
  tLandSA: msk(10, 48, 0), tLandYG: msk(10, 53, 0),
  hEject: 7000, hMainSA: 2500, hMainYG: 4000,
  tEnd: 720,
  rpm: 8300,
};
P.tHome = P.tRetro - 14;
P.tHomeEnd = P.tLandYG + 20;
{
  const az = Math.asin(Math.cos(P.inc * D2R) / Math.cos(P.lat * D2R));
  P.az = az / D2R; // launch azimuth ~37.5 deg
  P.vRot = 465.1 * Math.cos(P.lat * D2R) * Math.sin(az);
}
P.mdotB = P.FbVac / P.IspB;
P.mdotA = P.FaVac / P.IspA;
P.mdotV = P.FvVac / P.IspA;
P.AeB = 4 * P.Aex + 2 * P.Avern;
P.AeA = 4 * P.Aex + 4 * P.Avern;
// the stack above the core at lift-off: Block E + spacecraft + fairing
P.mUp = P.mE + P.mSc + P.mFair;

// fitted pitch programme [thSep deg, k, c1, phiE deg, cE, kE]: kE scales the RD-0109's flow so its burn ends at T+676 with
// ~1 % left (6.39 t over 376.8 s; the rated 17.2 kg/s would empty it 4 s early [UNCERTAIN, FACTS 1b])
export const STEER = [64.547, 0.8868, 0.0032361, 40.123, 0.0021507, 0.97843]; // -> 181.0 x 326.6 km, 89.44 min, 50.3 km at T+119

const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
/** strap-on flow fraction (main stage = 1): intermediate stage on the pad, main stage from T+6, the preliminary
 *  step down 3 s before separation [E: the R-7 two-step shutdown] */
export function boosterLevel(t) {
  if (t < P.tInter) return 0;
  if (t < 0) return 0.73 * smooth((t - P.tInter) / 1.6);
  if (t < 1) return 0.8 + 0.05 * t;
  if (t < P.tMain) return 0.85;
  if (t < P.tMain + 1) return 0.85 + 0.15 * (t - P.tMain);
  if (t < P.tSep - 3) return 1;
  if (t < P.tSep - 2) return 1 - 0.27 * (t - P.tSep + 3);
  if (t < P.tSep) return 0.73;
  return 0.73 * (1 - smooth((t - P.tSep) / 0.7));
}
/** the core: main chambers (0..1) */
export function coreLevel(t) {
  if (t < -0.7) return 0;
  if (t < 0) return smooth((t + 0.7) / 0.7);
  return 1 - smooth((t - P.tCut + 0.2) / 0.4);
}
/** the core's 4 verniers on after the main cut (0..1 of their own thrust) */
export const vernTail = (t) => (t < P.tCut - 0.2 ? 0 : t < P.tVernEnd ? smooth((t - P.tCut + 0.2) / 0.3) * (1 - smooth((t - P.tVernEnd + 0.4) / 0.4)) : 0);
/** Block E (0..1) */
export const eLevel = (t) => (t < P.tEIgn ? 0 : smooth((t - P.tEIgn) / 0.8) * (1 - smooth((t - P.tECut + 0.15) / 0.3)));
export function preLevel(t) {
  if (t < P.tPre) return 0;
  const on = smooth((t - P.tPre) / 1.5);
  return on * (1 - smooth((t - P.tInter) / 1.5) * 0.65) * (1 - smooth(t / 0.8));
}
export function atm(h) {
  let T;
  let p;
  if (h < 11000) { T = 288.15 - 0.0065 * h; p = 101325 * (T / 288.15) ** 5.2559; }
  else if (h < 20000) { T = 216.65; p = 22632 * Math.exp(-(h - 11000) / 6341.6); }
  else if (h < 32000) { T = 216.65 + 0.001 * (h - 20000); p = 5474.9 * (T / 216.65) ** -34.163; }
  else if (h < 47000) { T = 228.65 + 0.0028 * (h - 32000); p = 868.02 * (T / 228.65) ** -12.201; }
  else if (h < 51000) { T = 270.65; p = 110.91 * Math.exp(-(h - 47000) / 7922); }
  else if (h < 71000) { T = 270.65 - 0.0028 * (h - 51000); p = 66.939 * (T / 270.65) ** 12.201; }
  else if (h < 86000) { T = 214.65 - 0.002 * (h - 71000); p = 3.9564 * Math.exp(-(h - 71000) / 5800); }
  else { T = 186.9 + Math.min(800, (h - 86000) * 0.012); p = 0.3734 * Math.exp(-(h - 86000) / 6500) * Math.exp(-Math.max(0, h - 150000) / 30000); }
  return {p, rho: p / (287.05 * T), a: Math.sqrt(1.4 * 287.05 * T)};
}
const CD = [[0, 0.3], [0.8, 0.32], [1.05, 0.55], [1.3, 0.5], [2, 0.38], [3, 0.3], [5, 0.25], [10, 0.22]];
const cd = (M) => {
  for (let i = 0; i < CD.length - 1; i++) if (M <= CD[i + 1][0]) return CD[i][1] + ((CD[i + 1][1] - CD[i][1]) * (M - CD[i][0])) / (CD[i + 1][0] - CD[i][0]);
  return CD[CD.length - 1][1];
};
const S1 = (Math.PI / 4) * (2.95 ** 2 + 4 * 2.68 ** 2);
const S2 = (Math.PI / 4) * 2.95 ** 2;
const thrust = (k, Fvac, Ae, p) => (k <= 0 ? 0 : Math.max(k * Fvac * 0.35, k * Fvac - p * Ae * Math.min(1, k / 0.6)));

/** pitch from the vertical (rad) at T for a steering vector S */
function pitchOf(t, S) {
  const [thSep, k, c1, phiE, cE] = S;
  if (t < P.tVert) return 0;
  if (t < P.tSep) return thSep * D2R * ((t - P.tVert) / (P.tSep - P.tVert)) ** k;
  const phi0 = (90 - thSep) * D2R;
  if (t < P.tEIgn) return Math.PI / 2 - Math.atan(Math.tan(phi0) - c1 * (Math.min(t, P.tCut) - P.tSep));
  return Math.PI / 2 - Math.atan(Math.tan(phiE * D2R) - cE * (t - P.tEIgn));
}

/** the ascent, integrated; rows of [t, x, h, vrel, vi, gam, pitch, m, F, acc, q, mach, usedA, usedB, usedE, vr, vt, r] */
export function simulate(S = STEER, DT = 0.02, tEnd = P.tEnd) {
  let r = RE;
  let th = 0;
  let vr = 0;
  let vt = P.vRot;
  let mb = P.mBoost;
  let ma = P.mCore + P.mUp;
  let t = 0;
  const rows = [];
  const REC = 0.1;
  let next = 0;
  let usedA = 0;
  let usedB = 0;
  let usedE = 0;
  let fairOff = false;
  let coreOff = false;
  const mdotE = (P.FeVac / P.IspE) * S[5];
  while (t <= tEnd + 1e-9) {
    const h = r - RE;
    const {p, rho, a} = atm(Math.max(h, 0));
    const st1 = t < P.tSep + 1.2;
    const ur = vr;
    const ut = vt - (P.vRot * r) / RE;
    const vrel = Math.hypot(ur, ut);
    if (!fairOff && t >= P.tFair) { ma -= P.mFair; fairOff = true; }
    if (!coreOff && t >= P.tCoreSep) { ma -= P.mCore - usedA; coreOff = true; }
    const la = coreOff ? 0 : coreLevel(t);
    const lv = coreOff ? 0 : vernTail(t);
    const le = eLevel(t);
    const Fa = thrust(la, P.FaVac, P.AeA, p) + lv * P.FvVac;
    const mda = la * P.mdotA + lv * P.mdotV;
    const Fe = le * P.FeVac * S[5];
    const mde = le * mdotE;
    const lb = st1 ? boosterLevel(t) : 0;
    const Fb = st1 ? 4 * thrust(lb, P.FbVac, P.AeB, p) : 0;
    const mdb = st1 ? 4 * lb * P.mdotB : 0;
    const attached = t < P.tSep;
    const m = ma + (attached ? 4 * mb : 0);
    const F = Fa + Fe + (attached ? Fb : 0);
    const Sx = attached ? S1 : S2;
    const q = 0.5 * rho * vrel * vrel;
    const D = vrel > 0 ? q * Sx * cd(vrel / a) : 0;
    const thp = pitchOf(t, S);
    const Fr = F * Math.cos(thp);
    const Ft = F * Math.sin(thp);
    const Dr = vrel > 0 ? (-D * ur) / vrel : 0;
    const Dt = vrel > 0 ? (-D * ut) / vrel : 0;
    const ar = (Fr + Dr) / m - MU / (r * r) + (vt * vt) / r;
    const at = (Ft + Dt) / m - (vr * vt) / r;
    if (t + 1e-9 >= next) {
      const gam = vrel > 1 ? Math.atan2(ur, ut) / D2R : 90;
      rows.push([t, RE * th - P.vRot * t, h, vrel, Math.hypot(vr, vt), gam, thp / D2R, m, F, Math.hypot(Fr + Dr, Ft + Dt) / m / G0, q, vrel / a, usedA, usedB, usedE, vr, vt, r]);
      next += REC;
    }
    vr += ar * DT;
    vt += at * DT;
    r += vr * DT;
    th += (vt / r) * DT;
    if (!coreOff) {
      ma -= mda * DT;
      usedA += mda * DT;
    }
    ma -= mde * DT;
    usedE += mde * DT;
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
export const T_END = P.tEnd;

/** the orbit from a row (perigee, apogee km, period min) */
export function orbitOf(R) {
  const [vr, vt, r] = [R[15], R[16], R[17]];
  const v2 = vr * vr + vt * vt;
  const en = v2 / 2 - MU / r;
  const a = -MU / (2 * en);
  const hm = r * vt;
  const e = Math.sqrt(Math.max(0, 1 + (2 * en * hm * hm) / (MU * MU)));
  return {per: (a * (1 - e) - RE) / 1000, apo: (a * (1 + e) - RE) / 1000, T: (2 * Math.PI * Math.sqrt(a ** 3 / MU)) / 60};
}
const rowAt = (t) => SIM.rows[Math.min(SIM.rows.length - 1, Math.max(0, Math.round(t / SIM.REC)))];
export const ORBIT = orbitOf(rowAt(P.tECut + 2));
const PRE_B = (() => {
  let s = 0;
  for (let t = P.tInter; t < 0; t += 0.01) s += boosterLevel(t) * P.mdotB * 0.01;
  return s;
})();
function preUsedB(t) {
  if (t <= P.tInter) return 0;
  let s = 0;
  for (let x = P.tInter; x < Math.min(0, t); x += 0.05) s += boosterLevel(x) * P.mdotB * 0.05;
  return s;
}

export const MARKS = (() => {
  const R = SIM.rows;
  let maxq = R[0];
  for (const r of R) if (r[10] > maxq[10]) maxq = r;
  const sonic = R.find((r) => r[11] >= 1);
  const pick = (t) => {
    const r = rowAt(t);
    return {t, h: r[2], x: r[1], v: r[3], vi: r[4], gam: r[5]};
  };
  return {
    maxq: {t: maxq[0], h: maxq[2], q: maxq[10]},
    sonic: {t: sonic[0], h: sonic[2]},
    sep: pick(P.tSep),
    fair: pick(P.tFair),
    cut: pick(P.tCut),
    ecut: pick(P.tECut),
  };
})();

// ------------------------------------------------------------ the return: retrofire to the ground
export const HOME = (() => {
  // the craft on the 181 x 327 km orbit 4,008 s (0.75 rev) after perigee: 255 km, descending at -0.6 deg [D: FACTS 4c]
  // ([E] the orbit point; the burn's attitude is retrograde in the plane)
  const h0 = 255e3;
  const r0 = RE + h0;
  const a = RE + (181e3 + 327e3) / 2;
  let v = Math.sqrt(MU * (2 / r0 - 1 / a));
  let gam = -0.63 * D2R;
  let vr = v * Math.sin(gam);
  let vt = v * Math.cos(gam);
  let r = r0;
  let x = 0;
  const DT = 0.05;
  const rows = [];
  let t = P.tRetro;
  const F = (P.retroDv * 4700) / P.retroDur; // the impulse that gives 132 m/s on ~4.7 t
  let m = 4700;
  let next = t;
  let gmax = 0;
  let tg = 0;
  let tEject = null;
  let hSplit = 0;
  while (t < P.tHomeEnd + 1) {
    const h = r - RE;
    const burn = t >= P.tRetro && t < P.tRetro + P.retroDur;
    if (t >= P.tSplit && m > 2500) {
      m = 2460;
      hSplit = h;
    }
    const joined = t < P.tSplit;
    // drag: joined (sphere + cones), the sphere alone, then the canopies (the SA's: drogue then the 574 m2 main) [E areas]
    let CdA = joined ? 1.1 * 4.6 : 0.92 * Math.PI * 1.15 ** 2;
    if (tEject !== null) CdA = h > P.hMainSA ? 0.8 * 18 : 0.8 * 574 * Math.min(1, (P.hMainSA - h) / 300 + 0.15);
    const {rho} = atm(Math.max(0, h));
    const vv = Math.hypot(vr, vt);
    const Dg = 0.5 * rho * vv * vv * CdA;
    const T = burn ? F : 0;
    const ar = (-T * vr) / vv / m + (-Dg * vr) / vv / m - MU / (r * r) + (vt * vt) / r;
    const at = (-T * vt) / vv / m + (-Dg * vt) / vv / m - (vr * vt) / r;
    const g = Math.hypot((-Dg * vr) / vv / m, (-Dg * vt) / vv / m) / G0;
    if (g > gmax) {
      gmax = g;
      tg = t;
    }
    if (tEject === null && h < P.hEject && t > P.tSplit) tEject = t;
    if (t >= next) {
      rows.push([t, h, vv, x, g, Math.atan2(vr, vt) / D2R]);
      next += 0.5;
    }
    if (h <= 0) break;
    vr += ar * DT;
    vt += at * DT;
    r += vr * DT;
    x += (vt * RE) / r * DT;
    if (burn) m -= (275 / P.retroDur) * DT;
    t += DT;
  }
  return {rows, gmax, tg, tEject: tEject ?? P.tLandSA - 300, hSplit};
})();
const homeAt = (t) => {
  const R = HOME.rows;
  const u = Math.min(R.length - 1.001, Math.max(0, (t - R[0][0]) / 0.5));
  const i = Math.floor(u);
  const f = u - i;
  return R[i].map((v, j) => v + (R[i + 1][j] - v) * f);
};
/** the descents after the ejection, between the published marks: the SA on its drogue, then the main from 2.5 km to the
 *  ground at 10:48; Gagarin under the stabilising chute with the seat, then his main (and reserve) from ~4 km to 10:53 */
export function descentAt(t) {
  const te = HOME.tEject;
  const h7 = P.hEject;
  // the sphere: the integration on its own canopies, pinned to land at 10:48
  const sa = homeAt(t);
  const tLandSim = HOME.rows[HOME.rows.length - 1][0];
  const k = (P.tLandSA - te) / Math.max(1, tLandSim - te);
  const saH = t < te ? sa[1] : homeAt(te + (t - te) / k)[1];
  // Gagarin: separates from the seat ~2 s out [S]; ~55 m/s under the stabilising chute to 4 km [E], then 4 km over the
  // rest of the time to 10:53
  const tMain = te + 2 + (h7 - P.hMainYG) / 55;
  const yg = t < te ? sa[1] : t < tMain ? h7 - 55 * Math.max(0, t - te - 2) * Math.min(1, (t - te) / 2) : Math.max(0, P.hMainYG * (1 - (t - tMain) / (P.tLandYG - tMain)));
  return {saH: Math.max(0, saH), ygH: Math.max(0, yg), tMainYG: tMain, tMainSA: HOME.rows.find((r) => r[0] > te && r[1] < P.hMainSA)?.[0] ?? te + 60};
}

export const steerAt = (t) => {
  const n = (a, b) => Math.sin(t * a + b);
  const base = t > 0 ? 1.5 : 0;
  return {
    core: [0, 1, 2, 3].map((i) => base * n(1.7 + i * 0.3, i)),
    so: [0, 1, 2, 3].map((b) => [0, 1].map((s) => base * n(1.3 + b * 0.4 + s, b + s * 2))),
    rudder: [0, 1, 2, 3].map((b) => (t > 0 && t < P.tSep ? 1.2 * n(0.9 + b * 0.2, b * 3) : 0)),
    e: [0, 1, 2, 3].map((i) => (t > P.tEIgn ? 4 * n(0.8 + i * 0.25, i * 1.3) : 0)),
  };
};

/** the state at T (seconds from lift-off): the pad and ascent, the orbit coast, or the return */
export function stateAt(t) {
  if (t >= P.tHome) return homeState(t);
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
  const la = t >= P.tCoreSep ? 0 : coreLevel(t);
  const lv = t >= P.tCoreSep ? 0 : vernTail(t);
  const le = eLevel(t);
  const lb = boosterLevel(t);
  const pre = preLevel(t);
  const attached = t < P.tSep;
  const Fa = thrust(la, P.FaVac, P.AeA, p) + lv * P.FvVac;
  const Fb = attached ? 4 * thrust(lb, P.FbVac, P.AeB, p) : 0;
  const Fe = le * P.FeVac * STEER[5];
  const F = t <= 0 && la < 0.01 ? Fb : Fa + Fb + Fe;
  const propB0 = P.propB + PRE_B;
  const bLeft = Math.max(0, t <= 0 ? propB0 - preUsedB(t) : P.propB - L(13));
  const usedA = t <= 0 ? 0 : L(12);
  const kerA0 = P.propA / (1 + P.ofA);
  const loxA0 = P.propA - kerA0;
  const kA = Math.min(1, usedA / (P.propA - 400));
  const usedE = t <= 0 ? 0 : L(14);
  const kE = Math.min(1, usedE / P.propE);
  const m = t <= 0 ? P.mCore + P.mUp + 4 * (P.mBoost + PRE_B - preUsedB(t)) : L(7);
  return {
    t,
    home: false,
    x: t <= 0 ? 0 : L(1),
    h,
    v: t <= 0 ? 0 : L(3),
    vi: L(4),
    gamma: t <= 0 ? 90 : L(5),
    theta: 90 - (t <= 0 ? 0 : L(6)),
    m: t > P.tScSep ? P.mSc : m,
    thrust: F,
    acc: t <= 0 ? 1 : t > P.tECut + 1 ? 0 : L(9),
    q: t <= 0 ? 0 : L(10),
    mach: t <= 0 ? 0 : L(11),
    kCore: la,
    kVern: lv,
    kSo: [lb, lb, lb, lb],
    kE: le,
    kTdu: 0,
    pre,
    igniter: t >= P.tCmd && t < P.tPre + 1.2 ? 1 - smooth((t - P.tPre - 0.4) / 0.8) : 0,
    lifted: t > 0,
    attached,
    sepT: t - P.tSep,
    fairT: t - P.tFair,
    coreT: t - P.tCoreSep,
    scT: t - P.tScSep,
    splitT: -1e9,
    ejectT: -1e9,
    fillCoreLox: 1 - kA,
    fillCoreKer: Math.max(0, 1 - kA * 1.005),
    fillSoLox: bLeft / propB0,
    fillSoKer: bLeft / propB0,
    fillELox: 1 - kE * 0.99,
    fillEKer: 1 - kE * 0.99,
    coreKerKg: kerA0 * (1 - kA),
    eKg: P.propE - usedE,
    soKg: bLeft,
    steer: steerAt(t),
    spin: 0,
    tl: t,
  };
}

function homeState(t) {
  const r = homeAt(t);
  const d = descentAt(t);
  const burn = t >= P.tRetro && t < P.tRetro + P.retroDur;
  const kTdu = burn ? smooth((t - P.tRetro) / 0.4) * (1 - smooth((t - P.tRetro - P.retroDur + 0.3) / 0.3)) : 0;
  // the tumble: from the end of the burn, the joined craft spun by the gas venting through the nozzles, ~30 deg/s
  // [S], about an axis across it; after the split the sphere settles (its CG offset trims it)
  const t0 = P.tRetro + P.retroDur + 4;
  const spinUp = smooth((t - t0) / 6);
  // after the split the sphere turns on until its thick heat shield leads (it trims itself: the CG is offset toward the
  // shield [S]); 90 deg about the axis puts the shield's pole along the flight
  const aSplit = 30 * (P.tSplit - t0 - 3);
  const dA = ((((90 - aSplit) % 360) + 360) % 360) || 360;
  const spin = t < t0 ? 0 : t < P.tSplit ? 30 * spinUp * (t - t0 - 3) : aSplit + dA * (1 - Math.exp(-((t - P.tSplit) * 30) / dA));
  const ej = t - HOME.tEject;
  return {
    t,
    home: true,
    x: r[3],
    h: d.saH,
    hYG: d.ygH,
    v: r[2],
    vi: r[2],
    gamma: r[5],
    theta: 90,
    m: t < P.tSplit ? 4700 - (burn ? ((t - P.tRetro) / P.retroDur) * 275 : t > P.tRetro ? 275 : 0) : t < HOME.tEject ? 2460 : 2460 - 90,
    thrust: kTdu * 15.47e3,
    acc: t < P.tSplit + 5 ? (burn ? 15.47e3 / 4600 / G0 : 0) : r[4],
    q: 0,
    mach: 0,
    kCore: 0,
    kVern: 0,
    kSo: [0, 0, 0, 0],
    kE: 0,
    kTdu,
    pre: 0,
    igniter: 0,
    lifted: true,
    attached: false,
    sepT: 1e9,
    fairT: 1e9,
    coreT: 1e9,
    scT: 1e9,
    splitT: t - P.tSplit,
    ejectT: ej,
    tMainYG: d.tMainYG,
    tMainSA: d.tMainSA,
    tLandYG: P.tLandYG,
    fillCoreLox: 0, fillCoreKer: 0, fillSoLox: 0, fillSoKer: 0, fillELox: 0, fillEKer: 0,
    coreKerKg: 0,
    eKg: 0,
    soKg: 0,
    steer: steerAt(0),
    spin,
    tl: t,
  };
}
