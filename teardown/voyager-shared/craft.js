// Voyager 1 built from code, in metres, against NASA's model (public/models/voyager-detail.glb, stills in
// teardown-out/ref) and the numbers in mission.js. Frame: +y is the high-gain antenna's boresight (toward Earth),
// +x the science boom, -x the RTG boom and the magnetometer boom, +z the bus face that carries the golden record.
// update(s) poses it from the mission state: the booms out in the first hours, the propulsion module falling away,
// the scan platform's two axes, the thrusters' puffs; plus the display state (section, explode, isolate).
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {V} from './mission.js';
import {finish} from '../../scripts/crafts/finish.mjs';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const UP = new V3(0, 1, 0);

// ------------------------------------------------------------ layout (metres)
export const L = {
  busR: V.busFlat / 2 / Math.cos(Math.PI / 10), // circumradius of the decagon
  busTop: V.busH / 2,
  busBot: -V.busH / 2,
  dishY: 0.62, // vertex of the paraboloid
  dishF: 1.67, // focal length: 0.50 m deep at the rim
  subY: 1.86,
  tankY: -0.12,
  rtgRoot: new V3(-L0(), -0.05, 0),
  rtgX: [-2.78, -3.41, -4.04], // RTG centres along the boom
  sciRoot: new V3(L0(), 0.08, 0),
  scan: new V3(3.15, 0.72, 0), // scan platform's azimuth joint
  magRoot: new V3(-0.98, 0.22, 0.0),
  magDir: new V3(-Math.cos(35 * D2R), Math.sin(35 * D2R), 0).normalize(),
  magCan: 0.62, // canister length
  whipRoot: new V3(-0.55, -0.26, 0),
  whipDir: [new V3(-0.25, -0.66, 0.7).normalize(), new V3(-0.25, -0.66, -0.7).normalize()],
};
function L0() {
  return V.busFlat / 2 / Math.cos(Math.PI / 10);
}
export const dishYAt = (r) => L.dishY + (r * r) / (4 * L.dishF);
export const RIM_Y = dishYAt(V.hgaD / 2);

// ------------------------------------------------------------ materials
const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});
export function makeMaterials() {
  return {
    white: std('#f2f1ec', 0.62),
    dishBack: std('#c9ccce', 0.55, 0.15),
    mli: std('#2a2c30', 0.62),
    mliQuilt: std('#34363b', 0.7),
    gold: std('#c89530', 0.42, 0.75, {envMapIntensity: 0.6}),
    louver: std('#c9cdd1', 0.34, 0.9, {envMapIntensity: 0.5}),
    alu: std('#b5bac0', 0.45, 0.7, {envMapIntensity: 0.55}),
    dark: std('#3b3e43', 0.5, 0.35),
    rtg: std('#4b4e53', 0.52, 0.45, {envMapIntensity: 0.5}),
    glass: std('#e8e1cf', 0.72, 0.0), // fibreglass lattice
    mast: std('#9a7f4e', 0.6, 0.0), // the Astromast's fibreglass longerons, amber-tan, dark enough to read on the pale studio
    ti: std('#a7a29a', 0.4, 0.8, {envMapIntensity: 0.55}),
    hydrazine: std('#9fc3d6', 0.25, 0.0, {transparent: true, opacity: 0.85}),
    pcb: std('#3d6b52', 0.6, 0.1),
    pu: std('#ff7a2a', 0.5, 0.0, {emissive: new THREE.Color('#ff5a12'), emissiveIntensity: 0.85}),
    tc: std('#8a6d52', 0.55, 0.3), // unicouples
    record: std('#d9a640', 0.3, 0.9, {envMapIntensity: 0.7}),
    cover: std('#c7c9c4', 0.38, 0.85, {envMapIntensity: 0.55}),
    nozzle: std('#7b7f86', 0.4, 0.8),
    motor: std('#8d9096', 0.5, 0.5),
    plume: new THREE.MeshBasicMaterial({color: '#e9f4ff', transparent: true, opacity: 0, depthWrite: false}),
    flame: new THREE.MeshBasicMaterial({color: '#ffb066', transparent: true, opacity: 0, depthWrite: false}),
    cut: std('#e3562a', 0.6, 0.0, {side: THREE.DoubleSide}),
  };
}

