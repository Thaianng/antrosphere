// The Shuttle's stage: the Saturn V studio (a gradient dome, GTAO, bloom, soft boxes) re-used for STS-71. Near the ground
// on the way up the dome turns into the hazy evening sky over LC-39A (shuttle-stack.mjs buildPad39A) and the smoke rolls
// out along the flame trench; on orbit the studio; during entry a dark upper-atmosphere sky so the plasma reads; at the
// end the Florida afternoon over KSC runway 15 (a 4.6 km strip, markings from the FAA layout) rolling under the gear.
// frame(state, cam) poses the vehicles and draws one frame. cam: {tx, ty, tz, az, el, d, sx, sy, roll}.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {makeSmoke} from '../titan-shared/exhaust.js';
import {buildPad39A} from '../../scripts/crafts/shuttle-stack.mjs';
import {EV, H0, stateAt, T0, TAB} from './flight.js';
import {buildVehicle} from './vehicle.js';

const V3 = THREE.Vector3;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2', sky: '#86b2dc', haze: '#e9e1d6', ntop: '#070b18', nbot: '#3a2234', dsky: '#5f9bd6', dhaze: '#dfe7ee'};
/** the gear's lowest point below the orbiter's bay line in the level frame (m) */
export const GEAR_DROP = 0.0254 * (400 - 285) + 1.9 + 0.56;

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `uniform vec3 uTop; uniform vec3 uBot; uniform float uSky; uniform float uGrid; varying vec3 vD;
  void main(){ float k = clamp(vD.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
    k = mix(k, pow(clamp(vD.y, 0.0, 1.0), 0.5), uSky);
    vec2 g = vec2(atan(vD.z, vD.x) * 36.0 / 6.2832, asin(clamp(vD.y, -1.0, 1.0)) * 18.0 / 3.1416);
    vec2 f = abs(fract(g) - 0.5);
    float dot_ = 1.0 - smoothstep(0.02, 0.045, length(f));
    vec3 c = mix(uBot, uTop, k);
    gl_FragColor = vec4(c - dot_ * 0.035 * uGrid, 1.0); }`;

function buildRunway() {
  // KSC Shuttle Landing Facility: 4,572 m × 91 m, 305 m overruns [S]; runway 15 lands toward the south-east.
  // Built along +x (the landing direction), the threshold at x = 0, the centreline at z = 0.
  const g = new THREE.Group();
  const L = 4572;
  const W = 91;
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let tex = null;
  if (c) {
    c.width = 256;
    c.height = 4096;
    const x = c.getContext('2d');
    x.fillStyle = '#8b8c88';
    x.fillRect(0, 0, 256, 4096);
    let s = 5;
    const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = `rgba(${R() < 0.5 ? '60,60,58' : '170,170,165'},${0.05 + R() * 0.06})`;
      x.fillRect(R() * 256, R() * 4096, 1 + R() * 3, 1 + R() * 3);
    }
    // the grooved concrete: tyre marks in the touchdown zone
    for (let i = 0; i < 60; i++) {
      x.fillStyle = `rgba(30,30,30,${0.05 + R() * 0.08})`;
      x.fillRect(100 + R() * 56, 4096 * (0.06 + R() * 0.2), 4, 40 + R() * 260);
    }
    const ky = 4096 / L;
    const kx = 256 / W;
    x.fillStyle = '#f4f4f0';
    // threshold bars, the "15", the centreline dashes (36 m long, 24 m gaps), touchdown and aiming-point marks [S FAA]
    for (let i = 0; i < 16; i++) {
      const xc = (i < 8 ? 6 + i * 4.8 : W - 6 - (15 - i) * 4.8 - 1.8) * kx;
      x.fillRect(xc, 6 * ky, 1.8 * kx, 46 * ky);
    }
    x.save();
    x.translate(128, 76 * ky);
    x.scale(1, 2.6);
    x.font = '700 56px Arial';
    x.textAlign = 'center';
    x.fillText('15', 0, 10);
    x.restore();
    for (let y = 120; y < L - 60; y += 60) x.fillRect(127, y * ky, 2.2, 36 * ky);
    for (const y of [305, 455, 610]) for (const s2 of [-1, 1]) x.fillRect(128 + s2 * 20 * kx - 6 * kx * (s2 < 0 ? 1 : 0), y * ky, 6 * kx, 22 * ky);
    for (const s2 of [-1, 1]) x.fillRect(128 + s2 * 18 * kx - (s2 < 0 ? 10 * kx : 0), 400 * ky, 10 * kx, 45 * ky);
    // edge lines
    x.fillRect(1 * kx, 0, 0.9 * kx, 4096);
    x.fillRect((W - 1.9) * kx, 0, 0.9 * kx, 4096);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
  }
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshStandardMaterial({color: '#ffffff', map: tex, roughness: 0.92}));
  strip.rotation.x = -Math.PI / 2;
  strip.rotation.z = Math.PI / 2;
  strip.position.set(L / 2, 0, 0);
  strip.receiveShadow = true;
  g.add(strip);
  const over = new THREE.Mesh(new THREE.PlaneGeometry(305, W), new THREE.MeshStandardMaterial({color: '#7a7b77', roughness: 0.95}));
  over.rotation.x = -Math.PI / 2;
  over.position.set(-152, -0.01, 0);
  g.add(over);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(14000, 6000), new THREE.MeshStandardMaterial({color: '#6f8a4a', roughness: 1}));
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(2200, -0.05, 0);
  grass.receiveShadow = true;
  g.add(grass);
  // the Indian River lagoon to the west, scrub to the east: two big tinted patches [M]
  const lag = new THREE.Mesh(new THREE.PlaneGeometry(14000, 2500), new THREE.MeshStandardMaterial({color: '#4f7c95', roughness: 0.3, metalness: 0.05}));
  lag.rotation.x = -Math.PI / 2;
  lag.position.set(2200, -0.04, -4200);
  g.add(lag);
  // runway edge lights every 61 m [S]
  const lights = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 6), new THREE.MeshStandardMaterial({color: '#fff6d8', emissive: '#fff0c0', emissiveIntensity: 0.6}), 2 * Math.ceil(L / 61));
  const m4 = new THREE.Matrix4();
  let n = 0;
  for (let x = 0; x < L; x += 61) for (const z of [-W / 2 - 1.5, W / 2 + 1.5]) lights.setMatrixAt(n++, m4.makeTranslation(x, 0.25, z));
  g.add(lights);
  return {root: g, L, W};
}

