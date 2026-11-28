// VOYAGER, the film (either craft, from the profile): the craft (craft.js) in its studio (stage.js) under the console (console.js). The operator
// plays the first hours (the solid motor burns and falls away, the booms swing out, the 13 m Astromast grows), then
// the voyage from 1977 to today on a log clock that slows at every milestone, and walks the subsystems: the scan
// platform turning to Jupiter, the RTGs cut open, the magnetometer boom, the exploded set, the dish sending a signal
// that now takes a full day, the golden record. A pure function of t.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from './fonts.js';
import {EVENTS, M_NOW, mOfU, P, PM_H, pmBurnAt, stateAt, uOfM} from './mission.js';
import {createVoyagerStage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'deploy', view: 'launch'},
  {t: 3.0, view: 'wide'},
  {t: 9.0, seq: 'cruise', view: 'hero'},
  {t: 9.6, display: 'labels'},
  {t: 10.9, part: 'sci'},
  {t: 15.0, part: 'rtg'},
  {t: 15.7, display: 'section'},
  {t: 18.3, display: 'section'},
  {t: 18.8, part: 'mag'},
  {t: 22.3, part: 'mag'},
  {t: 22.7, display: 'exploded'},
  {t: 24.7, display: 'exploded'},
  {t: 25.2, part: 'hga'},
  {t: 25.6, display: 'waves'},
  {t: 28.6, part: 'record'},
  {t: 31.0, part: 'record'},
  {t: 31.0, display: 'labels'},
  {t: 31.3, display: 'orbit'},
];
export const DURATION = 34;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: P.name, subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ------------------------------------------------------------ the two sequences: tau (seconds in) -> m (days since launch)
const ev = (k) => EVENTS.find((e) => e.key === k).m;
const KF = [[0, 0.25], ...P.clock.map(([t, k]) => [t, k === 'now' ? M_NOW : ev(k)])].map(([t, m]) => [t, uOfM(m)]);
export const SEQ = {
  // six hours in nine seconds, slowed around the propulsion module's 42 s burn and its drop (hours, then /24 to days)
  deploy: {
    dur: 9,
    m: (tau) => {
      const K = [[0, 0], [1.0, PM_H.sc], [1.3, PM_H.ign], [2.7, PM_H.off], [3.3, PM_H.sep], [3.9, PM_H.sep + 0.06], [9, 6]];
      const x = Math.min(9, Math.max(0, tau));
      let i = 0;
      while (i < K.length - 2 && x > K[i + 1][0]) i++;
      const [a0, h0] = K[i];
      const [a1, h1] = K[i + 1];
      return (h0 + ((h1 - h0) * (x - a0)) / (a1 - a0)) / 24;
    },
  },
  cruise: {
    dur: 22,
    m: (tau) => {
      let i = 0;
      while (i < KF.length - 2 && tau > KF[i + 1][0]) i++;
      const [t0, u0] = KF[i];
      const [t1, u1] = KF[i + 1];
      return mOfU(u0 + (u1 - u0) * smoother((tau - t0) / (t1 - t0)));
    },
  },
};
/** the cruise tau that reaches day m (for the live page after a scrub) */
export const tauOfM = (m) => {
  let lo = 0;
  let hi = SEQ.cruise.dur;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (SEQ.cruise.m(mid) < m) lo = mid;
    else hi = mid;
  }
  return hi;
};

// the operator's state at film time t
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
/** [focus, time it changed] */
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

// ------------------------------------------------------------ views (target in the craft frame), u = seconds on
export const VIEW_FN = {
  hero: (u) => ({tx: -0.5, ty: 0.45, tz: 0, az: 32 + 2.2 * u, el: 17, d: 13.5, sx: 0, sy: -28}),
  // backs off while the 13 m Astromast grows (film 5.3 to 7.5 s, i.e. u 2.3 to 4.5 after this view starts at 3.0)
  wide: (u) => {
    const g = ss(2.0, 4.6, u);
    return {tx: -3.6 - 2.6 * g, ty: 1.6 + 3.0 * g, tz: 0, az: 24 + 1.4 * u, el: 12, d: 27 + 13 * g, sx: 0, sy: -30};
  },
  earth: (u) => ({tx: -0.4, ty: 0.6, tz: 0, az: 20 + 2 * u, el: 64, d: 14, sx: 0, sy: -24}),
  under: (u) => ({tx: -0.6, ty: -0.4, tz: 0, az: 40 + 2 * u, el: -32, d: 13, sx: 0, sy: -24}),
  launch: (u) => ({tx: -0.5, ty: -0.7, tz: 0, az: 36 + 3 * u, el: 9, d: 15.5, sx: 0, sy: -28}),
  // subsystem close-ups
  hga: (u) => ({tx: 0, ty: 1.0, tz: 0, az: 28 + 2.5 * u, el: 26, d: 9.5, sx: 0, sy: -24}),
  bus: (u) => ({tx: 0, ty: -0.05, tz: 0, az: 26 + 3 * u, el: 18, d: 5.4, sx: 0, sy: -24}),
  rtg: (u) => ({tx: -3.0, ty: -0.05, tz: 0, az: 14 + 3 * u, el: 16, d: 5.6, sx: 0, sy: -24}),
  sci: (u) => ({tx: 2.1, ty: 0.5, tz: 0, az: 48 + 3 * u, el: 14, d: 9, sx: 0, sy: -24}),
  mag: (u) => ({tx: -4.2, ty: 3.0, tz: 0, az: 24 + 1.6 * u, el: 10, d: 17.5, sx: 0, sy: -24}),
  pra: (u) => ({tx: -2.2, ty: -3.4, tz: 0, az: 26 + 1.6 * u, el: 4, d: 19, sx: 0, sy: -24}),
  record: (u) => ({tx: 0, ty: 0.12, tz: 0.96, az: 10 + 2 * u, el: 8, d: 3.0, sx: 0, sy: -22}),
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
// targets far apart: move the target and the distance on a log path so the craft never leaves the frame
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
  if (i > 0) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0]), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ the operator's pointer
