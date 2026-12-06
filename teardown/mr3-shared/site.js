// Launch Complex 5, Cape Canaveral, on the morning of 5 May 1961, built from code in metres (FACTS 4a: a small concrete
// pad, the Redstone on a low steel launch pedestal over a flame deflector, the mobile service gantry rolled back on its
// rails, the "cherry picker" egress crane parked beside the rocket, the blockhouse shared with LC-6; the coast a few
// hundred metres east). Sizes not in FACTS are estimates [E]. Frame: origin on the rocket's axis at grade, +y up, +x down
// range (azimuth 105 deg, toward the sea), +z = azimuth 195 deg. NOZ = the fins' bottom above grade.
// buildSite() -> {root, anchors, update(f), M}.
import * as THREE from 'three';

const V3 = THREE.Vector3;
export const NOZ = 2.6; // pedestal top [E]
export const SHORE = 420; // metres east of the pad to the beach [E]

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
  root.name = 'LC-5';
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
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), M.concrete);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = 0.02;
  apron.receiveShadow = true;
  root.add(apron);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(260, 7), M.road);
  road.rotation.x = -Math.PI / 2;
  road.position.set(-150, 0.01, -18);
  root.add(road);

  // ------------------------------------------------------------ the launch pedestal over the deflector
  {
    const g = new THREE.Group();
    g.name = 'Launch pedestal';
    root.add(g);
    // a square table on four legs, a ring the fins' roots rest on [E]
    const r = 1.35;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      rod(g, new V3(1.9 * Math.cos(a), 0, 1.9 * Math.sin(a)), new V3(r * Math.cos(a), NOZ - 0.2, r * Math.sin(a)), 0.14, M.steel, 8);
      box(g, 0.5, 0.2, 0.5, M.steel, r * Math.cos(a), NOZ - 0.2, r * Math.sin(a));
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.1, 8, 32).rotateX(Math.PI / 2), M.steel);
    ring.position.y = NOZ - 0.15;
    g.add(ring);
    // the deflector: a steel wedge throwing the jet both ways along x
    const sh = new THREE.Shape();
    sh.moveTo(-2.2, 0);
    sh.lineTo(0, 1.2);
    sh.lineTo(2.2, 0);
    sh.lineTo(-2.2, 0);
    const wedge = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth: 2.6, bevelEnabled: false}).translate(0, 0, -1.3), M.dark);
    wedge.castShadow = wedge.receiveShadow = true;
    g.add(wedge);
    // the umbilical (tail plug) mast beside the tail, a cable to the aft unit
    lattice(g, 0.8, 0.8, 7, 1.4, 0.05, M.white, -4.2, 0, 0);
    rod(g, new V3(-3.8, 6.5, 0), new V3(-0.9, 4.2, 0), 0.05, M.dark, 6);
  }
  anchor('pedestal', 1.3, NOZ - 0.4, 1.3);
  anchor('deflector', 0, 0.8, 1.3);

  // ------------------------------------------------------------ the cherry picker (egress crane) parked on the hatch side
  const cherry = new THREE.Group();
  cherry.name = 'Cherry picker';
  cherry.position.set(-9, 0, -14);
  root.add(cherry);
  box(cherry, 3.0, 1.4, 9.0, M.truck, 0, 0.6, 0);
  box(cherry, 2.6, 1.6, 2.2, M.truck, 0, 2.0, -3.4);
  box(cherry, 2.4, 0.8, 1.6, M.glass, 0, 2.5, -4.2);
  for (const [x, z] of [[-1.4, -3.2], [1.4, -3.2], [-1.4, 3.0], [1.4, 3.0]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 16).rotateZ(Math.PI / 2), M.dark);
    w.position.set(x, 0.55, z);
    cherry.add(w);
  }
  const boom = new THREE.Group();
  boom.position.set(0, 2.2, 2.5);
  cherry.add(boom);
  const L = 22;
  rod(boom, new V3(0, 0, 0), new V3(0, L, 0), 0.32, M.truck, 10);
  box(boom, 1.6, 1.8, 1.6, M.white, 0, L, 0);
  anchor('cherry', -9, 12, -14);

  // ------------------------------------------------------------ the service gantry, rolled back on its rails
  const gantry = new THREE.Group();
  gantry.name = 'Service gantry';
  root.add(gantry);
  for (const z of [-3.2, 3.2]) {
    const rl = new THREE.Mesh(new THREE.BoxGeometry(160, 0.2, 0.25), M.rail);
    rl.position.set(-70, 0.1, z);
    root.add(rl);
  }
  lattice(gantry, 9, 8, 30, 3, 0.18, M.red, -95, 0, 0);
  box(gantry, 10, 1.2, 9, M.red, -95, 30, 0);
  for (let i = 1; i < 10; i++) box(gantry, 9.4, 0.25, 8.4, M.red, -95, i * 3, 0);
  anchor('gantry', -95, 22, 4);

  // ------------------------------------------------------------ the blockhouse (LC-5/6), lamps
  {
    const bh = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), M.bunker);
    bh.position.set(-170, 0, -95);
    bh.castShadow = bh.receiveShadow = true;
    root.add(bh);
    anchor('blockhouse', -170, 8, -95);
    for (const [x, z] of [[24, 24], [-24, 26], [26, -24], [-26, -22]]) {
      rod(root, new V3(x, 0, z), new V3(x, 16, z), 0.14, M.dark, 6);
      box(root, 1.6, 0.6, 0.6, M.lamp, x, 16, z);
    }
  }

  function update(f) {
    // the cherry picker's boom: up by the capsule until the count's end, then lowered away [E]
    const t = f.t ?? 0;
    const k = Math.min(1, Math.max(0, (t + 30) / 12));
    boom.rotation.x = -1.2 - 0.0 * k; // lowered and turned away from the rocket by the end of the count [E]
  }
  return {root, anchors, update, M};
}
