// SATURN V AS-506 (Apollo 11), the film: the rocket (rocket.js) on LC-39A (pad.js) in its studio (stage.js) under the
// console (console.js). Two sequences on one clock (flight t, seconds from range zero), a pure function of film t:
//  1. LÊN QUỸ ĐẠO: the stack on the pad at T-9 s, pulled apart, cut open stage by stage (the S-IC's kerosene under its
//     oxygen and the five tunnels, the S-II's one ellipsoid and the common bulkhead, Eagle folded in the SLA, Columbia
//     under its cover); the 1-2-2 start, the hold-down release, the climb; staging with the retros and the ullage
//     motors, the ring sliding past five burning J-2, the tower leaving, the S-II falling back, the S-IVB to orbit.
//  2. TỚI MẶT TRĂNG: the TLI burn, the SLA panels opening, Columbia backing out, turning round, docking with Eagle and
//     pulling it out.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {EV, H0, stateAt, T0} from './flight.js';
import {SV} from '../../scripts/crafts/saturn-v.mjs';
import {createSaturnStage, PAD_LIFT} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'ascent', view: 'pad'},
  {t: 0.4, display: 'labels'},
  {t: 1.0, display: 'exploded'},
  {t: 3.6, display: 'exploded'},
  {t: 4.4, display: 'section'},
  {t: 4.8, part: 'sic'},
  {t: 7.7, part: 'sii'},
  {t: 10.6, part: 'lm'},
  {t: 13.5, part: 'csm'},
  {t: 16.2, part: 'csm'},
  {t: 16.4, display: 'section'},
  {t: 16.6, display: 'labels'},
  {t: 16.8, view: 'ignite'},
  {t: 21.8, view: 'pad'},
  {t: 26.4, view: 'hero'},
  {t: 30.3, view: 'stage1'},
  {t: 34.6, view: 'ring'},
  {t: 37.6, view: 'top'},
  {t: 41.0, view: 'stage2'},
  {t: 45.0, view: 'hero'},
  {t: 47.0, seq: 'tli', view: 'aft'},
  {t: 51.0, display: 'labels'},
  {t: 51.4, view: 'sla'},
  {t: 54.4, view: 'flip'},
  {t: 59.8, view: 'dock'},
  {t: 62.4, view: 'ext'},
  {t: 63.0, display: 'orbit'},
];
export const DURATION = 67.4;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Saturn V', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ the two sequences: tau (film seconds in) -> flight t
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
  [17.8, -6.7],
  [20.6, -1.0], // the 1-2-2 start nearly in real time
  [22.0, EV.liftoff],
  [24.8, 9], // the first 9 s (the yaw away from the tower) take 2.8 s
  [26.4, 32],
  [28.0, EV.maxq],
  [29.4, 132],
  [30.6, EV.oeco - 0.2],
  [33.6, EV.sicSep + 3.4], // staging slowed down: 4 s of flight in 3 s
  [34.8, 189],
  [36.6, EV.ring + 2.4],
  [37.8, EV.les - 0.4],
  [39.6, EV.les + 2.6],
  [40.8, 520],
  [41.8, EV.siiSep - 0.4],
  [44.2, EV.sivbIgn + 2.6],
  [46.0, 690],
  [47.0, EV.orbit + 5],
];
const KF_OUT = [
  [0, EV.orbit + 5],
  [1.0, EV.tli - 4],
  [4.2, EV.tliOff + 2],
  [4.8, EV.csmSep - 1],
  [7.4, EV.csmSep + 40],
  [10.2, EV.csmSep + 150],
  [12.6, EV.csmSep + 230],
  [15.0, EV.dock + 4],
  [15.8, EV.lmExt - 4],
  [20.4, EV.lmExt + 200],
];
export const SEQ = {
  ascent: {dur: KF_UP[KF_UP.length - 1][0], t: kfMap(KF_UP), from: T0},
  tli: {dur: KF_OUT[KF_OUT.length - 1][0], t: kfMap(KF_OUT), from: EV.orbit + 5},
};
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

