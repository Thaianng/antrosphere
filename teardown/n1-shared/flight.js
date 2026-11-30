// N1-L3: four flights on one model. The clock t = seconds from lift-off. Facts: teardown/n1-shared/FACTS.md §1e, §3, §5.
// Every flight is a point mass in the vertical plane over a flat Earth (113 s, under 70 km downrange: the curvature is
// below a percent), integrated at load. NK-15: 1,526 kN at sea level, Isp 297/318 s (vacuum 1,634 kN), 524 kg/s each
// [S/D]; lift-off 2,750 t [S]; drag C_D(M) on the 16.8 m base [E]. One number is fitted: the pitch at T+113 so that 7L's
// planned staging lands at ~2 km/s and 47.5 km (RSW, the only published mark) -> MÔ HÌNH, not the real steering.
// Each flight has its own engine story (who burns, who KORD shut, who failed), read straight from CH4/SID:
//  3L  21/02/1969 09:18:07 UTC: No. 12 + 24 shut at T+0.34 (false overspeed), fire in the tail from T+54.5, KORD shuts
//      all 28 at T+68.7; the rocket coasts up and falls.
//  5L  03/07/1969 20:18:32 UTC: No. 8's LOX pump bursts at T-0.25; KORD shuts 7, 19, 20, 21; the rest fail until only
//      No. 18 runs (T+12); ~200 m up it tips over and falls flat on pad 110P at T+23 [the schedule between is E].
//  6L  26/06/1971 23:15:08 UTC: all 30 burn; the merged plumes' eddy turns it about its axis (8 deg at T+14, ~60 deg at
//      T+50); the B/V lattice tears at T+48 and the top falls away; the 50 s inhibit lifts at T+50.1: all off.
//  7L  23/11/1972 06:11:55 UTC: all 30; the inner six off at T+94.5 as planned; No. 4's LOX pump bursts at T+106.93,
//      the tail explodes, telemetry ends at T+107.2; the escape tower pulls the LOK's descent module away [S CH4].
export const G0 = 9.80665;
const D2R = Math.PI / 180;
export const ENG = {Fsl: 1526e3, Fv: 1634e3, mdot: 524, Ae: (1634e3 - 1526e3) / 101325};
export const M0 = 2.75e6;
export const AREA = Math.PI * 8.4 * 8.4;
export const FLIGHTS = {
  '3L': {name: '3L', date: '21/02/1969', utc: [1969, 1, 21, 9, 18, 7], pad: '110P (PHẢI)', end: 92, sun: {el: 30.6, az: 205}, night: 0},
  '5L': {name: '5L', date: '03/07/1969', utc: [1969, 6, 3, 20, 18, 32], pad: '110P (PHẢI)', end: 30, sun: {el: -20.8, az: 350}, night: 1},
  '6L': {name: '6L', date: '26/06/1971', utc: [1971, 5, 26, 23, 15, 8], pad: '110L (TRÁI)', end: 58, sun: {el: -6.6, az: 50}, night: 0.75},
  '7L': {name: '7L', date: '23/11/1972', utc: [1972, 10, 23, 6, 11, 55], pad: '110L (TRÁI)', end: 118, sun: {el: 21.2, az: 160}, night: 0},
};
export const ORDER = ['3L', '5L', '6L', '7L'];
export const HEADING = 62.8; // launch azimuth to the 51.8 deg parking orbit from 46 N [D]
export const PLAN = {inner: 94.5, staging: 113}; // 7L [S CH4]

/** the engine story: status of No. n at t -> {k: thrust 0..1, s: 'ok' | 'off' (planned) | 'kord' | 'fail' | 'dead'} */
export function engineAt(fl, n, t) {
  const pre = t < -3 ? 0 : t < 0 ? 0.25 + 0.75 * ((t + 3) / 3) ** 2 : 1;
  const on = {k: pre, s: 'ok'};
  const off = (s, at, fade = 0.25) => (t < at ? on : {k: t < at + fade ? pre * (1 - (t - at) / fade) : 0, s});
  if (t < -3) return {k: 0, s: 'ok'};
  if (fl === '3L') {
    if (n === 12 || n === 24) return off('kord', 0.34);
    return off('kord', 68.7);
  }
  if (fl === '5L') {
    if (n === 8) return off('fail', -0.25, 0.05);
    if (n === 18) return off('dead', 23.0, 0.05);
    const kord = {7: 1.2, 19: 2.4, 20: 3.4, 21: 4.4};
    if (kord[n]) return off('kord', kord[n]);
    // the others fail one by one between 6.5 and 11.5 s [E: timed so the model falls on the pad at T+23 [S]; it then peaks
    // ~340 m, CH4 says ~200 m: the 1-D model has no tipping drag]
    const order = [9, 6, 10, 5, 11, 4, 22, 3, 23, 2, 25, 26, 1, 27, 28, 29, 30, 13, 17, 14, 16, 15, 24, 12];
    const i = order.indexOf(n);
    return off('fail', 6.5 + (5 * i) / (order.length - 1), 0.3);
  }
  if (fl === '6L') return off('kord', 50.1);
  // 7L
  if (n >= 25) return off('off', PLAN.inner, 0.4);
  if (n === 4) return off('fail', 106.93, 0.04);
  return off('dead', 107.2, 0.08);
}
/** all 30: [{k, s}] index n-1 */
export const enginesAt = (fl, t) => Array.from({length: 30}, (_, i) => engineAt(fl, i + 1, t));

