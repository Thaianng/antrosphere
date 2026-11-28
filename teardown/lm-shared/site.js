// Tranquility Base: a 5 km plate of mare regolith around the landing point (true metres; the Moon's curvature built
// in, so the plate meets the ray-cast sphere of the dome at its edge), small fresh craters and cobbles near the LM,
// Little West crater (~30 m) 60 m east, West crater (~180 m) and its boulder field ~400 m west, which Armstrong flew
// over in P66 (FACTS §7) [E: positions of the small craters and rocks are random; the two named craters approximate].
// The flag, the seismometer and the laser reflector stand where the crew left them [E: positions approximate], the
// flag knocked over by the APS blast at lift-off (Aldrin saw it fall). The radial dust sheet under the DPS below 30 m,
// and the foil flakes blown off the stages at lift-off. Frame: x = west (the track), y up, z = north.
import * as THREE from 'three';
import {LM} from '../../scripts/crafts/apollo-lm.mjs';
import {RM} from './flight.js';

const seeded = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

// ------------------------------------------------------------ craters
const CRATERS = [];
{
  const rnd = seeded(31);
  CRATERS.push({x: -60, z: 4, r: 15, d: 0.16}); // Little West
  CRATERS.push({x: 400, z: -40, r: 90, d: 0.2}); // West crater
  CRATERS.push({x: 14, z: -9, r: 3.0, d: 0.12}); // the double crater Aldrin photographed [E]
  CRATERS.push({x: 17.5, z: -7.5, r: 2.4, d: 0.12});
  for (let i = 0; i < 520; i++) {
    const a = rnd() * Math.PI * 2;
    const R = 6 + 240 * rnd() ** 1.4;
    const r = 0.4 + 5 * rnd() ** 3;
    CRATERS.push({x: Math.cos(a) * R, z: Math.sin(a) * R, r, d: 0.08 + 0.1 * rnd()});
  }
  for (let i = 0; i < 140; i++) {
    const a = rnd() * Math.PI * 2;
    const R = 120 + 2300 * rnd() ** 1.2;
    const r = 6 + 60 * rnd() ** 2.5;
    CRATERS.push({x: Math.cos(a) * R, z: Math.sin(a) * R, r, d: 0.06 + 0.12 * rnd()});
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
/** height of the ground at (x, z), without the Moon's curvature */
export function groundH(x, z) {
  let h = 0.35 * Math.sin(x * 0.011 + 1.3) * Math.sin(z * 0.013 + 0.4) + 0.12 * Math.sin(x * 0.07 + z * 0.05);
  const k = Math.floor(x / GRID) * 10007 + Math.floor(z / GRID);
  for (const c of bins.get(k) ?? []) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.r * 2.2) h += craterH(d, c.r, c.d);
  }
  // the LM's own spot is level (it landed on a level patch)
  const dl = Math.hypot(x, z);
  if (dl < 9) h *= Math.min(1, ((dl / 9) ** 2) * 1.0);
  return h;
}
const curve = (x, z) => (x * x + z * z) / (2 * RM);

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

