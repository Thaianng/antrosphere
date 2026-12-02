// Gemini 6A's stage. Three scenes on one renderer:
//  - LC-19 on the mornings of 12 and 15 Dec 1965: the Sun from the date and hour (sunAt), the sky darkening to black with
//    height, the Earth ray-cast as a sphere under the camera (the Cape, then open ocean and cloud [illustration]);
//  - the climb: the rocket pivots about PIVOT at the world origin and the ground moves (world +x = down range);
//  - the rendezvous, 300 km up: Gemini 7 at the origin, nose down toward the Earth, Gemini 6A directly below it closing
//    along the radial (it came up from below, against the stars [S]); the Sun just risen ahead (+x) [S/E].
// The camera is {tx, ty, tz} (world target) or {ty} on the rocket's axis, with az, el, d, roll, fov, sx, sy; or
// {ground: [x, y, z], look: [x, y, z]} in the pad frame.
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
import {stateAt, P, T0} from './flight.js';
import {buildRocket} from './rocket.js';
import {buildGemini, TG, TG_MAT} from '../../scripts/crafts/titan-gemini.mjs';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const PIVOT = 16.0;
export const GEM_L = TG.rm.tip - TG.ad[0]; // 5.736 m, adapter base to nose
/** the Sun's elevation / azimuth (deg) at UTC seconds-of-day s from (lat, lon), December 1965: declination ~-23.2 deg,
 *  equation of time ~+5 min [D] */
export function sunAt(s, lat = P.latPad, lon = -80.5542, decl = -23.2, eot = 5.0) {
  const H = ((s / 3600 - 12) * 15 + lon + eot / 4) * D2R;
  const la = lat * D2R, de = decl * D2R;
  const el = Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H) * Math.cos(de), Math.cos(la) * Math.sin(de) - Math.sin(la) * Math.cos(de) * Math.cos(H));
  return {el: el / D2R, az: az / D2R};
}
const sunVec = (el, az, heading, out = new V3()) => {
  const rel = (az - heading) * D2R;
  const e = el * D2R;
  return out.set(Math.cos(rel) * Math.cos(e), Math.sin(e), Math.sin(rel) * Math.cos(e)).normalize();
};
const s0 = sunAt(T0);
export const SUN_DIR = sunVec(s0.el, s0.az, P.az);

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

