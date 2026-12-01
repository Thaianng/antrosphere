// Solar Orbiter, the film. A pure function of t:
//  1. 7 February 2027 (planned): the first perihelion at 0.28 AU. The craft against a Sun 3.6 times wider than from
//     Earth (the dashed ring: the Sun seen from Earth), then from the side, the arrays turning edge-on.
//  2. The parts, in the studio: the heat shield, its feedthroughs and doors, the instruments behind it, the arrays, the
//     HGA, the boom and antennas; the shield pulled apart layer by layer; the thermal view.
//  3. 2026: Metis's door fails to open at perihelion, sticks at 12 deg, opens again at 0.9 AU in May.
//  4. 24 December 2026 (planned): Venus flyby 5, 945 km over the clouds, the orbit tilting to 24 deg.
//  5. 2020-2029: the climb out of the ecliptic, flyby by flyby, to 33 deg.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {metisAt} from './mission.js';
import {metisGeom, periGeom, polesGeom, venusGeom} from './geom.js';
import {createSoloStage} from './stage.js';

export const SCRIPT = [
  {t: 0, seq: 'peri', view: 'sunTele'},
  {t: 0.4, display: 'labels'},
  {t: 5.6, view: 'periSide'},
  {t: 11.0, view: 'hero'},
  {t: 13.4, part: 'shield'},
  {t: 16.2, part: 'doors'},
  {t: 19.0, part: 'inst'},
  {t: 21.8, part: 'wings'},
  {t: 24.4, part: 'hga'},
  {t: 27.0, part: 'boom'},
  {t: 29.8, part: 'boom'},
  {t: 30.0, display: 'exploded'},
  {t: 33.2, display: 'exploded'},
  {t: 33.4, display: 'thermal'},
  {t: 36.6, display: 'thermal'},
  {t: 37.0, seq: 'metis', view: 'metisDoor'},
  {t: 43.2, view: 'metisWide'},
  {t: 49.6, seq: 'venus', view: 'vIn'},
  {t: 55.4, view: 'vOut'},
  {t: 62.2, seq: 'poles', view: 'orrery'},
];
export const DURATION = 80;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Solar Orbiter', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const DAY = 86400;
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
// mission clock against seconds into the sequence (peri, metis: seconds; venus: seconds; poles: days from launch)
const KF = {
  peri: [[0, -6 * DAY], [5.6, -1.2 * DAY], [9.0, 0], [11.0, 0.4 * DAY], [24.0, 1.5 * DAY]],
  metis: [[0, -3 * DAY], [1.6, 0], [3.4, 0.2 * DAY], [4.8, 9 * DAY], [6.4, 9.5 * DAY], [8.6, 60 * DAY], [9.6, 88 * DAY], [11.2, 89 * DAY], [12.6, 122 * DAY]],
  venus: [[0, -480], [2.8, -120], [5.0, 0], [7.6, 240], [12.6, 1500]],
  poles: [[0, 0], [2.6, 1700], [4.4, 1835], [6.2, 2400], [8.2, 2560], [11.2, 3390], [12.8, 3610], [17.8, 3640]],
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

// ------------------------------------------------------------ views (craft frame: +z the Sun, +y up, wings along x)
export const SPACE_VIEWS = new Set(['sunTele', 'periSide', 'metisDoor', 'metisWide', 'vIn', 'vOut', 'orrery']);
export const VIEW_FN = {
  // from behind the craft, a long lens: the craft against the disc
  sunTele: (u) => ({tx: 0, ty: 0.1, tz: 1.3, az: 180 + 0.25 * u, el: -0.5 + 0.04 * u, d: 190 - 3 * u, sx: 0, sy: 0, fov: 3.6}),
  periSide: (u) => ({tx: 0, ty: 0, tz: 1.0, az: 58 + 1.4 * u, el: 16, d: 30 - 0.6 * u, sx: 0, sy: -10}),
  metisDoor: (u) => ({tx: -0.42, ty: 0.12, tz: 2.64, az: 32 + 0.8 * u, el: 12, d: 2.3 - 0.03 * u, sx: 0, sy: -10, fov: 30}),
  metisWide: (u) => ({tx: 0, ty: 0, tz: 1.6, az: 40 + 1.4 * u, el: 18, d: 13 + 0.2 * u, sx: 0, sy: -10}),
  vIn: (u) => ({rel: 1, tx: 0, ty: 0, tz: 1.0, az: 24 + 1.4 * u, el: 8, d: 17 - 0.4 * u, sx: 0, sy: -10}),
  vOut: (u) => ({rel: 1, tx: 0, ty: 0, tz: 1.0, az: 12 + 1.2 * u, el: 10, d: 20, sx: 0, sy: -10}),
  orrery: (u) => ({tx: 0, ty: 0, tz: 0, az: 70 + 2.2 * u, el: 10 + 0.5 * u, d: 50 - 0.4 * u, sx: 60, sy: -20, fov: 30}),
  // studio
  hero: (u) => ({tx: 0, ty: 0, tz: 1.0, az: 52 + 2.2 * u, el: 16, d: 30, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 0, tz: 0.6, az: 64 + 1.6 * u, el: 24, d: 40, sx: 0, sy: -24}),
  rear: (u) => ({tx: 0, ty: -0.4, tz: 0.4, az: 215 + 2 * u, el: 12, d: 16, sx: 0, sy: -24}),
  front: (u) => ({tx: 0, ty: 0, tz: 2.0, az: 18 + 2 * u, el: 8, d: 12, sx: 0, sy: -24}),
  shield: (u) => ({tx: 0, ty: 0, tz: 2.2, az: 62 + 2.4 * u, el: 14, d: 9.5, sx: 0, sy: -24}),
  doors: (u) => ({tx: 0.15, ty: 0.15, tz: 2.6, az: 24 + 2 * u, el: 10, d: 5.0, sx: 0, sy: -24}),
  inst: (u) => ({tx: 0, ty: 0.1, tz: 1.4, az: 84 + 2 * u, el: 18, d: 7.4, sx: 0, sy: -24}),
  wings: (u) => ({tx: 2.5, ty: 0, tz: 1.0, az: 30 + 2 * u, el: 22, d: 19, sx: 0, sy: -24}),
  hga: (u) => ({tx: 0.1, ty: -1.8, tz: 0.4, az: 150 + 3 * u, el: -6, d: 8, sx: 0, sy: -24}),
  boom: (u) => ({tx: 0.4, ty: 0.2, tz: -1.0, az: 128 + 2 * u, el: 16, d: 24, sx: 0, sy: -24}),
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
VIEW_FN.apart = (u) => ({tx: 0, ty: 0, tz: 1.8, az: 64 + 2 * u, el: 12, d: 15, sx: 0, sy: -24});
VIEW_FN.thermal = (u) => ({tx: 0, ty: 0, tz: 1.2, az: 58 + 2 * u, el: 16, d: 26, sx: 0, sy: -24});
VIEWS.push([33.4, 'thermal']);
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
const NO_MOVE = new Set(['sunTele', 'orrery', 'metisDoor']);
export const camAt = (t, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0]);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  // a move only inside one place (same sequence, both studio or both space, same rel-ness); anything else is a cut
  const same = prev && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && !!VIEW_FN[prev](0).rel === !!cur.rel && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]) && !NO_MOVE.has(name) && !NO_MOVE.has(prev);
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
  {a: 'front', part: 'shield', name: 'KHIÊN NHIỆT 3,1 × 2,4 M', sub: 'LỚP NGOÀI: TITAN 0,05 MM, PHỦ ĐEN', views: ['periSide', 'hero', 'metisWide', 'vIn']},
  {a: 'brackets', part: 'shield', name: '10 GIÁ HÌNH SAO', sub: 'KHE HỞ 24,5 CM · NHIỆT THOÁT RA HAI BÊN'},
  {a: 'base', part: 'shield', name: 'TẤM ĐẾ TỔ ONG 5 CM', sub: '+ 28 LỚP CÁCH NHIỆT · CHỊU 300 °C'},
  {a: 'blades', part: 'shield', name: '10 LƯỠI TITAN 1,5 MM', sub: 'NỐI KHIÊN VỚI THÂN, CÁCH 10 CM'},
  {a: 'ft_metis', part: 'doors', name: 'CỬA METIS', sub: 'NĂM 2026 KẸT Ở 12°', views: ['metisDoor', 'metisWide']},
  {a: 'ft_eui2', part: 'doors', name: 'EUI · 3 Ô KÍNH', sub: 'TIA CỰC TÍM XA'},
  {a: 'ft_phi1', part: 'doors', name: 'PHI · 2 Ô KÍNH', sub: 'ĐO TỪ TRƯỜNG MẶT TRỜI'},
  {a: 'ft_spice', part: 'doors', name: 'SPICE', sub: 'PHỔ KẾ · NHIỆT ĐỘ, THÀNH PHẦN'},
  {a: 'ft_stix', part: 'doors', name: 'STIX', sub: 'TIA X 4–150 keV'},
  {a: 'in_metis', part: 'inst', name: 'METIS', sub: 'CHE MẶT TRỜI, CHỤP VÀNH NHẬT HOA'},
  {a: 'in_eui', part: 'inst', name: 'EUI', sub: 'ẢNH 2 GIÂY MỘT TẤM'},
  {a: 'in_phi', part: 'inst', name: 'PHI', sub: 'TỪ TRƯỜNG + VẬN TỐC BỀ MẶT'},
  {a: 'in_spice', part: 'inst', name: 'SPICE', sub: 'PHỔ TỬ NGOẠI XA'},
  {a: 'solohi', part: 'inst', name: 'SOLOHI', sub: 'NHÌN LƯỚT QUA MÉP KHIÊN'},
  {a: 'tanks', part: 'inst', name: 'HAI BÌNH NHIÊN LIỆU', sub: '149 KG N₂O₄ + 99,7 KG MMH'},
  {a: 'pas', part: 'inst', name: 'SWA-PAS', sub: 'HỨNG GIÓ MẶT TRỜI QUA GÓC KHUYẾT'},
  {a: 'wing', part: 'wings', name: 'CÁNH PIN 2 × 3 TẤM', sub: 'SẢI 18 M · NGHIÊNG ĐI KHI GẦN MẶT TRỜI', views: ['periSide', 'vOut']},
  {a: 'hga', part: 'hga', name: 'ĂNG-TEN CHÍNH 1,1 M', sub: 'TITAN PHỦ ĐEN · NÚP TRONG BÓNG KHIÊN', views: ['vOut']},
  {a: 'mga', part: 'hga', name: 'ĂNG-TEN TRUNG', sub: 'DỰ PHÒNG · BẢN LỀ 0–210°'},
  {a: 'eas', part: 'boom', name: 'SWA-EAS', sub: 'ĐẦU CẦN · ĐO ĐIỆN TỬ'},
  {a: 'obs', part: 'boom', name: 'TỪ KẾ MAG', sub: 'HAI ĐẦU ĐO TRÊN CẦN 4,4 M', views: ['periSide']},
  {a: 'scm', part: 'boom', name: 'CUỘN DÒ RPW-SCM', sub: 'SÓNG TỪ'},
  {a: 'rpw', part: 'boom', name: 'ĂNG-TEN RPW', sub: '3 × 6,5 M · NGHE SÓNG RADIO MẶT TRỜI'},
];
const wp = new THREE.Vector3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    if (view === 'orrery') {
      const out = [];
      const pts = [
        ['solo', 'SOLAR ORBITER', 'QUỸ ĐẠO NGHIÊNG DẦN'],
        ['sun', 'MẶT TRỜI', 'PHÓNG TO ×10 · TRỤC QUAY: VẠCH VÀNG'],
      ];
      for (const [k, name, sub] of pts) {
        const p = k === 'solo' ? st.orrery.soloDot.getWorldPosition(wp) : wp.set(0, 0, 0);
        const at = st.project(p.x, p.y, p.z);
        if (!at) continue;
        out.push({name, sub, at, label: [at[0] + (k === 'sun' ? -250 : 30), at[1] - (k === 'sun' ? 70 : 40)], w: 210, o});
      }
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
    stack(Lc, 336, 230);
    stack(Rc, 1052, 240);
    return out;
  };
}

