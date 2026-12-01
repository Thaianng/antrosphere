// Launch Complex 34, Cape Kennedy, on the evening of 27 January 1967, built from code in metres (FACTS section 7):
// the 131 m pad, the 8.2 m concrete pedestal (12.8 m square, a 7.6 m flame opening) [S]; the 73.2 m umbilical tower with
// four swing arms, No. 4 at the 67.1 m level ending in the White Room against the hatch [S]; the 94.5 m service
// structure straddling the rocket, its enclosed platforms A-7 and A-8 round the spacecraft [S] (drawn open-sided so the
// spacecraft shows) [E]; floodlights. Positions not in FACTS are estimates [E]: the umbilical tower stands on the hatch
// side (+z), 14 m from the axis, the service structure's legs on +-x.
// Frame: origin on the rocket's axis at grade, +y up. buildSite() -> {root, anchors, lights, M, PED, ARM4}.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3;
const Y = new V3(0, 1, 0);
export const PED = 8.2; // pedestal top [S]
export const ARM4 = 67.1; // swing arm 4 and the White Room [S]
export const UT = {z: 14, w: 9, h: 73.2}; // umbilical tower [E place/width, S height]
export const SS = {h: 94.5, x: 15, w: 9, d: 22}; // service structure [S height, E layout]

const std = (name, color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({name, color, roughness, metalness, ...extra});
function canvasTex(w, h, draw, rep = 1) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep);
  t.anisotropy = 8;
  return t;
}
const seeded = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

