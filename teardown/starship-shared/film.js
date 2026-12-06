// STARSHIP FLIGHT 5 (13 Oct 2024), the film: the stack (vehicle.js) on Starbase Pad A (starbase-pad.mjs) on its stage
// (stage.js) under the console (console.js). Four sequences on one flight clock (t, s from T0 = 12:25:00 UTC), each a
// pure function of film time:
//  1. PHÓNG: the stack on the mount at T−12 s, cut open in the studio (2,661 t of LOX under 739 t of methane, the
//     downcomer, 33 Raptors in rings of 3/10/20, the grid fins and the catch pins, the ship's header tanks, tiles and
//     flaps); the deluge, 33 engines, liftoff, max-Q, MECO 33 → 13 → 3, hot staging through the vented ring.
//  2. ĐÓN BOOSTER: the flip, the boostback (13 then 3 engines), the ring jettisoned, 96 km, engines-first fall, grid
//     fins, the landing burn (13 then 3), the divert onto the tower, the arms closing, the pins on the rails.
//  3. THÁP & BỆ: the tower's machinery with the booster hanging in the arms: drawworks, cable and pulley, carriage,
//     hydraulic cylinders, rails on dampers, the ship QD arm, the launch mount's legs, table, 20 clamps, the BQD, the
//     perforated deflector.
//  4. TÀU VỀ: the ship over the night side: plasma at 26,755 km/h, the glide at 69 km, the belly-flop, the flip and
//     the landing burn over the buoy, the splashdown, the tip-over and the fireball.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {P as PAD, hangY} from '../../scripts/crafts/starbase-pad.mjs';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {bAt, EV, shipSea, stateAt, T_START} from './flight.js';
import {createStage} from './stage.js';
import {S} from './vehicle.js';

