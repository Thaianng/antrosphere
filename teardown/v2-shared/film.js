// V-2 (A-4), the film. Two sequences on one clock (X-time, seconds from the igniter), a pure function of t:
//  1. PHÓNG: on the firing table in a pine clearing, fuelled and frosted; cut open part by part (warhead, the gyros, the
//     alcohol tank, the LOX tank with the alcohol pipe through it, the steam turbopump, the 18-cup chamber, the
//     vanes), exploded; then the igniter, the gravity-fed preliminary stage, the main stage as the pump spools up,
//     liftoff, the turn, Mach 1, the tanks draining in section, the graphite vanes in the flame, Brennschluss.
//  2. ĐƯỜNG BAY: the coast to 88 km under a black sky, the fall, re-entry, the last seconds above the ground.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {P, stateAt, T_CUT, T_IMPACT, T_LIFT} from './flight.js';
import {V2} from '../../scripts/crafts/v2.mjs';
import {createV2Stage, PIVOT} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'fire', view: 'hero'},
  {t: 0.4, display: 'labels'},
  {t: 1.8, display: 'section'},
  {t: 2.2, part: 'war'},
  {t: 4.6, part: 'gyro'},
  {t: 7.0, part: 'alc'},
  {t: 9.4, part: 'lox'},
  {t: 11.8, part: 'pump'},
  {t: 14.2, part: 'eng'},
  {t: 16.6, part: 'vane'},
  {t: 19.0, part: 'vane'},
  {t: 19.0, display: 'section'},
  {t: 19.2, view: 'explode'},
  {t: 19.4, display: 'exploded'},
  {t: 21.6, display: 'exploded'},
  {t: 22.4, view: 'ignite'},
  {t: 29.0, view: 'lift'},
  {t: 31.4, view: 'climb'},
  {t: 33.6, display: 'section'},
  {t: 40.4, display: 'section'},
  {t: 37.6, view: 'vanes'},
  {t: 40.6, view: 'cutoff'},
  {t: 42.6, seq: 'arc', view: 'coast'},
  {t: 46.4, view: 'apex'},
  {t: 50.0, view: 'reentry'},
  {t: 53.2, view: 'dive'},
];
export const DURATION = 57.5;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'V-2 (A-4)', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ the clock: tau (seconds into the sequence) -> X-time
const piece = (K) => (tau) => {
  const x = Math.min(K[K.length - 1][0], Math.max(0, tau));
  let i = 0;
  while (i < K.length - 2 && x > K[i + 1][0]) i++;
  const [a0, c0] = K[i];
  const [a1, c1] = K[i + 1];
  return c0 + ((c1 - c0) * (x - a0)) / (a1 - a0);
};
// X-time = seconds from liftoff: the tour counts down fast, then the igniter (X-8), the Vorstufe, the main stage near real time
const KF_FIRE = [[0, -70], [22.4, -9], [23.6, -8], [26.4, -2.2], [29.0, 1.0], [31.4, 7.0], [33.6, 18], [37.6, 46], [40.6, T_CUT - 0.5], [42.6, T_CUT + 3]];
const KF_ARC = [[0, T_CUT + 3], [3.8, 130], [7.4, 230], [10.6, 320], [14.4, T_IMPACT - 0.9]];
export const SEQ = {
  fire: {dur: KF_FIRE[KF_FIRE.length - 1][0], m: piece(KF_FIRE)},
  arc: {dur: KF_ARC[KF_ARC.length - 1][0], m: piece(KF_ARC)},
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
// a point on the rocket's axis at height y (rocket frame) in the world, for the rocket's pitch now
const onAxis = (f, y) => {
  const phi = (90 - f.theta) * D2R;
  const yy = y - PIVOT;
  return [yy * Math.sin(phi), yy * Math.cos(phi), 0];
};
// a camera at a fixed spot on the ground (site frame) looking at a point on the rocket
const fromGround = (f, gx, gy, gz, yTarget) => {
  const [tx, ty, tz] = onAxis(f, yTarget);
  const cx = gx - f.x;
  const cy = gy - PIVOT - 1.1 - f.h;
  const cz = gz;
  const dx = cx - tx;
  const dy = cy - ty;
  const dz = cz - tz;
  const d = Math.hypot(dx, dy, dz);
  return {tx, ty, tz, d, el: Math.asin(dy / d) / D2R, az: Math.atan2(dx, dz) / D2R, sx: 0, sy: 0};
};
const along = (f, y, o) => {
  const [tx, ty, tz] = onAxis(f, y);
  return {tx, ty, tz, sx: 0, sy: 0, ...o};
};
// a ground camera while the rocket is low, the rocket-fixed one once it climbs (no jump between them)
const sstep = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const mixCam = (a, b, k) => {
  const o = {...b};
  for (const key of ['tx', 'ty', 'tz', 'd', 'el']) o[key] = a[key] + (b[key] - a[key]) * k;
  let da = ((b.az - a.az + 540) % 360) - 180;
  o.az = a.az + da * k;
  return o;
};
export const VIEW_FN = {
  hero: (u, f) => along(f, 7.0, {az: 28 + 1.6 * u, el: 5, d: 40}),
  // the pines (to 24 m) stand 28-45 m out: near the ground the wide camera rises over their crowns
  wide: (u, f) => along(f, 6.0, {az: 40 + 1.2 * u, el: 9 + 15 * (1 - sstep(40, 400, f.h)), d: 78}),
  // the smoke runs off along +x / -z: from the pad to ~120 m the tail camera stands in the clearing on the other side
  tail: (u, f) => mixCam(fromGround(f, -19 + 0.5 * u, 2.5, 17, 1.2), along(f, 1.0, {az: 36 + 2 * u, el: 3, d: 13}), sstep(25, 120, f.h)),
  chase: (u, f) => along(f, 6.0, {az: 22 + 2 * u, el: 4, d: 40}),
  // the parts (section is on: the cut faces +z, the cameras stay on that side)
  war: (u, f) => along(f, 12.9, {az: 16 + 2 * u, el: 6, d: 7.5}),
  gyro: (u, f) => along(f, 10.8, {az: 14 + 2 * u, el: 24, d: 4.6}),
  alc: (u, f) => along(f, 9.0, {az: 12 + 2 * u, el: 5, d: 11}),
  lox: (u, f) => along(f, 5.9, {az: 12 + 2 * u, el: 5, d: 10}),
  pump: (u, f) => along(f, 3.35, {az: 18 + 2 * u, el: 10, d: 4.4}),
  eng: (u, f) => along(f, 1.35, {az: 14 + 2 * u, el: 4, d: 5.6}),
  vane: (u, f) => along(f, 0.45, {az: 22 + 2 * u, el: 2, d: 4.2}),
  // the launch and the flight
  ignite: (u, f) => along(f, 3.0, {az: 34 + 1.5 * u, el: 5, d: 30}),
  lift: (u, f) => fromGround(f, 34, 1.6, 52, 5),
  climb: (u, f) => along(f, 6.5, {az: 26 + 2 * u, el: -4, d: 26}),
  vanes: (u, f) => along(f, 0.3, {az: 10 + 3 * u, el: 0, d: 8.5}),
  cutoff: (u, f) => along(f, 6.0, {az: 50 + 2 * u, el: 4, d: 36}),
  coast: (u, f) => along(f, 6.0, {az: 64 + 2 * u, el: 14, d: 44}),
  apex: (u, f) => along(f, 6.0, {az: 10 + 2 * u, el: 6, d: 38}),
  reentry: (u, f) => along(f, 8.0, {az: 40 + 2 * u, el: -8, d: 30}),
  dive: (u, f) => along(f, 6.0, {az: -70 + 2 * u, el: 30, d: 44}),
  explode: (u, f) => along(f, 7.0, {az: 22 + 2 * u, el: 4, d: 42}),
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
// cuts, not moves, between these pairs (the camera would fly through the ground or across kilometres)
const CUT_INTO = new Set(['ignite', 'lift', 'climb', 'vanes', 'cutoff', 'coast', 'apex', 'reentry', 'dive']);
export const camAt = (t, f, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const cur = VIEW_FN[VIEWS[i][1]](t - VIEWS[i][0], f);
  let o = cur;
  if (i > 0 && !CUT_INTO.has(VIEWS[i][1])) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0], f), cur, k);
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
    if (e.view && ['hero', 'wide', 'tail', 'chase'].includes(e.view)) out.push({t: e.t, key: e.view});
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
  {a: 'war', part: 'war', name: 'ĐẦU ĐẠN ~1 TẤN', sub: '738 KG AMATOL · NGÒI Ở CHÓP', views: ['hero']},
  {a: 'gyro', part: 'gyro', name: 'CON QUAY + BỘ TRỘN', sub: 'HORIZONT · VERTIKANT · MISCHGERÄT', views: ['hero']},
  {a: 'alc', part: 'alc', name: 'BÌNH CỒN', sub: '75 % ETHANOL · ỐNG XUYÊN BÌNH OXY', views: ['hero', 'climb']},
  {a: 'lox', part: 'lox', name: 'BÌNH OXY LỎNG', sub: '−183 °C · BỌC BÔNG THUỶ TINH', views: ['hero', 'climb']},
  {a: 'pump', part: 'pump', name: 'TUA-BIN BƠM HƠI NƯỚC', sub: 'H₂O₂ + PEMANGANAT · ~580 MÃ LỰC', views: ['climb']},
  {a: 'ttank', part: 'pump', name: 'BÌNH T-STOFF (H₂O₂)', sub: 'HƠI CHO TUA-BIN'},
  {a: 'eng', part: 'eng', name: 'BUỒNG ĐỐT + LOA PHỤT', sub: 'LÀM MÁT BẰNG DÒNG CỒN', views: ['ignite']},
  {a: 'cups', part: 'eng', name: '18 CỐC PHUN', sub: '6 VÒNG TRONG · 12 VÒNG NGOÀI'},
  {a: 'vane', part: 'vane', name: '4 CÁNH LÁI GRAPHIT', sub: 'NẰM TRONG LUỒNG LỬA', views: ['vanes', 'ignite']},
  {a: 'rudder', part: 'vane', name: 'BÁNH LÁI GIÓ', sub: 'TRÊN 4 VÂY ĐUÔI', views: ['vanes']},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)))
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

