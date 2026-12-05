// Where the Earth, the Sun and Mars are, seen from Mariner 4. World = the craft's axes while it holds its cruise
// attitude: +y toward the Sun (the craft's −Z [TR882]); the roll about the Sun line was set by the Canopus lock (the
// encounter's roll is solved so the fixed HGA, 38 deg off the Sun line [TR740], points at Earth: Earth was ≈39 deg from
// the Sun as seen from Mars on 15 Jul 1965 [D, mean elements], so this is a check, not a fit).
//
// dep: ECI from a low-precision Sun (Astronomical Almanac) and GMST; the perigee of the escape hyperbola at the injection
//   point 26.25 S 68.82 E, 15:04:28 UTC [TR881]; heading 103 deg (east-south-east: the Agena was past its northern
//   turn and heading for the southern one; derived from the 28.5 deg orbit, MODEL); roll about the Sun line: MODEL (the
//   Sun was only acquired at 15:31, Canopus a day later), chosen to put Earth behind the craft for the cameras.
// enc: the flyby plane F (periapsis +x, motion +y); Earth's direction fitted to the two occultation times
//   [TR881] (the radio ray grazes the limb at 02:19:11 and 03:13:04); the Sun 38.8 deg from Earth [D], turned about
//   Earth's direction so picture 21 sits on the terminator and picture 1 in full light (MODEL); the pictures' footprints
//   (FACTS 2a) placed from the rear limb (picture 1 at the limb, 16,900 km [EP39]) forward by their true separation
//   (116.7 deg [D]), which puts picture 17 nearly under the craft at 11,900 km, as sourced [EP39]; Mars turns once in
//   24.62 h about its pole, the pole fixed by those footprints (MODEL).
import * as THREE from 'three';
import {DEP, depAt, ENC, encAt, hyper, MCC, mccAt, MU_E, PICS, picLL, PLAY, playAt, RE, RM} from './mission.js';
import {M4} from '../../scripts/crafts/mariner4.mjs';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const llVec = (lat, lon) => new V3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R));
const rotAbout = (v, axis, a) => v.clone().applyAxisAngle(axis, a);
/** a Matrix3 whose columns are a, b, c */
const cols = (a, b, c) => new THREE.Matrix3().set(a.x, b.x, c.x, a.y, b.y, c.y, a.z, b.z, c.z);
/** the rotation taking (a1, a2) onto (b1, b2) (triad: a1 exactly) */
function triad(a1, a2, b1, b2) {
  const ta = [a1.clone().normalize()];
  ta.push(a1.clone().cross(a2).normalize());
  ta.push(ta[0].clone().cross(ta[1]));
  const tb = [b1.clone().normalize()];
  tb.push(b1.clone().cross(b2).normalize());
  tb.push(tb[0].clone().cross(tb[1]));
  const A = cols(...ta);
  const B = cols(...tb);
  return B.multiply(A.clone().transpose());
}
/** the craft's HGA boresight in craft axes */
const BORE = (() => {
  const {tilt, clock} = M4.hga;
  const ca = clock * D2R;
  return new V3(Math.cos(ca) * Math.sin(tilt * D2R), Math.cos(tilt * D2R), -Math.sin(ca) * Math.sin(tilt * D2R));
})();
/** a world frame with +y along `sun` and the horizontal part of `ref` along the horizontal part of `want` (craft axes);
 * returns the matrix from the source frame (ECI or F) to world */
function worldFrame(sun, ref, wantCraft) {
  const y = sun.clone().normalize();
  const rh = ref.clone().addScaledVector(y, -ref.dot(y)).normalize();
  const wh = new V3(wantCraft.x, 0, wantCraft.z).normalize();
  // source vectors (y, rh) -> world (+y, wh)
  return triad(y, rh, new V3(0, 1, 0), wh);
}

