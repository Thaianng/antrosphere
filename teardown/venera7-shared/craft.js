// Venera 7 for the teardown: the builder (scripts/crafts/venera7.mjs: the V-70 capsule on its 3MV-type bus, the 2.8 m²
// reefed cone) plus what the page moves: the capsule turned so its thick lower half meets the flow in entry, glowing
// there; the bus left behind at 135 km and burning up (it had no heat shield: it was never meant to survive); the
// chute's covers, the reefed goblet, the full canopy, the torn and the collapsed one; the tip-over on the ground; the
// section (a plane through the capsule, the half toward +z cut away); the ghosting of every part but the one looked at.
import * as THREE from 'three';
import {buildVenera7, V7} from '../../scripts/crafts/venera7.mjs';

const V3 = THREE.Vector3;
export const SECTION_N = new V3(0, 0, -1);
const CUT = /insulation|Titanium sphere|Inner lining|Shock-absorber/i;
const PART_OF = [
  ['bus', /^Bus|Pressurised compartment|Adapter|Tension strap|Engine|KDU|Propellant tank|Solar panel|Panel|Thermal radiator|HGA|Sun \/ star|Frame ring/],
  ['chute', /Parachute|chute/i],
  ['antenna', /Antenna|antenna/],
  ['ti', /Titanium sphere|Inner lining|Instrument deck|battery|Transmitter|Commutator|Circulation fan/i],
  ['instr', /Sensor port|Port flange/],
  ['capsule', /insulation|Joint band|Hoisting lug|Lug fasteners|Shock-absorber|bolts/i],
];
export const PARTS_3D = ['capsule', 'ti', 'chute', 'antenna', 'instr', 'bus'];

export function buildCraft() {
  const B = buildVenera7();
  const root = new THREE.Group();
  // pose: rotates the whole stack about the egg's centre (entry attitude, the tip-over)
  const pose = new THREE.Group();
  root.add(pose);
  const inner = new THREE.Group();
  pose.add(inner);
  inner.add(B.root);
  const eggC = B.parts.eggMid + 0.55; // the egg's centre above the capsule's ground point (≈ the ring's bottom)
  pose.position.y = eggC;
  inner.position.y = -eggC;
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const byPart = Object.fromEntries([...PARTS_3D, 'other'].map((k) => [k, []]));
  const heatMats = [];
  const burnMats = [];
  B.root.traverse((o) => {
    if (!o.isMesh || o.material.isShaderMaterial) return;
    let part = 'other';
    let inBus = false;
    for (let p = o; p; p = p.parent) if (p === B.groups.bus) inBus = true;
    if (inBus) part = 'bus';
    else for (const [k, re] of PART_OF) if (re.test(o.name) || re.test(o.material.name)) {
      part = k;
      break;
    }
    if (!byPart[part]) part = 'other';
    const key = `${o.material.uuid}:${part}`;
    if (!o.userData.matCache) o.userData.matCache = null;
    if (!buildCraft.cache) buildCraft.cache = new Map();
    if (!buildCraft.cache.has(key)) {
      const m = o.material.clone();
      m.userData = {...(o.material.userData ?? {}), cut: CUT.test(o.name) || CUT.test(m.name), op: m.opacity, tr: m.transparent};
      buildCraft.cache.set(key, m);
      byPart[part].push(m);
      if (/Lower insulation/.test(m.name)) heatMats.push(m);
      if (part === 'bus') burnMats.push(m);
    }
    o.material = buildCraft.cache.get(key);
    o.castShadow = true;
    o.receiveShadow = true;
  });
  buildCraft.cache = null;
  // the bus's flame (KDU-414; not fired in the film, kept for the live page's look)
  const anchors = B.anchors;
  // a point at the egg's centre for the stage's plasma
  const box = new THREE.Box3();
  const q = new THREE.Quaternion();
  const DOWN = new V3(0, -1, 0);
  const Z = new V3(0, 0, 1);

  /**
   * st: {showBus, bus {dx, dy, rz, burn (0..1), breakup (0..1)}, vdir (V3 or null: the lower half faces it), covers (0..1),
   *      chute [k, open, torn, collapse, flap], heat (0..1), tip (deg), bounce (m), section, focus, focusK}
   */
  const update = (st) => {
    // attitude: in flight the lower hemisphere faces the velocity; on the ground the tip (about z, toward +x)
    if (st.vdir) q.setFromUnitVectors(DOWN, st.vdir.clone().normalize());
    else q.identity();
    pose.quaternion.copy(q);
    if (st.tip) pose.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Z, (-st.tip * Math.PI) / 180));
    pose.position.set(0, eggC, 0);
    B.setCovers(st.covers ?? 0);
    const [ck, open, torn, col, flap] = st.chute ?? [0, 0, 0, 0, 0];
    B.setChute(ck, open, torn, col, flap);
    B.groups.bus.visible = !!st.showBus;
    const b = st.bus ?? {dx: 0, dy: 0, rz: 0, burn: 0, breakup: 0};
    B.groups.bus.position.set(b.dx ?? 0, -(b.dy ?? 0), 0);
    B.groups.bus.rotation.set(0, 0, b.rz ?? 0);
    for (const [i, p] of B.parts.panels.entries()) {
      const s = i === 0 ? 1 : -1;
      const k = b.breakup ?? 0;
      p.rotation.set(0, 0, s * 1.2 * k);
      p.position.set(s * (V7.bus.r + 3.5 * k), -V7.bus.len * 0.45 - 0.22 + 2.5 * k, 0.8 * s * k);
    }
    for (const m of burnMats) {
      m.emissive = m.emissive ?? new THREE.Color();
      m.emissive.set('#ff7a2a');
      m.emissiveIntensity = 0.85 * (b.burn ?? 0);
    }
    for (const m of heatMats) {
      m.emissive = m.emissive ?? new THREE.Color();
      m.emissive.set('#ff5a12');
      m.emissiveIntensity = 2.6 * (st.heat ?? 0);
    }
    // on the ground: rest on the lowest point after the tip; the bounce on top
    root.position.set(0, st.lift ?? 0, 0);
    if (st.rest) {
      root.updateMatrixWorld(true);
      box.makeEmpty();
      B.groups.lander.traverse((o) => {
        if (o.isMesh && o.visible) box.expandByObject(o);
      });
      root.position.y = -box.min.y + (st.bounce ?? 0);
    }
    const sec = (st.section ?? 0) > 0.001;
    section.constant = sec ? 0.002 + (1 - st.section) * 2 : 0;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(byPart)) {
      const ghost = st.focus && st.focus !== k ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = sec && m.userData.cut ? [section] : null;
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.86 * ghost);
        m.depthWrite = ghost < 0.5;
      }
    }
  };
  return {root, B, anchors, section, update, eggC};
}
export {V7};
