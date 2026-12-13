// Orion on Artemis I, the film. A pure function of t:
//  1. 16/11/2022, the night launch: the stack at ~80-90 km over the Atlantic under the last-quarter Moon (long
//     exposure: MINH HỌA), the 3 fairing panels off at T+3:11, the LAS flown off by its jettison motor at T+3:16, the
//     core stage's cut-off at T+8:03 and the separation.
//  2. The wings unfold (T+18:09, ~12 min), TLI on the ICPS's RL10 in the Earth's shadow (~18 min, 7.82 -> 10.10 km/s),
//     Orion off the ICPS at T+1:57:36 over Florida in the sunlight.
//  3. 21/11: the OMS-E burn 2 min 30 s behind the Moon, closest approach 130 km over the far side at 12:57 UTC (the Earth
//     hidden); 28/11 at 432,210 km: the wing-tip camera's view with the Moon and the Earth.
//  4. 11/12: CM/SM separation at 17:00:10, entry at 17:20:14 at 10.99 km/s, the skip, the forward bay cover, 2 drogues,
//     3 mains (Ø 35 m), splashdown off Baja California at ~17:40 at 7.6 m/s, the 5 uprighting bags.
//  5. The parts in the studio: the crew module, the service module, the LAS, the ICPS with the adapters.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {ascentAt, CA_H, downrange, ENTRY_SUB, flybyAt, gmst, inShadow, MAXD, moonEci, orbitAt, RE, RM, SEP_ALT, SEP_SUB, SPLASH, stateAt, subAt, sunEci, T, V_CA} from './mission.js';
import {bodyAt, createStage} from './stage.js';
import {EXPLODE, MAIN_L, ORI, PART_Y} from './craft.js';
import DAY_5K from './earth-dec-5k.js';
import NIGHT_2K from './earth-night-2k.js';
import MOON_1K from './moon-lro-1k.js';

