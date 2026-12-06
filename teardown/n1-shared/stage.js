// The N1's stage: the Saturn V studio (a gradient dome, GTAO, soft boxes) scaled to a 105 m rocket; near the ground the
// dome turns into the sky over Site 110 at the hour of each flight (flight.js FLIGHTS: 3L early afternoon, 5L at night,
// 6L in the blue before dawn, 7L a low November sun), with stars at night and the floodlights on. The rocket pivots
// about PIVOT (its middle) at the world origin: tilt toward down range (+x), roll about its own axis; the ground moves.
// The exhaust runs down the pit and out of three channels; a fireball for 7L's tail and 5L's fall.
// frame(state, cam): cam {tx, ty, tz, az, el, d, roll, sx, sy} with the target ON THE ROCKET'S AXIS at height ty (rocket
// frame, metres) plus a world offset (tx, tz); or cam.ground = [x, y, z] (pad frame) for a camera standing on the ground.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {makeSmoke} from '../titan-shared/exhaust.js';
import {makeFireball} from './fireball.js';
import {HEADING, stateAt} from './flight.js';
import {buildRocket} from './rocket.js';
import {buildSite} from './site.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const PIVOT = 40;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2'};

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
// uSky 0..1: the studio gradient (0) or the sky over the steppe (1); uNight 0 day .. 1 night; uSun: the Sun (may be
// below the horizon: twilight glows on its side)
const DOME_FRAG = /* glsl */ `uniform vec3 uTop; uniform vec3 uBot; uniform float uSky; uniform float uNight; uniform vec3 uSun; varying vec3 vD;
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  void main(){
    vec3 d = normalize(vD);
    float k = clamp(d.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
    vec2 g = vec2(atan(d.z, d.x) * 36.0 / 6.2832, asin(clamp(d.y, -1.0, 1.0)) * 18.0 / 3.1416);
    vec2 f = abs(fract(g) - 0.5);
    float dot_ = 1.0 - smoothstep(0.02, 0.045, length(f));
    vec3 studio = mix(uBot, uTop, k) - dot_ * 0.035;
    // the sky: hazy at the horizon, bluer up; at night navy to black; the Sun's side glows in twilight
    float up = clamp(d.y, 0.0, 1.0);
    vec3 dayS = mix(vec3(0.86, 0.88, 0.88), vec3(0.50, 0.66, 0.84), pow(up, 0.55));
    vec3 nightS = mix(vec3(0.07, 0.10, 0.16), vec3(0.01, 0.015, 0.03), pow(up, 0.5));
    vec3 sky = mix(dayS, nightS, uNight);
    vec3 sh = normalize(vec3(uSun.x, 0.0, uSun.z));
    float side = max(dot(normalize(vec3(d.x, 0.0, d.z)), sh), 0.0);
    float tw = smoothstep(-0.2, -0.02, uSun.y) * (1.0 - smoothstep(0.05, 0.25, uSun.y));
    sky += vec3(0.55, 0.32, 0.20) * tw * pow(side, 3.0) * exp(-up * 9.0) * 0.9;
    sky += vec3(0.20, 0.28, 0.45) * tw * exp(-up * 3.0) * 0.35;
    // the Sun's glare by day
    float sd = max(dot(d, normalize(uSun)), 0.0);
    sky += vec3(1.0, 0.95, 0.85) * (pow(sd, 900.0) * 20.0 + pow(sd, 40.0) * 0.25) * (1.0 - uNight) * step(0.0, uSun.y);
    // stars at night
    vec3 sp = d * 300.0; vec3 id = floor(sp); float r = h31(id);
    if (r > 0.975 && d.y > 0.02){ vec3 c0 = id + 0.5; float dd = length(sp - c0);
      sky += vec3(0.9, 0.93, 1.0) * exp(-dd * dd * 14.0) * pow((r - 0.975) / 0.025, 3.0) * 1.4 * uNight; }
    // below the horizon: the far steppe (the ground mesh ends in this haze)
    vec3 far = mix(vec3(0.62, 0.60, 0.53), vec3(0.04, 0.045, 0.05), uNight);
    sky = mix(sky, far, smoothstep(0.0, -0.02, d.y));
    gl_FragColor = vec4(mix(studio, sky, uSky), 1.0); }`;

