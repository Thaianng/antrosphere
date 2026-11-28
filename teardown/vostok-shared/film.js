// Vostok-K + Vostok 1, the film. Three sequences on one clock (T, seconds from lift-off), a pure function of t:
//  1. PHÓNG: on Site 1 on a clear April morning, frosted and venting; cut open part by part (Gagarin in the sphere on
//     his ejection seat, the instrument module with the TDU-1, Block E and the open truss, the core, RD-108, a strap-on),
//     the stack drawn apart; then the start, lift-off, the Tulpan supports falling back.
//  2. QUỸ ĐẠO: the climb, the Korolev cross, the fairing petals, the hot staging (Block E lit inside the truss, the core
//     falling away), Block E's long burn, the spacecraft let go at 181 km.
//  3. VỀ TRÁI ĐẤT: the retro-burn off Africa (40 s, 4 m/s short), the joined craft tumbling for ten minutes, the straps
//     letting go with the cable mast still holding, the plasma, the hatch and the seat at 7 km, the canopies.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {P, stateAt} from './flight.js';
import {soC} from '../../scripts/crafts/r7.mjs';
import {VKK} from '../../scripts/crafts/vostok-k.mjs';
import {VK} from '../../scripts/crafts/vostok.mjs';
import {CG_JOINED, homePose, SA_Y} from './rocket.js';
import {createVostokStage, PIVOT} from './stage.js';
import {NOZ} from '../r7-shared/site.js';

export const SCRIPT = [
  {t: 0, seq: 'fire', view: 'hero'},
  {t: 0.4, display: 'labels'},
  {t: 1.6, display: 'section'},
  {t: 2.0, part: 'sa'},
  {t: 4.8, part: 'pa'},
  {t: 7.4, part: 'blocke'},
  {t: 10.0, part: 'core'},
  {t: 12.4, part: 'eng'},
  {t: 14.6, part: 'side'},
  {t: 16.8, part: 'side'},
  {t: 16.8, display: 'section'},
  {t: 17.0, view: 'explode'},
  {t: 17.2, display: 'exploded'},
  {t: 19.8, display: 'exploded'},
  {t: 20.4, view: 'ignite'},
  {t: 23.0, view: 'tailfire'},
  {t: 26.8, view: 'lift'},
  {t: 29.2, view: 'climb'},
  {t: 31.6, seq: 'arc', view: 'ascent'},
  {t: 35.0, view: 'cross'},
  {t: 39.2, view: 'fairing'},
  {t: 42.6, view: 'hotstage'},
  {t: 47.2, view: 'stage3'},
  {t: 50.0, view: 'release'},
  {t: 53.0, seq: 'home', view: 'retro'},
  {t: 56.4, view: 'tumble'},
  {t: 59.6, view: 'split'},
  {t: 62.4, view: 'entry'},
  {t: 65.6, view: 'eject'},
  {t: 68.4, view: 'chutes'},
];
export const DURATION = 73.0;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Vostok-K + Vostok 1', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ the clock: tau (seconds into the sequence) -> T
const piece = (K) => (tau) => {
  const x = Math.min(K[K.length - 1][0], Math.max(0, tau));
  let i = 0;
  while (i < K.length - 2 && x > K[i + 1][0]) i++;
  const [a0, c0] = K[i];
  const [a1, c1] = K[i + 1];
  return c0 + ((c1 - c0) * (x - a0)) / (a1 - a0);
};
const KF_FIRE = [[0, -22], [20.4, -17], [21.4, -16], [23.0, -14.6], [25.4, -7], [27.2, -1.2], [28.4, 0.4], [30.4, 4], [31.6, 13]];
const KF_ARC = [[0, 13], [2.6, 70], [3.4, 113], [4.0, 117.5], [7.2, 124], [7.6, 152.5], [10.4, 160], [11.0, 297.6], [14.6, 302.4], [15.6, 330], [17.6, 672], [18.4, 683], [21.4, 692]];
const KF_HOME = [[0, P.tRetro - 3], [0.6, P.tRetro + 1.2], [3.0, P.tRetro + 37.5], [3.4, P.tRetro + 42.7], [3.5, P.tRetro + 60], [6.6, P.tRetro + 63.2], [6.7, P.tSplit - 1.5], [9.4, P.tSplit + 6], [9.5, P.tSplit + 270], [12.6, P.tSplit + 390], [12.7, P.tRetro + 1155.7], [15.4, P.tRetro + 1163], [15.5, P.tRetro + 1218], [20.0, P.tRetro + 1290]];
export const SEQ = {
  fire: {dur: KF_FIRE[KF_FIRE.length - 1][0], m: piece(KF_FIRE)},
  arc: {dur: KF_ARC[KF_ARC.length - 1][0], m: piece(KF_ARC)},
  home: {dur: KF_HOME[KF_HOME.length - 1][0], m: piece(KF_HOME)},
};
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

