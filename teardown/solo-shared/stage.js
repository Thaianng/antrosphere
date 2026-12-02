// Solar Orbiter's stage (BepiColombo's grammar): the pale studio for the parts, and space blended by spaceK: black
// sky with stars; the Sun a limb-darkened disc of the right angular size for the distance, with granulation and a
// faint corona, and a dashed ring the size the Sun looks from Earth (0.533 deg) for comparison; Venus ray-cast in the
// dome shader (cloud deck: a procedural map of the pale, nearly featureless visible clouds; a bright hazy limb, a soft
// terminator), its centre and rotation handed over every frame (craft-centred world). The poles view swaps the craft
// for an orrery: the Sun (enlarged, labelled), the solar equator, the orbits of Venus and Earth, and Solar Orbiter's
// orbit tilting up flyby by flyby (designed lines, 1 AU = 20 units).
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
export const ORR = {au: 20, sunX: 10};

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
  // the broad "Y": two dark arms from the equator toward the mid-latitudes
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
const DOME_FRAG = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uBot; uniform float uSpace;
  uniform vec3 uSun; uniform float uSunR; uniform float uRefR; uniform float uRef; uniform vec3 uSunUp; uniform float uTime; uniform float uSunK;
  uniform vec3 uC; uniform float uCc; uniform float uR; uniform mat3 uRot; uniform sampler2D uMap; uniform float uPlanet;
  varying vec3 vD;
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  void main(){
    vec3 d = normalize(vD);
    float sd = dot(d, uSun);
    vec3 col = vec3(0.0);
    float k = clamp(d.y * 0.5 + 0.5, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
    vec3 studio = mix(uBot, uTop, k);
    // stars
    vec3 sp = d * 420.0; vec3 id = floor(sp); float r = h31(id);
    if (r > 0.965){ vec3 c0 = id + 0.5 + (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5) * 0.7; float dd = length(sp - c0);
      col += vec3(0.85, 0.9, 1.0) * exp(-dd * dd * 16.0) * pow((r - 0.965) / 0.035, 3.0) * 0.9; }
    // the Sun: limb darkening (Eddington-like), granulation, faint corona
    float ang = acos(clamp(sd, -1.0, 1.0));
    vec3 ex = normalize(cross(uSunUp, uSun)); vec3 ey = cross(uSun, ex);
    vec2 q = vec2(dot(d, ex), dot(d, ey)) / max(uSunR, 1e-5); // in solar radii on the sky
    float rr = length(q);
    float disc = 1.0 - smoothstep(0.985, 1.015, rr);
    float mu = sqrt(max(0.0, 1.0 - min(rr, 1.0) * min(rr, 1.0)));
    float gran = vn(q * 46.0 + uTime * 0.05) * 0.6 + vn(q * 110.0 - uTime * 0.03) * 0.4;
    vec3 photo = vec3(1.0, 0.93, 0.82) * (0.38 + 0.62 * mu) * (0.93 + 0.14 * gran);
    col += photo * disc * 4.2 * uSunK;
    float out1 = max(rr - 1.0, 0.0);
    col += vec3(1.0, 0.95, 0.86) * (1.0 - disc) * (exp(-out1 * 6.0) * 0.45 + exp(-out1 * 1.2) * 0.05) * (1.0 + 0.25 * sin(atan(q.y, q.x) * 7.0 + 1.3));
    col += vec3(1.0, 0.93, 0.8) * exp(-ang / (uSunR * 14.0)) * 0.03;
    // the Sun from Earth: a dashed ring
    if (uRef > 0.0){
      float rq = length(q) * uSunR / uRefR;
      float ring = exp(-pow((rq - 1.0) * 140.0 * uRefR / 0.0047, 2.0));
      float dash = step(0.5, fract(atan(q.y, q.x) * 9.549));
      col += vec3(0.55, 0.85, 1.0) * ring * dash * uRef * 3.0;
    }
    // Venus
    if (uPlanet > 0.5){
      float b = dot(-uC, d);
      float disc2 = b * b - uCc;
      float t = -b - sqrt(max(disc2, 0.0));
      // the atmosphere's haze: a shell ~1.5 % above the clouds
      float bh = b * b - (dot(uC, uC) - uR * uR * 1.03);
      if (disc2 > 0.0 && t > 0.0){
        vec3 P = d * t;
        vec3 n = normalize(P - uC);
        vec3 nb = uRot * n;
        float lon = atan(nb.y, nb.x);
        float lat = asin(clamp(nb.z, -1.0, 1.0));
        vec3 alb = texture2D(uMap, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).rgb;
        float mu0 = dot(n, uSun);
        float mu1 = max(dot(n, -d), 0.0);
        // thick cloud: soft terminator, little limb darkening, a brighter limb
        float lit = smoothstep(-0.12, 0.25, mu0) * (0.55 + 0.45 * max(mu0, 0.0));
        vec3 c = alb * lit * 1.6 * (0.85 + 0.15 * mu1); // 1.9 sat the clouds at ~246/255 sRGB: the console's panels over them clipped
        c += vec3(1.0, 0.97, 0.9) * pow(1.0 - mu1, 3.0) * smoothstep(-0.1, 0.3, mu0) * 0.35;
        col = c;
      } else if (bh > 0.0 && -b > 0.0){
        // the haze ring past the limb, lit on the day side
        float th = -b - sqrt(bh);
        vec3 P = d * th; vec3 n = normalize(P - uC);
        float edge = clamp(bh / (uR * uR * 0.03), 0.0, 1.0);
        col += vec3(1.0, 0.96, 0.88) * (1.0 - edge) * smoothstep(-0.25, 0.2, dot(n, uSun)) * 0.5;
      }
    }
    gl_FragColor = vec4(mix(studio, col, uSpace), 1.0);
  }`;

export function createSoloStage({canvas}) {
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.3, 0.4, 1.4);
  composer.addPass(sanitizePass()); // NaN/Inf guard: bloom would smear one bad pixel over the frame
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const domeU = {
    uTop: {value: new THREE.Color(COL.top)},
    uBot: {value: new THREE.Color(COL.bottom)},
    uSpace: {value: 0},
    uSun: {value: new V3(0, 0, 1)},
    uSunUp: {value: new V3(0, 1, 0)},
    uSunR: {value: 0.8 * (Math.PI / 180)},
    uRefR: {value: 0.2665 * (Math.PI / 180)},
    uRef: {value: 0},
    uTime: {value: 0},
    uSunK: {value: 1},
    uC: {value: new V3(0, -1e7, 0)},
    uCc: {value: 0},
    uR: {value: 6051.8e3},
    uRot: {value: new THREE.Matrix3()},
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
  const envSpace = (() => {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#020203');
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff6e4').multiplyScalar(14), side: THREE.DoubleSide}));
    s.position.set(0, 0, 20);
    s.lookAt(0, 0, 0);
    env.add(s);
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

  // ------------------------------------------------------------ the orrery (poles): ecliptic-free, the solar equator
  // is the x-z plane, y = the Sun's north. 1 AU = ORR.au units; the Sun drawn ORR.sunX times larger (labelled)
  const orrery = new THREE.Group();
  orrery.visible = false;
  scene.add(orrery);
  const au = ORR.au;
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry((695700 / 149597870.7) * au * ORR.sunX, 48, 24), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffe2b0').multiplyScalar(1.5), toneMapped: false}));
  sunBall.userData.noAO = true;
  orrery.add(sunBall);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 9, 8), new THREE.MeshBasicMaterial({color: '#ffcf8a', transparent: true, opacity: 0.8}));
  axis.userData.noAO = true;
  orrery.add(axis);
  const eq = new THREE.Mesh(new THREE.RingGeometry(1.4, au * 1.08, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffb36b', transparent: true, opacity: 0.012, side: THREE.DoubleSide, depthWrite: false}));
  eq.userData.noAO = true;
  orrery.add(eq);
  const line = (pts, color, opacity = 0.9, dash = false) => {
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = dash ? new THREE.LineDashedMaterial({color, dashSize: 0.5, gapSize: 0.35, transparent: true, opacity}) : new THREE.LineBasicMaterial({color, transparent: true, opacity});
    const l = new THREE.Line(geo, mat);
    if (dash) l.computeLineDistances();
    l.userData.noAO = true;
    orrery.add(l);
    return l;
  };
  // the planets' orbits are tilted ~3.4 (Venus) and 7.25 (Earth) deg to the solar equator: drawn tilted, node on +x
  const circ = (r, incl) => {
    const pts = [];
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      pts.push(new V3(Math.cos(a) * r, Math.sin(a) * r * Math.sin(incl), -Math.sin(a) * r * Math.cos(incl)));
    }
    return pts;
  };
  line(circ(0.7233 * au, (3.86 * Math.PI) / 180), '#e7c98f', 0.65);
  line(circ(1.0 * au, (7.25 * Math.PI) / 180), '#7fb4ff', 0.65);
  // Solar Orbiter's orbit: q 0.29, Q 0.90 AU (2026 values [HZ]); its plane tilts by incl about the x axis
  const soloOrb = new THREE.Group();
  orrery.add(soloOrb);
  {
    const q = 0.2942;
    const Q = 0.9;
    const a = (q + Q) / 2;
    const e = (Q - q) / (Q + q);
    const pts = [];
    for (let i = 0; i <= 240; i++) {
      const nu = (i / 240) * Math.PI * 2;
      const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu));
      pts.push(new V3(Math.sin(nu) * r * au, 0, -Math.cos(nu) * r * au));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const l = new THREE.Line(geo, new THREE.LineBasicMaterial({color: '#ff7a45', transparent: true, opacity: 0.95}));
    l.userData.noAO = true;
    soloOrb.add(l);
    soloOrb.userData.at = (nu) => {
      const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu));
      return new V3(Math.sin(nu) * r * au, 0, -Math.cos(nu) * r * au);
    };
  }
  const soloDot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 8), new THREE.MeshBasicMaterial({color: '#ffc2a3', toneMapped: false}));
  soloDot.userData.noAO = true;
  soloOrb.add(soloDot);
  // latitude marker: a line from the Sun to the craft
  const latLine = line([new V3(), new V3(1, 0, 0)], '#ffc2a3', 0.6, true);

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
   * st: craft state + {spaceK, geom: {centre|null, sun, sunUp, sunR, quat, worldToBody, R}, orrery: {incl, nu}, refK}
   * cam: {tx, ty, tz, az, el, d, sx, sy, fov} (radians)
   */
  const frame = (st, cam) => {
    craft.update(st);
    const sk = st.spaceK ?? 0;
    const g = st.geom;
    const orr = !!st.orrery;
    orrery.visible = orr;
    holder.visible = !orr;
    holder.quaternion.identity();
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    camera.fov = cam.fov ?? 30;
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.near = (cam.d ?? 10) > 40 ? 0.3 : 0.05;
    camera.far = 20000;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    dome.position.copy(camera.position);
    domeU.uSpace.value = sk;
    domeU.uTime.value = st.clock ?? 0;
    domeU.uSunK.value = st.sunK ?? 1;
    bloom.strength = st.bloomK ?? 0.3;
    scene.background.set(COL.bg).lerp(cA.set('#000000'), sk);
    const planet = sk > 0.5 && g && g.centre && !orr;
    domeU.uRef.value = sk > 0.5 && !orr ? st.refK ?? 0 : 0;
    if (sk > 0.5 && g) {
      sunNow.copy(g.sun);
      domeU.uSunR.value = (g.sunR ?? 0.5) * (Math.PI / 180);
      domeU.uSunUp.value.copy(g.sunUp ?? new V3(0, 1, 0));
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
        planetLight.intensity = 0.9 * (Math.max(0, up.dot(sunNow)) * 0.6 + 0.15) * Math.min(1, (3 * g.R) / L);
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
      sunNow.set(0.3, 0.5, 1).normalize();
      domeU.uPlanet.value = 0;
      domeU.uSunR.value = 1e-4;
      const inc = (st.orrery.incl * Math.PI) / 180;
      soloOrb.rotation.set(0, 0, 0);
      soloOrb.rotateX(0);
      soloOrb.rotation.z = inc; // node line along z, the orbit tips toward +y on the +x side
      const p = soloOrb.userData.at(st.orrery.nu ?? 0);
      soloDot.position.copy(p);
      soloDot.updateMatrixWorld();
      const w = soloDot.getWorldPosition(new V3());
      latLine.geometry.setFromPoints([new V3(), w]);
      latLine.computeLineDistances();
    }
    domeU.uSun.value.copy(sunNow);
    // the Sun is brighter close in: the key light is tone-mapped, so only a little stronger (it reads as "harsher")
    sun.intensity = orr ? 0 : sk > 0.5 ? 3.4 * (st.sunGain ?? 1) : 2.4;
    sun.color.set(sk > 0.5 ? '#fffaf2' : '#fff8ef');
    hemi.intensity = sk > 0.5 ? (orr ? 0.1 : 0.05 * (st.hemiK ?? 1)) : 0.75;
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
  return {renderer, scene, camera, craft, holder, composer, gtao, sun, resize, frame, project, size, setQuality, orrery: {soloDot, sunBall}};
}
