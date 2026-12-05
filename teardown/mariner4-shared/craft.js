// Mariner 4 for the teardown: the builder (scripts/crafts/mariner4.mjs) plus what the page moves: the panels and vanes
// (stowed -> deployed), the scan platform's roll, the section (a plane through the octagon, the half toward the default
// cameras cut away: the bay chassis, the tape recorder, the two nitrogen spheres, the motor's tank), the ghosting of
// every group but the one looked at, the midcourse motor's plume (hydrazine monopropellant: a faint, nearly clear jet),
// and two drawn rays: the camera's line of sight to the picture being taken, and the radio path to Earth from the HGA.
import * as THREE from 'three';
import {buildMariner4, M4} from '../../scripts/crafts/mariner4.mjs';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const SECTION_N = new V3(0, 0, -1);
export const PART_GROUP = {wings: ['wings'], hga: ['hga'], lga: ['lga'], bus: ['core', 'motor'], scan: ['scan'], motor: ['motor']};
const CLIP = /louvers|shield|blanket|ring|longeron/i;

function plumeMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float core = pow(abs(dot(vN, vV)), 1.5);
        float a = uK * core * pow(y, 2.0) * 0.09 * (0.92 + 0.08 * sin(uT * 50.0 + y * 20.0));
        vec3 c = mix(vec3(0.55, 0.7, 1.0), vec3(0.95, 0.97, 1.0), core);
        gl_FragColor = vec4(c * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}
function rayMat(color) {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uC: {value: new THREE.Color(color)}},
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform vec3 uC; varying vec2 vUv;
      void main(){ float edge = 1.0 - abs(vUv.x - 0.5) * 2.0; float a = uK * (0.1 + 0.5 * pow(edge, 3.0)) * (1.0 - vUv.y * 0.7);
        gl_FragColor = vec4(uC * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

export function buildCraft() {
  const B = buildMariner4();
  const root = new THREE.Group();
  root.add(B.root);
  const groups = B.groups;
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
  // the motor's plume along its axis (the motor group looks out through Bay VIII: +z of its local frame)
  const pm = plumeMat();
  const plume = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.35, 1.4, 32, 6, true).rotateX(-Math.PI / 2), pm);
  plume.position.set(0, 0, 0.34 + 0.7);
  plume.userData.noAO = true;
  plume.frustumCulled = false;
  B.parts.motor.add(plume);
  // the rays: unit-length strips scaled along their direction, pivoted at their source
  const strip = new THREE.PlaneGeometry(1, 1, 1, 8).translate(0, 0.5, 0);
  const mkRay = (color) => {
    // two crossed strips, so the ray reads from any side
    const m = new THREE.Group();
    const mat = rayMat(color);
    for (const r of [0, Math.PI / 2]) {
      const q = new THREE.Mesh(strip, mat);
      q.rotation.y = r;
      q.userData.noAO = true;
      q.frustumCulled = false;
      m.add(q);
    }
    m.material = mat;
    const p = new THREE.Group();
    p.add(m);
    root.add(p);
    return {m, p};
  };
  const camRay = mkRay('#ffb36b');
  const radio = mkRay('#8fd3ff');
  const anchors = B.anchors;
  const wp = new V3();
  /**
   * st: {panels 0..1, vanes 0..1, scanDeg, flame 0..1, clock, section 0..1, focus, focusK,
   *      camRay {k, dir (world, craft-relative), len, width}, radio {k, dir, len, width}}
   */
  const update = (st) => {
    B.setPanels(st.panels ?? 1);
    B.setVanes(st.vanes ?? 1);
    B.setScan(st.scanDeg ?? 0);
    pm.uniforms.uK.value = st.flame ?? 0;
    pm.uniforms.uT.value = st.clock ?? 0;
    plume.visible = (st.flame ?? 0) > 0.001;
    for (const [ray, s, from] of [[camRay, st.camRay, 'camera'], [radio, st.radio, 'hga']]) {
      const on = s && s.k > 0.001;
      ray.p.visible = !!on;
      if (!on) continue;
      root.updateMatrixWorld();
      anchors[from].getWorldPosition(wp);
      root.worldToLocal(wp);
      ray.p.position.copy(wp);
      ray.p.quaternion.setFromUnitVectors(new V3(0, 1, 0), s.dir.clone().normalize());
      ray.m.scale.set(s.width ?? 0.2, s.len, 1);
      ray.m.material.uniforms.uK.value = s.k;
    }
    const sec = (st.section ?? 0) > 0.001;
    section.constant = sec ? 0.02 + (1 - st.section) * 2 : 0;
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
export {M4, D2R};
