// N1-L3, the film: the rocket (rocket.js) at Site 110 (site.js) in its studio (stage.js) under the console (console.js).
// Six sequences on one clock (flight seconds t of the flight on screen), a pure function of film t:
//  1. pad     7L on the pad on 23 Nov 1972, pulled apart and cut open: Block A's two spheres and its 12 outside lines,
//             the 30 engines from below (KORD), Block B in its lattice, Block V, the L3 under its fairing, the LK.
//  2. 7L      ignition, lift-off, the climb, the inner six off at T+94.5, No. 4's pump bursting at T+106.93, the tail
//             exploding, the escape tower pulling the LOK's descent module away.
//  3. 3L      the grey first rocket: No. 12 and 24 dark from lift-off, the fire in the tail, KORD shutting all 28 at 68.7.
//  4. 5L      night: one pump bursts before lift-off, the engines die one by one, the rocket falls back on its own pad.
//  5. 6L      before dawn: all 30 burn, the merged plumes turn the rocket about its axis, it breaks at T+48.
//  6. lk      the LK alone, its legs opening: it flew three times, in Earth orbit, never to the Moon.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {FLIGHTS, stateAt} from './flight.js';
import {createN1Stage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'pad', view: 'pad'},
  {t: 0.4, display: 'labels'},
  {t: 3.0, view: 'hero'},
  {t: 3.4, display: 'exploded'},
  {t: 6.2, display: 'exploded'},
  {t: 6.8, part: 'engines'},
  {t: 9.8, display: 'section'},
  {t: 10.2, part: 'blockA'},
  {t: 13.4, part: 'blockB'},
  {t: 16.0, part: 'blockV'},
  {t: 18.2, part: 'l3'},
  {t: 21.2, part: 'lk'},
  {t: 24.0, part: 'lk'},
  {t: 24.0, display: 'section'},
  {t: 24.4, display: 'labels'},
  {t: 24.4, seq: '7L', view: 'ignite'},
  {t: 28.0, view: 'lift'},
  {t: 31.0, view: 'climb'},
  {t: 33.8, view: 'chase'},
  {t: 36.0, view: 'under'},
  {t: 38.8, view: 'fail'},
  {t: 42.8, view: 'sas'},
  {t: 46.6, seq: '3L', view: 'base3'},
  {t: 49.4, view: 'tail3'},
  {t: 54.2, seq: '5L', view: 'pad5'},
  {t: 63.6, seq: '6L', view: 'roll6'},
  {t: 72.4, seq: 'lk', view: 'lkHero'},
  {t: 72.4, part: 'lk'},
  {t: 72.6, display: 'labels'},
];
export const DURATION = 80.0;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'N1 · LK', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
export const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ sequences: tau (film seconds in) -> flight t
const kfMap = (KF) => (tau) => {
  let i = 0;
  while (i < KF.length - 2 && tau > KF[i + 1][0]) i++;
  const [a0, b0] = KF[i];
  const [a1, b1] = KF[i + 1];
  const u = Math.min(1, Math.max(0, (tau - a0) / (a1 - a0)));
  return b0 + (b1 - b0) * u;
};
const KF = {
  pad: [[0, -8], [24.4, -8]],
  '7L': [[0, -4], [2.6, -0.4], [3.6, 1.2], [6.6, 12], [9.4, 45], [11.6, 86], [12.6, 93.5], [14.4, 97], [15.6, 104.6], [17.0, 106.8], [18.4, 107.5], [20.8, 110.2], [22.2, 113]],
  '3L': [[0, 7], [2.8, 12], [2.81, 50], [5.2, 66.5], [6.4, 69.5], [7.6, 75]],
  '5L': [[0, -2.5], [2.6, 3], [5.8, 13], [8.4, 22.6], [9.4, 26]],
  '6L': [[0, 4], [2.2, 14], [4.6, 36], [7.0, 47.6], [8.8, 51.5]],
  lk: [[0, -8], [7.6, -8]],
};
export const SEQ = Object.fromEntries(Object.entries(KF).map(([k, K]) => [k, {dur: K[K.length - 1][0], t: kfMap(K), fl: k === 'pad' || k === 'lk' ? '7L' : k}]));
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

