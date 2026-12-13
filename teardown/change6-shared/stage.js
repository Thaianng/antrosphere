// Chang'e 6's stage: three worlds blended by the dome shader.
//  - the Moon by day (uWorld 0): a black sky, the Sun 37-46 deg up in the NNE (mission.skyAt), the Earth below the
//    horizon (the far side never sees it), the Moon ray-cast as a sphere under the camera with craters in octaves, the
//    regolith plate near the site, lit by the Sun; with altOff > 0 the same Moon seen from lunar orbit (the dock);
//  - the Earth (uWorld 1): ray-cast at the returner's altitude, the day map lit by the real Sun, a blue limb, and
//    below ~60 km the sky turning blue and the ground hazing (simple MODEL air); the Siziwang grassland under the chute;
//  - the studio (uSpace 0): the pale backdrop for the parts.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {buildCraft, SCOOP_PTS} from './craft.js';
import {buildSite} from './site.js';
import {RE, RM} from './mission.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2'};
export const YAW = 60 * D2R; // the craft's turn about +y on the site (MODEL): the Sun (NE) on the craft's -x side, so the drill (-z) and the arm (+z) both stand in sunlight

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `
  uniform float uSpace; uniform float uWorld; uniform vec3 uTop; uniform vec3 uBot;
  uniform vec3 uSun; uniform vec3 uLight; uniform vec3 uLightCol; uniform float uStars;
  // Moon
  uniform float uH; uniform vec2 uOff; uniform vec3 uEarth; uniform float uER; uniform mat3 uEarthRot; uniform float uPix; uniform float uStep;
  // Earth
  uniform vec3 uC; uniform float uCc; uniform float uR; uniform mat3 uRot; uniform float uAir; uniform float uPlanet;
  uniform sampler2D uDay;
  varying vec3 vD;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 h22(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 5; i++){ a += w * vn(p); p = p * 2.03 + 17.1; w *= 0.5; } return a; }
  const float RM = ${RM.toFixed(1)};
  vec2 craters(vec2 g, float S, float seed){
    vec2 id = floor(g / S); vec2 gr = vec2(0.0);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++){
      vec2 c = id + vec2(float(i), float(j));
      vec2 hh = h22(c + seed);
      if (hh.x < 0.25) continue;
      float r = S * (0.12 + 0.3 * hh.y * hh.y);
      vec2 cp = (c + 0.2 + 0.6 * h22(c * 1.7 + seed + 3.0)) * S;
      vec2 dv = g - cp; float d = length(dv);
      if (d > 2.2 * r || d < 1e-3) continue;
      float D = (0.08 + 0.12 * hh.x) * 2.0 * r; float rim = 0.045 * r;
      float s;
      if (d < r) s = (D + rim) * 2.0 * d / (r * r);
      else { float w = 0.45 * r; float q = (d - r) / w; s = rim * exp(-q * q) * (-2.0 * q / w); }
      gr += s * dv / d;
    }
    return gr;
  }
  vec3 earthMap(vec3 nb){
    float lon = atan(nb.y, nb.x);
    float lat = asin(clamp(nb.z, -1.0, 1.0));
    return texture2D(uDay, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).rgb;
  }
  vec3 stars(vec3 d){
    vec3 col = vec3(0.0);
    vec3 sp = d * 380.0; vec3 id = floor(sp); float r = h31(id);
    if (r > 0.93){ vec3 c0 = id + 0.5 + (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5) * 0.7; float dd = length(sp - c0);
      col += mix(vec3(1.0, 0.85, 0.7), vec3(0.75, 0.85, 1.0), h31(id + 7.0)) * exp(-dd * dd * 18.0) * pow((r - 0.93) / 0.07, 4.0) * uStars; }
    return col;
  }
  vec3 moonWorld(vec3 d){
    float H = max(uH, 1.0);
    float b = (RM + H) * d.y;
    float c = 2.0 * RM * H + H * H;
    float disc = b * b - c;
    float t = -b - sqrt(max(disc, 0.0));
    vec3 col = vec3(0.0);
    if (disc > 0.0 && t > 0.0){
      vec3 P = vec3(0.0, RM + H, 0.0) + d * t;
      vec3 n0 = normalize(P);
      vec2 g = vec2(RM * atan(P.x, P.y), RM * atan(P.z, P.y)) + uOff;
      float fp = t * uPix;
      vec2 gr = vec2(0.0);
      float S = 6400.0;
      for (int o = 0; o < 6; o++){
        float w = clamp((S * 0.18) / (fp * 8.0) - 1.0, 0.0, 1.0);
        w *= clamp((S * 0.18) / (uStep * 1.2 + 1e-3) - 1.0, 0.0, 1.0);
        if (w > 0.0) gr += w * craters(g, S, float(o) * 7.3);
        S *= 0.26;
      }
      vec3 T1 = normalize(vec3(n0.y, -n0.x, 0.0));
      vec3 T2 = normalize(cross(T1, n0));
      vec3 n = normalize(n0 - gr.x * T1 - gr.y * T2);
      float kFine = clamp(700.0 / (uStep * 1.2 + 1e-3) - 1.0, 0.0, 1.0);
      float alb = 0.085 * (0.8 + 0.4 * fbm(g / 9000.0)) * (0.85 + 0.3 * mix(0.5, fbm(g / 700.0 + 5.0), kFine));
      float lam = max(dot(n, uLight), 0.0);
      float mu = max(dot(n, -d), 0.05);
      float ls = 2.0 * lam / (lam + mu + 1e-3);
      float shade = mix(lam, min(ls, 1.5) * 0.5, 0.3) + 0.01;
      col = uLightCol * alb * shade;
    } else {
      col = stars(d);
      // the Sun's disc and glare
      float sd = acos(clamp(dot(d, uSun), -1.0, 1.0));
      col += vec3(1.0, 0.96, 0.9) * (smoothstep(0.0052, 0.0044, sd) * 60.0 + exp(-sd * 60.0) * 0.5);
      // the Earth: its real face and phase
      float ed = acos(clamp(dot(d, uEarth), -1.0, 1.0));
      float ER = uER;
      if (ed < ER * 1.08){
        vec3 ux = normalize(cross(uEarth, vec3(0.0, 1.0, 0.0)));
        vec3 uy = cross(ux, uEarth);
        vec2 q = vec2(dot(d - uEarth, ux), dot(d - uEarth, uy)) / ER;
        float rr = dot(q, q);
        if (rr < 1.0){
          float z = sqrt(1.0 - rr);
          vec3 nn = normalize(-uEarth * z + ux * q.x + uy * q.y);
          float mu0 = dot(nn, uSun);
          float lit = smoothstep(-0.03, 0.12, mu0);
          vec3 day = earthMap(uEarthRot * nn) * 1.25;
          float cl = smoothstep(0.55, 0.85, fbm(q * 6.0 + 4.0)) * 0.0;
          vec3 e = mix(day, vec3(0.95), cl) * lit * (0.3 + 0.7 * max(mu0, 0.0)) * 2.2;
          // the air toward the limb, lit side
          e = mix(e, vec3(0.45, 0.65, 1.0) * 1.6 * lit, pow(1.0 - z, 2.0) * 0.6);
          col = e * smoothstep(1.0, 0.985, sqrt(rr));
        } else {
          // the thin blue rim where the sunlight grazes
          vec3 ux2 = normalize(q.x * ux + q.y * uy);
          float g = smoothstep(1.08, 1.0, sqrt(rr)) * smoothstep(-0.2, 0.4, dot(ux2, uSun));
          col += vec3(0.35, 0.6, 1.0) * g * 0.8;
        }
      }
    }
    return col;
  }
  vec3 earthWorld(vec3 d){
    vec3 col = stars(d) * (1.0 - uAir);
    float ang = acos(clamp(dot(d, uSun), -1.0, 1.0));
    col += vec3(1.0, 0.96, 0.9) * (1.0 - smoothstep(0.0046 * 0.95, 0.0046 * 1.05, ang)) * 6.0;
    col += vec3(1.0, 0.93, 0.8) * exp(-ang / 0.03) * (0.06 + 0.5 * uAir);
    // the sky by day below ~60 km (MODEL air): blue overhead, paler at the horizon
    float sunUp = smoothstep(-0.1, 0.2, uSun.y);
    vec3 sky = mix(vec3(0.16, 0.36, 0.78), vec3(0.62, 0.76, 0.92), pow(1.0 - max(d.y, 0.0), 5.0)) * 1.1 * sunUp;
    col = mix(col, sky, uAir);
    if (uPlanet > 0.5){
      float b = dot(-uC, d);
      float disc2 = b * b - uCc;
      float t = -b - sqrt(max(disc2, 0.0));
      float Ra = uR + 60000.0;
      float ba = b * b - (dot(uC, uC) - Ra * Ra);
      if (disc2 > 0.0 && t > 0.0){
        vec3 P = d * t;
        vec3 n = normalize(P - uC);
        vec3 nb = uRot * n;
        float mu0 = dot(n, uSun);
        float lit = smoothstep(-0.08, 0.22, mu0);
        vec3 g = earthMap(nb) * 1.15 * lit * (0.35 + 0.65 * max(mu0, 0.0)) * 1.35;
        float mu1 = max(dot(n, -d), 0.0);
        g = mix(g, vec3(0.45, 0.65, 1.0) * lit, pow(1.0 - mu1, 2.5) * 0.55 * (1.0 - uAir));
        // haze with distance in the air
        float hz = 1.0 - exp(-t / 60000.0);
        g = mix(g, vec3(0.62, 0.72, 0.86) * sunUp, hz * uAir * 0.85);
        col = g;
      } else if (ba > 0.0 && -b > 0.0){
        float th = -b;
        vec3 P = d * th; float h = length(P - uC) - uR;
        float e = clamp(1.0 - h / 60000.0, 0.0, 1.0);
        vec3 n = normalize(P - uC);
        col += vec3(0.35, 0.6, 1.0) * pow(e, 2.2) * smoothstep(-0.2, 0.25, dot(n, uSun)) * 1.4 * (1.0 - uAir);
      }
    }
    return col;
  }
  void main(){
    vec3 d = normalize(vD);
    float k = clamp(d.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
    vec3 studio = mix(uBot, uTop, k);
    vec3 col = uWorld < 0.5 ? moonWorld(d) : earthWorld(d);
    gl_FragColor = vec4(mix(studio, col, uSpace), 1.0);
  }`;

