// Venera 13, the film. A pure function of t:
//  1. 27 February 1982: the 2.4 m sphere leaves the bus; the bus turns and burns 60 s to miss Venus by 36,000 km.
//  2. 1 March 1982: entry at 11.2 km/s, the plasma; at 62 km the chutes, the hemispheres split.
//  3. The parts, in the studio: the entry sphere and bus, the landing ring, the titanium sphere (cut open), the two
//     cameras, the drag plate and antenna, the drill and the penetrometer.
//  4. The fall: chute cut at 47 km, almost an hour on the drag plate alone, through the haze to the ground at 7.5 m/s.
//  5. On the ground: the caps blow, the drill bores, the cameras scan line by line; 127 minutes of data.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {descentAt, EV, RV, SEP, sepAt, SURF, surfaceAt} from './mission.js';
import {createV13Stage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'sep', view: 'sepNear'},
  {t: 0.4, display: 'labels'},
  {t: 3.6, view: 'sepBurn'},
  {t: 7.6, seq: 'entry', view: 'entryFire'},
  {t: 12.6, view: 'chute'},
  {t: 17.4, view: 'hero'},
  {t: 19.4, part: 'entry'},
  {t: 22.2, part: 'ring'},
  {t: 25.0, part: 'sphere'},
  {t: 27.8, part: 'cams'},
  {t: 30.6, part: 'plate'},
  {t: 33.4, part: 'drill'},
  {t: 36.2, part: 'drill'},
  {t: 37.0, seq: 'fall', view: 'fallCloud'},
  {t: 44.0, view: 'fallLow'},
  {t: 49.4, seq: 'surface', view: 'surfLander'},
  {t: 52.6, view: 'surfDrill'},
  {t: 56.0, view: 'surfCam'},
  {t: 63.4, view: 'surfWide'},
];
export const DURATION = 78;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Venera 13', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

const piece = (K) => (tau) => {
  const x = Math.min(K[K.length - 1][0], Math.max(0, tau));
  let i = 0;
  while (i < K.length - 2 && x > K[i + 1][0]) i++;
  const [a0, c0] = K[i];
  const [a1, c1] = K[i + 1];
  return c0 + ((c1 - c0) * (x - a0)) / (a1 - a0);
};
// mission clock against seconds into the sequence (sep: s from separation; entry, fall: s from touchdown; surface: s after)
const KF = {
  sep: [[0, -12], [3.6, 30], [3.62, 345], [5.4, 380], [7.6, 425]],
  entry: [[0, EV.entry - 6], [1.2, EV.entry + 6], [3.2, EV.entry + 17], [5.0, EV.chute - 3], [5.6, EV.chute], [7.2, EV.lower + 2], [9.8, EV.lower + 80], [29.4, EV.release - 2]],
  fall: [[0, EV.release], [2.8, EV.release + 200], [5.2, -1500], [7.0, -150], [10.6, -16], [12.2, 0], [12.4, 0.6]],
  surface: [[0, 0.6], [1.8, 22], [3.2, 32], [6.4, 150], [6.6, 238], [14.0, 1060], [17.0, 1950], [22.0, 7600], [28.6, 7640]],
};
export const SEQ = Object.fromEntries(Object.entries(KF).map(([k, K]) => [k, {dur: K[K.length - 1][0], m: piece(K)}]));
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

