// Saturn V AS-506 (Apollo 11, 16 Jul 1969) as a function of one number: t, seconds from range zero (13:32:00 UTC).
// The event marks, masses, thrusts and the altitude / space-fixed speed at each mark are the flight's own (FACTS.md §1g,
// §3: SP-4029, the AS-506 Flight Evaluation Report). Between the marks the shape comes from a planar point-mass flight
// integrated once at load (gravity, a standard-ish atmosphere, the gravity turn after the pitch programme, linear pitch
// steering on the S-II and S-IVB tuned so the S-IVB cuts off level at orbit speed), then corrected so it passes exactly
// through every published mark. The same integration carries on through the parking orbit and the TLI burn, which is
// what the orbit plot draws. The panels call the in-between values a model. No three.js here.

export const G0 = 9.80665;
const MU = 3.986004418e14;
export const RE = 6378137;
const LAT = 28.608 * (Math.PI / 180); // LC-39A
const AZ = 72.058 * (Math.PI / 180); // launch azimuth
export const V_ROT = 465.1 * Math.cos(LAT) * Math.sin(AZ); // the Earth's spin along the track, m/s

// ------------------------------------------------------------ the marks, s from range zero
export const EV = {
  start: -8.9, // start command
  ign5: -6.4, // F-1 no. 5 (centre), then 1-2-2
  liftoff: 0.63,
  roll: 13.2,
  rollEnd: 31.1,
  mach: 66.3,
  maxq: 83.0,
  ceco: 135.2,
  oeco: 161.63,
  sicSep: 162.3,
  siiIgn: 164.0,
  ring: 192.3,
  les: 197.9,
  siiCeco: 460.62,
  emr: 498.0,
  siiOff: 548.22,
  siiSep: 549.0,
  sivbIgn: 552.2,
  ullJet: 561.0,
  sivbOff: 699.33,
  orbit: 709.33,
  tli: 9856.2,
  tliOff: 10203.03,
  csmSep: 11824.6,
  dock: 12243.1,
  lmExt: 15419.1,
};
export const T0 = -9;
export const T_END = EV.lmExt + 220;

export const EVENTS = [
  {t: EV.liftoff, key: 'liftoff', name: 'RỜI BỆ', long: 'Năm F-1 đủ lực, bốn tay giữ nhả: rời bệ 39A'},
  {t: EV.maxq, key: 'maxq', name: 'MAX Q', long: 'Áp suất động cực đại 35,2 kPa ở độ cao 13,6 km'},
  {t: EV.ceco, key: 'ceco', name: 'TẮT F-1 GIỮA', long: 'Tắt động cơ giữa để gia tốc không vượt 4 g'},
  {t: EV.sicSep, key: 'sicSep', name: 'TÁCH S-IC', long: '8 tên lửa lùi đẩy S-IC lại, 4 tên lửa dồn thuốc đốt'},
  {t: EV.ring, key: 'ring', name: 'BỎ VÀNH NỐI', long: 'Vành nối 5,6 m trượt qua năm J-2 đang cháy'},
  {t: EV.les, key: 'les', name: 'BỎ THÁP', long: 'Tháp thoát hiểm tự bỏ đi cùng tấm che khoang chỉ huy'},
  {t: EV.siiSep, key: 'siiSep', name: 'TÁCH S-II', long: '4 tên lửa lùi đẩy S-II lại'},
  {t: EV.orbit, key: 'orbit', name: 'QUỸ ĐẠO', long: 'Quỹ đạo chờ 186,0 × 183,2 km'},
  {t: EV.tli, key: 'tli', name: 'ĐỐT TLI', long: 'S-IVB đốt lần 2 trong 5 phút 47 giây'},
  {t: EV.tliOff, key: 'tliOff', name: 'RỜI TRÁI ĐẤT', long: '10,83 km/s: trên đường tới Mặt Trăng'},
  {t: EV.csmSep, key: 'csmSep', name: 'CSM TÁCH', long: 'Bốn tấm SLA mở ra, CSM lùi xa'},
  {t: EV.dock, key: 'dock', name: 'GHÉP NỐI', long: 'CSM quay đầu 180° và ghép vào Eagle'},
  {t: EV.lmExt, key: 'lmExt', name: 'KÉO LM RA', long: 'Lò xo đẩy CSM + LM rời S-IVB ở 0,21 m/s'},
];

