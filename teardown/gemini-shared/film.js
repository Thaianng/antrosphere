// Gemini 6A on Titan II, the film. Four sequences, a pure function of film t:
//  1. pad      LC-19 on 15 Dec 1965, the erector lowered; the stack cut open part by part (the spacecraft with its two
//              ejection seats, the adapter's retros and OAMS, stage II, the interstage with its fire-in-the-hole ports,
//              stage I with the oxidizer duct running through the fuel tank, the two-chamber LR87), drawn apart.
//  2. abort    12 Dec: the engines come up for 1.2 s and stop; the rocket never moves; Schirra does not eject.
//  3. launch   15 Dec: ignition, lift-off, the climb, fire in the hole at T+154, SECO at T+338.7, the spacecraft off.
//  4. rdv      5:46 GET: sunrise on Gemini 7; braking from 914 m, the stop 37 m below it at 5:55, the 0.3 m close pass.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {abortAt, P, rdvAt, RDV, stateAt, T0, T0_ABORT} from './flight.js';
import {createGeminiStage, GEM_L} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'pad', view: 'pad'},
  {t: 0.4, display: 'labels'},
  {t: 3.0, view: 'hero'},
  {t: 3.4, display: 'section'},
  {t: 3.8, part: 'gemini'},
  {t: 6.8, part: 'adapter'},
  {t: 9.4, part: 'stage2'},
  {t: 11.8, part: 'interstage'},
  {t: 14.2, part: 'stage1'},
  {t: 16.8, part: 'engine1'},
  {t: 19.2, part: 'engine1'},
  {t: 19.2, display: 'section'},
  {t: 19.6, display: 'exploded'},
  {t: 22.0, display: 'exploded'},
  {t: 22.4, display: 'labels'},
  {t: 22.6, seq: 'abort', view: 'abortTail'},
  {t: 29.2, seq: 'launch', view: 'ignite'},
  {t: 32.2, view: 'lift'},
  {t: 34.6, view: 'climb'},
  {t: 37.0, view: 'chase'},
  {t: 40.6, view: 'stage'},
  {t: 45.6, view: 'chase2'},
  {t: 50.8, view: 'sep'},
  {t: 54.6, seq: 'rdv', view: 'approach'},
  {t: 64.2, view: 'side'},
  {t: 64.8, display: 'labels'},
  {t: 69.8, view: 'close'},
];
export const DURATION = 74.0;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Gemini 6A', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
export const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ sequences: tau (film seconds in) -> the clock
const kfMap = (KF) => (tau) => {
  let i = 0;
  while (i < KF.length - 2 && tau > KF[i + 1][0]) i++;
  const [a0, b0] = KF[i];
  const [a1, b1] = KF[i + 1];
  const u = Math.min(1, Math.max(0, (tau - a0) / (a1 - a0)));
  return b0 + (b1 - b0) * u;
};
const KF = {
  pad: [[0, -20], [22.6, -20]],
  abort: [[0, -1.6], [6.6, 5.0]],
  launch: [[0, -4], [3.0, 0.6], [5.4, 7], [7.8, 30], [11.4, 120], [12.6, P.beco - 1.6], [16.4, P.beco + 3], [17.2, P.beco + 12], [21.6, P.seco - 2], [22.6, P.tSep - 0.5], [25.4, P.tSep + 7]],
  rdv: [[0, RDV.sunrise - 40], [2.6, RDV.s0 - 20], [5.2, RDV.s0 + 30], [7.8, RDV.sBrake + 60], [10.6, RDV.sStop - 10], [12.4, RDV.sStop + 60], [15.0, RDV.sClose - 60], [16.6, RDV.sClose], [19.4, RDV.sEnd]],
};
export const SEQ = Object.fromEntries(Object.entries(KF).map(([k, K]) => [k, {dur: K[K.length - 1][0], t: kfMap(K)}]));
export const seqAt = (t) => {
  const e = SCRIPT.filter((x) => x.seq && x.t <= t).pop();
  return {seq: e.seq, tau: Math.min(SEQ[e.seq].dur, t - e.t), t0: e.t};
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

// ------------------------------------------------------------ the mission state for a sequence and its clock
const PARKED = stateAt(P.tSep + 60);
/** {mode: 'abort' | 'climb' | 'rdv', t | s, f (rocket flight state), r (range), sunEl} */
export function missionAt(seq, c) {
  if (seq === 'rdv') {
    const R = rdvAt(c);
    return {mode: 'rdv', s: c, f: PARKED, r: {r: R.r, v: R.v}, sunEl: R.sunEl, utc: T0 + c};
  }
  if (seq === 'abort') {
    const a = abortAt(c);
    const f = {...stateAt(-10), k1: a.k1, k2: 0, plug: a.plug, F: a.k1 * P.s1.Fsl};
    return {mode: 'abort', t: c, f, utc: T0_ABORT + c};
  }
  return {mode: 'climb', t: c, f: stateAt(c), utc: T0 + c};
}

// ------------------------------------------------------------ views (u = seconds since the view began)
// {ty} on the rocket's axis (rocket frame), {tx, ty, tz} a world target (the rendezvous), or {ground: [x, y, z]} pad frame
const longLens = (m, P0, ty, size = 50) => {
  const f = m.f;
  const dist = Math.hypot(P0[0] - f.x, P0[1] - f.h - ty, P0[2]);
  return {ground: P0, ty, fov: Math.max(0.8, Math.min(30, (2 * Math.atan(size / 2 / dist)) / D2R))};
};
export const VIEW_FN = {
  pad: (u) => ({ground: [-150 + 0.6 * u, 3, 130], look: [0, 15, 0], fov: 24, sy: -10}),
  hero: (u, m, ex = 0) => ({ty: 17 + 2 * ex, az: 28 + 1.2 * u, el: 5, d: 54 + 18 * ex, roll: 0, sy: -18}),
  wide: (u) => ({ground: [-260, 4, 260], look: [0, 14, 0], fov: 20}),
  tail: (u) => ({ty: 1.5, az: 30 + 3 * u, el: -32, d: 14, roll: 0}),
  // the parts (section on: the cut faces +z; the cameras stay on that side)
  gemini: (u) => ({ty: 30.6, az: 20 + 2 * u, el: 8, d: 9.5, roll: 0, sy: -24}),
  adapter: (u) => ({ty: 28.3, az: -22 + 2 * u, el: 14, d: 8.2, roll: 0, sy: -24}),
  stage2: (u) => ({ty: 24.2, az: 18 + 1.6 * u, el: 6, d: 13, roll: 0, sy: -24}),
  interstage: (u) => ({ty: 19.9, az: -16 + 1.6 * u, el: 6, d: 10, roll: 0, sy: -24}),
  stage1: (u) => ({ty: 10.5, az: 20 + 1.2 * u, el: 4, d: 34, roll: 0, sy: -24}),
  engine1: (u) => ({ty: 3.2, az: 18 + 3 * u, el: 7, d: 9, roll: 0, sy: -20}), // at deck level: the two chambers inside the cut skirt
  // 12 Dec: a close ground camera at the base, the flames under the stand
  abortTail: (u) => ({ground: [-70 + 0.4 * u, 10, 64], look: [14, 9, 0], fov: 30, sy: -10}),
  // 15 Dec
  ignite: (u, m) => ({ground: [-62 + 0.5 * u, 4, 40], look: [0, 9 + Math.max(0, Math.min(40, m.f.h)), 0], fov: 32, sy: -10}),
  lift: (u, m) => ({ground: [-260, 3, 340], ty: 18, fov: Math.max(6, 22 - 0.03 * Math.max(0, m.f.h)), sy: -12}),
  climb: (u, m) => longLens(m, [-2600, 6, 3600], 16, 70),
  chase: (u) => ({ty: 16, az: 112 + 2 * u, el: -6, d: 80, roll: 0}),
  stage: (u) => ({ty: 20.5, az: 64 + 2 * u, el: 3, d: 26 + 4 * u, roll: 0}),
  chase2: (u) => ({ty: 25, az: 140 + 2 * u, el: -4, d: 34, roll: 0}),
  sep: (u) => ({ty: 28.5, az: 40 + 3 * u, el: 10, d: 15 + 1.5 * u, roll: 0}),
  // the rendezvous (world frame: Gemini 7's nose at the origin pointing down; Gemini 6A below, nose up)
  approach: (u, m) => {
    const r = m.r.r;
    // below and beside Gemini 6A looking up past its nose at Gemini 7 (the view out of Stafford's window, roughly)
    const y = -r - GEM_L - 6;
    const x = 1.2 - 0.04 * u;
    return {pos: [x, y, 3.0], look: [x, y + 100, 3.0 - 14], up: [0, 0, 1], fov: 40};
  },
  side: (u, m) => ({tx: 0, ty: -m.r.r / 2, tz: 0, az: 75 + 1.5 * u, el: 12, d: 40 + 2.4 * m.r.r, roll: 0, fov: 30}), // both crafts in frame
  close: (u, m) => ({tx: 0, ty: -m.r.r / 2, tz: 0, az: 42 + 2 * u, el: 16, d: Math.min(40 + 2.4 * m.r.r, 20 + 0.8 * m.r.r) - 0.4 * u, roll: 0, fov: 30}), // the two noses
};
const VIEWS = [];
{
  let f = null;
  for (const e of SCRIPT) {
    if (e.view) VIEWS.push([e.t, e.view]);
    if (e.part) {
      f = f === e.part ? null : e.part;
      if (!e.view && !SCRIPT.some((x) => x.t === e.t && x.view)) VIEWS.push([e.t, f || 'hero']);
    }
  }
  VIEWS.sort((a, b) => a[0] - b[0]);
}
export const camBlend = (a, b, k) => {
  const o = {...b};
  for (const key of ['ty', 'az', 'el', 'd', 'roll', 'sx', 'sy', 'tx', 'tz', 'fov']) {
    if (a[key] === undefined || b[key] === undefined) continue;
    o[key] = key === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * k : a[key] + (b[key] - a[key]) * k;
  }
  if (a.d && b.d) o.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * k);
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();
/** cuts, not moves, into these */
export const CUT_INTO = new Set(['pad', 'abortTail', 'ignite', 'lift', 'climb', 'chase', 'stage', 'chase2', 'sep', 'approach', 'side', 'close', 'wide']);
export const camAt = (t, m, ex, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0], m, ex);
  let o = cur;
  if (i > 0 && !CUT_INTO.has(name)) {
    const prev = VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0], m, ex);
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.3, t);
    if (k < 1 && !prev.ground && !cur.ground) o = camBlend(prev, cur, k);
  }
  if (orbit > 0 && !o.ground) o = {...o, az: o.az + 10 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};