export function createGeminiStage({canvas}) {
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
  ground.add(site.root);
  // hypergolic start: a reddish-brown NO2 cloud, little smoke after (the flame is clean) [E]
  const smoke = makeSmoke({
    path: (t) => (t <= 0 ? 0 : stateAt(t).h) + NOZ + 0.4,
    deck: 0,
    trench: new V3(1, 0, 0),
    oneWay: true,
    burn: (t) => (t < 0 ? 0.6 : t < 6 ? 0.55 : 0.15),
    trailEnd: 20,
    start: -3,
    density: (t) => (t < 0 ? 0.4 : t < 8 ? 0.35 : 0.15),
    tint: 0.35,
    count: 700,
    scale: 0.4,
    wind: new V3(0.5, 0, -0.5),
  });
  smoke.mesh.userData.noAO = true;
  smoke.material.uniforms.uLit.value.set('#e9d2bd');
  smoke.material.uniforms.uShade.value.set('#8a6e5e');
  smoke.material.uniforms.uHot.value.set('#ffa24a');
  ground.add(smoke.mesh);
  // the 12 Dec start uses its own smoke on its own clock (t from ignition, never lifts)
  const smokeAbort = makeSmoke({path: () => NOZ + 0.4, deck: 0, trench: new V3(1, 0, 0), oneWay: true, burn: (t) => (t < 1.4 ? 0.6 : 0), trailEnd: 4, start: 0, density: () => 0.4, tint: 0.4, count: 400, scale: 0.4, wind: new V3(0.5, 0, -0.5)});
  smokeAbort.mesh.userData.noAO = true;
  smokeAbort.material.uniforms.uLit.value.set('#e9d2bd');
  smokeAbort.material.uniforms.uShade.value.set('#8a6e5e');
  ground.add(smokeAbort.mesh);

  // ------------------------------------------------------------ the rendezvous: two spacecraft alone
  const rdv = new THREE.Group();
  rdv.name = 'Rendezvous';
  scene.add(rdv);
  const gt7 = buildGemini({flight: '7', mat: TG_MAT()});
  const gt6 = buildGemini({flight: '6', mat: TG_MAT()});
  gt6.fairing.visible = false; // ejected after insertion [S]
  gt7.fairing.visible = false;
  for (const c of [gt7, gt6]) c.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  gt7.root.rotation.x = Math.PI; // nose down toward the Earth
  gt7.root.position.y = GEM_L;
  rdv.add(gt7.root, gt6.root);
  const lightMats = [];
  gt7.root.traverse((o) => { if (o.isMesh && o.material.name === 'Acquisition light' && !lightMats.includes(o.material)) lightMats.push(o.material); });
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({color: '#fff6dc', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
  flash.userData.noAO = true;
  gt7.groups.nose.add(flash);
  flash.position.set(-0.2, GEM_L + 0.05, 0);
  rdv.visible = false;

  const camLocal = new V3();
  const tgt = new V3();
  const tmp = new V3();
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
  const placeCam = (cam, nearMax = 50) => {
    if (cam.ground) {
      ground.updateMatrixWorld();
      camera.position.copy(ground.localToWorld(tmp.set(...cam.ground)));
      if (cam.look) ground.localToWorld(tgt.set(...cam.look));
      else pivot.localToWorld(tgt.set(0, (cam.ty ?? 20) - PIVOT, 0));
    } else {
      if (cam.pos) { camera.position.set(...cam.pos); tgt.set(...cam.look); }
      else if (cam.tx !== undefined) tgt.set(cam.tx, cam.ty, cam.tz ?? 0);
      else pivot.localToWorld(tgt.set(0, (cam.ty ?? 16) - PIVOT, 0));
      if (!cam.pos) camera.position.set(tgt.x + cam.d * Math.cos(cam.el) * Math.sin(cam.az), tgt.y + cam.d * Math.sin(cam.el), tgt.z + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    }
    camera.up.set(...(cam.up ?? [0, 1, 0]));
    camera.lookAt(tgt);
    if (cam.roll) camera.rotateZ(cam.roll);
    camera.fov = cam.fov ?? 30;
    // the near plane follows the subject's distance (a long lens km away needs the depth precision)
    camera.near = Math.min(nearMax, Math.max(0.05, camera.position.distanceTo(tgt) * 0.01));
    camera.updateProjectionMatrix();
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
  };
  const frame = (st, cam) => {
    const f = st.flight;
    const du = dome.material.uniforms;
    const inRdv = st.mode === 'rdv';
    rdv.visible = inRdv;
    pivot.visible = !inRdv;
    ground.visible = !inRdv;
    if (inRdv) {
      const R = st.rdv;
      // Gemini 6A below on the radial, nose up; its nose R.r below Gemini 7's
      gt6.root.position.set(0, -R.r - GEM_L, 0);
      // Gemini 6A can be metres from the camera while Gemini 7 is 2 km away: keep the near plane small
      placeCam(cam, 0.1);
      du.uH.value = 300000;
      du.uOff.value.set(2.4e6, 0);
      sunVec(R.sunEl, 50, 0, sunNow); // the Sun's angle out of the orbit plane is not published: 50 deg [E]
      du.uSun.value.copy(sunNow);
      du.uSpace.value = 1;
      const day = THREE.MathUtils.smoothstep(R.sunEl, -4, 2);
      du.uDay.value = 0.3 + 0.7 * day;
      du.uHor.value.set('#1a2a44');
      du.uZen.value.set('#000002');
      scene.fog.near = 1e6;
      scene.fog.far = 2e6;
      scene.background = du.uHor.value;
      sun.intensity = 4.0 * THREE.MathUtils.smoothstep(R.sunEl, -1.5, 1.5);
      sun.visible = sun.intensity > 0.01;
      hemi.intensity = 0.12 + 0.25 * day;
      hemi.color.set('#5a6c88');
      scene.environmentIntensity = 0.5;
      fill.position.copy(camera.position);
      fill.target.position.copy(tgt);
      fill.intensity = 0.2 + 0.25 * (1 - day);
      aimSun(tgt.x, tgt.y, tgt.z, Math.max(6, R.r * 0.6 + 6));
      // Gemini 7's acquisition lights flash (once a second) [S: the lights; the rate E]
      const blink = (st.clock ?? 0) % 1 < 0.08 ? 1 : 0;
      for (const m of lightMats) m.emissiveIntensity = 3 * blink;
      flash.material.opacity = blink * (1 - day * 0.7);
      flash.scale.setScalar(1 + 3 * Math.min(1, R.r / 200));
      gtao.normalMaterial.clippingPlanes = null;
      composer.render();
      return;
    }
    pivot.rotation.set(0, 0, -(90 - f.theta) * D2R);
    pivot.updateMatrixWorld(true);
    rocket.update(st);
    // the umbilical tower stands right behind the stack: out of the way while a part is looked at
    site.umb.visible = !(st.focus && (st.focusK ?? 0) > 0.3) && (st.explode ?? 0) < 0.5;
    ground.position.set(-f.x, -PIVOT - NOZ - f.h, 0);
    ground.visible = f.h < 15000 && f.x < 8000;
    placeCam(cam);
    const gy = ground.position.y;
    const km = f.h / 1000;
    du.uH.value = Math.max(2, camera.position.y - gy);
    du.uOff.value.set(f.x < 600000 ? f.x : 600000 + (f.x % 400000), 0);
    const sa = sunAt(st.utc ?? T0);
    sunVec(sa.el, sa.az, P.az, sunNow);
    du.uSun.value.copy(sunNow);
    du.uDay.value = 1;
    sun.intensity = 3.0;
    sun.visible = true;
    const up = THREE.MathUtils.smoothstep(km, 3, 70);
    du.uHor.value.set('#c6d6e6').lerp(cH.set('#1a2a44'), up);
    du.uZen.value.set('#4a7cc0').lerp(cH.set('#000002'), THREE.MathUtils.smoothstep(km, 1, 45));
    du.uSpace.value = THREE.MathUtils.smoothstep(km, 40, 120);
    scene.fog.color.copy(du.uHor.value);
    const fogK = THREE.MathUtils.smoothstep(f.h, 200, 8000);
    scene.fog.near = 900 + fogK * 6000;
    scene.fog.far = 12000 + fogK * 60000;
    scene.background = du.uHor.value;
    scene.environmentIntensity = 0.55;
    hemi.intensity = 1.1 - 0.75 * up;
    hemi.color.set('#9fbde0').lerp(cH.set('#5a6c88'), up);
    const d = camera.position.distanceTo(tgt);
    aimSun(tgt.x, tgt.y, tgt.z, st.shadowExt ?? d * 0.45);
    fill.position.copy(camera.position);
    fill.target.position.copy(tgt);
    fill.intensity = f.h > 30000 ? 0.3 : d < 16 ? 1.6 : d < 45 ? 1.0 : 0.4;
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [rocket.section] : null;
    ground.updateMatrixWorld();
    camLocal.copy(camera.position);
    ground.worldToLocal(camLocal);
    const abort = !!st.abort;
    smoke.mesh.visible = !abort && f.h < 5000 && f.t > -4;
    smokeAbort.mesh.visible = abort && st.abortT > 0;
    const sm = abort ? smokeAbort : smoke;
    if (sm.mesh.visible) {
      sm.update(abort ? st.abortT : f.t, camLocal);
      const su = sm.material.uniforms;
      su.uSun.value.copy(sunNow).transformDirection(camera.matrixWorldInverse);
      su.uFlameDir.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
      su.uFlame.value.set(0, f.h + NOZ - 2, 0);
      su.uFlameK.value = f.k1 * (1 - THREE.MathUtils.smoothstep(f.h, 200, 1500)) * 1.2;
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
  return {renderer, scene, camera, rocket, site, smoke, ground, composer, gtao, sun, resize, frame, project, size, setQuality, pivot, gt6, gt7, rdv};
}
