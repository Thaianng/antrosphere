// Where things were over the Earth and where the Sun stood (GEOMETRY.md). No three.js.
//  - the ISS on 31/05/2020: a circular orbit (i 51.64°, period from the TLE's 15.494 rev/day) anchored at the soft-
//    capture sub-point 43.92 N 97.79 E descending at 14:16:00 UTC [D] (SGP4 from the TLE in GEOMETRY.md); checked
//    against the SGP4 sub-points at 12:57, 13:22, 14:10, 14:27 (within ~1°);
//  - the ascent: from LC-39A along a ~45° azimuth to the station's plane [D] (the downrange track from flight.js);
//  - the return: the model ground track of GEOMETRY.md §3 (sub-points by UTC), heading ~40° at the end [M];
//  - the Sun: the low-precision solar ephemeris (subsolar point), checked against the pad (61.6°/263.5°) and the
//    splash (73.0°/226.7°) [D].
// Frames: the page's local frame at a ground point is x = along the heading, y = up, z = x × y (right of travel),
// the ISS orbital frame (LVLH: x velocity, y zenith) of GEOMETRY.md.
import {T0_UTC} from './flight.js';

const D2R = Math.PI / 180;
const wrap = (l) => ((((l + 180) % 360) + 360) % 360) - 180;
const tUTC = (mo, d, h, m, s = 0) => (Date.UTC(2020, mo - 1, d, h, m, s) - T0_UTC) / 1000;

/** subsolar point at t (s from liftoff) */
export function subsolar(t) {
  const d = (T0_UTC + t * 1000) / 86400000 + 2440587.5 - 2451545.0;
  const L = ((280.46 + 0.9856474 * d) % 360) * D2R;
  const g = ((357.528 + 0.9856003 * d) % 360) * D2R;
  const lam = L + 1.915 * D2R * Math.sin(g) + 0.02 * D2R * Math.sin(2 * g);
  const eps = (23.439 - 4e-7 * d) * D2R;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const gmst = ((280.46061837 + 360.98564736629 * d) % 360) * D2R;
  return {lat: dec / D2R, lon: wrap((ra - gmst) / D2R)};
}
export const unitLL = (lat, lon) => [Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const l = Math.hypot(...a);
  return a.map((x) => x / l);
};
/** the local frame at (lat, lon) with heading h (deg from north): rows F (along), Up, Z (right) in Earth-fixed axes */
export function localAxes(lat, lon, h) {
  const a = lat * D2R;
  const b = lon * D2R;
  const Up = [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)];
  const E = [-Math.sin(b), Math.cos(b), 0];
  const N = cross(Up, E);
  const F = N.map((n, i) => n * Math.cos(h * D2R) + E[i] * Math.sin(h * D2R));
  const Z = cross(F, Up);
  return {F, Up, Z};
}
/** the Sun in a local frame: [x along, y up, z right], unit */
export function sunLocal(t, lat, lon, h) {
  const s = subsolar(t);
  const S = unitLL(s.lat, s.lon);
  const {F, Up, Z} = localAxes(lat, lon, h);
  return [dot(S, F), dot(S, Up), dot(S, Z)];
}

// ------------------------------------------------------------ the ISS, 31/05
const INC = 51.6441 * D2R;
const PERIOD = 86400 / 15.49399407;
const T_CAP = tUTC(5, 31, 14, 16);
const CAP = {lat: 43.92, lon: 97.79};
const OMEGA_E = 360 / 86164.0905; // deg/s
const NODE_RATE = -5.0 / 86400; // J2 regression ~5°/day [D]
// the argument of latitude at capture (descending: u in (90°, 270°))
const U0 = Math.PI - Math.asin(Math.sin(CAP.lat * D2R) / Math.sin(INC));
const lonFromNode = (u) => Math.atan2(Math.cos(INC) * Math.sin(u), Math.cos(u)) / D2R;
const NODE0 = CAP.lon - lonFromNode(U0);
export const ISS_ALT = 423e3;
/** the ISS sub-point and heading at t */
export function issAt(t) {
  const dt = t - T_CAP;
  const u = U0 + (2 * Math.PI * dt) / PERIOD;
  const lat = Math.asin(Math.sin(INC) * Math.sin(u)) / D2R;
  const lon = wrap(NODE0 + lonFromNode(u) - OMEGA_E * dt + NODE_RATE * dt);
  // the inertial velocity's heading (LVLH +x): tan h = cos i / (sin i cos u)
  const h = Math.atan2(Math.cos(INC), Math.sin(INC) * Math.cos(u)) / D2R;
  return {lat, lon, h: (h + 360) % 360, alt: ISS_ALT};
}
/** Sun in the ISS LVLH frame and whether the station is in the Earth's shadow */
export function issSun(t) {
  const p = issAt(t);
  const s = sunLocal(t, p.lat, p.lon, p.h);
  const r = 6371e3 + p.alt;
  // shadow: the Sun below the limb (dip) and the line to it passes through the Earth (cylinder model)
  const sUp = s[1];
  const perp = r * Math.sqrt(Math.max(0, 1 - sUp * sUp));
  const shadow = sUp < 0 && perp < 6371e3;
  return {...p, sun: s, shadow};
}

