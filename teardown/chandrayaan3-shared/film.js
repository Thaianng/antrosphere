// Chandrayaan-3, the film. A pure function of t:
//  1. 17/08/2023, 07:45 UTC, ~155 km over the Moon: Vikram (with Pragyan inside) lets go of the Propulsion Module.
//  2. 23/08, 12:14:59 UTC: powered descent from 30 km at 1.68 km/s, lying on its side; the pitch-up, the 800 m hover with
//     2 engines shut down, the 150 m hover while the hazard camera picks the spot, touchdown 12:32:50 near the south pole
//     (the Sun only 8.6° up, the Earth low in the NW).
//  3. The night of 23→24/08: the ramp, Pragyan rolls out; 24/08 ChaSTE drives its probe 10 cm into the soil (section and
//     the model temperature), ILSA and RAMBHA go out.
//  4. The drives: 8 m on the first day, the 4 m crater 3 m ahead (back up, new heading), the LIBS spark that found
//     sulphur, ~103 m in all; the lander under the Earth.
//  5. 03/09: the hop (up 40 cm, across 30–40 cm); sleep on 04/09 and sunset.
//  6. The parts in the studio: Vikram, Pragyan, the Propulsion Module.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {dirAzEl, earthBodyFromSite, HEADING, HOP, RAMP_DUR, ROLL_DUR, RANGE, skyAt, stateAt, T} from './mission.js';
import {createStage, YAW} from './stage.js';
import {CH3, EXPLODE} from './craft.js';
import {groundR} from './site.js';
import DAY_2K from './earth-aug-2k.js';