export const SCRIPT = [
  {t: 0, seq: 'launch', view: 'ascTop'},
  {t: 0.4, display: 'labels'},
  {t: 5.6, view: 'lasView'},
  {t: 10.1, view: 'mecoView'},
  {t: 17, seq: 'tli', view: 'wingsView'},
  {t: 22.8, view: 'tliView'},
  {t: 28, view: 'sepIcps'},
  {t: 33, seq: 'moon', view: 'flyBurn'},
  {t: 37.5, view: 'flyCa'},
  {t: 43, view: 'selfie'},
  {t: 48.4, view: 'deepWide'},
  {t: 53, seq: 'home', view: 'sepView'},
  {t: 57.4, view: 'entryView'},
  {t: 63.4, view: 'skipView'},
  {t: 67, view: 'chuteView'},
  {t: 70, view: 'mainView'},
  {t: 75, view: 'splashView'},
  {t: 85, view: 'hero'},
  {t: 87.2, part: 'cm'},
  {t: 87.9, display: 'section'},
  {t: 89.6, display: 'section'},
  {t: 90.0, part: 'sm'},
  {t: 90.6, display: 'section'},
  {t: 92.4, display: 'section'},
  {t: 92.8, part: 'las'},
  {t: 95.6, part: 'icps'},
  {t: 98.4, part: 'icps'},
];
export const DURATION = 103;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Orion', subtitle: ''}, director: {enabled: false}, watermark: ''};
export const CAPTIONS = [
  [0.6, 5.0, '16/11/2022, 06:50 UTC: tên lửa SLS đưa Orion lên trong đêm. Chuyến bay thử, chưa chở người.'],
  [5.5, 9.8, 'Phút thứ 3: ba tấm vỏ quanh mô-đun dịch vụ bung ra, rồi tháp thoát hiểm tự đốt động cơ bay đi.'],
  [10.6, 16.4, 'Phút thứ 8: tầng lõi tắt 4 động cơ RS-25 ở độ cao ~157 km rồi tách ra.'],
  [17.6, 22.4, 'Bốn cánh pin mặt trời mở ra trong ~12 phút. Sải cánh 19 m.'],
  [23.2, 27.6, 'Tầng trên ICPS đốt ~18 phút trong bóng tối: từ 7,8 lên 10,1 km/s, đủ để bay tới Mặt Trăng.'],
  [28.4, 32.6, 'Gần 2 giờ sau khi phóng, Orion tách khỏi tầng trên và bay một mình.'],
  [33.6, 37.2, '21/11: động cơ chính của mô-đun châu Âu đốt 2,5 phút ở phía sau Mặt Trăng.'],
  [39.2, 42.8, '12:57 UTC: cách mặt đất 130 km, bay 2,28 km/s. Trái Đất khuất hẳn sau Mặt Trăng.'],
  [43.4, 48.0, '28/11: xa Trái Đất nhất, 432.210 km. Camera ở đầu cánh chụp Orion cùng Mặt Trăng và Trái Đất.'],
  [48.8, 52.6, 'Xa hơn mọi con tàu được thiết kế để chở người từng bay tới.'],
  [53.6, 57.0, '11/12, 17:00 UTC: khoang chỉ huy tách khỏi mô-đun dịch vụ. Mô-đun dịch vụ sẽ cháy trong khí quyển.'],
  [57.8, 63.0, '17:20 UTC: lao vào khí quyển ở 10,99 km/s. Lớp khí nóng rực bao quanh tấm chắn nhiệt.'],
  [63.6, 66.6, 'Lần đầu bay kiểu "nảy": xuống ~60 km, lên lại 87,6 km, rồi mới lao xuống hẳn.'],
  [67.3, 69.8, 'Ở 6,8 km: nắp trên bật ra, 2 dù hãm mở.'],
  [70.4, 74.6, 'Ở 1,9 km: 3 dù chính, mỗi chiếc rộng 35 m, hãm tàu còn 7,6 m/s.'],
  [75.6, 84.2, '17:40 UTC: hạ thủy ngoài khơi Baja California. 5 túi khí phồng lên giữ khoang đứng thẳng.'],
  [99.6, 102.6, '25,5 ngày, 2,25 triệu km: Orion sẵn sàng chở người.'],
];
const D2R = Math.PI / 180;
const V3 = THREE.Vector3;
const Yv = new V3(0, 1, 0);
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
  launch: [[0, 183], [2.4, 189], [5.6, 193.5], [6.2, 195.6], [10.0, 200.2], [10.01, 476], [13.0, 486], [14.0, 495], [17, 503]],
  tli: [[0, 1080], [5.8, T.wings + T.wingsDur + 40], [5.81, T.tli - 4], [11, T.tli + T.tliDur + 20], [11.01, T.oSep - 6], [16, T.oSep + 160]],
  moon: [[0, T.opf - 20], [4.5, T.opf + T.opfDur + 10], [7, T.ca], [10, T.ca + 600], [10.01, T.maxd - 900], [20, T.maxd + 900]],
  home: [[0, T.sep - 6], [4.4, T.sep + 50], [4.41, T.ei - 3], [8, T.ei + 115], [10.4, T.ei + 420], [14, T.ei + 800], [14.01, T.fbc - 3], [17, T.drogue + 25], [17.01, T.main - 2], [22, T.main + 120], [22.01, T.splash - 10], [27, T.splash + 40], [32, T.splash + 330]],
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
const unitLL = (lat, lon) => new V3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R));
const llOf = (v) => ({lat: Math.asin(Math.max(-1, Math.min(1, v.z))) / D2R, lon: Math.atan2(v.y, v.x) / D2R});
/** an inertial (ECI) direction in the Earth's body frame at clock t */
const eciToBody = (v, t) => {
  const g = gmst(t) * D2R;
  return new V3(v.x * Math.cos(g) + v.y * Math.sin(g), -v.x * Math.sin(g) + v.y * Math.cos(g), v.z);
};
const bodyToEciM = (t) => {
  const g = gmst(t) * D2R;
  return new THREE.Matrix3().set(Math.cos(g), -Math.sin(g), 0, Math.sin(g), Math.cos(g), 0, 0, 0, 1);
};
const eciToBodyM = (t) => bodyToEciM(t).transpose();
const vecOf = (a) => new V3(a[0], a[1], a[2]);
/** the Moon's body frame in ECI at t: X toward the Earth, Z the orbit's normal (no libration: MODEL) */
const moonFrame = (t) => {
  const m = vecOf(moonEci(t));
  const m2 = vecOf(moonEci(t + 3600));
  const X = m.clone().negate().normalize();
  const Z = m.clone().cross(m2).normalize();
  const Yb = Z.clone().cross(X).normalize();
  return {X, Y: Yb, Z, toBody: new THREE.Matrix3().set(X.x, X.y, X.z, Yb.x, Yb.y, Yb.z, Z.x, Z.y, Z.z)};
};
// the entry track: the great circle from the entry sub-point to the splash (MODEL), its heading at a point
const E0 = unitLL(ENTRY_SUB.lat, ENTRY_SUB.lon);
const E1 = unitLL(SPLASH.lat, SPLASH.lon);
const OMEGA = Math.acos(E0.dot(E1));
const slerpLL = (k) => {
  const a = Math.sin((1 - k) * OMEGA) / Math.sin(OMEGA);
  const b = Math.sin(k * OMEGA) / Math.sin(OMEGA);
  return E0.clone().multiplyScalar(a).addScaledVector(E1, b).normalize();
};
const headingAlong = (p, q) => {
  const lon = Math.atan2(p.y, p.x);
  const E = new V3(-Math.sin(lon), Math.cos(lon), 0);
  const N = p.clone().cross(E);
  const d = q.clone().sub(p);
  return Math.atan2(d.dot(E), d.dot(N)) / D2R;
};
const trackAt = (k) => {
  const p = slerpLL(k);
  const q = slerpLL(Math.min(1, k + 0.001));
  return {...llOf(p), heading: headingAlong(p, q)};
};
const HEAD_HOME = headingAlong(unitLL(SEP_SUB.lat, SEP_SUB.lon), E0);
// the selfie geometry (MODEL): Orion 432,210 km out, near the Earth-Moon line, ~4,000 km off it toward the orbit's normal
// so that the Earth shows just past the Moon's limb (as in the 28/11 wing-camera images); the Moon at 385,000 km [E]
const MOON_D = 385000e3;
const OFF = 4000e3;
const MOON_T = 3600 * 2; // the drift of the Sun's angle in the shot is ignored: one frame for the shot
function deepGeom(t) {
  const mf = moonFrame(T.maxd);
  const mHat = vecOf(moonEci(T.maxd)).normalize();
  const orion = mHat.clone().multiplyScalar(Math.sqrt(MAXD * MAXD - OFF * OFF)).addScaledVector(mf.Z, OFF);
  const toMoon = mHat.clone().multiplyScalar(MOON_D).sub(orion);
  const dMoon = toMoon.length();
  const toEarth = orion.clone().negate().normalize();
  const y = toMoon.clone().normalize().negate(); // page up: away from the Moon
  const x = toEarth.clone().addScaledVector(y, -toEarth.dot(y)).normalize();
  const z = x.clone().cross(y).normalize();
  const A = new THREE.Matrix3().set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z); // page -> ECI
  const At = A.clone().transpose();
  const sun = vecOf(sunEci(t)).applyMatrix3(At).normalize();
  const earth = toEarth.clone().applyMatrix3(At).normalize();
  void MOON_T;
  return {
    sun: sun.toArray(),
    earth: earth.toArray(),
    earthR: Math.asin(RE / MAXD),
    earthRot: eciToBodyM(t).multiply(A),
    moonRot: mf.toBody.clone().multiply(A),
    altOff: dMoon - RM,
    dMoon,
    angle: Math.acos(Math.min(1, toEarth.dot(toMoon.clone().normalize()))) / D2R,
  };
}
/** the sub-point on the far side under the flyby: along the Moon's equator through lon 180° (MODEL track), x east */
function flyGeom(t) {
  const s = V_CA * (t - T.ca);
  const lon = 180 + (s / RM) / D2R;
  const M = bodyAt(0, lon, 90); // page -> Moon body
  const mf = moonFrame(t);
  const Mt = M.clone().transpose();
  const sunB = vecOf(sunEci(t)).applyMatrix3(mf.toBody);
  const sun = sunB.applyMatrix3(Mt).normalize();
  const earth = new V3(1, 0, 0).applyMatrix3(Mt).normalize(); // the Earth along body +X
  const toEci = mf.toBody.clone().transpose().multiply(M); // page -> ECI
  return {sun: sun.toArray(), earth: earth.toArray(), earthR: Math.asin(RE / 384000e3), earthRot: eciToBodyM(t).multiply(toEci), moonRot: M, altOff: flybyAt(t).h, groundOff: [s, 0], lon};
}
/** the Earth's world at a sub-point (lat, lon), track heading, altitude, clock: sun (and Moon) in the page frame */
function earthAt(sub, heading, alt, t) {
  const M = bodyAt(sub.lat, sub.lon, heading);
  const Mt = M.clone().transpose();
  const sun = eciToBody(vecOf(sunEci(t)), t).applyMatrix3(Mt).normalize();
  const moon = eciToBody(vecOf(moonEci(t)), t).applyMatrix3(Mt).normalize();
  return {up: new V3(0, 1, 0), worldToBody: M, sun, realSun: sun, moon, alt};
}
/** the night look (MINH HỌA): the scene lit by the Moon with a long exposure, the city lights on */
const nightOf = (e) => ({...e, sun: e.moon, realSun: e.sun, groundK: 0.11, nightK: 2.6, disc: [0.85, 0.85, 0.88], keyI: 1.6, keyCol: '#d6def5', night: true});
/** the stack's axis: along the velocity, the flight-path angle up from the local horizontal (page +x = the track) */
const axisQ = (gam) => new THREE.Quaternion().setFromUnitVectors(Yv, new V3(Math.cos(gam), Math.sin(gam), 0));