// ------------------------------------------------------------ the ascent ground track
export const PAD_LL = {lat: 28.6082, lon: -80.6041};
export const ASC_AZ = 44.9; // [D] the launch azimuth for 51.6° from the Cape
/** a point d metres along a great circle from (lat, lon) on initial azimuth az; returns lat, lon, heading */
export function along(lat, lon, az, d) {
  const R = 6371e3;
  const a = lat * D2R;
  const b = lon * D2R;
  const th = d / R;
  const z = az * D2R;
  const la = Math.asin(Math.sin(a) * Math.cos(th) + Math.cos(a) * Math.sin(th) * Math.cos(z));
  const lo = b + Math.atan2(Math.sin(z) * Math.sin(th) * Math.cos(a), Math.cos(th) - Math.sin(a) * Math.sin(la));
  // the final heading
  const h = Math.atan2(Math.sin(b - lo) * Math.cos(a), Math.cos(la) * Math.sin(a) - Math.sin(la) * Math.cos(a) * Math.cos(b - lo));
  return {lat: la / D2R, lon: wrap(lo / D2R), h: (h / D2R + 180 + 360) % 360};
}
export const ascentLL = (xDown) => along(PAD_LL.lat, PAD_LL.lon, ASC_AZ, xDown);

// ------------------------------------------------------------ the return ground track (GEOMETRY.md §3) [M]
const RET = [
  [tUTC(8, 2, 17, 56), -32.8, 108.0, 135],
  [tUTC(8, 2, 18, 1, 41), -45.5, 129.6, 119],
  [tUTC(8, 2, 18, 7, 22), -51.6, 160.1, 94],
  [tUTC(8, 2, 18, 22), -26, -132, 42],
  [tUTC(8, 2, 18, 29, 45), -2.3, -112.9, 35.6],
  [tUTC(8, 2, 18, 36), 18.2, -97.6, 38],
  [tUTC(8, 2, 18, 40), 28.2, -88.6, 40],
  [tUTC(8, 2, 18, 43), 29.795, -87.53, 40],
];
export const SPLASH_LL = {lat: 29.795, lon: -87.53};
export function returnLL(t) {
  if (t <= RET[0][0]) return {lat: RET[0][1], lon: RET[0][2], h: RET[0][3]};
  for (let i = 0; i < RET.length - 1; i++) {
    const [a, la0, lo0, h0] = RET[i];
    const [b, la1, lo1, h1] = RET[i + 1];
    if (t <= b) {
      const k = (t - a) / (b - a);
      let dl = lo1 - lo0;
      if (dl > 180) dl -= 360;
      if (dl < -180) dl += 360;
      return {lat: la0 + (la1 - la0) * k, lon: wrap(lo0 + dl * k), h: h0 + (h1 - h0) * k};
    }
  }
  return {...SPLASH_LL, h: 40};
}
/** the Sun's elevation/azimuth at a ground point (deg) */
export function sunElAz(t, lat, lon) {
  const s = sunLocal(t, lat, lon, 0); // x north, y up, z = north × up = east
  const el = Math.asin(s[1]) / D2R;
  const az = (Math.atan2(s[2], s[0]) / D2R + 360) % 360;
  return [el, az];
}
