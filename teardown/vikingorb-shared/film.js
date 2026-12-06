// Viking 1 Orbiter, the film. A pure function of t:
//  1. 19/06/1976 22:20:43: the engine burns 37 min 36 s at Mars, 1,097 m/s off, ~1,060 kg of propellant gone.
//  2. The 42-hour ellipse, 1,513 x 50,351 km; MOT-1 on 21/06 trims it to 24 h 39 min, one Mars day.
//  3. 22/06: the cameras tile Chryse, 40 x 44 km a frame; too rough: the 4 July landing is called off.
//  4. 20/07 08:32: the capsule leaves 18,000 km up; the orbiter sloshes and holds.
//  5. The orbiter dives toward Chryse behind the lander and hears it down at 11:53:06; first picture via the relay.
//  6. 25/07: frame 35A72 over Cydonia, the "Face".
//  7. 20/02/1977: Phobos 88 km away at 2.2 km/s.
//  8. The parts in space; the closing card.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {D2R, DEORBIT, ENTRY, kepler, moiAt, MOT1, ORB_LAND, ORB_MOI, ORB_PHO, ORB_SYNC, planeXY, RM, T, VL1} from './mission.js';
import {bodyDir, createVOStage, localFrame, worldToBody} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'moi', view: 'moiWide'},
  {t: 0.4, display: 'labels'},
  {t: 4.6, view: 'moiBurn'},
  {t: 8.8, view: 'moiEngine'},
  {t: 13.2, seq: 'orbit', view: 'orbitWide'},
  {t: 24.6, seq: 'chryse', view: 'chryseDown'},
  {t: 32.2, seq: 'sep', view: 'sepClose'},
  {t: 36.4, view: 'sepDrift'},
  {t: 40.6, seq: 'relay', view: 'relayWide'},
  {t: 50.2, seq: 'face', view: 'faceDown'},
  {t: 58.2, seq: 'phobos', view: 'phobosPass'},
  {t: 64.4, seq: 'tour', view: 'hero'},
  {t: 66.2, part: 'bus'},
  {t: 68.8, part: 'prop'},
  {t: 71.4, part: 'wings'},
  {t: 74.0, part: 'hga'},
  {t: 76.6, part: 'scan'},
  {t: 79.2, part: 'capsule'},
  {t: 81.8, part: 'capsule'},
];
export const DURATION = 88;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Viking 1 Orbiter', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
// the periapsis pass over Chryse on 22/06 (the third periapsis; pictures began then [S]) and the frames, every 4.48 s [S]
export const CHRYSE = {c0: ORB_SYNC.tp + ORB_SYNC.P - 200, frames: 24, cad: 4.48};
CHRYSE.f0 = CHRYSE.c0 + 30;
// Phobos: closest approach 88 km at 2.2 km/s [S]; clock = seconds from closest approach
export const PHO = {d: 88e3, v: 2200, h: 9378e3 - RM};
// the clock (UTC s) against seconds into the sequence
const KF = {
  moi: [[0, T.moiIgn - 300], [2.2, T.moiIgn - 4], [2.8, T.moiIgn + 30], [12.4, T.moiEnd - 20], [13.2, T.moiEnd + 120]],
  orbit: [[0, T.moiEnd + 300], [6.6, T.mot1 - 900], [7.4, T.mot1End + 200], [11.4, T.mot1End + 0.5 * ORB_SYNC.P]],
  chryse: [[0, CHRYSE.c0], [7.6, CHRYSE.f0 + CHRYSE.frames * CHRYSE.cad + 25]],
  sep: [[0, T.sep - 20], [1.0, T.sep + 1], [4.2, T.sep + 40], [8.4, T.sep + 700]],
  relay: [[0, T.sep + 700], [3.0, DEORBIT + 3600], [6.2, T.td - 30], [7.4, T.td + 120], [9.6, T.td + 1200]],
  face: [[0, T.face - 70], [2.4, T.face - 3], [3.0, T.face + 3], [8.0, T.face + 60]],
  phobos: [[0, -60], [6.2, 60]],
  tour: [[0, 0], [24, 24]],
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

// ------------------------------------------------------------ geometry
const UP = new V3(0, 1, 0);
// the Sun: subsolar latitude ~25° N in June-July 1976 (Ls 84-97°) [D]; longitude so that Chryse (VL-1) sees 16:13 local
// time at touchdown [S]; for 35A72 so that the Sun stands 20° over Cydonia in the afternoon [S/D]; Phobos: MODEL
const SUN_76 = bodyDir(25, -111);
const SUN_FACE = bodyDir(25.2, -94.2);
const SUN_PHO = bodyDir(-22, 40);
/** an orbit's plane in body coordinates: p (periapsis), q (motion there) */
function planeOf(o) {
  const p = bodyDir(o.latP, o.lonP);
  const {east, north} = localFrame(p);
  const q = north.clone().multiplyScalar(Math.cos(o.headA)).addScaledVector(east, Math.sin(o.headA)).normalize();
  return {p, q};
}
const PL = new Map([ORB_MOI, ORB_SYNC, ORB_LAND, ORB_PHO].map((o) => [o, planeOf(o)]));
/** body position (m from Mars's centre) at true anomaly nu */
export const bodyPos = (o, nu) => {
  const {p, q} = PL.get(o);
  const [x, y] = planeXY(o, nu);
  return p.clone().multiplyScalar(x).addScaledVector(q, y);
};
// the orbit views' frame: the world's up is the MOI periapsis direction, the craft at the ground point below it (h = 0)
const OV = (() => {
  const sub = PL.get(ORB_MOI).p.clone();
  const R = worldToBody(sub, 0);
  const Rt = R.clone().transpose();
  const MC = new V3(0, -RM, 0);
  const w = (b) => b.clone().applyMatrix3(Rt).add(MC);
  const q = PL.get(ORB_MOI).q.clone().applyMatrix3(Rt);
  const n = new V3().crossVectors(UP, q).normalize();
  return {sub, R, Rt, MC, w, q, n};
})();
const ellipsePts = (o, n = 360) => {
  const out = new Float32Array((n + 1) * 3);
  for (let i = 0; i <= n; i++) {
    const p = OV.w(bodyPos(o, (i / n) * Math.PI * 2 - Math.PI));
    out.set([p.x, p.y, p.z], i * 3);
  }
  return out;
};
const ELL = {moi: ellipsePts(ORB_MOI), sync: ellipsePts(ORB_SYNC), land: ellipsePts(ORB_LAND), pho: ellipsePts(ORB_PHO)};
const PHOBOS_ORBIT = (() => {
  // Phobos: a circle of 9,378 km radius near the equator [S]
  const out = new Float32Array(361 * 3);
  for (let i = 0; i <= 360; i++) {
    const a = (i / 360) * Math.PI * 2;
    const p = OV.w(new V3(Math.cos(a), Math.sin(a), 0.017).multiplyScalar(9378e3));
    out.set([p.x, p.y, p.z], i * 3);
  }
  return out;
})();
const SITE_B = bodyDir(VL1.lat, VL1.lonE);
const A1_B = bodyDir(19.5, -34); // landing site A-1, Chryse [S]
const FACE_B = bodyDir(40.9, -9.45); // the "Face", Cydonia [E]
/** the lander's place (body, m) during the relay: with the orbiter until the deorbit burn, then ahead and down (MINH HỌA) */
export function landerPos(c) {
  const ko = kepler(ORB_LAND, Math.min(c, ENTRY.c));
  if (c <= DEORBIT) return bodyPos(ORB_LAND, ko.nu).multiplyScalar(1.00002);
  if (c <= ENTRY.c) {
    const s = smoother((c - DEORBIT) / (ENTRY.c - DEORBIT));
    const lead = 20 * D2R * s;
    const nu = ko.nu + lead;
    const dir = bodyPos(ORB_LAND, nu).normalize();
    const r = Math.exp(Math.log(ko.r) + (Math.log(RM + ENTRY.h) - Math.log(ko.r)) * s ** 1.5);
    return dir.multiplyScalar(r);
  }
  const ke = kepler(ORB_LAND, ENTRY.c);
  const e0 = bodyPos(ORB_LAND, ke.nu + 20 * D2R).normalize();
  const s = Math.min(1, (c - ENTRY.c) / (T.td - ENTRY.c));
  const dir = e0.clone().lerp(SITE_B, smoother(s)).normalize();
  return dir.multiplyScalar(RM + ENTRY.h * (1 - s) ** 1.6);
}
/** the sub-point and altitude of an orbit at clock c */
const onOrbit = (o, c) => {
  const k = kepler(o, c);
  return {k, sub: bodyPos(o, k.nu).normalize(), h: k.h};
};

/** everything the stage needs for clock c of sequence seq */
export function momentOf(seq, c) {
  if (seq === 'moi') {
    const x = moiAt(c);
    // the craft over the approach, ~23° N (MODEL longitude, lit side)
    return {seq, x, h: x.h, sub: bodyDir(14, -62), sunB: SUN_76};
  }
  if (seq === 'orbit') {
    const o = c < T.mot1 ? ORB_MOI : ORB_SYNC;
    const k = kepler(o, c);
    return {seq, x: {c, o, k, mot1: c >= T.mot1, burn: c >= T.mot1 && c < T.mot1End}, h: 0, sub: OV.sub, sunB: SUN_76, orbitView: true, craftW: OV.w(bodyPos(o, k.nu))};
  }
  if (seq === 'chryse') {
    const {k, h} = onOrbit(ORB_SYNC, c);
    const n = Math.max(0, Math.min(CHRYSE.frames, (c - CHRYSE.f0) / CHRYSE.cad));
    // the orbiter beside Chryse (its sub-point: MODEL), looking down at A-1
    return {seq, x: {c, k, h, frames: n}, h, sub: bodyDir(12, -36), sunB: SUN_76};
  }
  if (seq === 'sep') {
    const {k, sub, h} = onOrbit(ORB_LAND, c);
    return {seq, x: {c, k, h, d: Math.max(0, 0.3 * (c - T.sep))}, h, sub, sunB: SUN_76};
  }
  if (seq === 'relay') {
    const k = kepler(ORB_LAND, c);
    const lp = landerPos(c);
    return {seq, x: {c, k, lh: lp.length() - RM, landed: c >= T.td}, h: 0, sub: OV.sub, sunB: SUN_76, orbitView: true, craftW: OV.w(bodyPos(ORB_LAND, k.nu)), landerW: OV.w(lp), siteW: OV.w(SITE_B.clone().multiplyScalar(RM))};
  }
  if (seq === 'face') {
    // the orbiter ~1,850 km up south-west of Cydonia, the scan platform on the Face (range 1,873 km [S])
    return {seq, x: {c, shot: c >= T.face}, h: 1.8e6, sub: bodyDir(36.5, -16), sunB: SUN_FACE};
  }
  if (seq === 'phobos') {
    return {seq, x: {c, s: c, dist: Math.hypot(PHO.d, PHO.v * c)}, h: PHO.h, sub: bodyDir(30, -10), sunB: SUN_PHO};
  }
  return {seq, x: {c, tour: true}, h: 1.4e7, sub: SITE_B, sunB: SUN_76};
}

// ------------------------------------------------------------ views
const azOf = (v) => Math.atan2(v.x, v.z) / D2R;
const elOf = (v) => Math.asin(Math.max(-1, Math.min(1, v.y))) / D2R;
/** a camera at distance d from target, along world direction dir (target -> camera) */
const along = (tg, dir, d, extra = {}) => {
  const u = dir.clone().normalize();
  return {tx: tg.x, ty: tg.y, tz: tg.z, az: azOf(u), el: elOf(u), d, sx: 0, sy: -20, ...extra};
};
const ORB_TGT = (o, k) => new V3(0, -RM - o.a * o.e * k, 0);
const ORB_DIR = (tilt) => OV.n.clone().multiplyScalar(Math.cos(tilt * D2R)).addScaledVector(UP, Math.sin(tilt * D2R));
export const SPACE_VIEWS = new Set(['moiWide', 'moiBurn', 'moiEngine', 'orbitWide', 'chryseDown', 'sepClose', 'sepDrift', 'relayWide', 'faceDown', 'phobosPass']);
export const VIEW_FN = {
  // the burn: the stack lies along its velocity, engine forward (+y model = forward): seen from the side, Mars below
  moiWide: (u) => ({tx: 0, ty: 0, tz: 0, az: 120 + 1.5 * u, el: 64, d: 28, sx: 0, sy: -30}),
  moiBurn: (u) => ({tx: 0, ty: 0, tz: 0, az: 150 + 1.6 * u, el: 60, d: 18, sx: 0, sy: -20}),
  moiEngine: (u) => ({tx: 0, ty: 0, tz: 0, az: 75 + 1.4 * u, el: 52, d: 14, sx: 0, sy: -24}),
  // the orbits: the plane seen nearly face-on, periapsis-apoapsis across the screen
  orbitWide: (u) => along(ORB_TGT(ORB_MOI, 1), ORB_DIR(18 + 0.6 * u), 1.02e8 * (1 - 0.012 * u), {up: OV.q, fov: 30, sy: -10}),
  chryseDown: (u) => ({tx: 0, ty: 0, tz: 0, az: -25 + 1.2 * u, el: 68, d: 22, sx: 0, sy: -20}),
  sepClose: (u) => ({tx: 0, ty: -1.4, tz: 0, az: 60 + 1.6 * u, el: 82, d: 17, sx: 0, sy: -20}),
  sepDrift: (u) => ({tx: 0, ty: -6, tz: 0, az: 80 + 1.2 * u, el: 84, d: 40, sx: 0, sy: -20}),
  relayWide: (u) => along(new V3(0, -RM - 1.5e6, 0), ORB_DIR(24 + 0.6 * u), 4.4e7 * (1 - 0.012 * u), {up: OV.q, fov: 30, sy: -10}),
  faceDown: (u) => ({tx: 0, ty: 0, tz: 0, az: -40 + 1.2 * u, el: 66, d: 20, sx: 0, sy: -20}),
  phobosPass: (u) => ({tx: 0, ty: 0, tz: 0, az: 0, el: 0, d: 18, sx: 0, sy: -20, track: true, u}),
  // the tour: the stack upright in space
  hero: (u) => ({tx: 0, ty: -0.4, tz: 0, az: 32 + 2 * u, el: 16, d: 15, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: -0.6, tz: 0, az: 50 + 1.6 * u, el: 20, d: 19, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 0, tz: 0, az: 40 + 2 * u, el: 62, d: 15, sx: 0, sy: -24}),
  low: (u) => ({tx: 0, ty: -0.6, tz: 0, az: 20 + 2 * u, el: -22, d: 14, sx: 0, sy: -24}),
  bus: (u) => ({tx: 0.6, ty: -0.2, tz: 0.4, az: 70 + 2 * u, el: 18, d: 6.5, sx: 0, sy: -24}),
  prop: (u) => ({tx: 0.15, ty: 0.9, tz: 0.2, az: -30 + 2 * u, el: 18, d: 6.2, sx: 0, sy: -24}),
  wings: (u) => ({tx: 2.0, ty: 0, tz: 1.2, az: 40 + 2 * u, el: 42, d: 11, sx: 0, sy: -24}),
  hga: (u) => ({tx: 1.5, ty: -0.6, tz: 1.5, az: 60 + 2 * u, el: 14, d: 4.8, sx: 0, sy: -24}),
  scan: (u) => ({tx: -1.5, ty: -1.1, tz: 1.45, az: -40 + 2 * u, el: -8, d: 3.8, sx: 0, sy: -24}),
  capsule: (u) => ({tx: 0, ty: -3.2, tz: 0, az: 200 + 2 * u, el: -18, d: 10, sx: 0, sy: -24}),
};
const VIEWS = [];
{
  let f = null;
  for (const e of SCRIPT) {
    if (e.view) VIEWS.push([e.t, e.view]);
    if (e.part) {
      f = f === e.part ? null : e.part;
      VIEWS.push([e.t, f || 'apart']);
    }
  }
}
VIEW_FN.apart = (u) => ({tx: 0, ty: -0.8, tz: 0, az: 40 + 2 * u, el: 14, d: 17, sx: 0, sy: -24});
VIEWS.sort((a, b) => a[0] - b[0]);

const blend = (a, b, k) => {
  const o = {};
  const def = (x, key) => x[key] ?? (key === 'fov' ? 30 : 0);
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key === 'up' || key === 'ref' || key === 'track') {
      o[key] = k < 0.5 ? a[key] : b[key];
      continue;
    }
    o[key] = key === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * k : def(a, key) + (def(b, key) - def(a, key)) * k;
  }
  return o;
};
export const camBlend = (a, b, k) => {
  const o = blend(a, b, k);
  o.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * k);
  return o;
};
const seqOfView = (t) => SCRIPT.filter((x) => x.seq && x.t <= t).pop()?.seq;
export const camAt = (t, orbit) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0]);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const same = prev && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]);
  if (same) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[prev](t - VIEWS[i - 1][0]), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels
