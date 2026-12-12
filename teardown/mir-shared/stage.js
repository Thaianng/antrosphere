// The Mir stage (copied from the ISS page) (Soyuz 37's grammar): the pale studio for the parts, and space blended by spaceK: a black sky with
// stars, the Sun a small bright disc, and the Earth ray-cast in the dome shader 420 km below the station (NASA Blue
// Marble by day, city lights at night, a blue limb, MODEL cloud billows), turned to the station's ground point and
// heading of mission.js. Inside the station (st.inside) the hulls are hidden, the cabin is lit by its own lamps (the
// hemisphere, the studio environment and a soft lamp that rides with the eye), and the windows look straight out at
// the same Earth. projectEarth puts a place on the dome's Earth on screen, so Vietnam's labels (with Quần đảo Hoàng Sa
// and Quần đảo Trường Sa, a channel rule) sit on the real coastline.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {buildCraft} from './craft.js';
import {ALT, RE} from './mission.js';
import NIGHT_URL from '../soyuz37-shared/earth-night.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2'};
export const GU = 1e6;

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const NOISE = /* glsl */ `
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n3(p); p *= 2.03; a *= 0.5; } return s; }`;
// the Earth's look in the dome: day map, night lights, clouds (MODEL), the sea's glint
const EARTH_FN = /* glsl */ `
  uniform sampler2D uDay; uniform sampler2D uNight;
  vec3 earthCol(vec3 nb, vec3 nw, vec3 sun, vec3 V, float fine, float ck){
    float lon = atan(nb.y, nb.x);
    float lat = asin(clamp(nb.z, -1.0, 1.0));
    vec2 uv = vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5);
    vec3 day = texture2D(uDay, uv).rgb;
    vec3 night = texture2D(uNight, uv).rgb;
    float mu0 = dot(nw, sun);
    float lit = smoothstep(-0.08, 0.22, mu0);
    // clouds: a MODEL veil (the July monsoon over Asia is cloudy), thinner over deserts is not modelled
    float c = fbm(nb * 18.0) * 0.65 + fbm(nb * 90.0 * fine) * 0.35;
    float cl = smoothstep(0.52, 0.78, c) * 0.75 * ck;
    vec3 col = day * 1.15;
    // the sea's glint where the water is dark and smooth
    float sea = 1.0 - smoothstep(0.08, 0.18, dot(day, vec3(0.33)));
    vec3 H = normalize(sun + V);
    col += vec3(1.0, 0.95, 0.85) * pow(max(dot(nw, H), 0.0), 120.0) * sea * 0.9 * ck * ck * ck;
    col = mix(col, vec3(0.95), cl);
    col *= lit * (0.35 + 0.65 * max(mu0, 0.0)) * 1.35;
    // the night: city lights (amber), dimmed under cloud
    col += night * vec3(1.0, 0.78, 0.45) * 1.6 * (1.0 - lit) * (1.0 - cl * 0.7);
    // the air: bluer toward the limb, on the day side
    float mu1 = max(dot(nw, V), 0.0);
    col = mix(col, vec3(0.45, 0.65, 1.0) * lit, pow(1.0 - mu1, 2.5) * 0.55);
    return col;
  }`;
