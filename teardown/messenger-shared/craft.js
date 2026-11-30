// MESSENGER for the teardown: Antrosphere's model (scripts/crafts/messenger.mjs) plus what the page has to move: the
// propellant in the three main tanks (levels from mission.js, settled toward the outlets at the top-deck end while the
// LVA pushes the craft toward -y), the LVA's faint vacuum plume and the C thrusters' settling puffs, the section (one
// plane through the three tank axes, the near half cut away), the exploded set, the ghosting of all but one subsystem,
// and the THERMAL view: each part tinted by its temperature (sunshade front ~350 °C, panels ~150 °C, the bus behind the
// shade ~20 °C; FACTS 2-3). Model frame: +y top deck, +z the Sun side, +x the panel axis (see the builder).
import * as THREE from 'three';
import {buildMessenger, MSGR} from '../../scripts/crafts/messenger.mjs';
import {plume} from '../titan-shared/exhaust.js';

const V3 = THREE.Vector3;
const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});

// the section plane contains the three tank axes (the bus diagonal); the half toward +x/-z (the back right) goes
const DIAG = new V3(0.44, 0, 0.36).normalize();
export const SECTION_N = new V3(DIAG.z, 0, -DIAG.x); // points to the cut-away side

// temperatures (°C) by part; null = no published number (coloured, not labelled)
export const TEMP = {cloth: 350, clothBack: 230, panel: 150, shadeTi: 250, default: 20, magTip: 10};
export const thermalColor = (c, out = new THREE.Color()) => {
  // 0 °C deep blue -> 20 teal -> 150 orange -> 350 near white
  const stops = [[-40, '#1b2a7a'], [20, '#1f8f9a'], [80, '#9cc43a'], [150, '#f08a1c'], [250, '#e8361a'], [360, '#fff2c8']];
  let i = 0;
  while (i < stops.length - 2 && c > stops[i + 1][0]) i++;
  const [a, ca] = stops[i];
  const [b, cb] = stops[i + 1];
  const f = Math.min(1, Math.max(0, (c - a) / (b - a)));
  return out.set(ca).lerp(new THREE.Color(cb), f);
};