export function buildSite() {
  const root = new THREE.Group();
  root.name = 'Tranquility Base';
  // ------------------------------------------------------------ the plate
  const S = 500;
  const R = 2500;
  const geo = new THREE.PlaneGeometry(2, 2, S, S).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const map = (v) => R * (0.08 * v + 0.92 * v * v * v);
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = map(pos.getX(i));
    const z = map(pos.getZ(i));
    pos.setXYZ(i, x, groundH(x, z) - curve(x, z), z);
    uv.setXY(i, x / 6, z / 6);
  }
  geo.computeVertexNormals();
  const grain = canvasTex(512, 512, (g, w, h) => {
    const rnd = seeded(9);
    g.fillStyle = '#8a8680';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const v = 0.75 + rnd() * 0.5;
      g.fillStyle = `rgba(${(138 * v) | 0},${(134 * v) | 0},${(128 * v) | 0},.5)`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
    }
    for (let i = 0; i < 160; i++) {
      const v = 0.82 + rnd() * 0.3;
      g.fillStyle = `rgba(${(138 * v) | 0},${(134 * v) | 0},${(128 * v) | 0},.18)`;
      g.beginPath();
      g.arc(rnd() * w, rnd() * h, 10 + rnd() * 50, 0, 7);
      g.fill();
    }
  });
  const bump = canvasTex(512, 512, (g, w, h) => {
    const rnd = seeded(13);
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
  }, false);
  const mat = new THREE.MeshStandardMaterial({name: 'Mare regolith', color: '#b6b0a6', map: grain, normalMap: bump, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 1, metalness: 0});
  const plate = new THREE.Mesh(geo, mat);
  plate.receiveShadow = true;
  plate.name = 'Regolith';
  root.add(plate);

  // ------------------------------------------------------------ rocks: cobbles near the LM, the boulders round West crater
  const rocks = (() => {
    const base = new THREE.IcosahedronGeometry(1, 2);
    const p = base.attributes.position;
    const rnd = seeded(77);
    const off = [rnd() * 9, rnd() * 9, rnd() * 9];
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const n = 1 + 0.22 * Math.sin(v.x * 3.1 + off[0]) * Math.sin(v.y * 2.7 + off[1]) + 0.12 * Math.sin(v.z * 5.3 + off[2]);
      v.multiplyScalar(n);
      v.y *= 0.62;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    base.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({name: 'Rock (basalt)', color: '#77736d', roughness: 0.95, flatShading: true});
    const list = [];
    for (let i = 0; i < 2600; i++) {
      const a = rnd() * Math.PI * 2;
      const Rr = 2.5 + 110 * rnd() ** 1.6;
      const s = 0.03 + 0.32 * rnd() ** 4;
      list.push([Math.cos(a) * Rr, Math.sin(a) * Rr, s]);
    }
    for (let i = 0; i < 420; i++) {
      const a = rnd() * Math.PI * 2;
      const Rr = 60 + 140 * rnd();
      list.push([400 + Math.cos(a) * Rr, -40 + Math.sin(a) * Rr, 0.3 + 1.6 * rnd() ** 3]);
    }
    const inst = new THREE.InstancedMesh(base, m, list.length);
    const o = new THREE.Object3D();
    list.forEach(([x, z, s], i) => {
      if (Math.hypot(x, z) < 4.6 && s > 0.08) s = 0.06;
      o.position.set(x, groundH(x, z) - curve(x, z) + s * 0.15, z);
      o.rotation.set(rnd() * 0.6, rnd() * 6.3, rnd() * 0.6);
      o.scale.set(s * (0.8 + 0.5 * rnd()), s, s * (0.8 + 0.5 * rnd()));
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    return inst;
  })();
  root.add(rocks);

  // ------------------------------------------------------------ what the crew left [E: positions approximate]
  const left = new THREE.Group();
  left.name = 'EVA hardware';
  root.add(left);
  const std = (color, rough = 0.6, metal = 0.2) => new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal});
  const flag = new THREE.Group();
  flag.name = 'Flag';
  {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.4, 8), std('#d9d9d6', 0.4, 0.7));
    pole.position.y = 1.0;
    flag.add(pole);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.55, 8).rotateZ(Math.PI / 2), std('#d9d9d6', 0.4, 0.7));
    bar.position.set(0.78, 2.15, 0);
    flag.add(bar);
    // the flag itself: stripes and a blue canton drawn on a canvas; the bottom hem rippled (it was stored folded)
    const tex = canvasTex(304, 160, (g, w, h) => {
      for (let i = 0; i < 13; i++) {
        g.fillStyle = i % 2 ? '#f2f0ea' : '#b8323a';
        g.fillRect(0, (i * h) / 13, w, h / 13 + 1);
      }
      g.fillStyle = '#2b3b6e';
      g.fillRect(0, 0, w * 0.4, h * (7 / 13));
      g.fillStyle = '#f2f0ea';
      for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) g.fillRect(6 + c * 19 + (r % 2 ? 9 : 0), 4 + r * 9, 3, 3);
    });
    const cg = new THREE.PlaneGeometry(1.52, 0.9, 24, 6);
    const p = cg.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.04 * Math.sin(p.getX(i) * 9) * (0.45 - p.getY(i)));
    cg.computeVertexNormals();
    const cloth = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({map: tex, roughness: 0.85, side: THREE.DoubleSide}));
    cloth.position.set(0.78, 1.69, 0);
    flag.add(cloth);
  }
  flag.position.set(7.5, groundH(7.5, 4), 4);
  flag.rotation.y = -0.4;
  flag.traverse((o) => o.isMesh && (o.castShadow = true));
  left.add(flag);
  const psep = new THREE.Group();
  psep.name = 'Seismometer (PSEP)';
  {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.6), std('#c9b98a', 0.5, 0.5));
    body.position.y = 0.25;
    psep.add(body);
    for (const s of [-1, 1]) {
      const pan = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.6), std('#1c2340', 0.3, 0.6));
      pan.position.set(s * 0.85, 0.45, 0);
      psep.add(pan);
    }
  }
  psep.position.set(4, groundH(4, -16), -16);
  psep.traverse((o) => o.isMesh && (o.castShadow = true));
  left.add(psep);
  const lrrr = new THREE.Group();
  lrrr.name = 'Laser reflector (LRRR)';
  {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.46), std('#8f8b80', 0.4, 0.8));
    panel.position.y = 0.3;
    panel.rotation.x = -0.6;
    lrrr.add(panel);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.06), std('#b8b2a2', 0.6, 0.4));
    leg.position.set(0, 0.15, 0.15);
    lrrr.add(leg);
  }
  lrrr.position.set(1, groundH(1, -13), -13);
  lrrr.traverse((o) => o.isMesh && (o.castShadow = true));
  left.add(lrrr);
  const anchors = {};
  const anchor = (k, x, y, z, parent = root) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchors[k] = o;
  };
  anchor('flag', 7.5, 2.3, 4);
  anchor('psep', 4, 0.6, -16);
  anchor('lrrr', 1, 0.5, -13);
  anchor('lwest', -60, 0.5, 4);

  // ------------------------------------------------------------ the dust sheet: radial streaks, straight out (no air)
  const dust = new THREE.Mesh(
    new THREE.CircleGeometry(70, 96).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: {uK: {value: 0}, uT: {value: 0}, uCol: {value: new THREE.Color('#b9b2a6')}},
      vertexShader: /* glsl */ `varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `varying vec2 vP; uniform float uK; uniform float uT; uniform vec3 uCol;
        float h(float x){ return fract(sin(x * 127.1) * 43758.5453); }
        void main(){ float r = length(vP); float a = atan(vP.y, vP.x);
          float n = 0.0;
          for (int i = 0; i < 3; i++){ float f = float(i);
            float sec = floor(a * (60.0 + 37.0 * f) / 6.2832);
            float ph = h(sec + f * 13.0);
            float s = fract(r * (0.05 + 0.03 * f) - uT * (3.0 + 2.0 * ph) + ph * 9.0);
            n += smoothstep(0.0, 0.4, s) * (1.0 - smoothstep(0.4, 1.0, s)) * (0.5 + 0.5 * ph); }
          float fall = smoothstep(1.2, 5.0, r) * (1.0 - smoothstep(18.0, 70.0, r));
          float a0 = clamp(uK * n * fall * 0.28, 0.0, 0.6);
          if (a0 < 0.003) discard;
          gl_FragColor = vec4(uCol, a0); }`,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    }),
  );
  dust.renderOrder = 4;
  dust.userData.noAO = true;
  dust.frustumCulled = false;
  root.add(dust);

  // ------------------------------------------------------------ foil flakes off the stages at lift-off (ballistic, lunar g)
  const flakes = (() => {
    const N = 360;
    const g = new THREE.PlaneGeometry(0.07, 0.05);
    // rough enough and slow enough that a glint lasts several frames instead of strobing frame to frame through bloom
    const m = new THREE.MeshStandardMaterial({color: '#d9a640', metalness: 0.7, roughness: 0.5, side: THREE.DoubleSide});
    const inst = new THREE.InstancedMesh(g, m, N);
    inst.frustumCulled = false;
    const rnd = seeded(101);
    const P = [];
    for (let i = 0; i < N; i++) {
      const a = rnd() * Math.PI * 2;
      const sp = 2 + 16 * rnd() ** 1.5;
      P.push({a, vr: sp * (0.7 + 0.3 * rnd()), vy: 1 + 9 * rnd() * rnd(), t0: rnd() * 0.5, spin: [rnd() * 6, rnd() * 6, rnd() * 6], silver: rnd() < 0.35, y0: LM.IF + (rnd() - 0.5) * 0.3});
      inst.setColorAt(i, new THREE.Color(P[i].silver ? '#cfd3d6' : '#d9a640'));
    }
    const o = new THREE.Object3D();
    const update = (t, cx, cz) => {
      inst.visible = t > 0 && t < 12;
      if (!inst.visible) return;
      P.forEach((p, i) => {
        const tt = Math.max(0, t - p.t0);
        let y = p.y0 + p.vy * tt - 0.5 * 1.62 * tt * tt;
        let r = 0.9 + p.vr * tt;
        if (y < 0.02) {
          // landed: stop where it hit
          const tl = (p.vy + Math.sqrt(p.vy * p.vy + 2 * 1.62 * p.y0)) / 1.62;
          r = 0.9 + p.vr * tl;
          y = 0.02;
        }
        o.position.set(cx + Math.cos(p.a) * r, t < p.t0 ? -10 : y, cz + Math.sin(p.a) * r);
        const sp = y > 0.03 ? tt : 0;
        o.rotation.set(p.spin[0] * sp, p.spin[1] * sp, p.spin[2] * sp);
        o.scale.setScalar(t < p.t0 ? 0.001 : 1);
        o.updateMatrix();
        inst.setMatrixAt(i, o.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
    };
    return {inst, update};
  })();
  root.add(flakes.inst);

  const flagBase = flag.rotation.clone();
  function update(f, clock, lmX, lmZ) {
    const lift = f.seq === 'lift';
    left.visible = f.seq !== 'land';
    // the flag: the APS blast throws it over in the first half second
    const k = lift ? Math.min(1, Math.max(0, (f.t - 0.12) / 0.55)) : 0;
    flag.rotation.set(flagBase.x, flagBase.y, flagBase.z - (k * k) * 1.5);
    // the dust sheet under the DPS
    dust.position.set(lmX, groundH(lmX, lmZ) - curve(lmX, lmZ) + 0.05, lmZ);
    dust.material.uniforms.uK.value = f.dust ?? 0;
    dust.material.uniforms.uT.value = clock;
    dust.visible = (f.dust ?? 0) > 0.01;
    flakes.update(lift ? f.t : -1, 0, f.latLand ?? 0);
  }
  return {root, plate, anchors, update, flag, groundH: (x, z) => groundH(x, z) - curve(x, z)};
}
