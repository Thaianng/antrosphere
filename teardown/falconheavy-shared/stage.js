// The Falcon Heavy stage: one world in the launch's frame (+x east, the launch heading [E]; +y up; +z south; origin on
// the LC-39A mount's axis at the ground). The landing zones LZ-1 / LZ-2 sit 14.9 / 14.6 km SSE [D] on the Cape, the
// drone ship OCISLY where the model puts the centre core's impact (+100 m) ~650 km out; a floating origin (the camera's
// target) keeps precision at both ends. 06/02/2018 afternoon: a clear blue sky with a few cumulus at ~700 m (FEW 2,300
// ft [S] METAR), the Sun 26.7° high in the south-west [D]; the sky darkens with height. Land west of a model coastline,
// the sea east of it, the launch smoke, the landing dust on the zones, the impact spray, the studio dome.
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
import {buildDroneShip, buildSLC40, PAD} from '../../scripts/crafts/falcon-recovery.mjs';
import {buildLZ} from '../../scripts/crafts/falcon-heavy.mjs';
import {buildVehicle, F, FH} from './vehicle.js';
import {EV, LZ1, LZ2, SHIP_X, stateAt} from './flight.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const COL = {top: '#f3f4f4', bottom: '#d9dee2'};
export const CLOUD = {y: 700}; // few cumulus at 2,300 ft [S] (METAR KTTS 20:56Z)
export const SEA_Y = -3; // the sea below the Cape's ground and the drone ship's deck (freeboard ~3 m [E])
export {SHIP_X};
/** the coastline [M]: x of the beach at a given z (south positive); 39A ~1.6 km inland, the zones ~0.7 km */
export const shoreX = (z) => 1600 + 0.38 * z;

