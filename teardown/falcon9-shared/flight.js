// Falcon 9 B1069.8, Starlink Group 5-12 (23 Jun 2023), as functions of one number: t, seconds from liftoff
// (T+0 = 15:35:10 UTC). The booster's speed and altitude are the SpaceX webcast's own Stage 1 readout, read once per
// second (FACTS.md §3–§5, tag [WC]); the second stage's are its own readout at the few points kept (§8) with a smooth
// model between. Engine counts in the entry and landing burns are derived from the measured deceleration (3 and 1,
// FACTS §4 [D]). The downrange track is integrated from speed and climb rate and scaled to the 640 km of the landing
// record [LL2]; the pitch is the flight-path angle. Everything else (propellant left, the flip's timing, the legs'
// and fins' seconds) is a model and the panels say so. No three.js here.

export const T0_UTC = Date.UTC(2023, 5, 23, 15, 35, 10);
const KMH = 1 / 3.6;
const mmss = (m, s) => m * 60 + s;
const D2R = Math.PI / 180;

// ------------------------------------------------------------ the marks (s from liftoff)
export const EV = {
  teRetract: -270, // strongback retract [S] on the webcast arc, time [E] (T−4 to −5 min)
  startup: -60, // the flight computers take the count [S]
  ign: -3, // engine ignition [E] (TEA-TEB, not resolved at 1 fps)
  liftoff: 0, // hold-down release [S]
  maxq: mmss(1, 7), // [D] q ≈ 32 kPa
  meco: mmss(2, 31), // [S]
  sep: 154.5, // [S] caption at 2:36 → 2:34–2:35
  s2ign: mmss(2, 42), // [S]
  fins: 164, // grid fins out: already deployed at 2:54 [S], instant [M]
  flip: 168, // cold-gas flip to engines first [M]
  fairing: 180, // fairing separation "shortly after MECO" [S] arc, second [E]
  apo: mmss(4, 24), // 118 km [S]
  entry: mmss(6, 18), // entry burn, 3 engines [S]/[D]
  entryOff: mmss(6, 34),
  freeze: mmss(7, 3), // the webcast's telemetry freeze 7:03–7:09 [S]
  maxg: mmss(7, 14), // ~6.5 g in the thick air [D]
  subsonic: mmss(7, 38), // [D]
  land: mmss(8, 7), // landing burn, 1 engine [S]/[D]
  legs: mmss(8, 22), // legs swing out [S] (frames), ~2.5 s [E]
  touch: mmss(8, 28), // touchdown [S] ±1 s
  s1Safe: mmss(8, 34), // deck view: the booster standing in its steam [S]
  seco: mmss(9, 0), // SECO-1 shortly before 9:12 [S] arc, second [E]
};
export const T_START = -12;
export const T_END = EV.touch + 30;
export const DOWNRANGE = 640e3; // [LL2] ("~640 km")