export function buildSite() {
  const rnd = seeded(34);
  const concreteTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8d8b86';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = `rgba(${60 + rnd() * 80},${60 + rnd() * 70},${55 + rnd() * 60},${0.05 + rnd() * 0.08})`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 6, 1 + rnd() * 6);
    }
    g.strokeStyle = 'rgba(40,40,40,.25)';
    for (let i = 0; i <= 8; i++) {
      g.beginPath();
      g.moveTo((i * w) / 8, 0);
      g.lineTo((i * w) / 8, h);
      g.moveTo(0, (i * h) / 8);
      g.lineTo(w, (i * h) / 8);
      g.stroke();
    }
  }, 8);
  const M = {
    concrete: std('Pad concrete', 0xffffff, 0.92, 0, {map: concreteTex}),
    pedestal: std('Pedestal concrete', 0xa29f98, 0.9, 0),
    ground: std('Scrub and sand at night', 0x2a2a26, 1, 0),
    steelR: std('Umbilical tower steel (red)', 0xa8452e, 0.62, 0.3),
    steelG: std('Service structure steel (grey)', 0x5d6266, 0.7, 0.3),
    deck: std('Platform deck', 0x6b6f73, 0.75, 0.35, {side: THREE.DoubleSide}),
    white: std('White Room', 0xe8e8e2, 0.6, 0.05),
    lamp: new THREE.MeshBasicMaterial({color: new THREE.Color(1, 0.95, 0.8).multiplyScalar(2.2), toneMapped: false}),
    glow: new THREE.MeshBasicMaterial({color: 0xffc58a, toneMapped: false, transparent: true, opacity: 0.0}),
  };
  const root = new THREE.Group();
  root.name = 'LC-34';
  const anchors = {};
  const anchor = (k, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    root.add(o);
    anchors[k] = o;
  };
  const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };
  // ground, pad, pedestal (a block with the flame opening)
  mesh(new THREE.CircleGeometry(1400, 64).rotateX(-Math.PI / 2), M.ground, 0, -0.05, 0, false);
  mesh(new THREE.CircleGeometry(65.5, 96).rotateX(-Math.PI / 2), M.concrete, 0, 0, 0, false);
  {
    const s = new THREE.Shape();
    s.moveTo(-6.4, -6.4);
    s.lineTo(6.4, -6.4);
    s.lineTo(6.4, 6.4);
    s.lineTo(-6.4, 6.4);
    s.lineTo(-6.4, -6.4);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 3.8, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(s, {depth: PED, bevelEnabled: false}).rotateX(-Math.PI / 2);
    mesh(geo, M.pedestal);
    // the eight hold-down arms
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 22.5) * (Math.PI / 180);
      const m = mesh(new THREE.BoxGeometry(0.5, 1.2, 1.4), M.steelG, Math.cos(a) * 3.6, PED + 0.6, Math.sin(a) * 3.6);
      m.rotation.y = -a;
    }
  }
  // lattices, merged per material
  const rods = {r: [], g: []};
  const rod = (k, a, b, r) => {
    const d = b.clone().sub(a);
    const geo = new THREE.CylinderGeometry(r, r, d.length(), 5);
    const q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
    geo.applyQuaternion(q);
    const c = a.clone().add(b).multiplyScalar(0.5);
    geo.translate(c.x, c.y, c.z);
    rods[k].push(geo);
  };
  const lattice = (k, w, d, h, bay, r, x0, z0, y0 = 0) => {
    const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
    const n = Math.round(h / bay);
    for (const [x, z] of c) rod(k, new V3(x0 + x, y0, z0 + z), new V3(x0 + x, y0 + h, z0 + z), r);
    for (let i = 0; i < n; i++) {
      const ya = y0 + (h * i) / n;
      const yb = y0 + (h * (i + 1)) / n;
      for (let j = 0; j < 4; j++) {
        const [xa, za] = c[j];
        const [xb, zb] = c[(j + 1) % 4];
        rod(k, new V3(x0 + xa, yb, z0 + za), new V3(x0 + xb, yb, z0 + zb), r * 0.6);
        rod(k, new V3(x0 + xa, ya, z0 + za), new V3(x0 + xb, yb, z0 + zb), r * 0.45);
      }
    }
  };
  // umbilical tower (+z) and its four swing arms toward the rocket
  lattice('r', UT.w, UT.w, UT.h, 3.05, 0.22, 0, UT.z);
  mesh(new THREE.BoxGeometry(UT.w + 1, 2.4, UT.w + 1), M.steelR, 0, UT.h + 1.2, UT.z);
  for (const y of [30, 44, 56, ARM4]) {
    const z0 = UT.z - UT.w / 2;
    const z1 = y === ARM4 ? 5.2 : 4.0;
    for (const dx of [-1.1, 1.1]) for (const dy of [0, 1.8]) rod('r', new V3(dx, y + dy, z0), new V3(dx, y + dy, z1), 0.12);
    for (let z = z1; z < z0; z += 1.6) rod('r', new V3(-1.1, y, z), new V3(1.1, y + 1.8, z + 1.6), 0.07);
    mesh(new THREE.BoxGeometry(2.4, 0.15, z0 - z1), M.deck, 0, y, (z0 + z1) / 2);
  }
  // the White Room at the end of arm 4, sealed to the hatch by its boot
  const wr = mesh(new THREE.BoxGeometry(3.2, 3.0, 3.0), M.white, 0, ARM4 + 1.5, 3.7);
  wr.name = 'White Room';
  mesh(new THREE.BoxGeometry(1.2, 1.4, 1.2), M.white, 0, ARM4 + 1.6, 2.0).name = 'Adapter boot';
  anchor('whiteRoom', 1.6, ARM4 + 2.6, 3.7);
  anchor('tower', UT.w / 2, 50, UT.z);
  // service structure: two legs on +-x, a bridge over the top, open-sided platforms A-7 and A-8 near the spacecraft
  for (const sx of [-1, 1]) lattice('g', SS.w, SS.d, SS.h, 4.5, 0.3, sx * (SS.x + SS.w / 2), -3);
  for (let x = -SS.x; x < SS.x; x += 4.5) {
    rod('g', new V3(x, SS.h, -3 - SS.d / 2), new V3(x + 4.5, SS.h, -3 - SS.d / 2), 0.25);
    rod('g', new V3(x, SS.h, -3 + SS.d / 2), new V3(x + 4.5, SS.h, -3 + SS.d / 2), 0.25);
    rod('g', new V3(x, SS.h - 4, -3 - SS.d / 2), new V3(x + 4.5, SS.h, -3 - SS.d / 2), 0.15);
  }
  for (const [name, y] of [['Level A-7', 62.8], ['Level A-8', 65.6]]) {
    // a deck with a hole round the vehicle, open toward the camera side (-z) [E]
    const s = new THREE.Shape();
    s.moveTo(-SS.x, -3 - SS.d / 2);
    s.lineTo(SS.x, -3 - SS.d / 2);
    s.lineTo(SS.x, -3 + SS.d / 2);
    s.lineTo(-SS.x, -3 + SS.d / 2);
    s.lineTo(-SS.x, -3 - SS.d / 2);
    const h = new THREE.Path();
    h.absarc(0, 0, 4.2, 0, Math.PI * 2, true);
    s.holes.push(h);
    const geo = new THREE.ShapeGeometry(s).rotateX(Math.PI / 2);
    const m = mesh(geo, M.deck, 0, y, 0);
    m.name = name;
    for (let x = -SS.x; x <= SS.x; x += 3) rod('g', new V3(x, y, -3 + SS.d / 2), new V3(x, y + 1.1, -3 + SS.d / 2), 0.04);
  }
  anchor('a8', -6, 66, -6);
  for (const [k, mat] of [['r', M.steelR], ['g', M.steelG]]) {
    const m = mesh(mergeGeometries(rods[k]), mat);
    m.name = k === 'r' ? 'Umbilical tower lattice' : 'Service structure lattice';
  }
  // floodlights on poles round the pad, aimed at the vehicle
  const lights = [];
  for (const [a, r] of [[200, 70], [250, 80], [320, 75], [20, 90]]) {
    const x = Math.cos((a * Math.PI) / 180) * r;
    const z = Math.sin((a * Math.PI) / 180) * r;
    const pole = mesh(new THREE.CylinderGeometry(0.25, 0.35, 18, 8), M.steelG, x, 9, z);
    pole.castShadow = false;
    mesh(new THREE.BoxGeometry(2.4, 1.2, 0.6), M.lamp, x, 18.4, z, false).lookAt(0, 40, 0);
    const L = new THREE.SpotLight('#ffe7c2', 0, 400, 0.3, 0.6, 2);
    L.position.set(x, 18.4, z);
    L.target.position.set(0, 52, 0);
    root.add(L, L.target);
    lights.push(L);
  }
  return {root, anchors, lights, M};
}
