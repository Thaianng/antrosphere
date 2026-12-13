// STS-71 (Atlantis, 27 Jun – 7 Jul 1995) as a function of one number: t, seconds from liftoff (T-0 = 19:32:19 UTC,
// 27 Jun 1995). Three phases share the clock:
//  - the ascent (T-9 s .. ET separation): a planar point-mass flight integrated once at load (gravity, the 1962
//    standard-ish atmosphere, three SSMEs with their throttle bucket and 3 g limit, two RSRMs on their thrust trace),
//    corrected so it passes through the published marks (FACTS.md §3), the same grammar as the Saturn V page;
//  - on orbit: circular at the marks' altitudes, the rendezvous ranges as published (FACTS §4), the docking itself at the
//    approach speeds of the flight;
//  - the return: deorbit burn, entry interface, the roll reversals, the TAEM and the landing on KSC runway 15 from a
//    table of published points (FACTS §5) joined by smooth steps (MODEL between them).
// No three.js here.

export const G0 = 9.80665;
const MU = 3.986004418e14;
export const RE = 6378137;
const LAT = 28.608 * (Math.PI / 180); // LC-39A
const AZ = 42.2 * (Math.PI / 180); // launch azimuth to a 51.6° orbit, north-east [D]
export const V_ROT = 465.1 * Math.cos(LAT) * Math.sin(AZ); // the Earth's spin along the track, m/s
export const LAUNCH_UTC = Date.UTC(1995, 5, 27, 19, 32, 18, 988); // SRB ignition [S Mission Report]
const DAY = 86400;

// ------------------------------------------------------------ the marks, s from liftoff
export const EV = {
  ssme: -6.56, // main engine start: 3, 2, 1 at 120 ms steps [S]
  srb: 0, // SRB ignition, hold-down bolts fire, liftoff
  liftoff: 0.2,
  tower: 7, // clear of the tower, the roll programme starts
  rollEnd: 18,
  down: 26, // throttle down into the bucket
  maxq: 63.7, // [S] 708-716 psf
  up: 67, // throttle up to 104 % [E]
  srbSep: 123.56, // [S]
  negret: 240,
  roll: 360, // roll to heads-up
  g3: 455, // throttling to hold 3 g
  meco: 510.5, // [S]
  etSep: 530.3, // [S]
  oms2: 2577.8, // OMS-2 [S] (direct insertion, no OMS-1)
  // rendezvous and docking, 29 Jun 1995 (FACTS §4)
  ti: 155400, // terminal initiation burn [E], 8 nmi behind and below
  rbar: 164160, // on the R-bar, 600 m below Mir [E]
  hold: 166800, // station-keeping 9 m out [E]
  dock: 149277 + 0, // placeholder, overwritten below from UTC
  undock: 0,
  deorbit: 0,
  ei: 0,
  rev1: 0,
  taem: 0,
  mach1: 0,
  hac: 0,
  td: 0,
  chute: 0,
  nose: 0,
  stop: 0,
};
// absolute times from the flight's UTC records [S], seconds from liftoff
const fromUtc = (mo, d, h, mi, s) => (Date.UTC(1995, mo - 1, d, h, mi, 0) + s * 1000 - LAUNCH_UTC) / 1000;
EV.dock = fromUtc(6, 29, 13, 0, 13.9); // capture [S Mission Report]
EV.hold = EV.dock - 900; // the 9 m hold, ~15 min before contact [E]
EV.rbar = EV.dock - 2 * 3600; // on the R-bar ~2 h before [E]
EV.ti = EV.dock - 3 * 3600; // terminal initiation ~3 h before [E]
EV.undock = fromUtc(7, 4, 11, 9, 41.8); // [S]
EV.td = fromUtc(7, 7, 14, 54, 35); // main gear touchdown, KSC runway 15, 200.6 KEAS [S]
EV.deorbit = fromUtc(7, 7, 13, 45, 19.3); // 213.3 s, 373 ft/s [S]
EV.ei = fromUtc(7, 7, 14, 23, 9); // entry interface, 122 km [S]
EV.rev1 = EV.ei + 16 * 60; // first roll reversal [E]
EV.taem = EV.td - 5.5 * 60; // TAEM, Mach 2.5 [E]
EV.mach1 = EV.td - 3.8 * 60; // [E]
EV.hac = EV.td - 2.6 * 60; // the heading-alignment cone [E]
EV.nose = EV.td + 10; // nose gear touchdown [E]
EV.chute = fromUtc(7, 7, 14, 54, 38.8); // [S]
EV.stop = fromUtc(7, 7, 14, 55, 28); // wheels stop after 8,353 ft [S]

