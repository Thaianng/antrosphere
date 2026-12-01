// BepiColombo, the film. A pure function of t:
//  1. 8 January 2025: the sixth and last Mercury flyby, in over the night side, 295 km over the north, out into the sun.
//  2. 15 June 2026: the last arc of the T6 ion engines, the two blue beams fading out.
//  3. The parts, in the studio: the MTM, the T6, the MPO and its radiator, MOSIF, Mio, the stack cut open and apart.
//  4. 3 September 2026: the MTM lets go and drifts off, dead.
//  5. 21 November 2026: the capture burn at 635 km, four 22 N thrusters, cut short by a software fault.
//  6. Planned for 9 December 2026: Mio leaves, spinning; then the two final orbits round Mercury to scale.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {cruiseAt, MIO, MOI, MPO_FINAL, sepAt} from './mission.js';
import {flybyGeom, mioGeom, moiGeom, spaceGeom} from './geom.js';
import {createBepiStage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'flyby', view: 'fbIn'},
  {t: 0.4, display: 'labels'},
  {t: 6.2, view: 'fbPole'},
  {t: 12.6, seq: 'cruise', view: 'ion'},
  {t: 16.0, view: 'ionClose'},
  {t: 20.0, view: 'hero'},
  {t: 22.6, part: 'mtm'},
  {t: 25.4, part: 't6'},
  {t: 28.0, part: 'mpo'},
  {t: 30.8, part: 'radiator'},
  {t: 33.4, part: 'mosif'},
  {t: 35.8, part: 'mio'},
  {t: 39.4, part: 'mio'},
  {t: 39.6, display: 'section'},
  {t: 42.4, display: 'section'},
  {t: 42.6, display: 'exploded'},
  {t: 45.6, display: 'exploded'},
  {t: 46.2, seq: 'sep', view: 'sep'},
  {t: 52.6, seq: 'moi', view: 'moiIn'},
  {t: 56.0, view: 'burn'},
  {t: 61.6, view: 'moiOut'},
  {t: 65.6, seq: 'mio', view: 'mioSep'},
  {t: 73.4, view: 'orbits'},
];
export const DURATION = 81;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'BepiColombo', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
// mission seconds against seconds into the sequence
const KF = {
  flyby: [[0, -1500], [3.0, -420], [6.2, 0], [9.0, 300], [13.0, 1500]],
  cruise: [[0, -26], [3.4, -3], [5.0, 0.4], [6.0, 2.0], [7.4, 12], [33.6, 20]],
  sep: [[0, -40], [1.6, -2], [2.2, 0], [4.0, 25], [6.4, 140]],
  moi: [[0, -1200], [2.6, -240], [3.4, 0], [6.2, 300], [9.0, 1450], [9.6, MOI.cut], [10.4, MOI.cut + 120], [13.0, 2400]],
  mio: [[0, -10], [1.4, 0], [4.4, 25], [7.8, 90], [15.4, 600]],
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
// Space views are craft-centred (world = the craft's axes at the sequence's reference moment; +y up the stack, +z the
// Sun side, the MTM wings along x). rel: az/el offsets from the point opposite the planet. Studio: the craft frame.
export const SPACE_VIEWS = new Set(['fbIn', 'fbPole', 'ion', 'ionClose', 'sep', 'moiIn', 'burn', 'moiOut', 'mioSep', 'orbits']);
export const VIEW_FN = {
  fbIn: (u) => ({rel: 1, tx: 0, ty: 0.8, tz: 0, az: 30 + 1.6 * u, el: 8, d: 34 - 0.8 * u, sx: 0, sy: -10}),
  fbPole: (u) => ({rel: 1, tx: 0, ty: 0.8, tz: 0, az: 60 + 1.8 * u, el: 14, d: 36, sx: 0, sy: -10}),
  ion: (u) => ({tx: 0, ty: -1.0, tz: 0, az: 150 + 1.4 * u, el: -14, d: 46, sx: 0, sy: -10}),
  ionClose: (u) => ({tx: 0, ty: -2.4, tz: 0, az: 128 + 2 * u, el: -26, d: 12.5, sx: 0, sy: -10}),
  sep: (u) => ({tx: 0, ty: -0.5 - 1.2 * u, tz: 0, az: 52 + 1.6 * u, el: -12, d: 26 + 2.6 * u, sx: 0, sy: -10}),
  moiIn: (u) => ({rel: 1, tx: 0, ty: 0.8, tz: 0, az: 40 + 1.5 * u, el: 12, d: 22, sx: 0, sy: -10}),
  burn: (u) => ({rel: 1, tx: 0, ty: 0.4, tz: 0, az: 75 + 1.6 * u, el: -10, d: 12, sx: 0, sy: -10}),
  moiOut: (u) => ({rel: 1, tx: 0, ty: 0.8, tz: 0, az: 20 + 1.6 * u, el: 18, d: 30 + u, sx: 0, sy: -10}),
  mioSep: (u) => ({rel: 1, tx: 0, ty: 3.4 + 0.35 * u, tz: 0, az: 55 + 1.5 * u, el: 12, d: 16 + 1.2 * u, sx: 0, sy: -10}),
  orbits: (u) => ({tx: 0, ty: 1.5, tz: 0, az: 64 + 3.2 * u, el: 22, d: 56 - 0.6 * u, sx: 0, sy: -10, fov: 30}),
  // studio
  hero: (u) => ({tx: 0, ty: 0.9, tz: 0, az: 34 + 2.2 * u, el: 16, d: 40, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 0.9, tz: 0, az: 62 + 1.6 * u, el: 22, d: 52, sx: 0, sy: -24}),
  under: (u) => ({tx: 0, ty: 0.4, tz: 0, az: 30 + 2 * u, el: -32, d: 18, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 1.2, tz: 0, az: 20 + 2 * u, el: 60, d: 20, sx: 0, sy: -24}),
  mtm: (u) => ({tx: 0, ty: -0.8, tz: 0, az: 42 + 2.5 * u, el: 10, d: 30, sx: 0, sy: -24}),
  t6: (u) => ({tx: 0, ty: -1.5, tz: 0, az: 36 + 3 * u, el: -40, d: 8.5, sx: 0, sy: -24}),
  mpo: (u) => ({tx: 0, ty: 1.0, tz: 0.6, az: 28 + 3 * u, el: 14, d: 15, sx: 0, sy: -24}),
  radiator: (u) => ({tx: 0, ty: 1.0, tz: 0, az: 200 + 3 * u, el: 14, d: 11.5, sx: 0, sy: -24}),
  mosif: (u) => ({tx: 0, ty: 3.0, tz: 0, az: 40 + 3 * u, el: 20, d: 10.5, sx: 0, sy: -24}),
  mio: (u) => ({tx: 0, ty: 5.6, tz: 0, az: 30 + 4 * u, el: 20, d: 11 + 0.8 * u, sx: 0, sy: -24}),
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
}
VIEW_FN.wideCut = (u) => ({tx: 0, ty: 1.2, tz: 0, az: 40 + 2 * u, el: 14, d: 17, sx: 0, sy: -24});
VIEW_FN.exploded = (u) => ({tx: 0, ty: 4.2, tz: 0, az: 46 + 2 * u, el: 8, d: 38, sx: 0, sy: -24});
// the exploded flip gets its own camera
VIEWS.push([42.6, 'exploded']);
VIEWS.sort((a, b) => a[0] - b[0]);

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
const seqOfView = (t) => SCRIPT.filter((x) => x.seq && x.t <= t).pop()?.seq;
export const camAt = (t, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0]);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  // a move only inside one place (same sequence, both studio or both space, same rel-ness); anything else is a cut
  const same = prev && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && !!VIEW_FN[prev](0).rel === !!cur.rel && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]) && name !== 'orbits';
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
  {a: 'mtmWing', part: 'mtm', name: 'CÁNH PIN MTM 15 M', sub: '2 × 5 TẤM · 42 M² · 13 KW', views: ['fbIn', 'ion', 'hero']},
  {a: 'xenon', part: 'mtm', name: 'BÌNH XENON (MINH HOẠ)', sub: '≈580 KG XENON LÚC PHÓNG'},
  {a: 'ppu', part: 'mtm', name: 'BỘ NGUỒN ĐỘNG CƠ', sub: 'BIẾN ĐIỆN PIN THÀNH ~2 KV'},
  {a: 'mcam', part: 'mtm', name: 'CAMERA M-CAM', sub: 'BA CAMERA GIÁM SÁT ĐEN TRẮNG'},
  {a: 't6', part: 't6', name: 'ĐỘNG CƠ ION T6', sub: 'LƯỚI 22 CM · KHỚP XOAY 2 TRỤC', views: ['ionClose']},
  {a: 'rcs', part: 't6', name: 'ĐẦU PHUN 10 N', sub: '12 CÁI · GIỮ HƯỚNG MTM'},
  {a: 'mpo', part: 'mpo', name: 'MPO · 11 THIẾT BỊ', sub: 'ESA · NHÌN XUỐNG SAO THỦY', views: ['fbPole', 'moiIn', 'hero']},
  {a: 'hga', part: 'mpo', name: 'ĂNG-TEN CHÍNH 1,1 M', sub: 'BĂNG X + KA · CHỊU 350 °C'},
  {a: 'mga', part: 'mpo', name: 'ĂNG-TEN TRUNG', sub: 'TRÊN CẦN 2 M'},
  {a: 'mpoWing', part: 'mpo', name: 'CÁNH PIN MPO', sub: '3 TẤM · 70 % TẾ BÀO, 30 % GƯƠNG', views: ['moiOut']},
  {a: 'mpoThr', part: 'mpo', name: '4 ĐỘNG CƠ 22 N', sub: 'ĐỐT HÃM VÀO QUỸ ĐẠO', views: ['burn']},
  {a: 'bela', part: 'mpo', name: 'LASER ĐO CAO BELA', sub: 'MẶT ĐÁY, HƯỚNG XUỐNG SAO THỦY'},
  {a: 'radiator', part: 'radiator', name: 'TẢN NHIỆT 3,7 M', sub: 'KHÔNG BAO GIỜ NHÌN MẶT TRỜI'},
  {a: 'mpoTanks', part: 'radiator', name: 'BÌNH NHIÊN LIỆU MPO', sub: 'HAI THÀNH PHẦN · CHO ĐỐT HÃM'},
  {a: 'mosif', part: 'mosif', name: 'MOSIF', sub: 'NÓN CHE NẮNG CHO MIO · 121 KG', views: ['sep', 'mpo']},
  {a: 'mio', part: 'mio', name: 'MIO (JAXA)', sub: '8 CẠNH · 1,8 M · 255 KG', views: ['mioSep']},
  {a: 'mioHga', part: 'mio', name: 'ĂNG-TEN PHẲNG 0,8 M', sub: 'QUAY NGƯỢC, LUÔN NHÌN TRÁI ĐẤT'},
  {a: 'wires', part: 'mio', name: 'DÂY ĐO ĐIỆN TRƯỜNG', sub: '4 × 15 M · BUNG SAU KHI TÁCH'},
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
export const missionGeom = (seq, c) => {
  if (seq === 'flyby') return flybyGeom(c);
  if (seq === 'moi') return moiGeom(c);
  if (seq === 'mio') return mioGeom(c);
  if (seq === 'sep') return spaceGeom(sepAt(c), [0.3, 0.15]);
  return spaceGeom(cruiseAt(c));
};
// the cruise had engines 1 and 3 lit (diagonal pair); a flyby and the parts tour: engines dark
/** g: geometry; d: display {T, section, explode, focus, focusK}; view; since (seconds into the shot) */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {section: d.section, explode: space ? 0 : d.explode, focus: space ? null : d.focus, focusK: d.focusK, clock: d.T, spaceK: space ? 1 : 0, geom: g, wingMtm: 0, wingMpo: 0, hga: [30, 20]};
  if (seq === 'cruise') {
    st.ion = [x.k, 0, x.k, 0];
  } else if (seq === 'sep') {
    st.mtmD = x.d;
    st.mtmTumble = x.tumble;
  } else if (seq === 'moi') {
    st.mtmHide = true;
    st.thr = x.k;
    st.hga = [0, 0];
  } else if (seq === 'mio') {
    st.mtmHide = true;
    st.mioD = x.d;
    st.mioAng = x.ang;
    st.mosifHide = false;
    if (view === 'orbits') {
      const k = Math.max(0, since);
      st.orrery = {mpoNu: (k * 2 * Math.PI) / 6.0, mioNu: (k * 2 * Math.PI) / (6.0 * (MIO.T / MPO_FINAL.T)), mioK: 1, spin: k * 0.01};
    }
  }
  // the parts tour animates its own pieces (the studio always shows the whole stack at rest)
  if (!space) {
    Object.assign(st, {mtmHide: false, mtmD: 0, mtmTumble: 0, mioD: 0, mioAng: 0, thr: 0, ion: [0, 0, 0, 0], orrery: null});
    if (d.focus === 't6') st.ion = [0.0, 0, 0, 0].map(() => 0.85 * smoother((since - 0.8) / 1.2));
    if (d.focus === 'mio') {
      st.mioD = 3.2 * smoother(since / 1.4) * (1 - (d.explode ?? 0));
      st.mioAng = since * 0.5;
      st.wires = smoother((since - 0.6) / 2.4);
      st.masts = smoother((since - 2.2) / 1.2);
    }
  }
  st.shadowExt = view === 'hero' || view === 'wide' || view === 'mtm' ? 17 : view === 'exploded' ? 9 : 6;
  st.fillK = 0.5;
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

/** the camera for a frame: orbit views as {az, el} in radians */
export const resolveCam = (cam, g) => {
  if (cam.rel && g.centre) {
    const c = g.centre.clone().normalize().negate();
    return {...cam, az: Math.atan2(c.x, c.z) + cam.az * D2R, el: Math.asin(c.y) + cam.el * D2R};
  }
  return {...cam, az: cam.az * D2R, el: cam.el * D2R};
};

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createBepiStage({canvas});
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
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 0.9), explode: easedDisplay('exploded', t, 0.9), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: g.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
