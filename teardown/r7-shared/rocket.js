// The R-7 for the teardown page: Antrosphere's builder (scripts/crafts/r7.mjs, PS-1 from sputnik.mjs) plus what only
// the page needs: per-part materials (ghosting), the section plane and four liquid levels (rocket frame, carried to
// world space every frame), frost on the LOX sections, LOX vapour pouring off the vents on the pad, the igniters'
// sparks and the 32 small torches of the preliminary stage, a ray-marched plume per block with vernier flames, the
// chambers' glow; and the poses: turbopumps, verniers and rudders on the steering, the strap-ons peeling away (the
// Korolev cross), the cap jettisoned and PS-1 pushed out with its antennas springing open. update(s) poses everything.
import * as THREE from 'three';
import {buildR7, MAT, R7, soC, soR, coreR} from '../../scripts/crafts/r7.mjs';
import {plume} from '../titan-shared/exhaust.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const PARTS_ALL = ['hull', 'nose', 'ps', 'gyro', 'lox', 'ker', 'eng', 'side'];
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

/** the fraction of a lathed tank's volume below height y, tabulated; returns level(f) -> y */
function levelOf(profile) {
  const ys = profile.map((p) => p[1]);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const rAt = (y) => {
    for (let i = 0; i < profile.length - 1; i++) {
      const [ra, ya] = profile[i];
      const [rb, yb] = profile[i + 1];
      if ((y >= ya && y <= yb) || (y <= ya && y >= yb)) return ra + ((rb - ra) * (y - ya)) / (yb - ya || 1);
    }
    return 0;
  };
  const n = 300;
  const tab = [[y0, 0]];
  let acc = 0;
  for (let i = 1; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    const r = rAt(y - (y1 - y0) / (2 * n));
    acc += Math.PI * r * r * ((y1 - y0) / n);
    tab.push([y, acc]);
  }
  for (const t of tab) t[1] /= acc;
  return (f) => {
    if (f <= 0) return y0 - 0.01;
    let i = 0;
    while (i < tab.length - 2 && tab[i + 1][1] < f) i++;
    const [ya, fa] = tab[i];
    const [yb, fb] = tab[i + 1];
    return ya + ((yb - ya) * (f - fa)) / Math.max(1e-9, fb - fa);
  };
}

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const seeded = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
const frostTexture = () =>
  canvasTex(512, 256, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 512, 256);
    const rnd = seeded(7);
    for (let i = 0; i < 12000; i++) {
      const x = rnd() * 512;
      const y = rnd() * 256;
      const edge = Math.min(y, 256 - y) / 40;
      const a = Math.min(1, edge) * (0.3 + 0.6 * rnd());
      g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      g.fillRect(x, y, 1 + rnd() * 3, 1 + rnd() * 2);
    }
    for (let i = 0; i < 140; i++) {
      const x = rnd() * 512;
      const y = 20 + rnd() * 160;
      const L = 30 + rnd() * 100;
      const gr = g.createLinearGradient(0, y, 0, y + L);
      gr.addColorStop(0, 'rgba(255,255,255,.6)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(x, y, 1.5 + rnd() * 2, L);
    }
  }, false);
const paintTexture = () =>
  canvasTex(1024, 512, (g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 1024, 512);
    const rnd = seeded(11);
    for (let i = 0; i < 2400; i++) {
      const x = rnd() * 1024;
      const y = rnd() * 512;
      const r = 6 + rnd() * 28;
      const v = 0.88 + rnd() * 0.14;
      g.fillStyle = `rgba(${(255 * v) | 0},${(255 * v) | 0},${(255 * v * 0.99) | 0},.14)`;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
    // panel seams and rivet lines
    for (let i = 0; i < 24; i++) {
      g.fillStyle = 'rgba(70,72,70,.12)';
      g.fillRect((i / 24) * 1024, 0, 2, 512);
    }
    for (let i = 0; i < 14; i++) {
      g.fillStyle = 'rgba(70,72,70,.08)';
      g.fillRect(0, (i / 14) * 512, 1024, 1.5);
    }
  });

