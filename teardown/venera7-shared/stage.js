// Venera 7's stage: the pale studio for the parts, and the NIGHT side of Venus blended by altitude. The capsule came
// down ≈2,000 km from the morning terminator [LAV-7]: no sunlight reached it. Real night there is near black (the
// clouds and the 460 °C ground give almost no visible light); the page lifts it to a dim, labelled "brightened" night
// (an artistic aid, said on screen), so the craft can be seen:
//  · space: black sky, stars, Venus ray-cast with its sunlit crescent (the Sun behind the planet's limb).
//  · above the clouds (> 70 km): stars over a dark cloud deck; the plasma round the capsule (brightness ∝ ρv³).
//  · in the clouds (48-70 km): dark grey-brown fog, wisps rushing past at the true speed.
//  · below (47 km to the ground): a haze that turns warmer and denser; dust motes at the true fall speed.
//  · the ground (5° S 351° E, mean radius): a rolling plain of flat slabs and dark soil (Venera 13's look: MODEL, no
//    picture of the Venera 7 site exists).
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {buildCraft} from './craft.js';

const V3 = THREE.Vector3;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2'};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function venusMap() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const rnd = rng(29);
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#d9cfb4');
  grd.addColorStop(0.5, '#efe5cc');
  grd.addColorStop(1, '#d6ccb0');
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 140; i++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? '150,135,105' : '255,250,235'},${0.03 + 0.05 * rnd()})`;
    g.beginPath();
    g.ellipse(rnd() * 512, 40 + rnd() * 176, 60 + rnd() * 250, 2 + rnd() * 7, 0, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** a seamless tile of rock slabs (Voronoi cells) with dark soil in the cracks: [col, rough] */
function slabTile(seed, n = 7, size = 512) {
  const rnd = rng(seed);
  const pts = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([(i + 0.15 + 0.7 * rnd()) / n, (j + 0.15 + 0.7 * rnd()) / n, 0.75 + 0.35 * rnd(), rnd()]);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const ci = Math.floor(u * n);
      const cj = Math.floor(v * n);
      let d1 = 9;
      let d2 = 9;
      let best = null;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const ii = (ci + di + n) % n;
          const jj = (cj + dj + n) % n;
          const p = pts[jj * n + ii];
          const ox = ci + di < 0 ? -1 : ci + di >= n ? 1 : 0;
          const oy = cj + dj < 0 ? -1 : cj + dj >= n ? 1 : 0;
          const dx = p[0] + ox - u;
          const dy = p[1] + oy - v;
          const d = Math.hypot(dx, dy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
            best = p;
          } else if (d < d2) d2 = d;
        }
      const edge = (d2 - d1) * n;
      const crack = 1 - sstep(0.04, 0.16, edge);
      const grain = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      const k = best[2] * (0.92 + 0.08 * Math.abs(grain));
      // slab: grey-brown basalt; soil: darker, finer
      const r = (104 * k) * (1 - crack) + 52 * crack;
      const gg = (93 * k) * (1 - crack) + 44 * crack;
      const b = (80 * k) * (1 - crack) + 38 * crack;
      const o = (y * size + x) * 4;
      img.data[o] = r;
      img.data[o + 1] = gg;
      img.data[o + 2] = b;
      img.data[o + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function soilTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#3d342c';
  g.fillRect(0, 0, 256, 256);
  const rnd = rng(77);
  for (let i = 0; i < 9000; i++) {
    const k = rnd();
    g.fillStyle = `rgba(${k < 0.5 ? '20,16,12' : '120,104,88'},${0.15 + 0.3 * rnd()})`;
    g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** the landing site: a rolling plain (far), soil and loose flat slabs (near). Origin = the lander's ring on the ground */
function buildGround() {
  const g = new THREE.Group();
  g.name = 'Ground';
  const far = slabTile(11, 7);
  far.repeat.set(220, 220);
  const geo = new THREE.PlaneGeometry(1800, 1800, 220, 220).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const hills = 9 * Math.sin(x / 160 + 0.7) * Math.cos(z / 210 - 0.4) + 4 * Math.sin((x + z) / 70) + 1.2 * Math.sin(x / 13) * Math.cos(z / 17);
    pos.setY(i, hills * sstep(10, 140, r) - 0.02);
  }
  geo.computeVertexNormals();
  const plain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({name: 'Plain', map: far, roughness: 0.95, metalness: 0}));
  plain.receiveShadow = true;
  g.add(plain);
  // near: soil disc + slabs
  const soil = soilTex();
  soil.repeat.set(24, 24);
  const near = new THREE.Mesh(new THREE.CircleGeometry(16, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({name: 'Soil', map: soil, roughness: 1, metalness: 0, transparent: false}));
  near.position.y = -0.005;
  near.receiveShadow = true;
  g.add(near);
  const slabMap = slabTile(23, 3, 256);
  slabMap.repeat.set(0.6, 0.6);
  const slabMat = new THREE.MeshStandardMaterial({name: 'Rock slab', map: slabMap, color: '#d8d0c6', roughness: 0.9, metalness: 0});
  const rnd = rng(4242);
  for (let j = -14; j <= 14; j++)
    for (let i = -14; i <= 14; i++) {
      const cx = i * 0.95 + (rnd() - 0.5) * 0.5;
      const cz = j * 0.95 + (rnd() - 0.5) * 0.5;
      const r0 = Math.hypot(cx, cz);
      if (r0 > 14 || rnd() < 0.18) continue;
      const nv = 5 + Math.floor(rnd() * 4);
      const R = 0.3 + 0.28 * rnd();
      const sh = new THREE.Shape();
      for (let k = 0; k < nv; k++) {
        const a = (k / nv) * Math.PI * 2 + rnd() * 0.5;
        const rr = R * (0.7 + 0.35 * rnd());
        if (k) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      const depth = 0.03 + 0.06 * rnd();
      const sg = new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.012, bevelSegments: 1});
      sg.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(sg, slabMat);
      m.position.set(cx, -depth * (0.2 + 0.5 * rnd()), cz);
      m.rotation.set((rnd() - 0.5) * 0.08, rnd() * 6.28, (rnd() - 0.5) * 0.08);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
  return g;
}

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uBot; uniform float uSpace; uniform float uAtm;
  uniform vec3 uSun; uniform float uSunR; uniform float uStars; uniform float uTime;
  uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uNad; uniform float uDeck; uniform float uDeckH; uniform vec2 uOff; uniform float uGlow;
  uniform vec3 uC; uniform float uCc; uniform float uR; uniform sampler2D uMap; uniform float uPlanet;
  varying vec3 vD;
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0.0; float a = 0.5; for (int i = 0; i < 5; i++){ s += a * vn(p); p *= 2.03; a *= 0.5; } return s; }
  void main(){
    vec3 d = normalize(vD);
    float k = clamp(d.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
    vec3 studio = mix(uBot, uTop, k);
    float sd = dot(d, uSun);
    float ang = acos(clamp(sd, -1.0, 1.0));
    // ---- space: stars, the Sun, Venus
    vec3 stars = vec3(0.0);
    vec3 cell = d * 420.0; vec3 id = floor(cell); float r = h31(id);
    if (r > 0.965){ vec3 c0 = id + 0.5 + (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5) * 0.7; float dd = length(cell - c0);
      stars = vec3(0.85, 0.9, 1.0) * exp(-dd * dd * 16.0) * pow((r - 0.965) / 0.035, 3.0) * 0.9; }
    float disc = 1.0 - smoothstep(uSunR * 0.97, uSunR * 1.03, ang);
    vec3 sunc = vec3(1.0, 0.95, 0.86) * disc * 4.0 + vec3(1.0, 0.93, 0.8) * exp(-ang / (uSunR * 6.0)) * 0.25;
    vec3 sp = stars + sunc;
    if (uPlanet > 0.5){
      float b = dot(-uC, d);
      float disc2 = b * b - uCc;
      float t = -b - sqrt(max(disc2, 0.0));
      if (disc2 > 0.0 && t > 0.0){
        vec3 n = normalize(d * t - uC);
        float lon = atan(n.z, n.x);
        float lat = asin(clamp(n.y, -1.0, 1.0));
        vec3 alb = texture2D(uMap, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).rgb;
        float mu0 = dot(n, uSun);
        sp = alb * smoothstep(-0.12, 0.25, mu0) * (0.55 + 0.45 * max(mu0, 0.0)) * 1.9;
      }
    }
    vec3 sky = sp;
    if (uAtm > 0.5){
      vec3 at;
      if (d.y >= 0.0) at = mix(uHor, uZen, pow(d.y, 0.45));
      else at = mix(uHor, uNad, pow(-d.y, 0.55));
      if (uDeck > 0.0 && d.y < -0.002){
        vec2 hit = d.xz * (uDeckH / -d.y) + uOff;
        float c = fbm(hit / 9.0) * 0.7 + fbm(hit / 2.2) * 0.3;
        float fade = exp(-length(d.xz * (uDeckH / -d.y)) / 900.0);
        vec3 deck = uNad * (0.82 + 0.36 * c);
        at = mix(at, mix(uHor, deck, fade), uDeck);
      }
      at += vec3(1.0, 0.93, 0.8) * (exp(-ang / 0.08) * 0.6 + exp(-ang / 0.6) * 0.12) * uGlow;
      if (d.y > 0.0) at += stars * uStars + sunc * uDeck * 0.6;
      sky = at;
    }
    gl_FragColor = vec4(mix(studio, sky, uSpace), 1.0);
  }`;

