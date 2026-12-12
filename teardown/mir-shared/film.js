// Mir, the film. A pure function of t:
//  1. The 1998 station over Vietnam (an illustrative pass; the islands labelled), the arrays turned to the Sun.
//  2. The assembly, 1986 -> 1996: the Core alone, Kvant-1 at the aft port, then Kvant-2, Kristall, Spektr and Priroda
//     each docking at the forward port and swung to a side port by its Lyappa arm; Kristall's four moves of 1995; the
//     Docking Module from the Shuttle.
//  3. The Core cut open from above (the floor plan), then the walk: from the hatch into Kvant-1 past the cabins, the
//     treadmill, the galley table and the cycle, to the control post with its TORU station and the node.
//  4. 25 June 1997: Progress M-34, flown by hand, slides past the port and hits Spektr; the pressure falls; the hatch is
//     cut free and closed. The station over the Earth, the end card (deorbit 23 Mar 2001).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {buildAt, BUILD_EVENTS, crashAt, EDGES, orbitAt, PERIOD, ALT, RE, sunAt, shadowAt, trackAt, T_CRASH, T_VN, ZONES, yearOf, YEAR0, YEAR_END} from './mission.js';
import {bodyAt, createStage} from './stage.js';
import DAY_4K from '../soyuz37-shared/earth-day-4k.js';

const D2R = Math.PI / 180;
const V3 = THREE.Vector3;
const UP_IN = [0, 0, 1]; // the Core's ceiling in the page frame (Mir +Y)
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ the walk (page metres), from craft.js (aft -> node)
let WALK = null;
export let WALK_LEN = 11.6;
export const ZONE_AT = {aft: 0, wardroom: 2.0, post: 5.9, node: 9.7};
export const zoneAt = (s) => {
  let z = ZONES[ZONES.length - 1];
  for (const x of [...ZONES].reverse()) if (s >= ZONE_AT[x.k] - 0.01) z = x;
  return z;
};
/** where the walk crosses page x = X (the Core's y), from the built curve */
function setWalk(craft) {
  WALK = craft.walk;
  WALK_LEN = craft.WALK_LEN;
  const pts = WALK.getSpacedPoints(600);
  const sx = (X) => {
    for (let i = 0; i < pts.length; i++) if (pts[i].x >= X) return (i / 600) * WALK_LEN;
    return WALK_LEN;
  };
  ZONE_AT.wardroom = sx(2.62);
  ZONE_AT.post = sx(6.5);
  ZONE_AT.node = sx(10.3);
  Object.assign(SX, {table: sx(4.7), cabins: sx(3.3), bike: sx(5.9), post: sx(9.2), node: sx(11.2)});
}
const SX = {table: 4.1, cabins: 2.7, bike: 5.3, post: 8.6, node: 10.6};

// ------------------------------------------------------------ the build clock: film seconds -> decimal year
const H = 1 / (365.25 * 24);
const DY = 24 * H;
// [year reached, film seconds to get there]; slow through every docking and Lyappa swing (mission.js PORTS)
const BUILD_K = (() => {
  const Y = (a, b, c, d = 0, e = 0) => yearOf(a, b, c, d, e);
  const segs = [
    [Y(1987, 4, 7, 0, 35), 1.4], // the Core alone
    [Y(1987, 4, 9, 0, 35), 1.6], // Kvant-1 flies in
    [Y(1989, 12, 4, 12, 21), 1.2],
    [Y(1989, 12, 6, 12, 21), 1.4], // Kvant-2 arrives
    [Y(1989, 12, 8, 7, 19), 0.3],
    [Y(1989, 12, 8, 8, 19), 1.4], // and swings to +Y
    [Y(1990, 6, 8, 10, 47), 0.6],
    [Y(1990, 6, 10, 10, 47), 1.4], // Kristall
    [Y(1990, 6, 11, 8, 0), 0.3],
    [Y(1990, 6, 11, 9, 0), 1.4], // to -Y
    [Y(1995, 5, 26, 23, 7), 2.0], // five years: Sofora, VDU, Rapana, the cranes
    [Y(1995, 5, 27, 0, 37), 1.2], // Kristall -Y -> axial
    [Y(1995, 5, 30, 8, 0), 0.3],
    [Y(1995, 5, 30, 9, 0), 1.2], // axial -> -Z
    [Y(1995, 6, 1, 0, 56), 1.3], // Spektr arrives
    [Y(1995, 6, 2, 19, 53), 0.3],
    [Y(1995, 6, 2, 20, 53), 1.3], // to -Y
    [Y(1995, 6, 10, 8, 0), 0.3],
    [Y(1995, 6, 10, 9, 30), 1.2], // Kristall -Z -> axial (for Atlantis)
    [Y(1995, 7, 17, 2, 51), 0.6],
    [Y(1995, 7, 17, 4, 21), 1.2], // and back to -Z
    [Y(1996, 4, 24, 12, 42), 0.8], // the Docking Module (Nov 1995)
    [Y(1996, 4, 26, 12, 42), 1.3], // Priroda
    [Y(1996, 4, 27, 8, 32), 0.3],
    [Y(1996, 4, 27, 10, 7), 1.4], // to +Z
    [YEAR_END, 1.0],
  ];
  const K = [[0, YEAR0]];
  let t = 0;
  for (const [y, d] of segs) {
    t += d;
    K.push([t, y]);
  }
  return K;
})();

