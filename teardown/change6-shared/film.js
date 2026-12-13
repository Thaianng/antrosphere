// Chang'e 6, the film. A pure function of t:
//  1. 01/06/2024, 22:09 UTC: the 7,500 N engine on ~18 km above the far side; the quick pitch-up, the hover at 100 m
//     with the lidar scan, the slow descent, cut-off and touchdown at 22:23:16 in the Apollo basin (the Sun 37° up).
//  2. The work: the drill to 1.1 m (section), 8 scoops by the arm into the container on the ascender, Jinchan's drive
//     and photo, the basalt-fibre flag.
//  3. 03/06, 23:38:10 UTC: the ascender leaves the lander, the first lift-off from the far side.
//  4. 06/06, 06:48 UTC in lunar orbit (~190 km): the orbiter closes, 3 claws grip 3 rods in 21 s, the ratchet pulls the
//     container into the returner in 4 strokes; the ascender and the truss are let go.
//  5. 25/06: the returner off at ~5,000 km over the South Atlantic (05:22 UTC), the entry at 05:41 at ~10.7 km/s, the
//     skip, the drogue, the ~50 m² main canopy, the Siziwang grassland at 06:07.
//  6. The parts in the studio: the lander, the ascender, the returner, the orbiter.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {CHUTE, dirAzEl, downrange, ENTRY_SUB, HEADING, LAND, RANGE, SEP_SUB, skyAt, stateAt, subsolar, T} from './mission.js';
import {bodyAt, createStage, YAW} from './stage.js';
import {CE6, DOCK_Y, EXPLODE, STACK} from './craft.js';
import DAY_5K from './earth-june-5k.js';

