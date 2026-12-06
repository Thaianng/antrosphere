// The LM for the teardown page: the builder in scripts/crafts/apollo-lm.mjs plus what only the page needs: per-part
// materials (ghosting), a quarter cut (two clip planes, intersected: the aft-left quarter comes away, deeper on the
// ascent stage so the cabin opens), liquids rebuilt to their level every frame, a crinkle map on the Kapton, the
// nearly invisible vacuum plumes of the DPS and APS, RCS puffs, the contact probes bending as the pads come down,
// and the staging: the ascent stage lifting off its descent stage. update(s) poses everything.
import * as THREE from 'three';
import {buildLM, LM, LM_MAT} from '../../scripts/crafts/apollo-lm.mjs';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const GROUPS_CUT = {desc: 0, tanks: 0, dps: 0, bays: null, gear: null, asc: 1.1, cabin: 1.1, aps: 0, rcs: null};

/** the fraction of a lathed tank's volume below height y, tabulated; returns level(f) -> y */
export function levelOf(profile) {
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
  const n = 200;
  const tab = [[y0, 0]];
  let acc = 0;
  for (let i = 1; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    const r = rAt(y - (y1 - y0) / (2 * n));
    acc += Math.PI * r * r * ((y1 - y0) / n);
    tab.push([y, acc]);
  }
  for (const t of tab) t[1] /= acc;
  const level = (f) => {
    if (f <= 0) return y0;
    let i = 0;
    while (i < tab.length - 2 && tab[i + 1][1] < f) i++;
    const [ya, fa] = tab[i];
    const [yb, fb] = tab[i + 1];
    return ya + ((yb - ya) * (f - fa)) / Math.max(1e-9, fb - fa);
  };
  return {level, rAt, y0, y1};
}