// ------------------------------------------------------------ the rocket's state from the clock and the display
/** the turbine's angle on screen: a readable 3 rev/s at full speed (the real 63 rev/s would strobe) */
const pumpAngle = (t) => {
  if (t < P.tMain) return 0;
  const a = Math.min(t, T_CUT + 3) - P.tMain;
  return 2 * Math.PI * 3 * Math.max(0, a - P.spool / 2);
};
/** jet-vane deflection, degrees: the pitch program's turn rate plus small corrections (gust, roll) */
const vaneAt = (f) => {
  if (!f.lifted || f.k < 0.05) return {p: 0, y: 0};
  const dt = 0.5;
  const a = stateAt(f.t - dt);
  const b = stateAt(f.t + dt);
  const rate = (b.theta - a.theta) / (2 * dt); // deg/s, negative while turning over
  const p = Math.max(-12, Math.min(12, -rate * 4 + 1.2 * Math.sin(f.t * 2.3)));
  const y = 1.6 * Math.sin(f.t * 1.7 + 1) + 0.8 * Math.sin(f.t * 4.1);
  return {p: p * f.k, y: y * f.k};
};
export function rocketState(x, d, view) {
  const v = vaneAt(x);
  return {
    flight: x,
    clock: d.T,
    section: d.section,
    explode: d.explode,
    focus: d.focus,
    focusK: d.focusK,
    pumpAngle: pumpAngle(x.t),
    vanePitch: v.p,
    vaneYaw: v.y,
    shadowExt: ['war', 'gyro', 'pump', 'eng', 'vane', 'tail', 'vanes', 'ignite'].includes(view) ? 6 : x.h < 300 ? 22 : 12,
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
    const st = createV2Stage({canvas});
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
        const [vt0, view] = viewAt(t);
        st.frame(rocketState(x, {T: t, section: easedDisplay('section', t, 0.9), explode: easedDisplay('exploded', t, 0.9), focus: focus || pf, focusK: fk}, focus || view), {...cam, az: cam.az * D2R, el: cam.el * D2R});
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.0, vt0 + 1.6, t) * (CUT_INTO.has(view) ? 1 - ss(vt0 + 3.0, vt0 + 3.4, t) : 1);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, T_LIFT};
