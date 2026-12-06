// The Saturn V's stage: the Titan studio scaled to a 111 m rocket (a gradient dome, no floor: the stack floats once it
// is up), the morning Sun of 16 July 1969 from the east, GTAO, soft boxes for the metal. Near the ground the dome turns
// into a hazy sky over LC-39A (pad.js) and the smoke rolls out along the flame trench. The shadow box follows the
// camera's target, so a close-up of one engine keeps sharp shadows. frame(state, cam) poses the rocket and draws one
// frame. cam: {tx, ty, tz, az, el, d, sx, sy, roll} (radians, metres), target in the rocket frame.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {makeSmoke} from '../titan-shared/exhaust.js';
import {EV, H0, T0, TAB} from './flight.js';
import {buildPad} from './pad.js';
import {buildRocket} from './rocket.js';

const V3 = THREE.Vector3;
/** the rocket-frame height of the ML deck: the F-1 exits hang ~1.9 m below it into the hole (PAD-FACTS §1) */
export const PAD_LIFT = 1.9;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2', sky: '#a7c1d8', haze: '#e6ecef'};

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
// uSky 0..1: the studio gradient (0) or, near the ground, a sky: hazy at the horizon, bluer overhead (1)
const DOME_FRAG = /* glsl */ `uniform vec3 uTop; uniform vec3 uBot; uniform float uSky; varying vec3 vD;
  void main(){ float k = clamp(vD.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
    k = mix(k, pow(clamp(vD.y, 0.0, 1.0), 0.5), uSky);
    // a faint dotted grid on the dome, so the turn reads
    vec2 g = vec2(atan(vD.z, vD.x) * 36.0 / 6.2832, asin(clamp(vD.y, -1.0, 1.0)) * 18.0 / 3.1416);
    vec2 f = abs(fract(g) - 0.5);
    float dot_ = 1.0 - smoothstep(0.02, 0.045, length(f));
    vec3 c = mix(uBot, uTop, k);
    gl_FragColor = vec4(c - dot_ * 0.035 * (1.0 - uSky), 1.0); }`;

