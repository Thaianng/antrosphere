// Friendship 7 (Mercury-Atlas 6), the film. Four sequences on one clock (T, seconds from lift-off), a pure function of t:
//  1. PHÓNG: LC-14 on a February morning, frost on the LOX tank; the stack cut open part by part (the escape tower, Glenn
//     on his couch, the retropack on the ablative shield, the balloon tank, the booster section, the sustainer and the
//     verniers), drawn apart; then five engines lit, the hold-down, lift-off.
//  2. BAY LÊN: the climb, BECO at T+129.6 with the booster section sliding off its tracks, the tower thrown off at T+153,
//     SECO at 161 km and 7,843 m/s, separation, the turnaround.
//  3. 3 VÒNG: the first orbit in daylight, the first sunset over the Indian Ocean, the first sunrise over the Pacific with
//     the "fireflies", the third orbit and the Segment 51 alarm.
//  4. TRỞ VỀ: three retros over California with the pack kept on, the pack burning off in the plasma, 7.7 g, the drogue,
//     the main, the splash.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {stateAt} from './flight.js';
import {AT} from '../../scripts/crafts/atlas-mercury.mjs';
import {CAP_CG, CAP_Y} from './rocket.js';
import {createMa6Stage, PIVOT} from './stage.js';
import {NOZ} from './site.js';

