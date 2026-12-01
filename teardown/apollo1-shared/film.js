// Apollo 1, the film. A pure function of t:
//  1. LC-34 after dark, 27 January 1967: the Saturn IB without propellant, the towers, the White Room against the hatch;
//     counting held at T-10 min; the crew has been in the cabin for five and a half hours.
//  2. The parts, in the studio: the shell, the three couches, the console, the ECU low in the left bay, the three-layer
//     hatch, the service module.
//  3. The fire, as a schematic in a cut-open cabin, crew not shown: the voltage transient, the call at 18:31:04.7, the
//     pressure climbing to the rupture 14.7 s later, the rush, the smoke.
//  4. The rescue: the three hatch layers off, 5 min 27 s after the call.
//  5. After: the one-piece hatch opening outward in 7 s; the names.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {afterAt, fireSeq, padAt, rescueAt, CALL} from './mission.js';
import {INSIDE} from './craft.js';
import {createApolloStage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'pad', view: 'padWide'},
  {t: 0.4, display: 'labels'},
  {t: 5.2, view: 'padUp'},
  {t: 10.0, view: 'hero'},
  {t: 12.4, part: 'shell'},
  {t: 15.0, part: 'couch'},
  {t: 18.2, part: 'mdc'},
  {t: 21.0, part: 'ecu'},
  {t: 24.2, part: 'hatch'},
  {t: 26.8, display: 'exploded'},
  {t: 29.4, display: 'exploded'},
  {t: 29.6, part: 'sm'},
  {t: 32.4, part: 'sm'},
  {t: 32.6, seq: 'fire', view: 'cabin'},
  {t: 38.4, view: 'cabinOrigin'},
  {t: 46.0, view: 'cabinWide'},
  {t: 56.6, seq: 'rescue', view: 'whiteRoom'},
  {t: 67.6, seq: 'after', view: 'uniOpen'},
];
export const DURATION = 84;
export const MEMO = 77.0; // the names
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Apollo 1', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
// seconds from the call against seconds into the sequence
const KF = {
  pad: [[0, -640], [10, -560], [32.6, -420]],
  fire: [[0, -14], [3, -10.5], [5.8, -2], [8.4, 1.5], [12.4, 7.3], [15.6, 12.6], [17.6, 14.7], [20.0, 17.8], [24.0, 30]],
  rescue: [[0, 20], [2.4, 100], [5.4, 200], [8.4, 300], [9.6, 327], [11.0, 345]],
  after: [[0, -1], [1.2, 0], [6.2, 7], [16.4, 10]],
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

// ------------------------------------------------------------ views
// pad views: the pad frame (+y up, the umbilical tower on +z, the CM's base ~66 m up); every other view: the CM frame
// (+y the apex, +z the hatch, +x the crew's right).
export const PAD_VIEWS = new Set(['padWide', 'padUp']);
export const DARK_VIEWS = new Set(['cabin', 'cabinOrigin', 'cabinWide', 'whiteRoom']);
export const SPACE_VIEWS = new Set([...PAD_VIEWS, ...DARK_VIEWS]);
export const VIEW_FN = {
  padWide: (u) => ({tx: 0, ty: 44, tz: 0, az: 200 + 0.8 * u, el: 6 + 0.3 * u, d: 190 - 2 * u, sx: 0, sy: -10}),
  padUp: (u) => ({tx: 0, ty: 67.6, tz: 1.2, az: 98 + 1.0 * u, el: 3, d: 13.5 - 0.15 * u, sx: 0, sy: -10, fov: 40}),
  cabin: (u) => ({tx: 0, ty: 1.15, tz: 0, az: 34 + 0.8 * u, el: 30, d: 7.2 - 0.08 * u, sx: 0, sy: -10}),
  cabinOrigin: (u) => ({tx: -0.7, ty: 0.85, tz: -0.4, az: 48 + 0.8 * u, el: 24, d: 4.4 - 0.05 * u, sx: 0, sy: -10}),
  cabinWide: (u) => ({tx: 0, ty: 1.1, tz: 0, az: 30 + 0.6 * u, el: 34, d: 7.6, sx: 0, sy: -10}),
  whiteRoom: (u) => ({tx: 0, ty: 1.45, tz: 1.2, az: 10 + 0.5 * u, el: 14, d: 4.6 - 0.04 * u, sx: 0, sy: -10}),
  // studio
  hero: (u) => ({tx: 0, ty: -1.0, tz: 0, az: 34 + 2.2 * u, el: 12, d: 19, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: -1.8, tz: 0, az: 62 + 1.6 * u, el: 16, d: 24, sx: 0, sy: -24}),
  under: (u) => ({tx: 0, ty: -2.0, tz: 0, az: 30 + 2 * u, el: -32, d: 16, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 1.0, tz: 0, az: 20 + 2 * u, el: 62, d: 11, sx: 0, sy: -24}),
  shell: (u) => ({tx: 0, ty: 1.3, tz: 0, az: 30 + 3 * u, el: 12, d: 9, sx: 0, sy: -24}),
  couch: (u) => ({tx: 0, ty: 1.05, tz: 0, az: 34 + 2 * u, el: 32, d: 6.4, sx: 0, sy: -24}),
  mdc: (u) => ({tx: 0, ty: 1.35, tz: 0.1, az: 18 + 2 * u, el: 42, d: 5.0, sx: 0, sy: -24}),
  ecu: (u) => ({tx: -0.75, ty: 0.75, tz: -0.4, az: 50 + 2 * u, el: 36, d: 4.6, sx: 0, sy: -24}),
  hatch: (u) => ({tx: 0, ty: 1.45, tz: 1.2, az: 22 + 2 * u, el: 14, d: 5.2, sx: 0, sy: -24}),
  sm: (u) => ({tx: 0, ty: -2.8, tz: 0, az: 40 + 2.5 * u, el: 8, d: 14, sx: 0, sy: -24}),
  exploded: (u) => ({tx: 0, ty: 0.2, tz: 0.4, az: 30 + 2 * u, el: 10, d: 16, sx: 0, sy: -24}),
  uniOpen: (u) => ({tx: 0.2, ty: 1.45, tz: 1.2, az: 28 + 1.2 * u, el: 12, d: 5.4, sx: 0, sy: -24}),
  wideCut: (u) => ({tx: 0, ty: -0.6, tz: 0, az: 40 + 2 * u, el: 14, d: 17, sx: 0, sy: -24}),
};
const VIEWS = [];
{
  let f = null;
  for (const e of SCRIPT) {
    if (e.view) VIEWS.push([e.t, e.view]);
    if (e.part) {
      f = f === e.part ? null : e.part;
      VIEWS.push([e.t, f || 'wideCut']);
    }
  }
  VIEWS.push([26.8, 'exploded']);
  VIEWS.sort((a, b) => a[0] - b[0]);
}
const blend = (a, b, k) => {
  const o = {};
  const def = (x, key) => x[key] ?? (key === 'fov' ? 30 : 0);
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = key === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * k : def(a, key) + (def(b, key) - def(a, key)) * k;
  return o;
};
export const camBlend = (a, b, k) => {
  const o = blend(a, b, k);
  o.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * k);
  return o;
};
const place = (v) => (PAD_VIEWS.has(v) ? 'pad' : DARK_VIEWS.has(v) ? 'dark' : 'studio');
export const camAt = (t, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0]);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  // a move only inside one place (pad, dark cabin, studio) and not across the pad -> padUp jump; anything else cuts
  const same = prev && place(prev) === place(name) && !(name === 'padUp') && !(name === 'whiteRoom') && !(name === 'uniOpen');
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
  {a: 'tower', part: '-', name: 'THÁP RỐN 73 M', sub: '4 CẦN NỐI VÀO TÊN LỬA', views: ['padWide'], site: 1},
  {a: 'sib', part: '-', name: 'SATURN IB (AS-204)', sub: 'KHÔNG NẠP NHIÊN LIỆU', views: ['padWide']},
  {a: 'whiteRoom', part: '-', name: 'PHÒNG TRẮNG · 67 M', sub: 'ÔM SÁT CỬA KHOANG LÁI', views: ['padUp'], site: 1},
  {a: 'les', part: '-', name: 'TÊN LỬA THOÁT HIỂM', sub: 'TẤM CHE BPC PHỦ KHOANG LÁI', views: ['padUp']},
  {a: 'shell', part: 'shell', name: 'TẤM CHẮN NHIỆT', sub: 'ABLATOR TRÊN TỔ ONG THÉP', views: ['hero']},
  {a: 'aftShield', part: 'shell', name: 'TẤM CHẮN ĐÁY', sub: 'ABLATOR DÀY NHẤT 6,9 CM'},
  {a: 'crewL', part: 'couch', name: 'GRISSOM · CHỈ HUY', sub: 'GHẾ TRÁI · 40 TUỔI'},
  {a: 'crewC', part: 'couch', name: 'WHITE', sub: 'GHẾ GIỮA · 36 TUỔI'},
  {a: 'crewR', part: 'couch', name: 'CHAFFEE', sub: 'GHẾ PHẢI · 31 TUỔI'},
  {a: 'mdc', part: 'mdc', name: 'BẢNG ĐIỀU KHIỂN CHÍNH', sub: 'NGAY TRÊN MẶT PHI HÀNH ĐOÀN'},
  {a: 'velcro', part: 'mdc', name: 'VELCRO + LƯỚI NYLON', sub: '≈4,4 KG VELCRO TRONG KHOANG'},
  {a: 'leb', part: 'mdc', name: 'KHOANG THIẾT BỊ DƯỚI', sub: 'MÁY TÍNH DẪN ĐƯỜNG'},
  {a: 'ecu', part: 'ecu', name: 'BỘ ĐIỀU HOÀ ECU', sub: 'ỐNG OXY + NƯỚC-GLYCOL'},
  {a: 'origin', part: 'ecu', name: 'NƠI LỬA CÓ LẼ BẮT ĐẦU', sub: 'BÓ DÂY BỌC TEFLON BỊ CỌ', views: ['cabinOrigin']},
  {a: 'relief', part: 'ecu', name: 'VAN XẢ ÁP', sub: 'MỞ RA CŨNG CHỈ CHẬM VỠ < 1 S'},
  {a: 'hatchIn', part: 'hatch', name: 'CỬA TRONG · MỞ VÀO TRONG', sub: '6 CHỐT · ÁP SUẤT ÉP CHẶT', views: ['whiteRoom']},
  {a: 'hatchOut', part: 'hatch', name: 'CỬA NGOÀI CHỊU NHIỆT', sub: '22 CHỐT', views: ['whiteRoom']},
  {a: 'hatchBpc', part: 'hatch', name: 'CỬA TẤM CHE BPC', sub: 'BIẾN DẠNG, PHẢI CẠY', views: ['whiteRoom']},
  {a: 'sm', part: 'sm', name: 'MÔ-ĐUN PHỤC VỤ', sub: 'TỔ ONG NHÔM · 6 KHOANG', views: ['hero']},
  {a: 'sps', part: 'sm', name: 'ĐỘNG CƠ SPS', sub: '91 KN · AJ10-137'},
  {a: 'uni', part: '-', name: 'CỬA MỘT MẢNH (BLOCK II)', sub: 'MỞ RA NGOÀI TRONG 7 GIÂY', views: ['uniOpen']},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)))
      .map((l) => {
        const A = l.site ? st.site.anchors[l.a] : st.craft.anchors[l.a];
        if (!A) return {l, at: null};
        A.getWorldPosition(wp);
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
export const missionGeom = (seq, c) => ({x: seq === 'pad' ? padAt(CALL + c) : seq === 'fire' ? fireSeq(c) : seq === 'rescue' ? rescueAt(c) : afterAt(c)});
const NOFIRE = {k0: 0, k1: 0, k2: 0, k3: 0, sweep: 0, smoke: 0};
/** g: {x}; d: display {T, section, explode, focus, focusK}; view; since */
export function craftState(seq, g, d, view, since = 0) {
  const x = g.x;
  const mode = place(view);
  const inside = d.focus && INSIDE.has(d.focus) ? d.focusK : 0;
  const st = {mode, section: Math.max(d.section, inside), explode: mode === 'studio' ? d.explode : 0, focus: mode === 'studio' ? d.focus : null, focusK: d.focusK, clock: d.T, crew: !(mode === 'studio' && (d.focus === 'ecu' || d.focus === 'mdc') && d.focusK > 0.3), fire: NOFIRE, hatch: [0, 0, 0], bpcHatch: false, cabinLamp: 0.8};
  if (seq === 'fire' && mode === 'dark') {
    st.crew = false;
    st.section = 1;
    st.fire = x.fire;
    st.cabinLamp = 0.9 * (1 - 0.8 * x.fire.smoke);
  } else if (seq === 'rescue' && mode === 'dark') {
    st.crew = false;
    st.fire = {k0: 0, k1: 0, k2: 0, k3: 0.25, sweep: 0, smoke: 1};
    st.hatch = [x.k.inner, x.k.outer, x.k.bpc];
    st.bpcHatch = true;
    st.cabinLamp = 0.15;
  } else if (seq === 'after' && mode === 'studio') {
    st.unified = true;
    st.uniOpen = x.open;
    st.section = 0;
  }
  st.shadowExt = mode === 'pad' ? 45 : view === 'hero' || view === 'wide' || view === 'sm' || view === 'exploded' || view === 'wideCut' ? 9 : 4;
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
    });
  };
}

