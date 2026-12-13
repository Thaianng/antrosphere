// Curiosity / MSL, the film. A pure function of t:
//  1. 6 Aug 2012, 05:00:46 UTC: the cruise stage leaves 10 min before the air; the 2 cruise balance masses fly off.
//  2. 05:10:46, 5.8 km/s into the air: the PICA shield glows, 12.6 g; the guided bank reversals; SUFR: 6 masses off,
//     the 180° roll.
//  3. Mach 1.76: the mortar fires the 21.5 m chute; the heat shield drops; the radar looks down.
//  4. 1,674 m: the descent stage lets go of the back shell, 8 engines light, the 300 m divert, 32 m/s down.
//  5. 21.5 m: the sky crane lowers the rover on 3 bridles of 7.5 m; touchdown at 0.6 m/s; the cut; the flyaway to an
//     impact ~650 m away.
//  6. Sol 182: the arm drills John Klein (in section): Ø 1.6 cm, 6.4 cm deep, grey powder.
//  7. Sol 13: ChemCam's 30 shots on Coronation (the beam drawn as an illustration).
//  8. The parts, on the stack in space; the closing card.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {arriveAt, bridleAt, CRASH, DRILL, drillAt, DS_OFF, E, edlAt, EI, flyAt, HEAD_AZ, HEAT_PEAK, LASER, laserAt, mobilityAt, RM, shellRel, SUN_DRILL, SUN_LASER} from './mission.js';
import {createMSLStage, dirAzEl, SITE_B, SUN_B, travel, worldToBody} from './stage.js';
import {ARM_STOW, armDrillPose} from '../../scripts/crafts/curiosity.mjs';

