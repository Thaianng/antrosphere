// Hubble, the film. A pure function of t:
//  1. 30 Nov 2026: Hubble over the Pacific at 470 km (TLE), the polished aft shroud and its gold antenna.
//  2. The light: the near half cut away; a wavefront down to the 2.4 m primary, up to the 0.3 m secondary, back through
//     the hole to the f/24 focus - 21.5 m in ~72 ns.
//  3. The flaw: 1990, the edge ~2 µm too flat, the edge rays miss the focus (drawn exaggerated); Dec 1993, COSTAR and
//     WFPC2 cancel it.
//  4. The eyelid (simulated): a slew at the minute hand's pace brings the Sun inside 35 deg; the door shuts in < 60 s.
//  5. The parts, in the studio: the mirrors, the instruments, the equipment bays, the arrays, the antennas, the door.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {flawAt, FLAW, LIGHT, lightAt, orbitAt, PASS, rayPath, SLEW, sunAt} from './mission.js';
import {bodyAt, createStage} from './stage.js';
import DAY_4K from '../soyuz37-shared/earth-day-4k.js';

export const SCRIPT = [
  {t: 0, seq: 'orbit', view: 'orbitWide'},
  {t: 0.4, display: 'labels'},
  {t: 4.6, view: 'orbitAft'},
  {t: 9.0, seq: 'light', view: 'lightSide'},
  {t: 9.0, display: 'section'},
  {t: 15.0, view: 'lightFocus'},
  {t: 20.5, seq: 'flaw', view: 'flawWide'},
  {t: 29.5, seq: 'sun', view: 'sunBehind'},
  {t: 29.5, display: 'section'},
  {t: 34.2, view: 'sunDoor'},
  {t: 40.0, view: 'hero'},
  {t: 42.0, part: 'ota'},
  {t: 45.0, part: 'si'},
  {t: 48.0, part: 'eq'},
  {t: 51.0, part: 'wings'},
  {t: 54.0, part: 'hga'},
  {t: 57.0, part: 'door'},
  {t: 60.4, part: 'door'},
];
export const DURATION = 65;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Hubble', subtitle: ''}, director: {enabled: false}, watermark: ''};
export const CAPTIONS = [
  [0.6, 4.3, 'Kính Hubble bay quanh Trái Đất ở độ cao khoảng 470 km, mỗi vòng mất 94 phút.'],
  [4.9, 8.6, 'Phóng năm 1990, dài 13,2 m, nặng khoảng 12 tấn: cỡ một chiếc xe buýt.'],
  [9.5, 14.4, 'Ánh sáng đi xuống gương chính 2,4 m, hắt lên gương phụ, rồi quay ngược qua lỗ giữa gương chính.'],
  [15.3, 20.1, 'Tiêu cự 57,6 m gấp gọn trong ống 6,4 m. Ánh sáng đi hết đường ấy trong khoảng 72 phần tỉ giây.'],
  [20.9, 24.9, 'Năm 1990: mép gương bị mài phẳng quá khoảng 2 micromet, chưa bằng 1/50 sợi tóc. Mọi ảnh đầu tiên đều nhòe.'],
  [25.4, 29.2, 'Tháng 12/1993, phi hành gia lắp COSTAR và camera WFPC2 để bù đúng lỗi ấy. Hubble nhìn rõ.'],
  [29.9, 34.0, 'Hubble xoay bằng bánh đà, không tốn nhiên liệu, chậm như kim phút: 90° mất khoảng 15 phút.'],
  [34.6, 39.6, 'Nếu Mặt Trời lọt vào trong 35° quanh hướng nhìn, cửa tự đóng như mí mắt, kín trong chưa đầy 60 giây.'],
  [61.0, 64.6, 'Cuối 2026, Hubble còn ở khoảng 470 km và đang tụt dần. NASA dự báo nó rơi vào khí quyển khoảng 2033–2034.'],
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
// each sequence's clock against seconds into it (orbit: s; light: ns; flaw: year; sun: s of the slew)
const KF = {
  orbit: [[0, 0], [9, 240]],
  light: [[0, -3], [1.2, 0], [5.0, LIGHT.t1], [7.2, LIGHT.t2], [9.6, LIGHT.t3], [11.5, 80]],
  flaw: [[0, FLAW.launch], [1.4, FLAW.first], [4.6, 1993.5], [5.6, FLAW.sm1 + 0.03], [9, FLAW.end]],
  sun: [[0, 0], [2.0, 230], [4.6, SLEW.t35 - 25], [8.4, SLEW.tShut + 12], [10.5, SLEW.dur]],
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
export const missionAt = (seq, c) => (seq === 'orbit' ? orbitAt(c) : seq === 'light' ? lightAt(c) : seq === 'flaw' ? flawAt(c) : sunAt(c));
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

// ------------------------------------------------------------ the Sun and the attitude
// world: the telescope's middle at the origin, +x = the line of sight at rest, +y up (away from the Earth)
const SUN_ORBIT = new V3(-0.35, 0.62, 0.7).normalize(); // MODEL: lights the camera side
// the slew: the Sun level with the telescope, 20 deg left of +x; the line of sight turns away from it by ang
const SUN_BETA = 20;
const SUN_SLEW = new V3(Math.cos(SUN_BETA * D2R), 0.08, -Math.sin(SUN_BETA * D2R)).normalize();
/** the line of sight at an angle ang (deg) from the slew Sun, turned in the horizontal plane */
export const axisAt = (ang) => {
  const a = (SUN_BETA + ang) * D2R;
  return new V3(Math.cos(a), 0, -Math.sin(a)).normalize();
};
const azOf = (v) => Math.atan2(v.x, v.z) / D2R;

// ------------------------------------------------------------ views (world metres; az from +z toward +x, degrees)
// anchors along the tube (world x = builder y - 3.6): focus -5.1, instruments -5.35, primary -3.6, bays -2.15, the door 6.6
export const SPACE_VIEWS = new Set(['orbitWide', 'orbitAft', 'lightSide', 'lightFocus', 'flawWide', 'sunBehind', 'sunDoor']);
export const VIEW_FN = {
  orbitWide: (u) => ({tx: 0, ty: 0.4, tz: 0, az: 32 + 1.4 * u, el: 18, d: 35 - 0.4 * u, sx: 0, sy: -14, fov: 34}),
  orbitAft: (u) => ({tx: -5.4, ty: 0, tz: 0, az: -58 + 2.2 * u, el: 12, d: 13.5 - 0.2 * u, sx: 0, sy: -14, fov: 34}),
  lightSide: (u) => ({tx: 0.4, ty: 0, tz: 0, az: 4 + 0.6 * u, el: 5, d: 27 - 0.3 * u, sx: 0, sy: -12, fov: 32}),
  lightFocus: (u) => ({tx: -3.4, ty: 0, tz: 0, az: 8 + 0.5 * u, el: 4, d: 12.5 - 0.2 * u, sx: 0, sy: -12, fov: 32}),
  flawWide: (u) => ({tx: 2.2, ty: 0, tz: 0, az: 2 + 0.4 * u, el: 4, d: 24 - 0.2 * u, sx: 0, sy: -12, fov: 32}),
  // behind the aft end, looking along the line of sight with the Sun ahead and to the left
  sunBehind: (u, m) => {
    const ax = axisAt(m?.ang ?? SLEW.from);
    return {tx: ax.x * 9, ty: 0.6, tz: ax.z * 9, az: azOf(ax.clone().negate()) - 24, el: 9, d: 30, sx: 0, sy: -12, fov: 36};
  },
  // the aperture end from the side: the eyelid
  sunDoor: (u, m) => {
    const ax = axisAt(m?.ang ?? SLEW.from);
    return {tx: ax.x * 5.4, ty: 0.3, tz: ax.z * 5.4, az: azOf(ax) - 38 - 0.8 * u, el: 20, d: 17, sx: 0, sy: -12, fov: 34};
  },
  // studio
  hero: (u) => ({tx: 0, ty: 0, tz: 0, az: 36 + 1.6 * u, el: 14, d: 36, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 0, tz: 0, az: 130 + 1.6 * u, el: 22, d: 42, sx: 0, sy: -24}),
  front: (u) => ({tx: 2, ty: 0, tz: 0, az: 72 + 1.6 * u, el: 18, d: 30, sx: 0, sy: -24}),
  aft: (u) => ({tx: -2, ty: 0, tz: 0, az: -112 + 1.6 * u, el: 12, d: 28, sx: 0, sy: -24}),
  ota: (u) => ({tx: -1.0, ty: 0, tz: 0, az: 10 + 1.2 * u, el: 8, d: 20, sx: 0, sy: -24}),
  si: (u) => ({tx: -5.0, ty: 0, tz: 0, az: 20 + 1.6 * u, el: 12, d: 10.5, sx: 0, sy: -24}),
  eq: (u) => ({tx: -2.2, ty: 0, tz: 0, az: 22 + 1.6 * u, el: 16, d: 11.5, sx: 0, sy: -24}),
  wings: (u) => ({tx: -0.8, ty: 0, tz: 0, az: 48 + 1.6 * u, el: 24, d: 30, sx: 0, sy: -24}),
  hga: (u) => ({tx: -1.1, ty: 0, tz: 1.5, az: 62 + 1.6 * u, el: 22, d: 20, sx: 0, sy: -24}),
  door: (u) => ({tx: 6.2, ty: 0.3, tz: 0.4, az: 70 + 1.6 * u, el: 20, d: 12.5, sx: 0, sy: -24}),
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
const NO_MOVE = new Set([]);
export const camAt = (t, orbit = 0, m = null) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0], m);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const same = prev && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]) && !NO_MOVE.has(name) && !NO_MOVE.has(prev);
  // the light and flaw shots share one set-up: they blend across the sequence change
  const chain = prev && prev === 'lightFocus' && name === 'flawWide';
  if (same || chain) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[prev](t - VIEWS[i - 1][0], m), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'door', part: 'door', name: 'CỬA KHẨU ĐỘ', sub: 'MỞ TỐI ĐA 105°', views: ['orbitWide', 'sunDoor']},
  {a: 'wing', part: 'wings', name: 'CÁNH PIN SA3', sub: '7,1 × 2,6 M · LẮP NĂM 2002', views: ['orbitWide']},
  {a: 'hga', part: 'hga', name: 'ĂNG-TEN HGA', sub: 'GỬI DỮ LIỆU QUA VỆ TINH TDRS', views: ['orbitWide']},
  {a: 'aft', name: 'VỎ SAU · NHÔM ĐÁNH BÓNG', sub: 'CHỨA CÁC THIẾT BỊ KHOA HỌC', views: ['orbitWide']},
  {a: 'lgaAft', part: 'hga', name: 'ĂNG-TEN LGA MẠ VÀNG', sub: 'NHẬN MỌI LỆNH ĐIỀU KHIỂN', views: ['orbitAft']},
  {a: 'scm', name: 'VÒNG BẮT GIỮ (2009)', sub: 'ĐỂ TÀU SAU NÀY BẮT LẤY KÍNH', views: ['orbitAft']},
  {a: 'wfc3rad', part: 'si', name: 'TẢN NHIỆT WFC3', sub: 'TỎA NHIỆT CỦA CAMERA RA KHÔNG GIAN', views: ['orbitAft']},
  {a: 'primary', part: 'ota', name: 'GƯƠNG CHÍNH 2,4 M', sub: 'THỦY TINH ULE · PHỦ NHÔM + MgF₂', views: ['lightSide']},
  {a: 'secondary', part: 'ota', name: 'GƯƠNG PHỤ 0,3 M', sub: 'CÁCH GƯƠNG CHÍNH ≈4,9 M (MÔ HÌNH)', views: ['lightSide']},
  {a: 'focus', part: 'si', name: 'TIÊU ĐIỂM f/24', sub: 'SAU GƯƠNG CHÍNH 1,5 M (MÔ HÌNH)', views: ['lightFocus', 'lightSide']},
  {a: 'wfc3', part: 'si', name: 'WFC3', sub: 'CAMERA CHÍNH TỪ 2009', views: ['lightFocus']},
  {a: 'acs', part: 'si', name: 'ACS', sub: 'CAMERA KHẢO SÁT (2002)'},
  {a: 'cos', part: 'si', name: 'COS', sub: 'MÁY QUANG PHỔ TỬ NGOẠI (2009)'},
  {a: 'stis', part: 'si', name: 'STIS', sub: 'MÁY QUANG PHỔ (1997)'},
  {a: 'fgs1', part: 'si', name: 'FGS', sub: '3 CẢM BIẾN DẪN ĐƯỜNG'},
  {a: 'rwa6', part: 'eq', name: 'BÁNH ĐÀ 45 KG', sub: '4 CHIẾC · KHOANG 6 VÀ 9'},
  {a: 'batt2', part: 'eq', name: 'PIN NiH₂', sub: '6 BÌNH · THAY NĂM 2009'},
  {a: 'eq', part: 'eq', name: 'CỬA KHOANG', sub: 'CHĂN BẠC · TẤM NOBL'},
  {a: 'hgaB', part: 'hga', name: 'CHẢO HGA THỨ HAI', sub: 'TRÊN CẦN DÀI ≈4 M (MÔ HÌNH)'},
  {a: 'lgaFwd', part: 'hga', name: 'LGA PHÍA TRƯỚC', sub: 'NÓN MẠ VÀNG'},
  {a: 'wingB', part: 'wings', name: 'CÁNH THỨ HAI', sub: 'QUAY QUANH CẦN ĐỂ ĐÓN NẮNG'},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)))
      .map((l) => {
        const a = st.craft.anchors[l.a];
        if (!a) return {l, at: null};
        a.getWorldPosition(wp);
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter((x) => x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 150 && x.at[1] < 700);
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

// ------------------------------------------------------------ the Earth below and the Sun
const gc = (lat, lon, h, km) => {
  const d = km / 6371;
  const a = lat * D2R;
  const b = lon * D2R;
  const hh = h * D2R;
  const la = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(hh));
  const lo = b + Math.atan2(Math.sin(hh) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(la));
  return [la / D2R, lo / D2R];
};
/** geometry for a frame: the Sun and the Earth's orientation under the telescope */
export function missionGeom(seq, x, view, since = 0) {
  const km = seq === 'orbit' ? x.km : seq === 'light' ? 1900 : seq === 'flaw' ? 2100 : 2500 + 7.1 * (x.s ?? 0) * 0.02;
  const [lat, lon] = gc(PASS.lat, PASS.lon, PASS.head, km);
  return {x, sun: seq === 'sun' ? SUN_SLEW : SUN_ORBIT, worldToBody: bodyAt(lat, lon, PASS.head), night: false, since};
}

// ------------------------------------------------------------ the craft's state
const C_NS = 0.299792458;
const TOP = 0.6; // the rays start 0.6 m above the aperture plane
/** g: geometry; d: display {T, section, light, focus, focusK}; view; since */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, spaceK: space ? 1 : 0, geom: g, door: 90, wings: 18, hga: 1, rays: {on: 0}, axis: null, fillK: 0.3};
  if (space) {
    // the polished aft shroud throws the Sun back: keep the glint, not a white-out
    st.bloomK = 0.12;
    if (seq === 'light') {
      st.rays = {on: 1, metres: Math.max(0, x.ns) * C_NS + TOP, flawK: 0, edgeK: 0};
      st.inLight = d.section;
      st.envK = 0.8;
      st.bloomK = 0.12 + 0.33 * d.section;
    } else if (seq === 'flaw') {
      st.rays = {on: 1, metres: 99, flawK: x.flawK, edgeK: 1};
      st.inLight = d.section;
      st.bloomK = 0.5;
    } else if (seq === 'sun') {
      st.axis = axisAt(x.ang);
      st.door = x.door;
      st.wings = 18;
      st.bloomK = 0.45;
    }
  } else {
    const f = d.focus;
    const k = d.focusK;
    if (f === 'ota' || f === 'si' || f === 'eq') st.section = Math.max(st.section ?? 0, smoother((since - 0.2) / 0.8) * k);
    if (f === 'ota') st.rays = {on: smoother((since - 0.9) / 0.5) * k, metres: Math.max(0, since - 0.9) * 14, flawK: 0, edgeK: 0};
    if (d.light) st.rays = {on: d.light, metres: 99, flawK: 0, edgeK: 0};
    if (f === 'si' || f === 'eq' || f === 'ota') st.inLight = st.section;
    if (f === 'wings') st.wings = 18 + 72 * smoother((since - 0.5) / 1.6) * k;
    if (f === 'hga') st.hga = 1 - smoother((since - 0.5) / 0.9) * k + smoother((since - 1.7) / 0.9) * k;
    if (f === 'door') st.door = 90 - 90 * smoother((since - 0.5) / 1.0) * k + 90 * smoother((since - 2.0) / 1.0) * k;
  }
  st.shadowExt = 10;
  return st;
}

export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  return (s) => {
    const seq = s.seq;
    ui.update({
      mission: s.mission,
      seq,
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
      psf: seq === 'flaw' && SPACE_VIEWS.has(s.view) ? s.mission.flawK : null,
      rayPath: rayPath(0.9, 0, 10.2 + 0.0),
      note: !SPACE_VIEWS.has(s.view) ? '' : seq === 'light' ? 'CẮT LỚP · TIA SÁNG LÀ HÌNH MINH HỌA' : seq === 'flaw' ? 'TIA ĐỎ: ÁNH SÁNG TỪ MÉP GƯƠNG · ĐỘ LỆCH VẼ PHÓNG ĐẠI' : seq === 'sun' ? 'MÔ PHỎNG · BÌNH THƯỜNG HUBBLE KHÔNG XOAY VỀ PHÍA MẶT TRỜI' : '',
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
        const since = t - vt0;
        const g = missionGeom(seq, x, view, since);
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cam = resolveCam(camAt(t, disp.orbit, x));
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 0.9), light: easedDisplay('light', t, 0.6), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, caption: captionAt(t)});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