// ------------------------------------------------------------ helpers
const Y = new V3(0, 1, 0);
const q = new THREE.Quaternion();
const m4 = new THREE.Matrix4();
/** matrix of a unit cylinder (radius 1, height 1, along y) stretched from a to b with radius r */
function rodMatrix(a, b, r, out = new THREE.Matrix4()) {
  const d = new V3().subVectors(b, a);
  const l = d.length();
  q.setFromUnitVectors(Y, d.clone().normalize());
  return out.compose(a.clone().add(b).multiplyScalar(0.5), q, new V3(r, l, r));
}
const ROD = new THREE.CylinderGeometry(1, 1, 1, 8, 1);
/** many rods in one InstancedMesh */
function rods(list, mat) {
  const im = new THREE.InstancedMesh(ROD, mat, Math.max(1, list.length));
  list.forEach(([a, b, r], i) => im.setMatrixAt(i, rodMatrix(a, b, r)));
  im.count = list.length;
  im.castShadow = true;
  im.receiveShadow = true;
  return im;
}
function mesh(geo, mat, f) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (f) f(m);
  return m;
}
const lathe = (prof, seg = 64) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
/** a triangular truss along +x from 0 to len: three longerons, battens, diagonals */
function trussList(len, w, bay, r = 0.008, rl = 0.012) {
  const out = [];
  const n = Math.max(1, Math.round(len / bay));
  const corner = (k) => {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
    return [0, Math.sin(a) * w * 0.577, Math.cos(a) * w * 0.577];
  };
  const P = (x, k) => {
    const c = corner(k);
    return new V3(x, c[1], c[2]);
  };
  for (let k = 0; k < 3; k++) out.push([P(0, k), P(len, k), rl]);
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * len;
    for (let k = 0; k < 3; k++) out.push([P(x, k), P(x, (k + 1) % 3), r]);
    if (i < n) {
      const x1 = ((i + 1) / n) * len;
      for (let k = 0; k < 3; k++) out.push([P(x, k), P(x1, (k + 1) % 3), r * 0.8]);
    }
  }
  return out;
}