export const SCRIPT = [
  {t: 0, seq: 'arrive', view: 'arriveSep'},
  {t: 0.4, display: 'labels'},
  {t: 4.4, view: 'arriveCbm'},
  {t: 9.0, seq: 'entry', view: 'entryHigh'},
  {t: 13.4, view: 'entryGlow'},
  {t: 18.0, view: 'entryBank'},
  {t: 22.4, view: 'entrySufr'},
  {t: 26.0, seq: 'chute', view: 'chuteOpen'},
  {t: 30.6, view: 'chuteShield'},
  {t: 34.6, seq: 'power', view: 'powerSep'},
  {t: 39.4, view: 'powerDivert'},
  {t: 44.6, seq: 'crane', view: 'craneLower'},
  {t: 50.6, view: 'craneTouch'},
  {t: 56.0, view: 'craneFly'},
  {t: 60.6, seq: 'drill', view: 'drillArm'},
  {t: 65.6, view: 'drillCut'},
  {t: 72.0, seq: 'laser', view: 'laserAim'},
  {t: 76.0, view: 'laserSpark'},
  {t: 80.6, seq: 'tour', view: 'hero'},
  {t: 82.4, part: 'cruise'},
  {t: 85.2, part: 'aeroshell'},
  {t: 88.0, part: 'descent'},
  {t: 90.8, part: 'rover'},
  {t: 91.6, display: 'section'},
  {t: 93.4, display: 'section'},
  {t: 93.6, part: 'arm'},
  {t: 96.4, part: 'mast'},
  {t: 99.4, part: 'mast'},
];
export const DURATION = 105;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Curiosity', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
// the clock (UTC s; drill, laser: s of the operation; tour: fixed) against seconds into the sequence
const KF = {
  arrive: [[0, E.csSep - 3], [2.6, E.csSep + 10], [4.4, E.cbm - 3], [6.6, E.cbm + 12], [9.0, EI - 60]],
  entry: [[0, EI - 20], [2, EI + 25], [4.4, EI + 62], [7, EI + 92], [9, EI + 112], [11.4, EI + 150], [13.4, E.sufr - 5], [17, E.mortar - 1.5]],
  chute: [[0, E.mortar - 0.8], [2.4, E.chute + 1.5], [4.6, E.hs - 1], [6.6, E.hs + 2.5], [8.6, E.hs + 25]],
  power: [[0, E.bss - 3], [1.4, E.bss + 0.8], [3, E.bss + 3], [4.8, E.bss + 12], [7.6, E.cd], [10, E.rsep - 0.5]],
  crane: [[0, E.rsep - 0.3], [5, E.bridle + 0.5], [6, E.td - 2.5], [9, E.td + 0.4], [11.4, E.td + 2.5], [13.6, E.td + 14], [16, E.td + 40]],
  drill: [[0, 0], [3, DRILL.unstow1], [5, DRILL.drill0], [9, DRILL.drill1], [11.4, DRILL.end]],
  laser: [[0, 0], [2.6, LASER.aim1], [3.2, LASER.shots0], [7.2, LASER.shots1], [8.6, LASER.end]],
  tour: [[0, 0], [25, 25]],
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

// ------------------------------------------------------------ geometry of a moment
export const HEAD = dirAzEl(HEAD_AZ, 0).normalize();
const HEAD_CAM = Math.atan2(HEAD.x, HEAD.z) / D2R;
const UP = new V3(0, 1, 0);
const SIDE = new V3().crossVectors(HEAD, UP).normalize();
const vdirOf = (gamma) => HEAD.clone().multiplyScalar(Math.cos(gamma)).addScaledVector(UP, Math.sin(gamma)).normalize();
export const V_APP = vdirOf(-15.5 * D2R);
/** the flyaway's bearing: NNE (MODEL; the real direction is not in the sources read) */
export const FLY_AZ = 30;
export const FLY_DIR = dirAzEl(FLY_AZ, 0).normalize();
/** the top of the flyaway arc (sampled once) */
const FLY_APEX = (() => {
  let best = {x: 0, y: 0};
  for (let c = E.cut; c <= CRASH.t; c += 0.02) {
    const f = flyAt(c);
    if (f.y > best.y) best = {x: f.x, y: f.y};
  }
  return best;
})();
// the ground distance still to fly to the site (v cos γ integrated back from the touchdown)
const XGO = (() => {
  const rows = [];
  let x = 0;
  const dt = 0.25;
  for (let c = E.td; c >= EI - 1; c -= dt) {
    rows.push([c, x]);
    const e = edlAt(c);
    x += e.v * Math.cos(e.gamma) * dt;
  }
  return rows.reverse();
})();
const xToGo = (c) => {
  if (c >= E.td) return 0;
  const i = Math.max(0, Math.min(XGO.length - 2, Math.floor((c - XGO[0][0]) / 0.25)));
  const [c0, x0] = XGO[i];
  const [c1, x1] = XGO[i + 1];
  return x0 + ((x1 - x0) * (c - c0)) / (c1 - c0 || 1);
};
export const X_ENTRY = xToGo(EI);
const subAt = (dist) => travel(SITE_B, HEAD_AZ + 180, dist);
const ENTRY_SUB = subAt(X_ENTRY);
/** sunlight at the craft (0 in Mars's shadow, a soft edge), from the real Sun at the sub-point */
const sunlit = (sub, h) => {
  const s = SUN_B.clone().applyMatrix3(worldToBody(sub).transpose()).normalize();
  if (s.y > 0) return 1;
  const p = (RM + h) * Math.sqrt(Math.max(0, 1 - s.y * s.y));
  return ss(RM - 40e3, RM + 40e3, p);
};
/** the descent stage's blast reaches the ground (its deck under ~28 m, MODEL) */
const T_BLAST = (() => {
  for (let c = E.cd; c < E.td; c += 0.05) if (flyAt(c).y < 28) return c;
  return E.rsep;
})();
/** everything the stage needs for clock c of sequence seq */
export function momentOf(seq, c) {
  if (seq === 'arrive') {
    const x = arriveAt(c);
    return {seq, x, h: x.h, sub: ENTRY_SUB, siteOff: new V3(0, -x.h, 0), lit: sunlit(ENTRY_SUB, x.h)};
  }
  if (seq === 'tour') return {seq, x: {c, tour: true}, h: 1.4e7, sub: SITE_B, siteOff: new V3(0, -1.4e7, 0), lit: 1};
  if (seq === 'drill') return {seq, x: drillAt(c), h: 0, sub: SITE_B, siteOff: new V3(0, 0, 0), lit: 1};
  if (seq === 'laser') return {seq, x: laserAt(c), h: 0, sub: SITE_B, siteOff: new V3(0, 0, 0), lit: 1};
  const x = edlAt(c);
  if (seq === 'crane') {
    const f = flyAt(c);
    const hDS = f.y;
    const hr = c < E.td ? Math.max(0, hDS - DS_OFF - bridleAt(c)) : 0;
    Object.assign(x, {hDS, hr, fly: c >= E.cut ? f : null, crashed: f.crashed && c >= E.cut, flyX: c >= E.cut ? f.x : 0});
    return {seq, x, h: 0, sub: SITE_B, siteOff: new V3(0, 0, 0), track: (hDS + hr) / 2, lit: 1};
  }
  const go = xToGo(c);
  // the power shot frames the stage and the falling shell together until the shell is 10 m below, then lets it go
  const up = seq === 'power' && c >= E.bss ? shellRel(c).up : 0;
  const track = (Math.max(-10, Math.min(8, up)) / 2) * (up < -10 ? Math.exp((up + 10) / 6) : 1);
  const so = HEAD.clone().multiplyScalar(go).addScaledVector(SIDE, 300 * (1 - x.divert)).add(new V3(0, -x.h, 0));
  return {seq, x, h: x.h, sub: subAt(go), siteOff: so, vdir: vdirOf(x.gamma), lit: sunlit(subAt(go), x.h), track};
}

// ------------------------------------------------------------ views
const behind = (daz, el, d, extra = {}) => ({tx: 0, ty: 0, tz: 0, az: HEAD_CAM + 180 + daz, el, d, sx: 0, sy: -10, ...extra});
/** a camera at P looking at T (world), as a view */
const lookFrom = (P, T, extra = {}) => {
  const d = Math.hypot(P[0] - T[0], P[1] - T[1], P[2] - T[2]);
  return {tx: T[0], ty: T[1], tz: T[2], az: Math.atan2(P[0] - T[0], P[2] - T[2]) / D2R, el: Math.asin((P[1] - T[1]) / d) / D2R, d, sx: 0, sy: -10, ...extra};
};
export const SPACE_VIEWS = new Set(['arriveSep', 'arriveCbm', 'entryHigh', 'entryGlow', 'entryBank', 'entrySufr', 'chuteOpen', 'chuteShield', 'powerSep', 'powerDivert', 'craneLower', 'craneTouch', 'craneFly', 'drillArm', 'drillCut', 'laserAim', 'laserSpark']);
export const VIEW_FN = {
  arriveSep: (u) => ({tx: 0, ty: 0.4, tz: 0, az: HEAD_CAM + 110 + 1.4 * u, el: 30, d: 17, sx: 0, sy: -30}),
  arriveCbm: (u) => ({tx: 0, ty: 0, tz: 0, az: HEAD_CAM + 150 + 1.6 * u, el: 14, d: 15, sx: 0, sy: -30}),
  entryHigh: (u) => behind(30 + 1.2 * u, 16, 16, {ty: -0.2}),
  entryGlow: (u) => behind(75 + 1.5 * u, 6, 12, {ty: -0.4}),
  entryBank: (u) => behind(-50 + 1.4 * u, 12, 14),
  entrySufr: (u) => behind(15 + 1.6 * u, 24, 13),
  // follow: the target slides out along the chute (set in render from the moment)
  chuteOpen: (u) => behind(70 + 1.0 * u, 4, 128, {follow: 30, sy: 0}),
  chuteShield: (u) => behind(-35 + 1.2 * u, -8, 22, {ty: -3.5}),
  powerSep: (u) => behind(40 + 1.4 * u, 8, 40, {track: 1, sy: -30}),
  powerDivert: (u) => behind(55 + 1.0 * u, 16, 22, {ty: -0.6}),
  // the crane: the target rides between the stage and the rover (track: m.track)
  craneLower: (u) => ({tx: 0, ty: 0, tz: 0, az: 200 + 1.2 * u, el: 3, d: 27, sx: 0, sy: -10, track: 1}),
  craneTouch: (u) => ({tx: 0, ty: 0.9, tz: 0, az: 162 + 1.2 * u, el: 7, d: 15.5, sx: 0, sy: -30, track: 0.35}),
  craneFly: (u, m) => {
    const fx = m?.x?.flyX ?? 0;
    const fy = m?.x?.fly ? m.x.fly.y : m?.x?.hDS ?? 9;
    // a long lens that keeps the stage ~1/10 of the frame high all the way to the crash
    const tgt = FLY_DIR.clone().multiplyScalar(fx).setY(Math.max(1.5, fy));
    // a camera 90 m to the west (Sun WNW behind it) that rises with the stage and holds at its apex:
    // from the ground the climbing stage would show only its belly
    const P = [-90 - 0.6 * u, Math.max(70, (fx < FLY_APEX.x ? fy : FLY_APEX.y) + 25), 4];
    const dist = Math.hypot(tgt.x - P[0], tgt.y - P[1], tgt.z - P[2]);
    let fov = Math.min(40, Math.max(4, 2 * Math.atan(11 / dist) / D2R));
    // after the impact the lens pulls back so the dust column reads as one cloud
    const kz = m?.x?.crashed ? smoother(Math.min(1, (m.x.fly?.tSince ?? 0) / 2.5)) : 0;
    fov += (13 - fov) * kz;
    tgt.y += (14 - tgt.y) * kz;
    return lookFrom(P, [tgt.x, tgt.y, tgt.z], {fov, sy: 0});
  },
  drillArm: (u) => ({tx: -0.25, ty: 0.75, tz: 1.25, az: 288 + 1.4 * u, el: 13, d: 5.6, sx: 0, sy: -30}),
  drillCut: (u) => ({tx: -0.42, ty: 0.05, tz: 1.9, az: 272 + 0.8 * u, el: 9, d: 0.95, sx: 0, sy: -40, fov: 30}),
  laserAim: (u) => ({tx: -0.35, ty: 1.15, tz: 1.75, az: 292 + 1.2 * u, el: 11, d: 7.2, sx: 0, sy: -30}),
  laserSpark: (u) => ({tx: -1.2, ty: 0.06, tz: 2.86, az: 150 + 1.0 * u, el: 26, d: 0.8, sx: 0, sy: -30}),
  // the tour: the stack upright in space (its middle at the origin)
  hero: (u) => ({tx: 0, ty: 0.1, tz: 0, az: 28 + 2 * u, el: 16, d: 12.5, sx: 0, sy: -30}),
  wide: (u) => ({tx: 0, ty: 0.1, tz: 0, az: 50 + 1.6 * u, el: 18, d: 16, sx: 0, sy: -30}),
  top: (u) => ({tx: 0, ty: 0.3, tz: 0, az: 40 + 2 * u, el: 62, d: 12, sx: 0, sy: -30}),
  low: (u) => ({tx: 0, ty: 0.0, tz: 0, az: 20 + 2 * u, el: -24, d: 12, sx: 0, sy: -30}),
  cruise: (u) => ({tx: 0, ty: 1.2, tz: 0, az: 30 + 2 * u, el: 40, d: 10.5, sx: 0, sy: -30}),
  aeroshell: (u) => ({tx: 0, ty: 0.0, tz: 0, az: 22 + 2 * u, el: 8, d: 15.5, sx: 0, sy: -30}),
  descent: (u) => ({tx: 0, ty: 0.2, tz: 0, az: 35 + 2 * u, el: 20, d: 9.0, sx: 0, sy: -30}),
  rover: (u) => ({tx: 0, ty: -0.2, tz: 0.1, az: 285 + 2 * u, el: 14, d: 8.2, sx: 0, sy: -30}),
  arm: (u) => ({tx: -0.3, ty: -0.4, tz: 1.1, az: 300 + 2 * u, el: 18, d: 5.4, sx: 0, sy: -30}),
  mast: (u) => ({tx: 0.5, ty: 0.55, tz: 0.7, az: 330 + 2 * u, el: 12, d: 3.6, sx: 0, sy: -30}),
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
VIEW_FN.apart = (u) => ({tx: 0, ty: 0.1, tz: 0, az: 40 + 2 * u, el: 14, d: 13, sx: 0, sy: -30});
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
export const camAt = (t, orbit, m) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0], m);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  // the flyaway and the laser close-up are hard cuts: a blend would lose the stage mid-move / fly through the rover
  const same = prev && name !== 'craneFly' && name !== 'laserSpark' && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]);
  if (same) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(trackCam(VIEW_FN[prev](t - VIEWS[i - 1][0], m), m), trackCam(cur, m), k);
    else o = trackCam(cur, m);
  } else o = trackCam(cur, m);
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();
/** the crane shots: the target rides up with the stage and the rover */
export function trackCam(cam, m) {
  if (!cam.track || m?.track === undefined) return {...cam, track: 0};
  return {...cam, ty: cam.ty + cam.track * m.track, track: 0};
}

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'cells', name: 'TẦNG BAY · PIN MẶT TRỜI', sub: 'TÁCH RA 10 PHÚT TRƯỚC KHÍ QUYỂN', views: ['arriveSep']},
  {a: 'mga', name: 'ĂNG-TEN ĐỘ LỢI TRUNG BÌNH', sub: 'NÓI VỚI TRÁI ĐẤT SUỐT 8 THÁNG BAY', views: ['arriveSep']},
  {a: 'cbm', name: 'HAI KHỐI WOLFRAM 75 KG', sub: 'BẮN RA ĐỂ LỆCH TRỌNG TÂM', views: ['arriveCbm']},
  {a: 'backshell', name: 'KHOANG VÀO KHÍ QUYỂN · Ø 4,5 M', sub: '3.152 KG · LỚN NHẤT TỪNG TỚI SAO HỎA LÚC ĐÓ', views: ['arriveCbm']},
  {a: 'heatshield', name: 'KHIÊN NHIỆT PICA · Ø 4,5 M', sub: '113 TẤM · BỀ MẶT ≈2.100 °C', views: ['entryGlow']},
  {a: 'rcs', name: 'TÁM ĐỘNG CƠ RCS · 302 N', sub: 'LẬT NGHIÊNG KHOANG ĐỂ LÁI', views: ['entryBank']},
  {a: 'ebm', name: 'SÁU KHỐI WOLFRAM 25 KG', sub: 'CÁCH NHAU 2 GIÂY · TRỌNG TÂM VỀ GIỮA', views: ['entrySufr']},
  {a: 'chute', name: 'DÙ DISK-GAP-BAND 21,5 M', sub: '80 DÂY · BUNG Ở MACH 1,76', views: ['chuteOpen']},
  {a: 'heatshield', name: 'KHIÊN NHIỆT RƠI ĐI', sub: 'Ở MACH 0,62', views: ['chuteShield']},
  {a: 'radar', name: 'RADAR · 6 ĂNG-TEN ĐĨA', sub: 'ĐO ĐỘ CAO VÀ VẬN TỐC', views: ['chuteShield']},
  {a: 'mle', name: 'TÁM ĐỘNG CƠ MLE', sub: '3,3 KN MỖI CHIẾC · HYDRAZIN', views: ['powerSep']},
  {a: 'backshell', name: 'VỎ SAU + DÙ BỊ BỎ LẠI', sub: 'Ở 1.674 M · 79 M/S', views: ['powerSep']},
  {a: 'tanks', name: 'BA BÌNH NHIÊN LIỆU', sub: '≈390 KG HYDRAZIN', views: ['powerDivert']},
  {a: 'bridle', name: 'BA DÂY NYLON 7,5 M', sub: 'NHẢ HẾT TRONG 5,3 GIÂY', views: ['craneLower']},
  {a: 'bud', name: 'BỘ NHẢ DÂY (BUD)', sub: 'HÃM CHO DÂY RA ĐỀU', views: ['craneLower']},
  {a: 'wheel', name: 'SÁU BÁNH Ø 50 CM', sub: 'BUNG RA KHI ĐANG TREO', views: ['craneTouch']},
  {a: 'ds', name: 'TẦNG HẠ BAY ĐI', sub: 'CHẾCH 45° · RƠI CÁCH ≈650 M', views: ['craneFly']},
  {a: 'arm', name: 'CÁNH TAY 2,1 M · 5 KHỚP', sub: 'ĐẶT MŨI KHOAN LÊN ĐÁ', views: ['drillArm']},
  {a: 'turret', name: 'ĐẦU XOAY 33 KG', sub: 'KHOAN · MAHLI · APXS · CHỔI · CHIMRA', views: ['drillArm']},
  {a: 'slab', name: 'ĐÁ JOHN KLEIN', sub: 'ĐÁ BÙN ĐÁY HỒ CỔ · VÂN TRẮNG', views: ['drillArm']},
  {a: 'hole', name: 'LỖ Ø 1,6 CM · SÂU 6,4 CM', sub: 'MẶT CẮT · BỘT ĐÁ XÁM', views: ['drillCut']},
  {a: 'chemcam', name: 'CHEMCAM · KÍNH 110 MM', sub: 'LASER 1.067 NM · TẦM ≤ 7 M', views: ['laserAim']},
  {a: 'mastcam', name: 'MASTCAM', sub: 'HAI CAMERA MÀU · CAO 2 M', views: ['laserAim']},
  {a: 'coro', name: 'ĐÁ CORONATION', sub: 'MỤC TIÊU ĐẦU TIÊN · SOL 13', views: ['laserAim']},
  {a: 'coro', name: 'ĐIỂM PLASMA ≈½ MM', sub: 'ÁNH SÁNG CHO BIẾT NGUYÊN TỐ', views: ['laserSpark']},
  // the tour
  {a: 'cells', part: 'cruise', name: 'PIN MẶT TRỜI 12,8 M²', sub: 'SÁU TẤM · ≥1.080 W Ở SAO HỎA'},
  {a: 'mga', part: 'cruise', name: 'ĂNG-TEN ĐỘ LỢI TRUNG BÌNH', sub: 'CỦA TẦNG BAY'},
  {a: 'heatshield', part: 'aeroshell', name: 'KHIÊN NHIỆT 70° · Ø 4,5 M', sub: 'PICA · 113 TẤM'},
  {a: 'backshell', part: 'aeroshell', name: 'VỎ SAU', sub: 'DÙ, 8 ĐỘNG CƠ RCS, ĂNG-TEN'},
  {a: 'ebm', part: 'aeroshell', name: 'KHỐI CÂN BẰNG WOLFRAM', sub: '2 × 75 KG + 6 × 25 KG'},
  {a: 'mle', part: 'descent', name: 'TÁM ĐỘNG CƠ MLE', sub: 'BỐN CẶP · CHÚC RA NGOÀI'},
  {a: 'tanks', part: 'descent', name: 'BÌNH NHIÊN LIỆU (3)', sub: 'HYDRAZIN · HAI BÌNH HELI'},
  {a: 'bud', part: 'descent', name: 'BỘ NHẢ DÂY (BUD)', sub: 'BA DÂY 7,5 M + CÁP'},
  {a: 'radar', part: 'descent', name: 'RADAR 6 ĂNG-TEN', sub: 'ĐO ĐẤT TỪ ≈8 KM'},
  {a: 'rtg', part: 'rover', name: 'MMRTG · 110 W', sub: 'NHIỆT PLUTONI → ĐIỆN, NGÀY ĐÊM'},
  {a: 'hga', part: 'rover', name: 'ĂNG-TEN HGA', sub: 'NÓI THẲNG VỚI TRÁI ĐẤT'},
  {a: 'suspension', part: 'rover', name: 'ROCKER-BOGIE', sub: 'KHÔNG LÒ XO · 6 BÁNH'},
  {a: 'inlet', part: 'rover', name: 'SAM + CHEMIN (TRONG THÂN)', sub: 'NHẬN BỘT ĐÁ QUA LỖ NẠP'},
  {a: 'turret', part: 'arm', name: 'ĐẦU XOAY 33 KG', sub: '5 DỤNG CỤ'},
  {a: 'drill', part: 'arm', name: 'MŨI KHOAN Ø 1,6 CM', sub: 'XOAY + ĐẬP'},
  {a: 'mahli', part: 'arm', name: 'KÍNH LÚP MAHLI', sub: 'CHỤP CẬN TỚI ≈14 µM/ĐIỂM ẢNH'},
  {a: 'chemcam', part: 'mast', name: 'CHEMCAM', sub: 'LASER + KÍNH 110 MM'},
  {a: 'mastcam', part: 'mast', name: 'MASTCAM', sub: 'HAI MẮT CÁCH 25 CM'},
  {a: 'rems', part: 'mast', name: 'REMS · TRẠM THỜI TIẾT', sub: 'GIÓ, NHIỆT ĐỘ, ĐỘ ẨM'},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : !l.part && (l.views ?? []).includes(view)))
      .map((l) => {
        const a = st.craft.anchors[l.a] ?? st.propAnchors[l.a];
        if (!a || !a.parent?.visible) return {l, at: null};
        a.getWorldPosition(wp);
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter((x) => x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 120 && x.at[1] < 740);
    const Lc = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const Rc = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 160;
      for (const c of col) {
        y = Math.max(y, Math.min(660, c.at[1] - 12));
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
const STACK_Q = qFromY(V_APP.clone().negate());
const TOUR_SUN = new V3(0.62, 0.42, 0.66).normalize();
/** the drill and the laser targets (rover frame: the rover at the origin, +z forward = south) */
const JK_AT = [-0.42, 0.05, 1.9];
const POSE_DRILL = armDrillPose(JK_AT);
const POSE_ABOVE = armDrillPose([JK_AT[0], JK_AT[1] + 0.22, JK_AT[2]]);
const POSE_TOUR = armDrillPose([-0.42, -0.1, 1.95]);
const lerpArm = (a, b, k) => Object.fromEntries(Object.keys(a).map((key) => [key, a[key] + (b[key] - a[key]) * k]));
const CORO_SPOT = new V3(-1.25 + 0.06, 0.09 * 0.62, 2.9 - 0.05);
const MAST_HEAD = new V3(0.56, 1.27 + 0.62 + 0.05 + 0.18, 0.7);
const aimAt = (p) => {
  const dx = p.x - MAST_HEAD.x;
  const dz = p.z - MAST_HEAD.z;
  return {pan: Math.atan2(dx, dz), tilt: Math.atan2(MAST_HEAD.y - p.y, Math.hypot(dx, dz))};
};
const AIM_CORO = aimAt(CORO_SPOT);
const AIM_JK = aimAt(new V3(...JK_AT));
/** the tour's pose for a focus */
const TOUR_POSE = {
  none: {explode: 0, shellOff: 0, dsOff: 0, mobility: 0, mast: 0, hga: 0, arm: 0, pan: 0, tilt: 0, pivotY: 1.5},
  cruise: {},
  aeroshell: {explode: 1},
  descent: {shellOff: 1, pivotY: 1.35},
  rover: {shellOff: 1, dsOff: 1, mobility: 1, mast: 1, hga: 1, pivotY: 1.35},
  arm: {shellOff: 1, dsOff: 1, mobility: 1, mast: 1, hga: 1, arm: 1, pivotY: 1.35},
  mast: {shellOff: 1, dsOff: 1, mobility: 1, mast: 1, hga: 1, arm: 0, pan: 0.5, tilt: 0.12, pivotY: 1.35},
};
const poseOf = (f) => ({...TOUR_POSE.none, ...(TOUR_POSE[f ?? 'none'] ?? {})});
/** the moment m, display d {T, section, focus, focusK, cur, prev, since}, view, since (s into the shot) */
export function craftState(m, d, view, since = 0) {
  const x = m.x;
  const st = {clock: d.T, section: d.section, focus: null, focusK: 0, h: m.h, sub: m.sub, siteOff: m.siteOff, shadowExt: 6, bloomK: 0.2, dustK: 0, dustT: 0, sunGain: 1, props: {}};
  if (m.seq === 'arrive' || m.seq === 'tour') {
    st.mode = 'stack';
    if (m.seq === 'arrive') {
      st.q = STACK_Q;
      st.spin = x.spin;
      st.csAway = x.sep > 0 ? 0.35 * x.sep : 0; // drifts off at ~0.35 m/s (MODEL)
      st.cbmT = x.cbm;
      st.sunGain = m.lit;
      st.pivotY = 1.5;
      st.shadowExt = 9;
    } else {
      st.q = new THREE.Quaternion();
      st.sunDir = TOUR_SUN;
      st.focus = d.focus;
      st.focusK = d.focusK;
      const k = ss(0, 1.6, d.since ?? since);
      const a = poseOf(d.prev);
      const b = poseOf(d.cur);
      const p = {};
      for (const key of Object.keys(a)) p[key] = a[key] + (b[key] - a[key]) * k;
      p.arm = lerpArm(ARM_STOW, POSE_TOUR, smoother(p.arm));
      p.drillExt = 0;
      st.tour = p;
      st.explode = p.explode;
      st.pivotY = p.pivotY;
      st.shadowExt = 9;
    }
    return st;
  }
  if (m.seq === 'drill' || m.seq === 'laser') {
    st.mode = 'surf';
    st.shadowExt = view === 'drillCut' || view === 'laserSpark' ? 1.6 : 4.5;
    const r = {mobility: 1, mast: 1, hga: 1, hgaAz: 0.9, hgaEl: -0.7, arm: ARM_STOW};
    if (m.seq === 'drill') {
      st.sunDir = dirAzEl(SUN_DRILL.az, SUN_DRILL.el);
      let arm = lerpArm(ARM_STOW, POSE_ABOVE, smoother(x.arm));
      arm = lerpArm(arm, POSE_DRILL, smoother(x.place));
      arm = lerpArm(arm, POSE_ABOVE, smoother(x.ret));
      r.arm = arm;
      r.drillExt = x.depth;
      r.drillSpin = x.drilling ? d.T * 45 : 0;
      r.pan = AIM_JK.pan * smoother(x.arm);
      r.tilt = AIM_JK.tilt * smoother(x.arm);
      const cut = view === 'drillCut' ? ss(0.2, 1.4, since) : 0;
      st.props = {slab: true, cut, depth: x.depth, powder: x.powder, drilling: x.drilling, holeOpen: x.depth > 0.004};
    } else {
      st.sunDir = dirAzEl(SUN_LASER.az, SUN_LASER.el);
      r.pan = AIM_CORO.pan * smoother(x.aim);
      r.tilt = AIM_CORO.tilt * smoother(x.aim);
      st.props = {coro: true, laser: {flash: x.flash, shot: x.shot, beam: x.s >= LASER.shots0 - 0.5 && x.s < LASER.shots1 + 0.5 ? 1 : 0}};
      st.bloomK = 0.3 + 0.3 * x.flash;
    }
    st.rover = r;
    return st;
  }
  if (m.seq === 'crane') {
    st.mode = 'crane';
    Object.assign(st, {hDS: x.hDS, hr: x.hr, bridle: x.bridle, mobility: x.mobility, cut: x.c >= E.cut, fly: x.fly, flyDir: FLY_DIR, crashed: x.crashed});
    const ff = x.c >= E.cut ? flyAt(x.c) : null;
    st.mle = x.c < E.td ? 0.55 : x.c < E.cut ? 0.4 : ff && ff.burn > 0 ? ff.burn : 0;
    // the blast: the dust sheet round the rover (fades after the cut), the impact plume 650 m away
    if (x.c >= T_BLAST) {
      st.dustT = x.c - T_BLAST;
      st.dustK = Math.min(1, (x.c - T_BLAST) / 1.5) * (x.c < E.cut ? 1 : Math.exp(-(x.c - E.cut) / 2.5));
      st.dustR = 2.2;
      st.dustK *= 1.8;
    }
    if (x.c >= CRASH.t) {
      st.plumeT = x.c - CRASH.t;
      st.plumeK = 4;
      st.plumePos = FLY_DIR.clone().multiplyScalar(CRASH.x);
    }
    st.bloomK = 0.24;
    st.shadowExt = view === 'craneFly' ? 40 : 14;
    return st;
  }
  st.mode = 'vehicle';
  const v = m.vdir;
  const back = v.clone().negate();
  // under the chute: a gentle swing (MODEL)
  const swing = x.chute >= 0 ? 0.07 * Math.sin((x.c - E.chute) * 1.3) * Math.exp(-(x.c - E.chute) / 40) + 0.03 * Math.sin((x.c - E.chute) * 0.7) : 0;
  const q = qFromY(back);
  // the trim: the axis 16° off the airflow, the lift pointed by the bank angle round the velocity
  q.premultiply(new THREE.Quaternion().setFromAxisAngle(SIDE, x.aoa * D2R + swing));
  if (x.c < E.mortar) q.premultiply(new THREE.Quaternion().setFromAxisAngle(v, x.bank * D2R));
  st.q = q;
  if (x.c < E.mortar) {
    st.heat = Math.min(1, x.heat / HEAT_PEAK) ** 0.7;
    st.bloomK = 0.22 + 0.4 * st.heat;
  }
  st.ebmT = x.c >= E.sufr ? x.c - E.sufr : -1;
  st.coverT = x.mortar;
  if (x.mortar >= 0 && x.c < E.bss + 40) {
    const k = Math.min(1, x.mortar / (E.chute - E.mortar + 0.3));
    st.chute = {k: smoother(k) * 0.4 + 0.6 * Math.min(1, x.mortar / 1.6) ** 2, dir: back.clone().applyAxisAngle(SIDE, 0.04 * Math.sin(x.c * 0.9))};
  }
  if (x.hs >= 0) st.hsDrop = 1.0 * x.hs + 0.5 * 3.0 * x.hs * x.hs; // 16 m in 3 s (MARDI frames [E])
  if (x.bss >= 0) {
    const r = shellRel(x.c);
    st.shell = {up: r.landed ? 5000 : r.up, side: SIDE.clone().multiplyScalar(r.side)};
    st.chute = st.chute ? {...st.chute, dir: UP.clone()} : null;
  }
  st.mle = x.c >= E.light ? (x.c < E.cv ? 1 : 0.7) : x.c >= E.bss ? Math.max(0, (x.c - E.bss - 0.6) / 0.4) : 0;
  if (st.mle > 0) st.bloomK = 0.26;
  st.shadowExt = view === 'chuteOpen' || view === 'powerSep' ? 40 : 9;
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
      illus: s.illus ?? 0,
    });
  };
}
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

