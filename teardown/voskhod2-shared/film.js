// Voskhod 2, the film. A pure function of t:
//  1. 18/03/1965, orbit 1: the Volga airlock unfolds off the hatch, 36 air booms in 3 groups, 7 minutes.
//  2. The EVA: Leonov floats into the airlock, the inner hatch shuts, the air goes (done 08:28:13 UTC), the outer hatch
//     opens 08:32:54, he is out at 08:34:51 over the Black Sea; five trips on the 5.35 m tether while the ground runs
//     from the Black Sea to Yakutia below (the track and the Sun from the orbit model); the Berkut swells, he bleeds it
//     from 0.40 to 0.27 atm and goes back in head-first at 08:47:00 (12 min 09 s).
//  3. Back: he turns end for end in the 1 m tube; outer hatch shut 08:48:34, air back from 08:51:54.
//  4. The airlock goes (time unknown: MODEL), the ship turns once per ~21 s.
//  5. 19/03: the automatic retrofire fails; manual, 46 s late (≈08:36:30), touchdown in the taiga at 09:02:17.
//  6. The parts in the studio: the descent sphere, the airlock, the suit, the backup retro, the instrument module.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {stateAt, subsolar, T, TETHER} from './mission.js';
import {bodyAt, createStage} from './stage.js';
import {AX, CEN, H_TOP} from './craft.js';
import DAY_4K from './earth-march-4k.js';