// ------------------------------------------------------------ a cheap flame: an open cone, additive, flickering
const TORCH_VERT = /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uT; uniform float uSeed;
  void main(){ vUv = uv; vec3 p = position;
    float a = 1.0 - uv.y;
    p.xz *= 1.0 + 0.12 * a * sin(p.y * 6.0 + uT * 29.0 + uSeed) * sin(uT * 17.0 + uSeed * 2.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv; }`;
const TORCH_FRAG = /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uK; uniform float uT; uniform float uSeed;
  uniform vec3 uHot; uniform vec3 uCol; uniform float uPow;
  void main(){ float a = clamp(1.0 - vUv.y, 0.0, 1.0);
    vec3 nn = vN / max(length(vN), 1e-5); vec3 vv = vV / max(length(vV), 1e-5);
    float rim = pow(clamp(abs(dot(nn, vv)), 0.0, 1.0), 1.6);
    float fl = 0.8 + 0.2 * sin(uT * 41.0 + uSeed * 7.0 + a * 9.0);
    float i = rim * pow(max(1.0 - a, 0.0), uPow) * fl * uK;
    vec3 c = mix(uHot, uCol, smoothstep(0.0, 0.6, a));
    gl_FragColor = vec4(max(c * i, vec3(0.0)), 0.0); }`;
function torch({r0, r1, len, hot = '#fff1c8', col = '#ff7a24', pow = 1.4, seed = 0}) {
  const geo = new THREE.CylinderGeometry(r0, r1, len, 18, 6, true).translate(0, -len / 2, 0);
  const mat = new THREE.ShaderMaterial({
    vertexShader: TORCH_VERT,
    fragmentShader: TORCH_FRAG,
    uniforms: {uK: {value: 0}, uT: {value: 0}, uSeed: {value: seed}, uHot: {value: new THREE.Color(hot).multiplyScalar(2.2)}, uCol: {value: new THREE.Color(col).multiplyScalar(1.4)}, uPow: {value: pow}},
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    toneMapped: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 6;
  m.userData.noAO = true;
  m.userData.set = (k, t, s = 1) => {
    m.visible = k > 0.003;
    mat.uniforms.uK.value = k;
    mat.uniforms.uT.value = t;
    m.scale.set(1, s, 1);
  };
  return m;
}

// ------------------------------------------------------------ LOX vapour: soft puffs falling off the vents (cold O2 sinks)
const VAP_VERT = /* glsl */ `attribute vec4 aP; attribute vec2 aL; varying vec2 vUv; varying vec2 vL;
  void main(){ vUv = uv; vL = aL; vec4 mv = modelViewMatrix * vec4(aP.xyz, 1.0); float a = aL.y * 6.2832;
    mv.xy += mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy * aP.w * 2.0; gl_Position = projectionMatrix * mv; }`;
const VAP_FRAG = /* glsl */ `varying vec2 vUv; varying vec2 vL; uniform vec3 uCol;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main(){ vec2 p = vUv * 2.0 - 1.0; float n = n2(p * 3.0 + vL.y * 40.0) * 0.6 + n2(p * 7.0 + vL.y * 13.0) * 0.4;
    float d = length(p) + (n - 0.5) * 0.55; float a = (1.0 - smoothstep(0.2, 1.0, d)) * vL.x; if (a < 0.004) discard;
    gl_FragColor = vec4(uCol * a, a); }`;
function vapour(vents) {
  const N = 260;
  const geo = new THREE.InstancedBufferGeometry();
  const q = new THREE.PlaneGeometry(1, 1);
  geo.index = q.index;
  geo.attributes.position = q.attributes.position;
  geo.attributes.uv = q.attributes.uv;
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  const aL = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
  aP.setUsage(THREE.DynamicDrawUsage);
  aL.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aP', aP);
  geo.setAttribute('aL', aL);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VAP_VERT,
    fragmentShader: VAP_FRAG,
    uniforms: {uCol: {value: new THREE.Color('#c9d4de')}},
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.userData.noAO = true;
  const r = (i, k) => {
    const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const LIFE = 7;
  const update = (t, k) => {
    let n = 0;
    mesh.visible = k > 0.01;
    if (!mesh.visible) return;
    for (let i = 0; i < N; i++) {
      const v = vents[i % vents.length];
      const age = (((t + r(i, 1) * LIFE) % LIFE) + LIFE) % LIFE;
      const u = age / LIFE;
      // out of the vent sideways, then sinking and spreading
      const out = v.out.clone().multiplyScalar(0.6 + 1.6 * Math.sqrt(age) * (0.6 + r(i, 2) * 0.6));
      const x = v.p.x + out.x + (r(i, 3) - 0.5) * age * 0.5;
      const z = v.p.z + out.z + (r(i, 4) - 0.5) * age * 0.5;
      const y = v.p.y - 0.25 * age * age * (0.5 + r(i, 5)) - age * 0.3;
      const rad = 0.25 + 0.55 * Math.sqrt(age) * (0.7 + r(i, 6) * 0.6);
      const a = k * Math.min(1, age / 0.5) * (1 - u) ** 1.4 * 0.32 * v.w;
      aP.setXYZW(n, x, y, z, rad);
      aL.setXY(n, a, r(i, 7));
      n++;
    }
    geo.instanceCount = n;
    aP.needsUpdate = true;
    aL.needsUpdate = true;
  };
  return {mesh, update, material: mat};
}

export function buildRocket() {
  const M = MAT();
  M.paint.map = paintTexture();
  M.nozzleIn.emissive = new THREE.Color('#ff7a2a');
  M.nozzleIn.emissiveIntensity = 0;
  const r7 = buildR7({mat: M});
  const {root, groups: G, boosters, engines, tanks, anchors, cap, ps} = r7;

  // ------------------------------------------------------------ the cap turns about its own middle when it flies off
  const capPivot = new THREE.Group();
  const capY = R7.nose.split + 0.3;
  capPivot.position.set(0, capY, 0);
  G.nose.add(capPivot);
  cap.position.set(0, -capY, 0);
  capPivot.add(cap);

  // ------------------------------------------------------------ frost on the LOX sections (core and strap-ons)
  const frostTex = frostTexture();
  const frostMat = new THREE.MeshStandardMaterial({color: '#f4f7f8', roughness: 0.95, alphaMap: frostTex, transparent: true, opacity: 1, depthWrite: false});
  const frosts = [];
  {
    const ys = [];
    for (let i = 0; i <= 40; i++) ys.push(R7.core.lox.y0 + 0.1 + ((R7.core.lox.y1 - R7.core.lox.y0 - 0.2) * i) / 40);
    const g = new THREE.LatheGeometry(ys.map((y) => new THREE.Vector2(coreR(y) + 0.006, y)), 128, Math.PI);
    const m = new THREE.Mesh(g, frostMat);
    m.name = 'Frost on the core LOX tank';
    G.hull.add(m);
    frosts.push(m);
    const S = R7.so.lox;
    for (const b of boosters) {
      const ys2 = [];
      for (let i = 0; i <= 30; i++) ys2.push(S.y0 + 0.1 + ((S.y1 - S.y0 - 0.2) * i) / 30);
      const geo = new THREE.LatheGeometry(ys2.map((y) => new THREE.Vector2(soR(y) + 0.006, y)), 96, Math.PI);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + soC(p.getY(i)));
      geo.computeVertexNormals();
      const fm = new THREE.Mesh(geo, frostMat);
      fm.name = 'Frost on a strap-on LOX tank';
      b.body.add(fm);
      frosts.push(fm);
    }
  }
  // the LOX vents: one on the core, one near the top of each strap-on's LOX tank
  const vents = [{p: new V3(-1.2, 23.4, -0.6), out: new V3(-0.8, 0, -0.4), w: 1}];
  for (let b = 0; b < 4; b++) {
    const a = b * 90 * D2R;
    const ux = Math.cos(a);
    const uz = Math.sin(a);
    const r = soC(15.4) + soR(15.4);
    vents.push({p: new V3(ux * r, 15.4, uz * r), out: new V3(ux, 0, uz), w: 1});
    const r2 = soC(10) + soR(10);
    vents.push({p: new V3(ux * r2, 10, uz * r2), out: new V3(ux, 0, uz), w: 0.6});
  }
  const vap = vapour(vents);
  root.add(vap.mesh);

  // ------------------------------------------------------------ flames
  // the main plume of each block: one volume over its 4-chamber cluster (the jets merge within a metre)
  const mkPlume = (seed) => plume({r0: 0.82, r1: 2.3, len: 26, core: '#fff6df', mid: '#ffbd5a', edge: '#ff6a1c', diam: 0.35, dense: 1.6, sheath: 1.0, flow: 38, seed, hot: 3.0, warm: 1.1, flat: 0.5, coreW: 1.15});
  const corePlume = mkPlume(1);
  G.eng.add(corePlume);
  const soPlumes = boosters.map((b, i) => {
    const p = mkPlume(2 + i);
    p.position.set(b.cx, 0, 0);
    b.body.add(p);
    return p;
  });
  // per chamber: the preliminary stage's small torch and the igniter's sparks; the verniers' flames
  const chamberTorches = [];
  const igniters = [];
  const addChamberFire = (parent, x, z, vern, seed) => {
    const t = torch(vern ? {r0: 0.13, r1: 0.3, len: 1.6, seed, col: '#ff5a14', pow: 1.1} : {r0: 0.3, r1: 0.7, len: 3.4, seed, col: '#ff5a14', pow: 1.1});
    t.position.set(x, 0, z);
    parent.add(t);
    chamberTorches.push(t);
    const s = torch({r0: vern ? 0.05 : 0.08, r1: vern ? 0.12 : 0.2, len: vern ? 0.5 : 0.8, seed: seed + 50, hot: '#ffffff', col: '#ffd27a', pow: 2.2});
    s.position.set(x, 0.12, z);
    parent.add(s);
    igniters.push(s);
  };
  let sd = 0;
  for (const c of engines.core.mains) addChamberFire(G.eng, c.position.x, c.position.z, false, sd++);
  for (const b of boosters) for (const c of b.mains) addChamberFire(b.body, c.position.x, c.position.z, false, sd++);
  const vernFlames = [];
  const vernList = [...engines.core.verns, ...boosters.flatMap((b) => b.verns)];
  for (const v of vernList) {
    addChamberFire(v, 0, 0, true, sd++);
    const f = torch({r0: 0.15, r1: 0.6, len: 5, seed: sd++, hot: '#fff6df', col: '#ffa040', pow: 1.3});
    f.position.y = -0.7;
    v.add(f);
    vernFlames.push(f);
  }
  // the chamber torches of the verniers sit at the vernier's exit (the chamber was built 0.7 below its gimbal)
  for (const v of vernList) for (const o of v.children) if (o.userData.set && o !== vernFlames.find((f) => f.parent === v)) o.position.y = -0.7 + (o.position.y > 0.05 ? 0.12 : 0);
  const flameLight = new THREE.PointLight('#ffb468', 0, 0, 2);
  flameLight.position.set(0, -6, 0);
  root.add(flameLight);

  // ------------------------------------------------------------ per-part materials (ghosting), clipping
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const sectionLocal = new THREE.Plane(new V3(0, 0, -1), 0);
  const LV = {
    coreLox: {meshes: [tanks.coreLox.liquid], key: 'fillCoreLox'},
    coreKer: {meshes: [tanks.coreKer.liquid], key: 'fillCoreKer'},
    soLox: {meshes: tanks.soLox.liquid, key: 'fillSoLox'},
    soKer: {meshes: tanks.soKer.liquid, key: 'fillSoKer'},
  };
  for (const v of Object.values(LV)) {
    v.level = levelOf(v.meshes[0].userData.profile);
    v.plane = new THREE.Plane(new V3(0, -1, 0), 0);
    v.mat = null;
  }
  const SKIP = new Set([frostMat]);
  const allMats = new Set();
  const liqOf = new Map();
  for (const [k, g] of Object.entries(G)) {
    const map = new Map();
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial || SKIP.has(o.material)) return;
      const m = o.material;
      if (!map.has(m)) {
        const c = m.clone();
        if (c.side !== THREE.BackSide) c.side = THREE.DoubleSide;
        c.userData.base = {opacity: m.opacity, transparent: m.transparent};
        map.set(m, c);
      }
      o.material = map.get(m);
    });
    g.userData.mats = [...map.values()];
    for (const m of map.values()) allMats.add(m);
  }
  for (const [k, v] of Object.entries(LV)) for (const m of v.meshes) liqOf.set(m.material, k);
  const chamberMats = [...allMats].filter((m) => m.name === M.nozzleIn.name);
  const psMats = G.ps.userData.mats;

  // ------------------------------------------------------------ separation poses
  /** a strap-on's pose ts seconds after separation: tail swings out on the residual thrust while the ball is still
   *  seated, then the ball lets go, the nose vent kicks the nose out and the block tumbles away and drops behind as the
   *  core keeps accelerating [E: FACTS 3b gives the mechanism, not the rates] */
  const sepPose = (ts, b) => {
    if (ts <= 0) return {r: 0, y: 0, a: 0, s: 0};
    const j = 1 + 0.12 * Math.sin(b * 2.1 + 0.4); // a little spread between the four
    const tA = 0.5;
    let a;
    if (ts < tA) a = 8 * (ts / tA) ** 2;
    else {
      const u = ts - tA;
      a = u < 0.8 ? 8 + 32 * u - 55 * u * u : 8 + 32 * 0.8 - 55 * 0.64 + (32 - 110 * 0.8) * (u - 0.8);
    }
    const u = Math.max(0, ts - tA);
    const r = 3.2 * j * (u - 0.4 * (1 - Math.exp(-u / 0.4))) + 0.3 * smooth(ts / tA);
    const ay = 15.2; // the core's acceleration just after separation (941 kN on ~62 t)
    const y = -0.5 * ay * Math.max(0, ts - 0.25) ** 2 * j;
    return {r, y, a: a * j, s: 0};
  };

  const mat4 = new THREE.Matrix4();
  const tmpN = new THREE.Matrix3();
  function update(s) {
    const f = s.flight;
    const clock = s.clock ?? 0;
    const h = f.h ?? 0;
    // ---------------- flames
    const widen = 1 + 3 * THREE.MathUtils.smoothstep(h, 8000, 90000);
    // a thin vacuum plume is broad but faint: less light per unit of width as it spreads
    const dim = 1 - 0.55 * THREE.MathUtils.smoothstep(h, 15000, 120000);
    const longer = 1 + 1.2 * THREE.MathUtils.smoothstep(h, 8000, 60000);
    corePlume.userData.set(f.kCore * dim, widen, clock);
    corePlume.scale.y *= longer;
    soPlumes.forEach((p, i) => {
      p.userData.set(f.kSo[i] * dim, widen, clock + i * 0.37);
      p.scale.y *= longer;
    });
    const pre = f.pre;
    const ign = f.igniter;
    chamberTorches.forEach((t, i) => t.userData.set(0.3 * pre * (0.75 + 0.25 * Math.sin(i * 1.7)), clock + i * 0.13, 0.8 + 0.4 * pre));
    igniters.forEach((t, i) => t.userData.set(ign * (0.6 + 0.4 * Math.abs(Math.sin(clock * 23 + i))), clock + i * 0.31));
    const nCore = engines.core.verns.length;
    vernFlames.forEach((fl, i) => {
      const k = i < nCore ? f.kCore : f.kSo[Math.floor((i - nCore) / 2)];
      fl.userData.set(k * 0.9, clock + i * 0.21, 1 + 1.5 * THREE.MathUtils.smoothstep(h, 8000, 60000));
    });
    const kAll = Math.max(f.kCore, ...f.kSo);
    for (const m of chamberMats) m.emissiveIntensity = 1.1 * Math.max(kAll, pre * 0.35);
    flameLight.intensity = 9000 * Math.max(kAll, pre * 0.06) * (1 - THREE.MathUtils.smoothstep(h, 300, 3000));
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    // ---------------- turbopumps: ~138 rev/s for real; a readable 3 rev/s on screen
    const spin = (k, i) => 2 * Math.PI * 3 * clock * (k > 0.05 ? 1 : 0) + i;
    engines.core.rotor.rotation.x = spin(f.kCore, 0);
    boosters.forEach((b, i) => (b.rotor.rotation.x = spin(f.kSo[i], i)));
    // ---------------- verniers and rudders on the steering
    const st = f.steer;
    engines.core.verns.forEach((v, i) => (v.rotation.x = st.core[i] * D2R));
    boosters.forEach((b, i) => {
      b.verns.forEach((v, j) => (v.rotation.x = st.so[i][j] * D2R));
      b.rudder.rotation.x = st.rudder[i] * D2R;
    });
    // ---------------- frost and vapour: on the pad, gone in the first half minute of flight
    const frostK = 1 - THREE.MathUtils.smoothstep(f.t, 4, 45);
    frostMat.opacity = frostK;
    for (const fm of frosts) fm.visible = frostK > 0.01 && (s.explode ?? 0) < 0.5;
    vap.update(clock, (1 - smooth((f.t + 1) / 3)) * (1 - (s.section ?? 0) * 0.7) * (1 - (s.explode ?? 0)));
    // ---------------- strap-ons: exploded (spread out on the ground) or separating in flight
    const ex = s.explode ?? 0;
    boosters.forEach((b, i) => {
      const p = sepPose(f.sepT, i);
      b.pivot.position.set(R7.ball.r + p.r + ex * 3.4, R7.ball.y + p.y, 0);
      b.pivot.rotation.z = p.a * D2R;
      b.yaw.visible = f.sepT < 14;
    });
    // ---------------- the nose: cap off, PS-1 out (or lifted for the exploded view)
    const pt = f.psT;
    const capT = Math.max(0, pt);
    capPivot.position.set(0.7 * capT, capY + 2.6 * capT + ex * 1.6, 0.25 * capT);
    capPivot.rotation.set(0.15 * capT, 0, -0.55 * capT);
    const outT = Math.max(0, pt - 0.25);
    ps.root.position.set(0, R7.psY + 1.5 * outT + ex * 0.9, 0);
    ps.root.rotation.set(0, 0.25 * outT, 0.04 * outT);
    ps.fold(1 - smooth((pt - 0.55) / 0.6));
    ps.groups.inside.userData.fan.rotation.y = clock * 8;
    G.gyro.position.y = ex * 0.5;
    // ---------------- planes in world space
    root.updateMatrixWorld(true);
    mat4.copy(root.matrixWorld);
    tmpN.getNormalMatrix(mat4);
    const sec = s.section ?? 0;
    sectionLocal.constant = sec > 0.001 ? 4.2 - sec * 4.2 : 1e6;
    section.copy(sectionLocal).applyMatrix4(mat4, tmpN);
    for (const v of Object.values(LV)) {
      const fill = f[v.key];
      v.plane.set(new V3(0, -1, 0), v.level(fill)).applyMatrix4(mat4, tmpN);
      for (const m of v.meshes) m.visible = fill > 0.002 && (v.key.startsWith('fillSo') ? f.attached && ex < 0.02 : true);
    }
    const cut = sec > 0.001;
    for (const m of allMats) {
      const lk = liqOf.get(m);
      m.clippingPlanes = lk ? (cut ? [section, LV[lk].plane] : [LV[lk].plane]) : cut ? [section] : null;
    }
    frostMat.clippingPlanes = cut ? [section] : null;
    // PS-1 in orbit is never cut (the page cuts it only while it is inside the nose)
    if (pt > 0) for (const m of psMats) if (!liqOf.get(m)) m.clippingPlanes = null;
    // ---------------- isolate: everything but the focused part fades
    const fk = s.focusK ?? 0;
    const near = {ps: ['ps'], gyro: ['gyro'], lox: ['lox'], ker: ['ker'], eng: ['eng'], side: ['side']};
    for (const [k, g] of Object.entries(G)) {
      const keep = s.focus ? (near[s.focus] ?? []).includes(k) : true;
      const ghost = !keep ? fk : 0;
      for (const m of g.userData.mats) {
        const b = m.userData.base;
        if (ghost > 0.001) {
          m.transparent = true;
          m.opacity = b.opacity * (1 - 0.9 * ghost);
          m.depthWrite = ghost < 0.5;
        } else {
          m.transparent = b.transparent;
          m.opacity = b.opacity;
          m.depthWrite = !b.transparent;
        }
      }
    }
  }
  return {root, groups: G, anchors, boosters, update, section, tanks, materials: M, flames: {corePlume, soPlumes}, ps, capPivot, sepPose};
}
