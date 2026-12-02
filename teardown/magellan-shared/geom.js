// Where Venus and the Sun are, seen from Magellan. Craft-centred world = the craft's axes (+y the stack axis and the
// HGA's boresight, the arrays along x). Close views (VOI, the end) ray-cast Venus in the dome shader from its centre
// relative to the craft; the globe views (mapping, aerobraking) swap the craft for a Venus-centred globe (stage.js).
//
// VOI: the craft holds one inertial attitude through the burn (MODEL: the as-flown attitude is not published) with the
// nozzle forward along the periapsis velocity (-y) and +z the local vertical at periapsis. The craft's position is
// the two-body conic of mission.js (voiConic): up(nu) = cos(nu) z + sin(nu) (-y). It came in over the north pole
// [GUIDE], so Venus's pole leans back toward +y; periapsis at 10 deg N [SID] puts the pole 80 deg from the vertical.
// The Sun's direction: MODEL (lit for the picture; the arrival's sun angle is not in the sources read).
import * as THREE from 'three';
import {aeroAt, endAt, orbitAt, RV, voiAt, voiConic} from './mission.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
/** world -> body rows: body z = the pole, body x = world x */
const bodyOf = (pole, spin = 0) => {
  const X0 = new V3(1, 0, 0).addScaledVector(pole, -pole.x).normalize();
  const Y0 = pole.clone().cross(X0);
  const X = X0.clone().multiplyScalar(Math.cos(spin)).addScaledVector(Y0, Math.sin(spin));
  const Y = pole.clone().cross(X);
  return new THREE.Matrix3().set(X.x, X.y, X.z, Y.x, Y.y, Y.z, pole.x, pole.y, pole.z);
};
const POLE_VOI = new V3(0, Math.sin(80 * D2R), Math.cos(80 * D2R));
const SUN_VOI = new V3(0.55, 0.35, 0.76).normalize();

export function voiGeom(s) {
  const x = voiAt(s);
  const c = voiConic(s);
  const up = new V3(0, -Math.sin(c.nu), Math.cos(c.nu));
  const centre = up.clone().multiplyScalar(-c.r);
  return {x: {...x, alt: c.r - RV, nu: c.nu}, centre, R: RV, sun: SUN_VOI, worldToBody: bodyOf(POLE_VOI, 0.6), flame: x.burning ? 1 : 0};
}

// the end: a low pass over the night-side terminator (MODEL), the arrays as windmill sails
const POLE_END = new V3(0.15, 0.2, -1).normalize();
const SUN_END = new V3(-0.35, 0.2, 0.92).normalize();
export function endGeom(h) {
  const x = endAt(h);
  // altitude through one low pass: periapsis at the sequence's clock (MODEL timing), a slow drift of the ground
  // (none in the September windmill: its clock runs ~53 h per film second, and a 3.5 h wobble flipped every frame)
  const alt = x.q + (h < 0 ? 0 : 6e3 * Math.sin(h * 0.9) ** 2);
  const centre = new V3(0, -(RV + alt), 0); // nadir is world -y (the craft is turned by film.js's Q_MAP)
  return {x: {...x, alt}, centre, R: RV, sun: SUN_END, worldToBody: bodyOf(POLE_END, h * 0.05), flame: 0};
}

/** the globe views: no planet in the dome; the stage draws the globe (centred on the origin, 1 unit = 1,000 km) */
export function mapGeom(day) {
  const x = orbitAt(day);
  return {x, globe: true, sun: new V3(0.85, 0.25, 0.45).normalize()};
}
export function aeroGeom(day) {
  const x = aeroAt(day);
  return {x, globe: true, sun: new V3(0.85, 0.25, 0.45).normalize()};
}
