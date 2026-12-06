// The Falcon 9 stage: one world along the flight's ground track (+x downrange, ENE over the Atlantic; +y up; origin on
// the SLC-40 launch mount's axis at the ground). The drone ship JRTI sits 640 km out on +x [LL2]; the floating origin
// (the camera's target) keeps millimetre precision at both ends. 23 Jun 2023 was overcast on the pad and at sea [S]
// (webcast frames): under the cloud deck the light is diffuse and grey, above it (~2.5 km [M]) the Sun stands 65–71°
// high [D] in a blue sky over a white sea of cloud, and the sky darkens with height. A cloud layer the rocket flies
// through, the sea with a wind swell, the launch smoke out of the trench, the studio dome for the cutaways.
// frame(st, cam) draws one frame. cam: {tx, ty, tz (world, m), az, el (rad), d (m), roll, sx, sy, fov}
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {makeSmoke} from '../titan-shared/exhaust.js';
import {buildDroneShip, buildFairingShip, buildSLC40, parafoil, PAD} from '../../scripts/crafts/falcon-recovery.mjs';
import {buildVehicle, F} from './vehicle.js';
import {bH, DOWNRANGE, EV} from './flight.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const COL = {top: '#f3f4f4', bottom: '#d9dee2'};
export const CLOUD = {base: 1400, top: 2300}; // the overcast deck [M] (webcast: low grey cloud)
export const SEA_Y = -3; // the sea below the pad's ground and the drone ship's deck (freeboard ~3 m [E])
export const SHIP_X = DOWNRANGE;
export const FSHIP = new V3(DOWNRANGE - 26000, 0, 9000); // the fairing-recovery vignette, MINH HỌA position [M]

/** the Sun [elevation, azimuth] (deg), t s from liftoff: 64.9°/95.5° at the pad, 70.7°/110.7° at the ship [D] */
export const sunAt = (t) => {
  const k = Math.min(1, Math.max(0, t / EV.touch));
  return [64.9 + 5.8 * k, 95.5 + 15.2 * k];
};
// azimuth from north toward east; the world's +x is downrange at ~55° [D], so north is 55° counter-clockwise from +x
export const sunDir = (el, az) => {
  const a = (az - 55) * D2R; // from +x toward +z (south of the track)
  return new V3(Math.cos(a) * Math.cos(el * D2R), Math.sin(el * D2R), Math.sin(a) * Math.cos(el * D2R));
};

