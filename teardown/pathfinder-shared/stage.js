// Mars Pathfinder's stage: Mars from ~9,000 km in to the ground at Ares Vallis, 4 July 1997, before dawn. One world frame
// centred on the craft: x = east, y = up (the local vertical under the craft), z = south. The planet ray-cast in the dome
// (Mars 3's shader): the albedo map (Solar System Scope, CC BY 4.0), a clear summer air (optical depth 0.5 at the ground,
// 11 km scale height: MODEL from the 1997 season), the Sun from the subsolar point. The landing happened at 02:59 local
// time, the Sun 34° below the horizon [D]: night scenes carry a cool fill light so the craft reads (st.fill, labelled
// on screen as brightened). Near the ground: the plate with Ares Vallis's rocks (density MODEL, named rocks placed by
// eye), Twin Peaks ~1 km to the south-west (30–35 m [S], direction E), the dust of each bounce.
import * as THREE from 'three';
import {stabilize} from '../common/shadow.js';
import {sanitizePass} from '../common/sanitize.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {buildCraft} from './craft.js';
import MARS_URL from '../mariner4-shared/mars-map.js';
import {RM, SITE} from './mission.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const AIR = {tau0: 0.5, Hs: 11000};
export const STORM = 0.0;
/** body-frame unit vector (x lon 0, y lon 90 E, z north) */
export const bodyDir = (lat, lonE) => new V3(Math.cos(lat * D2R) * Math.cos(lonE * D2R), Math.cos(lat * D2R) * Math.sin(lonE * D2R), Math.sin(lat * D2R));
export const SITE_B = bodyDir(SITE.lat, SITE.lonE);
// the subsolar point at landing: declination +15.1°, hour angle −135.25° at the site [D]
export const SUN_B = bodyDir(15.1, SITE.lonE + 135.25);
/** the local frame at a body point: east, north, up (body vectors) */
export function localFrame(nb) {
  const up = nb.clone().normalize();
  const east = new V3(0, 0, 1).cross(up).normalize();
  const north = up.clone().cross(east);
  return {east, north, up};
}
/** the point `dist` metres from `nb` along bearing `az` (deg from north) */
export function travel(nb, azDeg, dist) {
  const {east, north, up} = localFrame(nb);
  const dir = north.clone().multiplyScalar(Math.cos(azDeg * D2R)).addScaledVector(east, Math.sin(azDeg * D2R));
  const a = dist / RM;
  return up.multiplyScalar(Math.cos(a)).addScaledVector(dir, Math.sin(a)).normalize();
}
// the arrival bearing at the site: not known (MODEL), from the north-west
export const ARRIVE_AZ = 253;
/** the world -> body rotation at body point nb; the world is the local frame (x east, y up, z south) turned by `yaw`
 *  (rad) about y, so the lander's own axes can be the world's (its Leg 1 on +z) */