// ------------------------------------------------------------ the build
export function buildCraft() {
  const M = makeMaterials();
  const root = new THREE.Group();
  const parts = {}; // subsystem groups, for isolate / explode
  const anchors = {}; // label points, riding the parts they name
  const anchor = (k, parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchors[k] = o;
  };
  const clipMats = []; // materials the section cuts
  const section = new THREE.Plane(new V3(0, 0, -1), 0);
  const group = (k) => {
    const g = new THREE.Group();
    g.name = k;
    root.add(g);
    parts[k] = g;
    return g;
  };
  // the section cuts a clone of a material, so the uncut parts keep theirs
  const cutMat = (m) => {
    const c = m.clone();
    c.clippingPlanes = [];
    c.side = THREE.DoubleSide;
    clipMats.push(c);
    return c;
  };

  // ============================================================ BUS: ten bays round a hydrazine tank
  const bus = group('bus');
  {
    const R = L.busR;
    const H = V.busH;
    const shell = cutMat(M.mli);
    const quilt = cutMat(M.mliQuilt);
    const frame = cutMat(M.alu);
    const louv = cutMat(M.louver);
    const goldC = cutMat(M.gold);
    // top and bottom decks (decagon rings with a central hole for the tank)
    const ring = (rIn, rOut, y, th, mat) => {
      const sh = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
        const p = [Math.cos(a) * rOut, Math.sin(a) * rOut];
        i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]);
      }
      sh.closePath();
      if (rIn > 0) {
        const h = new THREE.Path();
        h.absarc(0, 0, rIn, 0, Math.PI * 2, true);
        sh.holes.push(h);
      }
      const g = new THREE.ExtrudeGeometry(sh, {depth: th, bevelEnabled: false, curveSegments: 32});
      g.rotateX(-Math.PI / 2);
      g.translate(0, y, 0);
      return mesh(g, mat);
    };
    bus.add(ring(0.38, R, L.busTop - 0.025, 0.025, frame));
    bus.add(ring(0.38, R, L.busBot, 0.025, frame));
    // the ten bays: each a box from the inner wall to the outer face, the outer face dressed
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2; // flat i faces angle a (a = 90 deg is +z)
      const ang = a + Math.PI / 2;
      const nx = Math.cos(ang);
      const nz = Math.sin(ang);
      const flat = V.busFlat / 2;
      const wid = 2 * flat * Math.tan(Math.PI / 10) * 0.97;
      const bay = new THREE.Group();
      bay.position.set(0, 0, 0);
      bay.rotation.y = -ang + Math.PI / 2;
      // inner wall to outer face
      bay.add(mesh(new THREE.BoxGeometry(wid, H - 0.05, 0.012), frame, (m) => m.position.set(0, 0, flat * 0.52)));
      bay.add(mesh(new THREE.BoxGeometry(0.012, H - 0.05, flat * 0.48), frame, (m) => m.position.set(wid / 2 - 0.006, 0, flat * 0.76)));
      // outer face: a blanket, louvres on four of them, the golden record's face plain
      const kind = i === 0 ? 'record' : [2, 4, 7, 9].includes(i) ? 'louver' : i === 5 ? 'gold' : 'quilt';
      const face = new THREE.Group();
      face.position.set(0, 0, flat);
      bay.add(face);
      face.add(mesh(new RoundedBoxGeometry(wid, H - 0.03, 0.03, 2, 0.01), kind === 'gold' ? goldC : shell));
      if (kind === 'louver') {
        face.add(mesh(new THREE.BoxGeometry(wid * 0.78, H * 0.72, 0.012), frame, (m) => m.position.set(0, 0, 0.018)));
        for (let k = 0; k < 8; k++)
          face.add(mesh(new THREE.BoxGeometry(wid * 0.09, H * 0.66, 0.006), louv, (m) => {
            m.position.set(-wid * 0.35 + k * wid * 0.1, 0, 0.028);
            m.rotation.y = 0.5;
          }));
      } else if (kind === 'quilt') {
        for (let k = 0; k < 3; k++) face.add(mesh(new THREE.BoxGeometry(wid * 0.9, 0.004, 0.006), quilt, (m) => m.position.set(0, -H * 0.3 + k * H * 0.3, 0.018)));
      }
      // electronics inside: card stacks and a harness, seen when the section opens it
      const box = (w, h, d, x, y, z, mat) => bay.add(mesh(new THREE.BoxGeometry(w, h, d), mat, (m) => m.position.set(x, y, z)));
      box(wid * 0.7, H * 0.32, flat * 0.3, 0, -H * 0.2, flat * 0.74, cutMat(M.pcb));
      box(wid * 0.55, H * 0.26, flat * 0.26, 0.02, H * 0.15, flat * 0.72, i % 2 ? frame : cutMat(M.dark));
      for (let k = 0; k < 5; k++) box(wid * 0.6, 0.004, flat * 0.24, 0, -H * 0.02 + k * 0.012, flat * 0.74, goldC);
      bus.add(bay);
    }
    // corner posts
    const posts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
      posts.push([new V3(Math.cos(a) * R, L.busBot, Math.sin(a) * R), new V3(Math.cos(a) * R, L.busTop, Math.sin(a) * R), 0.016]);
    }
    bus.add(rods(posts, frame));
    // hydrazine tank: titanium sphere, the fuel inside at its level
    const tank = new THREE.Group();
    tank.name = 'tank';
    tank.position.set(0, L.tankY, 0);
    tank.add(mesh(new THREE.SphereGeometry(V.tankD / 2, 48, 32), cutMat(M.ti)));
    tank.add(mesh(new THREE.SphereGeometry(V.tankD / 2 - 0.02, 40, 24, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), M.hydrazine));
    tank.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 40), frame, (m) => m.position.set(0, 0.02, 0)));
    bus.add(tank);
    anchor('tank', tank, 0.0, -0.3, 0.12);
    anchor('bus', bus, 0.55, -0.05, 0.75);
    // adapter truss under the bus, where the propulsion module attached
    const ad = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const b = ((i + 1) / 8) * Math.PI * 2;
      ad.push([new V3(Math.cos(a) * 0.78, L.busBot, Math.sin(a) * 0.78), new V3(Math.cos(a + 0.4) * 0.48, L.busBot - 0.3, Math.sin(a + 0.4) * 0.48), 0.014]);
      ad.push([new V3(Math.cos(a + 0.4) * 0.48, L.busBot - 0.3, Math.sin(a + 0.4) * 0.48), new V3(Math.cos(b + 0.4) * 0.48, L.busBot - 0.3, Math.sin(b + 0.4) * 0.48), 0.014]);
    }
    bus.add(rods(ad, M.alu));
    // the 16 thrusters: four aft-facing TCM nozzles, twelve attitude jets in clusters at the bus edge
    const nozzles = [];
    const nz = new THREE.CylinderGeometry(0.012, 0.03, 0.07, 14, 1, true);
    const addNoz = (pos, dir) => {
      const n = mesh(nz, M.nozzle);
      n.position.copy(pos);
      n.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir.clone().normalize());
      bus.add(n);
      const p = mesh(new THREE.ConeGeometry(0.06, 0.45, 16, 1, true), M.plume, (m) => {
        m.castShadow = false;
        m.receiveShadow = false;
      });
      p.geometry.translate(0, -0.26, 0);
      p.geometry.rotateX(Math.PI);
      p.position.copy(pos);
      p.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir.clone().normalize());
      p.scale.setScalar(0.001);
      bus.add(p);
      nozzles.push({pos, dir, plume: p});
    };
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addNoz(new V3(Math.cos(a) * 0.66, L.busBot - 0.02, Math.sin(a) * 0.66), new V3(0, -1, 0));
    }
    for (const a of [0.5, 2.6, 4.7]) {
      const c = new V3(Math.cos(a) * (R + 0.04), L.busBot + 0.06, Math.sin(a) * (R + 0.04));
      const t = new V3(-Math.sin(a), 0, Math.cos(a));
      addNoz(c.clone().addScaledVector(t, 0.05), t);
      addNoz(c.clone().addScaledVector(t, -0.05), t.clone().negate());
      addNoz(c.clone().add(new V3(0, 0.08, 0)), new V3(0, 1, 0));
      addNoz(c.clone().add(new V3(0, -0.06, 0)), new V3(0, -1, 0));
    }
    bus.userData.nozzles = nozzles;
    // the Sun sensor peeking over the dish rim's shadow and the star tracker (Canopus)
    bus.add(mesh(new THREE.BoxGeometry(0.12, 0.1, 0.14), M.dark, (m) => m.position.set(0.25, L.busTop + 0.05, -0.62)));
    bus.add(mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.16, 16), M.alu, (m) => {
      m.position.set(0.25, L.busTop + 0.12, -0.62);
      m.rotation.x = 0.5;
    }));
  }

  // ============================================================ HIGH-GAIN ANTENNA
  const hga = group('hga');
  {
    const N = 40;
    const R = V.hgaD / 2;
    const front = [];
    const back = [];
    for (let i = 0; i <= N; i++) {
      const r = 0.06 + (i / N) * (R - 0.06);
      front.push([r, dishYAt(r)]);
      back.push([r, dishYAt(r) - 0.035 - 0.03 * (1 - i / N)]);
    }
    // the reflector: concave face white, the back grey; a rim band between them
    const dishFront = mesh(lathe(front, 96), M.white);
    dishFront.material = M.white.clone();
    dishFront.material.side = THREE.BackSide; // the lathe's normals point out of the bowl; the inside is the face
    hga.add(dishFront);
    hga.add(mesh(lathe(back, 96), M.dishBack));
    hga.add(mesh(new THREE.TorusGeometry(R, 0.022, 8, 120), M.dishBack, (m) => {
      m.rotation.x = Math.PI / 2;
      m.position.y = RIM_Y - 0.015;
    }));
    // back ribs: twelve radial beams under the bowl
    const ribs = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const pts = [0.35, 0.9, 1.4, R - 0.05].map((r) => new V3(Math.cos(a) * r, dishYAt(r) - 0.08, Math.sin(a) * r));
      for (let k = 0; k < pts.length - 1; k++) ribs.push([pts[k], pts[k + 1], 0.018]);
    }
    hga.add(rods(ribs, M.alu));
    // the support: a cone of struts from the bus deck to the hub ring
    const sup = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const b = a + Math.PI / 5;
      sup.push([new V3(Math.cos(a) * 0.7, L.busTop, Math.sin(a) * 0.7), new V3(Math.cos(b) * 0.34, dishYAt(0.34) - 0.06, Math.sin(b) * 0.34), 0.016]);
      sup.push([new V3(Math.cos(a) * 0.7, L.busTop, Math.sin(a) * 0.7), new V3(Math.cos(a - Math.PI / 5) * 0.34, dishYAt(0.34) - 0.06, Math.sin(a - Math.PI / 5) * 0.34), 0.016]);
    }
    hga.add(rods(sup, M.alu));
    hga.add(mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 40), M.alu, (m) => (m.position.y = dishYAt(0.34) - 0.05)));
    // the feed horn (X and S band) up the axis, the subreflector on a tripod, the low-gain antenna on top of it
    hga.add(mesh(lathe([[0.07, L.dishY - 0.02], [0.1, L.dishY + 0.12], [0.13, L.dishY + 0.42], [0.1, L.dishY + 0.43]], 32), M.white));
    hga.add(mesh(lathe([[0.001, L.subY + 0.03], [0.12, L.subY + 0.01], [0.26, L.subY - 0.05], [0.27, L.subY - 0.03], [0.001, L.subY + 0.06]], 48), M.alu));
    const tri = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      tri.push([new V3(Math.cos(a) * 1.05, dishYAt(1.05) + 0.01, Math.sin(a) * 1.05), new V3(Math.cos(a) * 0.2, L.subY - 0.03, Math.sin(a) * 0.2), 0.013]);
    }
    hga.add(rods(tri, M.dark));
    anchor('hga', hga, -0.9, dishYAt(1.6) + 0.02, 1.35);
    anchor('sub', hga, 0, L.subY + 0.2, 0);
    hga.add(mesh(lathe([[0.001, L.subY + 0.32], [0.05, L.subY + 0.28], [0.1, L.subY + 0.13], [0.06, L.subY + 0.06]], 32), M.white));
  }

  // ============================================================ RTG BOOM: three MHW-RTGs end to end
  const rtg = group('rtg');
  const rtgHinge = new THREE.Group();
  rtgHinge.position.copy(L.rtgRoot);
  rtg.add(rtgHinge);
  const glow = []; // the 72 plutonium spheres, for the section and the pulse
  {
    const x0 = 0;
    const xEnd = L.rtgX[0] + V.rtgL / 2 - L.rtgRoot.x; // local: boom runs along -x
    rtgHinge.add(rods(trussList(Math.abs(xEnd) + 0.05, 0.22, 0.28).map(([a, b, r]) => [a.clone().setX(-a.x), b.clone().setX(-b.x), r]), M.alu));
    void x0;
    const body = cutMat(M.rtg);
    const fins = cutMat(M.rtg);
    for (const cx of L.rtgX) {
      const g = new THREE.Group();
      g.position.set(cx - L.rtgRoot.x, 0, 0);
      g.rotation.z = Math.PI / 2; // the RTG's axis along the boom
      // the beryllium-and-aluminium case with its six fins
      g.add(mesh(new THREE.CylinderGeometry(V.rtgD / 2, V.rtgD / 2, V.rtgL - 0.06, 36), body));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const span = (V.rtgFin - V.rtgD) / 2;
        g.add(mesh(new THREE.BoxGeometry(span, V.rtgL - 0.1, 0.012), fins, (m) => {
          m.position.set(Math.cos(a) * (V.rtgD / 2 + span / 2), 0, Math.sin(a) * (V.rtgD / 2 + span / 2));
          m.rotation.y = -a;
        }));
      }
      for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(V.rtgD / 2 + 0.02, V.rtgD / 2 + 0.02, 0.03, 36), M.alu, (m) => (m.position.y = s * (V.rtgL / 2 - 0.02))));
      // inside: the heat source, 24 spheres in eight layers of three, inside a ring of SiGe unicouples
      const hs = new THREE.Group();
      hs.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, V.rtgL - 0.14, 24, 1, true), cutMat(M.ti)));
      for (let layer = 0; layer < 8; layer++)
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2 + layer * 0.5;
          const s = mesh(new THREE.SphereGeometry(0.0185, 16, 12), M.pu, (m) => m.position.set(Math.cos(a) * 0.045, -0.2 + layer * 0.057, Math.sin(a) * 0.045));
          hs.add(s);
          glow.push(s);
        }
      const tcs = [];
      for (let k = 0; k < 24; k++)
        for (let j = 0; j < 6; j++) {
          const a = (k / 24) * Math.PI * 2;
          tcs.push([new V3(Math.cos(a) * 0.12, -0.22 + j * 0.088, Math.sin(a) * 0.12), new V3(Math.cos(a) * 0.17, -0.22 + j * 0.088, Math.sin(a) * 0.17), 0.009]);
        }
      hs.add(rods(tcs, M.tc));
      g.add(hs);
      rtgHinge.add(g);
      if (cx === L.rtgX[1]) anchor('rtg', g, 0, 0, V.rtgFin / 2);
    }
  }

  // ============================================================ SCIENCE BOOM and the scan platform
  const sci = group('sci');
  const sciHinge = new THREE.Group();
  sciHinge.position.copy(L.sciRoot);
  sci.add(sciHinge);
  const scanAz = new THREE.Group();
  const scanEl = new THREE.Group();
  {
    const to = L.scan.clone().sub(L.sciRoot);
    const len = to.length();
    const tilt = Math.atan2(to.y, to.x);
    const boom = new THREE.Group();
    boom.rotation.z = tilt;
    sciHinge.add(boom);
    boom.add(rods(trussList(len - 0.25, 0.24, 0.3), M.alu));
    anchor('sciboom', boom, 0.55, 0.36, 0);
    // fields-and-particles instruments along the boom
    // CRS: a box with its telescopes; LECP: a drum with a stepping motor; PLS: the Faraday cups
    boom.add(mesh(new RoundedBoxGeometry(0.34, 0.24, 0.3, 2, 0.02), M.mli, (m) => m.position.set(0.55, 0.22, 0)));
    for (let k = 0; k < 4; k++) boom.add(mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 14), M.gold, (m) => m.position.set(0.44 + k * 0.075, 0.37, 0.05)));
    boom.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 24), M.gold, (m) => {
      m.position.set(1.05, -0.2, 0);
    }));
    boom.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 16), M.dark, (m) => m.position.set(1.05, -0.36, 0)));
    for (let k = 0; k < 4; k++)
      boom.add(mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.1, 18, 1, true), M.alu, (m) => {
        m.position.set(1.48, 0.2 + (k % 2) * 0.03, -0.08 + k * 0.05);
        m.rotation.z = -0.4 + k * 0.25;
      }));
    // the platform: an azimuth joint at the boom's end, an elevation joint, the optical bench
    scanAz.position.set(len, 0, 0);
    boom.add(scanAz);
    scanAz.rotation.z = -tilt;
    scanAz.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 24), M.alu));
    scanEl.position.set(0, 0.16, 0);
    scanAz.add(scanEl);
    const bench = new THREE.Group();
    scanEl.add(bench);
    anchor('scan', bench, 0.3, 0.3, 0.12);
    bench.add(mesh(new RoundedBoxGeometry(0.42, 0.18, 0.5, 2, 0.02), M.mli, (m) => m.position.set(0, 0.08, 0)));
    // the narrow-angle camera (a long tube), the wide-angle (short), IRIS (the big 0.5 m telescope), UVS, PPS
    bench.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.95, 28), M.mli, (m) => {
      m.rotation.z = Math.PI / 2;
      m.position.set(0.05, 0.27, 0.12);
    }));
    bench.add(mesh(new THREE.CylinderGeometry(0.103, 0.103, 0.05, 28), M.gold, (m) => {
      m.rotation.z = Math.PI / 2;
      m.position.set(0.5, 0.27, 0.12);
    }));
    bench.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.45, 24), M.mli, (m) => {
      m.rotation.z = Math.PI / 2;
      m.position.set(0.02, 0.24, -0.1);
    }));
    bench.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.42, 36), M.gold, (m) => {
      m.rotation.z = Math.PI / 2;
      m.position.set(0.0, -0.18, 0.0);
    }));
    bench.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.02, 36), M.dark, (m) => {
      m.rotation.z = Math.PI / 2;
      m.position.set(0.22, -0.18, 0.0);
    }));
    bench.add(mesh(new THREE.BoxGeometry(0.4, 0.12, 0.14), M.alu, (m) => m.position.set(0.0, 0.13, -0.3)));
    bench.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 18), M.dark, (m) => {
      m.rotation.z = Math.PI / 2;
      m.position.set(0.05, 0.02, 0.32);
    }));
  }

  // ============================================================ MAGNETOMETER BOOM: a 13 m Astromast out of its canister
  const mag = group('mag');
  const magAxis = new THREE.Group();
  magAxis.position.copy(L.magRoot);
  magAxis.quaternion.setFromUnitVectors(new V3(1, 0, 0), L.magDir);
  mag.add(magAxis);
  const lattice = rods(trussList(V.magBoom, 0.23, 0.23, 0.014, 0.024), M.mast);
  const latticeFull = lattice.count;
  magAxis.add(lattice);
  magAxis.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, L.magCan, 32), M.mli, (m) => {
    m.rotation.z = -Math.PI / 2;
    m.position.x = -L.magCan / 2 + 0.1;
  }));
  magAxis.add(mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.05, 32), M.gold, (m) => {
    m.rotation.z = -Math.PI / 2;
    m.position.x = 0.1;
  }));
  // the canister's saddle down to the bus deck
  mag.add(rods([[L.magRoot.clone().add(new V3(-0.1, -0.12, 0.12)), new V3(-0.7, L.busTop, 0.3), 0.016], [L.magRoot.clone().add(new V3(-0.1, -0.12, -0.12)), new V3(-0.7, L.busTop, -0.3), 0.016]], M.alu));
  anchor('mag', magAxis, 4.0, 0, 0);
  const magTip = mesh(new RoundedBoxGeometry(0.16, 0.16, 0.16, 2, 0.02), M.mli);
  const magMid = mesh(new RoundedBoxGeometry(0.13, 0.13, 0.13, 2, 0.02), M.mli);
  magAxis.add(magTip, magMid);

  // ============================================================ PRA / PWS: two 10 m whips
  const pra = group('pra');
  pra.add(mesh(new RoundedBoxGeometry(0.22, 0.12, 0.3, 2, 0.02), M.mli, (m) => m.position.copy(L.whipRoot).add(new V3(0, -0.02, 0))));
  anchor('whip', pra, ...L.whipRoot.clone().addScaledVector(L.whipDir[0], 2.2).toArray());
  const whips = L.whipDir.map((d) => {
    const w = mesh(new THREE.CylinderGeometry(0.006, 0.012, 1, 6), M.alu);
    w.userData.dir = d;
    pra.add(w);
    return w;
  });

  // ============================================================ GOLDEN RECORD on the +z face
  const record = group('record');
  const recGroup = new THREE.Group();
  recGroup.position.set(0, 0.0, V.busFlat / 2 + 0.035);
  record.add(recGroup);
  anchor('record', recGroup, 0, 0.1, 0.03);
  // the gold face: grooves, the label ring, the spindle hole
  const recFace = M.record.clone();
  {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#d9a640';
    g.fillRect(0, 0, 512, 512);
    for (let r = 90; r < 254; r += 2.2) {
      g.strokeStyle = `rgba(120,80,20,${0.12 + 0.1 * Math.sin(r * 0.7)})`;
      g.beginPath();
      g.arc(256, 256, r, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#c99630';
    g.beginPath();
    g.arc(256, 256, 80, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#3a2a10';
    g.beginPath();
    g.arc(256, 256, 7, 0, Math.PI * 2);
    g.fill();
    recFace.map = new THREE.CanvasTexture(c);
    recFace.map.colorSpace = THREE.SRGBColorSpace;
    recFace.color.set('#ffffff');
  }
  const recDisc = mesh(new THREE.CylinderGeometry(V.record / 2, V.record / 2, 0.006, 64), [M.record, recFace, M.record], (m) => (m.rotation.x = Math.PI / 2));
  recGroup.add(recDisc);
  // the aluminium cover with its engraved instructions (a canvas texture)
  const coverTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#c4c6c1';
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = '#6d6f6b';
    g.lineWidth = 3;
    // the record and its stylus, top left
    g.beginPath();
    g.arc(150, 150, 82, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(150, 150, 14, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(232, 150);
    g.lineTo(150, 118);
    g.stroke();
    // the record seen edge on, top right
    g.strokeRect(310, 140, 150, 10);
    // the pulsar map, bottom left: lines from one point
    g.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const a = i * 0.47 + 0.2;
      const l = 40 + ((i * 37) % 70);
      g.beginPath();
      g.moveTo(150, 360);
      g.lineTo(150 + Math.cos(a) * l, 360 + Math.sin(a) * l);
      g.stroke();
    }
    // hydrogen, bottom right
    g.beginPath();
    g.arc(340, 380, 16, 0, Math.PI * 2);
    g.arc(410, 380, 16, 0, Math.PI * 2);
    g.stroke();
    // the waveform boxes, middle right
    for (let k = 0; k < 3; k++) g.strokeRect(300 + k * 55, 220, 45, 60);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  })();
  const coverMat = M.cover.clone();
  coverMat.map = coverTex;
  coverMat.transparent = true;
  const cover = mesh(new THREE.CylinderGeometry(V.record / 2 + 0.006, V.record / 2 + 0.006, 0.008, 64), [M.cover, coverMat, M.cover], (m) => {
    m.rotation.x = Math.PI / 2;
    m.position.z = 0.012;
  });
  recGroup.add(cover);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    recGroup.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 8), M.alu, (m) => {
      m.rotation.x = Math.PI / 2;
      m.position.set(Math.cos(a) * 0.168, Math.sin(a) * 0.168, -0.01);
    }));
  }

  // ============================================================ PROPULSION MODULE (gone an hour after launch)
  const prop = new THREE.Group();
  prop.name = 'prop';
  root.add(prop);
  {
    const top = L.busBot - 0.3;
    prop.add(rods(Array.from({length: 8}, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      return [new V3(Math.cos(a) * 0.48, top, Math.sin(a) * 0.48), new V3(Math.cos(a + 0.3) * 0.8, top - 0.45, Math.sin(a + 0.3) * 0.8), 0.02];
    }), M.alu));
    prop.add(mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 40), M.alu, (m) => (m.position.y = top - 0.48)));
    prop.add(mesh(lathe([[0.001, top - 0.5], [0.4, top - 0.52], [0.46, top - 0.75], [0.46, top - 1.3], [0.38, top - 1.55], [0.18, top - 1.68], [0.001, top - 1.7]], 48), M.motor));
    prop.add(mesh(lathe([[0.1, top - 1.62], [0.16, top - 1.8], [0.3, top - 2.15], [0.33, top - 2.18]], 40), M.nozzle, (m) => (m.material = M.nozzle.clone())));
    const fl = mesh(new THREE.ConeGeometry(0.3, 1.8, 24, 1, true), M.flame, (m) => {
      m.castShadow = false;
      m.position.y = top - 3.1;
      m.rotation.x = Math.PI;
    });
    prop.add(fl);
    prop.userData.flame = fl;
  }

  // ============================================================ the radio beam: rings leaving the dish
  const waves = new THREE.Group();
  root.add(waves);
  const waveMat = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.MeshBasicMaterial({color: '#e3562a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide});
    waveMat.push(m);
    const r = new THREE.Mesh(new THREE.RingGeometry(1.74, 1.8, 96), m);
    r.rotation.x = -Math.PI / 2;
    waves.add(r);
  }

  // ------------------------------------------------------------ the materials of each subsystem, for the ghosting
  for (const [k, g] of Object.entries(parts)) {
    const set = new Map();
    g.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const own = mats.map((m) => {
        if (m === M.plume || m === M.flame) return m;
        if (!set.has(m)) {
          const c = m.clone();
          c.userData.base = {opacity: m.opacity, transparent: m.transparent};
          if (clipMats.includes(m)) clipMats.push(c);
          set.set(m, c);
        }
        return set.get(m);
      });
      o.material = Array.isArray(o.material) ? own : own[0];
    });
    g.userData.mats = [...set.values()];
  }

  // explode directions (metres at explode = 1)
  const EXPLODE = {hga: new V3(0, 1.5, 0), bus: new V3(0, 0, 0), rtg: new V3(-1.3, -0.2, 0), sci: new V3(1.1, 0.1, 0), mag: L.magDir.clone().multiplyScalar(1.1), pra: new V3(-0.3, -1.0, 0), record: new V3(0, 0, 1.1)};
  const tankObj = parts.bus.getObjectByName('tank');
  const bays = parts.bus.children.filter((c) => c.isGroup && c !== tankObj);

  // ------------------------------------------------------------ pose
  const tmp = new V3();
  /**
   * s: {deploy: {module, rtg, sci, mag, whip, scan}, scan: [az, el], hours, puff (0..1 per thruster from the film clock),
   *     burn (0..1), section (0..1), explode (0..1), focus (subsystem key or null), focusK (0..1), wave (0..1), waveT}
   */
  function update(s) {
    const d = s.deploy;
    // booms: folded down along the propulsion module at launch, swung out about their hinges
    rtgHinge.rotation.z = (1 - d.rtg) * (88 * D2R);
    sciHinge.rotation.z = -(1 - d.sci) * (86 * D2R);
    // the Astromast: bays appear out of the canister; the sensors ride the tip and the 7 m mark
    const ext = Math.max(0.0001, d.mag);
    lattice.count = Math.max(0, Math.round(latticeFull * ext));
    lattice.visible = lattice.count > 3;
    magTip.position.set(V.magBoom * ext + 0.08, 0, 0);
    magMid.position.set(Math.min(V.magBoom * ext, 7.0) - 0.02, 0, 0);
    magMid.visible = d.mag * V.magBoom > 7;
    anchors.mag.position.x = Math.max(0.3, Math.min(4.0, 0.45 * V.magBoom * ext)); // the label rides the mast as it grows
    // whips
    for (const w of whips) {
      const lw = Math.max(0.02, V.whip * d.whip);
      tmp.copy(L.whipRoot).addScaledVector(w.userData.dir, lw / 2);
      w.position.copy(tmp);
      w.quaternion.setFromUnitVectors(UP, w.userData.dir);
      w.scale.set(1, lw, 1);
    }
    // scan platform
    scanAz.rotation.y = (s.scan[0] - 180) * D2R * d.scan;
    scanEl.rotation.z = s.scan[1] * D2R * d.scan;
    // the propulsion module falls away and tumbles slowly
    const sep = d.module;
    prop.visible = sep < 0.999;
    prop.position.set(0, -sep * 3.2, 0);
    prop.rotation.set(sep * 0.25, 0, sep * 0.18);
    prop.userData.flame.material.opacity = (s.burn ?? 0) * 0.55;
    prop.userData.flame.scale.set(1, 0.85 + 0.15 * (s.burn ?? 0), 1);
    // thruster puffs
    const nz = parts.bus.userData.nozzles;
    nz.forEach((n, i) => {
      const p = s.puff ? s.puff(i) : 0;
      n.plume.visible = p > 0.01;
      n.plume.scale.setScalar(Math.max(0.001, p));
      n.plume.material.opacity = 0.55 * p;
    });
    // explode
    const ex = s.explode ?? 0;
    for (const [k, g] of Object.entries(parts)) g.position.copy(EXPLODE[k]).multiplyScalar(ex);
    tankObj.position.set(0, L.tankY - 0.95 * ex, 0);
    bays.forEach((b, i) => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      b.position.set(Math.cos(a) * 0.32 * ex, 0, Math.sin(a) * 0.32 * ex);
    });
    recGroup.position.set(0, 0, V.busFlat / 2 + 0.035);
    // the cover lifts off the record: out and up, so the gold shows
    const open = Math.max(ex, s.recordOpen ?? 0);
    recDisc.position.z = -0.012;
    cover.position.set(0, 0.36 * open, 0.012 + 0.16 * open);
    cover.rotation.set(Math.PI / 2 - 0.35 * open, 0, 0);
    // section: a plane through the bus and the RTGs, the near half (+z) cut away
    const sec = s.section ?? 0;
    section.constant = sec > 0.001 ? 1.4 - sec * 1.4 : 1e6;
    for (const m of clipMats) m.clippingPlanes = sec > 0.001 ? [section] : [];
    // Pu glow: a slow breath, brighter in section
    M.pu.emissiveIntensity = 0.55 + 0.3 * sec;
    // isolate: everything but the focused subsystem fades to a ghost
    const fk = s.focusK ?? 0;
    for (const [k, g] of Object.entries(parts)) {
      // the record keeps its bus solid: it is mounted on it
      const ghost = s.focus && s.focus !== k && !(s.focus === 'record' && k === 'bus') ? fk : 0;
      for (const m of g.userData.mats) {
        const b = m.userData.base;
        if (ghost > 0.001) {
          m.transparent = true;
          m.opacity = b.opacity * (1 - 0.88 * ghost);
          m.depthWrite = ghost < 0.5;
        } else {
          m.transparent = b.transparent;
          m.opacity = b.opacity;
          m.depthWrite = true;
        }
      }
      g.traverse((o) => {
        if (o.isMesh) o.castShadow = !(s.focus && s.focus !== k && fk > 0.5);
      });
    }
    // radio waves: rings climbing the boresight
    const wv = s.wave ?? 0;
    waves.visible = wv > 0.01;
    waves.position.copy(parts.hga.position);
    waveMat.forEach((m, i) => {
      const u = ((s.waveT ?? 0) * 0.45 + i / waveMat.length) % 1;
      const r = waves.children[i];
      r.position.y = RIM_Y + 0.05 + u * 6;
      r.scale.setScalar(1 + u * 0.12);
      m.opacity = wv * 0.75 * Math.sin(Math.PI * u);
    });
  }

  finish(root);
  return {root, parts, anchors, update, section, materials: M, glow, magAxis, scanEl, EXPLODE};
}