/**
 * the world for a sequence at clock c: {world, pos, quat, moon | earth, ...}. The Earth: the craft near the origin, page
 * +y the local up, +x along the track. The Moon: page -y toward the Moon's centre.
 */
export function missionGeom(seq, x) {
  const t = x.t;
  if (seq === 'launch') {
    const a = ascentAt(t);
    const b = ascentAt(t + 1);
    const gam = Math.atan2(b.h - a.h, Math.max(50, b.s - a.s));
    const sub = subAt(t);
    const e = nightOf(earthAt(sub, sub.heading, a.h, t));
    return {world: 'earth', earth: e, pos: new V3(), quat: axisQ(gam), gamma: gam, coreSepDist: Math.max(0, t - T.coreSep) * 1.6 + Math.max(0, t - T.coreSep) ** 2 * 0.05, sub};
  }
  if (seq === 'tli') {
    const o = orbitAt(t);
    const sub = subAt(t);
    const dark = inShadow(t, sub.lat, sub.lon, o.h);
    let e = earthAt(sub, sub.heading, o.h, t);
    if (dark) e = nightOf(e);
    return {world: 'earth', earth: e, pos: new V3(), quat: axisQ(0), sub, dark};
  }
  if (seq === 'moon') {
    if (t < T.ca + 86400) {
      const f = flyGeom(t);
      return {world: 'moon', moon: {...f, lightI: 4.4, stars: 0.2}, pos: new V3(), quat: axisQ(0), fly: f};
    }
    const d = deepGeom(t);
    // Orion turned so that wing 1 (azimuth 45° on the ESM) points away from the Moon (page +y): the wing camera looks back
    // past the crew module at the Moon (MODEL attitude)
    const wingDir = new V3(Math.sin(Math.PI / 4), 0, Math.cos(Math.PI / 4));
    const q = new THREE.Quaternion().setFromUnitVectors(wingDir, Yv);
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(Yv, 0.5));
    // wing 1's tip (the builder: root at r 2.19, yoke 0.6 m, 3 panels of 2.2 m, y -0.75)
    const R = ORI.esm.r + 0.14 + ORI.esm.wing.yoke + 3 * ORI.esm.wing.L;
    const wingTip = wingDir.clone().multiplyScalar(R).setY(ORI.esm.wingY + 0.06).applyQuaternion(q);
    return {world: 'moon', moon: {...d, lightI: 4.4, stars: 0.18}, pos: new V3(), quat: q, deep: d, wingTip};
  }
  // home
  const sepPhase = t < T.ei - 60;
  const chute = t >= T.fbc - 5;
  let sub;
  let heading = HEAD_HOME;
  let alt;
  if (sepPhase) {
    sub = SEP_SUB;
    alt = SEP_ALT;
  } else if (chute) {
    sub = SPLASH;
    heading = trackAt(0.999).heading;
    alt = x.ent.h;
  } else {
    const tr = trackAt(Math.min(0.999, downrange(t - T.ei)));
    sub = {lat: tr.lat, lon: tr.lon};
    heading = tr.heading;
    alt = x.ent.h;
  }
  const e = earthAt(sub, heading, alt, t);
  const g = {world: 'earth', earth: e, pos: new V3(), quat: new THREE.Quaternion(), sub};
  if (sepPhase) {
    // the heat shield ahead along the track (page +x), the service module ahead of it, pushed off (MODEL)
    g.quat.setFromUnitVectors(Yv, new V3(-1, 0, 0));
    g.cmSepDist = Math.max(0, t - T.sep) * 0.5;
  } else if (!chute) {
    // heat shield (CM -y) along the velocity: forward (+x) and down at the flight-path angle, ~17° trim (MODEL)
    const a = x.ent;
    const b = stateAt(t + 1).ent;
    const gam = Math.atan2(b.h - a.h, Math.max(50, a.v));
    const v = new V3(Math.cos(gam), Math.sin(gam), 0);
    g.quat.setFromUnitVectors(Yv, v.clone().negate());
    g.quat.premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), -17 * D2R));
    g.gamma = gam;
    g.cmSepDist = 9999;
  } else {
    g.cmSepDist = 9999;
    // under the chutes the CM hangs apex up; on the sea it rocks on the swell (MODEL)
    const k = Math.max(0, t - T.splash);
    const rock = Math.min(1, k / 3);
    g.quat.setFromEuler(new THREE.Euler(0.05 * rock * Math.sin(t * 0.9), 0, 0.06 * rock * Math.sin(t * 0.7 + 1)));
    g.seaY = -x.ent.h + (k > 0 ? 1.1 * smoother(k / 2.5) + 0.25 * Math.sin(t * 0.8) * rock : 0);
    g.foam = k > 0 ? Math.max(0, 1 - k / 90) : 0;
  }
  return g;
}