export const SCRIPT = [
  {t: 0, seq: 'orbit', view: 'orbitVN'},
  {t: 0.4, display: 'labels'},
  {t: 6.0, view: 'orbitSide'},
  {t: 11.0, seq: 'build', view: 'build'},
  {t: 11.0 + BUILD_K[BUILD_K.length - 1][0], seq: 'tour', view: 'plan'},
  {t: 11.4 + BUILD_K[BUILD_K.length - 1][0], display: 'section'},
  {t: 16.2 + BUILD_K[BUILD_K.length - 1][0], display: 'section'},
  {t: 16.6 + BUILD_K[BUILD_K.length - 1][0], view: 'walk'},
  {t: 60.0, seq: 'crash', view: 'crashWide'},
  {t: 66.2, view: 'crashClose'},
  {t: 71.0, view: 'crashAfter'},
  {t: 77.0, view: 'ext'},
];
export const DURATION = 85;
const B_END = 11.0 + BUILD_K[BUILD_K.length - 1][0];
const W0 = 16.6 + BUILD_K[BUILD_K.length - 1][0];
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Mir', subtitle: ''}, director: {enabled: false}, watermark: ''};
export const CAPTIONS = [
  [0.8, 5.6, 'Trạm Mir năm 1998, bay qua Việt Nam ở độ cao gần 400 km.'],
  [6.4, 10.6, 'Bảy mô-đun, 130 tấn, được ghép dần trên quỹ đạo suốt mười năm.'],
  [11.4, 14.0, 'Năm 1986: chỉ có khối lõi, nơi tổ bay ăn, ngủ và điều khiển trạm.'],
  [14.4, 17.6, 'Kvant-1 trượt qua lần đầu; lần ghép sau bị kẹt vì một túi rác ở cửa.'],
  [18.2, 23.4, 'Mô-đun mới ghép cửa trước, rồi một cánh tay xoay nó 90° sang cửa bên.'],
  [24.6, 30.0, 'Năm 1995, Kristall dời chỗ 4 lần, nhường cửa cho Spektr và tàu con thoi.'],
  [31.0, B_END - 0.4, 'Tháng 4/1996, Priroda là mô-đun cuối cùng.'],
  [B_END + 0.6, W0 - 0.4, 'Cắt ngang khối lõi: phần nhỏ để điều khiển, phần lớn để sinh hoạt.'],
  [W0 + 0.4, W0 + 4.6, 'Từ cửa sang Kvant-1: nhà vệ sinh và hai cabin ngủ, mỗi cabin một cửa sổ.'],
  [W0 + 5.2, W0 + 9.4, 'Máy chạy bộ, bàn ăn hâm đồ hộp, xe đạp tập gập vào sàn.'],
  [W0 + 10.2, 59.6, 'Bàn điều khiển trung tâm, và trạm TORU để lái tàu hàng bằng tay.'],
  [60.6, 66.0, 'Ngày 25/6/1997, tàu hàng Progress được lái bằng tay từ bàn TORU.'],
  [66.4, 70.8, 'Phanh quá muộn: bảy tấn đâm vào cánh pin và vỏ mô-đun Spektr.'],
  [71.4, 76.6, 'Khí xì ra; tổ bay cắt cáp, đóng kín cửa Spektr; trạm mất nửa nguồn điện.'],
  [77.4, 82.2, 'Mir bay 15 năm, đón 104 người, rồi rơi xuống Thái Bình Dương năm 2001.'],
];

