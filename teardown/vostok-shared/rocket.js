// Vostok-K + Vostok 1 for the teardown page: Antrosphere's builders (scripts/crafts/vostok-k.mjs on r7.mjs, the craft from
// vostok.mjs) plus what only the page needs: per-part materials (ghosting), the section plane and six liquid levels, frost
// and LOX vapour on the pad, the R-7's igniters, torches and plumes, Block E's plume lit inside the open truss (hot
// staging) and its four steering jets, the TDU-1's flame, the plasma around the sphere on entry, the canopies; and the
// poses: strap-ons (Korolev cross), the fairing petals, the core falling away, Block E left behind, the joined craft
// tumbling, the straps letting go with the cable mast still holding, the hatch and the seat at 7 km. update(s) poses
// everything; homePose(f) is the craft's pose on the way down (the film's cameras read it too).
import * as THREE from 'three';
import {MAT, R7, coreR, soC, soR} from '../../scripts/crafts/r7.mjs';
import {buildVostokK, VKK} from '../../scripts/crafts/vostok-k.mjs';
import {N_ENTRY, VK} from '../../scripts/crafts/vostok.mjs';
import {plume} from '../titan-shared/exhaust.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
export const CG_JOINED = VKK.sc + 2.27; // the joined craft's centre of mass [D: PA 2.27 t at ~1.2, SA 2.46 t at 3.25]
export const SA_Y = VKK.sc + VK.C;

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
// ------------------------------------------------------------ the plasma round the sphere: a glowing shell, brighter on
// the leading face, and a wake (additive)
const GLOW_VERT = /* glsl */ `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const GLOW_FRAG = /* glsl */ `varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uK; uniform vec3 uFwd; uniform float uT;
  void main(){ vec3 n = normalize(vP); float lead = clamp(dot(n, uFwd), -1.0, 1.0);
    vec3 nn = vN / max(length(vN), 1e-5); vec3 vv = vV / max(length(vV), 1e-5);
    float rim = pow(1.0 - clamp(abs(dot(nn, vv)), 0.0, 1.0), 1.4);
    float fl = 0.85 + 0.15 * sin(uT * 37.0 + vP.y * 9.0 + vP.x * 7.0);
    float i = (0.25 + 1.2 * smoothstep(-0.2, 1.0, lead)) * (0.35 + rim) * uK * fl;
    vec3 c = mix(vec3(1.0, 0.36, 0.12), vec3(1.0, 0.85, 0.7), smoothstep(0.4, 1.0, lead));
    gl_FragColor = vec4(c * i, 0.0); }`;

/** a canopy: a dome of R metres in gores (alternate colours), its rigging to a point L below the skirt */
function canopy(R, gores, colA, colB, L, mats) {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * (Math.PI / 2) * 0.92;
    pts.push(new THREE.Vector2(R * Math.sin(a), R * 0.62 * Math.cos(a)));
  }
  const geo = new THREE.LatheGeometry(pts, gores * 4);
  const col = new Float32Array(geo.attributes.position.count * 3);
  const A = new THREE.Color(colA);
  const B = new THREE.Color(colB);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const ph = Math.atan2(p.getX(i), p.getZ(i)) + Math.PI;
    const k = Math.floor((ph / (Math.PI * 2)) * gores + 1e-4) % 2;
    const c = k ? A : B;
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, mats.cloth);
  m.position.y = L;
  g.add(m);
  const rimY = L + R * 0.62 * Math.cos((Math.PI / 2) * 0.92);
  const rimR = R * Math.sin((Math.PI / 2) * 0.92);
  const lines = [];
  for (let i = 0; i < gores; i++) {
    const a = (i / gores) * Math.PI * 2;
    lines.push(new V3(0, 0, 0), new V3(Math.cos(a) * rimR, rimY, Math.sin(a) * rimR));
  }
  const lg = new THREE.BufferGeometry().setFromPoints(lines);
  g.add(new THREE.LineSegments(lg, mats.line));
  return g;
}

export function buildRocket() {
  const M = MAT();
  M.paint.map = paintTexture();
  M.nozzleIn.emissive = new THREE.Color('#ff7a2a');
  M.nozzleIn.emissiveIntensity = 0;
  const vk = buildVostokK({mat: M});
  const {root, core, upper, groups: G, boosters, engines, tanks, anchors, petals, vostok, steer} = vk;
  const VM = vostok.mats;
  VM.nozzleIn.emissive = new THREE.Color('#ff8a3a');
  VM.nozzleIn.emissiveIntensity = 0;

  // ------------------------------------------------------------ the craft's tumble pivot (at the joined CG) and the
  // pieces that leave: Block E, the PA
  const tumble = new THREE.Group();
  tumble.position.set(0, CG_JOINED, 0);
  upper.add(tumble);
  vostok.root.position.set(0, VKK.sc - CG_JOINED, 0);
  tumble.add(vostok.root);

  // ------------------------------------------------------------ frost on the LOX sections (core, strap-ons, Block E)
  const frostTex = frostTexture();
  const frostMat = new THREE.MeshStandardMaterial({color: '#f4f7f8', roughness: 0.95, alphaMap: frostTex, transparent: true, opacity: 1, depthWrite: false});
  const frosts = [];
  {
    const ys = [];
    for (let i = 0; i <= 40; i++) ys.push(R7.core.lox.y0 + 0.1 + ((R7.core.lox.y1 - R7.core.lox.y0 - 0.2) * i) / 40);
    const m = new THREE.Mesh(new THREE.LatheGeometry(ys.map((y) => new THREE.Vector2(coreR(y) + 0.006, y)), 128), frostMat);
    m.name = 'Frost on the core LOX tank';
    G.hull.add(m);
    frosts.push(m);
    const S = R7.so.lox;
    for (const b of boosters) {
      const ys2 = [];
      for (let i = 0; i <= 30; i++) ys2.push(S.y0 + 0.1 + ((S.y1 - S.y0 - 0.2) * i) / 30);
      const geo = new THREE.LatheGeometry(ys2.map((y) => new THREE.Vector2(soR(y) + 0.006, y)), 96);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + soC(p.getY(i)));
      geo.computeVertexNormals();
      const fm = new THREE.Mesh(geo, frostMat);
      fm.name = 'Frost on a strap-on LOX tank';
      b.body.add(fm);
      frosts.push(fm);
    }
    const E = VKK.E;
    const fe = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(E.r + 0.008, E.lox.y - E.lox.b + 0.05), new THREE.Vector2(E.r + 0.008, E.lox.y + E.lox.b - 0.05)], 128), frostMat);
    fe.name = 'Frost on Block E over its LOX toroid';
    G.blocke.add(fe);
    frosts.push(fe);
  }
  const vents = [{p: new V3(-1.2, 23.4, -0.6), out: new V3(-0.8, 0, -0.4), w: 1}, {p: new V3(0.9, 31.2, -0.95), out: new V3(0.7, 0, -0.7), w: 0.7}];
  for (let b = 0; b < 4; b++) {
    const a = b * 90 * D2R;
    const ux = Math.cos(a);
    const uz = Math.sin(a);
    const r = soC(15.4) + soR(15.4);
    vents.push({p: new V3(ux * r, 15.4, uz * r), out: new V3(ux, 0, uz), w: 1});
  }
  const vap = vapour(vents);
  root.add(vap.mesh);

  // ------------------------------------------------------------ flames
  const mkPlume = (seed, s = 1) => plume({r0: 0.82 * s, r1: 2.3 * s, len: 26 * s, core: '#fff6df', mid: '#ffbd5a', edge: '#ff6a1c', diam: 0.35 * s, dense: 1.6, sheath: 1.0, flow: 38, seed, hot: 3.0, warm: 1.1, flat: 0.5, coreW: 1.15});
  const corePlume = mkPlume(1);
  G.eng.add(corePlume);
  const soPlumes = boosters.map((b, i) => {
    const p = mkPlume(2 + i);
    p.position.set(b.cx, 0, 0);
    b.body.add(p);
    return p;
  });
  // Block E: a thin vacuum plume from the RD-0109's 0.72 m exit
  const ePlume = plume({r0: 0.34, r1: 3.2, len: 22, core: '#fff3da', mid: '#ffc070', edge: '#ff7a30', diam: 0.2, dense: 0.9, sheath: 0.6, flow: 30, seed: 9, hot: 2.4, warm: 0.9, flat: 0.6, coreW: 1.0});
  ePlume.position.y = VKK.E.rd.yExit;
  G.blocke.add(ePlume);
  // the hot-staging fire: the RD-0109's jet hitting the deflector dome and spilling out between the truss tubes
  const spill = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const t = torch({r0: 0.35, r1: 1.4, len: 3.2, seed: 40 + i, hot: '#fff0c8', col: '#ff6a1c', pow: 1.2});
    t.position.set(Math.cos(a) * 1.0, 27.75, Math.sin(a) * 1.0);
    t.rotation.set(0, -a, 0);
    t.rotateZ(Math.PI / 2 + 0.35);
    G.blocke.add(t);
    spill.push(t);
  }
  const steerJets = steer.map((s, i) => {
    const f = torch({r0: 0.05, r1: 0.35, len: 2.2, seed: 60 + i, hot: '#fff2d6', col: '#ffa050', pow: 1.3});
    f.position.y = -VKK.E.steer.len;
    s.add(f);
    return f;
  });
  // the TDU-1 (nitric acid / amine: a yellow-orange flame) at the PA's tip
  const tduFlame = torch({r0: 0.15, r1: 0.9, len: 6, seed: 77, hot: '#fff4c8', col: '#ff9a38', pow: 1.1});
  vostok.pa.add(tduFlame);
  // per chamber: the preliminary stage's torch and the igniter; the verniers' flames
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
  for (const v of vernList) for (const o of v.children) if (o.userData.set && o !== vernFlames.find((f) => f.parent === v)) o.position.y = -0.7 + (o.position.y > 0.05 ? 0.12 : 0);
  const flameLight = new THREE.PointLight('#ffb468', 0, 0, 2);
  flameLight.position.set(0, -6, 0);
  root.add(flameLight);
  const stageLight = new THREE.PointLight('#ffb070', 0, 14, 2);
  stageLight.position.set(0, 27.9, 0);
  G.blocke.add(stageLight);

  // ------------------------------------------------------------ entry plasma round the sphere
  const glowMat = new THREE.ShaderMaterial({vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: {uK: {value: 0}, uFwd: {value: new V3(1, 0, 0)}, uT: {value: 0}}, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, toneMapped: false});
  const glow = new THREE.Mesh(new THREE.SphereGeometry(VK.rSA * 1.25, 48, 24), glowMat);
  glow.userData.noAO = true;
  glow.renderOrder = 7;
  glow.frustumCulled = false;
  const wake = torch({r0: 1.25, r1: 3.2, len: 26, seed: 88, hot: '#ffd2a8', col: '#ff5a2a', pow: 1.5});
  const plasma = new THREE.Group();
  plasma.add(glow, wake);
  root.add(plasma);

  // ------------------------------------------------------------ canopies: the SA's drogue and 574 m2 main; Gagarin's
  // main and reserve (both opened), with him under them [S: two canopies; E: sizes, colours]
  const cloth = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.85, side: THREE.DoubleSide});
  const lineMat = new THREE.LineBasicMaterial({color: '#3a3a36', transparent: true, opacity: 0.7});
  const chuteMats = {cloth, line: lineMat};
  const saMain = canopy(9.5, 28, '#f3efe6', '#e2632a', 22, chuteMats);
  const saDrogue = canopy(1.7, 12, '#f3efe6', '#e2632a', 9, chuteMats);
  const ygMain = canopy(3.6, 20, '#f3efe6', '#e2632a', 7.5, chuteMats);
  const ygRes = canopy(2.9, 18, '#f6f3ec', '#d9d4c8', 6.6, chuteMats);
  const saChutes = new THREE.Group();
  saChutes.add(saMain, saDrogue);
  vostok.sa.add(saChutes);
  saChutes.position.copy(new V3(0, 0, 0));
  // the cosmonaut under his canopies: a copy of the seated figure without the seat
  const yg = new THREE.Group();
  yg.name = 'Gagarin under the canopies';
  const fig = vostok.seat.clone(true);
  fig.traverse((o) => {
    if (o.isMesh && /Seat|Headrest|NAZ|rocket/.test(o.name)) o.visible = false;
  });
  fig.rotation.x = 0.25;
  fig.position.y = -0.2;
  yg.add(fig, ygMain, ygRes);
  ygMain.rotation.z = 0.32;
  ygMain.position.x = 0.4;
  ygRes.rotation.z = -0.42;
  ygRes.position.x = -0.4;
  root.add(yg);
  // the cable bundle that held on after the straps let go
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), VM.dark);
  cable.name = 'Cable bundle (the mast did not jettison)';
  root.add(cable);

  // ------------------------------------------------------------ per-part materials (ghosting), clipping
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const sectionLocal = new THREE.Plane(new V3(0, 0, -1), 0);
  const LV = {
    coreLox: {meshes: [tanks.coreLox.liquid], key: 'fillCoreLox'},
    coreKer: {meshes: [tanks.coreKer.liquid], key: 'fillCoreKer'},
    soLox: {meshes: tanks.soLox.liquid, key: 'fillSoLox'},
    soKer: {meshes: tanks.soKer.liquid, key: 'fillSoKer'},
    eLox: {meshes: [tanks.eLox.liquid], key: 'fillELox'},
    eKer: {meshes: [tanks.eKer.liquid], key: 'fillEKer'},
  };
  for (const v of Object.values(LV)) {
    v.level = levelOf(v.meshes[0].userData.profile);
    v.plane = new THREE.Plane(new V3(0, -1, 0), 0);
  }
  const SKIP = new Set([frostMat, cloth]);
  const allMats = new Set();
  const liqOf = new Map();
  const groupKeys = ['hull', 'gyro', 'lox', 'ker', 'eng', 'side', 'truss', 'blocke', 'fair', 'pa', 'sa'];
  for (const k of groupKeys) {
    const g = G[k];
    const map = new Map();
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial || SKIP.has(o.material)) return;
      // the SA's own sub-groups are traversed with it; the PA must not take the SA's meshes (separate groups)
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
  const tduMats = [...allMats].filter((m) => m.name === VM.nozzleIn.name);
  const craftMats = [...G.pa.userData.mats, ...G.sa.userData.mats];

  // ------------------------------------------------------------ separation poses
  const sepPose = (ts, b) => {
    if (ts <= 0) return {r: 0, y: 0, a: 0};
    const j = 1 + 0.12 * Math.sin(b * 2.1 + 0.4);
    const tA = 0.5;
    let a;
    if (ts < tA) a = 8 * (ts / tA) ** 2;
    else {
      const u = ts - tA;
      a = u < 0.8 ? 8 + 32 * u - 55 * u * u : 8 + 32 * 0.8 - 55 * 0.64 + (32 - 110 * 0.8) * (u - 0.8);
    }
    const u = Math.max(0, ts - tA);
    const r = 3.2 * j * (u - 0.4 * (1 - Math.exp(-u / 0.4))) + 0.3 * smooth(ts / tA);
    const ay = 13.0; // the core + upper stack's acceleration just after separation (~1.1 MN on ~85 t) [D]
    const y = -0.5 * ay * Math.max(0, ts - 0.25) ** 2 * j;
    return {r, y, a: a * j};
  };
  /** a fairing petal ts s after the release: swings out on its base hinge, then lets go and drifts back [E] */
  const petalPose = (ts) => {
    if (ts <= 0) return {a: 0, x: 0, y: 0};
    const a = Math.min(1.25, 0.9 * ts * ts + 0.2 * ts);
    const free = Math.max(0, ts - 1.1);
    return {a: a + 0.35 * free, x: 1.6 * free, y: -0.5 * 8.5 * free * free};
  };

  const mat4 = new THREE.Matrix4();
  const tmpN = new THREE.Matrix3();
  const qa = new THREE.Quaternion();
  const AX = new V3(0.22, 0, 1).normalize();
  const wv = new V3();
  const wv2 = new V3();
  function update(s) {
    const f = s.flight;
    const clock = s.clock ?? 0;
    const h = f.h ?? 0;
    const ex = s.explode ?? 0;
    const home = !!f.home;
    // ---------------- flames
    const widen = 1 + 3 * THREE.MathUtils.smoothstep(h, 8000, 90000);
    const dim = 1 - 0.55 * THREE.MathUtils.smoothstep(h, 15000, 120000);
    const longer = 1 + 1.2 * THREE.MathUtils.smoothstep(h, 8000, 60000);
    corePlume.userData.set(f.kCore * dim, widen, clock);
    corePlume.scale.y *= longer;
    soPlumes.forEach((p, i) => {
      p.userData.set(f.kSo[i] * dim, widen, clock + i * 0.37);
      p.scale.y *= longer;
    });
    ePlume.userData.set(f.kE * 0.9, 1.2, clock + 3);
    // the spill in the truss: from the RD-0109's start until the core has dropped ~3 m
    const spillK = f.kE * (1 - smooth((f.coreT - 0.2) / 0.9)) * (f.coreT < 2 ? 1 : 0);
    spill.forEach((t, i) => t.userData.set(spillK * (0.8 + 0.2 * Math.sin(i * 2.3 + clock * 9)), clock + i * 0.27, 0.6 + 0.6 * spillK));
    steerJets.forEach((j, i) => j.userData.set(f.kE * 0.55, clock + i * 0.3, 1));
    tduFlame.userData.set(f.kTdu, clock, 1);
    const pre = f.pre;
    const ign = f.igniter;
    chamberTorches.forEach((t, i) => t.userData.set(0.3 * pre * (0.75 + 0.25 * Math.sin(i * 1.7)), clock + i * 0.13, 0.8 + 0.4 * pre));
    igniters.forEach((t, i) => t.userData.set(ign * (0.6 + 0.4 * Math.abs(Math.sin(clock * 23 + i))), clock + i * 0.31));
    const nCore = engines.core.verns.length;
    vernFlames.forEach((fl, i) => {
      const k = i < nCore ? Math.max(f.kCore, f.kVern) : f.sepT < 0.8 ? f.kSo[Math.floor((i - nCore) / 2)] : 0;
      fl.userData.set(k * 0.9, clock + i * 0.21, 1 + 1.5 * THREE.MathUtils.smoothstep(h, 8000, 60000));
    });
    const kAll = Math.max(f.kCore, f.sepT < 0.8 ? f.kSo[0] : 0);
    for (const m of chamberMats) m.emissiveIntensity = 1.1 * Math.max(kAll, pre * 0.35, f.kE);
    for (const m of tduMats) m.emissiveIntensity = 1.2 * f.kTdu;
    flameLight.intensity = 9000 * Math.max(kAll, pre * 0.06) * (1 - THREE.MathUtils.smoothstep(h, 300, 3000));
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    stageLight.intensity = 60 * spillK;
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    // ---------------- turbopumps, verniers, rudders, steering nozzles
    const spin = (k, i) => 2 * Math.PI * 3 * clock * (k > 0.05 ? 1 : 0) + i;
    engines.core.rotor.rotation.x = spin(f.kCore, 0);
    boosters.forEach((b, i) => (b.rotor.rotation.x = spin(f.kSo[i], i)));
    const st = f.steer;
    engines.core.verns.forEach((v, i) => (v.rotation.x = st.core[i] * D2R));
    boosters.forEach((b, i) => {
      b.verns.forEach((v, j) => (v.rotation.x = st.so[i][j] * D2R));
      b.rudder.rotation.x = st.rudder[i] * D2R;
    });
    steer.forEach((sw, i) => (sw.rotation.x = st.e[i] * D2R));
    // ---------------- frost and vapour on the pad
    const frostK = home ? 0 : 1 - THREE.MathUtils.smoothstep(f.t, 4, 45);
    frostMat.opacity = frostK;
    for (const fm of frosts) fm.visible = frostK > 0.01 && ex < 0.5;
    vap.update(clock, home ? 0 : (1 - smooth((f.t + 1) / 3)) * (1 - (s.section ?? 0) * 0.7) * (1 - ex));
    // ---------------- strap-ons
    boosters.forEach((b, i) => {
      const p = sepPose(f.sepT, i);
      b.pivot.position.set(R7.ball.r + p.r + ex * 3.4, R7.ball.y + p.y, 0);
      b.pivot.rotation.z = p.a * D2R;
      b.yaw.visible = f.sepT < 14 && !home;
    });
    // ---------------- the fairing petals (or drawn apart for the exploded view)
    const pp = petalPose(f.fairT);
    for (const p of petals) {
      p.hinge.rotation.z = -p.side * pp.a;
      p.hinge.position.set(p.side * (VKK.fair.r0 + pp.x + ex * 2.6), VKK.fair.y0 + pp.y + ex * 1.2, 0);
      p.hinge.visible = f.fairT < 9 && !home;
    }
    // ---------------- the core drops back from Block E (hot staging: pushed by the jet, then left behind)
    const ct = Math.max(0, f.coreT);
    core.position.y = -(0.6 * ct * ct + 1.2 * ct);
    core.rotation.z = 0.02 * ct * ct;
    core.visible = f.coreT < 12 && !home;
    // ---------------- exploded view: the upper stack lifted in steps
    G.blocke.position.y = ex * 2.2;
    G.truss.position.y = ex * 1.1;
    G.fair.position.y = 0;
    // ---------------- Block E left behind after the spacecraft separates
    const sct = Math.max(0, f.scT);
    G.blocke.position.y += -(0.35 * sct + 0.02 * sct * sct);
    G.blocke.rotation.x = 0.006 * sct * sct;
    G.blocke.visible = f.scT < 40 && !home;
    // ---------------- the craft: exploded (SA above the PA) / the way down (tumble, split, ejection)
    const hp = homePose(f);
    tumble.quaternion.copy(hp.q);
    vostok.pa.position.copy(hp.pa);
    vostok.sa.position.set(0, VK.C + ex * 1.6, 0).add(hp.sa);
    tumble.position.set(0, CG_JOINED + ex * 3.6, 0);
    // straps: swing open after the split; the PA (with them) visible until it is well away
    const so = smooth(f.splitT / 1.2);
    vostok.straps.forEach((st2) => {
      st2.hinge.quaternion.setFromAxisAngle(st2.tan, -0.9 * so);
    });
    vostok.pa.visible = !(home && f.splitT > 25) && !(home && f.ejectT > -60);
    // the cable: from the mast top on the PA to the sphere, taut for a few seconds after the split, then gone
    const cableOn = home && f.splitT > 0 && f.splitT < 7;
    cable.visible = cableOn;
    if (cableOn) {
      root.updateMatrixWorld(true);
      vostok.anchors.mastTop.getWorldPosition(wv);
      vostok.sa.getWorldPosition(wv2);
      wv2.addScaledVector(wv.clone().sub(wv2).normalize(), VK.rSA);
      root.worldToLocal(wv);
      root.worldToLocal(wv2);
      const d = wv2.clone().sub(wv);
      cable.position.copy(wv).add(wv2).multiplyScalar(0.5);
      cable.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize());
      cable.scale.set(1, d.length(), 1);
    }
    // the hatch and the seat at 7 km
    const ej = f.ejectT;
    const hk = Math.max(0, ej);
    vostok.hatchEntry.position.copy(N_ENTRY).multiplyScalar(14 * hk);
    vostok.hatchEntry.rotation.set(2.5 * hk, 1.3 * hk, 0);
    vostok.hatchEntry.visible = hk < 3;
    const sk = Math.max(0, ej - 2);
    vostok.seat.position.set(0, 2.6 * sk + 9 * sk * sk, 0);
    vostok.seat.visible = sk < 6;
    // the SA's canopies: drogue after the ejection, main from 2.5 km
    const tm = f.tMainSA ?? 1e12;
    saChutes.visible = home && ej > 4;
    saDrogue.visible = home && ej > 4 && f.t < tm;
    saMain.visible = home && f.t >= tm;
    saMain.scale.setScalar(smooth((f.t - tm) / 4) * 0.9 + 0.1);
    saChutes.quaternion.copy(tumble.quaternion).invert();
    vostok.hatchChute.visible = !(home && ej > 4);
    // Gagarin under his canopies, beside and above the sphere (drift ~1.5 km by the landing) [E]
    const yk = home && f.t >= (f.tMainYG ?? 1e12);
    yg.visible = yk;
    if (yk) {
      const u = (f.t - f.tMainYG) / Math.max(1, f.tLandYG - f.tMainYG);
      yg.position.set(-120 - 1300 * u, SA_Y + (f.hYG - h), 90 + 300 * u);
      const op = smooth((f.t - f.tMainYG) / 3);
      ygMain.scale.setScalar(0.1 + 0.9 * op);
      ygRes.scale.setScalar(0.1 + 0.9 * smooth((f.t - f.tMainYG - 2) / 4));
      yg.rotation.y = 0.3 * Math.sin(clock * 0.3);
    }
    // ---------------- entry plasma (from ~95 km down to ~35 km, peaking near the g peak)
    const pk = home ? smooth((95000 - h) / 15000) * (1 - smooth((40000 - h) / 9000)) * (f.splitT > 0 ? 1 : 0) : 0;
    plasma.visible = pk > 0.01;
    if (plasma.visible) {
      root.updateMatrixWorld(true);
      vostok.sa.getWorldPosition(wv);
      root.worldToLocal(wv);
      plasma.position.copy(wv);
      const g = (f.gamma ?? 0) * D2R;
      const fwd = new V3(Math.cos(g), Math.sin(g), 0);
      glowMat.uniforms.uFwd.value.copy(fwd);
      glowMat.uniforms.uK.value = pk * 1.4;
      glowMat.uniforms.uT.value = clock;
      wake.quaternion.setFromUnitVectors(new V3(0, 1, 0), fwd);
      wake.position.copy(fwd).multiplyScalar(-0.4);
      wake.userData.set(pk * 0.9, clock, 1);
    }
    // ---------------- planes in world space
    root.updateMatrixWorld(true);
    mat4.copy(root.matrixWorld);
    tmpN.getNormalMatrix(mat4);
    const sec = s.section ?? 0;
    sectionLocal.constant = sec > 0.001 ? 4.2 - sec * 4.2 : 1e6;
    section.copy(sectionLocal).applyMatrix4(mat4, tmpN);
    for (const v of Object.values(LV)) {
      const fill = f[v.key];
      const lm = new THREE.Matrix4();
      const mm = v.meshes[0].parent.matrixWorld;
      lm.copy(mm);
      const n3 = new THREE.Matrix3().getNormalMatrix(lm);
      v.plane.set(new V3(0, -1, 0), v.level(fill)).applyMatrix4(lm, n3);
      for (const m of v.meshes) m.visible = fill > 0.002 && (v.key.startsWith('fillSo') ? f.attached && ex < 0.02 : true);
    }
    const cut = sec > 0.001;
    for (const m of allMats) {
      const lk = liqOf.get(m);
      m.clippingPlanes = lk ? (cut ? [section, LV[lk].plane] : [LV[lk].plane]) : cut ? [section] : null;
    }
    frostMat.clippingPlanes = cut ? [section] : null;
    // the craft on its way home is never cut
    if (home) for (const m of craftMats) m.clippingPlanes = null;
    // ---------------- isolate: everything but the focused part fades
    const fk = s.focusK ?? 0;
    const near = {sa: ['sa'], pa: ['pa'], blocke: ['blocke', 'truss'], core: ['lox', 'ker', 'gyro'], eng: ['eng'], side: ['side'], pad: []};
    for (const k of groupKeys) {
      const g = G[k];
      const keep = s.focus ? (near[s.focus] ?? groupKeys).includes(k) : true;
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
  /** the SA's centre in the rocket frame now (for the cameras) */
  const saAt = (f) => {
    const hp = homePose(f);
    return new V3(0, VK.C - (CG_JOINED - VKK.sc), 0).add(hp.sa).applyQuaternion(hp.q).add(new V3(0, CG_JOINED, 0));
  };
  return {root, groups: G, anchors, boosters, update, section, tanks, materials: M, flames: {corePlume, soPlumes, ePlume}, petals, vostok, sepPose, saAt, yg};
}

/** the craft's pose on the way down: the tumble's rotation q (about an axis across it, at the joined CG), the PA's
 *  and the SA's offsets in the craft frame after the split (the PA drifts off along -y on the springs, ~0.5 m/s, held
 *  by the cable for a few seconds [E]) */
export function homePose(f) {
  const q = new THREE.Quaternion();
  const pa = new V3();
  const sa = new V3();
  if (!f.home) return {q, pa, sa};
  q.setFromAxisAngle(new V3(0.22, 0, 1).normalize(), (f.spin ?? 0) * D2R);
  const ts = f.splitT;
  if (ts > 0) {
    const d = 0.5 * Math.min(ts, 6) + 0.9 * Math.max(0, ts - 6) + 0.05 * Math.max(0, ts - 6) ** 2;
    pa.set(0, -d * 0.55, 0);
    sa.set(0, d * 0.45, 0);
  }
  return {q, pa, sa};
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
  const N = 220;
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
  const mat = new THREE.ShaderMaterial({vertexShader: VAP_VERT, fragmentShader: VAP_FRAG, uniforms: {uCol: {value: new THREE.Color('#eef2f6')}}, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor});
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
