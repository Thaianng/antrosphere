// TITAN IIIE-CENTAUR TC-7, the film: the rocket (rocket.js) in its studio (stage.js) under the console (console.js).
// The operator takes the stack apart on the pad, then flies it: the solid motors burn back from the bore and fall away,
// Stage I's tanks drain, Stage II lights inside the interstage, the shroud opens like a shell, the Centaur burns its
// hydrogen twice, Voyager 2 leaves on its own motor. The flight clock slows at every event. A pure function of t.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {EV, H0, PAD_LIFT, R, stateAt} from './flight.js';
import {createTitanStage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'ascent', view: 'pad'},
  {t: 0.4, display: 'labels'},
  {t: 0.9, display: 'exploded'},
  {t: 3.0, display: 'exploded'},
  {t: 4.0, display: 'labels'}, // labels off for ignition and the climb
  {t: 7.6, part: 'srm'},
  {t: 8.0, display: 'labels'},
  {t: 8.4, display: 'section'},
  {t: 11.3, part: 'srm'},
  {t: 12.6, part: 's1'},
  {t: 15.6, part: 's1'},
  {t: 17.2, display: 'section'},
  {t: 18.6, view: 'top'},
  {t: 22, part: 'centaur'},
  {t: 22.5, display: 'section'},
  {t: 25.6, part: 'centaur'},
  {t: 26, display: 'section'},
  {t: 28.4, seq: 'escape', view: 'top'},
  {t: 33.2, part: 'voyager'},
  {t: 39.6, part: 'voyager'},
  {t: 49, display: 'orbit'},
];
export const DURATION = 55;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Titan IIIE-Centaur', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
  // a gentle ease inside each leg so the clock slows into every event without stopping dead
  const e = u * u * (3 - 2 * u) * 0.5 + u * 0.5;
  return b0 + (b1 - b0) * e;
};
const KF_UP = [
  [0, 0],
  [4.2, 0],
  [4.6, 0.4],
  [8.0, 7], // liftoff, slowed down: the first 7 s of flight (to ~180 m) take 3.4 s
  [11.2, 100],
  [12.4, EV.srmSep + 4],
  [13.6, 150],
  [15.8, 248],
  [17, EV.s1Sep + 4],
  [18, EV.cssSep + 6],
  [20.4, 440],
  [21.6, EV.tcSep + 6],
  [22.6, EV.mes1 + 10],
  [25.6, EV.meco1],
  [28.4, 610],
];
const KF_OUT = [
  [0, 610],
  [1.4, 3130],
  [3.6, EV.meco2],
  [4.8, EV.scSep],
  [5.8, EV.pmIgn + 2],
  [7.6, EV.pmOff],
  [9.0, 3900],
  [10.8, EV.pmSep + 4],
  [12.0, 4700],
  [13.0, 1.38 * 3600],
  [14.6, 1.72 * 3600],
  [16.2, 2.22 * 3600],
  [17.0, 2.6 * 3600],
  [20.2, 4.2 * 3600],
  [21.0, 4.6 * 3600],
  [22.2, 5.0 * 3600],
  [23.4, 5.6 * 3600],
  [26.6, 6 * 3600],
];
export const SEQ = {
  ascent: {dur: 28.4, t: kfMap(KF_UP), from: 0},
  escape: {dur: 26.6, t: kfMap(KF_OUT), from: 610},
};
/** the tau in a sequence that reaches flight time t */
export const tauOf = (seq, t) => {
  let lo = 0;
  let hi = SEQ[seq].dur;
  for (let i = 0; i < 30; i++) {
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
  // Voyager alone: its booms reach ~13 m out, the frame opens to them
  if (!a.centaur) return [R.adapter[1] - 7, R.adapter[1] + 11];
  const bottom = a.s1 ? -1.2 : a.s2 ? R.s2Nozzle.bottom : R.rl10.top - R.rl10.len;
  const top = a.css ? R.height + 10.5 * ex : a.centaur ? R.adapter[1] + 4.4 + 15 * ex : R.adapter[1] + 4.4;
  return [bottom, top];
};
/** a camera fixed in the pad frame (P, metres from the launch stand) looking at T in the rocket frame, as an orbit view */
const fromPad = (P, T, h, roll = 0) => {
  const dx = P[0] - T[0];
  const dy = P[1] + PAD_LIFT - h - T[1];
  const dz = P[2] - T[2];
  const d = Math.hypot(dx, dy, dz);
  return {tx: T[0], ty: T[1], tz: T[2], az: Math.atan2(dx, dz) / D2R, el: Math.asin(dy / d) / D2R, d, roll, sx: 0, sy: -24};
};
export const VIEW_FN = {
  // on the ground: the whole stack upright on its launch stand, then the climb, the camera tilting up after it
  pad: (u, x, ex = 0) => {
    const h = Math.max(0, x.h - H0);
    // the camera tilts up after the climb, never quite keeping up: it aims at a point climbing at 80% of the rocket's
    // height, which in the rocket frame (that climbs with it) slides down by 20% of the height
    // past 150 m the camera rises with the rocket (a long lens following), so the cut to the next view stays on it
    const hc = Math.min(h, 150);
    return fromPad([-98 + 1.0 * u, 3, 142], [0, 25 + 6 * ex - 0.2 * hc, 0], hc, 0);
  },
  hero: (u, x, ex = 0) => {
    // Voyager on its own: framed upright like the Voyager pages, wide enough for the 13 m boom
    if (!x.attached.centaur) {
      // the camera backs off as the 13 m boom grows
      const g = x.deploy.mag;
      return {tx: -1.2 - 3.6 * g, ty: R.adapter[1] + 2.4 + 4.2 * g, tz: 0, az: 22 + 1.6 * u, el: 14, d: 21 + 27 * g, roll: 8, sx: 0, sy: -24};
    }
    const [b, tp] = stackSpan(x, ex);
    return {tx: 0, ty: (b + tp) / 2, tz: 0, az: 24 + 1.4 * u, el: 9, d: (tp - b) * 1.38 + 6 + (x.attached.srm ? 6 : 0) + 8 * ex, roll: 57, sx: 0, sy: -24};
  },
  side: (u, x) => {
    const [b, tp] = stackSpan(x);
    return {tx: 0, ty: (b + tp) / 2, tz: 0, az: 8 + 1.0 * u, el: 4, d: (tp - b) * 1.68 + 10, roll: 90, sx: 0, sy: -22};
  },
  base: (u, x) => {
    const [b] = stackSpan(x);
    return {tx: 0, ty: b + 4, tz: 0, az: 34 + 2 * u, el: -30, d: x.attached.s1 ? 34 : 14, roll: 40, sx: 0, sy: -24};
  },
  top: (u, x) => {
    const [, tp] = stackSpan(x);
    return {tx: 0, ty: tp - 5.6, tz: 0, az: 26 + 2 * u, el: 14, d: 29, roll: 52, sx: 0, sy: -24};
  },
  // parts
  srm: (u) => ({tx: R.srmX * 0.5, ty: 12.5, tz: 0, az: 22 + 1.5 * u, el: 6, d: 50, roll: 60, sx: 0, sy: -24}),
  s1: (u) => ({tx: 0, ty: 10.5, tz: 0, az: 18 + 1.5 * u, el: 6, d: 42, roll: 60, sx: 0, sy: -24}),
  s2: (u) => ({tx: 0, ty: 25.5, tz: 0, az: 24 + 2 * u, el: 10, d: 17, roll: 55, sx: 0, sy: -24}),
  centaur: (u) => ({tx: 0, ty: 35.0, tz: 0, az: 24 + 2 * u, el: 10, d: 27, roll: 52, sx: 0, sy: -24}),
  css: (u) => ({tx: 0, ty: 40.5, tz: 0, az: 26 + 2 * u, el: 10, d: 24, roll: 55, sx: 0, sy: -24}),
  voyager: (u) => ({tx: 0, ty: R.adapter[1] + 1.4, tz: 0, az: 30 + 3 * u, el: 16, d: 15, roll: 28, sx: 0, sy: -24}),
};
// the view track: every view change and every part focus, in order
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

// ------------------------------------------------------------ the operator's pointer
const REST = [[820, 470], [740, 420], [900, 520], [800, 380]];
export function cursorEvents() {
  const EVs = SCRIPT.filter((e) => e.t > 0).flatMap((e) => {
    const out = [];
    if (e.seq) out.push({t: e.t, key: e.seq});
    if (e.view) out.push({t: e.t + (e.seq ? 0.35 : 0), key: e.view});
    if (e.display) out.push({t: e.t, key: e.display});
    if (e.part) out.push({t: e.t, key: e.part});
    return out;
  });
  EVs.sort((a, b) => a.t - b.t);
  for (let i = 1; i < EVs.length; i++) if (EVs[i].t < EVs[i - 1].t + 0.35) EVs[i].t = EVs[i - 1].t + 0.35;
  return EVs;
}
export function makeCursor(ui) {
  const EVs = cursorEvents().map((e) => ({t: e.t, spot: ui.spots[e.key]}));
  const WP = [[0, 900, 600]];
  EVs.forEach((e, i) => {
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
    for (const e of EVs) {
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
  {a: 'srm', part: 'srm', name: 'HAI TẦNG ĐẨY RẮN UA1205', sub: '5 ĐOẠN THÉP · 190 T THUỐC MỖI ỐNG'},
  {a: 'srmGrain', part: 'srm', name: 'THUỐC PBAN', sub: 'CHÁY TỪ LÕI RỖNG RA VỎ', sec: true},
  {a: 'srmNozzle', part: 'srm', name: 'LOA PHỤT NGHIÊNG 6°', sub: 'LÁI BẰNG CÁCH PHUN N₂O₄'},
  {a: 's1Ox', part: 's1', name: 'BÌNH N₂O₄', sub: 'CHẤT OXY HOÁ, Ở TRÊN', sec: true},
  {a: 's1Fuel', part: 's1', name: 'BÌNH AEROZINE-50', sub: 'NHIÊN LIỆU, Ở DƯỚI', sec: true},
  {a: 's1Eng', part: 's1', name: 'LR87 · 2 BUỒNG ĐỐT', sub: '2,31 MN TRONG CHÂN KHÔNG'},
  {a: 's2', part: 's2', name: 'TẦNG 2 · LR91', sub: 'KHỞI ĐỘNG TRONG KHOANG NỐI'},
  {a: 'centaur', part: 'centaur', name: 'CENTAUR D-1T', sub: 'HYDRO LỎNG + OXY LỎNG'},
  {a: 'cLh2', part: 'centaur', name: 'HYDRO LỎNG', sub: '−253 °C · BÌNH TRÊN', sec: true},
  {a: 'cLox', part: 'centaur', name: 'OXY LỎNG', sub: '−183 °C · BÌNH DƯỚI', sec: true},
  {a: 'rl10', part: 'centaur', name: '2 × RL10A-3-3', sub: '67 KN MỖI CHIẾC'},
  {a: 'css', part: 'css', name: 'CHỤP MŨI 4,27 M', sub: 'HAI NỬA VỎ SÒ, NHÔM GÂN DỌC'},
  {a: 'voyager', part: 'voyager', name: 'VOYAGER 2', sub: 'CẦN GẬP · CHẢO 3,66 M'},
  {a: 'pm', part: 'voyager', name: 'MÔ-ĐUN ĐẨY', sub: 'ĐỘNG CƠ RẮN TE-M-364-4', pm: true},
  {a: 'mag', part: 'voyager', name: 'CẦN TỪ KẾ 13 M', sub: 'CẢM BIẾN Ở 7 M VÀ 13 M', mast: true},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  return (o, focus, sec, dep) => {
    const mast = dep?.mag ?? 0, gone = dep?.module ?? 0;
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (!focus || l.part === focus) && st.rocket.parts[l.part].visible && (!l.sec || sec > 0.5) && (focus || !l.sec) && (!l.mast || mast > 0.35) && (!l.pm || gone < 0.5))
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
    stack(Lc, 336, 220);
    stack(Rc, 1072, 220);
    return out;
  };
}

// ------------------------------------------------------------ the rocket's state from the flight and the display
export function rocketState(x, d) {
  // the plumes spread as the air thins
  const widen = 1 + 1.1 * (1 - Math.exp(-x.h / 9000));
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
      callouts: labels(s.labels, s.focus, s.section ?? 0, s.flight?.deploy),
      cursor: s.cursor,
    });
  };
}
export const camAt = (t, x, ex, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const cur = VIEW_FN[VIEWS[i][1]](t - VIEWS[i][0], x, ex);
  let o = cur;
  if (i > 0) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0], x, ex), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 14 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};

// the film shows no pointer: the panels change by themselves (the live page's auto tour still drives its own cursor)
const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createTitanStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true});
    const frame = makeConsoleFrame(ui, st);
    window.TS = st;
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