export function createSaturnStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.bg);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.3, 9000);
  // atmospheric haze near the ground only (its range is pushed out of reach in the studio)
  scene.fog = new THREE.Fog(COL.haze, 1e5, 2e5);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.75;
  gtao.updateGtaoMaterial({radius: 0.5, distanceExponent: 1.4, thickness: 0.8, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
  gtao.updatePdMaterial({lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16});
  // the volumes (plumes, smoke, the dome) must stay out of GTAO's normal pass: as solid shapes they print pale boxes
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
  // bloom takes only what runs over 1 (the flame cores, the hot smoke), so the studio whites stay crisp
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.26, 0.3, 1.7);
  composer.addPass(sanitizePass()); // NaN/Inf guard: bloom would smear one bad pixel over the frame
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(4000, 48, 24),
    new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: {uTop: {value: new THREE.Color(COL.top)}, uBot: {value: new THREE.Color(COL.bottom)}, uSky: {value: 0}}, side: THREE.BackSide, depthWrite: false, toneMapped: false}),
  );
  dome.renderOrder = -10;
  dome.userData.noAO = true;
  dome.frustumCulled = false;
  scene.add(dome);

  {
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
    // a dark wall behind: a reflected horizon line along the white tanks reads their roundness
    box(40, 4, new V3(0, -1, -16), 0.25);
    const g = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({color: '#aeb6bd', side: THREE.DoubleSide}));
    g.rotation.x = -Math.PI / 2;
    g.position.y = -6;
    env.add(g);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.02).texture;
    scene.environmentIntensity = 0.9;
    pm.dispose();
  }
  // 09:32 EDT: the Sun about 37° up, a little north of east (pad frame: +x north, +z east)
  const SUN_DIR = new V3(0.1, 0.6, 0.79).normalize();
  const sun = new THREE.DirectionalLight('#fff8ef', 2.4);
  sun.castShadow = true;
  const EXT = 60;
  Object.assign(sun.shadow.camera, {left: -EXT, right: EXT, top: EXT, bottom: -EXT, near: 1, far: 160});
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 6;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const aimSun = (cx, cy, cz, ext, cap = 60) => {
    // the shadow box shrinks to what the camera looks at, from the whole pad down to one engine
    const e = Math.min(cap, Math.max(3, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, far: Math.max(320, e * 6)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(cx, cy, cz);
    sun.position.copy(SUN_DIR).multiplyScalar(Math.max(160, e * 2.6)).add(sun.target.position);
    stabilize(sun);
  };
  aimSun(0, 55, 0, 60);
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#f6f9ff', '#b9c0c6', 0.75));
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  fill.position.set(-6, -2, 5);
  scene.add(fill);

  const rocket = buildRocket();
  scene.add(rocket.root);
  // the solid motors' light on the pad, the tower and the cloud (only near the ground)
  const flameLight = new THREE.PointLight('#ffb468', 0, 0, 2);
  flameLight.position.set(0, -8, 0);
  rocket.root.add(flameLight);

  // the ground: LC-39A (pad.js) and the smoke, in the pad frame (ML deck at y = 0); it sinks under the rocket
  const ground = new THREE.Group();
  scene.add(ground);
  const pad = buildPad();
  ground.add(pad.root);
  const altAt = (tau) => {
    const u = Math.min(TAB.n - 1.0001, Math.max(0, (tau - T0) / TAB.DT));
    const i = Math.floor(u);
    return TAB.h[i] + (TAB.h[i + 1] - TAB.h[i]) * (u - i) - TAB.h[0];
  };
  // the exhaust goes down the ML's hole onto the wedge and out both ways along the trench, rolling up over the hardstand
  const smoke = makeSmoke({
    path: (tau) => altAt(tau) - PAD_LIFT - pad.padTop,
    deck: pad.padTop,
    trench: pad.trench,
    burn: (tau) => (tau < EV.oeco ? 1 : 0),
    start: EV.ign5,
    trailEnd: 75,
    count: 1800,
    scale: 2.3,
    tint: 0.12,
    density: (tau) => (tau < EV.ign5 + 1 ? 0.3 : 1),
  });
  smoke.mesh.userData.noAO = true;
  ground.add(smoke.mesh);
  const camLocal = new V3();
  const SKY = new THREE.Color(COL.sky);
  const HAZE = new THREE.Color(COL.haze);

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
  const frame = (st, cam) => {
    rocket.update(st);
    const h = Math.max(0, st.h - H0);
    ground.position.y = PAD_LIFT - h;
    // the cutaway is read against the studio sky: the pad steps out while the section is open
    pad.root.visible = h < 9000 && (st.section ?? 0) < 0.5;
    smoke.mesh.visible = pad.root.visible;
    pad.update?.(st);
    // near the ground: sky, haze, the flame's light; up high: the studio
    const padK = 1 - THREE.MathUtils.smoothstep(h, 1500, 7000);
    const du = dome.material.uniforms;
    du.uSky.value = padK;
    du.uTop.value.set(COL.top).lerp(SKY, padK);
    du.uBot.value.set(COL.bottom).lerp(HAZE, padK);
    scene.background.set(COL.bg).lerp(HAZE, padK);
    scene.fog.near = padK > 0.01 ? 600 / padK : 1e5;
    scene.fog.far = padK > 0.01 ? 5200 / padK : 2e5;
    const b = st.burn ?? {};
    const burn = ((b.f1c ?? 0) + 2 * (b.f1a ?? 0) + 2 * (b.f1b ?? 0)) / 5;
    flameLight.intensity = 9000 * burn * padK;
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    aimSun(cam.tx, cam.ty, cam.tz, cam.d * 0.42, padK > 0.5 && h < 300 ? 160 : 70);
    // GTAO's normal pass has to cut where the section cuts, or the cut half comes back as a pale ghost
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [rocket.section] : null;
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    // roll tips the tall stack across the 16:9 frame
    if (cam.roll) camera.rotateZ(cam.roll);
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    ground.updateMatrixWorld();
    camLocal.copy(camera.position);
    ground.worldToLocal(camLocal);
    smoke.update(st.t ?? 0, camLocal);
    const su = smoke.material.uniforms;
    su.uSun.value.copy(SUN_DIR).transformDirection(camera.matrixWorldInverse);
    su.uFlameDir.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    su.uFlame.value.set(0, h - PAD_LIFT - 8, 0);
    su.uFlameK.value = burn * padK;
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
  return {renderer, scene, camera, rocket, pad, smoke, ground, composer, gtao, sun, resize, frame, project, size, setQuality};
}
