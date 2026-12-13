// The Chang'e 6 site in the south of Apollo crater, far side (41.625 S, 153.978 W [S]): a 2.5 km plate of mare
// regolith (true metres, the Moon's curvature built in so the plate meets the dome's ray-cast sphere), random small
// craters and cobbles (positions MODEL), level under the lander; the drill hole, the 8 scoop marks in front of the arm
// and, for the section, a block of regolith under the drill cut on the same plane as the craft (x = drill x, the
// plate opens a window over it on the -x side).
// Frame: x = west, y up, z = north (the craft stands at the origin).
import * as THREE from 'three';
import {RM} from './mission.js';

const seeded = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
const CRATERS = [];
{
  const rnd = seeded(2024);
  for (let i = 0; i < 520; i++) {
    const a = rnd() * Math.PI * 2;
    const R = 7 + 260 * rnd() ** 1.4;
    CRATERS.push({x: Math.cos(a) * R, z: Math.sin(a) * R, r: 0.4 + 5 * rnd() ** 3, d: 0.08 + 0.1 * rnd()});
  }
  for (let i = 0; i < 160; i++) {
    const a = rnd() * Math.PI * 2;
    const R = 120 + 2300 * rnd() ** 1.2;
    CRATERS.push({x: Math.cos(a) * R, z: Math.sin(a) * R, r: 6 + 70 * rnd() ** 2.5, d: 0.06 + 0.12 * rnd()});
  }
}
const GRID = 64;
const bins = new Map();
for (const c of CRATERS) {
  const R = c.r * 2.2;
  for (let i = Math.floor((c.x - R) / GRID); i <= Math.floor((c.x + R) / GRID); i++)
    for (let j = Math.floor((c.z - R) / GRID); j <= Math.floor((c.z + R) / GRID); j++) {
      const k = i * 10007 + j;
      if (!bins.has(k)) bins.set(k, []);
      bins.get(k).push(c);
    }
}
const craterH = (d, r, depth) => {
  const D = depth * 2 * r;
  const rim = 0.045 * r;
  if (d < r) return rim - (D + rim) * (1 - (d / r) ** 2);
  return rim * Math.exp(-(((d - r) / (0.45 * r)) ** 2));
};
export function groundH(x, z) {
  let h = 0.3 * Math.sin(x * 0.011 + 0.3) * Math.sin(z * 0.013 + 1.4) + 0.1 * Math.sin(x * 0.07 - z * 0.05);
  const k = Math.floor(x / GRID) * 10007 + Math.floor(z / GRID);
  for (const c of bins.get(k) ?? []) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.r * 2.2) h += craterH(d, c.r, c.d);
  }
  const dl = Math.hypot(x, z);
  if (dl < 7) h *= (dl / 7) ** 2;
  return h;
}
export const curve = (x, z) => (x * x + z * z) / (2 * RM);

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