const D2R = Math.PI / 180;
const V3 = THREE.Vector3;
export const SCRIPT = [
  {t: 0, seq: 'launch', view: 'pad'},
  {t: 0.5, display: 'labels'},
  {t: 3.4, display: 'section'},
  {t: 3.4, display: 'exploded'},
  {t: 4.0, part: 'booster'},
  {t: 7.0, display: 'section'},
  {t: 7.2, part: 'engines'},
  {t: 10.2, part: 'fins'},
  {t: 12.8, display: 'section'},
  {t: 13.0, part: 'ship'},
  {t: 16.2, part: 'ship'},
  {t: 16.2, display: 'section'},
  {t: 16.2, display: 'exploded'},
  {t: 16.8, view: 'ignite'},
  {t: 22.6, view: 'climb'},
  {t: 25.8, view: 'maxq'},
  {t: 28.0, view: 'staging'},
  {t: 33.6, seq: 'catch', view: 'boostback'},
  {t: 37.4, view: 'apogee'},
  {t: 40.6, view: 'fall'},
  {t: 43.4, view: 'approach'},
  {t: 48.6, view: 'catchwide'},
  {t: 52.8, view: 'pinrail'},
  {t: 56.4, seq: 'tower', view: 'towerwide'},
  {t: 59.4, view: 'pulley'},
  {t: 62.2, view: 'carriage'},
  {t: 65.0, view: 'rail'},
  {t: 67.8, view: 'olm'},
  {t: 70.8, view: 'deflector'},
  {t: 73.4, seq: 'ship', view: 'entry'},
  {t: 78.4, view: 'flop'},
  {t: 81.6, view: 'buoy'},
  {t: 89.0, view: 'boom'},
  {t: 93.0, seq: 'tower', view: 'hero'},
];
export const DURATION = 98;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Starship', subtitle: ''}, director: {enabled: false}, watermark: ''};
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ sequences: tau (s into the sequence) → flight t
const kfMap = (KF) => (tau) => {
  let i = 0;
  while (i < KF.length - 2 && tau > KF[i + 1][0]) i++;
  const [a0, b0] = KF[i];
  const [a1, b1] = KF[i + 1];
  const u = Math.min(1, Math.max(0, (tau - a0) / (a1 - a0)));
  return b0 + (b1 - b0) * (u * u * (3 - 2 * u) * 0.35 + u * 0.65);
};
const KF = {
  launch: [[0, -12], [16.8, -12], [18.6, -8.5], [20.4, -1.2], [22.6, 6], [25.8, 40], [28.0, 150], [30.2, EV.meco + 1], [33.6, EV.hot + 4.5]],
  catch: [[0, EV.hot + 4.5], [3.8, EV.bbOff + 4], [7.0, 250], [9.8, 370], [12.4, EV.land + 2], [15.0, EV.land3 + 3], [19.4, EV.catch - 1], [23.0, EV.still + 6]],
  tower: [[0, EV.still + 20], [40, EV.still + 60]],
  ship: [[0, EV.vpeak + 60], [5.0, EV.plateau + 200], [8.2, EV.subsonic + 20], [10.4, EV.flip - 3], [15.6, EV.splash + 1.5], [16.8, EV.splash + 5], [19.6, EV.boom + 4]],
};
export const SEQ = Object.fromEntries(Object.entries(KF).map(([k, v]) => [k, {dur: v[v.length - 1][0], t: kfMap(v), from: v[0][1]}]));
export const SEQS_ORDER = ['launch', 'catch', 'tower', 'ship'];
export const tauOf = (seq, t) => {
  let lo = 0;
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
  return {seq: e.seq, tau: Math.min(SEQ[e.seq].dur, t - e.t), t0: e.t};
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

// ------------------------------------------------------------ the world: where everything is at flight time t
const smooth01 = (u) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};
const axisOf = (tilt) => new V3(Math.sin(tilt), Math.cos(tilt), 0);
/** the plasma: heating ∝ ρ v³, scaled to its peak on the 69 km glide [M] */
const heatAt = (h, v) => {
  const rho = 1.225 * Math.exp(-h / 7200);
  return rho * v * v * v;
};
const HEAT_MAX = heatAt(69000, 25252 / 3.6);
/** the ship's attitude over the sea: nose elevation (deg) [M: AoA ~70° on entry, 90° in the belly-flop] */
const shipPitch = (t) => {
  if (t < EV.plateau + 240) return 70;
  if (t < EV.subsonic) return 70 * (1 - smooth01((t - (EV.plateau + 240)) / (EV.subsonic - (EV.plateau + 240))));
  if (t < EV.flip) return 0;
  if (t < EV.splash + 1.2) return Math.min(90, 98 * smooth01((t - EV.flip) / 2.6)) - Math.max(0, 8 * (1 - smooth01((t - EV.flip - 2.6) / 2))) * (t > EV.flip + 2.6 ? 1 : 0);
  // tipping over in the water
  return 90 * (1 - smooth01((t - (EV.splash + 1.2)) / 4.5)) + 4;
};
const shipQuat = (pitchDeg, yaw = 0) => {
  const th = pitchDeg * D2R;
  const ax = new V3(Math.cos(th), Math.sin(th), 0); // the nose
  const belly = new V3(Math.sin(th), -Math.cos(th), 0);
  const xl = new V3().crossVectors(ax, belly);
  const m = new THREE.Matrix4().makeBasis(xl, ax, belly);
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  if (yaw) q.premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), yaw));
  return q;
};
/** everything the stage needs from the flight state x and the display d */
export function worldAt(x, d = {}) {
  const t = x.t;
  const seq = d.seq ?? 'launch';
  const ex = d.explode ?? 0;
  // the track is the stack's (later the booster's) centre of mass, ~25 m above the engine plane [M]: turns pivot there
  const CM = 25;
  const track = new V3(x.b.x, PAD.stackY + x.b.h + CM, 0);
  const bTilt = x.b.tilt;
  const bPos = track.clone().addScaledVector(axisOf(bTilt), -CM);
  if (t >= EV.catch - 0.3) bPos.set(0, hangY(PAD.catchY - x.arms.damp), 0);
  // ship: stacked until hot staging; then it rides the same track (both fall alike) and pulls away along the stack's
  // axis at ~10.5 m/s² once the ring lets go, ~0.8 s after its engines light [M]
  let sPos;
  let sQuat;
  const ringTop = S.b.hsr[1];
  const tHot = EV.hot;
  if (t < tHot) {
    sPos = bPos.clone().addScaledVector(axisOf(bTilt), ringTop + 14 * ex);
    sQuat = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), -bTilt);
  } else {
    const tilt0 = stateAt(tHot).b.tilt;
    const ax = axisOf(tilt0);
    const tau = Math.max(0, t - tHot - 0.8);
    sPos = track.clone().addScaledVector(ax, ringTop - CM + 0.5 * 10.5 * tau * tau);
    sQuat = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), -tilt0);
  }
  let world = 'pad';
  let shipVis = t < tHot + 40;
  let boostVis = true;
  let camH = null;
  let boomAge = -1;
  const boomAt = new V3();
  if (seq === 'ship') {
    world = 'ocean';
    boostVis = false;
    shipVis = true;
    const sea = shipSea(t);
    const pitch = shipPitch(t);
    sQuat = shipQuat(pitch);
    // the ship's frame origin is its engine plane; after the splash it pivots about it onto its side, half under
    sPos = t > EV.splash ? new V3(0, -1.6 * smooth01((t - EV.splash) / 5), 0) : new V3(sea.x, sea.h, 0);
    camH = sea.h;
    boomAge = t - EV.boom;
    boomAt.set(14, 2, 0);
  }
  const plasma = seq === 'ship' ? Math.min(1, heatAt(shipSea(t).h, shipSea(t).v) / HEAT_MAX) * (t < EV.subsonic ? 1 : 0) : 0;
  // hot staging: the vents flash while the ship's engines burn against the ring
  const vent = t > tHot - 0.2 && t < tHot + 5 ? Math.min(1, (t - tHot + 0.2) / 0.3) * Math.max(0, 1 - (t - tHot) / 4.2) : 0;
  // the plumes balloon as the air thins
  const widenB = 1 + 2.2 * (1 - Math.exp(-Math.max(0, x.b.h - 3000) / 18000));
  const widenS = seq === 'ship' ? 1 : 1 + 2.6 * (1 - Math.exp(-Math.max(0, x.s.h - 3000) / 18000));
  // grid fins: a small steering twist in the fall and the landing burn [M]
  const finTwist = t > EV.apo && t < EV.catch ? 0.12 * Math.sin(t * 0.9) * Math.min(1, (t - EV.apo) / 30) : 0;
  // flaps: folded in on the pad, working in the descent [M]
  const flap = seq === 'ship' ? 0.15 + 0.12 * Math.sin(t * 1.3) : 0;
  return {
    t,
    world: d.studio > 0.5 ? 'pad' : world,
    studioK: d.studio ?? 0,
    camH,
    booster: {pos: bPos, tilt: bTilt, visible: boostVis},
    ship: {pos: sPos, quat: sQuat, visible: shipVis},
    hsrGone: Math.max(0, x.hsrGone),
    pad: {carY: seq === 'launch' && t < 1 ? 118 : t < EV.close - 0.5 ? 118 + (PAD.catchY - 118) * smooth01((t - 20) / 60) : PAD.catchY, open: x.arms.open, damp: x.arms.damp, clampOpen: t > EV.liftoff - 0.5 ? 1 : 0},
    water: x.water,
    smokeT: t,
    boomAge,
    boomAt,
    veh: {
      b: {rings: boostVis ? x.b.rings : [0, 0, 0], left: x.b.left},
      s: {rings: x.s.rings, left: x.s.left},
      frost: x.frost,
      vent,
      plasma,
      widenB,
      widenS,
      finTwist,
      flap,
      section: d.section ?? 0,
      focus: d.focus,
      focusK: d.focusK ?? 0,
      bPlume: 1,
      sPlume: 1,
    },
    explode: ex,
  };
}

