// The Falcon Heavy film (~84 s): a script of operator moves over four sequences, each with its own clock.
//  launch:   the stack on LC-39A beside the old Shuttle tower; the studio (the centre core cut open, the side boosters
//            with their nose cones, the struts and their pneumatic pushers, 27 Merlins, the legs, the Roadster in the
//            fairing); the strongback backing off; 27 engines and the clamps; the climb; the side boosters pushed away
//            at T+2:33 and turning back; the centre core's separation; the fairing opening on the car.
//  return:   the two side boosters' entry burns, the fall to the Cape, the landing burns and the double touchdown on
//            LZ-1 and LZ-2 at T+7:58 (paths after separation: MÔ HÌNH).
//  core:     the centre core's entry burn, the landing burn with 1 engine of the 3 it needed, the sea ~100 m from OCISLY.
//  roadster: the car and Starman over the Earth.
// render(t) is pure: everything is read from flight.js and the script.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {EV, LZ1, LZ2, SHIP_X, stateAt, T_START} from './flight.js';
import {createStage, SEA_Y} from './stage.js';
import {PAD} from '../../scripts/crafts/falcon-recovery.mjs';
import {F, FH} from './vehicle.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;

// ------------------------------------------------------------ the script
export const SCRIPT = [
  {t: 0, seq: 'launch', view: 'pad'},
  {t: 0.0, display: 'labels'},
  {t: 3.4, display: 'exploded'},
  {t: 3.4, display: 'section'},
  {t: 3.6, part: 'centre', view: 'centre'},
  {t: 6.6, display: 'section'},
  {t: 6.7, part: 'sides', view: 'sides'},
  {t: 9.4, part: 'struts', view: 'struts'},
  {t: 12.2, part: 'engines', view: 'engines'},
  {t: 14.8, part: 'legs', view: 'legs'},
  {t: 17.4, part: 'roadster', view: 'roadster'},
  {t: 20.2, part: 'roadster'},
  {t: 20.2, display: 'exploded'},
  {t: 20.2, view: 'te'},
  {t: 22.6, view: 'ignite'},
  {t: 26.6, view: 'climb'},
  {t: 29.0, view: 'sidesep'},
  {t: 32.6, view: 'boostback'},
  {t: 35.4, view: 'coresep'},
  {t: 38.0, view: 'fairing'},
  {t: 41.0, seq: 'return', view: 'entry'},
  {t: 45.0, view: 'descend'},
  {t: 48.5, view: 'landing'},
  {t: 55.6, view: 'lzwide'},
  {t: 58.0, seq: 'core', view: 'coreEntry'},
  {t: 61.4, view: 'coreFall'},
  {t: 64.6, view: 'impact'},
  {t: 69.0, seq: 'roadster', view: 'starman'},
  {t: 75.0, view: 'carclose'},
  {t: 79.0, seq: 'return', view: 'hero'},
];
export const DURATION = 84;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Falcon Heavy', subtitle: ''}, director: {enabled: false}, watermark: ''};
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const smooth01 = (u) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};

// ------------------------------------------------------------ sequences: tau → flight t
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
  // the studio holds at T−12; the strongback shot jumps back to T−4:04; then the count from T−6
  launch: [[0, T_START], [20.2, T_START], [20.21, TE_T - 4], [22.6, TE_T + 20], [22.61, -6], [26.6, 7], [29.0, 40], [29.01, 151], [32.6, 172], [35.4, 185.5], [38.0, 204], [38.01, 224], [41.0, 238]],
  return: [[0, 397], [4.0, 414], [4.01, 438], [7.5, 461], [14.6, EV.sideTouch + 2], [17.0, EV.sideTouch + 12]],
  core: [[0, 405], [3.4, 432], [3.41, 476], [6.6, 501], [11.0, EV.coreImpact + 11]],
  roadster: [[0, 238], [6.0, 252], [10.0, 262]],
};
const tail = (v) => {
  let i = v.length - 1;
  while (i > 0 && v[i - 1][1] <= v[i][1]) i--;
  return v[i][0];
};
export const SEQ = Object.fromEntries(Object.entries(KF).map(([k, v]) => [k, {dur: v[v.length - 1][0], t: kfMap(v), from: v[0][1], lo: tail(v)}]));
export const SEQS_ORDER = ['launch', 'return', 'core', 'roadster'];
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
  // a sequence that comes back (the return for the last shot) keeps its own clock from its first entry
  const t0 = SCRIPT.find((x) => x.seq === e.seq).t;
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