const REST = [[820, 470], [740, 420], [900, 520], [800, 380]];
/** every press the operator makes: {t, key}; the score clicks on the same list (timeline.json) */
export function cursorEvents() {
  const EV = SCRIPT.filter((e) => e.t > 0).flatMap((e) => {
    const out = [];
    if (e.seq) out.push({t: e.t, key: e.seq});
    if (e.view) out.push({t: e.t + (e.seq ? 0.35 : 0), key: e.view});
    if (e.display) out.push({t: e.t, key: e.display});
    if (e.part) out.push({t: e.t, key: e.part});
    return out;
  });
  // two clicks at the same moment: the second waits its turn
  EV.sort((a, b) => a.t - b.t);
  for (let i = 1; i < EV.length; i++) if (EV[i].t < EV[i - 1].t + 0.35) EV[i].t = EV[i - 1].t + 0.35;
  return EV;
}
export function makeCursor(ui) {
  const EV = cursorEvents().map((e) => ({t: e.t, spot: ui.spots[e.key]}));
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

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'hga', part: 'hga', name: 'ĂNG-TEN CHẢO 3,66 M', sub: 'X-BAND 8,4 GHZ · MÁY PHÁT 18 W'},
  {a: 'sub', part: 'hga', name: 'GƯƠNG PHỤ', sub: 'ĂNG-TEN ĐỘ LỢI THẤP Ở TRÊN'},
  {a: 'bus', part: 'bus', name: 'THÂN 10 KHOANG', sub: 'MÁY TÍNH · RADIO · BĂNG GHI'},
  {a: 'tank', part: 'bus', name: 'BÌNH HYDRAZINE', sub: 'TITAN · ~100 KG LÚC PHÓNG'},
  {a: 'rtg', part: 'rtg', name: '3 PIN HẠT NHÂN RTG', sub: '24 VIÊN PU-238 MỖI PIN'},
  {a: 'scan', part: 'sci', name: 'BỆ QUÉT 2 TRỤC', sub: 'MÁY ẢNH · HỒNG NGOẠI · TỬ NGOẠI'},
  {a: 'sciboom', part: 'sci', name: 'CẦN KHOA HỌC', sub: 'TIA VŨ TRỤ · PLASMA · HẠT'},
  {a: 'mag', part: 'mag', name: 'CẦN TỪ KẾ 13 M', sub: 'CẢM BIẾN Ở 7 M VÀ 13 M'},
  {a: 'whip', part: 'pra', name: 'HAI ĂNG-TEN ROI 10 M', sub: 'NGHE SÓNG PLASMA'},
  {a: 'record', part: 'record', name: 'ĐĨA VÀNG', sub: 'NẮP NHÔM KHẮC CÁCH PHÁT'},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  return (o, focus) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => !focus || l.part === focus)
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
    stack(Lc, 336, 200);
    stack(Rc, 1092, 200);
    return out;
  };
}

// ------------------------------------------------------------ the craft's state from the mission and the display
/** the attitude thrusters: short deterministic puffs, a few a minute; none before the craft is on its own */
export const puffs = (T, m) => (i) => {
  if (m < 0.3) return 0;
  const slot = Math.floor(T * 1.3 + i * 0.37);
  if (hash(slot * 17 + i * 3.1) > 0.035) return 0;
  const f = T * 1.3 + i * 0.37 - slot;
  return Math.sin(Math.PI * Math.min(1, f / 0.45)) * (f < 0.45 ? 1 : 0);
};
export function craftState(x, d) {
  const h = x.hours;
  return {
    deploy: x.deploy,
    scan: x.scan,
    hours: h,
    burn: pmBurnAt(x.m),
    puff: puffs(d.T, x.m),
    section: d.section,
    explode: d.explode,
    focus: d.focus,
    focusK: d.focusK,
    wave: d.wave,
    recordOpen: d.focus === 'record' ? d.focusK : 0,
    waveT: d.T,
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
      callouts: labels(s.labels, s.focus),
      cursor: s.cursor,
    });
  };
}

// the film shows no pointer: the panels change by themselves (the live page's auto tour still drives its own cursor)
const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createVoyagerStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true});
    const frame = makeConsoleFrame(ui, st);
    window.VS = st;
    return {
      resize,
      render(t) {
        const {seq, tau} = seqAt(t);
        const m = SEQ[seq].m(tau);
        const x = stateAt(m);
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        // the ghosting eases in on a new focus, out when it clears
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cam = camAt(t, disp.orbit);
        st.frame(craftState(x, {T: t, section: easedDisplay('section', t, 0.9), explode: easedDisplay('exploded', t, 0.9), focus: focus || pf, focusK: fk, wave: easedDisplay('waves', t, 0.6)}), {...cam, az: cam.az * D2R, el: cam.el * D2R});
        const [vt0, view] = viewAt(t);
        frame({mission: x, seq, focus, view, display: disp, labels: easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t), cursor: NO_CURSOR});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
