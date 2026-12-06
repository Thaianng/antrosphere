// The Demo-2 vehicles for the page: the Falcon 9 (falcon9-shared/vehicle.js: plumes, liquids, frost) with the fairing
// taken off and Crew Dragon on the second stage; one Dragon (scripts/crafts/dragon.mjs) that rides the stack, flies free
// in orbit and comes home, with what only the page needs: the 4 forward Dracos' flames (the deorbit burn), small
// side-Draco puffs (translation in the approach), the plasma sheath round the heat shield, the parachutes, a section
// through the capsule for the cabin, the isolate (ghost every part but one). Plus the ISS and GO Navigator.
import * as THREE from 'three';
import {buildVehicle as buildF9, F} from '../falcon9-shared/vehicle.js';
import {buildChutes, buildDragon, buildGoNavigator, D} from '../../scripts/crafts/dragon.mjs';
import {buildISS, S as ISS_S} from '../../scripts/crafts/iss.mjs';
import {plume} from '../titan-shared/exhaust.js';

const V3 = THREE.Vector3;
export {F, D, ISS_S};
export const DRAGON_PARTS = ['nose', 'superdraco', 'cabin', 'trunk', 'shield', 'dock'];
/** the Dragon's height above stage 2's top: the trunk sits on the payload adapter [M] 0 */
export const DRAGON_ON_S2 = 0;

