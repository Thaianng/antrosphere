// Voskhod 2 for the teardown (scripts/crafts/voskhod2.mjs, scripts/crafts/VOSKHOD2-FACTS.md, voskhod2-shared/FACTS.md):
// the 3KD with the Volga airlock from one builder instance, plus Leonov outside in his Berkut suit with the KP-55 pack
// on his back and the 5.35 m tether (a figure jointed at shoulders, elbows, hips and knees; posture MODEL).
//  - the airlock inflates (setAirlock), hatches open, the whole airlock leaves along its axis after the EVA;
//  - the suit swells with `balloon` 0..1 (the stiffening Leonov fought; the size change is MINH HỌA, the pressure real);
//  - the TDU-1 plume for the retro-burn (faint hypergolic plume in vacuum: MINH HỌA);
//  - the section: one plane through the hatch axis (cabin, both couches, the airlock tube open).
// Page frame = the builder's frame: +y up the craft's axis (y = 0 at the TDU nozzle exit), the hatch axis in the x-y plane.
import * as THREE from 'three';
import {buildVoskhod2, V2} from '../../scripts/crafts/voskhod2.mjs';
import {N_ENTRY, VK} from '../../scripts/crafts/vostok.mjs';

const V3 = THREE.Vector3;
const Y = new V3(0, 1, 0);
export const SECTION_N = new V3(0, 0, -1);
export const AX = N_ENTRY.clone(); // the hatch / airlock axis
export const CEN = new V3(0, VK.C, 0); // the sphere centre
export const H_TOP = V2.hFab + V2.Ldep + V2.ringUp; // sphere centre -> the top of the upper ring, inflated
export const TETHER = 5.35;
// a part -> the builder groups that stay solid when it is looked at
export const PART_GROUP = {
  sa: ['sa', 'cabin', 'crew0', 'crew1', 'hatchTransfer', 'chuteHatch'],
  airlock: ['airlock', 'fabric', 'upperRing', 'baseRing', 'bottles', 'mount', 'outerHatch'],
  suit: ['eva'],
  retro: ['backupRetro', 'chuteHatch'],
  pa: ['pa', 'straps0', 'straps1', 'straps2', 'straps3', 'mast'],
};
const NO_CUT = /^(crew\d|eva|bottles|backupRetro|pa|straps\d|mast)$/;

const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

