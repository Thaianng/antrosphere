// The Demo-2 stage: three looks blended in one dome shader, all at real Sun positions (geo.js, GEOMETRY.md).
//  - studio: the pale room for the parts;
//  - air: a clear sky over the sea (30/05 at the Cape, 02/08 over the Gulf: both fair weather [S]), darkening with
//    height, a hazy horizon; the pad (crew access arm, FSS) at the origin of the Cape world, GO Navigator at the
//    origin of the Gulf world;
//  - space: black, stars, the Sun's disc, the Earth ray-cast below at the craft's altitude (NASA Blue Marble, May;
//    city lights; a blue limb), page axes = the local frame x along the track, y up, z right of travel.
// frame(st, cam): cam {tx, ty, tz (world, m), az, el (rad), d (m), roll, sx, sy, fov}; st below.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {makeSmoke} from '../titan-shared/exhaust.js';
import {buildSLC40, PAD} from '../../scripts/crafts/falcon-recovery.mjs';
import {buildVehicles, D, F} from './vehicle.js';
import {ascH, EV} from './flight.js';
import {localAxes} from './geo.js';
import NIGHT_URL from '../soyuz37-shared/earth-night.js';

const V3 = THREE.Vector3;
export const COL = {top: '#f3f4f4', bottom: '#d9dee2'};
export const RE = 6371e3;
/** the arm's floor: under the hatch of a Dragon on stage 2 (hatch centre 1.5 m up the capsule [M]) */
export const ARM_Y = PAD.vehicleY + F.fairing.base + D.trunk.H + D.hatch.y - 1.2;
export {PAD};