const piece = (K) => (tau) => {
  const x = Math.min(K[K.length - 1][0], Math.max(0, tau));
  let i = 0;
  while (i < K.length - 2 && x > K[i + 1][0]) i++;
  const [a0, c0] = K[i];
  const [a1, c1] = K[i + 1];
  return c0 + ((c1 - c0) * (x - a0)) / (a1 - a0);
};
// the clock of each sequence against seconds into it (orbit: min; build: year; tour: metres; crash: s from impact)
const KF = {
  orbit: [[0, -1.5], [6.0, 1.2], [11.0, 4.5]],
  build: BUILD_K,
  tour: [[0, -1], [W0 - B_END, -1], [W0 - B_END + 0.01, 0], [W0 - B_END + 3.0, 1.6], [W0 - B_END + 6.5, 3.6], [W0 - B_END + 9.0, 5.0], [W0 - B_END + 13.0, 8.6], [W0 - B_END + 15.0, 9.8], [60 - B_END, 11.6]],
  crash: [[0, -95], [5.0, -32], [6.2, -12], [8.4, 1.5], [10.2, 6], [11.0, 60], [16.0, 1200], [17.0, 1800], [25.0, 3000]],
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
  const z = zoneAt(Math.max(0, s));
  return {s: Math.max(0, s), z, phase: `${z.name} · ${z.sub}`, date: '1998', clock: '', hanoi: ''};
};
export const missionAt = (seq, c) => (seq === 'orbit' ? orbitAt(c) : seq === 'build' ? buildAt(c) : seq === 'tour' ? tourAt(c) : crashAt(c));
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

// ------------------------------------------------------------ the Earth under the station
// the collision and the build are shown on a sunlit stretch of the orbit (the ground below them is MODEL); the crash
// uses the Sun of 25 Jun 1997
const firstDay = (t0, from) => {
  for (let s = from; s < from + PERIOD * 60; s += 20) if (sunAt(s, t0)[1] > 0.35 && !shadowAt(s, t0)) return s;
  return from;
};
const S_BUILD = 6 * 60;
const S_CRASH = firstDay(T_CRASH, 35 * 60); // a daylight stretch far from Vietnam: the track is the 1998 pass's [M]
export function missionGeom(seq, x) {
  let s = 0;
  let t0 = T_VN;
  if (seq === 'orbit') s = x.s * 60;
  else if (seq === 'build') s = S_BUILD;
  else if (seq === 'crash') {
    t0 = T_CRASH;
    s = S_CRASH + Math.max(-95, Math.min(x.s, 3000)) * 0.4; // the Earth turns slowly under the scene [M]
  } else s = S_BUILD + x.s * 3;
  const p = trackAt(s);
  const sun = sunAt(s, t0);
  return {x, sun: new V3(...sun), worldToBody: bodyAt(p.lat, p.lon, p.h), night: shadowAt(s, t0), sunArr: sun};
}

