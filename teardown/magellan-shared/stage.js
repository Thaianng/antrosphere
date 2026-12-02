// Magellan's stage (Solar Orbiter's grammar): the pale studio for the parts, and space blended by spaceK: black sky
// with stars, the Sun a small bright disc (0.72 AU), Venus ray-cast in the dome shader for the close views (the
// visible cloud deck: pale, nearly featureless; a bright hazy limb; a soft terminator) from its centre relative to the
// craft. The globe views (mapping, aerobraking) swap the craft for a Venus-centred globe, 1 unit = 1,000 km: the cloud
// deck where the radar has not looked yet, and where it has, the real radar map (USGS C3-MDIR 2025 m mosaic of the
// Magellan SAR, gaps as flown) in a warm false colour. The planet turns retrograde once in 243 days under the fixed
// orbit plane, so the strips fill eastward. Which strips are filled when is a MODEL (the swept longitude from the
// rotation; the cycle-1 gaps a hashed 14 % of strips; cycle 2 fills them and the south cap); the % shown is sourced.
import * as THREE from 'three';
import {stabilize} from '../common/shadow.js';
import {sanitizePass} from '../common/sanitize.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {buildCraft} from './craft.js';
import {MAP, RV} from './mission.js';
import RADAR_URL from './venus-radar-map.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const COL = {bg: '#e7eaec', top: '#f3f4f4', bottom: '#d9dee2'};
export const GU = 1e6; // metres per globe unit
export const L0 = -30 * D2R; // MODEL: the longitude the first mapping strip lands on

