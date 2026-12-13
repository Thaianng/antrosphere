// Mars Pathfinder, the film. A pure function of t:
//  1. 4 Jul 1997, ~16:22 UTC: the cruise stage leaves the entry vehicle ~8,500 km out; 30 min of falling straight in.
//  2. 16:51:50, 7.5 km/s into the air: the heat shield glows, ~16 g. The landing happened at night (02:59 local time):
//     the night scenes carry a cool fill light, said on screen.
//  3. Mach 1.7: the mortar fires the chute; the heat shield drops; the lander slides 20 m down its bridle.
//  4. 355 m: 24 airbag lobes inflate; 98 m: the 3 RAD motors fire; 21.5 m: the bridle is cut; the backshell flies off.
//  5. 16:56:55: 14 m/s into the ground, a 15.7 m first bounce, 15+ bounces, ~2 min of rolling.
//  6. The bags pulled in, the petals open in the dark; dawn: IMP up, the high-gain antenna, the weather mast.
//  7. Sol 2: the rear ramp, Sojourner stands up and rolls off: the first wheels on another planet. APXS on the soil.
//  8. The parts, on the stack in space; the closing card.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {arriveAt, bounceAt, BOUNCE_LIST, bridleAt, E, edlAt, EI, HEAD_AZ, HEAT_PEAK, RM, ROLL_DIST, SURF, surfAt} from './mission.js';
import {createPFStage, dirAzEl, SITE_B, SUN_B, travel, worldToBody} from './stage.js';
import {BALL_LOW} from './craft.js';

