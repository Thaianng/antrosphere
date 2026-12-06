// Mars 3 for the teardown (scripts/crafts/mars3.mjs, scripts/crafts/MARS3-FACTS.md): two instances of the builder.
//  - the stack (orbiter + descent vehicle) for the arrival and the parts tour: the lander leaves along the stack's +y,
//    the transfer motor burns, the lander turns, spins, drops its joint frame; in the tour it comes apart along +y;
//  - the descent vehicle (SA) alone for the descent and the ground: the cone in front, the pilot chute (13 m²) and the
//    main chute (140 m², reefed, then full) behind, the cone falling away, the soft-landing motor and the side rocket
//    pulling the chute and its container away, the station dropping, then on the ground the cover thrown off, the four
//    petals, the antennas, the mast. Its frame: origin at the station's centre, +y the vehicle's axis (cone at -y).
// The chutes' shape and colour are MODEL (no source), sizes from the areas [S]; the motor's plumes MINH HỌA.
import * as THREE from 'three';
import {buildMars3, buildMars3Lander, M3} from '../../scripts/crafts/mars3.mjs';

const V3 = THREE.Vector3;
export const SECTION_N = new V3(0, 0, -1);
export const PART_GROUP = {orbiter: ['orbiter'], shield: ['shield', 'frame'], chute: ['pm'], station: ['station', 'cover'], petals: ['station'], propm: ['station']};
const CUT = /cutaway|foam|tank|module|container|shell|absorber|cover/i;

function plumeMat(c0 = [1.0, 0.75, 0.45]) {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float core = pow(clamp(abs(dot(vN, vV)), 0.0, 1.0), 1.4);
        float a = uK * core * pow(y, 1.5) * 0.5 * (0.88 + 0.12 * sin(uT * 70.0 + y * 25.0));
        vec3 c = mix(vec3(${c0.join(',')}), vec3(1.0, 0.97, 0.9), core);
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
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float r = length(vP.xz) / 1.65; float core = 1.0 - smoothstep(0.0, 1.05, r);
        float rim = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 2.0);
        float a = uK * (0.55 * core + 0.6 * rim) * (0.9 + 0.1 * sin(uT * 31.0 + r * 9.0));
        vec3 c = mix(vec3(1.0, 0.42, 0.16), vec3(1.0, 0.86, 0.66), core);
        gl_FragColor = vec4(c * a * 1.6, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    toneMapped: false,
  });
}

/** a round canopy of area S (m², [S]); apex +y, skirt at y = 0; lines to the confluence at -L (MODEL shape) */
function buildCanopy(S, name, stripes) {
  const g = new THREE.Group();
  g.name = name;
  const R = Math.sqrt(S / Math.PI) * 1.05; // inflated radius ≈ nominal (MODEL)
  const prof = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    prof.push(new THREE.Vector2(Math.max(0.02, R * Math.sin((u * Math.PI) / 2) * (0.82 + 0.18 * u)), 0.62 * R * Math.cos((u * Math.PI) / 2)));
  }
  prof.reverse();
  const n = 28;
  const geo = new THREE.LatheGeometry(prof, n * 4);
  // gores: alternating colour stripes (MODEL)
  const col = [];
  const p = geo.attributes.position;
  const ca = new THREE.Color(stripes[0]);
  const cb = new THREE.Color(stripes[1]);
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = Math.floor((((a / (Math.PI * 2)) * n + n) % n)) % 2;
    const c = k ? ca : cb;
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const cloth = new THREE.MeshStandardMaterial({name: `${name} cloth`, color: 0xffffff, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide});
  const dome = new THREE.Mesh(geo, cloth);
  dome.castShadow = true;
  g.add(dome);
  const L = 1.4 * 2 * R;
  const pos = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pos.push(Math.cos(a) * R * 0.98, 0, Math.sin(a) * R * 0.98, 0, -L, 0);
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: 0xd9d4c8, transparent: true, opacity: 0.8}));
  g.add(lines);
  return {g, R, L, dome, lines};
}

