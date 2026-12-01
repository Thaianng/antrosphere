// The Salyut 6 complex of 24-31 July 1980 for the teardown (FACTS §0d): Soyuz 36 at the forward port, Salyut 6, Soyuz 37
// at the aft port. Builders: scripts/crafts/salyut6.mjs, soyuz7kt.mjs (both fitcheck 0).
// World frame of the complex (the page's): +x along the station from the aft port (x = 0 before the centring) to the
// forward port (14.4), +y = Salyut's "up" (the top array), +z = Salyut's -Y side; the whole is centred on the station's
// middle (x - 7.2). Soyuz 37 points its probe +x into the aft port; Soyuz 36 points -x into the forward port.
// What the page moves: Soyuz 37's range on the approach (MODEL profile, mission.js), its probe, the floodlight (a real
// spot light: at the night docking it is the only light on the station's tail), the arrays' angle, the BST-1M cover,
// the section (a plane through the long axis, the near half cut off: the Salyut hull, the Soyuz shells), Soyuz 36
// backing away and splitting into its three modules, and the ghosting of everything but the part looked at.
import * as THREE from 'three';
import {buildSalyut6, S6} from '../../scripts/crafts/salyut6.mjs';
import {buildSoyuz7KT, SZ} from '../../scripts/crafts/soyuz7kt.mjs';

const V3 = THREE.Vector3;
export const MID = S6.L / 2;
export const SECTION_N = new V3(0, 0, -1);
// a part -> the groups that stay solid when it is looked at
export const PART_GROUP = {
  bo: ['s37.bo', 's37.probe'],
  sa: ['s37.sa', 's37.inside'],
  pao: ['s37.pao'],
  ro: ['s6.hull', 's6.inside', 's6.aft'],
  bst: ['s6.bst', 's6.hull'],
  wings: ['s6.wings'],
};
// what the section cuts: the shells (not the insides, not the arrays)
const NO_CUT = /inside|wings/;

