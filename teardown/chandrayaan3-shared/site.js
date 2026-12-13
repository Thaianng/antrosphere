// Statio Shiv Shakti, Chandrayaan-3's landing point (69.3736 S, 32.3198 E [S], 532 m above the mean radius): a 2.5 km plate
// of highland regolith (true metres, the Moon's curvature built in so the plate meets the dome's ray-cast sphere), random
// small craters and cobbles (positions MODEL, no boulder > 1 m near the traverse [S]), level under the lander; plus
//  - the bright blast halo, 108 m² round the touchdown point [S NRSC23] (a soft brightening, r ≈ 5.9 m);
//  - the 4 m crater 3 m ahead of the rover on 27 Aug [S] (place and depth MODEL);
//  - Pragyan's tracks: two ruts 0.7 m apart [S], drawn up to the distance driven;
//  - after the hop, the four footpad prints where the lander first stood [S ISRO-HOP image];
//  - for the section: a trench beside ChaSTE's probe, its cut face through the probe axis, the top 15 cm coloured by the
//    model temperature profile (mission.chasteT, MODEL from the first graph).
// Frame: x = west, y up, z = north (the craft stands at the origin, turned by `yaw`).
import * as THREE from 'three';
import {RM, CRATER, S_FOOT, PATH_LEN, pathSamples, chasteT} from './mission.js';
import {CH3} from '../../scripts/crafts/chandrayaan3.mjs';

