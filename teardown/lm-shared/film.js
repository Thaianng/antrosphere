// Apollo 11 LM "Eagle", the film. Three sequences, each a pure function of t:
//  1. HẠ CÁNH: PDI 15 km up, lying on its back, windows down; the yaw to windows-up; the 1202 alarms; high gate and
//     the pitch-up; P66 over West crater's boulder field; the dust sheet, contact light, engine stop.
//  2. TRÊN MẶT TRĂNG: Tranquility Base after the EVA; cut open part by part (DPS, the four tanks, the gear, the cabin,
//     the APS and its tanks, the RCS), the ascent stage lifted off its descent stage.
//  3. CẤT CÁNH: the staging, the APS fired into the blast deflector, the foil flying off, the flag going over; the
//     ascent stage pitches over and climbs to orbit, the Earth above it.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {ASC, P, stateAt} from './flight.js';
import {attitude, createLMStage, lmPoint, PIVOT} from './stage.js';

const H = (h, m, s) => h * 3600 + m * 60 + s;
export const SCRIPT = [
  {t: 0, seq: 'land', view: 'pdi'},
  {t: 4.4, view: 'yaw'},
  {t: 6.6, view: 'alarm'},
  {t: 9.0, view: 'hg'},
  {t: 11.5, view: 'p64'},
  {t: 14.6, view: 'ground'},
  {t: 22.0, view: 'landed'},
  {t: 24.6, seq: 'surf', view: 'hero'},
  {t: 25.0, display: 'labels'},
  {t: 26.0, display: 'section'},
  {t: 26.4, part: 'dps'},
  {t: 28.8, part: 'tanks'},
  {t: 31.2, part: 'gear'},
  {t: 33.6, part: 'cabin'},
  {t: 36.0, part: 'aps'},
  {t: 38.4, part: 'rcs'},
  {t: 40.8, part: 'rcs'},
  {t: 40.8, display: 'section'},
  {t: 41.0, view: 'explode'},
  {t: 41.2, display: 'exploded'},
  {t: 43.4, display: 'exploded'},
  {t: 43.6, view: 'wide'},
  {t: 46.0, seq: 'lift', view: 'stage'},
  {t: 50.2, view: 'rise'},
  {t: 53.2, view: 'pitch'},
  {t: 55.8, view: 'climb'},
  {t: 58.4, view: 'orbit'},
];
export const DURATION = 62.5;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Apollo 11 · Eagle', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ the clocks: tau (seconds into the sequence) -> c
const piece = (K) => (tau) => {
  const x = Math.min(K[K.length - 1][0], Math.max(0, tau));
  let i = 0;
  while (i < K.length - 2 && x > K[i + 1][0]) i++;
  const [a0, c0] = K[i];
  const [a1, c1] = K[i + 1];
  return c0 + ((c1 - c0) * (x - a0)) / (a1 - a0);
};
// land: c = s from PDI; the braking hurried, the yaw and the first alarm slowed, P66 and the last metres near real time
const KF_LAND = [[0, -1.0], [1.6, 20], [4.4, 225], [6.6, 318], [8.0, 330], [9.0, 500], [10.0, 540], [11.5, 590], [14.6, 690], [16.4, 712], [18.6, 734], [20.6, 750], [21.6, 754.9], [22.4, 756.6], [24.6, 759]];
const KF_SURF = [[0, H(112, 10, 0)], [21.4, H(112, 10, 30)]];
const KF_LIFT = [[0, -3.2], [3.0, -0.1], [4.2, 0.55], [5.8, 2.6], [7.2, 7], [9.0, 16], [10.6, 40], [12.4, 140], [14.6, 340], [15.6, ASC.tCut + 1], [16.5, ASC.tCut + 7]];
export const SEQ = {
  land: {dur: KF_LAND[KF_LAND.length - 1][0], m: piece(KF_LAND)},
  surf: {dur: KF_SURF[KF_SURF.length - 1][0], m: piece(KF_SURF)},
  lift: {dur: KF_LIFT[KF_LIFT.length - 1][0], m: piece(KF_LIFT)},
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

// ------------------------------------------------------------ views (world frame, the LM's pivot at the origin)
/** spherical camera round a point on the LM's axis at height y (LM frame) */
const along = (f, y, o) => {
  const p = lmPoint(f, 0, y, 0);
  return {tx: p.x, ty: p.y, tz: p.z, sx: 0, sy: 0, ...o};
};
/** a camera standing at (gx, gy, gz) in the ground's frame (touchdown at the origin) looking at the LM's axis at y */
const fromGround = (f, gx, gy, gz, y, extra = {}) => {
  const p = lmPoint(f, 0, y, 0);
  const cx = gx - f.x;
  const cy = gy - PIVOT - f.h;
  const cz = gz - (f.lat ?? 0);
  const dx = cx - p.x;
  const dy = cy - p.y;
  const dz = cz - p.z;
  const d = Math.hypot(dx, dy, dz);
  return {tx: p.x, ty: p.y, tz: p.z, d, el: Math.asin(dy / d) / D2R, az: Math.atan2(dx, dz) / D2R, sx: 0, sy: 0, ...extra};
};
export const VIEW_FN = {
  // the visitor's four
  hero: (u, f) => along(f, 3.4, {az: -128 + 1.0 * u, el: 6, d: 21}),
  wide: (u, f) => along(f, 2.6, {az: -150 + 1.0 * u, el: 9, d: 46}),
  below: (u, f) => along(f, 1.7, {az: -118 + 2 * u, el: -9, d: 8}),
  top: (u, f) => along(f, 4.6, {az: -120 + 2 * u, el: 52, d: 19}),
  // the descent
  pdi: (u, f) => along(f, 3.4, {az: 192 + 2.5 * u, el: 7, d: 25}),
  yaw: (u, f) => along(f, 3.4, {az: 150 + 3 * u, el: 16, d: 18}),
  alarm: (u, f) => along(f, 3.6, {az: -70 + 2 * u, el: 22, d: 20}),
  hg: (u, f) => along(f, 3.4, {az: 168 + 2 * u, el: 5, d: 28}),
  p64: (u, f) => along(f, 3.4, {az: -66 + 1.2 * u, el: 18, d: 30}),
  ground: (u, f) => fromGround(f, -22, 1.6, -34, 3.0, {fov: 9 + 17 * smoother(u / 6.5)}),
  landed: (u, f) => along(f, 3.0, {az: -138 + 1.5 * u, el: 5, d: 22}),
  // the parts (the cut takes the south-east quarter away: the cameras stay on that side, the Sun behind them)
  dps: (u, f) => along(f, 2.1, {az: -128 + 2 * u, el: 0, d: 8.5}),
  tanks: (u, f) => along(f, 2.4, {az: -122 + 2 * u, el: 14, d: 11}),
  gear: (u, f) => along(f, 1.4, {az: -152 + 2 * u, el: 5, d: 14}),
  cabin: (u, f) => along(f, 4.8, {az: -108 + 2 * u, el: 16, d: 10}),
  aps: (u, f) => along(f, 4.2, {az: -124 + 2 * u, el: 7, d: 8.5}),
  rcs: (u, f) => along(f, 5.3, {az: -62 + 2 * u, el: 12, d: 10}),
  explode: (u, f) => along(f, 3.8, {az: -132 + 2 * u, el: 7, d: 19}),
  // the lift-off
  stage: (u, f) => fromGround(f, -12, 1.8, -16, 3.6),
  rise: (u, f) => fromGround(f, -28, 1.7, -38, 4.2 + Math.max(0, f.h) * 0.5),
  pitch: (u, f) => along(f, 4.6, {az: -108 + 2 * u, el: 6, d: 26}),
  climb: (u, f) => along(f, 4.6, {az: 164 + u, el: 3, d: 34}),
  orbit: (u, f) => along(f, 4.6, {az: -96 + 2 * u, el: -55, d: 32}),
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
// cuts, not moves, into these (across kilometres, or a camera standing on the ground)
const CUT_INTO = new Set(['pdi', 'yaw', 'alarm', 'hg', 'p64', 'ground', 'landed', 'stage', 'rise', 'pitch', 'climb', 'orbit']);
const CUT_AT = new Set([24.6]);
export const camAt = (t, f, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const cur = VIEW_FN[VIEWS[i][1]](t - VIEWS[i][0], f);
  let o = cur;
  if (i > 0 && !CUT_INTO.has(VIEWS[i][1]) && !CUT_AT.has(VIEWS[i][0])) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0], f), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels: by focus, or by the view when nothing is isolated
const LBL = [
  {a: 'dps', part: 'dps', name: 'ĐỘNG CƠ HẠ (DPS)', sub: '43,9 KN · ĐIỀU TIẾT 10–60 %'},
  {a: 'dpsTop', part: 'dps', name: 'KHỚP CARDAN ±6°', sub: 'GIỮ LỰC ĐẨY QUA TRỌNG TÂM'},
  {a: 'ox', part: 'tanks', name: 'BÌNH N₂O₄ (TRƯỚC, SAU)', sub: 'CHẤT OXY HOÁ · 1,9 M³ MỖI BÌNH'},
  {a: 'fu', part: 'tanks', name: 'BÌNH AEROZINE 50 (HAI BÊN)', sub: 'TỰ CHÁY KHI GẶP N₂O₄'},
  {a: 'he', part: 'tanks', name: 'BÌNH HELI SIÊU LẠNH', sub: 'ÉP NHIÊN LIỆU VÀO ĐỘNG CƠ'},
  {a: 'ladder', part: 'gear', name: 'THANG 9 BẬC', sub: 'BẬC CUỐI CÁCH ĐẾ 0,76 M', views: ['landed']},
  {a: 'pad_aft', part: 'gear', name: 'ĐẾ CHÂN Ø 0,94 M', sub: 'LÚN 6–9 CM VÀO BỤI'},
  {a: 'pad_left', part: 'gear', name: 'THANH DÒ 1,71 M', sub: 'CHẠM ĐẤT LÀ BẬT “CONTACT LIGHT”'},
  {a: 'cabin', part: 'cabin', name: 'BẢNG ĐIỀU KHIỂN + DSKY', sub: 'NƠI HIỆN BÁO ĐỘNG 1202'},
  {a: 'window', part: 'cabin', name: 'CỬA SỔ TAM GIÁC', sub: 'NGHIÊNG XUỐNG ĐỂ NHÌN ĐẤT'},
  {a: 'tunnel', part: 'cabin', name: 'ỐNG GHÉP NỐI Ø 0,81 M', sub: 'SANG TÀU COLUMBIA'},
  {a: 'aps', part: 'aps', name: 'ĐỘNG CƠ LÊN (APS)', sub: '15,6 KN · KHÔNG XOAY, KHÔNG ĐIỀU TIẾT'},
  {a: 'apsTank', part: 'aps', name: 'BÌNH APS 1,02 M³', sub: 'HAI BÌNH CẦU NGOÀI BUỒNG LÁI'},
  {a: 'bolt', part: 'aps', name: 'BU-LÔNG NỔ (4 CHIẾC)', sub: 'TÁCH HAI TẦNG LÚC CẤT CÁNH', views: ['explode']},
  {a: 'rcs', part: 'rcs', name: 'CỤM RCS · 4 × 445 N', sub: 'PHUN LÊN, XUỐNG, HAI BÊN'},
  {a: 'rr', part: 'rcs', name: 'RA-ĐA HẸN GẶP', sub: 'TÌM COLUMBIA TRÊN QUỸ ĐẠO'},
  {a: 'sband', part: 'rcs', name: 'ĂNG-TEN S-BAND', sub: 'TIẾNG NÓI VÀ HÌNH VỀ TRÁI ĐẤT'},
  {a: 'mesa', name: 'MESA: MÁY QUAY TV', sub: 'QUAY BƯỚC CHÂN ĐẦU TIÊN', views: ['hero']},
  {a: 'desc', name: 'TẦNG HẠ · VỎ KAPTON VÀNG', sub: 'Ở LẠI LÀM BỆ PHÓNG', views: ['hero', 'explode']},
  {a: 'flag', name: 'LÁ CỜ', sub: 'ĐỔ KHI TẦNG LÊN CẤT CÁNH', views: ['wide']},
  {a: 'psep', name: 'MÁY ĐO ĐỊA CHẤN', sub: 'CHẠY BẰNG PIN MẶT TRỜI', views: ['wide']},
  {a: 'lrrr', name: 'GƯƠNG PHẢN XẠ LASER', sub: 'VẪN ĐƯỢC BẮN LASER TỚI NAY', views: ['wide']},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  const anchorOf = (k) => st.craft.anchors[k] ?? st.site.anchors[k];
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)))
      .map((l) => {
        anchorOf(l.a).getWorldPosition(wp);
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
    stack(Lc, 336, 230);
    stack(Rc, 1062, 230);
    return out;
  };
}

