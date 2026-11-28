// The Titan IIIE-Centaur TC-7 (Voyager 2, 20 Aug 1977) as a function of one number: t, seconds from SRM ignition.
// The event times are the flight's own marks (JPL 83-53 Table 3-1); thrust, propellant, Isp and burn times are from
// the TC-6/TC-7 flight data report (FACTS.md). Altitude and speed are not published per event, so they come from a
// planar point-mass flight integrated once at load with those numbers: gravity, an exponential atmosphere, a gravity
// turn after a pitch kick, then linear pitch steering tuned so the first Centaur burn ends in the real 167 km parking
// orbit. The panels call that a model. After the module is dropped Voyager 2 opens its booms, from the same function
// as the Voyager pages (voyager-shared/mission.js deployAt, illustrative order). No three.js here.
import {deployAt, deployPhase} from '../voyager-shared/mission.js';

export const G0 = 9.80665;
const MU = 3.986004418e14;
const RE = 6378137;
const LAT = 28.53 * (Math.PI / 180);
const AZ = 95 * (Math.PI / 180); // flight azimuth (TC-6 flew 92°; the window allowed 92-108°)
export const V_ROT = 465.1 * Math.cos(LAT) * Math.sin(AZ); // the Earth's spin along the track at Cape Canaveral, m/s

// ------------------------------------------------------------ the stack, heights above the Stage I nozzle exits (m)
export const R = {
  height: 48.53,
  core: 3.05,
  // UA1205 solid motors
  srmD: 3.05,
  srmX: 3.25, // axis to axis from the core: the two sit almost touching it ("slightly more than 30 ft across")
  srmTop: 26.06,
  srmAftSkirt: [0.9, 2.4],
  srmAft: [2.4, 4.03], // aft closure (64 in)
  srmSeg: 3.048, // five 10 ft segments
  srmFwd: [19.27, 21.68], // forward closure (95 in)
  srmNozzle: {exit: 2.5, len: 2.5, cant: 6},
  srmTVC: {d: 1.07, from: 3.2, to: 9.9},
  // Titan core
  s1Eng: [0, 3.4], // two LR87 chambers, exit ~1.14 m each
  s1Fuel: [3.4, 11.16],
  s1Ox: [11.16, 19.26],
  s1Inter: [19.26, 22.25],
  s2Aft: [22.25, 23.1],
  s2Fuel: [23.1, 25.76],
  s2Ox: [25.76, 28.6],
  s2Fwd: [28.6, 29.35],
  s2Nozzle: {exit: 1.6, top: 22.6, bottom: 19.9},
  // Centaur D-1T and its interstage adapter (the ISA stays with the Titan)
  isa: [29.35, 32.24],
  cLox: [32.24, 34.0],
  cLh2: [34.0, 37.2],
  cTop: [37.2, 38.55], // equipment module + stub adapter
  rl10: {exit: 1.0, len: 1.78, top: 31.9, x: 0.6},
  // Centaur Standard Shroud, tip down (FDR6 Fig 3-5)
  cssD: 4.27,
  cssBoattail: [30.67, 31.41],
  cssSkirt: [31.41, 32.24],
  cssTank: [32.24, 37.76],
  cssEquip: [37.76, 39.15],
  cssPayload: [39.15, 43.4],
  cssNose: [43.4, 48.53],
  // Voyager: the adapter cone (1.6 -> 1.0 m, 0.71 m tall) on the Centaur, the spacecraft on top
  adapter: [38.55, 39.26],
};

// ------------------------------------------------------------ TC-7's marks, s from SRM ignition
export const EV = {
  liftoff: 0.25,
  s1Ign: 110.7,
  srmSep: 121.9,
  s1Off: 254.8,
  s2Ign: 255.3,
  s1Sep: 255.1,
  cssSep: 267.0,
  s2Off: 462.7,
  tcSep: 468.4,
  mes1: 480.0,
  meco1: 580.6,
  mes2: 3150,
  meco2: 3488,
  scSep: 3657.7,
  pmIgn: 3674,
  pmOff: 3716,
  pmSep: 4397,
};
export const T_END = 6 * 3600;

