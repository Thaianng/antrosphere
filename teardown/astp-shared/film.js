// Apollo-Soyuz, the film. A pure function of t:
//  1. 17 July 1975: Apollo (with the Docking Module) closes on Soyuz 19 over the Atlantic; contact and capture at
//     16:09:09 UTC, the attenuators, the 35 s retraction, the 8 hooks.
//  2. The airlock: the CM's 5 psi of pure oxygen, the Soyuz's 10 psi of air, the DM between them raised with nitrogen;
//     hatch 3 opens at 19:17:26 over Metz - the handshake.
//  3. 19 July: Apollo backs away along the sunline at ≈1 m/s; at 220 m its service module covers twice the Sun's disc
//     for the Soyuz's camera (the artificial eclipse); half an hour later the Soyuz, active this time, docks again.
//  4. The parts, in the studio: the CM, the SM, the DM, the APAS-75 pair, the Soyuz, the arrays.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {APAS_STROKE, DOCK, dockAt, ECL, eclipseAt, subsolar, transferAt} from './mission.js';
import {bodyAt, createStage} from './stage.js';
import DAY_4K from '../soyuz37-shared/earth-day-4k.js';

export const SCRIPT = [
  {t: 0, seq: 'dock', view: 'dockWide'},
  {t: 0.4, display: 'labels'},
  {t: 5.4, view: 'dockClose'},
  {t: 17.0, seq: 'transfer', view: 'transferCut'},
  {t: 17.0, display: 'section'},
  {t: 30.6, display: 'section'},
  {t: 30.6, seq: 'eclipse', view: 'eclipseSide'},
  {t: 36.8, view: 'window'},
  {t: 42.6, view: 'redock'},
  {t: 47.6, view: 'hero'},
  {t: 49.6, part: 'cm'},
  {t: 52.6, part: 'sm'},
  {t: 55.6, part: 'dm'},
  {t: 58.6, part: 'apas'},
  {t: 61.6, part: 'soyuz'},
  {t: 64.6, part: 'arrays'},
  {t: 67.6, part: 'arrays'},
];
export const DURATION = 71;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'ASTP', subtitle: ''}, director: {enabled: false}, watermark: ''};
export const CAPTIONS = [
  [0.6, 5.0, '17/7/1975: tàu Apollo của Mỹ tiến lại gần Soyuz-19 của Liên Xô, ở độ cao 223 km.'],
  [5.8, 10.2, '16:09:09 UTC, trên Đại Tây Dương: hai cơ cấu APAS chạm nhau ở 0,25 m/s, ba chốt bắt giữ khóa ngay.'],
  [10.7, 16.6, 'Vòng dẫn hướng rút vào trong 35 giây, kéo hai tàu sát lại; rồi 8 móc khóa đóng trong 8 giây.'],
  [17.5, 23.6, 'Apollo thở oxy nguyên chất ở 5 psi, Soyuz đã hạ xuống 10 psi. Mô-đun ghép nối là buồng chuyển áp ở giữa.'],
  [24.1, 30.2, '19:17 UTC, trên thành phố Metz (Pháp): cửa mở, Stafford và Leonov bắt tay.'],
  [31.0, 36.2, '19/7: Apollo lùi ra dọc đường nắng, động cơ hướng về Mặt Trời.'],
  [37.2, 42.3, 'Cách 220 m, khoang dịch vụ che gấp đôi đĩa Mặt Trời cho máy ảnh trên Soyuz: một lần nhật thực nhân tạo.'],
  [43.0, 47.2, 'Nửa giờ sau, Soyuz chủ động ghép lại lần hai, rồi hai tàu chia tay hẳn.'],
  [68.0, 70.7, 'Hai đối thủ của cuộc đua vào vũ trụ ghép nối cùng nhau 46 giờ 47 phút.'],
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
// each sequence's clock against seconds into it (dock: seconds from contact; transfer: the step; eclipse: seconds from
// the first undocking, jumping to the second docking)
const KF = {
  dock: [[0, -90], [5.4, -12], [7.4, 0], [9.6, 6], [10.6, DOCK.retract0 - 2], [14.0, DOCK.retract1], [15.4, DOCK.hooks1 + 2], [17.0, DOCK.hooks1 + 20]],
  transfer: [[0, 0], [1.6, 0.6], [3.4, 1.9], [5.6, 2.9], [8.0, 3.9], [10.0, 4.8], [12.0, 5.6], [13.6, 6.0]],
  eclipse: [[0, -12], [1.2, 0], [4.0, 60], [6.2, 120], [11.8, ECL.end], [12.0, ECL.end + 4], [12.01, ECL.dock2 - 30], [14.8, ECL.dock2 + 2], [16.8, ECL.dock2 + 44]],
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
export const missionAt = (seq, c) => (seq === 'dock' ? dockAt(c) : seq === 'transfer' ? transferAt(c) : eclipseAt(c));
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

// ------------------------------------------------------------ positions along the stack (page x, metres)
// the Soyuz-DM interface at x = 0 when docked; the Soyuz spans -7.18..0.3; the DM 0..≈3.15, the CSM's docking ring at
// x ≈ 2.85, its heat shield ≈ 6.1, the SPS bell's exit ≈ 13.0 (plus the range)
const DMIF = 2.848;
const CMX = (y, r = 0) => r + DMIF + 3.23 - y;
const rangeOf = (m) => m?.range ?? 0;

// ------------------------------------------------------------ views (page metres)
export const SPACE_VIEWS = new Set(['dockWide', 'dockClose', 'transferCut', 'eclipseSide', 'window', 'redock']);
export const VIEW_FN = {
  dockWide: (u, m) => {
    const r = rangeOf(m);
    return {tx: (-3.6 + CMX(-1, r)) / 2, ty: 0.2, tz: 0, az: 12 + 0.6 * u, el: 12, d: 26 + 1.25 * r, sx: 0, sy: -14};
  },
  dockClose: (u, m) => ({tx: 0.2 + 0.5 * rangeOf(m), ty: 0.1, tz: 0, az: 24 + 1.0 * u, el: 14, d: 10.5 + 0.25 * u, sx: 0, sy: -14}),
  transferCut: (u) => ({tx: 1.2, ty: 0.0, tz: 0, az: 8 + 0.8 * u, el: 9, d: 10.5, sx: 0, sy: -14}),
  eclipseSide: (u, m) => {
    const r = rangeOf(m);
    return {tx: Math.min(60, r * 0.5) + 2.5, ty: 0.3, tz: 0, az: 10 - 0.4 * u, el: 9, d: 30 + Math.min(150, r * 1.15), sx: 0, sy: -14};
  },
  // the Soyuz's 70 mm camera at the docking-hatch window, looking along +x at Apollo and the Sun behind it; a long lens
  // (the real camera saw 30 deg: MINH HỌA zoom so the 1 deg silhouette fills the frame)
  window: (u, m) => {
    const r = Math.max(30, rangeOf(m));
    return {tx: CMX(-1.5, r), ty: 0.0, tz: 0.0, az: -90, el: 0.0001, d: CMX(-1.5, r) - 0.6, sx: 0, sy: 0, fov: 2.6};
  },
  redock: (u, m) => ({tx: 0.6 + 0.5 * Math.min(6, rangeOf(m)), ty: 0.1, tz: 0, az: -22 + 1.0 * u, el: 12, d: 11 + 0.3 * Math.min(6, rangeOf(m)), sx: 0, sy: -14}),
  // studio
  hero: (u) => ({tx: 2.9, ty: 0.4, tz: 0, az: 30 + 1.6 * u, el: 16, d: 40, sx: 0, sy: -24}),
  wide: (u) => ({tx: 2.9, ty: 0.4, tz: 0, az: 150 + 1.6 * u, el: 22, d: 46, sx: 0, sy: -24}),
  top: (u) => ({tx: 2.9, ty: 0, tz: 0, az: 10 + 2 * u, el: 58, d: 40, sx: 0, sy: -24}),
  under: (u) => ({tx: 2.9, ty: 0, tz: 0, az: 200 + 2 * u, el: -26, d: 38, sx: 0, sy: -24}),
  cm: (u) => ({tx: CMX(1.6), ty: 0.2, tz: 0, az: 18 + 1.6 * u, el: 14, d: 13, sx: 0, sy: -24}),
  sm: (u) => ({tx: CMX(-2.6), ty: 0, tz: 0, az: 128 + 1.8 * u, el: 12, d: 17, sx: 0, sy: -24}),
  dm: (u) => ({tx: 1.5, ty: 0.1, tz: 0, az: 10 + 1.4 * u, el: 12, d: 9.5, sx: 0, sy: -24}),
  apas: (u) => ({tx: 0.6, ty: 0.1, tz: 0, az: 24 + 1.6 * u, el: 16, d: 9.5, sx: 0, sy: -24}),
  soyuz: (u) => ({tx: -3.6, ty: 0.2, tz: 0, az: 34 + 1.6 * u, el: 14, d: 15, sx: 0, sy: -24}),
  arrays: (u) => ({tx: -6.4, ty: 0, tz: 0, az: -24 + 2 * u, el: 34, d: 17, sx: 0, sy: -24}),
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
const NO_MOVE = new Set(['window', 'redock']);
export const camAt = (t, orbit = 0, m = null) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0], m);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const same = prev && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]) && !NO_MOVE.has(name) && !NO_MOVE.has(prev);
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
  {a: 'csm.cm', part: 'cm', name: 'APOLLO: KHOANG CHỈ HUY', sub: 'STAFFORD · BRAND · SLAYTON', views: ['dockWide']},
  {a: 'sz.sa', part: 'soyuz', name: 'SOYUZ-19', sub: 'LEONOV · KUBASOV', views: ['dockWide']},
  {a: 'dm.mid', part: 'dm', name: 'MÔ-ĐUN GHÉP NỐI (DM)', sub: 'MỸ CHẾ TẠO · 3,15 M · BUỒNG CHUYỂN ÁP', views: ['dockWide', 'eclipseSide']},
  {a: 'dm.apasSide', part: 'apas', name: 'APAS-75 CỦA DM · CHỦ ĐỘNG', sub: 'VÒNG DẪN HƯỚNG ĐẨY RA, 3 CÁNH HƯỚNG RA NGOÀI', views: ['dockClose']},
  {a: 'sz.apasSide', part: 'apas', name: 'APAS-75 CỦA SOYUZ · BỊ ĐỘNG', sub: 'GIỐNG HỆT, CHỈ KHÁC GIẢM CHẤN', views: ['dockClose', 'redock']},
  {a: 'dm.hatch2', part: 'dm', name: 'CỬA 2', sub: 'PHÍA APOLLO · ĐÓNG SAU LƯNG', views: ['transferCut']},
  {a: 'dm.hatch3', part: 'dm', name: 'CỬA 3', sub: 'PHÍA SOYUZ · MỞ LÚC 19:17:26', views: ['transferCut']},
  {a: 'dm.tanks', part: 'dm', name: 'BÌNH NITƠ VÀ OXY', sub: '4 BÌNH CẦU · 900 PSI', views: ['transferCut']},
  {a: 'csm.sps', part: 'sm', name: 'ĐỘNG CƠ SPS', sub: 'QUAY VỀ PHÍA MẶT TRỜI', views: ['eclipseSide']},
  {a: 'sz.bo', part: 'soyuz', name: 'KHOANG Ở · MÁY ẢNH 70 MM', sub: 'Ở CỬA SỔ CỬA GHÉP NỐI', views: ['eclipseSide']},
  {a: 'csm.hatch', part: 'cm', name: 'CỬA BÊN', sub: 'MỞ RA NGOÀI · LỐI VÀO TRÊN BỆ PHÓNG'},
  {a: 'csm.tunnel', part: 'cm', name: 'CỬA 1 · ĐƯỜNG HẦM', sub: 'NỐI KHOANG CHỈ HUY VỚI DM'},
  {a: 'csm.cm', part: 'cm', name: 'KHOANG CHỈ HUY (CM)', sub: 'OXY NGUYÊN CHẤT 5 PSI'},
  {a: 'csm.sm', part: 'sm', name: 'KHOANG DỊCH VỤ (SM)', sub: 'NHIÊN LIỆU, PIN NHIÊN LIỆU, OXY'},
  {a: 'csm.quad', part: 'sm', name: 'CỤM ĐỘNG CƠ RCS', sub: '4 CỤM × 4 ĐỘNG CƠ NHỎ'},
  {a: 'csm.hga', part: 'sm', name: 'ĂNG-TEN S-BAND', sub: '4 ĐĨA 0,79 M'},
  {a: 'csm.sps', part: 'sm', name: 'ĐỘNG CƠ SPS', sub: 'AJ10-137 · ĐẨY ≈91 KN'},
  {a: 'dm.drogue', part: 'dm', name: 'PHỄU GHÉP NỐI', sub: 'ĐẦU DÒ APOLLO CẮM VÀO ĐÂY'},
  {a: 'dm.tanks', part: 'dm', name: 'BÌNH KHÍ', sub: '18,9 KG NITƠ + 21,7 KG OXY'},
  {a: 'dm.mid', part: 'dm', name: 'BUỒNG CHUYỂN ÁP', sub: 'NHÔM DÀY 1,6 CM, BỌC CÁCH NHIỆT'},
  {a: 'dm.apasSide', part: 'apas', name: 'BỘ CỦA MỸ', sub: 'GIẢM CHẤN THỦY LỰC'},
  {a: 'sz.apasSide', part: 'apas', name: 'BỘ CỦA LIÊN XÔ', sub: 'GIẢM CHẤN VÍT ME BI'},
  {a: 'sz.bo', part: 'soyuz', name: 'KHOANG Ở (BO)', sub: 'NƠI HAI ĐOÀN GẶP NHAU'},
  {a: 'sz.sa', part: 'soyuz', name: 'KHOANG HẠ CÁNH (SA)', sub: 'LEONOV · KUBASOV'},
  {a: 'sz.pao', part: 'soyuz', name: 'KHOANG MÁY (PAO)', sub: 'ĐỘNG CƠ, ẮC QUY, TẢN NHIỆT'},
  {a: 'sz.arrayL', part: 'arrays', name: 'CÁNH PIN TRÁI', sub: '3 TẤM · ĂNG-TEN Ở ĐẦU'},
  {a: 'sz.arrayR', part: 'arrays', name: 'CÁNH PIN PHẢI', sub: 'SẢI 8,37 M'},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02 || view === 'window') return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus && !l.views : (l.views ?? []).includes(view)))
      .map((l) => {
        const a = st.craft.anchors[l.a];
        if (!a) return {l, at: null};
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

// ------------------------------------------------------------ the Earth and the Sun (real, from the time)
const unitLL = (lat, lon) => new V3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R));
const basis = (x, y) => {
  const z = new V3().crossVectors(x, y);
  return new THREE.Matrix3().set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z);
};
/**
 * geometry for a frame: page axes -> Earth body (worldToBody), the Sun and the local up in page axes. Dock, transfer and
 * the redock: the stack along the track, top to space (MODEL attitude). The eclipse: the stack's +x (Apollo's engine)
 * on the Sun [S press kit], its up the local vertical's part across the sunline.
 */