/** drill: {x, z} of the hole (world), yaw (rad) of the craft about +y, scoops: [[x, z]] world */
export function buildSite({drill, yaw, scoops = []}) {
  const root = new THREE.Group();
  root.name = "Chang'e 6 site (Apollo basin, far side)";
  const S = 500;
  const R = 2500;
  const geo = new THREE.PlaneGeometry(2, 2, S, S).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const map = (v) => R * (0.05 * v + 0.95 * v * v * v);
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = map(pos.getX(i));
    const z = map(pos.getZ(i));
    pos.setXYZ(i, x, groundH(x, z) - curve(x, z), z);
    uv.setXY(i, x / 5, z / 5);
  }
  geo.computeVertexNormals();
  const grain = canvasTex(512, 512, (g, w, h) => {
    const rnd = seeded(16);
    g.fillStyle = '#7e7a74';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const v = 0.75 + rnd() * 0.5;
      g.fillStyle = `rgba(${(126 * v) | 0},${(122 * v) | 0},${(116 * v) | 0},.5)`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
    }
    for (let i = 0; i < 160; i++) {
      const v = 0.82 + rnd() * 0.3;
      g.fillStyle = `rgba(${(126 * v) | 0},${(122 * v) | 0},${(116 * v) | 0},.18)`;
      g.beginPath();
      g.arc(rnd() * w, rnd() * h, 10 + rnd() * 50, 0, 7);
      g.fill();
    }
  });
  const bump = canvasTex(
    512,
    512,
    (g, w, h) => {
      const rnd = seeded(23);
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
  // the window over the cut block: a square around the hole, aligned with the craft, opened only with the section on
  const hole = {uOn: {value: 0}, uC: {value: new THREE.Vector2(drill.x, drill.z)}, uYaw: {value: yaw}, uHalf: {value: 0.5}, uLen: {value: 2.4}};
  const mat = new THREE.MeshStandardMaterial({name: 'Mare regolith', color: '#aaa49a', map: grain, normalMap: bump, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 1, metalness: 0});
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, hole);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uOn; uniform vec2 uC; uniform float uYaw; uniform float uHalf; uniform float uLen;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uOn > 0.5){ vec2 q = vWP.xz - uC; float c = cos(uYaw), s = sin(uYaw); vec2 l = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
          if (l.x < 0.0 && l.x > -uLen && abs(l.y) < uHalf) discard; }`);
  };
  const plate = new THREE.Mesh(geo, mat);
  plate.receiveShadow = true;
  plate.name = 'Regolith';
  root.add(plate);

  // rocks: cobbles round the lander (MODEL)
  {
    const base = new THREE.IcosahedronGeometry(1, 2);
    const p = base.attributes.position;
    const rnd = seeded(91);
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const n = 1 + 0.22 * Math.sin(v.x * 3.1 + 1.7) * Math.sin(v.y * 2.7 + 0.4) + 0.12 * Math.sin(v.z * 5.3 + 2.2);
      v.multiplyScalar(n);
      v.y *= 0.62;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    base.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({name: 'Rock (basalt)', color: '#6d6964', roughness: 0.95, flatShading: true});
    const list = [];
    for (let i = 0; i < 2400; i++) {
      const a = rnd() * Math.PI * 2;
      const Rr = 2.6 + 120 * rnd() ** 1.6;
      list.push([Math.cos(a) * Rr, Math.sin(a) * Rr, 0.03 + 0.3 * rnd() ** 4]);
    }
    const inst = new THREE.InstancedMesh(base, m, list.length);
    const o = new THREE.Object3D();
    list.forEach(([x, z, s], i) => {
      if (Math.hypot(x - drill.x, z - drill.z) < 1.2) s = 0.02;
      // keep the line of sight to the cut face clear: no rocks on the -x side of the hole (the craft's frame)
      {
        const qx = x - drill.x;
        const qz = z - drill.z;
        const lx = Math.cos(yaw) * qx - Math.sin(yaw) * qz;
        const lz = Math.sin(yaw) * qx + Math.cos(yaw) * qz;
        if (lx < 0.3 && lx > -7 && Math.abs(lz) < 2.6) s = 0.02;
      }
      o.position.set(x, groundH(x, z) - curve(x, z) + s * 0.15, z);
      o.rotation.set(rnd() * 0.6, rnd() * 6.3, rnd() * 0.6);
      o.scale.set(s * (0.8 + 0.5 * rnd()), s, s * (0.8 + 0.5 * rnd()));
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    root.add(inst);
  }

  // the drill hole (Ø 26 mm string) with the soil thrown round it, shown after drilling
  const holeG = new THREE.Group();
  holeG.position.set(drill.x, 0.002, drill.z);
  root.add(holeG);
  const ring = new THREE.Mesh(
    new THREE.CircleGeometry(0.09, 32).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({color: '#4f4b46', roughness: 1, transparent: true, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -2}),
  );
  ring.receiveShadow = true;
  holeG.add(ring);
  const pit = new THREE.Mesh(new THREE.CircleGeometry(0.016, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#0a0a0a', polygonOffset: true, polygonOffsetFactor: -4}));
  pit.position.y = 0.001;
  holeG.add(pit);
  holeG.visible = false;

  // the 8 scoop marks: shallow dark scrapes where the arm took the surface soil, shown one by one
  const scoopMat = new THREE.MeshStandardMaterial({color: '#4c4843', roughness: 1, transparent: true, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2});
  const scoopMarks = scoops.map(([x, z], i) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20).rotateX(-Math.PI / 2).scale(1, 1, 1.8), scoopMat);
    m.position.set(x, 0.003, z);
    m.rotation.y = yaw + 0.3 * Math.sin(i * 2.1);
    m.receiveShadow = true;
    m.visible = false;
    root.add(m);
    return m;
  });

  // the block under the drill for the section: 1 x 1 m, 1.4 m deep, the regolith in layers, the cored column darker
  const block = new THREE.Group();
  block.position.set(drill.x, 0, drill.z);
  block.rotation.y = yaw;
  root.add(block);
  const layerTex = canvasTex(256, 256, (g, w, h) => {
    const rnd = seeded(5);
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#77736c');
    grad.addColorStop(0.3, '#6a665f');
    grad.addColorStop(1, '#5a5650');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) {
      const v = 0.7 + rnd() * 0.6;
      g.fillStyle = `rgba(${(110 * v) | 0},${(106 * v) | 0},${(100 * v) | 0},.6)`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(70,66,61,.8)`;
      g.beginPath();
      g.arc(rnd() * w, h * 0.2 + rnd() * h * 0.8, 2 + rnd() * 7, 0, 7);
      g.fill();
    }
  });
  layerTex.wrapS = layerTex.wrapT = THREE.ClampToEdgeWrapping;
  // the pit on the cut side (x -2.4..0 of the block frame, a trench so the low camera sees down the face): its x = 0 wall is the cut face through the hole
  const blockMat = new THREE.MeshStandardMaterial({name: 'Regolith (cut face)', color: '#ffffff', map: layerTex, emissive: '#b3ab9c', emissiveMap: layerTex, emissiveIntensity: 0.9, roughness: 1, metalness: 0, side: THREE.BackSide});
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 1), blockMat);
  box.position.set(-1.2, -0.7, 0);
  box.receiveShadow = true;
  block.add(box);
  // the hole down the drill axis on the cut face, as deep as drilled
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 1).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({color: '#0d0b09', polygonOffset: true, polygonOffsetFactor: -2}));
  block.add(shaft);
  block.visible = false;

  const update = ({section, plane, cored, drilled, dirLocal, scoopN = 0}) => {
    scoopMarks.forEach((m, i) => (m.visible = i < scoopN));
    const on = (section ?? 0) > 0.05;
    hole.uOn.value = on ? 1 : 0;
    block.visible = on;
    holeG.visible = !!drilled && !on;
    if (on) {
      const L = Math.max(0.001, cored ?? 0);
      shaft.visible = (cored ?? 0) > 0.002;
      shaft.scale.set(1, L, 1);
      // along the drill axis (block frame) from the ground down
      const d = dirLocal ?? new THREE.Vector3(0, -1, 0);
      shaft.position.copy(d).multiplyScalar(L / 2).setX(-0.002);
      shaft.rotation.set(0, 0, 0);
      shaft.rotation.x = Math.atan2(-d.z, -d.y);
    }
  };
  return {root, plate, update, groundH: (x, z) => groundH(x, z) - curve(x, z)};
}