// ------------------------------------------------------------ views (lander frame: ground ring at y 0, +y up; the
// drill on +z, camera 1 on +x). In flight the world is craft-centred; the velocity lies in the x-y plane.
export const SPACE_VIEWS = new Set(['sepNear', 'sepBurn', 'entryFire', 'chute', 'fallCloud', 'fallLow', 'surfLander', 'surfDrill', 'surfCam', 'surfWide']);
export const VIEW_FN = {
  sepNear: (u) => ({tx: 0, ty: 0.2, tz: 0, az: 58 + 2.4 * u, el: 12, d: 15 + 0.5 * u, sx: 0, sy: -10}),
  // from just behind the sphere, a long lens on the bus far off
  sepBurn: (u) => ({follow: 1, tx: 0, ty: 0, tz: 0, az: 330 + 0.6 * u, el: 38, d: 46, sx: 0, sy: -10, fov: 14}),
  entryFire: (u) => ({tx: 0.4, ty: 1.1, tz: 0, az: 312 + 3 * u, el: 9 - 0.6 * u, d: 11 - 0.25 * u, sx: 0, sy: -10, fov: 34}),
  chute: (u) => ({tx: 0, ty: 7.5 + 0.4 * Math.min(u, 3), tz: 0, az: 40 + 2 * u, el: -10, d: 34, sx: 0, sy: -10, fov: 36}),
  fallCloud: (u) => ({tx: 0, ty: 1.2, tz: 0, az: 64 + 2.4 * u, el: -14 + 0.6 * u, d: 7.5, sx: 0, sy: -10}),
  fallLow: (u) => ({tx: 0, ty: 0.3, tz: 0, az: 32 + 1.2 * u, el: 16 - 0.6 * u, d: 10 - 0.2 * u, sx: 0, sy: -10, fov: 38}),
  surfLander: (u) => ({tx: 0, ty: 0.9, tz: 0, az: 52 + 2 * u, el: 13, d: 6.6, sx: 0, sy: -10}),
  surfDrill: (u) => ({tx: 0.05, ty: 0.3, tz: 0.5, az: 22 + 2 * u, el: 20, d: 3.6, sx: 0, sy: -10}),
  // what camera 1 sees from its window (0.9 m up), looking out and down: a simulation, not the real image
  surfCam: (u) => ({pov: 1, px: 0.62, py: 0.9, pz: 0, yaw: 90 + 0.4 * u, pitch: -24, fov: 52}),
  surfWide: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 120 + 2.2 * u, el: 16 + 0.5 * u, d: 11 + 0.35 * u, sx: 0, sy: -10}),
  // studio
  hero: (u) => ({tx: 0, ty: 1.0, tz: 0, az: 38 + 2.2 * u, el: 14, d: 8.2, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 0.2, tz: 0, az: 52 + 1.6 * u, el: 18, d: 15, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 1.2, tz: 0, az: 30 + 2 * u, el: 52, d: 8, sx: 0, sy: -24}),
  low: (u) => ({tx: 0, ty: 1.2, tz: 0, az: 210 + 2 * u, el: -4, d: 7.5, sx: 0, sy: -24}),
  entry: (u) => ({tx: 0, ty: -0.4, tz: 0, az: 36 + 2.4 * u, el: 12, d: 15, sx: 0, sy: -24}),
  ring: (u) => ({tx: 0, ty: 0.4, tz: 0, az: 30 + 2.4 * u, el: 22, d: 7.0, sx: 0, sy: -24}),
  sphere: (u) => ({tx: 0, ty: 1.1, tz: 0, az: 14 + 2 * u, el: 10, d: 6.2, sx: 0, sy: -24}),
  cams: (u) => ({tx: 0.4, ty: 0.85, tz: 0, az: 68 + 2 * u, el: 8, d: 4.6, sx: 0, sy: -24}),
  plate: (u) => ({tx: 0, ty: 1.6, tz: 0, az: 40 + 2.4 * u, el: 28, d: 7.2, sx: 0, sy: -24}),
  drill: (u) => ({tx: 0.05, ty: 0.45, tz: 0.3, az: 18 + 2 * u, el: 18, d: 5.2, sx: 0, sy: -24}),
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
VIEWS.sort((a, b) => a[0] - b[0]);