export const SCRIPT = [
  {t: 0, seq: 'deploy', view: 'deployWide'},
  {t: 0.4, display: 'labels'},
  {t: 9.0, seq: 'eva', view: 'airCut'},
  {t: 9.0, display: 'section'},
  {t: 19.4, display: 'section'},
  {t: 19.4, view: 'egress'},
  {t: 23.2, view: 'evaWide'},
  {t: 33.0, view: 'evaClose'},
  {t: 42.5, seq: 'back', view: 'airCut'},
  {t: 42.5, display: 'section'},
  {t: 50.5, display: 'section'},
  {t: 50.5, seq: 'jett', view: 'jettWide'},
  {t: 56.5, seq: 'home', view: 'retroView'},
  {t: 63.5, view: 'hero'},
  {t: 65.6, part: 'sa'},
  {t: 68.6, part: 'airlock'},
  {t: 71.6, part: 'suit'},
  {t: 74.6, part: 'retro'},
  {t: 77.6, part: 'pa'},
  {t: 80.6, part: 'pa'},
];
export const DURATION = 85;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Voskhod 2', subtitle: ''}, director: {enabled: false}, watermark: ''};
export const CAPTIONS = [
  [0.6, 4.9, '18/3/1965, vòng bay đầu tiên: buồng khí Volga bung ra khỏi cửa tàu Voskhod-2.'],
  [5.3, 8.7, '36 ống hơi chia 3 nhóm bơm căng trong 7 phút: một ống vải dài 2,5 m, rộng 1 m.'],
  [9.4, 14.2, 'Leonov mang bình dưỡng khí trên lưng vào buồng khí, cửa trong đóng lại. 08:28:13 UTC: hết không khí.'],
  [14.6, 19.0, '08:32:54 cửa ngoài mở. 08:34:51 Leonov ra ngoài, phía trên Biển Đen.'],
  [19.8, 24.4, 'Người đầu tiên ra khoảng không, nối với tàu bằng sợi dây 5,35 m. Ông rời xa rồi quay lại năm lần.'],
  [25.0, 30.6, 'Bên dưới trôi qua Biển Đen, dãy Ural, sông Yenisei. Tàu bay gần 7,9 km/s, cả chuyến đi dưới nắng.'],
  [30.8, 35.2, 'Trong chân không, bộ đồ Berkut phồng cứng lên: Leonov không gập người lại được để chui vào cửa.'],
  [35.6, 40.2, 'Không hỏi mặt đất, ông tự xả áp suất bộ đồ từ 0,40 xuống 0,27 atm.'],
  [40.6, 44.2, '08:47:00, ông chui vào bằng đầu, ngược quy trình: 12 phút 9 giây ở bên ngoài.'],
  [44.5, 47.5, 'Ống chỉ rộng 1 m: ông gập người quay đầu lại, để vào khoang bằng chân.'],
  [47.8, 50.3, '08:48:34 cửa ngoài đóng, 08:51:54 bơm khí lại. Thân nhiệt Leonov đã tăng 1,8 °C.'],
  [51.0, 56.0, 'Buồng khí bị tháo bỏ. Từ đó con tàu cứ 20–22 giây lại tự quay một vòng.'],
  [56.9, 62.9, '19/3: hệ hạ cánh tự động hỏng. Belyaev tự định hướng tàu và bật động cơ hãm, chậm 46 giây.'],
  [63.4, 67.4, 'Tàu đáp xuống rừng taiga vùng Perm lúc 09:02:17 UTC, cách điểm dự kiến khoảng 870 km.'],
  [81.0, 84.6, 'Chuyến đi bộ đầu tiên ngoài không gian: 12 phút 9 giây, một sợi dây, một bộ đồ quá căng.'],
];
const D2R = Math.PI / 180;
const V3 = THREE.Vector3;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const piece = (K) => (tau) => {
  const x = Math.min(K[K.length - 1][0], Math.max(0, tau));
  let i = 0;
  while (i < K.length - 2 && x > K[i + 1][0]) i++;
  const [a0, c0] = K[i];
  const [a1, c1] = K[i + 1];
  return c0 + ((c1 - c0) * (x - a0)) / (a1 - a0);
};
// each sequence's clock (seconds after lift-off) against seconds into it
const KF = {
  deploy: [[0, T.inflate0 - 40], [8.6, T.inflate1 + 30], [9.0, T.inflate1 + 40]],
  eva: [[0, T.enter - 40], [3.0, T.innerShut], [7.0, T.dep1], [9.0, T.hatchOpen], [11.4, T.out], [33.5, T.back + 2]],
  back: [[0, T.back + 2], [3.5, T.hatchShut], [6.0, T.rep0 + 30], [8.0, T.innerOpen + 40]],
  jett: [[0, T.jett - 3], [6.0, T.jett + 40]],
  home: [[0, T.retroPlan - 12], [2.4, T.retro - 2], [6.2, T.retro + T.retroDur + 4], [7.0, T.retro + T.retroDur + 10]],
};
export const SEQ = Object.fromEntries(Object.entries(KF).map(([k, K]) => [k, {dur: K[K.length - 1][0], m: piece(K)}]));
export const tauOf = (k, c) => {
  let lo = 0;
  let hi = SEQ[k].dur;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (SEQ[k].m(mid) < c) lo = mid;
    else hi = mid;
  }
  return hi;
};
export const seqAt = (t) => {
  const e = SCRIPT.filter((x) => x.seq && x.t <= t).pop();
  return {seq: e.seq, tau: Math.min(SEQ[e.seq].dur, t - e.t)};
};
export const missionAt = (seq, c) => ({...stateAt(c), seq});
export const displayAt = (t) => {
  const out = Object.fromEntries(DISPLAY.map((k) => [k, 0]));
  for (const e of SCRIPT) if (e.display && e.t <= t) out[e.display] = out[e.display] ? 0 : 1;
  return out;
};
const lastFlip = (key, t) => SCRIPT.filter((e) => e.display === key && e.t <= t).pop()?.t ?? -9;
export const easedDisplay = (key, t, dur = 0.7) => {
  const on = displayAt(t)[key];
  const k = ss(lastFlip(key, t), lastFlip(key, t) + dur, t);
  return on ? k : 1 - k;
};
export const focusAt = (t) => {
  let f = null;
  let at = -9;
  for (const e of SCRIPT) {
    if (!e.part || e.t > t) continue;
    f = f === e.part ? null : e.part;
    at = e.t;
  }
  return [f, at];
};
export const captionAt = (t) => {
  const c = CAPTIONS.find(([a, b]) => t >= a - 0.3 && t <= b + 0.3);
  if (!c) return {text: '', o: 0};
  return {text: c[2], o: Math.min(ss(c[0] - 0.3, c[0] + 0.2, t), 1 - ss(c[1] - 0.2, c[1] + 0.3, t))};
};