// ------------------------------------------------------------ the webcast readouts [t, km/h, km] (FACTS §5)
const S1 = [
  [-12, 0, 0], [0, 0, 0], [2, 5, 0], [5, 31, 0.0], [10, 114, 0.1], [20, 277, 0.6], [30, 480, 1.7], [40, 722, 3.2], [50, 1018, 5.6],
  [60, 1256, 8.5], [67, 1502, 10.8], [70, 1614, 11.8], [80, 2053, 15.9], [90, 2588, 20.3], [100, 3231, 25.4], [110, 3982, 31.1],
  [120, 4861, 37.6], [130, 5862, 45.1], [140, 7014, 53.5], [151, 8181, 64.0], [155, 8091, 69.2], [165, 7974, 76.7], [174, 7855, 84.4],
  [180, 7791, 88.5], [195, 7634, 98.3], [210, 7499, 106], [225, 7408, 112], [240, 7338, 116], [264, 7300, 118], [285, 7332, 116],
  [300, 7393, 113], [315, 7486, 107], [330, 7608, 99.9], [345, 7760, 90.4], [360, 7938, 79.0], [370, 8086, 69.4], [377, 8170, 63.7],
  [380, 8093, 60.9], [385, 7477, 56.0], [390, 6650, 51.4], [395, 6074, 47.4], [400, 6130, 43.4], [405, 6174, 38.4], [407, 6178, 36.5],
  [410, 6173, 34.7], [415, 6096, 30.2], [420, 5863, 25.6],
  // 7:03–7:09 the readout froze; the curve passes straight through to the next live value
  [430, 4698, 18.2], [435, 3247, 13.5], [440, 2403, 11.3], [450, 1550, 9.1], [458, 1214, 7.5], [460, 1166, 7.2], [470, 1016, 5.1],
  [480, 919, 3.2], [485, 873, 2.2], [487, 851, 1.8],
  // the landing burn: speeds only, the height below comes from integrating them back up from the deck
  [490, 716, null], [495, 476, null], [500, 232, null], [503, 129, null], [505, 40, null], [506, 15, null], [507, 6, null], [508, 0.5, null],
  [509, 0, null], [T_END + 5, 0, null],
];
// the second stage: the readout at separation, at the booster's touchdown and near SECO-1 (§8); between, a model
const S2 = [
  [154.5, 8091, 69.2], [175, 9000, 86], [240, 11500, 118], [330, 15200, 140], [420, 19600, 150], [508, 25230, 152], [552, 27067, 151], [T_END + 5, 27100, 151],
];

// ------------------------------------------------------------ monotone cubic interpolation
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
      const w2 = xs[i + 1] - xs[i] + 2 * (xs[i] - xs[i - 1]);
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
    const u = (x - xs[lo]) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[lo] + (u3 - 2 * u2 + u) * h * d[lo] + (-2 * u3 + 3 * u2) * ys[hi] + (u3 - u2) * h * d[hi];
  };
}
const smooth01 = (u) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};
const bV = pchip(S1.map((r) => r[0]), S1.map((r) => r[1] * KMH));
const sV = pchip(S2.map((r) => r[0]), S2.map((r) => r[1] * KMH));
const sH = pchip(S2.map((r) => r[0]), S2.map((r) => r[2] * 1000));