const DOME_VERT = `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const NOISE = `
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n3(p); p *= 2.03; a *= 0.5; } return s; }`;
const EARTH_FN = `
  uniform sampler2D uDay; uniform sampler2D uNight;
  vec3 earthCol(vec3 nb, vec3 nw, vec3 sun, vec3 V){
    float lon = atan(nb.y, nb.x);
    float lat = asin(clamp(nb.z, -1.0, 1.0));
    vec2 uv = vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5);
    vec3 day = texture2D(uDay, uv).rgb;
    vec3 night = texture2D(uNight, uv).rgb;
    float mu0 = dot(nw, sun);
    float lit = smoothstep(-0.08, 0.22, mu0);
    float c = fbm(nb * 18.0) * 0.65 + fbm(nb * 90.0) * 0.35;
    float cl = smoothstep(0.52, 0.78, c) * 0.7;
    vec3 col = day * 1.15;
    float sea = 1.0 - smoothstep(0.08, 0.18, dot(day, vec3(0.33)));
    vec3 H = normalize(sun + V);
    col += vec3(1.0, 0.95, 0.85) * pow(max(dot(nw, H), 0.0), 120.0) * sea * 0.9;
    col = mix(col, vec3(0.95), cl);
    col *= lit * (0.35 + 0.65 * max(mu0, 0.0)) * 1.35;
    // the dusk band: warm along the terminator
    col += vec3(0.9, 0.45, 0.2) * exp(-pow(mu0 / 0.06, 2.0)) * 0.18;
    col += night * vec3(1.0, 0.78, 0.45) * 1.6 * (1.0 - lit) * (1.0 - cl * 0.7);
    float mu1 = max(dot(nw, V), 0.0);
    col = mix(col, vec3(0.45, 0.65, 1.0) * lit, pow(1.0 - mu1, 2.5) * 0.55);
    return col;
  }`;
const DOME_FRAG = `
uniform vec3 uSun; uniform float uH; uniform float uStudio; uniform float uSpace; uniform vec3 uTop; uniform vec3 uBot;
uniform vec3 uC; uniform float uCc; uniform float uR; uniform mat3 uRot; uniform float uSunR;
varying vec3 vD;
${NOISE}
${EARTH_FN}
void main(){
  vec3 d = normalize(vD);
  float e = asin(clamp(d.y, -1.0, 1.0));
  float cs = dot(d, uSun);
  // ---- air: a clear subtropical sky, darker with height; the sea below to a hazy horizon
  float dip = acos(clamp(6371000.0 / (6371000.0 + max(uH, 0.0)), 0.0, 1.0));
  float dens = exp(-max(uH, 0.0) / 8500.0);
  float t = clamp((e + dip) / (1.5708 + dip), 0.0, 1.0);
  vec3 sky = mix(vec3(0.80, 0.87, 0.95), vec3(0.24, 0.47, 0.80), pow(t, 0.55));
  float band = exp(-max(e + dip, 0.0) * 30.0);
  sky = mix(vec3(0.28, 0.48, 0.88) * band, sky, dens);
  sky += vec3(1.0, 0.95, 0.85) * pow(max(cs, 0.0), 40.0) * 0.35 * (0.3 + 0.7 * dens);
  sky += vec3(8.0, 7.6, 7.0) * smoothstep(0.99997, 0.99999, cs);
  float below = e + dip;
  vec3 seaC = mix(vec3(0.16, 0.30, 0.40), vec3(0.66, 0.75, 0.84), exp(-max(-below, 0.0) * 14.0));
  vec3 air = below >= 0.0 ? sky : seaC;
  // ---- space: stars, the Sun, the Earth
  vec3 sp = vec3(0.0);
  vec3 q = d * 420.0; vec3 id = floor(q); float r = h31(id);
  if (r > 0.965){ vec3 c0 = id + 0.5 + (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5) * 0.7; float dd = length(q - c0);
    sp += vec3(0.85, 0.9, 1.0) * exp(-dd * dd * 16.0) * pow((r - 0.965) / 0.035, 3.0) * 0.9; }
  float ang = acos(clamp(cs, -1.0, 1.0));
  sp += vec3(1.0, 0.96, 0.9) * (1.0 - smoothstep(uSunR * 0.95, uSunR * 1.05, ang)) * 6.0;
  sp += vec3(1.0, 0.93, 0.8) * exp(-ang / (uSunR * 6.0)) * 0.06;
  float b = dot(-uC, d);
  float disc2 = b * b - uCc;
  float th = -b - sqrt(max(disc2, 0.0));
  float Ra = uR + 60000.0;
  float ba = b * b - (dot(uC, uC) - Ra * Ra);
  if (disc2 > 0.0 && th > 0.0){
    vec3 P = d * th; vec3 n = normalize(P - uC);
    sp = earthCol(uRot * n, n, uSun, -d);
  } else if (ba > 0.0 && -b > 0.0){
    vec3 P = d * (-b); float hh = length(P - uC) - uR;
    float ee = clamp(1.0 - hh / 60000.0, 0.0, 1.0); vec3 n = normalize(P - uC);
    sp += vec3(0.35, 0.6, 1.0) * pow(ee, 2.2) * smoothstep(-0.2, 0.25, dot(n, uSun)) * 1.4;
  }
  vec3 col = mix(air, sp, uSpace);
  // ---- the studio
  float k = clamp(d.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
  vec2 g = vec2(atan(d.z, d.x) * 36.0 / 6.2832, asin(clamp(d.y, -1.0, 1.0)) * 18.0 / 3.1416);
  vec2 f = abs(fract(g) - 0.5);
  float dt = 1.0 - smoothstep(0.02, 0.045, length(f));
  vec3 studio = mix(uBot, uTop, k) - dt * 0.035;
  col = mix(col, studio, uStudio);
  gl_FragColor = vec4(col, 1.0);
}`;

function seaNormal() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  const H = (x, y) => Math.sin((x * 3 + y) * 0.0491) * 0.6 + Math.sin((x - y * 2) * 0.0736) * 0.4 + Math.sin((x * 5 + y * 3) * 0.0982) * 0.25 + Math.sin((x * 2 - y * 7) * 0.1718) * 0.15;
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const dx = H(x + 1, y) - H(x - 1, y);
      const dy = H(x, y + 1) - H(x, y - 1);
      const n = new V3(-dx * 1.4, -dy * 1.4, 1).normalize();
      const i = (y * 256 + x) * 4;
      img.data[i] = (n.x * 0.5 + 0.5) * 255;
      img.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
      img.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** the 3x3 page→Earth-body matrix for a local frame (x along heading, y up, z right) */
export function bodyMatrix(lat, lon, h) {
  const {F: Fv, Up, Z} = localAxes(lat, lon, h);
  return new THREE.Matrix3().set(Fv[0], Up[0], Z[0], Fv[1], Up[1], Z[1], Fv[2], Up[2], Z[2]);
}

export function createStage({canvas, dayUrl}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.3, 200000);
  scene.fog = new THREE.Fog('#c9d6e4', 1e6, 2e6);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.7;
  gtao.updateGtaoMaterial({radius: 0.4, distanceExponent: 1.4, thickness: 1.0, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.28, 0.35, 1.5);
  composer.addPass(sanitizePass());
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const loader = new THREE.TextureLoader();
  const dayTex = loader.load(dayUrl);
  dayTex.colorSpace = THREE.SRGBColorSpace;
  dayTex.anisotropy = 8;
  dayTex.wrapS = THREE.RepeatWrapping;
  const nightTex = loader.load(NIGHT_URL);
  nightTex.colorSpace = THREE.SRGBColorSpace;
  nightTex.wrapS = THREE.RepeatWrapping;
  const domeU = {
    uSun: {value: new V3(0, 1, 0)}, uH: {value: 0}, uStudio: {value: 0}, uSpace: {value: 0},
    uTop: {value: new THREE.Color(COL.top)}, uBot: {value: new THREE.Color(COL.bottom)},
    uC: {value: new V3(0, -1e7, 0)}, uCc: {value: 0}, uR: {value: RE}, uRot: {value: new THREE.Matrix3()}, uSunR: {value: 0.0047},
    uDay: {value: dayTex}, uNight: {value: nightTex},
  };
  const domeMat = new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: domeU, side: THREE.BackSide, depthWrite: false, toneMapped: false});
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100000, 64, 32), domeMat);
  dome.renderOrder = -10;
  dome.userData.noAO = true;
  dome.frustumCulled = false;
  scene.add(dome);

  // ---- environment maps
  const pm = new THREE.PMREMGenerator(renderer);
  const boxEnv = (bg, boxes) => {
    const env = new THREE.Scene();
    env.background = new THREE.Color(bg);
    for (const [w, h, pos, col, k] of boxes) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide}));
      m.position.copy(pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    }
    return pm.fromScene(env, 0.02).texture;
  };
  const studioEnv = boxEnv('#dfe3e6', [
    [12, 12, new V3(2, 14, 4), '#f7f9ff', 2.4],
    [3, 14, new V3(-12, 4, 6), '#f7f9ff', 2.6],
    [3, 14, new V3(12, 4, -4), '#f7f9ff', 1.8],
    [18, 2, new V3(0, 2, 14), '#f7f9ff', 1.4],
    [40, 4, new V3(0, -1, -16), '#f7f9ff', 0.25],
  ]);
  const airEnv = boxEnv('#a9c3df', [
    [60, 60, new V3(0, 20, 0), '#cfe0f2', 1.3],
    [60, 30, new V3(0, -16, 0), '#2f4d60', 1.0],
    [80, 6, new V3(0, 0, -30), '#e6eef6', 1.2],
  ]);
  const spaceDay = boxEnv('#020203', [[40, 40, new V3(0, -16, 0), '#5f86b8', 1]]);
  const spaceNight = boxEnv('#020203', [[40, 40, new V3(0, -16, 0), '#0b0d12', 1]]);
  pm.dispose();

  // ---- lights
  const sun = new THREE.DirectionalLight('#fff6ea', 2.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 6;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#d9e0e8', '#59605f', 1.4);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight('#e4ebf3', 0.0);
  scene.add(fill, fill.target);
  const earthLight = new THREE.DirectionalLight('#9fbde6', 0);
  scene.add(earthLight, earthLight.target);

  // ---- the world (moved by −O)
  const world = new THREE.Group();
  scene.add(world);
  const cape = new THREE.Group();
  world.add(cape);
  const pad = buildSLC40({crew: {armY: ARM_Y}});
  cape.add(pad.g);
  const V = buildVehicles();
  scene.add(V.f9.root);
  scene.add(V.holder);
  scene.add(V.iss.root);
  const gulf = new THREE.Group();
  world.add(gulf);
  gulf.add(V.ship.g);
  // a foam ring round the floating capsule [MINH HỌA]
  const foam = new THREE.Mesh(new THREE.RingGeometry(1.9, 4.2, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#e8f1f4', transparent: true, opacity: 0.0, depthWrite: false}));
  foam.userData.noAO = true;
  foam.renderOrder = 3;
  scene.add(foam);
  // the lift line from the stern frame's hook to the capsule's top [MINH HỌA]
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({color: '#2a2d30', roughness: 0.8}));
  rope.visible = false;
  scene.add(rope);
  const seaN = seaNormal();
  if (seaN) seaN.repeat.set(1200, 1200);
  const seaMat = new THREE.MeshStandardMaterial({color: '#2f5566', roughness: 0.3, metalness: 0.0, normalMap: seaN, normalScale: new THREE.Vector2(0.6, 0.6)});
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000, 1, 1).rotateX(-Math.PI / 2), seaMat);
  sea.receiveShadow = true;
  scene.add(sea);
  const flameLight = new THREE.PointLight('#ffb070', 0, 0, 2);
  V.f9.root.add(flameLight);
  flameLight.position.set(0, -8, 0);
  const smoke = makeSmoke({
    path: (tau) => Math.max(0, PAD.vehicleY + ascH(tau) - 1),
    deck: 1,
    trench: new V3(1, 0, 0),
    burn: (tau) => (tau < EV.liftoff + 14 ? 1 : 0),
    start: EV.ign,
    trailEnd: 40,
    count: 900,
    scale: 0.85,
    tint: 0.05,
    density: () => 1,
    wind: new V3(1.0, 0, 0.6),
  });
  smoke.mesh.userData.noAO = true;
  cape.add(smoke.mesh);
  smoke.material.uniforms.uLit.value.set('#f6f5f2');
  smoke.material.uniforms.uShade.value.set('#a3abb4');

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
  };
  const O = new V3();
  const camW = new V3();
  const Z = new V3(0, 0, 1);
  const qB = new THREE.Quaternion();
  const tmp = new V3();
  /**
   * st: {t, mode: 'studio' | 'air' | 'space', place: 'cape' | 'gulf' | null, sun (unit V3, page axes), alt (m, the
   *   frame origin's height, space), body (Matrix3 page→Earth, space), night,
   *   stack: {pos, tilt, s1, s2Pos, s2Quat} | null, veh (F9 update), dragon: {pos, quat, visible}, dv (Dragon update),
   *   iss: {pos, quat, visible, alpha, beta}, ship: {frame}, pad: {te, clamps, arm}, foam, smokeT}
   */
  const frame = (st, cam) => {
    const t = st.t;
    const mode = st.mode;
    const studio = mode === 'studio';
    const space = mode === 'space';
    O.set(cam.tx, cam.ty, cam.tz);
    camW.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    const sd = st.sun ?? new V3(0.35, 0.75, 0.55).normalize();
    domeU.uSun.value.copy(sd);
    domeU.uStudio.value = studio ? 1 : 0;
    domeU.uSpace.value = space ? 1 : 0;
    domeU.uH.value = Math.max(0, camW.y);
    const night = space && st.night;
    if (space) {
      // the Earth's centre relative to the camera
      const C = tmp.set(0, -(RE + (st.alt ?? 400e3)), 0).sub(camW);
      domeU.uC.value.copy(C);
      const L = C.length();
      domeU.uCc.value = (L - RE) * (L + RE);
      domeU.uRot.value.copy(st.body);
    }
    // ---- lights and environment
    if (studio) {
      scene.environment = studioEnv;
      scene.environmentIntensity = 0.9;
      sun.color.set('#fff8ef');
      sun.intensity = 2.4;
      hemi.color.set('#f6f9ff');
      hemi.groundColor.set('#b9c0c6');
      hemi.intensity = 0.75;
      fill.intensity = 0.55;
      fill.position.set(-6, -2, 5);
      earthLight.intensity = 0;
    } else if (space) {
      scene.environment = night ? spaceNight : spaceDay;
      scene.environmentIntensity = (night ? 0.1 : 0.45) * (st.envMul ?? 1);
      sun.color.set('#fffaf2');
      sun.intensity = st.shadowed ? 0 : 3.0;
      hemi.intensity = night ? 0.02 : 0.08;
      fill.intensity = st.fillK ?? (night ? 0.06 : 0.3);
      fill.position.copy(camW).sub(O);
      earthLight.intensity = night ? 0 : 0.55 * Math.max(0.15, sd.y + 0.4);
      earthLight.position.set(0, -20, 0);
    } else {
      scene.environment = airEnv;
      scene.environmentIntensity = 0.75;
      sun.color.set('#fff4e6');
      sun.intensity = 2.9;
      hemi.color.set('#cfe0f5');
      hemi.groundColor.set('#6f7f86');
      hemi.intensity = 0.9;
      fill.intensity = 0.15;
      fill.position.set(-30, 10, 40);
      earthLight.intensity = 0;
    }
    fill.target.position.set(0, 0, 0);
    scene.fog.color.set('#c9d6e4');
    scene.fog.near = mode === 'air' ? 9000 : 1e6;
    scene.fog.far = mode === 'air' ? 90000 : 2e6;
    // ---- the places
    world.position.copy(O).multiplyScalar(-1);
    world.visible = mode === 'air';
    cape.visible = mode === 'air' && st.place === 'cape';
    gulf.visible = mode === 'air' && st.place === 'gulf';
    sea.visible = mode === 'air';
    sea.position.set(camW.x - O.x, (st.place === 'cape' ? -3 : 0) - O.y, camW.z - O.z);
    if (seaN) seaN.offset.set(camW.x / 1200, -camW.z / 1200);
    if (st.pad) {
      pad.setTE?.(st.pad.te ?? 0);
      pad.setClamps(st.pad.clamps ?? 1);
      pad.setArm?.(st.pad.arm ?? 0);
    }
    if (st.ship) {
      V.ship.setFrame(st.ship.frame ?? 0);
      const bob = t;
      V.ship.g.position.y = 0.15 * Math.sin(bob * 0.7);
      V.ship.g.rotation.x = 0.006 * Math.sin(bob * 0.53);
      V.ship.g.rotation.z = 0.004 * Math.sin(bob * 0.61 + 1);
    }
    // ---- the Falcon 9 (+ Dragon on it)
    const stk = st.stack;
    V.f9.root.visible = !!stk && !studio;
    if (stk) {
      V.f9.root.position.copy(stk.pos).sub(O);
      qB.setFromAxisAngle(Z, -stk.tilt);
      V.f9.root.quaternion.copy(qB);
      V.f9.s1.visible = stk.s1 !== false;
      if (stk.s2Pos) {
        V.f9.s2.position.copy(stk.s2Pos).sub(stk.pos).applyQuaternion(qB.clone().invert());
        V.f9.s2.quaternion.copy(qB.clone().invert().multiply(stk.s2Quat));
      } else {
        V.f9.s2.position.set(0, F.s2.base, 0);
        V.f9.s2.quaternion.set(0, 0, 0, 1);
      }
      V.f9.update({...st.veh, fairing: 10, clock: st.clock ?? t, upperVis: true});
    }
    // ---- Dragon
    V.update({...st.dv, clock: st.clock ?? t, onStack: !!stk && st.dv?.onStack});
    V.holder.visible = !!st.dragon?.visible && !(stk && st.dv?.onStack);
    if (st.dragon) {
      V.holder.position.copy(st.dragon.pos).sub(O);
      V.holder.quaternion.copy(st.dragon.quat);
    }
    if (studio) {
      // the studio shows the Dragon alone, upright at the origin
      V.f9.root.visible = false;
      V.holder.visible = true;
      V.holder.position.copy(st.dragon?.pos ?? new V3()).sub(O);
      V.holder.quaternion.copy(st.dragon?.quat ?? new THREE.Quaternion());
    }
    // ---- the ISS
    V.iss.root.visible = space && !!st.iss?.visible;
    if (V.iss.root.visible) {
      V.iss.root.position.copy(st.iss.pos).sub(O);
      V.iss.root.quaternion.copy(st.iss.quat ?? new THREE.Quaternion());
      V.iss.setArrays(st.iss.alpha ?? 0, st.iss.beta ?? 0);
    }
    // ---- the lift line
    rope.visible = mode === 'air' && !!st.rope && !!st.shipPos;
    if (rope.visible) {
      const A = st.rope.hook.clone().add(st.shipPos).sub(O);
      const B = st.dragon.pos.clone().add(new V3(0, D.trunk.H + D.cap.top, 0)).sub(O);
      const dd = A.clone().sub(B);
      rope.position.copy(B);
      rope.scale.set(1, dd.length(), 1);
      rope.quaternion.setFromUnitVectors(new V3(0, 1, 0), dd.normalize());
    }
    // ---- foam
    foam.visible = mode === 'air' && st.place === 'gulf' && (st.foam ?? 0) > 0.01;
    if (foam.visible) {
      foam.material.opacity = 0.55 * st.foam;
      foam.position.copy(st.dragon.pos).sub(O).setY(0.05 - O.y);
      foam.scale.setScalar(1 + 0.5 * (1 - st.foam));
    }
    // ---- flame light, smoke
    const lit = st.veh?.lit ?? [];
    const burn = lit.reduce((a, b) => a + b, 0) / 9;
    const nearK = stk ? 1 - THREE.MathUtils.smoothstep(stk.pos.y, 200, 900) : 0;
    flameLight.intensity = 26000 * burn * nearK;
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    smoke.mesh.visible = cape.visible;
    if (smoke.mesh.visible) {
      smoke.update(st.smokeT ?? t, camW);
      smoke.material.uniforms.uFlameK.value = burn * nearK;
      smoke.material.uniforms.uFlame.value.set(0, Math.max(1, (stk?.pos.y ?? 0) - 6), 0);
    }
    // ---- the shadow camera round the target
    const lightDir = studio ? new V3(0.35, 0.75, 0.55).normalize() : sd;
    const ext = Math.min(st.shadowExt ?? 300, Math.max(4, cam.d * 0.5));
    Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: Math.max(800, ext * 8)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(0, 0, 0);
    sun.position.copy(lightDir).multiplyScalar(Math.max(400, ext * 3));
    stabilize(sun);
    const sec = st.dv?.section ?? 0;
    gtao.enabled = gtaoOn && !night;
    gtao.normalMaterial.clippingPlanes = sec > 0.001 ? [V.section] : null;
    bloom.strength = st.bloomK ?? 0.28;
    camera.fov = cam.fov ?? 30;
    camera.near = cam.d > 3000 ? 5 : cam.d > 300 ? 1 : cam.d > 20 ? 0.2 : 0.05;
    camera.far = 200000;
    camera.updateProjectionMatrix();
    camera.position.copy(camW).sub(O);
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    if (cam.roll) camera.rotateZ(cam.roll);
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    composer.render();
  };
  let gtaoOn = true;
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
    if (ao !== undefined) gtaoOn = ao;
    if (shadow !== undefined) {
      sun.shadow.mapSize.set(shadow, shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };
  return {renderer, scene, camera, V, pad, composer, gtao, sun, resize, frame, project, size, setQuality, O};
}
