// The Falcon 9 film (~80 s): a script of operator moves over four sequences, each with its own clock.
//  launch: the stack on SLC-40 under the overcast, the studio teardown (stage 1 cut open, 9 Merlins, grid fins, the
//          legs unfolding with their pushers, stage 2 and the fairing), the strongback backing off (time ƯỚC TÍNH),
//          ignition and the clamps, through the cloud deck, MECO, separation, the flip, the fairing coming apart.
//  descent: coasting over 118 km engines first, the entry burn on 3 engines, the grid fins in the thick air, out of
//          the cloud base over the sea, the landing burn on 1, the legs, touchdown on JRTI at T+8:28.
//  deck:   after the landing: the legs and their crush cores, the Octagrabber driving out and clamping the base, the
//          drone ship holding station.
//  fairing: a fairing half under its parafoil coming down by the recovery ship (MINH HỌA: no data for this flight).
// render(t) is pure: everything is read from flight.js and the script.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {EV, LANDED_Y, stateAt, T_START} from './flight.js';
import {createStage, FSHIP, SHIP_X} from './stage.js';
import {PAD, SHIP} from '../../scripts/crafts/falcon-recovery.mjs';
import {F} from './vehicle.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;

// ------------------------------------------------------------ the script
export const SCRIPT = [
  {t: 0, seq: 'launch', view: 'pad'},
  {t: 0.0, display: 'labels'},
  {t: 3.4, display: 'exploded'},
  {t: 3.4, display: 'section'},
  {t: 3.6, part: 'stage', view: 'stage'},
  {t: 6.8, display: 'section'},
  {t: 6.9, part: 'engines', view: 'engines'},
  {t: 9.6, part: 'fins', view: 'fins'},
  {t: 12.2, display: 'section'},
  {t: 12.3, part: 'legs', view: 'legs'},
  {t: 15.8, display: 'section'},
  {t: 15.9, part: 'upper', view: 'upper'},
  {t: 18.6, part: 'upper'},
  {t: 18.6, display: 'exploded'},
  {t: 18.6, view: 'te'},
  {t: 21.4, view: 'ignite'},
  {t: 25.4, view: 'climb'},
  {t: 27.6, view: 'clouds'},
  {t: 30.2, view: 'meco'},
  {t: 33.6, view: 'flip'},
  {t: 36.6, view: 'fairing'},
  {t: 39.0, seq: 'descent', view: 'apogee'},
  {t: 42.2, view: 'entry'},
  {t: 46.2, view: 'aero'},
  {t: 49.2, view: 'cloudbreak'},
  {t: 52.0, view: 'landing'},
  {t: 58.4, view: 'deckwide'},
  {t: 60.6, seq: 'deck', view: 'legsClose'},
  {t: 60.6, display: 'section'},
  {t: 63.4, display: 'section'},
  {t: 63.5, view: 'octa'},
  {t: 69.0, view: 'shipwide'},
  {t: 71.8, seq: 'fairing', view: 'foil'},
  {t: 77.2, seq: 'deck', view: 'hero'},
];
export const DURATION = 81;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Falcon 9', subtitle: ''}, director: {enabled: false}, watermark: ''};
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const smooth01 = (u) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};