// ------------------------------------------------------------ Leonov's way (page metres, MODEL path on sourced times)
const TOP = CEN.clone().addScaledVector(AX, H_TOP);
const SIDE = new V3(0, 0, 1);
const UPA = AX.clone().cross(SIDE).normalize().negate(); // across the axis, away from the sphere's top
const qAlong = (dir) => new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir.clone().normalize());
const onAxis = (h) => CEN.clone().addScaledVector(AX, h);
// the directions of the five trips (MODEL): fanning round the axis
const TRIP_DIR = [
  new V3().copy(AX).addScaledVector(UPA, 0.5).addScaledVector(SIDE, 0.2),
  new V3().copy(AX).addScaledVector(UPA, 0.9).addScaledVector(SIDE, 0.6),
  new V3().copy(AX).addScaledVector(UPA, 0.4).addScaledVector(SIDE, 1.1),
  new V3().copy(AX).addScaledVector(UPA, 1.2).addScaledVector(SIDE, -0.5),
  new V3().copy(AX).addScaledVector(UPA, 0.7).addScaledVector(SIDE, 0.8),
].map((v) => v.normalize());
const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
/** Leonov's body at clock c: {on, inside, pos, q, pose, tether} */
export function leonovAt(c, x) {
  const H_IN = 2.35; // pelvis mid-tube
  const H_BASE = 1.25;
  const ball = Math.min(1, Math.max(0, (c - T.out) / 420)) * (1 - 0.6 * ss(T.bleed0, T.bleed1, c)) * (c < T.innerOpen ? 1 : 0);
  const armsRail = {arms: [[1.1, 0.4, 0.5], [1.4, 0.25, 0.3]], legs: [[0.1, 0.06, 0.2], [0.05, 0.06, 0.25]], balloon: ball};
  if (c < T.enter - 60 || c > T.innerOpen + 120) return {on: false, inside: false};
  if (c < T.hatchOpen) {
    // from the transfer hatch up into the tube, head first toward the outer hatch
    const k = ss(T.enter - 60, T.innerShut - 30, c);
    return {on: true, inside: true, pos: onAxis(H_BASE - 0.9 + (H_IN - H_BASE + 0.9) * k), q: qAlong(AX), pose: {arms: [[2.6, 0.15, 0.2], [2.6, 0.15, 0.2]], balloon: 0}, tether: false};
  }
  if (c < T.out) {
    // up and out through the outer hatch
    const k = ss(T.hatchOpen + 20, T.out, c);
    return {on: true, inside: true, pos: onAxis(H_IN + (H_TOP + 0.55 - H_IN) * k), q: qAlong(AX), pose: {arms: [[2.4, 0.2, 0.3], [2.6, 0.15, 0.2]], balloon: 0}, tether: k > 0.5, slack: 1};
  }
  if (c < T.back - 40) {
    // the five trips: out along a fanned direction, the body slowly turning (MODEL)
    let dir = AX.clone();
    for (let i = 0; i < 5; i++) {
      const [a, , e] = [T.out + [20, 115, 250, 365, 470][i], 0, T.out + [100, 235, 350, 455, 560][i]];
      if (c >= a - 15) dir = TRIP_DIR[i].clone();
      if (c >= a - 15 && c < a) dir = (i ? TRIP_DIR[i - 1] : AX).clone().lerp(TRIP_DIR[i], ss(a - 15, a, c)).normalize();
      if (c > e) dir = TRIP_DIR[i].clone();
    }
    const r = x.reach;
    const pos = TOP.clone().addScaledVector(dir, 0.55 + r);
    // the body: feet toward the ship, a slow roll about it
    const roll = (c - T.out) * 0.012;
    const q = qAlong(dir).multiply(q1.setFromAxisAngle(new V3(0, 1, 0), roll));
    const k = Math.min(1, r / TETHER);
    const pose = {arms: [[0.6 + 0.6 * Math.sin(c * 0.05), 0.5 + 0.3 * k, 0.5], [0.9 + 0.4 * Math.cos(c * 0.04), 0.4 + 0.4 * k, 0.4]], legs: [[0.25 * k, 0.12, 0.35], [0.05, 0.1, 0.2 + 0.2 * k]], balloon: ball, head: -0.2};
    return {on: true, inside: false, pos, q, pose, tether: true, slack: 1 - 0.6 * k, sagDir: SIDE};
  }
  if (c < T.back) {
    // turning round to come in head first (MODEL path)
    const k = ss(T.back - 40, T.back, c);
    const dir = TRIP_DIR[4].clone().lerp(AX, k).normalize();
    const pos = TOP.clone().addScaledVector(dir, 1.3 - 0.9 * k).addScaledVector(AX, 0.0);
    q1.copy(qAlong(dir));
    q2.copy(qAlong(AX.clone().negate()));
    return {on: true, inside: false, pos, q: q1.clone().slerp(q2, ss(T.back - 40, T.back - 10, c)), pose: armsRail, tether: true, slack: 1};
  }
  // head first down the tube, then the turn end for end (MODEL timing) and feet first into the cabin
  const k = ss(T.back, T.back + 25, c);
  const hk = H_TOP + 0.4 - (H_TOP + 0.4 - H_IN) * k;
  const turn = ss(T.back + 30, T.hatchShut - 10, c);
  const down = ss(T.innerOpen - 30, T.innerOpen + 100, c);
  const q = qAlong(AX.clone().negate()).multiply(q1.setFromAxisAngle(new V3(1, 0, 0), Math.PI * turn));
  const curl = Math.sin(Math.PI * turn);
  const pose = {arms: [[1.2 + 0.8 * curl, 0.3, 1.2 * curl], [1.4 + 0.6 * curl, 0.25, 1.0 * curl]], legs: [[1.4 * curl, 0.1, 2.0 * curl], [1.3 * curl, 0.1, 1.9 * curl]], balloon: ball};
  return {on: true, inside: true, pos: onAxis(hk - 1.9 * down), q, pose, tether: c < T.hatchShut - 30, slack: 1};
}

