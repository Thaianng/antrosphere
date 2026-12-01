// Magellan for the teardown: Antrosphere's model (scripts/crafts/magellan.mjs) plus what the page moves: the arrays'
// angles (sun-tracking, feathered, the 1994 windmill), the Star 48B's plume (VOI) and its drop away, the section (a
// plane through the FEM and the bus, the half toward the default cameras cut away to show the radar rack, the wheels,
// the tank), the ghosting of every group but the one looked at, and two beams: the SAR's (from the HGA, off-nadir by
// the look angle, to the left of the track) and the altimeter's fan straight down. The beams are drawn shapes, their
// widths not to scale (the HGA's X-band beam is 0.6 deg [GUIDE]); the look angle is the sourced one for the latitude.
import * as THREE from 'three';
import {buildMagellan, MGN} from '../../scripts/crafts/magellan.mjs';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
// keeps the far half (cameras sit near az 30-70 deg: +x +z): the plane's normal points to -z
export const SECTION_N = new V3(0, 0, -1);
export const PART_GROUP = {hga: ['hga'], alta: ['alta', 'hga'], fem: ['core'], prop: ['rems', 'core'], srm: ['srm'], wings: ['wings']};
const CLIP = /Forward equipment module|Equipment bus|Bus top|Bus bottom|FEM louvers|Bay louvers/;

function plumeMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float core = pow(abs(dot(vN, vV)), 1.5);
        float flick = 0.85 + 0.15 * sin(uT * 60.0 + y * 30.0);
        vec3 c = mix(vec3(1.0, 0.55, 0.2), vec3(1.0, 0.95, 0.85), core) * flick;
        float a = uK * core * pow(y, 1.6) * 0.9;
        gl_FragColor = vec4(c * 2.2 * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}
function beamMat(color) {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uC: {value: new THREE.Color(color)}},
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform vec3 uC; varying vec2 vUv;
      void main(){ float edge = 1.0 - abs(vUv.x - 0.5) * 2.0; float a = uK * (0.08 + 0.25 * pow(edge, 3.0)) * (1.0 - vUv.y * 0.6);
        gl_FragColor = vec4(uC * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

export function buildCraft() {
  const B = buildMagellan();
  const root = new THREE.Group();
  root.add(B.root);
  // the arrays as their own group for ghosting
  const wings = new THREE.Group();
  wings.name = 'wings';
  for (const p of B.parts.panels) wings.add(p.g);
  B.root.add(wings);
  const groups = {...B.groups, wings};
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const mats = {};
  for (const [k, g] of Object.entries(groups)) {
    const cache = new Map();
    mats[k] = [];
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      const cut = k === 'core' && CLIP.test(o.name);
      const key = o.material.uuid + (cut ? 'c' : '');
      if (!cache.has(key)) {
        const m = o.material.clone();
        m.userData.cut = cut;
        m.userData.op = m.opacity;
        m.userData.tr = m.transparent;
        cache.set(key, m);
        mats[k].push(m);
      }
      o.material = cache.get(key);
      o.castShadow = true;
      o.receiveShadow = true;
    });
  }
  // the Star 48B plume (≈68 kN [PK]): a long cone out of the nozzle along -y
  const pm = plumeMat();
  const plume = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 2.6, 16, 40, 8, true), pm);
  plume.position.set(0, -8.0, 0);
  plume.userData.noAO = true;
  plume.frustumCulled = false;
  B.groups.srm.add(plume);
  // the SAR beam: a thin wedge from the HGA's rim toward the ground, 300 km long (the periapsis altitude) at the look
  // angle off nadir; nadir is -z in the mapping attitude the views use (the HGA boresight +y tilted to the side)
  const beamGeo = new THREE.PlaneGeometry(1, 1, 1, 8).translate(0, -0.5, 0);
  const sar = new THREE.Mesh(beamGeo, beamMat('#ffb36b'));
  sar.userData.noAO = true;
  sar.frustumCulled = false;
  const sarPivot = new THREE.Group();
  sarPivot.position.set(0, MGN.hga.y0 + MGN.hga.depth * 0.5, 0);
  sarPivot.add(sar);
  root.add(sarPivot);
  const alt = new THREE.Mesh(beamGeo, beamMat('#8fd3ff'));
  alt.userData.noAO = true;
  alt.frustumCulled = false;
  const altPivot = new THREE.Group();
  altPivot.add(alt);
  root.add(altPivot);

  const anchors = B.anchors;
  /**
   * st: {panels [degL, degR], srm (bool), srmDrop (m), flame (0..1), section (0..1), focus, focusK, clock,
   *      sar {k, len, look (deg)}, alta {k, len}}
   */
  const update = (st) => {
    const [pl, pr] = st.panels ?? [0, 0];
    B.setPanels(pl, pr);
    B.setSrm(st.srm ?? true, st.srmDrop ?? 0);
    pm.uniforms.uK.value = st.flame ?? 0;
    pm.uniforms.uT.value = st.clock ?? 0;
    plume.visible = (st.flame ?? 0) > 0.001;
    // the beams: the SAR's from the dish, the ALTA's from the horn
    const s = st.sar ?? {k: 0};
    sar.visible = s.k > 0.001;
    if (sar.visible) {
      sar.material.uniforms.uK.value = s.k;
      sar.scale.set(s.width ?? 1.2, s.len, 1);
      // in the craft frame the ground is toward -nadir; nadir given as a vector, the look tilts toward +x
      sarPivot.quaternion.setFromUnitVectors(new V3(0, -1, 0), s.dir);
    }
    const a = st.alta ?? {k: 0};
    alt.visible = a.k > 0.001;
    if (alt.visible) {
      alt.material.uniforms.uK.value = a.k;
      alt.scale.set(a.width ?? 2.2, a.len, 1);
      altPivot.position.copy(B.parts.alta.position);
      altPivot.quaternion.setFromUnitVectors(new V3(0, -1, 0), a.dir);
    }
    const sec = (st.section ?? 0) > 0.001;
    section.constant = sec ? 0.02 + (1 - st.section) * 3 : 0;
    const fg = st.focus ? PART_GROUP[st.focus] : null;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(mats)) {
      const ghost = fg && !fg.includes(k) ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = sec && m.userData.cut ? [section] : null;
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.88 * ghost);
        m.depthWrite = ghost < 0.5;
      }
    }
  };
  return {root, B, anchors, section, update, mats};
}
export {MGN, D2R};
