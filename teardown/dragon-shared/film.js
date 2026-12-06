// The Crew Dragon Demo-2 film (~90 s): a script of operator moves over four sequences, each with its own clock.
//  launch: the studio (the nose cone and the docking ring, the SuperDraco pods, the cabin cut open, the trunk, the heat
//          shield); the crew access arm swinging back on 39A; 9 Merlins and the clamps; the climb; MECO and staging
//          over the curve of the Earth; Dragon leaving stage 2; the nose cone opening.
//  dock:   31/05 at the real geometry (TLE): waypoint 1 at sunrise, waypoint 2 at 20 m, the last 20 m, soft capture
//          over Mongolia 2.4 min before sunset, the 12 hooks in the orbital night, the docked station at the next dawn.
//  return: 02/08: the trunk let go, the deorbit burn on 4 forward Dracos in the night, the nose cone shut at sunrise,
//          the plasma over Mexico (entry: MÔ HÌNH), drogues and mains over the Gulf.
//  splash: the splash at ~7 m/s, GO Navigator lifting the capsule into its nest.
// render(t) is pure: everything is read from flight.js, geo.js and the script.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {EV, EVR, stateAt, T_START} from './flight.js';
import {ascentLL, issSun, returnLL, sunElAz, sunLocal, SPLASH_LL, PAD_LL, ASC_AZ} from './geo.js';
import {ARM_Y, bodyMatrix, createStage, PAD} from './stage.js';
import {D, F} from './vehicle.js';
import DAY_4K from './earth-may-4k.js';

const V3 = THREE.Vector3;
const Q = THREE.Quaternion;
const D2R = Math.PI / 180;
const ZA = new V3(0, 0, 1);

// ------------------------------------------------------------ the script
export const SCRIPT = [
  {t: 0, seq: 'launch', view: 'whole'},
  {t: -1, display: 'exploded'}, // already in the studio at frame 0 (the thumbnail)
  {t: 0.0, display: 'labels'},
  {t: 3.0, part: 'nose', view: 'nose'},
  {t: 6.0, part: 'superdraco', view: 'pods'},
  {t: 8.8, part: 'cabin', view: 'cabin'},
  {t: 8.8, display: 'section'},
  {t: 11.8, display: 'section'},
  {t: 11.9, part: 'trunk', view: 'trunk'},
  {t: 14.4, part: 'shield', view: 'shield'},
  {t: 16.8, part: 'shield'},
  {t: 16.8, display: 'exploded'},
  {t: 16.8, view: 'arm'},
  {t: 19.8, view: 'ignite'},
  {t: 23.6, view: 'climb'},
  {t: 26.4, view: 'staging'},
  {t: 29.4, view: 'dragonSep'},
  {t: 32.0, view: 'noseOpen'},
  {t: 35.0, seq: 'dock', view: 'wp1'},
  {t: 38.6, view: 'wp2'},
  {t: 41.6, view: 'final'},
  {t: 47.6, view: 'capture'},
  {t: 50.4, view: 'hooks'},
  {t: 53.6, view: 'docked'},
  {t: 57.0, seq: 'return', view: 'trunkOff'},
  {t: 60.0, view: 'deorbit'},
  {t: 64.0, view: 'noseClose'},
  {t: 66.5, view: 'plasma'},
  {t: 72.0, view: 'drogues'},
  {t: 74.6, view: 'mains'},
  {t: 78.0, seq: 'splash', view: 'splash'},
  {t: 82.0, view: 'lift'},
  {t: 87.0, view: 'nest'},
];
export const DURATION = 91;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Crew Dragon', subtitle: ''}, director: {enabled: false}, watermark: ''};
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
const KF = {
  launch: [[0, T_START], [16.8, T_START], [16.81, EV.armRetract - 20], [19.8, EV.armRetract + 230], [19.81, -4], [23.6, 7], [26.4, 62], [26.41, 150], [29.4, 182], [29.41, 712], [32.0, 745], [32.01, 758], [35.0, 792]],
  dock: [[0, EV.wp1 - 140], [3.6, EV.wp1 + 25], [3.61, EV.wp2 - 50], [6.6, EV.wp2Leave + 25], [6.61, EV.contact - 95], [12.6, EV.contact + 2], [15.4, EV.contact + 170], [15.41, EV.hard - 45], [18.6, EV.hard + 5], [18.61, EV.hard + 1800], [22.0, EV.hard + 1880]],
  return: [[0, EV.trunk - 4], [3.0, EV.trunk + 45], [3.01, EV.deorbit - 3], [7.0, EV.deorbit + 50], [7.01, EV.noseClose - 2], [9.5, EV.noseClose + 24], [9.51, EV.eiNasa - 110], [15.0, EV.eiNasa + 230], [15.01, EVR.drogue - 2], [17.6, EVR.drogue + 28], [17.61, EVR.main - 1], [21.0, EVR.main + 55]],
  splash: [[0, EV.splash - 12], [4.0, EV.splash + 10], [4.01, EV.hoist - 260], [9.0, EV.hoist + 200], [9.01, EV.hoist + 400], [13.0, EV.hoist + 520]],
};
const tail = (v) => {
  let i = v.length - 1;
  while (i > 0 && v[i - 1][1] <= v[i][1]) i--;
  return v[i][0];
};
export const SEQ = Object.fromEntries(Object.entries(KF).map(([k, v]) => [k, {dur: v[v.length - 1][0], t: kfMap(v), from: v[0][1], lo: tail(v)}]));
export const SEQS_ORDER = ['launch', 'dock', 'return', 'splash'];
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