export function worldToBody(nb, yaw = 0) {
  const {east, north, up} = localFrame(nb);
  const m = new THREE.Matrix3().set(east.x, up.x, -north.x, east.y, up.y, -north.y, east.z, up.z, -north.z);
  return m.multiply(new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(yaw)));
}
export const YAW = 0;
/** a world vector for azimuth A (deg from north) and elevation e */
export const dirAzEl = (A, e) => new V3(Math.sin(A * D2R) * Math.cos(e * D2R), Math.sin(e * D2R), -Math.cos(A * D2R) * Math.cos(e * D2R));

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
export const MARS_GLSL = /* glsl */ `
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // value noise wrapped to a 4096 m cell so body-metre coordinates (~3.4e6) keep their precision
  float nw(vec3 p, float s){ return n3(mod(p / s, 4096.0)); }
  // albedo detail multiplier at body-metre point p, with the footprint fp (m per pixel) fading the small scales out
  float detail(vec3 p, float fp){
    float a = 1.0, s = 30000.0, w = 0.22;
    for (int i = 0; i < 7; i++){
      float k = clamp(s / (fp * 6.0) - 1.0, 0.0, 1.0);
      a *= 1.0 + w * k * (nw(p, s) - 0.5) * 2.0;
      s *= 0.28; w *= 0.85;
    }
    return a;
  }
  // crater relief: tangent-plane slope at p (body metres; t1, t2 the tangent axes) for one octave of cell size S
  vec2 craters(vec2 g, float S, float seed){
    vec2 id = floor(g / S); vec2 gr = vec2(0.0);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++){
      vec2 c = id + vec2(float(i), float(j));
      float hx = fract(sin(dot(c + seed, vec2(127.1, 311.7))) * 43758.5453);
      float hy = fract(sin(dot(c + seed, vec2(269.5, 183.3))) * 43758.5453);
      if (hx < 0.55) continue;
      float r = S * (0.1 + 0.25 * hy * hy);
      vec2 cp = (c + 0.25 + 0.5 * vec2(fract(hx * 13.7), fract(hy * 7.3))) * S;
      vec2 dv = g - cp; float d = length(dv);
      if (d > 2.0 * r || d < 1e-3) continue;
      float D = 0.12 * 2.0 * r; float rim = 0.04 * r;
      float s;
      if (d < r) s = (D + rim) * 2.0 * d / (r * r);
      else { float w = 0.45 * r; float q = (d - r) / w; s = rim * exp(-q * q) * (-2.0 * q / w); }
      gr += s * dv / d;
    }
    return gr;
  }`;
