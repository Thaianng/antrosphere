// Where the Sun and Mercury are, seen from the craft. The stage draws a craft-centred world: the craft at the origin,
// the planet a ray-cast sphere whose centre (relative to the craft, double precision here) and body rotation come from
// here, the Sun a direction.
//
// Mercury's body frame B: +Z the north pole, +X longitude 0, +Y longitude 90 E (east-positive).
// MOI (18 Mar 2011): the Sun's sub-point is 359.55 E, 0.03 N (JPL Horizons, Sun-centred observer, 00:45 UTC). The
//   orbit plane is set so that its normal sits 82.5 deg from the pole (the inclination) and 7.5 deg from the Sun, which
//   puts the orbit near the terminator and keeps the sunshade within the 12 deg limit while the thrust points against
//   the velocity (design 8 deg, observed 9.6 deg). Periapsis at 60 N. The node is an ILLUSTRATION, not a fitted orbit.
//   The craft: +y (top deck, the LVA's exhaust) along the velocity, +z (the sunshade) toward the Sun's component
//   perpendicular to it; so the shade's angle off the Sun is a model number the console can show.
//   World axes (the camera's frame) = the craft's axes at mid-burn, so the craft turns slowly as the path bends.
// END (30 Apr 2015): the Sun's sub-point 182.47 E, 0.03 N (Horizons, 19:26:01 UTC). The impact site 54.44 N, 210.12 E.
//   The last pass ran north-bound (impact just before the 55.7 N periapsis), heading 13 deg east of north (inclination
//   82.5 deg at 54.4 N, prograde) [E]. World axes = the site's local frame: +x east, +y up, -z north. The craft points
//   the shade at the Sun and its instrument deck (-y) as near the nadir as that allows.
import * as THREE from 'three';
import {D2R, END, endAt, MOI, moiAt, RM} from './mission.js';

const V3 = THREE.Vector3;
const sph = (latDeg, lonDeg) => new V3(Math.cos(latDeg * D2R) * Math.cos(lonDeg * D2R), Math.cos(latDeg * D2R) * Math.sin(lonDeg * D2R), Math.sin(latDeg * D2R));

// ------------------------------------------------------------ MOI
const SUN_MOI = sph(0.03, 359.55);
const INC = 82.5 * D2R;
// the orbit normal: 82.5 deg from the pole, in the meridian plane that holds the Sun, tilted 7.5 deg off it
const N_MOI = new V3(Math.sin(INC) * Math.cos(-0.45 * D2R), Math.sin(INC) * Math.sin(-0.45 * D2R), Math.cos(INC)).normalize();
const U1 = new V3(0, 0, 1).cross(N_MOI).normalize(); // in the plane, on the equator
const U2 = N_MOI.clone().cross(U1).normalize(); // in the plane, toward the north
const thP = Math.asin(Math.sin(60 * D2R) / U2.z); // periapsis at 60 N
const P_HAT = U1.clone().multiplyScalar(Math.cos(thP)).addScaledVector(U2, Math.sin(thP));
const Q_HAT = N_MOI.clone().cross(P_HAT).normalize();
const toBody = (x, y) => P_HAT.clone().multiplyScalar(x).addScaledVector(Q_HAT, y);

/** the craft's axes in the body frame for a state (velocity in plane coords) */
const craftAxes = (vx, vy, sun) => {
  const yc = toBody(vx, vy).normalize();
  const zc = sun.clone().addScaledVector(yc, -sun.dot(yc)).normalize();
  const xc = yc.clone().cross(zc);
  return new THREE.Matrix3().set(xc.x, yc.x, zc.x, xc.y, yc.y, zc.y, xc.z, yc.z, zc.z); // columns: craft axes in B
};
const MID = moiAt(MOI.burn / 2);
const W_MOI = craftAxes(MID.vx, MID.vy, SUN_MOI); // world axes in B (columns)
const W_MOI_T = W_MOI.clone().transpose(); // B -> world

