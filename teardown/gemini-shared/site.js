// Launch Complex 19, Cape Canaveral, built from code in metres (FACTS section 4): the raised concrete launch stand at the
// end of its ramp over the flame trench; the 127 t erector, hinged at the stand and lowered flat before launch (it stood
// over the rocket with the 4-level white room at its top); the 31 m umbilical tower with its 7 booms; the blockhouse; scrub
// to the beach, the Atlantic a few hundred metres east. Sizes not in FACTS are estimates [E] (the stand's height, the
// deflector shape and the blockhouse distance are not published). Frame: origin on the rocket's axis at grade, +y up,
// +x down range (the launch azimuth), +z to its right. NOZ = the nozzle exits above grade.
// buildSite() -> {root, anchors, update(f), M}.
import * as THREE from 'three';

const V3 = THREE.Vector3;
export const DECK = 6.0; // [E]
export const NOZ = 5.2; // the LR87 exits hang into the deck opening [E]
export const SHORE = 420; // [E]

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
  root.name = 'LC-19';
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

  // ------------------------------------------------------------ the launch stand over the flame trench, the ramp from the west
  {
    const g = new THREE.Group();
    g.name = 'Launch stand';
    root.add(g);
    const W = 20, D = 16, hole = [5.6, 4.4]; // [E]
    box(g, (W - hole[0]) / 2, 1.0, D, M.concrete, -(W + hole[0]) / 4, DECK - 1.0, 0);
    box(g, (W - hole[0]) / 2, 1.0, D, M.concrete, (W + hole[0]) / 4, DECK - 1.0, 0);
    box(g, hole[0], 1.0, (D - hole[1]) / 2, M.concrete, 0, DECK - 1.0, -(D + hole[1]) / 4);
    box(g, hole[0], 1.0, (D - hole[1]) / 2, M.concrete, 0, DECK - 1.0, (D + hole[1]) / 4);
    // the trench runs east-west under the deck: two walls along x
    box(g, W, DECK - 1.0, 1.4, M.concrete, 0, 0, -D / 2 + 0.7);
    box(g, W, DECK - 1.0, 1.4, M.concrete, 0, 0, D / 2 - 0.7);
    // the deflector: a steel wedge throwing the jet down range (one way) [E]
    const sh = new THREE.Shape();
    sh.moveTo(-3.2, 0);
    sh.lineTo(-3.2, 3.2);
    sh.quadraticCurveTo(-0.5, 0.6, 4.5, 0);
    sh.lineTo(-3.2, 0);
    const wedge = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth: 6, bevelEnabled: false}).translate(0, 0, -3), M.dark);
    wedge.castShadow = wedge.receiveShadow = true;
    g.add(wedge);
    // the trench floor running out east, scorched
    const tr = new THREE.Mesh(new THREE.PlaneGeometry(60, 6), M.road);
    tr.rotation.x = -Math.PI / 2;
    tr.position.set(30, 0.03, 0);
    g.add(tr);
    // the launcher: a square ring and four hold-down posts (the bolts blow at lift-off) [S]
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      box(g, 0.7, 1.0, 0.7, M.steel, 2.05 * Math.cos(a), DECK, 2.05 * Math.sin(a));
      rod(g, new V3(2.05 * Math.cos(a), DECK + 0.9, 2.05 * Math.sin(a)), new V3(1.5 * Math.cos(a), NOZ + 1.6, 1.5 * Math.sin(a)), 0.1, M.steel, 8);
    }
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(36, 0.6, 9), M.concrete);
    const len = 36;
    ramp.position.set(-W / 2 - (len / 2) * Math.cos(Math.atan2(DECK, len)), DECK / 2 - 0.3, 0);
    ramp.rotation.z = Math.atan2(DECK, len);
    ramp.castShadow = ramp.receiveShadow = true;
    g.add(ramp);
  }
  anchor('stand', -7, DECK, 6);
  anchor('deflector', 2, 1.6, 3);
  anchor('launcher', 2.05, DECK + 0.6, 1.5);

  // ------------------------------------------------------------ the erector, lowered flat down the ramp side [S], white room at its end
  {
    const g = new THREE.Group();
    g.name = 'Erector (lowered)';
    root.add(g);
    // lying along -x from its hinge at the stand's west edge; ~42 m of lattice, 6 x 6 m [E]
    const L = 42;
    const lie = new THREE.Group();
    lie.position.set(-10, DECK + 0.3, 0);
    lie.rotation.z = Math.PI / 2;
    g.add(lie);
    lattice(lie, 6, 6, L, 3.5, 0.18, M.white, 0, 0, 0);
    // the white room (4 levels) at the top end, now lying on its side [S]
    box(lie, 6.6, 7, 6.6, M.white, 0, L - 7, 0);
    // the hinge blocks and the winch house [S: 150 hp winch]
    box(g, 3, 2.2, 8, M.concrete, -10, DECK, 0);
    box(g, 6, 4, 6, M.bunker, -58, 0, 14);
  }
  anchor('erector', -32, DECK + 6, 3.2);

  // ------------------------------------------------------------ the umbilical tower, 31 m, 7 booms [S]
  const umb = new THREE.Group();
  {
    const g = umb;
    g.name = 'Umbilical tower';
    root.add(g);
    lattice(g, 2.4, 2.4, 31, 2.6, 0.12, M.red, 0, -9, DECK);
    // seven booms reaching to the stack: stage I, the interstage, stage II, the adapter, the spacecraft [S count, E heights]
    for (const y of [3.5, 8, 12.5, 16.5, 21, 25.5, 28.5]) {
      rod(g, new V3(0, DECK + y, -7.8), new V3(0, DECK + y - 0.6, -1.9), 0.09, M.dark, 6);
      rod(g, new V3(0.6, DECK + y, -7.8), new V3(0.3, DECK + y - 0.6, -1.9), 0.05, M.dark, 6);
    }
  }
  anchor('umbilical', 0, DECK + 26, -8);

  // ------------------------------------------------------------ the blockhouse (distance not published [E]), lamps
  {
    const bh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1), M.bunker);
    bh.position.set(-210, 0, -170);
    bh.castShadow = bh.receiveShadow = true;
    root.add(bh);
    anchor('blockhouse', -210, 6, -170);
    for (const [x, z] of [[48, 44], [-50, 46], [52, -42], [-50, -40]]) {
      rod(root, new V3(x, 0, z), new V3(x, 18, z), 0.14, M.dark, 6);
      box(root, 1.6, 0.6, 0.6, M.lamp, x, 18, z);
    }
  }

  function update() {}
  return {root, anchors, update, M, umb};
}