// ------------------------------------------------------------ views (u = seconds since the view began)
// target on the rocket's axis at height ty (rocket frame); ground cameras stand at a pad-frame point (+x down range)
const longLens = (x, P, ty, size = 130) => {
  const dx = P[0] - x.x;
  const dy = P[1] - Math.max(0, x.h) - 40;
  const dz = P[2];
  const dist = Math.hypot(dx, dy, dz);
  return {ground: P, ty, fov: Math.max(1.2, Math.min(32, (2 * Math.atan(size / 2 / dist)) / D2R))};
};
export const VIEW_FN = {
  pad: (u) => ({ground: [-420 + 3 * u, 4, 640], ty: 52, fov: 13.5, sy: -14}),
  hero: (u, x, ex = 0) => ({ty: 54 + 28 * ex, az: 24 + 1.4 * u, el: 6, d: 175 + 75 * ex, roll: 56, sy: -20}),
  side: (u, x, ex = 0) => ({ty: 54 + 28 * ex, az: 10 + 1.0 * u, el: 3, d: 215 + 80 * ex, roll: 90, sy: -20}),
  base: (u) => ({ty: 2, az: 30 + 3 * u, el: -58, d: 52, roll: 0}),
  top: (u) => ({ty: 88, az: 26 + 2 * u, el: 10, d: 58, roll: 50, sy: -20}),
  // the parts (section on: the cut faces +z; the cameras stay on that side)
  blockA: (u) => ({ty: 15.5, az: -20 + 1.6 * u, el: 7, d: 74, roll: 0, sy: -24}),
  engines: (u) => ({ty: 1, az: 20 + 4 * u, el: -64, d: 46, roll: 0}),
  blockB: (u) => ({ty: 39.5, az: -18 + 1.6 * u, el: 7, d: 52, roll: 0, sy: -24}),
  blockV: (u) => ({ty: 56, az: -16 + 1.8 * u, el: 8, d: 34, roll: 0, sy: -24}),
  l3: (u) => ({ty: 77, az: -20 + 1.6 * u, el: 6, d: 80, roll: 40, sy: -24}),
  lk: (u) => ({ty: 79.2, az: 22 + 2.2 * u, el: 9, d: 17, roll: 0, sy: -24}),
  // 7L
  ignite: (u, x) => ({ground: [-150 + 2 * u, 3, 185], ty: 34 + 0.5 * Math.min(60, Math.max(0, x.h)), fov: 27, sy: -10}),
  lift: (u, x) => ({ground: [-520, 3, 700], ty: 48, fov: Math.max(9, 26 - 0.04 * Math.max(0, x.h)), sy: -14}),
  climb: (u, x) => longLens(x, [-2600, 6, 3800], 46, 190),
  chase: (u) => ({ty: 30, az: 110 + 2 * u, el: -6, d: 330, roll: 0}),
  under: (u) => ({ty: 3, az: 160 + 6 * u, el: -24, d: 70, roll: 0, body: true}),
  fail: (u) => ({ty: 10, az: 75 + 3 * u, el: -4, d: 150 + 25 * u, roll: 0}),
  sas: (u) => ({ty: 60, az: 70 + 2 * u, el: 4, d: 260 + 30 * u, roll: 0}),
  // 3L
  base3: (u) => ({ty: 2, az: 260 + 6 * u, el: -40, d: 72, roll: 0, body: true}),
  tail3: (u) => ({ty: 14, az: 50 + 3 * u, el: -3, d: 120, roll: 0}),
  // 5L: a fixed camera 1.5 km out in the night (the rocket climbs ~300 m and falls back)
  // after the fall the lens pulls wide so the fireball reads as a ball over the pad, not an orange wash
  pad5: (u, x) => {
    const w = x.sinceBoom > 0 ? Math.min(1, x.sinceBoom / 1.6) : 0;
    const s = w * w * (3 - 2 * w);
    return {ground: [-900, 6, 1180], look: [0, 120 + 110 * s, 0], fov: 15 + 22 * s};
  },
  // 6L: a chase that does not roll with the rocket, so the roll reads on the fins and the lines
  roll6: (u) => ({ty: 26, az: 35 + 1.2 * u, el: -16, d: 175, roll: 0}),
  // the LK alone in the studio
  lkHero: (u) => ({ty: 79, az: 16 + 5 * u, el: 7 + 0.6 * u, d: 15 - 0.25 * u, roll: 0, sy: -30}),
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
/** cuts, not moves, into these (and never blend a ground camera with an orbiting one) */
export const CUT_INTO = new Set(['pad', 'ignite', 'lift', 'climb', 'chase', 'under', 'fail', 'sas', 'base3', 'tail3', 'pad5', 'roll6', 'lkHero']);
export const camAt = (t, x, ex, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0], x, ex);
  let o = cur;
  if (i > 0 && !CUT_INTO.has(name)) {
    const prev = VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0], x, ex);
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.3, t);
    if (k < 1 && !prev.ground) o = camBlend(prev, cur, k);
  }
  if (orbit > 0 && !o.ground) o = {...o, az: o.az + 10 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};

