// Luna 16 for the teardown (scripts/crafts/luna16.mjs, scripts/crafts/LUNA16-FACTS.md, luna16-shared/FACTS.md): one
// builder instance posed per frame, plus what the builder does not carry:
//  - the plumes: the KTDU-417 main chamber, its two verniers, the return rocket's engine (hypergolic exhaust in vacuum
//    is near invisible: the faint cones are MINH HỌA), a weak light under each nozzle;
//  - the two drill-area lamps [S] as spot lights from the lamp boxes on the outrigger;
//  - the drill: swing, the string's travel to the ground and 35 cm in [S], its spin while drilling, the core inside it
//    growing with the depth, then up and over into the capsule's hatch;
//  - the capsule alone for the return: the plasma sheath on entry (MINH HỌA glow, strength from the model's heating
//    ∝ rho v^3), the drogue (1.5 m^2) and the main canopy (10 m^2) [S areas, M shapes and colours];
//  - the section: the plane x = 0 of the craft (through the axis and the drill), the -x half kept.
// Page frame = the builder's: +y up the axis, y = 0 under the footpads, the drill on -z.
import * as THREE from 'three';
import {buildLuna16, L16} from '../../scripts/crafts/luna16.mjs';

const V3 = THREE.Vector3;
const Y = new V3(0, 1, 0);
export const PART_GROUP = {
  kt: ['kt', 'ktdu'],
  drill: ['drill'],
  asc: ['ascent'],
  cap: ['capsule'],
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
      void main(){ float f = 1.0 - abs(dot(vN, vV)); float front = smoothstep(-0.3, 0.9, -normalize(vP).y);
        float a = uK * (0.25 + 0.75 * pow(f, 1.5)) * (0.55 + 0.45 * front) * (0.92 + 0.08 * sin(uT * 80.0 + vP.x * 30.0));
        vec3 c = mix(vec3(1.0, 0.45, 0.18), vec3(1.0, 0.86, 0.62), front * (1.0 - f));
        gl_FragColor = vec4(c * a * 1.6, a); }`,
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
        gl_FragColor = vec4(vec3(1.0, 0.55, 0.25) * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

// a canopy: a dome of gores (alternating colours [M]) with a vent, the lines to a confluence above the capsule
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
    // a scallop between the lines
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
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, d, 4), lm);
    l.position.copy(top).multiplyScalar(0.5);
    l.quaternion.setFromUnitVectors(Y, top.clone().normalize());
    g.add(l);
  }
  return g;
}

export function buildCraft() {
  const root = new THREE.Group();
  const v = buildLuna16({fill: {kt: 0.06, ascent: 1.0}});
  v.setSidePackages(false);
  root.add(v.root);
  const P = v.pivots;
  // ------------------------------------------------------------ the drill: where the crown meets the ground in the drill pose
  v.setDrill(1);
  const tip = new V3();
  const findTip = (s) => {
    v.setExtend(s);
    v.root.updateMatrixWorld(true);
    return v.anchors.drill_tip.getWorldPosition(tip).y;
  };
  let lo = -0.3;
  let hi = 0.8;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (findTip(m) > 0) lo = m;
    else hi = m;
  }
  const S0 = lo; // the extension at ground contact
  findTip(S0);
  const DRILL_XZ = new V3(tip.x, 0, tip.z);
  // the drill axis in the drill pose (for the hole and the section's slab)
  const dirTip = new V3();
  {
    const a = new V3();
    findTip(S0 + 0.2);
    a.copy(tip);
    findTip(S0);
    dirTip.copy(a).sub(tip).normalize();
  }
  v.setDrill(0);
  v.setExtend(-0.02);
  // the regolith core inside the string (builder mesh): scaled with the depth drilled
  let core = null;
  v.root.traverse((o) => {
    if (o.isMesh && /Regolith core/.test(o.name)) core = o;
  });
  const core0 = core ? {p: core.position.clone(), s: core.scale.clone()} : null;
  // ------------------------------------------------------------ plumes, lights
  const mk = (r0, r1, L, parent, at, warm = 1) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, L, 32, 6, true), plumeMat(warm));
    m.position.copy(at).add(new V3(0, -L / 2, 0));
    m.userData.noAO = true;
    m.visible = false;
    m.renderOrder = 5;
    parent.add(m);
    return m;
  };
  const E = L16.ktdu;
  const plMain = mk(E.re * 0.95, 2.4, 9, v.root, new V3(0, E.exit, 0));
  const plV = [1, -1].map((s) => mk(0.05, 0.6, 2.6, v.root, new V3(s * 0.33, 0.4, 0)));
  const ascExit = new V3(0, 1.8 - L16.sep, 0);
  const plAsc = mk(0.13, 2.0, 8, P.ascent, ascExit, 1.1);
  const lightMain = new THREE.PointLight('#ffb27a', 0, 30, 1.6);
  lightMain.position.set(0, -0.6, 0);
  v.root.add(lightMain);
  const lightAsc = new THREE.PointLight('#ffb27a', 0, 30, 1.6);
  lightAsc.position.copy(ascExit).add(new V3(0, -0.8, 0));
  P.ascent.add(lightAsc);
  // the lamps on the outrigger crossbar (builder: boxes at x = +-0.18, ≈1.46 m up, z = -1.0), aimed at the drill spot
  const lamps = [1, -1].map((s) => {
    const L = new THREE.SpotLight('#fff1dc', 0, 12, 0.62, 0.55, 1.4);
    L.position.set(s * 0.18, 1.44, -1.02);
    L.target.position.copy(DRILL_XZ).add(new V3(0, 0, 0));
    v.root.add(L, L.target);
    return L;
  });
  // ------------------------------------------------------------ the capsule's return: sheath, wake, chutes
  const capP = P.capsule;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(L16.cap.R * 1.5, 48, 24), glowMat());
  glow.userData.noAO = true;
  glow.visible = false;
  glow.renderOrder = 6;
  capP.add(glow);
  const wake = new THREE.Mesh(new THREE.CylinderGeometry(L16.cap.R * 1.2, L16.cap.R * 0.4, 7, 32, 8, true), wakeMat());
  wake.position.y = 3.6; // behind the capsule: the entry is flown heat shield first (page -y forward)
  wake.userData.noAO = true;
  wake.visible = false;
  wake.renderOrder = 6;
  capP.add(wake);
  const drogue = canopy(0.69, 0.42, 2.6, ['#f2efe6', '#d9692e'], 'Drogue (1.5 m²)');
  drogue.position.y = L16.cap.R;
  drogue.visible = false;
  capP.add(drogue);
  const main = canopy(1.8, 1.1, 4.2, ['#f2efe6', '#d9692e'], 'Main canopy (10 m²)');
  main.position.y = L16.cap.R;
  main.visible = false;
  capP.add(main);
  const ascOthers = P.ascent.children.filter((c) => c !== capP);

  // ------------------------------------------------------------ materials per group (ghosting, the section)
  const groups = {kt: v.groups.kt, ktdu: v.groups.ktdu, drill: P.drillAzimuth, ascent: P.ascent, capsule: capP};
  const section = new THREE.Plane(new V3(-1, 0, 0), 0);
  const secLocal = new THREE.Plane(new V3(-1, 0, 0), 0);
  const mats = {};
  const keyOf = (o) => {
    let best = 'kt';
    let depth = 1e9;
    for (const [k, g] of Object.entries(groups)) {
      let d = 0;
      for (let p = o; p; p = p.parent, d++)
        if (p === g) {
          if (d < depth) {
            depth = d;
            best = k;
          }
          break;
        }
    }
    return best;
  };
  const cache = new Map();
  const skip = new Set([plMain, ...plV, plAsc, glow, wake]);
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
  anchor('kt', v.groups.kt, new V3(0.75, 1.05, 0.55));
  anchor('ktdu', v.groups.ktdu, new V3(0.12, 0.42, 0.18));
  anchor('vernier', v.groups.ktdu, new V3(0.36, 0.45, 0));
  anchor('leg', v.groups.kt, new V3(1.05, 0.45, 1.05));
  anchor('drillUnit', P.drillArm, new V3(0, 1.2, 0.68));
  anchor('lamp', v.groups.kt, new V3(0.18, 1.46, -1.02));
  anchor('torus', v.groups.kt, new V3(0.55, 1.72, 0.3));
  anchor('asc', P.ascent, new V3(0.45, 0.55, 0.4));
  anchor('ascEngine', P.ascent, new V3(0.1, -0.02, 0.1));
  anchor('cyl', P.ascent, new V3(0.2, 1.05, 0.2));
  anchor('cap', capP, new V3(0.15, 0.12, 0.15));
  anchor('hatch', capP, new V3(0, -0.08, -0.24));
  anchor('mainChute', capP, new V3(0.9, 5.2, 0));

  const q = new THREE.Quaternion();
  /**
   * st: {drill: {swing, feed, depth, insert, hatch, spin, cored}, lamps 0..1, ascent (m up from the KT), kt (bool shown),
   *      capsuleOnly, capSep (m), engine: {main, vern, asc} 0..1, sheath 0..1, drogue 0..1, main 0..1, clock,
   *      section 0..1, focus, focusK}
   */
  const update = (st) => {
    const d = st.drill ?? {};
    v.setDrill(d.swing ?? 0);
    // the string: stowed -0.02; in the drill pose run down to the ground, then the depth; in the capsule +insert
    const sw = d.swing ?? 0;
    const ext = sw > 0.999 ? -0.02 + (S0 + 0.02) * (d.feed ?? 0) + (d.depth ?? 0) : -0.02 + 0.08 * (d.insert ?? 0);
    v.setExtend(ext);
    P.drillExtend.quaternion.setFromAxisAngle(new V3(0, Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)), d.spin ?? 0);
    v.setHatch(d.hatch ?? 0);
    if (core) {
      const k = Math.max(0.001, Math.min(1, (d.cored ?? 0) / 0.35));
      core.scale.set(core0.s.x, core0.s.y * k, core0.s.z);
      core.visible = (d.cored ?? 0) > 0.002 && !(d.coreIn ?? false);
    }
    v.setAscent(st.ascent ?? 0);
    v.groups.kt.visible = st.kt !== false;
    const capOnly = !!st.capsuleOnly;
    for (const c of ascOthers) c.visible = !capOnly;
    capP.position.y = L16.cap.c - L16.sep + (st.capSep ?? 0);
    // plumes
    const e = st.engine ?? {};
    plMain.visible = (e.main ?? 0) > 0.01;
    plMain.material.uniforms.uK.value = e.main ?? 0;
    for (const p of plV) {
      p.visible = (e.vern ?? 0) > 0.01;
      p.material.uniforms.uK.value = e.vern ?? 0;
    }
    plAsc.visible = (e.asc ?? 0) > 0.01;
    plAsc.material.uniforms.uK.value = e.asc ?? 0;
    for (const p of [plMain, ...plV, plAsc]) p.material.uniforms.uT.value = st.clock ?? 0;
    lightMain.intensity = 6 * Math.max(e.main ?? 0, 0.35 * (e.vern ?? 0)) * (st.plumeLight ?? 1);
    lightAsc.intensity = 8 * (e.asc ?? 0) * (st.plumeLight ?? 1);
    for (const L of lamps) L.intensity = 9 * (st.lamps ?? 0);
    // the return
    const sh = st.sheath ?? 0;
    glow.visible = sh > 0.01;
    wake.visible = sh > 0.01;
    glow.material.uniforms.uK.value = sh;
    wake.material.uniforms.uK.value = sh;
    glow.material.uniforms.uT.value = st.clock ?? 0;
    wake.material.uniforms.uT.value = st.clock ?? 0;
    const dk = st.drogue ?? 0;
    drogue.visible = dk > 0.01;
    drogue.scale.set(0.2 + 0.8 * dk, dk, 0.2 + 0.8 * dk);
    const mk2 = st.main ?? 0;
    main.visible = mk2 > 0.01;
    main.scale.set(0.15 + 0.85 * smooth(mk2 * 1.3 - 0.3), Math.max(0.05, smooth(mk2 * 1.6)), 0.15 + 0.85 * smooth(mk2 * 1.3 - 0.3));
    // the section and the ghosting
    root.updateMatrixWorld(true);
    const sec = (st.section ?? 0) > 0.001;
    secLocal.constant = sec ? (1 - st.section) * 2.4 : 0;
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
    q.identity();
  };
  return {root, v, anchors, section, update, mats, DRILL_XZ, dirTip, S0, lamps};
}
export {L16, smooth};
