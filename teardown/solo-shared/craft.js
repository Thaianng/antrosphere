// Solar Orbiter for the teardown: Antrosphere's model (scripts/crafts/solar-orbiter.mjs) plus what the page moves:
// the arrays' tilt, the feedthrough doors (Metis's stuck at 12 deg), the HGA's pointing, the shield pulled apart
// layer by layer (exploded), the section (a plane through the bus, the half toward the default cameras cut away), the
// ghosting of every group but the one looked at, and the thermal view: false colour only on parts with a published
// temperature (FACTS 2/3), every other part a flat grey.
import * as THREE from 'three';
import {buildSolo, SOLO} from '../../scripts/crafts/solar-orbiter.mjs';

const V3 = THREE.Vector3;
// keeps the far half (cameras sit near az 35-60 deg, +x side): the plane's normal points to -x
export const SECTION_N = new V3(-1, 0, 0);
// which part buttons show which groups solid
export const PART_GROUP = {shield: ['shield'], doors: ['shield', 'inst'], inst: ['inst', 'bus'], wings: ['wings'], hga: ['hga'], boom: ['boom', 'rpw']};
const CLIP = /Bus|panel|SORA|Central cylinder|Electronics|Tank shell|N2O4|MMH|Reaction/;

/** an inferno-like ramp, 0 -> 550 C */
const ramp = (tc) => {
  const k = Math.min(1, Math.max(0, tc / 550));
  const stops = [[0, [0.05, 0.03, 0.25]], [0.2, [0.32, 0.06, 0.5]], [0.45, [0.78, 0.18, 0.3]], [0.7, [0.98, 0.5, 0.08]], [1, [1, 0.96, 0.72]]];
  let i = 0;
  while (i < stops.length - 2 && k > stops[i + 1][0]) i++;
  const [a0, c0] = stops[i];
  const [a1, c1] = stops[i + 1];
  const f = (k - a0) / (a1 - a0);
  return new THREE.Color(c0[0] + (c1[0] - c0[0]) * f, c0[1] + (c1[1] - c0[1]) * f, c0[2] + (c1[2] - c0[2]) * f);
};
export {ramp};

export function buildCraft() {
  const B = buildSolo();
  const root = new THREE.Group();
  root.add(B.root);
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  // per-group material copies (ghosting is per group); the cut skins carry the section plane
  const mats = {};
  const thermal = new Map();
  const grey = new THREE.MeshBasicMaterial({color: '#3a3f45', side: THREE.DoubleSide});
  const meshes = [];
  for (const [k, g] of Object.entries(B.groups)) {
    const cache = new Map();
    mats[k] = [];
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      const cut = k === 'bus' && CLIP.test(o.name);
      const key = o.material.uuid + (cut ? 'c' : '');
      if (!cache.has(key)) {
        const m = o.material.clone();
        // the arrays' OSR stripes are near-mirrors (roughness 0.14, metal 1): when the camera sits near the Sun's mirror
        // angle (the Venus flyby shots) the key light's GGX lobe goes far past 1.0 over whole panels, they clip white
        // and bloom smears them into a streak. A soft knee caps the direct specular at ~0.55 (the stripes still read as
        // a bright sheen, never HDR); a rougher finish would only widen the lobe over more of the panel.
        if (/^Array: cells/.test(m.name)) {
          m.envMapIntensity = 0.5;
          m.onBeforeCompile = (sh) => {
            sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular /= 1.0 + reflectedLight.directSpecular / 0.55;');
          };
          m.customProgramCacheKey = () => 'solo-cells-knee';
        }
        m.userData.cut = cut;
        m.userData.op = m.opacity;
        m.userData.tr = m.transparent;
        cache.set(key, m);
        mats[k].push(m);
      }
      o.material = cache.get(key);
      o.castShadow = true;
      o.receiveShadow = true;
      const tc = o.userData.tempC;
      let tm = grey;
      if (tc !== undefined) {
        if (!thermal.has(tc)) thermal.set(tc, new THREE.MeshBasicMaterial({color: ramp(tc), side: THREE.DoubleSide}));
        tm = thermal.get(tc);
      }
      meshes.push({o, solid: o.material, th: tm});
    });
  }
  const anchors = B.anchors;
  let thermalOn = false;

  /**
   * st: {wings (deg), doors {key: deg}, hga [az, el], boom (0..1), rpw (0..1), apart (0..1), section, focus, focusK,
   *      thermal (0..1), clock}
   */
  const update = (st) => {
    B.setWings(st.wings ?? 0);
    B.setDoors(st.doors ?? {});
    B.setHga(...(st.hga ?? [0, 0]));
    B.setBoom(st.boom ?? 1);
    B.setRpw(st.rpw ?? 1);
    B.setShieldApart(st.apart ?? 0);
    const th = (st.thermal ?? 0) > 0.5;
    if (th !== thermalOn) {
      thermalOn = th;
      for (const m of meshes) m.o.material = th ? m.th : m.solid;
    }
    const sec = (st.section ?? 0) > 0.001;
    section.constant = sec ? -0.02 + (1 - st.section) * 4 : 0;
    const fg = st.focus ? PART_GROUP[st.focus] : null;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(mats)) {
      const ghost = fg && !fg.includes(k) ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = sec && m.userData.cut ? [section] : null;
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.88 * ghost);
        m.depthWrite = ghost < 0.5;
      }
    }
  };
  return {root, B, anchors, section, update, mats};
}
export {SOLO};