/** the matrix from page axes to the Earth body frame at a ground point, the track heading h (deg from north) */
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

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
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
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 30000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.6;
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
  composer.addPass(sanitizePass());
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const dayTex = new THREE.TextureLoader().load(dayUrl);
  dayTex.colorSpace = THREE.SRGBColorSpace;
  dayTex.anisotropy = 8;
  dayTex.wrapS = THREE.RepeatWrapping;
  const du = {
    uSpace: {value: 0},
    uWorld: {value: 0},
    uTop: {value: new THREE.Color(COL.top)},
    uBot: {value: new THREE.Color(COL.bottom)},
    uSun: {value: new V3(0, -1, 0)},
    uLight: {value: new V3(0, 1, 0)},
    uLightCol: {value: new V3(1, 1, 1)},
    uStars: {value: 0.5},
    uH: {value: 10},
    uOff: {value: new THREE.Vector2()},
    uEarth: {value: new V3(0, 1, 0)},
    uER: {value: 0.0168},
    uEarthRot: {value: new THREE.Matrix3()},
    uPix: {value: 0.0006},
    uStep: {value: 0},
    uC: {value: new V3(0, -1e7, 0)},
    uCc: {value: 0},
    uR: {value: RE},
    uRot: {value: new THREE.Matrix3()},
    uAir: {value: 0},
    uPlanet: {value: 1},
    uDay: {value: dayTex},
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10000, 64, 32), new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: du, side: THREE.BackSide, depthWrite: false, toneMapped: false}));
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  dome.userData.noAO = true;
  scene.add(dome);

  // ------------------------------------------------------------ environments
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
  const envOf = (bg, ground, spot, spotPos) => {
    const env = new THREE.Scene();
    env.background = new THREE.Color(bg);
    const g = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({color: new THREE.Color(ground), side: THREE.BackSide}));
    env.add(g);
    if (spot) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(spot)}));
      s.position.copy(spotPos);
      env.add(s);
    }
    return pm.fromScene(env, 0.03).texture;
  };
  // the Moon by day: black sky, the Sun high in the NNE, a bright grey ground
  const envMoon = envOf('#000000', '#6a6762', '#fff6e8', new V3(-8, 18, 18));
  const envEarth = envOf('#5f86b8', '#4d4a40', '#fff4e2', new V3(8, 14, 10));
  const envSpace = envOf('#020203', '#2a3d5a', '#fff4e2', new V3(8, 12, 12));
  pm.dispose();
  scene.environment = envStudio;

  const STUDIO_SUN = new V3(0.35, 0.8, 0.48).normalize();
  const key = new THREE.DirectionalLight('#fff8ef', 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.radius = 4;
  key.shadow.blurSamples = 16;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight('#f6f9ff', '#b9c0c6', 0.75);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  scene.add(fill, fill.target);

  // ------------------------------------------------------------ the craft, the site, the steppe
  const craft = buildCraft();
  const holder = new THREE.Group();
  holder.add(craft.root);
  scene.add(holder);
  const drillW = craft.DRILL_XZ.clone().applyAxisAngle(new V3(0, 1, 0), YAW);
  const scoopsW = SCOOP_PTS.map(([x, z]) => {
    const p = new V3(x, 0, z).applyAxisAngle(new V3(0, 1, 0), YAW);
    return [p.x, p.z];
  });
  const site = buildSite({drill: {x: drillW.x, z: drillW.z}, yaw: YAW, scoops: scoopsW});
  scene.add(site.root);
  const steppe = (() => {
    const tex = canvasTex(512, 512, (g, w, h) => {
      let s = 77;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      g.fillStyle = '#7f9a4e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 30000; i++) {
        const v = 0.75 + rnd() * 0.45;
        g.fillStyle = `rgba(${(118 * v) | 0},${(150 * v) | 0},${(72 * v) | 0},.45)`;
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 3);
      }
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(${120 + rnd() * 40},${125 + rnd() * 30},${70 + rnd() * 20},.14)`;
        g.beginPath();
        g.arc(rnd() * w, rnd() * h, 8 + rnd() * 40, 0, 7);
        g.fill();
      }
    });
    tex.repeat.set(300, 300);
    const m = new THREE.Mesh(new THREE.CircleGeometry(3000, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({name: 'Siziwang grassland, Inner Mongolia (late June)', color: '#ffffff', map: tex, roughness: 1, metalness: 0}));
    m.receiveShadow = true;
    m.visible = false;
    scene.add(m);
    return m;
  })();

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
  const cA = new THREE.Color();
  const tmp = new V3();
  const secLocal = new V3();
  let aoAllowed = true;
  /**
   * st: craft state + {world: 'moon'|'earth'|'studio', pos (V3 craft root, world), quat, moon: {sun, earth, earthR,
   *     earthRot (Matrix3), lightI, altOff (m above the site: the orbit), groundOff [x, z] (m)}, earth: {up,
   *     worldToBody, sun, alt}, steppeY, groundStep, shadowExt, bloomK}
   * cam: {tx, ty, tz, az, el, d, sx, sy, fov} (radians)
   */
  const frame = (st, cam) => {
    const world = st.world ?? 'studio';
    const sk = world === 'studio' ? 0 : 1;
    holder.position.copy(st.pos ?? tmp.set(0, 0, 0));
    holder.quaternion.copy(st.quat ?? new THREE.Quaternion());
    holder.updateMatrixWorld(true);
    craft.update(st);
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    if (cam.roll) camera.rotateZ(cam.roll);
    camera.fov = cam.fov ?? 30;
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.near = cam.d > 200 ? 1 : cam.d > 60 ? 0.3 : 0.05;
    camera.far = cam.d > 200 ? 200000 : 30000;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    du.uSpace.value = sk;
    bloom.strength = st.bloomK ?? 0.3;
    scene.background.set(COL.bg).lerp(cA.set('#000000'), sk);
    site.root.visible = world === 'moon' && camera.position.y < 500 && !(st.moon?.altOff > 0);
    steppe.visible = world === 'earth' && st.steppeY !== undefined;
    const T = new V3(cam.tx ?? 0, cam.ty ?? 0, cam.tz ?? 0);
    let keyDir = STUDIO_SUN;
    if (world === 'moon') {
      const m = st.moon;
      du.uWorld.value = 0;
      du.uSun.value.fromArray(m.sun);
      du.uEarth.value.fromArray(m.earth);
      du.uER.value = m.earthR;
      du.uEarthRot.value.copy(m.earthRot);
      du.uLight.value.fromArray(m.sun);
      const I = m.lightI ?? 4.2;
      du.uLightCol.value.set(1.0, 0.97, 0.93).multiplyScalar(I * 0.5);
      du.uStars.value = m.stars ?? 0.12;
      du.uH.value = Math.max(1, camera.position.y + (m.altOff ?? 0));
      du.uOff.value.set(camera.position.x + (m.groundOff?.[0] ?? 0), camera.position.z + (m.groundOff?.[1] ?? 0));
      du.uPix.value = (camera.fov * D2R) / size.h;
      du.uStep.value = st.groundStep ?? 0;
      keyDir = tmp.fromArray(m.sun).clone();
      key.color.set('#fff6ea');
      key.intensity = I;
      hemi.color.set('#000000');
      hemi.groundColor.set('#8a8780');
      hemi.intensity = (m.altOff > 0 ? 0.04 : 0.08) * I;
      scene.environment = envMoon;
      scene.environmentIntensity = 0.55;
      fill.intensity = st.fillK ?? 0.18;
      site.root.position.set(0, 0, 0);
    } else if (world === 'earth') {
      const e = st.earth;
      du.uWorld.value = 1;
      du.uSun.value.copy(e.sun);
      const C = tmp.copy(e.up).multiplyScalar(-(RE + e.alt)).sub(camera.position);
      du.uC.value.copy(C);
      const L = C.length();
      du.uCc.value = (L - RE) * (L + RE);
      du.uRot.value.copy(e.worldToBody);
      du.uAir.value = Math.min(1, Math.max(0, 1 - (e.alt - 8000) / 52000));
      du.uStars.value = 0.6;
      keyDir = e.sun.clone();
      key.color.set('#fff8ee');
      key.intensity = 3.0;
      const air = du.uAir.value;
      hemi.color.set('#9cc0ff');
      hemi.groundColor.set('#6d6350');
      hemi.intensity = 0.08 + 0.55 * air;
      scene.environment = air > 0.3 ? envEarth : envSpace;
      scene.environmentIntensity = 0.45;
      fill.intensity = st.fillK ?? 0.3;
      if (steppe.visible) steppe.position.set(0, st.steppeY, 0);
    } else {
      du.uWorld.value = 0;
      key.color.set('#fff8ef');
      key.intensity = 2.4;
      hemi.color.set('#f6f9ff');
      hemi.groundColor.set('#b9c0c6');
      hemi.intensity = 0.75;
      scene.environment = envStudio;
      scene.environmentIntensity = 0.9;
      fill.intensity = 0.55;
    }
    fill.position.copy(camera.position);
    fill.target.position.copy(T);
    const ext = st.shadowExt ?? 9;
    if (key.shadow.camera.right !== ext) {
      Object.assign(key.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: ext * 12 + 60});
      key.shadow.camera.updateProjectionMatrix();
    }
    const sT = st.shadowAt ?? T;
    key.target.position.copy(sT);
    key.position.copy(keyDir).multiplyScalar(ext * 4 + 30).add(sT);
    stabilize(key);
    // the section: the craft's plane, the cut block in the ground
    const sec = st.section ?? 0;
    site.update({section: world === 'moon' ? sec : 0, plane: craft.section, cored: st.cored ?? 0, drilled: (st.cored ?? 0) > 0.3 && !st.drilling, dirLocal: craft.dirTip, scoopN: st.scoopN ?? 0});
    gtao.enabled = aoAllowed && world !== 'moon' && sec < 0.001 && st.ao !== false;
    gtao.normalMaterial.clippingPlanes = sec > 0.001 ? [craft.section] : null;
    secLocal.set(0, 0, 0);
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
    if (ao !== undefined) aoAllowed = ao;
    if (shadow !== undefined) {
      key.shadow.mapSize.set(shadow, shadow);
      key.shadow.map?.dispose();
      key.shadow.map = null;
    }
  };
  return {renderer, scene, camera, craft, holder, site, composer, gtao, key, resize, frame, project, size, setQuality};
}
