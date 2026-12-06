// Webb for the teardown: the builder (scripts/crafts/jwst.mjs) in its own frame (+y up from the bus to the telescope,
// the Sun below; +z the boresight), plus what the page moves: every deployment joint (the deploy clock), the heat tint
// of the five layers (an illustration), the 18 segments' tilts and the light from each segment to the secondary and
// into the aft optics (the alignment, tilts exaggerated), and the ghosting of every part but the one looked at.
import * as THREE from 'three';
import {buildJwst, JW} from '../../scripts/crafts/jwst.mjs';

const V3 = THREE.Vector3;
export const PARTS_3D = ['pm', 'sm', 'isim', 'shield', 'bus', 'array'];

export function buildCraft() {
  const B = buildJwst();
  const root = new THREE.Group();
  root.add(B.root);
  const G = B.groups;
  const byPart = Object.fromEntries([...PARTS_3D, 'other'].map((k) => [k, []]));
  const partOf = (o) => {
    for (let p = o; p; p = p.parent) {
      if (p === G.pm) return 'pm';
      if (p === G.sm) return 'sm';
      if (p === G.isim) return 'isim';
      if (p === G.shield) return 'shield';
      if (p === G.array || p === G.hga) return 'array';
      if (p === G.bus) return 'bus';
    }
    if (/tower/i.test(o.name)) return 'isim';
    return 'other';
  };
  const cache = new Map();
  B.root.traverse((o) => {
    if (!o.isMesh) return;
    const part = partOf(o);
    const key = `${o.material.uuid}:${part}`;
    if (!cache.has(key)) {
      const m = o.material.clone();
      m.userData = {...(o.material.userData ?? {}), op: m.opacity, tr: m.transparent};
      cache.set(key, m);
      byPart[part].push(m);
    }
    o.material = cache.get(key);
    o.castShadow = !o.userData.noShadow;
    o.receiveShadow = true;
  });
  // the layers' own materials (for the heat tint): layer meshes got their own clones above
  const layerMats = B.parts.layers.map((L) => [L.top.material, L.under.material]);
  const HEAT = ['#ff4a12', '#ff8a24', '#d8b252', '#6f9fe0', '#2f62f0'].map((c) => new THREE.Color(c));

  // ------------------------------------------------------------ the segments' tilts (about each segment's centre)
  const rnd = (i, k) => Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1;
  const TILT = B.segments.map((s, i) => [rnd(i, 1), rnd(i, 2)]);
  const qT = new THREE.Quaternion();
  const eT = new THREE.Euler();
  const cLoc = new V3();
  const setTilts = (k) => {
    B.segments.forEach((s, i) => {
      const par = s.grp.parent;
      // the centre in the parent's frame (wing groups are offset)
      cLoc.copy(s.centre);
      if (par !== B.mirror) cLoc.sub(par.position);
      eT.set(TILT[i][0] * 0.05 * k, TILT[i][1] * 0.05 * k, 0);
      qT.setFromEuler(eT);
      s.grp.quaternion.copy(qT);
      s.grp.position.copy(cLoc).sub(cLoc.clone().applyQuaternion(qT));
    });
  };

  // ------------------------------------------------------------ the light: from the sky to each segment, to the secondary, into the aft optics
  const rays = new THREE.Group();
  rays.name = 'Light rays';
  root.add(rays);
  const rayMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd27a').multiplyScalar(1.5), toneMapped: false, transparent: true, opacity: 1, depthWrite: false});
  const unit = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const legs = B.segments.map(() => [0, 1, 2].map(() => {
    const m = new THREE.Mesh(unit, rayMat);
    m.userData.noAO = true;
    m.renderOrder = 5;
    m.frustumCulled = false;
    rays.add(m);
    return m;
  }));
  const Yv = new V3(0, 1, 0);
  const put = (m, a, b, w, frac = 1) => {
    const d = b.clone().sub(a);
    const L = d.length() * frac;
    m.visible = L > 0.003;
    if (!m.visible) return;
    d.normalize();
    m.position.copy(a).addScaledVector(d, L / 2);
    m.quaternion.setFromUnitVectors(Yv, d);
    m.scale.set(w, L, w);
  };
  const P = new V3();
  const S = new V3();
  const F = new V3();
  const A = new V3();
  /** on: opacity; tiltK: the exaggerated pointing error (0 aligned); grow: 0..3 legs drawn (fractional) */
  const setRays = (on, tiltK = 0, grow = 3, w = 0.012) => {
    rays.visible = on > 0.01;
    if (!rays.visible) return;
    rayMat.opacity = on;
    B.anchors.sm.getWorldPosition(S);
    B.anchors.aos.getWorldPosition(F);
    B.segments.forEach((s, i) => {
      s.face.updateWorldMatrix(true, false);
      P.copy(s.centre);
      // the segment's centre in world: through its group's transform
      if (s.grp.parent !== B.mirror) P.sub(s.grp.parent.position);
      s.grp.localToWorld(P);
      A.copy(P).add(new V3(0, 0, 10));
      // a tilted segment sends its light past the secondary (exaggerated): offset at the secondary and the focus
      const off = new V3(TILT[i][0], TILT[i][1], 0).multiplyScalar(0.55 * tiltK);
      const S2 = S.clone().add(off);
      const F2 = F.clone().add(off.clone().multiplyScalar(1.25));
      const [l0, l1, l2] = legs[i];
      put(l0, A, P, w, Math.min(1, grow));
      put(l1, P, S2, w, Math.max(0, Math.min(1, grow - 1)));
      put(l2, S2, F2, w, Math.max(0, Math.min(1, grow - 2)));
    });
  };

  /**
   * st: {deploy (setDeploy state), heat (0..1), tiltK (0..1), rays {on, tiltK, grow}, focus, focusK}
   */
  const update = (st) => {
    B.setDeploy(st.deploy ?? {});
    const hk = st.heat ?? 0;
    layerMats.forEach(([mt, mu], i) => {
      for (const m of [mt, mu]) {
        m.emissive.copy(HEAT[i]);
        m.emissiveIntensity = 0.22 * (Array.isArray(hk) ? hk[i] ?? 0 : hk);
      }
    });
    setTilts(st.tiltK ?? 0);
    root.updateMatrixWorld(true);
    const R = st.rays ?? {on: 0};
    setRays(R.on ?? 0, R.tiltK ?? 0, R.grow ?? 3);
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(byPart)) {
      const ghost = st.focus && st.focus !== k ? fk : 0;
      for (const m of list) {
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.86 * ghost);
        m.depthWrite = ghost < 0.5;
      }
    }
  };
  return {root, B, anchors: B.anchors, update, setRays, JW};
}