// ------------------------------------------------------------ views: target in the rocket frame, roll tips the stack across the frame
/** what is still flying together, bottom and top in metres, for the framing views */
export const stackSpan = (x, ex = 0) => {
  const a = x.attached;
  if (!a.sla) return [SV.sivb.j2gimbal - 4, 128];
  const bottom = a.sic ? -2 : a.sii ? 43 : SV.sivb.j2gimbal - 3.6;
  const top = (a.les ? SV.H : SV.cm.apex + 0.6) + 44 * ex;
  return [bottom, top];
};
/** a camera fixed in the pad frame (P, metres from the ML deck centre) looking at T in the rocket frame */
const fromPad = (P, T, h, roll = 0, sy = -24) => {
  const dx = P[0] - T[0];
  const dy = P[1] + PAD_LIFT - h - T[1];
  const dz = P[2] - T[2];
  const d = Math.hypot(dx, dy, dz);
  return {tx: T[0], ty: T[1], tz: T[2], az: Math.atan2(dx, dz) / D2R, el: Math.asin(dy / d) / D2R, d, roll, sx: 0, sy};
};
export const VIEW_FN = {
  // on the ground, from the south-east (the LUT stands north): the camera tilts up after the climb; past 200 m it rises
  // with the rocket (a long lens following)
  pad: (u, x, ex = 0) => {
    const h = Math.max(0, x.h - H0);
    const hc = Math.min(h, 200);
    return fromPad([-210 + 1.2 * u, -22, 300], [0, 56 + 20 * ex - 0.25 * hc, 0], hc, 0);
  },
  // low at the edge of the hardstand: the base, the hold-down arms, the exhaust leaving the trench
  ignite: (u, x) => {
    const h = Math.max(0, x.h - H0);
    return fromPad([-120 + 1.2 * u, -14, 150], [0, 20 - 0.4 * Math.min(h, 30), 0], Math.min(h, 30), 0, -20);
  },
  hero: (u, x, ex = 0) => {
    const [b, tp] = stackSpan(x, ex);
    return {tx: 0, ty: (b + tp) / 2, tz: 0, az: 24 + 1.4 * u, el: 9, d: (tp - b) * 1.4 + 10 + 8 * ex, roll: 57, sx: 0, sy: -24};
  },
  side: (u, x) => {
    const [b, tp] = stackSpan(x);
    return {tx: 0, ty: (b + tp) / 2, tz: 0, az: 8 + 1.0 * u, el: 4, d: (tp - b) * 1.7 + 12, roll: 90, sx: 0, sy: -22};
  },
  base: (u, x) => {
    const [b] = stackSpan(x);
    return {tx: 0, ty: b + 6, tz: 0, az: 34 + 2 * u, el: -28, d: x.attached.sic ? 60 : 26, roll: 40, sx: 0, sy: -24};
  },
  top: (u, x) => {
    const [, tp] = stackSpan(x);
    return {tx: 0, ty: tp - 9, tz: 0, az: 26 + 2 * u, el: 12, d: 44, roll: 52, sx: 0, sy: -24};
  },
  // the flight's set pieces
  stage1: (u) => ({tx: 0, ty: 40, tz: 0, az: 30 + 2 * u, el: -6, d: 92 + 6 * u, roll: 60, sx: 0, sy: -24}),
  ring: (u) => ({tx: 0, ty: 43.5, tz: 0, az: 38 + 3 * u, el: -14, d: 46, roll: 58, sx: 0, sy: -24}),
  stage2: (u) => ({tx: 0, ty: 72, tz: 0, az: 28 + 2 * u, el: -4, d: 70 + 5 * u, roll: 58, sx: 0, sy: -24}),
  aft: (u) => ({tx: 0, ty: 76, tz: 0, az: 42 + 2 * u, el: -16, d: 46, roll: 50, sx: 0, sy: -24}),
  sla: (u) => ({tx: 0, ty: 96, tz: 0, az: 34 + 2 * u, el: 10, d: 50, roll: 40, sx: 0, sy: -24}),
  flip: (u) => ({tx: 0, ty: 107, tz: 0, az: 64 + 2 * u, el: 8, d: 160 - 2 * u, roll: 52, sx: 0, sy: -10}),
  dock: (u) => ({tx: 0, ty: 93, tz: 0, az: 70 + 2 * u, el: 8, d: 40, roll: 16, sx: 0, sy: -24}),
  ext: (u, x) => ({tx: 0, ty: 92 + 0.378 * x.sinceExt, tz: 0, az: 74 + 3 * u, el: 12, d: 46 + 0.1 * x.sinceExt, roll: 20, sx: 0, sy: -24}),
  // parts (the section faces +z: the cameras stay on that side)
  sic: (u) => ({tx: 0, ty: 22, tz: 0, az: -24 + 1.5 * u, el: 6, d: 92, roll: 62, sx: 0, sy: -24}),
  sii: (u) => ({tx: 0, ty: 57, tz: 0, az: -22 + 1.5 * u, el: 6, d: 62, roll: 60, sx: 0, sy: -24}),
  sivb: (u) => ({tx: 0, ty: 79, tz: 0, az: -22 + 2 * u, el: 8, d: 40, roll: 58, sx: 0, sy: -24}),
  lm: (u) => ({tx: 0, ty: 89.0, tz: 0, az: -24 + 2 * u, el: 10, d: 25, roll: 40, sx: 0, sy: -24}),
  csm: (u) => ({tx: 0, ty: 99, tz: 0, az: -26 + 2 * u, el: 10, d: 30, roll: 48, sx: 0, sy: -24}),
  les: (u) => ({tx: 0, ty: 105, tz: 0, az: -26 + 2 * u, el: 12, d: 22, roll: 52, sx: 0, sy: -24}),
};
// on the pad the parts are framed with the stack pulled apart: the targets move up with the explode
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
// cuts, not moves, into these (a move would sweep across kilometres or through the ground)
const CUT_INTO = new Set(['ignite', 'stage1', 'ring', 'stage2', 'aft']);