// ------------------------------------------------------------ geometry helpers
const v3 = (a) => new V3(a[0], a[1], a[2]);
const qz = (a) => new Q().setFromAxisAngle(ZA, a);
const axisOf = (tilt) => new V3(Math.sin(tilt), Math.cos(tilt), 0);
/** the ring tip's distance from the Dragon root along its axis, ring retracted */
const TIP0 = D.trunk.H + D.cap.ringTop + D.dock.h + 0.03;
/** the Sun as a page vector at a ground point with the page x along heading h */
const sunPage = (t, lat, lon, h) => {
  const [el, az] = sunElAz(t, lat, lon);
  const a = (az - h) * D2R;
  return new V3(Math.cos(el * D2R) * Math.cos(a), Math.sin(el * D2R), Math.cos(el * D2R) * Math.sin(a));
};
const padY = (t) => PAD.vehicleY * (1 - smooth01(t / 30));
// the Gulf: page x along the capsule's last heading (40° [M]); GO Navigator's place at the splash [MINH HỌA]
const GULF_H = 40;
const SHIP_WAIT = new V3(330, 0, -240);
const LIFT_A = 40 * D2R;
const SHIP_LIFT = new V3(23.6 + 9.7 * Math.sin(LIFT_A), 0, 0);
const FLOAT_Y = -D.trunk.H - 0.55; // the root under water so the shield rides ~0.55 m deep [M]
/** the capsule on GO Navigator's lift, k 0..1 [MINH HỌA motion; times S]: hoisted under the tilted frame, swung over
 *  the deck as the frame comes upright, slid forward into the nest */
function liftPose(k) {
  const a = (1 - smooth01((k - 0.4) / 0.32)) * LIFT_A;
  const frameK = a / LIFT_A;
  const hook = new V3(SHIP_LIFT.x - 23.6 - 9.7 * Math.sin(a), 2.1 + 9.7 * Math.cos(a), 0);
  // the rope from the hook to the capsule's lifting point (top of the capsule, 3.7 + 4.4 m above the root)
  const top = D.trunk.H + D.cap.top;
  const yWater = FLOAT_Y;
  const yHang = 2.3 - D.trunk.H + 0.8; // the shield ~0.8 m above the deck
  let y = yWater + (yHang - yWater) * smooth01(k / 0.38);
  const rope = Math.max(0.6, hook.y - (y + top));
  let x = hook.x;
  if (k > 0.72) {
    const s = smooth01((k - 0.72) / 0.28);
    x = hook.x + (SHIP_LIFT.x - 12 - hook.x) * s;
    y = yHang + (2.15 + 0.45 - D.trunk.H - yHang) * smooth01((k - 0.9) / 0.1);
  }
  return {pos: new V3(x, y, 0), frameK, hook, rope};
}