export const SCRIPT = [
  {t: 0, seq: 'desc', view: 'descHigh'},
  {t: 0.4, display: 'labels'},
  {t: 7.6, view: 'hover'},
  {t: 13.6, view: 'touch'},
  {t: 20, seq: 'work', view: 'siteWide'},
  {t: 22.6, view: 'drillCut'},
  {t: 23.0, display: 'section'},
  {t: 28.8, display: 'section'},
  {t: 29.2, view: 'scoop'},
  {t: 39.4, view: 'jinchan'},
  {t: 45, seq: 'lift', view: 'liftPad'},
  {t: 49, view: 'liftFollow'},
  {t: 54, seq: 'dock', view: 'dockClose'},
  {t: 59.2, view: 'dockClaws'},
  {t: 60.2, display: 'section'},
  {t: 65.2, display: 'section'},
  {t: 65.6, view: 'dockDrop'},
  {t: 69, seq: 'home', view: 'sepView'},
  {t: 73, view: 'entryView'},
  {t: 79.6, view: 'chuteView'},
  {t: 86, view: 'hero'},
  {t: 88.2, part: 'lander'},
  {t: 91.0, part: 'asc'},
  {t: 93.8, part: 'ret'},
  {t: 96.6, part: 'orb'},
  {t: 99.4, part: 'orb'},
];
export const DURATION = 103;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Hằng Nga 6', subtitle: ''}, director: {enabled: false}, watermark: ''};
export const CAPTIONS = [
  [0.6, 4.6, '1/6/2024, 22:09 UTC: Hằng Nga 6 bật động cơ 7.500 N ở độ cao ~18 km, phía sau Mặt Trăng.'],
  [5.0, 9.4, 'Trái Đất nằm dưới đường chân trời: mọi tín hiệu phải đi qua vệ tinh chuyển tiếp Thước Kiều 2.'],
  [9.9, 13.3, 'Dừng lơ lửng ở 100 m: laser quét 3 chiều tìm chỗ bằng, không có đá lớn.'],
  [13.9, 19.4, '22:23 UTC: chạm đất trong lòng chảo Apollo, giữa bồn trũng Nam Cực–Aitken rộng ~2.500 km.'],
  [20.4, 22.4, 'Mặt Trời cao 37°: một ngày làm việc dưới nắng.'],
  [23.0, 28.6, 'Khoan trước: mũi khoan xuống sâu 1,1 m, lõi đất giữ nguyên thứ tự các lớp.'],
  [29.6, 34.0, 'Rồi cánh tay dài 3,7 m xúc 8 lần, mỗi lần sâu không quá 3 cm.'],
  [34.4, 39.0, 'Mỗi gầu đổ vào hộp mẫu trên đỉnh tầng cất cánh. Tổng cộng: 1.935,3 gam.'],
  [39.8, 44.6, 'Xe nhỏ Kim Thiềm (5 kg) chạy ra chụp ảnh con tàu; lá cờ dệt từ sợi đá bazan được mở ra.'],
  [45.4, 48.8, '3/6, 23:38 UTC: tầng cất cánh rời đi, lấy chính tầng hạ cánh làm bệ phóng.'],
  [49.2, 53.6, 'Lần đầu tiên một con tàu cất cánh từ mặt sau Mặt Trăng: đốt 6 phút để lên quỹ đạo.'],
  [54.4, 58.8, '6/6, 06:48 UTC: tàu quỹ đạo áp sát, 3 càng kẹp ôm lấy 3 thanh chốt trong 21 giây.'],
  [59.6, 65.0, 'Cơ cấu cóc kéo hộp mẫu sang khoang trở về: 4 nhịp, chỉ đi một chiều như dây rút.'],
  [65.8, 68.6, 'Xong việc, tầng cất cánh được thả ra.'],
  [69.4, 72.8, '25/6, 05:22 UTC: khoang trở về tách ra ở độ cao ~5.000 km trên Nam Đại Tây Dương.'],
  [73.4, 79.0, 'Lao vào khí quyển ở gần 11 km/s, nảy ra ngoài một lần để giảm tốc, rồi lao xuống lần nữa.'],
  [80.0, 85.6, 'Dù hãm, rồi dù chính ~50 m². 06:07 UTC: chạm đất ở Tứ Tử Vương, Nội Mông.'],
  [99.6, 102.6, '1.935,3 gam: mẫu đất đầu tiên từ mặt sau Mặt Trăng.'],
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
  desc: [[0, PD - 1], [2.5, PD + 60], [5.5, PD + 600], [7.6, PD + 700], [9.0, PD + 775], [9.6, PD + 785], [13.2, PD + 810], [15.6, PD + 845], [17.2, T.td + 0.4], [20, T.td + 12]],
  work: [[0, T.td + 1800], [2.6, T.drill0 - 40], [3.4, T.drill0], [8.4, T.drill1], [9.2, T.drill1 + 1800], [9.6, T.scoop0], [19.6, T.scoop1], [20.6, T.seal], [21.2, T.jinchan], [23.6, T.jinchan + 1800], [24.4, T.flag], [25, T.flag + 70]],
  lift: [[0, T.lift - 3], [3.6, T.lift + 2.5], [6, T.lift + 14], [9, T.lift + 70]],
  dock: [[0, T.dock - 150], [3.6, T.dock - 40], [5.2, T.dock], [6.8, T.dock + T.claws + 2], [7.4, T.moved - 380], [11.0, T.moved], [11.6, T.moved + 60], [11.61, T.drop - 5], [15, T.drop + 240]],
  home: [[0, T.sep - 4], [4, T.sep + 60], [4.01, T.entry - 4], [7.6, T.entry + 120], [9.2, T.entry + 420], [10.6, T.entry + 780], [10.61, CHUTE.drogue - 1.5], [12.2, CHUTE.main + 5], [14.4, CHUTE.main + 50], [14.41, T.land - 30], [17, T.land + 3]],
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
/** the clock's rate (clock s per film s) at t, for the ground's per-frame step */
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
const F = new V3(...dirAzEl(HEADING, 0)); // the track over the site
const qYaw = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), YAW);
const Yv = new V3(0, 1, 0);
const unitLL = (lat, lon) => new V3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R));
const llOf = (v) => ({lat: Math.asin(Math.max(-1, Math.min(1, v.z))) / D2R, lon: Math.atan2(v.y, v.x) / D2R});
// the entry track: the great circle from the entry sub-point to the landing (MODEL), its heading at a point
const E0 = unitLL(ENTRY_SUB.lat, ENTRY_SUB.lon);
const E1 = unitLL(LAND.lat, LAND.lon);
const OMEGA = Math.acos(E0.dot(E1));
const slerpLL = (k) => {
  const a = Math.sin((1 - k) * OMEGA) / Math.sin(OMEGA);
  const b = Math.sin(k * OMEGA) / Math.sin(OMEGA);
  return E0.clone().multiplyScalar(a).addScaledVector(E1, b).normalize();
};
const trackAt = (k) => {
  const p = slerpLL(k);
  const q = slerpLL(Math.min(1, k + 0.001));
  const lon = Math.atan2(p.y, p.x);
  const E = new V3(-Math.sin(lon), Math.cos(lon), 0);
  const N = p.clone().cross(E);
  const d = q.clone().sub(p);
  return {...llOf(p), heading: Math.atan2(d.dot(E), d.dot(N)) / D2R};
};
export const SEP_ALT = 5000e3;
export const ORBIT_H = 190e3; // the docking orbit (~190 km circular [S GCAT])
const ORBIT_V = 1595; // m/s at 190 km [D sqrt(GM/r)]
// the returner's centre in the lander frame (the stack's returner origin + 0.5 m)
const RET_C = STACK.returner + 0.5;
/**
 * the world for a sequence at clock c: {world, pos, quat, moon | earth, ...}. The Moon: the site at the origin, x west,
 * z north. The orbit and the Earth: the craft near the origin, page +y the local up.
 */
