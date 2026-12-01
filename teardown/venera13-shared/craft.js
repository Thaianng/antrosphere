// Venera 13 for the teardown: Antrosphere's model (scripts/crafts/venera13.mjs) plus what the page moves: the stack
// with the bus (its turn and burn, a flame at the KTDU-425A), the entry sphere glowing on its front, the hemispheres
// splitting, the chutes, the lens caps, the drill and the PrOP-V arm; the section (a plane through the spheres, the half
// toward +z cut away); the ghosting of every part but the one looked at.
import * as THREE from 'three';
import {buildVenera13, V13} from '../../scripts/crafts/venera13.mjs';

const V3 = THREE.Vector3;
// keeps z <= 0: the cut faces the cameras on the +z side
export const SECTION_N = new V3(0, 0, -1);
const CUT = /Sphere skin|Insulation|pressure hull|Inner lining|Entry sphere|Split ring/;
const PART_OF = [
  ['ring', /Landing ring|Sawtooth|Shock strut/],
  ['sphere', /Sphere skin|Insulation|pressure hull|Inner lining|Instrument deck|Heat sink|Electronics|fan/i],
  ['cams', /Quartz|Periscope|Camera mount|Lens cap|Colour chart|chart|Optics|lens/i],
  ['plate', /Drag plate|cylinder|Cylinder lid|Helical|Groza|Spectrometer/i],
  ['drill', /Drill|Sample transfer|Thermal-control pipe|PrOP-V/],
];
export const PARTS_3D = ['entry', 'ring', 'sphere', 'cams', 'plate', 'drill'];

export function buildCraft() {
  const B = buildVenera13();
  const root = new THREE.Group();
  root.add(B.root);
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const byPart = Object.fromEntries([...PARTS_3D, 'other'].map((k) => [k, []]));
  const heatMats = [];
  for (const [gk, g] of Object.entries(B.groups)) {
    const cache = new Map();
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      let part = 'other';
      if (gk !== 'lander') part = 'entry';
      else for (const [k, re] of PART_OF) if (re.test(o.name)) {
        part = k;
        break;
      }
      const key = `${o.material.uuid}:${part}`;
      if (!cache.has(key)) {
        const m = o.material.clone();
        m.userData = {cut: CUT.test(o.name) || CUT.test(m.name), op: m.opacity, tr: m.transparent};
        cache.set(key, m);
        byPart[part].push(m);
        if (gk === 'entryBot' && /Entry sphere$|Entry sphere \(/.test(m.name)) heatMats.push(m);
      }
      o.material = cache.get(key);
      o.castShadow = true;
      o.receiveShadow = true;
    });
  }
  // the bus's flame (additive cone along the nozzle's axis, -y)
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 2.4, 24, 1, true).translate(0, -1.2, 0).rotateX(Math.PI),
    new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd6a0').multiplyScalar(2.2), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide}),
  );
  flame.rotation.x = Math.PI;
  flame.userData.noAO = true;
  B.parts.busExit.add(flame);
  flame.visible = false;
  const bus = B.groups.bus;
  const busPivot = new V3(0, -V13.bus.len / 2, 0);

  /**
   * st: {showEntry, showBus, entryOpen (0..1), chute [k, kind], caps, drill, arm, bus {dy, dx, rz}, flame (0..1),
   *      heat (0..1), section, focus, focusK}
   */
  const update = (st) => {
    B.setCaps(st.caps ?? 0);
    B.setDrill(st.drill ?? 0);
    B.setArm(st.arm ?? 0);
    B.setEntry(st.entryOpen ?? 0);
    const [ck, kind] = st.chute ?? [0, 'brake'];
    B.setChute(ck, kind);
    B.groups.chute.visible = ck > 0.01;
    B.groups.entryTop.visible = B.groups.entryBot.visible = !!st.showEntry;
    bus.visible = !!st.showBus;
    const b = st.bus ?? {dy: 0, dx: 0, rz: 0};
    bus.rotation.set(0, 0, b.rz ?? 0);
    // rotate about the bus's own middle, then move it off
    const off = busPivot.clone().applyAxisAngle(new V3(0, 0, 1), b.rz ?? 0);
    bus.position.set(busPivot.x - off.x + (b.dx ?? 0), busPivot.y - off.y - (b.dy ?? 0), 0);
    flame.visible = (st.flame ?? 0) > 0.01;
    flame.scale.set(1, 0.4 + 0.6 * (st.flame ?? 0), 1);
    for (const m of heatMats) {
      m.emissive = m.emissive ?? new THREE.Color();
      m.emissive.set('#ff5a12');
      m.emissiveIntensity = 2.4 * (st.heat ?? 0);
    }
    const sec = (st.section ?? 0) > 0.001;
    section.constant = sec ? 0.002 + (1 - st.section) * 3 : 0;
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
  return {root, B, anchors: B.anchors, section, update};
}
export {V13};
