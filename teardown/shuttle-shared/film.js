// STS-71 (Atlantis), the film: the stack (vehicle.js) on LC-39A in its studio (stage.js) under the console (console.js).
// Three sequences on one clock (flight t, seconds from liftoff), a pure function of film t:
//  1. LÊN QUỸ ĐẠO: the stack on the pad at T-9 s, pulled apart, cut open (the ET's oxygen over its hydrogen, the SRB grain
//     round its bore), each part on its own; the SSME start, the SRBs, the climb; SRB separation with the 16 motors,
//     MECO, the ET falling away.
//  2. GHÉP MIR: the R-bar approach from 600 m below, the 9 m hold, contact at 3 cm/s, the two craft as one.
//  3. TRỞ VỀ: the deorbit burn tail first, the entry in its plasma with the S-turns, the glide, the flare over runway
//     15, touchdown, the drag chute, wheels stop.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {attitudeAt, EV, H0, LEVEL_T, stateAt, T0} from './flight.js';
import {STACK, SRB} from '../../scripts/crafts/shuttle-stack.mjs';
import {createShuttleStage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'ascent', view: 'pad'},
  {t: 0.4, display: 'labels'},
  {t: 1.0, display: 'exploded'},
  {t: 3.6, display: 'exploded'},
  {t: 4.2, display: 'section'},
  {t: 4.6, part: 'et'},
  {t: 7.6, part: 'srb'},
  {t: 10.6, part: 'ssme'},
  {t: 13.4, part: 'orbiter'},
  {t: 16.2, part: 'orbiter'},
  {t: 16.4, display: 'section'},
  {t: 16.6, display: 'labels'},
  {t: 16.8, view: 'ignite'},
  {t: 21.6, view: 'pad'},
  {t: 25.4, view: 'hero'},
  {t: 29.6, view: 'srbsep'},
  {t: 33.8, view: 'hero'},
  {t: 37.0, view: 'etsep'},
  {t: 42.4, seq: 'dock', view: 'rbar'},
  {t: 42.8, display: 'labels'},
  {t: 47.6, view: 'dockin'},
  {t: 52.8, view: 'docked'},
  {t: 57.4, display: 'labels'},
  {t: 57.8, seq: 'home', view: 'deorbit'},
  {t: 61.4, view: 'entry'},
  {t: 67.0, view: 'final'},
  {t: 72.2, view: 'land'},
  {t: 78.4, display: 'orbit'},
];
export const DURATION = 81.6;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Tàu con thoi', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ the sequences: tau (film seconds in) -> flight t
const kfMap = (KF) => (tau) => {
  let i = 0;
  while (i < KF.length - 2 && tau > KF[i + 1][0]) i++;
  const [a0, b0] = KF[i];
  const [a1, b1] = KF[i + 1];
  const u = Math.min(1, Math.max(0, (tau - a0) / (a1 - a0)));
  const e = u * u * (3 - 2 * u) * 0.5 + u * 0.5;
  return b0 + (b1 - b0) * e;
};
const KF_UP = [
  [0.0, T0],
  [16.8, T0],
  [17.6, -7.0],
  [20.4, -0.6], // the SSME start and the 'twang' nearly in real time
  [21.8, EV.liftoff],
  [24.0, 8],
  [25.4, 24],
  [27.0, EV.maxq],
  [28.6, 100],
  [29.8, EV.srbSep - 1.0],
  [33.2, EV.srbSep + 5], // the separation slowed down: 6 s of flight in 3.4 s
  [34.8, 330],
  [36.4, EV.meco - 6],
  [37.6, EV.meco + 4],
  [38.6, EV.etSep - 1.5],
  [41.6, EV.etSep + 14],
  [42.4, EV.etSep + 20],
];
const KF_DOCK = [
  [0, EV.dock - 3900], // ≈ 95 m below Mir on the R-bar
  [5.2, EV.hold - 420],
  [6.6, EV.hold + 300],
  [9.6, EV.dock - 3],
  [10.8, EV.dock + 4],
  [15.4, EV.dock + 400],
];
const KF_HOME = [
  [0, EV.deorbit - 20],
  [3.4, EV.deorbit + 220],
  [4.2, EV.ei + 220],
  [9.2, EV.rev1 + 120],
  [10.4, EV.taem - 40],
  [12.0, EV.hac + 20],
  [14.4, EV.td - 26],
  [17.4, EV.td + 1],
  [19.6, EV.chute + 7],
  [23.8, EV.stop],
];
export const SEQ = {
  ascent: {dur: KF_UP[KF_UP.length - 1][0], t: kfMap(KF_UP), from: T0},
  dock: {dur: KF_DOCK[KF_DOCK.length - 1][0], t: kfMap(KF_DOCK), from: KF_DOCK[0][1]},
  home: {dur: KF_HOME[KF_HOME.length - 1][0], t: kfMap(KF_HOME), from: KF_HOME[0][1]},
};
export const seqOfT = (t) => (t < SEQ.dock.from ? 'ascent' : t < SEQ.home.from ? 'dock' : 'home');
export const tauOf = (seq, t) => {
  let lo = 0;
  let hi = SEQ[seq].dur;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (SEQ[seq].t(mid) < t) lo = mid;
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

// ------------------------------------------------------------ views
// ascent: the stack frame (y up from the SRB exits, orbiter +z); from ET separation: the level frame (orbiter's middle at
// the origin, nose +x, bay +y, Mir above)
const fromPad = (P, T, h, roll = 0, sy = -24) => {
  const dx = P[0] - T[0];
  const dy = P[1] - h - T[1];
  const dz = P[2] - T[2];
  const d = Math.hypot(dx, dy, dz);
  return {tx: T[0], ty: T[1], tz: T[2], az: Math.atan2(dx, dz) / D2R, el: Math.asin(dy / d) / D2R, d, roll, sx: 0, sy};
};
const level = (x) => x.t >= LEVEL_T;
export const VIEW_FN = {
  // from the south-east across the lagoon side, the FSS behind: the camera tilts up after the climb, then rises with it
  pad: (u, x, ex = 0) => {
    const h = Math.max(0, x.h - H0);
    const hc = Math.min(h, 220);
    return fromPad([215 + 1.0 * u, 4, 150], [0, 28 + 10 * ex - 0.2 * hc, 3], hc, 0);
  },
  // low at the MLP's edge: the SRB skirts, the SSMEs, the exhaust going into the holes
  ignite: (u, x) => {
    const h = Math.max(0, x.h - H0);
    return fromPad([58 + 1.2 * u, -6, 62], [0, 11 - 0.35 * Math.min(h, 30), 5], Math.min(h, 30), 0, -20);
  },
  hero: (u, x, ex = 0) => {
    if (level(x)) return {tx: 0, ty: 0, tz: 0, az: 40 + 1.5 * u, el: 14, d: 95, roll: 0, sx: 0, sy: -24};
    const b = x.attached.srb ? -1 : 6;
    return {tx: 0, ty: (b + 56.2) / 2, tz: 3, az: 32 + 1.4 * u, el: 9, d: 140 + 18 * ex, roll: 52, sx: 0, sy: -24};
  },
  side: (u, x) => (level(x) ? {tx: 0, ty: 0, tz: 0, az: 2 + u, el: 4, d: 105, roll: 0, sx: 0, sy: -24} : {tx: 0, ty: 28, tz: 3, az: 88 + 1.0 * u, el: 4, d: 150, roll: 90, sx: 0, sy: -22}),
  base: (u, x) => (level(x) ? {tx: -16, ty: 1, tz: 0, az: -118 + 2 * u, el: 8, d: 34, roll: 0, sx: 0, sy: -24} : {tx: 0, ty: 6, tz: 6, az: 28 + 2 * u, el: -26, d: 48, roll: 40, sx: 0, sy: -24}),
  top: (u, x) => (level(x) ? {tx: 15, ty: 2, tz: 0, az: 62 + 2 * u, el: 14, d: 30, roll: 0, sx: 0, sy: -24} : {tx: 0, ty: 40, tz: 8, az: 34 + 2 * u, el: 12, d: 34, roll: 40, sx: 0, sy: -24}),
  // the set pieces
  srbsep: (u) => ({tx: 0, ty: 26, tz: 2, az: 28 + 2 * u, el: -8, d: 150 + 10 * u, roll: 58, sx: 0, sy: -24}),
  etsep: (u) => ({tx: -4, ty: -6 - 1.2 * u, tz: 0, az: 24 + 2.5 * u, el: -20, d: 125 + 6 * u, roll: 0, sx: 0, sy: -24}),
  // from below and behind the orbiter, looking up the R-bar at Mir (the crew's view through the overhead windows)
  rbar: (u, x) => {
    // the orbiter (y -8..+8) and Mir (y r..r+35) both in frame: the fov is 30°, the pair fills ~70% of the height
    const r = Math.min(400, Math.max(10, x.range));
    return {tx: 2, ty: (r + 27) / 2, tz: 0, az: 222 + 2 * u, el: -12, d: 2.3 * (r + 43), roll: 0, sx: 0, sy: -30};
  },
  dockin: (u, x) => ({tx: 7.9, ty: 5 + Math.min(20, x.range) * 0.5, tz: 0, az: 58 + 2 * u, el: 10, d: 34 + Math.min(20, x.range) * 0.6, roll: 0, sx: 0, sy: -24}),
  docked: (u) => ({tx: 6, ty: 14, tz: 0, az: 36 + 3 * u, el: 16, d: 128 - 2 * u, roll: 0, sx: 0, sy: -24}),
  deorbit: (u) => ({tx: 0, ty: 0, tz: 0, az: 64 + 2 * u, el: 12, d: 82, roll: 0, sx: 0, sy: -24}),
  entry: (u) => ({tx: 0, ty: -2, tz: 0, az: 122 + 2 * u, el: -12, d: 92, roll: 0, sx: 0, sy: -24}),
  final: (u) => ({tx: 8, ty: -4, tz: 0, az: 238 + 2.5 * u, el: 7, d: 92, roll: 0, sx: 0, sy: -24}),
  land: (u) => ({tx: -10, ty: -2, tz: 0, az: 148 + 1.2 * u, el: 5, d: 88, roll: 0, sx: 0, sy: -24}),
  // parts (the section faces −z: the cameras stay on that side for the ET and the SRBs)
  et: (u) => ({tx: 0, ty: 32, tz: 0, az: 206 + 1.5 * u, el: 6, d: 98, roll: 62, sx: 0, sy: -24}),
  srb: (u) => ({tx: -STACK.srbX, ty: 24, tz: 0, az: 196 + 1.5 * u, el: 6, d: 92, roll: 60, sx: 0, sy: -24}),
  ssme: (u) => ({tx: 0, ty: 8.5, tz: 8.5, az: 22 + 2 * u, el: -14, d: 26, roll: 30, sx: 0, sy: -24}),
  orbiter: (u) => ({tx: 0, ty: 25, tz: 9, az: 42 + 1.5 * u, el: 10, d: 74, roll: 58, sx: 0, sy: -24}),
  ods: (u) => ({tx: 0, ty: 34, tz: 11, az: 30 + 2 * u, el: 20, d: 26, roll: 40, sx: 0, sy: -24}),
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
const blend = (a, b, k) => {
  const o = {};
  for (const key in b) o[key] = key === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * k : a[key] + (b[key] - a[key]) * k;
  return o;
};
export const camBlend = (a, b, k) => {
  const o = blend(a, b, k);
  o.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * k);
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();
const CUT_INTO = new Set(['ignite', 'srbsep', 'etsep', 'rbar', 'deorbit', 'entry', 'final', 'land']);

export function cursorEvents() {
  return [];
}

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'orb:bay', part: 'orbiter', ov: true, name: 'ATLANTIS (OV-104)', sub: 'PHẦN DUY NHẤT QUAY VỀ'},
  {a: 'et:lox', part: 'et', ov: true, name: 'BÌNH NGOÀI · 765 T', sub: 'OXY + HYDRO LỎNG'},
  {a: 'srbR:frustum', part: 'srb', ov: true, name: 'HAI SRB · 590 T MỖI CHIẾC', sub: 'THUỐC RẮN · ĐỐT 2 PHÚT'},
  {a: 'orb:ssme', part: 'ssme', ov: true, name: '3 × SSME', sub: 'HYDRO + OXY TỪ BÌNH NGOÀI'},
  // ET
  {a: 'et:lox', part: 'et', sec: true, name: 'OXY LỎNG · −183 °C', sub: '629 T · BÌNH TRÊN'},
  {a: 'et:intertank', part: 'et', name: 'VÁCH LIÊN BÌNH CÓ GÂN', sub: 'NƠI GẮN HAI SRB'},
  {a: 'et:lh2', part: 'et', sec: true, name: 'HYDRO LỎNG · −253 °C', sub: '106 T · BÌNH DƯỚI, TO GẤP 2,7'},
  {a: 'et:feedline', part: 'et', name: 'ỐNG OXY Ø 43 CM', sub: 'CHẠY NGOÀI THÂN BÌNH'},
  {a: 'et:aftAttach', part: 'et', name: '2 CỬA CẤP NHIÊN LIỆU', sub: 'NỐI VÀO BỤNG ORBITER'},
  // SRB
  {a: 'srbL:joint', part: 'srb', sec: true, name: 'THUỐC RẮN PBAN', sub: 'CHÁY TỪ LÒNG RA VỎ'},
  {a: 'srbL:frustum', part: 'srb', name: 'MŨI CHỨA DÙ', sub: '3 DÙ CHÍNH Ø 41 M'},
  {a: 'srbL:skirt', part: 'srb', name: 'VÁY ĐUÔI · 4 CHỐT GIỮ', sub: 'BU LÔNG NỔ LÚC T−0'},
  {a: 'srbL:nozzle', part: 'srb', name: 'LOA PHỤT XOAY ±8°', sub: 'LÁI CẢ CHỒNG PHÓNG'},
  // SSME
  {a: 'orb:ssme', part: 'ssme', name: 'SSME · 2,18 MN', sub: 'GA 67–104 %'},
  {a: 'orb:oms', part: 'ssme', name: '2 ĐỘNG CƠ OMS', sub: '26,7 KN · ĐỐT TRÊN QUỸ ĐẠO'},
  // orbiter
  {a: 'orb:cockpit', part: 'orbiter', name: 'BUỒNG LÁI 2 TẦNG', sub: '7 GHẾ LÚC PHÓNG'},
  {a: 'orb:bay', part: 'orbiter', name: 'KHOANG HÀNG 18,3 M', sub: 'SPACELAB + CỔNG ODS'},
  {a: 'orb:wing', part: 'orbiter', name: 'CÁNH TAM GIÁC', sub: 'LƯỢN KHI TRỞ VỀ'},
  {a: 'orb:tail', part: 'orbiter', name: 'ĐUÔI ĐỨNG', sub: 'BÁNH LÁI = PHANH KHÍ'},
  // dock
  {a: 'mir:core', part: 'mir', name: 'TRẠM MIR', sub: '6 MODULE · 390 KM', views: ['rbar', 'docked']},
  {a: 'mir:kristall', part: 'mir', name: 'MODULE KRISTALL', sub: 'CỔNG APAS Ở ĐẦU', views: ['dockin', 'docked']},
  {a: 'orb:ods', part: 'orbiter', name: 'CỔNG ODS', sub: 'TIẾN 3 CM/S', views: ['dockin']},
  {a: 'orb:spacelab', part: 'orbiter', name: 'SPACELAB', sub: 'PHÒNG THÍ NGHIỆM SINH HỌC', views: ['docked']},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  const G = st.veh.parts;
  const vis = (part) => (part === 'mir' ? G.mir.visible : part === 'srb' ? G.srbL.visible : part === 'et' ? G.et.visible : true);
  return (o, focus, sec, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => {
      if (focus) return l.part === focus && !l.ov && !l.views && (!l.sec || sec > 0.5);
      if (l.views) return l.views.includes(view);
      return l.ov && ['pad', 'hero'].includes(view);
    })
      .filter((l) => vis(l.part) && st.veh.anchors[l.a])
      .map((l) => {
        st.veh.anchors[l.a].getWorldPosition(wp);
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter((x) => x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 120 && x.at[1] < 740);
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

// ------------------------------------------------------------ the vehicle's state from the flight and the display
export function vehicleState(x, d) {
  const att = attitudeAt(x.t);
  return {...x, ...att, clock: d.clock ?? x.t, section: d.section, explode: d.explode, focus: d.focus, focusK: d.focusK};
}
export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  return (s) => {
    ui.update({
      flight: s.flight,
      seq: s.seq,
      focus: s.focus,
      view: s.view,
      display: s.display,
      paused: s.paused ?? false,
      speed: s.speed ?? 1,
      speedK: s.speedK ?? 0.3,
      callouts: labels(s.labels, s.focus, s.section ?? 0, s.view),
      cursor: s.cursor,
    });
  };
}
export const camAt = (t, x, ex, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const cur = VIEW_FN[VIEWS[i][1]](t - VIEWS[i][0], x, ex);
  let o = cur;
  if (i > 0 && !CUT_INTO.has(VIEWS[i][1])) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.25, t);
    if (k < 1) o = camBlend(VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0], x, ex), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 10 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export const vAt = (t) => stateAt(t).v;
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createShuttleStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true, vAt});
    const frame = makeConsoleFrame(ui, st);
    window.STS = st;
    return {
      resize,
      render(t) {
        const {seq, tau} = seqAt(t);
        const x = stateAt(SEQ[seq].t(tau));
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const ex = easedDisplay('exploded', t, 0.9);
        const sec = easedDisplay('section', t, 0.9);
        const cam = camAt(t, x, ex, disp.orbit);
        st.frame(vehicleState(x, {clock: t, section: sec, explode: ex, focus: focus || pf, focusK: fk}), {...cam, az: cam.az * D2R, el: cam.el * D2R, roll: cam.roll * D2R});
        const [vt0, view] = viewAt(t);
        frame({flight: x, seq, focus, view, display: disp, section: sec, labels: easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t), cursor: NO_CURSOR});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, SRB};
