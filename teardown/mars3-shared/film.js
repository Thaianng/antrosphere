// Mars 3, the film. A pure function of t:
//  1. 2 Dec 1971, 09:14 UTC: the descent vehicle leaves the orbiter; 15 min later its solid motor adds 120 m/s, it
//     turns cone-first, spins up, drops its joint frame; four and a half hours of falling toward a planet hidden by dust.
//  2. The air at 5.8 km/s, the cone glowing.
//  3. Under Mach 3.5 the pilot chute pulls the lid; the torus is cut, the main chute comes out reefed; at Mach 1 it opens
//     fully and the cone falls away.
//  4. 30 m up the soft-landing motor fires, a small rocket pulls the chute aside, the station drops: touchdown 13:50:35.
//  5. The cover is thrown off, the petals right the sphere, the antennas spring up; at 13:52:05 the picture starts:
//     ~78 lines of grey, then silence for ever.
//  6. The parts, on the stack in space; the closing card.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {arriveAt, edlAt, EV, HEAT_MAX, surfAt, SURF, T, X_LAND, GAMMA, RM} from './mission.js';
import {ARRIVE_AZ, createM3Stage, dirAzEl, SITE_B, SUN_B, travel, worldToBody} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'arrive', view: 'arriveSep'},
  {t: 0.4, display: 'labels'},
  {t: 3.2, view: 'arriveBurn'},
  {t: 6.0, view: 'arriveTurn'},
  {t: 9.2, view: 'arriveCoast'},
  {t: 12.4, seq: 'entry', view: 'entryHigh'},
  {t: 16.6, view: 'entryGlow'},
  {t: 21.0, seq: 'chute', view: 'chutePilot'},
  {t: 25.0, view: 'chuteMain'},
  {t: 28.6, view: 'chuteCone'},
  {t: 32.2, seq: 'land', view: 'landMotor'},
  {t: 36.4, view: 'landTouch'},
  {t: 40.2, seq: 'surf', view: 'surfOpen'},
  {t: 47.0, view: 'surfSignal'},
  {t: 56.4, seq: 'tour', view: 'hero'},
  {t: 58.2, part: 'orbiter'},
  {t: 61.0, part: 'shield'},
  {t: 63.8, part: 'chute'},
  {t: 66.6, part: 'station'},
  {t: 69.4, part: 'petals'},
  {t: 72.2, part: 'propm'},
  {t: 75.0, part: 'propm'},
];
export const DURATION = 80;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Mars 3', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
// the clock (UTC s; surf: s after touchdown; tour: fixed) against seconds into the sequence
const KF = {
  arrive: [[0, T.sep - 3], [1.4, T.sep + 1.5], [3.0, T.sep + 8], [3.2, T.motor - 1.5], [5.6, T.motor + 12], [6.0, T.turn - 2], [8.4, T.turnEnd + 4], [9.2, T.frame - 1], [10.4, T.frame + 6], [12.4, T.entry - 300]],
  entry: [[0, T.entry - 40], [2.0, T.entry + 30], [4.2, EV.peak - 10], [6.8, EV.peak + 80], [8.6, EV.pilot - 2]],
  chute: [[0, EV.pilot - 1], [2.6, EV.pilot + 3.5], [4.0, EV.mainOut - 2], [6.0, EV.mainOut + 6], [7.6, EV.disreef - 1], [9.6, EV.cone + 5], [11.2, EV.cone + 40]],
  land: [[0, EV.motor - 4], [2.4, EV.motor + 0.6], [3.6, EV.release + 0.6], [4.2, EV.td + 0.2], [6.0, EV.td + 3]],
  surf: [[0, 6], [1.0, SURF.cover - 1], [3.4, SURF.petals1 - 6], [6.8, SURF.petals1 + 8], [7.6, SURF.sig0 - 2], [9.8, SURF.vid0 + 1], [14.0, SURF.vid1 + 1], [16.2, SURF.sig1 + 6]],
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

// ------------------------------------------------------------ geometry of a moment
export const HEAD = dirAzEl(ARRIVE_AZ, 0).normalize();
const HEAD_AZ = Math.atan2(HEAD.x, HEAD.z) / D2R; // camera azimuth of the flight direction
const UP = new V3(0, 1, 0);
const ENTRY_SUB = travel(SITE_B, ARRIVE_AZ + 180, X_LAND);
const vdirOf = (gamma) => HEAD.clone().multiplyScalar(Math.cos(gamma)).addScaledVector(UP, Math.sin(gamma)).normalize();
export const V_APP = vdirOf(-GAMMA * D2R);
// the Sun in the arrival's world frame (real, from the subsolar point); the stack's attitude is not known (MODEL): it lies
// across the Sun so its side is lit, and the side views look from the Sun's side
const SUN_ARR = SUN_B.clone().applyMatrix3(worldToBody(ENTRY_SUB, 0).transpose()).normalize();
const SUN_H = new V3(SUN_ARR.x, 0, SUN_ARR.z).normalize();
const STACK_AXIS = new V3().crossVectors(UP, SUN_H).normalize();
const SIDE_AZ = Math.atan2(SUN_H.x, SUN_H.z) / D2R;
/** everything the stage needs for clock c of sequence seq */
export function momentOf(seq, c) {
  if (seq === 'arrive') {
    const x = arriveAt(c);
    return {seq, x, h: x.h, sub: ENTRY_SUB, siteOff: new V3(0, -x.h, 0)};
  }
  if (seq === 'tour') return {seq, x: {c, tour: true}, h: 1.4e7, sub: SITE_B, siteOff: new V3(0, -1.4e7, 0)};
  if (seq === 'surf') {
    const x = surfAt(c);
    return {seq, x, h: 0, sub: SITE_B, siteOff: new V3(0, -0.6, 0)};
  }
  const x = edlAt(c);
  return {seq, x, h: x.h, sub: travel(SITE_B, ARRIVE_AZ + 180, Math.max(0, x.toGo)), siteOff: HEAD.clone().multiplyScalar(Math.max(0, x.toGo)).add(new V3(0, -x.h - 0.6, 0)), vdir: vdirOf(x.gamma)};
}

// ------------------------------------------------------------ views
const behind = (daz, el, d, extra = {}) => ({tx: 0, ty: 0, tz: 0, az: HEAD_AZ + 180 + daz, el, d, sx: 0, sy: -10, ...extra});
export const SPACE_VIEWS = new Set(['arriveSep', 'arriveBurn', 'arriveTurn', 'arriveCoast', 'entryHigh', 'entryGlow', 'chutePilot', 'chuteMain', 'chuteCone', 'landMotor', 'landTouch', 'surfOpen', 'surfSignal']);
export const VIEW_FN = {
  // the stack lying along world +x, Mars below: seen from the side and a little above
  arriveSep: (u) => ({tx: -1.2 * STACK_AXIS.x, ty: 0, tz: -1.2 * STACK_AXIS.z, az: SIDE_AZ + 22 + 1.2 * u, el: 16, d: 16, sx: 0, sy: -20}),
  arriveBurn: (u) => ({tx: 0, ty: 0, tz: 0, az: SIDE_AZ + 40 + 1.4 * u, el: 10, d: 12, sx: 0, sy: -20}),
  arriveTurn: (u) => ({tx: 0, ty: 0, tz: 0, az: SIDE_AZ + 30 + 1.6 * u, el: 30, d: 10, sx: 0, sy: -20}),
  arriveCoast: (u) => ({tx: 0, ty: -0.4, tz: 0, az: SIDE_AZ + 20 + 1.6 * u, el: 72, d: 12, sx: 0, sy: -30}),
  entryHigh: (u) => behind(30 + 1.2 * u, 24, 13, {ty: -0.4}),
  entryGlow: (u) => behind(80 + 1.5 * u, 16, 9.5, {ty: -0.4}),
  // under the chutes, looking up
  // follow: the target slides out along the chute (set in render from the moment)
  chutePilot: (u) => behind(70 + 1.2 * u, 4, 17, {follow: 4.5}),
  chuteMain: (u) => behind(100 + 1.2 * u, 4, 60, {follow: 19}),
  chuteCone: (u) => behind(150 + 1.5 * u, 12, 10, {follow: 0.6}),
  landMotor: (u) => ({tx: 0, ty: 1.5, tz: 0, az: HEAD_AZ + 210 + 1.5 * u, el: 6, d: 16, sx: 0, sy: -24}),
  landTouch: (u) => ({tx: 0, ty: 0.2, tz: 0, az: HEAD_AZ + 230 + 1.5 * u, el: 9, d: 7.5, sx: 0, sy: -24}),
  surfOpen: (u) => ({tx: 0, ty: 0.1, tz: 0, az: 200 + 1.6 * u, el: 18, d: 5.2, sx: 0, sy: -30}),
  surfSignal: (u) => ({tx: 0, ty: 0.25, tz: 0, az: 230 + 1.2 * u, el: 12, d: 4.4, sx: 0, sy: -110}),
  // the tour: the stack upright in space
  hero: (u) => ({tx: 0, ty: 0.2, tz: 0, az: 28 + 2 * u, el: 14, d: 14, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 0.5, tz: 0, az: 50 + 1.6 * u, el: 16, d: 18, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 0.5, tz: 0, az: 40 + 2 * u, el: 58, d: 14, sx: 0, sy: -24}),
  low: (u) => ({tx: 0, ty: 0.2, tz: 0, az: 20 + 2 * u, el: -16, d: 13, sx: 0, sy: -24}),
  orbiter: (u) => ({tx: 0, ty: -0.8, tz: 0, az: 32 + 2 * u, el: 14, d: 10, sx: 0, sy: -24}),
  shield: (u) => ({tx: 0, ty: 1.0, tz: 0, az: 20 + 2 * u, el: -20, d: 9, sx: 0, sy: -24}),
  chute: (u) => ({tx: 0, ty: 4.9, tz: 0, az: 40 + 2 * u, el: 18, d: 5.5, sx: 0, sy: -24}),
  station: (u) => ({tx: 0, ty: 3.4, tz: 0, az: 30 + 2 * u, el: 14, d: 6.5, sx: 0, sy: -24}),
  petals: (u) => ({tx: 0, ty: 3.6, tz: 0, az: 15 + 2 * u, el: 30, d: 5, sx: 0, sy: -24}),
  propm: (u) => ({tx: 0, ty: 3.3, tz: -0.4, az: 175 + 2 * u, el: 20, d: 4, sx: 0, sy: -24}),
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
VIEW_FN.apart = (u) => ({tx: 0, ty: 1.2, tz: 0, az: 40 + 2 * u, el: 12, d: 15, sx: 0, sy: -24});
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
const LBL = [
  {a: 'frameMotor', set: 's', part: 'shield', name: 'ĐỘNG CƠ RẮN CHUYỂN QUỸ ĐẠO', sub: '+120 M/S · 15 PHÚT SAU KHI TÁCH', views: ['arriveBurn']},
  {a: 'orbTank', set: 's', part: 'orbiter', name: 'TÀU QUỸ ĐẠO', sub: 'Ở LẠI QUAY QUANH SAO HỎA', views: ['arriveSep']},
  {a: 'cone', set: 's', part: 'shield', name: 'NÓN HÃM 120° · Ø 3,2 M', sub: 'MẶT TRƯỚC PHỦ LỚP CHỊU NHIỆT', views: ['arriveSep', 'arriveTurn']},
  {a: 'cone', set: 'l', part: 'shield', name: 'NÓN HÃM ĐI ĐẦU', sub: 'GẦN 5,8 KM/S · NÓNG RỰC', views: ['entryGlow']},
  {a: 'pilot', set: 'l', name: 'DÙ MỒI 13 M²', sub: 'BUNG KHI CÒN NHANH GẤP 3,5 LẦN TIẾNG ĐỘNG', views: ['chutePilot']},
  {a: 'main', set: 'l', name: 'DÙ CHÍNH 140 M²', sub: 'RA THU NHỎ · MỞ HẾT Ở MACH 1', views: ['chuteMain']},
  {a: 'cone', set: 'l', name: 'NÓN HÃM RƠI ĐI', sub: '1,5 GIÂY SAU KHI DÙ MỞ HẾT', views: ['chuteCone']},
  {a: 'pm', set: 'l', name: 'HỘP DÙ + ĐỘNG CƠ HÃM', sub: 'BẮN Ở ≈30 M · TÊN LỬA NHỎ KÉO DÙ SANG BÊN', views: ['landMotor']},
  {a: 'petal', set: 'l', name: 'BỐN CÁNH HOA', sub: 'MỞ RA ĐỂ DỰNG KHỐI CẦU ĐỨNG THẲNG', views: ['surfOpen']},
  {a: 'cams', set: 'l', name: 'HAI MÁY QUÉT ẢNH', sub: 'CÁCH NHAU 125 MM · 4 DÒNG/GIÂY', views: ['surfSignal']},
  {a: 'ant', set: 'l', name: 'BỐN ĂNG-TEN ĐÀN HỒI', sub: 'GỬI LÊN TÀU QUỸ ĐẠO', views: ['surfOpen']},
  {a: 'orbTank', set: 's', part: 'orbiter', name: 'BÌNH NHIÊN LIỆU', sub: 'UDMH + N2O4 · MỘT BÌNH HAI NGĂN'},
  {a: 'orbEngine', set: 's', part: 'orbiter', name: 'KTDU-425A', sub: '18,85 KN · VÀO QUỸ ĐẠO SAO HỎA'},
  {a: 'orbWing', set: 's', part: 'orbiter', name: 'HAI CÁNH PIN MẶT TRỜI', sub: 'SẢI 5,9 M'},
  {a: 'orbHga', set: 's', part: 'orbiter', name: 'CHẢO ĂNG-TEN', sub: 'NÓI VỚI TRÁI ĐẤT · KHÔNG CÓ ĐƯỜNG THẲNG TỪ TRẠM'},
  {a: 'cone', set: 's', part: 'shield', name: 'NÓN HÃM 120°', sub: 'Ø 3,2 M · VỪA KHÍT TẤM CHE TÊN LỬA PROTON'},
  {a: 'frameMotor', set: 's', part: 'shield', name: 'KHUNG NỐI', sub: 'ĐỘNG CƠ RẮN, BÌNH NITƠ, VÒI KHÍ · BỎ LẠI TRƯỚC KHI VÀO'},
  {a: 'pm', set: 's', part: 'chute', name: 'HỘP DÙ HÌNH XUYẾN', sub: 'DÙ MỒI 13 M² + DÙ CHÍNH 140 M²'},
  {a: 'cover', set: 's', part: 'station', name: 'NẮP TRÊN', sub: 'CÓ LỚP XỐP RIÊNG · BẮN BAY KHI ĐÃ NẰM YÊN'},
  {a: 'station', set: 's', part: 'station', name: 'TRẠM TỰ ĐỘNG Ø 1,2 M', sub: 'XỐP GIẢM CHẤN DÀY 200 MM'},
  {a: 'petal', set: 's', part: 'petals', name: 'CÁNH HOA (4)', sub: 'PHỔ KẾ GAMMA, PHỔ KẾ TIA X'},
  {a: 'cams', set: 's', part: 'petals', name: 'MÁY QUÉT ẢNH YA-198', sub: 'HAI MÁY · LỌC CAM VÀ VÀNG LỤC'},
  {a: 'propm', set: 's', part: 'propm', name: 'PROP-M · 4,5 KG', sub: 'XE ĐI BẰNG VÁN TRƯỢT · DÂY 15 M'},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view, mode) => {
    if (o < 0.02) return [];
    const set = mode === 'stack' ? 's' : 'l';
    const pts = LBL.filter((l) => l.set === set && (focus ? l.part === focus : (l.views ?? []).includes(view)))
      .map((l) => {
        const a = (set === 's' ? st.craft.anchors : st.craft.lAnchors)[l.a];
        if (!a) return {l, at: null};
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
// the stack lies along world +x before the turn (MODEL)
const STACK_Q = qFromY(STACK_AXIS);
const TURN_TO = (() => {
  // the lander's +y (back) against the approach velocity, written in the stack's frame
  const w = V_APP.clone().negate().applyQuaternion(STACK_Q.clone().invert());
  return qFromY(w);
})();
const SIDE = new V3().crossVectors(HEAD, UP).normalize(); // where the side rocket pulls the chute (MODEL)
const TOUR_SUN = new V3(0.62, 0.42, 0.66).normalize();
/** the moment m, display d {T, section, focus, focusK}, view, since (s into the shot) */
export function craftState(m, d, view, since = 0) {
  const x = m.x;
  const st = {clock: d.T, section: d.section, focus: null, focusK: 0, h: m.h, sub: m.sub, siteOff: m.siteOff, shadowExt: 6, bloomK: 0.2, dustK: 0, dustT: 0};
  if (m.seq === 'arrive' || m.seq === 'tour') {
    st.mode = 'stack';
    if (m.seq === 'arrive') {
      st.stackQ = STACK_Q;
      st.sep = x.sepDist;
      st.ldQ = new THREE.Quaternion().slerp(TURN_TO, smoother(x.turn));
      st.spin = x.spinAngle;
      st.frameAway = x.frameAway > 0 ? 0.5 * x.frameAway : -1; // the frame drifts off at 0.5 m/s (MODEL)
      st.burn = x.burn;
      st.bloomK = 0.2 + 0.4 * x.burn;
      // after the separation the orbiter is far behind: keep the lander at the origin
    } else {
      st.stackQ = new THREE.Quaternion();
      st.sunDir = TOUR_SUN;
      st.focus = d.focus;
      st.focusK = d.focusK;
      const k = (a, b) => smoother((since - a) / (b - a));
      const exOn = (f) => f && f !== 'orbiter';
      // part to part: stay spread (and open), never collapse between two shots
      const carry = d.prev && d.prev !== d.focus && exOn(d.focus) && exOn(d.prev);
      st.explode = exOn(d.focus) ? (carry ? 1 : d.focusK) : 0;
      const open = (f) => f === 'petals' || f === 'propm';
      if (carry && open(d.focus) && open(d.prev)) since = 99;
      if (d.focus === 'petals' || d.focus === 'propm') {
        st.coverOff = k(0.3, 1.0);
        st.petals = k(0.8, 2.0);
      }
      st.shadowExt = 9;
    }
    return st;
  }
  st.mode = 'vehicle';
  if (m.seq === 'surf') {
    st.vQ = new THREE.Quaternion();
    st.coneOn = false;
    st.pmOn = false;
    st.ground = {cover: x.cover, petals: x.petals, ant: x.ant, mast: x.mast};
    st.dustK = x.s < 30 ? 1 : 0;
    st.dustT = x.s + 0.6;
    st.shadowExt = 4;
    return st;
  }
  const v = m.vdir;
  st.vQ = qFromY(v.clone().negate());
  const ph = x.phase;
  if (ph === 'coast' || ph === 'entry') {
    st.heat = Math.min(1, x.heat / HEAT_MAX) ** 0.7;
    st.bloomK = 0.22 + 0.4 * st.heat;
  }
  const back = v.clone().negate();
  if (x.pilot >= 0) {
    const kP = Math.min(1, x.pilot / 0.8);
    const gone = x.cut >= 0 ? Math.min(1, Math.max(0, (x.c - EV.mainOut) / 3)) : 0;
    st.pilot = gone < 1 ? {k: kP * (1 - gone), dir: back} : null;
    st.lidAway = gone < 1 ? 5.9 * 2 * kP : -1;
  }
  if (x.cut >= 0) {
    const kM = Math.min(1, x.cut / Math.max(0.5, EV.mainOut - EV.cut));
    const reef = x.disreef >= 0 ? Math.min(1, x.disreef / 1.5) : 0;
    st.main = {k: kM, reef, dir: back};
  }
  if (x.cone >= 0) st.coneAway = 0.5 * 2.5 * x.cone * x.cone; // falls ahead, ≈2.5 m/s² faster (MODEL)
  if (x.motor >= 0) {
    st.motor = x.release >= 0 ? Math.max(0, 1 - x.release / 0.6) : 1;
    const side = SIDE.clone().multiplyScalar(0.5 * 9 * x.motor * x.motor);
    if (st.main) st.main.side = side;
  }
  if (x.release >= 0) {
    // the container and chute fly up and off; the station (the origin) drops to the ground
    const tr = x.release;
    st.pmOff = new V3(0, 6.5 * tr + 0.5 * 6 * tr * tr, 0).add(SIDE.clone().multiplyScalar(0.5 * 9 * (x.motor * x.motor)));
  }
  if (x.ground) {
    st.vQ = new THREE.Quaternion();
    st.ground = {cover: -1, petals: 0, ant: 0, mast: 0};
    st.coneOn = false;
    st.dustK = 1;
    st.dustT = x.c - EV.td + 0.2;
    st.pmOff = new V3(0, 200, 0).add(SIDE.clone().multiplyScalar(80));
  }
  st.shadowExt = view === 'chuteMain' || view === 'landMotor' ? 30 : 6;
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
      callouts: labels(s.labels, s.focus, s.view, s.mode),
      cursor: s.cursor,
      dark: true,
      fade: s.fade ?? 0,
      caption: s.caption ?? '',
      heatMax: HEAT_MAX,
      capO: s.capO ?? 0,
    });
  };
}
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

// ------------------------------------------------------------ on-screen captions
export const CAPTIONS = [
  [0.6, 6.0, '2/12/1971, 09:14 UTC: khoang đổ bộ tách khỏi tàu quỹ đạo Mars 3.'],
  [6.0, 12.2, '15 phút sau, động cơ rắn đẩy thêm 120 m/s, nó quay nón về phía Sao Hỏa, tự xoay và bỏ khung nối.'],
  [12.6, 20.8, 'Lao vào khí quyển gần 5,8 km/s, giữa trận bão bụi lớn nhất từng thấy.'],
  [21.2, 32.0, 'Dù mồi, rồi dù chính 140 m² mở dần; nón hãm rơi đi.'],
  [32.4, 40.0, 'Cách đất ≈30 m, động cơ hãm bắn, dù bị kéo sang bên; khoảng 13:50 UTC: hạ cánh mềm đầu tiên trên Sao Hỏa.'],
  [40.4, 47.0, 'Nắp bật ra, bốn cánh hoa dựng khối cầu đứng thẳng.'],
  [47.2, 56.0, '90 giây sau: bắt đầu gửi ảnh. Khoảng 20 giây, chừng 78 dòng xám… rồi im lặng mãi mãi.'],
];
export const captionAt = (t) => {
  const c = CAPTIONS.find(([a, b]) => t >= a && t < b);
  if (!c) return ['', 0];
  return [c[2], Math.min(ss(c[0], c[0] + 0.4, t), 1 - ss(c[1] - 0.4, c[1], t))];
};

/** chute shots: the target slides along the chute (behind the vehicle, -v) by cam.follow metres */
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
    const st = createM3Stage({canvas});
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
        const cam = resolveCam(followCam(camAt(t, disp.orbit), m));
        const cs = craftState(m, {T: t, section: easedDisplay('section', t, 0.9), focus: focus || pf, prev: focus ? pf : null, focusK: fk}, view, t - Math.max(vt0, fAt));
        st.frame(cs, cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        const [cap, capO] = captionAt(t);
        frame({mission: m.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, fade: fadeAt(t), mode: cs.mode, caption: cap, capO});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, RM};
