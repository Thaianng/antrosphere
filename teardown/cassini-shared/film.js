// CASSINI-HUYGENS, the film. Three acts on two clocks, a pure function of t:
//  1. Saturn Orbit Insertion, 1 July 2004: the HGA turns forward as a dust shield, the craft crosses the ring plane,
//     the engine cover folds back, ME-A burns 96 minutes (cut open: the tanks drain), the cover closes.
//  2. The subsystems: the 4 m dish, the remote sensing pallet, an RTG cut open, the 11 m magnetometer boom, Huygens,
//     the exploded set.
//  3. Huygens: the springs push it off (0.33 m/s, 7.5 rpm), 20 days later it hits Titan's air at 6 km/s, the pilot
//     chute pulls the back cover, the 8.3 m main opens, the shield drops, the 3 m stabiliser takes over, two and a half
//     hours through the orange haze, the lamp at 700 m, touchdown at 4.7 m/s.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {HUY, huygensAt, soiAt} from './mission.js';
import {createCassiniStage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'soi', view: 'hero'},
  {t: 0.4, display: 'labels'},
  {t: 2.0, view: 'engines'},
  {t: 4.4, view: 'tanks'},
  {t: 4.6, display: 'section'},
  {t: 8.4, display: 'section'},
  {t: 8.6, view: 'burn'},
  {t: 12.4, view: 'wide'},
  {t: 15.0, part: 'hga'},
  {t: 17.6, part: 'sci'},
  {t: 20.2, part: 'rtg'},
  {t: 20.8, display: 'section'},
  {t: 23.2, display: 'section'},
  {t: 23.6, part: 'mag'},
  {t: 26.4, part: 'probe'},
  {t: 29.0, part: 'probe'},
  {t: 29.2, display: 'exploded'},
  {t: 32.0, display: 'exploded'},
  {t: 33.0, seq: 'huy', view: 'release'},
  {t: 36.0, view: 'entry'},
  {t: 38.8, view: 'chutes'},
  {t: 42.4, view: 'stab'},
  {t: 44.6, view: 'haze'},
  {t: 47.4, view: 'land'},
  {t: 50.2, view: 'surface'},
];
export const DURATION = 54;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'CASSINI–HUYGENS', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ the two clocks: tau (film seconds in) -> mission clock
// keyframes [tau, clock], linear between (the clock's own pace changes at each key)
const piece = (K) => (tau) => {
  const x = Math.min(K[K.length - 1][0], Math.max(0, tau));
  let i = 0;
  while (i < K.length - 2 && x > K[i + 1][0]) i++;
  const [a0, c0] = K[i];
  const [a1, c1] = K[i + 1];
  return c0 + ((c1 - c0) * (x - a0)) / (a1 - a0);
};
// SOI: minutes SCET after 00:00 on 1 July 2004
const KF_SOI = [[0, 40], [1.0, 47], [2.0, 58], [3.0, 66], [3.6, 72], [9.0, 168], [10.0, 176], [11.4, 184], [12.4, 190]];
// Huygens: seconds from t0 (pilot chute, 09:10:21 UTC 14 Jan 2005)
const KF_HUY = [[0, HUY.sep - 4], [2.4, HUY.sep + 18], [2.99, HUY.sep + 60], [3.0, -330], [3.8, -140], [5.0, -40], [5.6, -12], [6.0, 0], [7.4, 4], [8.8, 40], [9.6, 860], [11.2, 912], [14.6, 8650], [16.4, 8874], [17.6, 8910], [20, HUY.lose]];
export const SEQ = {
  soi: {dur: KF_SOI[KF_SOI.length - 1][0], m: piece(KF_SOI)},
  huy: {dur: KF_HUY[KF_HUY.length - 1][0], m: piece(KF_HUY)},
};
/** the tau that reaches clock value c in sequence k (for the live page after a scrub) */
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

