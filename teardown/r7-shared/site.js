// Site 1 at NIIP-5 Tyuratam (later "Gagarin's Start"), the night of 4-5 October 1957: the steppe, the flame pit
// (45 m deep, 100 m wide, 250 m long, open to one side: FACTS 6, Roscosmos), the 40 x 40 m launch platform hung over
// its edge on concrete pylons, the 8U0215 "Tulpan" launch system: four support trusses that hold the rocket by the
// strap-on noses (the vehicle hangs over the pit) and fall back on their counterweights as it rises, two cable masts,
// the rail line of the erector. Floodlight masts light it: unsourced for 1957 (FACTS 6), drawn as an illustration.
// Ground frame: y = 0 is the deck (and the steppe around it); the rocket's nozzle exits at NOZ.
import * as THREE from 'three';
import {R7, soC, soR} from '../../scripts/crafts/r7.mjs';

export const NOZ = -1.2; // the nozzle exit plane below the deck [E]
export const PIT = {x0: -235, x1: 12, z: 50, depth: 45};
const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});
const seeded = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const Y = new THREE.Vector3(0, 1, 0);
function beam(g, a, b, r, mat, sides = 6) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), sides), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(Y, d.normalize());
  g.add(m);
  return m;
}
const box = (g, s, at, mat) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...s), mat);
  m.position.set(...at);
  g.add(m);
  return m;
};
/** a square lattice boom from A to B (four longerons, zig-zag lacing), width w */
function lattice(g, A, B, w, mat, r = 0.06) {
  const a = new THREE.Vector3(...A);
  const b = new THREE.Vector3(...B);
  const d = b.clone().sub(a);
  const L = d.length();
  const u = d.clone().normalize();
  const s1 = new THREE.Vector3(0, 0, 1).cross(u).normalize();
  if (s1.lengthSq() < 0.1) s1.set(1, 0, 0);
  const s2 = u.clone().cross(s1).normalize();
  const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([p, q]) => s1.clone().multiplyScalar((p * w) / 2).addScaledVector(s2, (q * w) / 2));
  for (const c of corners) beam(g, a.clone().add(c).toArray(), b.clone().add(c).toArray(), r, mat, 6);
  const n = Math.max(2, Math.round(L / w));
  for (let i = 0; i < n; i++) {
    const p0 = a.clone().addScaledVector(u, (L * i) / n);
    const p1 = a.clone().addScaledVector(u, (L * (i + 1)) / n);
    for (let k = 0; k < 4; k++) {
      const c0 = corners[k];
      const c1 = corners[(k + 1) % 4];
      beam(g, p0.clone().add(i % 2 ? c0 : c1).toArray(), p1.clone().add(i % 2 ? c1 : c0).toArray(), r * 0.6, mat, 4);
    }
  }
}