// ------------------------------------------------------------ the craft's state
export const missionGeom = (seq, c) => {
  if (seq === 'metis') return metisGeom(c);
  if (seq === 'venus') return venusGeom(c);
  if (seq === 'poles') return polesGeom(c);
  return periGeom(c);
};
const ALL_OPEN = {eui1: 90, eui2: 90, eui3: 90, phi1: 90, phi2: 90, metis: 90, spice: 90, stix: 90};
const tiltAt = (rau) => Math.acos(Math.min(1, (rau / 0.5) ** 2)) / D2R;
/** g: geometry; d: display {T, section, explode, thermal, focus, focusK}; view; since (seconds into the shot) */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {section: d.section, apart: space ? 0 : d.explode, thermal: space ? 0 : d.thermal, focus: space ? null : d.focus, focusK: d.focusK, clock: d.T, spaceK: space ? 1 : 0, geom: g, wings: 0, doors: ALL_OPEN, hga: [-30, -25], boom: 1, rpw: 1, refK: 0, sunGain: 1};
  if (space) {
    if (seq === 'peri') {
      st.wings = x.tilt;
      st.refK = 0;
    } else if (seq === 'metis') {
      st.wings = tiltAt(x.rau);
      st.doors = {...ALL_OPEN, metis: x.door};
    } else if (seq === 'venus') {
      st.wings = 15;
      st.hga = [-60, -20];
    } else if (seq === 'poles') {
      // the orrery: the craft moves round its orbit (one turn per ~4 s of film) as the plane tilts
      st.orrery = {incl: x.incl, nu: (since / 4.2) * Math.PI * 2 + 0.5};
    }
  } else {
    st.hga = [0, 0];
    // the parts tour animates its own pieces
    if (d.focus === 'wings') st.wings = 70 * Math.sin(Math.min(1, Math.max(0, (since - 0.6) / 2.0)) * Math.PI);
    if (d.focus === 'doors') {
      const k = smoother((since - 0.6) / 0.8) * (1 - smoother((since - 2.0) / 0.6));
      st.doors = Object.fromEntries(Object.keys(ALL_OPEN).map((key) => [key, 90 * (1 - k)]));
    }
    if (d.focus === 'inst') st.section = Math.max(st.section ?? 0, smoother((since - 0.2) / 0.8) * d.focusK);
    if (d.focus === 'hga') st.hga = [40 * Math.sin(since * 0.9), -30 * smoother(since / 1.2)];
    if (d.focus === 'boom') {
      st.boom = smoother((since - 0.3) / 1.6);
      st.rpw = smoother((since - 1.0) / 1.4);
    }
  }
  st.shadowExt = view === 'hero' || view === 'wide' || view === 'wings' || view === 'boom' || view === 'thermal' ? 12 : 6;
  st.fillK = view === 'sunTele' ? 0 : seq === 'metis' ? 1.1 : seq === 'venus' ? 0.35 : 0.6;
  st.hemiK = view === 'sunTele' ? 0 : 1;
  if (view === 'sunTele') Object.assign(st, {sunK: 0.32, bloomK: 0.12});
  if (seq === 'venus') st.fillK = 0.6;
  return st;
}

const sv = new THREE.Vector3();
/** the Sun's disc on screen in the telephoto shot, and the Earth-view disc beside it */
function sunCmp(st, s) {
  const cam = st.camera;
  sv.set(0, 0, 1).multiplyScalar(4000).add(cam.position);
  const at = st.project(sv.x, sv.y, sv.z);
  if (!at) return null;
  const pxDeg = st.size.h / cam.fov;
  const ang = s.mission.ang;
  const R = (ang / 2) * pxDeg;
  const r = (0.533 / 2) * pxDeg;
  return {x: at[0] + R + r + 70, y: at[1] - R * 0.35, r, R, ang, o: s.labels};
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
      thermal: s.thermal ?? 0,
      cmp: s.view === 'sunTele' ? sunCmp(st, s) : null,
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
    const st = createSoloStage({canvas});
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
        const th = easedDisplay('thermal', t, 0.5);
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 0.9), explode: easedDisplay('exploded', t, 0.9), thermal: th, focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: g.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, thermal: th});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, metisAt};
