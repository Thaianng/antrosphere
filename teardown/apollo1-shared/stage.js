// Apollo 1's stage, three looks on one renderer:
//  - studio: the pale room of every teardown, the CSM alone;
//  - pad: LC-34 after dark on 27 January 1967 (sunset ~17:50 EST, the test ran past 18:30 [S/E]): a deep blue-black
//    sky with stars, floodlights on the vehicle, the umbilical tower and the service structure (site.js); the stack on
//    the pedestal;
//  - dark: the cabin alone in the dark for the fire and the rescue (a schematic: no room, no tower).
// The camera is {tx, ty, tz, az, el, d, sx, sy, fov} (radians) or {pos, look}; in pad mode the world is the pad frame.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {buildCraft} from './craft.js';
import {buildSite, PED} from './site.js';

const V3 = THREE.Vector3;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2'};
const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `varying vec3 vD; uniform vec3 uTop; uniform vec3 uBot; uniform float uPad; uniform float uDark;
  float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main(){ vec3 d = normalize(vD);
    vec3 studio = mix(uBot, uTop, smoothstep(-0.3, 0.6, d.y));
    // the evening sky: a last glow low in the west (-x), deep blue overhead, stars
    float w = max(0.0, -d.x) * exp(-max(0.0, d.y) * 9.0);
    vec3 night = mix(vec3(0.012, 0.018, 0.04), vec3(0.03, 0.045, 0.09), exp(-max(0.0, d.y) * 3.0)) + vec3(0.09, 0.05, 0.03) * w;
    vec3 c = floor(d * 600.0); float s = h(c); float star = step(0.9975, s) * smoothstep(0.02, 0.3, d.y) * (0.4 + 0.6 * h(c + 1.0));
    night += vec3(star) * 0.9;
    vec3 col = mix(studio, night, uPad);
    col = mix(col, vec3(0.008, 0.009, 0.011), uDark);
    gl_FragColor = vec4(col, 1.0); }`;

export function createApolloStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.bg);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 5000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.7;
  gtao.updateGtaoMaterial({radius: 0.1, distanceExponent: 1.4, thickness: 0.5, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
  gtao.updatePdMaterial({lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16});
  {
    const hide = gtao._overrideVisibility.bind(gtao);
    gtao._overrideVisibility = function () {
      hide();
      this.scene.traverse((o) => {
        if ((o.userData.noAO || o.isPoints) && o.visible) {
          o.visible = false;
          this._visibilityCache.push(o);
        }
      });
    };
  }
  composer.addPass(gtao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.25, 0.35, 1.5);
  composer.addPass(sanitizePass()); // NaN/Inf guard: bloom would smear one bad pixel over the frame
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const domeU = {uTop: {value: new THREE.Color(COL.top)}, uBot: {value: new THREE.Color(COL.bottom)}, uPad: {value: 0}, uDark: {value: 0}};
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: domeU, side: THREE.BackSide, depthWrite: false, toneMapped: false, fog: false}));
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  dome.userData.noAO = true;
  scene.add(dome);

  const pm = new THREE.PMREMGenerator(renderer);
  const envStudio = (() => {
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
    return pm.fromScene(env, 0.02).texture;
  })();
  const envNight = (() => {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#05070c');
    const s = new THREE.Mesh(new THREE.PlaneGeometry(6, 2), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffe2b8').multiplyScalar(3), side: THREE.DoubleSide}));
    s.position.set(-10, -2, -10);
    s.lookAt(0, 0, 0);
    env.add(s);
    return pm.fromScene(env, 0.04).texture;
  })();
  pm.dispose();
  scene.environment = envStudio;

  const STUDIO_SUN = new V3(0.45, 0.78, 0.43).normalize();
  const sun = new THREE.DirectionalLight('#fff8ef', 2.4);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 80});
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 5;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.01;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#f6f9ff', '#b9c0c6', 0.75);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  scene.add(fill, fill.target);
  const cabinLamp = new THREE.PointLight('#cfe0ff', 0, 5, 1.5); // the dark mode's work light inside the cabin
  scene.add(cabinLamp);

  const site = buildSite();
  site.root.visible = false;
  scene.add(site.root);
  const craft = buildCraft();
  const holder = new THREE.Group();
  holder.add(craft.root);
  scene.add(holder);
  const STACK_Y = PED - (craft.B.root.userData.stackBase ?? -58);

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
  const cA = new THREE.Color();
  /** st: craft state + {mode: 'studio' | 'pad' | 'dark', shadowExt}; cam as above */
  const frame = (st, cam) => {
    const mode = st.mode ?? 'studio';
    const pad = mode === 'pad';
    const dark = mode === 'dark';
    site.root.visible = pad;
    holder.position.set(0, pad ? STACK_Y : 0, 0);
    craft.update({...st, stack: pad, les: pad || st.les, px: size.h * renderer.getPixelRatio() * 0.9});
    if (cam.pos) {
      camera.position.copy(cam.pos);
      camera.up.set(0, 1, 0);
      camera.lookAt(cam.look);
    } else {
      camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
      camera.up.set(0, 1, 0);
      camera.lookAt(cam.tx, cam.ty, cam.tz);
    }
    camera.fov = cam.fov ?? 30;
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.near = pad ? 0.3 : 0.03;
    camera.far = 5000;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    domeU.uPad.value = pad ? 1 : 0;
    domeU.uDark.value = dark ? 1 : 0;
    scene.background.set(COL.bg).lerp(cA.set('#000000'), pad || dark ? 1 : 0);
    for (const L of site.lights) L.intensity = pad ? 14000 : 0;
    const T = cam.pos ? cam.look : new V3(cam.tx, cam.ty, cam.tz);
    if (pad) {
      scene.environment = envNight;
      scene.environmentIntensity = 0.25;
      sun.intensity = 0.35; // moonless: a faint sky light so the silhouettes read [E]
      sun.color.set('#9fb4d8');
      sun.position.set(-40, 60, 30).add(T);
      hemi.intensity = 0.12;
      hemi.color.set('#30405e');
      fill.intensity = 0.0;
      cabinLamp.intensity = 0;
    } else if (dark) {
      scene.environment = envNight;
      scene.environmentIntensity = 0.15;
      sun.intensity = 0.35;
      sun.color.set('#b8c8e0');
      sun.position.copy(STUDIO_SUN).multiplyScalar(30).add(T);
      hemi.intensity = 0.05;
      hemi.color.set('#30405e');
      fill.intensity = 0.25;
      cabinLamp.intensity = st.cabinLamp ?? 1.2;
      cabinLamp.position.set(0.2, 1.7, 0.3);
    } else {
      scene.environment = envStudio;
      scene.environmentIntensity = 0.9;
      sun.intensity = 2.4;
      sun.color.set('#fff8ef');
      sun.position.copy(STUDIO_SUN).multiplyScalar(40).add(T);
      hemi.intensity = 0.75;
      hemi.color.set('#f6f9ff');
      fill.intensity = 0.55;
      cabinLamp.intensity = st.cabinLamp ?? 0.6;
      cabinLamp.position.set(0.2, 1.7, 0.3);
    }
    sun.target.position.copy(T);
    fill.position.copy(camera.position);
    fill.target.position.copy(T);
    const ext = st.shadowExt ?? 5;
    if (sun.shadow.camera.right !== ext) {
      Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext, far: ext * 20});
      sun.shadow.camera.updateProjectionMatrix();
    }
    stabilize(sun);
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [craft.section] : null;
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
  return {renderer, scene, camera, craft, holder, site, composer, gtao, sun, resize, frame, project, size, setQuality, STACK_Y};
}