export const SCRIPT = [
  {t: 0, seq: 'arrive', view: 'arriveSep'},
  {t: 0.4, display: 'labels'},
  {t: 4.6, view: 'arriveCoast'},
  {t: 10.4, seq: 'entry', view: 'entryHigh'},
  {t: 14.4, view: 'entryGlow'},
  {t: 19.0, seq: 'chute', view: 'chuteOpen'},
  {t: 23.0, view: 'chuteShield'},
  {t: 25.2, view: 'chuteBridle'},
  {t: 31.4, seq: 'land', view: 'landBags'},
  {t: 34.4, view: 'landRad'},
  {t: 39.6, seq: 'bounce', view: 'bounceHit'},
  {t: 44.0, view: 'bounceRoll'},
  {t: 48.6, seq: 'surf', view: 'surfNight'},
  {t: 55.6, view: 'surfDawn'},
  {t: 62.6, seq: 'rover', view: 'roverRamp'},
  {t: 67.4, view: 'roverDrive'},
  {t: 74.6, seq: 'tour', view: 'hero'},
  {t: 76.4, part: 'cruise'},
  {t: 79.2, part: 'aeroshell'},
  {t: 82.0, part: 'bags'},
  {t: 84.8, part: 'lander'},
  {t: 87.6, part: 'imp'},
  {t: 90.4, part: 'rover'},
  {t: 93.4, part: 'rover'},
];
export const DURATION = 99;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Mars Pathfinder', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
// the clock (UTC s; surf, rover: s after impact; tour: fixed) against seconds into the sequence
const KF = {
  arrive: [[0, E.csSep - 5], [3.0, E.csSep + 12], [4.6, E.csSep + 30], [7.6, EI - 900], [10.4, EI - 120]],
  entry: [[0, EI - 25], [2.0, EI + 25], [4.0, E.peak - 12], [6.6, E.peak + 30], [8.6, E.mortar - 2]],
  chute: [[0, E.mortar - 1], [2.4, E.chute + 1.5], [4.0, E.hs - 1.0], [6.0, E.hs + 2.2], [6.8, E.lander - 0.8], [9.6, E.lander + 5], [12.4, E.lander + 30]],
  land: [[0, E.bags - 1.5], [2.0, E.bags + 1.2], [3.0, E.rad - 0.6], [5.6, E.cut + 0.6], [7.0, E.impact - 0.6], [8.2, E.impact + 0.05]],
  bounce: [[0, E.impact], [4.2, E.impact + 5.93], [6.4, E.impact + 11.39], [7.6, E.impact + 30], [9.0, E.rest + 2]],
  surf: [[0, 125], [1.6, 1200], [3.2, SURF.retract1], [3.8, SURF.petals0 - 60], [6.6, SURF.petals1 + 90], [7.0, SURF.sunrise - 1500], [9.4, SURF.sunrise + 900], [10.4, SURF.imp0], [12.2, SURF.imp0 + 1250], [14.0, SURF.imp0 + 2400]],
  rover: [[0, SURF.ramp0 - 60], [1.6, SURF.ramp1 + 60], [2.2, SURF.stand0], [3.4, SURF.stand1 + 60], [4.0, SURF.rover0 - 10], [8.4, SURF.drive1 + 10], [9.4, SURF.apxs0], [10.8, SURF.apxs1 + 30], [12.0, SURF.apxs1 + 200]],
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
const HEAD_CAM = Math.atan2(HEAD.x, HEAD.z) / D2R; // camera azimuth of the flight direction
const UP = new V3(0, 1, 0);
const vdirOf = (gamma) => HEAD.clone().multiplyScalar(Math.cos(gamma)).addScaledVector(UP, Math.sin(gamma)).normalize();
export const V_APP = vdirOf(-13.65 * D2R);
// the ground distance still to fly before the impact point (v cos γ integrated back from the impact: MODEL path)
const XGO = (() => {
  const rows = [];
  let x = 0;
  const dt = 0.25;
  for (let c = E.impact; c >= EI - 1; c -= dt) {
    rows.push([c, x]);
    const e = edlAt(c);
    x += e.v * Math.cos(e.gamma) * dt;
  }
  return rows.reverse();
})();
const xToGo = (c) => {
  if (c >= E.impact) return 0;
  const i = Math.max(0, Math.min(XGO.length - 2, Math.floor((c - XGO[0][0]) / 0.25)));
  const [c0, x0] = XGO[i];
  const [c1, x1] = XGO[i + 1];
  return x0 + ((x1 - x0) * (c - c0)) / (c1 - c0 || 1);
};
export const X_ENTRY = xToGo(EI);
const subAt = (dist) => travel(SITE_B, HEAD_AZ + 180, dist);
const ENTRY_SUB = subAt(X_ENTRY + ROLL_DIST);
/** sunlight at the craft (0 in Mars's shadow, a soft edge), from the real Sun at the sub-point */
const sunlit = (sub, h) => {
  const s = SUN_B.clone().applyMatrix3(worldToBody(sub, 0).transpose()).normalize();
  if (s.y > 0) return 1;
  const p = (RM + h) * Math.sqrt(Math.max(0, 1 - s.y * s.y));
  return ss(RM - 40e3, RM + 40e3, p);
};
/** everything the stage needs for clock c of sequence seq */
export function momentOf(seq, c) {
  if (seq === 'arrive') {
    const x = arriveAt(c);
    return {seq, x, h: x.h, sub: ENTRY_SUB, siteOff: new V3(0, -x.h, 0), lit: sunlit(ENTRY_SUB, x.h)};
  }
  if (seq === 'tour') return {seq, x: {c, tour: true}, h: 1.4e7, sub: SITE_B, siteOff: new V3(0, -1.4e7, 0), lit: 1};
  if (seq === 'surf' || seq === 'rover') {
    const x = surfAt(c);
    return {seq, x, h: 0, sub: SITE_B, siteOff: new V3(0, 0, 0), lit: 1};
  }
  if (seq === 'bounce') {
    const x = {...bounceAt(c), c};
    const rem = ROLL_DIST - x.x;
    return {seq, x, h: x.y, sub: SITE_B, siteOff: HEAD.clone().multiplyScalar(rem).add(new V3(0, -x.y - BALL_LOW, 0)), lit: 0};
  }
  const x = edlAt(c);
  const go = xToGo(c) + ROLL_DIST;
  return {seq, x, h: x.h, sub: subAt(go), siteOff: HEAD.clone().multiplyScalar(go).add(new V3(0, -x.h - BALL_LOW, 0)), vdir: vdirOf(x.gamma), lit: 0};
}

// ------------------------------------------------------------ views
const behind = (daz, el, d, extra = {}) => ({tx: 0, ty: 0, tz: 0, az: HEAD_CAM + 180 + daz, el, d, sx: 0, sy: -10, ...extra});
export const SPACE_VIEWS = new Set(['arriveSep', 'arriveCoast', 'entryHigh', 'entryGlow', 'chuteOpen', 'chuteShield', 'chuteBridle', 'landBags', 'landRad', 'bounceHit', 'bounceRoll', 'surfNight', 'surfDawn', 'roverRamp', 'roverDrive']);
export const VIEW_FN = {
  // the stack lying along its flight path, Mars below: from above and the side
  arriveSep: (u) => ({tx: 0, ty: 0, tz: 0, az: HEAD_CAM + 100 + 1.4 * u, el: 58, d: 11.5, sx: 0, sy: -30}),
  arriveCoast: (u) => ({tx: 0, ty: 0, tz: 0, az: HEAD_CAM + 130 + 1.6 * u, el: 68, d: 11, sx: 0, sy: -40}),
  entryHigh: (u) => behind(30 + 1.2 * u, 18, 11, {ty: -0.2}),
  entryGlow: (u) => behind(80 + 1.5 * u, 8, 8, {ty: -0.3}),
  // follow: the target slides out along the chute (set in render from the moment)
  chuteOpen: (u) => behind(70 + 1.0 * u, 4, 52, {follow: 15}),
  chuteShield: (u) => behind(140 + 1.2 * u, -3, 15, {ty: -3.2}),
  chuteBridle: (u) => behind(110 + 1.0 * u, 3, 76, {follow: 10, sy: -50}),
  landBags: (u) => behind(150 + 1.4 * u, 6, 15, {follow: 1.2}),
  landRad: (u) => behind(190 + 1.2 * u, 4, 76, {follow: 10, sy: -60}),
  bounceHit: (u) => ({tx: 0, ty: -2.0, tz: 0, az: HEAD_CAM + 75 + 1.4 * u, el: 6, d: 26, sx: 0, sy: -40}),
  bounceRoll: (u) => ({tx: 0, ty: -0.6, tz: 0, az: HEAD_CAM + 40 + 2.0 * u, el: 14, d: 21, sx: 0, sy: -40}),
  surfNight: (u) => ({tx: 0, ty: 0.7, tz: 0, az: 150 + 1.6 * u, el: 24, d: 11, sx: 0, sy: -40}),
  surfDawn: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 128 + 1.2 * u, el: 5, d: 7.6, sx: 0, sy: -20}),
  roverRamp: (u) => ({tx: -0.7, ty: 0.3, tz: 0.72, az: -42 + 1.2 * u, el: 18, d: 3.8, sx: 0, sy: -40}),
  roverDrive: (u) => ({tx: -1.3, ty: 0.2, tz: 0.72, az: -70 + 1.4 * u, el: 13, d: 3.4, sx: 0, sy: -40}),
  // the tour: the stack upright in space (its middle at the origin)
  hero: (u) => ({tx: 0, ty: 0.1, tz: 0, az: 28 + 2 * u, el: 16, d: 9.5, sx: 0, sy: -30}),
  wide: (u) => ({tx: 0, ty: 0.1, tz: 0, az: 50 + 1.6 * u, el: 18, d: 12, sx: 0, sy: -30}),
  top: (u) => ({tx: 0, ty: 0.3, tz: 0, az: 40 + 2 * u, el: 62, d: 9, sx: 0, sy: -30}),
  low: (u) => ({tx: 0, ty: 0.0, tz: 0, az: 20 + 2 * u, el: -24, d: 9, sx: 0, sy: -30}),
  cruise: (u) => ({tx: 0, ty: 0.6, tz: 0, az: 30 + 2 * u, el: 38, d: 7.2, sx: 0, sy: -30}),
  aeroshell: (u) => ({tx: 0, ty: 0.0, tz: 0, az: 22 + 2 * u, el: 8, d: 9.5, sx: 0, sy: -30}),
  bags: (u) => ({tx: 0, ty: 0.0, tz: 0, az: 35 + 2 * u, el: 16, d: 15, sx: 0, sy: -30}),
  lander: (u) => ({tx: 0, ty: 0.05, tz: 0, az: 25 + 2 * u, el: 34, d: 5.6, sx: 0, sy: -30}),
  imp: (u) => ({tx: 0, ty: 0.55, tz: -0.1, az: 150 + 2 * u, el: 16, d: 4.4, sx: 0, sy: -30}),
  rover: (u) => ({tx: -0.1, ty: 0.12, tz: 0.72, az: 20 + 2 * u, el: 22, d: 2.7, sx: 0, sy: -30}),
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
VIEW_FN.apart = (u) => ({tx: 0, ty: 0.1, tz: 0, az: 40 + 2 * u, el: 14, d: 11, sx: 0, sy: -30});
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
  {a: 'cells', name: 'TẦNG BAY · PIN MẶT TRỜI GaAs', sub: 'TÁCH RA 30 PHÚT TRƯỚC KHI VÀO', views: ['arriveSep']},
  {a: 'mga', name: 'ĂNG-TEN ĐỘ LỢI TRUNG BÌNH', sub: 'NÓI VỚI TRÁI ĐẤT SUỐT ĐƯỜNG BAY', views: ['arriveSep']},
  {a: 'backshell', name: 'KHOANG VÀO KHÍ QUYỂN · Ø 2,65 M', sub: '585 KG · LAO THẲNG XUỐNG, KHÔNG VÀO QUỸ ĐẠO', views: ['arriveCoast']},
  {a: 'heatshield', name: 'KHIÊN NHIỆT 70° · SLA-561V', sub: '≈100 W/CM² LÚC NÓNG NHẤT', views: ['entryGlow']},
  {a: 'chute', name: 'DÙ DISK-GAP-BAND Ø 12,5 M', sub: 'CỐI BẮN RA Ở MACH 1,7', views: ['chuteOpen']},
  {a: 'heatshield', name: 'KHIÊN NHIỆT RƠI ĐI', sub: '20 GIÂY SAU KHI BUNG DÙ', views: ['chuteShield']},
  {a: 'apex', name: 'DÂY TREO KEVLAR 20 M', sub: 'THẢ TÀU ĐỔ BỘ RA XA TẤM CHE SAU', views: ['chuteBridle']},
  {a: 'ball', name: '4 TÚI KHÍ × 6 QUẢ CẦU', sub: 'VECTRAN · BƠM ĐẦY CHƯA TỚI 1 GIÂY', views: ['landBags']},
  {a: 'rad', name: 'BA TÊN LỬA RAD', sub: 'ĐỐT ≈2 GIÂY · HÃM 61 M/S VỀ GẦN 0', views: ['landRad']},
  {a: 'ball', name: 'NẢY CAO ≈16 M', sub: 'CHẠM ĐẤT 14 M/S · ≈18 g', views: ['bounceHit']},
  {a: 'petal', name: 'BA CÁNH HOA MỞ RA', sub: 'TRONG ĐÊM · XONG 87 PHÚT SAU KHI CHẠM ĐẤT', views: ['surfNight']},
  {a: 'imp', name: 'CAMERA LẬP THỂ IMP', sub: 'CỘT BẬT LÊN SAU BÌNH MINH', views: ['surfDawn']},
  {a: 'hga', name: 'ĂNG-TEN ĐỘ LỢI CAO', sub: 'NÓI THẲNG VỚI TRÁI ĐẤT', views: ['surfDawn']},
  {a: 'asi', name: 'CỘT KHÍ TƯỢNG ASI/MET', sub: 'BA ỐNG GIÓ · NHIỆT KẾ', views: ['surfDawn']},
  {a: 'ramp', name: 'DỐC SAU · NGHIÊNG 20°', sub: 'TRẢI RA TRƯỚC KHI XE XUỐNG', views: ['roverRamp']},
  {a: 'rover', name: 'XE SOJOURNER · 10,6 KG', sub: 'ĐỨNG DẬY: CAO 18 → 30 CM', views: ['roverRamp']},
  {a: 'wheel', name: 'SÁU BÁNH Ø 13 CM', sub: 'ROCKER-BOGIE · KHÔNG LÒ XO', views: ['roverDrive']},
  {a: 'apxs', name: 'MÁY APXS', sub: 'ÁP VÀO ĐẤT ĐỂ ĐO THÀNH PHẦN', views: ['roverDrive']},
  // the tour
  {a: 'cells', part: 'cruise', name: 'PIN MẶT TRỜI GaAs', sub: 'TRÊN MẶT TẦNG BAY · 178 W'},
  {a: 'mga', part: 'cruise', name: 'ĂNG-TEN ĐỘ LỢI TRUNG BÌNH', sub: 'CỦA TẦNG BAY'},
  {a: 'heatshield', part: 'aeroshell', name: 'KHIÊN NHIỆT 70°', sub: 'Ø 2,65 M · KIỂU VIKING'},
  {a: 'backshell', part: 'aeroshell', name: 'TẤM CHE SAU', sub: 'MANG DÙ VÀ BA TÊN LỬA RAD'},
  {a: 'canister', part: 'aeroshell', name: 'ỐNG DÙ + CỐI BẮN', sub: 'DÙ 12,5 M · DÂY 20 M'},
  {a: 'rad', part: 'aeroshell', name: 'TÊN LỬA RAD (3)', sub: '≈7,9 KN MỖI CHIẾC'},
  {a: 'ball', part: 'bags', name: '24 QUẢ CẦU KHÍ', sub: 'BỐN TÚI, MỖI MẶT TỨ DIỆN MỘT TÚI'},
  {a: 'bags', part: 'bags', name: 'VẢI VECTRAN', sub: 'TỚI 4 LỚP NGOÀI CHỊU XÉ'},
  {a: 'petal', part: 'lander', name: 'CÁNH HOA (3)', sub: 'PIN MẶT TRỜI · MỞ RA ĐỂ TỰ LẬT ĐỨNG'},
  {a: 'isa', part: 'lander', name: 'HỘP THIẾT BỊ ISA', sub: 'MÁY TÍNH, RADIO, PIN · GIỮ ẤM'},
  {a: 'imp', part: 'imp', name: 'CAMERA IMP', sub: 'HAI MẮT CÁCH 15 CM · 2 × 12 KÍNH LỌC'},
  {a: 'hga', part: 'imp', name: 'ĂNG-TEN ĐỘ LỢI CAO', sub: 'ĐĨA PHẲNG CÓ KHE · 2 TRỤC XOAY'},
  {a: 'asi', part: 'imp', name: 'CỘT ASI/MET', sub: 'GIÓ, NHIỆT ĐỘ, ÁP SUẤT'},
  {a: 'rover', part: 'rover', name: 'SOJOURNER', sub: '65 × 48 × 30 CM · 10,6 KG'},
  {a: 'apxs', part: 'rover', name: 'MÁY APXS', sub: 'PHÍA SAU XE'},
  {a: 'wheel', part: 'rover', name: 'BÁNH Ø 13 CM', sub: 'GAI THÉP · 1 CM/GIÂY'},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : !l.part && (l.views ?? []).includes(view)))
      .map((l) => {
        const a = st.craft.anchors[l.a];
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
const SIDE = new V3().crossVectors(HEAD, UP).normalize();
const ROLL_AX = new V3().crossVectors(UP, HEAD).normalize();
// the rolling radius: whole turns between the impact and the rest, so the ball lands and stops upright (MODEL)
const ROLL_R = ROLL_DIST / (2 * Math.PI * Math.round(ROLL_DIST / (2 * Math.PI * 1.6)));
const TOUR_SUN = new V3(0.62, 0.42, 0.66).normalize();
/** the tour's lander pose for a focus */
const TOUR_POSE = {
  none: {explode: 0, shellOff: 0, bags: 0, petals: 0, imp: 0, hga: 0, asi: 0, ramps: 0, stand: 0, apxs: 0, pivotY: 0.75},
  cruise: {},
  aeroshell: {explode: 1},
  bags: {shellOff: 1, bags: 1, pivotY: 0.61},
  lander: {shellOff: 1, petals: 1, pivotY: 0.42},
  imp: {shellOff: 1, petals: 1, imp: 1, hga: 1, asi: 1, pivotY: 0.42},
  rover: {shellOff: 1, petals: 1, imp: 1, hga: 1, asi: 1, ramps: 1, stand: 1, apxs: 1, pivotY: 0.42},
};
const poseOf = (f) => ({...TOUR_POSE.none, ...(TOUR_POSE[f ?? 'none'] ?? {})});
const lastContact = (c) => {
  let b = null;
  for (const r of BOUNCE_LIST) if (r[0] <= c) b = r;
  return b;
};
/** the moment m, display d {T, section, focus, focusK, cur, prev}, view, since (s into the shot) */
export function craftState(m, d, view, since = 0) {
  const x = m.x;
  const st = {clock: d.T, section: d.section, focus: null, focusK: 0, h: m.h, sub: m.sub, siteOff: m.siteOff, shadowExt: 6, bloomK: 0.2, dustK: 0, dustT: 0, fill: 0, night: 0, sunGain: 1};
  if (m.seq === 'arrive' || m.seq === 'tour') {
    st.mode = 'stack';
    if (m.seq === 'arrive') {
      st.q = STACK_Q;
      st.spin = x.spin;
      st.csAway = x.sep > 0 ? 0.35 * x.sep : 0; // drifts off at ~0.35 m/s (MODEL)
      st.sunGain = m.lit;
      st.fill = 1 - m.lit;
      st.pivotY = 0.75;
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
      st.tour = p;
      st.explode = p.explode;
      st.pivotY = p.pivotY;
      st.shadowExt = 9;
    }
    return st;
  }
  if (m.seq === 'surf' || m.seq === 'rover') {
    st.mode = 'surf';
    Object.assign(st, {bags: x.bags, petals: x.petals, imp: x.imp, hga: x.hga, asi: x.asi, ramps: x.ramp, stand: x.stand, roverS: x.roverS, apxs: x.apxs});
    st.impYaw = 0.6 + 0.9 * Math.sin(x.s / 2400);
    const el = x.sun.el;
    st.sunDir = dirAzEl(x.sun.az, el);
    st.sunGain = ss(-1, 4, el);
    st.fill = 1 - ss(-8, 5, el);
    st.night = 1 - ss(-14, -2, el);
    st.shadowExt = m.seq === 'rover' ? 3.5 : 4.5;
    return st;
  }
  st.sunGain = 0;
  st.fill = 1;
  st.night = 1;
  if (m.seq === 'bounce') {
    st.mode = 'ball';
    const th = (x.x - ROLL_DIST) / ROLL_R;
    st.rollQ = new THREE.Quaternion().setFromAxisAngle(ROLL_AX, th);
    const b = lastContact(x.c);
    if (b) {
      st.dustT = x.c - b[0] + 0.15;
      st.dustK = 0.5 * Math.min(1, b[2] / 11);
      st.dustPos = HEAD.clone().multiplyScalar(bounceAt(b[0]).x - ROLL_DIST);
    }
    st.shadowExt = 14;
    return st;
  }
  st.mode = 'vehicle';
  const v = m.vdir;
  const back = v.clone().negate();
  // a gentle swing under the chute (MODEL)
  const swing = x.chute >= 0 ? 0.07 * Math.sin((x.c - E.chute) * 1.3) * Math.exp(-(x.c - E.chute) / 40) + 0.03 * Math.sin((x.c - E.chute) * 0.7) : 0;
  st.q = qFromY(back).premultiply(new THREE.Quaternion().setFromAxisAngle(SIDE, swing));
  if (x.c < E.mortar) {
    st.heat = Math.min(1, x.heat / HEAT_PEAK) ** 0.7;
    st.bloomK = 0.22 + 0.4 * st.heat;
  }
  if (x.mortar >= 0) {
    const k = Math.min(1, x.mortar / (E.chute - E.mortar + 0.3));
    st.chute = {k: smoother(k) * 0.4 + 0.6 * Math.min(1, x.mortar / 1.6) ** 2, dir: back.clone().applyAxisAngle(SIDE, 0.04 * Math.sin(x.c * 0.9))};
  }
  if (x.hs >= 0) st.hsDrop = 1.0 * x.hs + 0.5 * 2.8 * x.hs * x.hs; // ≈1 m/s push, then the drag difference (MODEL)
  st.bridle = bridleAt(x.c);
  if (x.bags >= 0) st.bags = {k: smoother(x.bags / 0.5), mode: 'inflate'};
  if (x.rad >= 0) {
    const r = x.rad;
    const rt = E.cut - E.rad;
    st.rad = r < rt + 0.4 ? 1 : Math.max(0, 1 - (r - rt - 0.4) / 0.4);
    st.bloomK = 0.2 + 0.45 * st.rad;
  }
  if (x.cut >= 0) {
    const tc = x.cut;
    st.away = 3 * tc + 0.5 * 9 * tc * tc; // up and off on the last of the burn (MODEL)
    st.awaySide = SIDE.clone().multiplyScalar(2.2 * tc + 0.5 * 3 * tc * tc);
    st.q = qFromY(UP);
  }
  if (x.phase === 'impact') st.mode = 'vehicle';
  st.shadowExt = view === 'landRad' || view === 'chuteBridle' || view === 'chuteOpen' ? 30 : 8;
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
      night: s.night ?? 0,
    });
  };
}
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

