// James Webb, the film. A pure function of t:
//  1. Webb at L2, deployed: the 6.5 m gold mirror over the five-layer sunshield.
//  2. The unfolding, day by day from launch (25 Dec 2021): the array, the HGA, the pallets, the tower, the flap, the
//     two mid-booms, the five layers tensioned, the secondary's tripod, the two mirror wings (8 Jan 2022); the Earth
//     shrinking behind (JPL Horizons distances); 24 Jan, L2.
//  3. The sunshield: the Sun always below; layer by layer from ≈85 °C to ≈-233 °C (the middle three MODEL).
//  4. The alignment: 18 segments, 18 star images; stacked; phased into one star with six spikes (tilts exaggerated).
//  5. The parts, in the studio: the primary, the secondary, the instruments, the sunshield, the bus, the array and HGA.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {alignAt, deployAt, DEPLOY_END, EV, geoAt, shieldAt} from './mission.js';
import {createStage} from './stage.js';
import DAY_4K from '../soyuz37-shared/earth-day-4k.js';

export const SCRIPT = [
  {t: 0, seq: 'deploy', view: 'l2Hero'},
  {t: 0.4, display: 'labels'},
  {t: 3.6, view: 'stowFront'},
  {t: 9.4, view: 'deployWide'},
  {t: 17.2, view: 'deployMirror'},
  {t: 22.0, view: 'deployL2'},
  {t: 24.5, seq: 'shield', view: 'shieldBelow'},
  {t: 24.5, display: 'heat'},
  {t: 29.6, view: 'shieldEdge'},
  {t: 36.5, seq: 'align', view: 'alignFront'},
  {t: 36.5, display: 'heat'},
  {t: 50.0, view: 'hero'},
  {t: 52.0, part: 'pm'},
  {t: 55.0, part: 'sm'},
  {t: 58.0, part: 'isim'},
  {t: 61.0, part: 'shield'},
  {t: 64.0, part: 'bus'},
  {t: 67.0, part: 'array'},
  {t: 70.0, part: 'array'},
];
export const DURATION = 73;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'JWST', subtitle: ''}, director: {enabled: false}, watermark: ''};
export const CAPTIONS = [
  [0.6, 3.3, 'Kính James Webb: gương vàng 6,5 m trên tấm chắn nắng rộng cỡ sân quần vợt.'],
  [3.9, 8.6, '25/12/2021: cả kính gấp gọn trong chóp mũi tên lửa rộng 5 m. Nửa giờ sau, nó mở pin mặt trời.'],
  [9.0, 12.1, 'Trên đường bay, hai bệ hạ xuống, tháp dựng lên đẩy kính ra xa thân tàu nóng.'],
  [12.5, 16.9, 'Hai cần duỗi ra kéo 5 lớp màng, rồi từng lớp được căng phẳng bằng hơn 90 sợi cáp.'],
  [17.4, 21.6, 'Giá ba chân mở gương phụ, hai cánh gương lần lượt mở ra. Ngày 8/1/2022: Webb mở xong.'],
  [22.1, 24.4, '24/1/2022: Webb vào quỹ đạo quanh điểm L2, cách Trái Đất 1,5 triệu km.'],
  [25.0, 29.3, 'Mặt Trời luôn ở phía dưới. Lớp 1 hứng nắng và nóng khoảng 85 °C.'],
  [29.9, 35.9, 'Mỗi lớp hắt phần lớn nhiệt ra hai bên qua khe. Tới lớp 5 chỉ còn khoảng −233 °C.'],
  [37.0, 41.4, 'Ánh sao đầu tiên: 18 mảnh gương cho 18 ảnh rời rạc của cùng một ngôi sao.'],
  [41.9, 45.9, 'Bảy động cơ sau mỗi mảnh xoay và đẩy từng chút, chồng 18 ảnh lên một chỗ.'],
  [46.4, 49.7, 'Khi pha khớp, 18 mảnh làm việc như một gương: một điểm sáng với sáu tia.'],
  [70.2, 72.7, 'Lớp vàng trên gương chỉ dày 100 nanomet: cả gương dùng khoảng 49 g vàng.'],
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
// each sequence's clock against seconds into it (deploy: days since launch; shield: the layer step; align: the stage)
const KF = {
  deploy: [
    [0, 14.6], [3.59, 14.62],
    [3.6, 0.012], [4.4, EV.array.a], [5.6, EV.array.b],
    [6.3, EV.hga.a], [7.0, EV.hga.b],
    [7.6, EV.palletF.a], [8.4, EV.palletF.b], [8.6, EV.palletA.a], [9.3, EV.palletA.b],
    [9.8, EV.dta.a], [10.7, EV.dta.b],
    [11.1, EV.flap.a], [11.5, EV.flap.b], [11.7, EV.cover.a], [12.0, EV.cover.b],
    [12.4, EV.boomS.a], [13.4, EV.boomS.b], [13.7, EV.boomP.a], [14.7, EV.boomP.b],
    [15.0, EV.t1.a], [15.9, EV.t3.b], [16.2, EV.t4.a], [16.9, EV.t5.b],
    [17.4, EV.smss.a], [18.5, EV.smss.b],
    [18.9, EV.wingS.a], [19.8, EV.wingS.b], [20.2, EV.wingP.a], [21.2, EV.wingP.b],
    [22.0, 14.6], [23.6, EV.mcc2.a], [24.5, DEPLOY_END],
  ],
  shield: [[0, 0], [1.4, 0.3], [3.0, 1.0], [5.1, 1.6], [6.1, 2.4], [7.1, 3.4], [8.1, 4.4], [9.1, 5.2], [10.4, 5.7], [12.0, 6.0]],
  align: [[0, 0], [2.4, 0.2], [5.4, 1.3], [8.2, 2.4], [11.0, 3.6], [13.5, 4.6]],
};
export const SEQ = Object.fromEntries(Object.entries(KF).map(([k, K]) => [k, {dur: K[K.length - 1][0], m: piece(K)}]));
export const tauOf = (k, c) => {
  // the first time the clock reaches c (the deploy clock is not monotonic: it opens on the deployed craft)
  const K = KF[k];
  for (let i = 0; i + 1 < K.length; i++) {
    const [a0, c0] = K[i];
    const [a1, c1] = K[i + 1];
    if (k === 'deploy' && a0 < 3.6) continue;
    if ((c - c0) * (c - c1) <= 0 && c1 !== c0) return a0 + ((c - c0) / (c1 - c0)) * (a1 - a0);
  }
  return c <= K[0][1] ? 0 : SEQ[k].dur;
};
export const seqAt = (t) => {
  const e = SCRIPT.filter((x) => x.seq && x.t <= t).pop();
  return {seq: e.seq, tau: Math.min(SEQ[e.seq].dur, t - e.t)};
};
export const missionAt = (seq, c) => (seq === 'deploy' ? deployAt(c) : seq === 'shield' ? shieldAt(c) : alignAt(c));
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

// ------------------------------------------------------------ the Sun and the Earth
// the Sun below the sunshield, a little aft (MODEL attitude). The Earth from Webb, day by day [D from JPL Horizons]: its
// angle from the Sun (180 - the Sun-Earth-Webb angle: 93 deg just after launch, ~24 deg from day 2), its face (the
// point under Webb, the subsolar point) - so it shows half lit at first, then a thin crescent on its night side
export const SUN = new V3(0.18, -0.95, -0.25).normalize();
const SWING = new V3().crossVectors(SUN, new V3(1, 0, 0)).normalize();
const unitLL = (lat, lon) => new V3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R));
const frame3 = (a, b) => {
  const e1 = a.clone().normalize();
  const e2 = b.clone().addScaledVector(e1, -b.dot(e1)).normalize();
  const e3 = new V3().crossVectors(e1, e2);
  return new THREE.Matrix3().set(e1.x, e2.x, e3.x, e1.y, e2.y, e3.y, e1.z, e2.z, e3.z);
};
export function earthAt(day) {
  const e = geoAt(day);
  const dir = SUN.clone().applyAxisAngle(SWING, -(180 - e.th) * D2R);
  // world: the Sun seen from the Earth (= SUN) and the direction Earth -> Webb (-dir); body: the subsolar point, the point under Webb
  const Wm = frame3(SUN, dir.clone().negate());
  const Bm = frame3(unitLL(e.slat, e.slon), unitLL(e.lat, e.lon));
  return {dir, w2b: Bm.multiply(Wm.transpose())};
}

