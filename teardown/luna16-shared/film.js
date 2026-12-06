// Luna 16, the film. A pure function of t:
//  1. 20/09/1970, 05:12 UT: the braking burn from 13.28 km over Mare Fecunditatis, at night (the Sun 22.5 deg below
//     the horizon, the Earth 28 % lit high in the WSW); cut-off at 2.45 km, 43 s of free fall, the restart at 600 m,
//     the verniers from 20 m, the drop from 2 m: touchdown 05:18 (05:17:36 in the model).
//  2. The drill under its two lamps: 06:03 UT, 7 minutes, 35 cm, the core up and over into the capsule, the hatch shut.
//  3. 21/09 07:43:21 UT: the return rocket leaves the landing stage straight up, 53 s to 2.708 km/s.
//  4. 24/09: the capsule off at 01:50 UT, the entry at 05:10 UT at 10.95 km/s, the drogue, the main canopy, the steppe
//     80 km SE of Dzhezkazgan at 05:26 UT.
//  5. The parts in the studio: the landing stage, the drill, the return rocket, the capsule.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {CHUTE, dirAzEl, earthBodyFromSite, HEADING, LAND, moonEci, gmst, RANGE, skyAt, stateAt, subsolar, T} from './mission.js';
import {bodyAt, createStage, YAW} from './stage.js';
import {L16} from './craft.js';
import DAY_5K from './earth-sept-5k.js';