// ------------------------------------------------------------ on-screen captions
export const CAPTIONS = [
  [0.6, 4.6, '4/7/1997, ≈16:22 UTC: 30 phút trước khi vào khí quyển, tầng bay tách ra.'],
  [4.8, 10.2, 'Khoang 585 kg lao thẳng xuống Sao Hỏa, không vào quỹ đạo trước.'],
  [10.6, 18.8, '16:51:50: vào khí quyển ở 7,5 km/s. Khiên nhiệt nóng rực, hãm tới ≈16 g.'],
  [19.2, 23.0, 'Ở Mach 1,7, cối bắn dù ra; dù căng trong khoảng 1 giây.'],
  [23.2, 25.2, '20 giây sau, khiên nhiệt rơi đi.'],
  [25.6, 31.2, 'Tàu đổ bộ trượt xuống 20 m theo một sợi dây Kevlar.'],
  [31.6, 39.4, '355 m: túi khí bung. 98 m: ba tên lửa đốt. 21,5 m: cắt dây.'],
  [39.8, 44.0, '16:56:55 UTC: chạm đất 14 m/s, nảy cao ≈16 m.'],
  [44.2, 48.2, 'Nảy hơn 15 lần, lăn gần 2 phút mới nằm yên.'],
  [48.8, 55.4, 'Túi khí được cuộn lại; giữa đêm, ba cánh hoa mở ra.'],
  [55.8, 62.2, 'Bình minh: camera IMP dựng lên, ăng-ten quay về Trái Đất.'],
  [62.8, 68.0, '6/7/1997: Sojourner đứng dậy, lăn xuống dốc sau.'],
  [68.2, 74.2, 'Chiếc xe đầu tiên chạy trên một hành tinh khác.'],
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
    const st = createPFStage({canvas});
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
        const cs = craftState(m, {T: t, section: easedDisplay('section', t, 0.9), focus: focus || pf, focusK: fk, cur: focus, prev: pf, since: t - fAt}, view, t - Math.max(vt0, fAt));
        st.frame(cs, cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        const [cap, capO] = captionAt(t);
        frame({mission: m.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, fade: fadeAt(t), caption: cap, capO, night: cs.fill});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, RM};