// the milestones the console shows, in order
export const EVENTS = [
  {t: 0, key: 'liftoff', name: 'RỜI BỆ', long: 'Hai tầng đẩy rắn đốt, rời bệ LC-41'},
  {t: EV.s1Ign, key: 's1Ign', name: 'TẦNG 1', long: 'Tầng 1 khởi động trên không khi tầng đẩy rắn yếu dần'},
  {t: EV.srmSep, key: 'srmSep', name: 'BỎ ĐẨY RẮN', long: '16 tên lửa nhỏ đẩy hai tầng đẩy rắn ra xa'},
  {t: EV.s2Ign, key: 's2Ign', name: 'TẦNG 2', long: 'Tầng 2 đốt ngay trong khoang nối rồi tách tầng 1'},
  {t: EV.cssSep, key: 'cssSep', name: 'BỎ CHỤP MŨI', long: 'Hai nửa chụp mũi bật ra ở độ cao không còn khí quyển'},
  {t: EV.tcSep, key: 'tcSep', name: 'TÁCH TITAN', long: 'Titan rời đi, Centaur một mình mang Voyager'},
  {t: EV.mes1, key: 'mes1', name: 'CENTAUR 1', long: 'Centaur đốt lần 1: hydro lỏng + oxy lỏng'},
  {t: EV.meco1, key: 'meco1', name: 'QUỸ ĐẠO CHỜ', long: 'Tắt máy: quỹ đạo chờ tròn 167 km'},
  {t: EV.mes2, key: 'mes2', name: 'CENTAUR 2', long: 'Đốt lần 2 gần 6 phút: thoát khỏi Trái Đất'},
  {t: EV.scSep, key: 'scSep', name: 'TÁCH VOYAGER', long: 'Voyager và mô-đun đẩy rời Centaur'},
  {t: EV.pmIgn, key: 'pmIgn', name: 'MÔ-ĐUN ĐẨY', long: 'Động cơ rắn TE-M-364-4 đốt 42 giây, thêm 1,9 km/s'},
  {t: EV.pmSep, key: 'pmSep', name: 'BỎ MÔ-ĐUN', long: 'Bỏ mô-đun đẩy: Voyager 2 lên đường tới Sao Mộc'},
  {t: 1.4 * 3600, key: 'booms', name: 'MỞ CẦN', long: 'Cần RTG, cần khoa học, cần từ kế 13 m lần lượt mở ra'},
  {t: 5.3 * 3600, key: 'ready', name: 'SẴN SÀNG', long: 'Mở khoá bệ quét: Voyager 2 sẵn sàng hành trình'},
];

// ------------------------------------------------------------ propulsion (SI): thrust, mass flow, masses
const LB = 0.45359237;
const LBF = 4.4482216;
const SRM = {prop: 419300 * LB, inert: 36000, burn: 117, tail: 8}; // per motor; 190 t of PBAN in five segments
const S1 = {prop: 257884 * LB, inert: 15000 * LB, F: 520000 * LBF, on: EV.s1Ign, off: EV.s1Off};
const S2 = {prop: 66947 * LB, inert: 6000 * LB + 600, F: 101000 * LBF, on: EV.s2Ign, off: EV.s2Off}; // + ISA
const CEN = {prop: 31073 * LB, inert: 4400 * LB, F: 2 * 15000 * LBF, isp: 441.4};
let CSS = 3500; // ! not found in the primary documents: tuned with the steering (STEER[3]) inside 2.5-6 t
const PM = {prop: 1060, total: 1220, F: 14346 * LBF};
const MM = 825; // the Voyager mission module, with hydrazine
const ADAPTER = 47.2;
// SRM thrust shape: 1.2 Mlbf at ignition, regressive to ~0.82 Mlbf, tail-off; scaled to burn exactly its propellant
const srmShape = (t) => (t < 0 ? 0 : t < SRM.burn ? 1 - 0.32 * (t / SRM.burn) : t < SRM.burn + SRM.tail ? 0.68 * (1 - (t - SRM.burn) / SRM.tail) : 0);
const SRM_F0 = 1.2e6 * LBF;
const SRM_SHAPE_INT = SRM.burn * (1 - 0.16) + 0.68 * 0.5 * SRM.tail;
const SRM_MDOT0 = SRM.prop / SRM_SHAPE_INT; // kg/s at shape 1
const centaurOn = (t) => (t >= EV.mes1 && t < EV.meco1) || (t >= EV.mes2 && t < EV.meco2);
const CEN_MDOT = CEN.F / (CEN.isp * G0);
const PM_MDOT = PM.prop / (EV.pmOff - EV.pmIgn);