export function missionGeom(seq, x) {
  if (seq === 'desc' || seq === 'work' || seq === 'lift') {
    const sky = skyAt(x.t);
    const moon = {sun: sky.sun, earth: sky.earth, earthR: sky.earthR, earthRot: new THREE.Matrix3(), lightI: 4.2};
    const g = {world: 'moon', moon, pos: new V3(), quat: qYaw.clone(), asc: 0};
    if (seq === 'desc' && !x.landed) {
      const d = x.desc;
      g.pos.copy(F).multiplyScalar(-d.x).setY(d.h);
      const axis = Yv.clone().multiplyScalar(Math.cos(d.pitch)).addScaledVector(F, -Math.sin(d.pitch)).normalize();
      g.quat = new THREE.Quaternion().setFromUnitVectors(Yv, axis).multiply(qYaw);
      g.axis = axis;
    }
    if (seq === 'lift') g.asc = x.asc.h;
    return g;
  }
  if (seq === 'dock') {
    // lunar orbit: the Sun low ahead (MODEL), the ground running under at the orbital speed
    const s = x.t - T.dock;
    const moon = {sun: dirAzEl(250, 22), earth: dirAzEl(20, -60), earthR: 0.0168, earthRot: new THREE.Matrix3(), lightI: 4.2, altOff: ORBIT_H, groundOff: [0, ORBIT_V * s], stars: 0.25};
    const dd = x.dropped ? Math.max(0, x.t - T.drop) * 0.06 : 0; // the ascender + truss drift off, 6 cm/s (MODEL)
    return {world: 'moon', moon, pos: new V3(), quat: new THREE.Quaternion(), dropDist: dd, orbit: true};
  }
  // the Earth
  const sep = x.t < T.entry - 60;
  const chute = x.t >= CHUTE.drogue;
  let sub;
  let heading = 0;
  if (sep) sub = SEP_SUB;
  else if (chute) sub = LAND;
  else {
    const tr = trackAt(Math.min(0.999, downrange(x.t - T.entry)));
    sub = {lat: tr.lat, lon: tr.lon};
    heading = tr.heading;
  }
  const M = bodyAt(sub.lat, sub.lon, heading);
  const sb = subsolar(x.t);
  const Mt = M.clone().transpose();
  const sun = unitLL(sb.lat, sb.lon).applyMatrix3(Mt).normalize();
  const alt = sep ? SEP_ALT : x.ent.h;
  const g = {world: 'earth', earth: {up: new V3(0, 1, 0), worldToBody: M, sun, alt}, pos: new V3(), quat: new THREE.Quaternion(), sub};
  if (!sep && !chute) {
    // heat shield (returner -y) along the velocity: forward (+x) and down at the flight-path angle
    const a = x.ent;
    const b = stateAt(x.t + 1).ent;
    const gam = Math.atan2(b.h - a.h, Math.max(50, a.v));
    const v = new V3(Math.cos(gam), Math.sin(gam), 0);
    g.quat.setFromUnitVectors(Yv, v.clone().negate());
    g.gamma = gam;
  }
  // the returner's centre at the origin (the orbiter backs off below it after the separation, 0.4 m/s: MODEL)
  g.sepDist = sep ? Math.max(0, x.t - T.sep) * 0.4 : 0;
  g.retOnly = !sep;
  g.pos.set(0, -RET_C, 0).applyQuaternion(g.quat);
  return g;
}