// ------------------------------------------------------------ views (world metres; az from +z toward +x, degrees)
export const SPACE_VIEWS = new Set(['l2Hero', 'stowFront', 'deployWide', 'deployMirror', 'deployL2', 'shieldBelow', 'shieldEdge', 'alignFront']);
export const VIEW_FN = {
  l2Hero: (u) => ({tx: 0, ty: 1.6, tz: 0.6, az: 36 + 1.2 * u, el: 16, d: 40 - 0.5 * u, sx: 0, sy: -14, fov: 34}),
  stowFront: (u) => ({tx: 0, ty: 3.2, tz: 0.8, az: 30 + 1.6 * u, el: 12, d: 27, sx: 0, sy: -14, fov: 34}),
  deployWide: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 48 + 1.8 * u, el: 26, d: 44, sx: 0, sy: -14, fov: 34}),
  deployMirror: (u) => ({tx: 0, ty: 3.9, tz: 3.0, az: 22 + 1.4 * u, el: 9, d: 22, sx: 0, sy: -14, fov: 34}),
  deployL2: (u) => ({tx: 0, ty: 1.4, tz: 0, az: 66 + 1.6 * u, el: 15, d: 46 + 1.5 * u, sx: 0, sy: -14, fov: 34}),
  shieldBelow: (u) => ({tx: 0, ty: -1.0, tz: -0.5, az: 38 + 1.6 * u, el: -26, d: 33, sx: 0, sy: -14, fov: 34}),
  shieldEdge: (u) => ({tx: 6.4, ty: -0.45, tz: 0.2, az: 76 + 1.2 * u, el: 5, d: 10.5 - 0.1 * u, sx: 0, sy: -12, fov: 34}),
  alignFront: (u) => ({tx: 0, ty: 3.9, tz: 3.4, az: 14 + 0.7 * u, el: 7, d: 21 - 0.15 * u, sx: 0, sy: -12, fov: 34}),
  // studio
  hero: (u) => ({tx: 0, ty: 1.4, tz: 0.4, az: 38 + 1.6 * u, el: 18, d: 40, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 1.0, tz: 0, az: 135 + 1.6 * u, el: 28, d: 46, sx: 0, sy: -24}),
  front: (u) => ({tx: 0, ty: 3.0, tz: 2.0, az: 12 + 1.6 * u, el: 10, d: 30, sx: 0, sy: -24}),
  below: (u) => ({tx: 0, ty: -0.6, tz: 0, az: 30 + 1.6 * u, el: -24, d: 34, sx: 0, sy: -24}),
  pm: (u) => ({tx: 0, ty: 4.2, tz: 1.6, az: 18 + 1.4 * u, el: 7, d: 16, sx: 0, sy: -24}),
  sm: (u) => ({tx: 0, ty: 4.4, tz: 4.6, az: 62 + 1.4 * u, el: 14, d: 17, sx: 0, sy: -24}),
  isim: (u) => ({tx: 0, ty: 3.0, tz: 0.4, az: 150 + 1.6 * u, el: 14, d: 18, sx: 0, sy: -24}),
  shield: (u) => ({tx: 0, ty: -0.6, tz: 0, az: 64 + 1.6 * u, el: 30, d: 36, sx: 0, sy: -24}),
  bus: (u) => ({tx: 0, ty: -1.1, tz: 0, az: 40 + 1.6 * u, el: -14, d: 14, sx: 0, sy: -24}),
  array: (u) => ({tx: 0, ty: -1.7, tz: -3.4, az: 118 + 1.6 * u, el: -18, d: 15, sx: 0, sy: -24}),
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
// cuts, not moves: into the folded craft (a new day), and into the studio
const CUT_INTO = new Set(['stowFront']);
export const camAt = (t, orbit = 0, m = null) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0], m);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const same = prev && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]) && !CUT_INTO.has(name);
  if (same) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.8, t);
    if (k < 1) o = camBlend(VIEW_FN[prev](t - VIEWS[i - 1][0], m), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'pm', part: 'pm', name: 'GƯƠNG CHÍNH 6,5 M', sub: '18 MẢNH BERYLLIUM MẠ VÀNG', views: ['l2Hero', 'deployMirror', 'alignFront']},
  {a: 'sm', part: 'sm', name: 'GƯƠNG PHỤ 0,74 M', sub: 'TRÊN GIÁ BA CHÂN', views: ['l2Hero', 'deployMirror', 'alignFront']},
  {a: 'shield', part: 'shield', name: 'TẤM CHẮN NẮNG 5 LỚP', sub: '21,2 × 14,2 M · KAPTON PHỦ NHÔM', views: ['l2Hero', 'deployWide']},
  {a: 'isim', part: 'isim', name: 'THIẾT BỊ KHOA HỌC', sub: 'NIRCAM · NIRSPEC · MIRI · FGS/NIRISS', views: ['l2Hero']},
  {a: 'array', part: 'array', name: 'PIN MẶT TRỜI', sub: 'MỞ KHOẢNG 30 PHÚT SAU KHI PHÓNG', views: ['stowFront', 'shieldBelow']},
  {a: 'palletF', part: 'shield', name: 'BỆ TRƯỚC (GẬP)', sub: 'ÔM 5 LỚP MÀNG KHI PHÓNG', views: ['stowFront']},
  {a: 'boom', part: 'shield', name: 'CẦN GIỮA', sub: 'DUỖI RA, KÉO MÀNG SANG HAI BÊN', views: ['deployWide']},
  {a: 'flap', part: 'shield', name: 'CÁNH CÂN BẰNG', sub: 'BÙ ÁP SUẤT ÁNH SÁNG MẶT TRỜI', views: ['deployWide']},
  {a: 'wingP', part: 'pm', name: 'CÁNH GƯƠNG', sub: '3 MẢNH · GẬP RA SAU KHI PHÓNG', views: ['deployMirror']},
  {a: 'hga', part: 'array', name: 'ĂNG-TEN HGA', sub: 'GỬI DỮ LIỆU VỀ TRÁI ĐẤT', views: ['shieldBelow']},
  {a: 'bus', part: 'bus', name: 'THÂN TÀU', sub: 'PHÍA NÓNG, DƯỚI TẤM CHẮN', views: ['shieldBelow']},
  {p: [7.06, -0.98, 0], name: 'LỚP 1 · ≈85 °C', sub: 'HƯỚNG NẮNG · PHỦ SILIC PHA TẠP', views: ['shieldEdge']},
  {p: [7.06, 0.02, 0], name: 'LỚP 5 · ≈−233 °C', sub: 'PHÍA KÍNH', views: ['shieldEdge']},
  {a: 'aos', part: 'pm', name: 'KHỐI QUANG HỌC SAU', sub: 'GƯƠNG THỨ BA, GƯƠNG LÁI TIA', views: ['alignFront']},
  {a: 'wingS', part: 'pm', name: 'CÁNH GƯƠNG THỨ HAI', sub: 'KHÓA NGÀY 8/1/2022'},
  {a: 'nircam', part: 'isim', name: 'NIRCAM', sub: 'CAMERA · CŨNG DÙNG ĐỂ CĂN GƯƠNG'},
  {a: 'dta', part: 'isim', name: 'THÁP NÂNG', sub: 'ĐẨY KÍNH CÁCH THÂN TÀU NÓNG'},
  {a: 'palletA', part: 'shield', name: 'BỆ SAU', sub: 'HẠ XUỐNG NGÀY 28/12/2021'},
  {a: 'boomB', part: 'shield', name: 'CẦN GIỮA THỨ HAI', sub: 'DÀI RA ≈5,5 M (MÔ HÌNH)'},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)))
      .map((l) => {
        if (l.p) {
          wp.set(...l.p);
        } else {
          const a = st.craft.anchors[l.a];
          if (!a) return {l, at: null};
          a.getWorldPosition(wp);
        }
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter((x) => x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 150 && x.at[1] < 700);
    const Lc = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const Rc = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 200;
      for (const c of col) {
        y = Math.max(y, Math.min(650, c.at[1] - 12));
        out.push({name: c.l.name, sub: c.l.sub, at: c.at, label: [x, y], w, o});
        y += 38;
      }
    };
    stack(Lc, 336, 250);
    stack(Rc, 1040, 250);
    return out;
  };
}

