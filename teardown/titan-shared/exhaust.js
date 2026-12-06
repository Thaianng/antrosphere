// (ANGLE/D3D: smoothstep with edge0 > edge1 returns 0, so every falling edge is written 1 - smoothstep(lo, hi, x).)
// Exhaust for the Titan IIIE-Centaur: a ray-marched plume per engine and the smoke the solid motors leave behind.
//
// plume(opt): a volume inside a bounding cylinder hanging from the nozzle exit (local -y). Each pixel marches its ray
// through the cylinder and composites front to back: a hot core with shock diamonds, an afterburn sheath where the
// fuel-rich edge burns in the air (noise flowing down the plume), a soft outer glow. Premultiplied "over" blending so an
// orange flame still reads orange on the pale studio. set(k, widen, clock): strength 0..1, sideways spread as the air
// thins, the flicker clock in seconds.
//
// makeSmoke(): billows as instanced camera-facing puffs, a pure function of the flight clock: puff i leaves the nozzle
// at flight second tau_i, slows, spreads along the pad and drifts with the wind. Positions are in the pad frame; the
// stage parents the smoke to the pad, which sinks under the rocket as it climbs.
import * as THREE from 'three';

const NOISE = /* glsl */ `
  // lattice hash (the noise only asks at integer points; the fract-multiply hashes go flat along x and z there)
  float h31(vec3 p){ p = mod(p, 289.0); return fract(sin(p.x * 12.9898 + p.y * 78.233 + p.z * 37.719) * 43758.5453); }
  float vnoise(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ return 0.62 * vnoise(p) + 0.38 * vnoise(p * 2.13 + 7.1); }`;

const PLUME_VERT = /* glsl */ `varying vec3 vObj;
  #include <clipping_planes_pars_vertex>
  void main(){ vObj = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
    #include <clipping_planes_vertex>
  }`;
const PLUME_FRAG = /* glsl */ `
  uniform mat4 uInv; uniform float uK; uniform float uLen; uniform float uR0; uniform float uR1; uniform float uRb;
  uniform vec3 uCore; uniform vec3 uMid; uniform vec3 uEdge; uniform float uDiam; uniform float uDense; uniform float uSheath;
  uniform float uTime; uniform float uFlow; uniform float uSeed; uniform float uHotK; uniform float uWarm; uniform float uFlat; uniform float uCoreW;
  varying vec3 vObj;
  #include <clipping_planes_pars_fragment>
  ${NOISE}
  void main(){
    #include <clipping_planes_fragment>
    vec3 ro = (uInv * vec4(cameraPosition, 1.0)).xyz;
    vec3 rd = normalize(vObj - ro);
    // where the ray enters the bounding cylinder (radius uRb, y from -uLen to 0); vObj is where it leaves (back faces)
    float a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), c = dot(ro.xz, ro.xz) - uRb * uRb;
    float disc = max(0.0, b * b - a * c);
    float t0 = a > 1e-6 ? (-b - sqrt(disc)) / a : 0.0;
    float ty0 = (0.0 - ro.y) / rd.y, ty1 = (-uLen - ro.y) / rd.y;
    t0 = max(t0, min(ty0, ty1));
    t0 = max(t0, 0.0);
    float t1 = length(vObj - ro);
    if (t1 <= t0) discard;
    const int N = 40;
    float dt = (t1 - t0) / float(N);
    // interleaved gradient noise: a well-spread offset per pixel, so the steps never band
    float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec3 col = vec3(0.0); float T = 1.0;
    float spacing = 2.6 * uR0; // shock cells about 1.3 exit diameters apart
    for (int i = 0; i < N; i++){
      vec3 p = ro + rd * (t0 + (float(i) + jit) * dt);
      float al = clamp(-p.y / uLen, 0.0, 1.0);
      float r = uR0 + (uR1 - uR0) * pow(al, 0.62);
      float rr = length(p.xz) / r;
      if (rr > 1.25) continue;
      // turbulence flowing down the plume
      // eddies about a third of the local radius across, carried down the plume
      // (y gets a fixed scale: dividing the flowing coordinate by the growing radius would squeeze it into stripes)
      vec3 q = vec3(p.x / (0.42 * r), (p.y + uTime * uFlow) / (0.5 * (uR0 + uR1) * 0.42), p.z / (0.42 * r)) + uSeed * 13.0;
      // the flow leaves the nozzle smooth and breaks up downstream
      float n = mix(0.55, fbm(q), smoothstep(0.0, 0.22, al));
      // the core: hot, narrowing, with diamonds along the axis near the exit
      float coreW = mix(0.55, 0.28, al) * uCoreW;
      float core = exp(-rr * rr / (coreW * coreW)) * pow(1.0 - al, 0.9);
      float cell = pow(0.5 + 0.5 * cos(6.2832 * (-p.y) / spacing), 10.0);
      core *= 1.0 + uDiam * cell * exp(-al * 5.0) * 2.5;
      // the sheath: a turbulent burning shell, thickening downstream, eaten away by the noise
      // a ragged but crisp outer boundary: the noise pushes the edge in and out
      float shell = (1.0 - smoothstep(0.82, 1.05, rr + (n - 0.5) * 0.45)) * smoothstep(0.0, 0.06, al) * pow(1.0 - al, 0.7);
      float sheath = shell * (0.35 + 0.65 * smoothstep(0.3, 0.7, n + 0.2 * (1.0 - al))) * uSheath;
      float glow = exp(-rr * rr * 1.6) * pow(1.0 - al, 2.0) * 0.25 * (1.0 - smoothstep(0.45, 0.95, rr));
      float wc = core * 4.0, ws = sheath + glow;
      float dens = (wc + ws) * uDense * uK;
      // emitted light per unit of opacity: the core white-hot (over 1, the tone mapper rolls it to white-gold), the sheath
      // orange and flickering with the noise, cooling toward the edge colour downstream
      vec3 se = mix(uMid, uEdge, smoothstep(0.05, 0.7, al + 0.3 * rr)) * mix(uFlat, 1.2, smoothstep(0.3, 0.7, n)) * uWarm;
      // the core runs over 1 on purpose: the bloom pass takes everything above 1 into a glow
      vec3 e = (uCore * uHotK * mix(1.0, 0.45, al) * wc + se * ws) / max(wc + ws, 1e-4);
      float alpha = 1.0 - exp(-dens * dt);
      col += T * e * alpha;
      T *= 1.0 - alpha;
      if (T < 0.02) break;
    }
    float A = 1.0 - T;
    gl_FragColor = vec4(min(col, vec3(12.0)), A);
  }`;

