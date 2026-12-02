// MESSENGER's stage. Two places, blended by spaceK: the pale studio of the other teardown pages (gradient dome, key
// light upper right, GTAO, box-light environment) for the parts, and the space around Mercury for the two sequences:
// black sky with stars, the Sun as a disc 1.6 deg across (0.31-0.33 AU: ~11x Earth's sunlight) with its glare, and
// Mercury ray-cast in the dome shader from a centre and a rotation the geometry hands over every frame (craft-centred
// world, the planet's numbers in double precision on the JS side). Colour from the MESSENGER-derived map; relief from a
// crater tile made at load and sampled at four scales (20 km down to 6 m) so the last seconds of the impact pass still
// show ground; the impact adds its own 16 m crater, a flash and an ejecta curtain at the site. frame(state, cam).
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import mercuryMap from './mercury-map.js';
import {buildCraft} from './craft.js';

const V3 = THREE.Vector3;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2'};

// ------------------------------------------------------------ the crater tile: RG = slope (normal x, z), B = height
function craterTile(N = 1024, seed = 17) {
  const H = new Float32Array(N * N);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // a power law: many small craters, few large; fresh bowls with raised rims and a little ejecta apron
  const add = (cx, cy, R, depth) => {
    const ext = Math.ceil(R * 2.2);
    for (let dy = -ext; dy <= ext; dy++)
      for (let dx = -ext; dx <= ext; dx++) {
        const r = Math.hypot(dx, dy) / R;
        if (r > 2.2) continue;
        let h;
        if (r < 1) h = -depth * (1 - r * r) + 0.18 * depth * r ** 6;
        else h = 0.18 * depth * Math.exp(-((r - 1) * (r - 1)) / 0.12);
        const x = (((cx + dx) % N) + N) % N;
        const y = (((cy + dy) % N) + N) % N;
        H[y * N + x] += h;
      }
  };
  for (let i = 0; i < 2600; i++) {
    const R = 2.5 * Math.pow(1 - rnd(), -0.55);
    if (R > 70) continue;
    add(Math.floor(rnd() * N), Math.floor(rnd() * N), R, R * (0.18 + 0.1 * rnd()));
  }
  // low hills
  for (let i = 0; i < 60; i++) {
    const cx = rnd() * N;
    const cy = rnd() * N;
    const R = 40 + rnd() * 120;
    const a = (rnd() - 0.4) * R * 0.08;
    const ext = Math.ceil(R * 2);
    for (let dy = -ext; dy <= ext; dy += 1)
      for (let dx = -ext; dx <= ext; dx += 1) {
        const r = Math.hypot(dx, dy) / R;
        if (r > 2) continue;
        const x = ((Math.floor(cx + dx) % N) + N) % N;
        const y = ((Math.floor(cy + dy) % N) + N) % N;
        H[y * N + x] += a * Math.exp(-r * r * 2);
      }
  }
  const data = new Uint8Array(N * N * 4);
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of H) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const hx = H[y * N + ((x + 1) % N)] - H[y * N + ((x - 1 + N) % N)];
      const hy = H[((y + 1) % N) * N + x] - H[((y - 1 + N) % N) * N + x];
      // slope per pixel (height units = pixels): normal = (-hx/2, 1, -hy/2)
      data[i * 4] = Math.max(0, Math.min(255, 128 + (-hx / 2) * 110));
      data[i * 4 + 1] = Math.max(0, Math.min(255, 128 + (-hy / 2) * 110));
      data[i * 4 + 2] = Math.round(((H[i] - lo) / (hi - lo)) * 255);
      data[i * 4 + 3] = 255;
    }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 16; // the motion filter stretches the footprint along the ground's motion
  t.needsUpdate = true;
  return t;
}

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uBot; uniform float uSpace;
  uniform vec3 uSun; uniform float uSunR;
  uniform vec3 uC; uniform float uCc; uniform float uR; uniform mat3 uRot; uniform sampler2D uMap; uniform sampler2D uTile;
  uniform vec3 uImp; uniform float uCrater; uniform float uCraterK; uniform float uScorch; uniform float uPlanet;
  uniform vec3 uE; uniform vec3 uN; uniform float uPix;
  // the previous frame: its ray for this screen point (uRe: this frame's direction -> that frame's), the planet centre
  // and the reference point relative to that camera; uMo = 0 when there is none (the live page)
  uniform float uMo; uniform mat3 uRe; uniform vec3 uPC; uniform float uPCc; uniform vec3 uPR;
  varying vec3 vD;
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  // a tile's slope (x along the first coordinate, y along the second) at a scale
  // sampled with its pixel footprint (gx, gy) stretched along mv, the ground's motion over ~2.4 frames (tile units):
  // detail the ground carries further than its own size in one frame strobes (the time-lapsed descent), so it is
  // filtered away along the motion like a motion blur; across the motion the pixel footprint stays
  vec3 tileAt(vec2 q, vec2 gx, vec2 gy, vec2 mv){
    float lm = length(mv);
    if (lm > max(length(gx), length(gy))){
      vec2 per = vec2(-mv.y, mv.x) / lm;
      float bp = max(abs(dot(gx, per)), abs(dot(gy, per)));
      gx = mv; gy = per * bp;
    }
    vec4 t = textureGrad(uTile, q, gx, gy); return vec3(t.r * 2.0 - 1.0, t.g * 2.0 - 1.0, t.b); }
  void main(){
    vec3 d = normalize(vD);
    float sd = dot(d, uSun);
    vec3 col = vec3(0.0);
    // studio
    float k = clamp(d.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
    vec3 studio = mix(uBot, uTop, k);
    // space: stars, the Sun
    vec3 sp = d * 420.0; vec3 id = floor(sp); float r = h31(id);
    if (r > 0.965){ vec3 c0 = id + 0.5 + (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5) * 0.7; float dd = length(sp - c0);
      col += vec3(0.85, 0.9, 1.0) * exp(-dd * dd * 16.0) * pow((r - 0.965) / 0.035, 3.0) * 0.9; }
    float ang = acos(clamp(sd, -1.0, 1.0));
    float disc = 1.0 - smoothstep(uSunR * 0.97, uSunR * 1.03, ang);
    float mu = sqrt(max(0.0, 1.0 - (ang / uSunR) * (ang / uSunR)));
    col += vec3(1.0, 0.97, 0.9) * disc * (0.55 + 0.45 * mu) * 26.0;
    col += vec3(1.0, 0.93, 0.8) * (exp(-ang / (uSunR * 1.8)) * 1.6 + exp(-ang / (uSunR * 9.0)) * 0.18);
    // Mercury
    if (uPlanet > 0.5){
      float b = dot(-uC, d);
      float disc2 = b * b - uCc;
      float t = -b - sqrt(max(disc2, 0.0));
      if (disc2 > 0.0 && t > 0.0){
        vec3 P = d * t;               // the hit, relative to the camera
        vec3 n = normalize(P - uC);   // the surface normal (world)
        vec3 nb = uRot * n;           // body frame
        float lon = atan(nb.y, nb.x);
        float lat = asin(clamp(nb.z, -1.0, 1.0));
        vec2 uv = vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5);
        vec3 alb = texture2D(uMap, uv).rgb;
        alb = pow(alb, vec3(1.15)) * 1.05;
        // relief: the tile at four scales in the local tangent plane (east uE, north uN at the site / below the craft)
        vec3 q = P - uImp;            // relative to the site: small numbers near it
        vec2 g = vec2(dot(q, uE), dot(q, uN));
        float dist = t;
        vec3 nn = n;
        float hgt = 0.0;
        float sc[5]; sc[0] = 420000.0; sc[1] = 38000.0; sc[2] = 3600.0; sc[3] = 340.0; sc[4] = 30.0;
        float amp[5]; amp[0] = 0.45; amp[1] = 0.55; amp[2] = 0.6; amp[3] = 0.65; amp[4] = 0.6;
        float pix = dist * uPix; // metres per pixel at this distance (30 deg over 900 px)
        // the ground step: how far the ground under this pixel moved since the previous frame (metres)
        vec2 gmv = vec2(0.0);
        if (uMo > 0.5){
          vec3 d2 = normalize(uRe * d);
          float b2 = dot(uPC, d2); // > 0 toward the planet
          float D2 = b2 * b2 - uPCc;
          if (D2 > 0.0 && b2 > 0.0){
            float t2 = uPCc / (b2 + sqrt(D2)); // the near root, without cancellation
            vec3 dq = q - (d2 * t2 - uPR);
            gmv = vec2(dot(dq, uE), dot(dq, uN));
          } else gmv = vec2(1e9, 0.0);
        }
        vec2 dgx = dFdx(g); vec2 dgy = dFdy(g);
        for (int i = 0; i < 5; i++){
          // a scale shows once its texels are about a pixel, and only within ~100 tiles of the reference point
          float vis = smoothstep(0.25, 1.1, (sc[i] / 1024.0) / max(pix, 1e-3));
          vis *= 1.0 - smoothstep(sc[i] * 60.0, sc[i] * 140.0, length(g));
          if (vis < 0.01) continue;
          // nothing finer than ~2.4 ground steps survives along the motion; a scale stepped past whole goes flat (top mip)
          vec3 tl = tileAt(g / sc[i] + vec2(float(i) * 0.37, float(i) * 0.71), dgx / sc[i], dgy / sc[i], gmv * (2.4 / sc[i]));
          nn += (uE * tl.x + uN * tl.y) * amp[i] * vis;
          hgt += (tl.z - 0.5) * vis * amp[i];
        }
        nn = normalize(nn);
        // the impact crater: a 16 m bowl with a bright fresh rim and rays, a dark scorch at first
        float rr = length(g) / max(uCrater * 0.5, 1e-3);
        if (uCraterK > 0.0 && rr < 30.0){
          float bowl = rr < 1.0 ? 1.0 : 0.0;
          vec2 dir = normalize(g + 1e-6);
          float rim = exp(-pow((rr - 1.0) / 0.25, 2.0));
          // slope of the bowl: inward
          nn = normalize(nn - (uE * dir.x + uN * dir.y) * (bowl * rr * 1.3 - rim * 1.1) * uCraterK);
          alb *= 1.0 + 0.6 * rim * uCraterK;
          float rays = pow(0.5 + 0.5 * sin(atan(dir.y, dir.x) * 13.0 + 1.7) * sin(atan(dir.y, dir.x) * 7.0), 3.0);
          float ej = (1.0 - smoothstep(1.0, 9.0, rr)) * (0.6 + 0.6 * rays);
          alb = mix(alb, alb * 1.9 + 0.05, ej * uCraterK * 0.8);
          alb = mix(alb, alb * 0.55, bowl * uScorch);
        }
        float lam = max(dot(nn, uSun), 0.0);
        float lam0 = max(dot(n, uSun), 0.0);
        // Mercury's regolith: dark, back-scattering; the terminator stays sharp (no air)
        float opp = 0.35 * pow(max(0.0, dot(normalize(-d), uSun)), 6.0);
        vec3 lit = alb * (lam * 2.3 + opp * lam0) * smoothstep(-0.02, 0.04, dot(n, uSun));
        col = lit;
      } else {
        // a thin dark limb glow is wrong for Mercury (no air): just space
      }
    }
    gl_FragColor = vec4(mix(studio, col, uSpace), 1.0);
  }`;

export function createMessengerStage({canvas}) {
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.25, 0.35, 1.5);
  composer.addPass(sanitizePass()); // NaN/Inf guard: bloom would smear one bad pixel over the frame
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const tex = new THREE.TextureLoader().load(mercuryMap);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  const domeU = {
    uTop: {value: new THREE.Color(COL.top)},
    uBot: {value: new THREE.Color(COL.bottom)},
    uSpace: {value: 0},
    uSun: {value: new V3(0, 0, 1)},
    uSunR: {value: 0.8 * (Math.PI / 180)},
    uC: {value: new V3(0, -1e7, 0)},
    uCc: {value: 0},
    uR: {value: 2439.7e3},
    uRot: {value: new THREE.Matrix3()},
    uMap: {value: tex},
    uTile: {value: craterTile()},
    uImp: {value: new V3()},
    uE: {value: new V3(1, 0, 0)},
    uN: {value: new V3(0, 0, -1)},
    uCrater: {value: 16},
    uCraterK: {value: 0},
    uScorch: {value: 0},
    uPlanet: {value: 0},
    uPix: {value: 0.0006},
    uMo: {value: 0},
    uRe: {value: new THREE.Matrix3()},
    uPC: {value: new V3()},
    uPCc: {value: 0},
    uPR: {value: new V3()},
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 64, 32), new THREE.ShaderMaterial({vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, uniforms: domeU, side: THREE.BackSide, depthWrite: false, toneMapped: false, fog: false}));
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  dome.userData.noAO = true;
  scene.add(dome);

  // environments: the studio's box lights, and space (black with the Sun and a dim planet below)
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
  const envSpace = (() => {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#020203');
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff6e4').multiplyScalar(14), side: THREE.DoubleSide}));
    s.position.set(0, 0, 20);
    s.lookAt(0, 0, 0);
    env.add(s);
    const g = new THREE.Mesh(new THREE.SphereGeometry(30, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({color: '#3a3532', side: THREE.BackSide}));
    env.add(g);
    return pm.fromScene(env, 0.03).texture;
  })();
  pm.dispose();
  scene.environment = envStudio;

  const STUDIO_SUN = new V3(0.45, 0.78, 0.43).normalize();
  const sun = new THREE.DirectionalLight('#fff8ef', 2.4);
  sun.castShadow = true;
  const EXT = 4.5;
  Object.assign(sun.shadow.camera, {left: -EXT, right: EXT, top: EXT, bottom: -EXT, near: 0.5, far: 40});
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 5;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.01;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#f6f9ff', '#b9c0c6', 0.75);
  scene.add(hemi);
  // in space: Mercury's own light from below (albedo ~0.1 under an 11x Sun) and a soft fill from the camera
  const planetLight = new THREE.DirectionalLight('#c9b8a6', 0);
  scene.add(planetLight, planetLight.target);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  scene.add(fill, fill.target);

  const craft = buildCraft();
  const holder = new THREE.Group(); // the craft's attitude in the world
  holder.add(craft.root);
  scene.add(holder);

  // ------------------------------------------------------------ the impact: flash, ejecta curtain, dust
  // the flash: a soft additive glow (a sprite with a radial falloff), not a ball
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.12, 'rgba(255,240,210,.85)');
    g.addColorStop(0.35, 'rgba(255,190,120,.28)');
    g.addColorStop(1, 'rgba(255,150,80,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  })();
  const flashMat = new THREE.SpriteMaterial({map: glowTex, color: new THREE.Color('#ffffff').multiplyScalar(3), transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.AdditiveBlending});
  const flash = new THREE.Sprite(flashMat);
  flash.userData.noAO = true;
  scene.add(flash);
  const flashLight = new THREE.PointLight('#ffe2b0', 0, 400, 1.6);
  scene.add(flashLight);
  const NE = 5000;
  const ejGeo = new THREE.BufferGeometry();
  {
    const v = new Float32Array(NE * 3);
    const seed = new Float32Array(NE);
    let s = 9;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < NE; i++) {
      // a cone ~45 deg from the vertical, thrown forward along the track (oblique impact: a butterfly-ish curtain)
      const a = rnd() * Math.PI * 2;
      const el = (25 + 40 * rnd()) * (Math.PI / 180);
      const sp = 20 + 380 * Math.pow(rnd(), 1.8);
      const fwd = 0.55 + 0.45 * Math.cos(a);
      v[i * 3] = Math.cos(a) * Math.cos(el) * sp * fwd;
      v[i * 3 + 1] = Math.sin(el) * sp * fwd;
      v[i * 3 + 2] = Math.sin(a) * Math.cos(el) * sp * fwd;
      seed[i] = rnd();
    }
    ejGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NE * 3), 3));
    ejGeo.setAttribute('vel', new THREE.BufferAttribute(v, 3));
    ejGeo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  }
  const ejMat = new THREE.ShaderMaterial({
    uniforms: {uT: {value: 0}, uG: {value: 3.7}, uSunV: {value: new V3()}, uK: {value: 0}},
    vertexShader: /* glsl */ `attribute vec3 vel; attribute float seed; uniform float uT; uniform float uG; varying float vA; varying float vS;
      void main(){ float t = uT * (0.7 + 0.6 * seed);
        vec3 p = vel * t + vec3(0.0, -0.5 * uG * t * t, 0.0); p.y = max(p.y, 0.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        vA = (1.0 - smoothstep(0.6, 6.0, t)) * step(0.0, uT); vS = seed;
        gl_PointSize = clamp(1500.0 / -mv.z, 1.0, 5.0) * (0.5 + seed); }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying float vA; varying float vS;
      void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float a = (1.0 - smoothstep(0.3, 1.0, length(c))) * vA * uK; if (a < 0.01) discard;
        vec3 hot = vec3(1.0, 0.75, 0.4) * 3.0; vec3 dust = vec3(0.62, 0.58, 0.52);
        vec3 col = mix(hot, dust, smoothstep(0.05, 0.5, uT * (0.6 + vS)));
        gl_FragColor = vec4(col * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const ejecta = new THREE.Points(ejGeo, ejMat);
  ejecta.frustumCulled = false;
  ejecta.userData.noAO = true;
  const impactG = new THREE.Group(); // at the site, axes: +y up (site frame = world frame in the END sequence)
  impactG.add(ejecta);
  scene.add(impactG);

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
  const sunNow = new V3();
  /**
   * st: craft state + {spaceK, geom: {centre, sun, quat, worldToBody, R, site?}, impactT (s after impact or -1)}
   * cam: {tx, ty, tz, az, el, d, sx, sy} or {pos, look} for a free camera; targets in the world (craft at the origin)
   * prev (optional, the film): {geom, cam} of the neighbouring frame, for the ground step that filters the relief
   */
  const place = (c, cam) => {
    if (cam.pos) {
      c.position.copy(cam.pos);
      c.up.copy(cam.up ?? new V3(0, 1, 0));
      c.lookAt(cam.look);
    } else {
      c.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
      c.up.set(0, 1, 0);
      c.lookAt(cam.tx, cam.ty, cam.tz);
    }
    c.updateMatrixWorld();
  };
  const camP = new THREE.PerspectiveCamera();
  const mA = new THREE.Matrix3();
  const mB = new THREE.Matrix3();
  const frame = (st, cam, prev = null) => {
    craft.update(st);
    const sk = st.spaceK ?? 0;
    const g = st.geom;
    // the craft's attitude (studio: none)
    if (sk > 0.5 && g) holder.quaternion.copy(g.quat);
    else holder.quaternion.identity();
    holder.visible = !(st.hideCraft ?? false);
    // camera
    place(camera, cam);
    camera.fov = cam.fov ?? 30;
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.near = (cam.d ?? 10) > 40 ? 0.3 : 0.05;
    camera.far = 20000;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    domeU.uPix.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / size.h;
    // sky + light
    domeU.uSpace.value = sk;
    scene.background.set(COL.bg).lerp(cA.set('#000000'), sk);
    if (sk > 0.5 && g) {
      sunNow.copy(g.sun);
      domeU.uPlanet.value = 1;
      // the planet relative to the camera (double precision here)
      const C = tmp.copy(g.centre).sub(camera.position);
      domeU.uC.value.copy(C);
      const L = C.length();
      domeU.uCc.value = (L - g.R) * (L + g.R);
      domeU.uR.value = g.R;
      domeU.uRot.value.copy(g.worldToBody);
      // the tangent frame for the relief: at the site in the END sequence, under the craft otherwise
      const up = C.clone().negate().normalize();
      // the relief is pinned to a fixed point on the ground: the impact site, or (MOI) the periapsis sub-point
      domeU.uImp.value.copy(g.ref).sub(camera.position);
      domeU.uE.value.copy(g.refE);
      domeU.uN.value.copy(g.refN);
      // the previous frame's camera: a direction here -> the one through the same screen point there
      // (world axes are fixed within a sequence; the reference point is fixed on the ground)
      const pg = prev?.geom;
      domeU.uMo.value = pg && pg.centre && pg.ref ? 1 : 0;
      if (domeU.uMo.value) {
        place(camP, prev.cam);
        const k = Math.tan(((prev.cam.fov ?? 30) * Math.PI) / 360) / Math.tan((camera.fov * Math.PI) / 360);
        mA.setFromMatrix4(camera.matrixWorld).transpose(); // world -> this view
        mB.setFromMatrix4(camP.matrixWorld); // that view -> world
        const e = mB.elements;
        for (let i = 0; i < 6; i++) e[i] *= k; // columns x, y scaled (screen point kept, fov changed)
        domeU.uRe.value.multiplyMatrices(mB, mA);
        const pc = domeU.uPC.value.copy(pg.centre).sub(camP.position);
        const Lp = pc.length();
        domeU.uPCc.value = (Lp - pg.R) * (Lp + pg.R);
        domeU.uPR.value.copy(pg.ref).sub(camP.position);
      }
      planetLight.position.copy(up).multiplyScalar(-20);
      planetLight.target.position.set(0, 0, 0);
      const below = Math.max(0, up.dot(sunNow)) * 0.5 + 0.25;
      planetLight.intensity = 0.55 * below;
      scene.environment = envSpace;
      scene.environmentIntensity = 0.35;
    } else {
      sunNow.copy(STUDIO_SUN);
      domeU.uPlanet.value = 0;
      planetLight.intensity = 0;
      scene.environment = envStudio;
      scene.environmentIntensity = 0.9;
    }
    domeU.uSun.value.copy(sunNow);
    sun.intensity = sk > 0.5 ? 3.4 : 2.4;
    sun.color.set(sk > 0.5 ? '#fffaf2' : '#fff8ef');
    hemi.intensity = sk > 0.5 ? 0.06 : 0.75;
    fill.position.copy(camera.position);
    fill.target.position.set(cam.tx ?? 0, cam.ty ?? 0, cam.tz ?? 0);
    fill.intensity = sk > 0.5 ? st.fillK ?? 0.45 : 0.55;
    // the impact
    const it = st.impactT ?? -1;
    const onImpact = sk > 0.5 && g && g.site && it >= 0;
    domeU.uCraterK.value = onImpact ? Math.min(1, it / 0.6) : 0;
    domeU.uScorch.value = onImpact ? Math.exp(-it / 4) : 0;
    flash.visible = onImpact && it < 0.8;
    ejecta.visible = onImpact;
    if (onImpact) {
      impactG.position.copy(g.site);
      flash.position.copy(g.site);
      const k = Math.exp(-it / 0.1);
      flash.scale.setScalar(10 + 70 * (1 - Math.exp(-it / 0.05)));
      flashMat.opacity = k * k;
      flashLight.position.copy(g.site).add(new V3(0, 8, 0));
      flashLight.intensity = 4e5 * k;
      ejMat.uniforms.uT.value = it;
      ejMat.uniforms.uK.value = 1;
    } else flashLight.intensity = 0;
    // the Sun and its shadow box follow the target
    const T = new V3(cam.tx ?? 0, cam.ty ?? 0, cam.tz ?? 0);
    sun.position.copy(sunNow).multiplyScalar(18).add(T);
    sun.target.position.copy(T);
    const ext = st.shadowExt ?? EXT;
    if (sun.shadow.camera.right !== ext) {
      Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext});
      sun.shadow.camera.updateProjectionMatrix();
    }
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