export function buildCraft() {
  const root = new THREE.Group();
  const cx = new THREE.Group(); // the complex, in the page frame
  cx.matrixAutoUpdate = true;
  cx.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, 0, 1), new V3(1, 0, 0), new V3(0, 1, 0)));
  // station frame -> page frame: s.y -> +x, s.z -> +y, s.x -> +z; then centre
  const center = new THREE.Group();
  center.position.set(-MID, 0, 0);
  root.add(center);
  center.add(cx);
  // NB: cx's own quaternion maps station axes; centre shifts along page x
  const s6 = buildSalyut6();
  const s37 = buildSoyuz7KT();
  const s36 = buildSoyuz7KT({crew: true});
  cx.add(s6.root);
  // Soyuz 37 at the aft port: probe (+y local) into the station, collar face on the port (y = 0)
  const h37 = new THREE.Group();
  h37.position.y = -SZ.collar.y1;
  h37.add(s37.root);
  cx.add(h37);
  // Soyuz 36 at the forward port: turned end for end
  const h36 = new THREE.Group();
  h36.rotation.z = Math.PI;
  h36.position.y = S6.L + SZ.collar.y1;
  h36.add(s36.root);
  cx.add(h36);

  const groups = {};
  for (const [k, g] of Object.entries(s6.groups)) if (g && g.isObject3D) groups[`s6.${k}`] = g;
  groups['s6.wings'] = new THREE.Group();
  for (const [k, g] of Object.entries(s37.groups)) groups[`s37.${k}`] = g;
  for (const [k, g] of Object.entries(s36.groups)) groups[`s36.${k}`] = g;
  const wingMeshes = new Set();
  for (const w of s6.wings) w.traverse((o) => o.isMesh && wingMeshes.add(o));

  // the floodlight: the lens glows (its own basic material), a spot light ahead of it along Soyuz 37's +y
  const lens = s37.anchors.lamp;
  const lensMat = new THREE.MeshBasicMaterial({color: '#fff3d8', toneMapped: false});
  lens.material = lensMat;
  lens.userData.noAO = true;
  const spot = new THREE.SpotLight('#fff1d6', 0, 0, 0.32, 0.55, 1.2);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;
  spot.position.set(0, 0.08, 0);
  lens.parent.add(spot);
  const spotT = new THREE.Object3D();
  spotT.position.set(0, 12, 0);
  lens.parent.add(spotT);
  spot.target = spotT;
  // the glow round the lamp (a sprite, additive)
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({color: '#ffe8c0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: glowTex()}));
  glow.scale.set(1.6, 1.6, 1);
  glow.position.set(0, 0.15, 0);
  glow.userData.noAO = true;
  lens.parent.add(glow);

  // materials per group key (clones, so ghosting one group leaves the others alone)
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const mats = {};
  const keyOf = (o) => {
    if (wingMeshes.has(o)) return 's6.wings';
    for (let p = o; p; p = p.parent) for (const [k, g] of Object.entries(groups)) if (g === p) return k;
    return 's6.hull';
  };
  root.updateMatrixWorld(true);
  const cache = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o === lens || o.material.isShaderMaterial || o.isSprite) return;
    const k = keyOf(o);
    const cut = !NO_CUT.test(k);
    const key = `${k}|${o.material.uuid}|${cut}`;
    if (!cache.has(key)) {
      const m = o.material.clone();
      m.userData = {cut, op: m.opacity, tr: m.transparent};
      cache.set(key, m);
      (mats[k] ??= []).push(m);
    }
    o.material = cache.get(key);
    o.castShadow = true;
    o.receiveShadow = true;
  });

  // the Soyuz module groups move for the separation (local y offsets, home positions 0)
  const sep36 = (e) => {
    const G = s36.groups;
    G.bo.position.y = 1.6 * e;
    G.probe.position.y = 1.6 * e;
    G.bo.rotation.x = 0.25 * e;
    G.pao.position.y = -1.8 * e;
    G.pao.rotation.z = -0.18 * e;
  };
  const explode37 = (e) => {
    const G = s37.groups;
    G.bo.position.y = 0.9 * e;
    G.probe.position.y = 0.9 * e;
    G.pao.position.y = -0.9 * e;
  };

  const anchors = {...Object.fromEntries(Object.entries(s6.anchors).map(([k, v]) => [k, v])), ...Object.fromEntries(Object.entries(s37.anchors).map(([k, v]) => [k, v]))};
  anchors.s36 = s36.anchors.sa;
  // the arrays: an anchor at the middle of the top wing and of the +z side wing (page frame)
  {
    const bx = new THREE.Box3();
    const cw = s6.wings.map((w) => {
      bx.setFromObject(w);
      return {w, c: bx.getCenter(new V3())};
    });
    const put = (k, it) => {
      const o = new THREE.Object3D();
      o.position.copy(it.w.worldToLocal(it.c.clone()));
      it.w.add(o);
      anchors[k] = o;
    };
    put('wingTop', cw.reduce((a, b) => (b.c.y > a.c.y ? b : a)));
    put('wingSide', cw.reduce((a, b) => (b.c.z > a.c.z ? b : a)));
  }
  anchors.s36bo = s36.anchors.bo;

  /**
   * st: {range (m, Soyuz 37 off the aft port), probe (0..1 extended), lamp (0..1), wings (deg), bst (0..1),
   *      section (0..1), focus, focusK, away36 (m), sep36 (0..1), explode37 (0..1), only36 (bool), hide37 (bool)}
   */
  const update = (st) => {
    h37.position.y = -SZ.collar.y1 - (st.range ?? 0);
    h37.visible = !st.hide37;
    s37.setProbe(st.probe ?? 0);
    s37.setWhips(Math.min(1, Math.max(0, (3 - (st.range ?? 0)) / 2))); // whips lie back over the last 3 m (MODEL)
    s36.setWhips(1);
    const lk = st.lamp ?? 0;
    lensMat.color.setRGB(1, 0.95, 0.85).multiplyScalar(0.25 + 2.2 * lk);
    spot.intensity = 1400 * lk * (st.spotGain ?? 1);
    glow.material.opacity = 0.9 * lk * (st.glowK ?? 1);
    glow.visible = lk > 0.01;
    glow.scale.setScalar(1.6 * (st.glowScale ?? 1));
    s6.setWings(st.wings ?? 0);
    s6.setBst(st.bst ?? 0);
    h36.position.y = S6.L + SZ.collar.y1 + (st.away36 ?? 0);
    sep36(st.sep36 ?? 0);
    explode37(st.explode37 ?? 0);
    s6.root.visible = !st.only36;
    if (st.only36) h37.visible = false;
    const sec = (st.section ?? 0) > 0.001;
    section.constant = sec ? 0.02 + (1 - st.section) * 3 : 0;
    const fg = st.focus ? PART_GROUP[st.focus] : null;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(mats)) {
      const ghost = fg && !fg.includes(k) ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = sec && m.userData.cut ? [section] : null;
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.9 * ghost);
        m.depthWrite = ghost < 0.5;
      }
    }
  };
  /** world position of Soyuz 36 (for the views that follow it home) */
  const s36At = (out = new V3()) => {
    root.updateMatrixWorld(true);
    return s36.anchors.sa.getWorldPosition(out);
  };
  return {root, s6, s37, s36, anchors, section, update, mats, spot, s36At};
}

function glowTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,240,210,1)');
  r.addColorStop(0.15, 'rgba(255,225,180,.55)');
  r.addColorStop(0.5, 'rgba(255,210,160,.12)');
  r.addColorStop(1, 'rgba(255,200,150,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export {S6, SZ};