// ------------------------------------------------------------ labels
const LBL = [
  // overview (pad, hero)
  {a: 'blockA', part: 'blockA', ov: true, name: 'KHỐI A · 30 × NK-15', sub: 'TẦNG 1 · 30,1 M'},
  {a: 'blockB', part: 'blockB', ov: true, name: 'KHỐI B · 8 × NK-15V', sub: 'TẦNG 2 · 20,5 M'},
  {a: 'blockV', part: 'blockV', ov: true, name: 'KHỐI V · 4 MÁY', sub: 'TẦNG 3 · 11,5 M'},
  {a: 'fairing', part: 'l3', ov: true, name: 'BỘ L3 DƯỚI CHỤP MŨI', sub: 'LK + LOK + BLOK G, D'},
  {a: 'sas', part: 'l3', ov: true, name: 'THÁP THOÁT HIỂM', sub: 'ĐỈNH CAO 105,3 M'},
  {a: 'tower', part: 'pad', name: 'THÁP DỊCH VỤ ≈145 M', sub: 'ĐÃ XOAY RA XA', views: ['pad']},
  // Block A
  {a: 'aKerTop', part: 'blockA', sec: true, name: 'CẦU DẦU HOẢ 10,5 M', sub: 'Ở TRÊN · LỘ QUA GIÀN'},
  {a: 'aLox', part: 'blockA', sec: true, name: 'CẦU OXY LỎNG 12,8 M', sub: 'Ở DƯỚI · ≈1.250 T'},
  {a: 'lines', part: 'blockA', name: '12 ĐƯỜNG ỐNG NGOÀI VỎ', sub: 'TỪ CẦU TRÊN XUỐNG MÁY'},
  {a: 'latticeAB', part: 'blockA', name: 'GIÀN MẮT CÁO A/B', sub: 'LỬA TẦNG 2 THOÁT QUA ĐÂY'},
  {a: 'fin', part: 'blockA', name: '4 CÁNH LƯỚI', sub: 'ỔN ĐỊNH Ở ĐÁY'},
  // engines
  {a: 'outerRing', part: 'engines', name: '24 MÁY VÒNG NGOÀI', sub: 'SỐ 1–24 · ĐỐI NHAU N / N+12'},
  {a: 'innerRing', part: 'engines', name: '6 MÁY Ở GIỮA', sub: 'SỐ 25–30 · TẮT SỚM Ở GIÂY 94,5'},
  {a: 'rollEng', part: 'engines', name: '4 MÁY CHỐNG XOAY', sub: 'THÊM VÀO TỪ 7L'},
  // B, V
  {a: 'bKer', part: 'blockB', sec: true, name: 'CẦU DẦU HOẢ 6,66 M', sub: '155 M³'},
  {a: 'bLox', part: 'blockB', sec: true, name: 'CẦU OXY LỎNG 8,4 M', sub: '300 M³'},
  {a: 'bEng', part: 'blockB', name: '8 MÁY NK-15V', sub: 'TREO TRONG GIÀN A/B'},
  {a: 'latticeBV', part: 'blockB', name: 'GIÀN B/V', sub: '6L GÃY Ở ĐÂY'},
  {a: 'vKer', part: 'blockV', sec: true, name: 'CẦU DẦU HOẢ 4,9 M', sub: 'TẦNG 3'},
  {a: 'vLox', part: 'blockV', sec: true, name: 'CẦU OXY LỎNG 6,1 M', sub: 'TẦNG 3'},
  // L3
  {a: 'blokG', part: 'l3', name: 'BLOK G', sub: 'ĐẨY VỀ PHÍA MẶT TRĂNG'},
  {a: 'blokD', part: 'l3', name: 'BLOK D', sub: 'HÃM VÀO QUỸ ĐẠO, BẮT ĐẦU HẠ'},
  {a: 'adapter', part: 'l3', name: 'VỎ TRONG 3 MẢNH', sub: 'BỌC LK TỚI MẶT TRĂNG'},
  {a: 'lokDm', part: 'l3', name: 'LOK · TÀU QUỸ ĐẠO', sub: '9,85 T · 2 NGƯỜI', views: ['sas']},
  {a: 'lokPin', part: 'l3', name: 'MŨI GHÉP KONTAKT', sub: 'KHÔNG CÓ ỐNG CHUI'},
  // LK
  {a: 'lkCabin', part: 'lk', name: 'CABIN LVA · 1 NGƯỜI', sub: 'CỬA OVAN · 5 M³'},
  {a: 'lkKontakt', part: 'lk', name: 'ĐĨA GHÉP 108 Ô', sub: 'DÙNG MỘT LẦN'},
  {a: 'lkYe', part: 'lk', name: 'BLOK YE', sub: 'MỘT MÁY HẠ + CẤT CÁNH'},
  {a: 'lkLpa', part: 'lk', name: 'KHỐI LPA · VỎ VÀNG', sub: 'RADAR, PIN, ĂNG-TEN'},
  {a: 'lkLegs', part: 'lk', name: '4 CHÂN · LPU', sub: 'Ở LẠI TRÊN MẶT TRĂNG'},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  const A = (k) => st.rocket.anchors[k] ?? st.site.anchors[k];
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

/** the flight state for a sequence and its clock, with what the poses need on top */
export const missionAt = (seq, c) => {
  const x = stateAt(SEQ[seq].fl, c);
  if (seq === 'pad' || seq === 'lk') return {...x, phase: seq === 'lk' ? 'BAY THỬ 3 LẦN QUANH TRÁI ĐẤT · CHƯA TỚI MẶT TRĂNG' : 'TRÊN BỆ · 23/11/1972 SÁNG'};
  return x;
};
export function rocketState(x, d) {
  const widen = 1 + 1.5 * (1 - Math.exp(-Math.max(0, x.h - 3000) / 20000));
  return {...x, widen, clock: d.clock ?? x.t, section: d.section, explode: d.explode, focus: d.focus, focusK: d.focusK, legs: d.legs ?? 0, studio: d.studio, shadowExt: d.shadowExt};
}
export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  return (s) => {
    ui.update({
      flight: s.flight,
      phase: s.phase,
      focus: s.focus,
      view: s.view,
      display: s.display,
      paused: s.paused ?? false,
      speed: s.speed ?? 1,
      speedK: s.speedK ?? 0.3,
      dark: s.dark ?? 0,
      callouts: labels(s.labels, s.focus, s.section ?? 0, s.view),
    });
  };
}
/** night flights darken the header while the sky shows */
export const darkOf = (x, studio) => (studio ? 0 : FLIGHTS[x.fl].night > 0.5 ? 1 : 0);

export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createN1Stage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true});
    const frame = makeConsoleFrame(ui, st);
    window.CS = st;
    return {
      resize,
      render(t) {
        const {seq, tau} = seqAt(t);
        const x = missionAt(seq, SEQ[seq].t(tau));
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const ex = easedDisplay('exploded', t, 0.9);
        const sec = easedDisplay('section', t, 0.9);
        const cam = camAt(t, x, ex, disp.orbit);
        const studio = seq === 'lk' || (seq === 'pad' && t >= 3.0);
        const legs = seq === 'lk' ? ss(1.2, 4.2, tau) : 0;
        st.frame(rocketState(x, {clock: t, section: sec, explode: ex, focus: focus || pf, focusK: fk, legs, studio}), {...cam, az: (cam.az ?? 0) * D2R, el: (cam.el ?? 0) * D2R, roll: (cam.roll ?? 0) * D2R});
        const [vt0, view] = viewAt(t);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({flight: x, phase: x.phase, focus, view, display: disp, section: sec, labels: lab, dark: darkOf(x, studio)});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