// ------------------------------------------------------------ views (target in the craft frame; Titan views in the probe frame)
export const TITAN_VIEWS = new Set(['entry', 'chutes', 'stab', 'haze', 'land', 'surface']);
export const VIEW_FN = {
  hero: (u) => ({tx: -0.6, ty: 0.1, tz: 0, az: 34 + 2.2 * u, el: 14, d: 25, sx: 0, sy: -24}),
  wide: (u) => ({tx: -4.4, ty: 0.6, tz: -0.8, az: 26 + 1.4 * u, el: 16, d: 31, sx: 0, sy: -26}),
  under: (u) => ({tx: -0.4, ty: -0.8, tz: 0, az: 40 + 2 * u, el: -34, d: 21, sx: 0, sy: -24}),
  top: (u) => ({tx: -0.4, ty: 0.4, tz: 0, az: 20 + 2 * u, el: 66, d: 23, sx: 0, sy: -24}),
  engines: (u) => ({tx: 0, ty: -2.7, tz: 0, az: 32 + 3 * u, el: -14, d: 10.5, sx: 0, sy: -24}),
  tanks: (u) => ({tx: 0, ty: -0.5, tz: 0, az: 22 + 2.4 * u, el: 4, d: 18, sx: 0, sy: -24}),
  burn: (u) => ({tx: -0.3, ty: -0.6, tz: 0, az: 48 + 2.2 * u, el: -6, d: 25, sx: 0, sy: -24}),
  release: (u) => ({tx: 0.3, ty: -0.7, tz: -3.4, az: -128 + 3 * u, el: 12, d: 16, sx: 0, sy: -24}),
  // subsystem close-ups
  hga: (u) => ({tx: 0, ty: 2.5, tz: 0, az: 26 + 2.5 * u, el: 30, d: 15, sx: 0, sy: -24}),
  bus: (u) => ({tx: 0, ty: 0.2, tz: 0, az: 24 + 3 * u, el: 12, d: 11, sx: 0, sy: -24}),
  eng: (u) => ({tx: 0, ty: -2.7, tz: 0, az: 32 + 3 * u, el: -14, d: 10.5, sx: 0, sy: -24}),
  rtg: (u) => ({tx: -1.5, ty: -2.25, tz: 0.2, az: 8 + 3 * u, el: 10, d: 6.2, sx: 0, sy: -24}),
  sci: (u) => ({tx: 0.2, ty: 0.4, tz: 1.0, az: 18 + 3 * u, el: 12, d: 10.5, sx: 0, sy: -24}),
  mag: (u) => ({tx: -5.6, ty: 1.4, tz: -0.4, az: 24 + 1.6 * u, el: 14, d: 31, sx: 0, sy: -24}),
  probe: (u) => ({tx: 0.2, ty: -0.85, tz: -1.9, az: -150 + 2.5 * u, el: 10, d: 9, sx: 0, sy: -24}),
  // Titan, probe frame (descent-module centre at the origin)
  entry: (u) => ({tx: 0, ty: 1.2, tz: 0, az: 30 + 4 * u, el: -7, d: 12, sx: 0, sy: -20}),
  chutes: (u) => ({tx: 0, ty: 12, tz: 0, az: 40 + 2 * u, el: -14, d: 62, sx: 0, sy: -20}),
  stab: (u) => ({tx: 0, ty: 6.2, tz: 0, az: 60 + 3 * u, el: -10, d: 31, sx: 0, sy: -20}),
  haze: (u) => ({tx: 0, ty: 5.4, tz: 0, az: 80 + 5 * u, el: -16, d: 27, sx: 0, sy: -20}),
  land: (u) => ({tx: 0, ty: 0.2, tz: 0, az: 18 + 3 * u, el: 2, d: 7.5, sx: 0, sy: -20}),
  surface: (u) => ({tx: 0, ty: -0.05, tz: 0, az: 40 + 2.5 * u, el: 8, d: 4.4, sx: 0, sy: -20}),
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
export const camAt = (t, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const cur = VIEW_FN[VIEWS[i][1]](t - VIEWS[i][0]);
  let o = cur;
  // the cut into Titan is a cut, not a move (the two frames are different places)
  if (i > 0 && TITAN_VIEWS.has(VIEWS[i][1]) === TITAN_VIEWS.has(VIEWS[i - 1][1])) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0]), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ the auto tour's pointer (live page only)