// ------------------------------------------------------------ views (world frame, the rocket's pivot at the origin)
const onAxis = (f, y, ox = 0) => {
  const phi = (90 - f.theta) * D2R;
  const yy = y - PIVOT;
  return [yy * Math.sin(phi) + ox * Math.cos(phi), yy * Math.cos(phi) - ox * Math.sin(phi), 0];
};
const fromGround = (f, gx, gy, gz, yTarget) => {
  const [tx, ty, tz] = onAxis(f, yTarget);
  const cx = gx - f.x;
  const cy = gy - PIVOT - NOZ - f.h;
  const dx = cx - tx;
  const dy = cy - ty;
  const dz = gz - tz;
  const d = Math.hypot(dx, dy, dz);
  return {tx, ty, tz, d, el: Math.asin(dy / d) / D2R, az: Math.atan2(dx, dz) / D2R, sx: 0, sy: 0};
};
const along = (f, y, o, ox = 0) => {
  const [tx, ty, tz] = onAxis(f, y, ox);
  return {tx, ty, tz, sx: 0, sy: 0, ...o};
};
/** the sphere's centre on the way home (the rocket frame is the world frame then, less PIVOT) */
export const saPos = (f) => {
  const hp = homePose(f);
  const p = new THREE.Vector3(0, VKK.sc + VK.C - CG_JOINED, 0).add(hp.sa).applyQuaternion(hp.q).add(new THREE.Vector3(0, CG_JOINED, 0));
  return [p.x, p.y - PIVOT, p.z];
};
const atSA = (f, o, k = 1) => {
  const [x, y, z] = saPos(f);
  // between the sphere and the craft's CG while they are joined (k < 1 leans toward the CG)
  return {tx: x * k, ty: (y - (CG_JOINED - PIVOT)) * k + (CG_JOINED - PIVOT), tz: z * k, sx: 0, sy: 0, ...o};
};
const atYG = (f, o) => {
  const u = (f.t - f.tMainYG) / Math.max(1, P.tLandYG - f.tMainYG);
  return {tx: -120 - 1300 * u, ty: SA_Y + (f.hYG - f.h) - PIVOT + 4, tz: 90 + 300 * u, sx: 0, sy: 0, ...o};
};
export const VIEW_FN = {
  hero: (u, f) => along(f, 19.5, {az: 26 + 1.2 * u, el: 5, d: 124}),
  wide: (u, f) => along(f, 12.0, {az: 38 + 1.0 * u, el: 10, d: 240}),
  tail: (u, f) => along(f, 1.2, {az: 34 + 2 * u, el: -6, d: 24}),
  chase: (u, f) => along(f, 19, {az: -42 + 1.5 * u, el: 6, d: 132}),
  // the parts (section is on: the cut faces +z, the cameras stay on that side)
  sa: (u, f) => along(f, VKK.sc + VK.C - 0.05, {az: 8 + 2 * u, el: 9, d: 7.4}),
  pa: (u, f) => along(f, VKK.sc + 0.9, {az: 16 + 2 * u, el: 7, d: 8.6}),
  blocke: (u, f) => along(f, 29.6, {az: 14 + 2 * u, el: 6, d: 11}),
  core: (u, f) => along(f, 18.0, {az: 16 + 2 * u, el: 5, d: 38}),
  eng: (u, f) => along(f, 1.8, {az: 26 + 2 * u, el: -4, d: 10}),
  side: (u, f) => along(f, 9.5, {az: 10 + 2 * u, el: 4, d: 30}, soC(9.5)),
  pad: (u, f) => along(f, 9.0, {az: 40 + 2 * u, el: 14, d: 92}),
  explode: (u, f) => along(f, 21.0, {az: 30 + 2 * u, el: 7, d: 142}),
  // the start and the climb
  ignite: (u, f) => fromGround(f, 105 + 2 * u, 9, 165, 15),
  tailfire: (u, f) => along(f, 0.6, {az: 28 + 2 * u, el: -12, d: 17}),
  lift: (u, f) => fromGround(f, 58, 2.2, 92, 17),
  climb: (u, f) => fromGround(f, 160, 3, 240, 16),
  ascent: (u, f) => along(f, 18, {az: -48 + 1.5 * u, el: 4, d: 102}),
  cross: (u, f) => along(f, 10, {az: -66 + 1.2 * u, el: -14, d: 128 + 10 * u}),
  fairing: (u, f) => along(f, 33.6, {az: -32 + 3 * u, el: 10, d: 27 + 1.5 * u}),
  hotstage: (u, f) => along(f, 28.4, {az: 32 + 2 * u, el: 4, d: 20 + 2.5 * u}),
  stage3: (u, f) => along(f, 31.5, {az: -40 + 2 * u, el: 8, d: 34}),
  release: (u, f) => along(f, 32.6, {az: 42 + 3 * u, el: 10, d: 20 + 2 * u}),
  // the way home (the camera follows the craft)
  retro: (u, f) => atSA(f, {az: 64 + 3 * u, el: 12, d: 17}, 0.4),
  tumble: (u, f) => atSA(f, {az: -24 + 2 * u, el: 16, d: 19}, 0),
  split: (u, f) => atSA(f, {az: 28 + 3 * u, el: 10, d: 15 + 1.2 * u}, 0.5),
  entry: (u, f) => atSA(f, {az: 18 + 2 * u, el: 7, d: 30}),
  eject: (u, f) => atSA(f, {az: 8 + 2 * u, el: 12, d: 21 + 1.5 * u}),
  chutes: (u, f) => atYG(f, {az: -32 + 2.5 * u, el: 8, d: 30}),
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
export const camBlend = (a, b, k) => {
  const o = {};
  for (const key in b) o[key] = key === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * k : a[key] + (b[key] - a[key]) * k;
  o.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * k);
  return o;
};
const CUT_INTO = new Set(['ignite', 'tailfire', 'lift', 'climb', 'ascent', 'cross', 'fairing', 'hotstage', 'stage3', 'release', 'retro', 'tumble', 'split', 'entry', 'eject', 'chutes']);
export const camAt = (t, f, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const cur = VIEW_FN[VIEWS[i][1]](t - VIEWS[i][0], f);
  let o = cur;
  if (i > 0 && !CUT_INTO.has(VIEWS[i][1])) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.4, t);
    if (k < 1) o = camBlend(VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0], f), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels: by focus, or by the view when nothing is isolated