export const SCRIPT = [
  {t: 0, seq: 'sep', view: 'sepView'},
  {t: 0.4, display: 'labels'},
  {t: 8, seq: 'desc', view: 'descHigh'},
  {t: 16, view: 'descPitch'},
  {t: 20.5, view: 'hover'},
  {t: 26, view: 'touch'},
  {t: 33, seq: 'ramp', view: 'rampView'},
  {t: 40, view: 'chasteCut'},
  {t: 41.6, display: 'section'},
  {t: 47.6, display: 'section'},
  {t: 48, view: 'ilsaView'},
  {t: 51, seq: 'drive', view: 'driveWide'},
  {t: 55, view: 'earthView'},
  {t: 59, view: 'crater'},
  {t: 64, view: 'libs'},
  {t: 68.5, view: 'parkView'},
  {t: 71, seq: 'hop', view: 'hopView'},
  {t: 79, view: 'night'},
  {t: 85, view: 'hero'},
  {t: 87.2, part: 'lander'},
  {t: 90.0, part: 'rover'},
  {t: 92.8, part: 'pm'},
  {t: 95.6, part: 'pm'},
];
export const DURATION = 99;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Chandrayaan-3', subtitle: ''}, director: {enabled: false}, watermark: ''};
export const CAPTIONS = [
  [0.6, 4.0, '17/8/2023, quỹ đạo Mặt Trăng: tàu đổ bộ Vikram (bên trong là xe Pragyan) tách khỏi mô-đun đẩy.'],
  [4.4, 7.6, 'Mô-đun đẩy ở lại quỹ đạo, sau này còn quay về quỹ đạo Trái Đất.'],
  [8.6, 12.4, '23/8, 12:15 UTC: ở độ cao 30 km, bay ngang 1,68 km/s, Vikram nằm nghiêng, 4 động cơ 800 N hãm phía trước.'],
  [12.8, 15.6, 'Sau 11,5 phút hãm, còn 7,4 km và 358 m/s.'],
  [16.4, 20.2, 'Dựng thẳng dần. Đến độ cao 800 m: tắt 2 trong 4 động cơ, vì 4 cái chạy nhỏ nhất vẫn quá mạnh.'],
  [20.9, 25.6, 'Lơ lửng ở 150 m: camera tìm chỗ an toàn, rồi xuống đều 1 m/s từ độ cao 10 m.'],
  [26.4, 32.6, '12:33 UTC: chạm đất ở 69,37° Nam, gần cực nam nhất từng tới. Mặt Trời chỉ cao 8,6°, bóng dài gấp 6,6 lần vật.'],
  [33.4, 39.6, 'Đêm 23 rạng sáng 24/8: dốc 2 đoạn mở ra, Pragyan (26 kg, 6 bánh) lăn xuống, dựng tấm pin lên đón nắng.'],
  [41.0, 47.4, 'ChaSTE cắm que đo sâu 10 cm, 10 cảm biến dọc thân: mặt đất +70 °C, chỉ sâu 8 cm đã còn khoảng −10 °C.'],
  [48.4, 50.8, 'Máy đo địa chấn ILSA hạ xuống đất; RAMBHA đưa quả cầu 5 cm ra cần dài 1 m.'],
  [51.4, 54.6, 'Pragyan chạy 1 cm/s, để lại 2 vệt bánh cách nhau 0,7 m. Ngày đầu: 8 m.'],
  [55.4, 58.6, 'Trái Đất treo thấp ở hướng tây bắc, chỉ cao 13–19°: bãi đáp ở rất gần cực nam.'],
  [59.4, 63.6, '27/8: hố rộng 4 m hiện ra cách 3 m. Xe lùi lại, rẽ hướng khác.'],
  [64.4, 68.2, '28/8: tia laser của LIBS làm bốc hơi một chấm đất. Kết quả: có lưu huỳnh.'],
  [68.8, 70.8, 'Đến 2/9 xe đi tổng cộng ~103 m, đỗ lại chờ ngủ đông.'],
  [71.4, 75.6, '3/9: thu dốc và các đầu đo, bật động cơ: Vikram nhảy lên 40 cm, đáp cách chỗ cũ 30–40 cm.'],
  [76.0, 78.6, 'Mọi thứ được mở lại ở chỗ mới. Dấu 4 chân cũ vẫn còn trên đất.'],
  [79.4, 84.6, '4/9: Vikram ngủ, Mặt Trời lặn, đêm xuống tới −120 °C. Cả hai không bao giờ thức dậy nữa.'],
  [96.0, 98.6, 'Ấn Độ: nước đầu tiên hạ cánh gần cực nam Mặt Trăng.'],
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
// each sequence's clock (seconds after launch) against seconds into it
const PD = T.pdi;
const KF = {
  sep: [[0, T.sep - 6], [2.5, T.sep], [8, T.sep + 70]],
  desc: [[0, PD - 1], [3, PD + 120], [6.5, PD + 600], [8, PD + 690], [9.6, PD + 760], [11.5, PD + 875], [12.5, PD + 890], [15, PD + 960], [17, PD + 990], [18.5, PD + 1024], [20.5, PD + 1060], [22, T.td + 0.3], [25, T.td + 30]],
  ramp: [[0, T.ramp - 20], [3.2, T.ramp + RAMP_DUR], [3.21, T.roll - 5], [6.2, T.roll + ROLL_DUR], [7, T.roll + ROLL_DUR + 1200], [7.01, T.chaste - 5], [8.6, T.chaste + 700], [13, T.chaste + 4500], [15, T.chaste + 5400], [15.01, T.ilsa - 5], [16.5, T.ilsa + 700], [16.51, T.rambha - 5], [18, T.rambha + 700]],
  drive: [[0, T.drive0], [4, T.day1 - 4 * 3600], [8, T.day1 + 2 * 3600], [8.01, T.crater - 3 * 3600], [10.6, T.crater], [11.4, T.crater + 1800], [13, T.crater + 7200], [13.01, T.libs - 3600], [15, T.libs - 300], [16.2, T.libs + 400], [17.5, T.libs + 3600], [17.51, T.park - 6 * 3600], [20, T.park + 3600]],
  hop: [[0, T.fold - 60], [2.4, T.fold + 1500], [2.41, T.hop - 8], [3.4, T.hop], [6.4, T.hop + 6], [7, T.hop + 30], [7.01, T.redeploy], [8, T.redeploy + 6000], [8.01, T.sleep - 600], [10, T.sleep + 60], [10.01, T.sunset - 3 * 3600], [14, T.sunset + 2 * 3600]],
};
export const SEQ = Object.fromEntries(Object.entries(KF).map(([k, K]) => [k, {dur: K[K.length - 1][0], m: piece(K)}]));
export const tauOf = (k, c) => {
  // the clock maps are monotone, with jumps: search the whole range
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
export const rateAt = (seq, tau) => (SEQ[seq].m(tau + 0.01) - SEQ[seq].m(tau)) / 0.01;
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

// ------------------------------------------------------------ geometry per sequence
const F = new V3(...dirAzEl(HEADING, 0)); // the track over the site (flying south)
const qYaw = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), YAW);
const Yv = new V3(0, 1, 0);
export const ORBIT_H = 155e3; // [S ~153 x 163 km]
const ORBIT_V = 1614; // m/s at 155 km [D sqrt(GM/r)]
/** the ground height under a craft-frame point (the site's, with the Moon's curve) */
const groundAt = (x, z) => {
  const w = new V3(x, 0, z).applyQuaternion(qYaw);
  return groundR(w.x, w.z);
};
/** the world for a sequence at clock c: {world, pos, quat, moon, ...}; the site at the origin, x west, z north */
export function missionGeom(seq, x) {
  if (seq === 'sep') {
    // lunar orbit: the Sun from the side (MODEL), the ground running under at the orbital speed
    const s = x.t - T.sep;
    const moon = {sun: dirAzEl(250, 28), earth: dirAzEl(20, -60), earthR: 0.0168, earthRot: new THREE.Matrix3(), lightI: 4.2, altOff: ORBIT_H, groundOff: [0, ORBIT_V * s], stars: 0.25};
    return {world: 'moon', moon, pos: new V3(), quat: new THREE.Quaternion(), sepDist: x.sepDist, orbit: true};
  }
  const sky = skyAt(x.t);
  const er = earthBodyFromSite(x.t);
  const earthRot = new THREE.Matrix3().set(...er);
  const night = Math.min(1, Math.max(0, (0.01 - sky.sun[1]) / 0.03));
  const moon = {sun: sky.sun, earth: sky.earth, earthR: sky.earthR, earthRot, lightI: 4.2, stars: 0.12 + 0.5 * night, earthK: 1};
  const g = {world: 'moon', moon, pos: new V3(), quat: qYaw.clone(), night};
  if (seq === 'desc' && !x.landed) {
    const d = x.desc;
    g.pos.copy(F).multiplyScalar(-d.x).setY(d.h);
    const axis = Yv.clone().multiplyScalar(Math.cos(d.pitch)).addScaledVector(F, -Math.sin(d.pitch)).normalize();
    g.quat = new THREE.Quaternion().setFromUnitVectors(Yv, axis).multiply(qYaw);
    g.axis = axis;
  }
  // the rover's ground height and pitch from the site (on the ground part of the path)
  if (x.rover && !x.rover.inBay && !x.rover.onRamp) {
    const r = x.rover;
    const y0 = groundAt(r.x, r.z);
    const fx = Math.sin(r.yaw) * 0.35;
    const fz = Math.cos(r.yaw) * 0.35;
    g.roverY = y0;
    g.roverPitch = -Math.atan2(groundAt(r.x + fx, r.z + fz) - groundAt(r.x - fx, r.z - fz), 0.7);
  }
  return g;
}

