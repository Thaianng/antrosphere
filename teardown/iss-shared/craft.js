// The ISS of 2 December 2025 for the teardown: scripts/crafts/iss-station.mjs (fitcheck 0), outside and inside, in its
// own frame (+x velocity, +y zenith, +z starboard; origin on Unity's axis). The page frame IS the station frame.
// What the page moves: the SARJs and beta gimbals (the arrays track the Sun: mission.js gives the Sun in this frame),
// the hulls (hidden when the camera is inside, so the windows look straight out at the Earth of the dome), the
// interiors (only drawn when looked at: inside, or under the section), the section (a horizontal plane that comes down
// to 0.55 m above the aisle's centre and cuts away everything above it: the floor plan of the whole station), and the
// ghosting of everything but the part looked at.
import * as THREE from 'three';
import {buildISSStation, LAY, PATH} from '../../scripts/crafts/iss-station.mjs';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
// a part -> the station groups that stay solid when it is looked at
export const PART_GROUP = {
  ru: ['ru'],
  lab: ['destiny', 'columbus', 'kibo'],
  nodes: ['unity', 'harmony', 'node3'],
  truss: ['truss'],
  arm: ['arm'],
  visitors: ['visitors'],
};
export const SECTION_Y = 0.55;

export function buildCraft() {
  const iss = buildISSStation();
  const root = iss.root;
  const groups = iss.groups;
  const hulls = [];
  const interiors = [];
  root.traverse((o) => {
    if (o.userData.hull) hulls.push(o);
    if (o.userData.interior) interiors.push(o);
  });
  // materials per group (clones, so ghosting one group leaves the others alone); the section cuts all of them
  const section = new THREE.Plane(new V3(0, -1, 0), 1e4);
  const mats = {};
  const keyOf = (o) => {
    for (let p = o; p; p = p.parent) for (const [k, g] of Object.entries(groups)) if (g === p) return k;
    return 'truss';
  };
  const cache = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.material.isShaderMaterial) return;
    const k = keyOf(o);
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const out = list.map((m0) => {
      const key = `${k}|${m0.uuid}`;
      if (!cache.has(key)) {
        const m = m0.clone();
        m.userData = {op: m.opacity, tr: m.transparent, dw: m.depthWrite};
        cache.set(key, m);
        (mats[k] ??= []).push(m);
      }
      return cache.get(key);
    });
    o.material = Array.isArray(o.material) ? out : out[0];
    o.castShadow = !o.userData.noShadow;
    o.receiveShadow = true;
  });
  // the interior meshes don't cast the Sun's shadow (they are inside the hull); they receive it under the section
  for (const g of interiors) g.traverse((o) => o.isMesh && (o.castShadow = false));

  const anchors = iss.anchors;
  // the walk: a smooth curve through PATH.tour; the way down into the Cupola
  const curve = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, 'centripetal', 0.5);
  const walk = curve(PATH.tour);
  const down = curve(PATH.cupola);
  const WALK_LEN = walk.getLength();
  const DOWN_LEN = down.getLength();

  let lastAlpha = null;
  let lastBeta = null;
  /**
   * st: {sun: [x, y, z] in the station frame (or null: the arrays' studio pose), inside (bool), section (0..1),
   *      interior (bool: draw the interiors), focus, focusK}
   */
  const update = (st) => {
    // arrays: the SARJs turn the blankets' normal to the Sun's x-y part, the beta gimbals take the rest
    const s = st.sun;
    const alpha = s ? Math.atan2(s[1], s[0]) : (st.alphaDeg ?? 35) * D2R;
    const beta = s ? Math.asin(Math.max(-1, Math.min(1, s[2]))) : 0;
    if (alpha !== lastAlpha || beta !== lastBeta) {
      iss.setArrays(alpha, (w) => -w.dir * beta);
      lastAlpha = alpha;
      lastBeta = beta;
    }
    const inside = !!st.inside;
    for (const h of hulls) h.visible = !inside;
    const sec = (st.section ?? 0) > 0.001;
    const showIn = inside || sec || !!st.interior;
    for (const g of interiors) g.visible = showIn;
    section.constant = sec ? SECTION_Y + (1 - st.section) * 46 : 1e4;
    const fg = st.focus ? PART_GROUP[st.focus] : null;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(mats)) {
      const ghost = fg && !fg.includes(k) ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = sec ? [section] : null;
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.9 * ghost);
        m.depthWrite = ghost < 0.5 && m.userData.dw !== false;
      }
    }
  };
  return {root, iss, groups, anchors, inside: iss.inside, section, update, mats, walk, down, WALK_LEN, DOWN_LEN, LAY};
}
export {LAY};