const PLASMA_VERT = /* glsl */ `
  uniform vec3 uDir; uniform float uTail;
  varying float vF; varying vec3 vN; varying vec3 vV;
  void main(){
    vec3 n = normalize(position);
    float back = max(0.0, -dot(n, uDir));
    vec3 p = position - uDir * back * back * uTail;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vV = normalize(-mv.xyz);
    vN = normalize(normalMatrix * (n - uDir * back * 0.6));
    vF = dot(n, uDir);
    gl_Position = projectionMatrix * mv;
  }`;
const PLASMA_FRAG = /* glsl */ `
  uniform float uQ; uniform float uK; uniform float uTime;
  varying float vF; varying vec3 vN; varying vec3 vV;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main(){
    float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
    float front = smoothstep(-0.3, 1.0, vF);
    float flick = 0.9 + 0.1 * h21(vec2(floor(uTime * 30.0), floor(vF * 9.0)));
    float a = (0.18 + rim) * (0.35 + 1.4 * front) * flick;
    vec3 col = mix(vec3(1.0, 0.32, 0.07), vec3(1.0, 0.86, 0.62), front * front);
    gl_FragColor = vec4(col * a * uQ * uK, 1.0);
  }`;

const MOTE_TEX = (() => {
  let t = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.4, 'rgba(255,255,255,.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    t = new THREE.CanvasTexture(c);
    return t;
  };
})();
function motes(n, box, size, color, opacity, seed) {
  const rnd = rng(seed);
  const base = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    base[i * 3] = (rnd() - 0.5) * box;
    base[i * 3 + 1] = rnd() * box;
    base[i * 3 + 2] = (rnd() - 0.5) * box;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
  const mat = new THREE.PointsMaterial({color, size, map: MOTE_TEX(), transparent: true, opacity, depthWrite: false, sizeAttenuation: true, fog: false});
  const p = new THREE.Points(geo, mat);
  p.frustumCulled = false;
  p.userData = {base, box, noAO: true};
  return p;
}

