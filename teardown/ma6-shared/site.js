// Launch Complex 14, Cape Canaveral, on the morning of 20 Feb 1962, built from code in metres (FACTS 4b, 6f: the Atlas
// on its launch stand, 60 x 78 ft and 22 ft high at the end of a 92 ft ramp, over the flame bucket; the umbilical mast
// 84 ft 6 in above the stand; the emergency egress tower with its swing-down platform; the 154 ft red service tower rolled
// ~300 ft back on its rails; the dome blockhouse 750 ft away; the coast a few hundred metres east). Sizes not in FACTS are
// estimates [E]. Frame: origin on the rocket's axis at grade, +y up, +x down range (azimuth 105 deg, the pad's pitch plane),
// +z = azimuth 195 deg. NOZ = the nozzle exits above grade (the engines hang into the deck opening [E]).
// buildSite() -> {root, anchors, update(f), M}.
import * as THREE from 'three';

const V3 = THREE.Vector3;
export const DECK = 6.7; // 22 ft [S]
export const NOZ = 5.9; // nozzle exits [E]
export const SHORE = 330; // metres east of the pad to the beach [E]

const std = (name, color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({name, color, roughness, metalness, ...extra});
const Y = new V3(0, 1, 0);
function rod(g, a, b, r, mat, sides = 6) {
  const d = b.clone().sub(a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), sides), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(Y, d.normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}
function box(g, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}
/** a square lattice tower: w x d footprint, h tall, bays of `bay` metres */
function lattice(g, w, d, h, bay, r, mat, x0 = 0, z0 = 0, y0 = 0) {
  const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  const n = Math.round(h / bay);
  for (const [x, z] of c) rod(g, new V3(x0 + x, y0, z0 + z), new V3(x0 + x, y0 + h, z0 + z), r, mat);
  for (let i = 0; i < n; i++) {
    const ya = y0 + (h * i) / n;
    const yb = y0 + (h * (i + 1)) / n;
    for (let k = 0; k < 4; k++) {
      const [xa, za] = c[k];
      const [xb, zb] = c[(k + 1) % 4];
      rod(g, new V3(x0 + xa, yb, z0 + za), new V3(x0 + xb, yb, z0 + zb), r * 0.7, mat);
      rod(g, new V3(x0 + xa, ya, z0 + za), new V3(x0 + xb, yb, z0 + zb), r * 0.5, mat);
    }
  }
}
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
  const root = new THREE.Group();
  root.name = 'LC-14';
  const anchors = {};
  const anchor = (k, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    root.add(o);
    anchors[k] = o;
  };
  const scrub = canvasTex(1024, 1024, (g, w, h) => {
    // Cape scrub seen from a pad: sand showing through dry grass, saw-palmetto clumps with their shadows, a few
    // darker wet hollows; patches at three sizes so it still reads as ground from far away (one flat green before)
    g.fillStyle = '#6a6c48';
    g.fillRect(0, 0, w, h);
    const r = seeded(5);
    const blob = (x, y, s, col) => {
      g.fillStyle = col;
      for (const [dx, dy] of [[0, 0], [w, 0], [0, h], [w, h], [-w, 0], [0, -h], [-w, -h], [w, -h], [-w, h]]) {
        g.beginPath();
        g.arc(x + dx, y + dy, s, 0, 7);
        g.fill();
      }
    };
    for (let i = 0; i < 70; i++) blob(r() * w, r() * h, 40 + r() * 110, r() < 0.55 ? `rgba(168,154,112,${0.25 + r() * 0.25})` : `rgba(58,72,40,${0.25 + r() * 0.3})`);
    for (let i = 0; i < 900; i++) blob(r() * w, r() * h, 6 + r() * 16, r() < 0.4 ? `rgba(184,170,126,${0.3 + r() * 0.3})` : `rgba(122,118,78,${0.3 + r() * 0.3})`);
    for (let i = 0; i < 2600; i++) {
      const x = r() * w;
      const y = r() * h;
      const s = 3 + r() * 9;
      blob(x + s * 0.5, y + s * 0.4, s * 1.05, 'rgba(22,28,16,0.45)');
      blob(x, y, s, r() < 0.6 ? `rgba(62,84,40,${0.6 + r() * 0.35})` : `rgba(88,104,52,${0.6 + r() * 0.35})`);
    }
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(200,190,150,0.35)' : 'rgba(40,48,28,0.35)';
      g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
  }, 60);
  const concrete = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#bdbab2';
    g.fillRect(0, 0, w, h);
    const r = seeded(9);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(${90 + r() * 60},${88 + r() * 60},${80 + r() * 50},.12)`;
      g.fillRect(r() * w, r() * h, 4 + r() * 30, 2 + r() * 8);
    }
    g.strokeStyle = 'rgba(60,60,55,.35)';
    g.lineWidth = 2;
    for (let i = 1; i < 8; i++) {
      g.beginPath();
      g.moveTo((i / 8) * w, 0);
      g.lineTo((i / 8) * w, h);
      g.moveTo(0, (i / 8) * h);
      g.lineTo(w, (i / 8) * h);
      g.stroke();
    }
    // the blast scorch round the deflector
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.35);
    gr.addColorStop(0, 'rgba(40,36,30,.55)');
    gr.addColorStop(1, 'rgba(40,36,30,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  const M = {
    scrub: std('Cape scrub', 0xc9c4b0, 0.95, 0, {map: scrub}),
    sand: std('Beach sand', 0xd8cdaa, 0.95),
    sea: std('Atlantic', 0x2f5d78, 0.18, 0.1),
    concrete: std('Pad concrete', 0xffffff, 0.9, 0, {map: concrete}),
    steel: std('Pedestal steel (grey)', 0x7c8186, 0.5, 0.7),
    red: std('Gantry (red-orange)', 0xb2452c, 0.6, 0.3),
    white: std('White structure', 0xe6e6e0, 0.6, 0.1),
    dark: std('Dark steel', 0x2b2d30, 0.6, 0.5),
    truck: std('Cherry picker (yellow)', 0xd4a82a, 0.55, 0.2),
    glass: std('Cab glass', 0x1c2730, 0.1, 0.4),
    road: std('Road', 0x55565a, 0.95),
    rail: std('Rail', 0x5a5a58, 0.5, 0.8),
    bunker: std('Blockhouse (sand concrete)', 0xcfc6ae, 0.9),
    lamp: std('Lamp', 0xffffff, 0.4, 0, {emissive: 0xfff2d0, emissiveIntensity: 0}),
  };
  // ------------------------------------------------------------ ground: scrub to the beach, the Atlantic beyond
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SHORE + 1400, 3000), M.scrub);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((SHORE - 1400) / 2, -0.02, 0);
  ground.receiveShadow = true;
  root.add(ground);
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(60, 3000), M.sand);
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(SHORE + 30, -0.03, 0);
  root.add(beach);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), M.sea);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(SHORE + 60 + 3000, -0.6, 0);
  root.add(sea);
  // the apron and the road
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), M.concrete);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = 0.02;
  apron.receiveShadow = true;
  root.add(apron);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(260, 7), M.road);
  road.rotation.x = -Math.PI / 2;
  road.position.set(-150, 0.01, -30);
  root.add(road);

  // ------------------------------------------------------------ the launch stand: deck with the engine opening, the ramp
  {
    const g = new THREE.Group();
    g.name = 'Launch stand';
    root.add(g);
    const W = 23.8, D = 18.3, hole = [7.4, 5.2]; // [S] stand; opening [E]
    // four slabs round the opening
    box(g, (W - hole[0]) / 2, 1.0, D, M.concrete, -(W + hole[0]) / 4, DECK - 1.0, 0);
    box(g, (W - hole[0]) / 2, 1.0, D, M.concrete, (W + hole[0]) / 4, DECK - 1.0, 0);
    box(g, hole[0], 1.0, (D - hole[1]) / 2, M.concrete, 0, DECK - 1.0, -(D + hole[1]) / 4);
    box(g, hole[0], 1.0, (D - hole[1]) / 2, M.concrete, 0, DECK - 1.0, (D + hole[1]) / 4);
    // walls under the deck on the +-z sides; the flame bucket open along +-x
    box(g, W, DECK - 1.0, 1.2, M.concrete, 0, 0, -D / 2 + 0.6);
    box(g, W, DECK - 1.0, 1.2, M.concrete, 0, 0, D / 2 - 0.6);
    for (const x of [-W / 2 + 0.8, W / 2 - 0.8]) for (const z of [-3.5, 3.5]) box(g, 1.2, DECK - 1.0, 1.2, M.concrete, x, 0, z);
    // the flame deflector: a steel wedge throwing the jet both ways along x
    const sh = new THREE.Shape();
    sh.moveTo(-4.5, 0);
    sh.lineTo(0, 2.6);
    sh.lineTo(4.5, 0);
    sh.lineTo(-4.5, 0);
    const wedge = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth: 6, bevelEnabled: false}).translate(0, 0, -3), M.dark);
    wedge.castShadow = wedge.receiveShadow = true;
    g.add(wedge);
    // the launcher: a ring and four hold-down arms round the booster skirt [E]
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.18, 8, 40).rotateX(Math.PI / 2), M.steel);
    ring.position.y = DECK + 0.1;
    g.add(ring);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      box(g, 0.6, 1.6, 0.6, M.steel, 2.3 * Math.cos(a), DECK, 2.3 * Math.sin(a));
      rod(g, new V3(2.3 * Math.cos(a), DECK + 1.5, 2.3 * Math.sin(a)), new V3(1.62 * Math.cos(a), NOZ + 1.4, 1.62 * Math.sin(a)), 0.12, M.steel, 8);
    }
    // the ramp up to the deck from the west (24 ft wide, 92 ft long) [S]
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(28, 0.6, 7.3), M.concrete);
    const len = 28;
    ramp.position.set(-W / 2 - len / 2 * Math.cos(Math.atan2(DECK, len)), DECK / 2 - 0.3, 0);
    ramp.rotation.z = Math.atan2(DECK, len);
    ramp.castShadow = ramp.receiveShadow = true;
    g.add(ramp);
  }
  anchor('stand', -8, DECK, 6);
  anchor('deflector', 0, 1.5, 3);
  anchor('launcher', 2.3, DECK + 1, 1.6);

  // ------------------------------------------------------------ the umbilical mast (84 ft 6 in above the stand) [S]
  {
    const g = new THREE.Group();
    g.name = 'Umbilical mast';
    root.add(g);
    lattice(g, 1.6, 1.6, 25.8, 2.6, 0.09, M.white, -6.2, -3.5, DECK);
    for (const y of [9, 15.5, 22.5]) rod(g, new V3(-5.4, DECK + y, -3.5), new V3(-1.4, DECK + y - 1.2, -0.6), 0.07, M.dark, 6);
  }
  anchor('mast', -6.2, DECK + 18, -2.6);

  // ------------------------------------------------------------ the emergency egress tower, platform up (vertical) [S]
  {
    const g = new THREE.Group();
    g.name = 'Egress tower';
    root.add(g);
    lattice(g, 2.2, 2.2, 30, 3, 0.11, M.red, 9, -20, 0);
    box(g, 1.2, 9, 0.5, M.red, 9, 30 - 9, -18.6);
  }
  anchor('egress', 9, 26, -19);

  // ------------------------------------------------------------ the service tower, rolled ~300 ft back on its rails [S]
  const gantry = new THREE.Group();
  gantry.name = 'Service tower';
  root.add(gantry);
  for (const z of [-5, 5]) {
    const rl = new THREE.Mesh(new THREE.BoxGeometry(130, 0.2, 0.3), M.rail);
    rl.position.set(-72, 0.1, z);
    root.add(rl);
  }
  lattice(gantry, 14, 12, 47.1, 3.4, 0.25, M.red, -104, 0, 0);
  for (let i = 1; i < 14; i++) box(gantry, 14.4, 0.3, 12.4, M.red, -104, i * 3.36, 0);
  box(gantry, 6, 5, 6, M.white, -104 + 4, 40, 0); // the white room up top [S]
  anchor('gantry', -104, 30, 6);

  // ------------------------------------------------------------ the blockhouse (750 ft away, 60 ft dome) [S], lamps
  {
    const bh = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1), M.bunker);
    bh.position.set(-170, 0, -160);
    bh.castShadow = bh.receiveShadow = true;
    root.add(bh);
    anchor('blockhouse', -170, 6, -160);
    for (const [x, z] of [[30, 26], [-30, 28], [32, -26], [-32, -24]]) {
      rod(root, new V3(x, 0, z), new V3(x, 18, z), 0.14, M.dark, 6);
      box(root, 1.6, 0.6, 0.6, M.lamp, x, 18, z);
    }
  }

  function update() {}
  return {root, anchors, update, M};
}