// ------------------------------------------------------------ sequences: tau (s into the sequence) → flight t
const kfMap = (KF) => (tau) => {
  let i = 0;
  while (i < KF.length - 2 && tau > KF[i + 1][0]) i++;
  const [a0, b0] = KF[i];
  const [a1, b1] = KF[i + 1];
  const u = Math.min(1, Math.max(0, (tau - a0) / (a1 - a0)));
  return b0 + (b1 - b0) * (u * u * (3 - 2 * u) * 0.3 + u * 0.7);
};
const TE_T = EV.teRetract;
const KF = {
  // the studio holds at T−12; the strongback shot jumps back to T−4:35 for its retract; then the count
  launch: [[0, T_START], [18.6, T_START], [18.61, TE_T - 6], [21.4, TE_T + 22], [21.41, -4], [25.4, 6], [27.6, 30], [30.19, 43], [30.2, 144], [33.6, 162], [36.6, 177], [39.0, 214]],
  descent: [[0, 236], [3.2, 300], [3.21, 372], [7.2, 398], [10.2, 470], [10.21, 485], [13.0, 494], [16.0, 503], [19.4, EV.touch + 1.5], [21.6, EV.touch + 6]],
  deck: [[0, EV.touch + 8], [40, EV.touch + 48]],
  fairing: [[0, EV.touch + 30], [5.4, EV.touch + 36]],
};
// the monotone tail of each map (the launch jumps back for the strongback, then counts from T−4): tauOf searches it only
const tail = (v) => {
  let i = v.length - 1;
  while (i > 0 && v[i - 1][1] <= v[i][1]) i--;
  return v[i][0];
};
export const SEQ = Object.fromEntries(Object.entries(KF).map(([k, v]) => [k, {dur: v[v.length - 1][0], t: kfMap(v), from: v[0][1], lo: tail(v)}]));
export const SEQS_ORDER = ['launch', 'descent', 'deck', 'fairing'];
export const tauOf = (seq, t) => {
  let lo = SEQ[seq].lo;
  let hi = SEQ[seq].dur;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (SEQ[seq].t(mid) < t) lo = mid;
    else hi = mid;
  }
  return hi;
};
export const seqAt = (t) => {
  const e = SCRIPT.filter((x) => x.seq && x.t <= t).pop();
  // the deck sequence comes back for the last shot: keep its own clock running from its first entry
  const first = SCRIPT.find((x) => x.seq === e.seq).t;
  const t0 = e.seq === 'deck' ? first : e.t;
  return {seq: e.seq, tau: Math.min(SEQ[e.seq].dur, t - t0), t0};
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
const VIEWS = SCRIPT.filter((e) => e.view).map((e) => [e.t, e.view]);
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ the world: where everything is at flight time t
const axisOf = (tilt) => new V3(Math.sin(tilt), Math.cos(tilt), 0);
/** the drone ship's heave [M] */
export const shipY = (t) => 0.25 * Math.sin(t * 0.7);
/** the first stage's engine-exit point in the world at flight time t */
const exitPos = (x) => {
  const t = x.t;
  const pad = PAD.vehicleY * (1 - smooth01(t / 30));
  const deck = t > EV.touch - 3 ? shipY(t) * smooth01((t - (EV.touch - 3)) / 3) : 0;
  return new V3(x.b.x, x.b.h + pad + deck, 0);
};
// the stage pivots about its centre of mass ~15 m up [M] when it turns
const CM = 15;
/** studio poses: the fins out for their card, the legs unfolding through theirs, the fairing ajar for the upper card */
const studioPose = (d) => ({
  fins: d.focus === 'fins' || d.focus === 'legs' ? 1 : 0,
  legs: d.focus === 'legs' ? smooth01((d.focusAge - 0.8) / 2.0) : 0,
  fairing: d.focus === 'upper' ? 2.6 * smooth01((d.focusAge - 0.6) / 1.6) : 0,
});
/** everything the stage needs from the flight state x and the display d */
export function worldAt(x, d = {}) {
  const t = x.t;
  const seq = d.seq ?? 'launch';
  const studio = d.studio ?? 0;
  const ex = d.explode ?? 0;
  const bTilt = x.b.tilt;
  const e0 = exitPos(x);
  // the turn is about the centre of mass: the exit point swings round it
  const tilt0 = 0;
  const cmP = e0.clone().addScaledVector(axisOf(tilt0), CM);
  const bPos = cmP.clone().addScaledVector(axisOf(bTilt), -CM);
  if (t < 0) bPos.copy(e0);
  // stage 2: on the stack until separation, then along the stack's axis, pushed 0.5 m/s by the pushers and from SES-1
  // at ~9 m/s² more than the booster [M]
  let uPos;
  let uQuat;
  const topY = F.s1.top;
  if (t < EV.sep) {
    uPos = bPos.clone().addScaledVector(axisOf(bTilt), topY + 3.5 * ex);
    uQuat = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), -bTilt);
  } else {
    const xs = stateAt(EV.sep);
    const sTilt = xs.b.tilt;
    const ax = axisOf(sTilt);
    const dt = t - EV.sep;
    const fire = Math.max(0, t - EV.s2ign);
    // where the booster's top would be had it not turned (the shared ballistic path), then the relative motion
    const base = exitPos(x).clone().add(new V3(0, 0, 0));
    base.addScaledVector(axisOf(sTilt), topY);
    uPos = base.addScaledVector(ax, 0.5 * dt + 0.5 * 9 * fire * fire);
    uQuat = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), -sTilt);
  }
  const upperVis = studio > 0.5 || t < EV.sep + 70;
  // studio: the stack stands on the pad position, the world hidden
  let pose = {legs: x.legs, fins: x.fins, fairing: x.fairing};
  if (studio > 0.5) pose = studioPose(d);
  // the entry burn heats the base; the grid fins steer in the air [M]
  const heat = t > EV.entry - 1 && t < EV.entryOff + 8 ? Math.min(1, (t - EV.entry + 1) / 1.5) * Math.max(0, 1 - Math.max(0, t - EV.entryOff) / 8) * 0.8 : 0;
  const finTwist = t > EV.entryOff && t < EV.touch - 2 ? 0.14 * Math.sin(t * 1.1) * Math.min(1, (t - EV.entryOff) / 10) : 0;
  const widen = 1 + 2.4 * (1 - Math.exp(-Math.max(0, x.b.h - 3000) / 20000));
  // the deck: the Octagrabber drives out from its garage, under the booster, and closes its arms [M timing]
  let grab = {x: SHIP.garage.x + 3, z: -9, arms: 0};
  if (seq === 'deck' || seq === 'fairing') {
    const k = d.deckTau ?? 0;
    const drive = smooth01((k - 3.6) / 3.2);
    const turn = smooth01((k - 3.6) / 1.2);
    grab = {x: SHIP.garage.x + 3 + (0 - (SHIP.garage.x + 3)) * drive, z: -9 * (1 - drive), arms: smooth01((k - 7.2) / 1.4), yaw: turn};
  }
  return {
    t,
    studioK: studio,
    booster: {pos: bPos, tilt: bTilt, visible: true},
    upper: {pos: uPos, quat: uQuat, visible: upperVis},
    pad: {te: smooth01((t - TE_T) / 20), clamps: t > EV.liftoff - 0.3 ? 1 : 0},
    grab,
    shipY: shipY(t),
    smokeT: t,
    foil: {k: seq === 'fairing' ? smooth01((d.foilTau ?? 0) / 5.4) : 0},
    veh: {
      lit: x.b.lit,
      mvac: x.s2.lit,
      left: x.b.left,
      frost: x.frost,
      legs: pose.legs,
      fins: pose.fins,
      fairing: pose.fairing,
      finTwist,
      heat,
      widen,
      widenS: 2.6,
      section: d.section ?? 0,
      focus: d.focus,
      focusK: d.focusK ?? 0,
    },
    explode: ex,
  };
}

