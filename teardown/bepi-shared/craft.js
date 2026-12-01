// BepiColombo for the teardown: Antrosphere's model (scripts/crafts/bepicolombo.mjs) plus what the page moves:
// the four T6 ion beams (a faint blue cone each: a gridded ion beam diverges ~15-20 deg and glows only where the
// xenon ions meet slow neutrals), the MPO's 22 N plumes (near-invisible biprop in vacuum: a faint warm cone), the
// MTM leaving (and tumbling, dead), Mio leaving and spinning with its HGA held still, its wires and masts unrolling,
// the section (a plane through the stack axis, the half toward the default cameras cut away), the exploded stack
// and the ghosting of every module but the one looked at.
import * as THREE from 'three';
import {buildBepi, BEPI} from '../../scripts/crafts/bepicolombo.mjs';

const V3 = THREE.Vector3;
export const SECTION_N = new V3(-Math.sin(0.62), 0, -Math.cos(0.62)); // keeps the far half (cameras sit near az 35 deg)
// which part buttons show which module solid
export const PART_GROUP = {mtm: 'mtm', t6: 'mtm', mpo: 'mpo', radiator: 'mpo', mosif: 'mosif', mio: 'mio'};
const EXPLODE = {mtm: -2.6, mpo: 0, mosif: 2.4, mio: 5.0};
const CLIP = /MLI|bay|floor|cone|Radiator|radiator|MOSIF|Mio side|deck|Double-H|frame|thrust tube|bulkhead|Cup-cone|ring|Launch/;

function beam({len = 6, r0 = 0.11, r1 = 1.2, color = '#9db8ff', k0 = 1}) {
  const geo = new THREE.CylinderGeometry(r1, r0, len, 40, 16, true);
  geo.translate(0, -len / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uC: {value: new THREE.Color(color)}, uLen: {value: len}},
    vertexShader: /* glsl */ `varying float vV; varying vec3 vN; varying vec3 vW;
      void main(){ vV = -position.y; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vW = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform vec3 uC; uniform float uLen; varying float vV; varying vec3 vN; varying vec3 vW;
      void main(){ float u = clamp(vV / uLen, 0.0, 1.0);
        float face = abs(dot(normalize(vN), normalize(vW)));
        float a = uK * pow(1.0 - u, 2.2) * (0.25 + 0.75 * pow(face, 1.6)) * (1.0 - exp(-u * 40.0) * 0.4);
        gl_FragColor = vec4(uC * a, a * 0.6); }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 6;
  m.userData.noAO = true;
  m.userData.set = (k) => {
    mat.uniforms.uK.value = k * k0;
    m.visible = k > 0.003;
  };
  m.userData.set(0);
  return m;
}

export function buildCraft() {
  const B = buildBepi();
  const root = new THREE.Group();
  root.add(B.root);
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  // per-module material copies (ghosting is per module); the cut skins carry the section plane
  const mats = {};
  for (const [k, g] of Object.entries(B.groups)) {
    const cache = new Map();
    mats[k] = [];
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      const cut = CLIP.test(o.name) && !/HGA/.test(o.name);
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
  // beams
  const ion = B.parts.t6.map((t) => {
    const b = beam({});
    t.exit.add(b);
    return b;
  });
  const thr = B.parts.mpoThr.map((e) => {
    const b = beam({len: 2.2, r0: 0.05, r1: 0.55, color: '#ffd7a8', k0: 0.55});
    e.add(b);
    return b;
  });
  const anchors = B.anchors;
  const base = {mtm: B.groups.mtm.position.clone(), mio: B.groups.mio.position.clone(), mosif: B.groups.mosif.position.clone()};

  /**
   * st: {ion:[4], thr (0..1), mtmD (m), mtmTumble (rad), mtmHide, mioD, mioAng, mioRpm, wires, masts, mosifD, mosifHide,
   *      wingMtm (deg), wingMpo (deg), section, explode, focus, focusK, clock, hga [az, el]}
   */
  const update = (st) => {
    const ex = st.explode ?? 0;
    // modules in place, apart (exploded) or leaving
    B.groups.mtm.position.set(0, base.mtm.y + EXPLODE.mtm * ex - (st.mtmD ?? 0), 0);
    B.groups.mtm.rotation.set(st.mtmTumble ?? 0, 0, (st.mtmTumble ?? 0) * 0.37);
    B.groups.mtm.visible = !st.mtmHide;
    B.groups.mpo.position.set(0, EXPLODE.mpo * ex, 0);
    B.groups.mosif.position.set(0, EXPLODE.mosif * ex + (st.mosifD ?? 0), 0);
    B.groups.mosif.visible = !st.mosifHide;
    B.groups.mio.position.set(0, EXPLODE.mio * ex + (st.mioD ?? 0), 0);
    B.groups.mio.visible = !st.mioHide;
    B.parts.mioSpin.rotation.y = st.mioAng ?? 0;
    B.parts.mioHga.rotation.y = -(st.mioAng ?? 0) + 0.6; // despun: holds its direction
    B.parts.mioHga.rotation.x = -0.45;
    B.setMioDeploy(st.wires ?? 0, st.masts ?? 0);
    B.setMtmWings(st.wingMtm ?? 0);
    B.setMpoWing(st.wingMpo ?? 0);
    B.setHga(...(st.hga ?? [0, 0]));
    // beams
    const clk = st.clock ?? 0;
    ion.forEach((b, i) => b.userData.set((st.ion?.[i] ?? 0) * (1 + 0.03 * Math.sin(clk * 17 + i))));
    thr.forEach((b, i) => b.userData.set((st.thr ?? 0) * (1 + 0.08 * Math.sin(clk * 29 + i * 2))));
    // section + ghosting
    const sec = (st.section ?? 0) > 0.001;
    section.constant = sec ? 0.002 + (1 - st.section) * 8 : 0;
    const fg = st.focus ? PART_GROUP[st.focus] : null;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(mats)) {
      const ghost = fg && k !== fg ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = sec && m.userData.cut ? [section] : null;
        const op = m.userData.op * (1 - 0.88 * ghost);
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = op;
        m.depthWrite = ghost < 0.5;
      }
    }
  };
  return {root, B, anchors, section, update, ion, thr, mats};
}
export {BEPI};