/** geometry for a frame: the Sun, the Earth's direction, distance and orientation */
export function missionGeom(seq, x, view, since = 0) {
  const day = seq === 'deploy' ? x.day : DEPLOY_END;
  const km = seq === 'deploy' ? x.km : 1.5e6;
  const e = earthAt(day);
  return {x, sun: SUN, earthDir: e.dir, earthM: km * 1000, worldToBody: e.w2b, night: false, since};
}

// ------------------------------------------------------------ the craft's state
const FULL = deployAt(40).state;
/** g: geometry; d: display {T, heat, light, focus, focusK}; view; since */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {focus: space ? null : d.focus, focusK: d.focusK, spaceK: space ? 1 : 0, geom: g, deploy: FULL, heat: 0, tiltK: 0, rays: {on: 0}, fillK: 1.6, bloomK: 0.2, envK: 2.0};
  if (space) {
    if (seq === 'deploy') st.deploy = x.state;
    else if (seq === 'shield') {
      const h = d.heat ?? 1;
      st.heat = [0, 1, 2, 3, 4].map((i) => h * smoother((x.s - 1 - i) / 0.6 + 1));
      st.bloomK = 0.3;
    } else if (seq === 'align') {
      st.tiltK = x.tiltK;
      st.rays = {on: 1, tiltK: x.tiltK, grow: Math.min(3, since * 1.3)};
      st.bloomK = 0.35;
    }
  } else {
    const f = d.focus;
    const k = d.focusK;
    const dep = {...FULL};
    if (f === 'pm') st.rays = {on: smoother((since - 0.9) / 0.5) * k, tiltK: 0, grow: Math.max(0, since - 0.9) * 1.6};
    if (f === 'sm') dep.smss = 1 - smoother((since - 0.5) / 0.9) * k + smoother((since - 1.7) / 0.9) * k;
    if (f === 'shield') st.heat = smoother((since - 0.6) / 0.8) * k;
    if (f === 'array') {
      const a = 1 - smoother((since - 0.5) / 0.9) * k + smoother((since - 1.7) / 0.9) * k;
      dep.array = a;
      dep.hga = a;
    }
    st.deploy = dep;
  }
  if (d.light) st.rays = {on: d.light, tiltK: st.tiltK, grow: 3};
  if (d.heat && seq !== 'shield') st.heat = d.heat;
  st.shadowExt = 13;
  return st;
}

export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  return (s) => {
    const seq = s.seq;
    const space = SPACE_VIEWS.has(s.view);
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
      dark: space,
      caption: s.caption,
      psf: seq === 'align' && space ? s.mission : null,
      note: !space ? '' : seq === 'shield' ? 'MÀU NHIỆT LÀ HÌNH MINH HỌA · KHOẢNG CÁCH GIỮA CÁC LỚP: MÔ HÌNH' : seq === 'align' ? 'ĐỘ LỆCH CÁC MẢNH VÀ TIA SÁNG: VẼ PHÓNG ĐẠI' : 'PHÍA LẠNH THỰC TẾ GẦN NHƯ TỐI ĐEN · ĐƯỢC CHIẾU SÁNG ĐỂ DỄ NHÌN',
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
        const seqSince = t - SCRIPT.filter((e) => e.seq && e.t <= t).pop().t;
        st.frame(craftState(seq, g, {T: t, heat: easedDisplay('heat', t, 0.8), light: easedDisplay('light', t, 0.6), focus: focus || pf, focusK: fk}, view, seq === 'align' ? seqSince : t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, caption: captionAt(t)});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
