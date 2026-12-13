// Chang'e 6 for the teardown (scripts/crafts/change6.mjs, change6-shared/FACTS.md): one builder instance posed per
// frame, plus what the builder does not carry:
//  - the plumes: the lander's 7,500 N engine, the ascender's and the orbiter's 3,000 N engines (hypergolic exhaust in
//    vacuum is near invisible: the faint cones are MINH HỌA), a weak light under each nozzle;
//  - the hazard lidar's scan fan at the 100 m hover (MINH HỌA);
//  - the returner alone for the return: the plasma sheath and wake (MINH HỌA glow ∝ rho v^3), the drogue (2 m²) and the
//    red-white main canopy (~50 m²) [S areas, M shapes];
//  - the poses by mode: 'landed' (lander + ascender on the ground, arm, drill, flag, Jinchan), 'lift', 'dock' (the
//    orbiter side with the ascender upside down above the truss, the claws, the container's 4 strokes), 'home' (the
//    returner leaving the orbiter), 'stack' and 'studio' (all four modules, spread apart by `explode`);
//  - the section: the plane x = 0 of the craft, the +x half kept.
import * as THREE from 'three';
import {buildChange6, CE6, STACK} from '../../scripts/crafts/change6.mjs';

const V3 = THREE.Vector3;
const Y = new V3(0, 1, 0);
export const PART_GROUP = {
  lander: ['lander', 'jinchan'],
  asc: ['ascender', 'container'],
  ret: ['returner'],
  orb: ['orbiter', 'adapter', 'truss'],
};
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