/** the Sun [elevation, azimuth] (deg): 26.7°/232.2° at liftoff, 25.3°/233.8° at the side landings [D] */
export const sunAt = (t) => {
  const k = Math.min(1, Math.max(0, t / EV.sideTouch));
  return [26.7 - 1.4 * k, 232.2 + 1.6 * k];
};
// azimuth from north toward east; the world: +x east, −z north
export const sunDir = (el, az) => new V3(Math.sin(az * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), -Math.cos(az * D2R) * Math.cos(el * D2R));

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
  // a clear afternoon sky: pale at the horizon, blue overhead, warm round the Sun; the ground below a hazy blue-grey
  float t = clamp((e + dip) / (1.5708 + dip), 0.0, 1.0);
  vec3 hor = vec3(0.80, 0.86, 0.93);
  vec3 zen = vec3(0.24, 0.45, 0.80);
  vec3 sky = mix(hor, zen, pow(t, 0.55));
  float band = exp(-max(e + dip, 0.0) * 30.0);
  sky = mix(vec3(0.0) + vec3(0.30, 0.50, 0.90) * band, sky, dens);
  float cs = dot(d, uSun);
  sky += vec3(1.0, 0.92, 0.78) * pow(max(cs, 0.0), 12.0) * 0.25 * dens;
  sky += vec3(8.0, 7.6, 7.0) * smoothstep(0.99997, 0.99999, cs);
  float below = e + dip;
  vec3 floorC = mix(vec3(0.62, 0.70, 0.78), vec3(0.20, 0.32, 0.42), clamp(-below * 4.0, 0.0, 1.0));
  floorC = mix(floorC, vec3(0.78, 0.84, 0.90), exp(-max(-below, 0.0) * 40.0));
  vec3 col = below >= 0.0 ? sky : floorC;
  // stars in the black high up
  vec3 sc = d * 900.0;
  float px = max(length(fwidth(sc)), 1e-4);
  float dot1 = 1.0 - smoothstep(0.6 * px, 1.4 * px, length(fract(sc) - 0.5));
  col += step(0.998, hash(floor(sc))) * (px < 0.5 ? dot1 : 1.0) * step(0.0, below) * smoothstep(60000.0, 100000.0, uH) * 0.5;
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
  void main(){ vec2 p = (vW.xz + uOff) / 900.0; float c = fbm(p) * 1.15 + 0.12; float cov = smoothstep(0.66, 0.86, c);
    float dist = length(vW.xz - uCam.xz); float fade = 1.0 - smoothstep(22000.0, 34000.0, dist);
    vec3 col = mix(vec3(0.70, 0.73, 0.78), vec3(0.98, 0.98, 0.99), uAbove) * (0.86 + 0.14 * fbm(p * 3.0));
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
    u.uAbove.value = 0;
    u.uH.value = key === 'above' ? 30000 : 0;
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
  const pad = buildSLC40({heavy: true, spacing: FH.spacing});
  world.add(pad.g);
  // the Cape west of the coastline [M], a beach strip, and the two landing zones on it
  const landMat = new THREE.MeshStandardMaterial({color: '#6b7447', roughness: 1, side: THREE.DoubleSide}); // the shape's normal ends up −y
  const sandMat = new THREE.MeshStandardMaterial({color: '#cfc3a0', roughness: 1});
  {
    const Z = 90000;
    const sh = new THREE.Shape();
    sh.moveTo(-Z, -Z);
    sh.lineTo(shoreX(-Z) - 60, -Z);
    sh.lineTo(shoreX(Z) - 60, Z);
    sh.lineTo(-Z, Z);
    sh.closePath();
    // ShapeGeometry lies in x-y; rotating −90° about x sends y to −z: build it with −z so it lands on +z
    const land = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2), landMat);
    land.position.y = -0.3;
    land.receiveShadow = true;
    world.add(land);
    const beach = new THREE.Mesh(new THREE.PlaneGeometry(90, 2 * Z * 1.08).rotateX(-Math.PI / 2), sandMat);
    beach.rotation.y = -Math.atan(0.38);
    beach.position.set(shoreX(0) - 15, -0.25, 0);
    world.add(beach);
  }
  const lz = [LZ1, LZ2].map((p) => {
    const g = buildLZ();
    g.position.set(p.x, 0, p.z);
    world.add(g);
    return g;
  });
  const ship = buildDroneShip();
  ship.g.position.set(SHIP_X, 0, 0);
  world.add(ship.g);
  // the sea (one plane under everything, following the camera; the land covers it on the Cape)
  const seaN = seaNormal();
  if (seaN) seaN.repeat.set(1200, 1200);
  const seaMat = new THREE.MeshStandardMaterial({color: '#2f5d74', roughness: 0.3, metalness: 0.0, normalMap: seaN, normalScale: new THREE.Vector2(0.6, 0.6)});
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000, 1, 1).rotateX(-Math.PI / 2), seaMat);
  sea.receiveShadow = true;
  scene.add(sea);
  // fair-weather cumulus: one sparse sheet at ~700 m
  const cloudU = {uOff: {value: new THREE.Vector2()}, uAbove: {value: 0}, uK: {value: 1}, uCam: {value: new V3()}};
  const clouds = [CLOUD.y].map((y, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(70000, 70000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, uniforms: THREE.UniformsUtils.clone(cloudU), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor}));
    m.material.uniforms.uOff.value.set(i * 3700 + 1200, i * 1900 + 800);
    m.userData = {noAO: true, y};
    m.renderOrder = 2;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  const veh = buildVehicle();
  scene.add(veh.root, ...veh.sides);
  const flameLight = new THREE.PointLight('#ffb070', 0, 0, 2);
  veh.root.add(flameLight);
  flameLight.position.set(0, -8, 0);
  // the launch smoke out of the trench (+x); the stack's height from the flight model
  const stackH = (tau) => stateAt(tau).stack.h;
  const smoke = makeSmoke({
    path: (tau) => Math.max(0, PAD.vehicleY + stackH(tau) - 1),
    deck: 1,
    trench: new V3(1, 0, 0),
    burn: (tau) => (tau < EV.liftoff + 14 ? 1 : 0),
    start: EV.ignSide,
    trailEnd: 40,
    count: 1100,
    scale: 1.05,
    tint: 0.05,
    density: () => 1,
    wind: new V3(-3.4, 0, -1.2), // from 110° at 7 kt [S] → toward the WNW
  });
  smoke.mesh.userData.noAO = true;
  world.add(smoke.mesh);
  smoke.material.uniforms.uLit.value.set('#f5f2ec');
  smoke.material.uniforms.uShade.value.set('#9ea4ab');
  // the landing dust: an orange-brown cloud off each zone that drifts west for > 30 s [S] (webcast)
  const sideH = (tau, i) => stateAt(tau).sides[i].h;
  const dust = [0, 1].map((i) => {
    const d = makeSmoke({
      path: (tau) => Math.min(22, Math.max(0, sideH(tau, i) - 0.5)), // only the last ~20 m raise dust
      deck: 0.2,
      radial: true,
      burn: (tau) => (tau < EV.sideTouch + 0.3 ? 1 : 0),
      start: EV.sideTouch - 3.5,
      trailEnd: 7,
      count: 240,
      scale: 0.36,
      tint: 0.6,
      density: (tau) => (tau < EV.sideTouch + 0.3 ? 0.6 : 0),
      life: 30,
      wind: new V3(-3.4, 0, -1.2),
    });
    d.mesh.userData.noAO = true;
    lz[i === 0 ? 1 : 0].add(d.mesh); // sides[0] (−z) lands on LZ-2, sides[1] on LZ-1
    d.material.uniforms.uLit.value.set('#d9b996');
    d.material.uniforms.uShade.value.set('#7b6656');
    d.material.uniforms.uBrown.value.set('#a7744c');
    return d;
  });
  // the centre core's impact: spray thrown up beside the ship (MINH HỌA shape)
  const spray = makeSmoke({
    path: () => 1,
    deck: 0,
    radial: true,
    burn: () => 0,
    start: EV.coreImpact - 0.3,
    trailEnd: 1.2,
    count: 260,
    scale: 0.8,
    tint: 0,
    density: () => 1,
    life: 22,
    wind: new V3(-2.0, 0, -0.8),
  });
  spray.mesh.userData.noAO = true;
  spray.mesh.position.set(SHIP_X - 100, SEA_Y + 0.5, 0);
  world.add(spray.mesh);
  spray.material.uniforms.uLit.value.set('#ffffff');
  spray.material.uniforms.uShade.value.set('#a9b4bc');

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
  const qS2 = new THREE.Quaternion();
  const placeSide = (g, p, tilt) => {
    g.position.copy(p).sub(O);
    g.quaternion.setFromAxisAngle(Z, -tilt);
  };
  /**
   * st: {t, studioK, centre:{pos, tilt}, s2:{pos, quat, visible}, sides:[{pos, tilt, visible}×2], veh (vehicle.update),
   *      pad:{te, clamps}, smokeT, bob, clock}
   */
  const frame = (st, cam) => {
    const t = st.t;
    const studioK = st.studioK ?? 0;
    O.set(cam.tx, cam.ty, cam.tz);
    camW.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    const camH = camW.y;
    const [el, az] = sunAt(Math.min(t, EV.sideTouch));
    const sd = sunDir(el, az);
    domeU.uSun.value.copy(sd);
    domeU.uH.value = Math.max(0, camH);
    domeU.uStudio.value = studioK;
    domeU.uAbove.value = 0;
    scene.environment = studioK > 0.5 ? studioEnv : envFor(camH > 15000 ? 'above' : 'under');
    scene.environmentIntensity = studioK > 0.5 ? 0.9 : 0.8;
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
      // a low afternoon Sun: warm key, blue sky fill [M] levels
      sun.color.set('#ffe9cf');
      sun.intensity = 3.0;
      hemi.color.set('#cfe0f5');
      hemi.groundColor.set('#6d6a55');
      hemi.intensity = 1.1;
      fill.intensity = 0.25;
      fill.color.set('#dbe6f2');
      fill.position.copy(sd).multiplyScalar(-40).setY(15);
      fill.target.position.set(0, 0, 0);
    }
    scene.fog.color.set('#c6d4e2');
    const fogK = studioK > 0.5 ? 0 : 1;
    scene.fog.near = fogK ? 9000 + camH * 0.6 : 1e6;
    scene.fog.far = fogK ? 70000 + camH * 3 : 2e6;
    // ---- the floating origin
    world.position.copy(O).multiplyScalar(-1);
    const inWorld = studioK < 0.5;
    world.visible = inWorld;
    pad.g.visible = inWorld && Math.hypot(cam.tx, cam.tz) < 60000;
    for (const g of lz) g.visible = inWorld && Math.hypot(cam.tx - LZ1.x, cam.tz - LZ1.z) < 60000;
    ship.g.visible = inWorld && Math.abs(cam.tx - SHIP_X) < 60000;
    sea.visible = inWorld;
    sea.position.set(camW.x - O.x, SEA_Y - O.y, camW.z - O.z);
    if (seaN) seaN.offset.set(camW.x / 50, -camW.z / 50).multiplyScalar(1 / 1200 * 50);
    for (const c of clouds) {
      c.visible = inWorld && camH < 60000;
      c.position.set(camW.x - O.x, c.userData.y - O.y, camW.z - O.z);
      const u = c.material.uniforms;
      u.uAbove.value = camH > c.userData.y ? 1 : 0;
      u.uCam.value.copy(camW);
      u.uK.value = 0.9 * (1 - THREE.MathUtils.smoothstep(camH, 15000, 40000));
    }
    if (st.pad) {
      pad.setTE(st.pad.te ?? 1);
      pad.setClamps(st.pad.clamps ?? 1);
    }
    ship.setGrab({x: -31, z: -9, arms: 0});
    const bob = st.bob ?? t;
    ship.g.position.y = 0.25 * Math.sin(bob * 0.7);
    ship.g.rotation.x = 0.004 * Math.sin(bob * 0.53);
    ship.g.rotation.z = 0.003 * Math.sin(bob * 0.61 + 1);
    // ---- the vehicles: the centre core's frame carries stage 2 until it separates
    const cp = st.centre.pos;
    veh.root.position.copy(cp).sub(O);
    qB.setFromAxisAngle(Z, -st.centre.tilt);
    veh.root.quaternion.copy(qB);
    veh.centre.s1.visible = st.centre.visible !== false;
    if (st.s2) {
      veh.s2.visible = st.s2.visible !== false;
      tmp.copy(st.s2.pos).sub(cp).applyQuaternion(qB.clone().invert());
      veh.s2.position.copy(tmp);
      qS2.copy(qB).invert().multiply(st.s2.quat);
      veh.s2.quaternion.copy(qS2);
    }
    st.sides.forEach((sd2, i) => {
      placeSide(veh.sides[i], sd2.pos, sd2.tilt);
      veh.sides[i].visible = sd2.visible !== false;
    });
    veh.update({...st.veh, clock: st.clock ?? t, upperVis: st.s2?.visible !== false});
    const lit = [...(st.veh.centre?.lit ?? []), ...(st.veh.sides?.[0]?.lit ?? []), ...(st.veh.sides?.[1]?.lit ?? [])];
    const burn = lit.reduce((a, b) => a + b, 0) / 27;
    const nearK = 1 - THREE.MathUtils.smoothstep(cp.y, 200, 900);
    flameLight.intensity = 60000 * burn * nearK;
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    smoke.mesh.visible = pad.g.visible;
    if (smoke.mesh.visible) {
      smoke.update(st.smokeT ?? t, camW);
      smoke.material.uniforms.uFlameK.value = burn * nearK;
      smoke.material.uniforms.uFlame.value.set(0, Math.max(1, cp.y - 6), 0);
    }
    dust.forEach((d, i) => {
      const g = lz[i === 0 ? 1 : 0];
      d.mesh.visible = g.visible && (st.smokeT ?? t) > EV.sideTouch - 3.5;
      if (d.mesh.visible) {
        tmp.copy(camW).sub(g.position);
        d.update(st.smokeT ?? t, tmp);
        const sp = st.sides[i].pos;
        const sl = (st.veh.sides?.[i]?.lit ?? [0])[0];
        d.material.uniforms.uFlameK.value = sl * (1 - THREE.MathUtils.smoothstep(sp.y, 30, 300));
        d.material.uniforms.uFlame.value.set(0, Math.max(0.5, sp.y - 4), 0);
      }
    });
    spray.mesh.visible = ship.g.visible && (st.smokeT ?? t) > EV.coreImpact - 0.3;
    if (spray.mesh.visible) {
      tmp.copy(camW).sub(spray.mesh.position);
      spray.update(st.smokeT ?? t, tmp);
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
  return {renderer, scene, camera, veh, pad, ship, lz, smoke, dust, spray, composer, gtao, sun, resize, frame, project, size, setQuality, O, F};
}