// ------------------------------------------------------------ views: {tx,ty,tz (pad frame), az, el (deg), d, fov, sx, sy}
const D_FOV = 30;
const orbit = (T, az, el, d, fov = D_FOV, sy = -10, roll = 0) => ({tx: T.x, ty: T.y, tz: T.z, az, el, d, fov, sx: 0, sy, roll});
/** a camera fixed in the pad frame at P looking at T */
const fromPoint = (P, T, fov = D_FOV, sy = -10) => {
  const dx = P.x - T.x;
  const dy = P.y - T.y;
  const dz = P.z - T.z;
  const d = Math.hypot(dx, dy, dz);
  return {tx: T.x, ty: T.y, tz: T.z, az: Math.atan2(dx, dz) / D2R, el: Math.asin(dy / d) / D2R, d, fov, sx: 0, sy, roll: 0};
};
const bMid = (w, k = 0.5) => w.booster.pos.clone().addScaledVector(axisOf(w.booster.tilt), S.b.H * k);
void 0;
export const VIEW_FN = {
  // the stack and the tower at dawn, from the south-west (the sunrise glow to the right, over the Gulf)
  pad: (u, w) => orbit(new V3(0, 66 + 7 * w.explode, -8), 312 + 1.0 * u, 4 + 0.2 * u, 345 + 20 * w.explode, 30, -10, 0),
  // studio cutaways (the section faces +z: the cameras stay on that side)
  booster: (u) => orbit(new V3(0, PAD.stackY + 37, 0), 14 + 1.4 * u, 6, 112, 30, -14, 62),
  engines: (u) => orbit(new V3(0, PAD.stackY + 2.5, 0), 30 + 4 * u, -58, 26, 34),
  fins: (u) => orbit(new V3(0, PAD.stackY + 66, 0), 50 + 3 * u, 18, 34),
  ship: (u, w) => orbit(new V3(0, PAD.stackY + 71 + 14 * w.explode + 25, 0), 16 + 1.5 * u, 6, 82, 30, -14, 62),
  // ignition and liftoff from the edge of the pad, low
  ignite: (u, w) => {
    const h = w.booster.pos.y - PAD.stackY;
    return fromPoint(new V3(-330 + 0.8 * u, 10, 360), new V3(0, 58 + 0.6 * Math.min(h, 160), -4), 30, -4);
  },
  climb: (u, w) => {
    const p = bMid(w, 0.8);
    return orbit(p, 300 + 2 * u, -8, 420 + Math.min(1400, 0.25 * (w.booster.pos.y - 400)), 30);
  },
  maxq: (u, w) => orbit(bMid(w, 0.9), 330 + 3 * u, -12, 520, 30),
  // staging, side on (the flight is in the x-y plane): the ring flashes, the ship pulls away, the booster turns
  staging: (u, w) => {
    const c = bMid(w, 0.36);
    const gap = Math.min(220, c.distanceTo(w.ship.pos));
    return orbit(c.lerp(w.ship.pos, 0.42 * Math.min(1, gap / 120)), 14 + 2 * u, 6, 250 + 1.1 * gap, 30);
  },
  boostback: (u, w) => orbit(bMid(w, 0.55), 20 + 4 * u, 10, 230, 30),
  apogee: (u, w) => orbit(bMid(w, 0.5), 200 + 4 * u, 30, 340, 34),
  fall: (u, w) => orbit(bMid(w, 0.95), 60 + 5 * u, 18, 95, 32),
  // from the beach north-east of the tower: the booster comes down out of the sunrise
  approach: (u, w) => {
    // from the beach: the tower and the booster both in frame, the lens narrowing as it comes down
    const P = new V3(520, 30, 470);
    const top = w.booster.pos.clone().add(new V3(0, 60, 0));
    const T = new V3(0, 70, -20).lerp(top, 0.5);
    const a = top.clone().sub(P).normalize();
    const b = new V3(0, 10, -20).sub(P).normalize();
    const need = (Math.acos(Math.min(1, a.dot(b))) / D2R) * 1.25;
    if (need > 62) {
      // still too high to hold both: follow the booster alone on a long lens until the tower fits
      const d = top.distanceTo(P);
      const k = Math.min(1, (need - 62) / 20);
      const fovB = Math.max(3, (2 * Math.atan(110 / d)) / D2R);
      return fromPoint(P, top.clone().lerp(T, 1 - k), fovB + (62 - fovB) * (1 - k), -10);
    }
    return fromPoint(P, T, Math.max(26, need), -10);
  },
  catchwide: (u) => fromPoint(new V3(165 - 2 * u, 62, 185), new V3(0, 96, -10), 32, -10),
  pinrail: (u) => orbit(new V3(5.5, PAD.catchY + 0.4, 0), 118 + 2.5 * u, 14, 15.5, 34, -14),
  // the tower's machinery (booster hanging in the arms)
  towerwide: (u) => orbit(new V3(0, 78, -12), 236 + 2 * u, 7, 290, 30),
  pulley: (u) => orbit(new V3(0, PAD.tower.lattice - 6, PAD.tower.z + 2), 312 + 3 * u, 6, 46, 34),
  carriage: (u) => orbit(new V3(5.5, PAD.catchY - 2, PAD.arm.z + 2), 62 + 3 * u, 22, 34, 34),
  rail: (u) => orbit(new V3(5.6, PAD.catchY - 0.6, -1.5), 104 + 3 * u, 10, 17, 34, -14),
  olm: (u) => orbit(new V3(0, 17, 0), 318 + 3 * u, 20, 64, 32),
  deflector: (u) => orbit(new V3(0, 4.5, 2), 208 + 4 * u, 14, 40, 36),
  hero: (u) => orbit(new V3(0, 66, -8), 292 + 1.6 * u, 6, 300, 30),
  // the ship (sea frame; the splash at the origin)
  entry: (u, w) => orbit(w.ship.pos.clone().add(new V3(0, 25, 0)), 312 + 6 * u, -4, 135, 32),
  flop: (u, w) => orbit(w.ship.pos.clone().add(new V3(20, 0, 0)), 30 + 5 * u, 6, 150, 32),
  buoy: (u, w) => {
    const P = new V3(130, 7, 150);
    const T = w.ship.pos.clone().add(new V3(0, 22, 0)).setY(Math.max(18, w.ship.pos.y + 22));
    const fov = Math.min(34, Math.max(7, (2 * Math.atan(70 / T.distanceTo(P))) / D2R));
    return fromPoint(P, T, fov, -6);
  },
  boom: (u) => fromPoint(new V3(140 + 2 * u, 9, 160), new V3(6, 14, 0), 36, -6),
};
const VIEWS = [];
{
  let f = null;
  for (const e of SCRIPT) {
    if (e.view) VIEWS.push([e.t, e.view]);
    if (e.part) {
      f = f === e.part ? null : e.part;
      VIEWS.push([e.t, f || 'pad']);
    }
  }
  VIEWS.sort((a, b) => a[0] - b[0]);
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
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();
// cuts, not moves, into these (a move would fly through kilometres, the ground or another world)
const CUT_INTO = new Set(['ignite', 'climb', 'staging', 'boostback', 'apogee', 'fall', 'approach', 'catchwide', 'pinrail', 'towerwide', 'pulley', 'carriage', 'rail', 'olm', 'deflector', 'entry', 'flop', 'buoy', 'boom', 'hero']);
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
  // the overview
  {a: 'nose', ov: true, name: 'TÀU STARSHIP S30', sub: '50,3 M · 6 RAPTOR', views: ['pad', 'hero']},
  {a: 'top', ov: true, name: 'TẦNG ĐẨY SUPER HEAVY B12', sub: '71 M · 33 RAPTOR', views: ['pad', 'hero', 'towerwide']},
  {a: 'towerTop', pad: true, ov: true, name: 'THÁP OLIT · 146 M', sub: '9 ĐOẠN GIÀN THÉP', views: ['pad', 'hero', 'towerwide']},
  {a: 'arm', pad: true, ov: true, name: 'ĐÔI ĐŨA (CHOPSTICKS)', sub: '2 CÀNG ~36 M · MỘT XE TRƯỢT', views: ['pad', 'hero', 'towerwide', 'catchwide']},
  {a: 'table', pad: true, ov: true, name: 'BỆ PHÓNG OLM', sub: '6 CHÂN · BÀN 370 T', views: ['pad', 'hero', 'towerwide']},
  // booster (section)
  {a: 'lox', part: 'booster', sec: true, name: 'OXY LỎNG 2.661 T', sub: 'BÌNH DƯỚI · ~35 M'},
  {a: 'ch4', part: 'booster', sec: true, name: 'METAN LỎNG 739 T', sub: 'BÌNH TRÊN · ~26 M'},
  {a: 'commonDome', part: 'booster', sec: true, name: 'VÁCH CHUNG', sub: 'MỘT VÒM NGĂN HAI BÌNH'},
  {a: 'downcomer', part: 'booster', sec: true, name: 'ỐNG METAN', sub: 'XUYÊN QUA BÌNH OXY'},
  {a: 'header', part: 'booster', sec: true, name: 'BÌNH ĐẦU CHO LẦN ĐÁP', sub: 'VỊ TRÍ: MÔ HÌNH'},
  {a: 'hsr', part: 'booster', name: 'VÀNH TÁCH TẦNG NÓNG', sub: 'KHE THOÁT LỬA · BỎ ĐI Ở 3:43'},
  // engines
  {a: 'engC', part: 'engines', name: '3 RAPTOR GIỮA', sub: 'XOAY HƯỚNG ĐƯỢC'},
  {a: 'engIn', part: 'engines', name: '10 RAPTOR VÒNG GIỮA', sub: 'XOAY HƯỚNG ĐƯỢC'},
  {a: 'engOut', part: 'engines', name: '20 RAPTOR VÒNG NGOÀI', sub: 'CỐ ĐỊNH · CHỈ ĐỂ CẤT CÁNH'},
  // fins
  {a: 'fin', part: 'fins', name: '4 CÁNH LƯỚI', sub: '~4,9 × 2,4 M · ĐIỆN'},
  {a: 'pin', part: 'fins', name: 'CHỐT BẮT', sub: 'TỰA LÊN RAY CỦA ĐŨA'},
  // ship
  {a: 'hdrLox', part: 'ship', sec: true, name: 'BÌNH ĐẦU OXY', sub: 'Ở MŨI · CHO LẦN ĐÁP'},
  {a: 'hdrCh4', part: 'ship', sec: true, name: 'BÌNH ĐẦU METAN', sub: 'NGAY DƯỚI'},
  {a: 'loxS', part: 'ship', sec: true, name: 'OXY LỎNG 939 T', sub: ''},
  {a: 'ch4S', part: 'ship', sec: true, name: 'METAN LỎNG 261 T', sub: ''},
  {a: 'fwdFlap', part: 'ship', name: 'CÁNH LẬT TRƯỚC', sub: 'LÁI KHI RƠI NGANG'},
  {a: 'aftFlap', part: 'ship', name: 'CÁNH LẬT SAU', sub: 'SẢI 17 M'},
  {a: 'rvac', part: 'ship', name: '3 RAPTOR CHÂN KHÔNG', sub: '+ 3 RAPTOR MẶT BIỂN'},
  // the tower and the mount (sequence 3)
  {a: 'drawworks', pad: true, name: 'TỜI KÉO (DRAWWORKS)', sub: 'CUỘN CÁP Ở CHÂN THÁP', views: ['towerwide', 'pulley']},
  {a: 'pulley', pad: true, name: 'RÒNG RỌC ĐỈNH THÁP', sub: 'CÁP KÉO XE TRƯỢT LÊN', views: ['pulley']},
  {a: 'carriage', pad: true, name: 'XE TRƯỢT', sub: 'ÔM THÁP · BÁNH TRONG RÃNH', views: ['carriage', 'pulley']},
  {a: 'hyd', pad: true, name: 'XI LANH THUỶ LỰC', sub: 'ĐẨY CÀNG KHÉP / MỞ', views: ['carriage']},
  {a: 'rail', pad: true, name: 'RAY ĐỠ CHỐT', sub: 'ĐỆM + BỘ GIẢM CHẤN', views: ['rail', 'pinrail', 'carriage']},
  {a: 'pin', name: 'CHỐT CỦA BOOSTER', sub: 'TOÀN BỘ ~275 T TREO Ở ĐÂY', views: ['rail', 'pinrail']},
  {a: 'leg', pad: true, name: '6 CHÂN TRÒN', sub: 'ĐỠ BÀN BỆ', views: ['olm', 'deflector']},
  {a: 'table', pad: true, name: 'BÀN BỆ 370 T', sub: 'LỖ GIỮA CHO 33 ĐỘNG CƠ', views: ['olm']},
  {a: 'clamp', pad: true, name: '20 KẸP GIỮ', sub: 'NHẢ KHI ĐỦ LỰC ĐẨY', views: ['olm']},
  {a: 'bqd', pad: true, name: 'NỐI NHANH BQD', sub: 'NẠP THUỐC VÀO ĐÁY BOOSTER', views: ['olm']},
  {a: 'deflector', pad: true, name: 'TẤM THÉP ĐỤC LỖ', sub: 'NƯỚC BỊ ÉP PHUN LÊN QUA LỖ', views: ['deflector']},
  {a: 'qd', pad: true, name: 'TAY NỐI NHANH CỦA TÀU', sub: 'NẠP THUỐC CHO TÀU', views: ['towerwide']},
];
const wp = new V3();
export function makeLabels(st) {
  const anchor = (l) => (l.pad ? st.pad.anchors[l.a] : st.veh.anchors[l.a]);
  return (o, focus, sec, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => {
      if (focus) return l.part === focus && (!l.sec || sec > 0.5);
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

// ------------------------------------------------------------ captions (the film's subtitles), one per beat
export const CAPTIONS = [
  [0.6, 3.3, 'Starship bay lần 5, 13/10/2024: lần đầu tiên tháp phóng bắt lại tầng đẩy bằng hai cánh tay.'],
  [4.0, 7.1, 'Super Heavy: 2.661 tấn oxy lỏng ở dưới, 739 tấn metan ở trên; ống metan xuyên thẳng qua bình oxy.'],
  [7.2, 10.1, '33 động cơ Raptor: 3 ở giữa và 10 vòng giữa xoay hướng được, 20 vòng ngoài cố định.'],
  [10.2, 12.9, 'Bốn cánh lưới lái khi rơi; hai chốt ở giữa là chỗ để tháp tóm lấy.'],
  [13.0, 16.1, 'Tàu Starship: bình đầu nhỏ ở mũi giữ thuốc cho lần đáp, bụng phủ ~18.000 viên gạch chịu nhiệt.'],
  [17.0, 22.4, 'T−10 giây nước phun lên qua tấm thép đục lỗ; 33 Raptor đốt, 20 kẹp nhả, rời bệ ở T+2 giây.'],
  [28.2, 33.4, 'T+2:35 còn 3 động cơ; tàu đốt khi còn dính vào tầng đẩy, lửa thoát qua các khe của vành nối.'],
  [33.8, 37.2, 'Booster lật đầu, 13 động cơ đốt ngược lại: đang bay ra biển với 5.166 km/h, nó quay về.'],
  [37.6, 40.4, 'Đỉnh 96 km. Vành tách tầng nóng được bỏ đi; booster rơi đuôi xuống trước.'],
  [40.8, 43.2, 'Rơi nhanh nhất 4.395 km/h ở độ cao 26 km; không khí dày dần hãm nó lại, cánh lưới lái.'],
  [43.6, 48.4, 'T+6:30, cách mặt đất ~1,9 km: 13 động cơ đốt hạ cánh, rồi còn 3, nắn ngang vào tháp.'],
  [48.8, 52.6, 'Hai cánh tay khép lại khi booster còn đang hạ xuống; động cơ tắt ở T+6:54.'],
  [53.0, 56.2, 'Chốt tựa lên ray, dưới ray có đệm và bộ giảm chấn. Tốc độ lúc bắt: dưới 10 km/h.'],
  [56.6, 59.2, 'Tháp 146 m làm ba việc: lắp tầng, nạp thuốc cho tàu, và bắt booster khi về.'],
  [59.6, 62.0, 'Một tời ở chân tháp kéo cáp qua ròng rọc trên đỉnh, nâng xe trượt mang cả hai cánh tay.'],
  [62.4, 64.8, 'Mỗi cánh tay quay quanh một trục đứng, do xi lanh thuỷ lực đẩy khép và mở.'],
  [65.2, 67.6, 'Ray đỡ chốt có đệm và giảm chấn: cả booster rỗng ~275 tấn treo trên hai chốt này.'],
  [68.0, 70.6, 'Bệ OLM: sáu chân tròn đỡ bàn 370 tấn, 20 kẹp giữ đáy booster; nối nhanh BQD nạp thuốc vào đáy.'],
  [71.0, 73.2, 'Dưới bệ: tấm thép đục lỗ làm mát bằng nước, tối đa ~1.355 m³ nước mỗi lần phóng.'],
  [73.6, 78.2, 'Còn tàu: vào khí quyển ở 26.755 km/h trên nửa đêm Trái Đất, bọc trong plasma.'],
  [78.6, 81.4, 'Dưới tốc độ âm thanh, tàu rơi nằm ngang, bốn cánh lật giữ thăng bằng.'],
  [81.8, 88.8, 'T+1:05:23: lật đứng, 3 động cơ đốt, chạm nước Ấn Độ Dương ngay cạnh phao camera.'],
  [89.2, 92.8, 'Tàu đổ nghiêng trên mặt biển; khoảng 16 giây sau thì bốc cháy, như dự tính.'],
  [93.2, 97.6, '6 phút 54 giây: bay lên 96 km, quay về, và được chính tháp phóng bắt lại.'],
];
export const captionAt = (t) => {
  const c = CAPTIONS.find(([a, b]) => t >= a && t < b);
  if (!c) return null;
  return {text: c[2], o: Math.min(1, (t - c[0]) / 0.3, (c[1] - t) / 0.3)};
};

// ------------------------------------------------------------ display state → stage state
export function stageState(x, d) {
  const w = worldAt(x, d);
  return {...w, clock: d.clock ?? x.t};
}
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
        const {seq, tau} = seqAt(t);
        const x = stateAt(SEQ[seq].t(tau));
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const ex = easedDisplay('exploded', t, 0.9);
        const sec = easedDisplay('section', t, 0.9);
        const studio = easedDisplay('exploded', t, 0.6);
        const w = worldAt(x, {seq, explode: ex, section: sec, focus: focus || pf, focusK: fk, studio});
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
export {PARTS, T_START};