// ------------------------------------------------------------ views: {tx,ty,tz (world), az, el (deg), d, fov, sx, sy, roll}
const D_FOV = 30;
const orbit = (T, az, el, d, fov = D_FOV, sy = -10, roll = 0) => ({tx: T.x, ty: T.y, tz: T.z, az, el, d, fov, sx: 0, sy, roll});
const fromPoint = (P, T, fov = D_FOV, sy = -10) => {
  const dx = P.x - T.x;
  const dy = P.y - T.y;
  const dz = P.z - T.z;
  const d = Math.hypot(dx, dy, dz);
  return {tx: T.x, ty: T.y, tz: T.z, az: Math.atan2(dx, dz) / D2R, el: Math.asin(dy / d) / D2R, d, fov, sx: 0, sy, roll: 0};
};
const bMid = (w, k = 0.5) => w.booster.pos.clone().addScaledVector(axisOf(w.booster.tilt), F.s1.top * k);
const V0 = PAD.vehicleY;
const SX = SHIP_X;
/** two points in one frame from P: the lens just wide enough (×1.25), clamped */
const twoPoint = (P, A, B, lo, hi) => {
  const a = A.clone().sub(P).normalize();
  const b = B.clone().sub(P).normalize();
  const need = (Math.acos(Math.min(1, a.dot(b))) / D2R) * 1.3;
  return {T: A.clone().lerp(B, 0.5), fov: Math.min(hi, Math.max(lo, need))};
};
export const VIEW_FN = {
  // the stack on the pad under the overcast, the strongback behind it, the lightning towers round
  pad: (u, w) => orbit(new V3(0, 36 + 4 * w.explode, 0), 38 + 1.0 * u, 5 + 0.2 * u, 175, 30),
  // studio cutaways (the section takes the +z half: the cameras stay on that side)
  stage: (u) => orbit(new V3(0, V0 + 23, 0), 14 + 1.4 * u, 6, 60, 30, -14, 62),
  engines: (u) => orbit(new V3(0, V0 + 0.6, 0), 30 + 4 * u, -58, 12.5, 34),
  fins: (u) => orbit(new V3(0, V0 + F.s1.fins.y, 0), 32 + 3 * u, 16, 15, 34),
  legs: (u) => orbit(new V3(0, V0 + 3.4, 0), 18 + 2.5 * u, 6, 30, 32),
  upper: (u) => orbit(new V3(0, V0 + 58, 0), 14 + 1.5 * u, 6, 44, 30, -14, 62),
  // the strongback tipping back (−4:30, time ƯỚC TÍNH)
  te: (u) => orbit(new V3(-4, 34, 0), 20 + 1.2 * u, 6, 135, 30),
  ignite: (u, w) => {
    const h = w.booster.pos.y;
    return fromPoint(new V3(170 + 0.6 * u, 6, 210), new V3(0, 26 + 0.6 * Math.min(h, 120), 0), 30, -4);
  },
  climb: (u, w) => {
    const P = new V3(900, 30, 1400);
    const top = bMid(w, 1.2);
    const fov = Math.max(4, Math.min(30, (2 * Math.atan(80 / top.distanceTo(P))) / D2R));
    return fromPoint(P, top.clone().add(new V3(0, -20, 0)), fov, -4);
  },
  // from the cloud tops: the stack rising out of the white
  clouds: (u, w) => {
    const T = bMid(w, 0.5);
    const P = new V3(1500, 2650, 1300);
    const d = T.distanceTo(P);
    return fromPoint(P, T.clone().add(new V3(0, 10, 0)), Math.max(3, Math.min(40, (2 * Math.atan(70 / d)) / D2R)), 0);
  },
  // MECO and separation side on, the gap framed
  meco: (u, w) => {
    const a = bMid(w, 0.4);
    const b = w.upper.pos.clone();
    const gap = a.distanceTo(b);
    return orbit(a.clone().lerp(b, 0.5), 4 + 1.5 * u, 6, Math.max(120, gap * 2.4 + 40), 30);
  },
  flip: (u, w) => orbit(bMid(w, 0.4), 18 + 4 * u, 12, 110, 30),
  fairing: (u, w) => orbit(w.upper.pos.clone().add(new V3(0, 0, 0)).addScaledVector(new V3(0, 1, 0), 0), 40 + 3 * u, 10, 120, 32),
  apogee: (u, w) => orbit(bMid(w, 0.5), 330 + 2 * u, -14, 140, 30),
  entry: (u, w) => orbit(bMid(w, 0.25), 48 + 2 * u, -8, 105, 32),
  aero: (u, w) => orbit(bMid(w, 0.6), 110 + 3 * u, 14, 120, 30),
  // under the cloud base: the drone ship and the stage coming out of the grey
  // a tracking lens on the ship looking up: the flame first, then the stage out of the grey
  cloudbreak: (u, w) => {
    const P = new V3(SX + 60, 15, 80);
    const T = bMid(w, 0.35);
    return fromPoint(P, T, Math.max(3, Math.min(40, (2 * Math.atan(24 / T.distanceTo(P))) / D2R)), 0);
  },
  // the same tracking lens until the last ~300 m, then wide enough for the stage and the deck together
  landing: (u, w) => {
    const P = new V3(SX + 105, 12, 150);
    const top = bMid(w, 0.5);
    const track = Math.max(3, Math.min(40, (2 * Math.atan(55 / top.distanceTo(P))) / D2R));
    const two = twoPoint(P, bMid(w, 1.0), new V3(SX, 0, 0), 22, 52);
    const k = smooth01((320 - w.booster.pos.y) / 260);
    return fromPoint(P, top.clone().lerp(two.T, k), track + (two.fov - track) * k, -6 * k);
  },
  deckwide: (u) => orbit(new V3(SX, 20, 0), 220 + 1.2 * u, 14, 130, 30),
  legsClose: (u) => orbit(new V3(SX, 3.5, 0), 22 + 2 * u, 6, 26, 32),
  octa: (u) => orbit(new V3(SX - 13, 2, -3), 150 + 2 * u, 26, 44, 34),
  shipwide: (u) => orbit(new V3(SX - 4, 0, 0), 300 + 1.2 * u, 24, 210, 30),
  // from the recovery ship's bridge wing: the half under its parafoil, the last ~60 m to the water [M]
  foil: (u, w) => {
    const k = w.foil.k;
    const T = new V3(FSHIP.x - 60 + 40 * k, -1 + 60 * (1 - k) + 6, FSHIP.z + 30);
    const P = new V3(FSHIP.x + 70, 14, FSHIP.z + 170);
    const {T: TT, fov} = twoPoint(P, T, new V3(FSHIP.x, 4, FSHIP.z), 26, 46);
    return fromPoint(P, TT, fov, -4);
  },
  hero: (u) => orbit(new V3(SX, 20, 0), 205 + 1.4 * u, 7, 150, 30),
};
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
// cuts, not moves, into these (a move would fly through kilometres, the clouds or across the ocean)
const CUT_INTO = new Set(['te', 'ignite', 'climb', 'clouds', 'meco', 'flip', 'fairing', 'apogee', 'entry', 'aero', 'cloudbreak', 'landing', 'deckwide', 'legsClose', 'octa', 'shipwide', 'foil', 'hero']);
export const camAt = (t, w, orbitK = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const cur = VIEW_FN[VIEWS[i][1]](t - VIEWS[i][0], w);
  let o = cur;
  if (i > 0 && !CUT_INTO.has(VIEWS[i][1])) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.3, t);
    if (k < 1) o = camBlend(VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0], w), cur, k);
  }
  if (orbitK > 0) o = {...o, az: o.az + 10 * Math.max(0, t - lastFlip('orbit', t)) * orbitK};
  return o;
};

