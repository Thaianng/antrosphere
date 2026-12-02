// Friendship 7's stage: Cape Canaveral on the morning of 20 Feb 1962 (09:47 EST), then three orbits. The Sun follows the
// real time and the capsule's ground track (flight.sunAt: elevation and azimuth seen from under the capsule), so the
// orbits pass through day, sunset, night and sunrise. The sky is a dome: a day sky darkening to black as the air thins,
// the Sun with its glare, the Earth ray-cast as a sphere under the camera, lit by that Sun (a terminator at night) — the
// land is the Cape (scrub, the Banana River, the Atlantic); further out it is drawn as ocean and cloud [illustration].
// Light: the Sun, the sky, the flames, a soft fill from the camera. The rocket pivots about PIVOT at the world origin;
// the ground moves. World frame: +x = down range (the track's heading), +y up.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {makeSmoke} from '../titan-shared/exhaust.js';
import {buildSite, NOZ, SHORE} from './site.js';
import {stateAt, trackAt} from './flight.js';
import {buildRocket, CAP_CG} from './rocket.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const PIVOT = 14.0;
/** the Sun in the stage frame from its elevation / azimuth and the frame's heading (deg) */
const sunVec = (el, az, heading, out = new V3()) => {
  const rel = (az - heading) * D2R;
  const e = el * D2R;
  return out.set(Math.cos(rel) * Math.cos(e), Math.sin(e), Math.sin(rel) * Math.cos(e)).normalize();
};
const f0 = stateAt(0);
export const SUN_DIR = sunVec(f0.sunEl, f0.sunAz, 105);
const bearing = (a, b) => {
  const la1 = a.lat * D2R, la2 = b.lat * D2R, dl = (b.lon - a.lon) * D2R;
  return Math.atan2(Math.sin(dl) * Math.cos(la2), Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dl)) / D2R;
};
/** the frame's heading at T: 105 deg on the pad (the pitch plane), then the track's */
const headingAt = (t) => (t < 20 ? 105 : bearing(trackAt(t - 10), trackAt(t + 10)));

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `
  uniform float uH; uniform vec2 uOff; uniform vec3 uSun; uniform vec3 uZen; uniform vec3 uHor; uniform float uSpace; uniform float uDay;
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
      // Florida scrub and pine flatwoods, the Banana River lagoon behind the cape, the Atlantic east of the shore;
      // far down range the pale Bahamas banks
      vec3 alb = mix(vec3(0.36, 0.40, 0.25), vec3(0.30, 0.36, 0.22), smoothstep(0.35, 0.75, n1));
      alb = mix(alb, vec3(0.45, 0.44, 0.33), smoothstep(0.55, 0.8, n3) * 0.5);
      alb *= 0.86 + 0.28 * n2;
      float coast = ${SHORE.toFixed(1)} + 900.0 * (fbm(vec2(g.y / 40000.0, 3.0)) - 0.5) + g.y * 0.12;
      float sea = smoothstep(coast, coast + 40.0, g.x);
      float lagoon = smoothstep(-2600.0, -2500.0, g.x) * (1.0 - smoothstep(-900.0, -800.0, g.x)) * step(abs(g.y), 60000.0);
      vec3 water = mix(vec3(0.05, 0.16, 0.26), vec3(0.10, 0.30, 0.38), smoothstep(0.4, 0.7, n2));
      float bank = smoothstep(0.62, 0.66, n4) * smoothstep(250000.0, 320000.0, g.x) * (1.0 - smoothstep(400000.0, 440000.0, g.x));
      water = mix(water, vec3(0.28, 0.62, 0.66), bank);
      // swell and whitecaps that only show from low down
      float near = 1.0 - smoothstep(600.0, 5000.0, H);
      vec2 gl = g - uOff; // local, so the fine noise keeps float precision 487 km out
      float sw = fbm(gl / 9.0) - 0.5;
      water *= 1.0 + near * 0.55 * sw;
      water = mix(water, vec3(0.85, 0.9, 0.92), near * smoothstep(0.80, 0.9, fbm(gl / 3.0 + 5.0)) * 0.6);
      alb = mix(alb, water, max(sea, lagoon * 0.9));
      float lam = max(dot(n, uSun), 0.0);
      vec3 gcol = uGround * alb * (0.18 * uDay + 0.01 + 1.25 * lam);
      // fair-weather cumulus far from the pad, more of them in the distance (the sky over the pad was cloudless [S])
      float cl = smoothstep(0.6, 0.78, fbm(g / 14000.0 + vec2(41.0, 7.0))) * smoothstep(30000.0, 220000.0, length(g - uOff));
      gcol = mix(gcol, vec3(1.0) * (0.25 + 1.05 * lam), cl * 0.9);
      float haze = 1.0 - exp(-t / (H < 20000.0 ? 60000.0 : 380000.0));
      col = mix(gcol, uHor, clamp(haze, 0.0, 1.0) * (H < 60000.0 ? 1.0 : 0.85));
    } else {
      float up = clamp(e / 1.2, 0.0, 1.0);
      col = mix(uHor, uZen, pow(up, 0.45)) * (0.05 + 0.95 * uDay);
      // the limb from above the air: a bright blue band on the horizon, black above
      float bq = e / max(0.004, 0.06 * (1.0 - smoothstep(30000.0, 200000.0, H)) + 0.012);
      float band = exp(-bq * bq); // not pow(): e < 0 near the horizon gives NaN on D3D and the bloom whites the frame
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

export function createMa6Stage({canvas}) {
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
        uDay: {value: 1},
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
  const sunNow = SUN_DIR.clone();
  const aimSun = (cx, cy, cz, ext) => {
    const e = Math.min(90, Math.max(3, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(300, e * 8)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(cx, cy, cz);
    sun.position.copy(sunNow).multiplyScalar(Math.max(150, e * 3)).add(sun.target.position);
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
  site.M.lamp.emissiveIntensity = 0.0;
  ground.add(site.root);
  const smoke = makeSmoke({
    path: (t) => (t <= 0 ? 0 : stateAt(t).h) + NOZ + 0.4,
    deck: 0,
    trench: new V3(1, 0, 0),
    oneWay: false,
    burn: (t) => (t < 0 ? 0.5 : t < 8 ? 0.7 : 0.25),
    trailEnd: 30,
    start: -3,
    density: (t) => (t < 0 ? 0.35 : t < 10 ? 0.5 : 0.3),
    tint: 0.05,
    count: 800,
    scale: 0.42,
    wind: new V3(0.4, 0, -0.6),
  });
  smoke.mesh.userData.noAO = true;
  smoke.material.uniforms.uLit.value.set('#f4f1ea');
  smoke.material.uniforms.uShade.value.set('#8d95a0');
  smoke.material.uniforms.uHot.value.set('#ffa24a');
  ground.add(smoke.mesh);
  const camLocal = new V3();
  const capW = new V3();
  // the splash: a foam ring spreading on the water and a short burst of spray round the capsule
  // foam: a soft broken ring, drawn once (fixed seed, so every frame is the same)
  const foamTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    let sd = 7;
    const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2600; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 128 * (0.55 + 0.42 * Math.pow(rnd(), 0.7));
      const w = 2 + rnd() * 7;
      g.fillStyle = `rgba(255,255,255,${0.08 + 0.25 * rnd()})`;
      g.beginPath();
      g.arc(128 + r * Math.cos(a), 128 + r * Math.sin(a), w, 0, Math.PI * 2);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const foamMat = new THREE.MeshBasicMaterial({map: foamTex, color: '#f4f8fa', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2});
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), foamMat);
  foam.rotation.x = -Math.PI / 2;
  foam.userData.noAO = true;
  const sprayMat = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, depthWrite: false, fog: false});
  const spray = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), sprayMat);
  spray.userData.noAO = true;
  const slick = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({color: '#9fd0c8', transparent: true, opacity: 0.35, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1}));
  slick.rotation.x = -Math.PI / 2;
  slick.userData.noAO = true;
  scene.add(foam, spray, slick);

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
    // the ground under the rocket's base; after separation, under the capsule (f.h is the capsule's altitude then)
    let gy = -PIVOT - NOZ - f.h;
    if (f.sepT > 0) gy = pivot.localToWorld(capW.set(0, CAP_CG - PIVOT, 0)).y - 1.2 - f.h;
    {
      const sT = f.sepT > 0 ? f.splashT : -1;
      const on = sT > 0;
      foam.visible = slick.visible = on && sT < 40;
      spray.visible = on && sT < 2.2;
      if (on) {
        const R = 1.6 + 5.5 * (1 - Math.exp(-sT / 2.5));
        foam.position.set(capW.x, gy + 0.04, capW.z);
        foam.scale.setScalar(R);
        foamMat.opacity = 0.85 * Math.exp(-sT / 9);
        slick.position.set(capW.x, gy + 0.02, capW.z);
        slick.scale.setScalar(R * 0.95);
        const k = Math.min(1, sT / 0.35);
        spray.position.set(capW.x, gy, capW.z);
        spray.scale.set(1.3 + 2.2 * k, 3.2 * k * Math.exp(-sT / 1.1) + 0.01, 1.3 + 2.2 * k);
        sprayMat.opacity = 0.7 * Math.exp(-sT / 0.7);
      }
    }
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
    // far down range the Earth is drawn as open ocean (keeps the noise in float range)
    du.uOff.value.set(f.x < 600000 ? f.x : 600000 + (f.x % 400000), 0);
    // the Sun from the capsule's track and the hour; the day factor dims the sky, the ground and the lights at night
    sunVec(f.sunEl, f.sunAz, headingAt(f.t), sunNow);
    du.uSun.value.copy(sunNow);
    const day = THREE.MathUtils.smoothstep(f.sunEl, -6, 3);
    du.uDay.value = day;
    sun.intensity = 3.0 * THREE.MathUtils.smoothstep(f.sunEl, -3, 1);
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
    hemi.intensity = (1.1 - 0.75 * up) * (0.15 + 0.85 * day);
    hemi.color.set('#9fbde0').lerp(cH.set('#5a6c88'), up);
    aimSun(cam.tx, cam.ty, cam.tz, st.shadowExt ?? cam.d * 0.45);
    fill.position.copy(camera.position);
    fill.target.position.set(cam.tx, cam.ty, cam.tz);
    fill.intensity = f.sepT > 0 && f.h > 30000 ? 0.25 + 0.35 * (1 - day) : cam.d < 16 && cam.ty < -8 ? 2.6 : cam.d < 45 ? 1.1 : 0.4;
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [rocket.section] : null;
    ground.updateMatrixWorld();
    camLocal.copy(camera.position);
    ground.worldToLocal(camLocal);
    smoke.mesh.visible = f.h < 5000 && f.t > -4;
    if (smoke.mesh.visible) {
      smoke.update(f.t, camLocal);
      const su = smoke.material.uniforms;
      su.uSun.value.copy(sunNow).transformDirection(camera.matrixWorldInverse);
      su.uFlameDir.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
      su.uFlame.value.set(0, f.h + NOZ - 2, 0);
      const kAll = Math.max(f.kBoost, f.kSus);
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
  return {renderer, scene, camera, rocket, site, smoke, ground, composer, gtao, sun, resize, frame, project, size, setQuality};
}