// ------------------------------------------------------------ the world at flight time t
const axisOf = (tilt) => new V3(Math.sin(tilt), Math.cos(tilt), 0);
const LANDED_Y = 2.0; // the exits above the ground on deployed legs [M] (falcon9.mjs geometry)
const padY = (t) => PAD.vehicleY * (1 - smooth01(t / 30));
/** studio poses */
const studioPose = (d) => ({
  legs: d.focus === 'legs' ? smooth01((d.focusAge - 0.8) / 2.0) : 0,
  fins: d.focus === 'legs' ? 1 : 0,
  fairing: d.focus === 'roadster' ? 2.8 * smooth01((d.focusAge - 0.6) / 1.6) : 0,
  pushers: d.focus === 'struts' ? smooth01((d.focusAge - 1.0) / 0.8) : 0,
  apart: d.focus === 'struts' ? 1.4 * smooth01((d.focusAge - 1.0) / 1.2) : 0,
});
export function worldAt(x, d = {}) {
  const t = x.t;
  const studio = d.studio ?? 0;
  const ex = d.explode ?? 0;
  const pose = studio > 0.5 ? studioPose(d) : null;
  // the centre core (the stack until 2:33)
  const cH = x.core.h + (t < 1 ? 0 : 0) + padY(t) + (t > EV.coreSep + 30 ? LANDED_Y * smooth01(1 - x.core.h / 40) : 0);
  const cPos = new V3(x.core.x, Math.max(cH, x.core.lost ? -40 : cH), 0);
  const cTilt = x.core.tilt;
  // stage 2: on the centre core until 3:07, then on the stack track, pushed off and burning [M] relative motion
  let s2Pos;
  let s2Quat;
  if (t < EV.coreSep) {
    s2Pos = cPos.clone().addScaledVector(axisOf(cTilt), F.s1.top + 3.5 * ex);
    s2Quat = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), -cTilt);
  } else {
    const s0 = stateAt(EV.coreSep);
    const tl = x.s2.tilt;
    const dt = t - EV.coreSep;
    const fire = Math.max(0, t - EV.s2ign);
    s2Pos = new V3(x.stack.x, x.stack.h, 0).addScaledVector(axisOf(s0.core.tilt), F.s1.top).addScaledVector(axisOf(tl), 0.5 * dt + 0.5 * 8 * fire * fire);
    s2Quat = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), -tl);
  }
  // the side boosters: on the stack until 2:33, then their own paths, fanned out ±60 m until they steer for the pads [M]
  const sides = [0, 1].map((i) => {
    const sgn = i ? 1 : -1;
    const s = x.sides[i];
    if (t < EV.sideSep) {
      const off = sgn * (FH.spacing + (pose ? pose.apart : 0) + 2.4 * ex);
      return {pos: cPos.clone().add(new V3(0, 0, off)), tilt: cTilt, visible: !(studio > 0.5 && (d.section ?? 0) > 0.5 && i === 1)};
    }
    const fan = sgn * (FH.spacing + 60 * smooth01((t - EV.sideSep) / 25)) * (1 - smooth01((t - (EV.sideTouch - 90)) / 60));
    const h = Math.max(0, s.h) + LANDED_Y * smooth01(1 - s.h / 40);
    return {pos: new V3(s.x, h, s.z + fan), tilt: s.tilt, visible: true};
  });
  // the pushers' first second: the side boosters move off laterally 0.5 m before the paths take over
  const heat = (B, entry) => (t > entry - 1 && t < entry + 30 ? Math.min(1, (t - entry + 1) / 1.5) * Math.max(0, 1 - Math.max(0, t - entry - 18) / 10) * 0.8 : 0);
  const widen = (h) => 1 + 2.4 * (1 - Math.exp(-Math.max(0, h - 3000) / 20000));
  const coreBody = (B) => ({lit: B.lit, left: B.left, legs: pose ? pose.legs : B.legs, fins: pose ? pose.fins : B.fins, widen: widen(B.h)});
  return {
    t,
    studioK: studio,
    centre: {pos: cPos, tilt: cTilt, visible: !(x.core.lost && t > EV.coreImpact + 0.4)},
    s2: {pos: s2Pos, quat: s2Quat, visible: studio > 0.5 || t < EV.coreSep + 90 || d.seq === 'roadster'},
    sides,
    pad: {te: smooth01((t - TE_T) / 20), clamps: t > EV.liftoff - 0.3 ? 1 : 0},
    smokeT: t,
    explode: ex,
    veh: {
      centre: {...coreBody(x.core), heat: heat(x.core, EV.coreEntry)},
      sides: x.sides.map((B) => ({...coreBody(B), heat: heat(B, EV.sideEntry)})),
      mvac: d.seq === 'roadster' ? 0 : x.s2.lit, // the car shots: the coast before the third burn
      widenS: 2.6,
      fairing: pose ? pose.fairing : x.fairing,
      pushers: pose ? pose.pushers : x.pushers,
      frost: x.frost,
      section: d.section ?? 0,
      focus: d.focus,
      focusK: d.focusK ?? 0,
    },
  };
}