// ------------------------------------------------------------ the world at flight time t
const studioPose = (d) => ({
  nose: d.focus === 'nose' ? smooth01((d.focusAge - 0.6) / 1.4) : 0,
  soft: d.focus === 'nose' ? smooth01((d.focusAge - 1.6) / 0.9) : 0,
});
export function worldAt(x, d = {}) {
  const t = x.t;
  const studio = (d.studio ?? 0) > 0.5;
  const seq = d.seq;
  const st = {t, x, seq, smokeT: t, veh: {lit: Array(9).fill(x.merlin), mvac: x.mvac, left: 1 - Math.min(1, Math.max(0, t) / 156) * 0.96, frost: t < 20 ? 1 - smooth01(t / 20) : 0, legs: 0, fins: 0, section: 0}};
  const dv = {nose: x.nose, soft: x.soft, hooks: x.hooks, trunk: x.trunk, fwdDraco: x.fwdDraco, plasma: x.ret?.plasma ?? 0, drogues: x.drogues, mains: x.mains, reef: x.reef, section: d.section ?? 0, focus: d.focus, focusK: d.focusK ?? 0};
  st.dv = dv;
  if (studio) {
    const p = studioPose(d);
    Object.assign(dv, {nose: p.nose, soft: p.soft, hooks: 0, trunk: d.focus !== 'shield' || (d.focusK ?? 0) < 0.5, fwdDraco: 0, plasma: 0, drogues: 0, mains: 0, onStack: false});
    st.mode = 'studio';
    st.dragon = {pos: new V3(0, 0, 0), quat: new Q(), visible: true};
    st.focusPart = d.focus;
    return st;
  }
  if (x.leg === 'ascent') {
    const A = x.asc;
    if (A.h < 45000) {
      // the Cape: page x downrange (44.9° azimuth), the pad at the origin
      st.mode = 'air';
      st.place = 'cape';
      st.sun = sunPage(t, PAD_LL.lat, PAD_LL.lon, ASC_AZ);
      const pos = new V3(A.x, A.h + padY(t), 0);
      st.stack = {pos, tilt: A.tilt};
      st.pad = {te: 0, clamps: t > EV.liftoff - 0.3 ? 1 : 0, arm: x.arm};
      dv.onStack = true;
      st.anchorStack = pos;
    } else {
      // over the curve of the Earth: the frame at the stack's ground point, the origin on the stack's track
      const ll = ascentLL(A.x);
      st.mode = 'space';
      st.alt = A.h;
      st.body = bodyMatrix(ll.lat, ll.lon, ll.h);
      st.sun = v3(sunLocal(t, ll.lat, ll.lon, ll.h));
      st.night = st.sun.y < -0.1;
      const ax = axisOf(A.tilt);
      // stage 2's base at the origin
      const s2Base = new V3(0, 0, 0);
      const rootPos = s2Base.clone().addScaledVector(ax, -F.s2.base);
      st.stack = {pos: rootPos, tilt: A.tilt, s1: true};
      if (t >= EV.sep) {
        // stage 1 falls back from stage 2 [M]: a separation push then its own arc
        const dt = t - EV.sep;
        // [M]: a ~0.5 m/s push, then stage 2's thrust (~0.6 g at ignition) pulls it away along the axis
        const fall = 0.5 * dt + 0.5 * 6 * Math.max(0, t - EV.s2ign) ** 2;
        st.stack.pos = rootPos.clone().addScaledVector(ax, -fall);
        st.stack.tilt = A.tilt + Math.min(0.35, dt * 0.03);
        st.stack.s2Pos = s2Base.clone();
        st.stack.s2Quat = qz(-A.tilt);
        st.stack.s1 = dt < 120;
      }
      // Dragon off stage 2 at 12:00: pushed forward ~0.3 m/s, then its first Draco burns move it away [M]
      if (t >= EV.dragonSep) {
        const dt = t - EV.dragonSep;
        dv.onStack = false;
        const away = 0.3 * dt + 0.004 * dt * dt;
        const s2top = s2Base.clone().addScaledVector(ax, F.fairing.base - F.s2.base);
        st.dragon = {pos: s2top.clone().addScaledVector(ax, away), quat: qz(-A.tilt), visible: true};
        if (!st.stack.s2Pos) {
          st.stack.s2Pos = s2Base.clone();
          st.stack.s2Quat = qz(-A.tilt);
        }
        st.stack.s1 = false;
      } else dv.onStack = true;
    }
    return st;
  }
  if (x.leg === 'dock') {
    const S = issSun(t);
    st.mode = 'space';
    st.alt = S.alt;
    st.body = bodyMatrix(S.lat, S.lon, S.h);
    st.sun = v3(S.sun);
    st.night = S.shadow;
    st.shadowed = S.shadow;
    st.fillK = S.shadow ? 0.45 : 0.3;
    st.iss = {pos: new V3(), quat: new Q(), visible: true, alpha: Math.atan2(-S.sun[0], S.sun[1]), beta: 0};
    const r = x.dock;
    const reach = D.dock.reach * x.soft;
    // the Dragon's axis along −x (its nose at the station), the root behind the ring tip
    st.dragon = {pos: new V3(r.x + TIP0 + reach, r.y, 0), quat: qz(Math.PI / 2), visible: true};
    dv.onStack = false;
    dv.puff = x.closing > 0.01 ? [0, 1, 2, 3].map((i) => (Math.sin(t * 1.7 + i * 2.3) > 0.85 ? 1 : 0)) : [0, 0, 0, 0];
    return st;
  }
  // ---- the return
  const R = x.ret;
  dv.onStack = false;
  if (t < EV.splash && R.h > 20000) {
    const ll = returnLL(t);
    st.mode = 'space';
    st.alt = R.h;
    st.body = bodyMatrix(ll.lat, ll.lon, ll.h);
    st.sun = v3(sunLocal(t, ll.lat, ll.lon, ll.h));
    st.night = st.sun.y < -0.05;
    st.shadowed = st.sun.y < -0.36;
    st.fillK = st.night ? 0.42 : 0.3;
    let q;
    if (t < EV.ei - 60) q = qz(-Math.PI / 2); // nose along the velocity (+x): the forward Dracos push it back
    else {
      // heat shield into the flow: the capsule's −y along the velocity, tilted by the path angle and ~20° of
      // angle of attack for lift [M]
      const g = R.gamma ?? 0;
      q = qz(Math.PI / 2 + g - 20 * D2R);
    }
    st.dragon = {pos: new V3(), quat: q, visible: true};
    if (t > EV.trunk && t < EV.trunk + 200) {
      dv.trunk = true;
      dv.trunkOff = 0.25 * (t - EV.trunk) + 0.002 * (t - EV.trunk) ** 2;
    }
    st.bloomK = 0.28 + 0.25 * R.plasma;
    return st;
  }
  // the Gulf: the splash point at the origin
  st.mode = 'air';
  st.place = 'gulf';
  st.sun = sunPage(t, SPLASH_LL.lat, SPLASH_LL.lon, GULF_H);
  dv.trunk = false;
  if (t < EV.splash) {
    // under the chutes: shield down; a slow swing [M]
    const sw = 0.07 * Math.sin(t * 0.9) * (x.mains > 0.5 ? 0.6 : 1);
    st.dragon = {pos: new V3(0, Math.max(FLOAT_Y + D.trunk.H, R.h) - D.trunk.H, 0), quat: qz(sw), visible: true};
    st.ship = {frame: 1};
    st.shipPos = SHIP_WAIT;
  } else if (x.lift < 0.001) {
    const dt = t - EV.splash;
    // the splash: the capsule dips and rocks [M]
    const dip = -0.6 * Math.exp(-dt / 1.2) * Math.sin(Math.min(Math.PI, dt * 2));
    st.dragon = {pos: new V3(0, FLOAT_Y + dip + 0.12 * Math.sin(t * 0.8), 0), quat: qz(0.05 * Math.sin(t * 0.7)), visible: true};
    st.foam = Math.exp(-dt / 25);
    dv.mains = dt < 6 ? 1 - smooth01(dt / 6) : 0; // the mains cut and fall away [S] (released at splash)
    st.ship = {frame: 1};
    st.shipPos = SHIP_WAIT;
  } else {
    const L = liftPose(x.lift);
    st.ship = {frame: L.frameK};
    st.shipPos = SHIP_LIFT;
    st.dragon = {pos: L.pos, quat: new Q(), visible: true};
    st.rope = L;
  }
  return st;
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
const frameAll = (P, pts, minHalf, sy = -4) => {
  const dirs = pts.map((q) => q.clone().sub(P).normalize());
  const mid0 = dirs.reduce((a, b) => a.add(b), new V3()).normalize();
  let ext = 0;
  for (const dd of dirs) ext = Math.max(ext, Math.acos(Math.min(1, dd.dot(mid0))));
  const T = P.clone().addScaledVector(mid0, pts[0].distanceTo(P));
  const minF = (2 * Math.atan(minHalf / T.distanceTo(P))) / D2R;
  return fromPoint(P, T, Math.min(45, Math.max(minF, (2 * ext * 1.3) / D2R)), sy);
};
const track = (P, T, half, lo = 2, hi = 40, sy = -6) => fromPoint(P, T, Math.max(lo, Math.min(hi, (2 * Math.atan(half / T.distanceTo(P))) / D2R)), sy);
/** a point on the Dragon along its own axis (y m above its root) */
const onDr = (w, y) => {
  if (w.dragon && !w.dv?.onStack) return w.dragon.pos.clone().add(new V3(0, y, 0).applyQuaternion(w.dragon.quat));
  // still on stage 2: its top along the stack's axis
  const S = w.stack;
  if (S.s2Pos) return S.s2Pos.clone().addScaledVector(axisOf(S.tilt), F.fairing.base - F.s2.base + y);
  return S.pos.clone().addScaledVector(axisOf(S.tilt), F.fairing.base + y);
};
const stackMid = (w, y) => w.stack.pos.clone().addScaledVector(axisOf(w.stack.tilt), y);
const V0 = PAD.vehicleY;
const DTOP = F.fairing.base; // Dragon's root on the stack (stack frame)
export const VIEW_FN = {
  // ---- the studio (Dragon upright at the origin; the section takes the +z half)
  whole: (u) => orbit(new V3(0, 4.2, 0), 40 + 3 * u, 10, 27, 30, -20),
  nose: (u) => orbit(new V3(0, 7.6, 0), 60 + 3 * u, 26, 11.5, 32, -14),
  pods: (u) => orbit(new V3(0, 5.9, 0), 52 + 3 * u, 8, 12.5, 32, -14),
  cabin: (u) => orbit(new V3(0, 5.6, 0), 8 + 2 * u, 16, 13, 32, -14),
  trunk: (u) => orbit(new V3(0, 2.6, 0), 236 + 4 * u, 8, 19, 32, -16),
  shield: (u) => orbit(new V3(0, 4.4, 0), 30 + 4 * u, -38, 15, 32, -10),
  // ---- the pad: the arm reaches from the tower (−z) to the hatch
  arm: (u) => orbit(new V3(0, ARM_Y + 2, -11), 62 + 1.4 * u, 10, 74, 30, -6),
  ignite: (u, w) => fromPoint(new V3(250 + 0.6 * u, 8, 175), new V3(0, 30 + 0.6 * Math.min(w.stack.pos.y, 120), 0), 30, -4),
  climb: (u, w) => track(new V3(-4800, 6, -1500), stackMid(w, 45), 60, 1.5, 30, -4),
  // ---- over the Earth
  staging: (u, w) => orbit(new V3(-8 - 4 * u, -6, 0), 160 + 2 * u, 12, 95 + 8 * u, 30, -18),
  dragonSep: (u, w) => orbit(onDr(w, 3).lerp(new V3(0, 0, 0), 0.3), 140 + 2.5 * u, 14, 34, 32, -18),
  noseOpen: (u, w) => orbit(onDr(w, 7.0), 62 + 3 * u, 20, 15, 32, -12),
  // ---- the approach: from beside and behind Dragon toward the station (the Sun rising ahead)
  wp1: (u, w) => {
    // over Dragon's shoulder, looking back at the station with the sunrise beyond it
    const A = onDr(w, 4);
    const I = new V3(-12, 0, 0);
    const back = A.clone().sub(I).normalize();
    return fromPoint(A.clone().addScaledVector(back, 30 - 1.5 * u).add(new V3(0, 7, 9)), A.clone().lerp(I, 0.3), 34, -20);
  },
  // from the station's side, looking out along +x at Dragon holding at 20 m
  wp2: (u, w) => fromPoint(new V3(-3.0, 4.2, 7.5 - 0.4 * u), onDr(w, 6), 34, -6),
  final: (u, w) => {
    const tip = onDr(w, TIP0);
    return fromPoint(new V3(-2.6, 2.6, 6.4), tip.clone().lerp(new V3(0, 0, 0), 0.45), 30 - 0.8 * u, -8);
  },
  capture: (u) => orbit(new V3(2.6, 0, 0), 138 + 4 * u, 14, 15, 32, -8),
  hooks: (u) => orbit(new V3(2.4, 0, 0), 150 + 3 * u, 12, 17, 32, -10),
  docked: (u) => orbit(new V3(-16, 0, 0), 210 + 2 * u, 22, 165, 30, -20),
  // ---- the return
  trunkOff: (u, w) => orbit(onDr(w, 2.4), 160 + 3 * u, 16, 24, 32, -14),
  deorbit: (u, w) => orbit(onDr(w, 6.4), 25 + 3 * u, 14, 16, 32, -10),
  noseClose: (u, w) => orbit(onDr(w, 6.8), 120 + 3 * u, 16, 11, 32, -8),
  plasma: (u, w) => orbit(onDr(w, 5.5), 200 + 2 * u, 8, 30, 32, -12),
  drogues: (u, w) => orbit(onDr(w, 12), 30 + 3 * u, -16, 52, 34, -10),
  mains: (u, w) => orbit(onDr(w, 26), 210 + 2 * u, -8, 165, 34, -14),
  // ---- the Gulf
  splash: (u, w) => fromPoint(new V3(26 - 0.3 * u, 3.5, 34), onDr(w, 5.0), 30, -10),
  lift: (u, w) => orbit(new V3(SHIP_LIFT.x - 22, 6, 0), 300 + 3 * u, 14, 62, 30, -14),
  nest: (u) => orbit(new V3(SHIP_LIFT.x - 6, 5, 0), 220 + 2.5 * u, 16, 85, 30, -16),
};
void DTOP;
void V0;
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
const CUT_INTO = new Set(['arm', 'ignite', 'climb', 'staging', 'dragonSep', 'noseOpen', 'wp1', 'wp2', 'final', 'capture', 'hooks', 'docked', 'trunkOff', 'deorbit', 'noseClose', 'plasma', 'drogues', 'mains', 'splash', 'lift', 'nest']);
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

// ------------------------------------------------------------ labels (src: dr | pad | iss | ship)
const LBL = [
  {a: 'nose', name: 'NẮP MŨI', sub: 'MỞ RA TRÊN QUỸ ĐẠO', views: ['whole']},
  {a: 'superdraco', name: 'CỤM SUPERDRACO', sub: '4 CỤM × 2', views: ['whole']},
  {a: 'trunkSolar', name: 'THÂN ĐUÔI', sub: 'PIN MẶT TRỜI + TẢN NHIỆT', views: ['whole']},
  {a: 'nose', part: 'nose', name: 'NẮP MŨI', sub: 'BẢN LỀ MỘT BÊN'},
  {a: 'softRing', part: 'nose', name: 'VÒNG BẮT MỀM', sub: '3 CÁNH DẪN HƯỚNG'},
  {a: 'fwdDraco', part: 'nose', name: '4 DRACO MŨI', sub: 'ĐỐT HÃM KHI VỀ'},
  {a: 'superdraco', part: 'superdraco', name: '2 SUPERDRACO', sub: 'MỖI CỤM · ~71 kN/CHIẾC'},
  {a: 'draco', part: 'superdraco', name: 'DRACO NHỎ', sub: '16 CHIẾC · ĐIỀU HƯỚNG'},
  {a: 'seat', part: 'cabin', sec: true, name: 'GHẾ NẰM', sub: '4 CHỖ · DEMO-2 CHỞ 2'},
  {a: 'screens', part: 'cabin', sec: true, name: '3 MÀN HÌNH CẢM ỨNG', sub: 'THAY CHO NÚT BẤM'},
  {a: 'hatch', part: 'cabin', name: 'CỬA HÔNG', sub: 'LỐI VÀO Ở BỆ PHÓNG'},
  {a: 'trunkSolar', part: 'trunk', name: 'PIN MẶT TRỜI', sub: 'NỬA THÂN ĐUÔI'},
  {a: 'fin', part: 'trunk', name: 'CÁNH ỔN ĐỊNH', sub: 'CHO LÚC THOÁT HIỂM'},
  {a: 'shield', part: 'shield', name: 'KHIÊN NHIỆT PICA-X', sub: 'CHÁY MÒN ĐỂ MANG NHIỆT ĐI'},
  {a: 'arm', src: 'pad', name: 'CẦU DẪN PHI HÀNH ĐOÀN', sub: 'LÙI RA Ở T−42 PHÚT', views: ['arm']},
  {a: 'baskets', src: 'pad', name: 'RỔ TRƯỢT DÂY', sub: 'LỐI THOÁT KHẨN CẤP', views: ['arm']},
  {a: 'clamp', src: 'pad', name: 'KẸP GIỮ', sub: 'NHẢ Ở T−0', views: ['ignite']},
  {a: 'ida2', src: 'iss', name: 'CỔNG IDA-2', sub: 'TRÊN MÔ-ĐUN HARMONY', views: ['wp2', 'capture']},
  {a: 'cupola', src: 'iss', name: 'CUPOLA', sub: 'CỬA SỔ 7 Ô', views: ['docked']},
  {a: 'softRing', name: 'VÒNG BẮT MỀM', sub: 'VƯƠN RA ~35 CM', views: ['final']},
  {a: 'nest', src: 'ship', name: 'Ổ ĐỠ TRÊN BOONG', sub: 'MINH HỌA', views: ['nest']},
  {a: 'frame', src: 'ship', name: 'KHUNG NÂNG ĐUÔI TÀU', sub: 'NHẤC TÀU KHỎI NƯỚC', views: ['lift']},
];
const wp = new V3();
export function makeLabels(st) {
  const anchor = (l) => (l.src === 'pad' ? st.pad.anchors : l.src === 'iss' ? st.V.iss.anchors : l.src === 'ship' ? st.V.ship.anchors : st.V.dr.anchors)[l.a];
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
  [0.4, 2.9, 'Crew Dragon "Endeavour": tàu của SpaceX chở hai phi hành gia NASA lên trạm ISS năm 2020.'],
  [3.2, 5.9, 'Nắp mũi mở ra trên quỹ đạo, để lộ cổng ghép: vòng bắt mềm vươn ra trên 6 piston.'],
  [6.2, 8.7, '8 động cơ SuperDraco chỉ để thoát hiểm: kéo cả khoang khỏi tên lửa hỏng trong vài giây.'],
  [9.0, 11.7, 'Bên trong có 4 ghế; Hurley và Behnken nằm ngửa trước 3 màn hình cảm ứng.'],
  [12.1, 14.3, 'Thân đuôi không điều áp: một nửa pin mặt trời, nửa kia tản nhiệt; bỏ lại trước khi về.'],
  [14.6, 16.7, 'Đáy là khiên nhiệt PICA-X: nó cháy mòn dần để mang sức nóng đi.'],
  [17.0, 19.7, '30/05/2020, bệ 39A: cầu dẫn lùi ra ở T−42 phút, rồi hệ thoát hiểm được bật.'],
  [20.0, 23.5, '19:22:45 UTC: 9 động cơ Merlin, kẹp nhả. Chuyến bay có người đầu tiên từ đất Mỹ sau 9 năm.'],
  [23.8, 26.3, 'T+0:58 áp suất động cực đại; tên lửa nghiêng dần về hướng đông bắc.'],
  [26.6, 29.3, 'T+2:36 tầng 1 tắt máy ở 6.780 km/h, 80 km cao, rồi tách ra và tự bay về tàu ngoài biển.'],
  [29.6, 31.9, 'T+12:00 Dragon rời tầng 2, đã ở trên quỹ đạo, 27.000 km/h.'],
  [32.2, 34.9, 'Nắp mũi mở: 19 giờ đuổi theo trạm bằng các lần đốt Draco.'],
  [35.2, 38.5, '31/05, 13:22 UTC: Dragon đứng chờ 220 m trước trạm, đúng lúc mặt trời mọc trên quỹ đạo.'],
  [38.8, 41.5, 'Điểm chờ cuối: 20 m. Mặt đất cho phép, tàu tiến vào dọc trục ghép.'],
  [41.8, 47.4, 'Chặng cuối dài 4 phút, khoảng 10 cm/s; mọi thứ do máy tự lái.'],
  [47.8, 50.3, '14:16 UTC: bắt mềm, 423 km trên Mông Cổ, 2 phút trước khi trạm vào bóng đêm.'],
  [50.6, 53.5, '14:27: vòng bắt kéo hai tàu sát nhau, 12 móc khóa lại: bắt cứng.'],
  [53.8, 56.8, 'Hai phi hành gia ở trên trạm 62 ngày.'],
  [57.2, 59.9, '02/08, 17:52 UTC: thân đuôi được bỏ lại; nó cháy hết trong khí quyển.'],
  [60.2, 63.9, '4 động cơ Draco ở mũi đốt hãm 11 phút 22 giây, trong đêm trên Ấn Độ Dương.'],
  [64.2, 66.4, 'Nắp mũi đóng lại để che cổng ghép trước khi vào khí quyển.'],
  [66.7, 71.9, 'Vào khí quyển ở ~7,8 km/s: không khí phía trước nóng ~1.930 °C, mất liên lạc ~6 phút (mô hình).'],
  [72.2, 74.5, '18:43: hai dù phanh bung ở 5,5 km, lúc tàu còn ~560 km/h.'],
  [74.8, 77.9, 'Rồi 4 dù chính, Ø ~35 m: tàu chậm lại còn khoảng 7 m/s.'],
  [78.2, 81.9, '18:48 UTC, chạm biển trong vịnh Mexico, ngoài khơi Pensacola. Lần đầu sau 45 năm.'],
  [82.2, 86.9, '19:17: tàu GO Navigator nhấc Dragon lên, đặt vào ổ trên boong (minh họa).'],
  [87.2, 90.8, '19:59 cửa hông mở. Từ đó Crew Dragon thành tàu chở người thường xuyên lên ISS.'],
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
  const {seq, tau} = seqAt(t);
  const x = stateAt(SEQ[seq].t(tau));
  const [focus, fAt] = focusAt(t);
  const [pf] = focusAt(fAt - 0.001);
  const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
  const sec = easedDisplay('section', t, 0.9);
  const studio = easedDisplay('exploded', t, 0.6);
  const w = worldAt(x, {seq, section: sec, focus: focus || pf, focusK: fk, focusAge: t - fAt, studio});
  return {seq, tau, x, w, focus, sec};
}
/** stage state from the world (the ship's place, the rope) */
export function stageState(w, clock) {
  return {...w, clock};
}
export function makeFilm(opts = {}) {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createStage({canvas, dayUrl: opts.dayUrl ?? DAY_4K});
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
        drawWorld(st, w, cam, t);
        frame({flight: x, seq, focus, view, display: disp, section: sec, labels: easedDisplay('labels', t, 0.5) * ss(vt0 + 1.0, vt0 + 1.6, t), cursor: NO_CURSOR, caption: captionAt(t)});
        return {};
      },
    };
  };
}
/** place the ship and the rope, then draw */
export function drawWorld(st, w, cam, clock) {
  if (w.shipPos) {
    st.V.ship.g.position.x = w.shipPos.x;
    st.V.ship.g.position.z = w.shipPos.z;
  }
  st.frame({...w, clock}, {...cam, az: cam.az * D2R, el: cam.el * D2R, roll: (cam.roll ?? 0) * D2R});
}
export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS, T_START};
