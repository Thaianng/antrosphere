// The ISS, the film. A pure function of t:
//  1. One orbit (MODEL pass): the station over Vietnam at 420 km (the islands labelled), the arrays turning to the Sun,
//     sunset and the night side.
//  2. The parts, in the studio: the Russian segment, the three laboratories, the nodes, the truss and arrays,
//     Canadarm2, the 8 visiting vehicles; then the section: the floor plan of every module, cut open from above.
//  3. The walk: from Zvezda's aft end through Zarya, Unity, Destiny and Harmony into Kibo, past the real rack layout.
//  4. Down into the Cupola and out of its windows: central Vietnam below, Quần đảo Hoàng Sa and Quần đảo Trường Sa
//     ahead; the station from outside; the end card.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {cupolaAt, EDGES, orbitAt, MODS, PERIOD, trackAt} from './mission.js';
import {bodyAt, createStage} from './stage.js';
import {LAY, PATH} from '../../scripts/crafts/iss-station.mjs';
import DAY_4K from '../soyuz37-shared/earth-day-4k.js';

const D2R = Math.PI / 180;
const V3 = THREE.Vector3;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ the walk (world metres), from the builder's paths
const curve = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, 'centripetal', 0.5);
export const WALK = curve(PATH.tour);
export const DOWN = curve(PATH.cupola);
export const WALK_LEN = WALK.getLength();
export const DOWN_LEN = DOWN.getLength();
// arc length where the walk first passes a plane x = X (main line) or z = Z (the Kibo branch)
const SAMPLES = WALK.getSpacedPoints(600);
const sOf = (test) => {
  for (let i = 0; i < SAMPLES.length; i++) if (test(SAMPLES[i])) return (i / 600) * WALK_LEN;
  return WALK_LEN;
};
const sx = (X) => sOf((p) => p.x >= X);
const sz = (Z) => sOf((p) => p.z <= Z);
// where each module of the walk begins (metres along the walk)
export const MOD_AT = {
  zvezda: 0,
  zarya: sx(LAY.zvezda.x0),
  unity: sx(LAY.unity.x0),
  destiny: sx(LAY.destiny.x0),
  harmony: sx(LAY.harmony.x0),
  kibo: sz(LAY.kibo.z0),
};
export const modAt = (s) => {
  let m = MODS[0];
  for (const x of MODS) if (s >= MOD_AT[x.k] - 0.01) m = x;
  return m;
};
const KIBO_MID = sz(LAY.kibo.z0 - 5.6);
const DEST_MID = sx(LAY.destiny.x0 + 4.25);
const UNITY_MID = sx(0);

export const SCRIPT = [
  {t: 0, seq: 'orbit', view: 'orbitVN'},
  {t: 0.4, display: 'labels'},
  {t: 6.5, view: 'orbitSide'},
  {t: 12.0, view: 'orbitNight'},
  {t: 17.0, view: 'hero'},
  {t: 18.8, part: 'ru'},
  {t: 21.6, part: 'lab'},
  {t: 24.4, part: 'nodes'},
  {t: 27.2, part: 'truss'},
  {t: 30.0, part: 'arm'},
  {t: 32.8, part: 'visitors'},
  {t: 35.6, part: 'visitors'},
  {t: 36.0, view: 'plan'},
  {t: 36.4, display: 'section'},
  {t: 42.6, display: 'section'},
  {t: 43.0, seq: 'tour', view: 'walk'},
  {t: 67.0, seq: 'cupola', view: 'cupolaDown'},
  {t: 71.0, view: 'cupolaOut'},
  {t: 80.0, view: 'cupolaExt'},
];
export const DURATION = 85;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'ISS', subtitle: ''}, director: {enabled: false}, watermark: ''};
export const CAPTIONS = [
  [0.8, 6.0, 'Ngày 2/12/2025, Trạm Vũ trụ Quốc tế bay qua Việt Nam ở độ cao 420 km, mỗi giây đi 7,66 km.'],
  [6.9, 11.6, 'Tám cánh pin, mỗi cánh dài 35 m, xoay theo Mặt Trời suốt vòng quỹ đạo.'],
  [12.4, 16.6, 'Cứ 93 phút một vòng: hoàng hôn, rồi hơn nửa giờ trong bóng tối, trạm sống bằng ắc quy.'],
  [19.1, 21.3, 'Zarya, phóng năm 1998, là mảnh đầu tiên của trạm.'],
  [21.9, 24.1, 'Ba phòng thí nghiệm: của Mỹ, châu Âu và Nhật Bản.'],
  [27.5, 29.7, 'Giàn chính dài 94 m, mang cả tám cánh pin.'],
  [33.1, 35.4, 'Lần đầu tiên, cả tám cửa ghép đều có tàu đậu.'],
  [37.0, 42.3, 'Cắt ngang trạm: hơn 1.000 m³ kín khí, 388 m³ là chỗ để sống.'],
  [43.6, 47.6, 'Đi từ đuôi trạm: Zvezda, nơi tổ bay Nga ăn, ngủ và tập.'],
  [50.6, 53.6, 'Unity: bàn ăn chung của cả trạm.'],
  [54.4, 59.4, 'Destiny: giá thiết bị xếp kín cả trần lẫn sàn, vì không trọng lực thì không có trên, dưới.'],
  [61.6, 66.4, 'Kibo của Nhật Bản, phòng thí nghiệm lớn nhất trạm.'],
  [67.4, 70.6, 'Xuống Cupola: bảy ô cửa sổ nhìn thẳng xuống Trái Đất.'],
  [71.6, 79.4, 'Bên dưới là miền Trung Việt Nam; phía trước, quần đảo Hoàng Sa và quần đảo Trường Sa.'],
  [80.4, 82.2, 'Mười người đang sống trên trạm; 25 năm nay chưa lúc nào vắng người.'],
];