// ------------------------------------------------------------ views (world metres; degrees)
export const SPACE_VIEWS = new Set(['ascTop', 'lasView', 'mecoView', 'wingsView', 'tliView', 'sepIcps', 'flyBurn', 'flyCa', 'selfie', 'deepWide', 'sepView', 'entryView', 'skipView', 'chuteView', 'mainView', 'splashView']);
const MIDY = (PART_Y.las + 3 + PART_Y.icps - 4) / 2;
// a point on the stack's axis (craft y) in the page frame
const onAxis = (m, y) => new V3(0, y, 0).applyQuaternion(m?.quat ?? new THREE.Quaternion());
const camAround = (p, az, el, d, sy = -20, fov) => ({tx: p.x, ty: p.y, tz: p.z, az, el, d, sx: 0, sy, ...(fov ? {fov} : {})});
export const VIEW_FN = {
  // the launch: the camera beside the upper stack, the plume below, the night Atlantic and the lit coast behind
  ascTop: (u, m) => {
    const k = smoother(u / 5.6);
    return camAround(onAxis(m, -40 + 36 * k), -60 + 1.3 * u, 12, 135 - 95 * k, -10);
  },
  lasView: (u, m) => {
    const up = m?.x?.lasUp ?? 0;
    return camAround(onAxis(m, 2 + Math.min(up, 140) * 0.45), -48 + 1.2 * u, 10, 42 + Math.min(up, 220) * 0.55, -10);
  },
  mecoView: (u, m) => {
    const sd = m?.coreSepDist ?? 0;
    return camAround(onAxis(m, -22 - sd * 0.4), 118 + 1.4 * u, 12, 95 + sd * 1.1, -10);
  },
  // the orbit: Orion on the ICPS, the Earth below
  wingsView: (u, m) => camAround(onAxis(m, -2.5), 30 + 2.0 * u, 22, 30, -20),
  tliView: (u, m) => camAround(onAxis(m, -9), -140 + 1.4 * u, 12, 42, -10),
  sepIcps: (u, m) => {
    const d = m?.x?.oSepDist ?? 0;
    return camAround(onAxis(m, -4 - d * 0.5), 20 + 1.4 * u, 18, 44 + d * 0.9, -16);
  },
  // the Moon: Orion flies +x (CM ahead), the far side 130 km below
  flyBurn: (u, m) => camAround(onAxis(m, -1.5), -128 + 1.6 * u, 44, 26, -60),
  flyCa: (u) => camAround(new V3(1, 0, 0), 64 + 1.4 * u, 22, 30, -80),
  // the wing-tip camera: at the tip of wing 1, looking back past the crew module (the Moon below, page -y)
  // the wing-tip camera's view, pulled back (MODEL): beyond wing 1, looking down past Orion at the Moon and the Earth
  selfie: (u, m) => {
    const w = m?.wingTip ?? new V3(0, 9.4, 0);
    const az = Math.atan2(w.x, w.z) / D2R;
    return {tx: 0, ty: 0, tz: 0, az: az + 20 + 0.8 * u, el: 77 - 0.3 * u, d: 30, sx: 60, sy: -130, fov: 50};
  },
  deepWide: (u) => ({tx: 0, ty: 0, tz: 0, az: 200 + 1.6 * u, el: 75, d: 38, sx: -60, sy: -120, fov: 46}),
  // the return: the Pacific below
  sepView: (u, m) => {
    const sd = Math.min(m?.cmSepDist ?? 0, 60);
    return camAround(new V3(0.3 + sd * 0.5, 0, 0), 200 + 1.4 * u, 58, 30 + sd * 0.8, -40);
  },
  entryView: (u) => camAround(new V3(0, 0.6, 0), 34 + 1.2 * u, 8, 15.5, -10),
  skipView: (u) => camAround(new V3(0, 0.6, 0), -32 + 1.2 * u, 14, 19, -10),
  chuteView: (u) => camAround(new V3(0, 13, 0), 40 + 1.4 * u, 2, 64, -20),
  mainView: (u, m) => {
    const o = Math.min(1, m?.x?.main ?? 0);
    return camAround(new V3(0, 12 + 16 * o, 0), 60 + 1.4 * u, -6, 80 + 75 * o, -10);
  },
  splashView: (u) => camAround(new V3(0, 2.6, 0), 150 + 1.3 * u, 8, 26, -10),
  // studio
  hero: (u) => ({tx: 0, ty: MIDY, tz: 0, az: 34 + 1.6 * u, el: 10, d: 95, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: MIDY, tz: 0, az: 200 + 1.6 * u, el: 20, d: 82, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: MIDY, tz: 0, az: 10 + 2 * u, el: 58, d: 74, sx: 0, sy: -24}),
  under: (u) => ({tx: 0, ty: MIDY, tz: 0, az: 30 + 2 * u, el: -20, d: 74, sx: 0, sy: -24}),
  cm: (u) => ({tx: 0, ty: PART_Y.cm, tz: 0, az: -70 + 1.6 * u, el: 14, d: 21, sx: 0, sy: -24}),
  sm: (u) => ({tx: 0, ty: PART_Y.sm, tz: 0, az: -60 + 1.6 * u, el: 22, d: 50, sx: 0, sy: -24}),
  las: (u) => ({tx: 0, ty: PART_Y.las, tz: 0, az: 30 + 1.6 * u, el: 10, d: 34, sx: 0, sy: -24}),
  icps: (u) => ({tx: 0, ty: PART_Y.icps, tz: 0, az: 40 + 1.6 * u, el: 12, d: 46, sx: 0, sy: -24}),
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
const CUT = new Set(['mecoView', 'tliView', 'sepIcps', 'flyCa', 'selfie', 'deepWide', 'entryView', 'chuteView', 'splashView', 'skipView']);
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
  {a: 'las', part: 'las', name: 'THÁP THOÁT HIỂM', sub: 'KÉO KHOANG RA KHI CÓ SỰ CỐ', views: ['ascTop']},
  {a: 'saj', part: 'sm', name: '3 TẤM VỎ BẢO VỆ', sub: 'ÔM QUANH MÔ-ĐUN DỊCH VỤ', views: ['ascTop']},
  {a: 'rsPlume', part: 'icps', name: '4 ĐỘNG CƠ RS-25', sub: 'LUỒNG LỬA LOE RỘNG Ở ~80 KM', views: ['ascTop']},
  {a: 'jetPlume', part: 'las', name: 'ĐỘNG CƠ TÁCH THÁP', sub: '178 KN · CHÁY ~1,5 GIÂY', views: ['lasView']},
  {a: 'cm', part: 'cm', name: 'KHOANG CHỈ HUY', sub: 'LỘ RA SAU KHI THÁP BAY ĐI', views: ['lasView']},
  {a: 'core', part: 'icps', name: 'TẦNG LÕI', sub: 'RƠI VỀ, CHÁY TRÊN THÁI BÌNH DƯƠNG', views: ['mecoView']},
  {a: 'icps', part: 'icps', name: 'TẦNG TRÊN ICPS', sub: '1 ĐỘNG CƠ RL10B-2', views: ['mecoView', 'sepIcps']},
  {a: 'wing', part: 'sm', name: 'CÁNH PIN MẶT TRỜI', sub: '4 CÁNH × 3 TẤM · 11 KW', views: ['wingsView']},
  {a: 'esm', part: 'sm', name: 'MÔ-ĐUN DỊCH VỤ CHÂU ÂU', sub: 'ĐIỆN, NƯỚC, KHÍ, ĐỘNG CƠ', views: ['wingsView']},
  {a: 'tli', part: 'icps', name: 'ĐỘNG CƠ RL10B-2', sub: '110 KN · LỬA: MINH HỌA', views: ['tliView']},
  {a: 'sa', part: 'icps', name: 'CÔN NỐI', sub: 'Ở LẠI VỚI TẦNG TRÊN', views: ['sepIcps']},
  {a: 'omsPlume', part: 'sm', name: 'ĐỘNG CƠ OMS-E', sub: '26,6 KN · TỪ TÀU CON THOI', views: ['flyBurn']},
  {a: 'aux', part: 'sm', name: '8 ĐỘNG CƠ PHỤ', sub: '490 N MỖI CHIẾC', views: ['flyBurn']},
  {a: 'wingTip0', part: 'sm', name: 'CAMERA ĐẦU CÁNH', sub: 'MỖI CÁNH MỘT CHIẾC', views: ['deepWide']},
  {a: 'cma', part: 'sm', name: 'MÔ-ĐUN DỊCH VỤ', sub: 'BỊ BỎ LẠI, CHÁY TRONG KHÍ QUYỂN', views: ['sepView']},
  {a: 'heatshield', part: 'cm', name: 'TẤM CHẮN NHIỆT Ø 5 M', sub: '186 KHỐI AVCOAT · PLASMA: MINH HỌA', views: ['entryView']},
  {a: 'drogue', part: 'cm', name: '2 DÙ HÃM Ø 7 M', sub: 'MỞ Ở 6,8 KM', views: ['chuteView']},
  {a: 'mains', part: 'cm', name: '3 DÙ CHÍNH Ø 35 M', sub: 'MỞ Ở 1,9 KM', views: ['mainView']},
  {a: 'bags', part: 'cm', name: '5 TÚI KHÍ HELI', sub: 'GIỮ KHOANG ĐỨNG THẲNG', views: ['splashView']},
  // studio
  {a: 'windows', part: 'cm', name: '4 CỬA SỔ', sub: 'CHO PHI CÔNG NHÌN RA'},
  {a: 'hatch', part: 'cm', name: 'CỬA BÊN', sub: 'LỐI VÀO KHOANG'},
  {a: 'rcs_cm', part: 'cm', name: '12 ĐỘNG CƠ NHỎ', sub: 'GIỮ TƯ THẾ KHI VÀO KHÍ QUYỂN'},
  {a: 'heatshield', part: 'cm', name: 'TẤM CHẮN NHIỆT', sub: 'Ø 5,03 M · 186 KHỐI'},
  {a: 'chutes', part: 'cm', name: '11 DÙ', sub: '3 NẮP + 2 HÃM + 3 MỒI + 3 CHÍNH'},
  {a: 'omse', part: 'sm', name: 'ĐỘNG CƠ OMS-E', sub: '26,6 KN'},
  {a: 'tanks', part: 'sm', name: 'BÌNH NHIÊN LIỆU', sub: '4 BÌNH × 2.000 LÍT'},
  {a: 'rcs_esm', part: 'sm', name: '24 ĐỘNG CƠ RCS', sub: '6 CỤM × 4'},
  {a: 'wing', part: 'sm', name: 'CÁNH PIN', sub: 'SẢI 19 M · XOAY 2 TRỤC'},
  {a: 'cma', part: 'sm', name: 'ADAPTER (MỸ)', sub: 'NỐI KHOANG VỚI MÔ-ĐUN CHÂU ÂU'},
  {a: 'jettison', part: 'las', name: 'ĐỘNG CƠ TÁCH THÁP', sub: 'ĐỘNG CƠ DUY NHẤT ĐƯỢC ĐỐT'},
  {a: 'acm', part: 'las', name: 'ĐỘNG CƠ LÁI', sub: '8 VAN · CHUYẾN NÀY: GIẢ'},
  {a: 'abort', part: 'las', name: 'ĐỘNG CƠ THOÁT HIỂM', sub: '4 MIỆNG PHUN · CHUYẾN NÀY: GIẢ'},
  {a: 'las', part: 'las', name: 'VỎ CHE KHOANG', sub: 'BẢO VỆ CỬA SỔ, TẤM ỐP'},
  {a: 'rl10', part: 'icps', name: 'ĐỘNG CƠ RL10B-2', sub: '110 KN · HYDRO + OXY LỎNG'},
  {a: 'icps', part: 'icps', name: 'TẦNG TRÊN ICPS', sub: 'Ø 5,1 M · ĐẨY ORION RA KHỎI QUỸ ĐẠO'},
  {a: 'sa', part: 'icps', name: 'CÔN NỐI + 10 VỆ TINH NHỎ', sub: 'TRONG VÒNG NỐI OSA'},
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
/** g: geometry; d: display {section, focus, focusK}; view */
export function craftState(seq, g, d, view) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x ?? {};
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, clock: x.t ?? 0, world: space ? g.world : 'studio', pos: g.pos, quat: g.quat, moon: g.moon, earth: g.earth};
  st.engine = {rs: 0, rl10: 0, oms: 0, jet: 0};
  st.bloomK = 0.22;
  if (space) {
    if (seq === 'launch') {
      st.mode = 'ascent';
      st.saj = x.saj;
      st.sajFly = x.t > T.saj + 4 ? (x.t - T.saj - 4) * 9 : 0;
      st.lasUp = x.lasUp;
      st.coreSep = x.coreSep ? g.coreSepDist : 0;
      st.engine.rs = x.coreOff ? Math.max(0, 1 - (x.t - T.meco) / 1.5) : 1;
      st.engine.jet = x.t >= T.las && x.t < T.las + 1.6 ? 1 : 0;
      st.shadowExt = 30;
      st.fillK = 0.32;
      st.bloomK = 0.55;
    } else if (seq === 'tli') {
      st.mode = 'tli';
      st.wings = x.wings;
      st.oSepDist = x.oSepDist;
      st.engine.rl10 = x.tliBurn ? 1 : 0;
      st.shadowExt = view === 'sepIcps' ? 30 : 16;
      st.fillK = g.dark ? 0.3 : 0.22;
      st.bloomK = g.dark ? 0.5 : 0.3;
    } else if (seq === 'moon') {
      st.mode = 'moon';
      st.wings = 1;
      st.engine.oms = x.oms ? 1 : 0;
      st.wingPoint = 0;
      st.shadowExt = 14;
      st.fillK = 0.16;
      st.bloomK = 0.3;
    } else {
      st.mode = x.t >= T.fbc - 5 ? 'splash' : 'home';
      st.wings = 1;
      st.cmSepDist = g.cmSepDist;
      if (x.t >= T.ei - 60 && x.t < T.fbc) {
        const e = x.ent;
        // the sheath ∝ rho v^3, normalised to its peak (MODEL)
        const rho = Math.exp(-e.h / 7200);
        st.sheath = Math.min(1, (rho * (e.v / 1000) ** 3) / 1.6e-2);
      }
      st.char = x.char;
      st.fbc = x.fbc;
      st.drogue = x.drogue;
      st.main = x.t < T.splash + 1 ? x.main : Math.max(0, 1 - (x.t - T.splash - 1) / 1.2) * x.main; // released at splashdown
      st.bags = x.bags;
      if (g.seaY !== undefined && g.seaY > -6000) st.seaY = g.seaY;
      st.foam = g.foam ?? 0;
      st.shadowExt = view === 'mainView' ? 60 : view === 'chuteView' ? 30 : 10;
      st.fillK = 0.25;
      st.bloomK = view === 'entryView' || view === 'skipView' ? 0.5 : 0.25;
    }
  } else {
    st.pos = new V3();
    st.quat = new THREE.Quaternion();
    st.mode = 'studio';
    st.explode = 1;
    st.wings = 1;
    st.shadowExt = 26;
    st.bloomK = 0.06;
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
    const st = createStage({canvas, dayUrl: DAY_5K, nightUrl: NIGHT_2K, moonUrl: MOON_1K});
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
        const cs = craftState(seq, g, {section: easedDisplay('section', t, 0.9), focus: focus || pf, focusK: fk}, view);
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
export {PARTS, EXPLODE, MAIN_L, ORI, CA_H, MAXD};
