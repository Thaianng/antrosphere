// The V-2 for the teardown page: Antrosphere's builder (scripts/crafts/v2.mjs) plus what only the page needs: per-part
// materials (ghosting), the section plane and the liquid levels (in the rocket frame, carried to world space every
// frame because the rocket pitches), frost on the LOX section, the chamber's inner glow, the two flames (the gravity-fed
// preliminary stage and the main stage) and the poses: turbine spin, jet vanes and air rudders on the pitch program.
// update(s) poses everything from {flight state, display}.
import * as THREE from 'three';
import {buildV2, MAT, V2} from '../../scripts/crafts/v2.mjs';
import {plume} from '../titan-shared/exhaust.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const PARTS_ALL = ['hull', 'war', 'gyro', 'alc', 'lox', 'pump', 'eng', 'vane'];
// exploded: the skin fades, the parts spread along the axis
const EXPLODE = {hull: 0, war: 1.6, gyro: 1.0, alc: 0.5, lox: 0, pump: -0.45, eng: -1.05, vane: -1.7};

/** the fraction of a lathed tank's volume below height y, tabulated; returns level(f) -> y */
function levelOf(profile) {
  const ys = profile.map((p) => p[1]);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const rAt = (y) => {
    for (let i = 0; i < profile.length - 1; i++) {
      const [ra, ya] = profile[i];
      const [rb, yb] = profile[i + 1];
      if ((y >= ya && y <= yb) || (y <= ya && y >= yb)) return ra + ((rb - ra) * (y - ya)) / (yb - ya || 1);
    }
    return 0;
  };
  const n = 300;
  const tab = [[y0, 0]];
  let acc = 0;
  for (let i = 1; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    const r = rAt(y - (y1 - y0) / (2 * n));
    acc += Math.PI * r * r * ((y1 - y0) / n);
    tab.push([y, acc]);
  }
  for (const t of tab) t[1] /= acc;
  return (f) => {
    if (f <= 0) return y0 - 0.01;
    let i = 0;
    while (i < tab.length - 2 && tab[i + 1][1] < f) i++;
    const [ya, fa] = tab[i];
    const [yb, fb] = tab[i + 1];
    return ya + ((yb - ya) * (f - fa)) / Math.max(1e-9, fb - fa);
  };
}

function frostTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 512, 256);
  // rime: dense in the middle of the LOX section, ragged at its ends, streaks running down
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * 512;
    const y = rnd() * 256;
    const edge = Math.min(y, 256 - y) / 50;
    const a = Math.min(1, edge) * (0.25 + 0.55 * rnd());
    g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    g.fillRect(x, y, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 512;
    const y = 30 + rnd() * 120;
    const L = 30 + rnd() * 90;
    const gr = g.createLinearGradient(0, y, 0, y + L);
    gr.addColorStop(0, 'rgba(255,255,255,.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(x, y, 1.5 + rnd() * 2, L);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}

function paintTexture() {
  // olive drab with weathering: soft mottling, darker panel lines, soot low on the tail
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 1024, 512);
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * 1024;
    const y = rnd() * 512;
    const r = 6 + rnd() * 30;
    const v = 0.86 + rnd() * 0.16;
    g.fillStyle = `rgba(${(255 * v) | 0},${(255 * v) | 0},${(255 * v * 0.98) | 0},.16)`;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 26; i++) {
    const x = (i / 26) * 1024;
    g.fillStyle = 'rgba(40,40,30,.10)';
    g.fillRect(x, 0, 2, 512);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function buildRocket() {
  const M = MAT();
  M.paint.map = paintTexture();
  M.chamberIn.emissive = new THREE.Color('#ff7a2a');
  M.chamberIn.emissiveIntensity = 0;
  const v2 = buildV2({mat: M});
  const {root, groups: G, vanes, rudders, rotor, tanks, anchors} = v2;

  // frost on the LOX section: a rime layer just over the skin
  const frostMat = new THREE.MeshStandardMaterial({color: '#f4f7f8', roughness: 0.95, alphaMap: frostTexture(), transparent: true, opacity: 1, depthWrite: false});
  const fy0 = V2.lox.y0 + 0.05;
  const fy1 = V2.lox.y1 - 0.05;
  const frost = new THREE.Mesh(new THREE.CylinderGeometry(V2.R + 0.004, V2.R + 0.004, fy1 - fy0, 128, 1, true), frostMat);
  frost.position.y = (fy0 + fy1) / 2;
  frost.name = 'Frost on the LOX section';
  G.hull.add(frost);

  // flames: the preliminary stage (gravity-fed, ~8 t: ragged, orange, short) and the main stage (25 t)
  // the Vorstufe flame is lazy and fuel-rich: it fans out over the deflector cone just under the nozzle
  const pre = plume({r0: 0.34, r1: 1.7, len: 3.2, core: '#ffe2a0', mid: '#ffa23e', edge: '#ff5a18', diam: 0.0, dense: 2.6, sheath: 1.6, flow: 6, seed: 3, hot: 2.4, warm: 1.4, flat: 0.35, coreW: 0.8});
  const main = plume({r0: 0.355, r1: 1.25, len: 17, core: '#fff7e6', mid: '#ffc26a', edge: '#ff7a2a', diam: 0.6, dense: 1.9, sheath: 0.9, flow: 40, seed: 1, hot: 3.2, warm: 1, flat: 0.55, coreW: 1});
  pre.position.y = V2.chamber.yExit;
  main.position.y = V2.chamber.yExit;
  root.add(pre, main);
  const flameLight = new THREE.PointLight('#ffb468', 0, 0, 2);
  flameLight.position.set(0, -3, 0);
  root.add(flameLight);

  // ------------------------------------------------------------ per-part materials (ghosting), clipping
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6); // world space, set each frame
  const sectionLocal = new THREE.Plane(new V3(0, 0, -1), 0);
  const levels = {};
  const levelWorld = {};
  for (const [k, t] of Object.entries(tanks)) {
    levels[k] = levelOf(t.liquid.userData.profile);
    levelWorld[k] = new THREE.Plane(new V3(0, -1, 0), 0);
  }
  const SKIP = new Set([frostMat]);
  const allMats = new Set();
  for (const [k, g] of Object.entries(G)) {
    const map = new Map();
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial || SKIP.has(o.material)) return;
      const m = o.material;
      if (!map.has(m)) {
        const c = m.clone();
        // cut open, the far half is seen from inside: every surface draws both faces (the skin's lining stays inside)
        if (c.side !== THREE.BackSide) c.side = THREE.DoubleSide;
        c.userData.base = {opacity: m.opacity, transparent: m.transparent};
        map.set(m, c);
      }
      o.material = map.get(m);
    });
    g.userData.mats = [...map.values()];
    for (const m of map.values()) allMats.add(m);
  }
  const liquidMat = {};
  for (const [k, t] of Object.entries(tanks)) liquidMat[k] = t.liquid.material;
  const chamberMats = [...allMats].filter((m) => m.name === M.chamberIn.name);

  const mat4 = new THREE.Matrix4();
  const tmpN = new THREE.Matrix3();
  function update(s) {
    const f = s.flight;
    // ---------------- flames and the chamber
    const clock = s.clock ?? 0;
    const h = f.h ?? 0;
    const widen = 1 + 1.8 * THREE.MathUtils.smoothstep(h, 3000, 30000);
    main.userData.set(f.pump > 0 ? f.k * Math.min(1, f.pump * 1.2) : 0, widen, clock);
    pre.userData.set(f.pre * 0.9, 1, clock);
    for (const m of chamberMats) m.emissiveIntensity = 1.1 * Math.max(f.k, f.pre * 0.6);
    flameLight.intensity = 900 * Math.max(f.k, f.pre * 0.4) * (1 - THREE.MathUtils.smoothstep(h, 200, 1500));
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    // ---------------- turbine: the real speed is ~63 rev/s; on screen a readable fraction of it
    rotor.rotation.z = s.pumpAngle ?? 0;
    // ---------------- jet vanes (II/IV pitch, I/III yaw) and the air rudders with them
    const dp = s.vanePitch ?? 0;
    const dy = s.vaneYaw ?? 0;
    vanes.forEach((v, i) => (v.rotation.x = (i % 2 ? dp * (i === 1 ? 1 : -1) : dy * (i === 0 ? 1 : -1)) * D2R));
    rudders.forEach((r, i) => (r.rotation.x = 0.6 * (i % 2 ? dp * (i === 1 ? 1 : -1) : dy * (i === 0 ? 1 : -1)) * D2R));
    // ---------------- frost: thick on the pad, shaken off in the first half minute
    frostMat.opacity = 1 - THREE.MathUtils.smoothstep(f.tl ?? -1, 6, 40);
    frost.visible = frostMat.opacity > 0.01 && (s.explode ?? 0) < 0.5;
    // ---------------- explode
    const ex = s.explode ?? 0;
    for (const [k, g] of Object.entries(G)) g.position.set(0, EXPLODE[k] * ex, 0);
    // ---------------- planes in world space
    root.updateMatrixWorld(true);
    mat4.copy(root.matrixWorld);
    tmpN.getNormalMatrix(mat4);
    const sec = s.section ?? 0;
    // the section plane slides in from outside the body to the axis
    sectionLocal.constant = sec > 0.001 ? 1.9 - sec * 1.9 : 1e6;
    section.copy(sectionLocal).applyMatrix4(mat4, tmpN);
    for (const [k, t] of Object.entries(tanks)) {
      const fill = k === 'alc' ? f.fillAlc : f.fillLox;
      const y = levels[k](fill) + EXPLODE[k] * ex;
      levelWorld[k].set(new V3(0, -1, 0), y).applyMatrix4(mat4, tmpN);
      t.liquid.visible = fill > 0.002;
    }
    const cut = sec > 0.001;
    for (const m of allMats) {
      const lk = Object.keys(liquidMat).find((k) => liquidMat[k] === m);
      m.clippingPlanes = lk ? (cut ? [section, levelWorld[lk]] : [levelWorld[lk]]) : cut ? [section] : null;
    }
    frostMat.clippingPlanes = cut ? [section] : null;
    // ---------------- isolate: everything but the focused part fades; exploded fades the skin
    const fk = s.focusK ?? 0;
    for (const [k, g] of Object.entries(G)) {
      let ghost = s.focus && s.focus !== k ? fk : 0;
      if (k === 'hull') ghost = Math.max(ghost, ex * 0.92);
      for (const m of g.userData.mats) {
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
  return {root, groups: G, anchors, update, section, tanks, materials: M, EXPLODE, flames: {pre, main}};
}