// ------------------------------------------------------------ views
export const SPACE_VIEWS = new Set(['orbitVN', 'orbitSide', 'build', 'walk', 'crashWide', 'crashClose', 'crashAfter', 'ext']);
export const INSIDE_VIEWS = new Set(['walk']);
const onCurve = (c, len, s) => {
  const u = Math.min(1, Math.max(0, s / len));
  const p = c.getPointAt(u);
  const tg = c.getTangentAt(u);
  if (s > len) p.addScaledVector(tg, s - len);
  return p;
};
// yaw (deg, + to the left about the ceiling) and pitch along the walk: the cabins, the table, the post [M]
const LOOK = [
  [0.4, 0, -4, 1.2],
  [SX.cabins, 34, -2, 1.1],
  [SX.table, -16, -24, 1.2],
  [SX.bike, 20, -18, 0.9],
  [SX.post, 0, -6, 1.4],
  [SX.node, 0, 14, 1.0],
];
const bump = (s, c, w) => Math.exp(-(((s - c) / w) ** 2));
const UPV = new V3(...UP_IN);
const turn = (dir, yaw, pitch) => {
  const d = dir.clone().applyAxisAngle(UPV, yaw * D2R);
  const right = d.clone().cross(UPV).normalize();
  return d.applyAxisAngle(right, pitch * D2R);
};
export const walkCam = (s) => {
  if (!WALK) return {eye: [0, 0, 0], look: [1, 0, 0], fov: 74, up: UP_IN};
  const eye = onCurve(WALK, WALK_LEN, Math.max(0, s));
  const ahead = onCurve(WALK, WALK_LEN, Math.max(0, s) + 1.8).sub(eye).normalize();
  let yaw = 0;
  let pitch = 0;
  const L = LOOK.map(([c, y, p, w], i) => (i === 0 ? [c, y, p, w] : [[SX.cabins, SX.table, SX.bike, SX.post, SX.node][i - 1], y, p, w]));
  for (const [c, y, p, w] of L) {
    const b = bump(s, c, w);
    yaw += y * b;
    pitch += p * b;
  }
  const d = turn(ahead, yaw, pitch);
  return {eye: eye.toArray(), look: eye.clone().add(d).toArray(), fov: 76, up: UP_IN};
};
// anchor positions for the studio views (filled from the built station by setPositions)
export const POS = {core: [6.5, 0, 0], kvant1: [-3, 0, 0], kvant2: [11.7, 0, 8], kristall: [11.7, -8, 0], spektr: [11.7, 0, -8], priroda: [11.7, 8, 0], soyuz: [17, 0, 0], progress: [-9, 0, 0]};
export function setPositions(st) {
  const w = new V3();
  st.craft.update({year: null});
  st.craft.root.updateMatrixWorld(true);
  for (const k of Object.keys(POS)) {
    const a = st.craft.anchors[k];
    if (a) POS[k] = a.getWorldPosition(w).toArray();
  }
  setWalk(st.craft);
}
const bd = (x) => {
  const n = x?.mods ?? 7;
  return 44 + 9 * n;
};
export const VIEW_FN = {
  orbitVN: (u) => ({tx: 5, ty: 0, tz: 0, az: -150 + 1.4 * u, el: 30 - 0.4 * u, d: 120 - 2 * u, sx: 0, sy: -40, fov: 34}),
  orbitSide: (u) => ({tx: 5, ty: 2, tz: 0, az: 28 + 1.4 * u, el: 10, d: 110 - 1.5 * u, sx: 0, sy: -20, fov: 32}),
  build: (u, x) => ({tx: 6 + 0.04 * (x?.mods ?? 1), ty: 0, tz: 0, az: 32 + 1.0 * u, el: 24, d: bd(x), sx: 0, sy: -30, fov: 32}),
  ext: (u) => ({tx: 5, ty: 0, tz: -2, az: -128 + 1.4 * u, el: 26, d: 112 + 5 * u, sx: 0, sy: -40, fov: 34}),
  crashWide: (u) => ({tx: -16, ty: 24, tz: -8, az: -150 + 0.8 * u, el: 12, d: 128 - 4 * u, sx: 0, sy: -30, fov: 34}),
  crashClose: (u) => ({tx: 10.6, ty: 7.5, tz: -8, az: -140 + 1.2 * u, el: 16, d: 34, sx: 0, sy: -30, fov: 34}),
  crashAfter: (u) => ({tx: 8, ty: 3, tz: -6, az: -128 + 1.2 * u, el: 22, d: 62 + 2 * u, sx: 0, sy: -30, fov: 34}),
  // studio
  hero: (u) => ({tx: 6, ty: 0, tz: 0, az: 34 + 1.4 * u, el: 22, d: 115, sx: 0, sy: -24}),
  front: (u) => ({tx: 6, ty: 0, tz: 0, az: 85 + 1.4 * u, el: 12, d: 110, sx: 0, sy: -24}),
  top: (u) => ({tx: 6, ty: 0, tz: 0, az: 10 + 1.4 * u, el: 62, d: 110, sx: 0, sy: -24}),
  under: (u) => ({tx: 6, ty: 0, tz: 0, az: 200 + 1.4 * u, el: -30, d: 110, sx: 0, sy: -24}),
  // the floor plan: from the ceiling side (page +z) straight down onto the Core's floor
  plan: (u) => ({tx: 6.0, ty: 0, tz: 0, az: 0.01, el: 0, d: 27 - 0.3 * u, sx: 0, sy: -10, fov: 30, up: [0, 1, 0]}),
  core: (u) => ({tx: POS.core[0], ty: POS.core[1], tz: POS.core[2], az: 30 + 1.8 * u, el: 18, d: 42, sx: 0, sy: -24}),
  kvant1: (u) => ({tx: POS.kvant1[0], ty: POS.kvant1[1], tz: POS.kvant1[2], az: -60 + 1.8 * u, el: 18, d: 48, sx: 0, sy: -24}),
  kvant2: (u) => ({tx: POS.kvant2[0], ty: POS.kvant2[1], tz: POS.kvant2[2], az: 40 + 1.8 * u, el: 22, d: 46, sx: 0, sy: -24}),
  kristall: (u) => ({tx: POS.kristall[0], ty: POS.kristall[1], tz: POS.kristall[2], az: 60 + 1.8 * u, el: -14, d: 52, sx: 0, sy: -24}),
  spektr: (u) => ({tx: POS.spektr[0], ty: POS.spektr[1], tz: POS.spektr[2], az: -140 + 1.8 * u, el: 22, d: 50, sx: 0, sy: -24}),
  priroda: (u) => ({tx: POS.priroda[0], ty: POS.priroda[1], tz: POS.priroda[2], az: 50 + 1.8 * u, el: 30, d: 44, sx: 0, sy: -24}),
  visitors: (u) => ({tx: 4, ty: 0, tz: 0, az: 100 + 1.4 * u, el: 14, d: 95, sx: 0, sy: -24}),
};
export const EYE_VIEWS = new Set(['walk']);
export const eyeCam = (view, x) => walkCam(x.s);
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
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key === 'up') continue;
    o[key] = key === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * k : def(a, key) + (def(b, key) - def(a, key)) * k;
  }
  return o;
};
export const camBlend = (a, b, k) => {
  const o = blend(a, b, k);
  o.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * k);
  return o;
};
export const eyeBlend = (a, b, k) => {
  const mix = (p, q) => p.map((v, i) => v + (q[i] - v) * k);
  return {eye: mix(a.eye, b.eye), look: mix(a.look, b.look), fov: a.fov + (b.fov - a.fov) * k, up: b.up};
};
const seqOfView = (t) => SCRIPT.filter((x) => x.seq && x.t <= t).pop()?.seq;
const NO_MOVE = new Set(['plan', 'ext']);
export const camAt = (t, orbit = 0, x = null) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  if (EYE_VIEWS.has(name)) return eyeCam(name, x);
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
export const EARTH_LABELS = [
  {k: 'vn', lat: 14.6, lon: 108.0, name: 'VIỆT NAM', sub: 'MIỀN TRUNG'},
  {k: 'hn', lat: 21.03, lon: 105.85, name: 'HÀ NỘI', sub: ''},
  {k: 'hcm', lat: 10.78, lon: 106.7, name: 'TP HỒ CHÍ MINH', sub: ''},
  {k: 'hs', lat: 16.5, lon: 112.0, name: 'QUẦN ĐẢO HOÀNG SA', sub: 'VIỆT NAM', isl: true},
  {k: 'ts', lat: 9.6, lon: 114.2, name: 'QUẦN ĐẢO TRƯỜNG SA', sub: 'VIỆT NAM', isl: true},
];
const MOD_LBL = [
  {a: 'core', mod: 'core', name: 'KHỐI LÕI', sub: '1986 · NƠI Ở VÀ ĐIỀU KHIỂN'},
  {a: 'kvant1', mod: 'Kvant-1', name: 'KVANT-1', sub: '1987 · KÍNH THIÊN VĂN TIA X'},
  {a: 'kvant2', mod: 'Kvant-2', name: 'KVANT-2', sub: '1989 · CỬA RA NGOÀI, VÒI TẮM'},
  {a: 'kristall', mod: 'Kristall', name: 'KRISTALL', sub: '1990 · LÒ NUNG VẬT LIỆU'},
  {a: 'spektr', mod: 'Spektr', name: 'SPEKTR', sub: '1995 · 4 CÁNH PIN'},
  {a: 'priroda', mod: 'Priroda', name: 'PRIRODA', sub: '1996 · QUAN SÁT TRÁI ĐẤT'},
  {a: 'dm', mod: 'dm', name: 'MÔ-ĐUN GHÉP NỐI', sub: 'CHỖ ĐẬU CỦA TÀU CON THOI'},
];
const LBL = [
  ...MOD_LBL.map((l) => ({...l, views: ['build', 'orbitSide', 'hero', 'front', 'top', 'under']})),
  {a: 'core', part: 'core', name: 'KHỐI LÕI', sub: '13,13 M · 14 CỬA SỔ'},
  {a: 'node', part: 'core', name: 'NÚT GHÉP 5 CỬA', sub: 'CÁNH TAY LYAPPA BÁM VÀO ĐÂY'},
  {a: 'kvant1', part: 'kvant1', name: 'KVANT-1', sub: '6 CON QUAY GIỮ HƯỚNG'},
  {a: 'sofora', part: 'kvant1', name: 'GIÀN SOFORA', sub: '14,5 M · LẮP NGOÀI TRỜI 1991'},
  {a: 'kvant2', part: 'kvant2', name: 'KVANT-2', sub: 'CỬA RA NGOÀI Ø 1 M'},
  {a: 'kristall', part: 'kristall', name: 'KRISTALL', sub: '2 CỬA APAS-89'},
  {a: 'dm', part: 'kristall', name: 'MÔ-ĐUN GHÉP NỐI', sub: 'STS-74 · 11/1995'},
  {a: 'spektr', part: 'spektr', name: 'SPEKTR', sub: 'BỊ ĐÂM 25/6/1997'},
  {a: 'damage', part: 'spektr', name: 'CÁNH PIN BỊ GẬP', sub: 'VẾT ĐÂM CỦA PROGRESS M-34'},
  {a: 'priroda', part: 'priroda', name: 'PRIRODA', sub: 'RADAR TRAVERS · 12 NƯỚC'},
  {a: 'travers', part: 'priroda', name: 'RADAR TRAVERS', sub: 'GIƯƠNG BẰNG TAY 6/1996'},
  {a: 'soyuz', part: 'visitors', name: 'SOYUZ TM', sub: 'TÀU CHỞ NGƯỜI · 3 GHẾ'},
  {a: 'progress', part: 'visitors', name: 'PROGRESS M', sub: 'TÀU HÀNG · ĐẨY TRẠM LÊN CAO'},
  // the collision
  {a: 'spektr', name: 'SPEKTR', sub: 'MÔ-ĐUN BỊ ĐÂM', views: ['crashWide', 'crashAfter']},
  {a: 'kvant1', name: 'KVANT-1', sub: 'CỬA GHÉP ĐỊNH TỚI', views: ['crashWide']},
  {a: 'progressNow', name: 'PROGRESS M-34', sub: '≈ 7 TẤN · LÁI TAY', views: ['crashWide', 'crashClose', 'crashAfter']},
  {a: 'damage', name: 'CÁNH PIN SPEKTR', sub: 'BỊ GẬP', views: ['crashClose']},
  {a: 'spektr', name: 'SPEKTR · ĐÃ ĐÓNG KÍN', sub: 'KHÔNG KHÍ XÌ HẾT', views: ['ext']},
];
const INSIDE_KEEP = /table|post|toru|kayuta|asu|treadmill|bike|window|aft|SPEKTR|KVANT-2|KRISTALL|PRIRODA/;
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
  const visibleMod = (l) => {
    if (!l.mod) return true;
    if (l.mod === 'core') return true;
    if (l.mod === 'dm') {
      const d = st.craft.anchors.dm;
      for (let p = d; p; p = p.parent) if (!p.visible) return false;
      return !!d;
    }
    return st.craft.groups[l.mod]?.parent?.visible !== false;
  };
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const earth = () => {
      const all = EARTH_LABELS.map((l) => ({l, at: st.projectEarth(l.lat, l.lon)}));
      const pts = all.filter(onScreen);
      const inFrame = all.some((p) => p.at && p.at[0] > 0 && p.at[0] < 1600 && p.at[1] > 0 && p.at[1] < 900);
      if (inFrame) {
        for (const k of ['hs', 'ts']) {
          if (pts.some((p) => p.l.k === k)) continue;
          const l = EARTH_LABELS.find((e) => e.k === k);
          const at = st.projectEarth(l.lat, l.lon);
          if (at) pts.push({l, at: [Math.min(1290, Math.max(330, at[0])), Math.min(740, Math.max(120, at[1]))]});
        }
      }
      return pts;
    };
    if (view === 'walk') {
      const cam = st.camera.position;
      const fwd = new V3();
      st.camera.getWorldDirection(fwd);
      const pts = [];
      for (const a of inside) {
        st.craft.anchors[a.key].getWorldPosition(wp);
        toCam.copy(wp).sub(cam);
        const d = toCam.length();
        if (d > 3.6 || d < 0.4 || toCam.dot(fwd) < 0.3 * d) continue;
        const at = st.project(wp.x, wp.y, wp.z);
        if (at) pts.push({l: {name: a.name, sub: a.sub || ''}, at, d});
      }
      return stack(pts.filter(onScreen).sort((a, b) => a.d - b.d).slice(0, 4), o);
    }
    if (view === 'plan') {
      const pts = [];
      for (const a of inside) {
        if (!/table|post|kayutaS|treadmill|bike|window|toru/.test(a.key)) continue;
        st.craft.anchors[a.key].getWorldPosition(wp);
        wp.z = 0;
        const at = st.project(wp.x, wp.y, wp.z);
        if (at) pts.push({l: {name: a.name, sub: a.sub || ''}, at, up: wp.y >= 0});
      }
      const out = [];
      const vis = pts.filter(onScreen).sort((p, q) => p.at[0] - q.at[0]);
      const n = vis.length;
      vis.forEach((c, i) => {
        const x = n > 1 ? 392 + (i * 700) / (n - 1) : c.at[0] - 60;
        out.push({name: c.l.name, sub: c.l.sub, at: c.at, label: [x, i % 2 ? 262 : 206], w: 150, o, isl: false, bg: true});
      });
      return out;
    }
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)) && visibleMod(l))
      .map((l) => {
        if (l.a === 'progressNow') {
          const g = st.craft.groups['Progress M'];
          return {l, at: g ? (() => {
            g.getWorldPosition(wp);
            return st.project(wp.x, wp.y, wp.z);
          })() : null};
        }
        const a = st.craft.anchors[l.a];
        if (!a) return {l, at: null};
        a.getWorldPosition(wp);
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter(onScreen);
    if (SPACE_VIEWS.has(view) && view !== 'build') pts.push(...earth());
    return stack(pts, o);
  };
}