const GLOW_VERT = `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
// the plasma: hot at the shield (y low), streaming back past the capsule's sides, flickering [M] look
const PLASMA_FRAG = `uniform vec3 uHot; uniform vec3 uCool; uniform float uK; uniform float uT; uniform float uY0; uniform float uY1; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
  void main(){
    float y = clamp((vP.y - uY0) / max(1e-3, uY1 - uY0), 0.0, 1.0);
    float f = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 1.2);
    float a0 = atan(vP.z, vP.x);
    float tex = 0.55 + 0.45 * n(vec2(a0 * 5.0, vP.y * 2.2 - uT * 9.0)) * n(vec2(a0 * 11.0 + 3.0, vP.y * 4.0 - uT * 15.0));
    vec3 col = mix(uHot, uCool, y);
    float a = clamp(uK * (0.35 + 0.65 * f) * (1.0 - y) * (1.0 - y) * tex, 0.0, 1.0);
    gl_FragColor = vec4(col * a, a);
  }`;
function plasmaShell(r0, r1, len) {
  const geo = new THREE.CylinderGeometry(r1, r0, len, 64, 8, true).translate(0, len / 2 - 0.4, 0);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({vertexShader: GLOW_VERT, fragmentShader: PLASMA_FRAG, uniforms: {uHot: {value: new THREE.Color('#fff0d8')}, uCool: {value: new THREE.Color('#ff5a2a')}, uK: {value: 0}, uT: {value: 0}, uY0: {value: -0.4}, uY1: {value: len - 0.4}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false}));
  m.userData.noAO = true;
  m.renderOrder = 7;
  m.frustumCulled = false;
  return m;
}
// a bright cap on the shield's face (the shock layer) [M] look
function shockCap(r) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 16, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd9a8'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
  m.userData.noAO = true;
  m.renderOrder = 7;
  return m;
}

export function buildVehicles() {
  // ---- the Falcon 9, fairing off for good
  const f9 = buildF9();
  // ---- Dragon (the cabin shows only in the section)
  const dr = buildDragon();
  dr.cabin.g.visible = false;
  // per-part materials for the ghosting
  const PART_OBJS = {
    nose: [dr.nose.hinge],
    dock: [dr.dock.g],
    superdraco: dr.cap.pods,
    cabin: [dr.cabin.g],
    trunk: [dr.trunk.g],
    shield: [dr.cap.shield],
    shell: [dr.cap.shell, dr.cap.hatch, ...dr.cap.dracos],
  };
  const partMats = {};
  const clipMats = [];
  const seen = new Set();
  for (const [k, objs] of Object.entries(PART_OBJS)) {
    const own = new Map();
    for (const o of objs)
      o?.traverse((m) => {
        if (!m.isMesh || m.material.isShaderMaterial || seen.has(m)) return;
        seen.add(m);
        const mt = m.material;
        if (!own.has(mt)) {
          const c = mt.clone();
          c.userData = {...mt.userData, base: {opacity: mt.opacity, transparent: mt.transparent}};
          own.set(mt, c);
        }
        m.material = own.get(mt);
      });
    partMats[k] = [...own.values()];
    clipMats.push(...partMats[k]);
  }
  // everything else in the Dragon (windows, umbilical...) still clips with the section
  dr.root.traverse((m) => m.isMesh && !m.material.isShaderMaterial && !clipMats.includes(m.material) && clipMats.push(m.material));
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  // ---- the 4 forward Dracos (hypergolic MMH/NTO: a faint, near-transparent orange-violet plume in vacuum) [M] look
  const fwdPl = dr.dock.fwd.map((n, i) => {
    const p = plume({r0: 0.03, r1: 0.5, len: 2.6, core: '#fff1d8', mid: '#ffb27a', edge: '#b48cff', diam: 0.12, dense: 0.35, sheath: 0.2, flow: 40, seed: 70 + i});
    p.position.copy(n.position).setY(0.2);
    p.rotation.x = Math.PI; // pointing forward (+y), away from the capsule
    dr.dock.g.add(p);
    return p;
  });
  // ---- side-Draco puffs for the translation burns of the approach (short white pulses) [M] timing
  const puffs = [0, 90, 180, 270].map((a, i) => {
    const p = plume({r0: 0.02, r1: 0.35, len: 1.4, core: '#ffffff', mid: '#ffe8cf', edge: '#c8b8ff', diam: 0.1, dense: 0.25, sheath: 0.15, flow: 40, seed: 90 + i});
    const dir = new V3(Math.cos(((a + 22) * Math.PI) / 180), 0, Math.sin(((a + 22) * Math.PI) / 180));
    p.position.copy(dir.clone().multiplyScalar(1.38)).setY(2.85);
    p.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir);
    dr.capsule.add(p);
    return p;
  });
  // ---- the plasma round the capsule (heat shield first) and the shock cap
  const plasma = plasmaShell(D.cap.rBase * 1.12, D.cap.rBase * 2.1, 9);
  plasma.rotation.x = 0;
  dr.capsule.add(plasma);
  const shock = shockCap(D.cap.rBase * 1.6);
  shock.position.y = D.cap.rBase * 1.6 - 0.32;
  dr.capsule.add(shock);
  // ---- the parachutes: risers from the forward bulkhead (under the open nose's place) [M]
  const ch = buildChutes();
  ch.g.position.y = D.cap.ringTop + 0.3;
  dr.capsule.add(ch.g);
  // ---- the station and the ship
  const iss = buildISS();
  const ship = buildGoNavigator();
  const holder = new THREE.Group(); // where a free Dragon lives
  /**
   * st: {onStack, nose, soft, hooks, trunk, fwdDraco, puff, plasma, shock, drogues, mains, reef, clock, section,
   *      focus, focusK, cabin}
   */
  function update(st) {
    const clock = st.clock ?? 0;
    // where Dragon sits
    if (st.onStack) {
      if (dr.root.parent !== f9.s2) f9.s2.add(dr.root);
      dr.root.position.set(0, f9.u.top + DRAGON_ON_S2, 0);
      dr.root.rotation.set(0, Math.PI / 2, 0); // the hatch (+x) toward the crew arm (−z) [D] pad photos
    } else if (dr.root.parent !== holder) {
      holder.add(dr.root);
      dr.root.position.set(0, 0, 0);
      dr.root.quaternion.set(0, 0, 0, 1);
    }
    dr.setNose(st.nose ?? 0);
    dr.setSoftCapture(st.soft ?? 0);
    dr.setHooks(st.hooks ?? 0);
    dr.setTrunk(st.trunk ?? true);
    // the trunk drifting off after its release (m along the capsule's −y) [M] rate
    dr.trunk.g.position.y = -(st.trunkOff ?? 0);
    dr.trunk.g.rotation.x = (st.trunkOff ?? 0) * 0.02;
    dr.cabin.g.visible = (st.section ?? 0) > 0.3 || st.cabin === true;
    const fk = st.fwdDraco ?? 0;
    fwdPl.forEach((p, i) => p.userData.set(fk * (0.92 + 0.08 * Math.sin(clock * 23 + i * 2.1)), 1, clock));
    puffs.forEach((p, i) => p.userData.set(st.puff?.[i] ?? 0, 1, clock));
    const pk = st.plasma ?? 0;
    plasma.visible = pk > 0.005;
    plasma.material.uniforms.uK.value = pk;
    plasma.material.uniforms.uT.value = clock;
    shock.visible = pk > 0.005;
    shock.material.opacity = Math.min(0.9, pk * 0.9);
    ch.setDrogues(st.drogues ?? 0, clock);
    ch.setMains(st.mains ?? 0, st.reef ?? 1, clock);
    ch.g.visible = (st.drogues ?? 0) > 0.001 || (st.mains ?? 0) > 0.001;
    // section (world plane z = 0, the +z half away) on the Dragon only
    const sec = st.section ?? 0;
    section.constant = sec > 0.001 ? 4 - sec * 4 : 1e6;
    for (const mt of clipMats) mt.clippingPlanes = sec > 0.001 ? [section] : [];
    // isolate
    const fkk = st.focusK ?? 0;
    const focus = st.focus && DRAGON_PARTS.includes(st.focus) ? st.focus : null;
    for (const [k, mats] of Object.entries(partMats)) {
      const keep = k === focus || (focus === 'cabin' && k === 'shell' && sec > 0.3);
      const ghost = focus && !keep ? fkk : 0;
      for (const mt of mats) {
        const base = mt.userData.base;
        if (ghost > 0.001) {
          mt.transparent = true;
          mt.opacity = base.opacity * (1 - 0.86 * ghost);
          mt.depthWrite = ghost < 0.5;
        } else {
          mt.transparent = base.transparent;
          mt.opacity = base.opacity;
          mt.depthWrite = !base.transparent;
        }
      }
    }
  }
  return {f9, dr, ch, iss, ship, holder, update, section, partMats, plasma, D, F};
}