const blend = (a, b, k) => {
  const o = {};
  const def = (x, key) => x[key] ?? (key === 'fov' ? 30 : 0);
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = key === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * k : def(a, key) + (def(b, key) - def(a, key)) * k;
  return o;
};
export const camBlend = (a, b, k) => {
  if (a.pov || b.pov) return k < 0.5 ? a : b;
  const o = blend(a, b, k);
  o.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * k);
  return o;
};
const seqOfView = (t) => SCRIPT.filter((x) => x.seq && x.t <= t).pop()?.seq;
const NO_MOVE = new Set(['sepBurn', 'surfCam', 'chute']);
export const camAt = (t, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0]);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const same = prev && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]) && !NO_MOVE.has(name) && !NO_MOVE.has(prev);
  if (same) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[prev](t - VIEWS[i - 1][0]), cur, k);
  }
  if (orbit > 0 && !o.pov) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'entry', part: 'entry', name: 'QUẢ CẦU CHỊU NHIỆT 2,4 M', sub: 'HAI NỬA · BỌC KÍN TÀU ĐỔ BỘ', views: ['sepNear', 'entryFire']},
  {a: 'heatshield', part: 'entry', name: 'NỬA DƯỚI', sub: 'MẶT ĐÓN LUỒNG KHÍ NÓNG', views: ['entryFire']},
  {a: 'engine', part: 'entry', name: 'ĐỘNG CƠ KTDU-425A', sub: 'TÀU MẸ · ĐỐT 60,2 GIÂY', views: ['sepNear']},
  {a: 'wing', part: 'entry', name: 'CÁNH PIN TÀU MẸ', sub: 'ĂNG-TEN NHẬN TÍN HIỆU Ở MẶT SAU'},
  {a: 'hga', part: 'entry', name: 'CHẢO 1,6 M', sub: 'CHUYỂN TIẾP VỀ TRÁI ĐẤT', views: ['sepNear']},
  {a: 'ring', part: 'ring', name: 'VÒNG TIẾP ĐẤT', sub: 'KIM LOẠI ĐỤC LỖ · BẸP ĐỂ ĐỠ VA CHẠM', views: ['surfLander', 'fallLow']},
  {a: 'teeth', part: 'ring', name: 'VÀNH RĂNG CƯA', sub: 'MỚI TỪ VENERA 13 · CHỐNG XOAY KHI RƠI', views: ['fallCloud']},
  {a: 'struts', part: 'ring', name: '18 THANH CHỐNG', sub: 'NỐI VÒNG VỚI QUẢ CẦU'},
  {a: 'hull', part: 'sphere', name: 'VỎ TITAN 80 CM', sub: 'GIOĂNG DÂY VÀNG · CHỊU 10 MPa'},
  {a: 'inside', part: 'sphere', name: '12 CM CÁCH NHIỆT', sub: 'BỌT KG-25 + VỎ TITAN MỎNG'},
  {a: 'heatsink', part: 'sphere', name: 'KHỐI MUỐI HÚT NHIỆT', sub: 'LITI NITRAT · TAN Ở 30 °C'},
  {a: 'cam1', part: 'cams', name: 'CAMERA 1', sub: 'Ô KÍNH THẠCH ANH 10 MM', views: ['surfLander']},
  {a: 'cam2', part: 'cams', name: 'CAMERA 2', sub: 'BÊN ĐỐI DIỆN · QUÉT 180°'},
  {a: 'chart', part: 'cams', name: 'BẢNG MÀU CHUẨN', sub: 'ĐỂ CÂN MÀU ẢNH'},
  {a: 'plate', part: 'plate', name: 'ĐĨA HÃM 2,1 M', sub: 'HÃM TÀU SUỐT GẦN 1 GIỜ RƠI', views: ['fallCloud', 'fallLow', 'surfWide']},
  {a: 'cyl', part: 'plate', name: 'ỐNG CHỨA DÙ', sub: 'QUẤN ĂNG-TEN XOẮN · PHÁT LÊN TÀU MẸ', views: ['surfWide']},
  {a: 'groza', part: 'plate', name: 'GROZA-2', sub: 'ĂNG-TEN VÒNG · MICRO · ĐO SÉT'},
  {a: 'drill', part: 'drill', name: 'MŨI KHOAN GZU', sub: 'KHOAN 2 PHÚT · SÂU 3 CM', views: ['surfDrill', 'surfLander']},
  {a: 'pipes', part: 'drill', name: 'HAI ỐNG LÀM MÁT', sub: 'NỐI VỚI TÀU MẸ · CẮT KHI TÁCH', views: ['surfDrill']},
  {a: 'arm', part: 'drill', name: 'CẦN PrOP-V', sub: 'ẤN XUỐNG ĐẤT ĐO ĐỘ CỨNG'},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02 || view === 'surfCam' || view === 'sepBurn') return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)))
      .map((l) => {
        const a = st.craft.anchors[l.a];
        if (!a) return {l, at: null};
        let vis = true;
        a.traverseAncestors((p) => (vis = vis && p.visible));
        if (!vis) return {l, at: null};
        a.getWorldPosition(wp);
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
    stack(Rc, 1052, 240);
    return out;
  };
}

// ------------------------------------------------------------ the mission state for a sequence's clock
export const missionGeom = (seq, c) => {
  if (seq === 'sep') return {x: sepAt(c)};
  if (seq === 'surface') return {x: surfaceAt(c)};
  return {x: descentAt(c)};
};
// Venus from the separation point: ~2 days out (distance MODEL, not shown), in the sky toward -y -x
const VENUS = {centre: new THREE.Vector3(-0.35, -0.55, -0.76).normalize().multiplyScalar(9.0e8), R: RV};
const SCALE_SEP = 1; // metres