/** propellant burnt so far by each element, kg (closed form) */
export function burnt(t) {
  // SRM: integral of the shape
  const tb = Math.min(t, SRM.burn);
  let srm = tb > 0 ? SRM_MDOT0 * (tb - (0.16 * tb * tb) / SRM.burn) : 0;
  if (t > SRM.burn) {
    const u = Math.min(t - SRM.burn, SRM.tail);
    srm += SRM_MDOT0 * 0.68 * (u - (u * u) / (2 * SRM.tail));
  }
  const lin = (on, off, p) => (p * Math.min(Math.max(t - on, 0), off - on)) / (off - on);
  const c1 = CEN_MDOT * (Math.min(Math.max(t - EV.mes1, 0), EV.meco1 - EV.mes1) + Math.min(Math.max(t - EV.mes2, 0), EV.meco2 - EV.mes2));
  return {srm: Math.min(SRM.prop, srm), s1: lin(S1.on, S1.off, S1.prop), s2: lin(S2.on, S2.off, S2.prop), cen: c1, pm: lin(EV.pmIgn, EV.pmOff, PM.prop)};
}
/** the mass of what is still flying together (after spacecraft separation: the spacecraft) */
export function massAt(t) {
  const b = burnt(t);
  let m = MM + PM.total - b.pm;
  if (t >= EV.pmSep) return MM;
  if (t >= EV.scSep) return m;
  m += ADAPTER + CEN.inert + CEN.prop - b.cen;
  if (t < EV.tcSep) m += S2.inert + S2.prop - b.s2;
  if (t < EV.cssSep) m += CSS;
  if (t < EV.s1Sep) m += S1.inert + S1.prop - b.s1;
  if (t < EV.srmSep) m += 2 * (SRM.inert + SRM.prop - b.srm);
  return m;
}
/** thrust (N) of everything burning, with the nozzle back-pressure loss at low altitude for the liquids */
export function thrustAt(t, pa = 0) {
  const loss = pa / 101325;
  let F = 0;
  if (t < EV.srmSep) F += 2 * SRM_F0 * srmShape(t) * (1 - 0.06 * loss);
  if (t >= S1.on && t < S1.off) F += S1.F * (1 - 0.13 * loss);
  if (t >= S2.on && t < S2.off) F += S2.F;
  if (centaurOn(t)) F += CEN.F;
  if (t >= EV.pmIgn && t < EV.pmOff) F += PM.F;
  return F;
}
const mdotAt = (t) => {
  let md = 0;
  if (t < EV.srmSep) md += 2 * SRM_MDOT0 * srmShape(t);
  if (t >= S1.on && t < S1.off) md += S1.prop / (S1.off - S1.on);
  if (t >= S2.on && t < S2.off) md += S2.prop / (S2.off - S2.on);
  if (centaurOn(t)) md += CEN_MDOT;
  if (t >= EV.pmIgn && t < EV.pmOff) md += PM_MDOT;
  return md;
};
void mdotAt;

// ------------------------------------------------------------ the flight, integrated once
const atm = (h) => {
  const rho = 1.225 * Math.exp(-Math.max(0, h) / 7200);
  return {rho, p: 101325 * Math.exp(-Math.max(0, h) / 7200)};
};
const AREA = (t) => (t < EV.srmSep ? 3 * Math.PI * 1.525 ** 2 : t < EV.cssSep ? Math.PI * 2.135 ** 2 : Math.PI * 1.525 ** 2);
const CD = 0.55;
/** steering: [pitch kick deg, pitch above horizontal at Stage II ignition deg, its rate deg/s, shroud mass kg] */
export const STEER = [13.3754, 44.2288, -0.1862, 5654]; // tuned: MECO-1 at 167.0 km, flight-path 0°, 7.804 km/s (circular)

/**
 * Planar flight around a round, non-rotating-frame Earth (the spin is the initial horizontal speed).
 * State: r, theta (downrange angle), vr, vt (inertial). Returns tables every DT seconds.
 */
