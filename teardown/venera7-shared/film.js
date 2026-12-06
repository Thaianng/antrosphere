// Venera 7, the film. A pure function of t:
//  1. 15 December 1970, after 120 days: the stack falls toward the night side of Venus, still in sunlight; it passes
//     into the planet's shadow at ≈346 km [D] and the capsule leaves the bus at 135 km.
//  2. Entry at 11.5 km/s: the plasma, 350 g; the bus, with no heat shield, falls behind and burns up.
//  3. The chute: covers off, the 2.8 m² cone reefed like a goblet; at 200 °C the cord melts and it opens; at minute 19 it
//     fails (14 -> 26 m/s); it collapses; the ground at ~16.5 m/s, a bounce, the capsule tips over.
//  4. On the ground: the signal drops to 3 % and stays there for 23 minutes.
//  5. The parts, in the studio: the shell, the titanium sphere (cut open), the chute, the antenna, the sensors, the bus.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {DESC, EV, GAMMA, RV, stateAt, SURF} from './mission.js';
import {createV7Stage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'arrive', view: 'approach'},
  {t: 0.4, display: 'labels'},
  {t: 4.2, view: 'shadow'},
  {t: 7.0, seq: 'entry', view: 'entryBus'},
  {t: 9.6, view: 'entryFire'},
  {t: 14.0, seq: 'chute', view: 'chuteOut'},
  {t: 17.6, view: 'chuteOpen'},
  {t: 21.6, view: 'chuteTear'},
  {t: 26.0, view: 'fallLow'},
  {t: 30.0, seq: 'surface', view: 'surfTip'},
  {t: 34.4, view: 'surfWide'},
  {t: 41.0, view: 'hero'},
  {t: 43.0, part: 'capsule'},
  {t: 45.8, part: 'ti'},
  {t: 48.8, part: 'chute'},
  {t: 52.2, part: 'antenna'},
  {t: 55.0, part: 'instr'},
  {t: 57.8, part: 'bus'},
  {t: 61.0, part: 'bus'},
];
export const DURATION = 66;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Venera 7', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
// mission clock (s from touchdown) against seconds into each sequence
const KF = {
  arrive: [[0, EV.entry - 130], [4.2, EV.entry - 40], [6.6, EV.entry - 2], [7.0, EV.entry]],
  entry: [[0, EV.entry], [1.6, EV.entry + 5], [3.6, EV.peak + 1], [5.6, EV.chute - 6], [7.0, EV.chute - 1]],
  chute: [[0, EV.chute - 1], [1.4, EV.chute + 2], [3.6, EV.chute + 60], [4.4, EV.reef - 20], [5.8, EV.reef + 14], [7.2, EV.tear - 30], [8.6, EV.tear + 12], [11.0, EV.collapse - 60], [12.4, EV.collapse + 30], [14.4, -6], [16.0, 0]],
  surface: [[0, 0], [1.4, 1.2], [3.0, 3.2], [4.4, 40], [8.0, SURF.signal - 40], [9.6, SURF.signal + 8], [11.0, SURF.signal + 20]],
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

// ------------------------------------------------------------ views (the capsule's ground point at the origin, +y up;
// in flight the world is craft-centred and the velocity lies in the x-y plane, heading +x and down)
// the bus's distance behind the capsule (MODEL: it has far more drag per kilo) against s after the entry, and the entry
// sequence's clock for the bus shot (KF.entry: 3.1 s per film second, then 2.6)
const busBack = (tb) => 1 + 0.5 * tb + 0.5 * tb * tb;
const busTb = (u) => (u < 1.6 ? 3.1 * u : 5 + 2.6 * (u - 1.6));
export const SPACE_VIEWS = new Set(['approach', 'shadow', 'entryFire', 'entryBus', 'chuteOut', 'chuteOpen', 'chuteTear', 'fallLow', 'surfTip', 'surfWide']);
export const VIEW_FN = {
  // from above and behind, looking down toward the dawn side: the night side fills the lower frame, the crescent beyond
  approach: (u) => ({tx: 0, ty: -0.6, tz: 0, az: 238 + 2.0 * u, el: 30, d: 11.5 - 0.3 * u, sx: 0, sy: -10, fov: 40}),
  shadow: (u) => ({tx: 0, ty: -0.4, tz: 0, az: 290 + 2.4 * u, el: 26, d: 9.5, sx: 0, sy: -10, fov: 40}),
  entryFire: (u) => ({tx: 0, ty: 0.6, tz: 0, az: 300 + 3 * u, el: 12, d: 6.4 - 0.15 * u, sx: 0, sy: -10, fov: 34}),
  // framed on the midpoint between the capsule and the bus falling behind it (upstream, -v = (-0.73, 0.68))
  entryBus: (u) => {
    const b = busBack(busTb(u)) / 2;
    return {tx: -0.73 * b, ty: 0.6 + 0.68 * b, tz: 0, az: 10 + 2 * u, el: 8, d: 9 + 3.2 * b, sx: 0, sy: -10, fov: 34};
  },
  chuteOut: (u) => ({tx: 0, ty: 2.1, tz: 0, az: 40 + 2 * u, el: -2, d: 11.5, sx: 0, sy: -10, fov: 36}),
  chuteOpen: (u) => ({tx: 0, ty: 2.5, tz: 0, az: 75 + 2 * u, el: 6, d: 10.5, sx: 0, sy: -10, fov: 36}),
  chuteTear: (u) => ({tx: 0, ty: 2.4, tz: 0, az: 120 + 2.4 * u, el: -8, d: 10, sx: 0, sy: -10, fov: 36}),
  fallLow: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 30 + 1.4 * u, el: 12 - 0.6 * u, d: 8 - 0.2 * u, sx: 0, sy: -10, fov: 38}),
  surfTip: (u) => ({tx: 0.2, ty: 0.55, tz: 0, az: 18 + 1.6 * u, el: 14, d: 6.8, sx: 0, sy: -10}),
  surfWide: (u) => ({tx: 0.2, ty: 0.5, tz: 0, az: 330 + 1.8 * u, el: 18 + 0.4 * u, d: 8 + 0.25 * u, sx: 0, sy: -10}),
  // studio
  hero: (u) => ({tx: 0, ty: 0.72, tz: 0, az: 38 + 2.2 * u, el: 14, d: 5.2, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 0.2, tz: 0, az: 52 + 1.6 * u, el: 16, d: 11, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 30 + 2 * u, el: 52, d: 5.2, sx: 0, sy: -24}),
  low: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 210 + 2 * u, el: -4, d: 5, sx: 0, sy: -24}),
  capsule: (u) => ({tx: 0, ty: 0.62, tz: 0, az: 40 + 2.4 * u, el: 10, d: 4.4, sx: 0, sy: -24}),
  ti: (u) => ({tx: 0, ty: 0.62, tz: 0, az: 14 + 2 * u, el: 12, d: 4.0, sx: 0, sy: -24}),
  chute: (u) => ({tx: 0, ty: 2.45, tz: 0, az: 40 + 2.4 * u, el: 6, d: 13.5, sx: 0, sy: -24}),
  antenna: (u) => ({tx: 0, ty: 1.2, tz: 0, az: 60 + 2 * u, el: 24, d: 3.6, sx: 0, sy: -24}),
  instr: (u) => ({tx: -0.1, ty: 0.85, tz: -0.1, az: 205 + 2 * u, el: 18, d: 3.2, sx: 0, sy: -24}),
  bus: (u) => ({tx: 0, ty: 1.3, tz: 0, az: 36 + 2.4 * u, el: 12, d: 12, sx: 0, sy: -24}),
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
const NO_MOVE = new Set(['entryBus', 'entryFire']);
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
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'capsule', part: 'capsule', name: 'KHOANG ĐỔ BỘ ≈500 KG', sub: 'VỎ HÌNH TRỨNG · CÁCH NHIỆT', views: ['approach', 'entryFire', 'surfTip']},
  {a: 'lower', part: 'capsule', name: 'NỬA DƯỚI', sub: 'SỢI THỦY TINH · ĐÓN LUỒNG KHÍ NÓNG', views: ['entryFire']},
  {a: 'ring', part: 'capsule', name: 'VÒNG GIẢM CHẤN', sub: 'ĐỠ CÚ VA KHI CHẠM ĐẤT', views: ['fallLow']},
  {a: 'ti', part: 'ti', name: 'QUẢ CẦU TITAN', sub: 'CHỊU 180 ATM'},
  {a: 'batt', part: 'ti', name: 'PIN CHÌ–KẼM', sub: 'SẠC TỪ TÀU MẸ TRƯỚC KHI TÁCH'},
  {a: 'tx', part: 'ti', name: 'MÁY PHÁT 922 MHZ', sub: '1 BIT MỖI GIÂY'},
  {a: 'comm', part: 'ti', name: 'BỘ CHUYỂN MẠCH', sub: 'HỎNG · CHỈ CÒN GỬI NHIỆT ĐỘ'},
  {a: 'chute', part: 'chute', name: 'DÙ 2,8 M²', sub: '4 LỚP VẢI SỢI THỦY TINH', views: ['chuteOut', 'chuteOpen', 'chuteTear']},
  {a: 'chutePack', part: 'chute', name: 'HỘP DÙ', sub: 'HAI NẮP BẬT RA', views: []},
  {a: 'antenna', part: 'antenna', name: 'ĂNG-TEN XOẮN', sub: 'PHÁT THẲNG LÊN TRỜI', views: ['surfWide']},
  {a: 'ports', part: 'instr', name: 'NHIỆT KẾ · ÁP KẾ', sub: 'THÒ QUA LỚP VỎ'},
  {a: 'bus', part: 'bus', name: 'TÀU MẸ', sub: 'KHÔNG CÓ LÁ CHẮN NHIỆT', views: ['approach']},
  {a: 'panel', part: 'bus', name: 'PIN MẶT TRỜI', sub: '2 TẤM · 2,4 M² (THEO VENERA 4)', views: ['approach']},
  {a: 'hga', part: 'bus', name: 'CHẢO 2,3 M', sub: 'PHẦN GIỮA CỨNG · VIỀN LƯỚI'},
  {a: 'engine', part: 'bus', name: 'ĐỘNG CƠ CHỈNH QUỸ ĐẠO', sub: 'ĐỐT 2/10 VÀ 17/11/1970'},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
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
      .filter((x) => x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 150 && x.at[1] < 740);
    const Lc = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const Rc = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 170;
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
export const missionGeom = (seq, c) => ({x: stateAt(c)});
// the Sun 19 deg below the local horizon toward +x (≈2,000 km into the night [LAV-7]; the azimuth: MODEL)
const NIGHT = 2000e3 / RV;
const SUN_DIR = new THREE.Vector3(Math.cos(NIGHT), -Math.sin(NIGHT), 0).normalize();
// height on the way in (the straight path at the fitted angle, before the entry)
const hArrive = (s) => DESC.h0 + Math.max(0, EV.entry - s) * DESC.v0 * Math.sin(-GAMMA * D2R);
// in Venus's shadow when the distance from the Sun line is under one radius (cylinder shadow) [D]: 0.945 (R + h) < R
// (the craft sits NIGHT radians past the terminator, so its distance from the Sun line is (R + h) cos NIGHT)
const sunLit = (h) => smoother(((RV + h) * Math.cos(NIGHT) - RV) / 15e3 + 0.5);
export const SHADOW_H = RV / Math.cos(NIGHT) - RV; // ≈ 346 km [D]