// ------------------------------------------------------------ the booster's track, tabulated once
// The deck: the booster stands on its legs with the engine exits LANDED_Y above the deck [M] (falcon9.mjs geometry).
export const LANDED_Y = 2.0;
const DT = 0.05;
const NB = Math.round((T_END + 10 - T_START) / DT) + 1;
export const BT = {h: new Float64Array(NB), x: new Float64Array(NB), v: new Float64Array(NB), dh: new Float64Array(NB), vx: new Float64Array(NB)};
{
  const AH = S1.filter((r) => r[2] !== null && r[0] >= 10);
  const hFit = pchip([0, 2, 5, ...AH.map((r) => r[0])], [0, 0, 0, ...AH.map((r) => r[2] * 1000)]);
  // the first seconds: the speed integrated straight up (the 0.1 km steps are too coarse)
  const early = [];
  let h = 0;
  for (let t = 0; t <= 20 + 1e-9; t += DT) {
    early.push(h);
    h += bV(t + DT / 2) * DT;
  }
  const hEarly = (t) => early[Math.min(early.length - 1, Math.max(0, Math.round(t / DT)))];
  // the landing: the path speed integrated back up from the deck, the path vertical in the last 20 s [M]
  const land = [];
  let hl = LANDED_Y;
  for (let t = EV.touch; t >= EV.land - 8 - 1e-9; t -= DT) {
    land.push([t, hl]);
    hl += bV(t - DT / 2) * DT * (t > EV.land ? 1 : 0.9);
  }
  land.reverse();
  const hLand = (t) => land[Math.min(land.length - 1, Math.max(0, Math.round((t - land[0][0]) / DT)))][1];
  for (let i = 0; i < NB; i++) {
    const t = T_START + i * DT;
    let hh;
    if (t < 0) hh = 0;
    else if (t < 14) hh = hEarly(t);
    else if (t < 20) hh = hEarly(t) + (hFit(t) - hEarly(t)) * smooth01((t - 14) / 6);
    else if (t < EV.land - 8) hh = hFit(t);
    else if (t < EV.land) hh = hFit(t) + (hLand(t) - hFit(t)) * smooth01((t - (EV.land - 8)) / 8);
    else if (t < EV.touch) hh = hLand(t);
    else hh = LANDED_Y;
    BT.h[i] = hh;
    BT.v[i] = t < EV.touch ? bV(t) : 0;
  }
  for (let i = 0; i < NB; i++) {
    const a = Math.max(0, i - 6);
    const b = Math.min(NB - 1, i + 6);
    BT.dh[i] = (BT.h[b] - BT.h[a]) / ((b - a) * DT);
  }
  // the horizontal speed sqrt(v² − ḣ²); the last 20 s vertical [M]
  for (let i = 0; i < NB; i++) {
    const t = T_START + i * DT;
    const vh = Math.sqrt(Math.max(0, BT.v[i] ** 2 - BT.dh[i] ** 2));
    BT.vx[i] = t > EV.touch ? 0 : vh * (1 - smooth01((t - (EV.land - 4)) / 16));
  }
  let x = 0;
  const xs = new Float64Array(NB);
  for (let i = 1; i < NB; i++) {
    x += 0.5 * (BT.vx[i] + BT.vx[i - 1]) * DT;
    xs[i] = x;
  }
  const iT = Math.round((EV.touch - T_START) / DT);
  BT.raw = xs[iT]; // what the integration gives (FACTS: 649 km)
  BT.k = DOWNRANGE / xs[iT];
  for (let i = 0; i < NB; i++) {
    BT.x[i] = Math.min(xs[i], xs[iT]) * BT.k;
    BT.vx[i] *= BT.k;
  }
}
const at = (arr, t) => {
  const u = Math.min(NB - 1.0001, Math.max(0, (t - T_START) / DT));
  const i = Math.floor(u);
  return arr[i] + (arr[i + 1] - arr[i]) * (u - i);
};
/** the first stage's height (exits above the pad / the deck), cheap */
export const bH = (t) => at(BT.h, t);

// ------------------------------------------------------------ the second stage: stacked until separation
const s2H = (t) => (t < EV.sep ? at(BT.h, t) + 47 : sH(t));
const s2V = (t) => (t < EV.sep ? at(BT.v, t) : sV(t));

// ------------------------------------------------------------ engines: [centre, outer 8] lit fractions
const ramp = (t, a, d = 0.5) => Math.min(1, Math.max(0, (t - a) / d));
const cut = (t, b, d = 0.4) => (t < b ? 1 : Math.max(0, 1 - (t - b) / d));
/** the 8 outer engines one by one (slot 1..8); the entry burn adds the opposite pair 1 and 5 to the centre [S]/[E] */
export function engineLit(t) {
  const asc = ramp(t, EV.ign, 0.6) * cut(t, EV.meco);
  const entry = ramp(t, EV.entry - 0.2, 0.8) * cut(t, EV.entryOff);
  const land = ramp(t, EV.land - 0.2, 0.5) * cut(t, EV.touch, 0.3);
  const lit = [Math.min(1, asc + entry + land)];
  for (let i = 1; i <= 8; i++) lit.push(Math.min(1, asc + (i === 1 || i === 5 ? ramp(t, EV.entry + 1.2, 0.8) * cut(t, EV.entryOff) : 0)));
  return lit;
}
export const engineCount = (t) => engineLit(t).reduce((a, b) => a + (b > 0.5 ? 1 : 0), 0);
/** MVac: lit from SES-1 to SECO-1 */
export const mvacLit = (t) => ramp(t, EV.s2ign, 0.6) * cut(t, EV.seco);