const C3 = (h) => new THREE.Color(h);
const ENV = {
  high: {zen: C3('#020307'), hor: C3('#2b2a30'), nad: C3('#37342f')},
  cloud: {zen: C3('#3a352d'), hor: C3('#332e27'), nad: C3('#2b261f')},
  base: {zen: C3('#3a2c1f'), hor: C3('#33261a'), nad: C3('#2a1f15')},
  ground: {zen: C3('#4a3020'), hor: C3('#3f2818'), nad: C3('#24160c')},
};

export function createV7Stage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.bg);
  const fog = new THREE.FogExp2('#c98b48', 0);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 20000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.7;
  gtao.updateGtaoMaterial({radius: 0.12, distanceExponent: 1.4, thickness: 0.6, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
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

  const domeU = {
    uTop: {value: new THREE.Color(COL.top)},
    uBot: {value: new THREE.Color(COL.bottom)},
    uSpace: {value: 0},
    uAtm: {value: 0},
    uSun: {value: new V3(0, 0, 1)},
    uSunR: {value: 0.0066},
    uStars: {value: 1},
    uTime: {value: 0},
    uZen: {value: new THREE.Color()},
    uHor: {value: new THREE.Color()},
    uNad: {value: new THREE.Color()},
    uDeck: {value: 0},
    uDeckH: {value: 30},
    uOff: {value: new THREE.Vector2()},
    uGlow: {value: 0},
    uC: {value: new V3(0, -1e7, 0)},
    uCc: {value: 0},
    uR: {value: 6051.8e3},
    uMap: {value: venusMap()},
    uPlanet: {value: 0},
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
  const gradEnv = (top, mid, bot, sun) => {
    const env = new THREE.Scene();
    const geo = new THREE.SphereGeometry(10, 32, 16);
    const cols = [];
    const p = geo.attributes.position;
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 10;
      if (y > 0) c.copy(mid).lerp(top, Math.pow(y, 0.5));
      else c.copy(mid).lerp(bot, Math.pow(-y, 0.5));
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    env.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
    if (sun) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff6e4').multiplyScalar(sun), side: THREE.DoubleSide}));
      s.position.set(-4, 7, 5);
      s.lookAt(0, 0, 0);
      env.add(s);
    }
    return pm.fromScene(env, 0.03).texture;
  };
  const envSpace = gradEnv(C3('#020203'), C3('#020203'), C3('#020203'), 14);
  const envHigh = gradEnv(C3('#05070c'), C3('#4a4740'), C3('#5a554c'), 0);
  const envCloud = gradEnv(C3('#5b544a'), C3('#4d463c'), C3('#3d362d'), 0);
  const envLow = gradEnv(C3('#6a5038'), C3('#5a412b'), C3('#2e2014'), 0);
  pm.dispose();
  scene.environment = envStudio;

  const STUDIO_SUN = new V3(0.45, 0.78, 0.43).normalize();
  const SPACE_SUN = new V3(-0.55, 0.35, 0.76).normalize();
  const ATM_SUN = new V3(-0.42, 0.8, 0.43).normalize(); // night: a soft artificial key from above (the brightening aid)
  const sun = new THREE.DirectionalLight('#fff8ef', 2.4);
  sun.castShadow = true;
  const EXT = 6;
  Object.assign(sun.shadow.camera, {left: -EXT, right: EXT, top: EXT, bottom: -EXT, near: 0.5, far: 80});
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 5;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.01;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#f6f9ff', '#b9c0c6', 0.75);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  scene.add(fill, fill.target);
  const glowLight = new THREE.PointLight('#ff9a50', 0, 8, 1.5);
  scene.add(glowLight);

  const craft = buildCraft();
  const holder = new THREE.Group();
  holder.add(craft.root);
  scene.add(holder);

  const ground = buildGround();
  ground.visible = false;
  scene.add(ground);

  // the plasma: two shells round the entry sphere's centre
  const plasma = new THREE.Group();
  plasma.position.set(0, 0.6, 0);
  plasma.userData.noAO = true;
  const shells = [
    [0.66, 1.4, 1.0],
    [0.9, 4.2, 0.45],
  ].map(([R, tail, k]) => {
    const u = {uDir: {value: new V3(1, 0, 0)}, uTail: {value: tail}, uQ: {value: 0}, uK: {value: k}, uTime: {value: 0}};
    const m = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32), new THREE.ShaderMaterial({vertexShader: PLASMA_VERT, fragmentShader: PLASMA_FRAG, uniforms: u, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false}));
    m.userData.noAO = true;
    m.frustumCulled = false;
    plasma.add(m);
    return u;
  });
  scene.add(plasma);

  // motes: cloud wisps (big, soft) and dust (small)
  const wisps = motes(420, 70, 9, '#7a7264', 0.16, 3);
  const dust = motes(1400, 18, 0.05, '#a08060', 0.55, 5);
  scene.add(wisps, dust);
  let lastT = null;
  let travel = 0;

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
  const cB = new THREE.Color();
  const sunNow = new V3();
  const tmp = new V3();
  const moveMotes = (p, off) => {
    const {base, box} = p.userData;
    const a = p.geometry.attributes.position.array;
    const T = new V3(camera.position.x, camera.position.y, camera.position.z);
    for (let i = 0; i < base.length; i += 3) {
      // wrap round the camera so the field never runs out
      a[i] = (((base[i] - T.x) % box) + box * 1.5) % box - box / 2 + T.x;
      a[i + 1] = (((base[i + 1] + off - T.y) % box) + box * 1.5) % box - box / 2 + T.y;
      a[i + 2] = (((base[i + 2] - T.z) % box) + box * 1.5) % box - box / 2 + T.z;
    }
    p.geometry.attributes.position.needsUpdate = true;
  };

  /**
   * st: craft state + {space (0 studio, 1 outside), env: 'space'|'atm', h (m above mean), alt (m above ground),
   *     v (m/s), vdir [x, y] in the x-y plane, q (0..1 heating), venus {centre, R} (space), ground (bool), clock}
   * cam: {tx, ty, tz, az, el, d, sx, sy, fov} (radians) or {pov: 1, px, py, pz, yaw, pitch, fov}
   */
  const frame = (st, cam) => {
    craft.update(st);
    const sk = st.space ?? 0;
    const atm = sk > 0.5 && st.env === 'atm';
    if (cam.pov) {
      camera.position.set(cam.px, cam.py, cam.pz);
      camera.up.set(0, 1, 0);
      camera.lookAt(cam.px + Math.cos(cam.pitch) * Math.sin(cam.yaw), cam.py + Math.sin(cam.pitch), cam.pz + Math.cos(cam.pitch) * Math.cos(cam.yaw));
    } else {
      camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
      camera.up.set(0, 1, 0);
      camera.lookAt(cam.tx, cam.ty, cam.tz);
    }
    camera.fov = cam.fov ?? 30;
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.near = (cam.d ?? 10) > 60 ? 0.3 : 0.03;
    camera.far = 20000;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    domeU.uSpace.value = sk;
    domeU.uTime.value = st.clock ?? 0;
    scene.background.set(COL.bg).lerp(cA.set('#000000'), sk);
    const dt = lastT === null ? 0 : clamp((st.clock ?? 0) - lastT, 0, 0.2);
    lastT = st.clock ?? 0;

    // ---------------------------------------------------------------- environment by altitude
    const hk = (st.h ?? 0) / 1000;
    const highK = atm ? sstep(66, 72, hk) : 0;
    const baseK = atm ? sstep(50, 46, hk) : 0;
    const cloudK = atm ? 1 - highK - baseK : 0;
    const deep = clamp((47 - hk) / 45.1, 0, 1);
    const lowSet = (key) => cA.copy(ENV.base[key]).lerp(ENV.ground[key], Math.pow(deep, 0.8));
    for (const [key, u] of [['zen', 'uZen'], ['hor', 'uHor'], ['nad', 'uNad']]) {
      const low = lowSet(key).multiplyScalar(baseK);
      domeU[u].value.copy(ENV.high[key]).multiplyScalar(highK).add(cB.copy(ENV.cloud[key]).multiplyScalar(cloudK)).add(low);
    }
    domeU.uAtm.value = atm ? 1 : 0;
    domeU.uDeck.value = atm ? highK : 0;
    domeU.uDeckH.value = Math.max(1, hk - 68);
    domeU.uGlow.value = 0; // night: no sunlit glow in the sky
    domeU.uStars.value = atm ? sstep(80, 110, hk) * 0.8 : 1;
    if (atm) {
      travel += dt * (st.v ?? 0) * Math.cos(Math.abs(st.gam ?? 0)) * 0.001;
      domeU.uOff.value.set(travel, 0);
    }
    sunNow.copy(sk < 0.5 ? STUDIO_SUN : atm ? ATM_SUN : st.keySun ?? SPACE_SUN);
    // the dome's Sun is the real one (below the horizon at night); the key light in the atmosphere is the aid
    domeU.uSun.value.copy(sk > 0.5 && st.domeSun ? st.domeSun : sunNow);
    // Venus seen from the separation point
    const vz = sk > 0.5 && !atm && st.venus;
    domeU.uPlanet.value = vz ? 1 : 0;
    if (vz) {
      const C = st.venus.centre;
      domeU.uC.value.copy(C).sub(camera.position);
      const L = domeU.uC.value.length();
      domeU.uCc.value = (L - st.venus.R) * (L + st.venus.R);
      domeU.uR.value = st.venus.R;
    }
    // lights
    if (sk < 0.5) {
      scene.environment = envStudio;
      scene.environmentIntensity = 0.9;
      sun.intensity = 2.4;
      sun.color.set('#fff8ef');
      hemi.color.set('#f6f9ff');
      hemi.groundColor.set('#b9c0c6');
      hemi.intensity = 0.75;
      fill.intensity = 0.55;
      fill.color.set('#dfe8f5');
      fog.density = 0;
      renderer.toneMappingExposure = 1;
    } else if (!atm) {
      scene.environment = envSpace;
      scene.environmentIntensity = 0.35;
      sun.intensity = 3.2 * (st.sunLit ?? 1);
      sun.color.set('#fffaf2');
      hemi.intensity = 0.05 + 0.5 * (1 - (st.sunLit ?? 1));
      hemi.color.set('#1c2230');
      hemi.groundColor.set('#0c0d10');
      fill.intensity = st.fillK ?? 0.45;
      fill.color.set('#dfe8f5');
      fog.density = 0;
      renderer.toneMappingExposure = 1;
    } else {
      scene.environment = highK > 0.5 ? envHigh : baseK > 0.5 ? envLow : envCloud;
      scene.environmentIntensity = 0.5 + 0.4 * cloudK + 0.5 * baseK * deep;
      sun.intensity = 0.9 * highK + 0.6 * cloudK + baseK * (0.7 + 0.2 * deep);
      sun.color.copy(cA.set('#c9d2e6')).lerp(cB.set('#e0b48a'), baseK * (0.4 + 0.6 * deep));
      hemi.color.copy(domeU.uZen.value);
      hemi.groundColor.copy(domeU.uNad.value);
      if (highK > 0.5) hemi.color.set('#1c2230');
      hemi.intensity = 0.9 * highK + 1.6 * cloudK + baseK * (1.8 + 0.8 * deep);
      fill.intensity = (st.fillK ?? 0.3) * (1 - 0.5 * baseK);
      fill.color.copy(domeU.uHor.value);
      fog.color.copy(domeU.uHor.value);
      fog.density = cloudK * 0.016 + baseK * (0.0035 - 0.0012 * deep);
      renderer.toneMappingExposure = 1.15 + 0.15 * baseK * deep;
    }
    // ground
    const alt = st.alt ?? 1e9;
    ground.visible = !!st.ground && atm && alt < 3000;
    ground.position.y = -alt;
    // plasma
    const q = atm ? st.q ?? 0 : 0;
    plasma.visible = q > 0.002;
    const gam = st.gam ?? -0.3;
    for (const u of shells) {
      u.uDir.value.set(Math.cos(gam), Math.sin(gam), 0);
      u.uQ.value = Math.pow(q, 0.5) * 2.4;
      u.uTime.value = st.clock ?? 0;
    }
    glowLight.intensity = q * 10;
    plasma.position.y = st.plasmaY ?? craft.eggC ?? 0.6;
    glowLight.position.set(Math.cos(gam) * 0.9, plasma.position.y + Math.sin(gam) * 0.9, 0);
    bloom.strength = st.bloomK ?? (q > 0.01 ? 0.3 + 0.4 * Math.pow(q, 0.5) : 0.3);
    // motes: the air moves up past the craft at the true descent speed
    const vUp = atm ? -(st.v ?? 0) * Math.sin(gam) : 0;
    wisps.visible = atm && cloudK > 0.02 && st.mote !== false;
    dust.visible = atm && baseK > 0.02 && st.mote !== false && alt > 0.5;
    wisps.material.opacity = 0.16 * cloudK;
    dust.material.opacity = 0.5 * baseK;
    if (wisps.visible || dust.visible) {
      if (!moveMotes.off) moveMotes.off = 0;
      moveMotes.off += vUp * dt;
      if (wisps.visible) moveMotes(wisps, moveMotes.off);
      if (dust.visible) moveMotes(dust, moveMotes.off);
    }

    hemi.position.set(0, 1, 0);
    fill.position.copy(camera.position);
    fill.target.position.set(cam.tx ?? 0, cam.ty ?? 0, cam.tz ?? 0);
    const T = new V3(cam.tx ?? 0, cam.ty ?? 0, cam.tz ?? 0);
    if (cam.pov) T.set(cam.px, 0, cam.pz);
    sun.position.copy(sunNow).multiplyScalar(40).add(T);
    sun.target.position.copy(T);
    const ext = st.shadowExt ?? EXT;
    if (sun.shadow.camera.right !== ext) {
      Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext});
      sun.shadow.camera.updateProjectionMatrix();
    }
    sun.shadow.radius = atm && baseK > 0.5 ? 14 : 5;
    stabilize(sun);
    gtao.normalMaterial.clippingPlanes = (st.section ?? 0) > 0.001 ? [craft.section] : null;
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
  return {renderer, scene, camera, craft, holder, composer, gtao, sun, resize, frame, project, size, setQuality};
}