const DOME_FRAG = /* glsl */ `
  uniform vec3 uSun; uniform float uSunI; uniform vec3 uC; uniform float uCc; uniform float uR; uniform mat3 uRot;
  uniform sampler2D uMap; uniform float uTau0; uniform float uHs; uniform float uPix; uniform float uHc; uniform vec2 uG; uniform float uStorm; uniform float uFill; uniform float uNight;
  varying vec3 vD;
  ${MARS_GLSL}
  vec3 skyCol(vec3 d, float tauRay){
    float ang = acos(clamp(dot(d, uSun), -1.0, 1.0));
    // forward-scattering dust: warm butterscotch away from the Sun, a whiter aureole around it
    vec3 c = vec3(0.86, 0.6, 0.42) * (0.55 + 0.45 * smoothstep(-0.2, 0.6, dot(d, uSun)));
    c += vec3(0.95, 0.88, 0.8) * (1.6 * exp(-ang / 0.12) + 0.5 * exp(-ang / 0.45));
    return c * (1.0 - exp(-tauRay)) * smoothstep(-0.25, 0.1, uSun.y) * 0.55;
  }
  void main(){
    vec3 d = normalize(vD);
    vec3 col = vec3(0.0);
    // stars (only where the air is thin) and the Sun's disc (0.35 deg across at 1.52 AU)
    vec3 sp = d * 420.0; vec3 id = floor(sp); float r = h31(id);
    float spaceK = exp(-uHc / 9000.0);
    if (r > 0.965){ vec3 c0 = id + 0.5 + (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5) * 0.7; float dd = length(sp - c0);
      col += vec3(0.85, 0.9, 1.0) * exp(-dd * dd * 16.0) * pow((r - 0.965) / 0.035, 3.0) * 0.7 * max(1.0 - spaceK, uNight); }
    float ang = acos(clamp(dot(d, uSun), -1.0, 1.0));
    col += vec3(1.0, 0.96, 0.9) * (1.0 - smoothstep(0.0023, 0.0026, ang)) * 8.0 * exp(-0.55 * uTau0 * exp(-uHc / uHs) / max(uSun.y, 0.08));
    float b = dot(-uC, d);
    float disc2 = b * b - uCc;
    float t = -b - sqrt(max(disc2, 0.0));
    if (disc2 > 0.0 && t > 0.0){
      vec3 P = d * t;
      vec3 n0 = normalize(P - uC);
      vec3 nb = uRot * n0;
      vec3 pm = nb * uR;
      float fp = t * uPix;
      // local tangent axes (body) and the ground metres for the craters (offset by the craft's sub-point: uG)
      vec3 T1 = normalize(cross(vec3(0.0, 0.0, 1.0), nb)); vec3 T2 = cross(nb, T1);
      vec2 g = vec2(dot(pm, T1), dot(pm, T2));
      vec2 gr = vec2(0.0); float S = 9000.0;
      for (int o = 0; o < 4; o++){ float w = clamp((S * 0.15) / (fp * 6.0) - 1.0, 0.0, 1.0); if (w > 0.0) gr += w * craters(mod(g, 4.0e5), S, float(o) * 7.3); S *= 0.22; }
      vec3 nr = normalize(nb - gr.x * T1 - gr.y * T2);
      vec3 n = transpose(uRot) * nr;
      float lon = atan(nb.y, nb.x);
      float lat = asin(clamp(nb.z, -1.0, 1.0));
      vec3 alb = texture2D(uMap, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).rgb * detail(pm, fp);
      alb = mix(vec3(dot(alb, vec3(0.3, 0.59, 0.11))), alb, 0.72);
      alb = mix(alb, vec3(0.62, 0.45, 0.32) * (0.94 + 0.12 * (n3(pm / 7.0e5) - 0.5)), uStorm);
      float mu0 = dot(n, uSun);
      float mu1 = max(dot(n, -d), 0.02);
      // the sunlight through the column above the ground point, and the sky's diffuse light (≈35 % on Mars, MODEL)
      float Ts = exp(-0.55 * uTau0 / max(dot(n0, uSun), 0.08));
      float ls = 2.0 * max(mu0, 0.0) / (max(mu0, 0.0) + mu1 + 1e-3);
      vec3 lit = alb * uSunI * (mix(max(mu0, 0.0), ls * 0.5, 0.35) * Ts + 0.22 * smoothstep(-0.1, 0.25, dot(n0, uSun)));
      // aerial perspective along the path: optical depth from the mean density on the way
      float hm = 0.5 * uHc;
      // the path: near the ground the mean density along the ray; from high up, the slant column down to the ground
      float tauNear = uTau0 * exp(-hm / uHs) * min(t, 3.0e5) / uHs;
      float tauCol = uTau0 * (1.0 - exp(-uHc / uHs)) / max(mu1, 0.05);
      float tauP = min(tauNear, tauCol);
      float Tp = exp(-tauP);
      float day = smoothstep(-0.12, 0.3, dot(n0, uSun));
      col = lit * Tp + uSunI * skyCol(d, 8.0) * (1.0 - Tp) * 0.9 * mix(day, 1.0, exp(-uHc / 30000.0));
      col += alb * uFill * vec3(0.55, 0.62, 0.78) * Tp;
    } else {
      // the air along the ray: down to its lowest point (the limb from space) or straight up (the sky from below)
      float L = length(uC);
      float hmin = b > 0.0 ? sqrt(max(L * L - b * b, 0.0)) - uR : uHc;
      float mu = max(d.y, 0.0);
      float tauRay = b > 0.0 ? uTau0 * exp(-max(hmin, 0.0) / uHs) * min(sqrt(3.14159 * uR / (2.0 * uHs)), 1.0 / max(mu, 0.03))
                             : uTau0 * exp(-uHc / uHs) / max(mu, 0.03);
      col += uSunI * skyCol(d, tauRay);
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

// ------------------------------------------------------------ the site plate
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const PLATE_R = 1500;
/** ground height (m) at site-local x (east), z (south): gentle swells, flat under the lander */
// Twin Peaks: North Twin ~860 m, South Twin ~1 km from the lander, 30–35 m tall [S]; bearings 240° and 222° [E]
const peak = (az, d, h, w) => [Math.sin((az * Math.PI) / 180) * d, -Math.cos((az * Math.PI) / 180) * d, h, w];
export const PEAKS = [peak(240, 860, 31, 120), peak(222, 1000, 34, 140)];
export function groundH(x, z) {
  const r = Math.hypot(x, z);
  const k = Math.min(1, Math.max(0, (r - 6) / 30));
  const s = Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.4) * 0.9 + Math.sin(x * 0.07 + z * 0.05) * 0.3 + Math.sin(x * 0.31 - z * 0.27) * 0.06;
  let hill = 0;
  for (const [hx, hz, hh, w] of PEAKS) hill += hh * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (w * w));
  return s * k + hill;
}
function hasDOM() {
  return typeof document !== 'undefined';
}
/** pebbles and fines: an albedo tile and a normal tile from one height field (1 tile = 1.6 m) */
function pebbleTextures() {
  if (!hasDOM()) return {};
  const N = 1024;
  const H = new Float32Array(N * N);
  const A = new Float32Array(N * N).fill(1);
  const r = rng(77);
  // ripples of fines
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = 0.15 * Math.sin((x * 2 * Math.PI * 9) / N + Math.sin((y * 2 * Math.PI * 3) / N) * 1.2);
  // pebbles: 2-25 mm, wrapped
  for (let i = 0; i < 2600; i++) {
    const cx = r() * N;
    const cy = r() * N;
    const rad = (2 + 18 * r() ** 3) * (N / 1600);
    const tone = 0.55 + 0.6 * r();
    const R = Math.ceil(rad + 1);
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        const q = (dx * dx + dy * dy) / (rad * rad);
        if (q > 1) continue;
        const X = (((Math.floor(cx) + dx) % N) + N) % N;
        const Y = (((Math.floor(cy) + dy) % N) + N) % N;
        H[Y * N + X] = Math.max(H[Y * N + X], Math.sqrt(1 - q) * rad * 0.35);
        A[Y * N + X] = tone;
      }
  }
  const mk = (fill) => {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    const im = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) fill(i, im.data);
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const alb = mk((i, d) => {
    const v = A[i];
    d[i * 4] = Math.min(255, 255 * v * 0.98);
    d[i * 4 + 1] = Math.min(255, 255 * v * 0.94);
    d[i * 4 + 2] = Math.min(255, 255 * v * 0.9);
    d[i * 4 + 3] = 255;
  });
  alb.colorSpace = THREE.SRGBColorSpace;
  const nrm = mk((i, d) => {
    const x = i % N;
    const y = (i / N) | 0;
    const hx = H[y * N + ((x + 1) % N)] - H[y * N + ((x - 1 + N) % N)];
    const hy = H[((y + 1) % N) * N + x] - H[((y - 1 + N) % N) * N + x];
    const v = new V3(-hx, -hy, 2).normalize();
    d[i * 4] = (v.x * 0.5 + 0.5) * 255;
    d[i * 4 + 1] = (v.y * 0.5 + 0.5) * 255;
    d[i * 4 + 2] = (v.z * 0.5 + 0.5) * 255;
    d[i * 4 + 3] = 255;
  });
  return {alb, nrm};
}
function plateGeometry() {
  const rings = [];
  for (let i = 0; i <= 90; i++) rings.push(i === 0 ? 0 : 0.15 * Math.pow(PLATE_R / 0.15, i / 90));
  const seg = 256;
  const pos = [];
  const idx = [];
  for (let i = 0; i < rings.length; i++)
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const x = Math.cos(a) * rings[i];
      const z = Math.sin(a) * rings[i];
      pos.push(x, groundH(x, z), z);
    }
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j;
      const b = a + seg + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** a rock: a displaced icosahedron, flattened underneath, vesicles as small dents */
function rockGeometry(seed) {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.attributes.position;
  const r = rng(seed);
  const lobes = Array.from({length: 7}, () => [new V3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), 0.1 + 0.25 * r()]);
  const pits = Array.from({length: 26}, () => [new V3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), 0.06 + 0.06 * r()]);
  const sx = 0.8 + 0.5 * r();
  const sz = 0.8 + 0.5 * r();
  const v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let k = 1;
    for (const [d, a] of lobes) k += a * Math.max(0, v.dot(d)) ** 3 - a * 0.3;
    for (const [d, a] of pits) {
      const q = 1 - v.distanceTo(d) / a;
      if (q > 0) k -= 0.05 * q * q;
    }
    // faceted: snap the radius a little toward planes
    k = Math.round(k * 9) / 9 * 0.4 + k * 0.6;
    v.multiplyScalar(k);
    v.x *= sx;
    v.z *= sz;
    v.y = v.y < 0 ? v.y * 0.35 : v.y * 0.75;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function createPFStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2('#8a6a52', 0);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.6;
  gtao.updateGtaoMaterial({radius: 0.12, distanceExponent: 1.4, thickness: 0.4, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
  gtao.updatePdMaterial({lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16});
  {
    const hide = gtao._overrideVisibility.bind(gtao);
    gtao._overrideVisibility = function () {
      hide();
      this.scene.traverse((o) => {
        if (o.userData.noAO && o.visible) {
          o.visible = false;
          this._visibilityCache.push(o);
        }
      });
    };
  }
  composer.addPass(gtao);
  composer.addPass(sanitizePass());
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.25, 0.4, 1.5);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const loader = new THREE.TextureLoader();
  const marsTex = loader.load(MARS_URL);
  marsTex.colorSpace = THREE.SRGBColorSpace;
  marsTex.anisotropy = 8;
  const SUN_I = 4.6;
  const domeU = {
    uSun: {value: new V3(0, 1, 0)},
    uSunI: {value: SUN_I},
    uC: {value: new V3(0, -RM, 0)},
    uCc: {value: 0},
    uR: {value: RM},
    uRot: {value: new THREE.Matrix3()},
    uMap: {value: marsTex},
    uTau0: {value: AIR.tau0},
    uHs: {value: AIR.Hs},
    uPix: {value: 0.0006},
    uHc: {value: 1000},
    uG: {value: new THREE.Vector2()},
    uStorm: {value: STORM},
    uFill: {value: 0},
    uNight: {value: 0},
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(30000, 64, 32), new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: domeU, side: THREE.BackSide, depthWrite: false, fog: false}));
  dome.renderOrder = -10;
  dome.userData.noAO = true;
  dome.frustumCulled = false;
  scene.add(dome);

  // lights: the Sun through the column, the sky dome's diffuse light, the ground's red bounce
  const sun = new THREE.DirectionalLight('#fff3e4', SUN_I);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 3;
  sun.shadow.blurSamples = 12;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#d2b49a', '#7a5a46', 0.6);
  scene.add(hemi);
  // the night fill: NOT a real light (the landing happened 34° below the horizon), a cool key from the camera's upper left
  // so the craft reads; the page says so on screen whenever st.fill > 0
  const fillL = new THREE.DirectionalLight('#b4c6ff', 0);
  scene.add(fillL, fillL.target);
  {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#c4a68c');
    const g = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({color: new THREE.Color('#6e4630'), side: THREE.BackSide}));
    env.add(g);
    const s = new THREE.Mesh(new THREE.SphereGeometry(2.0, 16, 8), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff4e2').multiplyScalar(10)}));
    s.position.set(-15, 18, -8);
    env.add(s);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.02).texture;
    scene.environmentIntensity = 0.5;
    pm.dispose();
  }
  const sunDir = new V3(0, 1, 0);
  const aimSun = (cx, cy, cz, ext) => {
    const e = Math.min(300, Math.max(2.5, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(600, e * 10)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(cx, cy, cz);
    sun.position.copy(sunDir).multiplyScalar(Math.max(300, e * 4)).add(sun.target.position);
    stabilize(sun);
  };

  // ------------------------------------------------------------ the site: plate, rocks, dust
  const site = new THREE.Group();
  scene.add(site);
  const tex = pebbleTextures();
  const plateU = {uSiteB: {value: SITE_B.clone().multiplyScalar(RM)}, uRotS: {value: worldToBody(SITE_B, YAW)}, uMapC: {value: new THREE.Color('#a08066')}};
  const plateMat = new THREE.MeshStandardMaterial({name: 'Ares Vallis ground (fines, MODEL)', color: 0xffffff, roughness: 0.95, metalness: 0, map: tex.alb ?? null, normalMap: tex.nrm ?? null, normalScale: new THREE.Vector2(0.9, 0.9)});
  plateMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, plateU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSite;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSite = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vSite; uniform vec3 uSiteB; uniform mat3 uRotS; uniform vec3 uMapC;\n${MARS_GLSL}`)
      .replace('#include <map_fragment>', `
        vec2 puv = vSite.xz / 1.6;
        vec4 pt = texture2D(map, puv);
        vec3 pm = uSiteB + uRotS * vSite;
        float fp = length(vec3(dFdx(vSite.x), dFdy(vSite.z), 0.0)) + 0.002;
        float big = detail(pm, max(fp, 2.0));
        float r = length(vSite.xz);
        // drifts of brighter fines and darker lag (scales 0.5 - 8 m), fading out with distance
        float drift = (n3(vec3(vSite.xz / 6.0, 1.7)) - 0.5) * 0.35 + (n3(vec3(vSite.xz / 1.3, 4.1)) - 0.5) * 0.18;
        float near = 1.0 - smoothstep(120.0, 600.0, r);
        vec3 base = uMapC * big * (1.0 + drift * near);
        diffuseColor.rgb *= base * mix(vec3(1.0), pt.rgb, near * (1.0 - smoothstep(0.03, 0.12, fp)));
      `)
      .replace('#include <normal_fragment_maps>', `
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 mapN = texture2D(normalMap, vSite.xz / 1.6).xyz * 2.0 - 1.0;
          float fade = 1.0 - smoothstep(0.03, 0.12, length(vec3(dFdx(vSite.x), dFdy(vSite.z), 0.0)));
          mapN.xy *= normalScale * fade;
          normal = normalize(tbn * mapN);
        #endif
      `);
  };
  const plateGeo = plateGeometry();
  {
    // uv for the normal-map tangent frame (planar)
    const p = plateGeo.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = p.getX(i) / 1.6;
      uv[i * 2 + 1] = -p.getZ(i) / 1.6;
    }
    plateGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.receiveShadow = true;
  plate.name = 'Ares Vallis floor';
  site.add(plate);
  // rocks: 4 shapes, instanced; sizes ~ power law (MODEL from the first pictures: many 2-20 cm, some to 0.6 m)
  const rockMat = new THREE.MeshStandardMaterial({name: 'Rock (flood-deposited, dusty)', color: 0xffffff, roughness: 0.88, metalness: 0, vertexColors: false});
  const rocks = [];
  {
    const r = rng(1997);
    const shapes = [11, 23, 37, 51].map(rockGeometry);
    const per = shapes.map(() => []);
    const place = (n, r0, r1, s0, s1, pw) => {
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2;
        const rr = Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * r());
        const x = Math.cos(a) * rr;
        const z = Math.sin(a) * rr;
        // keep the bags' footprint clear, and the strip the ball rolled in on (from the east-north-east, MODEL)
        if (Math.hypot(x, z) < 3.2) continue;
        const along = x * Math.sin(1.274) - z * Math.cos(1.274);
        const across = x * Math.cos(1.274) + z * Math.sin(1.274);
        if (along > 0 && along < 700 && Math.abs(across) < 4) continue;
        const s = s0 + (s1 - s0) * r() ** pw;
        per[i % 4].push([x, z, s, r() * Math.PI * 2, 0.7 + 0.6 * r()]);
      }
    };
    // Ares Vallis is a rock field: many 0.1–0.5 m rocks near the lander, a few metre-size (MODEL density)
    place(1600, 0, 30, 0.03, 0.45, 3);
    place(700, 30, 160, 0.08, 0.8, 3);
    place(220, 160, 900, 0.3, 1.6, 3);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const col = new THREE.Color();
    shapes.forEach((geo, k) => {
      const list = per[k];
      const im = new THREE.InstancedMesh(geo, rockMat, list.length);
      const r2 = rng(99 + k);
      list.forEach(([x, z, s, yaw, tone], i) => {
        q.setFromEuler(new THREE.Euler((r2() - 0.5) * 0.4, yaw, (r2() - 0.5) * 0.4));
        m.compose(new V3(x, groundH(x, z) - s * 0.12, z), q, new V3(s, s * (0.7 + 0.5 * r2()), s));
        im.setMatrixAt(i, m);
        col.setRGB(0.42 * tone, 0.3 * tone, 0.24 * tone);
        im.setColorAt(i, col);
      });
      im.castShadow = true;
      im.receiveShadow = true;
      im.name = 'Rocks';
      site.add(im);
      rocks.push(im);
    });
  }
  // dust: soft sprites, a pure function of the time since the engines' plume reached the ground
  const DUST_N = 700;
  const dustGeo = new THREE.BufferGeometry();
  {
    const r = rng(4242);
    const seed = new Float32Array(DUST_N * 4);
    for (let i = 0; i < DUST_N * 4; i++) seed[i] = r();
    dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(DUST_N * 3), 3));
    dustGeo.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  }
  const dustMat = new THREE.ShaderMaterial({
    uniforms: {uT: {value: 0}, uK: {value: 0}, uWind: {value: new V3(1.5, 0, 0.6)}, uPx: {value: 900}, uSun: {value: new V3(0, 1, 0)}},
    vertexShader: /* glsl */ `attribute vec4 seed; uniform float uT; uniform vec3 uWind; uniform float uPx; varying float vA; varying float vS;
      void main(){
        float t = uT * (0.6 + 0.8 * seed.w);
        float a = seed.x * 6.2831853;
        float v0 = 3.0 + 9.0 * seed.y;
        float rr = 0.6 + v0 * (1.0 - exp(-t / 1.2)) * 1.2;
        float up = 0.25 + 2.2 * seed.z * (1.0 - exp(-t / 2.0));
        vec3 p = vec3(cos(a) * rr, up, sin(a) * rr) + uWind * t;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float size = (0.5 + 1.6 * seed.z) * (1.0 + t * 0.25);
        gl_PointSize = clamp(uPx * size / -mv.z, 1.0, 300.0);
        vA = exp(-t / 6.0) * smoothstep(0.0, 0.3, t);
        vS = seed.w;
      }`,
    fragmentShader: /* glsl */ `uniform float uK; varying float vA; varying float vS;
      void main(){ vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; if (d > 1.0) discard;
        float a = (1.0 - d) * (1.0 - d) * vA * uK * 0.1;
        gl_FragColor = vec4(vec3(0.72, 0.5, 0.36) * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  dustMat.blending = THREE.CustomBlending;
  dustMat.blendSrc = THREE.OneFactor;
  dustMat.blendDst = THREE.OneMinusSrcAlphaFactor;
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  dust.userData.noAO = true;
  site.add(dust);

  // ------------------------------------------------------------ the craft
  const craft = buildCraft();
  const pivot = new THREE.Group();
  pivot.add(craft.root);
  scene.add(pivot);

  const size = {w: 1600, h: 900};
  const resize = (w, h, pr) => {
    size.w = w;
    size.h = h;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dustMat.uniforms.uPx.value = (h * pr) / (2 * Math.tan((camera.fov * D2R) / 2));
  };
  let aoAllowed = true;
  const C = new V3();
  /**
   * st: craft state (craft.update) + {h (m, the craft's altitude), sub (body unit vector under the craft),
   *     siteOff (world position of the site's origin relative to the craft, m), dustT, dustK, shadowExt}
   * cam: {tx, ty, tz, az, el (rad), d, fov, sx, sy}
   */
  const frame = (st, cam) => {
    const R = worldToBody(st.sub, YAW);
    const Rt = R.clone().transpose();
    sunDir.copy(SUN_B).applyMatrix3(Rt).normalize();
    if (st.sunDir) sunDir.copy(st.sunDir).normalize();
    craft.update(st);
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    const fov = cam.fov ?? 30;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    // the planet's centre, relative to the camera
    C.set(0, -(RM + st.h), 0).sub(camera.position);
    domeU.uC.value.copy(C);
    domeU.uCc.value = C.lengthSq() - RM * RM;
    domeU.uRot.value.copy(R);
    domeU.uSun.value.copy(sunDir);
    domeU.uHc.value = Math.max(1, st.h + camera.position.y);
    domeU.uPix.value = (camera.fov * D2R) / size.h;
    // light: the Sun dimmed by the column above the craft, the sky's diffuse share growing as the air thickens
    const hc = Math.max(0, st.h);
    const col = AIR.tau0 * Math.exp(-hc / AIR.Hs);
    const Ts = Math.exp((-0.55 * col) / Math.max(sunDir.y, 0.1));
    sun.intensity = SUN_I * Ts * (st.sunGain ?? 1);
    hemi.intensity = 0.15 + 0.75 * (1 - Math.exp(-col * 3));
    hemi.color.set('#d2b49a').lerp(new THREE.Color('#4a3a33'), Math.exp(-col * 4));
    scene.environmentIntensity = (0.25 + 0.35 * (1 - Math.exp(-col * 3))) * (st.envMul ?? 1);
    hemi.intensity *= st.hemiMul ?? 1;
    const fk = st.fill ?? 0;
    if (fk > 0) {
      hemi.color.lerp(new THREE.Color('#8ea2d8'), fk);
      hemi.groundColor.set('#7a5a46').lerp(new THREE.Color('#4a3c40'), fk);
      hemi.intensity = hemi.intensity * (1 - fk) + 1.05 * fk;
      scene.environmentIntensity = scene.environmentIntensity * (1 - fk) + 0.42 * fk;
    } else hemi.groundColor.set('#7a5a46');
    fillL.intensity = 2.3 * fk;
    fillL.target.position.set(cam.tx, cam.ty, cam.tz);
    fillL.position.copy(camera.position).sub(fillL.target.position).normalize();
    {
      // up and to the left of the camera
      const right = new V3().crossVectors(fillL.position, new V3(0, 1, 0)).normalize();
      fillL.position.addScaledVector(right, 0.7).add(new V3(0, 0.8, 0)).normalize().multiplyScalar(50).add(fillL.target.position);
    }
    domeU.uFill.value = fk;
    domeU.uNight.value = st.night ?? fk;
    // the dust near the ground: a fog thinning with height (visibility < 1 km at the ground: MODEL)
    fog.density = 0.0024 * Math.exp(-Math.max(0, st.h + camera.position.y) / 2500);
    fog.color.set('#8a6a52').lerp(new THREE.Color('#2a2c3c'), fk).multiplyScalar(st.fogMul ?? 1);
    // the site plate, offset to its place under the craft
    const so = st.siteOff ?? new V3(0, -st.h, 0);
    site.position.copy(so);
    site.visible = st.h < 3000 && Math.hypot(so.x, so.z) < 3000;
    if (st.dustPos) dust.position.copy(st.dustPos);
    else dust.position.set(0, 0, 0);
    dustMat.uniforms.uT.value = st.dustT ?? 0;
    dustMat.uniforms.uK.value = st.dustK ?? 0;
    dust.visible = (st.dustK ?? 0) > 0.001;
    plateMat.color.setScalar(1);
    aimSun(cam.tx, cam.ty, cam.tz, st.shadowExt ?? 6);
    const sec = (st.section ?? 0) > 0.001;
    gtao.enabled = aoAllowed && st.ao !== false && !sec && st.h < 50;
    bloom.strength = st.bloomK ?? 0.25;
    composer.render();
  };
  const pv = new V3();
  const project = (x, y, z) => {
    pv.set(x, y, z).project(camera);
    if (pv.z > 1) return null;
    return [(pv.x * 0.5 + 0.5) * size.w, (-pv.y * 0.5 + 0.5) * size.h];
  };
  const setQuality = ({samples, ao, shadow}) => {
    if (samples !== undefined)
      for (const t of [composer.renderTarget1, composer.renderTarget2]) {
        t.samples = samples;
        t.dispose();
      }
    if (ao !== undefined) aoAllowed = ao;
    if (shadow !== undefined) {
      sun.shadow.mapSize.set(shadow, shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };
  return {renderer, scene, camera, craft, site, pivot, composer, gtao, sun, resize, frame, project, size, setQuality, sunDir};
}
