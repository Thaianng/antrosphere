// BepiColombo's stage (MESSENGER's grammar): the pale studio for the parts, and the space round Mercury blended by
// spaceK: black sky with stars, the Sun a disc ~1.6 deg across, Mercury ray-cast in the dome shader from a centre and a
// rotation the geometry hands over every frame (craft-centred world, double precision on the JS side), its colour from
// the MESSENGER-derived map and its relief from a crater tile at five scales. Deep-space shots have no planet. The
// orbit view swaps the craft for Mercury to scale (1 unit = 1,000 km) with the two final orbits as designed lines.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import mercuryMap from '../messenger-shared/mercury-map.js';
import {buildCraft} from './craft.js';

const V3 = THREE.Vector3;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2'};

// ------------------------------------------------------------ the crater tile (MESSENGER's): RG = slope, B = height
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
  t.anisotropy = 8;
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
  varying vec3 vD;
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  // a tile's slope (x along the first coordinate, y along the second) at a scale
  vec3 tileAt(vec2 q){ vec4 t = texture2D(uTile, q); return vec3(t.r * 2.0 - 1.0, t.g * 2.0 - 1.0, t.b); }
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
        for (int i = 0; i < 5; i++){
          // a scale shows once its texels are about a pixel, and only within ~100 tiles of the reference point
          float vis = smoothstep(0.25, 1.1, (sc[i] / 1024.0) / max(pix, 1e-3));
          vis *= 1.0 - smoothstep(sc[i] * 60.0, sc[i] * 140.0, length(g));
          if (vis < 0.01) continue;
          vec3 tl = tileAt(g / sc[i] + vec2(float(i) * 0.37, float(i) * 0.71));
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


export function createBepiStage({canvas}) {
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
  const planetLight = new THREE.DirectionalLight('#c9b8a6', 0);
  scene.add(planetLight, planetLight.target);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  scene.add(fill, fill.target);

  const craft = buildCraft();
  const holder = new THREE.Group();
  holder.add(craft.root);
  scene.add(holder);

  // ------------------------------------------------------------ the orbit view: Mercury to scale (1 unit = 1,000 km),
  // the two final orbits as designed lines (sizes from FACTS 9; the apse direction is ILLUSTRATIVE)
  const orrery = new THREE.Group();
  orrery.visible = false;
  scene.add(orrery);
  const merc = new THREE.Mesh(new THREE.SphereGeometry(2.4397, 96, 48), new THREE.MeshStandardMaterial({map: tex, roughness: 1, metalness: 0}));
  orrery.add(merc);
  const R0 = 2.4397;
  const ring = (rp, ra, color, dash) => {
    const a = (rp + ra) / 2;
    const e = (ra - rp) / (ra + rp);
    const at = (nu) => {
      const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu));
      // polar orbit in the y-z plane (y = north), periherm 20 deg N on the -z (Sun) side [ILLUSTRATIVE]
      const th = nu + (20 * Math.PI) / 180;
      return new V3(0, r * Math.sin(th), -r * Math.cos(th));
    };
    const pts = [];
    for (let i = 0; i <= 360; i++) pts.push(at((i / 360) * Math.PI * 2));
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = dash ? new THREE.LineDashedMaterial({color, dashSize: 0.25, gapSize: 0.18, transparent: true, opacity: 0.9}) : new THREE.LineBasicMaterial({color, transparent: true, opacity: 0.95});
    const l = new THREE.Line(geo, mat);
    if (dash) l.computeLineDistances();
    l.userData.noAO = true;
    l.userData.pt = at;
    orrery.add(l);
    return l;
  };
  const orbMpo = ring(R0 + 0.48, R0 + 1.5, '#ff7a45', false);
  const orbMio = ring(R0 + 0.59, R0 + 11.64, '#8fbcff', true);
  const dot = (color) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 8), new THREE.MeshBasicMaterial({color, toneMapped: false}));
    m.userData.noAO = true;
    orrery.add(m);
    return m;
  };
  const dMpo = dot('#ffc2a3');
  const dMio = dot('#cfe2ff');
  const orrSun = new THREE.DirectionalLight('#fff6ea', 3.4);
  orrSun.position.set(0, 0.2, -1).multiplyScalar(50);
  orrery.add(orrSun);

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
   * st: craft state + {spaceK, geom: {centre|null, sun, quat, worldToBody, R, ref, refE, refN}, orrery: {mpoNu, mioNu, mioK, spin}}
   * cam: {tx, ty, tz, az, el, d, sx, sy, fov} (radians) or {pos, look, up}
   */
  const frame = (st, cam) => {
    craft.update(st);
    const sk = st.spaceK ?? 0;
    const g = st.geom;
    const orr = !!st.orrery;
    orrery.visible = orr;
    holder.visible = !orr;
    if (sk > 0.5 && g) holder.quaternion.copy(g.quat);
    else holder.quaternion.identity();
    if (cam.pos) {
      camera.position.copy(cam.pos);
      camera.up.copy(cam.up ?? new V3(0, 1, 0));
      camera.lookAt(cam.look);
    } else {
      camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
      camera.up.set(0, 1, 0);
      camera.lookAt(cam.tx, cam.ty, cam.tz);
    }
    camera.fov = cam.fov ?? 30;
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.near = (cam.d ?? 10) > 40 ? 0.3 : 0.05;
    camera.far = 20000;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    domeU.uPix.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / size.h;
    domeU.uSpace.value = sk;
    scene.background.set(COL.bg).lerp(cA.set('#000000'), sk);
    const planet = sk > 0.5 && g && g.centre && !orr;
    if (sk > 0.5 && g) {
      sunNow.copy(g.sun);
      domeU.uPlanet.value = planet ? 1 : 0;
      if (planet) {
        const C = tmp.copy(g.centre).sub(camera.position);
        domeU.uC.value.copy(C);
        const L = C.length();
        domeU.uCc.value = (L - g.R) * (L + g.R);
        domeU.uR.value = g.R;
        domeU.uRot.value.copy(g.worldToBody);
        domeU.uImp.value.copy(g.ref).sub(camera.position);
        domeU.uE.value.copy(g.refE);
        domeU.uN.value.copy(g.refN);
        const up = C.clone().negate().normalize();
        planetLight.position.copy(up).multiplyScalar(-20);
        planetLight.target.position.set(0, 0, 0);
        planetLight.intensity = 0.55 * (Math.max(0, up.dot(sunNow)) * 0.5 + 0.25) * Math.min(1, (3 * g.R) / L);
      } else planetLight.intensity = 0;
      scene.environment = envSpace;
      scene.environmentIntensity = 0.35;
    } else {
      sunNow.copy(STUDIO_SUN);
      domeU.uPlanet.value = 0;
      planetLight.intensity = 0;
      scene.environment = envStudio;
      scene.environmentIntensity = 0.9;
    }
    if (orr) {
      sunNow.set(0, 0.2, -1).normalize();
      domeU.uPlanet.value = 0;
      orbMio.material.opacity = 0.9 * (st.orrery.mioK ?? 1);
      dMpo.position.copy(orbMpo.userData.pt(st.orrery.mpoNu ?? 0));
      dMio.position.copy(orbMio.userData.pt(st.orrery.mioNu ?? 0));
      dMio.visible = (st.orrery.mioK ?? 1) > 0.1;
      merc.rotation.y = st.orrery.spin ?? 0;
    }
    domeU.uSun.value.copy(sunNow);
    sun.intensity = orr ? 0 : sk > 0.5 ? 3.4 : 2.4;
    sun.color.set(sk > 0.5 ? '#fffaf2' : '#fff8ef');
    hemi.intensity = sk > 0.5 ? (orr ? 0.1 : 0.06) : 0.75;
    fill.position.copy(camera.position);
    fill.target.position.set(cam.tx ?? 0, cam.ty ?? 0, cam.tz ?? 0);
    fill.intensity = sk > 0.5 ? st.fillK ?? 0.45 : 0.55;
    const T = new V3(cam.tx ?? 0, cam.ty ?? 0, cam.tz ?? 0);
    sun.position.copy(sunNow).multiplyScalar(40).add(T);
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
  return {renderer, scene, camera, craft, holder, composer, gtao, sun, resize, frame, project, size, setQuality, orrery: {dMpo, dMio, merc}};
}