const LBL = [
  {a: 'gagarin', part: 'sa', name: 'GAGARIN · BỘ ÁO SK-1', sub: 'MŨ TRẮNG, CHỮ СССР ĐỎ', views: ['eject']},
  {a: 'seat', part: 'sa', name: 'GHẾ PHÓNG TRÊN RAY', sub: 'KÈM TÚI CỨU SINH NAZ'},
  {a: 'shield', part: 'sa', name: 'KHOANG CẦU 2,3 M · 2,46 T', sub: 'LỚP CHỊU NHIỆT DÀY 3–18 CM', views: ['entry']},
  {a: 'vzor', part: 'sa', name: 'Ô NHÌN VZOR', sub: 'DƯỚI CHÂN · VÒNG GƯƠNG 8 Ô'},
  {a: 'hatch', part: 'sa', name: 'CỬA THOÁT 1 M', sub: 'BẬT RA Ở ĐỘ CAO 7 KM', views: ['eject']},
  {a: 'panel', part: 'sa', name: 'BẢNG ĐIỀU KHIỂN', sub: 'QUẢ CẦU GLOBUS CHỈ VỊ TRÍ'},
  {a: 'tdu', part: 'pa', name: 'ĐỘNG CƠ HÃM TDU-1', sub: '15,8 KN · 275 KG NHIÊN LIỆU', views: ['retro']},
  {a: 'tduTank', part: 'pa', name: 'BÌNH AXIT NITRIC + AMIN', sub: 'NHIÊN LIỆU TỰ BỐC CHÁY'},
  {a: 'louvre', part: 'pa', name: 'CỬA CHỚP TẢN NHIỆT', sub: 'MÔ-TƠ ĐIỆN ĐÓNG MỞ'},
  {a: 'bottles', part: 'pa', name: 'BÌNH KHÍ NÉN', sub: 'NITƠ CHO 16 VÒI XOAY TÀU'},
  {a: 'strap', part: 'pa', name: '4 ĐAI THÉP KHOÁ NỔ', sub: 'GIỮ KHOANG CẦU', views: ['tumble', 'split']},
  {a: 'mast', part: 'pa', name: 'CỘT CÁP', sub: 'KHÔNG TÁCH: VẪN NỐI HAI KHOANG', views: ['split']},
  {a: 'rd0109', part: 'blocke', name: 'RD-0109 · 54,5 KN', sub: 'NẰM TRONG LỖ BÌNH XUYẾN', views: ['hotstage', 'stage3']},
  {a: 'eLox', part: 'blocke', name: 'BÌNH XUYẾN OXY LỎNG', sub: 'Ở TRÊN'},
  {a: 'eKer', part: 'blocke', name: 'BÌNH XUYẾN DẦU HOẢ', sub: 'Ở DƯỚI, ĐỘNG CƠ Ở GIỮA'},
  {a: 'eInter', part: 'blocke', name: 'HỆ ĐIỀU KHIỂN TẦNG 3', sub: 'CON QUAY + ĐO XA'},
  {a: 'steer', part: 'blocke', name: '4 VÒI LÁI', sub: 'CHẠY BẰNG KHÍ THẢI TUA-BIN', views: ['stage3']},
  {a: 'truss', part: 'blocke', name: 'GIÀN ỐNG HỞ', sub: 'TẦNG 3 CHÂM LỬA NGAY TRONG GIÀN', views: ['hotstage']},
  {a: 'defl', part: 'blocke', name: 'TẤM CHẮN NHIỆT', sub: 'NẮP ĐỈNH KHỐI LÕI', views: ['hotstage']},
  {a: 'lox', part: 'core', name: 'BÌNH OXY LỎNG LÕI', sub: '−183 °C', views: ['hero']},
  {a: 'belt', part: 'core', name: 'VÀNH CHỊU LỰC · 4 HỐC CẦU', sub: 'MŨI KHỐI BÊN TÌ VÀO ĐÂY'},
  {a: 'ker', part: 'core', name: 'BÌNH DẦU HOẢ LÕI', sub: 'ỐNG OXY XUYÊN GIỮA', views: ['hero']},
  {a: 'bay', part: 'core', name: 'BỘ THU VÔ TUYẾN RUP', sub: 'HỎNG NGUỒN Ở GIÂY 156'},
  {a: 'eng', part: 'eng', name: 'RD-108: 4 BUỒNG CHÍNH', sub: 'MIỆNG LOA 0,72 M', views: ['tailfire']},
  {a: 'cvern', part: 'eng', name: '4 BUỒNG LÁI ±45°', sub: 'CHÁY THÊM VÀI GIÂY KHI TÁCH', views: ['tailfire']},
  {a: 'tna', part: 'eng', name: 'TUA-BIN BƠM', sub: 'HƠI H₂O₂'},
  {a: 'so_lox', part: 'side', name: 'BÌNH OXY HÌNH NÓN', sub: 'MỖI KHỐI 43,25 T'},
  {a: 'so_ker', part: 'side', name: 'BÌNH DẦU HOẢ', sub: ''},
  {a: 'so_ball', part: 'side', name: 'QUẢ CẦU TÌ', sub: 'ĐẨY VÀO VÀNH LÕI'},
  {a: 'so_eng', part: 'side', name: 'RD-107 · 8D74', sub: '4 BUỒNG CHÍNH + 2 BUỒNG LÁI', views: ['tailfire']},
  {a: 'so_rudder', part: 'side', name: 'BÁNH LÁI GIÓ', sub: 'TAM GIÁC · MÔ-TƠ ĐIỆN'},
  {a: 'fair', part: 'fair', name: 'CHỤP MŨI 2 CÁNH · 650 KG', sub: 'RƠI Ở GIÂY ~155', views: ['fairing', 'hero']},
  {a: 'cover', part: 'fair', name: 'NẮP Ô CHUI VÀO TÀU', sub: 'Ô GHẾ PHÓNG BẮN RA KHI CẤP CỨU', views: ['hero']},
  {a: 'tulpan', part: 'pad', name: 'GIÀN ĐỠ TULPAN', sub: 'ÔM MŨI KHỐI BÊN', views: []},
  {a: 'platform', part: 'pad', name: 'SÀN PHÓNG SỐ 1', sub: 'BỆ CỦA SPUTNIK, NAY CỦA GAGARIN', views: ['ignite']},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  const anchorOf = (k) => st.rocket.anchors[k] ?? st.site.anchors[k];
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)))
      .map((l) => {
        const a = anchorOf(l.a);
        if (!a) return null;
        let vis = true;
        a.traverseAncestors((p) => (vis = vis && p.visible));
        if (!vis) return null;
        a.getWorldPosition(wp);
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter((x) => x && x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 120 && x.at[1] < 740);
    const Lc = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const Rc = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 140;
      for (const c of col) {
        y = Math.max(y, Math.min(700, c.at[1] - 12));
        out.push({name: c.l.name, sub: c.l.sub, at: c.at, label: [x, y], w, o});
        y += 38;
      }
    };
    stack(Lc, 336, 230);
    stack(Rc, 1062, 230);
    return out;
  };
}