export function buildCraft() {
  const m = buildMessenger();
  const root = m.root;
  const parts = m.groups;
  const anchors = m.anchors;

  // ------------------------------------------------------------ section
  const section = new THREE.Plane(SECTION_N.clone().negate(), 1e6);
  const clipMats = new Set();
  const cutGroups = ['bus', 'prop', 'shade'];

  // ------------------------------------------------------------ propellants: a capsule inside each main tank
  const {d, l} = MSGR.tank;
  const liquids = {};
  const M = {
    nto: m.mat.nto,
    n2h4: m.mat.n2h4,
  };
  for (const [k, mat] of [['ot', M.nto], ['ft1', M.n2h4], ['ft2', M.n2h4]]) {
    const liq = new THREE.Mesh(new THREE.CapsuleGeometry(d / 2 - 0.006, l - d, 12, 40), mat.clone());
    liq.name = `propellant ${k}`;
    liq.castShadow = false;
    m.tanks[k].add(liq);
    liquids[k] = {mesh: liq, plane: new THREE.Plane(new V3(0, 1, 0), 0)};
  }
  // the AUX tank (refillable, ~9 kg hydrazine) and the helium bottle: shown full / pressurised
  const aux = new THREE.Mesh(new THREE.SphereGeometry(0.144, 24, 12), M.n2h4.clone());
  m.tanks.aux.add(aux);

  // ------------------------------------------------------------ plumes: the LVA (exhaust +y) and four C thrusters
  const lvaPlume = plume({r0: MSGR.lva.exit / 2, r1: 1.3, len: 3.2, core: '#ffe2c4', mid: '#ff9a6a', edge: '#9a7cff', diam: 0, dense: 0.07, sheath: 0.02, flow: 30, seed: 7, hot: 1.3, warm: 0.4, flat: 0.9, coreW: 0.7});
  lvaPlume.position.copy(m.tanks.lvaExit);
  lvaPlume.rotation.x = Math.PI; // the plume hangs along local -y; the LVA exhausts toward +y
  parts.prop.add(lvaPlume);
  const lvaGlow = new THREE.PointLight('#ffb48a', 0, 3, 2);
  lvaGlow.position.copy(m.tanks.lvaExit).add(new V3(0, 0.15, 0));
  parts.prop.add(lvaGlow);
  const cPlumes = m.tanks.thrusters
    .filter((t) => t.n.name.startsWith('C thruster'))
    .map((t) => {
      const p = plume({r0: 0.012, r1: 0.22, len: 0.9, core: '#f3f7ff', mid: '#c9d6ff', edge: '#8aa0ff', diam: 0, dense: 0.25, sheath: 0.05, flow: 30, seed: 3, hot: 1.2, warm: 0.4, flat: 0.9, coreW: 1.0});
      p.position.copy(t.at).addScaledVector(t.dir, t.size * 1.2);
      p.quaternion.setFromUnitVectors(new V3(0, -1, 0), t.dir);
      parts.prop.add(p);
      return p;
    });

  // ------------------------------------------------------------ per-part materials (ghosting, thermal)
  const SKIP = new Set();
  root.traverse((o) => {
    if (o.isMesh && o.material.isShaderMaterial) SKIP.add(o);
  });
  const liquidMeshes = new Set(Object.values(liquids).map((x) => x.mesh));
  for (const [k, g] of Object.entries(parts)) {
    const map = new Map();
    g.traverse((o) => {
      if (!o.isMesh || SKIP.has(o) || liquidMeshes.has(o)) return;
      const own = map.get(o.material) ?? (() => {
        const c = o.material.clone();
        c.userData.base = {opacity: c.opacity, transparent: c.transparent, color: c.color.clone(), emissive: c.emissive.clone(), ei: c.emissiveIntensity, map: c.map, metal: c.metalness, rough: c.roughness};
        // temperature of this part
        const n = o.material.name;
        let T = TEMP.default;
        if (k === 'shade') T = /Nextel/.test(n) ? TEMP.cloth : /Kapton layers/.test(n) ? TEMP.clothBack : /Titanium/.test(n) ? TEMP.shadeTi : 60;
        else if (k === 'power') T = /OSR|back/.test(n) ? TEMP.panel : 110;
        else if (k === 'mag') T = TEMP.magTip;
        c.userData.T = T;
        map.set(o.material, c);
        return c;
      })();
      o.material = own;
    });
    g.userData.mats = [...map.values()];
    if (cutGroups.includes(k)) for (const c of map.values()) clipMats.add(c);
  }
  // the liquids' own materials: section + level
  for (const x of Object.values(liquids)) x.mesh.material.side = THREE.DoubleSide;

  // ------------------------------------------------------------ explode
  const EXPLODE = {shade: new V3(0, 0, 1.4), bus: new V3(0, 0, 0), power: new V3(0, 0, 0), prop: new V3(0, 0.0, 0), sci: new V3(0, -1.0, 0), mag: new V3(0, 0, -0.8), comm: new V3(0, 0.9, 0)};
  const wingOut = m.wings.map((w) => ({w: w.w, base: w.w.position.clone(), sx: w.sx}));
  const tankOut = ['ot', 'ft1', 'ft2', 'aux', 'he'].map((k) => {
    const t = m.tanks[k];
    const dir = new V3(t.position.x, 0, t.position.z);
    return {t, base: t.position.clone(), dir: dir.lengthSq() > 1e-6 ? dir.normalize() : new V3(0, 0, 0), up: k === 'ot' ? 1.25 : k === 'aux' || k === 'he' ? 1.9 : 0.0};
  });

  // ------------------------------------------------------------ labels
  const anchor = (k, parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchors[k] = o;
  };
  anchor('craft', root, 0, 0, 0);
  anchor('plume', parts.prop, 0, 1.9, 0);

  const smoothK = (x, a, b) => {
    const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  const capLevel = (f) => capsuleLevel(f, d / 2 - 0.006, l - d);
  const cT = new THREE.Color();

  /**
   * s: {burn 0..1, settle 0..1, clock, fillOx, fillFuel, panelDeg, mdisDeg, section, explode, focus, focusK, thermal 0..1}
   */
  function update(s) {
    // plumes
    lvaPlume.userData.set(s.burn ?? 0, 1, s.clock ?? 0);
    lvaGlow.intensity = 5 * (s.burn ?? 0);
    for (const p of cPlumes) p.userData.set(Math.max(s.settle ?? 0, 0.55 * (s.burn ?? 0)), 1, (s.clock ?? 0) * 1.3);
    m.setPanelAngle(s.panelDeg ?? 90);
    m.setMdis(s.mdisDeg ?? 0);
    // propellant levels, settled toward +y (the top-deck outlets)
    const sec = s.section ?? 0;
    section.constant = sec > 0.001 ? 1.4 - sec * 1.4 : 1e6;
    for (const [k, x] of Object.entries(liquids)) {
      const f = Math.min(0.999, Math.max(0.001, k === 'ot' ? s.fillOx ?? 0.5 : s.fillFuel ?? 0.5));
      // level height from the +y end: the liquid occupies the top fraction f
      const yTop = capLevel(1 - f); // height (centre-relative) below which the empty fraction 1-f lies
      x.plane.normal.set(0, 1, 0);
      // world-space plane: the tank moves with the explode; build it in the tank's frame each frame
      const t = m.tanks[k];
      t.updateWorldMatrix(true, false);
      x.plane.set(new V3(0, 1, 0), -yTop);
      x.plane.applyMatrix4(t.matrixWorld);
      x.mesh.material.clippingPlanes = sec > 0.001 ? [section, x.plane] : [x.plane];
      x.mesh.visible = sec > 0.001;
    }
    aux.visible = sec > 0.001;
    aux.material.clippingPlanes = sec > 0.001 ? [section] : [];
    // explode
    const ex = s.explode ?? 0;
    for (const [k, g] of Object.entries(parts)) g.position.copy(EXPLODE[k]).multiplyScalar(ex);
    for (const w of wingOut) w.w.position.copy(w.base).add(new V3(w.sx * 0.9 * ex, 0, 0));
    for (const t of tankOut) t.t.position.copy(t.base).addScaledVector(t.dir, 0.55 * ex).add(new V3(0, t.up * ex, 0));
    for (const c of clipMats) c.clippingPlanes = sec > 0.001 ? [section] : [];
    // ghosting + thermal
    const fk = s.focusK ?? 0;
    const th = s.thermal ?? 0;
    for (const [k, g] of Object.entries(parts)) {
      const ghost = s.focus && s.focus !== k ? fk : 0;
      for (const c of g.userData.mats) {
        const b = c.userData.base;
        if (ghost > 0.001) {
          c.transparent = true;
          c.opacity = b.opacity * (1 - 0.88 * ghost);
          c.depthWrite = ghost < 0.5;
        } else {
          c.transparent = b.transparent;
          c.opacity = b.opacity;
          c.depthWrite = true;
        }
        if (th > 0.001) {
          thermalColor(c.userData.T, cT);
          c.color.copy(b.color).lerp(cT.clone().multiplyScalar(0.35), th);
          c.emissive.copy(b.emissive).lerp(cT, th);
          c.emissiveIntensity = b.ei * (1 - th) + 0.95 * th;
          c.metalness = b.metal * (1 - th);
          c.roughness = b.rough + (0.9 - b.rough) * th;
          c.map = th > 0.5 ? null : b.map;
          c.needsUpdate = c.map !== (th > 0.5 ? null : b.map);
        } else if (c.userData.thermalWas) {
          c.color.copy(b.color);
          c.emissive.copy(b.emissive);
          c.emissiveIntensity = b.ei;
          c.metalness = b.metal;
          c.roughness = b.rough;
          if (c.map !== b.map) {
            c.map = b.map;
            c.needsUpdate = true;
          }
        }
        c.userData.thermalWas = th > 0.001;
      }
    }
    void smoothK;
  }

  return {root, parts, anchors, update, section, tanks: m.tanks, wings: m.wings, liquids, EXPLODE, mat: m.mat};
}

/** height (centre-relative, along the axis) below which a capsule (radius r, straight length l) holds fraction f */
const LEVEL_CACHE = new Map();
function capsuleLevel(f, r, l) {
  const key = `${r},${l}`;
  if (!LEVEL_CACHE.has(key)) {
    const n = 400;
    const h = 2 * r + l;
    const tab = [];
    let acc = 0;
    const area = (y) => {
      let rr;
      if (y < r) rr = Math.sqrt(Math.max(0, r * r - (r - y) ** 2));
      else if (y > r + l) rr = Math.sqrt(Math.max(0, r * r - (y - r - l) ** 2));
      else rr = r;
      return Math.PI * rr * rr;
    };
    for (let i = 0; i <= n; i++) {
      const y = (i / n) * h;
      if (i) acc += area(y - h / (2 * n)) * (h / n);
      tab.push([y, acc]);
    }
    for (const t of tab) t[1] /= acc;
    LEVEL_CACHE.set(key, {tab, h});
  }
  const {tab, h} = LEVEL_CACHE.get(key);
  let i = 0;
  while (i < tab.length - 2 && tab[i + 1][1] < f) i++;
  const [y0, f0] = tab[i];
  const [y1, f1] = tab[i + 1];
  const y = y0 + ((y1 - y0) * (f - f0)) / Math.max(1e-9, f1 - f0);
  return y - h / 2;
}