export function atm(h) {
  const hh = Math.max(0, h);
  const rho = hh < 10000 ? 1.225 * Math.exp(-hh / 9000) : 0.4026 * Math.exp(-(hh - 10000) / 6600);
  const T = h < 11000 ? 288.15 - 0.0065 * h : h < 20000 ? 216.65 : 216.65 + 0.001 * (h - 20000);
  return {rho, p: 101325 * Math.exp(-hh / 7400), a: Math.sqrt(1.4 * 287 * Math.max(180, T))};
}
const cd = (M) => (M < 0.8 ? 0.3 : M < 1.1 ? 0.3 + (0.25 * (M - 0.8)) / 0.3 : Math.max(0.25, 0.55 - 0.1 * (M - 1.1)));
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

/** the pitch of the axis from the vertical (deg): vertical to 12 s, then a smooth turn reaching fit at T+113 [MÔ HÌNH] */
export const FIT = 83.8;
export const TILT_P = 0.8;
export const tiltAt = (fl, t, fit = FIT) => {
  if (fl === '5L') return t < 8 ? 0 : 90 * ((t - 8) / 15) ** 2.2; // tipping over onto the pad (E)
  if (t < 12) return 0;
  const u = (t - 12) / (PLAN.staging - 12);
  return fit * Math.pow(Math.max(0, u), TILT_P);
};
/** roll about the long axis (deg): 6L's eddy torque (8 deg at T+14, ~60 at T+50 [S CH4]); 7L's new roll engines hold it */
export const rollAt = (fl, t) => (fl === '6L' && t > 0 ? 60 * Math.pow(Math.min(t, 50.1) / 50.1, 1.6) + (t > 50.1 ? 3 * (t - 50.1) : 0) : 0);