// ------------------------------------------------------------ propulsion (SI), FACTS §1, §3
const F1 = {sl: 6.77e6, vac: 7.77e6, mdot: 2663.7}; // mdot solved from the masses: 2,078,222 kg from first motion to OECO
const J2 = {F: 1.023e6, emrK: 0.82, mdot: 245.6}; // S-II; mdot solved from the masses (FACTS §3); EMR shift at 498 s [E 0.82]
const J24 = {F1: 901e3, F2: 894e3, mdot1: 213.1, isp: 421}; // S-IVB
const M = {
  ground: 2938315, // ground ignition
  motion: 2901847, // first motion (FER)
  oeco: 823625, // at S-IC separation, before
  siiIgn: 658363,
  ringJet: 3982,
  lesJet: 4042,
  siiOff: 209892, // [E] S-IVB stack 166,571 + S-II dry 36,158 + S-II/S-IVB interstage 3,663 + ≈3.5 t residual
  sivbIgn: 166571,
  orbit: 135100,
  csm: 28800, // SM 23,243 + CM 5,557
  lm: 15095,
};
const TLI_MDOT = J24.F2 / (J24.isp * G0);

/** engines lit: count of F-1 (with each one's start ramp), J-2 on the S-II, J-2 on the S-IVB (0..1 each) */
export function enginesAt(t) {
  const ramp = (on, dur = 1.1) => Math.min(1, Math.max(0, (t - on) / dur));
  const cut = (off) => (t < off ? 1 : Math.max(0, 1 - (t - off) / 0.6));
  // centre first, then the two diagonal pairs 300 ms apart (the 1-2-2 start)
  const f1c = ramp(EV.ign5) * cut(EV.ceco);
  const f1a = ramp(EV.ign5 + 0.3) * cut(EV.oeco);
  const f1b = ramp(EV.ign5 + 0.6) * cut(EV.oeco);
  const j2c = t >= EV.siiIgn ? ramp(EV.siiIgn, 1.6) * cut(EV.siiCeco) : 0;
  const j2o = t >= EV.siiIgn ? ramp(EV.siiIgn, 1.6) * cut(EV.siiOff) : 0;
  const s4 = (t >= EV.sivbIgn && t < EV.sivbOff + 1 ? ramp(EV.sivbIgn, 2.5) * cut(EV.sivbOff) : 0) + (t >= EV.tli && t < EV.tliOff + 1 ? ramp(EV.tli, 2.5) * cut(EV.tliOff) : 0);
  return {f1c, f1a, f1b, j2c, j2o, s4};
}

/** mass of what flies together: the whole stack, then the CSM alone after separation, then CSM + LM */
export function massAt(t) {
  if (t >= EV.lmExt) return M.csm + M.lm;
  if (t >= EV.csmSep) return M.csm;
  if (t < EV.ign5) return M.ground;
  if (t < 0.3) return M.ground + ((M.motion - M.ground) * (t - EV.ign5)) / (0.3 - EV.ign5);
  if (t < EV.oeco) return M.motion - F1.mdot * (5 * (Math.min(t, EV.ceco) - 0.3) + 4 * Math.max(0, t - EV.ceco));
  if (t < EV.sicSep) return M.oeco;
  if (t < EV.siiIgn) return M.siiIgn + 400 * (1 - (t - EV.sicSep) / (EV.siiIgn - EV.sicSep));
  if (t < EV.siiSep) {
    const u = Math.min(t, EV.siiOff);
    const s = 5 * (Math.min(u, EV.siiCeco) - EV.siiIgn) + 4 * Math.max(0, Math.min(u, EV.emr) - EV.siiCeco) + 4 * J2.emrK * Math.max(0, u - EV.emr);
    return M.siiIgn - J2.mdot * s - (t >= EV.ring ? M.ringJet : 0) - (t >= EV.les ? M.lesJet : 0);
  }
  if (t < EV.sivbIgn) return M.sivbIgn;
  if (t < EV.tli) return M.sivbIgn - J24.mdot1 * (Math.min(t, EV.sivbOff) - EV.sivbIgn) - (t >= EV.ullJet ? 120 : 0);
  return M.orbit - TLI_MDOT * (Math.min(t, EV.tliOff) - EV.tli);
}

/** thrust (N) of everything burning; the F-1s lose thrust to the back-pressure near the ground */
export function thrustAt(t, pa = 0) {
  const e = enginesAt(t);
  const f1 = F1.vac - (F1.vac - F1.sl) * (pa / 101325);
  let F = f1 * (e.f1c + 2 * e.f1a + 2 * e.f1b);
  F += J2.F * (t >= EV.emr ? J2.emrK : 1) * (e.j2c + 4 * e.j2o);
  F += (t < EV.tli ? J24.F1 : J24.F2) * e.s4;
  return F;
}