/** Venus's visible cloud deck: pale cream, faint broad bands and a hint of the Y-shaped dark feature */
function venusMap() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d');
  let s = 29;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#d9cfb4');
  grd.addColorStop(0.5, '#efe5cc');
  grd.addColorStop(1, '#d6ccb0');
  g.fillStyle = grd;
  g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 260; i++) {
    const y = 80 + rnd() * 352;
    const x = rnd() * 1024;
    const w = 120 + rnd() * 500;
    g.fillStyle = `rgba(${rnd() < 0.5 ? '150,135,105' : '255,250,235'},${0.03 + 0.05 * rnd()})`;
    g.beginPath();
    g.ellipse(x, y, w, 4 + rnd() * 14, (rnd() - 0.5) * 0.15, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(x - 1024, y, w, 4 + rnd() * 14, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(140,125,95,.12)';
  g.lineWidth = 40;
  g.beginPath();
  g.moveTo(200, 256);
  g.quadraticCurveTo(420, 240, 640, 150);
  g.moveTo(200, 256);
  g.quadraticCurveTo(420, 272, 640, 362);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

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
  uniform vec3 uC; uniform float uCc; uniform float uR; uniform mat3 uRot; uniform sampler2D uMap; uniform float uPlanet; uniform float uTime;
  varying vec3 vD;
  ${NOISE}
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
    col += vec3(1.0, 0.93, 0.8) * exp(-ang / (uSunR * 6.0)) * 0.08;
    if (uPlanet > 0.5){
      float b = dot(-uC, d);
      float disc2 = b * b - uCc;
      float t = -b - sqrt(max(disc2, 0.0));
      float bh = b * b - (dot(uC, uC) - uR * uR * 1.012);
      if (disc2 > 0.0 && t > 0.0){
        vec3 P = d * t;
        vec3 n = normalize(P - uC);
        vec3 nb = uRot * n;
        float lon = atan(nb.y, nb.x);
        float lat = asin(clamp(nb.z, -1.0, 1.0));
        vec3 alb = texture2D(uMap, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).rgb;
        // close to the deck the map is soft: cloud billows at 300 km - 5 km scales
        float f = fbm(nb * 90.0 + vec3(0.0, uTime * 0.002, 0.0)) * 0.6 + fbm(nb * 700.0) * 0.4;
        alb *= 0.86 + 0.28 * f;
        float mu0 = dot(n, uSun);
        float mu1 = max(dot(n, -d), 0.0);
        float lit = smoothstep(-0.12, 0.25, mu0) * (0.55 + 0.45 * max(mu0, 0.0));
        vec3 c = alb * lit * 1.6 * (0.85 + 0.15 * mu1); // 1.9 clipped the cloud deck to white
        c += vec3(1.0, 0.97, 0.9) * pow(1.0 - mu1, 3.0) * smoothstep(-0.1, 0.3, mu0) * 0.35;
        // the night side: a faint grey so the planet still reads as a disc
        c += vec3(0.015, 0.014, 0.016) * (1.0 - smoothstep(-0.2, 0.1, mu0));
        col = c;
      } else if (bh > 0.0 && -b > 0.0){
        float th = -b - sqrt(bh);
        vec3 P = d * th; vec3 n = normalize(P - uC);
        float edge = clamp(bh / (uR * uR * 0.012), 0.0, 1.0);
        col += vec3(1.0, 0.95, 0.85) * (1.0 - edge) * smoothstep(-0.25, 0.2, dot(n, uSun)) * 0.55;
      }
    }
    gl_FragColor = vec4(mix(studio, col, uSpace), 1.0);
  }`;

// the globe: clouds where the radar has not looked; the radar map where it has (body frame: +y north, lon east CCW)
const GLOBE_VERT = /* glsl */ `varying vec3 vP; varying vec3 vN; varying vec3 vW;
  void main(){ vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GLOBE_FRAG = /* glsl */ `
  uniform sampler2D uClouds; uniform sampler2D uRadar; uniform vec3 uSun; uniform vec3 uCam;
  uniform float uRadarK; uniform float uSpan1; uniform float uSpan2; uniform float uNow; uniform float uL0; uniform float uStrip; uniform float uLatBot;
  varying vec3 vP; varying vec3 vN; varying vec3 vW;
  ${NOISE}
  void main(){
    float lat = asin(clamp(vP.y, -1.0, 1.0));
    float lon = atan(-vP.z, vP.x);
    float rel = mod(lon - uL0, 6.2831853);
    float bin = floor(rel / 6.2831853 * 360.0);
    float gap = step(h31(vec3(bin, 3.0, 7.0)), 0.145);
    float c1 = step(rel, uSpan1) * step(uLatBot, lat) * (1.0 - gap);
    float c2 = step(rel, uSpan2) * max(gap, 1.0 - step(uLatBot, lat));
    float cov = clamp(c1 + c2, 0.0, 1.0) * uRadarK;
    vec3 cloud = texture2D(uClouds, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).rgb;
    float rad = texture2D(uRadar, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).r;
    // the radar in a warm false colour (the familiar Venera-tinted look), dark where there are no data
    vec3 radar = mix(vec3(0.10, 0.05, 0.02), vec3(1.0, 0.78, 0.48), pow(rad, 0.9)) * 1.15;
    float mu0 = dot(normalize(vN), uSun);
    vec3 V = normalize(uCam - vW);
    float mu1 = max(dot(normalize(vN), V), 0.0);
    // the clouds take the sunlight; the radar strips are shown lit evenly (radar brings its own light), a little dimmer
    vec3 cl = cloud * smoothstep(-0.15, 0.3, mu0) * (0.6 + 0.4 * max(mu0, 0.0)) * 1.6 + vec3(0.02);
    cl += vec3(1.0, 0.96, 0.88) * pow(1.0 - mu1, 3.0) * smoothstep(-0.1, 0.3, mu0) * 0.3;
    vec3 rd = radar * (0.55 + 0.45 * smoothstep(-0.3, 0.4, mu0));
    vec3 col = mix(cl, rd, cov);
    // the strip being mapped now: a thin bright line at the orbit plane, lat 90 -> -74 (cycle 1) or all (cycle 2)
    float dn = abs(mod(rel - uNow + 3.1415927, 6.2831853) - 3.1415927);
    float on = (1.0 - smoothstep(0.0, 0.02, dn)) * uStrip * step(uLatBot - 0.3, lat);
    col = mix(col, vec3(1.0, 0.55, 0.2) * 1.6, on * 0.85);
    gl_FragColor = vec4(col, 1.0);
  }`;

export function createMgnStage({canvas}) {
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
  composer.addPass(sanitizePass());
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.3, 0.4, 1.4);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const clouds = venusMap();
  const domeU = {
    uTop: {value: new THREE.Color(COL.top)},
    uBot: {value: new THREE.Color(COL.bottom)},
    uSpace: {value: 0},
    uSun: {value: new V3(0, 0, 1)},
    uSunR: {value: 0.37 * D2R},
    uTime: {value: 0},
    uC: {value: new V3(0, -1e7, 0)},
    uCc: {value: 0},
    uR: {value: RV},
    uRot: {value: new THREE.Matrix3()},
    uMap: {value: clouds},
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
  const envSpace = (() => {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#020203');
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff6e4').multiplyScalar(10), side: THREE.DoubleSide}));
    s.position.set(0, 0, 20);
    s.lookAt(0, 0, 0);
    env.add(s);
    // Venus below fills a quarter of the sky with pale cloud light
    const v = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({color: new THREE.Color('#e9dcc0').multiplyScalar(0.8), side: THREE.DoubleSide}));
    v.position.set(0, -18, 0);
    v.lookAt(0, 0, 0);
    env.add(v);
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
  const planetLight = new THREE.DirectionalLight('#e8dcc0', 0);
  scene.add(planetLight, planetLight.target);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  scene.add(fill, fill.target);

  const craft = buildCraft();
  const holder = new THREE.Group();
  holder.add(craft.root);
  scene.add(holder);

  // ------------------------------------------------------------ the globe (mapping, aerobraking)
  const globe = new THREE.Group();
  globe.visible = false;
  scene.add(globe);
  const radarTex = new THREE.TextureLoader().load(RADAR_URL);
  radarTex.wrapS = THREE.RepeatWrapping;
  radarTex.anisotropy = 8;
  const gU = {
    uClouds: {value: clouds},
    uRadar: {value: radarTex},
    uSun: {value: new V3(1, 0, 0)},
    uCam: {value: new V3()},
    uRadarK: {value: 0},
    uSpan1: {value: 0},
    uSpan2: {value: 0},
    uNow: {value: 0},
    uL0: {value: L0},
    uStrip: {value: 0},
    uLatBot: {value: MAP.latBot * D2R},
  };
  const venus = new THREE.Mesh(new THREE.SphereGeometry(RV / GU, 160, 80), new THREE.ShaderMaterial({vertexShader: GLOBE_VERT, fragmentShader: GLOBE_FRAG, uniforms: gU}));
  venus.userData.noAO = true;
  globe.add(venus);
  // the haze shell
  const haze = new THREE.Mesh(
    new THREE.SphereGeometry((RV / GU) * 1.012, 96, 48),
    new THREE.ShaderMaterial({
      uniforms: {uSun: gU.uSun, uCam: gU.uCam},
      vertexShader: GLOBE_VERT,
      fragmentShader: /* glsl */ `uniform vec3 uSun; uniform vec3 uCam; varying vec3 vP; varying vec3 vN; varying vec3 vW;
        void main(){ vec3 V = normalize(uCam - vW); float r = 1.0 - max(dot(normalize(vN), V), 0.0); float a = pow(r, 4.0) * smoothstep(-0.3, 0.3, dot(normalize(vN), uSun)) * 0.9;
          gl_FragColor = vec4(vec3(1.0, 0.94, 0.82) * a, a); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    }),
  );
  haze.userData.noAO = true;
  globe.add(haze);
  // the orbit plane: near-polar (85.5 deg [SID]), periapsis at 10 deg N on the +x side; drawn as a designed line
  const orbitPlane = new THREE.Group();
  orbitPlane.rotation.x = (90 - MAP.incl) * D2R;
  globe.add(orbitPlane);
  const orbitLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: '#ff7a45', transparent: true, opacity: 0.95}));
  orbitLine.userData.noAO = true;
  orbitLine.frustumCulled = false;
  orbitPlane.add(orbitLine);
  const ghostLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({color: '#ffffff', dashSize: 0.5, gapSize: 0.35, transparent: true, opacity: 0.35}));
  ghostLine.userData.noAO = true;
  ghostLine.frustumCulled = false;
  orbitPlane.add(ghostLine);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 8), new THREE.MeshBasicMaterial({color: '#ffd2b8', toneMapped: false}));
  dot.userData.noAO = true;
  orbitPlane.add(dot);
  const PERI = 10 * D2R;
  const ellipse = (q, Q) => {
    const rp = (RV + q) / GU;
    const ra = (RV + Q) / GU;
    const a = (rp + ra) / 2;
    const e = (ra - rp) / (ra + rp);
    return {a, e, at: (nu) => {
      const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu));
      // the plane is x-y; periapsis direction 10 deg above +x toward +y (north), motion north -> south past periapsis
      const th = PERI - nu;
      return new V3(Math.cos(th) * r, Math.sin(th) * r, 0);
    }};
  };
  let lastQ = '';
  const setOrbit = (q, Q, ghost) => {
    const key = `${q}|${Q}|${ghost ?? ''}`;
    if (key === lastQ) return;
    lastQ = key;
    const E = ellipse(q, Q);
    const pts = [];
    for (let i = 0; i <= 360; i++) pts.push(E.at((i / 360) * Math.PI * 2));
    orbitLine.geometry.setFromPoints(pts);
    if (ghost) {
      const G = ellipse(ghost[0], ghost[1]);
      const gp = [];
      for (let i = 0; i <= 360; i++) gp.push(G.at((i / 360) * Math.PI * 2));
      ghostLine.geometry.setFromPoints(gp);
      ghostLine.computeLineDistances();
      ghostLine.visible = true;
    } else ghostLine.visible = false;
    orbitPlane.userData.E = E;
  };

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
   * st: craft state + {spaceK, geom, globe: {rot, span1, span2, now, radarK, strip, q, Q, ghost, nu}}
   * cam: {tx, ty, tz, az, el, d, sx, sy, fov} (radians)
   */
  const frame = (st, cam) => {
    craft.update(st);
    const sk = st.spaceK ?? 0;
    const g = st.geom;
    const gl = st.globe;
    globe.visible = !!gl;
    holder.visible = !gl;
    if (st.holderQ) holder.quaternion.copy(st.holderQ);
    else holder.quaternion.identity();
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    camera.fov = cam.fov ?? 30;
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.near = gl ? 0.5 : (cam.d ?? 10) > 40 ? 0.3 : 0.05;
    camera.far = 20000;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    domeU.uSpace.value = sk;
    domeU.uTime.value = st.clock ?? 0;
    bloom.strength = st.bloomK ?? 0.3;
    scene.background.set(COL.bg).lerp(cA.set('#000000'), sk);
    const planet = sk > 0.5 && g && g.centre && !gl;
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
        const up = C.clone().negate().normalize();
        planetLight.position.copy(up).multiplyScalar(-20);
        planetLight.target.position.set(0, 0, 0);
        planetLight.intensity = 1.2 * (Math.max(0, up.dot(sunNow)) * 0.6 + 0.1);
      } else planetLight.intensity = 0;
      scene.environment = envSpace;
      scene.environmentIntensity = planet ? 0.5 : 0.3;
    } else {
      sunNow.copy(STUDIO_SUN);
      domeU.uPlanet.value = 0;
      planetLight.intensity = 0;
      scene.environment = envStudio;
      scene.environmentIntensity = 0.9;
    }
    if (gl) {
      domeU.uPlanet.value = 0;
      venus.rotation.y = -gl.rot;
      gU.uSun.value.copy(sunNow);
      gU.uCam.value.copy(camera.position);
      gU.uRadarK.value = gl.radarK;
      gU.uSpan1.value = gl.span1;
      gU.uSpan2.value = gl.span2;
      gU.uNow.value = gl.now;
      gU.uStrip.value = gl.strip;
      setOrbit(gl.q, gl.Q, gl.ghost);
      dot.visible = gl.nu !== null && gl.nu !== undefined;
      if (dot.visible) dot.position.copy(orbitPlane.userData.E.at(gl.nu));
      orbitLine.material.opacity = gl.orbitK ?? 0.95;
    }
    domeU.uSun.value.copy(sunNow);
    sun.intensity = gl ? 0 : sk > 0.5 ? 3.0 * (st.sunGain ?? 1) : 2.4;
    sun.color.set(sk > 0.5 ? '#fffaf2' : '#fff8ef');
    hemi.intensity = sk > 0.5 ? 0.06 * (st.hemiK ?? 1) : 0.75;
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
    gtao.enabled = !gl && gtaoOn;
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
  return {renderer, scene, camera, craft, holder, composer, gtao, sun, resize, frame, project, size, setQuality, globe: {venus, dot, orbitPlane}};
}