// ------------------------------------------------------------ the rocket's state from the clock and the display
export function rocketState(x, d, view) {
  return {
    flight: x,
    clock: d.T,
    section: x.home ? 0 : d.section,
    explode: x.home ? 0 : d.explode,
    focus: d.focus,
    focusK: d.focusK,
    shadowExt: ['sa', 'pa', 'eng', 'tail', 'tailfire', 'retro', 'tumble', 'split', 'eject', 'release', 'hotstage', 'blocke'].includes(view) ? 9 : x.h < 500 ? 46 : 26,
  };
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
    });
  };
}

export const missionAt = (seq, c) => stateAt(c);

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createVostokStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true});
    const frame = makeConsoleFrame(ui, st);
    window.CS = st;
    return {
      resize,
      render(t) {
        const {seq, tau} = seqAt(t);
        const x = missionAt(seq, SEQ[seq].m(tau));
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cam = camAt(t, x, disp.orbit);
        const [vt0, view] = viewAt(t);
        st.frame(rocketState(x, {T: t, section: easedDisplay('section', t, 0.9), explode: easedDisplay('exploded', t, 0.9), focus: focus || pf, focusK: fk}, focus || view), {...cam, az: cam.az * D2R, el: cam.el * D2R});
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.0, vt0 + 1.6, t) * (CUT_INTO.has(view) ? 1 - ss(vt0 + 3.0, vt0 + 3.4, t) : 1);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