/** g: {x}; d: display {T, section, focus, focusK}; view; since (seconds into the shot) */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, clock: d.T, space: space ? 1 : 0, showEntry: false, showBus: false, caps: 1, drill: 1, arm: 1, chute: [0, 'brake'], fillK: 0.35};
  if (!space) {
    // studio: the lander alone, folded as it lands; the entry part shows the whole stack
    st.caps = 0;
    st.drill = 0;
    st.arm = 0;
    if (d.focus === 'entry') {
      st.showEntry = true;
      st.showBus = true;
      st.section = Math.max(st.section ?? 0, smoother((since - 0.4) / 0.9) * d.focusK);
    }
    if (d.focus === 'sphere') st.section = Math.max(st.section ?? 0, smoother((since - 0.2) / 0.8) * d.focusK);
    if (d.focus === 'cams') st.caps = smoother((since - 0.8) / 1.2);
    if (d.focus === 'drill') {
      st.drill = smoother((since - 0.5) / 1.2);
      st.arm = smoother((since - 1.0) / 1.2);
    }
    st.shadowExt = d.focus === 'entry' || view === 'wide' ? 9 : 5;
    return st;
  }
  st.env = seq === 'sep' ? 'space' : 'atm';
  if (seq === 'sep') {
    st.showEntry = true;
    st.showBus = true;
    st.caps = 0;
    st.drill = 0;
    st.arm = 0;
    st.venus = VENUS;
    st.bus = {dy: x.d * SCALE_SEP, dx: x.busD, rz: (x.slew * D2R) * -1};
    st.flame = x.k;
    st.shadowExt = view === 'sepBurn' ? 60 : 9;
    st.fillK = 0.3;
    return st;
  }
  if (seq === 'entry' || seq === 'fall') {
    Object.assign(st, {h: x.h, alt: x.alt, v: x.v, gam: x.gam, q: x.q, ground: true, caps: 0, drill: 0, arm: 0});
    if (x.stage === 'entry') {
      st.showEntry = true;
      st.heat = Math.min(1, x.q * 1.6);
    } else if (x.stage === 'chute') {
      const s = x.s;
      st.showEntry = s < EV.lower + 6;
      // the pilot and the 6 m² chute pull; then the hemispheres part and the 24 m² brake chute opens
      const open = smoother((s - EV.split) / 2.2);
      st.entryOpen = open + Math.max(0, (s - EV.split) / 4) * open;
      st.chute = s < EV.split ? [smoother((s - EV.chute) / 1.2), 'pilot'] : [smoother((s - EV.split - 0.6) / 1.6), 'brake'];
      if (s < EV.split) st.chute = [smoother((s - EV.chute) / 1.2), 'pilot'];
    }
    // touchdown: a bounce (one, small; MODEL height)
    if (x.stage === 'down') st.alt = 0;
    st.shadowExt = 7;
    st.fillK = 0.25;
    return st;
  }
  // surface
  const s = x.s;
  Object.assign(st, {h: 1900, alt: 0, v: 0, gam: -Math.PI / 2, q: 0, ground: true, caps: x.caps, drill: x.drill > 0 && x.drill < 1 ? Math.min(1, x.drill * 6) : x.drill >= 1 ? 1 : 0, arm: x.arm});
  // the one bounce right after contact (MODEL: 8 cm)
  if (s < 1.4) st.alt = 0.08 * Math.sin(Math.min(1, s / 1.4) * Math.PI);
  st.shadowExt = view === 'surfWide' ? 10 : 6;
  st.fillK = 0.2;
  return st;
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
      dark: SPACE_VIEWS.has(s.view) && s.seq !== 'entry',
      scan: s.view === 'surfCam' ? s.mission : null,
    });
  };
}

/** the camera for a frame: orbit views as {az, el} in radians */
export const resolveCam = (cam, g) => {
  if (cam.pov) return {...cam, yaw: cam.yaw * D2R, pitch: cam.pitch * D2R};
  if (cam.follow && g && g.x.busD !== undefined) return {...cam, tx: cam.tx + g.x.busD, ty: cam.ty - g.x.d - 1.4, az: cam.az * D2R, el: cam.el * D2R};
  return {...cam, az: cam.az * D2R, el: cam.el * D2R};
};

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createV13Stage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true});
    const frame = makeConsoleFrame(ui, st);
    window.CS = st;
    return {
      resize,
      render(t) {
        const {seq, tau} = seqAt(t);
        const c = SEQ[seq].m(tau);
        const g = missionGeom(seq, c);
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const [vt0, view] = viewAt(t);
        const cam = resolveCam(camAt(t, disp.orbit), g);
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 0.9), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: g.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, SEP, SURF};
