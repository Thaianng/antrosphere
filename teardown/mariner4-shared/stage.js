// Mariner 4's stage (Magellan's grammar): the pale studio for the parts, and space blended by spaceK: black sky with
// stars, the Sun a small bright disc (its size from the distance: 1 AU in 1964, 1.56 AU at Mars), and one planet
// ray-cast in the dome shader from its centre relative to the craft:
//  - Earth (the departure): the July Blue Marble (the closest public map; November's snow and cloud differ), no city
//    lights (the map's are from 2016, not 1964), a blue limb on the lit side;
//  - Mars (the flyby): the albedo map, a thin dusty limb (the real atmosphere's scale height is ≈11 km), a soft
//    terminator, and the footprints of the pictures already taken (1.05 deg squares seen from the craft's range at each
//    picture [TR813]; centres from geom.js), the one being taken now bright.
import * as THREE from 'three';
import {stabilize} from '../common/shadow.js';
import {sanitizePass} from '../common/sanitize.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {buildCraft} from './craft.js';
import MARS_URL from './mars-map.js';
import DAY_URL from '../soyuz37-shared/earth-day-2k.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2'};

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const NOISE = /* glsl */ `
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n3(p); p *= 2.03; a *= 0.5; } return s; }`;
const DOME_FRAG = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uBot; uniform float uSpace;
  uniform vec3 uSun; uniform float uSunR;
  uniform vec3 uC; uniform float uCc; uniform float uR; uniform mat3 uRot; uniform float uPlanet; uniform float uMars;
  uniform sampler2D uEarth; uniform sampler2D uMarsMap;
  uniform vec3 uFoot[22]; uniform float uFootN; uniform float uFootNow; uniform float uFootHalf[22]; uniform float uFootK;
  varying vec3 vD;
  ${NOISE}
  vec3 earthCol(vec3 nb, vec3 nw, vec3 sun, vec3 V){
    float lon = atan(nb.y, nb.x);
    float lat = asin(clamp(nb.z, -1.0, 1.0));
    vec3 day = texture2D(uEarth, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).rgb;
    float mu0 = dot(nw, sun);
    float lit = smoothstep(-0.08, 0.2, mu0);
    float c = fbm(nb * 18.0) * 0.65 + fbm(nb * 90.0) * 0.35;
    float cl = smoothstep(0.52, 0.78, c) * 0.75;
    vec3 col = mix(day * 1.15, vec3(0.95), cl);
    float sea = 1.0 - smoothstep(0.08, 0.18, dot(day, vec3(0.33)));
    vec3 H = normalize(sun + V);
    col += vec3(1.0, 0.95, 0.85) * pow(max(dot(nw, H), 0.0), 120.0) * sea * (1.0 - cl) * 0.9;
    col *= lit * (0.35 + 0.65 * max(mu0, 0.0)) * 1.35;
    float mu1 = max(dot(nw, V), 0.0);
    col = mix(col, vec3(0.45, 0.65, 1.0) * lit, pow(1.0 - mu1, 2.5) * 0.55);
    return col;
  }
  vec3 marsCol(vec3 nb, vec3 nw, vec3 sun, vec3 V){
    float lon = atan(nb.y, nb.x);
    float lat = asin(clamp(nb.z, -1.0, 1.0));
    vec3 alb = texture2D(uMarsMap, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).rgb;
    float mu0 = dot(nw, sun);
    float mu1 = max(dot(nw, V), 0.0);
    // a Lommel-Seeliger-ish dusty surface: flat toward the limb, a soft terminator
    float ls = 2.0 * max(mu0, 0.0) / (max(mu0, 0.0) + mu1 + 1e-3);
    float lit = smoothstep(-0.04, 0.12, mu0);
    vec3 col = alb * 1.25 * mix(max(mu0, 0.0), ls * 0.6, 0.55) * lit;
    // the thin dusty air: a faint warm haze toward the limb on the day side
    col += vec3(0.85, 0.55, 0.38) * pow(1.0 - mu1, 4.0) * smoothstep(-0.1, 0.3, mu0) * 0.18;
    return col;
  }
  void main(){
    vec3 d = normalize(vD);
    vec3 col = vec3(0.0);
    float k = clamp(d.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
    vec3 studio = mix(uBot, uTop, k);
    vec3 sp = d * 420.0; vec3 id = floor(sp); float r = h31(id);
    if (r > 0.965){ vec3 c0 = id + 0.5 + (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5) * 0.7; float dd = length(sp - c0);
      col += vec3(0.85, 0.9, 1.0) * exp(-dd * dd * 16.0) * pow((r - 0.965) / 0.035, 3.0) * 0.9; }
    float ang = acos(clamp(dot(d, uSun), -1.0, 1.0));
    col += vec3(1.0, 0.96, 0.9) * (1.0 - smoothstep(uSunR * 0.95, uSunR * 1.05, ang)) * 6.0;
    col += vec3(1.0, 0.93, 0.8) * exp(-ang / (uSunR * 6.0)) * 0.06;
    if (uPlanet > 0.5){
      float b = dot(-uC, d);
      float disc2 = b * b - uCc;
      float t = -b - sqrt(max(disc2, 0.0));
      float Ha = uMars > 0.5 ? 40000.0 : 60000.0;
      float Ra = uR + Ha;
      float ba = b * b - (dot(uC, uC) - Ra * Ra);
      if (disc2 > 0.0 && t > 0.0){
        vec3 P = d * t;
        vec3 n = normalize(P - uC);
        vec3 nb = uRot * n;
        if (uMars > 0.5){
          col = marsCol(nb, n, uSun, -d);
          // the picture footprints: squares on the tangent plane at each centre (body frame)
          for (int i = 0; i < 22; i++){
            if (float(i) >= uFootN) break;
            vec3 c = uFoot[i];
            vec3 e1 = normalize(cross(vec3(0.0, 0.0, 1.0), c));
            vec3 e2 = cross(c, e1);
            float h = uFootHalf[i];
            vec2 q = vec2(dot(nb - c, e1), dot(nb - c, e2));
            float inside = step(0.0, dot(nb, c)) * step(abs(q.x), h) * step(abs(q.y), h);
            float edge = inside * (1.0 - step(abs(q.x), h * 0.93) * step(abs(q.y), h * 0.93));
            float now = 1.0 - step(0.5, abs(float(i) - uFootNow));
            col = mix(col, mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.92, 0.75), now), edge * uFootK * (0.55 + 0.45 * now));
            col += vec3(1.0, 0.75, 0.5) * inside * now * uFootK * 0.08;
          }
        } else col = earthCol(nb, n, uSun, -d);
      } else if (ba > 0.0 && -b > 0.0){
        float th = -b;
        vec3 P = d * th; float h = length(P - uC) - uR;
        float e = clamp(1.0 - h / Ha, 0.0, 1.0);
        vec3 n = normalize(P - uC);
        float mu = dot(n, uSun);
        // Earth's air: blue on the day side, reddening to orange where the sunlight grazes through it (dawn)
        vec3 air = uMars > 0.5 ? vec3(0.9, 0.62, 0.45) * 0.35 : mix(vec3(1.0, 0.5, 0.2) * 1.6, vec3(0.35, 0.6, 1.0) * 1.4, smoothstep(-0.02, 0.25, mu));
        col += air * pow(e, uMars > 0.5 ? 6.0 : 2.2) * smoothstep(-0.2, 0.05, mu);
      }
    }
    gl_FragColor = vec4(mix(studio, col, uSpace), 1.0);
  }`;

export function createM4Stage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.bg);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 20000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.7;
  gtao.updateGtaoMaterial({radius: 0.06, distanceExponent: 1.4, thickness: 0.3, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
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
  composer.addPass(sanitizePass());
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.3, 0.4, 1.4);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const loader = new THREE.TextureLoader();
  const marsTex = loader.load(MARS_URL);
  marsTex.colorSpace = THREE.SRGBColorSpace;
  marsTex.anisotropy = 8;
  const earthTex = loader.load(DAY_URL);
  earthTex.colorSpace = THREE.SRGBColorSpace;
  earthTex.anisotropy = 8;
  const domeU = {
    uTop: {value: new THREE.Color(COL.top)},
    uBot: {value: new THREE.Color(COL.bottom)},
    uSpace: {value: 0},
    uSun: {value: new V3(0, 1, 0)},
    uSunR: {value: 0.267 * D2R},
    uC: {value: new V3(0, -1e7, 0)},
    uCc: {value: 0},
    uR: {value: 1},
    uRot: {value: new THREE.Matrix3()},
    uPlanet: {value: 0},
    uMars: {value: 0},
    uEarth: {value: earthTex},
    uMarsMap: {value: marsTex},
    uFoot: {value: Array.from({length: 22}, () => new V3(1, 0, 0))},
    uFootHalf: {value: new Array(22).fill(0.05)},
    uFootN: {value: 0},
    uFootNow: {value: -9},
    uFootK: {value: 0},
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 64, 32), new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: domeU, side: THREE.BackSide, depthWrite: false, toneMapped: false, fog: false}));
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
  const envOf = (planet) => {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#020203');
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff6e4').multiplyScalar(10), side: THREE.DoubleSide}));
    s.position.set(0, 20, 0);
    s.lookAt(0, 0, 0);
    env.add(s);
    if (planet) {
      const v = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({color: new THREE.Color(planet).multiplyScalar(0.5), side: THREE.DoubleSide}));
      v.position.set(0, -18, 0);
      v.lookAt(0, 0, 0);
      env.add(v);
    }
    return pm.fromScene(env, 0.03).texture;
  };
  const envSpace = envOf(null);
  pm.dispose();
  scene.environment = envStudio;

  const STUDIO_SUN = new V3(0.45, 0.78, 0.43).normalize();
  const sun = new THREE.DirectionalLight('#fff8ef', 2.4);
  sun.castShadow = true;
  const EXT = 4;
  Object.assign(sun.shadow.camera, {left: -EXT, right: EXT, top: EXT, bottom: -EXT, near: 0.5, far: 80});
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 4;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.006;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#f6f9ff', '#b9c0c6', 0.75);
  scene.add(hemi);
  const planetLight = new THREE.DirectionalLight('#e0a07a', 0);
  scene.add(planetLight, planetLight.target);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  scene.add(fill, fill.target);

  const craft = buildCraft();
  const holder = new THREE.Group();
  holder.add(craft.root);
  scene.add(holder);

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
  const tmp = new V3();
  const sunNow = new V3();
  const cA = new THREE.Color();
  /** st: craft state + {spaceK, geom (planet, centre, R, sun, worldToBody), feet {list, half, n, now, k}, sunR} */
  const frame = (st, cam) => {
    craft.update(st);
    const sk = st.spaceK ?? 0;
    const g = st.geom;
    if (st.holderQ) holder.quaternion.copy(st.holderQ);
    else holder.quaternion.identity();
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    camera.fov = cam.fov ?? 30;
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.near = 0.05;
    camera.far = 20000;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    domeU.uSpace.value = sk;
    bloom.strength = st.bloomK ?? 0.3;
    scene.background.set(COL.bg).lerp(cA.set('#000000'), sk);
    const planet = sk > 0.5 && g && g.centre && !g.far;
    if (sk > 0.5 && g) {
      sunNow.copy(g.sun);
      domeU.uSunR.value = (st.sunR ?? 0.267) * D2R;
      domeU.uPlanet.value = planet ? 1 : 0;
      domeU.uMars.value = g.planet === 'mars' ? 1 : 0;
      if (planet) {
        const C = tmp.copy(g.centre).sub(camera.position);
        domeU.uC.value.copy(C);
        const L = C.length();
        domeU.uCc.value = (L - g.R) * (L + g.R);
        domeU.uR.value = g.R;
        domeU.uRot.value.copy(g.worldToBody);
        // the planet's reflected light on the craft: from its centre's direction, by its lit fraction and solid angle
        const up = C.clone().negate().normalize();
        const solid = Math.min(1, (g.R / L) ** 2 * 4);
        planetLight.position.copy(up).multiplyScalar(-20);
        planetLight.target.position.set(0, 0, 0);
        planetLight.color.set(g.planet === 'mars' ? '#e0a07a' : '#9fbde6');
        planetLight.intensity = 1.6 * solid * Math.max(0, 0.5 + 0.5 * up.dot(sunNow)) * (g.planet === 'mars' ? 0.5 : 0.8);
      } else planetLight.intensity = 0;
      const f = st.feet;
      domeU.uFootK.value = f ? f.k : 0;
      if (f) {
        domeU.uFootN.value = f.n;
        domeU.uFootNow.value = f.now;
        for (let i = 0; i < 22; i++) {
          if (f.list[i]) domeU.uFoot.value[i].copy(f.list[i]);
          domeU.uFootHalf.value[i] = f.half[i] ?? 0.05;
        }
      }
      scene.environment = envSpace;
      scene.environmentIntensity = 0.3;
    } else {
      sunNow.copy(STUDIO_SUN);
      domeU.uPlanet.value = 0;
      planetLight.intensity = 0;
      scene.environment = envStudio;
      scene.environmentIntensity = 0.9;
    }
    domeU.uSun.value.copy(sunNow);
    sun.intensity = sk > 0.5 ? 3.0 * (st.sunGain ?? 1) : 2.4;
    hemi.intensity = sk > 0.5 ? 0.05 : 0.75;
    fill.position.copy(camera.position);
    fill.target.position.set(cam.tx ?? 0, cam.ty ?? 0, cam.tz ?? 0);
    fill.intensity = sk > 0.5 ? st.fillK ?? 0.4 : 0.55;
    const T = new V3(cam.tx ?? 0, cam.ty ?? 0, cam.tz ?? 0);
    sun.position.copy(sunNow).multiplyScalar(40).add(T);
    sun.target.position.copy(T);
    const ext = st.shadowExt ?? EXT;
    if (sun.shadow.camera.right !== ext) {
      Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext});
      sun.shadow.camera.updateProjectionMatrix();
    }
    stabilize(sun);
    gtao.enabled = gtaoOn;
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [craft.section] : null;
    composer.render();
  };
  let gtaoOn = true;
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
    if (ao !== undefined) gtaoOn = ao;
    if (shadow !== undefined) {
      sun.shadow.mapSize.set(shadow, shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };
  return {renderer, scene, camera, craft, holder, composer, gtao, sun, resize, frame, project, size, setQuality};
}