// ------------------------------------------------------------ views (page metres; degrees)
export const SPACE_VIEWS = new Set(['deployWide', 'airCut', 'egress', 'evaWide', 'evaClose', 'jettWide', 'retroView']);
const MID = CEN.clone().addScaledVector(AX, 1.6);
const leo = new V3();
export const VIEW_FN = {
  deployWide: (u) => ({tx: MID.x, ty: MID.y + 0.2, tz: 0, az: 28 + 0.8 * u, el: 14, d: 14.5, sx: 0, sy: -18}),
  airCut: (u) => ({tx: MID.x + 0.3, ty: MID.y + 0.2, tz: 0, az: 4 + 0.5 * u, el: 12, d: 8.6, sx: 0, sy: -16}),
  egress: (u) => ({tx: TOP.x - 0.3, ty: TOP.y + 0.4, tz: 0, az: 48 + 1.2 * u, el: 16, d: 9.0, sx: 0, sy: -16}),
  evaWide: (u, m) => {
    const p = m?.leo ?? TOP;
    const r = TOP.distanceTo(p);
    leo.copy(TOP).lerp(p, 0.5).lerp(MID, 0.25);
    return {tx: leo.x, ty: leo.y + 0.4, tz: leo.z, az: 12 + 1.0 * u, el: 8, d: 13 + 2.8 * r, sx: 0, sy: -12};
  },
  evaClose: (u, m) => {
    const p = m?.leo ?? TOP;
    const r = TOP.distanceTo(p);
    leo.copy(TOP).lerp(p, 0.5);
    return {tx: leo.x, ty: leo.y, tz: leo.z, az: 40 + 1.2 * u, el: 14, d: 7.5 + 2.4 * r, sx: 0, sy: -16};
  },
  jettWide: (u) => ({tx: MID.x + 1.5, ty: MID.y + 0.8, tz: 0, az: 30 + 0.6 * u, el: 14, d: 22, sx: 0, sy: -14}),
  retroView: (u) => ({tx: 0, ty: 2.4, tz: 0, az: 24 + 1.0 * u, el: 10, d: 14, sx: 0, sy: -16}),
  // studio
  hero: (u) => ({tx: MID.x - 0.4, ty: 3.0, tz: 0, az: 34 + 1.6 * u, el: 14, d: 15, sx: 0, sy: -24}),
  wide: (u) => ({tx: MID.x - 0.4, ty: 3.0, tz: 0, az: 150 + 1.6 * u, el: 22, d: 17, sx: 0, sy: -24}),
  top: (u) => ({tx: MID.x - 0.4, ty: 3.0, tz: 0, az: 10 + 2 * u, el: 58, d: 15, sx: 0, sy: -24}),
  under: (u) => ({tx: MID.x - 0.4, ty: 3.0, tz: 0, az: 200 + 2 * u, el: -26, d: 15, sx: 0, sy: -24}),
  sa: (u) => ({tx: 0.1, ty: CEN.y, tz: 0, az: 6 + 1.6 * u, el: 18, d: 7.2, sx: 0, sy: -24}),
  airlock: (u) => ({tx: MID.x + 0.4, ty: MID.y + 0.3, tz: 0, az: 30 + 1.6 * u, el: 14, d: 8.2, sx: 0, sy: -24}),
  suit: (u) => ({tx: STAND.x, ty: STAND.y + 0.3, tz: STAND.z, az: -28 + 2 * u, el: 8, d: 4.0, sx: 0, sy: -24}),
  retro: (u) => ({tx: 0.05, ty: 4.75, tz: 0.25, az: 210 + 2 * u, el: 18, d: 3.6, sx: 0, sy: -24}),
  pa: (u) => ({tx: 0, ty: 1.3, tz: 0, az: 200 + 1.6 * u, el: 4, d: 7.4, sx: 0, sy: -24}),
};
// where Leonov stands in the studio for the suit shot
const STAND = new V3(-2.3, 3.0, -1.9);
const VIEWS = [];
{
  let f = null;
  for (const e of SCRIPT) {
    if (e.view) VIEWS.push([e.t, e.view]);
    if (e.part) {
      f = f === e.part ? null : e.part;
      VIEWS.push([e.t, f || 'hero']);
    }
  }
}
VIEWS.sort((a, b) => a[0] - b[0]);
const blend = (a, b, k) => {
  const o = {};
  const def = (x, key) => x[key] ?? (key === 'fov' ? 30 : 0);
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = key === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * k : def(a, key) + (def(b, key) - def(a, key)) * k;
  return o;
};
export const camBlend = (a, b, k) => {
  const o = blend(a, b, k);
  o.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * k);
  return o;
};
const seqOfView = (t) => SCRIPT.filter((x) => x.seq && x.t <= t).pop()?.seq;
const EVA_SEQ = new Set(['eva']);
export const camAt = (t, orbit = 0, m = null) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0], m);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const s0 = seqOfView(VIEWS[i][0]);
  const s1 = seqOfView(VIEWS[i - 1]?.[0] ?? -1);
  const same = prev && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && (s0 === s1 || (EVA_SEQ.has(s0) && EVA_SEQ.has(s1)));
  if (same) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[prev](t - VIEWS[i - 1][0], m), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'airlock', part: 'airlock', name: 'BUỒNG KHÍ VOLGA', sub: '36 ỐNG HƠI · 3 NHÓM · 0,65 ATM', views: ['deployWide', 'jettWide']},
  {a: 'sa', part: 'sa', name: 'KHOANG HẠ CÁNH', sub: 'CẦU Ø 2,3 M · BELYAEV · LEONOV', views: ['deployWide']},
  {a: 'backupRetro', part: 'retro', name: 'ĐỘNG CƠ HÃM DỰ PHÒNG', sub: 'NHIÊN LIỆU RẮN · 143 KG', views: ['deployWide']},
  {a: 'outerHatch', part: 'airlock', name: 'CỬA NGOÀI Ø 0,7 M', sub: 'MỞ 08:32:54 UTC', views: ['airCut', 'egress']},
  {a: 'transferHatch', part: 'sa', name: 'CỬA TRONG Ø 0,65 M', sub: 'VÀO KHOANG', views: ['airCut']},
  {a: 'belyaev', part: 'sa', name: 'BELYAEV', sub: 'CHỈ HUY · ĐIỀU KHIỂN BUỒNG KHÍ', views: ['airCut']},
  {a: 'cineCam', part: 'airlock', name: 'MÁY QUAY S-97', sub: 'LEONOV MANG VỀ', views: ['egress', 'evaWide']},
  {a: 'leonovEva', part: 'suit', name: 'ALEXEI LEONOV', sub: 'BỘ ĐỒ BERKUT · BÌNH KP-55', views: ['egress', 'evaWide', 'evaClose']},
  {a: 'nozzle', part: 'pa', name: 'ĐỘNG CƠ HÃM TDU-1', sub: '15,83 KN · NGƯỢC CHIỀU BAY', views: ['retroView']},
  {a: 'vzor', part: 'sa', name: 'CỬA SỔ VZOR', sub: 'ĐỊNH HƯỚNG BẰNG TAY', views: ['retroView']},
  // studio
  {a: 'sa', part: 'sa', name: 'KHOANG HẠ CÁNH', sub: 'GHẾ XOAY 90° · KHÔNG GHẾ PHÓNG'},
  {a: 'transferHatch', part: 'sa', name: 'CỬA CHUYỂN Ø 0,65 M', sub: 'NẮP MỞ VÀO TRONG'},
  {a: 'belyaev', part: 'sa', name: 'BELYAEV · LEONOV', sub: 'BỘ ĐỒ BERKUT'},
  {a: 'airlock', part: 'airlock', name: 'ỐNG VẢI 2 LỚP', sub: 'Ø 1,2 / 1,0 M · DÀI 2,5 M'},
  {a: 'bottles', part: 'airlock', name: '4 BÌNH KHÍ', sub: 'BƠM ỐNG HƠI VÀ BUỒNG KHÍ'},
  {a: 'outerHatch', part: 'airlock', name: 'CỬA NGOÀI Ø 0,7 M', sub: 'TAY VỊN · ĐÈN · MÁY QUAY'},
  {a: 'flange', part: 'airlock', name: 'VÀNH GẮN', sub: 'Ở LẠI TÀU KHI THÁO BỎ'},
  {a: 'helmet', part: 'suit', name: 'MŨ BERKUT', sub: 'KÍNH LỌC NẮNG'},
  {a: 'pack', part: 'suit', name: 'BÌNH DƯỠNG KHÍ KP-55', sub: 'OXY ĐỦ ≈45 PHÚT'},
  {a: 'leonovEva', part: 'suit', name: 'ÁP SUẤT 0,40 → 0,27 ATM', sub: 'XẢ ĐỂ CỬ ĐỘNG ĐƯỢC'},
  {a: 'backupRetro', part: 'retro', name: 'ĐỘNG CƠ HÃM DỰ PHÒNG', sub: '0,3 × 0,6 M · 143–145 KG'},
  {a: 'tdu', part: 'pa', name: 'ĐỘNG CƠ HÃM TDU-1', sub: '15,83 KN'},
  {a: 'bottles', part: 'pa', name: 'BÌNH KHÍ NÉN', sub: 'NITƠ, OXY'},
  {a: 'jets', part: 'pa', name: 'ĐỘNG CƠ TƯ THẾ', sub: 'KHÍ NÉN'},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus && !l.views : (l.views ?? []).includes(view)))
      .map((l) => {
        const a = st.craft.anchors[l.a];
        if (!a || (l.a === 'leonovEva' && !st.craft.leo.root.visible)) return {l, at: null};
        a.getWorldPosition(wp);
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter((x) => x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 130 && x.at[1] < 700);
    const Lc = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const Rc = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 170;
      for (const c of col) {
        y = Math.max(y, Math.min(660, c.at[1] - 12));
        out.push({name: c.l.name, sub: c.l.sub, at: c.at, label: [x, y], w, o});
        y += 38;
      }
    };
    stack(Lc, 336, 250);
    stack(Rc, 1040, 250);
    return out;
  };
}