function ghostable(groups) {
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const mats = {};
  for (const [k, g] of Object.entries(groups)) {
    const cache = new Map();
    mats[k] = [];
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      // a group nested in another: the inner one owns it
      for (let q = o.parent; q && q !== g; q = q.parent) if (Object.values(groups).includes(q)) return;
      const cut = CUT.test(o.name) || o.userData.cutaway;
      const key = o.material.uuid + (cut ? 'c' : '');
      if (!cache.has(key)) {
        const m = o.material.clone();
        m.userData = {cut, op: m.opacity, tr: m.transparent};
        cache.set(key, m);
        mats[k].push(m);
      }
      o.material = cache.get(key);
      o.castShadow = true;
      o.receiveShadow = true;
      // cutaway-only meshes (propellants, foam, chute packs) show only with the section
      if (o.userData.cutaway) o.userData.cutOnly = true;
    });
  }
  return {section, mats};
}
const applyGhost = (mats, section, st, cutOnly) => {
  const sec = (st.section ?? 0) > 0.001;
  section.constant = sec ? 0.01 + (1 - st.section) * 2.0 : 0;
  const fg = st.focus ? PART_GROUP[st.focus] : null;
  const fk = st.focusK ?? 0;
  for (const [k, list] of Object.entries(mats)) {
    const ghost = fg && !fg.includes(k) ? fk : 0;
    for (const m of list) {
      m.clippingPlanes = sec && m.userData.cut ? [section] : null;
      m.transparent = m.userData.tr || ghost > 0.01;
      m.opacity = m.userData.op * (1 - 0.9 * ghost);
      m.depthWrite = ghost < 0.5;
    }
  }
  for (const o of cutOnly) o.visible = sec;
};

