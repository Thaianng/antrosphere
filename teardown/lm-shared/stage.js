// The LM's stage: Tranquility Base on 20-21 July 1969. A black sky with the Sun low in the east (10.65 deg at
// touchdown, 21.65 deg at lift-off, az 88.8: FACTS §7) and the Earth high in the west (59.4 deg, az 272), lit by the
// same Sun so its phase comes out right; the Moon itself ray-cast as a sphere under the camera with a crater field in
// five octaves, so the horizon curves away from 15 km up; the regolith plate (site.js) near the landing point. One
// light (the Sun) with soft VSM shadows, a weak fill from the sunlit ground. The LM turns about PIVOT at the origin;
// the ground moves. World frame: +x = west (the track), +y up, +z = north.
import * as THREE from 'three';
import {sanitizePass} from '../common/sanitize.js';
import {stabilize} from '../common/shadow.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {LM} from '../../scripts/crafts/apollo-lm.mjs';
import {buildCraft} from './lm.js';
import {buildSite} from './site.js';
import {RM, P as FP} from './flight.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const PIVOT = 3.4; // the LM turns about this height on its axis (near the centre of mass)
/** unit vector to azimuth A (deg from north, clockwise), elevation e (deg), in the world frame (x west, z north) */
export const dirAzEl = (A, e) => new V3(-Math.sin(A * D2R) * Math.cos(e * D2R), Math.sin(e * D2R), Math.cos(A * D2R) * Math.cos(e * D2R));
export const EARTH_DIR = dirAzEl(272, 59.4);

/** the LM's attitude: +y along the thrust, +z the windows; pitch p (rad from vertical, + leaning back toward -x),
 *  yawAround (pi = windows down), heading (rad, + = turned to the crew's left) */
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
export function attitude(f, out = new THREE.Quaternion()) {
  const p = f.pitch ?? 0;
  const Y = new V3(-Math.sin(p), Math.cos(p), 0);
  const zUp = new V3(Math.cos(p), Math.sin(p), 0);
  const ph = f.yawAround ?? 0;
  const Z = zUp.multiplyScalar(Math.cos(ph)).add(new V3(0, 0, Math.sin(ph))).normalize();
  const X = new V3().crossVectors(Y, Z).normalize();
  _m.makeBasis(X, Y, Z);
  out.setFromRotationMatrix(_m);
  _q.setFromAxisAngle(new V3(0, 1, 0), f.heading ?? 0);
  return out.premultiply(_q);
}
/** a point given in the LM's frame (y from the footpads), in the world (the pivot at the origin) */
export function lmPoint(f, x, y, z, q = attitude(f)) {
  return new V3(x, y - PIVOT, z).applyQuaternion(q);
}