// ------------------------------------------------------------ the craft's state from the clock and the display
export function craftState(x, d, view) {
  return {
    flight: x,
    clock: d.T,
    groundStep: d.step ?? 0,
    section: d.section,
    explode: d.explode,
    focus: d.focus,
    focusK: d.focusK,
    shadowExt: ['dps', 'tanks', 'cabin', 'aps', 'rcs', 'below'].includes(view) ? 9 : ['ground', 'stage', 'rise', 'wide', 'landed', 'hero', 'p64'].includes(view) ? 48 : 16,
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
      clock: s.clock,
    });
  };
}

export const missionAt = (seq, c) => stateAt(seq, c);

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createLMStage({canvas});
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
        // how far the ground moves in one output frame (the descent plays time-lapsed): the stage hides craters smaller than that
        const n = seqAt(t + 1 / 60);
        const x2 = n.seq === seq ? missionAt(seq, SEQ[seq].m(n.tau)) : x;
        const step = Math.hypot((x2.x ?? 0) - (x.x ?? 0), (x2.lat ?? 0) - (x.lat ?? 0));
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cam = camAt(t, x, disp.orbit);
        const [vt0, view] = viewAt(t);
        st.frame(craftState(x, {T: t, step, section: easedDisplay('section', t, 0.9), explode: easedDisplay('exploded', t, 0.9), focus: focus || pf, focusK: fk}, focus || view), {...cam, az: cam.az * D2R, el: cam.el * D2R});
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.0, vt0 + 1.6, t) * (CUT_INTO.has(view) ? 1 - ss(vt0 + 3.0, vt0 + 3.4, t) : 1);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, clock: t});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, attitude, P};