export const T0 = -9;
export const T_END = EV.stop + 10;

// the stack is re-posed in the level frame (nose +x, bay up) just before MECO, so the film's ET-separation shot
// starts on a cut, not inside the shot
export const LEVEL_T = EV.meco - 2;

export const EVENTS = [
  {t: EV.liftoff, key: 'liftoff', name: 'RỜI BỆ', long: 'Hai SRB cháy, 8 bu lông giữ nổ: rời bệ 39A'},
  {t: EV.maxq, key: 'maxq', name: 'MAX Q', long: 'Áp suất động cực đại, SSME vừa giảm ga'},
  {t: EV.srbSep, key: 'srbSep', name: 'TÁCH SRB', long: '16 tên lửa nhỏ đẩy hai SRB ra xa'},
  {t: EV.meco, key: 'meco', name: 'TẮT SSME', long: 'Ba động cơ chính tắt: vào quỹ đạo'},
  {t: EV.etSep, key: 'etSep', name: 'BỎ BÌNH NGOÀI', long: 'Bình ngoài rơi về Ấn Độ Dương'},
  {t: EV.dock, key: 'dock', name: 'GHÉP MIR', long: 'Atlantis ghép vào Kristall của trạm Mir'},
  {t: EV.undock, key: 'undock', name: 'RỜI MIR', long: 'Tách khỏi Mir sau 4 ngày 22 giờ'},
  {t: EV.deorbit, key: 'deorbit', name: 'HÃM QUỸ ĐẠO', long: 'Hai động cơ OMS đốt ngược chiều bay'},
  {t: EV.ei, key: 'ei', name: 'VÀO KHÍ QUYỂN', long: 'Độ cao 122 km, 7,6 km/s, mũi ngẩng 40°'},
  {t: EV.td, key: 'td', name: 'HẠ CÁNH', long: 'Đường băng 15, Trung tâm Vũ trụ Kennedy'},
];

// ------------------------------------------------------------ propulsion (SI), FACTS §2
const SSME = {sl: 1.753e6, vac: 2.183e6, mdot: 492.1}; // 104 % RPL [S]; flow = vacuum thrust / (452.3 s · g0) [D]
export const SRB_F = (() => {
  // one RSRM's sea-level thrust trace (MN vs s) [S shape: Morton Thiokol RSRM; E values between]
  const P = [[0, 0], [0.25, 11.5], [1, 12.9], [10, 13.6], [20, 14.0], [30, 13.2], [45, 11.0], [55, 10.3], [70, 11.2], [85, 11.4], [100, 10.0], [108, 8.6], [114, 5.2], [118, 2.4], [123, 0.6], [126, 0]];
  return (s) => {
    if (s <= 0 || s >= 126) return 0;
    let i = 0;
    while (P[i + 1][0] < s) i++;
    const [a, fa] = P[i];
    const [b, fb] = P[i + 1];
    return (fa + ((fb - fa) * (s - a)) / (b - a)) * 1e6;
  };
})();
// the SRB's propellant, burnt in proportion to the impulse delivered: 502 t each [S]
const SRB_PROP = 502000;
const SRB_IMP = (() => {
  let I = 0;
  for (let s = 0; s < 126; s += 0.05) I += SRB_F(s) * 0.05;
  return I;
})();
export const M = {
  orbiter: 117000, // Atlantis + Spacelab + ODS at liftoff [E] (FACTS §2)
  et: 765000, // ET-70 loaded [D]: ≈30 t dry + 629 t LO2 + 106 t LH2 [S]
  etDry: 30000,
  etProp: 735000,
  srb: 590000, // each, loaded [S]
  srbDry: 88000,
};
export const M_LIFT = M.orbiter + M.et + 2 * M.srb;