// ------------------------------------------------------------ labels
const LBL = [
  // overview
  {a: 'top', ov: true, name: 'TẦNG 1 · 47 M', sub: '9 MERLIN 1D', views: ['pad', 'hero', 'deckwide']},
  {a: 'fairing', ov: true, name: 'CHÓP MŨI Ø 5,2 M', sub: 'HAI NỬA COMPOSITE', views: ['pad']},
  {a: 'te', pad: true, ov: true, name: 'GIÀN DỰNG (STRONGBACK)', sub: 'LÙI RA ~T−4:30 (ƯỚC TÍNH)', views: ['pad', 'te']},
  {a: 'tower', pad: true, ov: true, name: 'CỘT THU LÔI', sub: '4 CỘT · DÂY CĂNG GIỮA', views: ['pad']},
  {a: 'clamp', pad: true, name: 'KẸP GIỮ THỦY LỰC', sub: 'NHẢ Ở T−0', views: ['te', 'ignite']},
  {a: 'trench', pad: true, name: 'KÊNH XẢ LỬA', sub: 'KHÓI THOÁT RA MỘT PHÍA', views: ['ignite']},
  // stage 1 (section)
  {a: 'lox', part: 'stage', sec: true, name: 'OXY LỎNG 287 T', sub: 'BÌNH TRÊN · −207 °C'},
  {a: 'rp1', part: 'stage', sec: true, name: 'DẦU RP-1 124 T', sub: 'BÌNH DƯỚI · −7 °C'},
  {a: 'commonDome', part: 'stage', sec: true, name: 'VÒM CHUNG', sub: 'NGĂN HAI BÌNH'},
  {a: 'downcomer', part: 'stage', sec: true, name: 'ỐNG OXY HAI LỚP', sub: 'XUYÊN QUA BÌNH DẦU'},
  {a: 'copv', part: 'stage', sec: true, name: 'BÌNH HELI (COPV)', sub: 'NẰM TRONG BÌNH OXY'},
  {a: 'interstage', part: 'stage', name: 'LIÊN TẦNG ĐEN', sub: '4,5 M · TỔ ONG + CARBON'},
  // engines
  {a: 'engC', part: 'engines', name: 'MÁY GIỮA', sub: 'ĐỐT CẢ BA LẦN'},
  {a: 'engOut', part: 'engines', name: '8 MÁY VÒNG NGOÀI', sub: '2 CHIẾC ĐỐT LẠI KHI VÀO KHÍ QUYỂN'},
  {a: 'shield', part: 'engines', name: 'TẤM CHẮN NHIỆT ĐÁY', sub: 'OCTAWEB BẮT VÍT'},
  // fins
  {a: 'fin', part: 'fins', name: 'CÁNH LƯỚI TITAN', sub: '~1,5 × 1,2 M · THỦY LỰC'},
  {a: 'pods', part: 'fins', name: 'CỤM PHỤT KHÍ NITƠ', sub: 'LẬT TẦNG NGOÀI KHÍ QUYỂN'},
  // legs
  {a: 'leg', part: 'legs', name: 'CHÂN CARBON + TỔ ONG', sub: '~7,8 M (ƯỚC TÍNH)'},
  {a: 'pusher', part: 'legs', name: 'PISTON ỐNG LỒNG', sub: 'HELI ĐẨY RA RỒI KHÓA'},
  {a: 'foot', part: 'legs', sec: true, name: 'LÕI TỔ ONG BẸP', sub: 'ĐỠ CÚ CHẠM MẠNH'},
  // upper
  {a: 'mvac', part: 'upper', name: 'MERLIN CHÂN KHÔNG', sub: 'LOA NIOBI Ø ~3,3 M'},
  {a: 's2', part: 'upper', name: 'TẦNG 2', sub: '12,6 M · 108 T THUỐC'},
  {a: 'fairing', part: 'upper', name: 'CHÓP MŨI', sub: 'TÁCH ĐÔI · DÙ CÁNH VỀ BIỂN'},
  // the landing and the deck
  {a: 'leg', name: '4 CHÂN ĐÃ KHÓA', sub: 'SẢI ~18 M', views: ['deckwide', 'legsClose']},
  {a: 'foot', sec: true, name: 'LÕI BẸP TRONG ĐẦU CHÂN', sub: 'THAY SAU MỖI LẦN BẸP', views: ['legsClose']},
  {a: 'og', ship: true, name: 'OCTAGRABBER', sub: '~3 × 3 M · KẸP ĐÁY TẦNG 1', views: ['octa']},
  {a: 'shelter', ship: true, name: 'TƯỜNG CHẮN + NHÀ MÁY', sub: 'HẦM ROBOT NGAY SAU', views: ['octa', 'shipwide']},
  {a: 'rings', ship: true, name: 'VÒNG ĐÍCH', sub: 'SÀN 91 × 52 M', views: ['shipwide', 'deckwide']},
  {a: 'thruster', ship: true, name: '4 CHÂN VỊT XOAY', sub: 'GIỮ VỊ TRÍ TRONG 3 M', views: ['shipwide']},
];
const wp = new V3();
export function makeLabels(st) {
  const anchor = (l) => (l.pad ? st.pad.anchors[l.a] : l.ship ? st.ship.anchors[l.a] : st.veh.anchors[l.a]);
  return (o, focus, sec, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => {
      if (l.sec && sec < 0.5) return false;
      if (focus) return l.part === focus;
      if (l.views) return l.views.includes(view);
      return false;
    })
      .filter((l) => {
        const a = anchor(l);
        if (!a) return false;
        let vis = true;
        a.traverseAncestors((p) => (vis = vis && p.visible));
        return vis;
      })
      .map((l) => {
        anchor(l).getWorldPosition(wp);
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter((x) => x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 120 && x.at[1] < 730);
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
    stack(Lc, 336, 236);
    stack(Rc, 1056, 236);
    return out;
  };
}

// ------------------------------------------------------------ captions
export const CAPTIONS = [
  [0.5, 3.3, 'Falcon 9, 23/06/2023: lần bay thứ 8 của tầng 1 B1069. Nó sẽ tự quay về, đáp trên một con tàu giữa biển.'],
  [3.7, 6.7, 'Oxy lỏng ở trên, dầu RP-1 ở dưới; oxy chảy xuống động cơ qua một ống hai lớp xuyên giữa bình dầu.'],
  [7.0, 9.5, '9 động cơ Merlin: 8 chiếc vòng quanh 1 chiếc giữa. Chiếc giữa sẽ đốt cả ba lần.'],
  [9.7, 12.1, 'Bốn cánh lưới titan gập sát thân lúc lên; ngoài khí quyển, khí nitơ phụt ra để lật tầng.'],
  [12.4, 15.7, 'Bốn chân carbon: heli đẩy piston ống lồng, chân xoay xuống và khóa lại; đầu chân có lõi tổ ong để bẹp.'],
  [16.0, 18.5, 'Tầng 2 có một Merlin chân không với loa niobi lớn; chóp mũi Ø 5,2 m tách làm đôi.'],
  [18.8, 21.3, 'Vài phút trước giờ phóng, giàn dựng ngả ra sau rồi lùi khỏi tên lửa (thời điểm ước tính).'],
  [21.6, 25.3, 'T−3 s: 9 động cơ khởi động; máy tính kiểm tra đủ lực đẩy, kẹp thủy lực nhả ở T−0.'],
  [27.8, 30.0, 'Trời u ám: chưa đầy 20 giây sau, tên lửa đã xuyên lên trên tầng mây.'],
  [30.4, 33.5, 'T+2:31 tắt 9 động cơ ở 8.181 km/h; tách tầng, tầng 2 đốt máy chân không.'],
  [33.8, 36.5, 'Bốn cánh lưới bung ra; khí nitơ xoay tầng 1 cho đuôi đi trước. Lần này không đốt quay về.'],
  [36.8, 38.9, 'Chóp mũi tách đôi khi đã ra khỏi khí quyển.'],
  [39.2, 42.0, 'Đỉnh 118 km ở T+4:24. Tầng 1 rơi tiếp về phía con tàu đang chờ cách bệ 640 km.'],
  [42.4, 46.1, 'T+6:18: đốt vào khí quyển 16 giây bằng 3 động cơ, hãm từ 8.170 xuống 6.074 km/h.'],
  [46.4, 49.1, 'Không khí đặc dần hãm nó tới ~6,5 g; cánh lưới xoay để lái.'],
  [49.4, 51.9, 'Ra khỏi chân mây, con tàu JRTI đã ở ngay bên dưới.'],
  [52.2, 58.2, 'T+8:07 đốt hạ cánh bằng 1 động cơ; 6 giây trước khi chạm, bốn chân bung ra. Chạm sàn ở T+8:28.'],
  [58.6, 60.4, 'Đứng vững giữa Đại Tây Dương, 8 phút 28 giây sau khi rời bệ.'],
  [60.8, 63.3, 'Chân đã khóa; nếu chạm mạnh, lõi tổ ong nhôm trong đầu chân bẹp lại để hấp thụ.'],
  [63.7, 68.8, 'Robot Octagrabber chạy ra từ hầm, chui dưới tầng 1 và kẹp đáy nó xuống sàn để kéo về cảng.'],
  [69.2, 71.6, 'Tàu không người lái tự giữ vị trí trong vòng 3 m bằng bốn chân vịt xoay.'],
  [72.0, 77.0, 'Mỗi nửa chóp mũi về bằng dù cánh và rơi xuống biển; tàu vớt lên để bay lại (minh họa).'],
  [77.4, 80.6, 'Bay lên 118 km, quay đầu, đốt hãm hai lần, rồi đứng xuống một con tàu cách bờ 640 km.'],
];
export const captionAt = (t) => {
  const c = CAPTIONS.find(([a, b]) => t >= a && t < b);
  if (!c) return null;
  return {text: c[2], o: Math.min(1, (t - c[0]) / 0.3, (c[1] - t) / 0.3)};
};

// ------------------------------------------------------------ the console frame
export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  return (s) => {
    ui.update({
      flight: s.flight,
      seq: s.seq,
      focus: s.focus,
      view: s.view,
      display: s.display,
      paused: s.paused ?? false,
      speed: s.speed ?? 1,
      speedK: s.speedK ?? 0.3,
      callouts: labels(s.labels, s.focus, s.section ?? 0, s.view),
      cursor: s.cursor,
      caption: s.caption,
    });
  };
}
const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
/** the film's world at script time t (also used by the live page's tour) */
export function filmWorld(t) {
  const {seq, tau, t0} = seqAt(t);
  const x = stateAt(SEQ[seq].t(tau));
  const [focus, fAt] = focusAt(t);
  const [pf] = focusAt(fAt - 0.001);
  const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
  const ex = easedDisplay('exploded', t, 0.9);
  const sec = easedDisplay('section', t, 0.9);
  const studio = easedDisplay('exploded', t, 0.6);
  const w = worldAt(x, {seq, explode: ex, section: sec, focus: focus || pf, focusK: fk, focusAge: t - fAt, studio, deckTau: seq === 'deck' || seq === 'fairing' ? t - SCRIPT.find((e) => e.seq === 'deck').t : 0, foilTau: seq === 'fairing' ? tau : 0});
  void t0;
  return {seq, tau, x, w, focus, sec};
}
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true});
    const frame = makeConsoleFrame(ui, st);
    window.SS = st;
    return {
      resize,
      render(t) {
        const {seq, x, w, focus, sec} = filmWorld(t);
        const disp = displayAt(t);
        const [vt0, view] = viewAt(t);
        const cam = camAt(t, w, disp.orbit);
        st.frame({...w, clock: t}, {...cam, az: cam.az * D2R, el: cam.el * D2R, roll: (cam.roll ?? 0) * D2R});
        frame({flight: x, seq, focus, view, display: disp, section: sec, labels: easedDisplay('labels', t, 0.5) * ss(vt0 + 1.0, vt0 + 1.6, t), cursor: NO_CURSOR, caption: captionAt(t)});
        return {};
      },
    };
  };
}
export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, T_START, LANDED_Y};