// ------------------------------------------------------------ dep: Earth from the craft
const JD = (ms) => ms / 86400000 + 2440587.5;
function sunECI(ms) {
  const n = JD(ms) - 2451545;
  const L = 280.46 + 0.9856474 * n;
  const g = (357.528 + 0.9856003 * n) * D2R;
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D2R;
  const eps = (23.439 - 4e-7 * n) * D2R;
  return new V3(Math.cos(lam), Math.cos(eps) * Math.sin(lam), Math.sin(eps) * Math.sin(lam));
}
const gmst = (ms) => (((280.46061837 + 360.98564736629 * (JD(ms) - 2451545)) % 360) + 360) % 360 * D2R;
const ecefToEci = (v, th) => new V3(v.x * Math.cos(th) - v.y * Math.sin(th), v.x * Math.sin(th) + v.y * Math.cos(th), v.z);
const T_INJ = Date.UTC(1964, 10, 28, 15, 4, 27, 700);
const DEPG = (() => {
  const th = gmst(T_INJ);
  const lat = -26.25;
  const lon = 68.82;
  const P = ecefToEci(llVec(lat, lon), th);
  // local east and north at the point, heading 103 deg from north (MODEL from the orbit's inclination)
  const E = ecefToEci(new V3(-Math.sin(lon * D2R), Math.cos(lon * D2R), 0), th);
  const N = ecefToEci(new V3(-Math.sin(lat * D2R) * Math.cos(lon * D2R), -Math.sin(lat * D2R) * Math.sin(lon * D2R), Math.cos(lat * D2R)), th);
  const hd = 103 * D2R;
  const Vd = N.clone().multiplyScalar(Math.cos(hd)).addScaledVector(E, Math.sin(hd));
  const Q = Vd.clone().addScaledVector(P, -Vd.dot(P)).normalize();
  const sun = sunECI(T_INJ + 600e3);
  return {P, Q, sun};
})();
/** craft position (ECI, metres) s seconds after separation */
const depPos = (s) => {
  const t = s + (DEP.sep - DEP.inj);
  const H = hyper(DEP.rp, DEP.vinf, MU_E, t);
  return DEPG.P.clone().multiplyScalar(Math.cos(H.nu) * H.r).addScaledVector(DEPG.Q, Math.sin(H.nu) * H.r);
};
// roll (MODEL): Earth's direction lands at azimuth 215 deg in world (behind the craft for cameras at az 20-60)
const DEP_W = worldFrame(DEPG.sun, depPos(500).negate(), new V3(Math.sin(215 * D2R), 0, Math.cos(215 * D2R)));
export function depGeom(s) {
  const x = depAt(s);
  const p = depPos(s);
  const centre = p.clone().negate().applyMatrix3(DEP_W);
  const ms = Date.UTC(1964, 10, 28, 15, 7, 9) + s * 1000;
  // world -> ECI -> ECEF
  const W2I = DEP_W.clone().transpose();
  const th = gmst(ms);
  const I2F = new THREE.Matrix3().set(Math.cos(th), Math.sin(th), 0, -Math.sin(th), Math.cos(th), 0, 0, 0, 1);
  // Earth's shadow: the Sun's disc (0.267 deg) against the limb
  const e = centre.clone().normalize();
  const rho = Math.asin(Math.min(1, RE / centre.length()));
  const ecl = Math.min(1, Math.max(0, (Math.acos(e.y) - rho) / (0.534 * D2R) + 0.5));
  // the limb point nearest the Sun (for the cameras)
  const ax = e.clone().cross(new V3(0, 1, 0)).normalize();
  const limb = e.clone().applyAxisAngle(ax, rho);
  return {x, planet: 'earth', centre, R: RE, sun: new V3(0, 1, 0), worldToBody: I2F.multiply(W2I), earth: e, ecl, limb, rho};
}
export function mccGeom(s) {
  const x = mccAt(s);
  // 5 Dec, 6 days out: Earth's direction from the same hyperbola (the Sun's pull neglected; direction only)
  const days = 6 * 86400 + 3600;
  const p = depPos(days).normalize();
  const e = p.negate().applyMatrix3(DEP_W);
  return {x, planet: 'earth', centre: e.clone().multiplyScalar(x.dist), R: RE, sun: new V3(0, 1, 0), worldToBody: new THREE.Matrix3(), earth: e, far: true};
}