// ------------------------------------------------------------ the station's state for a frame
export function craftState(seq, g, d, view) {
  const space = SPACE_VIEWS.has(view);
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, spaceK: space ? 1 : 0, geom: g, inside: INSIDE_VIEWS.has(view), sun: space ? g.sunArr : null};
  st.year = seq === 'build' ? g.x.year : null;
  st.visitors = seq !== 'build';
  st.crash = seq === 'crash' ? g.x.s : null;
  st.interior = (d.section ?? 0) > 0.01;
  st.shadowExt = INSIDE_VIEWS.has(view) ? 10 : view === 'crashClose' ? 26 : 48;
  st.lampK = 2.0;
  if (space && g.night) st.nightFill = 0.38;
  if (view === 'plan') st.bloomK = 0.04;
  return st;
}

export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  const dir = new V3();
  return (s) => {
    st.camera.getWorldDirection(dir);
    ui.update({
      camPos: st.camera.position.toArray(),
      camDir: [dir.x, dir.y, dir.z],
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
      dark: SPACE_VIEWS.has(s.view) && s.view !== 'walk',
      fade: s.fade ?? 0,
      caption: s.caption,
    });
  };
}

export const resolveCam = (cam) => (cam.eye ? cam : {...cam, az: cam.az * D2R, el: cam.el * D2R});
const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export const fadeAt = (t) => Math.min(0.94, Math.max(0, (t - 82.4) / 0.9) * 0.94);
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createStage({canvas, dayUrl: DAY_4K});
    setPositions(st);
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true});
    ui.setTour(WALK_LEN, ZONE_AT);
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
        const cam = resolveCam(camAt(t, disp.orbit, x));
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 1.4), focus: focus || pf, focusK: fk}, view), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 0.8, vt0 + 1.4, t) * (view === 'plan' ? easedDisplay('section', t, 1.4) : 1);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, fade: fadeAt(t), caption: captionAt(t)});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, EDGES, PERIOD, BUILD_EVENTS, ALT, RE};
