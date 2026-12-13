// Orion on Artemis I for the teardown (scripts/crafts/orion.mjs, orion-shared/FACTS.md): one builder instance posed per
// frame, plus what the builder does not carry:
//  - the plumes: the core stage's 4 RS-25 at ~90-157 km (the exhaust spreads wide in near vacuum), the ICPS's RL10, the
//    OMS-E, the LAS jettison motor's 4 nozzles; LOX/LH2 and hypergolic exhaust are near invisible in vacuum, the cones
//    are MINH HỌA;
//  - the crew module alone for the return: the plasma sheath and wake (MINH HỌA glow ∝ rho v^3), 2 drogues (Ø 7 m [S])
//    and 3 orange-white mains (Ø 35 m [S]) [M shapes, line lengths];
//  - the poses by mode: 'ascent' (the whole stack; fairings, LAS, core off by the clock), 'tli' (Orion on the ICPS, the
//    wings, the separation), 'moon' / 'deep' (Orion alone), 'home' (CM/SM separation, entry), 'splash' (chutes, the
//    sea, the bags), 'studio' (LAS, CM, SM, SA + ICPS spread apart by `explode`);
//  - the section: the plane x = 0, the +x half kept (the pressure vessel and the ESM tanks).
import * as THREE from 'three';
import {buildOrion, CORE_BASE, ORI} from '../../scripts/crafts/orion.mjs';

const V3 = THREE.Vector3;
const Y = new V3(0, 1, 0);
export const PART_GROUP = {
  cm: ['cm'],
  sm: ['sm'],
  las: ['las'],
  icps: ['icps', 'sa', 'core'],
};
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

function plumeMat(c0 = [1.0, 0.62, 0.36], c1 = [0.9, 0.92, 1.0], gain = 0.5, sharp = 2.4) {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = clamp(vUv.y, 0.0, 1.0); float core = pow(clamp(abs(dot(vN, vV)), 0.0, 1.0), 1.6);
        float a = uK * core * pow(y, ${sharp.toFixed(2)}) * ${gain.toFixed(2)} * (0.9 + 0.1 * sin(uT * 60.0 + y * 20.0));
        vec3 c = mix(vec3(${c0.map((v) => v.toFixed(2)).join(',')}), vec3(${c1.map((v) => v.toFixed(2)).join(',')}), core * y);
        gl_FragColor = vec4(c * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}
function glowMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float f = 1.0 - clamp(abs(dot(vN, vV)), 0.0, 1.0); float front = 1.0 - smoothstep(-0.9, 0.3, normalize(vP).y);
        float a = uK * (0.05 + 0.95 * pow(f, 2.5)) * (0.15 + 0.85 * front) * front * (0.92 + 0.08 * sin(uT * 80.0 + vP.x * 30.0));
        vec3 c = mix(vec3(1.0, 0.36, 0.42), vec3(1.0, 0.85, 0.7), front * (1.0 - f));
        gl_FragColor = vec4(c * a * 1.8, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}
function wakeMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float core = pow(clamp(abs(dot(vN, vV)), 0.0, 1.0), 2.0);
        float a = uK * core * pow(y, 3.0) * 0.55 * (0.85 + 0.15 * sin(uT * 50.0 - y * 30.0));
        gl_FragColor = vec4(vec3(1.0, 0.42, 0.45) * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

// a canopy: a dome of gores (alternating colours) with lines to a confluence at the group's origin
function canopy(R, depth, lineL, cols, name, n = 16) {
  const g = new THREE.Group();
  g.name = name;
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2) * 0.96 + 0.06;
    pts.push(new THREE.Vector2(R * Math.sin(a), depth * Math.cos(a)));
  }
  const geo = new THREE.LatheGeometry(pts, n * 4);
  const colors = [];
  const pos = geo.attributes.position;
  const ca = new THREE.Color(cols[0]);
  const cb = new THREE.Color(cols[1]);
  for (let i = 0; i < pos.count; i++) {
    const ang = Math.atan2(pos.getX(i), pos.getZ(i)) + Math.PI;
    const c = Math.floor((ang / (Math.PI * 2)) * n + 0.0001) % 2 ? ca : cb;
    colors.push(c.r, c.g, c.b);
    const fr = ((ang / (Math.PI * 2)) * n) % 1;
    const r = Math.hypot(pos.getX(i), pos.getZ(i));
    const k = 1 - 0.05 * Math.sin(fr * Math.PI) * (r / R);
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide}));
  m.name = `${name} canopy`;
  m.position.y = lineL;
  g.add(m);
  const lm = new THREE.MeshBasicMaterial({color: '#d8d4c8'});
  const lr = Math.max(0.01, R * 0.0012);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const top = new V3(Math.sin(a) * R * 0.99, lineL + depth * 0.08, Math.cos(a) * R * 0.99);
    const d = top.length();
    const l = new THREE.Mesh(new THREE.CylinderGeometry(lr, lr, d, 4), lm);
    l.position.copy(top).multiplyScalar(0.5);
    l.quaternion.setFromUnitVectors(Y, top.clone().normalize());
    g.add(l);
  }
  return g;
}