function plumeMat(warm = 1) {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float core = pow(clamp(abs(dot(vN, vV)), 0.0, 1.0), 1.6);
        float a = uK * core * pow(clamp(y, 0.0, 1.0), 2.4) * 0.5 * (0.9 + 0.1 * sin(uT * 60.0 + y * 20.0));
        vec3 c = mix(vec3(1.0, 0.62, 0.36) * ${warm.toFixed(2)}, vec3(0.9, 0.92, 1.0), core * y);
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
      void main(){ float f = 1.0 - clamp(abs(dot(vN, vV)), 0.0, 1.0); float front = smoothstep(-0.3, 0.9, -normalize(vP).y);
        float a = uK * (0.2 + 0.8 * pow(f, 1.5)) * (0.45 + 0.55 * front) * (0.92 + 0.08 * sin(uT * 80.0 + vP.x * 30.0));
        vec3 c = mix(vec3(1.0, 0.36, 0.42), vec3(1.0, 0.85, 0.7), front * (1.0 - f));
        gl_FragColor = vec4(c * a * 1.5, a); }`,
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
function fanMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv;
      void main(){ float sweep = fract(vUv.x * 1.0 - uT * 0.5); float line = smoothstep(0.03, 0.0, abs(sweep - 0.5));
        float a = uK * (0.06 + 0.5 * line) * (1.0 - vUv.y * 0.7);
        gl_FragColor = vec4(vec3(0.45, 1.0, 0.75) * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

// a canopy: a dome of gores (alternating colours) with lines to a confluence above the returner
function canopy(R, depth, lineL, cols, name) {
  const g = new THREE.Group();
  g.name = name;
  const n = 16;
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
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const top = new V3(Math.sin(a) * R * 0.99, lineL + depth * 0.08, Math.cos(a) * R * 0.99);
    const d = top.length();
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, d, 4), lm);
    l.position.copy(top).multiplyScalar(0.5);
    l.quaternion.setFromUnitVectors(Y, top.clone().normalize());
    g.add(l);
  }
  return g;
}

// the drill hole and the 8 scoop points on the ground, craft frame [M: the scoops spread across the arm's reach]
export const DRILL_XZ = new V3(CE6.drill.x, 0, CE6.drill.z);
export const SCOOP_PTS = [
  [0.75, 3.25], [0.35, 3.1], [1.15, 3.05], [0.55, 3.5], [0.95, 3.45], [0.2, 3.4], [1.3, 3.3], [0.75, 2.95],
];
export const SECTION_X = CE6.drill.x; // the cut plane through the drill axis
// the docked pose: the ascender upside down, its rods' tips at the claws (lander-frame y of its origin) [M]
export const DOCK_Y = STACK.truss + CE6.truss.h + 0.03 + 0.15 + CE6.asc.h + 0.03;
// explode offsets (m, along y) for the studio
// the studio's spread (m): the returner and its truss step out sideways from the adapter cone that wraps them
export const EXPLODE = {ascender: [0, 1.4], lander: [0, 0], truss: [3.4, -0.5], returner: [3.4, -0.8], adapter: [0, -2.2], orbiter: [0, -3.4]};

export function buildCraft() {
  const root = new THREE.Group();
  const v = buildChange6({state: 'stack'});
  root.add(v.root);
  const G = v.groups;
  const home = Object.fromEntries(Object.entries(G).map(([k, g]) => [k, g.position.clone()]));
  // ------------------------------------------------------------ plumes, lights, lidar fan
  const mk = (r0, r1, L, parent, at, warm = 1) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, L, 32, 6, true), plumeMat(warm));
    m.position.copy(at).add(new V3(0, -L / 2, 0));
    m.userData.noAO = true;
    m.visible = false;
    m.renderOrder = 5;
    parent.add(m);
    return m;
  };
  const plMain = mk(CE6.engine.re * 0.95, 2.6, 10, G.lander, new V3(0, CE6.engine.exit, 0));
  const plAsc = mk(0.13, 1.8, 7, G.ascender, new V3(0, 0.03, 0), 1.1);
  const plOrb = mk(0.16, 2.0, 8, G.orbiter, new V3(0, -0.47, 0), 1.0);
  const lightMain = new THREE.PointLight('#ffb27a', 0, 30, 1.6);
  lightMain.position.set(0, -0.6, 0);
  G.lander.add(lightMain);
  const lightAsc = new THREE.PointLight('#ffb27a', 0, 30, 1.6);
  lightAsc.position.set(0, -0.8, 0);
  G.ascender.add(lightAsc);
  const fan = new THREE.Mesh(new THREE.ConeGeometry(40, 100, 48, 1, true).translate(0, -50, 0), fanMat());
  fan.position.set(0.75, CE6.lander.y0 - 0.16, 0.3);
  fan.userData.noAO = true;
  fan.visible = false;
  fan.renderOrder = 6;
  G.lander.add(fan);
  // ------------------------------------------------------------ the returner's return: sheath, wake, chutes
  const R = CE6.ret;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(R.R * 1.45, 48, 24), glowMat());
  glow.position.y = 0.45;
  glow.scale.set(1, 1.05, 1);
  glow.userData.noAO = true;
  glow.visible = false;
  glow.renderOrder = 6;
  G.returner.add(glow);
  const wake = new THREE.Mesh(new THREE.CylinderGeometry(R.R * 1.25, R.R * 0.45, 9, 32, 8, true), wakeMat());
  wake.position.y = 5.2; // behind: the entry is flown heat shield first (local −y forward)
  wake.userData.noAO = true;
  wake.visible = false;
  wake.renderOrder = 6;
  G.returner.add(wake);
  const drogue = canopy(0.8, 0.5, 3.4, ['#f2efe6', '#d9692e'], 'Drogue (2 m²)');
  drogue.position.y = R.h;
  drogue.visible = false;
  G.returner.add(drogue);
  const main = canopy(4.0, 2.4, 9.5, ['#f4f1ea', '#d42a24'], 'Main canopy (~50 m²)');
  main.position.y = R.h;
  main.visible = false;
  G.returner.add(main);

  // ------------------------------------------------------------ materials per group (ghosting, the section)
  const section = new THREE.Plane(new V3(1, 0, 0), 0);
  const secLocal = new THREE.Plane(new V3(1, 0, 0), 0);
  const mats = {};
  const keyOf = (o) => {
    for (let p = o; p; p = p.parent) for (const [k, g] of Object.entries(G)) if (p === g) return k === 'jinchan' ? 'jinchan' : k;
    return 'lander';
  };
  const cache = new Map();
  const skip = new Set([plMain, plAsc, plOrb, glow, wake, fan]);
  v.root.traverse((o) => {
    if (!o.isMesh || skip.has(o) || o.material.isShaderMaterial) return;
    let inChute = false;
    for (let p = o; p; p = p.parent) if (p === drogue || p === main) inChute = true;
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
  const anchors = {...v.anchors};
  const anchor = (k, parent, p) => {
    const o = new THREE.Object3D();
    o.position.copy(p);
    parent.add(o);
    anchors[k] = o;
  };
  anchor('mainChute', G.returner, new V3(3.6, R.h + 11.5, 0));
  anchor('sheath', G.returner, new V3(0.7, 0.2, 0));
  anchor('fan', G.lander, new V3(8, -20, 3));
  const jin0 = G.jinchan.position.clone();
  // arm poses: a name (stow, reach, lift, pour), {scoop: i, up: m} (the scoop over scoop point i), {a, b, k} (a blend)
  const armPose = (p) => {
    if (typeof p === 'string') return v.ARM[p];
    if (p.scoop !== undefined) {
      const [x, z] = SCOOP_PTS[p.scoop % SCOOP_PTS.length];
      return v.armIK(x, 0.04 + (p.up ?? 0), z);
    }
    if (p.a !== undefined) {
      const A = armPose(p.a);
      const B = armPose(p.b);
      const k = smooth(p.k);
      const o = {};
      for (const n of ['yaw', 'sh', 'el', 'wr']) o[n] = A[n] + (B[n] - A[n]) * k;
      return o;
    }
    return p;
  };

  /**
   * st: {mode, legs, lwings, owings, arm (pose name or angles), depth, spin, flag, jinchan 0..1, claws, transfer,
   *      range (m, the ascender above its docked place), sepDist (m, the orbiter backing off the returner), asc (m),
   *      explode 0..1, engine: {main, asc, orb}, fan, sheath, drogue, main, clock, section, focus, focusK}
   */
  const update = (st) => {
    const mode = st.mode ?? 'studio';
    const ex = st.explode ?? 0;
    for (const [k, g] of Object.entries(G)) if (home[k] && k !== 'container' && k !== 'jinchan') g.position.copy(home[k]).add(new V3((EXPLODE[k]?.[0] ?? 0) * ex, (EXPLODE[k]?.[1] ?? 0) * ex, 0));
    G.ascender.rotation.set(0, 0, 0);
    const surface = mode === 'landed' || mode === 'lift';
    G.lander.visible = surface || mode === 'stack' || mode === 'studio';
    G.ascender.visible = mode !== 'home';
    for (const k of ['orbiter', 'adapter', 'returner', 'truss']) G[k].visible = !surface;
    if (mode === 'dock') {
      // the ascender upside down over the truss; after the release it drifts off with the truss and the adapter
      const dd = st.dropDist ?? 0;
      G.lander.visible = false;
      G.ascender.rotation.set(Math.PI, 0, 0);
      G.ascender.position.set(0.25 * dd, DOCK_Y + (st.range ?? 0) + dd, 0);
      G.truss.position.set(0.25 * dd, home.truss.y + dd, 0);
      G.adapter.position.set(0.25 * dd, home.adapter.y + dd, 0);
    }
    if (mode === 'home') {
      G.lander.visible = false;
      G.adapter.visible = false;
      G.truss.visible = false;
      G.orbiter.position.y = home.orbiter.y - (st.sepDist ?? 0);
      G.orbiter.visible = !st.retOnly;
    }
    if (mode === 'lift') G.ascender.position.y = home.ascender.y + (st.asc ?? 0);
    v.setLegs(st.legs ?? (surface ? 1 : 0));
    v.setLanderWings(st.lwings ?? (surface ? 1 : 0));
    v.setOrbWings(st.owings ?? (surface || mode === 'stack' ? 0 : 1));
    v.setArm(armPose(st.arm ?? 'stow'));
    v.setDrill(st.depth ?? -0.02);
    v.pivots.drill.rotation.y = st.spin ?? 0;
    v.setFlag(st.flag ?? 0);
    v.setClaws(st.claws ?? 0);
    // the container: in the ascender, or pulled 1.25 m through the channel into the returner (docked)
    const yc = CE6.asc.h - 0.27 + 1.25 * (st.transfer ?? 0);
    if ((st.transfer ?? 0) > 0.99 && (st.dropped || mode === 'home')) {
      // after the drop the container rides in the returner, where the 4 strokes left it (upside down)
      if (G.container.parent !== G.returner) G.returner.add(G.container);
      G.container.position.set(0, DOCK_Y - yc - STACK.returner, 0);
      G.container.rotation.set(Math.PI, 0, 0);
    } else {
      if (G.container.parent !== G.ascender) G.ascender.add(G.container);
      G.container.position.set(0, yc, 0);
      G.container.rotation.set(0, 0, 0);
    }
    // Jinchan: drops off the -x side, drives 5 m out to the north-west and turns back to face the lander (MODEL)
    const j = st.jinchan ?? 0;
    G.jinchan.position.copy(jin0);
    G.jinchan.rotation.set(0, 0, 0);
    if (j > 0) {
      const drop = smooth(j * 6);
      const drive = smooth((j - 0.18) / 0.7);
      G.jinchan.position.set(jin0.x - 0.15 * drop - 4.2 * drive, jin0.y - (jin0.y - 0.1) * drop, jin0.z + 2.6 * drive);
      G.jinchan.rotation.set(0, 0, (Math.PI / 2) * drop);
      G.jinchan.rotateY(-Math.PI * 0.75 * smooth((j - 0.85) / 0.15));
    }
    // plumes
    const e = st.engine ?? {};
    const pl = [[plMain, e.main], [plAsc, e.asc], [plOrb, e.orb]];
    for (const [p, k] of pl) {
      p.visible = (k ?? 0) > 0.01;
      p.material.uniforms.uK.value = k ?? 0;
      p.material.uniforms.uT.value = st.clock ?? 0;
    }
    lightMain.intensity = 0.3 * (e.main ?? 0);
    lightAsc.intensity = 0.8 * (e.asc ?? 0);
    fan.visible = (st.fan ?? 0) > 0.01;
    fan.material.uniforms.uK.value = st.fan ?? 0;
    fan.material.uniforms.uT.value = st.clock ?? 0;
    // the return
    const sh = st.sheath ?? 0;
    glow.visible = sh > 0.01;
    wake.visible = sh > 0.01;
    for (const m of [glow, wake]) {
      m.material.uniforms.uK.value = sh;
      m.material.uniforms.uT.value = st.clock ?? 0;
    }
    const dk = st.drogue ?? 0;
    drogue.visible = dk > 0.01;
    drogue.scale.set(0.2 + 0.8 * dk, dk, 0.2 + 0.8 * dk);
    const mk2 = st.main ?? 0;
    main.visible = mk2 > 0.01;
    main.scale.set(0.15 + 0.85 * smooth(mk2 * 1.3 - 0.3), Math.max(0.05, smooth(mk2 * 1.6)), 0.15 + 0.85 * smooth(mk2 * 1.3 - 0.3));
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
  return {root, v, anchors, section, update, mats, G, armPose, DRILL_XZ, dirTip: new V3(0, -1, 0)};
}
export {CE6, STACK, smooth};
