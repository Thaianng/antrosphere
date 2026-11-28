// Stable directional shadows. The stages aim the Sun's shadow box at the camera target and size it to the view every
// frame; left alone, the shadow-map texels slide across the scene by fractions of a texel each frame and every shadow
// edge crawls (worst under a low Sun, on the LM's blankets). Call stabilize(light) after aiming: the box's half-size
// is rounded up to steps of 2^(1/8), and the target and the light are moved together sideways (in the light's own
// view plane) onto whole texels, so a still object keeps exactly the same shadow while the camera moves.
import * as THREE from 'three';

const STEPS = 8;
const _dir = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const ZERO = new THREE.Vector3();

/** round a shadow half-size up to the next 2^(1/STEPS) step */
export const quantExt = (e) => 2 ** (Math.ceil(Math.log2(Math.max(1e-3, e)) * STEPS - 1e-6) / STEPS);

export function stabilize(light) {
  const cam = light.shadow.camera;
  const e = quantExt(cam.right);
  if (cam.right !== e) {
    cam.left = -e;
    cam.right = e;
    cam.top = e;
    cam.bottom = -e;
    cam.updateProjectionMatrix();
  }
  _dir.subVectors(light.position, light.target.position);
  const dist = _dir.length();
  if (dist < 1e-6) return;
  _dir.divideScalar(dist);
  // the shadow camera looks from the light to the target with +y up: the same basis three.js builds
  _m.lookAt(_dir, ZERO, Math.abs(_dir.y) > 0.999 ? _x.set(0, 0, 1) : UP);
  _m.extractBasis(_x, _y, _z);
  const texel = (2 * e) / light.shadow.mapSize.x;
  const t = light.target.position;
  const u = t.dot(_x);
  const v = t.dot(_y);
  const du = Math.round(u / texel) * texel - u;
  const dv = Math.round(v / texel) * texel - v;
  t.addScaledVector(_x, du).addScaledVector(_y, dv);
  light.position.addScaledVector(_x, du).addScaledVector(_y, dv);
  light.target.updateMatrixWorld();
  light.updateMatrixWorld();
}