export function missionGeom(seq, x) {
  const g = x.gnd;
  const sb = subsolar(x.t);
  const S = unitLL(sb.lat, sb.lon);
  const Up = unitLL(g.lat, g.lon);
  let M;
  if (seq === 'eclipse' && !x.redock) {
    const ux = S.clone();
    const uy = Up.clone().addScaledVector(ux, -Up.dot(ux)).normalize();
    M = basis(ux, uy);
  } else M = bodyAt(g.lat, g.lon, g.h);
  const Mt = M.clone().transpose();
  const sun = S.clone().applyMatrix3(Mt).normalize();
  const up = Up.clone().applyMatrix3(Mt).normalize();
  return {x, sun, up, worldToBody: M, night: sun.dot(up) < -0.26, ground: g};
}

// ------------------------------------------------------------ the craft's state
const RED = new THREE.Color('#79b4ff');
const MIX = new THREE.Color('#8fe0b0');
/** g: geometry; d: display {T, section, focus, focusK}; view; since (seconds into the shot) */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, spaceK: space ? 1 : 0, geom: g, range: 0, guide: 0, guideS: 0, capture: 1, hooks: 1, hatch2: 0, hatch3: 0, probe: false, drogue: 1, arrays: 1, beacons: 0};
  if (space) {
    st.fillK = 0.45;
    st.bloomK = 0.18;
    if (seq === 'dock') {
      st.bloomK = 0.1;
      Object.assign(st, {range: x.range, guide: x.guide, capture: x.capture, hooks: x.hooks, probe: 0, drogue: 0});
    } else if (seq === 'transfer') {
      st.probe = x.probeOut > 0.5 ? false : 0;
      st.drogue = x.probeOut;
      st.hatch2 = x.hatch2;
      st.hatch3 = x.hatch3;
      st.gas = {k: 1, c: RED.clone().lerp(MIX, Math.min(1, (0.78 - x.o2) / (0.78 - 0.4)))};
      st.fillK = 0.7;
    } else {
      Object.assign(st, {range: x.range, guide: x.guide, guideS: x.guideS, hooks: x.hooks, capture: x.redock ? 1 : x.s < 0 ? 1 : 0});
      if (view === 'window') {
        st.corona = 0.9;
        st.bloomK = 0.55;
        st.fillK = 0.0;
        st.envMul = 0.12;
        st.earthMul = 0.25;
      }
    }
  } else {
    const f = d.focus;
    const k = d.focusK;
    if (f === 'apas') {
      const e = smoother((since - 0.4) / 1.2) * k;
      st.range = 1.4 * e;
      st.guide = e;
      st.guideS = 0;
      st.hooks = 1 - e;
    }
    if (f === 'cm' || f === 'dm') st.section = Math.max(st.section ?? 0, smoother((since - 0.3) / 0.9) * k);
    if (f === 'dm') {
      st.hatch2 = smoother((since - 0.9) / 0.8) * k;
      st.hatch3 = smoother((since - 1.3) / 0.8) * k;
    }
    if (f === 'arrays') st.arrays = 1 - 0.9 * smoother((since - 0.4) / 1.0) * k + 0.9 * smoother((since - 1.7) / 1.0) * k;
  }
  st.shadowExt = space && view !== 'dockClose' ? 18 : ['hero', 'wide', 'top', 'under'].includes(view) ? 16 : 9;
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
      window: s.view === 'window',
      ground: s.ground,
    });
  };
}

/** the camera for a frame: {az, el} in radians */
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createStage({canvas, dayUrl: DAY_4K});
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
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cam = resolveCam(camAt(t, disp.orbit, x));
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 0.9), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, caption: captionAt(t), ground: g.ground});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, APAS_STROKE};
