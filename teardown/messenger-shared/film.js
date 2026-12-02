// MESSENGER, the film. Three acts, a pure function of t:
//  1. Mercury Orbit Insertion, 18 March 2011: the craft flies top deck first with the sunshade on the Sun, the C
//     thrusters settle the propellant, the LEROS-1b burns ~14.5 minutes (cut open: the three tanks drain), Mercury
//     captures it, cutoff into the 12-hour orbit.
//  2. The parts, in the studio: the sunshade (and the thermal view: ~350 °C in front, ~20 °C behind), the panels turning
//     away from the Sun, the tanks, the instruments and MDIS on its pivot, the 3.6 m magnetometer boom, the phased
//     arrays, the exploded set.
//  3. 30 April 2015: out of propellant and helium, the last arc comes down over the ridge north of Shakespeare basin at
//     3.91 km/s; the impact, seen from the ground in slow motion; the ejecta; the 16 m crater.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {MOI} from './mission.js';
import {endGeom, moiGeom} from './geom.js';
import {createMessengerStage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'moi', view: 'approach'},
  {t: 0.4, display: 'labels'},
  {t: 3.0, view: 'deck'},
  {t: 5.4, view: 'burn'},
  {t: 8.2, view: 'tanks'},
  {t: 8.4, display: 'section'},
  {t: 11.6, display: 'section'},
  {t: 11.8, view: 'orbitWide'},
  {t: 15.0, part: 'shade'},
  {t: 16.2, display: 'thermal'},
  {t: 18.8, display: 'thermal'},
  {t: 19.2, part: 'power'},
  {t: 22.0, part: 'prop'},
  {t: 22.6, display: 'section'},
  {t: 24.8, display: 'section'},
  {t: 25.2, part: 'sci'},
  {t: 28.0, part: 'mag'},
  {t: 30.6, part: 'comm'},
  {t: 33.2, part: 'comm'},
  {t: 33.4, display: 'exploded'},
  {t: 36.6, display: 'exploded'},
  {t: 37.4, seq: 'end', view: 'high'},
  {t: 40.6, view: 'chase'},
  {t: 44.0, view: 'skim'},
  {t: 47.0, view: 'ground'},
  {t: 50.6, view: 'crater'},
  {t: 54.4, view: 'craterTop'},
];
export const DURATION = 59;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'MESSENGER', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
// MOI: seconds from ignition. The burn (870 s) runs over film 5.0 -> 14.2
const KF_MOI = [[0, -420], [3.0, -110], [4.4, -8], [5.0, 0], [8.2, 300], [11.8, 640], [14.2, MOI.burn], [15.0, MOI.burn + 60], [37.4, MOI.burn + 600]];
// END: seconds from impact. The last 0.3 s in slow motion (x1/7), the aftermath at ~x4
const KF_END = [[0, -600], [3.2, -140], [6.6, -32], [9.6, -1.2], [10.8, -0.25], [11.6, 0.0], [13.2, 0.6], [17.0, 18], [21.6, 40]];
export const SEQ = {
  moi: {dur: KF_MOI[KF_MOI.length - 1][0], m: piece(KF_MOI)},
  end: {dur: KF_END[KF_END.length - 1][0], m: piece(KF_END)},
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

// ------------------------------------------------------------ views
// space views: the world is craft-centred (MOI: the craft's axes at mid-burn, Mercury toward -x, the Sun +z;
// END: the impact site's frame, +x east, +y up, -z north). Studio views: the craft frame (+y top deck, +z the Sun side).
export const SPACE_VIEWS = new Set(['approach', 'deck', 'burn', 'tanks', 'orbitWide', 'high', 'chase', 'skim', 'ground', 'crater', 'craterTop']);
export const VIEW_FN = {
  // MOI
  // MOI: az/el are offsets from the point opposite Mercury (rel), so the planet fills the background
  approach: (u) => ({rel: 1, tx: 0, ty: 0.2, tz: 0, az: 38 + 2.4 * u, el: 10, d: 15, sx: 0, sy: -10}),
  deck: (u) => ({rel: 1, tx: 0, ty: 0.9, tz: 0, az: 20 + 3 * u, el: 26, d: 6.5, sx: 0, sy: -10}),
  burn: (u) => ({rel: 1, tx: 0, ty: 0.6, tz: 0, az: 62 + 3 * u, el: -8, d: 13, sx: 0, sy: -10}),
  tanks: (u) => ({tx: 0, ty: 0.0, tz: 0, az: 129 + 2 * u, el: 10, d: 7.2, sx: 0, sy: -10}),
  orbitWide: (u) => ({rel: 1, tx: 0, ty: 0.4, tz: 0, az: 50 + 2 * u, el: -12, d: 30 + 1.5 * u, sx: 0, sy: -10}),
  // studio
  hero: (u) => ({tx: 0, ty: 0, tz: 0, az: 38 + 2.2 * u, el: 14, d: 13, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 0, tz: -0.6, az: 62 + 1.6 * u, el: 20, d: 17, sx: 0, sy: -24}),
  under: (u) => ({tx: 0, ty: -0.4, tz: 0, az: 30 + 2 * u, el: -34, d: 12, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 0.3, tz: 0, az: 20 + 2 * u, el: 62, d: 13, sx: 0, sy: -24}),
  shade: (u) => ({tx: 0, ty: 0, tz: 0.6, az: 24 + 3 * u, el: 10, d: 9.5, sx: 0, sy: -24}),
  power: (u) => ({tx: 0.9, ty: 0, tz: 0, az: 34 + 2.5 * u, el: 18, d: 12, sx: 0, sy: -24}),
  prop: (u) => ({tx: 0, ty: 0.2, tz: 0, az: 129 + 3 * u, el: 18, d: 6.4, sx: 0, sy: -24}),
  sci: (u) => ({tx: 0, ty: -0.9, tz: 0, az: 150 + 4 * u, el: -22, d: 5.6, sx: 0, sy: -24}),
  mag: (u) => ({tx: 0, ty: 0.3, tz: -1.6, az: 112 + 2 * u, el: 14, d: 11, sx: 0, sy: -24}),
  comm: (u) => ({tx: 0, ty: 0.6, tz: -0.4, az: 160 + 3 * u, el: 14, d: 6.2, sx: 0, sy: -24}),
  // END (chase: behind along the track, heading 13 deg; the camera trails the craft)
  high: (u) => ({local: 1, tx: 0, ty: 0, tz: 0, az: 150 + 3 * u, el: 30, d: 14, sx: 0, sy: -10}),
  chase: (u) => ({local: 1, tx: 0, ty: 0, tz: 0, az: -13 + 22 - 2 * u, el: 9, d: 13, sx: 0, sy: -10}),
  skim: (u) => ({local: 1, tx: 0, ty: 0, tz: 0, az: -13 + 52 + 6 * u, el: 2, d: 10, sx: 0, sy: -10}),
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
// the free cameras of the impact: on the ground near the site, looking up the track; then over the crater
const V3 = THREE.Vector3;
const groundCam = (g, u) => {
  const site = g.site;
  // 380 m east of the track, 300 m short of the site, 2.5 m up: the craft passes in front, a telephoto follows it in
  const along = new V3(0.225, 0, -0.974).normalize();
  const side = new V3(0.974, 0, 0.225);
  const pos = site.clone().addScaledVector(along, -300).addScaledVector(side, 380).add(new V3(0, 38, 0));
  const tgt = g.x.hit ? site.clone().add(new V3(0, 6, 0)) : new V3(0, 0, 0);
  const dist = pos.distanceTo(tgt);
  const fov = Math.min(34, Math.max(7, (2 * Math.atan(g.x.hit ? 70 / dist : 16 / dist) * 180) / Math.PI));
  return {pos, look: tgt, tx: tgt.x, ty: tgt.y, tz: tgt.z, d: dist, fov};
};
const craterCam = (g, u, top) => {
  const site = g.site;
  const a = (top ? 200 : 120 + 3 * u) * D2R;
  const r = top ? 34 - 0.6 * u : 130 - 6 * u;
  const h = top ? 17 - 0.3 * u : 36 - 1 * u;
  const pos = site.clone().add(new V3(Math.sin(a) * r, h, Math.cos(a) * r));
  const look = site.clone().add(new V3(0, top ? 0 : 4, 0));
  return {pos, look, tx: look.x, ty: look.y, tz: look.z, d: r};
};
export const FREE = {ground: groundCam, crater: (g, u) => craterCam(g, u, false), craterTop: (g, u) => craterCam(g, u, true)};

export const camAt = (t, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  if (FREE[name]) return {free: name, u: t - VIEWS[i][0]};
  const cur = VIEW_FN[name](t - VIEWS[i][0]);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  // a cut between space and the studio (or into a free camera) is a cut, not a move
  if (prev && !FREE[prev] && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && !(name === 'high') && !!VIEW_FN[prev](0).rel === !!cur.rel) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[prev](t - VIEWS[i - 1][0]), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'shade', part: 'shade', name: 'TẤM CHẮN NẮNG 2,5 × 2 M', sub: 'VẢI GỐM NEXTEL · ~350 °C', views: ['approach', 'hero', 'wide']},
  {a: 'shadeEdge', part: 'shade', name: 'KHUNG TITAN', sub: 'CHE KÍN THÂN TỚI 12° LỆCH'},
  {a: 'panel', part: 'power', name: 'TẤM PIN 1,5 × 1,65 M', sub: '⅔ GƯƠNG · ⅓ TẾ BÀO GaAs', views: ['approach', 'hero', 'orbitWide']},
  {a: 'battery', part: 'power', name: 'ẮC QUY NiH₂ 23 AH', sub: '11 BÌNH · 24,5 KG'},
  {a: 'lva', part: 'prop', name: 'ĐỘNG CƠ CHÍNH LEROS-1B', sub: '~670 N · XẢ VỀ PHÍA TRƯỚC', views: ['deck', 'burn']},
  {a: 'thr', part: 'prop', name: 'MODULE ĐẦU PHUN', sub: '22 N + 4,4 N · LẮNG NHIÊN LIỆU', views: ['deck']},
  {a: 'ot', part: 'prop', name: 'BÌNH N₂O₄ (OXY HOÁ)', sub: 'Ø 0,56 × 1,04 M · VỎ 0,5 MM', views: ['tanks']},
  {a: 'ft', part: 'prop', name: 'BÌNH HYDRAZIN', sub: '2 × 178 KG LÚC PHÓNG', views: ['tanks']},
  {a: 'he', part: 'prop', name: 'BÌNH HELI', sub: '2,27 KG · VỀ SAU THÀNH NHIÊN LIỆU', views: []},
  {a: 'mdis', part: 'sci', name: 'CAMERA MDIS', sub: 'KHỚP XOAY −40° … +50°'},
  {a: 'mla', part: 'sci', name: 'LASER ĐO CAO MLA', sub: '4 THẤU KÍNH SAPPHIRE'},
  {a: 'grs', part: 'sci', name: 'PHỔ KẾ TIA GAMMA', sub: 'GERMANI LÀM LẠNH −183 °C'},
  {a: 'mascs', part: 'sci', name: 'PHỔ KẾ MASCS', sub: 'TỬ NGOẠI + HỒNG NGOẠI'},
  {a: 'mag', part: 'mag', name: 'CẦN TỪ KẾ 3,6 M', sub: 'NẰM TRONG BÓNG TẤM CHẮN', views: ['orbitWide', 'wide']},
  {a: 'magTip', part: 'mag', name: 'CẢM BIẾN TỪ KẾ', sub: 'CÓ TẤM CHE NẮNG RIÊNG'},
  {a: 'paa', part: 'comm', name: 'ĂNG-TEN MẢNG PHA (SAU)', sub: '8 THANH ỐNG DẪN SÓNG · ±60°'},
  {a: 'bus', part: 'bus', name: 'THÂN COMPOSITE 1,85 M', sub: 'BỌC KAPTON VÀNG ~20 LỚP', views: ['hero']},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)))
      .map((l) => {
        st.craft.anchors[l.a].getWorldPosition(wp);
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
    stack(Lc, 336, 210);
    stack(Rc, 1072, 220);
    return out;
  };
}

