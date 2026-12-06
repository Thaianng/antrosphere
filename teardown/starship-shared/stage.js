// The Starship stage: one scene in the pad frame (+x east over the Gulf, +y up, +z south; origin on the launch mount's
// axis at the ground) drawn round a floating origin (the camera's target), so a booster 96 km up keeps sub-centimetre
// precision. The sky is a dome shader driven by the real Sun: −1.24° at T0 (07:25 CDT, pre-dawn over the Gulf), rising
// at T+1:50, +0.74° apparent at the catch (FACTS §9); anything higher than the horizon dip sees the Sun earlier, so the
// rocket catches the sunlight ~1.5 km up while the pad is still in twilight. Worlds: 'pad' (Starbase), 'ocean' (the
// Indian Ocean at night, for the ship's splashdown, and the night side seen from entry altitude), 'studio' (the
// gradient dome of the other teardowns, for the cutaways). frame(st, cam) draws one frame.
// cam: {tx, ty, tz (pad frame, m), az, el (rad), d (m), roll, sx, sy, fov}
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {makeSmoke} from '../titan-shared/exhaust.js';
import {makeFireball} from '../n1-shared/fireball.js';
import {buildPad, P as PAD} from '../../scripts/crafts/starbase-pad.mjs';
import {buildVehicle, S} from './vehicle.js';
import {bAt, EV} from './flight.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const RE = 6371000;
export const COL = {top: '#f3f4f4', bottom: '#d9dee2'};

/** the Sun at Starbase, t s from T0: [elevation (apparent, deg), azimuth (deg from north)] (FACTS §9: −1.24° → +0.74°) */
export const sunAt = (t) => {
  const geo = -1.24 + ((0.3 + 1.24) * t) / 416;
  const refr = geo > -1.5 ? 0.45 - 0.0 * geo : 0;
  return [geo + refr, 98.4 + (0.7 * t) / 416];
};
export const sunDir = (el, az) => new V3(Math.sin(az * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), -Math.cos(az * D2R) * Math.cos(el * D2R));