const seeded = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
/** crumpled foil: a normal map of random facets */
function crinkleMap() {
  const N = 512;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(128,128,255)';
  g.fillRect(0, 0, N, N);
  const rnd = seeded(5);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * N;
    const y = rnd() * N;
    const r = 6 + rnd() * 26;
    const nx = (rnd() - 0.5) * 1.5;
    const ny = (rnd() - 0.5) * 1.5;
    const nz = Math.sqrt(Math.max(0.1, 1 - nx * nx - ny * ny));
    g.fillStyle = `rgba(${(128 + nx * 127) | 0},${(128 + ny * 127) | 0},${(128 + nz * 127) | 0},.55)`;
    g.beginPath();
    const k = 3 + Math.floor(rnd() * 3);
    for (let j = 0; j < k; j++) {
      const a = (j / k) * Math.PI * 2 + rnd() * 0.8;
      const rr = r * (0.6 + rnd() * 0.6);
      j ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

function mottleMap() {
  const N = 512;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(205,205,205)';
  g.fillRect(0, 0, N, N);
  const rnd = seeded(17);
  for (let i = 0; i < 1400; i++) {
    const x = rnd() * N;
    const y = rnd() * N;
    const r = 5 + rnd() * 22;
    const v = (150 + rnd() * 105) | 0;
    g.fillStyle = `rgba(${v},${v},${v},.5)`;
    g.beginPath();
    const k = 3 + Math.floor(rnd() * 3);
    for (let j = 0; j < k; j++) {
      const a = (j / k) * Math.PI * 2 + rnd() * 0.8;
      const rr = r * (0.6 + rnd() * 0.6);
      j ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.5, 1.5);
  return t;
}

// ------------------------------------------------------------ a faint flame: an open cone, additive
const TORCH_VERT = /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uT; uniform float uSeed;
  void main(){ vUv = uv; vec3 p = position;
    float a = 1.0 - uv.y;
    p.xz *= 1.0 + 0.06 * a * sin(p.y * 6.0 + uT * 29.0 + uSeed) * sin(uT * 17.0 + uSeed * 2.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv; }`;
const TORCH_FRAG = /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uK; uniform float uT; uniform float uSeed;
  uniform vec3 uHot; uniform vec3 uCol; uniform float uPow;
  void main(){ float a = clamp(1.0 - vUv.y, 0.0, 1.0);
    vec3 nn = vN / max(length(vN), 1e-5); vec3 vv = vV / max(length(vV), 1e-5);
    float rim = pow(clamp(abs(dot(nn, vv)), 0.0, 1.0), 1.6);
    float fl = 0.85 + 0.15 * sin(uT * 41.0 + uSeed * 7.0 + a * 9.0);
    float i = rim * pow(max(1.0 - a, 0.0), uPow) * fl * uK;
    vec3 c = mix(uHot, uCol, smoothstep(0.0, 0.6, a));
    gl_FragColor = vec4(max(c * i, vec3(0.0)), 0.0); }`;
function torch({r0, r1, len, hot = '#fff1c8', col = '#ff9a4a', pow = 1.4, seed = 0}) {
  const geo = new THREE.CylinderGeometry(r0, r1, len, 24, 6, true).translate(0, -len / 2, 0);
  const mat = new THREE.ShaderMaterial({
    vertexShader: TORCH_VERT,
    fragmentShader: TORCH_FRAG,
    uniforms: {uK: {value: 0}, uT: {value: 0}, uSeed: {value: seed}, uHot: {value: new THREE.Color(hot).multiplyScalar(1.6)}, uCol: {value: new THREE.Color(col)}, uPow: {value: pow}},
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

export function buildCraft() {
  const M = LM_MAT();
  const crinkle = crinkleMap();
  // crumpled Kapton: brightness and roughness vary facet by facet (a colour map, not a normal map: the flat blanket
  // panels carry no tangents and a normal map turned them into glitter)
  const mottle = mottleMap();
  for (const k of ['foil', 'foilDark']) {
    M[k].map = mottle;
    M[k].roughnessMap = mottle;
    M[k].roughness = 0.75;
    M[k].metalness = 0.45;
  }
  void crinkle;
  M.tankIn.color.set('#c4c9cd');
  M.nozzleIn.emissive = new THREE.Color('#ff8a3a');
  M.tankIn.color.set('#c4c9cd');
  M.nozzleIn.emissiveIntensity = 0;
  const lm = buildLM({mat: M});
  const {root, desc, asc, groups: G, anchors, tanks, probes, dpsBell, apsBell, rcs} = lm;
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // ------------------------------------------------------------ flames: hypergolic exhaust in vacuum is all but invisible
  const dpsFlame = torch({r0: 0.6, r1: 2.6, len: 9, hot: '#ffe2b0', col: '#ff9348', pow: 1.6, seed: 1});
  dpsFlame.position.y = LM.dps.exit - LM.dps.gimbal + 0.02;
  dpsBell.add(dpsFlame);
  const apsFlame = torch({r0: 0.34, r1: 1.6, len: 6, hot: '#ffe2b0', col: '#ff9348', pow: 1.6, seed: 2});
  apsFlame.position.y = -(LM.aps.top - LM.aps.exit) + 0.02;
  apsBell.add(apsFlame);
  // the APS blast between the stages at ignition: exhaust off the deflector, venting out sideways
  const blast = torch({r0: 0.6, r1: 3.2, len: 0.5, hot: '#fff3dc', col: '#ffb060', pow: 1.0, seed: 3});
  blast.rotation.x = Math.PI;
  blast.position.y = LM.IF + 0.05;
  desc.add(blast);
  const puffs = [];
  rcs.forEach((q, qi) =>
    q.userData.jets.forEach((j, ji) => {
      const p = torch({r0: 0.02, r1: 0.25, len: 0.8, hot: '#ffffff', col: '#cfd8e6', pow: 2.0, seed: 10 + qi * 4 + ji});
      p.position.y = -0.09;
      j.add(p);
      puffs.push({p, up: ji === 0, down: ji === 1, q: qi});
    }),
  );

  // ------------------------------------------------------------ liquids: rebuilt to the level every frame
  const LQ = [];
  for (const [k, list] of Object.entries(tanks))
    for (const mesh of list) {
      const prof = mesh.userData.profile;
      const L = levelOf(prof);
      LQ.push({k, mesh, prof, L, last: -1});
    }
  const latheTo = (q, y) => {
    const pts = [];
    for (let i = 0; i < q.prof.length; i++) {
      const [r, yy] = q.prof[i];
      if (yy >= y) break;
      pts.push(new THREE.Vector2(Math.max(0, r - 0.006), yy));
    }
    pts.push(new THREE.Vector2(Math.max(0, q.L.rAt(y) - 0.006), y), new THREE.Vector2(0, y));
    if (pts.length < 3) pts.unshift(new THREE.Vector2(0, q.L.y0));
    return new THREE.LatheGeometry(pts, 40);
  };

  // ------------------------------------------------------------ per-group materials (ghosting), the quarter cut
  const planes = {};
  const local = {};
  for (const [k, z0] of Object.entries(GROUPS_CUT)) {
    if (z0 === null) continue;
    local[k] = [new THREE.Plane(new V3(-1, 0, 0), 1e6), new THREE.Plane(new V3(0, 0, 1), 1e6)];
    planes[k] = [new THREE.Plane(), new THREE.Plane()];
  }
  const allMats = new Set();
  for (const [k, g] of Object.entries(G)) {
    const map = new Map();
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      // a mesh belongs to the innermost group listed in G (traverse visits nested groups' meshes too)
      let p = o.parent;
      while (p && !Object.values(G).includes(p)) p = p.parent;
      if (p !== g) return;
      const m = o.material;
      if (!map.has(m)) {
        const c = m.clone();
        if (c.side !== THREE.BackSide) c.side = THREE.DoubleSide;
        c.userData.base = {opacity: m.opacity, transparent: m.transparent};
        c.clipIntersection = true;
        map.set(m, c);
      }
      o.material = map.get(m);
    });
    g.userData.mats = [...map.values()];
    for (const m of map.values()) allMats.add(m);
  }
  // a work light in the cabin while it is cut open (illustration: the real cabin is lit through its windows)
  const cabLight = new THREE.PointLight('#fff1dc', 0, 3.2, 1.5);
  cabLight.position.set(0.3, LM.cabin.y + 0.3, LM.cabin.z0 + 0.6);
  asc.add(cabLight);
  const chamberMats = [...allMats].filter((m) => m.name === M.nozzleIn.name);

  const mat4 = new THREE.Matrix4();
  const tmpN = new THREE.Matrix3();
  const nearOf = {dps: ['dps'], tanks: ['tanks'], gear: ['gear'], cabin: ['cabin'], aps: ['aps'], rcs: ['rcs'], bays: ['bays']};
  function update(s) {
    const f = s.flight;
    const clock = s.clock ?? 0;
    // ---------------- flames
    dpsBell.rotation.set(0, 0, 0);
    dpsFlame.userData.set(f.kDps * 0.12, clock, 0.8 + 0.5 * f.kDps);
    apsFlame.userData.set(f.kAps * 0.16, clock, 1);
    const ign = f.seq === 'lift' && f.t >= 0 ? Math.exp(-f.t / 0.35) : 0;
    blast.userData.set(ign * 1.4, clock, 1);
    for (const m of chamberMats) m.emissiveIntensity = 0.5 * Math.max(f.kDps, f.kAps);
    puffs.forEach((u, i) => {
      const on = f.rcs > 0 && (u.up ? i % 3 === 0 : u.down ? i % 3 === 1 : false);
      const k = on ? 0.55 * (0.6 + 0.4 * Math.abs(Math.sin(clock * 9 + i))) * (Math.sin(clock * 4.3 + u.q * 1.7) > -0.2 ? 1 : 0) : 0;
      u.p.userData.set(k, clock + i, 1);
    });
    // ---------------- probes: hang until the tips touch, then fold back as the pads come down
    const hp = f.padH ?? 10;
    for (const p of probes) {
      const [ux, uz] = p.userData.out;
      const c = Math.min(1, Math.max(0, (hp + 0.06) / LM.probe));
      const a = f.landed || hp < LM.probe ? Math.acos(c) : 0;
      p.quaternion.setFromAxisAngle(new V3(-uz, 0, ux), Math.min(a, 88 * D2R));
    }
    // ---------------- the ascent stage: exploded (lifted) or flying (the stage frame moves it, see stage.js)
    asc.position.y = (s.explode ?? 0) * 1.7;
    // ---------------- liquids
    for (const q of LQ) {
      const fill = q.k === 'ox' || q.k === 'fu' ? f.dpsFill : f.apsFill;
      const y = q.L.level(Math.max(0.002, fill));
      q.mesh.visible = fill > 0.002;
      if (Math.abs(y - q.last) > 0.002) {
        q.mesh.geometry.dispose();
        q.mesh.geometry = latheTo(q, y);
        q.last = y;
      }
    }
    // ---------------- the quarter cut, per group, carried to world space
    const sec = s.section ?? 0;
    const cut = sec > 0.001;
    cabLight.intensity = cut ? 5 * sec : 0;
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    for (const [k, z0] of Object.entries(GROUPS_CUT)) {
      if (z0 === null) continue;
      const g = G[k];
      g.updateMatrixWorld(true);
      mat4.copy(g.parent.matrixWorld);
      tmpN.getNormalMatrix(mat4);
      // remove x > x0 and z < z0: x0 slides in from far outside
      const x0 = cut ? 3.2 - 3.2 * sec : 1e6;
      local[k][0].set(new V3(-1, 0, 0), x0);
      local[k][1].set(new V3(0, 0, 1), -z0);
      planes[k][0].copy(local[k][0]).applyMatrix4(mat4, tmpN);
      planes[k][1].copy(local[k][1]).applyMatrix4(mat4, tmpN);
      for (const m of g.userData.mats) m.clippingPlanes = cut ? planes[k] : null;
    }
    // ---------------- isolate: everything but the focused part fades
    const fk = s.focusK ?? 0;
    for (const [k, g] of Object.entries(G)) {
      const keep = s.focus ? (nearOf[s.focus] ?? []).includes(k) : true;
      const ghost = !keep ? fk : 0;
      for (const m of g.userData.mats) {
        const b = m.userData.base;
        if (ghost > 0.001) {
          m.transparent = true;
          m.opacity = b.opacity * (1 - 0.88 * ghost);
          m.depthWrite = ghost < 0.5;
        } else {
          m.transparent = b.transparent;
          m.opacity = b.opacity;
          m.depthWrite = !b.transparent;
        }
      }
    }
  }
  return {root, desc, asc, groups: G, anchors, update, materials: M, probes, flames: {dpsFlame, apsFlame, blast}};
}