export function moiGeom(s) {
  const x = moiAt(s);
  const craftB = toBody(x.x, x.y); // craft position from the centre, in B (metres)
  const C = W_MOI_T.clone();
  const centre = craftB.clone().negate().applyMatrix3(C); // planet centre relative to the craft, world
  const sun = SUN_MOI.clone().applyMatrix3(C).normalize();
  // the craft's rotation in the world: its axes in B, mapped to the world
  const A = craftAxes(x.vx, x.vy, SUN_MOI);
  const m = new THREE.Matrix4().setFromMatrix3(new THREE.Matrix3().multiplyMatrices(C, A));
  const quat = new THREE.Quaternion().setFromRotationMatrix(m);
  const yc = toBody(x.vx, x.vy).normalize();
  const offSun = Math.asin(Math.min(1, Math.abs(SUN_MOI.dot(yc)))) / D2R;
  // the relief's reference: the periapsis sub-point, with its east and north
  const pw = P_HAT.clone().applyMatrix3(C);
  const ref = centre.clone().addScaledVector(pw, RM);
  const refE = new V3(0, 0, 1).cross(P_HAT).normalize().applyMatrix3(C);
  const refN = pw.clone().cross(refE).normalize();
  return {x, centre, sun, quat, worldToBody: W_MOI.clone(), offSun, R: RM, ref, refE, refN};
}

// ------------------------------------------------------------ END
const SITE = sph(END.lat, END.lon);
const SUN_END = sph(0.03, 182.47);
const EAST = new V3(0, 0, 1).cross(SITE).normalize();
const NORTH = SITE.clone().cross(EAST).normalize();
// world axes in B: x = east, y = up, z = south (three's -z = north)
const W_END = new THREE.Matrix3().set(EAST.x, SITE.x, -NORTH.x, EAST.y, SITE.y, -NORTH.y, EAST.z, SITE.z, -NORTH.z);
const W_END_T = W_END.clone().transpose();
const HEAD = 13 * D2R;
const H_HAT = NORTH.clone().multiplyScalar(Math.cos(HEAD)).addScaledVector(EAST, Math.sin(HEAD)); // along track, in B
export const SUN_SITE = SUN_END.clone().applyMatrix3(W_END_T).normalize(); // the Sun in the site frame
export const SUN_EL = Math.asin(SUN_SITE.y) / D2R;
export const SUN_AZ = (Math.atan2(SUN_SITE.x, -SUN_SITE.z) / D2R + 360) % 360;

/** the craft's position in B (metres from the centre) at s */
const craftPosB = (x) => {
  // ang = ground angle still to go: the craft is that far back along the track, at radius r
  const back = SITE.clone().multiplyScalar(Math.cos(x.ang)).addScaledVector(H_HAT, -Math.sin(x.ang));
  return back.multiplyScalar(x.hit ? END.rImpact : x.r);
};
export function endGeom(s) {
  const x = endAt(s);
  const pB = craftPosB(x);
  const C = W_END_T;
  const centre = pB.clone().negate().applyMatrix3(C); // planet centre rel. the craft (world)
  const site = SITE.clone().multiplyScalar(END.rImpact).sub(pB).applyMatrix3(C); // the impact site rel. the craft
  const sun = SUN_SITE.clone();
  // attitude: +z to the Sun; -y toward the nadir as far as the Sun allows
  const nadir = pB.clone().normalize().negate().applyMatrix3(C);
  const zc = sun.clone();
  const yc = nadir.clone().negate().addScaledVector(zc, -nadir.clone().negate().dot(zc)).normalize();
  const xc = yc.clone().cross(zc);
  const m = new THREE.Matrix4().makeBasis(xc, yc, zc);
  const quat = new THREE.Quaternion().setFromRotationMatrix(m);
  // the velocity direction in the world (for the chase camera): along the track, descending at the path angle
  const r1 = craftPosB(endAt(Math.min(-0.05, s + 0.5))).sub(craftPosB(endAt(Math.min(-0.55, s)))).applyMatrix3(C).normalize();
  return {x, centre, site, ref: site, refE: new V3(1, 0, 0), refN: new V3(0, 0, -1), sun, quat, worldToBody: W_END.clone(), vel: r1, up: pB.clone().normalize().applyMatrix3(C), R: END.rImpact};
}
export const END_SUN = {el: SUN_EL, az: SUN_AZ};