export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

/** the closing card over the last shot */
export function makeMemo(app) {
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;left:330px;top:300px;width:940px;height:230px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(14,16,18,.86);border-radius:8px;opacity:0;pointer-events:none;color:#f2f3f4;text-align:center';
  d.innerHTML = `<div style="font:600 10px 'JetBrains Mono',monospace;letter-spacing:3px;color:#9aa3ab">APOLLO 1 · 27/01/1967</div>
    <div style="margin-top:18px;font:600 27px Inter,system-ui,sans-serif;letter-spacing:-.3px;line-height:1.5">Virgil “Gus” Grissom · Edward H. White II · Roger B. Chaffee</div>
    <div style="margin-top:14px;font:600 10px 'JetBrains Mono',monospace;letter-spacing:2px;color:#e3562a">40 TUỔI · 36 TUỔI · 31 TUỔI</div>`;
  app.appendChild(d);
  return (k) => {
    d.style.opacity = k.toFixed(3);
  };
}

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createApolloStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const app = document.getElementById('app');
    const ui = createConsole(app, {film: true});
    const frame = makeConsoleFrame(ui, st);
    const memo = makeMemo(app);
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
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 0.9), explode: easedDisplay('exploded', t, 0.9), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t) * (seq === 'fire' && view !== 'cabinOrigin' ? 0 : 1) * (1 - ss(MEMO - 0.6, MEMO, t));
        frame({mission: g.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR});
        memo(ss(MEMO, MEMO + 1.4, t));
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