/** integrate one flight: rows [t, x, h, v, gamma(deg), m, F, acc_g, q, mach, n_eff, vx, vy] */
export function simulate(fl, fit = FIT, DT = 0.02) {
  const end = FLIGHTS[fl].end;
  let x = 0, h = 0, vx = 0, vy = 0, m = M0, t = -3;
  const rows = [];
  let next = -3;
  let landed = false;
  while (t <= end + 1e-9) {
    const A = atm(h);
    const v = Math.hypot(vx, vy);
    const mach = v / A.a;
    const q = 0.5 * A.rho * v * v;
    const E = enginesAt(fl, t);
    let n = 0;
    for (const e of E) n += e.k;
    // 7L: when the tail goes at T+107 the stack stops being a rocket; 6L: the top tears off at 48 (mass drops)
    const F = t > 0 ? n * (ENG.Fv - A.p * ENG.Ae) : 0;
    const mdot = n * ENG.mdot;
    const tilt = tiltAt(fl, t, fit) * D2R;
    const D = q * cd(mach) * AREA;
    const ux = v > 0.5 ? vx / v : Math.sin(tilt);
    const uy = v > 0.5 ? vy / v : Math.cos(tilt);
    const onPad = t < 0 || landed || (h <= 0 && F * Math.cos(tilt) < m * G0 && vy <= 0);
    let ax = 0, ay = 0;
    if (!onPad) {
      ax = (F * Math.sin(tilt) - D * ux) / m;
      ay = (F * Math.cos(tilt) - D * uy) / m - G0 * (6371e3 / (6371e3 + h)) ** 2;
    }
    const acc = onPad ? 1 : Math.hypot(ax, ay + G0) / G0;
    if (t >= next - 1e-9) {
      rows.push([t, x, h, v, Math.atan2(vy, Math.max(1e-6, vx)) / D2R, m, F, acc, q, mach, n, vx, vy]);
      next += 0.1;
    }
    if (!onPad) {
      vx += ax * DT;
      vy += ay * DT;
      x += vx * DT;
      h += vy * DT;
      if (h < 0 && t > 2) {
        h = 0;
        landed = true;
        vx = vy = 0;
      }
    } else if (h < 0) h = 0;
    m -= mdot * DT;
    if (fl === '6L' && t >= 48 && t < 48 + DT) m -= 9.0e5; // Block V + L3 gone [E: ~90 t L3 + ~190 t V + B's residual: the
    // number only bends the last 2 s of the plot]
    t += DT;
  }
  return rows;
}
export const SIM = Object.fromEntries(ORDER.map((f) => [f, simulate(f)]));
const rowAt = (fl, t) => {
  const R = SIM[fl];
  const i = Math.min(R.length - 2, Math.max(0, Math.floor((t + 3) / 0.1)));
  const a = R[i];
  const b = R[i + 1];
  const k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  return a.map((v, j) => v + (b[j] - v) * k);
};
/** what happened, per flight: [t, key, label (screen, Vietnamese)] */
export const EVENTS = {
  '3L': [[0, 'lift', 'RỜI BỆ'], [0.34, 'kord12', 'KORD TẮT SỐ 12 + 24'], [23, 'leak', 'ỐNG 2 MM VỠ'], [54.5, 'fire', 'CHÁY Ở ĐUÔI'], [68.7, 'allOff', 'KORD TẮT CẢ 28']],
  '5L': [[-0.25, 'pump8', 'BƠM SỐ 8 NỔ'], [0, 'lift', 'RỜI BỆ'], [12, 'only18', 'CHỈ CÒN SỐ 18'], [14.5, 'sas', 'THÁP THOÁT HIỂM'], [23, 'pad', 'RƠI XUỐNG BỆ']],
  '6L': [[0, 'lift', 'RỜI BỆ · ĐỦ 30'], [14, 'roll8', 'XOAY > 8°'], [48, 'break', 'GÃY Ở GIÀN B/V'], [50.1, 'allOff', 'TẮT CẢ 30']],
  '7L': [[0, 'lift', 'RỜI BỆ · ĐỦ 30'], [PLAN.inner, 'inner', 'TẮT 6 MÁY GIỮA'], [106.93, 'pump4', 'BƠM SỐ 4 NỔ'], [107.2, 'boom', 'MẤT TÍN HIỆU'], [PLAN.staging, 'staging', 'DỰ KIẾN TÁCH TẦNG']],
};
export const T_FAIL = {'3L': 68.7, '5L': 23.0, '6L': 48.0, '7L': 106.93};
/** the escape tower fires (the LOK/L1 descent module pulled clear) [S]: 3L after 68.7, 5L at 14.5, 7L ~T+110 */
export const T_SAS = {'3L': 70.5, '5L': 14.5, '6L': null, '7L': 110};
/** the big fireball: 5L on the pad, 7L in the tail; 6L's top falling apart; 3L none in the film's span */
export const T_BOOM = {'3L': null, '5L': 23.0, '6L': 48.0, '7L': 107.0};

/** the state at t; the console and the poses read only this */
export function stateAt(fl, t) {
  const F = FLIGHTS[fl];
  const tt = Math.min(F.end, Math.max(-10, t));
  const r = rowAt(fl, Math.max(-3, tt));
  const E = enginesAt(fl, tt);
  const nOn = E.filter((e) => e.k > 0.5).length;
  const sinceBoom = T_BOOM[fl] === null ? -1 : tt - T_BOOM[fl];
  const sas = T_SAS[fl] === null ? -1 : tt - T_SAS[fl];
  const ev = EVENTS[fl].filter((e) => e[0] <= tt).pop();
  const d = new Date(Date.UTC(...F.utc) + tt * 1000);
  const p2 = (n) => String(n).padStart(2, '0');
  const hms = (dd, off = 0) => {
    const s = (((dd.getUTCHours() + off) % 24) + 24) % 24;
    return `${p2(s)}:${p2(dd.getUTCMinutes())}:${p2(dd.getUTCSeconds())}`;
  };
  return {
    fl, t: tt, x: r[1], h: r[2], v: r[3], gamma: r[4], m: r[5], F: r[6], acc: r[7], q: r[8], mach: r[9], n: r[10],
    tilt: tiltAt(fl, tt), roll: rollAt(fl, tt), engines: E, nOn,
    lifted: tt > 0, sinceBoom, sas, broken: fl === '6L' ? tt - 48 : -1,
    tailFire: fl === '3L' ? (tt > 54.5 ? Math.min(1, (tt - 54.5) / 4) : 0) : fl === '5L' ? (tt > -0.25 ? 1 : 0) : 0,
    phase: ev ? ev[2] : 'ĐẾM NGƯỢC',
    clock: `T${tt < 0 ? '−' : '+'}${Math.abs(tt).toFixed(1).replace('.', ',')} S`,
    utc: `${hms(d)} UTC`, msk: `${hms(d, 3)} GIỜ MOSKVA`, hn: `${hms(d, 7)} HÀ NỘI`,
    night: F.night, sun: F.sun,
  };
}