/** g: {x}; d: display {T, section, focus, focusK}; view; since (seconds into the shot) */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, clock: d.T, space: space ? 1 : 0, showBus: false, covers: 0, chute: [0, 0, 0, 0, 0], fillK: 0.35, night: false};
  if (!space) {
    // studio: the capsule alone as it lands; the bus part shows the whole stack (lifted onto its feet)
    // (only once the camera has pulled back most of the way from the last close part view: 1.6 s blend)
    if (d.focus === 'bus' && d.focusK > 0.01 && since > 0.9) {
      st.showBus = true;
      st.lift = 2.34 * smoother((since - 0.9) / 0.7) * smoother(d.focusK * 1.4);
    }
    if (d.focus === 'ti') st.section = Math.max(st.section ?? 0, smoother((since - 0.3) / 0.9) * d.focusK);
    if (d.focus === 'capsule') st.section = Math.max(st.section ?? 0, smoother((since - 1.2) / 0.9) * d.focusK * 0.0);
    if (d.focus === 'chute') {
      st.covers = smoother(since / 0.5);
      st.chute = [smoother((since - 0.2) / 0.8), smoother((since - 1.2) / 1.2), 0, 0, since];
    }
    st.shadowExt = d.focus === 'bus' || d.focus === 'chute' || view === 'wide' ? 9 : 4;
    return st;
  }
  st.night = true;
  if (seq === 'arrive') {
    st.env = 'space';
    st.showBus = true;
    const h = hArrive(x.s);
    st.venus = {centre: new THREE.Vector3(0, -(RV + h), 0), R: RV};
    st.keySun = SUN_DIR;
    st.domeSun = SUN_DIR;
    st.sunLit = sunLit(h);
    st.vdir = new THREE.Vector3(Math.cos(GAMMA * D2R), Math.sin(GAMMA * D2R), 0);
    st.hNow = h;
    // the capsule leaves at 135 km on springs (MODEL: 0.5 m/s)
    const sep = Math.max(0, x.s - (EV.entry - 2));
    st.bus = {dx: 0, dy: 0.5 * sep, rz: 0, burn: 0, breakup: 0};
    st.shadowExt = 7;
    st.fillK = 0.22;
    return st;
  }
  st.env = 'atm';
  st.domeSun = SUN_DIR;
  Object.assign(st, {h: x.h, alt: x.h, v: x.v, gam: x.gam, q: x.q, ground: true});
  if (seq === 'entry') {
    st.vdir = new THREE.Vector3(Math.cos(x.gam), Math.sin(x.gam), 0);
    st.heat = Math.min(1, x.q * 1.5);
    // the bus: far more drag per kilo, it falls behind along -v, glows and breaks up (MODEL distances)
    const tb = x.s - EV.entry;
    const back = busBack(tb);
    st.showBus = back < 600;
    // in the capsule's own axes (the pose turns the stack so -v is +y): upstream and off to the side
    st.bus = {dx: 1.5 + 0.4 * tb, dy: -back, rz: 0.25 * tb, burn: smoother((tb - 0.8) / 2.5), breakup: smoother((tb - 3) / 4)};
    st.shadowExt = 10;
    st.fillK = 0.25;
    return st;
  }
  if (seq === 'chute') {
    st.covers = smoother((x.s - EV.chute) / 0.6);
    st.chute = [x.chuteK, x.reef, x.tear, x.col, x.s * 0.05];
    st.shadowExt = 9;
    st.fillK = 0.45;
    return st;
  }
  // surface
  Object.assign(st, {h: 0, alt: 0, v: 0, rest: true, tip: x.tip, bounce: x.bounce});
  st.shadowExt = view === 'surfWide' ? 8 : 5;
  st.fillK = 0.22;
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
      dark: SPACE_VIEWS.has(s.view),
      night: SPACE_VIEWS.has(s.view) && s.seq !== 'arrive',
    });
  };
}

/** the camera for a frame: orbit views as {az, el} in radians */
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createV7Stage({canvas});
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
        const cam = resolveCam(camAt(t, disp.orbit));
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 0.9), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: g.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, SURF};