const DOME_VERT = `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = `
uniform vec3 uSun; uniform float uH; uniform float uStudio; uniform float uAbove; uniform vec3 uTop; uniform vec3 uBot;
varying vec3 vD;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  vec3 d = normalize(vD);
  float e = asin(clamp(d.y, -1.0, 1.0));
  float dip = acos(clamp(6371000.0 / (6371000.0 + max(uH, 0.0)), 0.0, 1.0));
  float dens = exp(-max(uH, 0.0) / 8500.0);
  // under the deck: an even grey overcast, brighter overhead, the sea darker grey-green to a hazy horizon
  vec3 ovSky = mix(vec3(0.70, 0.73, 0.76), vec3(0.80, 0.82, 0.84), smoothstep(0.0, 1.2, e));
  vec3 ovSea = mix(vec3(0.42, 0.47, 0.49), vec3(0.62, 0.66, 0.69), exp(-max(-e, 0.0) * 18.0));
  vec3 under = e >= 0.0 ? ovSky : ovSea;
  // above the deck: blue sky going black with height, the Sun, a white floor of cloud to a hazy horizon
  float t = clamp((e + dip) / (1.5708 + dip), 0.0, 1.0);
  vec3 hor = vec3(0.78, 0.85, 0.93);
  vec3 zen = vec3(0.22, 0.42, 0.75);
  vec3 sky = mix(hor, zen, pow(t, 0.5));
  float band = exp(-max(e + dip, 0.0) * 30.0);
  sky = mix(vec3(0.0) + vec3(0.28, 0.48, 0.88) * band, sky, dens);
  float cs = dot(d, uSun);
  sky += vec3(1.0, 0.95, 0.85) * pow(max(cs, 0.0), 40.0) * 0.35;
  sky += vec3(8.0, 7.6, 7.0) * smoothstep(0.99997, 0.99999, cs);
  float below = e + dip;
  vec3 cloud = mix(vec3(0.93, 0.94, 0.95), vec3(0.80, 0.85, 0.92), exp(-max(-below, 0.0) * 6.0));
  cloud *= 0.9 + 0.1 * smoothstep(-1.0, 1.0, dot(normalize(d.xz + 1e-5), normalize(uSun.xz + 1e-5)));
  vec3 over = below >= 0.0 ? sky : cloud;
  vec3 col = mix(under, over, uAbove);
  // stars in the black high up
  vec3 sc = d * 900.0;
  float px = max(length(fwidth(sc)), 1e-4);
  float dot1 = 1.0 - smoothstep(0.6 * px, 1.4 * px, length(fract(sc) - 0.5));
  col += step(0.998, hash(floor(sc))) * (px < 0.5 ? dot1 : 1.0) * step(0.0, below) * smoothstep(60000.0, 100000.0, uH) * 0.5 * uAbove;
  // the studio
  float k = clamp(d.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
  vec2 g = vec2(atan(d.z, d.x) * 36.0 / 6.2832, asin(clamp(d.y, -1.0, 1.0)) * 18.0 / 3.1416);
  vec2 f = abs(fract(g) - 0.5);
  float dt = 1.0 - smoothstep(0.02, 0.045, length(f));
  vec3 studio = mix(uBot, uTop, k) - dt * 0.035;
  col = mix(col, studio, uStudio);
  gl_FragColor = vec4(col, 1.0);
}`;

// the cloud deck: a layer of soft fbm cover the rocket flies through; grey from below, white from above
const CLOUD_VERT = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const CLOUD_FRAG = `uniform vec2 uOff; uniform float uAbove; uniform float uK; uniform vec3 uCam; varying vec3 vW;
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5; float s = 0.0; for (int i = 0; i < 5; i++){ s += a * n2(p); p *= 2.03; a *= 0.5; } return s; }
  void main(){ vec2 p = (vW.xz + uOff) / 900.0; float c = fbm(p) * 1.15 + 0.12; float cov = smoothstep(0.45, 0.78, c);
    float dist = length(vW.xz - uCam.xz); float fade = 1.0 - smoothstep(22000.0, 34000.0, dist);
    vec3 col = mix(vec3(0.56, 0.60, 0.64), vec3(0.97, 0.98, 0.99), uAbove) * (0.86 + 0.14 * fbm(p * 3.0));
    float a = cov * fade * uK; if (a < 0.004) discard; gl_FragColor = vec4(col * a, a); }`;

function seaNormal() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  // a few crossing swell trains → slopes → a tiling normal map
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

export function createStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.3, 200000);
  scene.fog = new THREE.Fog('#b4bac0', 1e6, 2e6);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.7;
  gtao.updateGtaoMaterial({radius: 0.5, distanceExponent: 1.4, thickness: 1.0, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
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

  const domeU = {uSun: {value: new V3(0, 1, 0)}, uH: {value: 0}, uStudio: {value: 0}, uAbove: {value: 0}, uTop: {value: new THREE.Color(COL.top)}, uBot: {value: new THREE.Color(COL.bottom)}};
  const domeMat = new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: domeU, side: THREE.BackSide, depthWrite: false, toneMapped: false});
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100000, 64, 32), domeMat);
  dome.renderOrder = -10;
  dome.userData.noAO = true;
  dome.frustumCulled = false;
  scene.add(dome);

  // ---- environment maps: the dome under and over the cloud, and the studio
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envDome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), domeMat.clone());
  envDome.material.uniforms = THREE.UniformsUtils.clone(domeU);
  envScene.add(envDome);
  const ENV = {};
  const envFor = (key) => {
    if (ENV[key]) return ENV[key];
    const u = envDome.material.uniforms;
    u.uSun.value.copy(sunDir(...sunAt(0)));
    u.uAbove.value = key === 'above' ? 1 : 0;
    u.uH.value = key === 'above' ? 5000 : 0;
    u.uStudio.value = 0;
    ENV[key] = pm.fromScene(envScene, 0.02).texture;
    return ENV[key];
  };
  // both now: a PMREM made the first time the camera crossed over stalled that frame ~1 s
  envFor('under');
  envFor('above');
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
  const aimSun = (dir, ext) => {
    const e = Math.min(300, Math.max(4, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(800, e * 8)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(0, 0, 0);
    sun.position.copy(dir).multiplyScalar(Math.max(400, e * 3));
    stabilize(sun);
  };

  // ---- the world (moved by −O)
  const world = new THREE.Group();
  scene.add(world);
  const pad = buildSLC40();
  world.add(pad.g);
  const ship = buildDroneShip();
  ship.g.position.set(SHIP_X, 0, 0);
  world.add(ship.g);
  const fship = buildFairingShip();
  fship.g.position.set(FSHIP.x, SEA_Y + 0.5, FSHIP.z);
  fship.g.rotation.y = 0.6;
  world.add(fship.g);
  const foil = parafoil();
  world.add(foil);
  // a fairing half under the parafoil (its own lathe, matching the builder's half)
  const halfMat = new THREE.MeshStandardMaterial({color: '#eef0f0', roughness: 0.55, side: THREE.DoubleSide});
  const halfGeo = (() => {
    const pts = [[F.r, 0], [F.fairing.r, 1.6], [F.fairing.r, 6.4]];
    for (let i = 1; i <= 16; i++) {
      const u = i / 16;
      pts.push([F.fairing.r * Math.sqrt(Math.max(0, 1 - Math.pow(u, 1.9))) * (1 - 0.05 * u) + 0.25 * u * u, 6.4 + u * (F.fairing.H - 6.65)]);
    }
    pts.push([0, F.fairing.H]);
    return new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 40, 0, Math.PI);
  })();
  const half = new THREE.Mesh(halfGeo, halfMat);
  half.castShadow = true;
  foil.add(half);
  half.rotation.set(0, 0, Math.PI / 2);
  half.position.set(F.fairing.H / 2, 0.5, 0);
  // the sea (one plane under everything; the pad's ground covers it at the Cape)
  const seaN = seaNormal();
  if (seaN) seaN.repeat.set(1200, 1200);
  const seaMat = new THREE.MeshStandardMaterial({color: '#3f565f', roughness: 0.32, metalness: 0.0, normalMap: seaN, normalScale: new THREE.Vector2(0.6, 0.6)});
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000, 1, 1).rotateX(-Math.PI / 2), seaMat);
  sea.receiveShadow = true;
  scene.add(sea);
  // the cloud deck: two sheets
  const cloudU = {uOff: {value: new THREE.Vector2()}, uAbove: {value: 0}, uK: {value: 1}, uCam: {value: new V3()}};
  const clouds = [CLOUD.base, (CLOUD.base + CLOUD.top) / 2, CLOUD.top].map((y, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(70000, 70000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, uniforms: THREE.UniformsUtils.clone(cloudU), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor}));
    m.material.uniforms.uOff.value.set(i * 3700, i * 1900);
    m.userData = {noAO: true, y};
    m.renderOrder = 2;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  const veh = buildVehicle();
  scene.add(veh.root);
  const flameLight = new THREE.PointLight('#ffb070', 0, 0, 2);
  veh.root.add(flameLight);
  flameLight.position.set(0, -8, 0);
  // smoke and steam out of the trench (+x) at liftoff, and the landing burn's steam on the deck
  const smoke = makeSmoke({
    path: (tau) => Math.max(0, PAD.vehicleY + bH(tau) - 1),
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
  world.add(smoke.mesh);
  smoke.material.uniforms.uLit.value.set('#f2f1ef');
  smoke.material.uniforms.uShade.value.set('#9aa1aa');
  const steam = makeSmoke({
    path: (tau) => Math.max(0, bH(tau) - 0.5),
    deck: 0.2,
    radial: true,
    burn: (tau) => (tau < EV.touch + 0.3 ? 1 : 0),
    start: EV.land + 12,
    trailEnd: 12,
    count: 260,
    scale: 0.45,
    tint: 0.08,
    // only while the engine fires; a sea breeze clears the deck within ~15 s [M]
    density: (tau) => (tau < EV.touch + 0.3 ? 0.8 : 0),
    life: 15,
    wind: new V3(5.0, 0, 2.0),
  });
  steam.mesh.userData.noAO = true;
  ship.g.add(steam.mesh);
  steam.material.uniforms.uLit.value.set('#f4f4f3');
  steam.material.uniforms.uShade.value.set('#8d949c');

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
  const camW = new V3();
  const qB = new THREE.Quaternion();
  const qS = new THREE.Quaternion();
  const Z = new V3(0, 0, 1);
  /**
   * st: {t, studioK, booster:{pos, tilt}, upper:{pos, quat, visible}, veh (for vehicle.update), pad:{te, clamps},
   *      grab:{x, z, arms}, smokeT, foil:{pos, k}, bob}
   */
  const frame = (st, cam) => {
    const t = st.t;
    const studioK = st.studioK ?? 0;
    O.set(cam.tx, cam.ty, cam.tz);
    camW.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    const camH = camW.y;
    const above = THREE.MathUtils.smoothstep(camH, CLOUD.base + 200, CLOUD.top + 300);
    const [el, az] = sunAt(Math.min(t, EV.touch));
    const sd = sunDir(el, az);
    domeU.uSun.value.copy(sd);
    domeU.uH.value = Math.max(0, camH);
    domeU.uStudio.value = studioK;
    domeU.uAbove.value = above;
    scene.environment = studioK > 0.5 ? studioEnv : envFor(above > 0.5 ? 'above' : 'under');
    scene.environmentIntensity = studioK > 0.5 ? 0.9 : 0.8;
    // lights: under the deck, a soft overcast (a weak, wide sun for gentle shading); above, the full Sun
    const below = 1 - above;
    if (studioK > 0.5) {
      sun.color.set('#fff8ef');
      sun.intensity = 2.4;
      hemi.color.set('#f6f9ff');
      hemi.groundColor.set('#b9c0c6');
      hemi.intensity = 0.75;
      fill.intensity = 0.55;
      fill.position.set(-6, -2, 5);
      fill.target.position.set(0, 0, 0);
    } else {
      sun.color.set('#fff4e6');
      sun.intensity = 0.7 * below + 3.0 * above;
      hemi.color.set(below > 0.5 ? '#dfe5ea' : '#cfe0f5');
      hemi.groundColor.set(below > 0.5 ? '#5e6566' : '#d9dde2');
      hemi.intensity = 1.55 * below + 0.9 * above;
      fill.intensity = 0.3 * below;
      fill.color.set('#e6ecf2');
      fill.position.set(-30, 10, 40);
      fill.target.position.set(0, 0, 0);
    }
    // haze: under the deck the far coast and sea fade into the grey
    scene.fog.color.set(below > 0.5 ? '#b5bbc1' : '#c9d6e4');
    const fogK = studioK > 0.5 ? 0 : 1;
    scene.fog.near = fogK ? (below > 0.5 ? 1500 : 30000) : 1e6;
    scene.fog.far = fogK ? (below > 0.5 ? 16000 : 160000) : 2e6;
    // ---- the floating origin
    world.position.copy(O).multiplyScalar(-1);
    const inWorld = studioK < 0.5;
    world.visible = inWorld;
    pad.g.visible = inWorld && Math.abs(cam.tx) < 60000;
    ship.g.visible = inWorld && Math.abs(cam.tx - SHIP_X) < 60000;
    fship.g.visible = foil.visible = inWorld && cam.tx > SHIP_X - 80000 && st.foil?.k > 0;
    sea.visible = inWorld;
    sea.position.set(camW.x - O.x, SEA_Y - O.y, camW.z - O.z);
    if (seaN) seaN.offset.set(camW.x / 50, -camW.z / 50).multiplyScalar(1 / 1200 * 50);
    for (const c of clouds) {
      c.visible = inWorld && camH < 60000;
      c.position.set(camW.x - O.x, c.userData.y - O.y, camW.z - O.z);
      const u = c.material.uniforms;
      u.uAbove.value = camH > c.userData.y ? 1 : 0;
      u.uCam.value.copy(camW);
      // thinner with height above it (the floor of cloud is the dome's job from far up)
      u.uK.value = 0.92 * (1 - THREE.MathUtils.smoothstep(camH, 15000, 40000));
    }
    if (st.pad) {
      pad.setTE(st.pad.te ?? 1);
      pad.setClamps(st.pad.clamps ?? 1);
    }
    if (st.grab) ship.setGrab(st.grab);
    // the drone ship rides a gentle swell [M]
    const bob = st.bob ?? t;
    ship.g.position.y = 0.25 * Math.sin(bob * 0.7);
    ship.g.rotation.x = 0.004 * Math.sin(bob * 0.53);
    ship.g.rotation.z = 0.003 * Math.sin(bob * 0.61 + 1);
    // the parafoil vignette
    if (foil.visible) {
      const k = st.foil.k;
      foil.position.set(FSHIP.x - 60 + 40 * k, SEA_Y + 2 + 60 * (1 - k), FSHIP.z + 30);
      foil.rotation.y = 0.9;
    }
    // the vehicle: root = the first stage's frame
    const bp = st.booster.pos;
    veh.root.position.copy(bp).sub(O);
    qB.setFromAxisAngle(Z, -st.booster.tilt);
    veh.root.quaternion.copy(qB);
    veh.s1.visible = st.booster.visible !== false;
    if (st.upper) {
      veh.s2.visible = st.upper.visible !== false;
      tmp.copy(st.upper.pos).sub(bp).applyQuaternion(qB.clone().invert());
      veh.s2.position.copy(tmp);
      qS.copy(qB).invert().multiply(st.upper.quat);
      veh.s2.quaternion.copy(qS);
    }
    veh.update({...st.veh, clock: st.clock ?? t, upperVis: st.upper?.visible !== false});
    const lit = st.veh.lit ?? [];
    const burn = lit.reduce((a, b) => a + b, 0) / 9;
    const nearK = 1 - THREE.MathUtils.smoothstep(bp.y, 200, 900);
    flameLight.intensity = 26000 * burn * nearK;
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    smoke.mesh.visible = pad.g.visible;
    if (smoke.mesh.visible) {
      smoke.update(st.smokeT ?? t, camW);
      smoke.material.uniforms.uFlameK.value = burn * nearK;
      smoke.material.uniforms.uFlame.value.set(0, Math.max(1, bp.y - 6), 0);
    }
    steam.mesh.visible = ship.g.visible && (st.smokeT ?? t) > EV.land;
    if (steam.mesh.visible) {
      tmp.copy(camW).sub(ship.g.position);
      steam.update(st.smokeT ?? t, tmp);
      steam.material.uniforms.uFlameK.value = burn * nearK;
      steam.material.uniforms.uFlame.value.set(0, Math.max(0.5, bp.y - 4), 0);
    }
    const lightDir = studioK > 0.5 ? new V3(0.35, 0.75, 0.55).normalize() : sd;
    aimSun(lightDir, cam.d * 0.5);
    gtao.normalMaterial.clippingPlanes = (st.veh.section ?? 0) > 0.001 ? [veh.section] : null;
    camera.fov = cam.fov ?? 30;
    camera.near = cam.d > 3000 ? 5 : cam.d > 300 ? 1 : 0.2;
    camera.far = 200000;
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
  return {renderer, scene, camera, veh, pad, ship, fship, foil, smoke, steam, composer, gtao, sun, resize, frame, project, size, setQuality, O, F};
}