// ------------------------------------------------------------ propellant [M]: S1 410.9 t (287.4 LOX + 123.5 RP-1) [S];
// the ascent's flow set so ~4.5 % is left at MECO for the two burns (entry ~60 % throttle on 3, landing ~60 % on 1)
export const PROP = {s1: 410.9e3, lox: 287.4e3, rp1: 123.5e3, dry: 25.6e3};
const NBT = Math.round((T_END - T_START) / 0.25) + 1;
const USED = new Float64Array(NBT);
{
  const FLOW_LATE = 190; // kg/s per engine at ~60 % [M]
  let ascN = 0; // engine-seconds of the ascent
  for (let t = T_START; t < EV.meco + 1; t += 0.25) ascN += engineLit(t + 0.125).reduce((a, b) => a + b, 0) * 0.25;
  const flowAsc = (PROP.s1 * (1 - 0.045)) / ascN;
  let u = 0;
  for (let i = 0; i < NBT; i++) {
    const t = T_START + i * 0.25;
    USED[i] = u;
    u += engineLit(t + 0.125).reduce((a, b) => a + b, 0) * (t < EV.meco + 1 ? flowAsc : FLOW_LATE) * 0.25;
  }
  PROP.flowAsc = flowAsc;
}
export const propLeft = (t) => Math.max(0.005, 1 - USED[Math.min(NBT - 1, Math.max(0, Math.round((t - T_START) / 0.25)))] / PROP.s1);

// ------------------------------------------------------------ attitude: the nose's tilt from vertical toward +x
// (downrange), radians. Ascent along the velocity; after separation the nitrogen thrusters swing it engines-first
// (retrograde) over ~40 s [M]; it holds retrograde through both burns and stands up for the deck.
const velAng = (t) => Math.atan2(at(BT.vx, t), Math.max(-1e6, at(BT.dh, t)));
const retro = (t) => Math.atan2(-at(BT.vx, t), -at(BT.dh, t));
export function boosterTilt(t) {
  if (t < 2) return 0;
  if (t < EV.sep + 1) return Math.max(0, velAng(t));
  const asc = velAng(EV.sep + 1);
  const r0 = retro(EV.flip + 40); // nose up through the vertical and over backwards: engines first (≈ −100°)
  if (t < EV.flip) return asc;
  if (t < EV.flip + 40) return asc + (r0 - asc) * smooth01((t - EV.flip) / 40);
  // continuous retrograde (unwrapped onto the same branch)
  let r = retro(t);
  while (r - r0 > Math.PI) r -= 2 * Math.PI;
  while (r - r0 < -Math.PI) r += 2 * Math.PI;
  if (t < EV.land - 10) return r;
  // standing up for the deck
  const k = smooth01((t - (EV.land - 10)) / 24);
  const up = Math.round(r / (2 * Math.PI)) * 2 * Math.PI;
  return r + (up - r) * k;
}
/** S2: along its own climb, pitching over toward orbit [M] */
export const s2Tilt = (t) => (t < EV.sep + 1 ? boosterTilt(t) : Math.min(88 * D2R, velAng(EV.sep + 1) + (t - EV.sep) * 0.004));

// ------------------------------------------------------------ the poses
export const legsAt = (t) => smooth01((t - EV.legs) / 2.5);
export const finsAt = (t) => smooth01((t - EV.fins) / 2.0);
export const fairingAt = (t) => Math.max(0, t - EV.fairing);

