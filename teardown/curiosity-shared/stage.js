// Curiosity's stage: Mars from the cruise stage's separation in to the ground in Gale crater, 6 August 2012, 15:36 local
// time (Mars Pathfinder's stage, forked). One world frame centred on the craft (or the rover's ground point): x = east,
// y = up, z = south. The planet ray-cast in the dome (Mars 3's shader): the albedo map (Solar System Scope, CC BY 4.0),
// a dusty late-winter air (optical depth 0.6, 11 km scale height: MODEL), the Sun from the subsolar point at touchdown
// (declination +12.1°, 54° west of the meridian: 33.7° high at azimuth 288° [D]). Near the ground: a 45 km plate of
// Gale's floor (Aeolis Palus) with the dark Bagnold dunes and the layered mound of Mount Sharp to the south (base 6 km
// away, ~5 km high [S]; its outline MODEL), the crater rim on the north horizon (MODEL height), gravel and cobbles
// (density MODEL); the props of the surface scenes: the John Klein slab (the drill, sol 182) and the rock Coronation
// (ChemCam's first target, sol 13): sizes and places MODEL; the dust of the engines' blast and of the descent stage's
// impact ~650 m away.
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
export const AIR = {tau0: 0.6, Hs: 11000};
/** body-frame unit vector (x lon 0, y lon 90 E, z north) */
export const bodyDir = (lat, lonE) => new V3(Math.cos(lat * D2R) * Math.cos(lonE * D2R), Math.cos(lat * D2R) * Math.sin(lonE * D2R), Math.sin(lat * D2R));
export const SITE_B = bodyDir(SITE.lat, SITE.lonE);
// the subsolar point at touchdown: declination +12.1°, hour angle +54° (LTST 15:36) [D]
export const SUN_B = bodyDir(12.1, SITE.lonE - 54);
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
/** the world -> body rotation at body point nb (the world is the local frame: x east, y up, z south) */
export function worldToBody(nb) {
  const {east, north, up} = localFrame(nb);
  return new THREE.Matrix3().set(east.x, up.x, -north.x, east.y, up.y, -north.y, east.z, up.z, -north.z);
}
/** a world vector for azimuth A (deg from north) and elevation e */
export const dirAzEl = (A, e) => new V3(Math.sin(A * D2R) * Math.cos(e * D2R), Math.sin(e * D2R), -Math.cos(A * D2R) * Math.cos(e * D2R));

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
export const MARS_GLSL = /* glsl */ `
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float nw(vec3 p, float s){ return n3(mod(p / s, 4096.0)); }
  float detail(vec3 p, float fp){
    float a = 1.0, s = 30000.0, w = 0.22;
    for (int i = 0; i < 7; i++){
      float k = clamp(s / (fp * 6.0) - 1.0, 0.0, 1.0);
      a *= 1.0 + w * k * (nw(p, s) - 0.5) * 2.0;
      s *= 0.28; w *= 0.85;
    }
    return a;
  }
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
  uniform sampler2D uMap; uniform float uTau0; uniform float uHs; uniform float uPix; uniform float uHc;
  varying vec3 vD;
  ${MARS_GLSL}
  vec3 skyCol(vec3 d, float tauRay){
    float ang = acos(clamp(dot(d, uSun), -1.0, 1.0));
    // forward-scattering dust: butterscotch away from the Sun, a whiter aureole around it, darker toward the zenith
    vec3 c = vec3(0.9, 0.64, 0.45) * (0.55 + 0.45 * smoothstep(-0.2, 0.6, dot(d, uSun)));
    c *= 1.0 - 0.18 * smoothstep(0.3, 1.0, d.y);
    c += vec3(0.95, 0.9, 0.84) * (1.0 * exp(-ang / 0.12) + 0.4 * exp(-ang / 0.45));
    return c * (1.0 - exp(-tauRay * 2.2)) * smoothstep(-0.25, 0.1, uSun.y) * 0.6;
  }
  void main(){
    vec3 d = normalize(vD);
    vec3 col = vec3(0.0);
    vec3 sp = d * 420.0; vec3 id = floor(sp); float r = h31(id);
    float spaceK = exp(-uHc / 9000.0);
    if (r > 0.965){ vec3 c0 = id + 0.5 + (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5) * 0.7; float dd = length(sp - c0);
      col += vec3(0.85, 0.9, 1.0) * exp(-dd * dd * 16.0) * pow((r - 0.965) / 0.035, 3.0) * 0.7 * (1.0 - spaceK); }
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
      vec3 T1 = normalize(cross(vec3(0.0, 0.0, 1.0), nb)); vec3 T2 = cross(nb, T1);
      vec2 g = vec2(dot(pm, T1), dot(pm, T2));
      vec2 gr = vec2(0.0); float S = 9000.0;
      for (int o = 0; o < 4; o++){ float w = clamp((S * 0.15) / (fp * 6.0) - 1.0, 0.0, 1.0); if (w > 0.0) gr += w * craters(mod(g, 4.0e5), S, float(o) * 7.3); S *= 0.22; }
      vec3 nr = normalize(nb - gr.x * T1 - gr.y * T2);
      vec3 n = transpose(uRot) * nr;
      float lon = atan(nb.y, nb.x);
      float lat = asin(clamp(nb.z, -1.0, 1.0));
      vec3 alb = texture2D(uMap, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).rgb * detail(pm, fp);
      alb = mix(vec3(dot(alb, vec3(0.3, 0.59, 0.11))), alb, 0.8);
      float mu0 = dot(n, uSun);
      float mu1 = max(dot(n, -d), 0.02);
      float Ts = exp(-0.55 * uTau0 / max(dot(n0, uSun), 0.08));
      float ls = 2.0 * max(mu0, 0.0) / (max(mu0, 0.0) + mu1 + 1e-3);
      vec3 lit = alb * uSunI * (mix(max(mu0, 0.0), ls * 0.5, 0.35) * Ts + 0.22 * smoothstep(-0.1, 0.25, dot(n0, uSun)));
      float hm = 0.5 * uHc;
      float tauNear = uTau0 * exp(-hm / uHs) * min(t, 3.0e5) / uHs;
      float tauCol = uTau0 * (1.0 - exp(-uHc / uHs)) / max(mu1, 0.05);
      float Tp = exp(-min(tauNear, tauCol));
      float day = smoothstep(-0.12, 0.3, dot(n0, uSun));
      col = lit * Tp + uSunI * skyCol(d, 8.0) * (1.0 - Tp) * 0.9 * mix(day, 1.0, exp(-uHc / 30000.0));
    } else {
      float L = length(uC);
      float hmin = b > 0.0 ? sqrt(max(L * L - b * b, 0.0)) - uR : uHc;
      float mu = max(d.y, 0.0);
      float tauRay = b > 0.0 ? uTau0 * exp(-max(hmin, 0.0) / uHs) * min(sqrt(3.14159 * uR / (2.0 * uHs)), 1.0 / max(mu, 0.03))
                             : uTau0 * exp(-uHc / uHs) / max(mu, 0.03);
      col += uSunI * skyCol(d, tauRay);
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

// ------------------------------------------------------------ Gale's floor
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const PLATE_R = 45000;
// Mount Sharp: a mound whose edge passes 6.1 km south of the landing site [S 5.5–6.6 km], ~5 km high [S]; its centre
// and outline MODEL. The crater rim: a ridge 77 km from Gale's centre (21 km E, 48 km S of the site [D]), ~2 km high
// on the north side (MODEL).
const SHARP = {x: 14000, z: 36000, R: 32500, H: 5000};
const RIM = {x: 21000, z: 48000, R: 77000, H: 2000, w: 5500};
export const sharpEdge = (x, z) => Math.hypot(x - SHARP.x, z - SHARP.z) - SHARP.R;
/** ground height (m) at site-local x (east), z (south), the planet's curvature included (so the plate meets the dome) */
/** the crater wall and its inner slope (the floor's rise toward the rim), zeroed at the landing site */
function rimH(x, z) {
  const dr = Math.hypot(x - RIM.x, z - RIM.z) - RIM.R;
  return RIM.H * Math.exp(-((dr / RIM.w) ** 2)) * (dr < 0 ? 1 : 0.8) + (dr < 0 ? 600 * Math.exp(dr / 9000) : 0);
}
const RIM_0 = rimH(0, 0);
export function groundH(x, z) {
  const r = Math.hypot(x, z);
  const k = Math.min(1, Math.max(0, (r - 6) / 30));
  const s = Math.sin(x * 0.019 + 1.3) * Math.cos(z * 0.015 - 0.4) * 0.5 + Math.sin(x * 0.07 + z * 0.05) * 0.18 + Math.sin(x * 0.31 - z * 0.27) * 0.04;
  // the floor tilts gently up toward the mountain and the rim (MODEL: tens of metres over kilometres)
  const tilt = 0.004 * Math.max(0, z) * Math.exp(-Math.max(0, z) / 9000) + 0.002 * Math.max(0, -z);
  const e = -sharpEdge(x, z);
  let mound = 0;
  if (e > 0) {
    const u = Math.min(1, e / SHARP.R);
    // a convex mound with terraces (the layered sediments), MODEL
    mound = SHARP.H * (1 - (1 - u) ** 2.2) * (1 + 0.04 * Math.sin(e / 700));
    mound += 60 * Math.sin(mound / 140) * Math.min(1, e / 1500);
  }
  const rim = rimH(x, z) - RIM_0;
  const dunes = e > -1800 && e < 200 ? 14 * Math.sin(x * 0.012 + z * 0.006) ** 2 * Math.min(1, (e + 1800) / 400) * Math.min(1, (200 - e) / 200) : 0;
  return (s * k + tilt * Math.min(1, r / 200) + mound + rim + dunes) - (x * x + z * z) / (2 * RM);
}
/** the vertex tint of the floor: the dark Bagnold band at the mountain's foot, the tan and orange layers on it */
function groundTint(x, z, h) {
  const e = -sharpEdge(x, z);
  let c = [1, 1, 1];
  if (e > -1800 && e < 250) {
    const k = Math.min(1, (e + 1800) / 500) * Math.min(1, (250 - e) / 250);
    c = [1 - 0.55 * k, 1 - 0.58 * k, 1 - 0.55 * k];
  }
  if (e > 0) {
    const hm = h + (x * x + z * z) / (2 * RM);
    const band = 0.5 + 0.5 * Math.sin(hm / 95);
    const k = Math.min(1, e / 800);
    const lo = [1.12, 0.98, 0.82];
    const hi = [1.28, 0.95, 0.68];
    c = c.map((v, i) => v * (1 - k) + k * (lo[i] + (hi[i] - lo[i]) * band) * (1 - 0.15 * Math.min(1, hm / 5000)));
  }
  return c;
}
function hasDOM() {
  return typeof document !== 'undefined';
}
/** gravel and fines: an albedo tile and a normal tile from one height field (1 tile = 1.6 m) */
function pebbleTextures() {
  if (!hasDOM()) return {};
  const N = 1024;
  const H = new Float32Array(N * N);
  const A = new Float32Array(N * N).fill(1);
  const r = rng(2012);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = 0.1 * Math.sin((x * 2 * Math.PI * 7) / N + Math.sin((y * 2 * Math.PI * 3) / N) * 1.4);
  // gravel: 2-15 mm, many; darker and greyer than the fines
  for (let i = 0; i < 5200; i++) {
    const cx = r() * N;
    const cy = r() * N;
    const rad = (1.6 + 11 * r() ** 3) * (N / 1600);
    const tone = 0.45 + 0.55 * r();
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
    const grey = v < 1 ? 0.12 : 0;
    d[i * 4] = Math.min(255, 255 * v * (0.98 - grey));
    d[i * 4 + 1] = Math.min(255, 255 * v * 0.95);
    d[i * 4 + 2] = Math.min(255, 255 * v * (0.9 + grey));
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
  const NR = 130;
  for (let i = 0; i <= NR; i++) rings.push(i === 0 ? 0 : 0.15 * Math.pow(PLATE_R / 0.15, i / NR));
  const seg = 360;
  const pos = [];
  const col = [];
  const idx = [];
  for (let i = 0; i < rings.length; i++)
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const x = Math.cos(a) * rings[i];
      const z = Math.sin(a) * rings[i];
      const h = groundH(x, z);
      pos.push(x, h, z);
      col.push(...groundTint(x, z, h));
    }
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j;
      const b = a + seg + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** a rock: a displaced icosahedron, flattened underneath */
export function rockGeometry(seed, detail = 3) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const r = rng(seed);
  const lobes = Array.from({length: 7}, () => [new V3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), 0.1 + 0.25 * r()]);
  const sx = 0.8 + 0.5 * r();
  const sz = 0.8 + 0.5 * r();
  const v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let k = 1;
    for (const [d, a] of lobes) k += a * Math.max(0, v.dot(d)) ** 3 - a * 0.3;
    k = Math.round(k * 7) / 7 * 0.45 + k * 0.55;
    v.multiplyScalar(k);
    v.x *= sx;
    v.z *= sz;
    v.y = v.y < 0 ? v.y * 0.35 : v.y * 0.7;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
/** the John Klein slab's top: pale grey mudstone, white calcium-sulphate veins, fractures, a skin of red dust */
function slabTexture() {
  if (!hasDOM()) return null;
  const N = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  const r = rng(182);
  g.fillStyle = '#a58a76';
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 9000; i++) {
    const k = 0.75 + 0.5 * r();
    g.fillStyle = `rgba(${(150 * k) | 0},${(122 * k) | 0},${(104 * k) | 0},0.25)`;
    g.fillRect(r() * N, r() * N, 2 + 6 * r(), 2 + 6 * r());
  }
  // fractures (dark) and veins (white)
  for (let i = 0; i < 26; i++) {
    const vein = i % 3 !== 0;
    g.strokeStyle = vein ? 'rgba(240,236,228,0.85)' : 'rgba(60,44,36,0.7)';
    g.lineWidth = vein ? 1.5 + 2.5 * r() : 2 + 2 * r();
    g.beginPath();
    let x = r() * N;
    let y = r() * N;
    g.moveTo(x, y);
    const a = r() * Math.PI;
    for (let s = 0; s < 14; s++) {
      x += Math.cos(a + (r() - 0.5) * 0.9) * 26;
      y += Math.sin(a + (r() - 0.5) * 0.9) * 26;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** engine-blast dust or the impact plume: soft sprites, a pure function of the time since it began */
function makeDust(seed, n, tint) {
  const geo = new THREE.BufferGeometry();
  const r = rng(seed);
  const sd = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) sd[i] = r();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(sd, 4));
  const mat = new THREE.ShaderMaterial({
    uniforms: {uT: {value: 0}, uK: {value: 0}, uWind: {value: new V3(1.2, 0, 0.5)}, uPx: {value: 900}, uR: {value: 1}, uUp: {value: 1}, uLife: {value: 6}},
    vertexShader: /* glsl */ `attribute vec4 seed; uniform float uT; uniform vec3 uWind; uniform float uPx; uniform float uR; uniform float uUp; uniform float uLife; varying float vA;
      void main(){
        float t = uT * (0.6 + 0.8 * seed.w);
        float a = seed.x * 6.2831853;
        float v0 = 3.0 + 9.0 * seed.y;
        float rr = (0.6 + v0 * (1.0 - exp(-t / 1.2)) * 1.2) * uR;
        float up = (0.25 + 2.2 * seed.z * (1.0 - exp(-t / 2.0))) * uUp;
        vec3 p = vec3(cos(a) * rr, up, sin(a) * rr) + uWind * t;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float size = (0.5 + 1.6 * seed.z) * (1.0 + t * 0.25) * uR;
        gl_PointSize = clamp(uPx * size / -mv.z, 1.0, 300.0);
        vA = exp(-t / uLife) * smoothstep(0.0, 0.3, t);
      }`,
    fragmentShader: /* glsl */ `uniform float uK; varying float vA;
      void main(){ vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; if (d > 1.0) discard;
        float a = (1.0 - d) * (1.0 - d) * vA * uK * 0.1;
        gl_FragColor = vec4(vec3(${tint.join(',')}) * a, a); }`,
    transparent: true,
    depthWrite: false,
  });
  mat.blending = THREE.CustomBlending;
  mat.blendSrc = THREE.OneFactor;
  mat.blendDst = THREE.OneMinusSrcAlphaFactor;
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.noAO = true;
  return {pts, mat};
}

export function createMSLStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2('#b48a68', 0);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.03, 120000);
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
  const SUN_I = 4.8;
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
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(60000, 64, 32), new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: domeU, side: THREE.BackSide, depthWrite: false, fog: false}));
  dome.renderOrder = -10;
  dome.userData.noAO = true;
  dome.frustumCulled = false;
  scene.add(dome);

  const sun = new THREE.DirectionalLight('#fff1df', SUN_I);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 3;
  sun.shadow.blurSamples = 12;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#d8b89c', '#7a5a46', 0.6);
  scene.add(hemi);
  {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#c9a88c');
    const g = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({color: new THREE.Color('#74503a'), side: THREE.BackSide}));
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
    const e = Math.min(400, Math.max(2.5, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(600, e * 10)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(cx, cy, cz);
    sun.position.copy(sunDir).multiplyScalar(Math.max(300, e * 4)).add(sun.target.position);
    stabilize(sun);
  };

  // ------------------------------------------------------------ the site: plate, rocks, props, dust
  const site = new THREE.Group();
  scene.add(site);
  const tex = pebbleTextures();
  const plateU = {uSiteB: {value: SITE_B.clone().multiplyScalar(RM)}, uRotS: {value: worldToBody(SITE_B)}, uMapC: {value: new THREE.Color('#9c785a')}};
  const plateMat = new THREE.MeshStandardMaterial({name: 'Aeolis Palus (gravel, fines: MODEL)', color: 0xffffff, vertexColors: true, roughness: 0.95, metalness: 0, map: tex.alb ?? null, normalMap: tex.nrm ?? null, normalScale: new THREE.Vector2(0.9, 0.9)});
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
        float drift = (n3(vec3(vSite.xz / 6.0, 1.7)) - 0.5) * 0.3 + (n3(vec3(vSite.xz / 1.3, 4.1)) - 0.5) * 0.16;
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
  plate.name = 'Gale crater floor';
  site.add(plate);
  // gravel and cobbles (MODEL density: a flat gravelly plain, few big rocks)
  const rockMat = new THREE.MeshStandardMaterial({name: 'Rock (basaltic, dusty)', color: 0xffffff, roughness: 0.88, metalness: 0});
  {
    const r = rng(2012);
    const shapes = [11, 23, 37, 51].map((s) => rockGeometry(s));
    const per = shapes.map(() => []);
    const place = (n, r0, r1, s0, s1, pw) => {
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2;
        const rr = Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * r());
        const x = Math.cos(a) * rr;
        const z = Math.sin(a) * rr;
        // keep the rover's footprint clear, and the props
        if (Math.abs(x) < 2.0 && z > -2.2 && z < 3.6) continue;
        const s = s0 + (s1 - s0) * r() ** pw;
        per[i % 4].push([x, z, s, r() * Math.PI * 2, 0.6 + 0.6 * r()]);
      }
    };
    place(1300, 0, 30, 0.02, 0.22, 3);
    place(500, 30, 200, 0.05, 0.45, 3);
    place(160, 200, 1500, 0.2, 1.1, 3);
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
        col.setRGB(0.4 * tone, 0.3 * tone, 0.25 * tone);
        im.setColorAt(i, col);
      });
      im.castShadow = true;
      im.receiveShadow = true;
      im.name = 'Rocks';
      site.add(im);
    });
  }

  // ------------------------------------------------------------ props: the John Klein slab and the drill hole
  const JK = {x: -0.42, z: 1.9, top: 0.05, w: 1.5, d: 1.1, h: 0.16};
  const cutPlane = new THREE.Plane(new V3(1, 0, 0), -JK.x); // keeps x >= the hole's axis (the camera looks from −x)
  const slabG = new THREE.Group();
  slabG.name = 'John Klein (Yellowknife Bay mudstone)';
  site.add(slabG);
  const slabMat = new THREE.MeshStandardMaterial({name: 'Mudstone slab', color: 0xffffff, map: slabTexture(), roughness: 0.9});
  const slab = new THREE.Mesh(new THREE.BoxGeometry(JK.w, JK.h, JK.d), slabMat);
  slab.position.set(JK.x, JK.top - JK.h / 2, JK.z);
  slab.castShadow = slab.receiveShadow = true;
  slabG.add(slab);
  // the section's face: grey rock under the red dust skin, a thin dust rind on top
  const faceMat = new THREE.MeshStandardMaterial({name: 'Mudstone (cut face)', color: '#8d8680', roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(JK.d, JK.h).rotateY(-Math.PI / 2), faceMat);
  face.position.set(JK.x, JK.top - JK.h / 2, JK.z);
  slabG.add(face);
  const rind = new THREE.Mesh(new THREE.PlaneGeometry(JK.d, 0.006).rotateY(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#b06a44', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}));
  rind.position.set(JK.x - 0.0005, JK.top - 0.003, JK.z);
  slabG.add(rind);
  // the hole in section: a dark slot Ø 1.6 cm as deep as the bit has gone
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.016, 1).rotateY(-Math.PI / 2).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({color: '#2a2522', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3}));
  slot.position.set(JK.x - 0.001, JK.top, JK.z);
  slabG.add(slot);
  // the tailings: grey powder in a ring round the hole (grey, not red: the rock under the dust [S photos])
  const tailMat = new THREE.MeshStandardMaterial({name: 'Drill tailings (grey powder)', color: '#9a9590', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  const tail = new THREE.Mesh(new THREE.RingGeometry(0.008, 0.05, 40).rotateX(-Math.PI / 2), tailMat);
  tail.position.set(JK.x, JK.top + 0.0008, JK.z);
  slabG.add(tail);
  const holeMat = new THREE.MeshBasicMaterial({color: '#1d1a18', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3});
  const holeTop = new THREE.Mesh(new THREE.CircleGeometry(0.008, 24).rotateX(-Math.PI / 2), holeMat);
  holeTop.position.set(JK.x, JK.top + 0.0012, JK.z);
  slabG.add(holeTop);
  // powder climbing the auger: small grey grains on a helix (MINH HỌA)
  const powder = (() => {
    const n = 220;
    const r = rng(64);
    const sd = new Float32Array(n * 2);
    for (let i = 0; i < n * 2; i++) sd[i] = r();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('seed', new THREE.BufferAttribute(sd, 2));
    const mat = new THREE.ShaderMaterial({
      uniforms: {uT: {value: 0}, uDepth: {value: 0}, uK: {value: 0}, uPx: {value: 900}},
      vertexShader: /* glsl */ `attribute vec2 seed; uniform float uT; uniform float uDepth; uniform float uPx; varying float vA;
        void main(){
          float u = fract(seed.x + uT * 0.6);
          float y = -uDepth * (1.0 - u) + 0.012 * u;
          float a = seed.y * 6.2831853 + u * 18.0;
          vec3 p = vec3(cos(a) * 0.0095, y, sin(a) * 0.0095);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uPx * 0.0022 / -mv.z, 1.0, 12.0);
          vA = step(0.001, uDepth);
        }`,
      fragmentShader: /* glsl */ `uniform float uK; varying float vA; void main(){ vec2 q = gl_PointCoord - 0.5; if (dot(q, q) > 0.25) discard; gl_FragColor = vec4(vec3(0.62, 0.6, 0.57), vA * uK); }`,
      transparent: true,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.userData.noAO = true;
    pts.position.set(JK.x, JK.top, JK.z);
    slabG.add(pts);
    return {pts, mat};
  })();

  // ------------------------------------------------------------ props: Coronation and ChemCam's spark
  const CORO = {x: -1.25, z: 2.9, s: 0.09};
  const coroG = new THREE.Group();
  coroG.name = 'Coronation (ChemCam target N165)';
  site.add(coroG);
  const coroMat = new THREE.MeshStandardMaterial({name: 'Coronation (dark, fine-grained)', color: '#4a3a32', roughness: 0.7});
  const coro = new THREE.Mesh(rockGeometry(165, 4), coroMat);
  coro.scale.set(CORO.s, CORO.s * 0.9, CORO.s);
  coro.position.set(CORO.x, CORO.s * 0.5, CORO.z);
  coro.castShadow = coro.receiveShadow = true;
  coroG.add(coro);
  const sparkMat = new THREE.SpriteMaterial({color: new THREE.Color(1.0, 0.95, 1.0).multiplyScalar(3.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false});
  {
    const c = document.createElement?.('canvas');
    if (c) {
      c.width = c.height = 128;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.18, 'rgba(210,225,255,0.9)');
      gr.addColorStop(0.5, 'rgba(150,170,255,0.25)');
      gr.addColorStop(1, 'rgba(120,140,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
      sparkMat.map = new THREE.CanvasTexture(c);
    }
  }
  const spark = new THREE.Sprite(sparkMat);
  spark.userData.noAO = true;
  coroG.add(spark);
  const sparkL = new THREE.PointLight('#c8d4ff', 0, 1.2, 2);
  coroG.add(sparkL);
  // the beam: 1,067 nm is invisible; drawn as a faint line, MINH HỌA
  const beamMat = new THREE.LineDashedMaterial({color: '#ff6a5a', dashSize: 0.05, gapSize: 0.035, transparent: true, opacity: 0, depthWrite: false});
  const beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(), new V3(0, 1, 0)]), beamMat);
  beam.frustumCulled = false;
  beam.userData.noAO = true;
  site.add(beam);
  // the pits the shots leave: a dark spot that grows with the count
  const pit = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({color: '#1c1512', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}));
  coroG.add(pit);
  /** the spot on Coronation the laser hits (site frame) */
  const CORO_SPOT = new V3(CORO.x + 0.06, CORO.s * 0.62, CORO.z - 0.05);

  // dust: the engines' blast (round the rover) and the descent stage's impact plume
  const dust = makeDust(4242, 800, [0.74, 0.52, 0.37]);
  site.add(dust.pts);
  const plume = makeDust(650, 700, [0.68, 0.48, 0.34]);
  site.add(plume.pts);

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
    const px = (h * pr) / (2 * Math.tan((camera.fov * D2R) / 2));
    for (const m of [dust.mat, plume.mat, powder.mat]) m.uniforms.uPx.value = px;
  };
  let aoAllowed = true;
  const C = new V3();
  const wp = new V3();
  /**
   * st: craft state (craft.update) + {h (m, the craft's altitude), sub (body unit vector under the craft),
   *     siteOff (world position of the site's origin), dustT, dustK, dustPos, plumeT, plumeK, plumePos, shadowExt,
   *     props {slab, cut, depth, powder, coro, laser {aim, flash, shot}}}
   * cam: {tx, ty, tz, az, el (rad), d, fov, sx, sy}
   */
  const frame = (st, cam) => {
    const R = worldToBody(st.sub);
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
    const so = st.siteOff ?? new V3(0, -st.h, 0);
    // the planet's centre, relative to the camera: under the site's origin
    C.set(so.x, so.y - RM, so.z).sub(camera.position);
    domeU.uC.value.copy(C);
    domeU.uCc.value = C.lengthSq() - RM * RM;
    domeU.uRot.value.copy(R);
    domeU.uSun.value.copy(sunDir);
    const hc = Math.max(1, camera.position.y - so.y);
    domeU.uHc.value = hc;
    domeU.uPix.value = (camera.fov * D2R) / size.h;
    const col = AIR.tau0 * Math.exp(-Math.max(0, st.h) / AIR.Hs);
    const Ts = Math.exp((-0.55 * col) / Math.max(sunDir.y, 0.1));
    sun.intensity = SUN_I * Ts * (st.sunGain ?? 1);
    hemi.intensity = (0.15 + 0.75 * (1 - Math.exp(-col * 3))) * (st.hemiMul ?? 1);
    hemi.color.set('#d8b89c').lerp(new THREE.Color('#4a3a33'), Math.exp(-col * 4));
    scene.environmentIntensity = (0.25 + 0.35 * (1 - Math.exp(-col * 3))) * (st.envMul ?? 1);
    // the dusty air near the ground: a haze thinning with height (MODEL: tens of km of visibility)
    // Gale haze (tau ~0.6): Mount Sharp, 36 km off, reads pale and layered, as in the Mastcam views
    fog.density = 3.0e-5 * Math.exp(-hc / 11000);
    site.position.copy(so);
    site.visible = st.h < 3000 && Math.hypot(so.x, so.z) < 6000;
    // the dust
    if (st.dustPos) dust.pts.position.copy(st.dustPos);
    else dust.pts.position.set(0, 0, 0);
    dust.mat.uniforms.uT.value = st.dustT ?? 0;
    dust.mat.uniforms.uK.value = st.dustK ?? 0;
    dust.mat.uniforms.uR.value = st.dustR ?? 2;
    dust.mat.uniforms.uUp.value = 1.5;
    dust.pts.visible = (st.dustK ?? 0) > 0.001;
    if (st.plumePos) plume.pts.position.copy(st.plumePos);
    plume.mat.uniforms.uT.value = st.plumeT ?? 0;
    plume.mat.uniforms.uK.value = st.plumeK ?? 0;
    plume.mat.uniforms.uR.value = 6;
    plume.mat.uniforms.uUp.value = 12;
    plume.mat.uniforms.uLife.value = 14;
    plume.pts.visible = (st.plumeK ?? 0) > 0.001;
    // the props
    const pr = st.props ?? {};
    slabG.visible = !!pr.slab;
    if (pr.slab) {
      const cut = (pr.cut ?? 0) > 0.001;
      cutPlane.constant = -JK.x + (1 - (pr.cut ?? 0)) * 1.2;
      const off = (1 - (pr.cut ?? 0)) * 1.2;
      for (const m of [slabMat, tailMat, holeMat]) m.clippingPlanes = cut ? [cutPlane] : [];
      face.visible = rind.visible = cut && off < JK.w / 2 - 0.01;
      face.position.x = JK.x - off;
      rind.position.x = face.position.x - 0.0005;
      slot.position.x = face.position.x - 0.001;
      const depth = pr.depth ?? 0;
      slot.scale.y = Math.max(0.0001, depth);
      slot.visible = cut && off < 0.01 && depth > 0.0005;
      const pk = pr.powder ?? 0;
      tail.visible = pk > 0.01;
      tail.scale.setScalar(0.35 + 0.65 * pk);
      holeTop.visible = depth > 0.004 || (pr.holeOpen ?? false);
      powder.mat.uniforms.uDepth.value = pr.drilling ? depth : 0;
      powder.mat.uniforms.uT.value = st.clock ?? 0;
      powder.mat.uniforms.uK.value = pr.drilling ? 0.9 : 0;
      powder.pts.visible = !!pr.drilling && depth > 0.001;
    }
    coroG.visible = !!pr.coro;
    const L = pr.laser;
    if (pr.coro && L) {
      spark.position.copy(CORO_SPOT);
      spark.scale.setScalar(0.02 + 0.07 * L.flash);
      sparkMat.opacity = L.flash;
      spark.visible = L.flash > 0.01;
      sparkL.position.copy(CORO_SPOT);
      sparkL.intensity = 1.2 * L.flash;
      pit.position.copy(CORO_SPOT).addScaledVector(new V3(-0.6, 0.5, 0.6).normalize(), 0.004);
      pit.lookAt(pit.position.clone().add(new V3(-0.6, 0.5, 0.6)));
      pit.scale.setScalar(0.0025 + 0.004 * Math.min(1, L.shot / 30));
      pit.material.opacity = L.shot > 0 ? 0.85 : 0;
      // the beam from ChemCam's aperture (world) to the spot (site frame)
      const a = craft.anchors.chemcam;
      if (a && L.beam > 0.01) {
        a.getWorldPosition(wp);
        site.worldToLocal(wp);
        const pos = beam.geometry.attributes.position;
        pos.setXYZ(0, wp.x, wp.y, wp.z);
        pos.setXYZ(1, CORO_SPOT.x, CORO_SPOT.y, CORO_SPOT.z);
        pos.needsUpdate = true;
        beam.computeLineDistances();
        beamMat.opacity = 0.55 * L.beam;
        beam.visible = true;
      } else beam.visible = false;
    } else {
      spark.visible = false;
      sparkL.intensity = 0;
      beam.visible = false;
    }
    aimSun(cam.tx, cam.ty, cam.tz, st.shadowExt ?? 6);
    const sec = (st.section ?? 0) > 0.001;
    gtao.enabled = aoAllowed && st.ao !== false && !sec && st.h < 50 && !(pr.cut > 0.001);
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
  // anchors on the props (site frame), for the labels
  const propAnchors = {};
  {
    const mk = (k, parent, x, y, z) => {
      const o = new THREE.Object3D();
      o.position.set(x, y, z);
      parent.add(o);
      propAnchors[k] = o;
    };
    mk('hole', slabG, JK.x, JK.top - 0.03, JK.z);
    mk('slab', slabG, JK.x - 0.3, JK.top, JK.z + 0.3);
    mk('coro', coroG, CORO.x - 0.04, CORO.s * 0.9, CORO.z + 0.02);
  }
  return {renderer, scene, camera, craft, site, pivot, composer, gtao, sun, resize, frame, project, size, setQuality, sunDir, propAnchors, JK, CORO, CORO_SPOT};
}