const REST = [[820, 470], [740, 420], [900, 520], [800, 380]];
export function cursorEvents() {
  const EV = SCRIPT.filter((e) => e.t > 0).flatMap((e) => {
    const out = [];
    if (e.seq) out.push({t: e.t, key: e.seq});
    if (e.view && !TITAN_VIEWS.has(e.view) && !['engines', 'tanks', 'burn', 'release'].includes(e.view)) out.push({t: e.t + (e.seq ? 0.35 : 0), key: e.view});
    if (e.display) out.push({t: e.t, key: e.display});
    if (e.part) out.push({t: e.t, key: e.part});
    return out;
  });
  EV.sort((a, b) => a.t - b.t);
  for (let i = 1; i < EV.length; i++) if (EV[i].t < EV[i - 1].t + 0.35) EV[i].t = EV[i - 1].t + 0.35;
  return EV;
}
export function makeCursor(ui) {
  const EV = cursorEvents()
    .filter((e) => ui.spots[e.key])
    .map((e) => ({t: e.t, spot: ui.spots[e.key]}));
  const WP = [[0, 900, 600]];
  EV.forEach((e, i) => {
    WP.push([e.t - 0.16, ...e.spot], [e.t + 0.22, ...e.spot]);
    WP.push([e.t + 1.4, ...REST[i % REST.length]]);
  });
  WP.sort((a, b) => a[0] - b[0]);
  return (t) => {
    let i = 0;
    while (i < WP.length - 2 && t > WP[i + 1][0]) i++;
    const [t0, x0, y0] = WP[i];
    const [t1, x1, y1] = WP[i + 1];
    const k = ss(t0, t1, t);
    const len = Math.hypot(x1 - x0, y1 - y0);
    const bow = Math.sin(Math.PI * k) * Math.min(24, len * 0.07);
    let press = false;
    let ring = 0;
    let rx = 0;
    let ry = 0;
    for (const e of EV) {
      if (t >= e.t - 0.07 && t < e.t + 0.09) press = true;
      if (t >= e.t && t < e.t + 0.55) {
        ring = 1 - (t - e.t) / 0.55;
        [rx, ry] = e.spot;
      }
    }
    return {x: x0 + (x1 - x0) * k + (len ? (-(y1 - y0) / len) * bow : 0), y: y0 + (y1 - y0) * k + (len ? ((x1 - x0) / len) * bow : 0), press, ring, ringX: rx, ringY: ry};
  };
}

// ------------------------------------------------------------ labels: by focus, or by the view when nothing is isolated
const LBL = [
  {a: 'hga', part: 'hga', name: 'ĂNG-TEN CHẢO 4 M', sub: 'KHIÊN CHẮN BỤI KHI XUYÊN VÀNH', views: ['hero', 'wide', 'top']},
  {a: 'feed', part: 'hga', name: 'GƯƠNG PHỤ + LGA1', sub: 'CASSEGRAIN'},
  {a: 'bus', part: 'bus', name: '12 KHOANG ĐIỆN TỬ', sub: 'MÁY TÍNH · RADIO · BỘ GHI', views: ['hero']},
  {a: 'tank', part: 'bus', name: 'BÌNH NTO (CHẤT OXY HOÁ)', sub: '1,39 M³ · MỨC: MÔ HÌNH', views: ['tanks']},
  {a: 'tank2', part: 'bus', name: 'BÌNH MMH (NHIÊN LIỆU)', sub: '1,39 M³ · MỨC: MÔ HÌNH', views: ['tanks']},
  {a: 'eng', part: 'eng', name: 'ĐỘNG CƠ CHÍNH ME-A', sub: '445 N · ĐỐT CẢ 183 LẦN', views: ['engines', 'tanks', 'burn']},
  {a: 'cover', part: 'eng', name: 'NẮP CHE KIỂU MUI XE NÔI', sub: 'GẬP RA TRƯỚC KHI ĐỐT', views: ['engines']},
  {a: 'rcs', part: 'eng', name: '16 ĐẦU PHUN RCS', sub: 'HYDRAZINE · ~1 N', views: ['engines']},
  {a: 'rtg', part: 'rtg', name: 'PIN GPHS-RTG', sub: '18 KHỐI PU-238 MỖI PIN', views: ['hero', 'under']},
  {a: 'rsp', part: 'sci', name: 'BỆ CẢM BIẾN TỪ XA', sub: 'ISS · VIMS · CIRS · UVIS', views: ['hero']},
  {a: 'cda', part: 'sci', name: 'MÁY PHÂN TÍCH BỤI CDA', sub: 'TRỐNG XOAY 0,8 M'},
  {a: 'fpp', part: 'sci', name: 'BỆ HẠT VÀ TRƯỜNG', sub: 'CAPS · MIMI · INMS'},
  {a: 'mag', part: 'mag', name: 'CẦN TỪ KẾ 11 M', sub: 'FGM Ở 5,5 M · V/SHM Ở ĐẦU', views: ['wide']},
  {a: 'rpws', part: 'mag', name: '3 ĂNG-TEN RPWS 10 M', sub: 'NGHE SÓNG PLASMA', views: ['wide']},
  {a: 'huy', part: 'probe', name: 'HUYGENS (ESA)', sub: 'KHIÊN 2,7 M · 318 KG', views: ['hero', 'release']},
  {a: 'mainA', part: 'titan', name: 'DÙ CHÍNH 8,30 M', sub: 'DISK-GAP-BAND · 15 PHÚT', views: ['chutes']},
  {a: 'stabA', part: 'titan', name: 'DÙ ỔN ĐỊNH 3,03 M', sub: '2 GIỜ 13 PHÚT CÒN LẠI', views: ['stab', 'haze']},
  {a: 'dmA', part: 'titan', name: 'MODULE XUỐNG 1,3 M', sub: '6 THIẾT BỊ ĐO', views: ['stab', 'haze', 'land']},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  return (o, focus, view, hideTitan) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)) && !(hideTitan && l.part === 'titan'))
      .map((l) => {
        st.craft.anchors[l.a].getWorldPosition(wp);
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
    stack(Lc, 336, 210);
    stack(Rc, 1082, 210);
    return out;
  };
}