// ------------------------------------------------------------ the atmosphere: a fit to the 1962 US standard density
export const atm = (h) => {
  const z = Math.max(0, h);
  const rho = z < 11000 ? 1.225 * Math.pow(1 - z / 44331, 4.256) : 0.3639 * Math.exp(-(z - 11000) / 6341.6);
  return {rho, p: z < 11000 ? 101325 * Math.pow(1 - z / 44331, 5.256) : 22632 * Math.exp(-(z - 11000) / 6341.6)};
};
const AREA = Math.PI * 5.03 * 5.03;
const CD = 0.5;
/** steering: [pitch-over deg during the roll programme, pitch above horizontal at S-II ignition deg, its rate deg/s, S-IVB pitch deg] */
export const STEER = [2.2377, 32.9517, -0.0606, 5.5925]; // tuned: S-IVB cutoff level at 190 km, S-II 180 / 187 km at its cutoffs

/** planar flight around a round Earth; the spin is the initial along-track speed. Tables every DT s from T0 */
export function simulate(steer = STEER, tEnd = T_END, DT = 0.5) {
  const [kick, th0, thr, s4p] = steer;
  const n = Math.floor((tEnd - T0) / DT) + 1;
  const tab = {DT, n, h: new Float32Array(n), v: new Float32Array(n), vrel: new Float32Array(n), gam: new Float32Array(n), x: new Float32Array(n), th: new Float32Array(n), r: new Float32Array(n), q: new Float32Array(n)};
  let r = RE;
  let th = 0;
  let vr = 0;
  let vt = V_ROT;
  const pitchAt = (t, vr_, vt_, ar, at) => {
    if (t < EV.roll) return Math.PI / 2;
    if (t < EV.rollEnd) return Math.PI / 2 - ((kick * Math.PI) / 180) * ((t - EV.roll) / (EV.rollEnd - EV.roll));
    if (t < EV.siiIgn) return Math.min(Math.atan2(ar, at), Math.PI / 2 - (kick * Math.PI) / 180); // the gravity turn
    if (t < EV.siiOff + 1) return ((th0 + thr * (t - EV.siiIgn)) * Math.PI) / 180;
    if (t < EV.sivbOff + 1) return (s4p * Math.PI) / 180;
    return Math.atan2(vr_, vt_); // prograde (the TLI burn too)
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
    const pitch = pitchAt(t, vr_, vt_, ar, at);
    const D = 0.5 * rho * va * va * CD * AREA;
    const g = MU / (r_ * r_);
    const ax = (F * Math.sin(pitch) - (va > 1e-3 ? (D * ar) / va : 0)) / m;
    const ay = (F * Math.cos(pitch) - (va > 1e-3 ? (D * at) / va : 0)) / m;
    const held = t < EV.liftoff;
    return [held ? 0 : vr_, held ? 0 : vt_ / r_, held ? 0 : ax + (vt_ * vt_) / r_ - g, held ? 0 : ay - (vr_ * vt_) / r_, 0.5 * rho * va * va];
  };
  let t = T0;
  let k = 0;
  const record = () => {
    tab.h[k] = r - RE;
    tab.v[k] = Math.hypot(vr, vt);
    tab.vrel[k] = Math.hypot(vr, vt - V_ROT * (r / RE));
    tab.gam[k] = Math.atan2(vr, vt);
    tab.x[k] = th * RE;
    tab.th[k] = th;
    tab.r[k] = r;
    tab.q[k] = deriv(t, [r, th, vr, vt])[4];
    k++;
  };
  record();
  while (k < n) {
    const tNext = T0 + k * DT;
    while (t < tNext - 1e-9) {
      const busy = t < EV.orbit + 5 || (t > EV.tli - 2 && t < EV.tliOff + 5);
      const step = Math.min(busy ? 0.05 : 0.5, tNext - t);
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
      // insertion: the published orbit is all but circular (186.0 × 183.2 km); the model, 40-50 m/s short after three
      // burns, is set onto the circular speed there so the coast and the TLI start from the real orbit
      if (t >= EV.orbit && t - step < EV.orbit) {
        vr = 0;
        vt = Math.sqrt(MU / r);
      }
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
// [t, altitude km, space-fixed speed m/s] (SP-4029 / FER, FACTS §3); TLI cutoff 10,834 m/s
const MARKS = [
  [EV.liftoff, 0.06, 409],
  [EV.mach, 7.8, 617],
  [EV.maxq, 13.6, 814],
  [EV.ceco, 44.0, 1979],
  [EV.oeco, 66.1, 2764],
  [EV.sicSep, 66.7, 2774],
  [EV.siiCeco, 180.2, 5708],
  [EV.siiOff, 187.3, 6916],
  [EV.siiSep, 187.4, 6919],
  [EV.sivbOff, 191.1, 7791],
  [EV.orbit, 191.1, 7793],
];
const corr = MARKS.map(([t, hk, v]) => [t, hk * 1000 - lerpArr(TAB.h, t), v - lerpArr(TAB.v, t)]);
const vTli = 10834 - lerpArr(TAB.v, EV.tliOff);
const corrAt = (t) => {
  if (t <= corr[0][0]) return [corr[0][1], corr[0][2] * Math.max(0, Math.min(1, (t - T0) / (corr[0][0] - T0)))];
  const last = corr[corr.length - 1];
  if (t >= last[0]) {
    // hold the insertion offsets through the coast; the speed offset slides to the TLI cutoff's during the burn
    const k = Math.min(1, Math.max(0, (t - EV.tli) / (EV.tliOff - EV.tli)));
    return [last[1], last[2] + (vTli - last[2]) * k];
  }
  let i = 0;
  while (t > corr[i + 1][0]) i++;
  const [a, ha, va] = corr[i];
  const [b, hb, vb] = corr[i + 1];
  const u = (t - a) / (b - a);
  return [ha + (hb - ha) * u, va + (vb - va) * u];
};
/** the height of the pad (the model's altitude at T0), so the ground can sink under the rocket */
export const H0 = lerpArr(TAB.h, T0) + corrAt(T0)[0];
// the dynamic pressure is scaled once so its peak matches the published 35.2 kPa (the density fit and the winds differ)
const Q_K = (() => {
  let qm = 0;
  for (let t = 40; t < 130; t += 0.5) qm = Math.max(qm, lerpArr(TAB.q, t));
  return 35200 / qm;
})();

// ------------------------------------------------------------ the console's clock scale: the ascent gets most of the bar
const SEG = [
  [T0, 0],
  [720, 0.52],
  [EV.tli - 60, 0.6],
  [EV.tliOff + 60, 0.74],
  [EV.csmSep - 30, 0.78],
  [EV.dock + 60, 0.94],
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
  [T0, 'ĐẾM NGƯỢC · KHÍ OXY XẢ RA TỪ TẦNG 1'],
  [EV.start, 'LỆNH KHỞI ĐỘNG'],
  [EV.ign5, 'F-1 SỐ 5 Ở GIỮA CHÁY TRƯỚC, RỒI 1-2-2'],
  [-2, 'ĐỦ LỰC ĐẨY · BỐN TAY GIỮ CÒN KẸP CHẶT'],
  [EV.liftoff, 'RỜI BỆ · NÉ THÁP'],
  [EV.roll, 'LĂN VÀ CHÚC: HƯỚNG 72° PHÍA ĐÔNG BẮC'],
  [EV.mach, 'VƯỢT TỐC ĐỘ ÂM THANH'],
  [EV.maxq, 'ÁP SUẤT ĐỘNG CỰC ĐẠI'],
  [EV.maxq + 8, 'NĂM F-1 ĐANG ĐỐT: DẦU HOẢ + OXY LỎNG'],
  [EV.ceco, 'TẮT F-1 GIỮA · GIỮ GIA TỐC DƯỚI 4 G'],
  [EV.oeco, 'TẮT S-IC · TÁCH TẦNG'],
  [EV.siiIgn, 'NĂM J-2 CỦA S-II KHỞI ĐỘNG'],
  [EV.ring, 'BỎ VÀNH NỐI'],
  [EV.les, 'BỎ THÁP THOÁT HIỂM'],
  [EV.les + 6, 'S-II ĐANG ĐỐT: HYDRO LỎNG + OXY LỎNG'],
  [EV.siiCeco, 'TẮT J-2 GIỮA · CHỐNG RUNG POGO'],
  [EV.emr, 'ĐỔI TỈ LỆ HỖN HỢP · ÍT LỰC, LÂU HƠN'],
  [EV.siiOff, 'TẮT S-II · TÁCH TẦNG'],
  [EV.sivbIgn, 'S-IVB ĐỐT LẦN 1'],
  [EV.ullJet, 'BỎ VỎ HAI TÊN LỬA DỒN THUỐC'],
  [EV.sivbOff, 'TẮT S-IVB · VÀO QUỸ ĐẠO CHỜ'],
  [EV.orbit + 10, 'QUỸ ĐẠO CHỜ 186 × 183 KM · KIỂM TRA HỆ THỐNG'],
  [EV.tli, 'ĐỐT TLI: RỜI QUỸ ĐẠO TRÁI ĐẤT'],
  [EV.tliOff, 'TRÊN ĐƯỜNG TỚI MẶT TRĂNG'],
  [EV.csmSep, 'CSM TÁCH · BỐN TẤM SLA MỞ RA'],
  [EV.csmSep + 90, 'CSM QUAY ĐẦU 180°'],
  [EV.csmSep + 210, 'TIẾN LẠI GẦN EAGLE'],
  [EV.dock, 'GHÉP NỐI · 12 CHỐT KHOÁ'],
  [EV.dock + 60, 'NỐI ỐNG ĐIỆN, CHUẨN BỊ KÉO RA'],
  [EV.lmExt, 'KÉO EAGLE RA KHỎI S-IVB'],
];
export const phaseAt = (t) => PHASE.filter(([a]) => a <= t).pop()[1];

// ------------------------------------------------------------ what is on, what is left, where the pieces are
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const since = (t, a, dur) => clamp01((t - a) / dur);
const PROP = {sic: 2145798, sii: 443235, sivb: 107095};
export function stateAt(t) {
  const [dh, dv] = corrAt(t);
  const h = lerpArr(TAB.h, t) + dh;
  const v = lerpArr(TAB.v, t) + dv;
  const m = massAt(t);
  const p = atm(h).p;
  const F = t < EV.csmSep ? thrustAt(t, p) : 0;
  const e = enginesAt(t);
  const hh = Math.floor(Math.abs(t) / 3600);
  const mm = Math.floor((Math.abs(t) - hh * 3600) / 60);
  const sc = Math.floor(Math.abs(t) - hh * 3600 - mm * 60);
  const two = (n) => String(n).padStart(2, '0');
  const sign = t < 0 ? '−' : '+';
  const flash = (a, dur) => (t >= a && t < a + dur ? 1 - (t - a) / dur : 0);
  // propellant left (0..1): the S-IC from ground ignition, the S-II and S-IVB from their burns
  const sicLeft = clamp01(1 - (M.ground - massAt(Math.min(t, EV.oeco))) / PROP.sic);
  const siiUsed = t < EV.siiIgn ? 0 : M.siiIgn - massAt(Math.min(t, EV.siiOff)) - (t >= EV.ring ? M.ringJet : 0) - (t >= EV.les ? M.lesJet : 0);
  const s4Used = t < EV.sivbIgn ? 0 : t < EV.tli ? J24.mdot1 * (Math.min(t, EV.sivbOff) - EV.sivbIgn) : J24.mdot1 * (EV.sivbOff - EV.sivbIgn) + TLI_MDOT * (Math.min(t, EV.tliOff) - EV.tli);
  return {
    t,
    clock: hh ? `T ${sign} ${hh}:${two(mm)}:${two(sc)}` : `T ${sign} ${two(mm)}:${two(sc)}`,
    phase: phaseAt(t),
    h,
    v,
    vrel: lerpArr(TAB.vrel, t),
    x: lerpArr(TAB.x, t),
    th: lerpArr(TAB.th, t),
    r: lerpArr(TAB.r, t),
    gam: lerpArr(TAB.gam, t),
    q: t < EV.orbit ? lerpArr(TAB.q, t) * Q_K : 0,
    m,
    F,
    acc: F / m / G0,
    left: {sic: sicLeft, sii: clamp01(1 - siiUsed / PROP.sii), sivb: clamp01(1 - s4Used / PROP.sivb)},
    burn: {f1c: e.f1c, f1a: e.f1a, f1b: e.f1b, j2c: e.j2c, j2o: e.j2o, s4: e.s4},
    solid: {
      sicRetro: flash(EV.sicSep - 0.05, 0.8), // 0.541 s, the glow lingers a little
      siiUllage: flash(EV.sicSep - 0.05, 3.75),
      siiRetro: flash(EV.siiSep, 1.52),
      sivbUllage: flash(EV.siiSep, 3.87),
      lesMotor: flash(EV.les, 1.2), // the tower-jettison motor
    },
    sepK: {
      sic: since(t, EV.sicSep, 14),
      ring: since(t, EV.ring, 10),
      les: since(t, EV.les, 8),
      sii: since(t, EV.siiSep, 14),
      ull: since(t, EV.ullJet, 8),
    },
    sinceSep: Math.max(0, t - EV.csmSep),
    sinceExt: Math.max(0, t - EV.lmExt),
    attached: {sic: t < EV.sicSep, ring: t < EV.ring, sii: t < EV.siiSep, sivb: t < EV.lmExt, lm: true, csm: true, les: t < EV.les, sla: t < EV.csmSep},
    frost: t < EV.liftoff ? 1 : Math.max(0, 1 - (t - EV.liftoff) / 70),
  };
}