/** SSME throttle, 0..1.04 of rated power: the bucket through max Q, then 3 g [S profile, E times] */
export function throttleAt(t, m = null) {
  if (t < EV.ssme) return 0;
  if (t < EV.ssme + 3.2) return Math.min(1.0, (t - EV.ssme) / 3.2) * 0.9;
  if (t < EV.down) return 1.04;
  if (t < EV.down + 3) return 1.04 - (0.37 * (t - EV.down)) / 3;
  if (t < EV.up) return 0.67;
  if (t < EV.up + 3) return 0.67 + (0.37 * (t - EV.up)) / 3;
  if (t >= EV.meco) return 0;
  if (t >= EV.g3 && m) return Math.max(0.67, Math.min(1.04, (1.04 * G0 * m) / SSME.vac));
  return 1.04;
}
/** engines: per-SSME level (0..1 of 104 %, the start staggered 120 ms), SRB level (0..1) */
export function enginesAt(t) {
  const th = throttleAt(t, massAt(t));
  const ssme = [0, 1, 2].map((i) => (t < EV.ssme + 0.12 * (2 - i) ? 0 : t > EV.meco ? Math.max(0, 1 - (t - EV.meco) / 0.6) : th / 1.04));
  const srb = SRB_F(t) / 14.0e6;
  return {ssme, srb, th};
}

// the propellant burnt, tabulated once from main-engine start (SSME flow with the 3 g throttle, SRB by impulse)
const MT = (() => {
  const dt = 0.05;
  const n = Math.ceil((EV.etSep + 1 - EV.ssme) / dt) + 1;
  const et = new Float64Array(n);
  const srb = new Float64Array(n);
  let usedEt = 0;
  let I = 0;
  for (let i = 0; i < n; i++) {
    const t = EV.ssme + i * dt;
    et[i] = usedEt;
    srb[i] = t > 0 ? (2 * SRB_PROP * I) / SRB_IMP : 0;
    const m = M.orbiter + M.et - usedEt + (t < EV.srbSep ? 2 * M.srb - srb[i] : 0);
    const th = throttleAt(t, m);
    const lit = t < EV.meco ? [0, 1, 2].reduce((a, k) => a + (t < EV.ssme + 0.12 * (2 - k) ? 0 : 1), 0) : 0;
    usedEt += ((lit * SSME.mdot * th) / 1.04) * dt;
    if (t > 0 && t < 126) I += SRB_F(t) * dt;
  }
  return {dt, n, et, srb};
})();
const mtAt = (arr, t) => {
  const u = Math.min(MT.n - 1.0001, Math.max(0, (t - EV.ssme) / MT.dt));
  const i = Math.floor(u);
  return arr[i] + (arr[i + 1] - arr[i]) * (u - i);
};
export const etUsedAt = (t) => (t < EV.ssme ? 0 : mtAt(MT.et, Math.min(t, EV.meco)));
export const srbUsedAt = (t) => (t <= 0 ? 0 : mtAt(MT.srb, Math.min(t, 126)));
/** mass of the stack (ascent), then the orbiter */
export function massAt(t) {
  if (t < EV.ssme) return M_LIFT;
  if (t >= EV.etSep) {
    // OMS and RCS burns on orbit: −15 t to the landing [E]
    const k = Math.min(1, Math.max(0, (t - EV.etSep) / (EV.td - EV.etSep)));
    return M.orbiter - 15000 * k;
  }
  return M.orbiter + M.et - etUsedAt(t) + (t < EV.srbSep ? 2 * M.srb - srbUsedAt(t) : 0);
}

export function thrustAt(t, pa = 0) {
  const e = enginesAt(t);
  const s1 = SSME.vac - (SSME.vac - SSME.sl) * (pa / 101325);
  const srbVac = 1.1; // the RSRM gains ~10 % in vacuum [E]
  const srb = t >= EV.srbSep ? 0 : SRB_F(t) * (srbVac - (srbVac - 1) * (pa / 101325));
  return s1 * 1.04 * (e.ssme[0] + e.ssme[1] + e.ssme[2]) + 2 * srb;
}