// ------------------------------------------------------------ the craft's state from the clocks and the display
/** x: soiAt or huygensAt; seq; d: display {T, section, explode, focus, focusK}; view (for Titan framing) */
export function craftState(seq, x, d, view) {
  const titan = seq === 'huy' && x.s >= HUY.entry - 120;
  const base = {section: titan ? 0 : d.section, explode: titan ? 0 : d.explode, focus: titan ? null : d.focus, focusK: d.focusK, clock: d.T};
  if (seq === 'soi')
    return {...base, mode: 'orbiter', cover: x.cover, burn: x.k, fillNTO: x.fillNTO, fillMMH: x.fillMMH, probe: {sepS: -1}, titanK: 0, alt: 1e9};
  // Huygens: the orbiter holds its post-SOI pose (cover closed, levels after the burn)
  const after = soiAt(400);
  const spinA = x.sepS >= 0 && !titan ? x.sepS * ((HUY.sedRpm * 2 * Math.PI) / 60) : d.T * 0.5;
  const probe = {
    sepS: titan ? 0 : x.sepS,
    backCover: x.backCover,
    pilot: x.pilot,
    main: x.main,
    mainGone: x.mainGone,
    shield: x.shield,
    stab: x.stab,
    heat: x.heat,
    spinA,
    landS: x.s - HUY.land,
    lamp: x.s >= 8745 && x.s < HUY.lose ? 1 : 0,
  };
  return {
    ...base,
    mode: titan ? 'titan' : 'orbiter',
    cover: 0,
    burn: 0,
    fillNTO: after.fillNTO,
    fillMMH: after.fillMMH,
    probe,
    titanK: titan ? 1 : 0,
    alt: titan ? x.h : 1e9,
    moteK: titan && !x.landed ? 1 : 0,
    moteOff: d.T * (x.s < 0 ? 1.6 : 0.35),
    shadowExt: view === 'chutes' ? 18 : view === 'stab' ? 9 : titan ? 3.5 : 7.5,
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
      callouts: labels(s.labels, s.focus, s.view, s.hideTitan),
      cursor: s.cursor,
    });
  };
}

export const missionAt = (seq, c) => (seq === 'soi' ? soiAt(c) : huygensAt(c));

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createCassiniStage({canvas});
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
        const cam = camAt(t, disp.orbit);
        const [vt0, view] = viewAt(t);
        st.frame(craftState(seq, x, {T: t, section: easedDisplay('section', t, 0.9), explode: easedDisplay('exploded', t, 0.9), focus: focus || pf, focusK: fk}, view), {...cam, az: cam.az * D2R, el: cam.el * D2R});
        // labels: the film's toggle, eased in after each new view; Titan labels ride the Titan views
        const lab = TITAN_VIEWS.has(view) ? ss(vt0 + 0.8, vt0 + 1.4, t) * (1 - ss(vt0 + 2.6, vt0 + 3.0, t)) : easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
