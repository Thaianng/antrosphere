// The Viking 1 Orbiter's stage: Mars from 50,000 km out to 1,500 km, 1976-77. One world frame centred on the craft:
// x = east, y = up (the local vertical under the craft's sub-point `sub`), z = south; the planet ray-cast in the dome
// (Mars 3's shader, clear air: optical depth 0.5 (MODEL, Viking's landers measured ~0.3-0.6 in summer), the albedo map
// Solar System Scope, CC BY 4.0), the Sun from the subsolar point the film gives. On top:
//  - the camera's footprints laid on the ground (uFoot: frame size, grid; taken in order: MINH HỌA of real frame sizes);
//  - orbit ellipses as wide lines (MINH HỌA: the shapes are sourced, their body-fixed longitudes are MODEL), dimmed
//    where Mars hides them; markers that keep their pixel size; the UHF link line;
//  - Phobos (27 x 22 x 18 km, Stickney 9 km [S]; the relief is procedural, MODEL).
// The dome follows the camera, so views from 100,000 km out work; near/far follow the view (st.near / st.far).
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {Line2} from 'three/addons/lines/Line2.js';
import {LineGeometry} from 'three/addons/lines/LineGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
import {buildCraft} from './craft.js';
import MARS_URL from '../mariner4-shared/mars-map.js';
import {RM} from './mission.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const AIR = {tau0: 0.5, Hs: 11000};
export const STORM = 0.0;
/** body-frame unit vector (x lon 0, y lon 90 E, z north) */
export const bodyDir = (lat, lonE) => new V3(Math.cos(lat * D2R) * Math.cos(lonE * D2R), Math.cos(lat * D2R) * Math.sin(lonE * D2R), Math.sin(lat * D2R));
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
  uniform sampler2D uMap; uniform float uTau0; uniform float uHs; uniform float uPix; uniform float uHc; uniform vec2 uG; uniform float uStorm;
  uniform vec3 uFC; uniform vec3 uFE; uniform vec3 uFN; uniform vec4 uFoot; uniform float uFK; uniform float uFA; uniform vec3 uFCol;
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
      // the camera's footprints (frames 40 x 44 km from 1,500 km [S]) laid on the ground in a grid, taken in order
      if (uFA > 0.001 && dot(nb, uFC) > 0.95){
        float ex = dot(nb, uFE) * uR; float ny = dot(nb, uFN) * uR;
        float gx = ex / uFoot.x + 0.5 * uFoot.z; float gy = ny / uFoot.y + 0.5 * uFoot.w;
        if (gx >= 0.0 && gy >= 0.0 && gx < uFoot.z && gy < uFoot.w){
          float row = floor(gy); float cc = floor(gx);
          float idx = row * uFoot.z + (mod(row, 2.0) > 0.5 ? uFoot.z - 1.0 - cc : cc);
          float on = clamp(uFK - idx, 0.0, 1.0);
          vec2 fr = fract(vec2(gx, gy)); vec2 em = min(fr, 1.0 - fr) * uFoot.xy;
          float edge = 1.0 - smoothstep(1.2 * fp, 2.6 * fp, min(em.x, em.y));
          col = mix(col, col * 1.18 + uFCol * 0.04, 0.6 * on * uFA);
          col = mix(col, uFCol * uSunI * 0.35, edge * on * uFA * 0.95);
        }
      }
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

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** Phobos: an ellipsoid 13.0 x 11.4 x 9.1 km (radii [S]) with craters (Stickney 9 km at the +x end [S]; the rest MODEL) */
function phobosGeometry() {
  const geo = new THREE.SphereGeometry(1, 220, 150);
  const p = geo.attributes.position;
  const r = rng(1877);
  const cr = [{d: new V3(1, 0.05, 0.1).normalize(), R: 0.36, D: 0.12}];
  for (let i = 0; i < 260; i++) {
    const d = new V3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
    const R = 0.015 + 0.17 * r() ** 3.2;
    cr.push({d, R, D: R * (0.18 + 0.1 * r())});
  }
  const v = new V3();
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let h = 0;
    let dark = 0;
    for (const c of cr) {
      const a = Math.acos(Math.min(1, v.dot(c.d)));
      if (a > 2 * c.R) continue;
      const q = a / c.R;
      if (q < 1) h -= c.D * (1 - q * q);
      else h += c.D * 0.25 * Math.exp(-((q - 1) * (q - 1)) / 0.08);
      if (q < 1.1) dark += 0.12 * (1 - q / 1.1);
    }
    // grooves: shallow parallel troughs (MODEL)
    const gk = Math.max(0, v.x + 0.2) * (0.5 + 0.5 * Math.sin(v.z * 7 + v.x * 3));
    h -= 0.0035 * gk * Math.max(0, Math.sin(v.y * 38 + 2.5 * Math.sin(v.z * 4.0))) ** 8;
    const n = 1 + h + 0.02 * (Math.sin(v.x * 7.1 + v.y * 3.3) + Math.sin(v.z * 5.7 - v.x * 2.1));
    p.setXYZ(i, v.x * 13.0e3 * n, v.y * 11.4e3 * n, v.z * 9.1e3 * n);
    const t = 0.9 + 0.2 * r() - dark;
    col[i * 3] = 0.2 * t;
    col[i * 3 + 1] = 0.185 * t;
    col[i * 3 + 2] = 0.175 * t;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createVOStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.5;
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
    uFC: {value: new V3(1, 0, 0)},
    uFE: {value: new V3(0, 1, 0)},
    uFN: {value: new V3(0, 0, 1)},
    uFoot: {value: new THREE.Vector4(40e3, 44e3, 1, 1)},
    uFK: {value: 0},
    uFA: {value: 0},
    uFCol: {value: new THREE.Color('#ff7a45')},
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 64, 32), new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: domeU, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false}));
  dome.renderOrder = -10;
  dome.userData.noAO = true;
  dome.frustumCulled = false;
  scene.add(dome);

  // lights: the Sun, Mars's red bounce from below, a dark sky
  const sun = new THREE.DirectionalLight('#fff3e4', SUN_I);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 3;
  sun.shadow.blurSamples = 12;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#1a1c22', '#8a5a40', 0.35);
  scene.add(hemi);
  {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#07080b');
    const g = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), new THREE.MeshBasicMaterial({color: new THREE.Color('#7a4a32'), side: THREE.BackSide}));
    env.add(g);
    const s = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 8), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff4e2').multiplyScalar(14)}));
    s.position.set(-15, 18, -8);
    env.add(s);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.02).texture;
    scene.environmentIntensity = 0.6;
    pm.dispose();
  }
  const sunDir = new V3(0, 1, 0);
  const aimSun = (cx, cy, cz, ext) => {
    const e = Math.min(300, Math.max(2.5, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(600, e * 10)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(cx, cy, cz);
    sun.position.copy(sunDir).multiplyScalar(Math.max(300, e * 4)).add(sun.target.position);
    sun.shadow.camera.updateMatrixWorld();
  };

  // ------------------------------------------------------------ the craft
  const craft = buildCraft();
  const pivot = new THREE.Group();
  pivot.add(craft.root);
  scene.add(pivot);

  // ------------------------------------------------------------ Phobos
  const phobos = new THREE.Mesh(phobosGeometry(), new THREE.MeshStandardMaterial({name: 'Phobos regolith (MODEL)', color: 0xffffff, vertexColors: true, roughness: 1, metalness: 0}));
  phobos.visible = false;
  phobos.userData.noAO = true;
  phobos.frustumCulled = false;
  scene.add(phobos);

  // ------------------------------------------------------------ lines and markers
  const size = {w: 1600, h: 900};
  const lines = [];
  const lineCache = new Map();
  const getLine = (i) => {
    if (!lines[i]) {
      const mat = new LineMaterial({color: 0xffffff, linewidth: 2.2, vertexColors: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, worldUnits: false});
      const l = new Line2(new LineGeometry(), mat);
      l.renderOrder = 5;
      l.frustumCulled = false;
      l.userData.noAO = true;
      scene.add(l);
      lines[i] = l;
    }
    return lines[i];
  };
  const markGeo = new THREE.BufferGeometry();
  const MK = 8;
  markGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(MK * 3), 3));
  markGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(MK * 3), 3));
  markGeo.setAttribute('size', new THREE.Float32BufferAttribute(new Float32Array(MK), 1));
  const markMat = new THREE.ShaderMaterial({
    uniforms: {uPr: {value: 1}},
    vertexShader: /* glsl */ `attribute vec3 color; attribute float size; uniform float uPr; varying vec3 vC;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = size * uPr; }`,
    fragmentShader: /* glsl */ `varying vec3 vC;
      void main(){ vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0; if (r > 1.0) discard;
        float ring = smoothstep(0.62, 0.7, r) * (1.0 - smoothstep(0.9, 1.0, r));
        float core = 1.0 - smoothstep(0.5, 0.6, r);
        gl_FragColor = vec4(mix(vec3(1.0), vC, core) * (core + ring), core + ring); }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const marks = new THREE.Points(markGeo, markMat);
  marks.frustumCulled = false;
  marks.renderOrder = 6;
  marks.userData.noAO = true;
  scene.add(marks);
  // world anchors the console can label (periapsis, apoapsis, markers)
  const anchors = {};
  const anchor = (k) => anchors[k] ?? (anchors[k] = new THREE.Object3D());

  const C = new V3();
  const MC = new V3();
  const tmp = new V3();
  const col = new THREE.Color();
  /** is world point P hidden behind Mars (centre MC) from the camera? */
  const hidden = (P) => {
    const o = camera.position;
    tmp.copy(P).sub(o);
    const L = tmp.length();
    tmp.divideScalar(L);
    const oc = C.copy(MC).sub(o);
    const b = oc.dot(tmp);
    const c2 = oc.lengthSq() - b * b;
    if (c2 > RM * RM || b < 0) return false;
    const t0 = b - Math.sqrt(RM * RM - c2);
    return t0 < L - 1;
  };

  const resize = (w, h, pr) => {
    size.w = w;
    size.h = h;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    markMat.uniforms.uPr.value = pr;
    for (const l of lines) l?.material.resolution.set(w * pr, h * pr);
    size.pr = pr;
  };
  let aoAllowed = true;
  /**
   * st: craft state (craft.update) + {h (m, the craft's altitude), sub (body unit vector under the craft), sunDir?,
   *     foot {c, e, n (body unit vectors), w, h, cols, rows, k, a}, lines [{key, pts (world, flat), color, a, width}],
   *     marks [{p (world V3), color, size, key}], phobos {p, q}, hideCraft, near, far, ao}
   * cam: {tx, ty, tz, az, el (rad), d, fov, sx, sy, up?}
   */
  const frame = (st, cam) => {
    const R = worldToBody(st.sub, YAW);
    const Rt = R.clone().transpose();
    if (st.sunB) sunDir.copy(st.sunB).applyMatrix3(Rt).normalize();
    if (st.sunDir) sunDir.copy(st.sunDir).normalize();
    craft.update(st);
    craft.root.visible = !st.hideCraft;
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    if (cam.up) camera.up.copy(cam.up);
    else camera.up.set(0, 1, 0);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    const fov = cam.fov ?? 30;
    const near = st.near ?? 0.05;
    const far = st.far ?? 60000;
    if (camera.fov !== fov || camera.near !== near || camera.far !== far) {
      camera.fov = fov;
      camera.near = near;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    dome.scale.setScalar(far * 0.5);
    // the planet's centre, relative to the camera
    MC.set(0, -(RM + st.h), 0);
    C.copy(MC).sub(camera.position);
    domeU.uC.value.copy(C);
    domeU.uCc.value = C.lengthSq() - RM * RM;
    domeU.uRot.value.copy(R);
    domeU.uSun.value.copy(sunDir);
    domeU.uHc.value = Math.max(1, C.length() - RM);
    domeU.uPix.value = (camera.fov * D2R) / size.h;
    const f = st.foot;
    domeU.uFA.value = f ? f.a : 0;
    if (f) {
      domeU.uFC.value.copy(f.c);
      domeU.uFE.value.copy(f.e);
      domeU.uFN.value.copy(f.n);
      domeU.uFoot.value.set(f.w, f.h, f.cols, f.rows);
      domeU.uFK.value = f.k;
    }
    sun.intensity = SUN_I * (st.sunGain ?? 1);
    hemi.intensity = 0.35 * (st.hemiMul ?? 1);
    scene.environmentIntensity = 0.6 * (st.envMul ?? 1);
    // lines
    const L = st.lines ?? [];
    for (let i = 0; i < Math.max(L.length, lines.length); i++) {
      const spec = L[i];
      if (!spec) {
        if (lines[i]) lines[i].visible = false;
        continue;
      }
      const l = getLine(i);
      l.visible = spec.a > 0.002;
      if (!l.visible) continue;
      if (lineCache.get(i) !== spec.key) {
        l.geometry.dispose();
        l.geometry = new LineGeometry();
        l.geometry.setPositions(spec.pts);
        l.geometry.setColors(new Float32Array(spec.pts.length));
        lineCache.set(i, spec.key);
        l.material.resolution.set(size.w * (size.pr ?? 1), size.h * (size.pr ?? 1));
      }
      // colour per vertex, dimmed where Mars hides the line
      const cs = l.geometry.attributes.instanceColorStart;
      const ce = l.geometry.attributes.instanceColorEnd;
      col.set(spec.color);
      const n = spec.pts.length / 3;
      const vis = new Float32Array(n);
      for (let k = 0; k < n; k++) {
        tmp.set(spec.pts[k * 3], spec.pts[k * 3 + 1], spec.pts[k * 3 + 2]);
        vis[k] = hidden(tmp) ? 0.22 : 1;
      }
      const buf = cs.data.array;
      for (let k = 0; k < n - 1; k++) {
        const a0 = vis[k];
        const a1 = vis[k + 1];
        buf[k * 6] = col.r * a0;
        buf[k * 6 + 1] = col.g * a0;
        buf[k * 6 + 2] = col.b * a0;
        buf[k * 6 + 3] = col.r * a1;
        buf[k * 6 + 4] = col.g * a1;
        buf[k * 6 + 5] = col.b * a1;
      }
      cs.data.needsUpdate = true;
      void ce;
      l.material.opacity = spec.a;
      l.material.linewidth = spec.width ?? 2.2;
    }
    // markers
    const M = st.marks ?? [];
    const mp = markGeo.attributes.position;
    const mc = markGeo.attributes.color;
    const ms = markGeo.attributes.size;
    for (let i = 0; i < MK; i++) {
      const m = M[i];
      if (!m || hidden(m.p)) {
        ms.setX(i, 0);
        mp.setXYZ(i, 0, 0, 0);
        continue;
      }
      mp.setXYZ(i, m.p.x, m.p.y, m.p.z);
      col.set(m.color);
      mc.setXYZ(i, col.r, col.g, col.b);
      ms.setX(i, m.size ?? 14);
      if (m.key) anchor(m.key).position.copy(m.p);
    }
    mp.needsUpdate = mc.needsUpdate = ms.needsUpdate = true;
    for (const [k, p] of Object.entries(st.points ?? {})) anchor(k).position.copy(p);
    // Phobos
    phobos.visible = !!st.phobos;
    if (st.phobos) {
      phobos.position.copy(st.phobos.p);
      phobos.quaternion.copy(st.phobos.q);
    }
    aimSun(cam.tx, cam.ty, cam.tz, st.shadowExt ?? 8);
    const sec = (st.section ?? 0) > 0.001;
    gtao.enabled = aoAllowed && st.ao === true && !sec;
    bloom.strength = st.bloomK ?? 0.22;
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
  return {renderer, scene, camera, craft, pivot, composer, gtao, sun, resize, frame, project, size, setQuality, sunDir, anchors, hidden};
}