// ------------------------------------------------------------ the atmosphere
export const atm = (h) => {
  const z = Math.max(0, h);
  const rho = z < 11000 ? 1.225 * Math.pow(1 - z / 44331, 4.256) : 0.3639 * Math.exp(-(z - 11000) / 6341.6);
  return {rho, p: z < 11000 ? 101325 * Math.pow(1 - z / 44331, 5.256) : 22632 * Math.exp(-(z - 11000) / 6341.6)};
};
const AREA = 55; // the stack's frontal area, m² [E]
const CD = 0.45;
/** steering: [pitch-over deg by the roll's end, flight-path pitch at SRB sep (deg), pitch rate after (deg/s), final pitch deg] */
export const STEER = [6.0, 30.0, -0.06, 3.0];

export function simulate(steer = STEER, tEnd = EV.etSep + 30, DT = 0.25) {
  const [kick, th0, thr, fin] = steer;
  const n = Math.floor((tEnd - T0) / DT) + 1;
  const tab = {DT, n, h: new Float32Array(n), v: new Float32Array(n), vrel: new Float32Array(n), gam: new Float32Array(n), x: new Float32Array(n), q: new Float32Array(n), acc: new Float32Array(n)};
  let r = RE;
  let th = 0;
  let vr = 0;
  let vt = V_ROT;
  const pitchAt = (t, ar, at) => {
    if (t < EV.tower) return Math.PI / 2;
    if (t < EV.rollEnd) return Math.PI / 2 - ((kick * Math.PI) / 180) * ((t - EV.tower) / (EV.rollEnd - EV.tower));
    if (t < EV.srbSep) return Math.min(Math.atan2(ar, at), Math.PI / 2 - (kick * Math.PI) / 180);
    return (Math.max(fin, th0 + thr * (t - EV.srbSep)) * Math.PI) / 180;
  };
  const deriv = (t, s) => {
    const [r_, , vr_, vt_] = s;
    const h = r_ - RE;
    const {rho, p} = atm(h);
    const ar = vr_;
    const at = vt_ - V_ROT * (r_ / RE);
    const va = Math.hypot(ar, at);
    const m = massAt(t);
    const F = t < EV.liftoff ? 0 : thrustAt(t, p);
    const pitch = pitchAt(t, ar, at);
    const D = 0.5 * rho * va * va * CD * AREA;
    const g = MU / (r_ * r_);
    const ax = (F * Math.sin(pitch) - (va > 1e-3 ? (D * ar) / va : 0)) / m;
    const ay = (F * Math.cos(pitch) - (va > 1e-3 ? (D * at) / va : 0)) / m;
    const held = t < EV.liftoff;
    return [held ? 0 : vr_, held ? 0 : vt_ / r_, held ? 0 : ax + (vt_ * vt_) / r_ - g, held ? 0 : ay - (vr_ * vt_) / r_, 0.5 * rho * va * va, F / m];
  };
  let t = T0;
  let k = 0;
  const record = () => {
    const d = deriv(t, [r, th, vr, vt]);
    tab.h[k] = r - RE;
    tab.v[k] = Math.hypot(vr, vt);
    tab.vrel[k] = Math.hypot(vr, vt - V_ROT * (r / RE));
    tab.gam[k] = Math.atan2(vr, vt);
    tab.x[k] = th * RE;
    tab.q[k] = d[4];
    tab.acc[k] = d[5] / G0;
    k++;
  };
  record();
  while (k < n) {
    const tNext = T0 + k * DT;
    while (t < tNext - 1e-9) {
      const step = Math.min(0.05, tNext - t);
      const s = [r, th, vr, vt];
      const add = (a, b, c) => a.map((x, i) => x + b[i] * c);
      const k1 = deriv(t, s);
      const k2 = deriv(t + step / 2, add(s, k1, step / 2));
      const k3 = deriv(t + step / 2, add(s, k2, step / 2));
      const k4 = deriv(t + step, add(s, k3, step));
      for (let i = 0; i < 4; i++) s[i] += (step / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
      [r, th, vr, vt] = s;
      if (r < RE) {
        r = RE;
        vr = Math.max(0, vr);
      }
      t += step;
    }
    record();
  }
  return tab;
}

export const TAB = simulate();
const lerpArr = (arr, t) => {
  const u = Math.min(TAB.n - 1.0001, Math.max(0, (t - T0) / TAB.DT));
  const i = Math.floor(u);
  return arr[i] + (arr[i + 1] - arr[i]) * (u - i);
};

// ------------------------------------------------------------ pin the model to the published marks
// [t, altitude km, inertial speed m/s] (FACTS §3)
export const MARKS = [
  [EV.liftoff, 0.0, V_ROT],
  [30, 3.2, 430], // [E] generic shuttle profile (no STS-71 figure, FACTS)
  [EV.maxq, 12.0, 760], // [E]
  [90, 24.0, 1150], // [E]
  [EV.srbSep, 45.7, 1680],
  [EV.negret, 103, 2950],
  [EV.meco, 110.6, 7885], // [S speed, D altitude]
  [EV.etSep, 111.5, 7886],
];
const corr = MARKS.map(([t, hk, v]) => [t, hk * 1000 - lerpArr(TAB.h, t), v - lerpArr(TAB.v, t)]);
const corrAt = (t) => {
  if (t <= corr[0][0]) return [corr[0][1], corr[0][2] * Math.max(0, Math.min(1, (t - T0) / (corr[0][0] - T0)))];
  const last = corr[corr.length - 1];
  if (t >= last[0]) return [last[1], last[2]];
  let i = 0;
  while (t > corr[i + 1][0]) i++;
  const [a, ha, va] = corr[i];
  const [b, hb, vb] = corr[i + 1];
  const u = (t - a) / (b - a);
  return [ha + (hb - ha) * u, va + (vb - va) * u];
};
export const H0 = lerpArr(TAB.h, T0) + corrAt(T0)[0];
// dynamic pressure from the corrected altitude and air-relative speed, scaled once so its peak matches 34.1 kPa [S]
const qRaw = (t) => {
  const [dh, dv] = corrAt(t);
  const h = lerpArr(TAB.h, t) + dh;
  const va = lerpArr(TAB.vrel, t) + dv;
  return 0.5 * atm(h).rho * va * va;
};
const Q_K = (() => {
  let qm = 0;
  for (let t = 20; t < 110; t += 0.5) qm = Math.max(qm, qRaw(t));
  return 34100 / qm;
})();

// ------------------------------------------------------------ on orbit and the return
export const ORBIT_KM = 395; // Mir's altitude at docking [E FACTS §4]
const vCirc = (km) => Math.sqrt(MU / (RE + km * 1000));
/** the return: [t, altitude km, relative speed m/s] (FACTS §5; MODEL between) */
const ENTRY = [
  [EV.deorbit, ORBIT_KM, vCirc(ORBIT_KM)],
  [EV.ei, 122, 7600],
  [EV.ei + 6 * 60, 80, 7350],
  [EV.rev1, 70, 6100],
  [EV.taem - 4 * 60, 45, 2000],
  [EV.taem, 25.9, 760],
  [EV.mach1, 15.2, 300],
  [EV.hac, 9.1, 190],
  [EV.td - 30, 0.6, 140],
  [EV.td, 0, 100],
  [EV.nose, 0, 80],
  [EV.stop, 0, 0],
];
const pick = (tab, t) => {
  if (t <= tab[0][0]) return tab[0].slice(1);
  if (t >= tab[tab.length - 1][0]) return tab[tab.length - 1].slice(1);
  let i = 0;
  while (t > tab[i + 1][0]) i++;
  const u = (t - tab[i][0]) / (tab[i + 1][0] - tab[i][0]);
  const s = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
  return tab[i].slice(1).map((a, k) => a + (tab[i + 1][k + 1] - a) * s);
};
/** the R-bar approach: range to Mir (m) and closing speed (m/s) (FACTS §4: 8 nmi at TI, 600 m on the R-bar, 9 m hold, 3 cm/s at contact) */
export function rangeAt(t) {
  if (t >= EV.undock) return Math.min(30000, 0.06 * (t - EV.undock) * (1 + (t - EV.undock) / 600));
  if (t >= EV.dock) return 0;
  const R = [
    [EV.ti, 14800],
    [EV.rbar, 600],
    [EV.hold - 600, 25],
    [EV.hold, 9],
    [EV.hold + 600, 9],
    [EV.dock, 0],
  ];
  if (t <= R[0][0]) return 14800 + Math.max(0, EV.ti - t) * 2;
  let i = 0;
  while (t > R[i + 1][0]) i++;
  const [a, ra] = R[i];
  const [b, rb] = R[i + 1];
  const u = (t - a) / (b - a);
  return rb === 0 ? ra * (1 - u) : ra === rb ? ra : ra * Math.pow(rb / ra, u);
}

// ------------------------------------------------------------ the console's clock scale
const SEG = [
  [T0, 0],
  [EV.etSep + 10, 0.36],
  [EV.ti, 0.42],
  [EV.dock + 60, 0.62],
  [EV.undock, 0.7],
  [EV.deorbit, 0.74],
  [EV.ei, 0.8],
  [T_END, 1],
];
export const uOfT = (t) => {
  for (let i = 0; i < SEG.length - 1; i++) if (t <= SEG[i + 1][0]) return SEG[i][1] + ((SEG[i + 1][1] - SEG[i][1]) * (Math.max(T0, t) - SEG[i][0])) / (SEG[i + 1][0] - SEG[i][0]);
  return 1;
};
export const tOfU = (u) => {
  for (let i = 0; i < SEG.length - 1; i++) if (u <= SEG[i + 1][1]) return SEG[i][0] + ((SEG[i + 1][0] - SEG[i][0]) * (Math.max(0, u) - SEG[i][1])) / (SEG[i + 1][1] - SEG[i][1]);
  return T_END;
};

// ------------------------------------------------------------ the phase line
const PHASE = [
  [T0, 'ĐẾM NGƯỢC · HYDRO XẢ RA DƯỚI ĐỘNG CƠ'],
  [EV.ssme, 'BA SSME KHỞI ĐỘNG CÁCH NHAU 0,12 S'],
  [-3, 'CẢ CHỒNG CHÚI 0,6 M RỒI BẬT LẠI · CHỜ'],
  [EV.srb, 'HAI SRB CHÁY · 8 BU LÔNG NỔ'],
  [EV.liftoff, 'RỜI BỆ · TÁCH KHỎI THÁP'],
  [EV.tower, 'LĂN NGỬA BỤNG · HƯỚNG ĐÔNG BẮC 42°'],
  [EV.down, 'SSME GIẢM GA CÒN 67 %'],
  [EV.maxq, 'ÁP SUẤT ĐỘNG CỰC ĐẠI'],
  [EV.up, 'SSME TĂNG GA LÊN 104 %'],
  [EV.up + 10, 'HAI SRB ĐỐT 500 T THUỐC RẮN MỖI CHIẾC'],
  [EV.srbSep, 'TÁCH SRB · 16 TÊN LỬA NHỎ ĐẨY RA'],
  [EV.srbSep + 8, 'BA SSME ĐỐT TIẾP: HYDRO + OXY TỪ BÌNH NGOÀI'],
  [EV.negret, 'QUÁ ĐIỂM KHÔNG THỂ QUAY VỀ'],
  [EV.roll, 'LĂN ĐẦU LÊN TRÊN · LIÊN LẠC QUA VỆ TINH TDRS'],
  [EV.g3, 'GIẢM GA GIỮ GIA TỐC 3 G'],
  [EV.meco, 'TẮT SSME · VÀO QUỸ ĐẠO'],
  [EV.etSep, 'BỎ BÌNH NGOÀI · RCS ĐẨY ORBITER ĐI'],
  [EV.etSep + 60, 'BÌNH NGOÀI RƠI VỀ ẤN ĐỘ DƯƠNG'],
  [EV.oms2, 'BAY ĐUỔI THEO MIR · 2 NGÀY'],
  [EV.ti, 'ĐỐT TI: ÁP SÁT MIR TỪ PHÍA DƯỚI'],
  [EV.rbar, 'TRÊN TRỤC R-BAR · TIẾN LÊN TỪ DƯỚI'],
  [EV.hold, 'DỪNG Ở 9 M · CHỜ LIÊN LẠC MỸ - NGA'],
  [EV.hold + 600, 'TIẾN 3 CM/S VÀO CỔNG APAS'],
  [EV.dock, 'GHÉP NỐI · 12 MÓC KHOÁ · 225 T'],
  [EV.dock + 120, 'HAI TÀU GHÉP: KHỐI LỚN NHẤT TỪNG BAY'],
  [EV.undock, 'TÁCH KHỎI MIR · ĐỔI PHI HÀNH ĐOÀN'],
  [EV.undock + 1800, 'BAY VỀ: CHỜ THỜI TIẾT Ở FLORIDA'],
  [EV.deorbit, 'ĐỐT HÃM: ĐUÔI TRƯỚC, HAI OMS ĐỐT 3,5 PHÚT'],
  [EV.deorbit + 300, 'LẬT LẠI: MŨI NGẨNG 40°'],
  [EV.ei, 'VÀO KHÍ QUYỂN · 122 KM'],
  [EV.ei + 300, 'PLASMA · BỤNG 1.500 °C · VẪN GỌI ĐƯỢC QUA TDRS'],
  [EV.rev1, 'LƯỢN CHỮ S: LĂN NGHIÊNG ĐỂ HÃM'],
  [EV.taem, 'TAEM: LƯỢN NHƯ TÀU LƯỢN'],
  [EV.mach1, 'DƯỚI TỐC ĐỘ ÂM THANH · HAI TIẾNG NỔ'],
  [EV.hac, 'VÒNG XOẮN HAC · CHÚI DỐC 20°'],
  [EV.td - 20, 'THẢ CÀNG · 300 KM/H'],
  [EV.td, 'CHẠM ĐẤT · ĐƯỜNG BĂNG 15'],
  [EV.chute, 'BUNG DÙ HÃM 12 M'],
  [EV.nose, 'BÁNH MŨI CHẠM ĐẤT'],
  [EV.stop, 'DỪNG HẲN SAU 2.546 M · 9 NGÀY 19 GIỜ 22 PHÚT'],
];
export const phaseAt = (t) => PHASE.filter(([a]) => a <= t).pop()[1];

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const since = (t, a, dur) => clamp01((t - a) / dur);
export function stateAt(t) {
  let h;
  let v;
  let p = 0;
  let q = 0;
  let F = 0;
  let acc = 0;
  let phase = 'ascent';
  let vrel;
  let x = 0;
  let gam = 0;
  if (t < EV.etSep + 30) {
    const [dh, dv] = corrAt(t);
    h = lerpArr(TAB.h, t) + dh;
    v = lerpArr(TAB.v, t) + dv;
    vrel = lerpArr(TAB.vrel, t) + dv;
    x = lerpArr(TAB.x, t);
    gam = lerpArr(TAB.gam, t);
    p = atm(h).p;
    q = t < EV.meco ? qRaw(t) * Q_K : 0;
    F = thrustAt(t, p);
    acc = t < EV.liftoff ? 0 : F / massAt(t) / G0;
    if (t >= EV.meco) acc = 0;
  } else if (t < EV.deorbit) {
    phase = 'orbit';
    // climb from the insertion orbit to Mir's in the chase [E]
    const k = clamp01((t - EV.oms2) / (EV.ti - EV.oms2));
    const km = 160 + (ORBIT_KM - 160) * k;
    h = km * 1000;
    v = vCirc(km);
    vrel = v;
  } else {
    phase = t < EV.td ? 'entry' : 'rollout';
    const [km, vr] = pick(ENTRY, t);
    h = km * 1000;
    vrel = vr;
    v = vr;
    q = 0.5 * atm(h).rho * vr * vr;
    acc = t > EV.deorbit && t < EV.deorbit + 213.3 ? 0.06 : t > EV.ei && t < EV.td ? Math.min(1.6, q / 9000) : t > EV.td && t < EV.stop ? 0.35 : 0;
  }
  const m = massAt(t);
  const hh = Math.floor(Math.abs(t) / 3600);
  const mm = Math.floor((Math.abs(t) - hh * 3600) / 60);
  const sc = Math.floor(Math.abs(t) - hh * 3600 - mm * 60);
  const two = (n) => String(n).padStart(2, '0');
  const sign = t < 0 ? '−' : '+';
  const days = Math.floor(Math.abs(t) / DAY);
  const met = days ? `${days} N ${two(hh - days * 24)}:${two(mm)}:${two(sc)}` : `${two(hh)}:${two(mm)}:${two(sc)}`;
  const flash = (a, dur) => (t >= a && t < a + dur ? 1 - (t - a) / dur : 0);
  const e = enginesAt(t);
  const srbLeft = 1 - srbUsedAt(t) / (2 * SRB_PROP);
  return {
    t,
    phase,
    clock: t < 0 ? `T − 00:${two(sc)}` : t < 3600 * 3 ? `T + ${hh ? hh + ':' : ''}${two(mm)}:${two(sc)}` : `MET ${met}`,
    stage: phaseAt(t),
    h,
    v,
    vrel,
    x,
    gam,
    q,
    m,
    F,
    acc,
    range: rangeAt(t),
    left: {et: clamp01(1 - etUsedAt(t) / M.etProp), srb: clamp01(srbLeft)},
    burn: {ssme: t < EV.etSep ? e.ssme : [0, 0, 0], srb: t < EV.srbSep + 1 ? e.srb : 0, oms: t > EV.deorbit && t < EV.deorbit + 213.3 ? 1 : 0},
    solid: {bsmFwd: flash(EV.srbSep, 1.1), bsmAft: flash(EV.srbSep, 1.1)},
    sepK: {srb: since(t, EV.srbSep, 30), et: since(t, EV.etSep, 60)},
    attached: {srb: t < EV.srbSep, et: t < EV.etSep, mir: t >= EV.dock && t < EV.undock},
    plasma: t > EV.ei + 120 && t < EV.taem - 120 ? Math.min(1, (t - EV.ei - 120) / 200, (EV.taem - 120 - t) / 300) : 0,
    gear: t > EV.td - 20 ? Math.min(1, (t - EV.td + 20) / 10) : 0,
    chute: t > EV.chute ? (t < EV.stop - 8 ? Math.min(1, (t - EV.chute) / 2.5) : Math.max(0, 1 - (t - EV.stop + 8) / 2)) : 0,
    frost: t < EV.liftoff ? 1 : Math.max(0, 1 - (t - EV.liftoff) / 90),
  };
}

/** the orbiter's attitude on the way home (level frame): pitch about its middle (deg, + nose up), bank (deg) [S profile, E values] */
export function attitudeAt(t) {
  const sm = (a, b, x) => {
    const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  if (t < EV.deorbit - 1200) return {pitch: 0, bank: 0};
  // tail first and heads down for the burn (pitch 180), then over to 40° nose up for the entry
  let pitch = 180 * sm(EV.deorbit - 1200, EV.deorbit - 600, t);
  pitch += (40 - 180) * sm(EV.deorbit + 300, EV.deorbit + 900, t);
  // the S-turns: bank 70° one way, the roll reversal, 70° the other; then the TAEM and the HAC
  let bank = 70 * sm(EV.ei + 240, EV.ei + 300, t) - 140 * sm(EV.rev1 - 15, EV.rev1 + 15, t) + 70 * sm(EV.taem - 160, EV.taem - 60, t);
  bank += 45 * sm(EV.hac - 20, EV.hac, t) - 45 * sm(EV.td - 70, EV.td - 50, t);
  // pitch down out of the entry, the steep outer glide (−12°), the pre-flare and the flare (+8° at touchdown), derotation
  pitch += (6 - 40) * sm(EV.taem - 300, EV.taem, t);
  pitch += (-12 - 6) * sm(EV.hac - 30, EV.hac + 40, t);
  pitch += (8 + 12) * sm(EV.td - 32, EV.td - 2, t);
  pitch += -8 * sm(EV.td + 2, EV.nose, t);
  return {pitch, bank};
}
