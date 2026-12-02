// The V-2's stage: a morning sky over the pine clearing that darkens toward black as the rocket climbs (the sky's
// colour follows the air above the rocket), the ground and its haze sliding away under it, GTAO, gentle bloom for the
// flame. The rocket pivots about a point on its axis (PIVOT) at the world origin; the site moves, not the rocket, so
// the camera frames stay in the rocket's neighbourhood at any altitude. frame(state, cam) draws one frame.
// cam: {tx, ty, tz, az, el, d, sx, sy} (radians, metres), target in the world frame around the pivot.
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
import {buildSite, TABLE_H} from './site.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const PIVOT = 6.0; // the rocket turns about this height on its axis (near the loaded centre of mass)

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uGnd; uniform vec3 uSun; uniform float uDip; varying vec3 vD;
  void main(){ vec3 d = normalize(vD);
    // the horizon dips as the rocket climbs (uDip, radians)
    float e = d.y + uDip;
    float up = clamp(e, 0.0, 1.0);
    vec3 sky = mix(uHor, uZen, pow(up, 0.45));
    vec3 c = e > 0.0 ? sky : mix(uHor, uGnd, clamp(-e * 9.0, 0.0, 1.0));
    float s = max(dot(d, normalize(uSun)), 0.0);
    c += vec3(1.0, 0.86, 0.62) * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * 0.12);
    gl_FragColor = vec4(c, 1.0); }`;

export function createV2Stage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 9000);
  scene.fog = new THREE.Fog('#d9e0e2', 300, 3500);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.7;
  gtao.updateGtaoMaterial({radius: 0.4, distanceExponent: 1.4, thickness: 0.6, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.24, 0.3, 1.7);
  composer.addPass(sanitizePass()); // NaN/Inf guard: bloom would smear one bad pixel over the frame
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const SUN_DIR = new V3(0.42, 0.55, 0.72).normalize(); // from the cameras' side (az ~30 deg), mid-morning
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(4000, 48, 24),
    new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: {uZen: {value: new THREE.Color()}, uHor: {value: new THREE.Color()}, uGnd: {value: new THREE.Color()}, uSun: {value: SUN_DIR.clone()}, uDip: {value: 0}}, side: THREE.BackSide, depthWrite: false, toneMapped: false, fog: false}),
  );
  dome.renderOrder = -10;
  dome.userData.noAO = true;
  dome.frustumCulled = false;
  scene.add(dome);
  {
    // environment for the metal: a soft sky over a darker ground
    const env = new THREE.Scene();
    env.background = new THREE.Color('#c9d6df');
    const g = new THREE.Mesh(new THREE.SphereGeometry(30, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({color: '#5d5a47', side: THREE.BackSide}));
    env.add(g);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff3e0').multiplyScalar(2.2), side: THREE.DoubleSide}));
    s.position.copy(SUN_DIR).multiplyScalar(20);
    s.lookAt(0, 0, 0);
    env.add(s);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.03).texture;
    scene.environmentIntensity = 0.85;
    pm.dispose();
  }
  const sun = new THREE.DirectionalLight('#fff2df', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 5;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const aimSun = (cx, cy, cz, ext) => {
    const e = Math.min(60, Math.max(3, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(200, e * 8)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(cx, cy, cz);
    sun.position.copy(SUN_DIR).multiplyScalar(Math.max(90, e * 3)).add(sun.target.position);
    stabilize(sun);
  };
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#dfe9f2', '#6b6550', 0.7);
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
  // the countryside under the flight: a 60 km field-and-wood mosaic that stays under the rocket, its texture sliding
  // by the downrange distance (the launch site's own ground and trees stay at the launch point)
  const LAND_TILE = 6000;
  const landTex = (() => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 2048;
    const g = c.getContext('2d');
    g.fillStyle = '#7d8160';
    g.fillRect(0, 0, 2048, 2048);
    let sd = 23;
    const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    // fields: skewed strips in greens and browns, woods as dark blotches, a few roads, villages as specks
    for (let i = 0; i < 520; i++) {
      const x = rnd() * 2048;
      const y = rnd() * 2048;
      const w = 30 + rnd() * 120;
      const h = 20 + rnd() * 70;
      const pal = ['#8b8f62', '#a3a070', '#6f7a4c', '#9c8a62', '#b5ad80', '#788458'];
      g.save();
      g.translate(x, y);
      g.rotate((rnd() - 0.5) * 0.5);
      g.fillStyle = pal[(rnd() * pal.length) | 0];
      g.globalAlpha = 0.85;
      g.fillRect(-w / 2, -h / 2, w, h);
      g.restore();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 70; i++) {
      const x = rnd() * 2048;
      const y = rnd() * 2048;
      const r = 20 + rnd() * 90;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(40,58,36,.85)');
      gr.addColorStop(1, 'rgba(40,58,36,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.strokeStyle = 'rgba(190,180,150,.7)';
    g.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      g.beginPath();
      g.moveTo(rnd() * 2048, 0);
      g.bezierCurveTo(rnd() * 2048, 700, rnd() * 2048, 1400, rnd() * 2048, 2048);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(60000 / LAND_TILE, 60000 / LAND_TILE);
    t.anisotropy = 8;
    return t;
  })();
  const land = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1, map: landTex}));
  land.rotation.x = -Math.PI / 2;
  land.receiveShadow = false;
  land.userData.noAO = true;
  scene.add(land);
  const smoke = makeSmoke({
    path: (t) => stateAt(t).h + TABLE_H + 0.36,
    deck: 0,
    trench: new V3(1, 0, 0.35).normalize(),
    burn: (t) => (t < -1 ? 0.25 : t < 8 ? 0.7 : 0),
    trailEnd: 15,
    start: -1.3,
    // the gravity-fed Vorstufe makes a little smoke, the main stage a dust cloud off the deflector, thinning as it climbs
    density: (t) => (t < 3 ? 0.4 : 0.25),
    tint: 0.35, // dust and smoke from the forest floor
    count: 700,
    scale: 0.2,
    radial: true, // the deflector cone throws it out all round
    wind: new V3(0.8, 0, -0.4),
  });
  smoke.mesh.userData.noAO = true;
  ground.add(smoke.mesh);
  const camLocal = new V3();

  // sky colours against altitude (km): zenith, horizon, ground haze below the horizon
  const SKY = [
    [0, '#7ea4c8', '#dfe5e6', '#8d917c'],
    [3, '#6e98c4', '#d4dee4', '#8a9086'],
    [10, '#4d7cb8', '#bfd0e0', '#8996a0'],
    [25, '#2a4f8e', '#9fb9d6', '#7d8fa2'],
    [45, '#13285a', '#7f9fc8', '#71859c'],
    [80, '#050a1c', '#5f86bd', '#667c96'],
    [200, '#02040c', '#4f78b2', '#62788f'],
  ];
  const cA = new THREE.Color();
  const cB = new THREE.Color();
  const skyAt = (km, i) => {
    let j = 0;
    while (j < SKY.length - 2 && km > SKY[j + 1][0]) j++;
    const k = THREE.MathUtils.clamp((km - SKY[j][0]) / (SKY[j + 1][0] - SKY[j][0]), 0, 1);
    return cA.set(SKY[j][i]).lerp(cB.set(SKY[j + 1][i]), k).clone();
  };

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
    const f = st.flight;
    // the rocket's pose: pitch toward +x (downrange) about the pivot
    pivot.rotation.set(0, 0, -(90 - f.theta) * D2R);
    pivot.updateMatrixWorld(true);
    rocket.update(st);
    site.update(f);
    // the site slides under the rocket (downrange x, altitude h)
    ground.position.set(-f.x, -PIVOT - TABLE_H - f.h, 0);
    const km = f.h / 1000;
    ground.visible = f.h < 9000 && f.x < 5000;
    // far from the site the countryside takes over (under the site it sits a little lower so the site's ground wins)
    land.visible = f.x > 2500;
    land.position.set(0, -PIVOT - TABLE_H - f.h - 0.5, 0);
    landTex.offset.set((f.x / LAND_TILE) % 1, 0);
    const du = dome.material.uniforms;
    du.uZen.value.copy(skyAt(km, 1));
    du.uHor.value.copy(skyAt(km, 2));
    du.uGnd.value.copy(skyAt(km, 3));
    du.uDip.value = Math.acos(Math.min(1, 6371 / (6371 + Math.max(0, km))));
    scene.fog.color.copy(du.uHor.value);
    const fogK = THREE.MathUtils.smoothstep(f.h, 300, 6000);
    scene.fog.near = 300 + fogK * 4000;
    scene.fog.far = 3500 + fogK * 30000;
    scene.background = du.uHor.value;
    hemi.intensity = 0.7 * (1 - 0.6 * THREE.MathUtils.smoothstep(km, 10, 60));
    scene.environmentIntensity = 0.85 * (1 - 0.5 * THREE.MathUtils.smoothstep(km, 10, 60));
    aimSun(cam.tx, cam.ty, cam.tz, st.shadowExt ?? cam.d * 0.45);
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [rocket.section] : null;
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    if (cam.roll) camera.rotateZ(cam.roll);
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    ground.updateMatrixWorld();
    camLocal.copy(camera.position);
    ground.worldToLocal(camLocal);
    smoke.mesh.visible = f.h < 3000;
    if (smoke.mesh.visible) {
      smoke.update(f.t, camLocal);
      const su = smoke.material.uniforms;
      su.uSun.value.copy(SUN_DIR).transformDirection(camera.matrixWorldInverse);
      su.uFlameDir.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
      su.uFlame.value.set(0, f.h + TABLE_H - 3, 0);
      su.uFlameK.value = Math.max(f.k, f.pre * 0.4) * (1 - THREE.MathUtils.smoothstep(f.h, 100, 800));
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
  return {renderer, scene, camera, rocket, site, smoke, ground, composer, gtao, sun, resize, frame, project, size, setQuality};
}
