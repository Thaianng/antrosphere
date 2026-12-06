// The Apollo-Soyuz stack of 17-19 July 1975 for the teardown (scripts/crafts/ASTP-FACTS.md, astp-shared/FACTS.md):
// Soyuz 19 (7K-TM) - APAS-75 - the Docking Module - probe/drogue - the Apollo CSM (CSM-111). Builders:
// soyuz7ktm.mjs, astp-dm.mjs, apas75.mjs, apollo-csm.mjs (all fitcheck 0).
// Page frame: +x along the stack from the Soyuz (-x) to the Apollo (+x), +y up, +z toward the camera's usual side; the
// Soyuz-Apollo APAS interface plane at x = 0 when docked. The DM and the CSM move together as one craft ("apollo"):
// range = the gap between the two APAS interface planes (m); the DM's guide ring extends 0.30 m before contact.
// The Soyuz frame inside: as buildAstpStack (the DM flipped end for end, turned 30 deg so its petals sit between the
// Soyuz petals); the CSM docked on the DM's drogue end with its apex toward the Soyuz (clocking MODEL).
import * as THREE from 'three';
import {buildSoyuz7KTM} from '../../scripts/crafts/soyuz7ktm.mjs';
import {buildAstpDM} from '../../scripts/crafts/astp-dm.mjs';
import {buildApolloCSM, CSM} from '../../scripts/crafts/apollo-csm.mjs';

const V3 = THREE.Vector3;
export const SECTION_N = new V3(0, 0, -1);
// a part -> the groups that stay solid when it is looked at
export const PART_GROUP = {
  cm: ['csm.cm'],
  sm: ['csm.sm'],
  dm: ['dm.body', 'dm.apollo', 'dm.soyuz', 'dm.tanks', 'dm.inside'],
  apas: ['dm.soyuz', 'sz.apas'],
  soyuz: ['sz.bo', 'sz.sa', 'sz.pao', 'sz.inside', 'sz.apas'],
  arrays: ['sz.arrays', 'sz.pao'],
};
const NO_CUT = /inside|arrays|tanks/;