export const SECTION_X = 0;
// the studio's spread (m along y; [x, y])
export const EXPLODE = {las: [0, 7], cm: [0, 1.6], sm: [0, 0], saj: [0, 0], sa: [0, -1.6], icps: [0, -3.2]};
// the centre of each part in the studio (stack frame, after the spread)
export const PART_Y = {
  las: 8.5 + EXPLODE.las[1],
  cm: 1.5 + EXPLODE.cm[1],
  sm: -1.9,
  icps: -11 + EXPLODE.icps[1],
};
export const MAIN_D = 35; // [S] Ø of each main canopy
export const MAIN_L = 48; // [E] the risers + lines below a main
export const DROGUE_D = 7; // [S]

export function buildCraft() {
  const root = new THREE.Group();
  const v = buildOrion();
  root.add(v.root);
  const G = v.groups;
  const D = ORI;
  const home = {};
  for (const k of ['cm', 'sm', 'sa', 'las', 'sls', 'icps', 'core']) home[k] = G[k].position.clone();
  const lasHomeY = G.las.position.y;
  // ------------------------------------------------------------ plumes and their lights
  const cone = (r0, r1, L, parent, at, mat, dir = null) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, L, 32, 6, true).translate(0, -L / 2, 0), mat);
    m.position.copy(at);
    if (dir) m.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir.clone().normalize());
    m.userData.noAO = true;
    m.visible = false;
    m.renderOrder = 5;
    parent.add(m);
    return m;
  };
  // the RS-25s at altitude: each a bright core, the four merging into one wide glow behind (MODEL shape)
  const rsMat = plumeMat([1.0, 0.7, 0.42], [1.0, 0.94, 0.86], 0.85, 1.6);
  const rsCones = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) rsCones.push(cone(1.05, 6, 40, G.core, new V3(sx * 1.5, CORE_BASE, sz * 1.5), rsMat));
  const rsWide = cone(4, 70, 260, G.core, new V3(0, CORE_BASE - 4, 0), plumeMat([1.0, 0.55, 0.3], [1.0, 0.82, 0.62], 0.32, 1.1));
  const rl10 = cone(1.0, 7, 36, G.icps, new V3(0, ORI.icps.rl10, 0), plumeMat([0.55, 0.7, 1.0], [0.85, 0.9, 1.0], 0.38, 2.0));
  const oms = cone(0.55, 3.2, 16, v.pivots.oms, new V3(0, ORI.oms.exit - ORI.oms.y0, 0), plumeMat([1.0, 0.72, 0.5], [0.95, 0.95, 1.0], 0.45, 2.2));
  // the jettison motor: 4 nozzles canted out 0.7 rad, at r 0.43, y jet[0] + 0.45 (the builder's numbers)
  const jetMat = plumeMat([1.0, 0.66, 0.36], [1.0, 0.95, 0.85], 1.0, 1.4);
  const jet = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const dir = new V3(Math.sin(a) * Math.sin(0.7), -Math.cos(0.7), Math.cos(a) * Math.sin(0.7));
    const at = new V3(Math.sin(a) * 0.43, D.las.jet[0] + 0.45, Math.cos(a) * 0.43).addScaledVector(dir, 0.25);
    jet.push(cone(0.12, 1.6, 9, G.las, at, jetMat, dir));
  }
  const lightRs = new THREE.PointLight('#ffc58a', 0, 400, 1.2);
  lightRs.position.set(0, CORE_BASE - 12, 0);
  G.core.add(lightRs);
  const lightJet = new THREE.PointLight('#ffc58a', 0, 40, 1.4);
  lightJet.position.set(0, D.las.jet[0] - 1.5, 0);
  G.las.add(lightJet);
  // ------------------------------------------------------------ the return: sheath, wake, chutes
  const C = D.cm;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(C.rim * 1.12, 48, 24), glowMat());
  glow.position.y = 0.9;
  glow.scale.set(1, 1.0, 1);
  glow.userData.noAO = true;
  glow.visible = false;
  glow.renderOrder = 6;
  G.cm.add(glow);
  const wake = new THREE.Mesh(new THREE.CylinderGeometry(C.rim * 1.25, C.rim * 0.5, 22, 32, 8, true).translate(0, 11, 0), wakeMat());
  wake.position.y = 2.2; // behind: the heat shield flies first (local -y forward)
  wake.userData.noAO = true;
  wake.visible = false;
  wake.renderOrder = 6;
  G.cm.add(wake);
  const chutes = new THREE.Group();
  chutes.name = 'Parachutes';
  chutes.position.y = C.top + 0.2;
  G.cm.add(chutes);
  const drogues = [0, 1].map((i) => {
    const g = canopy(DROGUE_D / 2, 2.2, 20, ['#f2efe6', '#e8792d'], 'Drogue (Ø 7 m)', 12);
    g.rotation.z = (i ? -1 : 1) * 0.12;
    g.visible = false;
    chutes.add(g);
    return g;
  });
  const mains = [0, 1, 2].map((i) => {
    const g = canopy(MAIN_D / 2, 10.5, MAIN_L, ['#f4f1ea', '#d0342c'], 'Main parachute (Ø 35 m, red-white)', 20);
    const piv = new THREE.Group();
    piv.rotation.y = (i * 2 * Math.PI) / 3;
    piv.add(g);
    g.rotation.x = 0.36;
    g.visible = false;
    chutes.add(piv);
    return g;
  });
  // ------------------------------------------------------------ materials per group (ghosting, the section)
  const section = new THREE.Plane(new V3(1, 0, 0), 0);
  const secLocal = new THREE.Plane(new V3(1, 0, 0), 0);
  const mats = {};
  const keyOf = (o) => {
    for (let p = o; p; p = p.parent) {
      if (p === G.las) return 'las';
      if (p === G.cm) return 'cm';
      if (p === G.sm) return 'sm';
      if (p === G.icps) return 'icps';
      if (p === G.core) return 'core';
      if (p === G.sa) return 'sa';
      if (G.saj.includes(p)) return 'saj';
    }
    return 'cm';
  };
  const cache = new Map();
  v.root.traverse((o) => {
    if (!o.isMesh || o.material.isShaderMaterial) return;
    let inChute = false;
    for (let p = o; p; p = p.parent) if (p === chutes) inChute = true;
    if (inChute) {
      o.castShadow = true;
      return;
    }
    const k = keyOf(o);
    const key = `${k}|${o.material.uuid}`;
    if (!cache.has(key)) {
      const m = o.material.clone();
      m.userData = {op: m.opacity, tr: m.transparent};
      cache.set(key, m);
      (mats[k] ??= []).push(m);
    }
    o.material = cache.get(key);
    o.castShadow = true;
    o.receiveShadow = true;
  });
  // the shield's char texture swap acts on the builder's material: keep the clone in step
  const shieldMats = mats.cm.filter((m) => m.name?.startsWith('Heat shield'));
  const anchors = {...v.anchors};
  const anchor = (k, parent, p) => {
    const o = new THREE.Object3D();
    o.position.copy(p);
    parent.add(o);
    anchors[k] = o;
  };
  anchor('mains', chutes, new V3(16, MAIN_L + 6, 0));
  anchor('drogue', chutes, new V3(2.5, 21, 0));
  anchor('sheath', G.cm, new V3(2.6, 1.2, 0));
  anchor('rsPlume', G.core, new V3(6, CORE_BASE - 30, 0));
  anchor('jetPlume', G.las, new V3(1.4, D.las.jet[0] - 1.8, 0));
  anchor('omsPlume', v.pivots.oms, new V3(0.9, ORI.oms.exit - ORI.oms.y0 - 4, 0));
  anchor('tli', G.icps, new V3(1.6, ORI.icps.rl10 - 5, 0));

  /**
   * st: {mode, saj 0..1, lasUp (m), coreOn, coreSep (m apart), wings 0..1, oSepDist (m), cmSepDist (m), engine: {rs,
   *      rl10, oms, jet}, sheath, drogue, main, fbc, bags, char, explode, clock, section, focus, focusK}
   */
  const update = (st) => {
    const mode = st.mode ?? 'studio';
    const ex = mode === 'studio' ? (st.explode ?? 1) : 0;
    for (const k of Object.keys(home)) G[k].position.copy(home[k]);
    G.las.position.y = lasHomeY;
    const stack = mode === 'ascent';
    const studio = mode === 'studio';
    G.sls.visible = stack || mode === 'tli' || studio;
    G.core.visible = (stack && (st.coreSep ?? 0) < 400) || false;
    G.icps.visible = stack || mode === 'tli' || studio;
    G.sa.visible = stack || mode === 'tli' || studio;
    G.sm.visible = mode !== 'splash' && !(mode === 'home' && (st.cmSepDist ?? 0) > 300);
    v.setSaj(studio ? 1 : stack ? (st.saj ?? 0) : 1);
    v.setLas(studio ? 0 : stack ? (st.lasUp ?? 0) : 5000);
    G.las.visible = studio || (stack && (st.lasUp ?? 0) < 4000);
    if (stack) G.core.position.y = home.core.y - (st.coreSep ?? 0);
    if (mode === 'tli') {
      const d = st.oSepDist ?? 0;
      G.icps.position.y = home.icps.y - d;
      G.sa.position.y = home.sa.y - d;
    }
    if (mode === 'home') G.sm.position.y = home.sm.y - (st.cmSepDist ?? 0);
    if (studio) {
      G.las.position.y = lasHomeY + EXPLODE.las[1] * ex;
      G.cm.position.y = home.cm.y + EXPLODE.cm[1] * ex;
      G.sa.position.y = home.sa.y + EXPLODE.sa[1] * ex;
      G.icps.position.y = home.icps.y + EXPLODE.icps[1] * ex;
    }
    v.setWings(st.wings ?? (stack ? 0 : 1), st.wingPoint ?? 0);
    v.setFbc(st.fbc ?? 0);
    v.setBags(st.bags ?? 0);
    v.setChar(st.char ?? 0);
    for (const m of shieldMats) {
      if (m.map !== v.mat.shield.map) {
        m.map = v.mat.shield.map;
        m.needsUpdate = true;
      }
      m.color.copy(v.mat.shield.color);
    }
    v.setNozzle(st.gimbal ?? 0);
    // plumes
    const e = st.engine ?? {};
    const T = st.clock ?? 0;
    const setK = (list, k) => {
      for (const p of list) {
        p.visible = (k ?? 0) > 0.01;
        p.material.uniforms.uK.value = k ?? 0;
        p.material.uniforms.uT.value = T;
      }
    };
    setK(rsCones, e.rs);
    setK([rsWide], e.rs);
    setK([rl10], e.rl10);
    setK([oms], e.oms);
    setK(jet, e.jet);
    lightRs.intensity = 900 * (e.rs ?? 0);
    lightJet.intensity = 120 * (e.jet ?? 0);
    // the return
    const sh = st.sheath ?? 0;
    glow.visible = sh > 0.01;
    wake.visible = sh > 0.01;
    for (const m of [glow, wake]) {
      m.material.uniforms.uK.value = sh;
      m.material.uniforms.uT.value = T;
    }
    const dk = st.drogue ?? 0;
    for (const g of drogues) {
      g.visible = dk > 0.01;
      g.scale.set(0.2 + 0.8 * dk, dk, 0.2 + 0.8 * dk);
    }
    const mk = st.main ?? 0;
    // the mains open reefed (a slim cone), then disreefed in steps [S: 2 reefing stages]
    const open = mk < 0.35 ? 0.18 * smooth(mk / 0.2) : mk < 0.7 ? 0.18 + 0.27 * smooth((mk - 0.35) / 0.15) : 0.45 + 0.55 * smooth((mk - 0.7) / 0.2);
    for (const g of mains) {
      g.visible = mk > 0.01;
      g.scale.set(Math.max(0.05, open), Math.max(0.05, smooth(mk * 4)), Math.max(0.05, open));
      g.rotation.x = 0.1 + 0.26 * open;
    }
    // the section and the ghosting
    root.updateMatrixWorld(true);
    const sec = (st.section ?? 0) > 0.001;
    secLocal.constant = -SECTION_X + (sec ? (1 - st.section) * 3.0 : 0);
    section.copy(secLocal).applyMatrix4(v.root.matrixWorld);
    const fg = st.focus ? PART_GROUP[st.focus] : null;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(mats)) {
      const ghost = fg && !fg.includes(k) ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = sec ? [section] : null;
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.88 * ghost);
        m.depthWrite = ghost < 0.5;
      }
    }
  };
  return {root, v, anchors, section, update, mats, G, dirTip: new V3(0, -1, 0)};
}
export {ORI, CORE_BASE, smooth};