export function createShuttleStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.bg);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.3, 30000);
  scene.fog = new THREE.Fog(COL.haze, 1e5, 2e5);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.75;
  gtao.updateGtaoMaterial({radius: 0.5, distanceExponent: 1.4, thickness: 0.8, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.26, 0.3, 1.7);
  composer.addPass(sanitizePass());
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20000, 48, 24),
    new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: {uTop: {value: new THREE.Color(COL.top)}, uBot: {value: new THREE.Color(COL.bottom)}, uSky: {value: 0}, uGrid: {value: 1}}, side: THREE.BackSide, depthWrite: false, toneMapped: false}),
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
  // 15:32 EDT on 27 June: the Sun ~40° up in the west-north-west; the pad frame has +z toward the orbiter (≈ east) [E]
  const SUN_DIR = new V3(-0.55, 0.62, 0.55).normalize();
  const sun = new THREE.DirectionalLight('#fff6ea', 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 6;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const aimSun = (cx, cy, cz, ext, cap = 60) => {
    const e = Math.min(cap, Math.max(3, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(400, e * 6)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(cx, cy, cz);
    sun.position.copy(SUN_DIR).multiplyScalar(Math.max(200, e * 2.6)).add(sun.target.position);
    stabilize(sun);
  };
  aimSun(0, 30, 0, 60);
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#f6f9ff', '#b9c0c6', 0.75);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  fill.position.set(-6, -2, 5);
  scene.add(fill);

  const veh = buildVehicle();
  scene.add(veh.root, veh.parts.mir);
  // the boosters' light on the pad and the cloud (near the ground only); kept in the scene at intensity 0
  const flameLight = new THREE.PointLight('#ffb468', 0, 0, 2);
  flameLight.position.set(0, -10, 0);
  veh.root.add(flameLight);
  // the plasma's light on the orbiter (entry) [M]
  const plasmaLight = new THREE.PointLight('#ff8a5a', 0, 0, 2);
  plasmaLight.position.set(0, -8, 4);
  scene.add(plasmaLight);

  // ---- the ground: the pad (ascent) and the runway (landing)
  const ground = new THREE.Group();
  scene.add(ground);
  const pad = buildPad39A();
  ground.add(pad.root);
  const altAt = (tau) => {
    const u = Math.min(TAB.n - 1.0001, Math.max(0, (tau - T0) / TAB.DT));
    const i = Math.floor(u);
    return TAB.h[i] + (TAB.h[i + 1] - TAB.h[i]) * (u - i) - TAB.h[0];
  };
  const smoke = makeSmoke({
    path: (tau) => altAt(tau) - pad.ground,
    deck: pad.ground,
    trench: new V3(0, 0, 1),
    burn: (tau) => (tau < EV.srbSep ? 1 : 0),
    start: EV.ssme,
    trailEnd: 110,
    count: 1100,
    scale: 1.55,
    tint: 0.1,
    density: (tau) => (tau < 0 ? 0.25 : 0.75),
  });
  smoke.mesh.userData.noAO = true;
  ground.add(smoke.mesh);
  const rw = buildRunway();
  scene.add(rw.root);
  // the roll-out: distance from the threshold, integrated from the speed table at load (touchdown 610 m past it [E])
  const RUN = (() => {
    const t0 = EV.td - 120;
    const dt = 0.25;
    const n = Math.ceil((EV.stop + 20 - t0) / dt) + 1;
    const x = new Float32Array(n);
    let acc = 0;
    for (let i = 0; i < n; i++) {
      x[i] = acc;
      const t = t0 + i * dt;
      const s = stateAt(t);
      acc += s.vrel * Math.cos(Math.min(0.35, Math.max(0, (s.h - 0) / 6000))) * dt;
    }
    const off = 610 - x[Math.round((EV.td - t0) / dt)];
    return (t) => {
      const u = Math.min(n - 1.0001, Math.max(0, (t - t0) / dt));
      const i = Math.floor(u);
      return x[i] + (x[i + 1] - x[i]) * (u - i) + off;
    };
  })();

  const camLocal = new V3();
  const C = (k) => new THREE.Color(COL[k]);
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
    veh.update(st);
    const t = st.t;
    const ascent = t < EV.etSep;
    const h = Math.max(0, st.h - H0);
    // the pad sinks under the stack; the runway rises to meet the gear
    ground.position.y = -h;
    pad.root.visible = ascent && h < 12000 && (st.section ?? 0) < 0.5;
    smoke.mesh.visible = pad.root.visible;
    const landing = t > EV.td - 200;
    rw.root.visible = landing && st.h < 9000;
    // main gear 2.9 m behind the orbiter's middle (Xo 1040) [D]; the runway's height follows the flight's altitude
    rw.root.position.set(-2.9 - RUN(t), -GEAR_DROP - st.h, 0);
    // the sky: pad haze -> studio -> entry night -> Florida afternoon
    const padK = ascent ? 1 - THREE.MathUtils.smoothstep(h, 1500, 7000) : 0;
    const nightK = t > EV.deorbit && t < EV.td ? Math.min(THREE.MathUtils.smoothstep(t, EV.ei - 200, EV.ei + 60), THREE.MathUtils.smoothstep(st.h, 20000, 34000)) : 0;
    const landK = t > EV.ei ? 1 - THREE.MathUtils.smoothstep(st.h, 9000, 26000) : 0;
    const du = dome.material.uniforms;
    const top = C('top').lerp(C('sky'), padK).lerp(C('ntop'), nightK).lerp(C('dsky'), landK);
    const bot = C('bottom').lerp(C('haze'), padK).lerp(C('nbot'), nightK).lerp(C('dhaze'), landK);
    du.uTop.value.copy(top);
    du.uBot.value.copy(bot);
    du.uSky.value = Math.max(padK, landK, nightK);
    du.uGrid.value = 1 - Math.max(padK, landK, nightK);
    scene.background.copy(bot);
    const fogK = Math.max(padK, landK);
    scene.fog.color.copy(C('haze')).lerp(C('dhaze'), landK);
    scene.fog.near = fogK > 0.01 ? 900 / fogK : 1e5;
    scene.fog.far = fogK > 0.01 ? 9000 / fogK : 2e5;
    hemi.intensity = 0.75 * (1 - 0.55 * nightK);
    scene.environmentIntensity = 0.9 * (1 - 0.5 * nightK);
    const b = st.burn ?? {};
    flameLight.intensity = 14000 * (b.srb ?? 0) * padK;
    plasmaLight.intensity = 2500 * (st.plasma ?? 0);
    aimSun(cam.tx, cam.ty, cam.tz, cam.d * 0.42, (padK > 0.5 && h < 300) || landK > 0.5 ? 200 : 70);
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [veh.section] : null;
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    if (cam.roll) camera.rotateZ(cam.roll);
    camera.near = Math.max(0.3, cam.d * 0.02);
    camera.far = Math.max(30000, cam.d * 40);
    camera.updateProjectionMatrix();
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    ground.updateMatrixWorld();
    camLocal.copy(camera.position);
    ground.worldToLocal(camLocal);
    smoke.update(t, camLocal);
    const su = smoke.material.uniforms;
    su.uSun.value.copy(SUN_DIR).transformDirection(camera.matrixWorldInverse);
    su.uFlameDir.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    su.uFlame.value.set(0, h - pad.ground - 8, 0);
    su.uFlameK.value = (b.srb ?? 0) * padK;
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
  return {renderer, scene, camera, veh, pad, smoke, ground, runway: rw, composer, gtao, sun, resize, frame, project, size, setQuality};
}