// ------------------------------------------------------------ the Earth and the Sun (real, from the time)
const unitLL = (lat, lon) => new V3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R));
const basis = (x, y) => {
  const z = new V3().crossVectors(x, y);
  return new THREE.Matrix3().set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z);
};
const RZ = new THREE.Matrix3();
/**
 * page axes -> the Earth body frame. The craft's attitude is unknown [FACTS]: MODEL, the axis up the local vertical and
 * the airlock forward along the track; after the jettison it turns once per 21 s about page z [S rate]; for the
 * retrofire the TDU-1 points forward along the track (page -y on the velocity), the local up toward page +x.
 */
export function missionGeom(seq, x) {
  const g = x.ground;
  const sb = subsolar(x.t);
  const S = unitLL(sb.lat, sb.lon);
  const Up = unitLL(g.lat, g.lon);
  let M = bodyAt(g.lat, g.lon, g.h);
  if (seq === 'home') {
    const F = new V3(1, 0, 0).applyMatrix3(M).normalize();
    M = basis(Up.clone(), F.clone().negate());
  } else if (seq === 'jett' && x.jett > 0) {
    const a = (-2 * Math.PI * x.jett) / 21;
    RZ.set(Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1);
    M = M.clone().multiply(RZ);
  }
  const Mt = M.clone().transpose();
  const sun = S.clone().applyMatrix3(Mt).normalize();
  const up = Up.clone().applyMatrix3(Mt).normalize();
  return {x, sun, up, worldToBody: M, night: sun.dot(up) < -0.26, ground: g, alt: g.alt};
}