export const SCRIPT = [
  {t: 0, seq: 'desc', view: 'descHigh'},
  {t: 0.4, display: 'labels'},
  {t: 9.6, view: 'descLow'},
  {t: 22, seq: 'drill', view: 'siteWide'},
  {t: 27.6, view: 'drillCut'},
  {t: 28.0, display: 'section'},
  {t: 34.6, display: 'section'},
  {t: 34.8, view: 'transfer'},
  {t: 42, seq: 'lift', view: 'liftPad'},
  {t: 46.6, view: 'liftFollow'},
  {t: 53, seq: 'home', view: 'sepView'},
  {t: 57.2, view: 'entryView'},
  {t: 62.6, view: 'chuteView'},
  {t: 70.4, view: 'hero'},
  {t: 72.4, part: 'kt'},
  {t: 75.4, part: 'drill'},
  {t: 78.4, part: 'asc'},
  {t: 81.4, part: 'cap'},
  {t: 84.4, part: 'cap'},
];
export const DURATION = 88.5;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Luna 16', subtitle: ''}, director: {enabled: false}, watermark: ''};
export const CAPTIONS = [
  [0.6, 4.8, '20/9/1970, 05:12 UT: Luna 16 bật động cơ hãm ở độ cao 13 km trên biển Fecunditatis.'],
  [5.2, 9.3, 'Ở đó đang là đêm: Mặt Trời dưới đường chân trời 22°. Chỉ có ánh sáng từ Trái Đất.'],
  [9.9, 14.0, 'Tắt máy ở độ cao 2,45 km, rơi tự do 43 giây, rồi bật lại ở 600 m.'],
  [14.4, 19.4, 'Từ 20 m hai động cơ nhỏ đỡ tàu xuống, tắt ở 2 m. 05:18 UT: chạm đất.'],
  [22.6, 27.2, 'Lần đầu tiên một tàu đáp xuống Mặt Trăng trong đêm. Hai đèn chiếu vào chỗ khoan.'],
  [28.2, 33.6, '06:03 UT mũi khoan xuống, 7 phút sâu được 35 cm thì gặp đá cứng: lõi đất nằm trong cần khoan.'],
  [35.2, 41.0, 'Cánh tay quay ngược lên, đưa lõi đất vào khoang trên đỉnh, rồi khoang được đóng kín.'],
  [42.6, 46.4, '21/9, 07:43:21 UT: tên lửa quay về rời tầng hạ cánh, đi thẳng lên.'],
  [46.9, 52.4, 'Đốt 53 giây đến 2,708 km/s, không cần điều khiển: đường bay đã được chọn để về thẳng Trái Đất.'],
  [53.5, 57.0, '24/9, 01:50 UT: khoang chứa mẫu đường kính 0,5 m tách ra, cách Trái Đất khoảng 48.000 km.'],
  [57.6, 62.2, '05:10 UT nó lao vào khí quyển ở 10,95 km/s, chịu tải tới 350 g.'],
  [63.0, 68.6, 'Dù hãm ở 14,5 km, dù chính ở 11 km. 05:26 UT: chạm đất ở thảo nguyên Kazakhstan.'],
  [84.8, 88.2, '101 gam đất Mặt Trăng: lần đầu một robot mang mẫu từ thiên thể khác về.'],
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
const KF = {
  desc: [[0, T.brake - 4], [1.8, T.brake + 6], [8.6, T.cut1 - 8], [9.6, T.cut1 + 1], [12.4, T.relight], [17.0, T.mainOff], [20.0, T.vernOff], [21.2, T.td + 0.5], [22, T.td + 3]],
  drill: [[0, T.td + 30], [3.0, T.lamps + 20], [5.6, T.drill0 - 2], [11.4, T.drill1], [12.8, T.pull1 + 20], [17.0, T.back1 + 10], [19.0, T.shut], [20, T.shut + 20]],
  lift: [[0, T.lift - 3.5], [4.6, T.lift + 1.6], [8.0, T.lift + 12], [10.2, T.lift + T.burn + 2], [11, T.lift + 70]],
  home: [[0, T.capSep - 2], [4.2, T.capSep + 14], [4.21, T.entry - 1.5], [9.6, T.entry + 18], [9.61, CHUTE.drogue + 4], [11.6, CHUTE.main + 6], [14.2, CHUTE.main + 40], [14.21, T.land - 30], [17.4, T.land + 3]],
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
const m3 = (a) => new THREE.Matrix3().set(...a);
// the capsule's sub-point at separation (MODEL): the Moon's direction at lift-off, under the Earth turned to 01:50 UT
const SEP_SUB = (() => {
  const m = moonEci(T.lift);
  const ra = Math.atan2(m[1], m[0]) / D2R;
  return {lat: Math.asin(m[2]) / D2R, lon: ((((ra - gmst(T.capSep)) % 360) + 540) % 360) - 180};
})();
export const SEP_ALT = 48000e3;
const GAM = -62 * D2R; // the entry angle (MODEL, mission.js)
/**
 * the world for a sequence at clock c: {world, pos, quat, moon | earth, ...}. The Moon: the site at the origin, x west,
 * z north. The Earth: the capsule at the origin, page +y the local up, x forward along the track (north: MODEL).
 */
export function missionGeom(seq, x) {
  if (seq === 'desc' || seq === 'drill' || seq === 'lift') {
    const sky = skyAt(x.t);
    const moon = {sun: sky.sun, earth: sky.earth, earthR: sky.earthR, earthRot: m3(earthBodyFromSite(x.t)), lightI: 2.4};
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
  // the Earth
  const sep = x.t < T.entry - 60;
  const sub = sep ? SEP_SUB : LAND;
  const M = bodyAt(sub.lat, sub.lon, 0);
  const sb = subsolar(x.t);
  const Mt = M.clone().transpose();
  const sun = unitLL(sb.lat, sb.lon).applyMatrix3(Mt).normalize();
  const alt = sep ? SEP_ALT : x.ent.h;
  const g = {world: 'earth', earth: {up: new V3(0, 1, 0), worldToBody: M, sun, alt}, pos: new V3(), quat: new THREE.Quaternion(), sub};
  if (!sep && x.t < CHUTE.drogue) {
    // nose (page -y) along the velocity: forward (+x) and down at the entry angle
    const v = new V3(Math.cos(GAM), Math.sin(GAM), 0);
    g.quat.setFromUnitVectors(Yv, v.clone().negate());
  }
  // the capsule's centre at the origin (the stage drifts off below it after the separation, 0.25 m/s: MODEL)
  g.capSep = sep ? Math.max(0, x.t - T.capSep) * 0.25 : 0;
  g.pos.set(0, -(L16.cap.c + g.capSep), 0).applyQuaternion(g.quat);
  return g;
}

// ------------------------------------------------------------ views (world metres; degrees)
export const SPACE_VIEWS = new Set(['descHigh', 'descLow', 'siteWide', 'drillCut', 'transfer', 'liftPad', 'liftFollow', 'sepView', 'entryView', 'chuteView']);
const DRILL_W = new V3();
const EARTH_W = new V3(...skyAt(T.td).earth);
const EARTH_AZ = (Math.atan2(EARTH_W.x, EARTH_W.z) * 180) / Math.PI;
// the section's side: the craft's +x in the world (the cut face looks that way)
const SEC_AZ = (() => {
  const v = new V3(1, 0, 0).applyAxisAngle(new V3(0, 1, 0), YAW);
  return (Math.atan2(v.x, v.z) * 180) / Math.PI;
})();
export const VIEW_FN = {
  descHigh: (u, m) => {
    const p = (m?.pos ?? new V3()).clone().addScaledVector(m?.axis ?? Yv, 1.8);
    return {tx: p.x, ty: p.y, tz: p.z, az: 120 + 1.2 * u, el: 8, d: 15, sx: 0, sy: -10};
  },
  descLow: (u, m) => {
    const p = (m?.pos ?? new V3()).clone().addScaledVector(m?.axis ?? Yv, 1.8);
    return {tx: p.x, ty: p.y, tz: p.z, az: -60 + 0.8 * u, el: 6 + 8 * Math.min(1, p.y / 400), d: 15, sx: 0, sy: -14};
  },
  siteWide: (u) => {
    // under the lander, looking up past the capsule at the Earth (behind it, in the WSW)
    const T = new V3(0, 3.6, 0).addScaledVector(EARTH_W, 6);
    return {tx: T.x, ty: T.y, tz: T.z, az: EARTH_AZ + 180 + 14 - 1.2 * u, el: -27, d: 14, sx: 0, sy: -80, fov: 60};
  },
  drillCut: (u) => ({tx: DRILL_W.x * 0.8, ty: 0.55, tz: DRILL_W.z * 0.8, az: SEC_AZ + 28 - 1.2 * u, el: 10, d: 5.4, sx: 0, sy: -16}),
  transfer: (u) => ({tx: DRILL_W.x * 0.35, ty: 2.4, tz: DRILL_W.z * 0.35, az: SEC_AZ + 60 + 1.6 * u, el: 12, d: 8.0, sx: 0, sy: -16}),
  liftPad: (u, m) => ({tx: 0, ty: 2.6 + (m?.asc ?? 0), tz: 0, az: 150 + 1.0 * u, el: 4, d: 13, sx: 0, sy: -14}),
  liftFollow: (u, m) => {
    const h = m?.asc ?? 0;
    return {tx: 0, ty: h + 2.6, tz: 0, az: 150 + 2 * u, el: -14, d: 9 + 0.0002 * h, sx: 0, sy: -14};
  },
  sepView: (u) => ({tx: 0, ty: -0.6, tz: 0, az: 40 + 1.6 * u, el: 84, d: 6.5, sx: 0, sy: -10}),
  entryView: (u) => ({tx: 0, ty: 0, tz: 0, az: 160 + 1.2 * u, el: 6, d: 5.0, sx: 0, sy: -10}),
  chuteView: (u) => ({tx: 0, ty: 3.0, tz: 0, az: 40 + 1.4 * u, el: -4, d: 17, sx: 0, sy: -10}),
  // studio
  hero: (u) => ({tx: 0, ty: 1.9, tz: 0, az: 34 + 1.6 * u, el: 12, d: 13, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 1.9, tz: 0, az: 200 + 1.6 * u, el: 20, d: 15, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 1.9, tz: 0, az: 10 + 2 * u, el: 58, d: 13, sx: 0, sy: -24}),
  under: (u) => ({tx: 0, ty: 1.5, tz: 0, az: 30 + 2 * u, el: -20, d: 12, sx: 0, sy: -24}),
  kt: (u) => ({tx: 0, ty: 1.0, tz: 0, az: 45 + 1.6 * u, el: 10, d: 8.6, sx: 0, sy: -24}),
  drill: (u) => ({tx: 0, ty: 1.4, tz: -1.2, az: 160 + 1.6 * u, el: 12, d: 9, sx: 0, sy: -24}),
  asc: (u) => ({tx: 0, ty: 2.7, tz: 0, az: 60 + 1.6 * u, el: 14, d: 6.2, sx: 0, sy: -24}),
  cap: (u) => ({tx: 0, ty: 3.42, tz: 0, az: 160 + 2 * u, el: 12, d: 2.4, sx: 0, sy: -24}),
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
export const camAt = (t, orbit = 0, m = null) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0], m);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const s0 = seqOfView(VIEWS[i][0]);
  const s1 = seqOfView(VIEWS[i - 1]?.[0] ?? -1);
  const same = prev && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && s0 === s1 && !(name === 'chuteView' || name === 'entryView' || name === 'drillCut');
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
  {a: 'ktdu', part: 'kt', name: 'ĐỘNG CƠ KTDU-417', sub: 'BUỒNG CHÍNH 1.920 KGF · 2 ĐỘNG CƠ NHỎ', views: ['descHigh']},
  {a: 'cap', part: 'cap', name: 'KHOANG CHỨA MẪU', sub: 'Ø 0,5 M · 35 KG', views: ['descHigh', 'transfer', 'sepView']},
  {a: 'leg', part: 'kt', name: '4 CHÂN ĐÁP', sub: 'GIẢM CHẤN · ĐẾ HÌNH ĐĨA', views: ['descLow']},
  {a: 'lamp', part: 'drill', name: '2 ĐÈN CHIẾU', sub: 'CHO CAMERA NHÌN CHỖ KHOAN', views: ['siteWide']},
  {a: 'drillUnit', part: 'drill', name: 'MÁY KHOAN GZU', sub: 'QUAY + ĐẬP · CẦN Ø 26 MM', views: ['siteWide', 'drillCut']},
  {a: 'drill_tip', part: 'drill', name: 'LÕI ĐẤT TRONG CẦN', sub: 'SÂU 35 CM · 7 PHÚT', views: ['drillCut']},
  {a: 'hatch', part: 'cap', name: 'NẮP KHOANG', sub: 'LÕI ĐẤT VÀO, ĐÓNG KÍN', views: ['transfer']},
  {a: 'asc', part: 'asc', name: 'TÊN LỬA QUAY VỀ', sub: '512 KG · 1 LẦN ĐỐT', views: ['liftPad']},
  {a: 'kt', part: 'kt', name: 'TẦNG HẠ CÁNH', sub: 'Ở LẠI LÀM BỆ PHÓNG', views: ['liftPad']},
  {a: 'cap', part: 'cap', name: 'KHOANG CHỨA MẪU', sub: 'VỎ CHỊU NHIỆT · DÙ · PIN', views: ['entryView']},
  {a: 'mainChute', part: 'cap', name: 'DÙ CHÍNH 10 M²', sub: 'MỞ Ở 11 KM', views: ['chuteView']},
  // studio
  {a: 'kt', part: 'kt', name: '4 BÌNH CẦU NHIÊN LIỆU', sub: 'NỐI THÀNH HÌNH VUÔNG'},
  {a: 'ktdu', part: 'kt', name: 'KTDU-417', sub: 'BẬT LẠI ĐƯỢC NHIỀU LẦN'},
  {a: 'leg', part: 'kt', name: 'CHÂN ĐÁP', sub: 'GIẢM CHẤN · ĐẾ HÌNH ĐĨA'},
  {a: 'torus', part: 'kt', name: 'KHOANG THIẾT BỊ HÌNH XUYẾN', sub: 'BỆ PHÓNG CỦA TÊN LỬA'},
  {a: 'drillUnit', part: 'drill', name: 'MÁY KHOAN GZU', sub: 'QUAY 190° RA NGOÀI'},
  {a: 'lamp', part: 'drill', name: 'ĐÈN · 2 CAMERA', sub: 'MẶT ĐẤT ĐIỀU KHIỂN'},
  {a: 'asc', part: 'asc', name: '3 BÌNH CẦU', sub: 'Ø 0,67 · 2 × Ø 0,53 M'},
  {a: 'ascEngine', part: 'asc', name: 'ĐỘNG CƠ CHÍNH', sub: '≈53 S · KHÔNG ĐIỀU KHIỂN'},
  {a: 'cyl', part: 'asc', name: 'KHOANG THIẾT BỊ Ø 0,56 M', sub: '4 ĂNG-TEN ROI'},
  {a: 'cap', part: 'cap', name: 'VỎ AMIĂNG-TEXTOLIT', sub: 'CHỊU NHIỆT KHI VÀO KHÍ QUYỂN'},
  {a: 'hatch', part: 'cap', name: 'NẮP NHẬN LÕI ĐẤT', sub: 'HỘP KÍN Ø 68 MM'},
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
/** g: geometry; d: display {section, focus, focusK}; view; since (seconds into the shot); rate (clock s / film s) */
export function craftState(seq, g, d, view, since = 0, rate = 1, fps = 60) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x ?? {};
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, clock: x.t ?? 0, world: space ? g.world : 'studio', pos: g.pos, quat: g.quat, moon: g.moon, earth: g.earth};
  st.drill = {swing: 0, feed: 0, depth: 0, insert: 0, hatch: 0, spin: 0, cored: 0, coreIn: false};
  st.engine = {main: 0, vern: 0, asc: 0};
  st.lamps = 0;
  st.ascent = 0;
  st.bloomK = 0.22;
  if (space) {
    if (g.world === 'moon') {
      st.drill = {swing: x.swing, feed: x.feed, depth: x.depth, insert: x.insert, hatch: x.hatch, spin: x.drilling ? x.t * 2.6 : 0, cored: x.cored, coreIn: x.coreIn};
      st.lamps = seq === 'drill' ? x.lamps : 0;
      if (seq === 'desc' && !x.landed) {
        const e = x.desc.engine;
        st.engine.main = e === 'main' ? 1 : 0;
        st.engine.vern = e === 'main' || e === 'vern' ? 1 : 0;
        // the ground's move per frame (m), to fade craters that would flicker in the time-lapse
        st.groundStep = (x.desc.vh * rate) / fps;
      }
      if (seq === 'lift') {
        st.ascent = g.asc;
        st.engine.asc = x.asc.burning ? 1 : 0;
        st.drill = {swing: 0, feed: 0, depth: 0, insert: 0, hatch: 0, spin: 0, cored: 0.35, coreIn: true};
      }
      st.shadowExt = view === 'siteWide' ? 9 : view === 'drillCut' ? 4 : 8;
      if (seq === 'desc') st.shadowAt = g.pos.clone().add(new V3(0, 1.5, 0));
      if (seq === 'lift') st.shadowAt = new V3(0, Math.min(g.asc, 30) + 2, 0);
      // the section: more fill on the cut (MINH HỌA lighting)
      if (view === 'siteWide') st.fillK = 1.4;
      if ((d.section ?? 0) > 0.05) st.fillK = 0.06 + 0.5 * d.section;
      st.bloomK = 0.35;
    } else {
      st.kt = false;
      st.drill = {swing: 0, feed: 0, depth: 0, insert: 0, hatch: 0, spin: 0, cored: 0.35, coreIn: true};
      const sep = x.t < T.entry - 60;
      st.capsuleOnly = !sep;
      st.capSep = g.capSep;
      st.ascent = 0;
      if (!sep) {
        const e = x.ent;
        // the sheath ∝ rho v^3, normalised to its peak (MODEL)
        const rho = Math.exp(-e.h / 7200);
        st.sheath = Math.min(1, (rho * (e.v / 1000) ** 3) / 2.2e-1) * (x.t < CHUTE.drogue ? 1 : 0);
        st.drogue = x.drogue;
        st.main = x.main;
        if (e.h < 3000) st.steppeY = -L16.cap.R - e.h; // the ground under the capsule (page metres)
      }
      st.shadowExt = view === 'chuteView' ? 8 : 4;
      st.fillK = 0.25;
      st.bloomK = 0.45;
    }
  } else {
    st.pos = new V3();
    st.quat = new THREE.Quaternion();
    const f = d.focus;
    const k = d.focusK;
    st.drill = {swing: f === 'drill' ? smoother((since - 0.4) / 1.6) * k : 0, feed: 0, depth: 0, insert: 0, hatch: f === 'cap' ? smoother((since - 0.6) / 0.8) * k : 0, spin: 0, cored: 0, coreIn: false};
    if (f === 'asc' || f === 'cap') st.section = Math.max(st.section ?? 0, smoother((since - 0.3) / 0.9) * k * (f === 'cap' ? 1 : 0.0));
    st.shadowExt = 8;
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
export const setDrillW = (v) => DRILL_W.copy(v);

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createStage({canvas, dayUrl: DAY_5K});
    setDrillW(st.craft.DRILL_XZ.clone().applyAxisAngle(new V3(0, 1, 0), YAW));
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
export {PARTS, RANGE};
