// Gemini 6A on its Titan II, for the page: the Antrosphere builder (scripts/crafts/titan-gemini.mjs) plus what only the
// page needs: per-part materials (ghosting), the section plane, the four propellant levels, the flames (two LR87 chambers,
// the LR91, its roll nozzle), the fire-in-the-hole start (stage II lit while still attached: its flame bursts out of the
// interstage ports), stage I and the interstage falling away, the spacecraft separating on its two aft OAMS thrusters.
// Hypergolic exhaust: a clear, bright flame with shock diamonds and little smoke [E]. update(state) poses everything from
// the flight state; nothing keeps time of its own.
import * as THREE from 'three';
import {plume} from '../titan-shared/exhaust.js';
import {buildTitanGemini, TG} from '../../scripts/crafts/titan-gemini.mjs';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
/** the spacecraft's middle in the rocket frame (its turns, the cameras) */
export const SC_Y = TG.ad[0] + 3.0;

export function buildRocket() {
  const B = buildTitanGemini();
  const {root, gemini, spacecraft, levels, ports, chambers, roll} = B;
  const G = {...B.groups, ...gemini.groups};
  const anchors = {...B.anchors};
  for (const [k, o] of Object.entries(gemini.anchors)) anchors[k] = o;
  // stage I + interstage drop together at staging
  const lower = new THREE.Group();
  lower.name = 'Stage I + interstage (drops)';
  for (const k of ['stage1', 'interstage']) {
    root.remove(G[k]);
    lower.add(G[k]);
  }
  root.add(lower);
  // stage II stays on the spacecraft until separation
  const upper = new THREE.Group();
  upper.name = 'Stage II (falls back at separation)';
  root.remove(G.stage2);
  upper.add(G.stage2);
  root.add(upper);

  // ------------------------------------------------------------ flames
  const hyper = (seed, r0, len, diam = 0.7) =>
    plume({r0, r1: r0 * 3.0, len, core: '#fff8ee', mid: '#ffc07a', edge: '#ff7a3a', diam, dense: 0.9, sheath: 0.35, flow: 38, seed, hot: 2.6, warm: 0.8, flat: 0.5, coreW: 0.8});
  const jets1 = chambers.map((c, i) => {
    const p = hyper(3 + i, TG.lr87.rExit * 0.92, 22);
    p.position.y = -TG.mount1;
    c.add(p);
    return p;
  });
  const jet2 = hyper(7, TG.lr91.rExit * 0.9, 26, 0.5);
  jet2.position.y = TG.noz2;
  G.engine2.add(jet2);
  const rollJet = plume({r0: 0.06, r1: 0.25, len: 2.2, core: '#ffe9c8', mid: '#ffb070', edge: '#ff7a3a', diam: 0, dense: 0.8, sheath: 0.2, flow: 20, seed: 9, hot: 1.6, warm: 0.7, flat: 0.6, coreW: 0.7});
  rollJet.position.y = -0.25;
  roll.add(rollJet);
  // fire in the hole: stage II's flame bursting out of the eight interstage ports
  const portJets = ports.map((p, i) => {
    const j = plume({r0: 0.16, r1: 0.5, len: 2.4, core: '#fff2dc', mid: '#ffb466', edge: '#ff6a2a', diam: 0, dense: 1.2, sheath: 0.6, flow: 30, seed: 20 + i, hot: 2.4, warm: 1.0, flat: 0.6, coreW: 0.8});
    const a = Math.atan2(p.position.z, p.position.x);
    j.position.copy(p.position);
    j.quaternion.setFromUnitVectors(new V3(0, -1, 0), new V3(Math.cos(a), -1.1, Math.sin(a)).normalize());
    G.interstage.add(j);
    return j;
  });
  // the two aft OAMS thrusters push the spacecraft off stage II (~20 s after SECO) [S]
  const oamsJets = gemini.oamsAft.map((n, i) => {
    const j = plume({r0: 0.05, r1: 0.25, len: 2.0, core: '#fff6e6', mid: '#ffd29a', edge: '#ffa060', diam: 0, dense: 0.5, sheath: 0.2, flow: 18, seed: 30 + i, hot: 1.6, warm: 0.6, flat: 0.6, coreW: 0.7});
    j.position.copy(n.position);
    j.position.y -= 0.1;
    gemini.groups.equipment.add(j);
    return j;
  });
  const flameLight = new THREE.PointLight('#ffb070', 0, 90, 2);
  flameLight.position.y = -3;
  root.add(flameLight);

  // ------------------------------------------------------------ per-part materials (ghosting), the section plane
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const sectionLocal = new THREE.Plane(new V3(0, 0, -1), 0);
  const groupKeys = ['stage1', 'engine1', 'interstage', 'stage2', 'engine2', 'equipment', 'retro', 'shield', 'cabin', 'crew', 'rcs', 'nose'];
  const allMats = new Set();
  const levelMeshes = new Map(Object.values(levels).map((L) => [L.mesh, L]));
  const levelMats = [];
  const groupSet = new Set(groupKeys.map((k) => G[k]));
  for (const k of groupKeys) {
    const map = new Map();
    G[k].traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      // a mesh inside a nested part group (engine1 in stage1, engine2 in stage2) belongs to that group
      for (let p = o.parent; p && p !== G[k]; p = p.parent) if (groupSet.has(p)) return;
      const m = o.material;
      if (!map.has(m)) {
        const c = m.clone();
        if (c.side !== THREE.BackSide) c.side = THREE.DoubleSide;
        c.userData.base = {opacity: m.opacity, transparent: m.transparent};
        map.set(m, c);
        if (levelMeshes.has(o)) {
          c.userData.level = levelMeshes.get(o);
          c.userData.levelWorld = new THREE.Plane();
          levelMats.push(c);
        }
      }
      o.material = map.get(m);
      o.castShadow = true;
      o.receiveShadow = true;
    });
    G[k].userData.mats = [...map.values()];
    for (const m of map.values()) allMats.add(m);
  }
  const nozzleMats = [...allMats].filter((m) => m.name === 'Nozzle (inside)');
  for (const m of nozzleMats) m.emissive = new THREE.Color('#ff8a3a');
  const lightMats = [...allMats].filter((m) => m.name === 'Acquisition light');
  const scMats = ['equipment', 'retro', 'shield', 'cabin', 'crew', 'rcs', 'nose'].flatMap((k) => G[k].userData.mats);

  const mat4 = new THREE.Matrix4();
  const tmpN = new THREE.Matrix3();
  const lvM = new THREE.Matrix4();
  const lvN = new THREE.Matrix3();
  function update(s) {
    const f = s.flight;
    const clock = s.clock ?? 0;
    const h = f.h ?? 0;
    const ex = s.explode ?? 0;
    // ---------------- flames
    const widen = 1 + 2.6 * THREE.MathUtils.smoothstep(h, 6000, 70000);
    const thin = 1 - 0.45 * THREE.MathUtils.smoothstep(h, 20000, 70000);
    jets1.forEach((p, i) => {
      p.userData.set(f.k1 * thin, widen, clock + i * 0.37);
      p.scale.y *= 1 + 0.9 * THREE.MathUtils.smoothstep(h, 6000, 60000);
    });
    const inside = f.stageT < 0.9; // still in the interstage: its flame is in the ports, not out the back
    jet2.userData.set(f.k2 * (inside ? 0.0 : 1), (1 + 2.0 * THREE.MathUtils.smoothstep(h, 60000, 150000)) * 1.1, clock + 0.2);
    rollJet.userData.set(f.k2 * (inside ? 0 : 0.8), 1.3, clock);
    const fih = f.stageT > -0.6 && f.stageT < 1.6 ? smooth((f.stageT + 0.6) / 0.2) * (1 - smooth((f.stageT - 0.6) / 1.0)) : 0;
    portJets.forEach((p, i) => p.userData.set(0.8 * fih, 1 + 0.2 * fih, clock + i * 0.21));
    for (const m of nozzleMats) m.emissiveIntensity = 1.2 * Math.max(f.k1, f.k2);
    flameLight.intensity = 5000 * f.k1 * (1 - THREE.MathUtils.smoothstep(h, 200, 2000));
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    // the chambers gimbal a little while they steer
    chambers.forEach((c, i) => (c.rotation.x = f.k1 > 0.1 && f.t > 0 ? 1.2 * D2R * Math.sin(clock * 0.9 + i * 1.7) : 0));
    // ---------------- levels
    levels.ox1.set(f.fill1);
    levels.fuel1.set(f.fill1);
    levels.ox2.set(f.fill2);
    levels.fuel2.set(f.fill2);
    // ---------------- staging: stage I + the interstage drop back (stage II at ~1.4 g) and tumble
    const st = Math.max(0, f.stageT);
    lower.position.y = -(st > 0 ? 0.5 * 13.5 * st * st : 0) - ex * 3.0;
    lower.rotation.z = st > 0 ? 0.01 * st * st * st : 0;
    lower.visible = !(f.stageT > 10);
    // ---------------- separation: stage II drops back (the spacecraft's 2 x 100 lbf thrusters) and tumbles slowly
    const ts = Math.max(0, f.sepT);
    upper.position.y = -(ts > 0 ? 0.5 * 0.25 * ts * ts : 0) - ex * 1.6;
    upper.rotation.z = 0.002 * ts * ts;
    upper.visible = f.sepT < 40;
    oamsJets.forEach((p, i) => p.userData.set(f.sepT > 0 && f.sepT < 6 ? 1 : 0, 1, clock + i));
    gemini.fairing.visible = !(f.sepT > 2);
    // ---------------- exploded view
    G.engine1.position.y = -ex * 2.2;
    G.interstage.position.y = ex * 1.0;
    G.engine2.position.y = -ex * 1.2;
    spacecraft.position.y = TG.ad[0] + ex * 4.0;
    G.retro.position.y = ex * 1.0;
    G.shield.position.y = ex * 2.0;
    G.cabin.position.y = ex * 2.6;
    G.crew.position.y = ex * 2.6;
    G.rcs.position.y = ex * 3.2;
    G.nose.position.y = ex * 3.8;
    for (const m of lightMats) m.emissiveIntensity = 0;
    // ---------------- planes
    root.updateMatrixWorld(true);
    mat4.copy(root.matrixWorld);
    tmpN.getNormalMatrix(mat4);
    const sec = s.section ?? 0;
    sectionLocal.constant = sec > 0.001 ? 2.2 - sec * 2.2 : 1e6;
    section.copy(sectionLocal).applyMatrix4(mat4, tmpN);
    const cut = sec > 0.001;
    for (const m of allMats) m.clippingPlanes = cut ? [section] : null;
    if (f.sepT > 12) for (const m of scMats) m.clippingPlanes = null;
    for (const m of levelMats) {
      const L = m.userData.level;
      L.mesh.parent.updateMatrixWorld(true);
      lvM.copy(L.mesh.parent.matrixWorld);
      lvN.getNormalMatrix(lvM);
      m.userData.levelWorld.copy(L.plane).applyMatrix4(lvM, lvN);
      m.clippingPlanes = cut ? [section, m.userData.levelWorld] : [m.userData.levelWorld];
    }
    // ---------------- isolate
    const fk = s.focusK ?? 0;
    const near = {
      gemini: ['cabin', 'crew', 'rcs', 'nose', 'shield'],
      adapter: ['equipment', 'retro', 'shield'],
      stage2: ['stage2', 'engine2'],
      interstage: ['interstage', 'engine2'],
      stage1: ['stage1'],
      engine1: ['engine1', 'stage1'],
      pad: [],
    };
    for (const k of groupKeys) {
      const keep = s.focus ? (near[s.focus] ?? groupKeys).includes(k) : true;
      const ghost = !keep ? fk : 0;
      for (const m of G[k].userData.mats) {
        const b = m.userData.base;
        if (ghost > 0.001) {
          m.transparent = true;
          m.opacity = b.opacity * (1 - 0.9 * ghost);
          m.depthWrite = ghost < 0.5;
        } else {
          m.transparent = b.transparent;
          m.opacity = b.opacity;
          m.depthWrite = !b.transparent;
        }
      }
    }
  }
  return {root, groups: G, anchors, update, section, levels, gemini, spacecraft, lower, upper};
}
