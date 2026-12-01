// Where the Sun and Mercury are, seen from BepiColombo. The stage draws a craft-centred world: the craft at the origin,
// the planet a ray-cast sphere whose centre (relative to the craft) and body rotation come from here, the Sun a direction.
// Mercury's body frame B: +Z the north pole, +X longitude 0, +Y longitude 90 E. In every sequence the Sun sits at
// longitude 0 on the equator (B +X): the real sub-solar longitudes are not modelled, the geometry is an ILLUSTRATION
// built round the published altitudes and orbits (see mission.js).
// The craft frame (scripts/crafts/bepicolombo.mjs): +y up the stack (-Z_sc), +z toward the Sun (+Y_sc).
// World axes = the craft's axes at the sequence's reference moment, so a craft holding an inertial attitude stays put.
//   flyby: periherm over the night side at 70 N, the path in the noon-midnight plane, out over the pole into daylight;
//          attitude inertial: +z on the Sun, +y on Mercury's north.
//   moi:   a polar orbit, periherm at 20 N, 40 E (sunlit); +y against the velocity (the 22 N thrusters on the MPO's
//          bottom point along it), +z toward the Sun's part perpendicular to that.
//   mio:   Mio's orbit, the stack near apoherm over 10 N at the sub-solar meridian; +y on the north pole (Mio's spin
//          axis must stand near Mercury's), +z on the Sun.
import * as THREE from 'three';
import {D2R, flybyAt, mioAt, MIO, moiAt, RM} from './mission.js';

const V3 = THREE.Vector3;
const sph = (lat, lon) => new V3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R));
const SUN_B = new V3(1, 0, 0);
const NORTH = new V3(0, 0, 1);

const basis = (xc, yc, zc) => new THREE.Matrix3().set(xc.x, yc.x, zc.x, xc.y, yc.y, zc.y, xc.z, yc.z, zc.z); // columns
const axesFrom = (y, zHint) => {
  const yc = y.clone().normalize();
  const zc = zHint.clone().addScaledVector(yc, -zHint.dot(yc)).normalize();
  const xc = yc.clone().cross(zc);
  return basis(xc, yc, zc);
};

/** common: the craft at pB (metres, B), attitude A (craft axes in B), world axes W (in B); the relief's reference */
function geom(x, pB, A, W, refB) {
  const C = W.clone().transpose(); // B -> world
  const centre = pB.clone().negate().applyMatrix3(C);
  const sun = SUN_B.clone().applyMatrix3(C).normalize();
  const m = new THREE.Matrix4().setFromMatrix3(new THREE.Matrix3().multiplyMatrices(C, A));
  const quat = new THREE.Quaternion().setFromRotationMatrix(m);
  const rw = refB.clone().applyMatrix3(C);
  const ref = centre.clone().addScaledVector(rw, RM);
  const refE = NORTH.clone().cross(refB).normalize().applyMatrix3(C);
  const refN = rw.clone().cross(refE).normalize();
  return {x, centre, sun, quat, worldToBody: W.clone(), R: RM, ref, refE, refN, up: pB.clone().normalize().applyMatrix3(C)};
}

// ------------------------------------------------------------ flyby
const FB_P = sph(70, 180); // periherm direction
const FB_Q = new V3(Math.sin(70 * D2R), 0, Math.cos(70 * D2R)); // velocity at periherm: north, toward the day side
const FB_A = axesFrom(NORTH, SUN_B);
export function flybyGeom(s) {
  const x = flybyAt(s);
  const pB = FB_P.clone().multiplyScalar(x.x).addScaledVector(FB_Q, x.y);
  return geom(x, pB, FB_A, FB_A, FB_P);
}

// ------------------------------------------------------------ capture burn
const MOI_P = sph(20, 40);
const MOI_Q = new V3(-Math.sin(20 * D2R) * Math.cos(40 * D2R), -Math.sin(20 * D2R) * Math.sin(40 * D2R), Math.cos(20 * D2R));
const toB = (P, Q, x, y) => P.clone().multiplyScalar(x).addScaledVector(Q, y);
const moiAxes = (x) => axesFrom(toB(MOI_P, MOI_Q, x.vx, x.vy).negate(), SUN_B);
const MOI_W = moiAxes(moiAt(800)); // world = the attitude mid-burn
export function moiGeom(s) {
  const x = moiAt(s);
  const pB = toB(MOI_P, MOI_Q, x.x, x.y);
  // before the burn the craft turns into the burn attitude; afterwards it holds it (safe mode points at the Sun: ignored)
  const A = moiAxes(moiAt(Math.max(-300, Math.min(s, 2400))));
  const g = geom(x, pB, A, MOI_W, MOI_P);
  g.vel = toB(MOI_P, MOI_Q, x.vx, x.vy).normalize().applyMatrix3(MOI_W.clone().transpose());
  return g;
}

// ------------------------------------------------------------ Mio leaves, near apoherm
const MIO_PB = sph(10, 0).multiplyScalar(MIO.ra * 0.97); // ~11,000 km over the sub-solar meridian
const MIO_A = axesFrom(NORTH, SUN_B);
export function mioGeom(s) {
  const x = mioAt(s);
  return geom(x, MIO_PB, MIO_A, MIO_A, sph(10, 0));
}

/** deep space (cruise, MTM separation): no planet, the Sun on +z tipped a little so the wings show their faces */
export function spaceGeom(x, sunTilt = [0.25, 0.12]) {
  const sun = new V3(sunTilt[0], sunTilt[1], 1).normalize();
  return {x, centre: null, sun, quat: new THREE.Quaternion(), R: RM, noPlanet: true};
}