const DOME_VERT = `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = `
uniform vec3 uSun; uniform float uSunEl; uniform float uH; uniform float uStudio; uniform float uNight; uniform vec3 uTop; uniform vec3 uBot;
varying vec3 vD;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  vec3 d = normalize(vD);
  float e = asin(clamp(d.y, -1.0, 1.0));
  float dip = acos(clamp(6371000.0 / (6371000.0 + max(uH, 0.0)), 0.0, 1.0));
  float dens = exp(-max(uH, 0.0) / 11000.0);
  // the Sun's side of the sky: 1 toward the Sun's azimuth, 0 opposite
  vec2 dh = normalize(d.xz + 1e-5); vec2 sh = normalize(uSun.xz + 1e-5);
  float side = 0.5 + 0.5 * dot(dh, sh);
  float day = smoothstep(-6.0, 4.0, uSunEl); // civil twilight → day
  // the horizon: orange on the Sun's side at dawn, the pink-grey Belt of Venus opposite, blue by day
  vec3 hDawn = mix(vec3(0.62, 0.55, 0.66), vec3(1.0, 0.62, 0.36), pow(side, 3.0));
  vec3 hDay = mix(vec3(0.72, 0.80, 0.90), vec3(0.95, 0.86, 0.75), pow(side, 6.0));
  vec3 hor = mix(hDawn, hDay, smoothstep(2.0, 12.0, uSunEl)) * mix(0.35, 1.0, day);
  vec3 zen = mix(vec3(0.10, 0.17, 0.33), vec3(0.24, 0.42, 0.72), smoothstep(-2.0, 10.0, uSunEl)) * mix(0.45, 1.0, day);
  float t = clamp((e + dip) / (1.5708 + dip), 0.0, 1.0);
  vec3 sky = mix(hor, zen, pow(t, 0.45));
  // thin air: the sky goes black overhead, a blue band stays on the horizon
  vec3 space = vec3(0.0);
  float band = exp(-max(e + dip, 0.0) * 40.0);
  vec3 limb = mix(vec3(0.25, 0.45, 0.85), hor * 1.3, 0.4) * band;
  sky = mix(space + limb, sky, dens);
  // the Sun's glow and disc
  float cs = dot(d, uSun);
  sky += vec3(1.0, 0.55, 0.25) * pow(max(cs, 0.0), 12.0) * 0.55 * (0.4 + 0.6 * dens);
  sky += vec3(1.0, 0.72, 0.45) * pow(max(cs, 0.0), 300.0) * 1.2;
  float disc = smoothstep(0.99996, 0.99999, cs) * step(-dip - 0.006, asin(uSun.y));
  sky += vec3(6.0, 3.4, 1.6) * disc;
  // below the horizon: the sea / the land, hazier toward the horizon, a glint under the Sun
  float below = e + dip;
  vec3 sea = mix(vec3(0.16, 0.22, 0.28), vec3(0.20, 0.30, 0.38), day) * mix(0.55, 1.0, day);
  sea += vec3(1.0, 0.6, 0.3) * pow(max(dot(reflect(d, vec3(0, 1, 0)), uSun), 0.0), 60.0) * 0.6 * step(-0.02, uSunEl);
  // the haze hugs the horizon: a wide band seen from the ground, a thin one from high up (the air column below a
  // high camera is short except toward the limb) — widening it with height turned the whole Earth pale [M] look
  vec3 ground = mix(hor, sea, smoothstep(0.0, 0.03 + 0.22 * dens, -below));
  vec3 col = below >= 0.0 ? sky : ground;
  // night
  vec3 nsky = vec3(0.004, 0.006, 0.012) + vec3(0.03, 0.06, 0.12) * exp(-max(below, 0.0) * 25.0) * step(0.0, below);
  // stars: one per lit cell, drawn as a dot about a pixel wide whatever the lens (a long lens must not blow cells into squares)
  vec3 sc = d * 900.0;
  float px = max(length(fwidth(sc)), 1e-4);
  float dot1 = 1.0 - smoothstep(0.6 * px, 1.4 * px, length(fract(sc) - 0.5));
  float st = step(0.9965, hash(floor(sc))) * step(0.0, below) * 0.9 * (px < 0.5 ? dot1 : 1.0);
  vec3 nground = vec3(0.004, 0.006, 0.01);
  vec3 night = (below >= 0.0 ? nsky : nground) + st;
  col = mix(col, night, uNight);
  // stars in the black high up
  col += step(0.9975, hash(floor(sc))) * (px < 0.5 ? dot1 : 1.0) * step(0.0, below) * smoothstep(35000.0, 70000.0, uH) * 0.7 * (1.0 - uNight);
  // the studio
  float k = clamp(d.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
  vec2 g = vec2(atan(d.z, d.x) * 36.0 / 6.2832, asin(clamp(d.y, -1.0, 1.0)) * 18.0 / 3.1416);
  vec2 f = abs(fract(g) - 0.5);
  float dt = 1.0 - smoothstep(0.02, 0.045, length(f));
  vec3 studio = mix(uBot, uTop, k) - dt * 0.035;
  col = mix(col, studio, uStudio);
  gl_FragColor = vec4(col, 1.0);
}`;

// the deluge: water forced up through the perforated plate, a fountain of droplets (white soft sprites)
const SPRAY_VERT = `attribute vec4 aP; uniform float uT; uniform float uK; varying float vA; varying vec2 vUv;
  void main(){ vUv = uv; float per = 1.4 + 1.1 * fract(aP.w * 7.1); float age = mod(uT + aP.w * 13.0, per);
    float ang = aP.x * 6.2832; float r0 = aP.y; float v0 = 16.0 + 14.0 * aP.z;
    float spread = (1.5 + 3.0 * aP.z) * age;
    vec3 c = vec3(cos(ang) * (r0 + spread), 0.6 + v0 * age - 4.9 * age * age, sin(ang) * (r0 + spread));
    float s = 0.5 + 1.6 * age;
    vA = uK * smoothstep(0.0, 0.08, age) * (1.0 - age / per) * step(0.0, c.y) * 0.5;
    vec4 mv = modelViewMatrix * vec4(c, 1.0); mv.xy += position.xy * s; gl_Position = projectionMatrix * mv; }`;
const SPRAY_FRAG = `uniform vec3 uCol; varying float vA; varying vec2 vUv; void main(){ float r = length(vUv - 0.5) * 2.0; float a = vA * smoothstep(1.0, 0.2, r); if (a < 0.003) discard; gl_FragColor = vec4(uCol * a, a); }`;
function makeSpray(N = 2200) {
  const geo = new THREE.InstancedBufferGeometry();
  const q = new THREE.PlaneGeometry(1, 1);
  geo.index = q.index;
  geo.attributes.position = q.attributes.position;
  geo.attributes.uv = q.attributes.uv;
  const a = new Float32Array(N * 4);
  let s = 5;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    a[i * 4] = rnd();
    a[i * 4 + 1] = 1.0 + Math.sqrt(rnd()) * (PAD.deflector.r - 1.2);
    a[i * 4 + 2] = rnd();
    a[i * 4 + 3] = rnd();
  }
  geo.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4));
  geo.instanceCount = N;
  const mat = new THREE.ShaderMaterial({vertexShader: SPRAY_VERT, fragmentShader: SPRAY_FRAG, uniforms: {uT: {value: 0}, uK: {value: 0}, uCol: {value: new THREE.Color('#dfe6ec')}}, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor});
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.userData.noAO = true;
  m.renderOrder = 3;
  return m;
}

export function createStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.4, 120000);
  scene.fog = new THREE.Fog('#9aa7b8', 1e6, 2e6);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.7;
  gtao.updateGtaoMaterial({radius: 0.8, distanceExponent: 1.4, thickness: 1.0, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.3, 0.35, 1.6);
  composer.addPass(sanitizePass());
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const domeU = {uSun: {value: new V3(1, 0, 0)}, uSunEl: {value: 0}, uH: {value: 0}, uStudio: {value: 0}, uNight: {value: 0}, uTop: {value: new THREE.Color(COL.top)}, uBot: {value: new THREE.Color(COL.bottom)}};
  const domeMat = new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: domeU, side: THREE.BackSide, depthWrite: false, toneMapped: false});
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50000, 64, 32), domeMat);
  dome.renderOrder = -10;
  dome.userData.noAO = true;
  dome.frustumCulled = false;
  scene.add(dome);

  // ---- environment maps: the dome itself at a few settings (reflections on the steel)
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envDome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), domeMat.clone());
  envDome.material.uniforms = THREE.UniformsUtils.clone(domeU);
  envScene.add(envDome);
  const ENV = {};
  const envFor = (key, set) => {
    if (ENV[key]) return ENV[key];
    const u = envDome.material.uniforms;
    set(u);
    ENV[key] = pm.fromScene(envScene, 0.02).texture;
    return ENV[key];
  };
  const envSet = (envKey) => (u) => {
    u.uSun.value.copy(sunDir(envKey === 'dawn' ? -1.0 : 0.6, 98.6));
    u.uSunEl.value = envKey === 'dawn' ? -1.0 : 0.6;
    u.uH.value = 0;
    u.uNight.value = envKey === 'night' ? 1 : 0;
    u.uStudio.value = 0;
  };
  // all three now: a PMREM made the first time the tour reached night or sunrise stalled that frame ~1.3 s
  for (const k of ['dawn', 'sunrise', 'night']) envFor(k, envSet(k));
  const studioEnv = (() => {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#dfe3e6');
    const box = (w, h, pos, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(0.97, 0.98, 1).multiplyScalar(k), side: THREE.DoubleSide}));
      m.position.copy(pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    box(12, 12, new V3(2, 14, 4), 2.4);
    box(3, 14, new V3(-12, 4, 6), 2.6);
    box(3, 14, new V3(12, 4, -4), 1.8);
    box(18, 2, new V3(0, 2, 14), 1.4);
    box(40, 4, new V3(0, -1, -16), 0.25);
    return pm.fromScene(env, 0.02).texture;
  })();

  // ---- lights
  const sun = new THREE.DirectionalLight('#ffb27a', 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 5;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#8ea3c6', '#6b5a48', 1.0);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.0);
  scene.add(fill, fill.target);
  const aimSun = (dir, cx, cy, cz, ext) => {
    const e = Math.min(260, Math.max(4, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(600, e * 8)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(cx, cy, cz);
    sun.position.copy(dir).multiplyScalar(Math.max(300, e * 3)).add(sun.target.position);
    stabilize(sun);
  };

  // ---- the world
  const world = new THREE.Group(); // pad frame, moved by −O
  scene.add(world);
  const pad = buildPad();
  world.add(pad.root);
  const veh = buildVehicle();
  scene.add(veh.root);
  // engine light on the pad, the tower and the steam; plume light on the sea
  const flameLight = new THREE.PointLight('#ffb070', 0, 0, 2);
  veh.root.add(flameLight);
  flameLight.position.set(0, -12, 0);
  const shipLight = new THREE.PointLight('#ffb070', 0, 0, 2);
  veh.ship.add(shipLight);
  shipLight.position.set(0, -10, 0);
  // smoke: the plume hits the deflector and rolls out all round; steam from the deluge
  const smoke = makeSmoke({
    path: (tau) => Math.max(0, PAD.stackY + bAt(tau).h - PAD.deflector.y),
    deck: PAD.deflector.y,
    radial: true,
    burn: (tau) => (tau < EV.liftoff + 30 ? 1 : 0),
    start: EV.ign,
    trailEnd: 70,
    count: 1400,
    scale: 1.75,
    tint: 0.05,
    density: () => 1,
    wind: new V3(1.4, 0, 0.5),
  });
  smoke.mesh.userData.noAO = true;
  world.add(smoke.mesh);
  smoke.material.uniforms.uLit.value.set('#f6f3f0');
  smoke.material.uniforms.uShade.value.set('#8f97a2');
  const spray = makeSpray();
  world.add(spray);
  // the ocean (the ship's splashdown, at night)
  const ocean = new THREE.Group();
  scene.add(ocean);
  const seaMat = new THREE.MeshStandardMaterial({color: '#05080c', roughness: 0.18, metalness: 0.0});
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000, 1, 1).rotateX(-Math.PI / 2), seaMat);
  sea.receiveShadow = true;
  ocean.add(sea);
  const fire = makeFireball({count: 380, R: 38, rise: 5, up: 0.6});
  ocean.add(fire.mesh);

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
  const tmp = new V3();
  const qB = new THREE.Quaternion();
  const qS = new THREE.Quaternion();
  const Z = new V3(0, 0, 1);
  /**
   * st: {t, world: 'pad'|'ocean'|'studio', studioK, booster:{pos:V3(pad frame), tilt}, ship:{pos, quat (world)},
   *      vehicle state for vehicle.update, pad: {carY, open, damp}, water, smokeT, flame, shipFlame, boomAge}
   */
  const frame = (st, cam) => {
    const t = st.t;
    const studioK = st.studioK ?? 0;
    const night = st.world === 'ocean' ? 1 : 0;
    O.set(cam.tx, cam.ty, cam.tz);
    // the Sun
    const [el, az] = sunAt(Math.min(t, 600));
    const sd = sunDir(el, az);
    // what the camera target sees: the horizon dip at its height lifts the Sun
    const hT = Math.max(0, cam.ty);
    const dip = Math.sqrt((2 * hT) / RE) / D2R;
    const sunUp = THREE.MathUtils.smoothstep(el + dip, -0.45, 0.1);
    const camH = st.world === 'ocean' ? (st.camH ?? 0) : Math.max(0, cam.ty + cam.d * Math.sin(cam.el));
    domeU.uSun.value.copy(sd);
    domeU.uSunEl.value = el + dip * 0.5;
    domeU.uH.value = camH;
    domeU.uStudio.value = studioK;
    domeU.uNight.value = night;
    // the environment for the steel
    const envKey = studioK > 0.5 ? 'studio' : night ? 'night' : t < 110 ? 'dawn' : 'sunrise';
    scene.environment = envKey === 'studio' ? studioEnv : envFor(envKey, envSet(envKey));
    scene.environmentIntensity = envKey === 'studio' ? 0.9 : envKey === 'night' ? 0.5 : 1.0;
    // lights
    if (studioK > 0.5) {
      sun.color.set('#fff8ef');
      sun.intensity = 2.4;
      hemi.color.set('#f6f9ff');
      hemi.groundColor.set('#b9c0c6');
      hemi.intensity = 0.75;
      fill.intensity = 0.55;
      fill.position.set(cam.tx - 6, cam.ty - 2, cam.tz + 5);
      fill.target.position.set(cam.tx, cam.ty, cam.tz);
    } else if (night) {
      sun.intensity = 0;
      // night: a starlit sky light, kept high enough to read the ship's shape (illustrative, as on the buoy camera)
      hemi.color.set('#56698c');
      hemi.groundColor.set('#10141b');
      hemi.intensity = 1.1;
      fill.intensity = 0.6;
      fill.position.set(cam.tx - 40, cam.ty + 30, cam.tz + 60);
      fill.target.position.set(cam.tx, cam.ty, cam.tz);
      fill.color.set('#9fb4d8');
    } else {
      const warm = new THREE.Color('#ff9a52').lerp(new THREE.Color('#ffd2a0'), THREE.MathUtils.smoothstep(el + dip, 0, 6));
      sun.color.copy(warm);
      sun.intensity = 2.6 * sunUp;
      // twilight: a blue sky light, brighter as the Sun nears the horizon (kept bright enough to read the steel)
      hemi.color.set('#9cb0d2');
      hemi.groundColor.set('#6e5f4f');
      hemi.intensity = 1.05 + 0.25 * THREE.MathUtils.smoothstep(el, -2, 1);
      fill.intensity = 0.35;
      fill.color.set('#c7d4ea');
    }
    scene.fog.color.set(night ? '#05070b' : el < 0 ? '#7c88a3' : '#a7a9b6');
    const fogK = studioK > 0.5 || camH > 6000 ? 0 : 1;
    scene.fog.near = fogK ? 2500 : 1e6;
    scene.fog.far = fogK ? 26000 : 2e6;
    // ---- place everything round the floating origin
    world.position.copy(O).multiplyScalar(-1);
    pad.root.visible = st.world === 'pad' && studioK < 0.5 && camH < 9000;
    smoke.mesh.visible = pad.root.visible;
    spray.visible = pad.root.visible && (st.water ?? 0) > 0.01;
    ocean.visible = st.world === 'ocean';
    ocean.position.set(-O.x, -O.y, -O.z);
    if (st.pad) pad.set(st.pad);
    // the vehicles: the root is the booster's frame
    const bp = st.booster.pos;
    veh.root.position.copy(bp).sub(O);
    qB.setFromAxisAngle(Z, -st.booster.tilt);
    veh.root.quaternion.copy(qB);
    veh.booster.visible = st.booster.visible !== false;
    // the ship: its pose given in the pad frame, written into the booster's frame
    if (st.ship) {
      veh.ship.visible = st.ship.visible !== false;
      tmp.copy(st.ship.pos).sub(bp).applyQuaternion(qB.clone().invert());
      veh.ship.position.copy(tmp);
      qS.copy(qB).invert().multiply(st.ship.quat);
      veh.ship.quaternion.copy(qS);
    }
    // the hot-staging ring: rides on the booster, then drifts off and tumbles after 3:43
    {
      const k = st.hsrGone ?? 0;
      veh.hsr.visible = k < 25 && veh.booster.visible;
      veh.hsr.position.set(0.6 * k, 3.5 * k + 6 * (st.explode ?? 0), 0);
      veh.hsr.rotation.set(0, 0, 0.18 * k);
    }
    veh.update({...st.veh, clock: st.clock ?? t});
    // flame light: on the pad and the tower while the booster burns near them
    const bb = st.veh.b.rings;
    const burn = (3 * bb[0] + 10 * bb[1] + 20 * bb[2]) / 33;
    const nearK = st.world === 'pad' ? 1 - THREE.MathUtils.smoothstep(bp.y, 400, 1600) : 0;
    flameLight.intensity = 60000 * burn * nearK;
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    shipLight.intensity = st.world === 'ocean' ? 25000 * st.veh.s.rings[0] : 0;
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    // the smoke and the deluge
    const deflY = PAD.deflector.y;
    if (smoke.mesh.visible) {
      camera.position.set(0, 0, 0);
      tmp.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
      smoke.update(st.smokeT ?? t, tmp);
      const su = smoke.material.uniforms;
      su.uFlameK.value = burn * nearK;
      su.uFlame.value.set(0, Math.max(deflY, bp.y - 10), 0);
    }
    spray.material.uniforms.uT.value = t;
    spray.material.uniforms.uK.value = st.water ?? 0;
    void deflY;
    // the fireball after the ship tips over
    if (ocean.visible) {
      tmp.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
      fire.update(st.boomAge ?? -1, st.boomAt ?? new V3(), tmp, 1);
    } else fire.mesh.visible = false;
    // the sun's shadow box on the target
    const lightDir = studioK > 0.5 ? new V3(0.35, 0.75, 0.55).normalize() : sd.clone().setY(Math.max(0.03, sd.y));
    aimSun(lightDir, 0, 0, 0, cam.d * 0.5);
    gtao.normalMaterial.clippingPlanes = (st.veh.section ?? 0) > 0.001 ? [veh.section] : null;
    // the camera
    camera.fov = cam.fov ?? 30;
    camera.near = cam.d > 3000 ? 5 : cam.d > 300 ? 1 : 0.3;
    camera.updateProjectionMatrix();
    camera.position.set(cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.d * Math.sin(cam.el), cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    if (cam.roll) camera.rotateZ(cam.roll);
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    composer.render();
  };
  const pv = new V3();
  /** project a point given in world (scene) coordinates */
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
    if (ao !== undefined) gtao.enabled = ao;
    if (shadow !== undefined) {
      sun.shadow.mapSize.set(shadow, shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };
  return {renderer, scene, camera, veh, pad, smoke, ocean, composer, gtao, sun, resize, frame, project, size, setQuality, O, S};
}
