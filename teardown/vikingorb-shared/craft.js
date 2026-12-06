// The Viking 1 Orbiter for the teardown (scripts/crafts/viking-orbiter.mjs, scripts/crafts/VIKING-ORBITER-FACTS.md): the
// cruise stack (orbiter + VLC adapter + bioshield base + the lander capsule) from one builder instance.
//  - MOI: the 1.34 kN engine burns 37 min 36 s (its plume, faint like a hypergolic plume in vacuum: MINH HỌA);
//  - 20/07: the capsule leaves along the stack's -y (springs; 0.3 m/s MODEL), the orbiter wobbles (propellant slosh [S],
//    amplitude MODEL), the adapter and bioshield base stay on;
//  - the scan platform and the HGA turn (setScan / setHga), the tour spreads the capsule down and cuts the tanks.
// Model frame: +y = the Sun line in cruise (engine and propulsion module on the Sun side), the capsule at -y.
import * as THREE from 'three';
import {buildVikingStack, VO} from '../../scripts/crafts/viking-orbiter.mjs';

const V3 = THREE.Vector3;
export const SECTION_N = new V3(0, 0, -1);
export const PART_GROUP = {bus: ['bus'], prop: ['prop'], wings: ['wings'], hga: ['antennas'], scan: ['scan'], capsule: ['capsule', 'vlca']};
const CUT = /tank wall|enclosure|closure|propellant|pressurant|solar energy controller/i;

function plumeMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float core = pow(clamp(abs(dot(vN, vV)), 0.0, 1.0), 1.6);
        float a = uK * core * pow(y, 2.2) * 0.42 * (0.9 + 0.1 * sin(uT * 60.0 + y * 20.0));
        vec3 c = mix(vec3(0.95, 0.62, 0.42), vec3(0.85, 0.88, 1.0), core * y);
        gl_FragColor = vec4(c * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

function ghostable(groups) {
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const mats = {};
  const cutOnly = [];
  const secHide = [];
  for (const [k, g] of Object.entries(groups)) {
    const cache = new Map();
    mats[k] = [];
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      for (let q = o.parent; q && q !== g; q = q.parent) if (Object.values(groups).includes(q)) return;
      const cut = CUT.test(o.name) || !!o.userData.cutaway;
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
      // the propellant itself shows only with the section
      if (/^Propellant \(/.test(o.name)) cutOnly.push(o);
      // the solar energy controllers' louvred windows sit on the enclosure: gone with it in the section
      if (/SEC|solar energy/i.test(o.name) && !/^Propellant/.test(o.name)) secHide.push(o);
    });
  }
  return {section, mats, cutOnly, secHide};
}
const applyGhost = (G, st) => {
  const sec = (st.section ?? 0) > 0.001;
  // the cut sweeps in from the front (+z) to the axis
  G.section.constant = sec ? 0.02 + (1 - st.section) * 2.5 : 0;
  const fg = st.focus ? PART_GROUP[st.focus] : null;
  const fk = st.focusK ?? 0;
  for (const [k, list] of Object.entries(G.mats)) {
    const ghost = fg && !fg.includes(k) ? fk : 0;
    for (const m of list) {
      m.clippingPlanes = sec && m.userData.cut ? [G.section] : null;
      m.transparent = m.userData.tr || ghost > 0.01;
      m.opacity = m.userData.op * (1 - 0.88 * ghost);
      m.depthWrite = ghost < 0.5;
    }
  }
  for (const o of G.cutOnly) o.visible = sec;
  for (const o of G.secHide) o.visible = !sec;
};

export function buildCraft() {
  const root = new THREE.Group();
  const S = buildVikingStack();
  const stack = new THREE.Group();
  stack.add(S.root);
  root.add(stack);
  S.root.updateMatrixWorld(true);
  // the engine's exit plane: the top of the engine pivot's bounds
  const eb = new THREE.Box3().setFromObject(S.pivots.engine);
  const exitY = eb.max.y;
  const plumeM = plumeMat();
  const plume = new THREE.Mesh(new THREE.CylinderGeometry(1.2, VO.eng.re * 0.95, 5, 32, 6, true), plumeM);
  plume.position.y = exitY + 2.5;
  plume.userData.noAO = true;
  plume.visible = false;
  S.root.add(plume);
  const groups = {bus: S.groups.bus, prop: S.groups.prop, antennas: S.groups.antennas, wings: S.groups.wings, scan: S.groups.scan, vlca: S.groups.vlca, capsule: S.capsule.root};
  const G = ghostable(groups);
  // extra anchors on the capsule and the plume
  const anchors = {...S.anchors};
  const mk = (k, parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchors[k] = o;
  };
  mk('capsule', S.capsule.root, 1.45, VO.cap.ring + 0.35, 0.6);
  mk('cover', S.capsule.root, 0.5, S.capsule.dims.y1 - 0.2, 0.3);
  mk('bioshield', S.groups.vlca, 1.55, VO.cap.ring + 0.2, -0.6);
  mk('exit', S.root, 0, exitY, 0);
  const home = S.separation.position.clone();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  return {
    root,
    stack: S,
    anchors,
    exitY,
    /** st: {stackQ, sep (m), capOn, burn 0..1, clock, wobble {k, t}, scan [clock, cone], hga [az, el], explode, section, focus, focusK} */
    update(st) {
      stack.quaternion.copy(st.stackQ ?? q.identity());
      if (st.wobble && st.wobble.k > 0) {
        // the slosh after separation: a damped wobble about x and z (amplitude MODEL)
        const {k, t} = st.wobble;
        const a = k * 0.012 * Math.exp(-t / 400);
        e.set(a * Math.sin(t * 0.35), 0, a * Math.sin(t * 0.27 + 1.1));
        stack.quaternion.multiply(q.setFromEuler(e));
      }
      const ex = st.explode ?? 0;
      S.separation.position.copy(home).add(new V3(0, -(st.sep ?? 0) - 1.6 * ex, 0));
      S.capsule.root.visible = st.capOn !== false;
      S.groups.vlca.visible = st.vlcaOn !== false;
      plume.visible = (st.burn ?? 0) > 0.001;
      plumeM.uniforms.uK.value = st.burn ?? 0;
      plumeM.uniforms.uT.value = st.clock ?? 0;
      if (st.scan) S.setScan(st.scan[0], st.scan[1]);
      else S.setScan(0, 0);
      if (st.hga) S.setHga(st.hga[0], st.hga[1]);
      else S.setHga(0, 40);
      applyGhost(G, st);
    },
  };
}