export function simulate(steer = STEER, tEnd = T_END, DT = 0.5) {
  const [kick, th0, thr, css] = steer;
  CSS = css;
  const n = Math.floor(tEnd / DT) + 1;
  const tab = {DT, n, h: new Float32Array(n), v: new Float32Array(n), vrel: new Float32Array(n), gam: new Float32Array(n), x: new Float32Array(n), m: new Float32Array(n), F: new Float32Array(n), q: new Float32Array(n)};
  let r = RE;
  let th = 0;
  let vr = 0;
  let vt = V_ROT;
  const deriv = (t, s) => {
    const [r_, , vr_, vt_] = s;
    const h = r_ - RE;
    const {rho, p} = atm(h);
    // air-relative velocity (the air turns with the Earth)
    const ar = vr_;
    const at = vt_ - V_ROT * (r_ / RE);
    const va = Math.hypot(ar, at);
    const m = massAt(t);
    const F = thrustAt(t, p);
    // thrust direction: pitch angle above the local horizontal
    let pitch;
    if (t < 10) pitch = Math.PI / 2;
    else if (t < 20) pitch = Math.PI / 2 - (kick * Math.PI) / 180 * ((t - 10) / 10);
    else if (t < EV.s2Ign) pitch = va > 1 ? Math.atan2(ar, at) : Math.PI / 2;
    else if (t < EV.meco1 + 1) pitch = ((th0 + thr * (t - EV.s2Ign)) * Math.PI) / 180;
    else pitch = Math.atan2(vr_, vt_); // prograde
    if (t < 20 && t >= 10) pitch = Math.min(pitch, Math.PI / 2);
    const D = 0.5 * rho * va * va * CD * AREA(t);
    const g = MU / (r_ * r_);
    const ax = (F * Math.sin(pitch) - (va > 1e-3 ? (D * ar) / va : 0)) / m;
    const ay = (F * Math.cos(pitch) - (va > 1e-3 ? (D * at) / va : 0)) / m;
    // polar: r'' = ar + vt^2/r - g ; vt' = at - vr vt / r
    return [vr_, vt_ / r_, ax + (vt_ * vt_) / r_ - g, ay - (vr_ * vt_) / r_, 0.5 * rho * va * va, F];
  };
  let t = 0;
  const h0 = 0.05;
  let k = 0;
  const record = () => {
    const d = deriv(t, [r, th, vr, vt]);
    tab.h[k] = r - RE;
    tab.v[k] = Math.hypot(vr, vt);
    tab.vrel[k] = Math.hypot(vr, vt - V_ROT * (r / RE));
    tab.gam[k] = Math.atan2(vr, vt);
    tab.x[k] = th * RE;
    tab.m[k] = massAt(t);
    tab.F[k] = d[5];
    tab.q[k] = d[4];
    k++;
  };
  record();
  while (k < n) {
    const tNext = k * DT;
    while (t < tNext - 1e-9) {
      // the pad holds the stack until the thrust beats the weight
      const step = Math.min(h0, tNext - t);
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
/** height of the pad above the model's sea level, and where the launch stand's top sits in the rocket frame (the solid
 * motors' aft skirts stand on it) */
export const H0 = TAB.h[0];
export const PAD_LIFT = R.srmAftSkirt[0];
const lerpTab = (arr, t) => {
  const u = Math.min(TAB.n - 1.0001, Math.max(0, t / TAB.DT));
  const i = Math.floor(u);
  return arr[i] + (arr[i + 1] - arr[i]) * (u - i);
};

// ------------------------------------------------------------ the console's clock scale: the ascent gets most of the bar
const SEG = [
  [0, 0],
  [620, 0.5],
  [3100, 0.57],
  [4500, 0.74],
  [T_END, 1],
];
export const uOfT = (t) => {
  for (let i = 0; i < SEG.length - 1; i++) if (t <= SEG[i + 1][0]) return SEG[i][1] + ((SEG[i + 1][1] - SEG[i][1]) * (Math.max(0, t) - SEG[i][0])) / (SEG[i + 1][0] - SEG[i][0]);
  return 1;
};
export const tOfU = (u) => {
  for (let i = 0; i < SEG.length - 1; i++) if (u <= SEG[i + 1][1]) return SEG[i][0] + ((SEG[i + 1][0] - SEG[i][0]) * (Math.max(0, u) - SEG[i][1])) / (SEG[i + 1][1] - SEG[i][1]);
  return T_END;
};

// ------------------------------------------------------------ the phase line
const PHASE = [
  [0, 'HAI TẦNG ĐẨY RẮN ĐANG ĐỐT'],
  [EV.s1Ign, 'TẦNG 1 KHỞI ĐỘNG TRÊN KHÔNG'],
  [EV.srmSep, 'BỎ HAI TẦNG ĐẨY RẮN'],
  [EV.srmSep + 8, 'TẦNG 1 ĐANG ĐỐT: AEROZINE-50 + N₂O₄'],
  [EV.s1Sep, 'TÁCH TẦNG 1 · TẦNG 2 KHỞI ĐỘNG'],
  [EV.cssSep, 'BỎ CHỤP MŨI'],
  [EV.cssSep + 8, 'TẦNG 2 ĐANG ĐỐT'],
  [EV.s2Off, 'TẮT TẦNG 2 · TÁCH TITAN'],
  [EV.mes1, 'CENTAUR ĐỐT LẦN 1: HYDRO + OXY LỎNG'],
  [EV.meco1, 'TRÊN QUỸ ĐẠO CHỜ 167 KM · BAY TRÔI 43 PHÚT'],
  [EV.mes2, 'CENTAUR ĐỐT LẦN 2: THOÁT KHỎI TRÁI ĐẤT'],
  [EV.meco2, 'TẮT CENTAUR · CHUẨN BỊ TÁCH'],
  [EV.scSep, 'VOYAGER RỜI CENTAUR'],
  [EV.pmIgn, 'MÔ-ĐUN ĐẨY ĐỐT 42 GIÂY'],
  [EV.pmOff, 'TRÊN ĐƯỜNG TỚI SAO MỘC'],
  [EV.pmSep, 'BỎ MÔ-ĐUN ĐẨY · VOYAGER 2 TỰ BAY'],
];
export const phaseAt = (t) => (t > EV.pmSep + 60 ? deployPhase(t / 86400) : PHASE.filter(([a]) => a <= t).pop()[1]);

// ------------------------------------------------------------ what is on, what is left, where the pieces are
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const since = (t, a, dur) => clamp01((t - a) / dur);
export function stateAt(t) {
  const b = burnt(t);
  const h = lerpTab(TAB.h, t);
  const v = lerpTab(TAB.v, t);
  const m = massAt(t);
  const F = thrustAt(t, atm(h).p);
  const ign = (on, off, ramp = 0.6) => (t < on || t >= off ? 0 : Math.min(1, (t - on) / ramp, (off - t) / 0.4));
  const hh = Math.floor(t / 3600);
  const mm = Math.floor((t - hh * 3600) / 60);
  const sc = Math.floor(t - hh * 3600 - mm * 60);
  const two = (n) => String(n).padStart(2, '0');
  return {
    t,
    clock: hh ? `T + ${hh}:${two(mm)}:${two(sc)}` : `T + ${two(mm)}:${two(sc)}`,
    phase: phaseAt(t),
    h,
    v,
    vrel: lerpTab(TAB.vrel, t),
    x: lerpTab(TAB.x, t),
    gam: lerpTab(TAB.gam, t),
    q: lerpTab(TAB.q, t),
    m,
    F,
    acc: F / m / G0,
    // propellant left, 0..1
    left: {srm: 1 - b.srm / SRM.prop, s1: 1 - b.s1 / S1.prop, s2: 1 - b.s2 / S2.prop, cen: 1 - b.cen / CEN.prop, pm: 1 - b.pm / PM.prop},
    // engines, 0..1 (flame strength)
    burn: {
      srm: t < EV.srmSep ? Math.min(1, t / 0.4) * srmShape(t) : 0,
      s1: ign(S1.on, S1.off),
      s2: ign(S2.on, S2.off),
      cen: Math.max(ign(EV.mes1, EV.meco1), ign(EV.mes2, EV.meco2)),
      pm: ign(EV.pmIgn, EV.pmOff, 0.3),
    },
    // the pieces leaving: seconds since and 0..1 progress over their first seconds
    sep: {
      srm: t < EV.srmSep ? 0 : t - EV.srmSep,
      s1: t < EV.s1Sep ? 0 : t - EV.s1Sep,
      css: t < EV.cssSep ? 0 : t - EV.cssSep,
      titan: t < EV.tcSep ? 0 : t - EV.tcSep,
      sc: t < EV.scSep ? 0 : t - EV.scSep,
      pm: t < EV.pmSep ? 0 : t - EV.pmSep,
    },
    sepK: {srm: since(t, EV.srmSep, 14), s1: since(t, EV.s1Sep, 10), css: since(t, EV.cssSep, 8), titan: since(t, EV.tcSep, 10), sc: since(t, EV.scSep, 60), pm: since(t, EV.pmSep, 60)},
    // which pieces are still in the stack (for the camera and the parts buttons)
    attached: {srm: t < EV.srmSep, s1: t < EV.s1Sep, s2: t < EV.tcSep, css: t < EV.cssSep, centaur: t < EV.scSep, voyager: true},
    // Voyager's booms after the module is gone (illustrative order, as on the Voyager pages)
    deploy: deployAt(t / 86400),
  };
}