// ------------------------------------------------------------ the craft's state
export const missionGeom = (seq, c) => (seq === 'moi' ? moiGeom(c) : endGeom(c));
/** g: geometry; d: display {T, section, explode, focus, focusK, thermal}; view; tau (seconds into the view) */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {section: d.section, explode: space ? 0 : d.explode, focus: space ? null : d.focus, focusK: d.focusK * (1 - (d.thermal ?? 0)), clock: d.T, thermal: space ? 0 : d.thermal, spaceK: space ? 1 : 0, geom: g};
  if (seq === 'moi') {
    Object.assign(st, {burn: x.k, settle: x.settle, fillOx: x.fillOx, fillFuel: x.fillFuel, panelDeg: 90 + Math.min(70, 50 + 0 * x.s), mdisDeg: 0});
  } else {
    Object.assign(st, {burn: 0, settle: 0, fillOx: 0.0, fillFuel: 0.01, panelDeg: 162, mdisDeg: -20, impactT: x.s >= 0 ? x.s : -1, hideCraft: x.s >= 0});
  }
  // the parts tour animates its own pieces
  if (!space) {
    if (d.focus === 'power') st.panelDeg = 90 + 72 * smoother(since / 1.8);
    if (d.focus === 'sci') st.mdisDeg = -40 + 90 * (0.5 - 0.5 * Math.cos(Math.min(1, since / 2.6) * Math.PI));
    // the parts tour shows the tanks as loaded at launch (N2O4 ~80 %, hydrazine ~88 % of 210 L)
    if (d.focus === 'prop' || d.focus === null) {
      st.fillOx = 0.8;
      st.fillFuel = 0.88;
    }
  }
  st.shadowExt = view === 'mag' || view === 'orbitWide' ? 6.5 : view === 'wide' || view === 'power' ? 5.5 : 4.5;
  st.fillK = view === 'tanks' || view === 'deck' ? 0.9 : 0.5;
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
      thermalK: s.thermalK ?? 0,
      offSun: s.offSun,
      slow: s.slow,
    });
  };
}

