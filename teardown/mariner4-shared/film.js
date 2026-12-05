// Mariner 4, the film. A pure function of t:
//  1. 28 November 1964: just off the Agena, the dark Earth behind with its lit crescent; at 15:15 UTC the pin-pullers
//     fire and the springs swing the four panels down and the vanes out.
//  2. 5 December 1964: the one midcourse burn: the turns, 20 s of the hydrazine motor.
//  3. The parts, in the studio: panels and vanes, the dish, the mast, the octagon (cut open: the tape recorder, the
//     nitrogen spheres), the camera on its scan platform, the motor.
//  4. 15 July 1965: Mars grows, the scan platform turns the camera onto it, 21 pictures in 25 minutes, their footprints
//     on the planet where they were taken; closest approach; the radio ray grazes the limb and the craft goes behind.
//  5. The pictures come home at 8⅓ bit/s: the hand-coloured first picture, then the real picture 11 line by line.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {depGeom, ENC_INFO, encGeom, mccGeom, picAimW, playGeom} from './geom.js';
import {DEP, ENC, MCC, PICS, PLAY, RM} from './mission.js';
import {createM4Stage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'dep', view: 'depDark'},
  {t: 0.4, display: 'labels'},
  {t: 5.0, view: 'depDawn'},
  {t: 9.0, seq: 'mcc', view: 'mccTurn'},
  {t: 12.0, view: 'mccBurn'},
  {t: 15.4, view: 'hero'},
  {t: 17.0, part: 'wings'},
  {t: 19.6, part: 'hga'},
  {t: 22.2, part: 'lga'},
  {t: 24.8, part: 'bus'},
  {t: 27.8, part: 'scan'},
  {t: 30.4, part: 'motor'},
  {t: 33.0, part: 'motor'},
  {t: 33.2, display: 'section'},
  {t: 35.8, display: 'section'},
  {t: 36.2, seq: 'enc', view: 'encApproach'},
  {t: 38.6, display: 'feet'},
  {t: 39.2, view: 'encShoot'},
  {t: 45.2, view: 'encPass'},
  {t: 48.2, view: 'encOcc'},
  {t: 52.6, seq: 'play', view: 'playAway'},
  {t: 59.2, view: 'playHome'},
];
export const DURATION = 69;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Mariner 4', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const V3 = THREE.Vector3;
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
// mission clock against seconds into the sequence (dep: s from separation; mcc: s from ignition; enc: s from closest
// approach; play: hours from the playback's start)
const KF = {
  dep: [[0, -20], [2.4, 450], [4.4, 492], [7.0, 660], [8.4, 1431], [9.0, 1500]],
  mcc: [[0, MCC.t0 - 20], [2.6, -40], [3.2, -2], [6.0, MCC.burn + 3], [6.4, 60]],
  enc: [[0, -3600], [2.4, -2620], [3.0, -2541], [9.0, -1025], [10.0, -200], [11.6, 300], [13.0, 4400], [15.4, 8000], [16.4, 8400]],
  play: [[0, 0], [1.0, 1.28], [6.2, 9.7], [6.8, 104.6], [11.0, 113.4], [13.4, 222], [16.0, 230]],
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
// Space views are aimed from the geometry: dirOf(g) gives the unit direction from the craft to the planet; the camera
// sits on the far side of the craft from it (so the planet fills the background), turned by (daz, del) degrees.
const azelOf = (v) => ({az: Math.atan2(v.x, v.z) / D2R, el: Math.asin(Math.max(-1, Math.min(1, v.y))) / D2R});
const behind = (dir, daz, del, d, extra = {}) => {
  const a = azelOf(dir.clone().negate().normalize());
  return {tx: 0, ty: 0.7, tz: 0, az: a.az + daz, el: Math.max(-82, Math.min(82, a.el + del)), d, sx: 0, sy: -10, ...extra};
};
const toPlanet = (g) => g.centre.clone().normalize();
export const SPACE_VIEWS = new Set(['depDark', 'depDawn', 'mccTurn', 'mccBurn', 'encApproach', 'encShoot', 'encPass', 'encOcc', 'playAway', 'playHome']);
export const VIEW_FN = {
  // in Earth's shadow: looking up past the craft at the dark Earth's limb on the Sun's side, where the dawn comes
  depDark: (u, g) => behind(g.limb, 8 + 0.8 * u, -10, 11 - 0.15 * u),
  depDawn: (u, g) => behind(g.limb, 16 + 1.0 * u, -14, 10.5),
  mccTurn: (u) => ({tx: 0, ty: 0.7, tz: 0, az: 30 + 1.5 * u, el: 18, d: 11, sx: 0, sy: -10}),
  mccBurn: (u) => ({tx: 0.3, ty: 0.4, tz: 0.3, az: 95 + 1.2 * u, el: 12, d: 7.5, sx: 0, sy: -10}),
  encApproach: (u, g) => behind(toPlanet(g), 18 + 0.8 * u, 10, 12 - 0.3 * u),
  encShoot: (u, g) => behind(toPlanet(g), 14 + 0.6 * u, 6, 6.2, {tx: 0.15, ty: 0.1, tz: 0.05}),
  encPass: (u, g) => behind(toPlanet(g), 12 + 1.0 * u, 4, 14),
  encOcc: (u, g) => behind(g.earth, 4 + 0.4 * u, 2, 15),
  // after the flyby: the sunlit side of the craft, the HGA's beam home
  playAway: (u) => ({tx: 0, ty: 0.7, tz: 0, az: 120 + 1.2 * u, el: 34, d: 11, sx: 0, sy: -10}),
  playHome: (u) => ({tx: -0.2, ty: 0.9, tz: 0.2, az: 270 + 1.0 * u, el: 40, d: 8, sx: 0, sy: -10}),
  // studio
  hero: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 35 + 2.2 * u, el: 22, d: 11, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 50 + 1.6 * u, el: 28, d: 15, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 0.6, tz: 0, az: 30 + 2 * u, el: 68, d: 12, sx: 0, sy: -24}),
  under: (u) => ({tx: 0, ty: 0.4, tz: 0, az: 210 + 2 * u, el: -28, d: 10, sx: 0, sy: -24}),
  wings: (u) => ({tx: 0, ty: 0.5, tz: 0, az: 20 + 2 * u, el: 36, d: 12, sx: 0, sy: -24}),
  hga: (u) => ({tx: -0.3, ty: 1.0, tz: 0.3, az: 300 + 2.4 * u, el: 32, d: 4.6, sx: 0, sy: -24}),
  lga: (u) => ({tx: -0.14, ty: 1.5, tz: 0.14, az: 40 + 2 * u, el: 10, d: 8.2, sx: 0, sy: -24}),
  bus: (u) => ({tx: 0, ty: 0.25, tz: 0, az: 20 + 2 * u, el: 18, d: 4.2, sx: 0, sy: -24}),
  scan: (u) => ({tx: 0.15, ty: -0.12, tz: 0.05, az: 70 + 2 * u, el: -16, d: 2.8, sx: 0, sy: -24}),
  motor: (u) => ({tx: 0.35, ty: 0.23, tz: 0.35, az: 55 + 2 * u, el: 6, d: 2.8, sx: 0, sy: -24}),
};
const VIEWS = [];
{
  let f = null;
  for (const e of SCRIPT) {
    if (e.view) VIEWS.push([e.t, e.view]);
    if (e.part) {
      f = f === e.part ? null : e.part;
      VIEWS.push([e.t, f || 'apart']);
    }
  }
}
VIEW_FN.apart = (u) => ({tx: 0, ty: 0.4, tz: 0.05, az: 30 + 2 * u, el: 16, d: 5.2, sx: 0, sy: -24});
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
export const camAt = (t, orbit, g) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0], g);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const same = prev && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]);
  if (same) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[prev](t - VIEWS[i - 1][0], g), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'panel', part: 'wings', name: 'TẤM PIN 1,81 × 0,90 M', sub: '28.224 TẾ BÀO TRÊN CẢ BỐN TẤM', views: ['depDawn', 'hero']},
  {a: 'vane', part: 'wings', name: 'CÁNH BUỒM ÁNH SÁNG', sub: '0,65 M² · NGHIÊNG 35°', views: ['depDawn']},
  {a: 'jets', part: 'wings', name: 'VÒI KHÍ NITƠ', sub: '4 VÒI Ở TRỤC X, 2 Ở TRỤC Y · TỔNG 12'},
  {a: 'hga', part: 'hga', name: 'CHẢO ELIP 1,17 × 0,53 M', sub: 'LỆCH 38° · CHĨA VỀ TRÁI ĐẤT KHI TỚI SAO HỎA', views: ['hero', 'encOcc', 'playHome']},
  {a: 'lga', part: 'lga', name: 'ĂNG-TEN THẤP', sub: 'ỐNG NHÔM CAO 2,24 M · NHẬN LỆNH'},
  {a: 'mag', part: 'lga', name: 'TỪ KẾ HELI', sub: 'XA THÂN TÀU ĐỂ ĐỠ NHIỄU'},
  {a: 'ion', part: 'lga', name: 'BUỒNG ION + ỐNG GEIGER', sub: 'ĐO BỨC XẠ'},
  {a: 'louver', part: 'bus', name: 'CỬA CHỚP TẢN NHIỆT', sub: 'SÁU KHOANG · TỰ MỞ KHI NÓNG'},
  {a: 'tape', part: 'bus', name: 'BĂNG TỪ VÒNG KÍN', sub: '5,24 TRIỆU BIT · GHI 21 ẢNH'},
  {a: 'n2', part: 'bus', name: 'BÌNH NITƠ 23 CM', sub: 'HAI BÌNH, MỖI BÌNH 1,1 KG KHÍ'},
  {a: 'canopus', part: 'bus', name: 'CẢM BIẾN SAO CANOPUS', sub: 'GIỮ HƯỚNG LĂN CỦA TÀU'},
  {a: 'plasma', part: 'bus', name: 'ĐẦU ĐO GIÓ MẶT TRỜI', sub: 'CỐC FARADAY'},
  {a: 'camera', part: 'scan', name: 'CAMERA TV', sub: 'KÍNH 305 MM · TRƯỜNG NHÌN 1,05°', views: ['encShoot']},
  {a: 'gate', part: 'scan', name: 'CẢM BIẾN SAO HỎA', sub: 'BẬT MÁY CHỤP KHI THẤY HÀNH TINH'},
  {a: 'motor', part: 'motor', name: 'ĐỘNG CƠ 222 N', sub: 'HYDRAZINE · CÁNH LÁI TRONG LUỒNG PHỤT', views: ['mccBurn']},
  {a: 'tank', part: 'motor', name: 'BÌNH HYDRAZINE', sub: 'ĐỦ CHO HAI LẦN ĐỐT · CHỈ DÙNG MỘT'},
];
const wp = new V3();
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
    stack(Lc, 336, 250);
    stack(Rc, 1040, 250);
    return out;
  };
}