const DOME_FRAG = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uBot; uniform float uSpace;
  uniform vec3 uSun; uniform float uSunR;
  uniform vec3 uC; uniform float uCc; uniform float uR; uniform mat3 uRot; uniform float uPlanet;
  varying vec3 vD;
  ${NOISE}
  ${EARTH_FN}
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
      // the air shell 60 km up: the limb's blue band
      float Ra = uR + 60000.0;
      float ba = b * b - (dot(uC, uC) - Ra * Ra);
      if (disc2 > 0.0 && t > 0.0){
        vec3 P = d * t;
        vec3 n = normalize(P - uC);
        col = earthCol(uRot * n, n, uSun, -d, 1.0, 1.0);
      } else if (ba > 0.0 && -b > 0.0){
        // grazing the air: brightest at the surface's edge, fading out over 60 km; lit side only
        float th = -b;
        vec3 P = d * th; float h = length(P - uC) - uR;
        float e = clamp(1.0 - h / 60000.0, 0.0, 1.0);
        vec3 n = normalize(P - uC);
        col += vec3(0.35, 0.6, 1.0) * pow(e, 2.2) * smoothstep(-0.2, 0.25, dot(n, uSun)) * 1.4;
      }
    }
    gl_FragColor = vec4(mix(studio, col, uSpace), 1.0);
  }`;

/** the matrix from page (station) axes to the Earth body frame at a ground point, the track heading h (deg) */
export function bodyAt(lat, lon, h) {
  const a = lat * D2R;
  const b = lon * D2R;
  const Up = new V3(Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a));
  const E = new V3(-Math.sin(b), Math.cos(b), 0);
  const N = Up.clone().cross(E);
  const F = N.clone().multiplyScalar(Math.cos(h * D2R)).addScaledVector(E, Math.sin(h * D2R));
  const Z = F.clone().cross(Up);
  return new THREE.Matrix3().set(F.x, Up.x, Z.x, F.y, Up.y, Z.y, F.z, Up.z, Z.z);
}

export function createStage({canvas, dayUrl}) {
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
  gtao.updateGtaoMaterial({radius: 0.3, distanceExponent: 1.4, thickness: 0.8, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.3, 0.4, 1.4);
  composer.addPass(sanitizePass()); // NaN/Inf guard: bloom would smear one bad pixel over the frame
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const loader = new THREE.TextureLoader();
  const dayTex = loader.load(dayUrl);
  dayTex.colorSpace = THREE.SRGBColorSpace;
  dayTex.anisotropy = 8;
  dayTex.wrapS = THREE.RepeatWrapping;
  const nightTex = loader.load(NIGHT_URL);
  nightTex.colorSpace = THREE.SRGBColorSpace;
  nightTex.wrapS = THREE.RepeatWrapping;

  const domeU = {
    uTop: {value: new THREE.Color(COL.top)},
    uBot: {value: new THREE.Color(COL.bottom)},
    uSpace: {value: 0},
    uSun: {value: new V3(0, 0, 1)},
    uSunR: {value: 0.27 * D2R},
    uC: {value: new V3(0, -1e7, 0)},
    uCc: {value: 0},
    uR: {value: RE},
    uRot: {value: new THREE.Matrix3()},
    uPlanet: {value: 0},
    uDay: {value: dayTex},
    uNight: {value: nightTex},
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 64, 32), new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: domeU, side: THREE.BackSide, depthWrite: false, toneMapped: false}));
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
  const envOf = (earth, sky) => {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#020203');
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff6e4').multiplyScalar(sky), side: THREE.DoubleSide}));
    s.position.set(8, 12, 12);
    s.lookAt(0, 0, 0);
    env.add(s);
    const v = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({color: new THREE.Color(earth), side: THREE.DoubleSide}));
    v.position.set(0, -16, 0);
    v.lookAt(0, 0, 0);
    env.add(v);
    return pm.fromScene(env, 0.03).texture;
  };
  const envDay = envOf('#5f86b8', 10);
  const envNight = envOf('#0b0d12', 0);
  pm.dispose();
  scene.environment = envStudio;

  const STUDIO_SUN = new V3(0.35, 0.8, 0.48).normalize();
  const sun = new THREE.DirectionalLight('#fff8ef', 2.4);
  sun.castShadow = true;
  const EXT = 14;
  Object.assign(sun.shadow.camera, {left: -EXT, right: EXT, top: EXT, bottom: -EXT, near: 0.5, far: 120});
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 5;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#f6f9ff', '#b9c0c6', 0.75);
  scene.add(hemi);
  const earthLight = new THREE.DirectionalLight('#9fbde6', 0);
  earthLight.position.set(0, -20, 0);
  scene.add(earthLight, earthLight.target);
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
  // the cabin lamp: soft light that rides with the eye inside (the modules' own SSLA lamps are emissive panels)
  const lamp = new THREE.PointLight('#fff4e6', 0, 9, 1.4);
  scene.add(lamp);
  const cA = new THREE.Color();
  const tmp = new V3();
  const sunNow = new V3();
  const centre = new V3();
  const M = new THREE.Matrix3();
  const Mt = new THREE.Matrix3();
  /**
   * st: craft state + {spaceK, inside, geom: {sun: V3 (station frame), worldToBody: Matrix3, night}}
   * cam: {tx, ty, tz, az, el, d, sx, sy, fov} (radians), or {eye: [x, y, z], look: [x, y, z], fov} for the walk
   */
  const frame = (st, cam) => {
    craft.update(st);
    const sk = st.spaceK ?? 0;
    const g = st.geom;
    const inside = !!st.inside;
    camera.up.set(...(cam.up ?? [0, 1, 0]));
    let T;
    if (cam.eye) {
      camera.position.set(...cam.eye);
      T = new V3(...cam.look);
      camera.lookAt(T);
    } else {
      camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
      T = new V3(cam.tx, cam.ty, cam.tz);
      camera.lookAt(T);
    }
    camera.fov = cam.fov ?? 30;
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.near = inside || cam.eye ? 0.03 : (cam.d ?? 10) > 60 ? 0.5 : 0.08;
    camera.far = 20000;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    domeU.uSpace.value = sk;
    bloom.strength = st.bloomK ?? 0.3;
    scene.background.set(COL.bg).lerp(cA.set('#000000'), sk);
    const night = sk > 0.5 && g?.night;
    if (sk > 0.5 && g) {
      sunNow.copy(g.sun);
      domeU.uPlanet.value = 1;
      const C = tmp.set(0, -(RE + ALT), 0).sub(camera.position);
      domeU.uC.value.copy(C);
      const L = C.length();
      domeU.uCc.value = (L - RE) * (L + RE);
      domeU.uR.value = RE;
      domeU.uRot.value.copy(g.worldToBody);
      M.copy(g.worldToBody);
      scene.environment = inside ? envStudio : night ? envNight : envDay;
      scene.environmentIntensity = inside ? 0.75 : night ? 0.12 : 0.45;
      earthLight.intensity = inside ? 0 : night ? 0.0 : 0.35;
    } else {
      sunNow.copy(STUDIO_SUN);
      domeU.uPlanet.value = 0;
      earthLight.intensity = 0;
      scene.environment = envStudio;
      scene.environmentIntensity = 0.9;
    }
    domeU.uSun.value.copy(sunNow);
    sun.intensity = inside ? (night ? 0 : 0.5) : night ? 0 : sk > 0.5 ? 3.0 : 2.4;
    sun.color.set(sk > 0.5 ? '#fffaf2' : '#fff8ef');
    hemi.intensity = inside ? 1.15 : sk > 0.5 ? (night ? 0.015 : 0.08) : 0.75;
    lamp.position.copy(camera.position);
    lamp.intensity = inside ? (st.lampK ?? 2.2) : 0;
    fill.position.copy(camera.position);
    fill.target.position.copy(T);
    fill.intensity = inside ? 0.25 : sk > 0.5 ? (night ? st.nightFill ?? 0.08 : st.fillK ?? 0.4) : 0.55;
    sun.position.copy(sunNow).multiplyScalar(120).add(T);
    sun.target.position.copy(T);
    const ext = st.shadowExt ?? EXT;
    if (sun.shadow.camera.right !== ext) {
      Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext, far: 120 + ext * 2});
      sun.shadow.camera.updateProjectionMatrix();
    }
    stabilize(sun);
    gtao.enabled = gtaoOn && !night;
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [craft.section] : null;
    composer.render();
  };
  let gtaoOn = true;
  const pv = new V3();
  const project = (x, y, z) => {
    pv.set(x, y, z).project(camera);
    if (pv.z > 1 || pv.z < -1) return null;
    return [(pv.x * 0.5 + 0.5) * size.w, (-pv.y * 0.5 + 0.5) * size.h];
  };
  /** a place on the dome's Earth in screen px; null when it is past the horizon or behind the eye */
  const projectEarth = (lat, lon) => {
    if (domeU.uPlanet.value < 0.5) return null;
    const a = lat * D2R;
    const b = lon * D2R;
    const nb = tmp.set(Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a));
    Mt.copy(M).transpose();
    const n = nb.applyMatrix3(Mt).normalize();
    centre.set(0, -(RE + ALT), 0);
    const P = centre.clone().addScaledVector(n, RE);
    const toCam = camera.position.clone().sub(P);
    if (n.dot(toCam) <= 0) return null;
    const dir = P.sub(camera.position).normalize();
    const q = camera.position.clone().addScaledVector(dir, 100);
    return project(q.x, q.y, q.z);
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
  return {renderer, scene, camera, craft, holder, composer, gtao, sun, resize, frame, project, projectEarth, size, setQuality};
}
