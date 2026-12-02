// Cassini's stage. Two places, blended by titanK: the pale studio of the Voyager pages (a gradient dome, no floor, a
// key light from the upper right, GTAO, a box-light environment) for the orbiter, and Titan for Huygens: the dome takes
// the haze colours of the altitude (dim blue-brown above the haze, orange inside it, a darker brown horizon near the
// ground), the light goes weak and diffuse, exponential fog hides the ground until the last kilometres, and the
// ground is DISR's: a dark sandy plain with rounded ice pebbles 3-15 cm. Bloom takes only what runs over 1 (the
// plume's core, the entry glow). frame(state, cam) poses the craft and draws; cam targets in the craft frame.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {buildCraft} from './craft.js';

const V3 = THREE.Vector3;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2'};
// Titan's sky by altitude (km): [h, top, horizon]. Illustrative colours after DISR's descent imagery
const SKY = [
  [0, '#cfa679', '#9c7349'],
  [5, '#d5ad80', '#b48653'],
  [40, '#d9b184', '#c99764'],
  [120, '#b9875a', '#d49d62'],
  [250, '#6b5a5e', '#c98a4a'],
  [600, '#2e2c3c', '#a8703e'],
];

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `uniform vec3 uTop; uniform vec3 uBot; uniform vec3 uTTop; uniform vec3 uTBot; uniform float uTitan; varying vec3 vD;
  void main(){ float k = clamp(vD.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
    vec2 g = vec2(atan(vD.z, vD.x) * 36.0 / 6.2832, asin(clamp(vD.y, -1.0, 1.0)) * 18.0 / 3.1416);
    vec2 f = abs(fract(g) - 0.5);
    float dot_ = (1.0 - smoothstep(0.02, 0.045, length(f))) * (1.0 - uTitan);
    vec3 studio = mix(uBot, uTop, k) - dot_ * 0.035;
    // Titan: the haze is brightest at the horizon from inside it; below the horizon it darkens toward the ground
    float up = clamp(vD.y, -1.0, 1.0);
    float kk = pow(clamp(up, 0.0, 1.0), 0.55);
    vec3 titan = mix(uTBot, uTTop, kk);
    titan = mix(titan, uTBot * 0.72, clamp(-up * 2.5, 0.0, 1.0));
    gl_FragColor = vec4(mix(studio, titan, uTitan), 1.0); }`;

// the ground, a pure function of nothing: canvas-made at load
function titanGround() {
  const g = new THREE.Group();
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1024;
  const x = cv.getContext('2d');
  x.fillStyle = '#7a5434';
  x.fillRect(0, 0, 1024, 1024);
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 9000; i++) {
    const r = 1 + rnd() * 5;
    const v = 70 + rnd() * 60;
    x.fillStyle = `rgba(${v + 40},${v * 0.72},${v * 0.42},${0.25 + rnd() * 0.35})`;
    x.beginPath();
    x.arc(rnd() * 1024, rnd() * 1024, r, 0, Math.PI * 2);
    x.fill();
  }
  for (let i = 0; i < 40; i++) {
    const r = 40 + rnd() * 120;
    const gr = x.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, 'rgba(60,38,22,.35)');
    gr.addColorStop(1, 'rgba(60,38,22,0)');
    x.save();
    x.translate(rnd() * 1024, rnd() * 1024);
    x.fillStyle = gr;
    x.fillRect(-r, -r, 2 * r, 2 * r);
    x.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(60, 60);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const plane = new THREE.Mesh(new THREE.CircleGeometry(600, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: tex, roughness: 0.95, metalness: 0}));
  plane.receiveShadow = true;
  g.add(plane);
  // pebbles: rounded water-ice cobbles, 3-15 cm (Tomasko 2005), denser near the probe for the landing shot
  const N = 1400;
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const mat = new THREE.MeshStandardMaterial({color: '#c9a27a', roughness: 0.8});
  const im = new THREE.InstancedMesh(geo, mat, N);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  for (let i = 0; i < N; i++) {
    const r = 0.5 + Math.pow(rnd(), 0.8) * 14;
    const a = rnd() * Math.PI * 2;
    const s = 0.015 + Math.pow(rnd(), 2.2) * 0.06;
    q.setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3));
    m4.compose(new V3(Math.cos(a) * r, s * 0.35, Math.sin(a) * r), q, new V3(s * (1 + rnd() * 0.5), s * (0.55 + rnd() * 0.3), s));
    im.setMatrixAt(i, m4);
    const c = new THREE.Color('#c9a27a').multiplyScalar(0.75 + rnd() * 0.4);
    im.setColorAt(i, c);
  }
  im.castShadow = true;
  im.receiveShadow = true;
  g.add(im);
  return g;
}