// ------------------------------------------------------------ the craft's state
export const missionGeom = (seq, c) => (seq === 'dep' ? depGeom(c) : seq === 'mcc' ? mccGeom(c) : seq === 'enc' ? encGeom(c) : playGeom(c));
const Q_ID = new THREE.Quaternion();
const XA = new V3(1, 0, 0);
const YA = new V3(0, 1, 0);
// the footprints, fixed on the planet: picture k's centre in Mars' body frame and its half-size (the 1.05 deg field at
// the range it was taken from, in units of Mars' radius on the tangent plane)
let FEET = null;
const feet = () => {
  if (FEET) return FEET;
  FEET = {list: [], half: []};
  for (let k = 0; k < 22; k++) {
    const s0 = PICS[k];
    const g0 = encGeom(s0);
    const a0 = picAimW(k, s0);
    const range = g0.centre.clone().addScaledVector(a0, RM).length();
    FEET.list.push(a0.clone().applyMatrix3(g0.worldToBody).normalize());
    FEET.half.push((range * Math.tan(0.525 * D2R)) / RM);
  }
  return FEET;
};
const lastPicIdx = (s) => {
  let n = 0;
  for (const p of PICS) if (s >= p) n++;
  return Math.max(0, Math.min(21, n - 1));
};
/** g: geometry; d: display {T, section, feet, focus, focusK}; view; since (seconds into the shot) */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, clock: d.T, spaceK: space ? 1 : 0, geom: g, panels: 1, vanes: 1, scanDeg: 0, flame: 0, holderQ: Q_ID, sunGain: 1, sunR: 0.267};
  if (space) {
    if (seq === 'dep') {
      st.panels = x.panels;
      st.vanes = x.vanes;
      // Earth's shadow: no sunlight until the Sun clears the limb; a faint fill so the craft still reads (an aid)
      st.sunGain = g.ecl;
      st.fillK = 0.5 - 0.15 * g.ecl;
      st.bloomK = 0.35;
    } else if (seq === 'mcc') {
      // the turns in body axes: pitch about x, then roll about the roll axis (y)
      const q = new THREE.Quaternion().setFromAxisAngle(XA, x.pitch * D2R).multiply(new THREE.Quaternion().setFromAxisAngle(YA, x.roll * D2R));
      st.holderQ = q;
      st.flame = x.burning ? Math.min(1, x.s / 0.4) * Math.min(1, (MCC.burn - x.s) / 0.3) : 0;
      st.fillK = 0.4;
      st.bloomK = 0.3 + 0.2 * st.flame;
    } else if (seq === 'enc' || seq === 'play') {
      st.sunR = 0.267 / 1.56; // the Sun at 1.56 AU
      st.sunGain = 0.75; // 1/1.56² = 0.41 of the sunlight at Earth; shown at 0.75 for the picture (exposure)
      const s = seq === 'enc' ? x.s : x.h * 3600 + PLAY.start - ENC.ca;
      const i = lastPicIdx(s);
      const aim = picAimW(i, s);
      const P = g.centre.clone().addScaledVector(aim, RM);
      st.scanDeg = (Math.atan2(-P.z, P.x) * 180) / Math.PI;
      if (seq === 'enc') {
        const n = x.pics;
        const {list, half} = feet();
        st.feet = {list, half, n, now: x.recording ? n - 1 : -9, k: d.feet};
        if (x.recording) st.camRay = {k: 0.9, dir: P.clone().normalize(), len: P.length(), width: 0.06};
        if (view === 'encOcc') st.radio = {k: 0.8, dir: g.earth.clone(), len: 6e7, width: 0.12};
      } else {
        st.radio = {k: 0.55 + 0.25 * Math.sin(d.T * 9) ** 2, dir: g.earth.clone(), len: 3e8, width: 0.1};
      }
      st.fillK = 0.35;
    }
  } else if (d.focus === 'wings') {
    // the parts tour folds the panels up and lets them swing back down
    const k = smoother((since - 0.3) / 0.9) - smoother((since - 1.5) / 1.0);
    st.panels = 1 - k;
    st.vanes = 1 - k;
  } else if (d.focus === 'scan') {
    st.scanDeg = 90 * Math.sin(since * 0.8);
  } else if (d.focus === 'motor') {
    st.flame = smoother((since - 0.6) / 0.4) * (1 - smoother((since - 2.0) / 0.4));
  } else if (d.focus === 'bus') {
    st.section = Math.max(st.section ?? 0, smoother((since - 0.2) / 0.8) * d.focusK);
  }
  st.shadowExt = view === 'hero' || view === 'wide' || view === 'wings' || view === 'top' || space ? 4.2 : 2.2;
  return st;
}

export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  ui.setEarth(ENC_INFO.earthF);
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
      fade: s.fade ?? 0,
    });
  };
}

/** the camera for a frame: {az, el} in radians */
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
/** the closing card: after the playback's last picture */
export const fadeAt = (seq, x) => (seq === 'play' && x.h > 221 ? Math.min(0.92, Math.max(0, (x.h - 221) / 4)) : 0);
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createM4Stage({canvas});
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
        const [vt0, view] = viewAt(t);
        const g = missionGeom(seq, c);
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cam = resolveCam(camAt(t, disp.orbit, g));
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 0.9), feet: easedDisplay('feet', t, 0.8), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: g.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, fade: fadeAt(seq, g.x)});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, DEP};