export function buildSite() {
  const root = new THREE.Group();
  root.name = 'Site 1, Tyuratam';
  const M = {
    deck: std('#5d5f5c', 0.75, 0.5),
    deckSide: std('#4b4d4a', 0.8, 0.45),
    truss: std('#6b6e6a', 0.6, 0.55),
    red: std('#7a3328', 0.65, 0.3),
    shoe: std('#5f6266', 0.55, 0.6),
    concrete: std('#8e8a80', 0.92, 0.0),
    pit: std('#4e4a42', 0.95, 0.0, {side: THREE.DoubleSide}),
    rail: std('#3a3a38', 0.5, 0.7),
    sleeper: std('#4a3c2e', 0.9),
    lamp: new THREE.MeshBasicMaterial({color: new THREE.Color('#fff2d0').multiplyScalar(1.3)}), // self-lit, takes no light
    cable: std('#1d1d1c', 0.7),
    counter: std('#3d3f3c', 0.7, 0.4),
  };
  const anchors = {};
  const anchor = (k, g, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    g.add(o);
    anchors[k] = o;
  };

  // ---------------------------------------------------------------- steppe with the pit cut out
  {
    const tex = canvasTex(2048, 2048, (g, w, h) => {
      g.fillStyle = '#857c62';
      g.fillRect(0, 0, w, h);
      const r = seeded(5);
      for (let i = 0; i < 1400; i++) {
        const x = r() * w;
        const y = r() * h;
        const rad = 10 + r() * 90;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        const c = r() < 0.4 ? '104,96,72' : r() < 0.5 ? '150,140,110' : '118,112,84';
        gr.addColorStop(0, `rgba(${c},.5)`);
        gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      for (let i = 0; i < 30000; i++) {
        const v = r();
        g.fillStyle = v < 0.5 ? 'rgba(80,74,56,.35)' : 'rgba(170,160,128,.3)';
        g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
      // tracks across the steppe
      g.strokeStyle = 'rgba(160,150,120,.6)';
      g.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.moveTo(r() * w, 0);
        g.bezierCurveTo(r() * w, h * 0.3, r() * w, h * 0.7, r() * w, h);
        g.stroke();
      }
    });
    tex.repeat.set(10, 10);
    const S = 8000;
    const shape = new THREE.Shape([new THREE.Vector2(-S / 2, -S / 2), new THREE.Vector2(S / 2, -S / 2), new THREE.Vector2(S / 2, S / 2), new THREE.Vector2(-S / 2, S / 2)]);
    // the hole: the pit plus the platform's opening (the deck covers the rest of it)
    shape.holes.push(new THREE.Path([new THREE.Vector2(PIT.x0, -PIT.z), new THREE.Vector2(PIT.x0, PIT.z), new THREE.Vector2(PIT.x1, PIT.z), new THREE.Vector2(PIT.x1, -PIT.z)]));
    const geo = new THREE.ShapeGeometry(shape);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / S + 0.5, uv.getY(i) / S + 0.5);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, std('#ffffff', 0.97, 0, {map: tex}));
    m.position.y = -0.03;
    m.receiveShadow = true;
    m.name = 'steppe';
    root.add(m);
    // concrete apron around the pad
    const ap = new THREE.Mesh(new THREE.PlaneGeometry(90, 120).rotateX(-Math.PI / 2), std('#8f8b80', 0.9, 0, {polygonOffset: true, polygonOffsetFactor: -2}));
    ap.position.set(PIT.x1 + 45, -0.01, 0);
    ap.receiveShadow = true;
    root.add(ap);
  }
  // ---------------------------------------------------------------- the pit: walls, floor, the inclined deflector
  {
    const D = PIT.depth;
    const L = PIT.x1 - PIT.x0;
    const xm = (PIT.x0 + PIT.x1) / 2;
    const wall = (w, h, at, ry) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.pit);
      m.position.set(...at);
      m.rotation.y = ry;
      m.receiveShadow = true;
      root.add(m);
    };
    wall(L, D, [xm, -D / 2, PIT.z], Math.PI);
    wall(L, D, [xm, -D / 2, -PIT.z], 0);
    wall(2 * PIT.z, D, [PIT.x1, -D / 2, 0], -Math.PI / 2);
    // the open end slopes up to the steppe (the gas leaves this way)
    const ramp = new THREE.Mesh(new THREE.PlaneGeometry(2 * PIT.z, Math.hypot(80, D)), M.pit);
    ramp.position.set(PIT.x0 + 40, -D / 2, 0);
    ramp.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    ramp.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), Math.atan2(D, 80));
    root.add(ramp);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(L - 80, 2 * PIT.z).rotateX(-Math.PI / 2), M.pit);
    floor.position.set((PIT.x1 + PIT.x0 + 80) / 2, -D, 0);
    root.add(floor);
    // the deflector under the rocket: a concrete ramp turning the jets down the pit
    const dl = Math.hypot(46, 28);
    const def = new THREE.Mesh(new THREE.BoxGeometry(dl, 2, 30), M.concrete);
    def.position.set(-11, -28, 0);
    def.rotation.z = Math.atan2(28, 46);
    def.receiveShadow = true;
    root.add(def);
  }
  // ---------------------------------------------------------------- the launch platform over the pit edge
  const plat = new THREE.Group();
  plat.name = 'Launch platform (40 x 40 m, ~600 t)';
  root.add(plat);
  {
    const T = 7; // three storeys [E]
    const O = 5.5; // half the opening
    const H = 20;
    for (const [x0, x1, z0, z1] of [[-H, H, O, H], [-H, H, -H, -O], [-H, -O, -O, O], [O, H, -O, O]]) {
      const b = box(plat, [x1 - x0, T, z1 - z0], [(x0 + x1) / 2, -T / 2, (z0 + z1) / 2], M.deckSide);
      b.castShadow = true;
      b.receiveShadow = true;
      const top = box(plat, [x1 - x0, 0.06, z1 - z0], [(x0 + x1) / 2, -0.03, (z0 + z1) / 2], M.deck);
      top.receiveShadow = true;
    }
    // the bridge trusses showing on the faces over the pit, railings round the deck
    for (const z of [-H, H]) for (let i = 0; i <= 8; i++) beam(plat, [-H + i * 5, -T, z], [-H + (i + 1) * 5 > H ? H : -H + (i + 1) * 5, 0, z], 0.12, M.truss, 6);
    for (const [a, b] of [[[-H, 1.1, -H], [H, 1.1, -H]], [[-H, 1.1, H], [H, 1.1, H]], [[-H, 1.1, -H], [-H, 1.1, H]]]) beam(plat, a, b, 0.04, M.red, 6);
    for (let i = 0; i <= 16; i++) for (const z of [-H, H]) beam(plat, [-H + i * 2.5, 0, z], [-H + i * 2.5, 1.1, z], 0.03, M.red, 4);
    // four hollow concrete pylons: two down to the pit floor, two to the ground beyond the pit edge
    for (const [x, z] of [[-16, -16], [-16, 16], [8, -16], [8, 16]]) {
      const yb = -PIT.depth;
      const p = box(plat, [5, -T - yb, 5], [x, (yb - T) / 2, z], M.concrete);
      p.castShadow = true;
    }
    anchor('platform', plat, 14, 0.5, 18);
  }
  // ---------------------------------------------------------------- Tulpan: four support trusses on counterweights
  const supports = [];
  {
    const yHead = 18.6 + NOZ; // they bear on the strap-on noses just under the ball heads
    for (let b = 0; b < 4; b++) {
      const yaw = new THREE.Group();
      yaw.rotation.y = -b * 90 * (Math.PI / 180);
      root.add(yaw);
      const hinge = new THREE.Group();
      hinge.position.set(6.2, 0, 0);
      yaw.add(hinge);
      const rHead = soC(18.6) + soR(18.6) + 0.12;
      const head = [rHead - 6.2, yHead, 0];
      lattice(hinge, [0, 0.3, 0], [head[0] + 0.45, yHead - 0.8, 0], 0.9, M.truss, 0.07);
      // the support sector: a curved shoe on the strap-on's outer face
      const shoe = new THREE.Mesh(new THREE.CylinderGeometry(soR(18.6) + 0.18, soR(18.6) + 0.22, 0.9, 24, 1, true, 0.6, Math.PI - 1.2), M.shoe);
      shoe.position.set(soC(18.6) - 6.2, yHead - 0.2, 0);
      hinge.add(shoe);
      beam(hinge, [head[0] + 0.45, yHead - 0.8, 0], [head[0] + 0.1, yHead - 0.3, 0], 0.12, M.truss, 8);
      // the counterweight on its arm under the deck
      beam(hinge, [0, 0, 0], [2.2, -3.2, 0], 0.16, M.truss, 8);
      box(hinge, [1.8, 1.6, 2.2], [2.4, -3.6, 0], M.counter);
      box(yaw, [1.2, 0.8, 1.6], [6.2, -0.1, 0], M.deck);
      supports.push(hinge);
    }
    anchor('tulpan', supports[1], soC(18.6) - 6.2 + 0.5, yHead, 0.3);
  }
  // ---------------------------------------------------------------- two cable masts (they swing away at lift-off)
  const masts = [];
  {
    for (const az of [135, 315]) {
      const yaw = new THREE.Group();
      yaw.rotation.y = -az * (Math.PI / 180);
      root.add(yaw);
      const hinge = new THREE.Group();
      hinge.position.set(5.2, 0, 0);
      yaw.add(hinge);
      lattice(hinge, [0, 0, 0], [0, 9.5, 0], 0.6, M.truss, 0.05);
      // the cable arm across to the core's tail
      beam(hinge, [0, 9.0, 0], [-3.6, 3.0, 0], 0.05, M.cable, 6);
      beam(hinge, [-3.6, 3.0, 0], [-4.1, 2.6, 0], 0.09, M.counter, 8);
      masts.push(hinge);
    }
  }
  // ---------------------------------------------------------------- the erector's rail line, floodlight masts
  {
    for (const z of [-2.6, 2.6]) beam(root, [PIT.x1 + 8, 0.08, z], [1800, 0.08, z], 0.07, M.rail, 6);
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.12, 6.6), M.sleeper, 600);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 600; i++) {
      m4.makeTranslation(PIT.x1 + 10 + i * 1.2, 0.03, 0);
      sl.setMatrixAt(i, m4);
    }
    root.add(sl);
  }
  const lamps = [];
  const GLARE = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,246,225,1)');
    gr.addColorStop(0.12, 'rgba(255,240,210,0.75)');
    gr.addColorStop(0.4, 'rgba(255,225,180,0.16)');
    gr.addColorStop(1, 'rgba(255,220,170,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.SpriteMaterial({map: tex, color: new THREE.Color(1.25, 1.2, 1.1), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false});
  })();
  {
    for (const [x, z] of [[70, 80], [-40, 105], [95, -70], [-120, -95]]) {
      lattice(root, [x, 0, z], [x, 26, z], 1.1, M.truss, 0.07);
      const d = new THREE.Vector3(-x, 0, -z).normalize();
      const bank = new THREE.Group();
      bank.position.set(x, 27, z);
      bank.lookAt(0, 12, 0);
      root.add(bank);
      for (let i = 0; i < 6; i++) {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 16).rotateX(Math.PI / 2), M.lamp);
        l.position.set(((i % 3) - 1) * 0.85, Math.floor(i / 3) * 0.85 - 0.4, 0.15);
        bank.add(l);
      }
      box(bank, [2.8, 2.0, 0.3], [0, 0, -0.1], M.counter);
      // the glare as one soft sprite per bank, below the bloom threshold: six lamps a few pixels wide at 100 m fed
      // bloom an HDR spike whose size jumped with their sub-pixel coverage, frame to frame
      const glare = new THREE.Sprite(GLARE);
      glare.scale.set(7, 7, 1);
      glare.position.set(0, 0, 0.6);
      glare.userData.noAO = true;
      bank.add(glare);
      lamps.push({x, z, d});
    }
  }
  root.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && o.name !== 'steppe') {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const update = (f) => {
    // the supports leave their pockets as the strap-on noses rise and fall back (~17 s after ignition, over ~2.5 s)
    const k = THREE.MathUtils.smoothstep(f.t, 0.6, 3.4);
    for (const s of supports) s.rotation.z = -1.15 * k * k;
    const km = THREE.MathUtils.smoothstep(f.t, 0.0, 1.6);
    for (const m of masts) m.rotation.z = -0.55 * km;
  };
  return {root, update, M, anchors, lamps, supports};
}