// set: 's' = on the craft (its anchors), 'w' = world points (stage anchors: peri, apo, craft, lander, site)
const LBL = [
  {a: 'engine', set: 's', name: 'ĐỘNG CƠ 1,34 KN', sub: 'ĐỐT 37 PHÚT 36 GIÂY · HÃM 1.097 M/S', views: ['moiBurn', 'moiEngine']},
  {a: 'tanks', set: 's', name: 'HAI BÌNH NHIÊN LIỆU', sub: 'MMH + N2O4 · ĐỐT GẦN 1,06 TẤN', views: ['moiEngine']},
  {a: 'capsule', set: 's', name: 'TÀU ĐỔ BỘ VIKING 1', sub: 'TRONG VỎ CHE NHIỆT · CÒN GẮN', views: ['moiWide']},
  {a: 'peri', set: 'w', name: 'CẬN ĐIỂM 1.513 KM', sub: 'BAY SÁT NHẤT · NHANH NHẤT', views: ['orbitWide']},
  {a: 'apo', set: 'w', name: 'VIỄN ĐIỂM', sub: '50.351 → 32.596 KM SAU MOT-1', views: ['orbitWide']},
  {a: 'scan', set: 's', name: 'BỆ QUÉT · 2 MÁY ẢNH', sub: 'MỖI ẢNH 40 × 44 KM TỪ 1.500 KM', views: ['chryseDown', 'faceDown']},
  {a: 'capsule', set: 's', name: 'TÀU ĐỔ BỘ RỜI ĐI', sub: 'LÒ XO ĐẨY · ≈0,3 M/S (MÔ HÌNH)', views: ['sepClose', 'sepDrift']},
  {a: 'bioshield', set: 's', name: 'ĐẾ VỎ CHE SINH HỌC', sub: 'Ở LẠI TRÊN TÀU QUỸ ĐẠO', views: ['sepClose']},
  {a: 'craft', set: 'w', name: 'TÀU QUỸ ĐẠO', sub: 'NGHE TÀU ĐỔ BỘ QUA UHF 381 MHZ', views: ['relayWide']},
  {a: 'lander', set: 'w', name: 'TÀU ĐỔ BỘ', sub: 'ĐI TRƯỚC 20° LÚC VÀO KHÍ QUYỂN', views: ['relayWide']},
  {a: 'site', set: 'w', name: 'CHRYSE PLANITIA', sub: '22,3° BẮC · 48,0° TÂY', views: ['relayWide']},
  {a: 'face', set: 'w', name: '"KHUÔN MẶT" · CYDONIA', sub: 'KHỐI ĐÁ RỘNG ≈1,5 KM', views: ['faceDown']},
  {a: 'phobos', set: 'w', name: 'PHOBOS', sub: '27 × 22 × 18 KM', views: ['phobosPass']},
  {a: 'bus', set: 's', part: 'bus', name: 'THÂN TÁM CẠNH · 16 KHOANG', sub: 'MÁY TÍNH, MÁY GHI BĂNG, PIN, VÔ TUYẾN'},
  {a: 'louvres', set: 's', part: 'bus', name: 'CỬA CHỚP TẢN NHIỆT', sub: 'TỰ MỞ KHI NÓNG'},
  {a: 'tanks', set: 's', part: 'prop', name: 'HAI BÌNH 1,45 M', sub: 'MMH VÀ N2O4 · TỰ BỐC CHÁY KHI GẶP NHAU'},
  {a: 'helium', set: 's', part: 'prop', name: 'BÌNH HELI', sub: 'ĐẨY NHIÊN LIỆU · RÒ RỈ TRÊN ĐƯỜNG TỚI'},
  {a: 'engine', set: 's', part: 'prop', name: 'ĐỘNG CƠ 1,34 KN', sub: 'TRÊN KHỚP XOAY ±9°'},
  {a: 'panel', set: 's', part: 'wings', name: '4 CÁNH · 8 TẤM PIN', sub: 'SẢI 9,75 M'},
  {a: 'jets', set: 's', part: 'wings', name: 'VÒI KHÍ NITƠ', sub: 'GIỮ HƯỚNG · HẾT KHÍ: NGÀY 7/8/1980'},
  {a: 'relay', set: 's', part: 'wings', name: 'ĂNG-TEN XOẮN UHF', sub: 'NGHE TÀU ĐỔ BỘ · 381 MHZ'},
  {a: 'hga', set: 's', part: 'hga', name: 'CHẢO 1,47 M', sub: 'NÓI VỚI TRÁI ĐẤT · BĂNG S VÀ X'},
  {a: 'lga', set: 's', part: 'hga', name: 'ĂNG-TEN THẤP', sub: 'DỰ PHÒNG'},
  {a: 'scan', set: 's', part: 'scan', name: 'HAI MÁY ẢNH VIDICON', sub: 'ỐNG KÍNH 475 MM · 1.056 × 1.182 ĐIỂM'},
  {a: 'irtm', set: 's', part: 'scan', name: 'IRTM', sub: 'ĐO NHIỆT BỀ MẶT'},
  {a: 'mawd', set: 's', part: 'scan', name: 'MAWD', sub: 'ĐO HƠI NƯỚC'},
  {a: 'capsule', set: 's', part: 'capsule', name: 'TÀU ĐỔ BỘ TRONG VỎ', sub: 'NÓN 3,54 M · 70°'},
  {a: 'bioshield', set: 's', part: 'capsule', name: 'VỎ CHE SINH HỌC', sub: 'GIỮ TÀU SẠCH VI KHUẨN TỪ TRÁI ĐẤT'},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : !l.part && (l.views ?? []).includes(view)))
      .map((l) => {
        const a = l.set === 'w' ? st.anchors[l.a] : st.craft.anchors[l.a];
        if (!a) return {l, at: null};
        a.getWorldPosition(wp);
        if (l.set === 'w' && st.hidden(wp)) return {l, at: null};
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter((x) => x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 120 && x.at[1] < 740);
    const Lc = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const Rc = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 160;
      for (const c of col) {
        y = Math.max(y, Math.min(700, c.at[1] - 12));
        out.push({name: c.l.name, sub: c.l.sub, at: c.at, label: [x, y], w, o});
        y += 38;
      }
    };
    stack(Lc, 336, 300);
    stack(Rc, 1000, 290);
    return out;
  };
}

