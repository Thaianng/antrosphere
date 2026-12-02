// The R-7's stage: the night of 4-5 October 1957 at Tyuratam (00:28 local; the Sun 48 deg below the horizon; the Moon
// 81 % lit, 24 deg up in the south-west, FACTS 6). The sky is a dome: stars, the Moon, and the Earth itself ray-cast
// as a sphere under the camera, so the horizon dips and curves as the rocket climbs to 229 km; a moonlit steppe, the
// haze, and the airglow layer (~95 km) seen edge-on over the limb from above it. Light: the Moon, floodlights on the
// pad (an illustration: FACTS 6), the flames. The rocket pivots about PIVOT at the world origin; the ground moves.
// World frame: +x = down range (azimuth 37 deg, north-east), +y up, +z = azimuth 127 deg.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {makeSmoke} from '../titan-shared/exhaust.js';
import {stateAt} from './flight.js';
import {buildRocket} from './rocket.js';
import {buildSite, NOZ, PIT} from './site.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const PIVOT = 14.0; // the rocket turns about this height on its axis (near the loaded centre of mass)
// the Moon: azimuth 226, elevation 24 deg; in the world frame (x = az 37, z = az 127)
const MOON_DIR = (() => {
  const rel = (226 - 37) * D2R;
  const el = 24 * D2R;
  return new V3(Math.cos(rel) * Math.cos(el), Math.sin(el), Math.sin(rel) * Math.cos(el)).normalize();
})();
export {MOON_DIR};

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `
  uniform float uH; uniform vec2 uOff; uniform vec3 uMoon; uniform vec3 uZen; uniform vec3 uHor; uniform float uStars; uniform float uMoonK;
  uniform vec3 uGround; uniform float uGlow; varying vec3 vD;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 6; i++){ a += w * vn(p); p = p * 2.03 + 17.1; w *= 0.5; } return a; }
  const float RE = 6371000.0;
  void main(){
    vec3 d = normalize(vD);
    float H = max(uH, 2.0);
    // the Earth: a sphere under the camera
    float b = (RE + H) * d.y;
    float c = 2.0 * RE * H + H * H;
    float disc = b * b - c;
    float t = -b - sqrt(max(disc, 0.0));
    float dip = acos(clamp(RE / (RE + H), 0.0, 1.0));
    float e = asin(clamp(d.y, -1.0, 1.0)) + dip; // elevation above the true horizon
    vec3 col;
    if (disc > 0.0 && t > 0.0){
      vec3 P = vec3(0.0, RE + H, 0.0) + d * t;
      vec3 n = normalize(P);
      vec2 g = vec2(RE * atan(P.x, P.y), RE * atan(P.z, P.y)) + uOff;
      float n1 = fbm(g / 9000.0);
      float n2 = fbm(g / 1700.0 + 3.0);
      float n3 = fbm(g / 60000.0 + 9.0);
      vec3 alb = mix(vec3(0.42, 0.39, 0.31), vec3(0.58, 0.54, 0.42), n1);
      alb = mix(alb, vec3(0.34, 0.33, 0.27), smoothstep(0.45, 0.75, n3) * 0.6);
      alb *= 0.85 + 0.3 * n2;
      float lam = max(dot(n, uMoon), 0.0);
      vec3 gcol = uGround * alb * (0.25 + 1.6 * lam);
      // a few cloud banks far down range, lit by the Moon [illustration: the weather that night is unrecorded]
      float cl = smoothstep(0.62, 0.8, fbm(g / 25000.0 + vec2(41.0, 7.0))) * smoothstep(40000.0, 160000.0, length(g - uOff));
      gcol = mix(gcol, uGround * vec3(1.05, 1.08, 1.15) * (0.3 + 1.5 * lam), cl * 0.85);
      // haze along the line of sight
      float haze = 1.0 - exp(-t / (H < 20000.0 ? 45000.0 : 220000.0));
      col = mix(gcol, uHor, clamp(haze, 0.0, 1.0));
    } else {
      // the sky: dark overhead, lighter toward the horizon, the moonlit air around the Moon
      float up = clamp(e / 1.2, 0.0, 1.0);
      col = mix(uHor, uZen, pow(up, 0.5));
      float m = max(dot(d, uMoon), 0.0);
      col += vec3(0.55, 0.62, 0.8) * (pow(m, 8.0) * 0.06 + pow(m, 80.0) * 0.12) * uMoonK;
      // the airglow: a thin shell near 95 km, seen edge-on over the limb from above it
      float rg = RE + 95000.0;
      float eg = H > 95000.0 ? -acos(clamp(rg / (RE + H), 0.0, 1.0)) + dip : 0.02;
      float band = exp(-pow((e - eg) / max(0.0025, 0.004 * (1.0 - smoothstep(95000.0, 300000.0, H)) + 0.0015), 2.0));
      col += vec3(0.32, 0.72, 0.42) * band * uGlow * 0.25 * smoothstep(-0.002, 0.004, e);
      // stars: one per cell in direction space, brighter ones rare
      vec3 sp = d * 420.0;
      vec3 id = floor(sp);
      float r = h31(id);
      if (r > 0.86){
        vec3 c0 = id + 0.5 + (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5) * 0.7;
        float dd = length(sp - c0);
        float mag = pow((r - 0.86) / 0.14, 5.0);
        float s = exp(-dd * dd * 18.0) * (0.25 + 2.5 * mag);
        vec3 tint = mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.86, 0.7), h31(id + 7.0));
        col += tint * s * uStars * smoothstep(-0.01, 0.08, e) * (1.0 - 0.8 * pow(m, 6.0) * uMoonK);
      }
      // the Moon: a 0.52 deg disc, 81 % lit (waxing gibbous: the dark limb toward the far side from the Sun)
      float md = acos(clamp(dot(d, uMoon), -1.0, 1.0));
      float R = 0.0045;
      if (md < R * 1.0){
        vec3 ux = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0)));
        vec3 uy = cross(ux, uMoon);
        vec2 q = vec2(dot(d - uMoon, ux), dot(d - uMoon, uy)) / R;
        float z = sqrt(max(0.0, 1.0 - dot(q, q)));
        vec3 nn = vec3(q, z);
        float lit = smoothstep(-0.08, 0.08, dot(nn, normalize(vec3(0.78, 0.18, 0.6))));
        float mare = 0.75 + 0.25 * fbm(q * 3.0 + 5.0);
        col = mix(col, vec3(1.0, 0.97, 0.9) * 2.4 * mare * (0.04 + 0.96 * lit), smoothstep(1.0, 0.92, md / R) * uMoonK);
      }
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

export function createR7Stage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 20000);
  scene.fog = new THREE.Fog('#1a2236', 400, 7000);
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.32, 0.35, 1.5);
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
        uMoon: {value: MOON_DIR.clone()},
        uZen: {value: new THREE.Color('#03060f')},
        uHor: {value: new THREE.Color('#1b2640')},
        uGround: {value: new THREE.Color('#3a4252')},
        uStars: {value: 1},
        uMoonK: {value: 1},
        uGlow: {value: 0},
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
    // environment for the metal: a dark night sky, a bright Moon, a darker ground, a warm glow low on the camera side
    const env = new THREE.Scene();
    env.background = new THREE.Color('#141c2c');
    const g = new THREE.Mesh(new THREE.SphereGeometry(30, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({color: '#0d0e10', side: THREE.BackSide}));
    env.add(g);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({color: new THREE.Color('#e8eeff').multiplyScalar(3), side: THREE.DoubleSide}));
    s.position.copy(MOON_DIR).multiplyScalar(20);
    s.lookAt(0, 0, 0);
    env.add(s);
    const l = new THREE.Mesh(new THREE.PlaneGeometry(18, 6), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffe8c4').multiplyScalar(1.2), side: THREE.DoubleSide}));
    l.position.set(6, 4, 20);
    l.lookAt(0, 0, 0);
    env.add(l);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.03).texture;
    scene.environmentIntensity = 0.6;
    pm.dispose();
  }
  const moon = new THREE.DirectionalLight('#c3d0ec', 1.5);
  moon.castShadow = true;
  moon.shadow.mapSize.set(4096, 4096);
  moon.shadow.radius = 5;
  moon.shadow.blurSamples = 16;
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.03;
  const aimMoon = (cx, cy, cz, ext) => {
    const e = Math.min(90, Math.max(3, ext));
    Object.assign(moon.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(300, e * 8)});
    moon.shadow.camera.updateProjectionMatrix();
    moon.target.position.set(cx, cy, cz);
    moon.position.copy(MOON_DIR).multiplyScalar(Math.max(150, e * 3)).add(moon.target.position);
    stabilize(moon);
  };
  scene.add(moon, moon.target);
  // a soft cool fill from the camera side (the moonlit sky), never strong enough to fight the Moon's direction
  const hemi = new THREE.HemisphereLight('#3b4a6a', '#151310', 0.9);
  scene.add(hemi);

  // ------------------------------------------------------------ the rocket on its pivot; the site under it
  const rocket = buildRocket();
  const pivot = new THREE.Group();
  pivot.add(rocket.root);
  rocket.root.position.y = -PIVOT;
  scene.add(pivot);
  const ground = new THREE.Group();
  scene.add(ground);
  const site = buildSite();
  ground.add(site.root);
  // floodlights on the pad masts aimed at the rocket (illustration)
  const floods = site.lamps.map((L, i) => {
    const s = new THREE.SpotLight('#fff1da', 0, 0, 0.32, 0.6, 2);
    // the source sits 1.5 m in front of the bank, not inside it: at 0.1 m the lamp faces took ~10^6 x the light and
    // bloomed into a ball on single frames
    s.position.set(L.x + L.d.x * 1.5, 27 - 0.5, L.z + L.d.z * 1.5);
    s.target.position.set(0, 13 + i * 2, 0);
    ground.add(s, s.target);
    return s;
  });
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
  smoke.material.uniforms.uLit.value.set('#9aa6b8');
  smoke.material.uniforms.uShade.value.set('#252a33');
  smoke.material.uniforms.uHot.value.set('#ff9a40');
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
    ground.visible = f.h < 15000 && f.x < 8000;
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
    // the night sky darkens as the air thins; the horizon band narrows to the moonlit limb
    const up = THREE.MathUtils.smoothstep(km, 2, 60);
    du.uHor.value.set('#1d2944').lerp(cH.set('#0c1424'), up);
    du.uZen.value.set('#040814').lerp(cH.set('#000102'), up);
    du.uGround.value.set('#4a5468');
    du.uStars.value = 0.7 + 0.6 * up;
    du.uGlow.value = THREE.MathUtils.smoothstep(km, 40, 120);
    scene.fog.color.copy(du.uHor.value);
    const fogK = THREE.MathUtils.smoothstep(f.h, 200, 8000);
    scene.fog.near = 500 + fogK * 6000;
    scene.fog.far = 8000 + fogK * 60000;
    scene.background = du.uHor.value;
    // floodlights while the rocket is near the pad
    const fk = 1 - THREE.MathUtils.smoothstep(f.h, 150, 900);
    floods.forEach((s) => {
      s.intensity = 42000 * fk;
      s.visible = fk > 0.01 && ground.visible;
    });
    hemi.intensity = 0.9 - 0.35 * up;
    aimMoon(cam.tx, cam.ty, cam.tz, st.shadowExt ?? cam.d * 0.45);
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [rocket.section] : null;
    ground.updateMatrixWorld();
    camLocal.copy(camera.position);
    ground.worldToLocal(camLocal);
    smoke.mesh.visible = f.h < 5000 && f.t > -15;
    if (smoke.mesh.visible) {
      smoke.update(f.t, camLocal);
      const su = smoke.material.uniforms;
      su.uSun.value.copy(MOON_DIR).transformDirection(camera.matrixWorldInverse);
      su.uFlameDir.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
      su.uFlame.value.set(0, f.h + NOZ - 6, 0);
      const kAll = Math.max(f.kCore, ...f.kSo);
      su.uFlameK.value = Math.max(kAll, f.pre * 0.12) * (1 - THREE.MathUtils.smoothstep(f.h, 200, 1500)) * 1.6;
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
      moon.shadow.mapSize.set(shadow, shadow);
      moon.shadow.map?.dispose();
      moon.shadow.map = null;
    }
  };
  return {renderer, scene, camera, rocket, site, smoke, ground, composer, gtao, moon, resize, frame, project, size, setQuality, PIT};
}