export function createN1Stage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.bg);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.3, 20000);
  scene.fog = new THREE.Fog('#d8dcd8', 1e5, 2e5);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.75;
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.28, 0.3, 1.6);
  composer.addPass(sanitizePass()); // NaN/Inf guard: bloom would smear one bad pixel over the frame
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(15000, 48, 24),
    new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: {uTop: {value: new THREE.Color(COL.top)}, uBot: {value: new THREE.Color(COL.bottom)}, uSky: {value: 0}, uNight: {value: 0}, uSun: {value: new V3(0, 1, 0)}}, side: THREE.BackSide, depthWrite: false, toneMapped: false, fog: false}),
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
  const sun = new THREE.DirectionalLight('#fff4e6', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 6;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const sunDir = new V3(0.3, 0.5, 0.8).normalize();
  const STUDIO_SUN = new V3(0.35, 0.62, 0.7).normalize();
  const aimSun = (cx, cy, cz, ext, cap = 70) => {
    const e = Math.min(cap, Math.max(3, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(400, e * 6)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(cx, cy, cz);
    sun.position.copy(sunDir).multiplyScalar(Math.max(200, e * 2.6)).add(sun.target.position);
    stabilize(sun);
  };
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#f6f9ff', '#b9c0c6', 0.75);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  scene.add(fill, fill.target);

  // ---- the rocket on its pivot
  const rocket = buildRocket();
  const pivot = new THREE.Group();
  pivot.add(rocket.root);
  rocket.root.position.y = -PIVOT;
  scene.add(pivot);
  const flameLight = new THREE.PointLight('#ffb468', 0, 0, 2);
  flameLight.position.set(0, -10, 0);
  rocket.root.add(flameLight);

  // ---- the ground (pad frame), the smoke, the fireballs
  const ground = new THREE.Group();
  scene.add(ground);
  const site = buildSite();
  ground.add(site.root);
  let curFl = '7L';
  const smoke = makeSmoke({
    path: (tau) => Math.max(0, stateAt(curFl, tau).h),
    deck: -2,
    dirs: site.dirs,
    burn: (tau) => (tau < 0 ? 0.6 : 1),
    start: -3,
    trailEnd: 60,
    count: 1600,
    scale: 2.6,
    tint: 0.08,
    density: (tau) => (tau < -1 ? 0.35 : 1),
    wind: new V3(1.0, 0, 1.4),
  });
  smoke.mesh.userData.noAO = true;
  ground.add(smoke.mesh);
  const boomAir = makeFireball({count: 460, R: 55, rise: 4, up: 0});
  const boomPad = makeFireball({count: 520, R: 150, rise: 14, up: 1});
  scene.add(boomAir.mesh, boomPad.mesh);
  const boomLight = new THREE.PointLight('#ffa050', 0, 0, 1.6);
  scene.add(boomLight);
  const camLocal = new V3();
  const qT = new THREE.Quaternion();
  const qR = new THREE.Quaternion();
  const ZA = new V3(0, 0, 1);
  const YA = new V3(0, 1, 0);
  const tmp = new V3();
  const tgt = new V3();
  const boomAt = new V3();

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
  /** a point on the rocket's axis (rocket frame height y) in world space */
  const axis = (y, out = new V3()) => pivot.localToWorld(out.set(0, y - PIVOT, 0));
  const pose = (st) => {
    qT.setFromAxisAngle(ZA, -st.tilt * D2R);
    qR.setFromAxisAngle(YA, st.roll * D2R);
    pivot.quaternion.copy(qT).multiply(qR);
    pivot.updateMatrixWorld(true);
  };
  /** the pad frame's origin in world space for this state */
  const groundAt = (st, out = new V3()) => axis(0, out).sub(tmp.set(st.x, Math.max(0, st.h), 0));
  const cH = new THREE.Color();
  const frame = (st, cam) => {
    curFl = st.fl;
    pose(st);
    rocket.update(st);
    groundAt(st, ground.position);
    const h = Math.max(0, st.h);
    const studio = (st.section ?? 0) > 0.5 || (st.explode ?? 0) > 0.5 || st.studio;
    site.root.visible = h < 12000 && !studio;
    // sky near the ground, studio up high or while the rocket is open
    const padK = studio ? 0 : 1 - THREE.MathUtils.smoothstep(h, 3000, 14000);
    const night = st.night ?? 0;
    const du = dome.material.uniforms;
    // the Sun from the flight's hour (relative to the frame's +x = down range)
    const rel = (st.sun.az - HEADING) * D2R;
    const e = st.sun.el * D2R;
    du.uSun.value.set(Math.cos(rel) * Math.cos(e), Math.sin(e), Math.sin(rel) * Math.cos(e));
    sunDir.copy(du.uSun.value).lerp(STUDIO_SUN, 1 - padK).normalize();
    if (sunDir.y < 0.15 && padK < 0.5) sunDir.copy(STUDIO_SUN);
    du.uSky.value = padK;
    du.uNight.value = night * padK;
    const dayK = THREE.MathUtils.lerp(1, THREE.MathUtils.smoothstep(st.sun.el, -4, 6), padK);
    sun.intensity = 2.6 * dayK;
    sun.visible = sun.intensity > 0.01;
    if (sunDir.y < 0.05) sunDir.y = 0.05;
    hemi.intensity = (0.75 * dayK + 0.05) * (1 - 0.6 * night * padK) + 0.1 * (1 - padK);
    hemi.color.set('#f6f9ff').lerp(cH.set('#30405a'), night * padK);
    scene.background.set(COL.bg).lerp(cH.set(night ? '#0b1018' : '#d8dcd8'), padK);
    scene.fog.color.set(night ? '#141a22' : '#cfd3cf');
    scene.fog.near = padK > 0.01 ? 1500 / padK : 1e5;
    scene.fog.far = padK > 0.01 ? 14000 / padK : 2e5;
    scene.environmentIntensity = 0.9 * (1 - 0.75 * night * padK);
    site.update(night * padK);
    // the flames light the pad, the smoke, the tower (only near the ground)
    const burn = st.engines.reduce((a, b) => a + b.k, 0) / 30;
    flameLight.intensity = (night ? 60000 : 16000) * burn * (1 - THREE.MathUtils.smoothstep(h, 400, 4000)) * padK;
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    // ---- the camera
    if (cam.ground) {
      ground.updateMatrixWorld();
      camera.position.copy(ground.localToWorld(tmp.set(...cam.ground)));
      if (cam.look) ground.localToWorld(tgt.set(...cam.look));
      else axis(cam.ty, tgt);
    } else {
      axis(cam.ty, tgt);
      tgt.x += cam.tx ?? 0;
      tgt.z += cam.tz ?? 0;
      tmp.set(cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.d * Math.sin(cam.el), cam.d * Math.cos(cam.el) * Math.cos(cam.az));
      // body: az/el measured in the rocket's own frame (round its axis, from its equator), up = its axis
      if (cam.body) tmp.applyQuaternion(pivot.quaternion);
      camera.position.copy(tgt).add(tmp);
    }
    camera.up.set(0, 1, 0);
    if (cam.body) camera.up.applyQuaternion(pivot.quaternion);
    camera.lookAt(tgt);
    if (cam.roll) camera.rotateZ(cam.roll);
    camera.fov = cam.fov ?? 30;
    // the near plane follows the subject's distance: from a long lens km away a fixed 0.3 m near plane leaves too
    // little depth precision and the tanks show through the shell
    camera.near = Math.min(60, Math.max(0.3, camera.position.distanceTo(tgt) * 0.02));
    camera.updateProjectionMatrix();
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    const d = camera.position.distanceTo(tgt);
    aimSun(tgt.x, tgt.y, tgt.z, st.shadowExt ?? d * 0.42, h < 300 && padK > 0.5 ? 170 : 75);
    fill.position.copy(camera.position);
    fill.target.position.copy(tgt);
    fill.intensity = 0.55 * (1 - 0.5 * night * padK);
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [rocket.section] : null;
    // ---- smoke (pad frame)
    ground.updateMatrixWorld();
    camLocal.copy(camera.position);
    ground.worldToLocal(camLocal);
    smoke.mesh.visible = site.root.visible && st.t > -3.5;
    if (smoke.mesh.visible) {
      smoke.update(st.t, camLocal);
      const su = smoke.material.uniforms;
      su.uSun.value.copy(sunDir).transformDirection(camera.matrixWorldInverse);
      su.uFlameDir.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
      su.uFlame.value.set(0, h - 4, 0);
      su.uFlameK.value = burn * (1 - THREE.MathUtils.smoothstep(h, 200, 2500)) * (night ? 1.8 : 1.1);
      su.uLit.value.set(night ? '#7d8796' : '#ffffff');
      su.uShade.value.set(night ? '#2a3140' : '#b7bec6');
    }
    // ---- fireballs: 7L's tail (where the base was at the burst; it hangs in the air), 5L on the pad
    const sb = st.sinceBoom;
    boomAir.mesh.visible = boomPad.mesh.visible = false;
    boomLight.intensity = 0;
    if (sb > -0.01 && st.fl === '7L') {
      axis(2, boomAt);
      boomAt.add(tmp.set(-st.v * Math.cos(st.gamma * D2R) * sb * 0.04, -st.v * Math.sin(st.gamma * D2R) * sb * 0.04, 0));
      boomAir.update(sb, boomAt, camera.position, 1);
      boomLight.position.copy(boomAt);
      boomLight.intensity = 3e6 * Math.exp(-sb / 0.8);
    } else if (sb > -0.01 && st.fl === '5L') {
      ground.localToWorld(boomAt.set(0, 0, 0));
      boomPad.update(sb, boomAt, camera.position, 1);
      boomLight.position.copy(boomAt).setY(boomAt.y + 60);
      boomLight.intensity = 2e7 * Math.exp(-sb / 2.5);
    } else if (sb > -0.01 && st.fl === '6L') {
      // the top breaking up: a smaller burst at the B/V lattice
      axis(49, boomAt);
      boomAir.update(sb, boomAt, camera.position, 0.6);
      boomLight.position.copy(boomAt);
      boomLight.intensity = 1e6 * Math.exp(-sb / 0.8);
    }
    for (const b of [boomAir, boomPad]) {
      const u = b.material.uniforms;
      u.uSun.value.copy(sunDir).transformDirection(camera.matrixWorldInverse);
      u.uLit.value.set(night ? '#6f6760' : '#d9cfc4');
      u.uShade.value.set(night ? '#1d1a18' : '#5b524b');
    }
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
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
  return {renderer, scene, camera, rocket, site, smoke, ground, composer, gtao, sun, resize, frame, project, size, setQuality, axis, pivot};
}