// haze motes streaming past the probe: the sense of falling
function makeMotes() {
  const N = 900;
  const pos = new Float32Array(N * 3);
  let seed = 3;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (rnd() - 0.5) * 60;
    pos[i * 3 + 1] = rnd();
    pos[i * 3 + 2] = (rnd() - 0.5) * 60;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: {uOff: {value: 0}, uK: {value: 0}, uCol: {value: new THREE.Color('#fff0dc')}, uL: {value: 70}},
    vertexShader: /* glsl */ `uniform float uOff; uniform float uL; varying float vA;
      void main(){ vec3 p = position; p.y = (fract(p.y + uOff) - 0.5) * uL; vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv; float d = -mv.z; vA = clamp(1.0 - d / 60.0, 0.0, 1.0); gl_PointSize = clamp(90.0 / d, 1.0, 5.0); }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform vec3 uCol; varying float vA;
      void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float a = (1.0 - smoothstep(0.2, 1.0, length(c))) * vA * uK; if (a < 0.01) discard; gl_FragColor = vec4(uCol * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.noAO = true;
  return pts;
}

export function createCassiniStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.bg);
  scene.fog = new THREE.FogExp2('#c99764', 0);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 900);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.75;
  gtao.updateGtaoMaterial({radius: 0.14, distanceExponent: 1.4, thickness: 0.8, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
  gtao.updatePdMaterial({lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16});
  {
    // volumes and glows stay out of GTAO's normal pass, or they print a pale box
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.22, 0.3, 1.6);
  composer.addPass(sanitizePass()); // NaN/Inf guard: bloom would smear one bad pixel over the frame
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const domeU = {
    uTop: {value: new THREE.Color(COL.top)},
    uBot: {value: new THREE.Color(COL.bottom)},
    uTTop: {value: new THREE.Color()},
    uTBot: {value: new THREE.Color()},
    uTitan: {value: 0},
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: domeU, side: THREE.BackSide, depthWrite: false, toneMapped: false, fog: false}));
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  dome.userData.noAO = true;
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
    const g = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({color: '#aeb6bd', side: THREE.DoubleSide}));
    g.rotation.x = -Math.PI / 2;
    g.position.y = -6;
    env.add(g);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.02).texture;
    scene.environmentIntensity = 0.9;
    pm.dispose();
  }
  const SUN_DIR = new V3(0.45, 0.78, 0.43).normalize();
  const sun = new THREE.DirectionalLight('#fff8ef', 2.4);
  sun.castShadow = true;
  const EXT = 7.5;
  Object.assign(sun.shadow.camera, {left: -EXT, right: EXT, top: EXT, bottom: -EXT, near: 0.5, far: 40});
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 6;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#f6f9ff', '#b9c0c6', 0.75);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  fill.position.set(-6, -2, 5);
  scene.add(fill);

  const craft = buildCraft();
  scene.add(craft.root);
  const ground = titanGround();
  ground.visible = false;
  scene.add(ground);
  const motes = makeMotes();
  scene.add(motes);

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
  const cS = new THREE.Color();
  const cA = new THREE.Color();
  const cB = new THREE.Color();
  const skyAt = (hk) => {
    let i = 0;
    while (i < SKY.length - 2 && hk > SKY[i + 1][0]) i++;
    const [h0, t0, b0] = SKY[i];
    const [h1, t1, b1] = SKY[i + 1];
    const f = Math.min(1, Math.max(0, (hk - h0) / (h1 - h0)));
    domeU.uTTop.value.set(t0).lerp(cA.set(t1), f);
    domeU.uTBot.value.set(b0).lerp(cB.set(b1), f);
  };
  /**
   * st: craft state + {titanK, alt (m, Titan), clock, moteK}; cam: {tx, ty, tz, az, el, d, sx, sy}
   */
  const frame = (st, cam) => {
    craft.update(st);
    const tk = st.titanK ?? 0;
    const hk = (st.alt ?? 0) / 1000;
    skyAt(hk);
    domeU.uTitan.value = tk;
    scene.background.set(COL.bg).lerp(cS.copy(domeU.uTBot.value), tk);
    // light: Titan's surface gets ~0.1 % of Earth's sunlight through the haze; shown brighter, but weak, warm, diffuse
    const sunK = 1 - tk * (0.55 + 0.3 * (1 - Math.min(1, hk / 150)));
    sun.intensity = 2.4 * sunK;
    sun.color.set('#fff8ef').lerp(cA.set('#ffcf98'), tk);
    hemi.color.set('#f6f9ff').lerp(cA.set('#f3c28a'), tk);
    hemi.groundColor.set('#b9c0c6').lerp(cA.set('#7a5434'), tk);
    hemi.intensity = 0.75 + 0.35 * tk;
    fill.intensity = 0.55 * (1 - 0.5 * tk);
    scene.environmentIntensity = 0.9 * (1 - 0.45 * tk);
    // fog: none in the studio; in the haze it hides the ground until ~2 km
    scene.fog.color.copy(domeU.uTBot.value);
    scene.fog.density = tk > 0.5 ? 0.0009 + 0.006 * Math.min(1, hk / 2) : 0;
    // the ground under the probe (probe frame: origin at the descent module's centre, 0.42 m above its foredome)
    const gy = -(st.alt ?? 1e9) - 0.42;
    ground.visible = tk > 0.5 && st.alt < 2500;
    ground.position.y = gy;
    // motes
    motes.visible = tk > 0.5 && (st.moteK ?? 0) > 0.01;
    motes.material.uniforms.uOff.value = st.moteOff ?? 0;
    motes.material.uniforms.uK.value = (st.moteK ?? 0) * tk;
    motes.material.uniforms.uCol.value.set(hk > 200 ? '#ffd9b0' : '#fff0dc');
    // sun and shadow frustum follow the target
    const T = new V3(cam.tx, cam.ty, cam.tz);
    sun.position.copy(SUN_DIR).multiplyScalar(18).add(T);
    sun.target.position.copy(T);
    const ext = st.shadowExt ?? EXT;
    if (sun.shadow.camera.right !== ext) {
      Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext});
      sun.shadow.camera.updateProjectionMatrix();
    }
    stabilize(sun);
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [craft.section] : null;
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.near = cam.d > 40 ? 0.3 : 0.05;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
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
  return {renderer, scene, camera, craft, composer, gtao, sun, resize, frame, project, size, setQuality};
}