const seeded = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
const CRATERS = [];
{
  const rnd = seeded(2023);
  for (let i = 0; i < 620; i++) {
    const a = rnd() * Math.PI * 2;
    const R = 9 + 260 * rnd() ** 1.4;
    CRATERS.push({x: Math.cos(a) * R, z: Math.sin(a) * R, r: 0.4 + 4 * rnd() ** 3, d: 0.08 + 0.1 * rnd()});
  }
  for (let i = 0; i < 180; i++) {
    const a = rnd() * Math.PI * 2;
    const R = 120 + 2300 * rnd() ** 1.2;
    CRATERS.push({x: Math.cos(a) * R, z: Math.sin(a) * R, r: 6 + 80 * rnd() ** 2.5, d: 0.06 + 0.12 * rnd()});
  }
}
const GRID = 64;
let bins = new Map();
const rebin = () => {
  bins = new Map();
  for (const c of CRATERS) {
    const R = c.r * 2.2;
    for (let i = Math.floor((c.x - R) / GRID); i <= Math.floor((c.x + R) / GRID); i++)
      for (let j = Math.floor((c.z - R) / GRID); j <= Math.floor((c.z + R) / GRID); j++) {
        const k = i * 10007 + j;
        if (!bins.has(k)) bins.set(k, []);
        bins.get(k).push(c);
      }
  }
};
rebin();
const craterH = (d, r, depth) => {
  const D = depth * 2 * r;
  const rim = 0.045 * r;
  if (d < r) return rim - (D + rim) * (1 - (d / r) ** 2);
  return rim * Math.exp(-(((d - r) / (0.45 * r)) ** 2));
};
let FLAT_R = 9; // the ground is level round the lander and along the first metres of the traverse
export function groundH(x, z) {
  let h = 0.35 * Math.sin(x * 0.011 + 0.3) * Math.sin(z * 0.013 + 1.4) + 0.1 * Math.sin(x * 0.07 - z * 0.05);
  const dl = Math.hypot(x, z);
  if (dl < FLAT_R) h *= (dl / FLAT_R) ** 2;
  const k = Math.floor(x / GRID) * 10007 + Math.floor(z / GRID);
  for (const c of bins.get(k) ?? []) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.r * 2.2) h += craterH(d, c.r, c.d) * (c.keep ? 1 : dl < FLAT_R ? (dl / FLAT_R) ** 2 : 1);
  }
  return h;
}
export const curve = (x, z) => (x * x + z * z) / (2 * RM);
// the ground plate as drawn: a 500 x 500 grid over ±2.5 km, denser at the centre (0.4 m there, ~2 m at 50 m out)
const PS = 500;
const PR = 2500;
const pmap = (v) => PR * (0.04 * v + 0.96 * v * v * v);
const pinv = (x) => {
  let lo = -1;
  let hi = 1;
  for (let i = 0; i < 44; i++) {
    const m = (lo + hi) / 2;
    if (pmap(m) < x) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
};
const HV = (i, j) => {
  const x = pmap(-1 + (2 * i) / PS);
  const z = pmap(-1 + (2 * j) / PS);
  return groundH(x, z) - curve(x, z);
};
/** the height of the drawn plate (its triangles, not the field between vertices): what the rover and the ruts sit on */
export function groundR(x, z) {
  const gx = ((pinv(x) + 1) * PS) / 2;
  const gz = ((pinv(z) + 1) * PS) / 2;
  const i = Math.min(PS - 1, Math.max(0, Math.floor(gx)));
  const j = Math.min(PS - 1, Math.max(0, Math.floor(gz)));
  const fx = gx - i;
  const fz = gz - j;
  // PlaneGeometry's cells split along b(i, j+1)–d(i+1, j)
  if (fx + fz <= 1) {
    const a = HV(i, j);
    return a + fx * (HV(i + 1, j) - a) + fz * (HV(i, j + 1) - a);
  }
  const c = HV(i + 1, j + 1);
  return c + (1 - fx) * (HV(i, j + 1) - c) + (1 - fz) * (HV(i + 1, j) - c);
}

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const Yv = new THREE.Vector3(0, 1, 0);

/** yaw (rad) of the craft about +y on the site */
export function buildSite({yaw}) {
  const root = new THREE.Group();
  root.name = 'Statio Shiv Shakti (Chandrayaan-3 site)';
  const W = (x, z) => new THREE.Vector3(x, 0, z).applyAxisAngle(Yv, yaw); // craft frame -> world
  // the 4 m crater (kept at full depth)
  const cw = W(CRATER.x, CRATER.z);
  CRATERS.push({x: cw.x, z: cw.z, r: CRATER.r, d: CRATER.d, keep: true});
  rebin();
  const H = (x, z) => groundH(x, z) - curve(x, z);
  const S = PS;
  const geo = new THREE.PlaneGeometry(2, 2, S, S).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const map = pmap;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = map(pos.getX(i));
    const z = map(pos.getZ(i));
    pos.setXYZ(i, x, H(x, z), z);
    uv.setXY(i, x / 5, z / 5);
  }
  geo.computeVertexNormals();
  const grain = canvasTex(512, 512, (g, w, h) => {
    const rnd = seeded(18);
    g.fillStyle = '#8b8781';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const v = 0.75 + rnd() * 0.5;
      g.fillStyle = `rgba(${(140 * v) | 0},${(136 * v) | 0},${(130 * v) | 0},.5)`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
    }
    for (let i = 0; i < 160; i++) {
      const v = 0.82 + rnd() * 0.3;
      g.fillStyle = `rgba(${(140 * v) | 0},${(136 * v) | 0},${(130 * v) | 0},.18)`;
      g.beginPath();
      g.arc(rnd() * w, rnd() * h, 10 + rnd() * 50, 0, 7);
      g.fill();
    }
  });
  const bump = canvasTex(
    512,
    512,
    (g, w, h) => {
      const rnd = seeded(29);
      g.fillStyle = 'rgb(128,128,255)';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const nx = (rnd() - 0.5) * 1.6;
        const ny = (rnd() - 0.5) * 1.6;
        g.fillStyle = `rgba(${(128 + nx * 127) | 0},${(128 + ny * 127) | 0},235,.6)`;
        g.beginPath();
        g.arc(rnd() * w, rnd() * h, 0.8 + rnd() * 3.5, 0, 7);
        g.fill();
      }
    },
    false,
  );
  // the ChaSTE probe point (craft frame, deployed) and the trench window over the cut block
  const C = CH3.chaste;
  const a = (C.deploy * Math.PI) / 180;
  const probeL = {x: C.p[0] - Math.sin(a) * C.arm, z: C.p[2]};
  const pw = W(probeL.x, probeL.z);
  const U = {
    uOn: {value: 0},
    uC: {value: new THREE.Vector2(pw.x, pw.z)},
    uYaw: {value: yaw},
    uHalf: {value: 0.32},
    uLen: {value: 1.1},
    uHalo: {value: 0},
  };
  const mat = new THREE.MeshStandardMaterial({name: 'Highland regolith', color: '#c8c4bc', map: grain, normalMap: bump, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 1, metalness: 0});
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uOn; uniform vec2 uC; uniform float uYaw; uniform float uHalf; uniform float uLen; uniform float uHalo;')
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        if (uOn > 0.5){ vec2 q = vWP.xz - uC; float c = cos(uYaw), s = sin(uYaw); vec2 l = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
          if (l.x < 0.0 && l.x > -uLen && abs(l.y) < uHalf) discard; }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        { float rh = length(vWP.xz); float k = uHalo * (1.0 - smoothstep(3.2, 6.6, rh)) * (0.75 + 0.25 * smoothstep(0.0, 2.0, rh));
          diffuseColor.rgb *= 1.0 + 0.32 * k; }`,
      );
  };
  const plate = new THREE.Mesh(geo, mat);
  plate.receiveShadow = true;
  plate.name = 'Regolith';
  root.add(plate);

  // the path (world) for the tracks and for keeping rocks off it
  const path = pathSamples(S_FOOT, PATH_LEN, 0.1).map((p) => {
    const w = W(p.x, p.z);
    return {x: w.x, z: w.z, yaw: p.yaw + yaw};
  });
  const nearPath = (x, z, d) => {
    for (let i = 0; i < path.length; i += 3) if (Math.abs(path[i].x - x) < d && Math.abs(path[i].z - z) < d) return true;
    return false;
  };

  // rocks: cobbles (MODEL), none on the path, none in the trench's line of sight
  {
    const base = new THREE.IcosahedronGeometry(1, 2);
    const p = base.attributes.position;
    const rnd = seeded(97);
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const n = 1 + 0.22 * Math.sin(v.x * 3.1 + 1.7) * Math.sin(v.y * 2.7 + 0.4) + 0.12 * Math.sin(v.z * 5.3 + 2.2);
      v.multiplyScalar(n);
      v.y *= 0.62;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    base.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({name: 'Rock (anorthosite breccia)', color: '#7a7670', roughness: 0.95, flatShading: true});
    const list = [];
    for (let i = 0; i < 2600; i++) {
      const a2 = rnd() * Math.PI * 2;
      const Rr = 3.0 + 120 * rnd() ** 1.6;
      list.push([Math.cos(a2) * Rr, Math.sin(a2) * Rr, 0.025 + 0.22 * rnd() ** 4]);
    }
    const inst = new THREE.InstancedMesh(base, m, list.length);
    const o = new THREE.Object3D();
    list.forEach(([x, z, s], i) => {
      if (Math.hypot(x, z) < 6.6) s *= 0.4; // the blast swept the fines; keep only pebbles in the halo
      if (nearPath(x, z, 0.9 + s)) s = 0.012;
      {
        const qx = x - pw.x;
        const qz = z - pw.z;
        const lx = Math.cos(yaw) * qx - Math.sin(yaw) * qz;
        const lz = Math.sin(yaw) * qx + Math.cos(yaw) * qz;
        if (lx < 0.3 && lx > -6 && Math.abs(lz) < 2.2) s = 0.012;
      }
      o.position.set(x, H(x, z) + s * 0.15, z);
      o.rotation.set(rnd() * 0.6, rnd() * 6.3, rnd() * 0.6);
      o.scale.set(s * (0.8 + 0.5 * rnd()), s, s * (0.8 + 0.5 * rnd()));
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    root.add(inst);
  }

  // the tracks: two ruts 0.7 m apart, 10 cm wide, shown up to the distance driven
  const rutMat = new THREE.MeshStandardMaterial({name: 'Rover tracks (pressed regolith)', color: '#33302c', roughness: 1, transparent: true, opacity: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2});
  const ruts = [-1, 1].map((side) => {
    const v = [];
    const idx = [];
    path.forEach((p, i) => {
      const rx = Math.cos(p.yaw);
      const rz = -Math.sin(p.yaw);
      for (const e of [-0.05, 0.05]) {
        const x = p.x + rx * (side * CH3.rover.track + e);
        const z = p.z + rz * (side * CH3.rover.track + e);
        v.push(x, groundR(x, z) + 0.006, z);
      }
      if (i > 0) {
        const b = i * 2;
        idx.push(b - 2, b - 1, b, b - 1, b + 1, b);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, rutMat);
    m.receiveShadow = true;
    m.name = 'Rover track';
    m.frustumCulled = false;
    root.add(m);
    return m;
  });

  // the footpad prints left behind by the hop
  const printMat = new THREE.MeshStandardMaterial({color: '#6a665f', roughness: 1, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2});
  const prints = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const r = CH3.leg.padR / Math.SQRT2;
    const w = W(sx * r, sz * r);
    const m = new THREE.Mesh(new THREE.CircleGeometry(CH3.leg.pad * 1.05, 28).rotateX(-Math.PI / 2), printMat);
    m.position.set(w.x, groundR(w.x, w.z) + 0.004, w.z);
    m.visible = false;
    root.add(m);
    return m;
  });

  // the block beside the probe for the section: the trench (outward, craft −x), its x = 0 face through the probe axis
  const block = new THREE.Group();
  block.position.set(pw.x, 0, pw.z);
  block.rotation.y = yaw;
  root.add(block);
  const layerTex = canvasTex(256, 256, (g, w, h) => {
    const rnd = seeded(7);
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#8a857d');
    grad.addColorStop(0.15, '#7b766f');
    grad.addColorStop(1, '#68645e');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) {
      const v = 0.7 + rnd() * 0.6;
      g.fillStyle = `rgba(${(120 * v) | 0},${(116 * v) | 0},${(110 * v) | 0},.6)`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  });
  layerTex.wrapS = layerTex.wrapT = THREE.ClampToEdgeWrapping;
  const blockMat = new THREE.MeshStandardMaterial({name: 'Regolith (cut face)', color: '#ffffff', map: layerTex, emissive: '#b8b0a2', emissiveMap: layerTex, emissiveIntensity: 0.75, roughness: 1, metalness: 0, side: THREE.BackSide});
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 0.64), blockMat);
  box.position.set(-0.55, -0.2, 0);
  box.receiveShadow = true;
  block.add(box);
  // the temperature on the face: 0–150 mm, coloured from the model profile (blue −10 °C … red +70 °C)
  const heatTex = canvasTex(
    4,
    128,
    (g, w, h) => {
      for (let j = 0; j < h; j++) {
        const z = (j / (h - 1)) * 150;
        const k = Math.min(1, Math.max(0, (chasteT(z) + 12) / 84));
        const c = new THREE.Color().setHSL(0.66 * (1 - k), 0.85, 0.5);
        g.fillStyle = `#${c.getHexString()}`;
        g.fillRect(0, j, w, 1);
      }
    },
    true,
  );
  heatTex.wrapS = heatTex.wrapT = THREE.ClampToEdgeWrapping;
  const heat = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.15).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({map: heatTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3}));
  heat.position.set(-0.003, -0.075, 0);
  block.add(heat);
  // the probe's hole down the face, as deep as driven
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.026, 1).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#0d0b09', polygonOffset: true, polygonOffsetFactor: -4}));
  block.add(shaft);
  block.visible = false;
  // label anchors on the face (block frame): the top (+70 °C) and 80 mm (−10 °C)
  const anchors = {};
  for (const [k, y] of [['heatTop', -0.004], ['heat80', -0.08], ['heat10', -0.1]]) {
    const o = new THREE.Object3D();
    o.position.set(-0.01, y, 0.0);
    block.add(o);
    anchors[k] = o;
  }

  const update = ({section, probe = 0, halo = 0, hopped = false, trackS = 0, heat: hk = 0}) => {
    const on = (section ?? 0) > 0.05;
    U.uOn.value = on ? 1 : 0;
    U.uHalo.value = halo;
    block.visible = on;
    const n = Math.max(0, Math.min(path.length, Math.floor((trackS - S_FOOT) / 0.1) + 1));
    for (const r of ruts) r.geometry.setDrawRange(0, Math.max(0, (n - 1) * 6));
    for (const p of prints) p.visible = hopped;
    if (on) {
      const L = Math.max(0.001, probe);
      shaft.visible = probe > 0.002;
      shaft.scale.set(1, L, 1);
      shaft.position.set(-0.002, -L / 2, 0);
      heat.material.opacity = 0.85 * hk;
    }
  };
  return {root, plate, update, anchors, groundH: H, probeW: pw};
}