const DOME_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `
  uniform float uH; uniform vec2 uOff; uniform vec3 uSun; uniform vec3 uEarth; uniform float uSunI; uniform float uStars; uniform float uPix; uniform float uStep;
  varying vec3 vD;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 h22(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 5; i++){ a += w * vn(p); p = p * 2.03 + 17.1; w *= 0.5; } return a; }
  const float RM = 1737400.0;
  // the slope (dh/dx, dh/dz) of one octave of craters with cell size S at ground point g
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
  void main(){
    vec3 d = normalize(vD);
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
      float fp = t * uPix; // metres per pixel here
      vec2 gr = vec2(0.0);
      float S = 6400.0;
      for (int o = 0; o < 6; o++){
        // an octave fades in only once its craters are ~8-16 px in radius: smaller, their sharp rims under the low Sun
        // alias and shimmer frame to frame while the camera sweeps over them
        float w = clamp((S * 0.18) / (fp * 8.0) - 1.0, 0.0, 1.0);
        // and only if a frame moves the ground by less than ~1/4 of a crater diameter: in the time-lapsed descent the small ones
        // jumped half their size each frame and read as flicker
        w *= clamp((S * 0.18) / (uStep * 1.2 + 1e-3) - 1.0, 0.0, 1.0);
        if (w > 0.0) gr += w * craters(g, S, float(o) * 7.3);
        S *= 0.26;
      }
      vec3 T1 = normalize(vec3(n0.y, -n0.x, 0.0));
      vec3 T2 = normalize(cross(T1, n0));
      vec3 n = normalize(n0 - gr.x * T1 - gr.y * T2);
      float kFine = clamp(700.0 / (uStep * 1.2 + 1e-3) - 1.0, 0.0, 1.0); // the 700 m mottling fades in the time-lapse too
      float alb = 0.085 * (0.8 + 0.4 * fbm(g / 9000.0)) * (0.85 + 0.3 * mix(0.5, fbm(g / 700.0 + 5.0), kFine));
      float mu0 = dot(n, uSun);
      float lam = max(mu0, 0.0);
      // a little flattening toward the limb (Lommel-Seeliger), and the ground's own bounce in the shadows
      float mu = max(dot(n, -d), 0.05);
      float ls = 2.0 * lam / (lam + mu + 1e-3) * max(dot(n0, uSun), 0.0) / max(dot(n0, uSun), 0.05);
      float shade = mix(lam, min(ls, 1.5) * 0.5, 0.3) + 0.012;
      col = vec3(1.0, 0.97, 0.93) * alb * uSunI * shade;
    } else {
      // black sky: the Sun, the Earth, a few faint stars
      float sd = acos(clamp(dot(d, uSun), -1.0, 1.0));
      col += vec3(1.0, 0.96, 0.9) * (smoothstep(0.0052, 0.0044, sd) * 60.0 + exp(-sd * 60.0) * 0.5 + exp(-sd * 9.0) * 0.06);
      float ed = acos(clamp(dot(d, uEarth), -1.0, 1.0));
      float ER = 0.01657;
      if (ed < ER){
        vec3 ux = normalize(cross(uEarth, vec3(0.0, 1.0, 0.0)));
        vec3 uy = cross(ux, uEarth);
        vec2 q = vec2(dot(d - uEarth, ux), dot(d - uEarth, uy)) / ER;
        float z = sqrt(max(0.0, 1.0 - dot(q, q)));
        vec3 nn = normalize(-uEarth * z + ux * q.x + uy * q.y);
        // the disc's normal faces us (-uEarth); lit by the Sun
        float lit = max(dot(nn, uSun), 0.0);
        float land = smoothstep(0.55, 0.62, fbm(q * 2.2 + 3.0));
        float cloud = smoothstep(0.5, 0.8, fbm(q * 4.0 + 11.0));
        vec3 surf = mix(vec3(0.03, 0.08, 0.2), vec3(0.16, 0.14, 0.08), land);
        surf = mix(surf, vec3(0.85), cloud);
        col = surf * uSunI * 0.35 * lit * smoothstep(1.0, 0.96, ed / ER);
      }
      vec3 sp = d * 380.0;
      vec3 id = floor(sp);
      float r = h31(id);
      if (r > 0.93){
        vec3 c0 = id + 0.5 + (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5) * 0.7;
        float dd = length(sp - c0);
        col += vec3(0.8, 0.85, 1.0) * exp(-dd * dd * 18.0) * pow((r - 0.93) / 0.07, 4.0) * uStars;
      }
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

export function createLMStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', logarithmicDepthBuffer: false});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 30000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.55;
  gtao.updateGtaoMaterial({radius: 0.5, distanceExponent: 1.4, thickness: 0.6, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.25, 0.3, 1.6);
  composer.addPass(sanitizePass()); // NaN/Inf guard: bloom would smear one bad pixel over the frame
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const SUN_I = 5.2;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(10000, 64, 32),
    new THREE.ShaderMaterial({
      vertexShader: DOME_VERT,
      fragmentShader: DOME_FRAG,
      uniforms: {
        uH: {value: 10},
        uOff: {value: new THREE.Vector2()},
        uSun: {value: dirAzEl(88.8, 10.65)},
        uEarth: {value: EARTH_DIR.clone()},
        uSunI: {value: SUN_I},
        uStars: {value: 0.06},
        uPix: {value: 0.0006},
        uStep: {value: 0},
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  dome.renderOrder = -10;
  dome.userData.noAO = true;
  dome.frustumCulled = false;
  scene.add(dome);
  {
    // environment for the metal and the foil: black sky, the Sun, the grey ground below
    const env = new THREE.Scene();
    env.background = new THREE.Color('#000000');
    const g = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({color: new THREE.Color('#6a655d').multiplyScalar(0.8), side: THREE.BackSide}));
    env.add(g);
    const s = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 8), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff4e2').multiplyScalar(12)}));
    s.position.copy(dirAzEl(88.8, 15)).multiplyScalar(25);
    env.add(s);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.02).texture;
    scene.environmentIntensity = 0.7;
    pm.dispose();
  }
  const sun = new THREE.DirectionalLight('#fff6ea', SUN_I);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 3;
  sun.shadow.blurSamples = 12;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.02;
  const sunDir = new V3();
  const aimSun = (cx, cy, cz, ext) => {
    const e = Math.min(120, Math.max(3, ext));
    Object.assign(sun.shadow.camera, {left: -e, right: e, top: e, bottom: -e, near: 1, far: Math.max(400, e * 10)});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(cx, cy, cz);
    sun.position.copy(sunDir).multiplyScalar(Math.max(200, e * 4)).add(sun.target.position);
    stabilize(sun);
  };
  scene.add(sun, sun.target);
  // the sunlit regolith lights the undersides (the LM's shadowed front is lit by the ground, not by the sky)
  const bounce = new THREE.HemisphereLight('#000000', '#8a847a', 0.55);
  scene.add(bounce);

  // ------------------------------------------------------------ the LM on its pivot; the site under it
  const craft = buildCraft();
  const pivot = new THREE.Group();
  pivot.add(craft.root);
  craft.root.position.y = -PIVOT;
  scene.add(pivot);
  const ground = new THREE.Group();
  scene.add(ground);
  const site = buildSite();
  ground.add(site.root);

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
  let aoAllowed = true;
  const q = new THREE.Quaternion();
  const frame = (st, cam) => {
    const f = st.flight;
    sunDir.copy(dirAzEl(88.8, f.sunEl ?? 10.65));
    const lift = f.seq === 'lift';
    attitude(f, q);
    pivot.quaternion.copy(q);
    // the descent stage: on the LM until lift-off, then left on the ground as the launch pad
    if (lift) {
      if (craft.desc.parent !== ground) ground.add(craft.desc);
      craft.desc.position.set(0, -FP.sink, f.latLand ?? 0);
      craft.desc.quaternion.setFromAxisAngle(new V3(0, 1, 0), FP.heading * D2R);
    } else if (craft.desc.parent !== craft.root) {
      craft.root.add(craft.desc);
      craft.desc.position.set(0, 0, 0);
      craft.desc.quaternion.identity();
    }
    pivot.updateMatrixWorld(true);
    // pad height for the probes: the footpads' height over the ground (the LM is near upright when it matters)
    f.padH = f.h;
    craft.update(st);
    const gy = -PIVOT - f.h;
    ground.position.set(-f.x, gy, -(f.lat ?? 0));
    site.update(f, st.clock ?? 0, f.x, f.lat ?? 0);
    // the plate only near the landing point (the dome's sphere does the rest)
    site.root.visible = Math.abs(f.x) < 3000 && f.h < 3000;
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    if (cam.roll) camera.rotateZ(cam.roll);
    if (cam.fov && camera.fov !== cam.fov) {
      camera.fov = cam.fov;
      camera.updateProjectionMatrix();
    } else if (!cam.fov && camera.fov !== 30) {
      camera.fov = 30;
      camera.updateProjectionMatrix();
    }
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    const du = dome.material.uniforms;
    du.uH.value = Math.max(1, camera.position.y - gy);
    du.uOff.value.set(f.x + camera.position.x, (f.lat ?? 0) + camera.position.z);
    du.uSun.value.copy(sunDir);
    du.uPix.value = ((camera.fov * D2R) / size.h) * 1.0;
    du.uStep.value = st.groundStep ?? 0;
    aimSun(cam.tx, cam.ty, cam.tz, st.shadowExt ?? 40);
    const sec = (st.section ?? 0) > 0.001;
    gtao.enabled = aoAllowed && st.ao !== false && !sec;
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
      sun.shadow.mapSize.set(shadow, shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };
  return {renderer, scene, camera, craft, site, ground, composer, gtao, sun, resize, frame, project, size, setQuality, LM};
}