// ------------------------------------------------------------ labels
const LBL = [
  // overview
  {a: 'nose', part: 'gemini', ov: true, name: 'GEMINI 6 · 2 NGƯỜI', sub: 'KHOANG ĐEN · 3,45 M'},
  {a: 'retro', part: 'adapter', ov: true, name: 'KHỐI ADAPTER', sub: 'TRẮNG · NÓN CỤT 2,29 M'},
  {a: 'ox2', part: 'stage2', ov: true, name: 'TẦNG 2 · LR91', sub: '445 kN · 185 S'},
  {a: 'interstage', part: 'interstage', ov: true, name: 'GIÀN NỐI CÓ LỖ', sub: '“BẮN TRONG LỖ”'},
  {a: 'ox1', part: 'stage1', ov: true, name: 'TẦNG 1 · LR87', sub: '1,89 MN · 154 S'},
  {a: 'erector', part: 'pad', name: 'GIÀN DỰNG 127 T', sub: 'ĐÃ HẠ NẰM XUỐNG', views: ['pad']},
  {a: 'umbilical', part: 'pad', name: 'THÁP CÁP 31 M', sub: '7 CẦN', views: ['pad']},
  // the spacecraft
  {a: 'crew', part: 'gemini', sec: true, name: 'HAI GHẾ PHÓNG', sub: 'THAY CHO THÁP THOÁT HIỂM'},
  {a: 'hatch', part: 'gemini', name: 'HAI CỬA SẬP CÓ CỬA SỔ', sub: 'BẬT RA TRONG 0,5 S'},
  {a: 'rcs', part: 'gemini', name: 'RCS · 16 ĐỘNG CƠ NHỎ', sub: 'LÁI KHI TRỞ VỀ'},
  {a: 'nose', part: 'gemini', name: 'RADAR TÌM GEMINI 7', sub: 'DƯỚI CHỤP MŨI'},
  {a: 'shield', part: 'gemini', name: 'TẤM CHẮN NHIỆT 2,29 M', sub: 'NẰM TRONG ADAPTER'},
  // adapter
  {a: 'retro', part: 'adapter', sec: true, name: '4 TÊN LỬA HÃM', sub: 'HÌNH CẦU · NHIÊN LIỆU RẮN'},
  {a: 'oams', part: 'adapter', name: 'OAMS 100 LBF', sub: 'ĐẨY TÀU KHỎI TẦNG 2'},
  {a: 'equipment', part: 'adapter', sec: true, name: 'NHIÊN LIỆU, OXY, PIN', sub: 'TÀU SỐ 6 CHỈ CÓ PIN'},
  // stage II
  {a: 'ox2', part: 'stage2', sec: true, name: 'N₂O₄ · CHẤT OXY HOÁ', sub: 'BÌNH TRÊN'},
  {a: 'fuel2', part: 'stage2', sec: true, name: 'AEROZINE-50', sub: 'BÌNH DƯỚI'},
  {a: 'mds', part: 'stage2', sec: true, name: 'DẪN ĐƯỜNG + MDS', sub: 'THEO DÕI ĐỘNG CƠ'},
  // interstage
  {a: 'interstage', part: 'interstage', name: 'LỖ THOÁT LỬA', sub: 'TẦNG 2 CHÂM LỬA KHI CÒN DÍNH'},
  {a: 'lr91', part: 'interstage', sec: true, name: 'LR91 NẰM BÊN TRONG', sub: 'VÁY CHỊU NHIỆT 1,4 M'},
  {a: 'rollNoz', part: 'interstage', sec: true, name: 'MIỆNG XOAY', sub: 'KHÍ THẢI TUA-BIN'},
  // stage I
  {a: 'ox1', part: 'stage1', sec: true, name: 'N₂O₄ · 75,6 T', sub: 'BÌNH TRÊN'},
  {a: 'fuel1', part: 'stage1', sec: true, name: 'AEROZINE-50 · 39,8 T', sub: 'BÌNH DƯỚI'},
  {a: 'oxDuct', part: 'stage1', sec: true, name: 'ỐNG OXY HOÁ 10 INCH', sub: 'XUYÊN QUA BÌNH NHIÊN LIỆU'},
  {a: 'raceway', part: 'stage1', name: 'MÁNG DÂY ĐIỆN', sub: 'THỨ DUY NHẤT CHẠY NGOÀI VỎ'},
  // engine
  {a: 'lr87', part: 'engine1', name: 'LR87 · HAI BUỒNG ĐỐT', sub: 'MỖI BUỒNG TỰ XOAY ĐỂ LÁI'},
  // the rendezvous
  {a: 'gt7', part: 'rdv', name: 'GEMINI 7', sub: 'BORMAN, LOVELL · NGÀY THỨ 11', views: ['side', 'close']},
  {a: 'gt6', part: 'rdv', name: 'GEMINI 6A', sub: 'SCHIRRA, STAFFORD', views: ['side', 'close']},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  const A = (k) => (k === 'gt7' ? st.gt7.anchors.rcs : k === 'gt6' ? st.gt6.anchors.rcs : st.rocket.anchors[k] ?? st.site.anchors[k]);
  return (o, focus, sec, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => {
      if (focus) return l.part === focus && !l.ov && (!l.sec || sec > 0.5);
      if (l.views) return l.views.includes(view);
      return l.ov && ['pad', 'hero'].includes(view);
    })
      .map((l) => {
        const a = A(l.a);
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

/** the stage's input from the mission state */
export function rocketState(m, d) {
  return {mode: m.mode === 'rdv' ? 'rdv' : 'rocket', flight: m.f, rdv: m.mode === 'rdv' ? {r: m.r.r, sunEl: m.sunEl} : null, abort: m.mode === 'abort', abortT: m.t, utc: m.utc, clock: d.clock, section: d.section, explode: d.explode, focus: d.focus, focusK: d.focusK, shadowExt: d.shadowExt};
}
export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  return (s) => {
    ui.update({
      mission: s.mission,
      focus: s.focus,
      view: s.view,
      display: s.display,
      paused: s.paused ?? false,
      speed: s.speed ?? 1,
      speedK: s.speedK ?? 0.3,
      cursor: s.cursor,
      callouts: labels(s.labels, s.focus, s.section ?? 0, s.view),
    });
  };
}

export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createGeminiStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true});
    const frame = makeConsoleFrame(ui, st);
    window.CS = st;
    return {
      resize,
      render(t) {
        const {seq, tau} = seqAt(t);
        const m = missionAt(seq === 'pad' || seq === 'launch' ? 'climb' : seq, SEQ[seq].t(tau));
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const ex = easedDisplay('exploded', t, 0.9);
        const sec = easedDisplay('section', t, 0.9);
        const cam = camAt(t, m, ex, disp.orbit);
        st.frame(rocketState(m, {clock: t, section: sec, explode: ex, focus: focus || pf, focusK: fk}), {...cam, az: (cam.az ?? 0) * D2R, el: (cam.el ?? 0) * D2R, roll: (cam.roll ?? 0) * D2R});
        const [vt0, view] = viewAt(t);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: m, focus, view, display: disp, section: sec, labels: lab});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