const piece = (K) => (tau) => {
  const x = Math.min(K[K.length - 1][0], Math.max(0, tau));
  let i = 0;
  while (i < K.length - 2 && x > K[i + 1][0]) i++;
  const [a0, c0] = K[i];
  const [a1, c1] = K[i + 1];
  return c0 + ((c1 - c0) * (x - a0)) / (a1 - a0);
};
// the clock of each sequence against seconds into it (orbit: minutes from the crossing; tour: metres; cupola: seconds)
const KF = {
  orbit: [[0, -1.6], [6.5, 1.4], [12.0, 20.5], [17.0, 40.0], [26.0, 46.5]],
  tour: [
    [0, 0],
    [2.4, 2.6],
    [5.0, 9.0],
    [7.2, MOD_AT.unity - 1.0],
    [9.4, UNITY_MID],
    [10.6, UNITY_MID + 1.0],
    [11.8, DEST_MID - 2.4],
    [15.6, DEST_MID + 0.6],
    [18.0, MOD_AT.kibo - 1.2],
    [20.0, MOD_AT.kibo + 1.8],
    [24.0, WALK_LEN - 0.4],
  ],
  cupola: [[0, -300], [4.0, -200], [13.0, 60], [18.0, 140]],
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
export const tourAt = (s) => {
  const m = modAt(s);
  return {s, m, phase: `${m.name} · ${m.has}`, date: '02/12/2025', clock: '', hanoi: ''};
};
export const missionAt = (seq, c) => (seq === 'orbit' ? orbitAt(c) : seq === 'tour' ? tourAt(c) : cupolaAt(c));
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

// ------------------------------------------------------------ the Earth under the station (mission.js geometry)
/** the frame's geometry: the Sun in the station frame, the Earth's orientation, night or day */
export function missionGeom(seq, x) {
  let s = 0;
  if (seq === 'orbit') s = x.s * 60;
  else if (seq === 'cupola') s = x.s;
  else s = -20 * 60 + x.s * 3; // the walk: a morning stretch of the orbit, a few seconds per metre [M]
  const p = trackAt(s);
  const o = orbitAt(s / 60);
  return {x, sun: new V3(...o.sun), worldToBody: bodyAt(p.lat, p.lon, p.h), night: o.night, sunArr: o.sun};
}

// ------------------------------------------------------------ views
export const SPACE_VIEWS = new Set(['orbitVN', 'orbitSide', 'orbitNight', 'walk', 'cupolaDown', 'cupolaOut', 'cupolaExt']);
export const INSIDE_VIEWS = new Set(['walk', 'cupolaDown', 'cupolaOut']);
const L = LAY;
const CUP = [L.unity.xr, L.cupola.y0 - 0.78, L.node3.zr];
// a point and a look-ahead on a curve at arc length s (extrapolated past the ends)
const onCurve = (c, len, s) => {
  const u = Math.min(1, Math.max(0, s / len));
  const p = c.getPointAt(u);
  const tg = c.getTangentAt(u);
  if (s > len) p.addScaledVector(tg, s - len);
  return p;
};
// a yaw (deg, + to the left) and pitch per position along the walk: looks at the racks of Destiny, the table [M]
const LOOK = [
  [1.2, 0, -10, 3.0],
  [UNITY_MID, -30, -6, 1.6],
  [DEST_MID, 38, 4, 2.6],
  [KIBO_MID + 1.0, 0, -4, 3.0],
];
const bump = (s, c, w) => Math.exp(-(((s - c) / w) ** 2));
const turn = (dir, yaw, pitch) => {
  const d = dir.clone().applyAxisAngle(new V3(0, 1, 0), yaw * D2R);
  const right = d.clone().cross(new V3(0, 1, 0)).normalize();
  return d.applyAxisAngle(right, pitch * D2R);
};
export const walkCam = (s) => {
  const eye = onCurve(WALK, WALK_LEN, s);
  const ahead = onCurve(WALK, WALK_LEN, s + 1.8).sub(eye).normalize();
  let yaw = 0;
  let pitch = 0;
  for (const [c, y, p, w] of LOOK) {
    const b = bump(s, c, w);
    yaw += y * b;
    pitch += p * b;
  }
  const d = turn(ahead, yaw, pitch);
  return {eye: eye.toArray(), look: eye.clone().add(d).toArray(), fov: 74};
};
// the direction from the Cupola to a place on the Earth (station frame), from the frame's geometry
const RE = 6371e3;
const ALT = 420e3;
const earthDir = (g, lat, lon) => {
  const a = lat * D2R;
  const b = lon * D2R;
  const nb = new V3(Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a));
  const n = nb.applyMatrix3(g.worldToBody.clone().transpose()).normalize();
  const P = new V3(0, -(RE + ALT), 0).addScaledVector(n, RE);
  return P.sub(new V3(...CUP)).normalize();
};
const OUT_AT = {lat: 14.2, lon: 111.4}; // between the islands and the coast: what the Cupola frames [M]
export const cupolaCam = (c, g) => {
  const k = smoother((c + 300) / 100);
  const s = k * DOWN_LEN;
  const eye = onCurve(DOWN, DOWN_LEN, s);
  const ahead = onCurve(DOWN, DOWN_LEN, s + 1.2).sub(eye).normalize();
  const out = earthDir(g, OUT_AT.lat, OUT_AT.lon);
  const w = smoother((k - 0.55) / 0.45);
  const d = ahead.multiplyScalar(1 - w).addScaledVector(out, w).normalize();
  return {eye: eye.toArray(), look: eye.clone().add(d).toArray(), fov: 74};
};
export const cupolaOutCam = (c, g) => {
  const eye = new V3(...CUP);
  const d = earthDir(g, OUT_AT.lat, OUT_AT.lon);
  return {eye: eye.toArray(), look: eye.clone().add(d).toArray(), fov: 74};
};
// anchor positions for the studio views (filled from the built station by setPositions)
export const POS = {arm: [6, 8, 6], cupola: [L.unity.xr, L.cupola.y0, L.node3.zr]};
export function setPositions(st) {
  const w = new V3();
  for (const k of ['arm', 'dextre', 'cupola', 'truss', 'zvezda', 'kibo', 'destiny', 'harmony']) {
    const a = st.craft.anchors[k];
    if (a) POS[k] = a.getWorldPosition(w).toArray();
  }
}
export const VIEW_FN = {
  orbitVN: (u) => ({tx: -4, ty: 0, tz: 0, az: -146 + 1.2 * u, el: 34 - 0.4 * u, d: 178 - 2 * u, sx: 0, sy: -40, fov: 34}),
  orbitSide: (u) => ({tx: -4, ty: 2, tz: 0, az: 22 + 1.4 * u, el: 9, d: 165 - 1.5 * u, sx: 0, sy: -20, fov: 32}),
  orbitNight: (u) => ({tx: -6, ty: 0, tz: 0, az: -150 + 1.6 * u, el: 14, d: 170, sx: 0, sy: -30, fov: 32}),
  cupolaExt: (u) => ({tx: -4, ty: 0, tz: -2, az: -128 + 1.6 * u, el: 30, d: 120 + 6 * u, sx: 0, sy: -40, fov: 34}),
  // studio
  hero: (u) => ({tx: -6, ty: 0, tz: 0, az: 34 + 1.4 * u, el: 22, d: 215, sx: 0, sy: -24}),
  front: (u) => ({tx: -6, ty: 0, tz: 0, az: 75 + 1.4 * u, el: 12, d: 200, sx: 0, sy: -24}),
  top: (u) => ({tx: -6, ty: 0, tz: 0, az: 10 + 1.4 * u, el: 62, d: 205, sx: 0, sy: -24}),
  under: (u) => ({tx: -6, ty: 0, tz: 0, az: 200 + 1.4 * u, el: -30, d: 205, sx: 0, sy: -24}),
  plan: (u) => ({tx: -6.5, ty: 0, tz: -2.2, az: 0.01, el: 89.5 - 0.06 * u, d: 118 - 0.5 * u, sx: 0, sy: -10}),
  ru: (u) => ({tx: -21, ty: -3, tz: 0, az: -58 + 1.8 * u, el: 16, d: 62, sx: 0, sy: -24}),
  lab: (u) => ({tx: 12, ty: 0, tz: -2, az: 28 + 1.8 * u, el: 30, d: 60, sx: 0, sy: -24}),
  nodes: (u) => ({tx: 6, ty: -1, tz: -2.5, az: 64 + 1.8 * u, el: 26, d: 56, sx: 0, sy: -24}),
  truss: (u) => ({tx: 2, ty: 6, tz: 0, az: 18 + 1.4 * u, el: 24, d: 175, sx: 0, sy: -24}),
  arm: (u) => ({tx: POS.arm[0], ty: POS.arm[1], tz: POS.arm[2], az: 40 + 1.8 * u, el: 20, d: 46, sx: 0, sy: -24}),
  visitors: (u) => ({tx: -6, ty: -4, tz: 0, az: 150 + 1.4 * u, el: -16, d: 175, sx: 0, sy: -24}),
};
// the walk and the Cupola: eye-and-look cameras computed from the clock (see camAt)
export const EYE_VIEWS = new Set(['walk', 'cupolaDown', 'cupolaOut']);
export const eyeCam = (view, x, g) => (view === 'walk' ? walkCam(x.s) : view === 'cupolaDown' ? cupolaCam(x.s, g) : cupolaOutCam(x.s, g));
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
export const eyeBlend = (a, b, k) => {
  const mix = (p, q) => p.map((v, i) => v + (q[i] - v) * k);
  return {eye: mix(a.eye, b.eye), look: mix(a.look, b.look), fov: a.fov + (b.fov - a.fov) * k};
};
const seqOfView = (t) => SCRIPT.filter((x) => x.seq && x.t <= t).pop()?.seq;
const NO_MOVE = new Set(['plan', 'cupolaExt']);
/** the camera for film time t: orbit-style {tx..fov} or eye-style {eye, look, fov} */
export const camAt = (t, orbit = 0, x = null, g = null) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  if (EYE_VIEWS.has(name)) {
    const cur = eyeCam(name, x, g);
    const prev = i > 0 ? VIEWS[i - 1][1] : null;
    if (prev && EYE_VIEWS.has(prev) && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0])) {
      const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.4, t);
      if (k < 1) return eyeBlend(eyeCam(prev, x, g), cur, k);
    }
    return cur;
  }
  const cur = VIEW_FN[name](t - VIEWS[i][0], x);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const same = prev && !EYE_VIEWS.has(prev) && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]) && !NO_MOVE.has(name) && !NO_MOVE.has(prev);
  if (same) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[prev](t - VIEWS[i - 1][0], x), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels
// places on the Earth: when Vietnam is in view its islands are named with it (channel rule)
export const EARTH_LABELS = [
  {k: 'vn', lat: 14.6, lon: 108.0, name: 'VIỆT NAM', sub: 'MIỀN TRUNG'},
  {k: 'hn', lat: 21.03, lon: 105.85, name: 'HÀ NỘI', sub: ''},
  {k: 'hcm', lat: 10.78, lon: 106.7, name: 'TP HỒ CHÍ MINH', sub: ''},
  {k: 'hs', lat: 16.5, lon: 112.0, name: 'QUẦN ĐẢO HOÀNG SA', sub: 'VIỆT NAM', isl: true},
  {k: 'ts', lat: 9.6, lon: 114.2, name: 'QUẦN ĐẢO TRƯỜNG SA', sub: 'VIỆT NAM', isl: true},
];
const LBL = [
  {a: 'zvezda', part: 'ru', name: 'ZVEZDA', sub: 'NHÀ CỦA TỔ BAY NGA · 2000'},
  {a: 'zarya', part: 'ru', name: 'ZARYA', sub: 'MẢNH ĐẦU TIÊN · 20/11/1998'},
  {a: 'nauka', part: 'ru', name: 'NAUKA', sub: 'PHÒNG THÍ NGHIỆM NGA · 2021'},
  {a: 'prichal', part: 'ru', name: 'PRICHAL', sub: 'QUẢ CẦU 6 CỬA GHÉP'},
  {a: 'destiny', part: 'lab', name: 'DESTINY', sub: 'MỸ · 24 GIÁ THIẾT BỊ'},
  {a: 'columbus', part: 'lab', name: 'COLUMBUS', sub: 'CHÂU ÂU'},
  {a: 'kibo', part: 'lab', name: 'KIBO', sub: 'NHẬT BẢN · LỚN NHẤT TRẠM'},
  {a: 'ef', part: 'lab', name: 'BỆ NGOÀI TRỜI CỦA KIBO', sub: 'THÍ NGHIỆM PHƠI RA KHÔNG GIAN'},
  {a: 'unity', part: 'nodes', name: 'UNITY · NÚT 1', sub: 'NỐI PHẦN MỸ VỚI PHẦN NGA'},
  {a: 'harmony', part: 'nodes', name: 'HARMONY · NÚT 2', sub: '4 BUỒNG NGỦ'},
  {a: 'node3', part: 'nodes', name: 'TRANQUILITY · NÚT 3', sub: 'NƯỚC, KHÍ THỞ, NHÀ VỆ SINH'},
  {a: 'cupola', part: 'nodes', name: 'CUPOLA', sub: '7 CỬA SỔ NHÌN XUỐNG ĐẤT'},
  {a: 'truss', part: 'truss', name: 'GIÀN CHÍNH', sub: 'DÀI 94 M'},
  {a: 'wing:2B', part: 'truss', name: 'CÁNH PIN 35 M', sub: 'TẤM iROSA MỚI GẮN CHÉO'},
  {a: 'sarjS', part: 'truss', name: 'KHỚP QUAY SARJ', sub: 'XOAY CẢ CỤM CÁNH THEO MẶT TRỜI'},
  {a: 'ams', part: 'truss', name: 'AMS-02', sub: 'MÁY DÒ HẠT VŨ TRỤ'},
  {a: 'arm', part: 'arm', name: 'CANADARM2', sub: 'DÀI 17,6 M · 7 KHỚP'},
  {a: 'mbs', part: 'arm', name: 'XE RAY MBS', sub: 'CHỞ TAY MÁY DỌC GIÀN'},
  {a: 'dextre', part: 'arm', name: 'DEXTRE', sub: '"BÀN TAY" HAI CÁNH TAY'},
  {a: 'jemrms', part: 'arm', name: 'TAY MÁY KIBO', sub: 'NHẬT BẢN'},
  {a: 'era', part: 'arm', name: 'TAY MÁY ERA', sub: 'CHÂU ÂU · TRÊN NAUKA'},
  {a: 'dragonUp', part: 'visitors', name: 'CREW-11 · DRAGON', sub: '4 NGƯỜI · ĐẾN 2/8/2025'},
  {a: 'dragonFwd', part: 'visitors', name: 'DRAGON CRS-33', sub: 'TÀU HÀNG · CỬA TRƯỚC'},
  {a: 'htvx', part: 'visitors', name: 'HTV-X1', sub: 'TÀU HÀNG MỚI CỦA NHẬT'},
  {a: 'cygnus', part: 'visitors', name: 'CYGNUS XL', sub: 'TÀU HÀNG · TAY MÁY GẮN VÀO'},
  {a: 'soyuz28', part: 'visitors', name: 'SOYUZ MS-28', sub: 'ĐẾN 27/11/2025'},
  {a: 'soyuz27', part: 'visitors', name: 'SOYUZ MS-27', sub: 'RỜI TRẠM 9/12/2025'},
  {a: 'progress31', part: 'visitors', name: 'PROGRESS MS-31', sub: 'TÀU HÀNG NGA'},
  {a: 'progress32', part: 'visitors', name: 'PROGRESS MS-32', sub: 'ĐẨY TRẠM LÊN CAO'},
  // the floor plan
  {a: 'zvezda', name: 'ZVEZDA', sub: 'NGA', views: ['plan']},
  {a: 'zarya', name: 'ZARYA', sub: 'NGA', views: ['plan']},
  {a: 'unity', name: 'UNITY', sub: 'MỸ', views: ['plan']},
  {a: 'destiny', name: 'DESTINY', sub: 'MỸ', views: ['plan']},
  {a: 'harmony', name: 'HARMONY', sub: '4 BUỒNG NGỦ', views: ['plan']},
  {a: 'kibo', name: 'KIBO', sub: 'NHẬT BẢN', views: ['plan']},
  {a: 'columbus', name: 'COLUMBUS', sub: 'CHÂU ÂU', views: ['plan']},
  {a: 'node3', name: 'TRANQUILITY', sub: 'MÁY TẬP, NHÀ VỆ SINH', views: ['plan']},
  {a: 'quest', name: 'QUEST', sub: 'CỬA RA NGOÀI KHÔNG GIAN', views: ['plan']},
  {a: 'leonardo', name: 'LEONARDO', sub: 'KHO', views: ['plan']},
  // over the Earth
  {a: 'cupola', name: 'CUPOLA', sub: 'NHÌN XUỐNG TRÁI ĐẤT', views: ['cupolaExt']},
  {a: 'dragonUp', name: 'CREW-11 · DRAGON', sub: '4 NGƯỜI', views: ['orbitSide']},
  {a: 'wing:4B', name: 'CÁNH PIN', sub: 'XOAY THEO MẶT TRỜI', views: ['orbitSide']},
];
// the interior labels worth naming on the walk (the rest of the rack names are left to the live page's closer looks)
const INSIDE_KEEP = /table|post|kayuta|asu|bd2|elektron|GALLEY|MSG|WORF|MELFI|CQ-|FSL|BIOLAB|LSG|JEMRMS|airlock|hatch|ared|T2|WHC|WRS-1|rws|emu|fergo|OGS|CIR|ER-7|SAIBO|KOBAIRO|RYUTAI|stow/;
const wp = new V3();
const toCam = new V3();
export function makeLabels(st) {
  const inside = st.craft.inside.filter((a) => INSIDE_KEEP.test(a.key));
  const stack = (pts, o) => {
    const Lc = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const Rc = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const col = (list, x, w) => {
      let y = 160;
      for (const c of list) {
        y = Math.max(y, Math.min(680, c.at[1] - 12));
        out.push({name: c.l.name, sub: c.l.sub, at: c.at, label: [x, y], w, o, isl: !!c.l.isl});
        y += 38;
      }
    };
    col(Lc, 336, 250);
    col(Rc, 1040, 250);
    return out;
  };
  const onScreen = (x) => x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 120 && x.at[1] < 740;
  return (o, focus, view, s) => {
    if (o < 0.02) return [];
    const earth = () => {
      const all = EARTH_LABELS.map((l) => ({l, at: st.projectEarth(l.lat, l.lon)}));
      const pts = all.filter(onScreen);
      const inFrame = all.some((p) => p.at && p.at[0] > 0 && p.at[0] < 1600 && p.at[1] > 0 && p.at[1] < 900);
      // any of Vietnam in the frame: its islands are always named (pulled in from the frame's edge if need be)
      if (inFrame) {
        for (const k of ['hs', 'ts']) {
          if (pts.some((p) => p.l.k === k)) continue;
          const l = EARTH_LABELS.find((e) => e.k === k);
          const at = st.projectEarth(l.lat, l.lon);
          if (at && at[0] > 0 && at[0] < 1600 && at[1] > 0 && at[1] < 900) pts.push({l, at: [Math.min(1290, Math.max(330, at[0])), Math.min(740, Math.max(120, at[1]))]});
        }
      }
      return pts;
    };
    if (view === 'cupolaOut' || view === 'cupolaDown') return view === 'cupolaOut' ? stack(earth(), o) : [];
    if (view === 'walk') {
      const cam = st.camera.position;
      const fwd = new V3();
      st.camera.getWorldDirection(fwd);
      const pts = [];
      for (const a of inside) {
        st.craft.anchors[a.key].getWorldPosition(wp);
        toCam.copy(wp).sub(cam);
        const d = toCam.length();
        if (d > 4.2 || d < 0.5 || toCam.dot(fwd) < 0.3 * d) continue;
        const at = st.project(wp.x, wp.y, wp.z);
        if (at) pts.push({l: {name: a.name, sub: a.sub || ''}, at, d});
      }
      return stack(pts.filter(onScreen).sort((a, b) => a.d - b.d).slice(0, 5), o);
    }
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)))
      .map((l) => {
        const a = st.craft.anchors[l.a];
        if (!a) return {l, at: null};
        a.getWorldPosition(wp);
        if (view === 'plan') wp.y = 0;
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter(onScreen);
    if (SPACE_VIEWS.has(view)) pts.push(...earth());
    if (view === 'plan') return pts.map((c) => ({name: c.l.name, sub: c.l.sub, at: c.at, label: [c.at[0] + 14, c.at[1] - 34], w: 150, o}));
    return stack(pts, o);
  };
}