// ------------------------------------------------------------ views: {tx,ty,tz, az, el (deg), d, fov, sx, sy, roll}
const D_FOV = 30;
const orbit = (T, az, el, d, fov = D_FOV, sy = -10, roll = 0) => ({tx: T.x, ty: T.y, tz: T.z, az, el, d, fov, sx: 0, sy, roll});
const fromPoint = (P, T, fov = D_FOV, sy = -10) => {
  const dx = P.x - T.x;
  const dy = P.y - T.y;
  const dz = P.z - T.z;
  const d = Math.hypot(dx, dy, dz);
  return {tx: T.x, ty: T.y, tz: T.z, az: Math.atan2(dx, dz) / D2R, el: Math.asin(dy / d) / D2R, d, fov, sx: 0, sy, roll: 0};
};
const mid = (w, k = 0.5) => w.centre.pos.clone().addScaledVector(axisOf(w.centre.tilt), F.s1.top * k);
const sMid = (w, i, k = 0.5) => w.sides[i].pos.clone().addScaledVector(axisOf(w.sides[i].tilt), F.s1.H * k);
const V0 = PAD.vehicleY;
const onS2v = (w, v) => w.s2.pos.clone().add(v.clone().applyQuaternion(w.s2.quat));
const onS2 = (w, y) => w.s2.pos.clone().add(new V3(0, y, 0).applyQuaternion(w.s2.quat));
const track = (P, T, half, lo = 2, hi = 40, sy = -6) => fromPoint(P, T, Math.max(lo, Math.min(hi, (2 * Math.atan(half / T.distanceTo(P))) / D2R)), sy);
const twoPoint = (P, A, B, lo, hi) => {
  const a = A.clone().sub(P).normalize();
  const b = B.clone().sub(P).normalize();
  const need = (Math.acos(Math.min(1, a.dot(b))) / D2R) * 1.35;
  return {T: A.clone().lerp(B, 0.5), fov: Math.min(hi, Math.max(lo, need))};
};
// frame two points from P: aim between them, the fov covers both with a margin
const pair = (P, A, B, minHalf, sy = -4) => {
  const T = A.clone().lerp(B, 0.5);
  const a = A.clone().sub(P).normalize();
  const b = B.clone().sub(P).normalize();
  const sep = Math.acos(Math.min(1, a.dot(b))) / D2R;
  const minF = (2 * Math.atan(minHalf / T.distanceTo(P))) / D2R;
  return fromPoint(P, T, Math.min(40, Math.max(minF, sep * 1.5)), sy);
};
// frame a set of points from P: aim at the middle of their angular spread, the fov covers them all with a margin
const frameAll = (P, pts, minHalf, sy = -4) => {
  const dirs = pts.map((q) => q.clone().sub(P).normalize());
  const mid0 = dirs.reduce((a, b) => a.add(b), new V3()).normalize();
  let ext = 0;
  for (const d of dirs) ext = Math.max(ext, Math.acos(Math.min(1, d.dot(mid0))));
  const T = P.clone().addScaledVector(mid0, pts[0].distanceTo(P));
  const minF = (2 * Math.atan(minHalf / T.distanceTo(P))) / D2R;
  return fromPoint(P, T, Math.min(45, Math.max(minF, (2 * ext * 1.3) / D2R)), sy);
};
// the ground camera west-south-west of the zones, the Sun behind it [M]
const LZCAM = new V3(LZ1.x - 900, 6, LZ1.z + 520);
export const VIEW_FN = {
  pad: (u, w) => orbit(new V3(0, 36 + 4 * w.explode, 0), 118 + 1.0 * u, 5 + 0.2 * u, 190, 30),
  // the studio: the section takes the +z half, the cameras stay on that side
  centre: (u) => orbit(new V3(0, V0 + 26, 0), 12 + 1.4 * u, 6, 66, 30, -14, 62),
  sides: (u) => orbit(new V3(0, V0 + 41, 0), 62 + 2 * u, 6, 58, 32),
  struts: (u) => orbit(new V3(0, V0 + FH.fwdY, 0), 84 + 2 * u, 4, 15, 34),
  engines: (u) => orbit(new V3(0, V0 + 0.6, 0), 40 + 4 * u, -62, 22, 34),
  legs: (u) => orbit(new V3(0, V0 + 3.4, 0), 30 + 2.5 * u, 8, 42, 32),
  roadster: (u) => orbit(new V3(0, V0 + F.s2.base + 12.0, 0), 50 + 3 * u, 14, 22, 30),
  te: (u) => orbit(new V3(-4, 34, 0), 140 + 1.2 * u, 6, 150, 30),
  ignite: (u, w) => fromPoint(new V3(260 + 0.6 * u, 8, 170), new V3(0, 28 + 0.6 * Math.min(w.centre.pos.y, 120), 0), 30, -4),
  // the press site, ~5.5 km west [E]: a long lens on the climb
  climb: (u, w) => track(new V3(-5200, 6, -800), mid(w, 0.9).add(new V3(0, -10, 0)), 75, 2, 30, -4),
  // side boosters pushed off, from the side and a little above
  sidesep: (u, w) => orbit(mid(w, 0.5), 172 + 2 * u, 14, 120 + 12 * u, 30),
  // the two side boosters swinging round to burn back for the Cape
  boostback: (u, w) => {
    const a = sMid(w, 0);
    const b = sMid(w, 1);
    return orbit(a.clone().lerp(b, 0.5), 200 + 3 * u, 10, Math.max(170, a.distanceTo(b) * 2.0 + 60), 30);
  },
  coresep: (u, w) => {
    const a = mid(w, 0.4);
    const b = w.s2.pos.clone();
    return orbit(a.clone().lerp(b, 0.5), 8 + 1.5 * u, 8, Math.max(110, a.distanceTo(b) * 2.4 + 40), 30);
  },
  fairing: (u, w) => orbit(w.s2.pos.clone().addScaledVector(axisOf(w.s2.quat ? 0 : 0), 0).add(new V3(0, 0, 0)), 30 + 3 * u, 8, 70, 32),
  // riding beside the +z booster, the other one burning beyond it
  entry: (u, w) => orbit(sMid(w, 1, 0.35), 236 + 2 * u, -4, 95, 32),
  // from the ground near the zones, a tracking long lens on the pair coming down
  descend: (u, w) => pair(LZCAM, sMid(w, 0, 0.5), sMid(w, 1, 0.5), 60, 0),
  // the pair tracked from the ground; in the last ~300 m the frame opens down to take in both pads
  landing: (u, w) => {
    const A = sMid(w, 0, 0.5);
    const B = sMid(w, 1, 0.5);
    const k = smooth01((300 - Math.min(A.y, B.y)) / 260);
    const pts = [A, B, sMid(w, 0, 1.05), sMid(w, 1, 1.05)];
    if (k > 0) pts.push(new V3(LZ2.x, A.y * (1 - k), LZ2.z), new V3(LZ1.x, B.y * (1 - k), LZ1.z));
    return frameAll(LZCAM, pts, 40, -3 * k);
  },
  lzwide: (u) => orbit(new V3((LZ1.x + LZ2.x) / 2, 20, (LZ1.z + LZ2.z) / 2), 230 + 1.5 * u, 9, 560, 30),
  coreEntry: (u, w) => orbit(mid(w, 0.25), 48 + 2 * u, -8, 110, 32),
  // from the drone ship's deck, a long lens up at the core coming down
  coreFall: (u, w) => track(new V3(SHIP_X + 600, 12, 2600), mid(w, 0.4), 34, 0.3, 40, 0),
  impact: (u) => fromPoint(new V3(SHIP_X + 150, 22, 230), new V3(SHIP_X - 60, 8, 0), 34, -6),
  // the car rides upright on stage 2's axis (its cockpit faces ahead along the flight path): the camera sits ahead of it
  // and above it in the world, looking back down past Starman to the Earth [M]
  starman: (u, w) => fromPoint(onS2v(w, new V3(6 - 0.5 * u, 22, 9 + 0.4 * u)).add(new V3(0, 7, 0)), onS2(w, 10.6), 36, -6),
  carclose: (u, w) => fromPoint(onS2v(w, new V3(4.2, 18, 6.8 - 0.4 * u)).add(new V3(0, 4, 0)), onS2(w, 10.9), 34, -4),
  hero: (u) => orbit(new V3((LZ1.x + LZ2.x) / 2, 24, (LZ1.z + LZ2.z) / 2), 235 + 1.2 * u, 6, 420, 30),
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
const CUT_INTO = new Set(['te', 'ignite', 'climb', 'sidesep', 'boostback', 'coresep', 'fairing', 'entry', 'descend', 'landing', 'lzwide', 'coreEntry', 'coreFall', 'impact', 'starman', 'carclose', 'hero']);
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

// ------------------------------------------------------------ labels (a: anchor, src: veh | pad | lz)
const LBL = [
  {a: 'top', name: 'LÕI GIỮA + TẦNG 2', sub: '70 M', views: ['pad']},
  {a: 'sideNose', name: 'CHÓP MŨI BOOSTER BÊN', sub: 'THAY CHỖ LIÊN TẦNG', views: ['pad']},
  {a: 'fss', pad: true, name: 'THÁP CỐ ĐỊNH (THỜI TÀU CON THOI)', sub: '347 FT TỚI ĐỈNH CỘT THU LÔI', views: ['pad', 'te']},
  {a: 'te', pad: true, name: 'GIÀN DỰNG', sub: 'LÙI RA TRƯỚC T−3:34', views: ['te']},
  {a: 'clamp', pad: true, name: '8 KẸP THỦY LỰC', sub: 'NHẢ Ở T−0', views: ['ignite']},
  // the centre core (section)
  {a: 'lox', part: 'centre', sec: true, name: 'OXY LỎNG', sub: 'BÌNH TRÊN'},
  {a: 'rp1', part: 'centre', sec: true, name: 'DẦU RP-1', sub: 'BÌNH DƯỚI'},
  {a: 'commonDome', part: 'centre', sec: true, name: 'VÒM CHUNG', sub: 'NGĂN HAI BÌNH'},
  {a: 'strutFwd', part: 'centre', name: 'ĐIỂM NỐI TRÊN', sub: 'ĐỈNH BÌNH OXY'},
  {a: 'interstage', part: 'centre', name: 'LIÊN TẦNG + TẦNG 2', sub: 'CHỈ LÕI GIỮA CÓ'},
  // sides
  {a: 'sideNose', part: 'sides', name: 'CHÓP MŨI COMPOSITE', sub: '~4,6 M (ƯỚC TÍNH)'},
  {a: 'sideFinA', part: 'sides', name: 'CÁNH LƯỚI TITAN LỚN HƠN', sub: 'NGAY DƯỚI CHÓP'},
  // struts
  {a: 'strutFwd', part: 'struts', name: '2 PISTON KHÍ PHÍA TRÊN', sub: 'ĐẨY BOOSTER RA'},
  {a: 'strutAft', part: 'struts', name: '2 PISTON PHÍA DƯỚI', sub: 'Ở KHUNG ĐỘNG CƠ'},
  // engines
  {a: 'engC', part: 'engines', name: 'LÕI GIỮA: 9 MÁY', sub: 'GIẢM GA ĐỂ DÀNH THUỐC'},
  {a: 'octawebs', part: 'engines', name: 'MỖI BOOSTER 9 MÁY', sub: '27 CHIẾC · 22,8 MN'},
  // legs
  {a: 'leg', part: 'legs', name: 'CHÂN CARBON', sub: 'GẬP DỌC THÂN'},
  {a: 'pusher', part: 'legs', name: 'PISTON HELI', sub: 'ĐẨY CHÂN XUỐNG'},
  {a: 'sideLegA', part: 'legs', name: 'BOOSTER BÊN XOAY 45°', sub: 'KHÔNG CHÂN NÀO CHĨA VÀO LÕI'},
  // roadster
  {a: 'starman', part: 'roadster', name: 'STARMAN', sub: 'HÌNH NỘM MẶC ĐỒ SPACEX'},
  {a: 'car', part: 'roadster', name: 'TESLA ROADSTER', sub: '3,9 M · ~1.250 KG'},
  {a: 'paf', part: 'roadster', name: 'GIÁ NGHIÊNG + VÒNG NỐI', sub: 'GẮN CHẾT VÀO TẦNG 2'},
  // flight views
  {a: 'starman', name: 'STARMAN', sub: 'TAY PHẢI TRÊN VÔ LĂNG', views: ['carclose']},
  {a: 'mvac', name: 'MERLIN CHÂN KHÔNG', sub: 'ĐỐT 3 LẦN TRONG 6 GIỜ', views: ['fairing']},
];
const wp = new V3();
export function makeLabels(st) {
  const anchor = (l) => (l.pad ? st.pad.anchors[l.a] : st.veh.anchors[l.a]);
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
  [0.5, 3.3, '06/02/2018, bệ 39A: Falcon Heavy, ba tầng 1 Falcon 9 ghép cạnh nhau, bay chuyến đầu.'],
  [3.7, 6.5, 'Lõi giữa là tầng 1 làm mới, thành bình dày hơn để chịu lực của hai booster bên.'],
  [6.9, 9.3, 'Hai booster bên đã từng bay; liên tầng được thay bằng chóp mũi, cánh lưới titan lớn hơn.'],
  [9.6, 12.1, 'Mỗi booster gắn vào lõi giữa ở 2 tầng; 8 piston khí nén đẩy chúng ra, không cần thuốc nổ.'],
  [12.4, 14.7, '27 động cơ Merlin cùng cháy lúc rời bệ: 22,8 meganewton.'],
  [15.0, 17.3, 'Mỗi booster bên xoay 45° để không chân đáp nào chĩa vào lõi giữa.'],
  [17.6, 20.1, 'Tải trọng: một chiếc xe điện có hình nộm phi hành gia ngồi lái, gắn nghiêng trên tầng 2.'],
  [20.4, 22.5, 'Gió tầng cao làm hoãn hơn hai giờ; giàn dựng lùi ra vài phút trước giờ phóng.'],
  [22.8, 26.5, 'T−5 s hai booster bên khởi động, T−3 s đến lõi giữa; 20:45 UTC kẹp nhả.'],
  [26.8, 28.9, 'Sau vài chục giây lõi giữa giảm ga để còn thuốc khi hai bên đã tắt.'],
  [29.2, 32.5, 'T+2:29 hai booster bên tắt máy ở 6.740 km/h; 4 giây sau piston khí đẩy chúng ra.'],
  [32.8, 35.3, 'Chúng lật đầu và đốt 3 động cơ quay ngược về bờ (đường bay sau khi tách: mô hình).'],
  [35.6, 37.9, 'T+3:07 lõi giữa tách ở 9.539 km/h, 87 km; tầng 2 đốt máy chân không.'],
  [38.2, 40.9, 'T+3:49 chóp mũi tách đôi: chiếc xe lộ ra ở độ cao 114 km.'],
  [41.2, 44.9, 'T+6:41 hai booster bên đốt vào khí quyển, gần như song song.'],
  [45.2, 48.3, 'Chúng rơi về mũi Canaveral, cách bệ phóng khoảng 15 km về phía nam.'],
  [48.7, 55.4, 'Mỗi chiếc đốt hạ cánh bằng 1 động cơ, bung 4 chân và chạm LZ-1, LZ-2 gần như cùng lúc.'],
  [55.8, 57.9, 'Hai bãi đáp cách nhau 300 m; hai tiếng nổ siêu thanh vang khắp bờ biển.'],
  [58.2, 61.2, 'Lõi giữa bay xa hơn, về phía con tàu OCISLY ngoài Đại Tây Dương.'],
  [61.6, 64.4, 'Cần 3 động cơ để hạ cánh, nhưng hết chất mồi TEA-TEB: chỉ máy giữa bắt lửa.'],
  [64.8, 68.8, 'Nó đâm xuống biển ~480 km/h, cách tàu ~100 m, hỏng hai chân vịt của tàu (vị trí tàu: mô hình).'],
  [69.2, 74.8, 'Còn chiếc xe: tầng 2 đốt lần ba sau ~5 giờ, đưa nó ra quỹ đạo quanh Mặt Trời.'],
  [75.2, 78.8, 'Quỹ đạo 0,99–1,67 AU, một vòng 557 ngày; tháng 10/2020 nó lướt qua cách Sao Hỏa 7,4 triệu km.'],
  [79.2, 83.6, 'Ba tầng 1, ba số phận: hai về bờ đứng cạnh nhau, một nằm dưới đáy biển.'],
];
export const captionAt = (t) => {
  const c = CAPTIONS.find(([a, b]) => t >= a && t < b);
  if (!c) return null;
  return {text: c[2], o: Math.min(1, (t - c[0]) / 0.3, (c[1] - t) / 0.3)};
};
const WHO = {launch: 'stack', return: 'side', core: 'core', roadster: 'stack'};

// ------------------------------------------------------------ the console frame
export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  return (s) => {
    ui.update({
      flight: s.flight,
      seq: s.seq,
      who: s.who ?? WHO[s.seq],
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
  const {seq, tau} = seqAt(t);
  const x = stateAt(SEQ[seq].t(tau));
  const [focus, fAt] = focusAt(t);
  const [pf] = focusAt(fAt - 0.001);
  const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
  const ex = easedDisplay('exploded', t, 0.9);
  const sec = easedDisplay('section', t, 0.9);
  const studio = easedDisplay('exploded', t, 0.6);
  const w = worldAt(x, {seq, explode: ex * 0, section: sec, focus: focus || pf, focusK: fk, focusAge: t - fAt, studio});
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
export {PARTS, T_START, SEA_Y};
