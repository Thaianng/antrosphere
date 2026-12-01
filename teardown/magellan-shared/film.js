// Magellan, the film. A pure function of t:
//  1. 10 August 1990: over Venus's north pole and down toward periapsis; Earth loses the signal at 16:41 UTC, the
//     Star 48B fires for 84 s behind the planet, the signal returns at 17:06 from orbit.
//  2. The parts, in the studio: the 3.7 m dish that is also the radar's antenna, the altimeter horn, the forward
//     equipment module (cut open: the radar rack, the wheels), the bus and the four engine modules, the Star 48B, the
//     arrays.
//  3. 1990-1992: mapping. One pass at periapsis with the SAR beam to the left and the altimeter straight down; then the
//     globe turning under the orbit for 243 days a cycle, strip by strip, the real radar map filling in.
//  4. 1993: aerobraking. The orbit shrinks from 8,467 to 541 km in 70 days.
//  5. 1994: the windmill, the dive to 139.7 km, the voltage falling, the last signal.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {aeroGeom, endGeom, mapGeom, voiGeom} from './geom.js';
import {MAP, RV} from './mission.js';
import {createMgnStage, GU} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'voi', view: 'voiIn'},
  {t: 0.4, display: 'labels'},
  {t: 5.0, view: 'voiBurn'},
  {t: 11.0, view: 'hero'},
  {t: 13.0, part: 'hga'},
  {t: 15.6, part: 'alta'},
  {t: 18.2, part: 'fem'},
  {t: 20.8, part: 'prop'},
  {t: 23.4, part: 'srm'},
  {t: 26.0, part: 'wings'},
  {t: 28.6, part: 'wings'},
  {t: 28.8, display: 'section'},
  {t: 31.6, display: 'section'},
  {t: 32.0, seq: 'map', view: 'mapClose'},
  {t: 35.8, view: 'globe'},
  {t: 35.8, display: 'radar'},
  {t: 50.0, seq: 'aero', view: 'aeroGlobe'},
  {t: 60.4, seq: 'end', view: 'endWind'},
  {t: 64.0, view: 'endLow'},
];
export const DURATION = 76;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Magellan', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
// mission clock against seconds into the sequence (voi: seconds from ignition; map, aero: days; end: hours from
// 11 Oct 1994 00:00 UTC, the windmill in September as negative hours)
const KF = {
  voi: [[0, -900], [3.4, -200], [4.4, -180], [5.6, 0], [9.6, 84], [10.8, 1320]],
  map: [[0, 0], [3.8, 0.02], [4.2, 0.5], [10.4, 243], [13.6, 486], [16.2, 729], [17.8, 760]],
  aero: [[0, -3], [1.4, 0], [8.6, 70], [10.2, 74]],
  end: [[0, -840], [3.4, -660], [3.6, 0], [9.2, 34.03], [15.6, 36]],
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

// ------------------------------------------------------------ the mapping attitude: the dish toward Venus
// In the close mapping and end views the craft is turned so the altimeter's axis (25 deg off the dish's boresight,
// MODEL) points at nadir (-y in the world): the dish then looks 25 deg off nadir, to the left of the track.
const ALTA_AXIS = new V3(0, Math.cos(25 * D2R), -Math.sin(25 * D2R));
export const Q_MAP = new THREE.Quaternion().setFromUnitVectors(ALTA_AXIS, new V3(0, -1, 0));
const POLE_MAP = new V3(0.2, 0.1, -1).normalize();
const bodyRows = (pole, spin) => {
  const X0 = new V3(1, 0, 0).addScaledVector(pole, -pole.x).normalize();
  const Y0 = pole.clone().cross(X0);
  const X = X0.clone().multiplyScalar(Math.cos(spin)).addScaledVector(Y0, Math.sin(spin));
  const Y = pole.clone().cross(X);
  return new THREE.Matrix3().set(X.x, X.y, X.z, Y.x, Y.y, Y.z, pole.x, pole.y, pole.z);
};
/** one mapping pass near periapsis (297 km [SID]); the Sun's direction: MODEL */
export const mapCloseGeom = (day, since) => {
  const g = mapGeom(day);
  return {...g, globe: false, close: true, centre: new V3(0, -(RV + 297e3), 0), R: RV, sun: new V3(0.5, 0.55, 0.67).normalize(), worldToBody: bodyRows(POLE_MAP, since * 0.0012)};
};

// ------------------------------------------------------------ views (craft frame metres; globe views in 1,000 km)
export const SPACE_VIEWS = new Set(['voiIn', 'voiBurn', 'mapClose', 'globe', 'aeroGlobe', 'endWind', 'endLow']);
export const GLOBE_VIEWS = new Set(['globe', 'aeroGlobe']);
const MAPC = new V3(0, 2.8, 0).applyQuaternion(Q_MAP);
export const VIEW_FN = {
  voiIn: (u) => ({tx: 0, ty: 2.4, tz: 0, az: 18 + 1.6 * u, el: 22, d: 17 - 0.3 * u, sx: 0, sy: -10}),
  voiBurn: (u) => ({tx: 0, ty: 1.2, tz: 0, az: 64 + 1.4 * u, el: 10, d: 34 + 0.4 * u, sx: 0, sy: -4}),
  mapClose: (u) => ({tx: MAPC.x, ty: MAPC.y, tz: MAPC.z, az: 120 + 2.0 * u, el: 9, d: 20 - 0.3 * u, sx: 0, sy: -10}),
  globe: (u) => ({tx: 0, ty: 0, tz: 0, az: 75 + 1.2 * u, el: 16, d: 34 - 0.15 * u, sx: 60, sy: -16}),
  aeroGlobe: (u) => ({tx: 0, ty: 0, tz: 0, az: 32 + 1.2 * u, el: 14, d: 66 - 3.6 * Math.min(u, 9), sx: 60, sy: -16}),
  endWind: (u) => ({tx: MAPC.x, ty: MAPC.y, tz: MAPC.z, az: 200 + 2.2 * u, el: 12, d: 22, sx: 0, sy: -10}),
  endLow: (u) => ({tx: MAPC.x, ty: MAPC.y, tz: MAPC.z, az: 150 + 1.4 * u, el: 4, d: 17 + 0.2 * u, sx: 0, sy: -10}),
  // studio
  hero: (u) => ({tx: 0, ty: 2.7, tz: 0, az: 40 + 2.2 * u, el: 14, d: 20, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 2.6, tz: 0, az: 52 + 1.6 * u, el: 22, d: 27, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 3.2, tz: 0, az: 30 + 2 * u, el: 52, d: 18, sx: 0, sy: -24}),
  under: (u) => ({tx: 0, ty: 1.6, tz: 0, az: 210 + 2 * u, el: -18, d: 15, sx: 0, sy: -24}),
  hga: (u) => ({tx: 0, ty: 4.6, tz: 0, az: 34 + 2.4 * u, el: 28, d: 11, sx: 0, sy: -24}),
  alta: (u) => ({tx: -0.3, ty: 4.2, tz: -1.0, az: 205 + 2 * u, el: 8, d: 8.5, sx: 0, sy: -24}),
  fem: (u) => ({tx: 0, ty: 3.5, tz: 0.2, az: 22 + 2 * u, el: 10, d: 7.2, sx: 0, sy: -24}),
  prop: (u) => ({tx: 0, ty: 2.4, tz: 0, az: 48 + 2 * u, el: -8, d: 11, sx: 0, sy: -24}),
  srm: (u) => ({tx: 0, ty: 0.6, tz: 0, az: 62 + 2 * u, el: 6, d: 11, sx: 0, sy: -24}),
  wings: (u) => ({tx: 0, ty: 2.8, tz: 0, az: 18 + 2 * u, el: 20, d: 21, sx: 0, sy: -24}),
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
VIEW_FN.apart = (u) => ({tx: 0, ty: 3.2, tz: 0.1, az: 34 + 2 * u, el: 12, d: 9.5, sx: 0, sy: -24});
VIEWS.push([28.8, 'apart']);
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
const NO_MOVE = new Set(['globe', 'aeroGlobe']);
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
  {a: 'hga', part: 'hga', name: 'CHẢO 3,7 M (CỦA VOYAGER)', sub: 'VỪA LIÊN LẠC, VỪA LÀ ĂNG-TEN RADAR', views: ['voiIn', 'mapClose', 'hero']},
  {a: 'lga', part: 'hga', name: 'ĂNG-TEN THẤP', sub: 'ĐỒNG TRỤC VỚI CHẢO'},
  {a: 'alta', part: 'alta', name: 'LOA ĐO ĐỘ CAO 1,5 M', sub: 'CHÙM HÌNH QUẠT CHĨA THẲNG XUỐNG', views: ['mapClose']},
  {a: 'fem', part: 'fem', name: 'KHOANG THIẾT BỊ TRƯỚC', sub: '1,7 × 1,0 × 1,3 M · CỬA CHỚP TẢN NHIỆT'},
  {a: 'radar', part: 'fem', name: 'MÁY RADAR (HUGHES)', sub: '154 KG · 2,385 GHz'},
  {a: 'star', part: 'fem', name: 'MÁY DÒ SAO', sub: 'GIỮ HƯỚNG TÀU'},
  {a: 'bus', part: 'prop', name: 'THÂN 10 CẠNH (CỦA VOYAGER)', sub: 'CAO 42,4 CM · RỘNG ~2 M'},
  {a: 'tank', part: 'prop', name: 'BÌNH HYDRAZINE TITAN', sub: '132,5 KG NHIÊN LIỆU'},
  {a: 'rem', part: 'prop', name: '4 CỤM ĐỘNG CƠ', sub: 'MỖI CỤM 2 × 445 N + 1 × 22 N + 3 × 0,9 N'},
  {a: 'mga', part: 'prop', name: 'ĂNG-TEN TRUNG (MARINER 9)', sub: 'HÌNH NÓN'},
  {a: 'srm', part: 'srm', name: 'ĐỘNG CƠ STAR 48B', sub: '2.014 KG NHIÊN LIỆU RẮN · ĐỐT 84 S', views: ['voiIn', 'voiBurn']},
  {a: 'nozzle', part: 'srm', name: 'LOA PHỤT CARBON-PHENOLIC', sub: 'BỎ LẠI SAU KHI VÀO QUỸ ĐẠO'},
  {a: 'panel', part: 'wings', name: 'HAI TẤM PIN 2,5 × 2,5 M', sub: '1.200 W · XEN DẢI GƯƠNG GIỮ DƯỚI 115 °C', views: ['endWind', 'endLow']},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view, s) => {
    if (o < 0.02) return [];
    if (GLOBE_VIEWS.has(view)) {
      const out = [];
      const E = st.globe.orbitPlane.userData.E;
      if (!E) return out;
      st.globe.orbitPlane.updateMatrixWorld();
      const apo = E.at(Math.PI).applyMatrix4(st.globe.orbitPlane.matrixWorld);
      const at = st.project(apo.x, apo.y, apo.z);
      const m = s?.mission ?? {};
      const q = view === 'globe' ? 297 : Math.round((m.q ?? 140e3) / 1e3);
      const Q = view === 'globe' ? 8463 : Math.round((m.Q ?? 8467e3) / 1e3);
      if (at) out.push({name: 'QUỸ ĐẠO', sub: `${q} × ${Q.toLocaleString('vi-VN')} KM · GẦN NHƯ QUA HAI CỰC`, at, label: [at[0] + 40, at[1] - 30], w: 240, o});
      const north = st.project(0, (RV / GU) * 1.02, 0);
      if (north && view === 'globe') out.push({name: 'CỰC BẮC', sub: 'MỖI VÒNG QUÉT TỪ ĐÂY XUỐNG 74° NAM', at: north, label: [north[0] + 50, north[1] - 60], w: 230, o});
      return out;
    }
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
export const missionGeom = (seq, c, view, since = 0) => {
  if (seq === 'voi') return voiGeom(c);
  if (seq === 'map') return view === 'mapClose' ? mapCloseGeom(c, since) : mapGeom(c);
  if (seq === 'aero') return aeroGeom(c);
  return endGeom(c);
};
const Q_ID = new THREE.Quaternion();
const WIND = [35, -35]; // MODEL: the windmill angles are not published [FACTS 8]
/** g: geometry; d: display {T, section, radar, focus, focusK}; view; since (seconds into the shot) */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, clock: d.T, spaceK: space ? 1 : 0, geom: g, panels: [0, 0], srm: true, srmDrop: 0, flame: 0, holderQ: Q_ID, sunGain: 1};
  if (space) {
    if (seq === 'voi') {
      st.flame = g.flame ? Math.min(1, (x.s + 0.5) / 1.5) * Math.min(1, (84 - x.s) / 3) : 0;
      st.panels = [0, 0]; // MODEL: arrays edge-on to the plume (their face normal across the thrust axis)
      st.fillK = 0.5;
      st.bloomK = 0.35 + 0.25 * st.flame;
    } else if (seq === 'map' && !GLOBE_VIEWS.has(view)) {
      st.srm = false;
      st.holderQ = Q_MAP;
      const look = 25;
      st.sar = {k: 0.9 * smoother((since - 0.6) / 0.8), len: 297e3 / Math.cos(look * D2R), dir: new V3(0, 1, 0), width: 1.1};
      st.alta = {k: 0.8 * smoother((since - 1.2) / 0.8), len: 297e3, dir: ALTA_AXIS.clone(), width: 2.6};
      st.fillK = 0.5;
    } else if (seq === 'end') {
      st.srm = false;
      st.holderQ = Q_MAP;
      st.panels = WIND;
      st.fillK = x.lost ? 0.25 : 0.5;
      st.sunGain = x.lost ? 0.7 : 1;
    }
    if (GLOBE_VIEWS.has(view)) {
      st.globe = globeState(seq, x, d.radar, since);
    }
  } else {
    // the parts tour animates its own pieces
    if (d.focus === 'wings') {
      const k = smoother((since - 0.4) / 2.0);
      st.panels = [k * 180, k * 180];
    }
    if (d.focus === 'srm') st.srmDrop = 2.6 * smoother((since - 0.6) / 1.4);
    if (d.focus === 'hga') st.sar = {k: 0.8 * smoother((since - 0.5) / 0.8), len: 9, dir: new V3(0, 1, 0), width: 1.0};
    if (d.focus === 'alta') st.alta = {k: 0.9 * smoother((since - 0.5) / 0.8), len: 7, dir: ALTA_AXIS.clone(), width: 2.0};
    if (d.focus === 'fem') st.section = Math.max(st.section ?? 0, smoother((since - 0.2) / 0.8) * d.focusK);
  }
  st.shadowExt = view === 'hero' || view === 'wide' || view === 'wings' || view === 'top' ? 12 : 7;
  st.hemiK = 1;
  return st;
}
/** the globe's state: the planet's turn, the swept longitudes (MODEL), the orbit */
export function globeState(seq, x, radarOn, since) {
  if (seq === 'map') {
    const day = x.day;
    const rot = ((day / MAP.rot) * Math.PI * 2) % (Math.PI * 2);
    const span1 = Math.min(1, day / 243) * Math.PI * 2;
    const span2 = Math.min(1, Math.max(0, (day - 243) / 243)) * Math.PI * 2;
    // the strip now: under the orbit plane on the periapsis (+x) side
    const now = day < 486 ? (day < 243 ? span1 : span2) : (((day - 486) / 243) % 1) * Math.PI * 2;
    return {rot: rot + L0_ROT, span1, span2, now, radarK: radarOn, strip: day < 729 ? 1 : 0, q: 297e3, Q: 8463e3, nu: (since * 1.3) % (Math.PI * 2), orbitK: 0.9};
  }
  // aerobraking: the planet keeps turning (from day 994 of the mapping clock), the radar map complete
  const rot = (((994 + x.day) / MAP.rot) * Math.PI * 2) % (Math.PI * 2);
  return {rot: rot + L0_ROT, span1: Math.PI * 2, span2: Math.PI * 2, now: 0, radarK: radarOn, strip: 0, q: x.q, Q: x.Q, ghost: [140e3, 8467e3], nu: (since * 1.6) % (Math.PI * 2), orbitK: 0.95};
}
// the body longitude under the orbit plane's periapsis side at day 0 is L0 (stage.js): the mesh starts turned by -L0
import {L0} from './stage.js';
const L0_ROT = -L0;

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
      callouts: labels(s.labels, s.focus, s.view, s),
      cursor: s.cursor,
      dark: SPACE_VIEWS.has(s.view),
      fade: s.fade ?? 0,
    });
  };
}

/** the camera for a frame: {az, el} in radians */
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
/** the last seconds after the last signal: the picture fades to black under the card */
export const fadeAt = (seq, x) => (seq === 'end' && x.lost ? Math.min(0.92, Math.max(0, (x.h - 34.03) / 1.2)) : 0);
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createMgnStage({canvas});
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
        const since = t - vt0;
        const g = missionGeom(seq, c, view, since);
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cam = resolveCam(camAt(t, disp.orbit));
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 0.9), radar: easedDisplay('radar', t, 1.2), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: g.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, fade: fadeAt(seq, g.x)});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