// ------------------------------------------------------------ views (world metres; degrees)
export const SPACE_VIEWS = new Set(['descHigh', 'hover', 'touch', 'siteWide', 'drillCut', 'scoop', 'jinchan', 'liftPad', 'liftFollow', 'dockClose', 'dockClaws', 'dockDrop', 'sepView', 'entryView', 'chuteView']);
const DRILL_W = new V3(CE6.drill.x, 0.4, CE6.drill.z);
const SUN_AZ = -40; // the camera azimuth of the Sun's side on the site (the Sun in the NE: -x, +z)
const YAW_D = YAW / D2R;
// a site camera given in the craft's frame (target x, y, z; az from the craft's +z): turned by the craft's yaw
const C = (x, y, z, az, el, d, sy) => {
  const p = new V3(x, y, z).applyQuaternion(qYaw);
  return {tx: p.x, ty: p.y, tz: p.z, az: az + YAW_D, el, d, sx: 0, sy};
};
// the studio: module centres with the stack spread by EXPLODE (lander frame)
const EXY = {
  lander: 1.4,
  asc: STACK.ascender + EXPLODE.ascender[1] + 0.5,
  ret: STACK.returner + EXPLODE.returner[1] + 0.7,
  orb: STACK.orbiter + EXPLODE.orbiter[1] + 1.0,
};
const RETX = EXPLODE.returner[0];
const MIDY = (EXY.asc + 1.2 + EXY.orb - 1.0) / 2;
export const VIEW_FN = {
  descHigh: (u, m) => {
    const p = (m?.pos ?? new V3()).clone().addScaledVector(m?.axis ?? Yv, 1.6);
    return {tx: p.x, ty: p.y, tz: p.z, az: SUN_AZ + 40 + 1.4 * u, el: 9, d: 16, sx: 0, sy: -10};
  },
  hover: (u, m) => {
    const p = (m?.pos ?? new V3()).clone();
    return {tx: p.x, ty: p.y - 2, tz: p.z, az: SUN_AZ - 30 + 1.2 * u, el: 8, d: 30, sx: 0, sy: 30};
  },
  touch: (u, m) => {
    const p = (m?.pos ?? new V3()).clone();
    return {tx: p.x * 0.6, ty: Math.max(1.6, p.y * 0.7 + 1.6), tz: p.z * 0.6, az: SUN_AZ + 10 + 1.2 * u, el: 3, d: 18, sx: 0, sy: 40};
  },
  siteWide: (u) => C(0, 1.7, 0, -55 + 1.4 * u, 7, 17, -30),
  drillCut: (u) => C(DRILL_W.x - 0.5, 0.1, DRILL_W.z + 0.2, -105 + 1.2 * u, 24, 7.2, -10),
  scoop: (u) => C(0.6, 1.0, 2.7, -92 + 1.0 * u, 14, 14, -20),
  jinchan: (u) => C(-3.0, 0.6, 2.0, 4 + 1.2 * u, 10, 13, -24),
  liftPad: (u, m) => C(0, 2.4 + (m?.asc ?? 0), 0, -70 + 1.0 * u, 4, 14, -14),
  liftFollow: (u, m) => {
    const h = m?.asc ?? 0;
    return C(0, h + 2.4, 0, -70 + 2 * u, 8, 10 + 0.0004 * h, -14);
  },
  dockClose: (u, m) => {
    const r = Math.min(40, m?.range ?? 0);
    return {tx: 0, ty: (0.4 + DOCK_Y + 1 + r) / 2, tz: 0, az: 35 + 1.4 * u, el: 16, d: 24 + 2.8 * r, sx: 0, sy: -25};
  },
  dockClaws: (u) => ({tx: 0, ty: 0.15, tz: 0, az: -70 + 1.6 * u, el: 16, d: 7.6, sx: 0, sy: -16}),
  dockDrop: (u, m) => ({tx: 0, ty: -0.6 + 0.5 * (m?.dropDist ?? 0), tz: 0, az: 20 + 1.6 * u, el: 30, d: 18 + 0.9 * (m?.dropDist ?? 0), sx: 0, sy: -14}),
  // over the night side before dawn (the Sun ~30° below the local horizon): the camera below, on the Sun's side
  sepView: (u, m) => {
    const sn = m?.earth?.sun;
    const saz = sn ? Math.atan2(sn.x, sn.z) / D2R : 30;
    const sd = m?.sepDist ?? 0;
    return {tx: 0, ty: -0.6 - 0.2 * Math.min(sd, 4), tz: 0, az: saz + 25 + 1.6 * u, el: -10, d: 10 + 0.35 * sd, sx: 0, sy: -25};
  },
  entryView: (u, m) => {
    // a 3/4 side view (the flight is along +x): the grey side wall in the sun, the heat shield edge-on in front
    void m;
    return {tx: 0, ty: 0, tz: 0, az: 28 + 1.2 * u, el: 10, d: 6.8, sx: 0, sy: -10};
  },
  chuteView: (u) => ({tx: 0, ty: 6.8, tz: 0, az: 40 + 1.4 * u, el: -2, d: 37, sx: 0, sy: -10}),
  // studio
  hero: (u) => ({tx: 1.2, ty: MIDY, tz: 0, az: 34 + 1.6 * u, el: 10, d: 31, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: MIDY, tz: 0, az: 200 + 1.6 * u, el: 20, d: 40, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: MIDY, tz: 0, az: 10 + 2 * u, el: 58, d: 36, sx: 0, sy: -24}),
  under: (u) => ({tx: 0, ty: MIDY, tz: 0, az: 30 + 2 * u, el: -20, d: 34, sx: 0, sy: -24}),
  lander: (u) => ({tx: 0, ty: EXY.lander, tz: 0.4, az: 25 + 1.6 * u, el: 14, d: 16.5, sx: 0, sy: -24}),
  asc: (u) => ({tx: 0, ty: EXY.asc, tz: 0, az: 60 + 1.6 * u, el: 16, d: 7.0, sx: 0, sy: -24}),
  ret: (u) => ({tx: RETX, ty: EXY.ret, tz: 0, az: 150 + 2 * u, el: 14, d: 6.5, sx: 0, sy: -24}),
  orb: (u) => ({tx: 0, ty: EXY.orb, tz: 0, az: 30 + 1.6 * u, el: 18, d: 17, sx: 0, sy: -24}),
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
const CUT = new Set(['drillCut', 'hover', 'touch', 'jinchan', 'entryView', 'chuteView', 'dockClaws']);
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
  {a: 'engine', part: 'lander', name: 'ĐỘNG CƠ 7.500 N', sub: 'ĐIỀU CHỈNH ĐƯỢC LỰC ĐẨY', views: ['descHigh']},
  {a: 'ascender', part: 'asc', name: 'TẦNG CẤT CÁNH', sub: 'NGỒI TRÊN TẦNG HẠ CÁNH', views: ['descHigh']},
  {a: 'fan', part: 'lander', name: 'LASER QUÉT 3D', sub: 'CHÙM QUÉT: MINH HỌA', views: ['hover']},
  {a: 'legs', part: 'lander', name: '4 CHÂN ĐÁP', sub: 'GIẢM CHẤN KHI CHẠM ĐẤT', views: ['touch']},
  {a: 'pancam', part: 'lander', name: 'CAMERA TOÀN CẢNH', sub: 'TRÊN BÀN XOAY', views: ['siteWide']},
  {a: 'dorn', part: 'lander', name: 'DORN (PHÁP)', sub: 'ĐO KHÍ RADON', views: ['siteWide']},
  {a: 'drill_tip', part: 'lander', name: 'MŨI KHOAN', sub: 'SÂU 1,1 M', views: ['drillCut']},
  {a: 'scoop', part: 'lander', name: 'GẦU XÚC', sub: '8 LẦN · ≤ 3 CM', views: ['scoop']},
  {a: 'container', part: 'asc', name: 'HỘP MẪU', sub: 'NHẬN ĐẤT TỪ CÁNH TAY', views: ['scoop']},
  {a: 'jinchan', part: 'lander', name: 'KIM THIỀM', sub: 'XE 5 KG · CHỤP ẢNH TÀU', views: ['jinchan']},
  {a: 'flag', part: 'lander', name: 'CỜ 11,3 G', sub: 'DỆT TỪ SỢI ĐÁ BAZAN', views: ['jinchan']},
  {a: 'ascender', part: 'asc', name: 'TẦNG CẤT CÁNH', sub: 'ĐỘNG CƠ 3.000 N', views: ['liftPad']},
  {a: 'lander', part: 'lander', name: 'TẦNG HẠ CÁNH', sub: 'Ở LẠI LÀM BỆ PHÓNG', views: ['liftPad']},
  {a: 'claws', part: 'orb', name: '3 CÀNG KẸP', sub: 'HÌNH CHỮ K · CÁCH NHAU 120°', views: ['dockClose']},
  {a: 'rods', part: 'asc', name: '3 THANH CHỐT', sub: 'TRÊN TẦNG CẤT CÁNH', views: ['dockClose']},
  {a: 'container', part: 'asc', name: 'HỘP MẪU', sub: 'KÉO SANG 4 NHỊP', views: ['dockClaws']},
  {a: 'returner', part: 'ret', name: 'KHOANG TRỞ VỀ', sub: 'CHỞ MẪU VỀ TRÁI ĐẤT', views: ['sepView', 'dockDrop']},
  {a: 'orbiter', part: 'orb', name: 'TÀU QUỸ ĐẠO', sub: 'TỰ RẼ RA SAU KHI TÁCH', views: ['sepView']},
  {a: 'heatshield', part: 'ret', name: 'TẤM CHẮN NHIỆT', sub: 'ĐI TRƯỚC · PLASMA: MINH HỌA', views: ['entryView']},
  {a: 'mainChute', part: 'ret', name: 'DÙ CHÍNH ~50 M²', sub: 'MỞ Ở ~10 KM', views: ['chuteView']},
  // studio
  {a: 'engine', part: 'lander', name: 'ĐỘNG CƠ 7.500 N', sub: 'GIẢM DẦN LỰC ĐẨY KHI XUỐNG'},
  {a: 'drill_tip', part: 'lander', name: 'MÁY KHOAN', sub: 'THIẾT KẾ SÂU ~2 M'},
  {a: 'scoop', part: 'lander', name: 'CÁNH TAY 4 KHỚP', sub: 'VƯƠN 3,7 M'},
  {a: 'jinchan', part: 'lander', name: 'KIM THIỀM', sub: 'XE NHỎ GẮN BÊN HÔNG'},
  {a: 'asc_engine', part: 'asc', name: 'ĐỘNG CƠ 3.000 N', sub: 'ĐỐT ~6 PHÚT'},
  {a: 'container', part: 'asc', name: 'HỘP MẪU KÍN', sub: 'ĐƯỢC KÉO SANG KHOANG TRỞ VỀ'},
  {a: 'rods', part: 'asc', name: '3 THANH CHỐT', sub: 'ĐỂ CÀNG KẸP ÔM LẤY'},
  {a: 'heatshield', part: 'ret', name: 'TẤM CHẮN NHIỆT', sub: 'CHỊU LỬA KHI VÀO KHÍ QUYỂN'},
  {a: 'returner', part: 'ret', name: 'KHOANG TRỞ VỀ', sub: '~330 KG · DÙ · HỘP MẪU'},
  {a: 'orb_engine', part: 'orb', name: 'ĐỘNG CƠ 3.000 N', sub: 'VÀO VÀ RỜI QUỸ ĐẠO'},
  {a: 'claws', part: 'orb', name: 'BỘ GHÉP NỐI', sub: '3 CÀNG KẸP · CƠ CẤU CÓC'},
  {a: 'orbiter', part: 'orb', name: 'TÀU QUỸ ĐẠO', sub: '~3,4 TẤN KHI PHÓNG'},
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
/** the arm through one scoop cycle (ph 0..1) for scoop i: over -> down -> up -> over the container -> pour */
const scoopArm = (i, ph) => {
  const from = i === 0 ? 'stow' : 'pour';
  const over = {scoop: i, up: 0.35};
  const dig = {scoop: i, up: 0};
  const up = {scoop: i, up: 0.7};
  if (ph < 0.25) return {a: from, b: over, k: ph / 0.25};
  if (ph < 0.38) return {a: over, b: dig, k: (ph - 0.25) / 0.13};
  if (ph < 0.55) return {a: dig, b: up, k: (ph - 0.38) / 0.17};
  if (ph < 0.85) return {a: up, b: 'pour', k: (ph - 0.55) / 0.3};
  return 'pour';
};
/** g: geometry; d: display {section, focus, focusK}; view; since (seconds into the shot); rate (clock s / film s) */
export function craftState(seq, g, d, view, since = 0, rate = 1, fps = 60) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x ?? {};
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, clock: x.t ?? 0, world: space ? g.world : 'studio', pos: g.pos, quat: g.quat, moon: g.moon, earth: g.earth};
  st.engine = {main: 0, asc: 0, orb: 0};
  st.bloomK = 0.22;
  if (space) {
    if (seq === 'desc' || seq === 'work' || seq === 'lift') {
      st.mode = seq === 'lift' ? 'lift' : 'landed';
      st.legs = x.legs;
      st.lwings = seq === 'desc' ? 0 : smoother((x.t - T.td - 300) / 900);
      st.depth = x.depth;
      st.spin = x.drilling ? x.t * 3.1 : 0;
      st.cored = x.cored;
      st.drilling = x.drilling;
      st.scoopN = x.scoopN + (x.scoopPh > 0.38 ? 1 : 0);
      st.arm = x.scoopPh >= 0 ? scoopArm(x.scoopN, x.scoopPh) : x.t >= T.scoop1 ? {a: 'pour', b: 'stow', k: (x.t - T.scoop1) / 2400} : 'stow';
      st.jinchan = x.jinchan;
      st.flag = x.flag;
      if (seq === 'desc' && !x.landed) {
        const th = x.desc.thrust;
        st.engine.main = th > 0 ? 0.35 + 0.65 * Math.min(1, th / 7500) : 0;
        st.fan = x.desc.phase === 4 ? smoother((x.t - T.pdi - 785) / 2) * (1 - smoother((x.t - T.pdi - 808) / 2)) : 0;
        // the ground's move per frame (m), to fade craters that would flicker in the time-lapse
        st.groundStep = (x.desc.vh * rate) / fps;
      }
      if (seq === 'lift') {
        st.asc = g.asc;
        st.engine.asc = x.asc.burning && x.t >= T.lift ? 1 : 0;
        st.arm = 'stow';
        st.scoopN = 8;
      }
      st.shadowExt = view === 'siteWide' || view === 'jinchan' ? 10 : view === 'drillCut' ? 4 : 8;
      if (seq === 'desc') st.shadowAt = g.pos.clone().add(new V3(0, 1.5, 0));
      if (seq === 'lift') st.shadowAt = new V3(0, Math.min(g.asc, 30) + 2, 0);
      if ((d.section ?? 0) > 0.05) st.fillK = 0.18 + 0.5 * d.section;
      st.bloomK = 0.3;
    } else if (seq === 'dock') {
      st.mode = 'dock';
      st.range = x.range;
      st.claws = x.claws;
      st.transfer = x.transfer;
      st.dropped = x.dropped;
      st.dropDist = g.dropDist;
      st.owings = 1;
      st.legs = 1;
      st.groundStep = (ORBIT_V * rate) / fps;
      st.shadowExt = 9;
      st.fillK = (d.section ?? 0) > 0.05 ? 0.2 + 0.5 * d.section : 0.22;
      st.bloomK = view === 'dockClaws' ? 0.1 : 0.25;
    } else {
      st.mode = 'home';
      st.owings = 1;
      st.transfer = 1;
      st.dropped = true;
      st.sepDist = g.sepDist;
      st.retOnly = g.retOnly;
      if (g.retOnly) {
        const e = x.ent;
        // the sheath ∝ rho v^3, normalised to its peak (MODEL)
        const rho = Math.exp(-e.h / 7200);
        st.sheath = Math.min(1, (rho * (e.v / 1000) ** 3) / 2.2e-2) * (x.t < CHUTE.drogue ? 1 : 0);
        st.drogue = x.drogue;
        st.main = x.main;
        if (e.h < 3000) st.steppeY = STACK.returner - e.h; // the ground under the returner (page metres)
      }
      st.shadowExt = view === 'chuteView' ? 10 : 9;
      st.fillK = 0.25;
      st.bloomK = 0.45;
    }
  } else {
    st.pos = new V3();
    st.quat = new THREE.Quaternion();
    st.mode = 'studio';
    st.explode = 1;
    st.legs = 1;
    st.lwings = 1;
    st.owings = 1;
    st.arm = 'stow';
    st.shadowExt = 14;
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
    const st = createStage({canvas, dayUrl: DAY_5K});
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
        g.range = x.range;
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
export {PARTS, RANGE, DOCK_Y};