// ------------------------------------------------------------ views (world metres; degrees)
export const SPACE_VIEWS = new Set(['sepView', 'descHigh', 'descPitch', 'hover', 'touch', 'rampView', 'chasteCut', 'ilsaView', 'driveWide', 'crater', 'libs', 'earthView', 'parkView', 'hopView', 'night']);
const YAW_D = YAW / D2R;
const SUN_AZ = -62; // camera azimuth on the Sun's side at touchdown (Sun az 62°, ENE)
const EARTH_BACK = -139; // camera azimuth looking toward the Earth (az 319°)
// a site camera given in the craft's frame (target x, y, z; az from the craft's +z): turned by the craft's yaw
const C = (x, y, z, az, el, d, sy, fov) => {
  const p = new V3(x, y, z).applyQuaternion(qYaw);
  return {tx: p.x, ty: p.y, tz: p.z, az: az + YAW_D, el, d, sx: 0, sy, ...(fov ? {fov} : {})};
};
const roverW = (m) => {
  const r = m?.x?.rover;
  if (!r) return new V3();
  return new V3(r.x, (m?.roverY ?? 0) + 0.3, r.z).applyQuaternion(qYaw);
};
const PROBE = (() => {
  const c = CH3.chaste;
  const a = (c.deploy * Math.PI) / 180;
  return new V3(c.p[0] - Math.sin(a) * c.arm, 0, c.p[2]);
})();
// the studio: module centres with the stack spread by EXPLODE
const EXY = {lander: 1.35, rover: 0.28, pm: -1.9 - 0.7};
const RVX = EXPLODE.rover;
export const VIEW_FN = {
  sepView: (u, m) => {
    const sd = m?.sepDist ?? 0;
    return {tx: 0, ty: 0.45 - 0.5 * sd, tz: 0, az: 30 + 1.4 * u, el: 20, d: 14 + 2.6 * sd, sx: 0, sy: -6};
  },
  descHigh: (u, m) => {
    const p = (m?.pos ?? new V3()).clone().addScaledVector(m?.axis ?? Yv, 1.2);
    return {tx: p.x, ty: p.y, tz: p.z, az: SUN_AZ + 45 + 1.4 * u, el: 10, d: 12, sx: 0, sy: -14};
  },
  descPitch: (u, m) => {
    const p = (m?.pos ?? new V3()).clone().addScaledVector(m?.axis ?? Yv, 1.2);
    return {tx: p.x, ty: p.y, tz: p.z, az: SUN_AZ + 70 + 1.6 * u, el: 6, d: 13, sx: 0, sy: -14};
  },
  hover: (u, m) => {
    const p = (m?.pos ?? new V3()).clone();
    return {tx: p.x, ty: p.y + 1.2, tz: p.z, az: SUN_AZ + 20 + 1.2 * u, el: -4, d: 16, sx: 0, sy: -10};
  },
  touch: (u, m) => {
    const p = (m?.pos ?? new V3()).clone();
    return {tx: p.x, ty: p.y + 1.1, tz: p.z, az: SUN_AZ + 15 + 1.2 * u, el: 4, d: 14, sx: 0, sy: -10};
  },
  rampView: (u) => C(0.4, 0.9, 1.6, 52 + 1.2 * u, 9, 11.5, -10),
  chasteCut: (u) => C(PROBE.x - 0.05, -0.02, PROBE.z, -96 + 1.0 * u, 8, 2.4, -14),
  ilsaView: (u) => C(0.6, 0.9, 0.0, 120 + 1.4 * u, 12, 11, -10),
  driveWide: (u, m) => {
    const r = roverW(m);
    return {tx: (r.x + 0) * 0.55, ty: 0.9, tz: (r.z + 0) * 0.55, az: SUN_AZ + 10 + 1.0 * u, el: 9, d: 15, sx: 0, sy: -24};
  },
  crater: (u, m) => {
    const r = roverW(m);
    return {tx: r.x, ty: 0.2, tz: r.z, az: 15 + 1.2 * u, el: 28, d: 10, sx: 0, sy: -22};
  },
  libs: (u, m) => {
    const r = roverW(m);
    return {tx: r.x, ty: 0.15, tz: r.z, az: SUN_AZ - 20 + 1.6 * u, el: 9, d: 3.2, sx: 0, sy: -18};
  },
  earthView: (u) => ({tx: 0, ty: 2.9, tz: 0, az: EARTH_BACK - 4 + 0.6 * u, el: -8, d: 12.5, sx: 0, sy: 0, fov: 36}),
  parkView: (u, m) => {
    // above and behind the parked rover: its last metres of tracks run up to it
    const r = roverW(m);
    const yawW = (m?.x?.rover?.yaw ?? 0) / D2R + YAW_D;
    return {tx: r.x, ty: 0.1, tz: r.z, az: yawW + 180 + 25 + 0.8 * u, el: 30, d: 7.5, sx: 0, sy: -10};
  },
  hopView: (u) => C(-0.3, 1.1, 0, 125 + 1.2 * u, 7, 11, -10),
  night: (u) => ({tx: 0, ty: 3.0, tz: 0, az: EARTH_BACK + 18 + 0.8 * u, el: -9, d: 14, sx: 0, sy: 0, fov: 36}),
  // studio
  hero: (u) => ({tx: 0.9, ty: -0.1, tz: 0.3, az: 34 + 1.6 * u, el: 12, d: 16.5, sx: 0, sy: -6}),
  wide: (u) => ({tx: 0.9, ty: -0.1, tz: 0.3, az: 210 + 1.6 * u, el: 18, d: 18, sx: 0, sy: -6}),
  top: (u) => ({tx: 0.9, ty: -0.1, tz: 0.3, az: 20 + 2 * u, el: 58, d: 17, sx: 0, sy: -6}),
  under: (u) => ({tx: 0.9, ty: -0.1, tz: 0.3, az: 40 + 2 * u, el: -22, d: 16, sx: 0, sy: -6}),
  lander: (u) => ({tx: 0, ty: EXY.lander - 0.25, tz: 0.2, az: 30 + 1.6 * u, el: 14, d: 11.5, sx: 0, sy: -10}),
  rover: (u) => ({tx: RVX[0], ty: EXY.rover, tz: RVX[2] + 0.39, az: 95 + 2 * u, el: 20, d: 4.4, sx: 0, sy: -10}),
  pm: (u) => ({tx: 0, ty: EXY.pm, tz: 0, az: 230 + 1.6 * u, el: 14, d: 8.5, sx: 0, sy: -24}),
};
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
// cuts (no blend into these views)
export const CUT = new Set(['hover', 'touch', 'chasteCut', 'ilsaView', 'crater', 'libs', 'earthView', 'parkView', 'night', 'descPitch']);
export const camAt = (t, orbit = 0, m = null) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0], m);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const s0 = seqOfView(VIEWS[i][0]);
  const s1 = seqOfView(VIEWS[i - 1]?.[0] ?? -1);
  const same = prev && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && s0 === s1 && !CUT.has(name);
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
  {a: 'lander', part: 'lander', name: 'VIKRAM', sub: '1.750 KG · CÓ XE BÊN TRONG', views: ['sepView']},
  {a: 'pm', part: 'pm', name: 'MÔ-ĐUN ĐẨY', sub: '2.145 KG · ĐƯA TÀU TỚI MẶT TRĂNG', views: ['sepView']},
  {a: 'engines', part: 'lander', name: '4 ĐỘNG CƠ 800 N', sub: 'ĐIỀU CHỈNH ĐƯỢC LỰC ĐẨY', views: ['descHigh']},
  {a: 'ldv', part: 'lander', name: 'LASER ĐO TỐC ĐỘ', sub: 'MỚI TRÊN CHANDRAYAAN-3', views: ['descPitch']},
  {a: 'fan', part: 'lander', name: 'CAMERA TRÁNH VẬT CẢN', sub: 'TẦM NHÌN: MINH HỌA', views: ['hover']},
  {a: 'legs', part: 'lander', name: '4 CHÂN CÓ GIẢM CHẤN', sub: 'CHỊU ≤ 2 M/S KHI CHẠM', views: ['touch']},
  {a: 'ramp', part: 'lander', name: 'DỐC 2 ĐOẠN', sub: 'MỞ RA TỪ MẶT BÊN', views: ['rampView']},
  {a: 'rover', part: 'rover', name: 'PRAGYAN', sub: '26 KG · 6 BÁNH · 1 CM/S', views: ['rampView', 'driveWide']},
  {a: 'heatTop', part: 'lander', name: 'MẶT ĐẤT ~ +70 °C', sub: 'LẦN ĐO ĐẦU · MÀU: MÔ HÌNH', views: ['chasteCut']},
  {a: 'heat80', part: 'lander', name: 'SÂU 8 CM ~ −10 °C', sub: 'ĐẤT CÁCH NHIỆT RẤT TỐT', views: ['chasteCut']},
  {a: 'chaste', part: 'lander', name: 'ChaSTE', sub: 'QUE ĐO 10 CM · 10 CẢM BIẾN', views: ['chasteCut']},
  {a: 'ilsa', part: 'lander', name: 'ILSA', sub: 'MÁY ĐO ĐỊA CHẤN', views: ['ilsaView']},
  {a: 'rambha', part: 'lander', name: 'RAMBHA-LP', sub: 'QUẢ CẦU 5 CM · CẦN 1 M', views: ['ilsaView']},
  {a: 'navcam', part: 'rover', name: '2 CAMERA DẪN ĐƯỜNG', sub: 'NHÌN THẤY HỐ 4 M', views: ['crater']},
  {a: 'libs', part: 'rover', name: 'LIBS', sub: 'LASER · TIA SÁNG: MINH HỌA', views: ['libs']},
  {a: 'apxs', part: 'rover', name: 'APXS', sub: 'HẠ SÁT ĐẤT ĐỂ ĐO', views: ['libs']},
  {a: 'lra', part: 'lander', name: 'GƯƠNG LASER (NASA)', sub: '8 GÓC PHẢN XẠ · ~20 G', views: ['earthView']},
  {a: 'rover', part: 'rover', name: 'PRAGYAN ĐỖ LẠI', sub: '~103 M SAU 10 NGÀY', views: ['parkView']},
  {a: 'lander', part: 'lander', name: 'VIKRAM', sub: 'STATIO SHIV SHAKTI', views: ['parkView']},
  {a: 'legs', part: 'lander', name: 'NHẢY 40 CM', sub: 'ĐÁP CÁCH 30–40 CM', views: ['hopView']},
  // studio
  {a: 'engine', part: 'lander', name: '4 ĐỘNG CƠ 800 N', sub: 'BỎ ĐỘNG CƠ GIỮA CỦA BẢN 2'},
  {a: 'chaste_tip', part: 'lander', name: 'ChaSTE', sub: 'QUE ĐO NHIỆT 10 CM'},
  {a: 'ramp', part: 'lander', name: 'DỐC CHO XE', sub: '2 ĐOẠN GẬP'},
  {a: 'ldv', part: 'lander', name: 'LASER ĐO TỐC ĐỘ', sub: 'THÊM SAU THẤT BẠI 2019'},
  {a: 'legs', part: 'lander', name: 'CHÂN GIA CỐ', sub: 'THỬ Ở 3 M/S'},
  {a: 'navcam', part: 'rover', name: '2 CAMERA', sub: 'ĐEN TRẮNG 1 MP'},
  {a: 'libs', part: 'rover', name: 'LIBS', sub: 'TÌM RA LƯU HUỲNH'},
  {a: 'apxs', part: 'rover', name: 'APXS', sub: 'NGUỒN Cm-244 · 700 G'},
  {a: 'rover', part: 'rover', name: 'TẤM PIN 50 W', sub: 'DỰNG ĐỨNG ĐÓN NẮNG THẤP'},
  {a: 'pm_engine', part: 'pm', name: 'ĐỘNG CƠ CHÍNH', sub: 'VÀO QUỸ ĐẠO: ĐỐT 1.835 S'},
  {a: 'shape', part: 'pm', name: 'SHAPE', sub: 'NHÌN VỀ TRÁI ĐẤT TÌM SỰ SỐNG'},
  {a: 'pm', part: 'pm', name: 'MÔ-ĐUN ĐẨY', sub: '1.696 KG NHIÊN LIỆU'},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus && !l.views : (l.views ?? []).includes(view)))
      .map((l) => {
        const a = st.craft.anchors[l.a];
        if (!a) return {l, at: null};
        let vis = true;
        for (let p = a; p; p = p.parent) if (p.visible === false) vis = false;
        if (!vis) return {l, at: null};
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

// ------------------------------------------------------------ the craft's state
/** g: geometry; d: display {section, focus, focusK}; view; rate (clock s / film s) */
export function craftState(seq, g, d, view, since = 0, rate = 1, fps = 60) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x ?? {};
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, clock: x.t ?? 0, world: space ? g.world : 'studio', pos: g.pos, quat: g.quat, moon: g.moon};
  st.engine = {k: 0, n: 0};
  st.bloomK = 0.25;
  if (space) {
    if (seq === 'sep') {
      st.mode = 'stack';
      st.sepDist = g.sepDist;
      st.groundStep = (ORBIT_V * rate) / fps;
      st.shadowExt = 7;
      st.fillK = 0.25;
    } else {
      st.mode = 'landed';
      st.ramp = x.ramp;
      st.roverS = x.roverS;
      st.rover = x.rover;
      st.roverY = g.roverY;
      st.roverPitch = g.roverPitch;
      st.roverPanel = x.roverPanel;
      st.apxs = x.apxs;
      st.chaste = x.chaste;
      st.probe = x.probe;
      st.ilsa = x.ilsa;
      st.rambha = x.rambha;
      st.hopUp = x.hopUp;
      st.hopX = x.hopX;
      st.hopped = x.t > T.hop + HOP.dur;
      st.trackS = x.roverS;
      st.halo = x.landed ? 1 : 0;
      st.spark = x.libsShot;
      st.heat = d.section;
      if (seq === 'desc' && !x.landed) {
        const dd = x.desc;
        st.engine = {k: dd.thrust > 0 ? 0.4 + 0.6 * Math.min(1, dd.thrust / 3120) : 0, n: dd.engines};
        st.dust = dd.h < 30 ? Math.min(1, (30 - dd.h) / 22) : 0;
        st.fan = dd.phase === 4 && x.t - T.pdi > 972 ? smoother((x.t - T.pdi - 972) / 3) * (1 - smoother((x.t - T.pdi - 991) / 3)) : 0;
        st.groundStep = (dd.vh * rate) / fps;
        st.shadowAt = g.pos.clone().add(new V3(0, 1.4, 0));
      }
      if (seq === 'desc' && x.landed) st.dust = Math.max(0, 1 - (x.t - T.td) / 2.5) * 0.6; // the cloud settles at once in vacuum
      if (seq === 'hop' && x.hopping) {
        st.engine = {k: 0.55, n: 2};
        st.dust = 0.35;
      }
      // the low Sun throws 6–10 x long shadows: a bigger shadow box
      st.shadowExt = view === 'chasteCut' ? 3 : view === 'libs' ? 4 : view === 'crater' ? 10 : view === 'parkView' ? 30 : 14;
      if (view === 'driveWide' || view === 'crater' || view === 'libs') st.shadowAt = roverW(g).setY(0.3);
      if (view === 'parkView') st.shadowAt = roverW(g).multiplyScalar(0.5).setY(0.3);
      if ((d.section ?? 0) > 0.05) st.fillK = 0.2 + 0.4 * d.section;
      if (g.night > 0.5) st.fillK = 0.45; // earthshine only (raised so the scene reads; MINH HỌA)
      st.bloomK = view === 'crater' || view === 'libs' || view === 'rampView' ? 0.14 : 0.28;
    }
  } else {
    st.pos = new V3();
    st.quat = new THREE.Quaternion();
    st.mode = 'studio';
    st.explode = 1;
    st.ramp = 1;
    st.chaste = 1;
    st.ilsa = 0.6;
    st.rambha = 1;
    st.roverPanel = 1;
    st.apxs = 1;
    st.shadowExt = 9;
  }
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
      geom: s.geom,
    });
  };
}

/** the camera for a frame: {az, el} in radians */
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createStage({canvas, dayUrl: DAY_2K});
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
        g.x = x;
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cs = craftState(seq, g, {section: easedDisplay('section', t, 0.9), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt), rateAt(seq, tau));
        const cam = resolveCam(camAt(t, disp.orbit, g));
        st.frame(cs, cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, caption: captionAt(t), geom: g});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, RANGE, ROLL_DUR};