// ------------------------------------------------------------ the operator's pointer (live page tour only)
const REST = [[820, 470], [740, 420], [900, 520], [800, 380]];
export function cursorEvents() {
  const EVs = SCRIPT.filter((e) => e.t > 0).flatMap((e) => {
    const out = [];
    if (e.seq) out.push({t: e.t, key: e.seq});
    if (e.view && ['hero', 'side', 'base', 'top'].includes(e.view)) out.push({t: e.t + (e.seq ? 0.35 : 0), key: e.view});
    if (e.display) out.push({t: e.t, key: e.display});
    if (e.part) out.push({t: e.t, key: e.part});
    return out;
  });
  EVs.sort((a, b) => a.t - b.t);
  for (let i = 1; i < EVs.length; i++) if (EVs[i].t < EVs[i - 1].t + 0.35) EVs[i].t = EVs[i - 1].t + 0.35;
  return EVs;
}

// ------------------------------------------------------------ labels
const LBL = [
  // the overview (no part isolated)
  {a: 'sic', part: 'sic', ov: true, name: 'S-IC · 5 × F-1', sub: 'DẦU HOẢ + OXY LỎNG'},
  {a: 'sii', part: 'sii', ov: true, name: 'S-II · 5 × J-2', sub: 'HYDRO + OXY LỎNG'},
  {a: 'sivb', part: 'sivb', ov: true, name: 'S-IVB · 1 × J-2', sub: 'ĐỐT HAI LẦN'},
  {a: 'sla', part: 'lm', ov: true, name: 'SLA · EAGLE BÊN TRONG', sub: 'TÀU ĐỔ BỘ GẬP CÀNG'},
  {a: 'les', part: 'les', ov: true, name: 'THÁP THOÁT HIỂM', sub: '654 KN · 10,2 M'},
  // S-IC
  {a: 'sicLox', part: 'sic', sec: true, name: 'BÌNH OXY LỎNG', sub: '1.499 T · −183 °C'},
  {a: 'rp1', part: 'sic', sec: true, name: 'BÌNH DẦU HOẢ RP-1', sub: '646 T · Ở DƯỚI BÌNH OXY'},
  {a: 'tunnel', part: 'sic', sec: true, name: '5 ỐNG OXY XUYÊN BÌNH DẦU', sub: 'MỖI ỐNG ĐI TỚI MỘT F-1'},
  {a: 'f1', part: 'sic', name: 'F-1 · 6,77 MN', sub: 'MIỆNG LOA ≈ 3,7 M'},
  {a: 'fin', part: 'sic', name: '4 CÁNH ỔN ĐỊNH', sub: 'TRÊN 4 VỎ BỌC ĐỘNG CƠ'},
  // S-II
  {a: 'siiLh2', part: 'sii', sec: true, name: 'BÌNH HYDRO LỎNG', sub: '71,7 T · −253 °C'},
  {a: 'bulk', part: 'sii', sec: true, name: 'VÁCH CHUNG CÁCH NHIỆT', sub: 'TỔ ONG · CHÊNH 70 °C'},
  {a: 'siiLox', part: 'sii', sec: true, name: 'BÌNH OXY BẦU DỤC 10 M', sub: '371,5 T'},
  {a: 'j2', part: 'sii', name: '5 × J-2 · 1.023 KN', sub: 'TRONG VÀNH NỐI'},
  {a: 'ullage', part: 'sii', name: '4 TÊN LỬA DỒN THUỐC', sub: 'ÉP THUỐC XUỐNG ĐÁY BÌNH'},
  {a: 'ist2', part: 'sii', name: '4 TÊN LỬA LÙI', sub: '155 KN · 1,52 S'},
  // S-IVB
  {a: 'sivbLh2', part: 'sivb', sec: true, name: 'HYDRO LỎNG', sub: '19,8 T · BÌNH TRÊN'},
  {a: 'sivbLox', part: 'sivb', sec: true, name: 'OXY LỎNG DƯỚI VÁCH CHUNG', sub: '87,3 T'},
  {a: 'j24', part: 'sivb', name: 'J-2 · 901 KN', sub: 'ĐỐT 147 S RỒI 347 S'},
  {a: 'iu', part: 'sivb', name: 'VÀNH THIẾT BỊ IU', sub: 'MÁY TÍNH · BỆ QUÁN TÍNH ST-124'},
  {a: 'aps', part: 'sivb', name: '2 MÔ-ĐUN APS', sub: 'GIỮ TƯ THẾ KHI BAY TRÔI'},
  // LM
  {a: 'lm', part: 'lm', name: 'LM-5 EAGLE · 15,1 T', sub: 'GẬP CÀNG, ĐỨNG THẲNG', views: ['sla', 'dock', 'ext']},
  {a: 'sla', part: 'lm', name: 'SLA 8,53 M', sub: '4 TẤM TRÊN MỞ RA', views: ['sla']},
  // CSM
  {a: 'cm', part: 'csm', name: 'KHOANG CHỈ HUY COLUMBIA', sub: '5,6 T · BA NGƯỜI', views: ['flip', 'dock']},
  {a: 'csm', part: 'csm', name: 'MÔ-ĐUN PHỤC VỤ', sub: '23,2 T · SPS 91 KN', views: ['flip']},
  // LES
  {a: 'les', part: 'les', name: 'ĐỘNG CƠ THOÁT HIỂM', sub: '654 KN · 4 MIỆNG XẢ'},
  {a: 'lesTower', part: 'les', name: 'THÁP GIÀN', sub: 'TỰ BỎ ĐI Ở GIÂY 197,9'},
  {a: 'bpc', part: 'les', name: 'TẤM CHE BPC', sub: 'BỌC KHOANG CHỈ HUY'},
];
const OWN = {sla: 'sla', lm: 'lm', sps: 'csm', cm: 'csm', csm: 'csm'};
const wp = new THREE.Vector3();
export function makeLabels(st) {
  return (o, focus, sec, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => {
      if (focus) return l.part === focus && !l.ov && (!l.sec || sec > 0.5);
      if (l.views) return l.views.includes(view);
      return l.ov && ['pad', 'hero'].includes(view);
    })
      .filter((l) => {
        const g = st.rocket.parts[OWN[l.a] ?? l.part];
        return g && g.visible;
      })
      .map((l) => {
        st.rocket.anchors[l.a].getWorldPosition(wp);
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

// ------------------------------------------------------------ the rocket's state from the flight and the display
export function rocketState(x, d) {
  // the F-1 plumes balloon as the air thins (the famous wide base of the flame above ~40 km)
  const widen = 1 + 1.6 * (1 - Math.exp(-Math.max(0, x.h - 2000) / 22000));
  return {...x, widen, clock: d.clock ?? x.t, section: d.section, explode: d.explode, focus: d.focus, focusK: d.focusK};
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
/** the speed curve for the console's chart: the corrected model, so it passes through the published marks */
export const vAt = (t) => stateAt(t).v;
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createSaturnStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true, vAt});
    const frame = makeConsoleFrame(ui, st);
    window.SV = st;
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
        st.frame(rocketState(x, {clock: t, section: sec, explode: ex, focus: focus || pf, focusK: fk}), {...cam, az: cam.az * D2R, el: cam.el * D2R, roll: cam.roll * D2R});
        const [vt0, view] = viewAt(t);
        frame({flight: x, seq, focus, view, display: disp, section: sec, labels: easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t), cursor: NO_CURSOR});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