// ------------------------------------------------------------ Leonov in the Berkut EVA suit (MODEL figure)
function helmetTex() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#ecebe6';
  g.fillRect(0, 0, 512, 256);
  // the red СССР across the helmet's brow [S: painted on before the flight]
  g.fillStyle = '#c4231c';
  g.font = 'bold 54px Arial, sans-serif';
  g.textAlign = 'center';
  g.fillText('СССР', 128, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function buildLeonov(mats) {
  const root = new THREE.Group();
  root.name = 'Leonov (Berkut EVA suit)';
  const cap = (r, len, mat, name) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 18), mat);
    m.name = name;
    return m;
  };
  // the body frame: +y head, +z chest (front), x to his left; origin at the pelvis
  const torso = new THREE.Group();
  root.add(torso);
  const chest = cap(0.19, 0.36, mats.suit, 'Berkut torso');
  chest.position.y = 0.32;
  chest.scale.set(1.08, 1, 0.82);
  torso.add(chest);
  const pelvis = cap(0.16, 0.16, mats.suit, 'Berkut pelvis');
  pelvis.rotation.z = Math.PI / 2;
  pelvis.position.y = 0.02;
  torso.add(pelvis);
  // the KP-55 life-support pack on the back (oxygen for ~45 min) [S existence; size MODEL]
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.52, 0.16), mats.pack);
  pack.name = 'KP-55 backpack';
  pack.position.set(0, 0.34, -0.25);
  torso.add(pack);
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.46, 16), mats.packTank);
    b.name = 'KP-55 oxygen bottle';
    b.position.set(0.12 * s, 0.34, -0.34);
    torso.add(b);
  }
  // the chest unit with the tether and the umbilical
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.07), mats.pack);
  box.name = 'Suit chest unit';
  box.position.set(0.04, 0.3, 0.17);
  torso.add(box);
  const neck = new THREE.Group();
  neck.position.y = 0.66;
  torso.add(neck);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 36, 24), mats.helmet);
  helm.name = 'Berkut helmet';
  helm.position.y = 0.1;
  neck.add(helm);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.172, 32, 16, Math.PI * 0.16, Math.PI * 0.68, Math.PI * 0.36, Math.PI * 0.32), mats.visor);
  visor.name = 'Berkut visor (sun filter)';
  visor.position.y = 0.1;
  neck.add(visor);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 10, 32), mats.metal);
  ring.name = 'Helmet neck ring';
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.04;
  neck.add(ring);
  const limb = (parent, at, r1, l1, r2, l2, endR, name, endMat) => {
    const j1 = new THREE.Group();
    j1.position.copy(at);
    parent.add(j1);
    const a = cap(r1, l1, mats.suit, `Berkut ${name} upper`);
    a.position.y = -l1 / 2 - r1 * 0.4;
    j1.add(a);
    const j2 = new THREE.Group();
    j2.position.y = -l1 - r1 * 0.6;
    j1.add(j2);
    const b = cap(r2, l2, mats.suit, `Berkut ${name} lower`);
    b.position.y = -l2 / 2 - r2 * 0.5;
    j2.add(b);
    const e = new THREE.Mesh(endR.geo, endMat);
    e.name = `Berkut ${name} ${endR.n}`;
    e.position.copy(endR.at(l2, r2));
    j2.add(e);
    return {j1, j2, parts: [a, b]};
  };
  const glove = {geo: new THREE.SphereGeometry(0.058, 16, 10), n: 'glove', at: (l) => new V3(0, -l - 0.1, 0)};
  const boot = {geo: new THREE.BoxGeometry(0.12, 0.11, 0.27), n: 'boot', at: (l) => new V3(0, -l - 0.13, 0.06)};
  const arms = [1, -1].map((s) => limb(torso, new V3(0.25 * s, 0.56, 0), 0.07, 0.24, 0.06, 0.22, glove, s > 0 ? 'left arm' : 'right arm', mats.glove));
  const legs = [1, -1].map((s) => limb(torso, new V3(0.11 * s, -0.04, 0), 0.09, 0.34, 0.077, 0.34, boot, s > 0 ? 'left leg' : 'right leg', mats.boot));
  // the suit's metal fittings: glove and boot cuffs, the waist ring (MODEL)
  for (const L of [...arms, ...legs]) {
    const isArm = arms.includes(L);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(isArm ? 0.06 : 0.08, 0.014, 8, 24), mats.metal);
    cuff.name = isArm ? 'Glove cuff ring' : 'Boot cuff ring';
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = isArm ? -0.3 : -0.4;
    L.j2.add(cuff);
  }
  {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.018, 8, 36), mats.suitDark);
    w.name = 'Suit waist band';
    w.rotation.x = Math.PI / 2;
    w.position.y = 0.12;
    w.scale.set(1.05, 0.82, 1);
    torso.add(w);
    // the restraint straps over the chest (MODEL)
    for (const s of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.02), mats.suitDark);
      st.name = 'Suit restraint strap';
      st.position.set(0.1 * s, 0.34, 0.165);
      torso.add(st);
    }
  }
  const suitParts = [chest, pelvis, ...arms.flatMap((a) => a.parts), ...legs.flatMap((a) => a.parts)];
  const base = suitParts.map((m) => m.scale.clone());
  const chestAnchor = new THREE.Object3D();
  chestAnchor.position.set(0.04, 0.3, 0.22);
  torso.add(chestAnchor);
  const hand = new THREE.Object3D();
  hand.position.set(0, -0.32, 0);
  arms[1].j2.add(hand);
  /**
   * p: {arms: [[sx, sz, elbow] x2] (rad: forward swing, outward, elbow bend), legs: [[hip, out, knee] x2], balloon 0..1, head (rad)}
   */
  const pose = (p) => {
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1;
      const [fa, oa, el] = p.arms?.[i] ?? [0.2, 0.2, 0.4];
      arms[i].j1.rotation.set(-fa, 0, oa * s);
      arms[i].j2.rotation.set(-el, 0, 0);
      const [hp, ho, kn] = p.legs?.[i] ?? [0.1, 0.06, 0.2];
      legs[i].j1.rotation.set(-hp, 0, ho * s);
      legs[i].j2.rotation.set(kn, 0, 0);
    }
    neck.rotation.x = p.head ?? 0;
    const k = p.balloon ?? 0;
    suitParts.forEach((m, i) => m.scale.set(base[i].x * (1 + 0.16 * k), base[i].y * (1 + 0.05 * k), base[i].z * (1 + 0.16 * k)));
  };
  pose({});
  return {root, pose, chestAnchor, hand};
}

function plumeMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float core = pow(clamp(abs(dot(vN, vV)), 0.0, 1.0), 1.6);
        float a = uK * core * pow(clamp(y, 0.0, 1.0), 2.2) * 0.45 * (0.9 + 0.1 * sin(uT * 60.0 + y * 20.0));
        vec3 c = mix(vec3(0.98, 0.66, 0.42), vec3(0.88, 0.9, 1.0), core * y);
        gl_FragColor = vec4(c * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

export function buildCraft() {
  const root = new THREE.Group();
  const v = buildVoskhod2({airlock: 1});
  root.add(v.root);
  const mats = {
    suit: new THREE.MeshStandardMaterial({color: '#e4e2da', roughness: 0.86, metalness: 0}),
    suitDark: new THREE.MeshStandardMaterial({color: '#9c9a92', roughness: 0.8, metalness: 0}),
    pack: new THREE.MeshStandardMaterial({color: '#b9bcbd', roughness: 0.45, metalness: 0.55}),
    packTank: new THREE.MeshStandardMaterial({color: '#9fa4a8', roughness: 0.35, metalness: 0.75}),
    helmet: new THREE.MeshStandardMaterial({color: '#ffffff', map: helmetTex(), roughness: 0.32, metalness: 0}),
    visor: new THREE.MeshStandardMaterial({color: '#3a2e18', roughness: 0.06, metalness: 0.95}),
    metal: new THREE.MeshStandardMaterial({color: '#a9adb0', roughness: 0.35, metalness: 0.8}),
    glove: new THREE.MeshStandardMaterial({color: '#8a8b86', roughness: 0.8, metalness: 0}),
    boot: new THREE.MeshStandardMaterial({color: '#cfccc2', roughness: 0.85, metalness: 0}),
    tether: new THREE.MeshStandardMaterial({color: '#d8d5cb', roughness: 0.8, metalness: 0}),
  };
  const leo = buildLeonov(mats);
  root.add(leo.root);
  // the tether: a tube rebuilt from a sagging curve each frame (5.35 m [S])
  const tetherMesh = new THREE.Mesh(new THREE.BufferGeometry(), mats.tether);
  tetherMesh.name = 'Tether and umbilical (5.35 m)';
  tetherMesh.frustumCulled = false;
  root.add(tetherMesh);
  // the TDU-1 plume (MINH HỌA), along -y from the nozzle exit at y = 0
  const plumeM = plumeMat();
  const plume = new THREE.Mesh(new THREE.CylinderGeometry(VK.tdu.rExit * 0.95, 1.6, 6, 32, 6, true), plumeM);
  plume.position.y = -3;
  plume.userData.noAO = true;
  plume.visible = false;
  root.add(plume);
  // the cabin Leonov: hidden while he is in the airlock or outside
  const cabinLeonov = [];
  v.groups.crew[1].traverse((o) => {
    if (o.isMesh && /Berkut|Leonov/.test(o.name) && !/Couch/.test(o.name)) cabinLeonov.push(o);
  });
  // groups for the ghosting and section
  const groups = {eva: leo.root};
  for (const [k, g] of Object.entries(v.groups)) {
    if (Array.isArray(g)) g.forEach((x, i) => x?.isObject3D && (groups[`${k}${i}`] = x));
    else if (g?.isObject3D) groups[k] = g;
  }
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const mats2 = {};
  root.updateMatrixWorld(true);
  const keyOf = (o) => {
    // the innermost group wins
    let best = null;
    let depth = 1e9;
    for (const [k, g] of Object.entries(groups)) {
      let d = 0;
      for (let p = o; p; p = p.parent, d++) if (p === g) { if (d < depth) { depth = d; best = k; } break; }
    }
    return best ?? 'sa';
  };
  const cache = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.material.isShaderMaterial || o === tetherMesh) return;
    const k = keyOf(o);
    const cut = !NO_CUT.test(k);
    const key = `${k}|${o.material.uuid}|${cut}`;
    if (!cache.has(key)) {
      const m = o.material.clone();
      m.userData = {cut, op: m.opacity, tr: m.transparent};
      cache.set(key, m);
      (mats2[k] ??= []).push(m);
    }
    o.material = cache.get(key);
    o.castShadow = true;
    o.receiveShadow = true;
  });
  const coverMeshes = [];
  v.root.traverse((o) => { if (o.isMesh && /^Volga (outer cover|restraint band)/.test(o.name)) coverMeshes.push(o); });

  const anchors = {...v.anchors};
  const mk = (k, parent, p) => {
    const o = new THREE.Object3D();
    o.position.copy(p);
    parent.add(o);
    anchors[k] = o;
  };
  mk('leonovEva', leo.root, new V3(0.2, 0.5, 0.1));
  mk('pack', leo.root, new V3(0.2, 0.4, -0.3));
  mk('helmet', leo.root, new V3(0.12, 0.85, 0.1));
  mk('nozzle', root, new V3(0.18, 0.05, 0));
  mk('sphere', root, CEN.clone().add(new V3(-0.6, 0.65, 0.75)));

  // the tether's ship end: on the upper ring by the handrail
  const tAnchor = new THREE.Object3D();
  tAnchor.position.set(0.4, 0.12, 0.4);
  v.groups.upperRing.add(tAnchor);
  const curve = new THREE.CatmullRomCurve3([new V3(), new V3(), new V3(), new V3()]);
  const a = new V3();
  const b = new V3();
  const mid = new V3();
  const side = new V3();
  const q = new THREE.Quaternion();
  const ex = new V3();
  /**
   * st: {airlock 0..1, jettison (m), outerHatch, transferHatch (0..1), eva {on, pos: V3 (pelvis, page), q: Quaternion,
   *      pose, inside (bool: Leonov off the couch), tether: bool, slack 0..1}, burn 0..1, clock, section, focus, focusK, explode}
   */
  const update = (st) => {
    const exK = st.explode ?? 0;
    v.setAirlock(st.airlock ?? 1);
    v.setJettison((st.jettison ?? 0) + 1.2 * exK);
    v.setOuterHatch(st.outerHatch ?? 0);
    v.setTransferHatch(st.transferHatch ?? 0);
    const e = st.eva;
    const out = !!(e && e.on);
    leo.root.visible = out;
    for (const m of cabinLeonov) m.visible = !(e && e.inside);
    if (out) {
      leo.root.position.copy(e.pos);
      leo.root.quaternion.copy(e.q);
      leo.pose(e.pose ?? {});
    }
    if (out && e.tether) {
      root.updateMatrixWorld(true);
      tAnchor.getWorldPosition(a);
      leo.chestAnchor.getWorldPosition(b);
      root.worldToLocal(a);
      root.worldToLocal(b);
      const L = a.distanceTo(b);
      const sag = Math.sqrt(Math.max(0, TETHER * TETHER - L * L)) * 0.32 * (e.slack ?? 1);
      side.copy(b).sub(a).cross(e.sagDir ?? SECTION_N).normalize();
      if (!Number.isFinite(side.x)) side.set(0, 1, 0);
      mid.copy(a).lerp(b, 0.5);
      curve.points[0].copy(a);
      curve.points[1].copy(a).lerp(b, 0.3).addScaledVector(side, sag * 0.8);
      curve.points[2].copy(a).lerp(b, 0.7).addScaledVector(side, sag * 0.75);
      curve.points[3].copy(b);
      tetherMesh.geometry.dispose();
      tetherMesh.geometry = new THREE.TubeGeometry(curve, 64, 0.018, 6, false);
      tetherMesh.visible = true;
    } else tetherMesh.visible = false;
    plume.visible = (st.burn ?? 0) > 0.001;
    plumeM.uniforms.uK.value = st.burn ?? 0;
    plumeM.uniforms.uT.value = st.clock ?? 0;
    // the section: one plane through the hatch axis; the airlock cover goes with it
    const sec = (st.section ?? 0) > 0.001;
    section.constant = sec ? 0.02 + (1 - st.section) * 2.6 : 0;
    for (const m of coverMeshes) m.visible = !(sec && st.section > 0.3);
    const fg = st.focus ? PART_GROUP[st.focus] : null;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(mats2)) {
      const ghost = fg && !fg.includes(k) ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = sec && m.userData.cut ? [section] : null;
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.88 * ghost);
        m.depthWrite = ghost < 0.5;
      }
    }
    tetherMesh.material.opacity = 1;
    ex.set(0, 0, 0);
    q.identity();
  };
  /** the airlock's frame in page axes: top of the upper ring and the axis (after jettison follows the airlock) */
  const airlockTop = (out = new V3()) => {
    v.groups.upperRing.getWorldPosition(out);
    root.worldToLocal(out);
    return out;
  };
  return {root, v, leo, anchors, section, update, airlockTop, mats: mats2};
}
export {V2, VK, N_ENTRY};
export {smooth};
