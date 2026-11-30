// A fireball as a pure function of time: puffs born over the first second at a point, thrown out and slowed by the air,
// white-hot, then orange, then sooty brown-black rising smoke (kerosene and LOX burning in the open). Uses the Titan
// smoke's billow shader (titan-shared/exhaust.js). make({count, R (m, the ball's reach), rise (m/s the smoke climbs), up
// (0..1 hemisphere bias: 1 on the ground)}) -> {mesh, update(age, origin(world), cam(world), k)}; age < 0 hides it.
import * as THREE from 'three';
import {PUFF_SHADERS} from '../titan-shared/exhaust.js';

const rnd = (i, k) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function makeFireball(opt = {}) {
  const N = opt.count ?? 420;
  const R = opt.R ?? 40;
  const rise = opt.rise ?? 6;
  const up = opt.up ?? 0;
  const geo = new THREE.InstancedBufferGeometry();
  const q = new THREE.PlaneGeometry(1, 1);
  geo.index = q.index;
  geo.attributes.position = q.attributes.position;
  geo.attributes.uv = q.attributes.uv;
  const puff = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  const look = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  puff.setUsage(THREE.DynamicDrawUsage);
  look.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aPuff', puff);
  geo.setAttribute('aLook', look);
  const mat = new THREE.ShaderMaterial({
    vertexShader: PUFF_SHADERS.vert,
    fragmentShader: PUFF_SHADERS.frag,
    uniforms: {
      uSun: {value: new THREE.Vector3(0.45, 0.78, 0.43)},
      uLit: {value: new THREE.Color('#d9cfc4')},
      uShade: {value: new THREE.Color('#5b524b')},
      uHot: {value: new THREE.Color('#ff9a3a')},
      uFlame: {value: new THREE.Vector3()},
      uFlameK: {value: 0},
      uFlameDir: {value: new THREE.Vector3(0, 1, 0)},
      uBrown: {value: new THREE.Color('#2e2824')},
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.userData.noAO = true;
  const P = [];
  for (let i = 0; i < N; i++) {
    const u = rnd(i, 1);
    const z = up ? rnd(i, 2) * 0.9 + 0.1 : rnd(i, 2) * 2 - 1;
    const a = rnd(i, 3) * Math.PI * 2;
    const s = Math.sqrt(1 - z * z);
    // most puffs leave in the first 0.4 s; a tail keeps feeding the ball for ~1.5 s
    P.push({born: 1.5 * u * u * u, dir: new THREE.Vector3(Math.cos(a) * s, z, Math.sin(a) * s), reach: 0.45 + 0.55 * Math.sqrt(rnd(i, 4)), size: 0.5 + rnd(i, 5), seed: rnd(i, 6)});
  }
  const pos = new Array(N);
  const order = new Array(N).fill(0).map((_, i) => i);
  const depth = new Float32Array(N);
  const v = new THREE.Vector3();
  /** age (s since the burst), origin and cam in world space, k overall strength 0..1 */
  function update(age, origin, cam, k = 1) {
    mesh.visible = age > 0 && k > 0.01;
    if (!mesh.visible) return;
    for (let i = 0; i < N; i++) {
      const p = P[i];
      const a = age - p.born;
      if (a <= 0) {
        pos[i] = null;
        continue;
      }
      // thrown out fast, stopped by the air within ~0.7 s
      const out = R * p.reach * (1 - Math.exp(-a / 0.45));
      v.copy(p.dir).multiplyScalar(out).add(origin);
      v.y += rise * a * (0.5 + p.seed) + (up ? 0 : -0.3 * a * a);
      const r = R * (0.12 + 0.22 * p.size) * (0.4 + 0.6 * (1 - Math.exp(-a / 0.6))) * (1 + 0.05 * a);
      const heat = Math.exp(-a / (0.9 + 0.8 * p.seed));
      const soot = Math.min(1, a / 2.5);
      const op = Math.min(1, a / 0.08) * Math.max(0, 1 - a / (14 + 8 * p.seed)) * k;
      pos[i] = [v.x, v.y, v.z, r, op * (0.75 + 0.25 * p.seed), p.seed, heat * 0.8, soot];
    }
    for (let i = 0; i < N; i++) {
      const p = pos[i];
      depth[i] = p ? -((p[0] - cam.x) ** 2 + (p[1] - cam.y) ** 2 + (p[2] - cam.z) ** 2) : 1e12;
    }
    order.sort((x, y) => depth[x] - depth[y]);
    let n = 0;
    for (const i of order) {
      const p = pos[i];
      if (!p) continue;
      puff.setXYZW(n, p[0], p[1], p[2], p[3]);
      look.setXYZW(n, p[4], p[5], p[6], p[7]);
      n++;
    }
    geo.instanceCount = n;
    puff.needsUpdate = true;
    look.needsUpdate = true;
  }
  return {mesh, update, material: mat};
}
