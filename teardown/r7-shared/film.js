// R-7 + Sputnik 1, the film. Two sequences on one clock (T, seconds from lift-off), a pure function of t:
//  1. PHÓNG: on Site 1 at night, frosted and venting under the floodlights; cut open part by part (PS-1 in the nose,
//     the instrument compartment, the LOX tank and the load belt, the kerosene tank and the toroids, RD-108, a strap-on
//     with RD-107, the Tulpan pad), the strap-ons drawn out; then the start: 32 igniters, the preliminary stage's
//     torches, the strap-ons' intermediate stage into the pit, the core to main stage, lift-off, the supports falling
//     back.
//  2. LÊN QUỸ ĐẠO: the climb under the Moon, max q, the Korolev cross in slow motion, the core alone to 228 km, the
//     early cutoff, the cap off and PS-1 pushed out, its antennas springing open over the night side of the Earth.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {stateAt, T_CUT, T_PS, T_SEP} from './flight.js';
import {R7, soC} from '../../scripts/crafts/r7.mjs';
import {createR7Stage, PIVOT} from './stage.js';
import {NOZ} from './site.js';

export const SCRIPT = [
  {t: 0, seq: 'fire', view: 'hero'},
  {t: 0.4, display: 'labels'},
  {t: 1.6, display: 'section'},
  {t: 2.0, part: 'ps'},
  {t: 4.6, part: 'gyro'},
  {t: 7.0, part: 'lox'},
  {t: 9.4, part: 'ker'},
  {t: 11.8, part: 'eng'},
  {t: 14.2, part: 'side'},
  {t: 16.6, part: 'pad'},
  {t: 19.2, part: 'pad'},
  {t: 19.2, display: 'section'},
  {t: 19.4, view: 'explode'},
  {t: 19.6, display: 'exploded'},
  {t: 22.0, display: 'exploded'},
  {t: 22.6, view: 'ignite'},
  {t: 25.2, view: 'tailfire'},
  {t: 29.0, view: 'lift'},
  {t: 31.4, view: 'tulpan'},
  {t: 34.0, view: 'climb'},
  {t: 37.0, seq: 'arc', view: 'ascent'},
  {t: 42.6, view: 'cross'},
  {t: 47.8, view: 'core'},
  {t: 52.6, view: 'cutoff'},
  {t: 54.6, view: 'release'},
  {t: 57.6, view: 'orbit'},
];
export const DURATION = 61.5;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'R-7 + Sputnik 1', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
// T = seconds from lift-off: the tour sits on the pad (T-22..-17), the start near real time (the preliminary stage a
// little quicker), the separation and the release slowed down
const KF_FIRE = [[0, -22], [22.6, -17], [23.6, -16], [25.2, -14.6], [27.6, -7], [29.4, -1.2], [30.6, 0.4], [33.4, 3.6], [35.4, 8], [37.0, 13]];
const KF_ARC = [[0, 13], [3.0, 60], [5.0, 100], [6.2, 114], [6.8, T_SEP - 0.6], [11.0, T_SEP + 5], [13.6, 200], [15.4, 285], [16.6, T_CUT + 1.2], [17.8, T_PS - 0.6], [21.6, T_PS + 4.4], [24.5, T_PS + 24]];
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
// a point on the rocket's axis at height y (rocket frame), offset ox along the rocket's +x, for the rocket's pitch now
const onAxis = (f, y, ox = 0) => {
  const phi = (90 - f.theta) * D2R;
  const yy = y - PIVOT;
  return [yy * Math.sin(phi) + ox * Math.cos(phi), yy * Math.cos(phi) - ox * Math.sin(phi), 0];
};
// a camera at a fixed spot in the site frame looking at a point on the rocket
const fromGround = (f, gx, gy, gz, yTarget) => {
  const [tx, ty, tz] = onAxis(f, yTarget);
  const cx = gx - f.x;
  const cy = gy - PIVOT - NOZ - f.h;
  const cz = gz;
  const dx = cx - tx;
  const dy = cy - ty;
  const dz = cz - tz;
  const d = Math.hypot(dx, dy, dz);
  return {tx, ty, tz, d, el: Math.asin(dy / d) / D2R, az: Math.atan2(dx, dz) / D2R, sx: 0, sy: 0};
};
const along = (f, y, o, ox = 0) => {
  const [tx, ty, tz] = onAxis(f, y, ox);
  return {tx, ty, tz, sx: 0, sy: 0, ...o};
};
/** PS-1's height on the rocket axis (it leaves along the axis at ~1.5 m/s) */
export const psY = (f) => R7.psY + 1.5 * Math.max(0, f.psT - 0.25);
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
  hero: (u, f) => along(f, 14.5, {az: 26 + 1.2 * u, el: 5, d: 96}),
  wide: (u, f) => along(f, 8.0, {az: 38 + 1.0 * u, el: 10, d: 190}),
  // on the pad the low tail camera sat in the flame pit's smoke: stand on the ground upwind of it until ~150 m
  tail: (u, f) => mixCam(fromGround(f, 46 + u, 4, 22, 3), along(f, 1.2, {az: 34 + 2 * u, el: -6, d: 24}), sstep(30, 150, f.h)),
  chase: (u, f) => along(f, 14, {az: -42 + 1.5 * u, el: 6, d: 110}),
  // the parts (section is on: the cut faces +z, the cameras stay on that side)
  ps: (u, f) => along(f, 28.1, {az: 18 + 2 * u, el: 6, d: 7.5}),
  gyro: (u, f) => along(f, 24.9, {az: 14 + 2 * u, el: 16, d: 8}),
  lox: (u, f) => along(f, 19.0, {az: 16 + 2 * u, el: 5, d: 27}),
  ker: (u, f) => along(f, 8.4, {az: 16 + 2 * u, el: 5, d: 25}),
  eng: (u, f) => along(f, 1.8, {az: 26 + 2 * u, el: -4, d: 10}),
  side: (u, f) => along(f, 9.5, {az: 10 + 2 * u, el: 4, d: 30}, soC(9.5)),
  pad: (u, f) => along(f, 8.0, {az: 40 + 2 * u, el: 14, d: 86}),
  explode: (u, f) => along(f, 14.5, {az: 32 + 2 * u, el: 7, d: 112}),
  // the start and the climb
  ignite: (u, f) => fromGround(f, 95 + 2 * u, 9, 150, 10),
  tailfire: (u, f) => along(f, 0.6, {az: 28 + 2 * u, el: -12, d: 17}),
  lift: (u, f) => fromGround(f, 46, 2.2, 74, 13),
  tulpan: (u, f) => fromGround(f, 30, 4, 22, 14 + 2 * u),
  climb: (u, f) => fromGround(f, 140, 3, 210, 12),
  ascent: (u, f) => along(f, 12, {az: -48 + 1.5 * u, el: 4, d: 80}),
  cross: (u, f) => along(f, 8, {az: -66 + 1.2 * u, el: -14, d: 115 + 10 * u}),
  core: (u, f) => along(f, 14, {az: -34 + 1.5 * u, el: 14, d: 78}),
  cutoff: (u, f) => along(f, 12, {az: 36 + 1.5 * u, el: 8, d: 64}),
  release: (u, f) => along(f, Math.min(psY(f), 31.5), {az: -40 + 3 * u, el: 12, d: 7.5 + 0.5 * u}),
  orbit: (u, f) => along(f, psY(f), {az: -70 + 6 * u, el: 18, d: 5.2 + 0.6 * u}),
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
const CUT_INTO = new Set(['ignite', 'tailfire', 'lift', 'tulpan', 'climb', 'ascent', 'cross', 'core', 'cutoff', 'release', 'orbit']);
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
  {a: 'ps', part: 'ps', name: 'SPUTNIK 1 · 83,6 KG', sub: 'CẦU NHÔM 58 CM · NITƠ 1,3 ATM', views: ['hero', 'release']},
  {a: 'power', part: 'ps', name: 'KHỐI PIN BẠC-KẼM 51 KG', sub: 'BÁT GIÁC 45 × 27 CM'},
  {a: 'tx', part: 'ps', name: 'MÁY PHÁT D-200', sub: '20,005 + 40,002 MHZ · 1 W'},
  {a: 'adapter', part: 'ps', name: 'PHỄU NỐI 46°', sub: 'ĂNG-TEN GẬP BÊN TRONG'},
  {a: 'gyro', part: 'gyro', name: 'CON QUAY + BỘ CHƯƠNG TRÌNH', sub: 'MÁY PHÁT ĐO XA TRAL'},
  {a: 'lox', part: 'lox', name: 'BÌNH OXY LỎNG LÕI', sub: '64,7 T · −183 °C', views: ['hero']},
  {a: 'belt', part: 'lox', name: 'VÀNH CHỊU LỰC · 4 HỐC CẦU', sub: 'MŨI KHỐI BÊN TÌ VÀO ĐÂY', views: ['hero']},
  {a: 'ker', part: 'ker', name: 'BÌNH DẦU HOẢ LÕI', sub: '27,1 T · ỐNG OXY XUYÊN GIỮA', views: ['hero']},
  {a: 'tor', part: 'ker', name: 'BÌNH XUYẾN H₂O₂ + NITƠ LỎNG', sub: 'CHẠY TUA-BIN · NÉN BÌNH'},
  {a: 'eng', part: 'eng', name: 'RD-108: 4 BUỒNG CHÍNH', sub: 'MIỆNG LOA 0,72 M', views: ['tailfire']},
  {a: 'cvern', part: 'eng', name: '4 BUỒNG LÁI ±45°', sub: 'GIỮA CÁC KHỐI BÊN', views: ['tailfire']},
  {a: 'tna', part: 'eng', name: 'TUA-BIN BƠM 8.300 V/PH', sub: '3,8 MW · HƠI H₂O₂'},
  {a: 'so_lox', part: 'side', name: 'BÌNH OXY HÌNH NÓN', sub: '27,3 T MỖI KHỐI'},
  {a: 'so_ker', part: 'side', name: 'BÌNH DẦU HOẢ', sub: '11,0 T MỖI KHỐI'},
  {a: 'so_ball', part: 'side', name: 'QUẢ CẦU TÌ', sub: 'ĐẨY VÀO VÀNH LÕI'},
  {a: 'so_vent', part: 'side', name: 'LỖ XẢ Ở MŨI', sub: 'ĐẨY KHỐI VĂNG RA KHI TÁCH'},
  {a: 'so_eng', part: 'side', name: 'RD-107', sub: '4 BUỒNG CHÍNH + 2 BUỒNG LÁI', views: ['tailfire']},
  {a: 'so_rudder', part: 'side', name: 'BÁNH LÁI GIÓ', sub: 'TAM GIÁC · MÔ-TƠ ĐIỆN'},
  {a: 'tulpan', part: 'pad', name: 'GIÀN ĐỠ TULPAN', sub: 'ÔM MŨI KHỐI BÊN · ĐỐI TRỌNG Ở CHÂN', views: ['tulpan']},
  {a: 'platform', part: 'pad', name: 'SÀN PHÓNG 40 × 40 M', sub: 'TREO TRÊN HỐ LỬA SÂU 45 M', views: ['ignite']},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  const anchorOf = (k) => st.rocket.anchors[k] ?? st.rocket.ps.anchors[k] ?? st.site.anchors[k];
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
  return {
    flight: x,
    clock: d.T,
    section: d.section,
    explode: d.explode,
    focus: d.focus,
    focusK: d.focusK,
    shadowExt: ['ps', 'gyro', 'eng', 'tail', 'tailfire', 'release', 'orbit'].includes(view) ? 8 : x.h < 500 ? 40 : 24,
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
    const st = createR7Stage({canvas});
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
export {PARTS};