// ------------------------------------------------------------ the station's state for a frame
/** g: geometry; d: display {T, section, focus, focusK}; view; since (seconds into the shot) */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, spaceK: space ? 1 : 0, geom: g, inside: INSIDE_VIEWS.has(view), sun: space ? g.sunArr : null};
  if (!space) st.alphaDeg = (d.section ?? 0) > 0.01 ? 90 : 35;
  st.shadowExt = INSIDE_VIEWS.has(view) ? 12 : space ? 64 : ['ru', 'lab', 'nodes', 'arm'].includes(view) ? 34 : 64;
  st.lampK = view === 'cupolaOut' ? 0.9 : 2.2;
  // the night side: a faint fill so the station still reads (labelled MÔ HÌNH in the footer), no glow from the studio
  if (space && g.night) st.nightFill = 0.38;
  if (view === 'plan') st.bloomK = 0.04;
  void since;
  return st;
}

export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  const dir = new V3();
  return (s) => {
    st.camera.getWorldDirection(dir);
    ui.update({
      camPos: st.camera.position.toArray(),
      camDir: [dir.x, dir.y, dir.z].map((v, i, a) => v / (Math.hypot(a[0], a[2]) || 1)),
      mission: s.mission,
      seq: s.seq,
      focus: s.focus,
      view: s.view,
      display: s.display,
      paused: s.paused ?? false,
      speed: s.speed ?? 1,
      speedK: s.speedK ?? 0.3,
      callouts: labels(s.labels, s.focus, s.view, s),
      cursor: s.cursor,
      dark: SPACE_VIEWS.has(s.view) && s.view !== 'walk' && s.view !== 'cupolaDown',
      fade: s.fade ?? 0,
      caption: s.caption,
    });
  };
}

/** the camera for a frame: {az, el} in radians (eye cameras pass through) */
export const resolveCam = (cam) => (cam.eye ? cam : {...cam, az: cam.az * D2R, el: cam.el * D2R});

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
/** the end card: the picture fades to black over the film's last seconds */
export const fadeAt = (t) => Math.min(0.94, Math.max(0, (t - 82.4) / 0.9) * 0.94);
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createStage({canvas, dayUrl: DAY_4K});
    setPositions(st);
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true});
    ui.setTour(WALK_LEN, MOD_AT);
    const frame = makeConsoleFrame(ui, st);
    window.CS = st;
    return {
      resize,
      render(t) {
        const {seq, tau} = seqAt(t);
        const c = SEQ[seq].m(tau);
        const x = missionAt(seq, c);
        const [vt0, view] = viewAt(t);
        const since = t - vt0;
        const g = missionGeom(seq, x);
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cam = resolveCam(camAt(t, disp.orbit, x, g));
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 1.4), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, fade: fadeAt(t), caption: captionAt(t)});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, EDGES, PERIOD};
