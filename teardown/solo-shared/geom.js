// Where the Sun and Venus are, seen from Solar Orbiter. Craft-centred world = the craft's axes (+z at the Sun, the
// shield's normal; +y toward the Sun's north, as SolO flies; +x completes). The Sun is a direction with an angular
// size; Venus a ray-cast sphere whose centre (relative to the craft) and body rotation come from here.
// Venus flyby 5: the hyperbola's plane and the Sun from JPL Horizons (ICRF, Venus-centred, closest approach
// 24/12/2026 22:58:58 UTC); Venus's pole from the IAU (RA 272.76, Dec 67.16); the Sun's pole (RA 286.13, Dec 63.87).
import * as THREE from 'three';
import {D2R, metisAt, periAt, polesAt, RV, venusAt, VENUS} from './mission.js';

const V3 = THREE.Vector3;
const radec = (ra, dec) => new V3(Math.cos(dec * D2R) * Math.cos(ra * D2R), Math.cos(dec * D2R) * Math.sin(ra * D2R), Math.sin(dec * D2R));
const basis = (xc, yc, zc) => new THREE.Matrix3().set(xc.x, yc.x, zc.x, xc.y, yc.y, zc.y, xc.z, yc.z, zc.z); // columns

// the craft frame in ICRF at the flyby: z at the Sun, y toward the solar north
const SUN_I = new V3(6.905636549289984e7, -7.338394290104097e7, -3.739001822057749e7).normalize();
const SUN_POLE = radec(286.13, 63.87);
const zc = SUN_I.clone();
const yc = SUN_POLE.clone().addScaledVector(zc, -SUN_POLE.dot(zc)).normalize();
const xc = yc.clone().cross(zc);
const A = basis(xc, yc, zc); // craft -> ICRF
const AT = A.clone().transpose(); // ICRF -> craft (= world)
// the hyperbola's plane: P toward periapsis, Q along the velocity there [HZ 22:59:00 UTC]
const P = new V3(1220.47205145988, -6645.972341676998, 1816.509180887907).normalize();
const Qv = new V3(17.38498443090325, -0.1022681718916414, -11.46184798278145);
const Q = Qv.addScaledVector(P, -Qv.dot(P)).normalize();
// Venus's body frame: z = the IAU pole; x = the node on the ICRF equator (the cloud map has no real longitudes)
const VP = radec(272.76, 67.16);
const VX = new V3(0, 0, 1).cross(VP).normalize();
const VY = VP.clone().cross(VX);
const ICRF_TO_VB = basis(VX, VY, VP).transpose();
// world -> Venus body: world -> ICRF (A) then ICRF -> body
const W2B = new THREE.Matrix3().multiplyMatrices(ICRF_TO_VB, A);
const Q_ID = new THREE.Quaternion();

/** deep space near the Sun: the Sun on +z with its angular size (deg); sunUp = +y */
export function sunGeom(x, angDeg, tilt = [0, 0]) {
  const sun = new V3(tilt[0], tilt[1], 1).normalize();
  return {x, centre: null, sun, sunUp: new V3(0, 1, 0), sunR: angDeg / 2, quat: Q_ID, noPlanet: true};
}

export function periGeom(s) {
  const x = periAt(s);
  return sunGeom(x, x.ang);
}
export function metisGeom(s) {
  const x = metisAt(s);
  return sunGeom(x, (2 * Math.asin(695700e3 / (x.rau * 149597870.7e3))) / D2R);
}
export function venusGeom(s) {
  const x = venusAt(s);
  // the craft's position from Venus in ICRF, then in the world (craft axes)
  const pI = P.clone().multiplyScalar(x.x).addScaledVector(Q, x.y);
  const centre = pI.clone().negate().applyMatrix3(AT);
  // Venus is at 0.72 AU: the Sun 0.74 deg across
  const g = sunGeom(x, 0.737);
  return {...g, centre, R: RV, worldToBody: W2B, noPlanet: false, vel: P.clone().multiplyScalar(x.vx).addScaledVector(Q, x.vy).normalize().applyMatrix3(AT)};
}
export function polesGeom(s) {
  const x = polesAt(s);
  return {x, centre: null, sun: new V3(0.3, 0.5, 1).normalize(), sunR: 0.01, quat: Q_ID, noPlanet: true};
}
export {VENUS};
