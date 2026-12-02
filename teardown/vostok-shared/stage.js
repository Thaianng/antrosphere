// Vostok 1's stage: Tyuratam on the morning of 12 April 1961 (09:07 Moscow time, cloudless [S]; the Sun ~47 deg up at
// azimuth ~142 deg, FACTS 4a [D]). The sky is a dome: a day sky that darkens to black as the air thins, the Sun with its
// glare, and the Earth ray-cast as a sphere under the camera (the spring steppe from the pad; the curved, cloud-flecked
// Earth and the blue limb from orbit). Light: the Sun, the sky, the flames. The rocket pivots about PIVOT at the world
// origin; the ground moves. World frame: +x = down range (azimuth 37.5 deg, north-east), +y up, +z = azimuth 127.5 deg.
// The pad is Site 1 from teardown/r7-shared/site.js (the same pad, Gagarin's Start), its floodlights off by day.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {makeSmoke} from '../titan-shared/exhaust.js';
import {buildSite, NOZ, PIT} from '../r7-shared/site.js';
import {stateAt} from './flight.js';
import {buildRocket} from './rocket.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const PIVOT = 14.0;
export const SUN_DIR = (() => {
  const rel = (142 - 37.5) * D2R;
  const el = 47 * D2R;
  return new V3(Math.cos(rel) * Math.cos(el), Math.sin(el), Math.sin(rel) * Math.cos(el)).normalize();
})();

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `
  uniform float uH; uniform vec2 uOff; uniform vec3 uSun; uniform vec3 uZen; uniform vec3 uHor; uniform float uSpace;
  uniform vec3 uGround; varying vec3 vD;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 6; i++){ a += w * vn(p); p = p * 2.03 + 17.1; w *= 0.5; } return a; }
  const float RE = 6371000.0;
  void main(){
    vec3 d = normalize(vD);
    float H = max(uH, 2.0);
    float b = (RE + H) * d.y;
    float c = 2.0 * RE * H + H * H;
    float disc = b * b - c;
    float t = -b - sqrt(max(disc, 0.0));
    float dip = acos(clamp(RE / (RE + H), 0.0, 1.0));
    float e = asin(clamp(d.y, -1.0, 1.0)) + dip;
    float sd = max(dot(d, uSun), 0.0);
    vec3 col;
    if (disc > 0.0 && t > 0.0){
      vec3 P = vec3(0.0, RE + H, 0.0) + d * t;
      vec3 n = normalize(P);
      vec2 g = vec2(RE * atan(P.x, P.y), RE * atan(P.z, P.y)) + uOff;
      float n1 = fbm(g / 9000.0);
      float n2 = fbm(g / 1700.0 + 3.0);
      float n3 = fbm(g / 60000.0 + 9.0);
      float n4 = fbm(g / 260000.0 + 21.0);
      // spring steppe: dry tan with green flushes; darker patches; at the large scale seas and darker land
      vec3 alb = mix(vec3(0.50, 0.46, 0.34), vec3(0.42, 0.45, 0.30), smoothstep(0.35, 0.75, n1));
      alb = mix(alb, vec3(0.36, 0.34, 0.27), smoothstep(0.45, 0.75, n3) * 0.6);
      alb *= 0.86 + 0.28 * n2;
      float sea = smoothstep(0.56, 0.6, n4) * smoothstep(60000.0, 400000.0, length(g - uOff));
      alb = mix(alb, vec3(0.06, 0.12, 0.22), sea);
      float lam = max(dot(n, uSun), 0.0);
      vec3 gcol = uGround * alb * (0.18 + 1.25 * lam);
      // fair-weather cumulus far from the pad, more of them in the distance (the sky over the pad was cloudless [S])
      float cl = smoothstep(0.6, 0.78, fbm(g / 14000.0 + vec2(41.0, 7.0))) * smoothstep(30000.0, 220000.0, length(g - uOff));
      gcol = mix(gcol, vec3(1.0) * (0.25 + 1.05 * lam), cl * 0.9);
      float haze = 1.0 - exp(-t / (H < 20000.0 ? 60000.0 : 380000.0));
      col = mix(gcol, uHor, clamp(haze, 0.0, 1.0) * (H < 60000.0 ? 1.0 : 0.85));
    } else {
      float up = clamp(e / 1.2, 0.0, 1.0);
      col = mix(uHor, uZen, pow(up, 0.45));
      // the limb from above the air: a bright blue band on the horizon, black above
      float bq = e / max(0.004, 0.06 * (1.0 - smoothstep(30000.0, 200000.0, H)) + 0.012);
      float band = exp(-bq * bq); // not pow(): e < 0 near the horizon gives NaN on D3D
      col = mix(col, vec3(0.42, 0.62, 0.95), band * uSpace * 0.9);
      // the Sun and its glare
      col += vec3(1.0, 0.95, 0.85) * (pow(sd, 900.0) * 30.0 + pow(sd, 60.0) * 0.35 * (1.0 - 0.5 * uSpace) + pow(sd, 6.0) * 0.08 * (1.0 - uSpace));
      // a few stars once the sky is black (bright ones only: the sunlit craft sets the exposure)
      vec3 sp = d * 380.0;
      vec3 id = floor(sp);
      float r = h31(id);
      if (r > 0.97){
        vec3 c0 = id + 0.5 + (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5) * 0.7;
        float dd = length(sp - c0);
        col += vec3(0.9, 0.93, 1.0) * exp(-dd * dd * 18.0) * pow((r - 0.97) / 0.03, 4.0) * 1.2 * uSpace * smoothstep(-0.01, 0.08, e);
      }
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

export function createVostokStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 30000);
  scene.fog = new THREE.Fog('#c3d3e2', 600, 9000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.6;
  gtao.updateGtaoMaterial({radius: 0.6, distanceExponent: 1.4, thickness: 0.8, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.22, 0.3, 1.6);
  composer.addPass(sanitizePass()); // NaN/Inf guard: bloom would smear one bad pixel over the frame
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(10000, 64, 32),
    new THREE.ShaderMaterial({
      vertexShader: DOME_VERT,
      fragmentShader: DOME_FRAG,
      uniforms: {
        uH: {value: 10},
        uOff: {value: new THREE.Vector2()},
        uSun: {value: SUN_DIR.clone()},
        uZen: {value: new THREE.Color('#4a7cc0')},
        uHor: {value: new THREE.Color('#c3d3e2')},
        uGround: {value: new THREE.Color('#ffffff')},
        uSpace: {value: 0},
      },
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  dome.renderOrder = -10;
  dome.userData.noAO = true;
  dome.frustumCulled = false;
  scene.add(dome);
  {
    // environment for the metal: the blue sky, a bright Sun, the tan ground
    const env = new THREE.Scene();
    env.background = new THREE.Color('#8fb0d6');
    const g = new THREE.Mesh(new THREE.SphereGeometry(30, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({color: '#6e6452', side: THREE.BackSide}));
    env.add(g);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff6e4').multiplyScalar(8), side: THREE.DoubleSide}));
    s.position.copy(SUN_DIR).multiplyScalar(20);
    s.lookAt(0, 0, 0);
    env.add(s);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.03).texture;
    scene.environmentIntensity = 0.55;
    pm.dispose();
  }
  const sun = new THREE.DirectionalLight('#fff3e2', 3.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 4;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const aimSun = (cx, cy, cz, ext) => {
    const e = Math.min(90, Math.max(3, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(300, e * 8)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(cx, cy, cz);
    sun.position.copy(SUN_DIR).multiplyScalar(Math.max(150, e * 3)).add(sun.target.position);
    stabilize(sun);
  };
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#9fbde0', '#6a5c44', 1.1);
  scene.add(hemi);
  // a soft fill from the camera (no shadows) so the close-ups in the pit and the cut faces read; weaker in space
  const fill = new THREE.DirectionalLight('#e8eef5', 0.4);
  scene.add(fill, fill.target);

  // ------------------------------------------------------------ the rocket on its pivot; the site under it
  const rocket = buildRocket();
  const pivot = new THREE.Group();
  pivot.add(rocket.root);
  rocket.root.position.y = -PIVOT;
  scene.add(pivot);
  const ground = new THREE.Group();
  scene.add(ground);
  const site = buildSite();
  site.M.lamp.emissiveIntensity = 0.15;
  ground.add(site.root);
  const smoke = makeSmoke({
    path: (t) => (t <= 0 ? 0 : stateAt(t).h) + 20 + NOZ,
    deck: -20,
    trench: new V3(-1, 0, 0),
    oneWay: true,
    burn: (t) => (t < -5.5 ? 0.25 : t < 10 ? 0.8 : 0.3),
    trailEnd: 40,
    start: -14,
    density: (t) => (t < -5.5 ? 0.35 : t < 12 ? 1 : 0.6),
    tint: 0.15,
    count: 1100,
    scale: 0.85,
    wind: new V3(-0.6, 0, 0.5),
  });
  smoke.mesh.userData.noAO = true;
  smoke.material.uniforms.uLit.value.set('#f4f1ea');
  smoke.material.uniforms.uShade.value.set('#8d95a0');
  smoke.material.uniforms.uHot.value.set('#ffa24a');
  ground.add(smoke.mesh);
  const camLocal = new V3();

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
  const cH = new THREE.Color();
  const frame = (st, cam) => {
    const f = st.flight;
    pivot.rotation.set(0, 0, -(90 - f.theta) * D2R);
    pivot.updateMatrixWorld(true);
    rocket.update(st);
    site.update(f);
    const gy = -PIVOT - NOZ - f.h;
    ground.position.set(-f.x, gy, 0);
    ground.visible = !f.home && f.h < 15000 && f.x < 8000;
    const km = f.h / 1000;
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    if (cam.roll) camera.rotateZ(cam.roll);
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    const du = dome.material.uniforms;
    du.uH.value = Math.max(2, camera.position.y - gy);
    du.uOff.value.set(f.x, 0);
    // the day sky darkens with height; black with a blue limb above ~60 km
    const up = THREE.MathUtils.smoothstep(km, 3, 70);
    du.uHor.value.set('#c6d6e6').lerp(cH.set('#1a2a44'), up);
    du.uZen.value.set('#4a7cc0').lerp(cH.set('#000002'), THREE.MathUtils.smoothstep(km, 1, 45));
    du.uSpace.value = THREE.MathUtils.smoothstep(km, 40, 120);
    scene.fog.color.copy(du.uHor.value);
    const fogK = THREE.MathUtils.smoothstep(f.h, 200, 8000);
    scene.fog.near = 900 + fogK * 6000;
    scene.fog.far = 12000 + fogK * 60000;
    scene.background = du.uHor.value;
    hemi.intensity = 1.1 - 0.75 * up;
    hemi.color.set('#9fbde0').lerp(cH.set('#5a6c88'), up);
    aimSun(cam.tx, cam.ty, cam.tz, st.shadowExt ?? cam.d * 0.45);
    fill.position.copy(camera.position);
    fill.target.position.set(cam.tx, cam.ty, cam.tz);
    fill.intensity = f.home ? 0.25 : cam.d < 16 && cam.ty < -8 ? 2.6 : cam.d < 45 ? 1.1 : 0.4;
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [rocket.section] : null;
    ground.updateMatrixWorld();
    camLocal.copy(camera.position);
    ground.worldToLocal(camLocal);
    smoke.mesh.visible = !f.home && f.h < 5000 && f.t > -15;
    if (smoke.mesh.visible) {
      smoke.update(f.t, camLocal);
      const su = smoke.material.uniforms;
      su.uSun.value.copy(SUN_DIR).transformDirection(camera.matrixWorldInverse);
      su.uFlameDir.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
      su.uFlame.value.set(0, f.h + NOZ - 6, 0);
      const kAll = Math.max(f.kCore, ...f.kSo);
      su.uFlameK.value = Math.max(kAll, f.pre * 0.12) * (1 - THREE.MathUtils.smoothstep(f.h, 200, 1500)) * 1.2;
    }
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
  return {renderer, scene, camera, rocket, site, smoke, ground, composer, gtao, sun, resize, frame, project, size, setQuality, PIT};
}