// ------------------------------------------------------------ on-screen captions
export const CAPTIONS = [
  [0.6, 4.4, '6/8/2012, 05:00:46 UTC: tầng bay tách ra, 10 phút trước khí quyển.'],
  [4.6, 8.8, 'Hai khối wolfram 75 kg bắn ra: trọng tâm lệch, khoang bay nghiêng.'],
  [9.2, 13.2, '05:10:46 UTC: vào khí quyển ở 5,8 km/s, chúi xuống 15,5°.'],
  [13.6, 17.8, 'Khiên nhiệt PICA nóng tới ≈2.100 °C; lực hãm lên tới 12,6 g.'],
  [18.2, 22.2, 'Khoang tự lái: lật nghiêng qua lại ba lần để nhắm đúng hố Gale.'],
  [22.6, 25.8, 'Sáu khối 25 kg bắn ra: khoang thẳng lại và lật ngửa radar xuống.'],
  [26.2, 30.4, 'Mach 1,76, cao ≈12 km: cối bắn ra chiếc dù 21,5 m.'],
  [30.8, 34.4, 'Khiên nhiệt rơi đi; radar bắt đầu đo mặt đất.'],
  [34.8, 39.2, '1.674 m, 79 m/s: tầng hạ rời vỏ, tám động cơ bật.'],
  [39.6, 44.4, 'Né sang 300 m tránh dù và vỏ, rồi hạ đều 32 m/s.'],
  [44.8, 50.4, '21,5 m: xe được thả xuống trên ba dây dài 7,5 m: cần cẩu bay.'],
  [50.8, 55.8, '05:17:57 UTC: bánh chạm đất ở 0,6 m/s. Dây bị cắt.'],
  [56.2, 60.4, 'Tầng hạ bay chếch 45° rồi rơi cách xe ≈650 m.'],
  [60.8, 65.4, '8/2/2013, sol 182: lần khoan đầu tiên, vào đá John Klein.'],
  [65.8, 71.8, 'Mũi Ø 1,6 cm vừa xoay vừa đập, sâu 6,4 cm: bột đá màu xám.'],
  [72.2, 75.8, '19/8/2012, sol 13: ChemCam bắn laser vào đá Coronation.'],
  [76.2, 80.4, '30 phát hồng ngoại: đá hóa plasma, ánh sáng cho biết nguyên tố.'],
];
export const captionAt = (t) => {
  const c = CAPTIONS.find(([a, b]) => t >= a && t < b);
  if (!c) return ['', 0];
  return [c[2], Math.min(ss(c[0], c[0] + 0.4, t), 1 - ss(c[1] - 0.4, c[1], t))];
};
/** the illustration note (the laser's beam, the engines' plumes are drawn, not seen) */
export const illusAt = (cs) => ((cs.props?.laser?.beam ?? 0) > 0 ? 2 : (cs.mle ?? 0) > 0.01 ? 1 : 0);

/** chute shots: the target slides along the chute (behind the vehicle, −v) by cam.follow metres */
export function followCam(cam, m) {
  if (!cam.follow || !m.vdir) return cam;
  const b = m.vdir.clone().multiplyScalar(-cam.follow);
  return {...cam, tx: cam.tx + b.x, ty: cam.ty + b.y, tz: cam.tz + b.z};
}
const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export const fadeAt = (t) => Math.min(0.92, Math.max(0, (t - (DURATION - 4.6)) / 1.6));
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createMSLStage({canvas});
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
        const cam = resolveCam(followCam(camAt(t, disp.orbit, m), m));
        const cs = craftState(m, {T: t, section: easedDisplay('section', t, 0.9), focus: focus || pf, focusK: fk, cur: focus, prev: pf, since: t - fAt}, view, t - vt0);
        st.frame(cs, cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        const [cap, capO] = captionAt(t);
        frame({mission: m.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, fade: fadeAt(t), caption: cap, capO, illus: illusAt(cs)});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, RM, mobilityAt};