// ------------------------------------------------------------ the craft's state
const qFromY = (v) => new THREE.Quaternion().setFromUnitVectors(UP, v.clone().normalize());
const TOUR_SUN = new V3(0.62, 0.42, 0.66).normalize();
const ACC = '#ff6a35';
const sunWorld = (m) => m.sunB.clone().applyMatrix3(worldToBody(m.sub, 0).transpose()).normalize();
/** the moment m, display d {T, section, focus, focusK, prev}, view, since (s into the shot) */
export function craftState(m, d, view, since = 0) {
  const x = m.x;
  const st = {clock: d.T, section: d.section, focus: null, focusK: 0, h: m.h, sub: m.sub, sunB: m.sunB, shadowExt: 8, bloomK: 0.2};
  const sunW = sunWorld(m);
  if (m.orbitView) {
    st.hideCraft = true;
    st.near = 1e5;
    st.far = 1e9;
    st.lines = [];
    st.marks = [];
    st.points = {};
    if (m.seq === 'orbit') {
      const k1 = x.mot1 ? smoother((x.c - T.mot1) / 3000) : 0;
      st.lines.push({key: 'moi', pts: ELL.moi, color: '#ffffff', a: 0.9 * (1 - 0.75 * k1), width: 2});
      if (k1 > 0) st.lines.push({key: 'sync', pts: ELL.sync, color: ACC, a: k1, width: 2.6});
      st.marks.push({p: m.craftW, color: ACC, size: 16, key: 'craft'});
      const o = x.mot1 ? ORB_SYNC : ORB_MOI;
      st.points.peri = OV.w(bodyPos(o, 0));
      st.points.apo = OV.w(bodyPos(o, Math.PI));
    } else {
      st.lines.push({key: 'land', pts: ELL.land, color: '#ffffff', a: 0.75, width: 2});
      st.marks.push({p: m.craftW, color: ACC, size: 16, key: 'craft'});
      st.marks.push({p: m.landerW, color: '#9fd3ff', size: 12, key: 'lander'});
      st.marks.push({p: m.siteW, color: '#6fe0a0', size: x.landed ? 12 : 8, key: 'site'});
      // the UHF link from entry until the orbiter's ~15 min window closes (MINH HỌA)
      const on = x.c >= ENTRY.c - 120 && x.c < T.td + 15 * 60;
      if (on) {
        const a = Math.min(1, (x.c - ENTRY.c + 120) / 300) * Math.min(1, (T.td + 900 - x.c) / 200);
        const tgt = x.landed ? m.siteW : m.landerW;
        st.lines.push({key: `link${Math.round(x.c)}`, pts: new Float32Array([m.craftW.x, m.craftW.y, m.craftW.z, tgt.x, tgt.y, tgt.z]), color: '#9fd3ff', a: 0.9 * a, width: 1.6});
      }
      st.points.craft = m.craftW;
    }
    return st;
  }
  if (m.seq === 'moi') {
    // the stack along the velocity (horizontal, MODEL heading), engine forward: thrust against the motion
    const vel = new V3(Math.sin(-35 * D2R), 0, -Math.cos(-35 * D2R)).normalize();
    st.stackQ = qFromY(vel);
    st.burn = x.on ? Math.min(1, (x.c - T.moiIgn) / 3) : 0;
    st.bloomK = 0.2 + 0.15 * st.burn;
    st.shadowExt = 9;
    return st;
  }
  if (m.seq === 'tour') {
    st.stackQ = new THREE.Quaternion();
    st.sunDir = TOUR_SUN;
    st.focus = d.focus;
    st.focusK = d.focusK;
    const carry = d.prev && d.prev !== d.focus && d.focus === 'capsule';
    st.explode = d.focus === 'capsule' ? (carry ? 1 : d.focusK) : 0;
    // the engine shot cuts the tanks open
    if (d.focus === 'prop') st.section = Math.max(st.section ?? 0, d.focusK);
    st.shadowExt = 9;
    st.ao = true;
    return st;
  }
  // cruise attitude: the Sun line (+y) on the Sun [S]
  st.stackQ = qFromY(sunW);
  if (m.seq === 'chryse') {
    // the scan platform turned down to the ground (MODEL angles)
    st.scan = [0, 60];
    st.capOn = true;
    const A = localFrame(A1_B);
    st.foot = {c: A1_B, e: A.east, n: A.north, w: 40e3, h: 44e3, cols: 6, rows: 4, k: x.frames, a: 1};
    return st;
  }
  if (m.seq === 'sep') {
    st.sep = x.d;
    st.wobble = {k: x.c > T.sep ? 1 : 0, t: x.c - T.sep};
    st.shadowExt = view === 'sepDrift' ? 40 : 9;
    return st;
  }
  if (m.seq === 'face') {
    st.capOn = false;
    st.scan = [0, 55];
    const A = localFrame(FACE_B);
    st.foot = {c: FACE_B, e: A.east, n: A.north, w: 55e3, h: 49e3, cols: 1, rows: 1, k: x.shot ? 1 : 0, a: 1};
    // the Face as a world point for its label
    const R = worldToBody(m.sub, 0).transpose();
    st.points = {face: FACE_B.clone().multiplyScalar(RM).applyMatrix3(R).add(new V3(0, -(RM + m.h), 0))};
    return st;
  }
  if (m.seq === 'phobos') {
    st.capOn = false;
    st.far = 4e5;
    st.near = 0.2;
    // Phobos passes 88 km away at 2.2 km/s (direction MODEL); tidally locked, its long axis toward Mars [S]
    const D = new V3(0.22, -0.95, -0.2).normalize();
    const Vd = new V3().crossVectors(D, UP).normalize();
    const p = D.clone().multiplyScalar(PHO.d).addScaledVector(Vd, PHO.v * x.s);
    st.phobos = {p, q: new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), UP)};
    st.points = {phobos: p.clone().add(new V3(0, 9e3, 0))};
    return st;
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
      dark: true,
      fade: s.fade ?? 0,
      caption: s.caption ?? '',
      capO: s.capO ?? 0,
    });
  };
}
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});
/** the Phobos shot: the camera behind the orbiter, looking toward Phobos */
export function trackCam(cam, cs) {
  if (!cam.track || !cs.phobos) return cam;
  // the camera just behind and beside the orbiter, aimed at Phobos: the craft in the near corner, Phobos beyond
  const p = cs.phobos.p;
  const dir = p.clone().normalize();
  const side = new V3().crossVectors(dir, UP).normalize();
  const pos = dir.clone().multiplyScalar(-21).addScaledVector(side, 5.5).add(new V3(0, 3.5, 0));
  const back = pos.clone().sub(p);
  return {...cam, tx: p.x, ty: p.y, tz: p.z, az: azOf(back.clone().normalize()), el: elOf(back.clone().normalize()), d: back.length(), sy: -20};
}