export function buildCraft() {
  const root = new THREE.Group();
  // Soyuz frame -> page: local x -> +z, y -> +x, z -> +y
  const sf = new THREE.Group();
  sf.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, 0, 1), new V3(1, 0, 0), new V3(0, 1, 0)));
  root.add(sf);
  const sz = buildSoyuz7KTM();
  const dm = buildAstpDM();
  const csm = buildApolloCSM({probe: 0, interior: true});
  const SY = sz.apasFace.y; // the Soyuz interface plane, Soyuz frame
  sz.root.position.y = -SY; // the interface at page x = 0
  sf.add(sz.root);
  // the Apollo craft: the DM (flipped) and the CSM, moved together along the axis by the range
  const ap = new THREE.Group();
  sf.add(ap);
  const dmW = new THREE.Group();
  dmW.rotation.y = Math.PI / 6;
  ap.add(dmW);
  dm.root.rotation.x = Math.PI;
  dmW.position.y = dm.apasFace.y;
  dmW.add(dm.root);
  const csmW = new THREE.Group();
  csmW.position.y = -CSM.cm.ring.y1; // the CM ring's face on the DM's drogue-end ring (DM y = 0)
  csmW.rotation.y = Math.PI / 2; // clocking: the side hatch toward page -y (MODEL)
  dm.root.add(csmW);
  csmW.add(csm.root);

  const groups = {};
  for (const [k, g] of Object.entries(sz.groups)) if (g && g.isObject3D) groups[`sz.${k}`] = g;
  for (const [k, g] of Object.entries(dm.groups)) if (g && g.isObject3D && ['body', 'apollo', 'soyuz', 'tanks', 'inside'].includes(k)) groups[`dm.${k}`] = g;
  for (const [k, g] of Object.entries(csm.groups)) if (g && g.isObject3D) groups[`csm.${k}`] = g;

  // materials per group key (clones, so ghosting one group leaves the others alone)
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const mats = {};
  const keyOf = (o) => {
    for (let p = o; p; p = p.parent) for (const [k, g] of Object.entries(groups)) if (g === p) return k;
    return 'sz.bo';
  };
  root.updateMatrixWorld(true);
  const cache = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.material.isShaderMaterial || o.isSprite) return;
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

  // the gas in the DM (section only): a cylinder inside the vessel tinted by what it holds (MINH HỌA)
  const gasMat = new THREE.MeshBasicMaterial({color: '#6aa8ff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide});
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.9, 48, 1, true), gasMat);
  gas.position.y = 1.5;
  gas.userData.noAO = true;
  gas.renderOrder = 3;
  dm.root.add(gas);

  const anchors = {};
  for (const [k, v] of Object.entries(sz.anchors)) anchors[`sz.${k}`] = v;
  for (const [k, v] of Object.entries(dm.anchors)) anchors[`dm.${k}`] = v;
  for (const [k, v] of Object.entries(csm.anchors)) anchors[`csm.${k}`] = v;
  {
    const o = new THREE.Object3D();
    o.position.set(0, 1.5, 0.75);
    dm.root.add(o);
    anchors['dm.mid'] = o;
    const h3 = new THREE.Object3D();
    h3.position.set(0, 0.44, 0.1);
    dm.root.add(h3);
    anchors['dm.hatch2'] = h3;
    const h4 = new THREE.Object3D();
    h4.position.set(0, 2.45, 0.1);
    dm.root.add(h4);
    anchors['dm.hatch3'] = h4;
  }

  /**
   * st: {range (m between the interface planes), back (m, the Apollo craft backed off along +x beyond range: same thing,
   *      kept for the eclipse), guide (0..1 the DM guide ring out), guideS (0..1 the Soyuz guide ring out), capture (0..1),
   *      hooks (0..1), hatch2, hatch3 (0..1 open; 2 = DM Apollo end, 3 = DM Soyuz end [S numbering]), probe (0 in, false removed), drogue (0 in, 1 out), arrays (0..1),
   *      beacons (0..1), gas {k: 0..1 shown, c: THREE.Color}, section (0..1), focus, focusK, explode (0..1)}
   */
  const update = (st) => {
    const r = Math.max(0, st.range ?? 0);
    // the DM's interface plane follows the range; explode spreads the three for the studio
    const ex = st.explode ?? 0;
    ap.position.y = r + 1.2 * ex;
    csmW.position.y = -CSM.cm.ring.y1 - 1.4 * ex;
    sz.root.position.y = -SY - 0.0 * ex;
    dm.apas.setExtend(st.guide ?? 0);
    dm.apas.setCapture?.(st.capture ?? 0);
    dm.apas.setHooks?.(st.hooks ?? 0);
    sz.apas.setExtend(st.guideS ?? 0);
    sz.apas.setHooks?.(st.hooks ?? 0);
    dm.setHatches(st.hatch2 ?? 0, st.hatch3 ?? 0);
    dm.setDrogue(st.drogue ?? 0);
    dm.groups.drogue.visible = (st.drogue ?? 0) < 0.98;
    csm.setProbe(st.probe === false ? false : st.probe ?? 0);
    sz.setArrays(st.arrays ?? 1);
    sz.setBeacons(st.beacons ?? 0);
    const g = st.gas;
    gasMat.opacity = g ? 0.28 * g.k : 0;
    gas.visible = !!g && g.k > 0.01;
    if (g?.c) gasMat.color.copy(g.c);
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
  /** page x of a point on the Apollo craft given its DM-frame y (0 = drogue end) at a range */
  const dmX = (y, range = 0) => range + dm.apasFace.y - y;
  /** page x of a CSM-frame y */
  const csmX = (y, range = 0) => dmX(0, range) + CSM.cm.ring.y1 - y;
  return {root, sz, dm, csm, anchors, section, update, mats, dmX, csmX, SY, dmIF: dm.apasFace.y};
}
export {CSM};