export const SCRIPT = [
  {t: 0, seq: 'fire', view: 'hero'},
  {t: 0.4, display: 'labels'},
  {t: 1.6, display: 'section'},
  {t: 2.0, part: 'tower'},
  {t: 4.6, part: 'capsule'},
  {t: 7.4, part: 'retro'},
  {t: 10.0, part: 'tank'},
  {t: 12.8, part: 'booster'},
  {t: 15.4, part: 'sustainer'},
  {t: 18.0, part: 'sustainer'},
  {t: 18.0, display: 'section'},
  {t: 18.2, view: 'explode'},
  {t: 18.4, display: 'exploded'},
  {t: 21.0, display: 'exploded'},
  {t: 21.6, view: 'ignite'},
  {t: 23.8, view: 'tailfire'},
  {t: 26.2, view: 'lift'},
  {t: 28.6, view: 'climb'},
  {t: 31.0, seq: 'arc', view: 'ascent'},
  {t: 34.0, view: 'stage'},
  {t: 38.0, view: 'towerFly'},
  {t: 41.0, view: 'seco'},
  {t: 43.4, view: 'sep'},
  {t: 45.8, view: 'turn'},
  {t: 48.2, seq: 'orbit', view: 'orbitDay'},
  {t: 51.4, view: 'sunset'},
  {t: 54.6, view: 'fireflies'},
  {t: 57.8, view: 'seg51'},
  {t: 60.4, seq: 'home', view: 'retroBurn'},
  {t: 64.0, view: 'entry'},
  {t: 67.4, view: 'plasma'},
  {t: 70.4, view: 'drogue'},
  {t: 73.0, view: 'main'},
  {t: 75.4, view: 'splash'},
];
export const DURATION = 81.0;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Friendship 7', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
const KF_FIRE = [[0, -30], [21.6, -26], [22.4, -4], [23.8, -2.2], [26.2, 0.4], [28.6, 5], [31.0, 16]];
const KF_ARC = [[0, 16], [3.0, 124], [6.4, 138], [7.0, 148], [9.6, 156], [10.0, 290], [12.4, 304], [14.8, 312], [17.2, 345]];
// the orbit: a day pass, the first sunset (T+35 min), the first sunrise with the fireflies (T+1:20), Segment 51 (4:22:45)
const KF_ORBIT = [[0, 900], [3.2, 990], [3.21, 2080], [6.4, 2170], [6.41, 4780], [9.6, 4900], [9.61, 16300], [12.2, 16384]];
const KF_HOME = [[0, 16384], [3.6, 16412], [3.61, 16990], [7.0, 17040], [7.01, 17150], [10.0, 17240], [10.01, 17352], [12.6, 17372], [12.61, 17428], [15.0, 17462], [15.01, 17712], [20.6, 17742]];
export const SEQ = {
  fire: {dur: KF_FIRE[KF_FIRE.length - 1][0], m: piece(KF_FIRE)},
  arc: {dur: KF_ARC[KF_ARC.length - 1][0], m: piece(KF_ARC)},
  orbit: {dur: KF_ORBIT[KF_ORBIT.length - 1][0], m: piece(KF_ORBIT)},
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
  hero: (u, f) => along(f, 15, {az: 26 + 1.2 * u, el: 5, d: 78}),
  wide: (u, f) => along(f, 12, {az: 38 + 1.0 * u, el: 10, d: 150}),
  tail: (u, f) => along(f, 1.5, {az: 34 + 2 * u, el: -6, d: 17}),
  chase: (u, f) => along(f, 16, {az: -42 + 1.5 * u, el: 6, d: 80}),
  // the parts (section is on: the cut faces +z, the cameras stay on that side)
  tower: (u, f) => along(f, AT.sc + 4.3, {az: 18 + 2 * u, el: 6, d: 16}),
  capsule: (u, f) => along(f, AT.sc + 1.25, {az: 6 + 2 * u, el: 8, d: 6.2}),
  retro: (u, f) => along(f, AT.sc + 0.35, {az: 20 + 2 * u, el: -6, d: 5.4}),
  tank: (u, f) => along(f, 12.5, {az: 16 + 2 * u, el: 5, d: 44}),
  booster: (u, f) => along(f, 2.6, {az: 24 + 2 * u, el: -3, d: 15}),
  sustainer: (u, f) => along(f, 3.0, {az: 12 + 2 * u, el: 2, d: 11}),
  pad: (u, f) => along(f, 9, {az: 40 + 2 * u, el: 14, d: 85}),
  explode: (u, f) => along(f, 15, {az: 30 + 2 * u, el: 7, d: 90}),
  // the start and the climb
  ignite: (u, f) => fromGround(f, 80 + 2 * u, 4, 118, 13),
  tailfire: (u, f) => fromGround(f, 30 + u, 9, 34, 3),
  lift: (u, f) => fromGround(f, 44, 3, 66, 15),
  climb: (u, f) => fromGround(f, 130, 3, 200, 15),
  ascent: (u, f) => along(f, 15, {az: -48 + 1.5 * u, el: 4, d: 68}),
  stage: (u, f) => along(f, 2, {az: 78 + 2 * u, el: -2, d: 40 + 8 * u}),
  towerFly: (u, f) => along(f, AT.sc + 3.2, {az: 24 + 3 * u, el: 6, d: 26}),
  seco: (u, f) => along(f, 9, {az: -30 + 2 * u, el: 5, d: 46}),
  sep: (u, f) => along(f, AT.sc + 0.2, {az: -30 + 3 * u, el: 8, d: 15 + 2 * u}),
  turn: (u, f) => atCap(f, 0, {az: 40 + 3 * u, el: 10, d: 9}),
  // the orbit (the camera stays with the capsule)
  orbitDay: (u, f) => atCap(f, 0, {az: 40 + 2 * u, el: 16, d: 12}),
  sunset: (u, f) => atCap(f, 0, {az: 150 + 2 * u, el: 3, d: 13}),
  fireflies: (u, f) => atCap(f, 0.3, {az: 15 + 1.5 * u, el: 6, d: 7.5}),
  seg51: (u, f) => atCap(f, 0, {az: -30 + 2 * u, el: 12, d: 9}),
  // the way back
  retroBurn: (u, f) => atCap(f, 0, {az: 70 + 3 * u, el: 6, d: 9}),
  entry: (u, f) => atCap(f, 0, {az: 25 + 2 * u, el: 5, d: 11}),
  plasma: (u, f) => atCap(f, 0, {az: -20 + 2 * u, el: 4, d: 17}),
  drogue: (u, f) => atCap(f, 5, {az: -25 + 2 * u, el: 4, d: 34}),
  main: (u, f) => atCap(f, 13, {az: 30 + 2 * u, el: 3, d: 88}),
  splash: (u, f) => {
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
const CUT_INTO = new Set(['ignite', 'tailfire', 'lift', 'climb', 'ascent', 'stage', 'towerFly', 'seco', 'sep', 'turn', 'orbitDay', 'sunset', 'fireflies', 'seg51', 'retroBurn', 'entry', 'plasma', 'drogue', 'main', 'splash']);
export const camAt = (t, f, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const fn = (n, f2, u) => VIEW_FN[n](u, f2);
  const cur = fn(name, f, t - VIEWS[i][0]);
  let o = cur;
  if (i > 0 && !CUT_INTO.has(name)) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.4, t);
    if (k < 1) o = camBlend(fn(VIEWS[i - 1][1], f, t - VIEWS[i - 1][0]), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels: by focus, or by the view when nothing is isolated
const LBL = [
  {a: 'towerMotor', part: 'tower', name: 'ĐỘNG CƠ THOÁT HIỂM', sub: '52.000 LBF · 3 MIỆNG PHUN XIÊN', views: ['towerFly']},
  {a: 'tower', part: 'tower', name: 'GIÀN THÁP 3 CHÂN', sub: 'CAO 5,17 M'},
  {a: 'spike', part: 'tower', name: 'MŨI NHỌN KHÍ ĐỘNG', sub: 'ĐỈNH CAO 29,1 M'},
  {a: 'astronaut', part: 'capsule', name: 'JOHN GLENN', sub: 'BỘ ÁO NAVY MARK IV', views: ['fireflies']},
  {a: 'couch', part: 'capsule', name: 'GHẾ ĐÚC THEO NGƯỜI', sub: 'LƯNG QUAY VỀ TẤM CHẮN NHIỆT'},
  {a: 'panel', part: 'capsule', name: 'BẢNG ĐIỀU KHIỂN', sub: 'ĐÈN “SEGMENT 51” Ở ĐÂY'},
  {a: 'window', part: 'capsule', name: 'CỬA SỔ HÌNH THANG', sub: 'MỚI CÓ TỪ CHUYẾN THỨ HAI', views: ['orbitDay']},
  {a: 'chutes', part: 'capsule', name: 'DÙ CHÍNH + DÙ DỰ PHÒNG', sub: 'MỖI CHIẾC 19,2 M'},
  {a: 'retro', part: 'retro', name: '3 TÊN LỬA HÃM', sub: '1.000 LBF × 10 S MỖI QUẢ', views: ['retroBurn', 'seg51']},
  {a: 'shield', part: 'retro', name: 'TẤM CHẮN CHÁY MÒN', sub: 'SỢI THỦY TINH TẨM NHỰA', views: ['entry']},
  {a: 'lox', part: 'tank', name: 'OXY LỎNG', sub: 'BÌNH TRÊN · −183 °C'},
  {a: 'bulk', part: 'tank', name: 'VÁCH NGĂN CONG', sub: 'LỒI LÊN VÀO BÌNH OXY'},
  {a: 'rp1', part: 'tank', name: 'DẦU HỎA RP-1', sub: 'BÌNH DƯỚI'},
  {a: 'skin', part: 'tank', name: 'VỎ THÉP 0,4–1,2 MM', sub: 'ĐỨNG ĐƯỢC NHỜ ÁP SUẤT'},
  {a: 'pod', part: 'tank', name: 'HỘP THIẾT BỊ', sub: 'THU LỆNH, ĐO XA'},
  {a: 'boosterEng', part: 'booster', name: '2 ĐỘNG CƠ ĐẨY LR89', sub: '685 KN MỖI CHIẾC', views: ['stage', 'tailfire']},
  {a: 'nacelle', part: 'booster', name: 'BẦU ỐP ĐỘNG CƠ', sub: 'RỘNG 4,9 M QUA HAI BẦU'},
  {a: 'helium', part: 'booster', name: '5 BÌNH HELI TITAN', sub: 'RƠI ĐI CÙNG KHỐI ĐẨY'},
  {a: 'sustainer', part: 'sustainer', name: 'MÁY DUY TRÌ LR105', sub: 'ĐỐT 301 GIÂY', views: ['seco']},
  {a: 'vernier', part: 'sustainer', name: 'MÁY CHỈNH LR101', sub: '1.000 LBF · XOAY ĐƯỢC', views: ['seco']},
  {a: 'stand', part: 'pad', name: 'BỆ PHÓNG CAO 6,7 M', sub: 'BỆ SỐ 14', views: ['ignite']},
  {a: 'mast', part: 'pad', name: 'CỘT CÁP 25,8 M', sub: 'NHẢ CÁP LÚC RỜI BỆ', views: ['ignite']},
  {a: 'gantry', part: 'pad', name: 'THÁP DỊCH VỤ 47 M', sub: 'ĐÃ LÙI RA 90 M'},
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
    shadowExt: ['capsule', 'retro', 'tower', 'sustainer', 'booster', 'tail', 'tailfire', 'turn', 'retroBurn', 'entry', 'sep', 'orbitDay', 'sunset', 'fireflies', 'seg51'].includes(view) ? 7 : x.h < 500 ? 38 : 22,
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
    const st = createMa6Stage({canvas});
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
        const view = view0;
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
