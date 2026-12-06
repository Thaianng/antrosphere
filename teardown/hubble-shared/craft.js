// Hubble for the teardown: the builder (scripts/crafts/hubble.mjs) laid on its side for the page - the optical axis
// (+V1) along world +x, the arrays (V2) up and down (world y), the HGAs and the door hinge (V3) toward the camera side
// (world +z), centred on the tube's middle - plus what the page moves: the attitude (the slew), the aperture door, the
// arrays' angle, the HGAs, the light rays through the two mirrors (drawn in the plane through the axis, the plane the
// section opens), the section (the near half cut away: world z > 0), and the ghosting of every part but the one looked at.
import * as THREE from 'three';
import {buildHubble, HST} from '../../scripts/crafts/hubble.mjs';
import {rayPath} from './mission.js';

const V3 = THREE.Vector3;
export const SECTION_N = new V3(0, 0, -1);
export const MID = 3.6; // the builder's y at the world origin (the tube's middle: -3.25 .. 10.2)
export const PARTS_3D = ['ota', 'si', 'eq', 'wings', 'hga', 'door'];
const RAYS_R = [1.12, 0.92, 0.72, 0.5, -0.5, -0.72, -0.92, -1.12];

export function buildCraft() {
  const B = buildHubble();
  const root = new THREE.Group();
  const pose = new THREE.Group(); // the attitude, about the tube's middle
  root.add(pose);
  const frame = new THREE.Group(); // builder axes -> page axes: by -> x, bz -> y, bx -> z
  frame.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, 0, 1), new V3(1, 0, 0), new V3(0, 1, 0)));
  pose.add(frame);
  const inner = new THREE.Group();
  inner.position.y = -MID;
  frame.add(inner);
  inner.add(B.root);

  // ------------------------------------------------------------ parts, materials per part (for ghosting and the cut)
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const byPart = Object.fromEntries([...PARTS_3D, 'other'].map((k) => [k, []]));
  const G = B.groups;
  const partOf = (o) => {
    for (let p = o; p; p = p.parent) {
      if (p === G.ota) return 'ota';
      if (p === G.si) return 'si';
      if (p === G.eqbays) return 'eq';
      if (p === G.wings) return 'wings';
      if (p === G.hga) return 'hga';
      if (p === G.door) return 'door';
    }
    if (/Equipment|Bay |Trunnion/.test(o.name)) return 'eq';
    return 'other';
  };
  const noCut = (o) => {
    for (let p = o; p; p = p.parent) if (p === G.wings || p === G.hga || p === G.lga) return true;
    return /Scuff|Magnetic torquer|Torquer|Grapple|Magnetometer|Sun sensor/.test(o.name);
  };
  const cache = new Map();
  B.root.traverse((o) => {
    if (!o.isMesh) return;
    const part = partOf(o);
    const cut = !noCut(o);
    const key = `${o.material.uuid}:${part}:${cut}`;
    if (!cache.has(key)) {
      const m = o.material.clone();
      m.userData = {...(o.material.userData ?? {}), cut, op: m.opacity, tr: m.transparent};
      cache.set(key, m);
      byPart[part].push(m);
    }
    o.material = cache.get(key);
    o.castShadow = true;
    o.receiveShadow = true;
  });

  // ------------------------------------------------------------ the light rays (unit cylinders stretched per frame)
  const rays = new THREE.Group();
  rays.name = 'Light rays';
  inner.add(rays);
  const rayMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd27a').multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 1, depthWrite: false});
  const edgeMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#ff5a3a').multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 1, depthWrite: false});
  const unit = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
  const segs = RAYS_R.map((r) => {
    const list = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(unit, Math.abs(r) > 0.6 ? edgeMat : rayMat);
      m.userData.noAO = true;
      m.renderOrder = 5;
      m.frustumCulled = false;
      rays.add(m);
      list.push(m);
    }
    return {r, list};
  });
  const A = new V3();
  const Bv = new V3();
  const Y = new V3(0, 1, 0);
  const dir = new V3();
  /** metres: light travelled from the top of the drawing; flawK moves the edge focus; edgeK: edge rays red (0..1) */
  const setRays = (on, metres = 99, flawK = 0, edgeK = 0, w = 0.014) => {
    rays.visible = on > 0.01;
    if (!rays.visible) return;
    rayMat.opacity = on;
    edgeMat.opacity = on;
    edgeMat.color.set(edgeK > 0.5 ? '#ff5a3a' : '#ffd27a').multiplyScalar(1.6);
    for (const {r, list} of segs) {
      const p = rayPath(r, flawK);
      let left = metres;
      for (let i = 0; i < 4; i++) {
        const m = list[i];
        A.set(...p[i]);
        Bv.set(...p[i + 1]);
        const L = A.distanceTo(Bv);
        const u = Math.max(0, Math.min(L, left));
        left -= L;
        m.visible = u > 0.002;
        if (!m.visible) continue;
        dir.subVectors(Bv, A).normalize();
        m.position.copy(A).addScaledVector(dir, u / 2);
        m.quaternion.setFromUnitVectors(Y, dir);
        m.scale.set(w, u, w);
      }
    }
  };

  const q = new THREE.Quaternion();
  /**
   * st: {axis (V3 world direction of +V1, or null = +x), door (deg), wings (deg), hga (0..1), rays {on, metres, flawK,
   *      edgeK}, section (0..1), focus, focusK}
   */
  const update = (st) => {
    if (st.axis) q.setFromUnitVectors(new V3(1, 0, 0), st.axis.clone().normalize());
    else q.identity();
    pose.quaternion.copy(q);
    B.setDoor(st.door ?? 90);
    B.setWings(st.wings ?? 0);
    B.setHga(st.hga ?? 1);
    const R = st.rays ?? {on: 0};
    setRays(R.on ?? 0, R.metres, R.flawK, R.edgeK);
    const sec = (st.section ?? 0) > 0.001;
    // the near HGA (+V3 = world +z) would stand between the camera and the cut: hidden while the section is on
    G.hga.children[0].visible = !(sec && st.section > 0.05);
    section.constant = sec ? 0.004 + (1 - st.section) * 4 : 0;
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
  // anchors in world: the builder's
  return {root, B, anchors: B.anchors, section, update, pose, setRays, HST};
}