// ------------------------------------------------------------ enc: Mars from the craft
const encPos = (s) => {
  const H = hyper(ENC.rp, ENC.vinf, 4.282837e13, s);
  return new V3(Math.cos(H.nu) * H.r, Math.sin(H.nu) * H.r, 0);
};
/** Earth's direction in F from the occultation times: the ray from the craft toward Earth grazes Mars at both */
const EARTH_F = (() => {
  const p1 = encPos(ENC.occIn);
  const p2 = encPos(ENC.occOut);
  let best = [1e40, 0, 0];
  const err = (f, b) => {
    const e = new V3(Math.cos(b) * Math.cos(f), Math.cos(b) * Math.sin(f), Math.sin(b));
    let s = 0;
    for (const p of [p1, p2]) {
      const pe = p.dot(e);
      if (pe > 0) s += 1e30;
      const d = Math.sqrt(Math.max(0, p.lengthSq() - pe * pe));
      s += (d - RM) ** 2;
    }
    return s;
  };
  for (let fi = 0; fi < 720; fi++)
    for (let bi = 0; bi <= 90; bi++) {
      const f = (fi / 720) * Math.PI * 2;
      const b = (bi / 90) * (Math.PI / 2);
      const s = err(f, b);
      if (s < best[0]) best = [s, f, b];
    }
  // refine
  let [, f, b] = best;
  let st = 0.5 * D2R;
  for (let i = 0; i < 60; i++) {
    for (const [df, db] of [[st, 0], [-st, 0], [0, st], [0, -st]]) if (err(f + df, b + db) < err(f, b)) [f, b] = [f + df, b + db];
    st *= 0.85;
  }
  return new V3(Math.cos(b) * Math.cos(f), Math.cos(b) * Math.sin(f), Math.sin(b));
})();
const SEP_SUN = 38.8 * D2R;
// the pictures' aim points in F: picture 1 at the rear limb, the rest forward along the plane by the true separation
const LL1 = llVec(...picLL(0));
const LL21 = llVec(...picLL(21));
const SEP_PICS = Math.acos(LL1.dot(LL21));
const Z = new V3(0, 0, 1);
const N1 = (() => {
  const p = encPos(PICS[0]).normalize();
  return rotAbout(p, Z, -Math.acos(RM / encPos(PICS[0]).length()) * 0.97);
})();
const N21 = rotAbout(N1, Z, SEP_PICS);
/** the Sun: 38.8 deg from Earth, turned about Earth so N21 is on the terminator and N1 well lit */
const SUN_F = (() => {
  const e = EARTH_F;
  const u = new V3(0, 0, 1).cross(e).normalize();
  const w = e.clone().cross(u);
  let best = [1e9, 0];
  for (let i = 0; i < 720; i++) {
    const psi = (i / 720) * Math.PI * 2;
    const s = e.clone().multiplyScalar(Math.cos(SEP_SUN)).addScaledVector(u, Math.sin(SEP_SUN) * Math.cos(psi)).addScaledVector(w, Math.sin(SEP_SUN) * Math.sin(psi));
    const err = (N21.dot(s) - 0.04) ** 2 + (N1.dot(s) - 0.65) ** 2 * 0.3;
    if (err < best[0]) best = [err, psi];
  }
  const psi = best[1];
  return e.clone().multiplyScalar(Math.cos(SEP_SUN)).addScaledVector(u, Math.sin(SEP_SUN) * Math.cos(psi)).addScaledVector(w, Math.sin(SEP_SUN) * Math.sin(psi));
})();
const ENC_W = worldFrame(SUN_F, EARTH_F, BORE);
// Mars' body -> F at time s: R0 * Rz(w s)
const OMEGA = (2 * Math.PI) / (24.6229 * 3600);
const Rz = (a) => new THREE.Matrix3().set(Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1);
/** the ray's tangent point (F, unit) when the craft at time s sees Earth graze the limb */
const tangentF = (s) => {
  const p = encPos(s);
  return p.clone().addScaledVector(EARTH_F, -p.dot(EARTH_F)).normalize();
};
// Mars' orientation: a weighted fit (Wahba, by coordinate descent from the pictures' triad) to four sourced points: the
// first and last picture footprints at their (MODEL) aim points, and the occultation's entry (50.5 S 177 E, day side)
// and exit (60 N 34 W, night side) ray-tangent points [KLIORE], at the times the craft passed them
const R0 = (() => {
  const pairs = [
    [LL1.clone().applyMatrix3(Rz(OMEGA * PICS[0])), N1, 0.6],
    [LL21.clone().applyMatrix3(Rz(OMEGA * PICS[21])), N21, 0.6],
    [llVec(-50.5, 177).applyMatrix3(Rz(OMEGA * ENC.occIn)), tangentF(ENC.occIn), 1],
    [llVec(60, -34).applyMatrix3(Rz(OMEGA * ENC.occOut)), tangentF(ENC.occOut), 1],
  ];
  let R = triad(pairs[0][0], pairs[1][0], N1, N21);
  const cost = (M) => pairs.reduce((a, [b, f, w]) => a + w * (1 - b.clone().applyMatrix3(M).dot(f)), 0);
  const axes = [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)];
  let st = 0.2;
  for (let i = 0; i < 400; i++) {
    let moved = false;
    for (const ax of axes)
      for (const sg of [1, -1]) {
        const Q = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationAxis(ax, sg * st));
        const M = Q.multiply(R.clone());
        if (cost(M) < cost(R)) {
          R = M;
          moved = true;
        }
      }
    if (!moved) st *= 0.7;
    if (st < 1e-5) break;
  }
  return R;
})();
export const ENC_INFO = {earthF: EARTH_F, sunF: SUN_F, n1: N1, n21: N21, sepPics: SEP_PICS};
/** F -> world, and Mars' world -> body at s */
const marsW2B = (s) => {
  const B2F = R0.clone().multiply(Rz(OMEGA * s));
  const F2W = ENC_W;
  return F2W.clone().multiply(B2F).transpose(); // orthonormal: inverse = transpose
};
export const F2W = ENC_W;
/** where the camera looks for picture i (world unit vector from Mars' centre), for the footprint marker */
export const picAimW = (i, s) => llVec(...picLL(i)).applyMatrix3(R0.clone().multiply(Rz(OMEGA * s))).applyMatrix3(ENC_W);
export function encGeom(s) {
  const x = encAt(s);
  const p = encPos(s);
  const centre = p.clone().negate().applyMatrix3(ENC_W);
  const earth = EARTH_F.clone().applyMatrix3(ENC_W).normalize();
  return {x, planet: 'mars', centre, R: RM, sun: SUN_F.clone().applyMatrix3(ENC_W).normalize(), worldToBody: marsW2B(s), earth, posF: p};
}
export function playGeom(h) {
  const x = playAt(h);
  const s = h * 3600 + PLAY.start - ENC.ca;
  const p = encPos(s);
  const centre = p.clone().negate().applyMatrix3(ENC_W);
  return {x, planet: 'mars', centre, R: RM, sun: SUN_F.clone().applyMatrix3(ENC_W).normalize(), worldToBody: marsW2B(s), earth: EARTH_F.clone().applyMatrix3(ENC_W).normalize(), posF: p};
}
export {BORE, MCC};