/** the camera for a frame: orbit views as {az, el} in radians, free ones as {pos, look} */
export const resolveCam = (cam, g) => {
  if (cam.free) return FREE[cam.free](g, cam.u);
  if (cam.local) {
    // END: az/el in the local frame at the craft (its up is not the site's up 1,600 km out)
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), g.up);
    const a = cam.az * D2R;
    const e = cam.el * D2R;
    const dir = new V3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).applyQuaternion(q);
    const look = new V3(cam.tx, cam.ty, cam.tz);
    return {...cam, pos: look.clone().addScaledVector(dir, cam.d), look, up: g.up};
  }
  if (cam.rel) {
    const c = g.centre.clone().normalize().negate();
    return {...cam, az: Math.atan2(c.x, c.z) + cam.az * D2R, el: Math.asin(c.y) + cam.el * D2R};
  }
  return {...cam, az: cam.az * D2R, el: cam.el * D2R};
};

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
// the neighbouring frame at 30 fps (the slowest rate the film is captured at: the QC pass, Reels; at 60 fps it is two
// frames), the one before, or after across a cut or a sequence change: its geometry and camera give the stage the ground
// step, so relief the ground carries further than its own size per frame is filtered (no strobe)
const FRAME = 1 / 30;
const neighbour = (t) => {
  const here = viewAt(t)[0];
  const tp = t - FRAME >= 0 && viewAt(t - FRAME)[0] === here && seqAt(t - FRAME).seq === seqAt(t).seq ? t - FRAME : t + FRAME;
  const {seq, tau} = seqAt(tp);
  const g = missionGeom(seq, SEQ[seq].m(tau));
  return {geom: g, cam: resolveCam(camAt(tp, displayAt(tp).orbit), g)};
};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createMessengerStage({canvas});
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
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 0.9), explode: easedDisplay('exploded', t, 0.9), focus: focus || pf, focusK: fk, thermal: easedDisplay('thermal', t, 0.8)}, view, t - Math.max(vt0, fAt)), cam, neighbour(t));
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t) * (seq === 'end' ? 0 : 1);
        frame({mission: g.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, thermalK: easedDisplay('thermal', t, 0.5), offSun: g.offSun, slow: seq === 'end' && c > -0.3 && c < 0.05});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