// ------------------------------------------------------------ on-screen captions
export const CAPTIONS = [
  [0.6, 6.4, '19/06/1976: tàu Viking 1 tới Sao Hỏa, động cơ quay về phía trước để phanh.'],
  [6.6, 13.0, 'Động cơ đốt liền 37 phút 36 giây: hãm 1.097 m/s, đốt gần 1,06 tấn nhiên liệu.'],
  [13.4, 19.6, 'Bị bắt vào quỹ đạo: một vòng 42 giờ, sát nhất 1.513 km, xa nhất 50.351 km.'],
  [19.8, 24.4, '21/06: một lần đốt 2 phút 11 giây; mỗi vòng nay đúng một ngày Sao Hỏa, 24 giờ 39 phút.'],
  [24.8, 32.0, 'Ảnh chụp bãi đáp: quá gồ ghề. NASA hoãn cuộc đổ bộ dự định ngày 4/7/1976.'],
  [32.4, 40.4, '20/07, 08:32 UTC: tàu đổ bộ tách ra, cao khoảng 18.000 km.'],
  [40.8, 50.0, 'Tàu quỹ đạo lao theo, nghe tàu đổ bộ suốt chặng xuống; 11:53:06 UTC chạm đất. Ảnh đầu tiên về Trái Đất qua nó.'],
  [50.4, 58.0, '25/07: ảnh 35A72 chụp Cydonia từ 1.873 km. "Khuôn mặt" chỉ là núi đá và bóng nắng.'],
  [58.4, 64.2, '20/02/1977: bay cách Mặt Trăng Phobos 88 km, nhanh 2,2 km/s.'],
];
export const captionAt = (t) => {
  const c = CAPTIONS.find(([a, b]) => t >= a && t < b);
  if (!c) return ['', 0];
  return [c[2], Math.min(ss(c[0], c[0] + 0.4, t), 1 - ss(c[1] - 0.4, c[1], t))];
};

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export const fadeAt = (t) => Math.min(0.92, Math.max(0, (t - (DURATION - 4.6)) / 1.6));
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createVOStage({canvas});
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
        const [vt0, view] = viewAt(t);
        const m = momentOf(seq, c);
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cs = craftState(m, {T: t, section: easedDisplay('section', t, 0.9), focus: focus || pf, prev: focus ? pf : null, focusK: fk}, view, t - Math.max(vt0, fAt));
        const cam = resolveCam(trackCam(camAt(t, disp.orbit), cs));
        st.frame(cs, cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        const [cap, capO] = captionAt(t);
        frame({mission: m.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, fade: fadeAt(t), caption: cap, capO});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, RM, MOT1};
