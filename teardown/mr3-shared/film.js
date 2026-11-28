// Freedom 7 (Mercury-Redstone 3), the film. Three sequences on one clock (T, seconds from lift-off), a pure function of t:
//  1. PHÓNG: LC-5 on a clear May morning; the stack cut open part by part (the escape tower, Shepard on his couch in the
//     capsule, the retropack on the beryllium heat sink, the instrument compartment, the tanks, the A-7 with its graphite
//     vanes), drawn apart; then ignition and lift-off.
//  2. BAY LÊN: the climb out over the Atlantic, max q, cutoff at T+142 with the escape motor throwing the tower off, the
//     capsule let go at T+152, the turnaround, Shepard flying it by hand, the top at 187.5 km.
//  3. TRỞ VỀ: three retros 5 s apart, the pack let go, the steep fall to 11 g, the drogue at 21,000 ft, the canister
//     pulling the main at 10,000 ft, the landing bag, the splash 487 km out.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {stateAt} from './flight.js';
import {MR} from '../../scripts/crafts/mercury-redstone.mjs';
import {CAP_CG, CAP_Y} from './rocket.js';
import {createMr3Stage, PIVOT} from './stage.js';
import {NOZ} from './site.js';

export const SCRIPT = [
  {t: 0, seq: 'fire', view: 'hero'},
  {t: 0.4, display: 'labels'},
  {t: 1.6, display: 'section'},
  {t: 2.0, part: 'tower'},
  {t: 4.6, part: 'capsule'},
  {t: 7.6, part: 'retro'},
  {t: 10.0, part: 'inst'},
  {t: 12.4, part: 'tank'},
  {t: 14.8, part: 'eng'},
  {t: 17.2, part: 'eng'},
  {t: 17.2, display: 'section'},
  {t: 17.4, view: 'explode'},
  {t: 17.6, display: 'exploded'},
  {t: 20.2, display: 'exploded'},
  {t: 20.8, view: 'ignite'},
  {t: 23.0, view: 'tailfire'},
  {t: 25.6, view: 'lift'},
  {t: 28.0, view: 'climb'},
  {t: 30.4, seq: 'arc', view: 'ascent'},
  {t: 33.4, view: 'shake'},
  {t: 36.0, view: 'tower'},
  {t: 39.2, view: 'sep'},
  {t: 41.6, view: 'turn'},
  {t: 44.8, view: 'apogee'},
  {t: 47.4, seq: 'home', view: 'retro'},
  {t: 51.6, view: 'pack'},
  {t: 53.6, view: 'entry'},
  {t: 56.6, view: 'drogue'},
  {t: 59.2, view: 'main'},
  {t: 61.6, view: 'splash'},
];
export const DURATION = 67.5;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Freedom 7', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
const KF_FIRE = [[0, -22], [20.8, -18], [21.6, -4], [23.0, -2.2], [25.6, 0.4], [28.0, 5], [30.4, 16]];
const KF_ARC = [[0, 16], [3.0, 66], [5.6, 84], [6.6, 138], [7.2, 141.7], [9.2, 143.2], [9.4, 151.3], [11.0, 153.8], [11.4, 157], [14.4, 172], [14.6, 292], [17.0, 312]];
const KF_HOME = [[0, 312], [1.0, 315], [4.2, 336], [4.4, 372], [6.2, 381], [6.4, 478], [9.2, 512], [9.4, 574], [11.8, 590], [12.0, 612], [14.4, 638], [14.6, 908], [16.4, 925], [20.1, 941]];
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
/** on the capsule's CG, then `up` metres straight up (world) */
const atCap = (f, up, o) => {
  const v = along(f, CAP_CG, o);
  v.ty += up;
  return v;
};
export const VIEW_FN = {
  hero: (u, f) => along(f, 13, {az: 26 + 1.2 * u, el: 5, d: 62}),
  wide: (u, f) => along(f, 10, {az: 38 + 1.0 * u, el: 10, d: 130}),
  tail: (u, f) => along(f, 1.0, {az: 34 + 2 * u, el: -6, d: 14}),
  chase: (u, f) => along(f, 14, {az: -42 + 1.5 * u, el: 6, d: 70}),
  // the parts (section is on: the cut faces +z, the cameras stay on that side)
  tower: (u, f) => along(f, MR.sc + 4.3, {az: 18 + 2 * u, el: 6, d: 16}),
  capsule: (u, f) => along(f, MR.sc + 1.25, {az: 6 + 2 * u, el: 8, d: 6.2}),
  retro: (u, f) => along(f, MR.sc + 0.35, {az: 20 + 2 * u, el: -6, d: 5.4}),
  inst: (u, f) => along(f, 15.8, {az: 14 + 2 * u, el: 6, d: 9.5}),
  tank: (u, f) => along(f, 9.0, {az: 16 + 2 * u, el: 5, d: 25}),
  eng: (u, f) => along(f, 1.3, {az: 26 + 2 * u, el: -2, d: 8.5}),
  pad: (u, f) => along(f, 8, {az: 40 + 2 * u, el: 14, d: 70}),
  explode: (u, f) => along(f, 14, {az: 30 + 2 * u, el: 7, d: 78}),
  // the start and the climb
  ignite: (u, f) => fromGround(f, 62 + 2 * u, 3, 96, 10),
  tailfire: (u, f) => along(f, 0.8, {az: 28 + 2 * u, el: -10, d: 13}),
  lift: (u, f) => fromGround(f, 36, 1.8, 54, 12),
  climb: (u, f) => fromGround(f, 110, 2.5, 170, 12),
  ascent: (u, f) => along(f, 13, {az: -48 + 1.5 * u, el: 4, d: 58}),
  shake: (u, f) => along(f, CAP_Y, {az: 30 + 2 * u, el: 6, d: 15}),
  sep: (u, f) => along(f, MR.sc + 0.2, {az: -30 + 3 * u, el: 8, d: 15 + 2 * u}),
  turn: (u, f) => atCap(f, 0, {az: 40 + 3 * u, el: 10, d: 9}),
  apogee: (u, f) => atCap(f, 0, {az: -20 + 3 * u, el: 12, d: 10.5}),
  // the way back (the camera stays with the capsule)
  pack: (u, f) => atCap(f, -0.4, {az: 30 + 3 * u, el: 10, d: 12}),
  entry: (u, f) => atCap(f, 0, {az: 15 + 2 * u, el: 6, d: 16}),
  drogue: (u, f) => atCap(f, 5, {az: -25 + 2 * u, el: 4, d: 34}),
  main: (u, f) => atCap(f, 13, {az: 30 + 2 * u, el: 3, d: 88}),
  splash: (u, f) => {
    // the canopy in frame until the touchdown (~1.9 s in), then down to the water and the foam
    const k = ss(1.7, 3.4, u);
    return atCap(f, 13 - 11 * k, {az: -15 + 2 * u, el: 3 + 9 * k, d: 88 - 50 * k});
  },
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
const CUT_INTO = new Set(['ignite', 'tailfire', 'lift', 'climb', 'ascent', 'shake', 'tower', 'sep', 'turn', 'apogee', 'retro', 'pack', 'entry', 'drogue', 'main', 'splash']);
// the views that share a name with a part are the part views while a part is focused; in the flight they are scene views
const SCENE_TOWER = 'tower';
export const camAt = (t, f, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const fn = (n, f2, u) => (n === SCENE_TOWER && f2.t > 100 ? VIEW_FN.towerFly : n === 'retro' && f2.t > 200 ? VIEW_FN.retroBurn : VIEW_FN[n])(u, f2);
  const cur = fn(name, f, t - VIEWS[i][0]);
  let o = cur;
  if (i > 0 && !CUT_INTO.has(name)) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.4, t);
    if (k < 1) o = camBlend(fn(VIEWS[i - 1][1], f, t - VIEWS[i - 1][0]), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
// the in-flight variants of the two names a part view also uses
VIEW_FN.towerFly = (u, f) => along(f, MR.sc + 3.2, {az: 24 + 3 * u, el: 6, d: 24});
VIEW_FN.retroBurn = (u, f) => atCap(f, 0, {az: 70 + 3 * u, el: 6, d: 9});
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels: by focus, or by the view when nothing is isolated
const LBL = [
  {a: 'towerMotor', part: 'tower', name: 'ĐỘNG CƠ THOÁT HIỂM', sub: '52.000 LBF · 3 MIỆNG PHUN XIÊN', views: ['towerFly']},
  {a: 'tower', part: 'tower', name: 'GIÀN THÁP 3 CHÂN', sub: 'CAO 5,17 M'},
  {a: 'spike', part: 'tower', name: 'MŨI NHỌN KHÍ ĐỘNG', sub: 'ĐỈNH CAO 25,3 M'},
  {a: 'astronaut', part: 'capsule', name: 'ALAN SHEPARD', sub: 'BỘ ÁO NAVY MARK IV'},
  {a: 'couch', part: 'capsule', name: 'GHẾ ĐÚC THEO NGƯỜI', sub: 'LƯNG QUAY VỀ TẤM CHẮN NHIỆT'},
  {a: 'panel', part: 'capsule', name: 'BẢNG ĐIỀU KHIỂN', sub: 'MÀN KÍNH TIỀM VỌNG Ở GIỮA'},
  {a: 'window', part: 'capsule', name: 'Ô CỬA TRÒN', sub: 'FREEDOM 7 CHỈ CÓ 2 Ô'},
  {a: 'chutes', part: 'capsule', name: 'DÙ CHÍNH + DÙ DỰ PHÒNG', sub: 'MỖI CHIẾC 19,2 M'},
  {a: 'canister', part: 'capsule', name: 'NẮP ĂNG-TEN', sub: 'BẬT RA, KÉO DÙ CHÍNH'},
  {a: 'retro', part: 'retro', name: '3 TÊN LỬA HÃM', sub: '1.000 LBF × 10 S MỖI QUẢ', views: ['retroBurn']},
  {a: 'shield', part: 'retro', name: 'TẤM BERYLLIUM HÚT NHIỆT', sub: 'FREEDOM 7 KHÔNG DÙNG LỚP CHÁY MÒN', views: ['entry']},
  {a: 'inst', part: 'inst', name: 'DẪN ĐƯỜNG + TỰ PHÁT HIỆN SỰ CỐ', sub: 'KHOANG KÍN, LÀM MÁT TRƯỚC'},
  {a: 'adapter', part: 'inst', name: 'BỘ NỐI + KẸP MARMAN', sub: '340 LB CHÌ LÀM VẬT DẰN', views: ['sep']},
  {a: 'alc', part: 'tank', name: 'CỒN ETYLIC 75 %', sub: 'BÌNH TRÊN'},
  {a: 'lox', part: 'tank', name: 'OXY LỎNG', sub: 'BÌNH DƯỚI · −183 °C'},
  {a: 'eng', part: 'eng', name: 'ĐỘNG CƠ A-7', sub: '347 KN · CỒN + OXY LỎNG', views: ['tailfire']},
  {a: 'tpump', part: 'eng', name: 'TUA-BIN BƠM', sub: 'HƠI NƯỚC TỪ H₂O₂'},
  {a: 'h2o2', part: 'eng', name: 'BÌNH H₂O₂', sub: 'THÊM 1 BÌNH ĐỂ ĐỐT LÂU HƠN'},
  {a: 'vane', part: 'eng', name: 'CÁNH LÁI GRAPHIT', sub: 'CẮM VÀO LUỒNG LỬA', views: ['tailfire']},
  {a: 'rudder', part: 'eng', name: 'BÁNH LÁI GIÓ', sub: 'Ở ĐẦU CÁNH ĐUÔI'},
  {a: 'pedestal', part: 'pad', name: 'GIÁ PHÓNG + TẤM HẮT LỬA', sub: 'BỆ SỐ 5', views: ['ignite']},
  {a: 'cherry', part: 'pad', name: 'XE “CHERRY PICKER”', sub: 'CẨU CỨU HỘ QUA CỬA TÀU', views: ['ignite']},
  {a: 'gantry', part: 'pad', name: 'THÁP DỊCH VỤ', sub: 'ĐÃ LÙI RA TRÊN RAY'},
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
  const flying = x.sepT > 12;
  return {
    flight: x,
    clock: d.T,
    section: flying ? 0 : d.section,
    explode: x.t > 1 ? 0 : d.explode,
    focus: d.focus,
    focusK: d.focusK,
    shadowExt: ['capsule', 'retro', 'tower', 'eng', 'tail', 'tailfire', 'turn', 'apogee', 'retroBurn', 'pack', 'sep'].includes(view) ? 7 : x.h < 500 ? 34 : 20,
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
/** the scene-view name for labels (tower / retro mean different shots in flight) */
const viewName = (v, f) => (v === 'tower' && f.t > 100 ? 'towerFly' : v === 'retro' && f.t > 200 ? 'retroBurn' : v);

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createMr3Stage({canvas});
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
        const [vt0, view0] = viewAt(t);
        const view = viewName(view0, x);
        st.frame(rocketState(x, {T: t, section: easedDisplay('section', t, 0.9), explode: easedDisplay('exploded', t, 0.9), focus: focus || pf, focusK: fk}, focus || view), {...cam, az: cam.az * D2R, el: cam.el * D2R});
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.0, vt0 + 1.6, t) * (CUT_INTO.has(view0) ? 1 - ss(vt0 + 3.0, vt0 + 3.4, t) : 1);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