/**
 * opt: {r0 exit radius, r1 far radius, len, core, mid, edge colours, diam (shock diamonds 0..1), dense (opacity per m),
 *       sheath (afterburn 0..1), flow (m/s the noise moves down), seed}
 */
export function plume(opt) {
  const o = {r0: 0.5, r1: 1.6, len: 14, core: '#fff3dc', mid: '#ffb15a', edge: '#ff6420', diam: 0.4, dense: 1.6, sheath: 1, flow: 30, seed: 0, hot: 3, warm: 1, flat: 0.55, coreW: 1, ...opt};
  const rb = Math.max(o.r0, o.r1) * 1.25;
  const geo = new THREE.CylinderGeometry(rb, rb, o.len, 40, 1, false);
  geo.translate(0, -o.len / 2, 0);
  const mat = new THREE.ShaderMaterial({
    vertexShader: PLUME_VERT,
    fragmentShader: PLUME_FRAG,
    uniforms: {
      uInv: {value: new THREE.Matrix4()},
      uK: {value: 0},
      uLen: {value: o.len},
      uR0: {value: o.r0},
      uR1: {value: o.r1},
      uRb: {value: rb},
      uCore: {value: new THREE.Color(o.core)},
      uMid: {value: new THREE.Color(o.mid)},
      uEdge: {value: new THREE.Color(o.edge)},
      uDiam: {value: o.diam},
      uDense: {value: o.dense},
      uSheath: {value: o.sheath},
      uTime: {value: 0},
      uFlow: {value: o.flow},
      uSeed: {value: o.seed},
      uHotK: {value: o.hot},
      uWarm: {value: o.warm},
      uFlat: {value: o.flat}, // the sheath's darkest turbulence, relative (1 = no cotton texture)
      uCoreW: {value: o.coreW},
    },
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    toneMapped: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 5;
  m.userData.noAO = true;
  m.castShadow = false;
  m.receiveShadow = false;
  m.onBeforeRender = () => mat.uniforms.uInv.value.copy(m.matrixWorld).invert();
  const g = new THREE.Group();
  g.add(m);
  g.userData.set = (k, widen = 1, clock = 0) => {
    g.visible = k > 0.003;
    // a flicker of a few percent, never a strobe
    const fl = 1 + 0.06 * Math.sin(clock * 37.0 + o.seed * 3.1) * Math.sin(clock * 23.0 + o.seed);
    mat.uniforms.uK.value = Math.min(1, k) * fl;
    mat.uniforms.uTime.value = clock;
    g.scale.set(widen, 0.8 + 0.2 * Math.min(1, k) + (widen - 1) * 0.5, widen);
  };
  return g;
}

// ------------------------------------------------------------ smoke
const SMOKE_VERT = /* glsl */ `
  attribute vec4 aPuff; // x,y,z centre, w radius
  attribute vec4 aLook; // opacity, seed, heat (0..1, the fresh orange glow), tint (0..1 toward the brown of NO2)
  varying vec2 vUv; varying vec4 vLook; varying vec3 vC; varying float vNear;
  void main(){
    vUv = uv; vLook = aLook;
    vec4 mv = modelViewMatrix * vec4(aPuff.xyz, 1.0);
    // a puff the camera sits in or just behind: faded out (it filled the frame with one huge flat shape and
    // made the GPU shade it full-screen, many layers deep)
    vNear = smoothstep(0.4 * aPuff.w, 1.6 * aPuff.w, -mv.z);
    // camera-facing quad, rotated by the seed so the puffs never repeat
    float a = aLook.y * 6.2832; mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a));
    mv.xy += R * (position.xy * aPuff.w * 2.0);
    vC = aPuff.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const SMOKE_FRAG = /* glsl */ `
  uniform vec3 uSun; uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uHot; uniform vec3 uBrown; uniform vec3 uFlame; uniform float uFlameK; uniform vec3 uFlameDir;
  varying vec2 vUv; varying vec4 vLook; varying vec3 vC; varying float vNear;
  ${NOISE}
  void main(){
    vec2 p = vUv * 2.0 - 1.0;
    // cauliflower billows: three octaves, the edge eaten by the coarse one
    float n = fbm(vec3(p * 2.2, vLook.y * 40.0));
    float n2 = vnoise(vec3(p * 5.0, vLook.y * 17.0));
    float n3 = vnoise(vec3(p * 10.0, vLook.y * 9.0));
    float d = length(p) + (n - 0.5) * 0.6 + (n2 - 0.5) * 0.2 + (n3 - 0.5) * 0.07;
    if (vNear < 0.004) discard;
    float a = (1.0 - smoothstep(0.35, 1.0, d)) * vLook.x * vNear;
    if (a < 0.004) discard;
    // light: puffs read as balls, lit from the sun side, the billows give the texture
    vec3 nrm = normalize(vec3(p * 0.9, sqrt(max(0.0, 1.0 - dot(p, p) * 0.8))));
    float bump = (n - 0.5) * 0.7 + (n2 - 0.5) * 0.35;
    float l = clamp(dot(nrm, normalize(uSun)) * 0.55 + 0.5 + bump, 0.0, 1.0);
    vec3 c = mix(uShade, uLit, l * l * (3.0 - 2.0 * l));
    c = mix(c, uBrown, vLook.w * 0.55);
    // the flame lights the cloud from inside and below: strong near the jet, on the faces turned toward it
    float fd = length(vC - uFlame);
    float face = clamp(dot(nrm, normalize(uFlameDir)) * 0.5 + 0.6, 0.0, 1.0);
    c += uHot * uFlameK * exp(-fd / 30.0) * face * (0.5 + 0.8 * (1.0 - l)) * 1.1;
    c += uHot * vLook.z * (1.0 - smoothstep(0.0, 0.9, d)) * 2.0;
    gl_FragColor = vec4(c * a, a);
  }`;

/** a seeded random in [0,1) */
const rnd = (i, k) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * opt.path(tau) -> nozzle exit height above the pad deck at flight second tau (metres); opt.trench: unit vector along
 * the flame trench (the ground cloud runs out along it, both ways). Returns {mesh, update(t, viewH)}.
 */
export function makeSmoke(opt) {
  const N = opt.count ?? 1400;
  const TRAIL_END = opt.trailEnd ?? 95; // seconds of trail (the motors' smoke thins out above ~25 km)
  const trench = opt.trench ?? new THREE.Vector3(1, 0, 0);
  const side = new THREE.Vector3(-trench.z, 0, trench.x);
  const deck = opt.deck ?? 0;
  const SC = opt.scale ?? 1; // size of everything (1 = the Titan's solid motors)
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
  geo.instanceCount = N;
  const mat = new THREE.ShaderMaterial({
    vertexShader: SMOKE_VERT,
    fragmentShader: SMOKE_FRAG,
    uniforms: {
      uSun: {value: new THREE.Vector3(0.45, 0.78, 0.43)},
      uLit: {value: new THREE.Color('#ffffff').multiplyScalar(1.04)},
      uShade: {value: new THREE.Color('#b7bec6')},
      uHot: {value: new THREE.Color('#ffa24a')},
      uFlame: {value: new THREE.Vector3()},
      uFlameK: {value: 0},
      uFlameDir: {value: new THREE.Vector3(0, -1, 0)},
      uBrown: {value: new THREE.Color('#b98a63')},
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  // the emission schedule: dense near the ground (the cloud), sparser up the trail; tau grows ~ quadratically
  const P = [];
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N;
    const tau = (opt.start ?? 0) + 0.3 + TRAIL_END * u * u; // opt.start: the clock when the flame first touches down
    P.push({tau, r: [rnd(i, 1), rnd(i, 2), rnd(i, 3), rnd(i, 4), rnd(i, 5), rnd(i, 6)], ground: 0});
  }
  const v = new THREE.Vector3();
  const order = new Array(N).fill(0).map((_, i) => i);
  const depth = new Float32Array(N);
  /**
   * t: flight seconds; cam: the camera position in the smoke's frame (for back-to-front sorting); burnK: the motors'
   * strength now (the fresh puffs glow while they burn)
   */
  function update(t, cam) {
    const pos = [];
    for (let i = 0; i < N; i++) {
      const p = P[i];
      const age = t - p.tau;
      const [a, b, c, d, e, f] = p.r;
      if (age <= 0) {
        pos.push(null);
        continue;
      }
      const h0 = opt.path(p.tau); // nozzle exit above the deck when this puff left
      // the jet carries the puff down at ~exhaust speed, the air stops it within a few seconds
      const fall = SC * 150 * 1.6 * (1 - Math.exp(-age / 1.6));
      let y = h0 - fall;
      v.set(0, 0, 0);
      const spread = SC * (0.6 + 2.2 * Math.sqrt(age)) * (0.6 + 0.8 * b);
      let r = SC * (3.4 + 2.3 * Math.sqrt(age) + 1.6 * c);
      let tint = 0;
      if (y < 1.5 * SC) {
        // it hit the pad: the excess runs out along the trench (or all round a deflector) and rolls up into the cloud
        const over = 1.5 * SC - y;
        y = SC * (1.5 + 0.8 * Math.sqrt(over / SC) * (0.6 + d) + 0.9 * Math.sqrt(age) * (0.4 + e));
        const run = SC * Math.min((over / SC) * 0.8, 40 + 60 * (1 - Math.exp(-age / 9))) * (0.5 + 0.7 * f);
        if (opt.dirs) {
          // several flame channels (N1's pit: three at 120 deg): each puff takes one
          const dv = opt.dirs[Math.floor(a * opt.dirs.length) % opt.dirs.length];
          v.addScaledVector(dv, SC * 6 + run);
          v.add(new THREE.Vector3(-dv.z, 0, dv.x).multiplyScalar((e - 0.5) * (SC * 6 + 1.4 * run * 0.4)));
        } else if (opt.radial) {
          const ang = a * 6.2832;
          v.set(Math.cos(ang) * (SC * 6 + run), 0, Math.sin(ang) * (SC * 6 + run));
        } else {
          const dir = opt.oneWay || a < 0.5 ? 1 : -1;
          v.addScaledVector(trench, dir * (SC * 6 + run));
          v.addScaledVector(side, (e - 0.5) * (SC * 6 + 1.4 * run * 0.4));
        }
        r *= 1.4 + 0.025 * Math.min(run / SC, 60);
        tint = opt.tint ?? 0.25;
      } else {
        // up the trail: a column that spreads
        const ang = a * 6.2832;
        v.set(Math.cos(ang) * spread, 0, Math.sin(ang) * spread);
      }
      // a light sea breeze carries everything downwind and up
      const wind = opt.wind ?? new THREE.Vector3(1.2, 0, -0.6);
      v.addScaledVector(wind, age);
      y += 0.15 * age * (0.5 + c);
      const life = opt.life ?? (y < 30 ? 120 : 60); // opt.life: how long a puff lasts [s]
      const op = Math.min(1, age / 0.4) * Math.max(0, 1 - age / life) * (0.55 + 0.35 * d) * (y < 30 ? 1 : 0.85);
      const op2 = op * (opt.density ? opt.density(p.tau) : 1); // opt.density(tau): how much smoke the flame made then
      const heat = 0.55 * Math.max(0, 1 - age / 0.6) * (opt.burn ? opt.burn(p.tau) : 1);
      // a puff never dips into the ground: the flat cut would show
      y = Math.max(y, r * 0.92);
      pos.push([v.x, deck + y, v.z, r, op2, f, heat, tint]);
    }
    // sort far to near so the over blending stacks right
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
    mesh.visible = n > 0;
  }
  return {mesh, update, material: mat};
}

/** the billow shaders, for other puff systems (fireballs) */
export const PUFF_SHADERS = {vert: SMOKE_VERT, frag: SMOKE_FRAG};