// ------------------------------------------------------------ the craft's state
/** g: geometry; d: display {section, focus, focusK}; view; since (seconds into the shot) */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, spaceK: space ? 1 : 0, geom: g, alt: g.alt, airlock: 1, jettison: 0, outerHatch: 0, transferHatch: 0, eva: null, burn: 0, clock: x.t};
  if (space) {
    st.fillK = 0.42;
    st.bloomK = 0.14;
    st.airlock = x.airlock;
    st.outerHatch = x.hatch;
    st.transferHatch = x.inner;
    if (seq === 'jett' || seq === 'home') {
      st.jettison = seq === 'home' ? 1e4 : x.jett * 0.32; // 0.32 m/s apart: MODEL
      st.outerHatch = 0;
      st.transferHatch = 0;
    }
    if (seq === 'eva' || seq === 'back') st.eva = leonovAt(x.t, x);
    // the section: more fill so the cut cabin and tube read (MINH HỌA lighting)
    if ((d.section ?? 0) > 0.05) {
      st.fillK = 0.42 + 0.55 * d.section;
      st.envMul = 1 + 0.8 * d.section;
    }
    if (seq === 'home') {
      st.burn = x.burn;
      st.bloomK = 0.2;
    }
  } else {
    const f = d.focus;
    const k = d.focusK;
    if (f === 'sa') {
      st.section = Math.max(st.section ?? 0, smoother((since - 0.3) / 0.9) * k);
      st.transferHatch = smoother((since - 0.9) / 0.8) * k;
    }
    if (f === 'airlock') {
      st.outerHatch = smoother((since - 0.6) / 0.8) * k;
    }
    // Leonov stands by the ship in the studio (upright) for the suit shot, and stays for the tour after
    st.eva = {on: true, inside: true, pos: STAND, q: new THREE.Quaternion(), pose: {arms: [[0.15, 0.22, 0.25], [0.15, 0.22, 0.25]], legs: [[0.02, 0.06, 0.04], [0.02, 0.06, 0.04]], balloon: 0}, tether: false};
  }
  st.shadowExt = space ? (view === 'jettWide' ? 18 : 10) : 9;
  return st;
}

export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  return (s) => {
    ui.update({
      mission: s.mission,
      seq: s.seq,
      focus: s.focus,
      view: s.view,
      display: s.display,
      paused: s.paused ?? false,
      speed: s.speed ?? 1,
      speedK: s.speedK ?? 0.3,
      callouts: labels(s.labels, s.focus, s.view),
      cursor: s.cursor,
      dark: SPACE_VIEWS.has(s.view),
      caption: s.caption,
      ground: s.ground,
    });
  };
}

/** the camera for a frame: {az, el} in radians */
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createStage({canvas, dayUrl: DAY_4K});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true});
    const frame = makeConsoleFrame(ui, st);
    window.CS = st;
    return {
      resize,
      render(t) {
        const {seq, tau} = seqAt(t);
        const c = SEQ[seq].m(tau);
        const x = missionAt(seq, c);
        const [vt0, view] = viewAt(t);
        const g = missionGeom(seq, x);
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cs = craftState(seq, g, {section: easedDisplay('section', t, 0.9), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt));
        x.leo = cs.eva?.on ? cs.eva.pos : null;
        const cam = resolveCam(camAt(t, disp.orbit, x));
        st.frame(cs, cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, caption: captionAt(t), ground: g.ground});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