export function buildCraft() {
  const root = new THREE.Group();
  // ================================================================ the stack
  const S = buildMars3();
  const stack = new THREE.Group();
  stack.add(S.root);
  root.add(stack);
  const sp = S.pivots;
  const sLd = sp.lander;
  const sJf = sp.jointFrame;
  const sAe = sp.aeroshell;
  const sSt = sp.station;
  const sUc = sp.upperCover;
  const sPm = sp.parachute;
  const sStHolder = sSt.parent;
  const stHome = sStHolder.position.clone();
  // the transfer motor's plume (MINH HỌA), down the joint frame's -y
  const tmPlume = plumeMat();
  const tm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.05, 2.6, 24, 4, true), tmPlume);
  tm.position.y = -1.3;
  tm.userData.noAO = true;
  sJf.add(tm);
  const sGroups = {orbiter: S.groups.orbiter, frame: sJf, shield: sAe, station: sSt, cover: sUc, pm: sPm};
  const sG = ghostable(sGroups);
  const sCutOnly = [];
  S.root.traverse((o) => o.isMesh && o.userData.cutaway && sCutOnly.push(o));

  // ================================================================ the descent vehicle
  const L = buildMars3Lander({state: 'attached'});
  const lp = L.pivots;
  const vehicle = new THREE.Group();
  vehicle.add(L.root);
  root.add(vehicle);
  L.root.updateMatrixWorld(true);
  const stW = new V3();
  lp.station.getWorldPosition(stW);
  L.root.position.sub(stW); // origin at the station's centre
  L.root.updateMatrixWorld(true);
  const lJf = lp.jointFrame;
  const lAe = lp.aeroshell;
  const lSt = lp.station;
  const lUc = lp.upperCover;
  const lPm = lp.parachute;
  lJf.visible = false; // dropped before entry
  // PrOP-M never left the station [S]: stowed, as built
  // the parachute container: taken out of the station so it can fly off with the chute
  const pmHolder = new THREE.Group();
  root.add(pmHolder);
  const pmHome = new THREE.Matrix4();
  {
    vehicle.updateMatrixWorld(true);
    lPm.updateMatrixWorld(true);
    pmHome.copy(lPm.matrixWorld);
    pmHolder.add(lPm);
    lPm.position.set(0, 0, 0);
    lPm.quaternion.identity();
    lPm.matrix.identity();
  }
  // the cone's home transform, so it can fall away
  const aeHome = lAe.position.clone();
  // the heat glow on the cone's front
  const gm = glowMat();
  {
    const C = M3.cone;
    const T60 = Math.tan(Math.PI / 6);
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const r = (C.R * 1.03 * i) / 12;
      pts.push(new THREE.Vector2(r, r * T60 - 0.05));
    }
    const glow = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), gm);
    glow.userData.noAO = true;
    glow.frustumCulled = false;
    lAe.add(glow);
    glow.rotation.x = 0;
    gm.glow = glow;
  }
  // the soft-landing motor (in the container): four plumes down and out (MINH HỌA)
  const smPlume = plumeMat([1.0, 0.7, 0.4]);
  const smPlumes = [];
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.03, 1.4, 16, 3, true), smPlume);
    const d = new V3(Math.sin(a) * 0.5, -1, Math.cos(a) * 0.5).normalize();
    p.quaternion.setFromUnitVectors(new V3(0, -1, 0), d);
    p.position.copy(d).multiplyScalar(0.7).add(new V3(Math.sin(a) * 0.38, 0.1, Math.cos(a) * 0.38));
    p.userData.noAO = true;
    lPm.add(p);
    smPlumes.push(p);
  }
  // the chutes, each from the container's top
  const pilot = buildCanopy(13, 'Pilot chute (13 m²)', ['#f2efe6', '#e0622a']);
  const main = buildCanopy(140, 'Main chute (140 m²)', ['#f4f1ea', '#d8572a']);
  const pilotH = new THREE.Group();
  const mainH = new THREE.Group();
  pilotH.add(pilot.g);
  mainH.add(main.g);
  root.add(pilotH, mainH);
  // the lid that the pilot chute pulls off (part of the container's mesh: the lid is drawn as a small extra disc)
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.05, 48), new THREE.MeshStandardMaterial({name: 'Parachute container lid', color: 0xd9dcdf, roughness: 0.5, metalness: 0.3}));
  lid.castShadow = true;
  root.add(lid);
  const lGroups = {shield: lAe, station: lSt, cover: lUc, pm: lPm};
  const lG = ghostable(lGroups);
  const lCutOnly = [];
  L.root.traverse((o) => o.isMesh && o.userData.cutaway && lCutOnly.push(o));
  lPm.traverse((o) => o.isMesh && o.userData.cutaway && lCutOnly.push(o));

  const anchors = {...S.anchors};
  const lAnchors = {...L.anchors};
  const mk = (k, parent, x, y, z, set = anchors) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    set[k] = o;
  };
  // stack anchors (parts tour)
  mk('orbTank', S.groups.orbiter, 0.66, 1.5, 0);
  mk('orbEngine', S.groups.orbiter, 0.3, 0.2, 0);
  mk('orbWing', S.groups.orbiter, 2.4, 1.8, 0);
  mk('orbHga', S.groups.orbiter, 0, 2.0, 1.6);
  mk('cone', sAe, 1.3, 0.75, 0);
  mk('frameMotor', sJf, 0.16, 0.2, 0);
  mk('pm', sPm, 0.39, 0.2, 0);
  mk('station', sSt, 0.6, -0.2, 0);
  mk('cover', sUc, 0.4, 0.4, 0);
  mk('petal', sSt, 0.5, 0.3, 0.3);
  mk('cams', sSt, 0, 0.42, 0.12);
  mk('propm', sSt, 0, 0.15, -0.36);
  // vehicle anchors (descent and ground)
  mk('cone', lAe, 1.45, 0.85, 0, lAnchors);
  mk('pm', lPm, 0.39, 0.2, 0, lAnchors);
  mk('pilot', pilot.g, 0, 0.6 * pilot.R, 0, lAnchors);
  mk('main', main.g, 0, 0.62 * main.R, 0, lAnchors);
  mk('petal', lSt, 0.55, 0.1, 0.35, lAnchors);
  mk('cams', lSt, 0, 0.44, 0.12, lAnchors);
  mk('ant', lSt, 0.25, 0.55, 0.0, lAnchors);
  mk('mast', lSt, 0.2, 0.42, 0.15, lAnchors);
  mk('station', lSt, -0.5, -0.3, 0, lAnchors);

  const _q = new THREE.Quaternion();
  const UP = new V3(0, 1, 0);
  const qY = (v) => new THREE.Quaternion().setFromUnitVectors(UP, v.clone().normalize());
  /**
   * st.mode 'stack': {stackQ, sep (m the lander is out along +y), ldQ (the lander's turn, in the stack frame), spin
   *   (rad), frameAway (m, -1 attached), burn 0..1, explode 0..1 (tour), petals, coverOff}
   * st.mode 'vehicle': {vQ (the vehicle's attitude, world), heat 0..1, pilot {k, dir} | null, main {k (0 packed .. 1),
   *   reef 0..1 (1 = full), dir, side (m)}, lidAway (m), coneAway (m), coneOn, pmOff (container + chute away, m),
   *   release (m the station has dropped below the container: unused, the station is the origin), motor 0..1,
   *   ground {cover (s since the cut, -1), petals, ant, mast}}
   */
  const update = (st) => {
    const Tm = st.clock ?? 0;
    const stackOn = st.mode === 'stack';
    stack.visible = stackOn;
    vehicle.visible = !stackOn;
    pmHolder.visible = !stackOn;
    lid.visible = false;
    pilotH.visible = false;
    mainH.visible = false;
    if (stackOn) {
      stack.quaternion.copy(st.stackQ ?? _q.identity());
      // the lander out along the stack's +y, turned and spun about its own separation plane
      const ex = st.explode ?? 0;
      sLd.position.set(0, M3.sep + (st.sep ?? 0) + 0.8 * ex, 0);
      sLd.quaternion.copy(st.ldQ ?? _q.identity());
      if (st.spin) sLd.quaternion.multiply(_q.setFromAxisAngle(UP, st.spin));
      // the joint frame left behind
      const fa = st.frameAway ?? -1;
      sJf.visible = fa < 400;
      sJf.position.set(0, fa > 0 ? -fa : -0.0, 0);
      sJf.rotation.set(fa > 0 ? 0.02 * fa : 0, 0, fa > 0 ? 0.013 * fa : 0);
      if (fa < 0) sJf.position.y = -0.6 * ex;
      tmPlume.uniforms.uK.value = st.burn ?? 0;
      tmPlume.uniforms.uT.value = Tm;
      tm.visible = (st.burn ?? 0) > 0.001;
      // the tour: the cone, the station, the container spread along +y
      sAe.position.y = M3.cone.yA - M3.sep - 0.0 * ex;
      sStHolder.position.copy(stHome).add(new V3(0, 1.6 * ex, 0));
      sPm.position.y = 0.53 + 1.1 * ex;
      sUc.position.y = 0.02 + 0.55 * ex + 1.2 * (st.coverOff ?? 0);
      sUc.visible = (st.coverOff ?? 0) < 0.99;
      S.setPetals(st.petals ?? 0);
      S.setAntennas(st.petals ?? 0);
      // the orbiter's wings, dish: as built
      // keep the lander's separation plane at the origin until the tour
      stack.position.set(0, 0, 0);
      const o = new V3(0, M3.sep + (st.sep ?? 0), 0).applyQuaternion(stack.quaternion);
      stack.position.copy(o).negate().add(st.stackPos ?? new V3());
      applyGhost(sG.mats, sG.section, st, sCutOnly);
      return;
    }
    // ---------------------------------------------------------------- the vehicle
    vehicle.quaternion.copy(st.vQ ?? _q.identity());
    vehicle.position.set(0, 0, 0);
    vehicle.updateMatrixWorld(true);
    // the cone: on, or falling away ahead (along the vehicle's -y), tumbling
    const ca = st.coneAway ?? 0;
    lAe.visible = st.coneOn !== false && ca < 900;
    lAe.position.copy(aeHome).add(new V3(0, -ca, 0));
    lAe.rotation.set(0, 0, Math.min(2.5, ca * 0.02));
    gm.uniforms.uK.value = st.heat ?? 0;
    gm.uniforms.uT.value = Tm;
    gm.glow.visible = (st.heat ?? 0) > 0.002;
    // the container: home on the station, or off with the chute
    const pmOff = st.pmOff;
    pmHolder.matrix.copy(pmHome);
    pmHolder.matrixAutoUpdate = false;
    {
      const m = new THREE.Matrix4().compose(new V3(), vehicle.quaternion, new V3(1, 1, 1));
      pmHolder.matrix.premultiply(m);
      if (pmOff) pmHolder.matrix.premultiply(new THREE.Matrix4().makeTranslation(pmOff.x, pmOff.y, pmOff.z));
    }
    pmHolder.visible = st.pmOn !== false;
    pmHolder.updateMatrixWorld(true);
    smPlume.uniforms.uK.value = st.motor ?? 0;
    smPlume.uniforms.uT.value = Tm;
    for (const p of smPlumes) p.visible = (st.motor ?? 0) > 0.001;
    // the chutes, tied to the container's top
    const top = new V3(0, 0.33, 0);
    lPm.localToWorld(top);
    root.worldToLocal(top);
    const hang = (H, C, ch) => {
      if (!ch || ch.k <= 0.001) return;
      H.visible = true;
      const dir = (ch.dir ?? UP).clone().normalize();
      const k = ch.k;
      const reef = ch.reef ?? 1;
      const len = C.L * Math.max(0.12, k);
      H.position.copy(top).addScaledVector(dir, len);
      if (ch.side) H.position.add(ch.side);
      H.quaternion.copy(qY(dir));
      const sx = (0.08 + 0.92 * k) * (0.25 + 0.75 * reef);
      C.g.scale.set(sx, Math.max(0.25, k) * (1.3 - 0.3 * reef), sx);
      C.lines.material.opacity = 0.8 * Math.min(1, k * 2);
    };
    hang(pilotH, pilot, st.pilot);
    hang(mainH, main, st.main);
    // the lid pulled off by the pilot chute
    if (st.lidAway !== undefined && st.lidAway >= 0) {
      lid.visible = st.lidAway < 200;
      const dir = (st.pilot?.dir ?? UP).clone().normalize();
      lid.position.copy(top).addScaledVector(dir, 0.05 + st.lidAway);
      lid.quaternion.copy(qY(dir));
    }
    // on the ground
    const g = st.ground;
    if (g) {
      lUc.visible = g.cover < 30;
      lUc.position.set(g.cover > 0 ? 0.9 * g.cover : 0, 0.02 + (g.cover > 0 ? 2.2 * g.cover - 1.86 * g.cover * g.cover : 0), 0);
      if (g.cover > 0 && lUc.position.y < -0.4) lUc.position.y = -0.4;
      lUc.rotation.set(0, 0, g.cover > 0 ? -Math.min(1.9, 1.6 * g.cover) : 0);
      L.setPetals(g.petals);
      L.setAntennas(g.ant);
      lp.metMast.quaternion.setFromAxisAngle(new V3(0, 0, 1), 1.9 * g.mast);
    } else {
      lUc.visible = true;
      lUc.position.set(0, 0.02, 0);
      lUc.rotation.set(0, 0, 0);
      L.setPetals(0);
      L.setAntennas(0);
      lp.metMast.quaternion.identity();
    }
    applyGhost(lG.mats, lG.section, st, lCutOnly);
  };
  return {root, S, L, anchors, lAnchors, update, stack, vehicle, pilot, main};
}
export {M3};