// ------------------------------------------------------------ the phase line
const PHASE = [
  [EV.teRetract - 60, 'ĐỔ ĐẦY THUỐC · LÀM LẠNH ĐỘNG CƠ'],
  [EV.teRetract, 'GIÀN DỰNG LÙI RA (~T−4:30, ƯỚC TÍNH)'],
  [EV.startup, 'MÁY TÍNH TÀU NHẬN ĐẾM NGƯỢC'],
  [EV.ign, '9 MERLIN KHỞI ĐỘNG · LỬA XANH TEA-TEB'],
  [EV.liftoff, 'NHẢ KẸP · RỜI BỆ'],
  [EV.maxq, 'ÁP SUẤT ĐỘNG CỰC ĐẠI (MAX Q)'],
  [85, 'TĂNG TỐC · NHẸ DẦN VÌ ĐỐT HẾT THUỐC'],
  [EV.meco, 'TẮT 9 ĐỘNG CƠ (MECO)'],
  [EV.sep, 'TÁCH TẦNG'],
  [EV.s2ign, 'TẦNG 2 ĐỐT · TẦNG 1 BUNG CÁNH LƯỚI'],
  [EV.flip, 'KHÍ NITƠ XOAY TẦNG 1 · ĐUÔI ĐI TRƯỚC'],
  [EV.fairing, 'TÁCH CHÓP MŨI'],
  [EV.apo - 20, 'ĐỈNH 118 KM · KHÔNG ĐỐT QUAY VỀ'],
  [EV.apo + 20, 'RƠI VỀ PHÍA TÀU ĐÁP NGOÀI BIỂN'],
  [EV.entry, 'ĐỐT VÀO KHÍ QUYỂN · 3 ĐỘNG CƠ'],
  [EV.entryOff, 'TẮT MÁY · CÁNH LƯỚI LÁI'],
  [EV.freeze, 'KHÍ ĐẶC DẦN · HÃM ~6,5 G'],
  [EV.subsonic, 'DƯỚI TỐC ĐỘ ÂM THANH'],
  [EV.land, 'ĐỐT HẠ CÁNH · 1 ĐỘNG CƠ GIỮA'],
  [EV.legs, 'BUNG 4 CHÂN · KHÍ HELI ĐẨY'],
  [EV.touch, 'CHẠM SÀN TÀU JRTI'],
  [EV.s1Safe, 'ĐỨNG VỮNG GIỮA BIỂN · CÁCH BỆ 640 KM'],
];
export const phaseAt = (t) => (PHASE.filter(([a]) => a <= t).pop() ?? PHASE[0])[1];
export const EVENTS = [
  {t: EV.liftoff, key: 'liftoff', name: 'RỜI BỆ'},
  {t: EV.maxq, key: 'maxq', name: 'MAX Q'},
  {t: EV.meco, key: 'meco', name: 'MECO'},
  {t: EV.apo, key: 'apo', name: '118 KM'},
  {t: EV.entry, key: 'entry', name: 'ĐỐT VÀO'},
  {t: EV.land, key: 'land', name: 'ĐỐT HẠ'},
  {t: EV.touch, key: 'touch', name: 'CHẠM SÀN'},
];

// ------------------------------------------------------------ the console's clock scale (the whole flight is short: linear)
export const uOfT = (t) => Math.min(1, Math.max(0, (t - T_START) / (T_END - T_START)));
export const tOfU = (u) => T_START + Math.min(1, Math.max(0, u)) * (T_END - T_START);

// ------------------------------------------------------------ the state
const two = (n) => String(n).padStart(2, '0');
export function clockOf(t) {
  const a = Math.abs(t);
  const m = Math.floor(a / 60);
  const s = Math.floor(a - m * 60);
  return `T ${t < 0 ? '−' : '+'} ${two(m)}:${two(s)}`;
}
export const utcOf = (t) => {
  const d = new Date(T0_UTC + t * 1000);
  return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())}`;
};
export function stateAt(t) {
  const lit = engineLit(t);
  return {
    t,
    clock: clockOf(t),
    utc: utcOf(t),
    phase: phaseAt(t),
    b: {h: at(BT.h, t), x: at(BT.x, t), v: at(BT.v, t), dh: at(BT.dh, t), vx: at(BT.vx, t), tilt: boosterTilt(t), lit, n: engineCount(t), left: propLeft(t), g: gAt(t)},
    s2: {h: s2H(t), v: s2V(t), tilt: s2Tilt(t), lit: mvacLit(t)},
    sep: t >= EV.sep,
    legs: legsAt(t),
    fins: finsAt(t),
    fairing: fairingAt(t),
    released: t >= EV.liftoff,
    landed: t >= EV.touch,
    toGo: Math.max(0, DOWNRANGE - at(BT.x, t)),
    frost: t < EV.liftoff ? 1 : Math.max(0, 1 - t / 40),
  };
}
/** the booster's deceleration along its path in g (from the readout's own speeds) */
export function gAt(t) {
  if (t < EV.sep) return 0;
  const a = -(bV(t + 1) - bV(t - 1)) / 2;
  return Math.max(0, a / 9.80665);
}
