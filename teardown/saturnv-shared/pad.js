// Launch Complex 39A as it stood at T-0 for Apollo 11 (16 Jul 1969), built from code in metres: the raised hardstand
// with the flame trench and its wedge deflector, Mobile Launcher 1 on its six pedestals with the 45 ft exhaust hole,
// the red Launch Umbilical Tower with its hammerhead crane and nine service arms, the four hold-down arms and the three
// tail service masts at the S-IC base, the LOX and LH2 spheres, the crawlerway ramp. Numbers: PAD-FACTS.md (values
// flagged ~ there are estimates). Frame (the pad frame): origin on the vehicle axis on the ML deck, +y up, +x north,
// +z east (the Atlantic). buildPad() -> {root, groundY, trench, deckY, update(state)}: the arms swing back and the
// masts drop at their release times; nothing here depends on the rocket's model.
import * as THREE from 'three';

const V3 = THREE.Vector3;
const FT = 0.3048;
export const P = {
  deck: 0, // ML deck top (the frame's origin); on the vehicle's F-1 frame it sits at z ~1.9 [UNCERTAIN]
  deckZ: 1.9,
  ml: {L: 160 * FT, W: 135 * FT, H: 25 * FT, hole: 45 * FT, x: 0, z: 0}, // L along x (north–south)
  pedestal: 22 * FT, // six steel pedestals on the hardstand
  hardstand: 42 * FT, // the hardstand top is 48 ft above sea level, 42 ft above grade
  trench: {W: 58 * FT, D: 42 * FT, L: 450 * FT}, // ~ north–south through the hardstand
  lut: {x: 80 * FT, z: 0, size: 40 * FT, H: 380 * FT, level: 20 * FT}, // north of the axis, centre 80 ft off, facing position II
  crane: {L: 30, H: 5},
  // service arms: [vehicle station z (m, F-1 frame) of the umbilical, body radius there, release (s from range zero), name,
  // swing time s]: 1, 2, 3 and 9 are back before liftoff; 4-8 swing away at T-0 in 6.4-9.0 s (PAD-FACTS §3)
  arms: [
    [22.5, 5.03, -600, 'S-IC intertank', 8],
    [41.5, 5.03, -20, 'S-IC forward', 8],
    [43.7, 5.03, -900, 'S-II aft', 8],
    [49.5, 5.03, 0.3, 'S-II intermediate', 6.4],
    [66.6, 5.03, 0.3, 'S-II forward', 7.4],
    [73.0, 3.30, 0.3, 'S-IVB aft', 7.7],
    [84.4, 3.30, 0.3, 'S-IVB forward / IU', 8.4],
    [97.5, 1.96, 0.3, 'service module', 9.0],
    [99.4, 1.96, -300, 'crew access arm', 12],
  ],
  holddown: [0, 90, 180, 270], // azimuths (deg from +x toward +z): between the fins
  tsm: [[45, 'TSM 1-2'], [315, 'TSM 3-2'], [225, 'TSM 3-4']], // NE, NW, SW (az from +x north toward +z east)
  spheres: [{x: 312, z: 312, r: 10.7, c: '#e9ebe7', name: 'LH2'}, {x: 312, z: -312, r: 10.7, c: '#e9ebe7', name: 'LOX'}], // NE / NW, ~1,450 ft out, ~70 ft
};

const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});
function mesh(geo, mat, f) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (f) f(m);
  return m;
}
const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, (m) => m.position.set(x, y, z));
const Yax = new V3(0, 1, 0);
const ROD = new THREE.CylinderGeometry(1, 1, 1, 6, 1);
function rod(a, b, r, mat) {
  const d = new V3().subVectors(b, a);
  return mesh(ROD, mat, (m) => {
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(Yax, d.clone().normalize());
    m.scale.set(r, d.length(), r);
  });
}

export function buildPad() {
  const M = {
    grass: std('#8c9a72', 0.95),
    sand: std('#cfc5ad', 0.95),
    concrete: std('#c9c6bf', 0.9),
    trench: std('#3a3633', 0.95),
    ml: std('#8e9296', 0.75, 0.25),
    mlDark: std('#55595d', 0.8, 0.2),
    red: std('#b23a2a', 0.65, 0.25),
    redDark: std('#7e2a20', 0.7, 0.2),
    steel: std('#9aa0a5', 0.5, 0.6),
    white: std('#e7e7e2', 0.7),
    sea: std('#6f8fa6', 0.35, 0.1),
  };
  const root = new THREE.Group();
  const hs = P.hardstand;
  // the ML deck at y = 0 stands on its pedestals on the hardstand; grade is below that
  const padTop = -(P.ml.H + P.pedestal);
  const grade = padTop - hs;
  // ---- ground: grade, the sea to the east, the raised octagonal hardstand with its ramp to the south
  root.add(mesh(new THREE.CircleGeometry(2600, 64).rotateX(-Math.PI / 2), M.grass, (m) => (m.position.y = grade)));
  root.add(mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), M.sea, (m) => m.position.set(0, grade - 0.5, 3400)));
  {
    const R = 120;
    const sh = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const p = [Math.cos(a) * R, Math.sin(a) * R];
      if (i) sh.lineTo(...p);
      else sh.moveTo(...p);
    }
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {depth: hs, bevelEnabled: false});
    geo.rotateX(-Math.PI / 2);
    const top = mesh(geo, M.concrete, (m) => (m.position.y = grade));
    root.add(top);
    // the trench: a dark slot through the hardstand, its floor below grade
    root.add(box(2 * R + 40, P.trench.D, P.trench.W, M.trench, 0, padTop - P.trench.D / 2 + 0.05, 0));
    // the wedge deflector under the hole: exhaust goes north and south
    {
      const s = new THREE.Shape();
      s.moveTo(-14, 0);
      s.lineTo(0, 12);
      s.lineTo(14, 0);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {depth: P.trench.W * 0.92, bevelEnabled: false});
      g.translate(0, 0, -P.trench.W * 0.46);
      root.add(mesh(g, M.steel, (m) => (m.position.y = padTop - P.trench.D + 0.1)));
    }
    // the crawlerway ramp from the south
    const ramp = new THREE.BoxGeometry(40, 1, 260);
    root.add(mesh(ramp, M.sand, (m) => {
      m.position.set(-R - 110, grade + hs / 2, 0);
      m.rotation.z = Math.atan2(hs, 230);
      m.scale.set(1, 1, 0.12);
      m.rotation.y = Math.PI / 2;
    }));
    root.add(box(36, 0.3, 2400, M.sand, -R - 1200, grade + 0.15, 0)); // the crawlerway itself, running away south
  }
  // ---- Mobile Launcher: the base on six pedestals, the exhaust hole round the axis
  {
    const {L, W, H, hole} = P.ml;
    const g = new THREE.Group();
    root.add(g);
    const y = -H / 2;
    const h2 = hole / 2;
    g.add(box(L / 2 - h2, H, W, M.ml, (h2 + L / 2) / 2, y, 0));
    g.add(box(L / 2 - h2, H, W, M.ml, -(h2 + L / 2) / 2, y, 0));
    g.add(box(hole, H, W / 2 - h2, M.ml, 0, y, (h2 + W / 2) / 2));
    g.add(box(hole, H, W / 2 - h2, M.ml, 0, y, -(h2 + W / 2) / 2));
    // deck edge and side detail: a darker band, the girder lines
    for (const s of [1, -1]) g.add(box(L + 0.1, 0.6, 0.2, M.mlDark, 0, -0.6, s * (W / 2 + 0.05)));
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) g.add(box(0.25, H - 1.2, 0.2, M.mlDark, -L / 2 + 2 + (i * (L - 4)) / 6, y, s * (W / 2 + 0.06)));
    // pedestals: six under the base
    for (const px of [-L / 2 + 4, 0, L / 2 - 4]) for (const pz of [-W / 2 + 4, W / 2 - 4]) g.add(box(3, P.pedestal, 3, M.concrete, px, -H - P.pedestal / 2, pz));
  }
  // ---- hold-down arms and tail service masts at the S-IC base (deck level)
  const masts = [];
  {
    for (const az of P.holddown) {
      const a = (az * Math.PI) / 180;
      const g = new THREE.Group();
      g.position.set(Math.cos(a) * 5.4, 0, Math.sin(a) * 5.4);
      g.rotation.y = -a;
      g.add(box(2.2, 1.0, 2.2, M.mlDark, 0.6, 0.5, 0));
      g.add(box(1.2, 2.4, 1.4, M.mlDark, 0.3, 2.2, 0));
      g.add(box(1.6, 0.6, 1.2, M.steel, -0.3, 3.55, 0)); // the arm is ~3.35 m (11 ft) tall
      root.add(g);
    }
    for (const [az] of P.tsm) {
      const a = (az * Math.PI) / 180;
      const g = new THREE.Group();
      g.position.set(Math.cos(a) * 9.6, 0, Math.sin(a) * 9.6);
      g.rotation.y = -a;
      g.add(box(1.8, 1.2, 1.8, M.mlDark, 0, 0.6, 0));
      const arm = new THREE.Group();
      arm.position.set(0, 1.2, 0);
      arm.add(box(0.7, 8.0, 0.7, M.steel, 0, 4.0, 0));
      arm.add(box(3.4, 0.6, 0.6, M.steel, -1.6, 7.8, 0));
      g.add(arm);
      g.userData.arm = arm;
      masts.push(g);
      root.add(g);
    }
  }
  // ---- the Launch Umbilical Tower: four red columns, braced faces, a floor every 20 ft, the crane on top
  const arms = [];
  {
    const {x, z, size, H, level} = P.lut;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    root.add(g);
    const s = size / 2;
    const C = [[s, s], [-s, s], [-s, -s], [s, -s]];
    for (const [cx, cz] of C) g.add(box(0.9, H, 0.9, M.red, cx, H / 2, cz));
    const n = Math.round(H / level);
    for (let i = 1; i <= n; i++) {
      const y = i * level;
      g.add(box(size, 0.35, size, M.redDark, 0, y, 0));
      for (let k = 0; k < 4; k++) {
        const [ax, az] = C[k];
        const [bx, bz] = C[(k + 1) % 4];
        g.add(rod(new V3(ax, y, az), new V3(bx, y, bz), 0.22, M.red));
        g.add(rod(new V3(ax, y - level, az), new V3(bx, y, bz), 0.16, M.red));
        g.add(rod(new V3((ax + bx) / 2, y - level, (az + bz) / 2), new V3(ax, y, az), 0.12, M.red));
      }
    }
    // the hammerhead crane and the lightning mast
    g.add(box(4, 4, 4, std('#e0b22e', 0.6), 0, H + 2, 0)); // the yellow crane cab
    g.add(box(1.6, 1.4, P.crane.L, M.red, 0, H + 4.5, 0));
    g.add(rod(new V3(0, H + 4, 0), new V3(0, H + 4 + 18, 0), 0.25, M.steel));
    // elevators: a closed shaft in the tower's middle
    g.add(box(4.2, H, 4.2, M.redDark, 0, H / 2, 0));
    // the service arms: each a truss on a hinge on the tower's south face (toward the vehicle)
    for (const [zz, reach, rel, name, dur] of P.arms) {
      const y = zz - P.deckZ - 1.1;
      const hz = (name === 'crew access arm' ? -1 : 1) * (s - 1.2) * 0.6;
      const hinge = new THREE.Group();
      hinge.position.set(-s, y, hz);
      hinge.userData = {rel, name, dur};
      g.add(hinge);
      // from the hinge to the vehicle's skin (the vehicle axis is at -x from the tower centre)
      const L = Math.hypot(x - s, hz) - reach - 0.4;
      const arm = new THREE.Group();
      hinge.add(arm);
      const w = 1.8;
      const hh = 2.4;
      for (const dy of [0, hh]) for (const dz of [-w / 2, w / 2]) arm.add(rod(new V3(0, dy, dz), new V3(L, dy, dz), 0.1, M.red));
      for (let i = 0; i <= Math.ceil(L / 2.4); i++) {
        const u = Math.min(L, i * 2.4);
        arm.add(rod(new V3(u, 0, -w / 2), new V3(u, hh, w / 2), 0.07, M.red));
        arm.add(rod(new V3(u, 0, w / 2), new V3(u, hh, -w / 2), 0.07, M.red));
      }
      arm.add(box(L, 0.15, w, M.redDark, L / 2, 0.05, 0));
      if (name === 'crew access arm') arm.add(box(3.2, 2.8, 3.0, M.white, L - 1.0, 1.4, 0)); // the white room
      // the arm's local +x points from the hinge at the vehicle axis
      hinge.userData.in = Math.atan2(hz, x - s);
      hinge.rotation.y = hinge.userData.in;
      arms.push(hinge);
    }
  }
  // ---- the propellant spheres and a few distant pieces
  for (const sp of P.spheres) root.add(mesh(new THREE.SphereGeometry(sp.r, 32, 16), std(sp.c, 0.6, 0.2), (m) => m.position.set(sp.x, grade + sp.r + 2, sp.z)));

  /** st.t: s from range zero. Arms swing back ~ 90° in ≈6 s from their release; the masts tip back at liftoff */
  function update(st) {
    const t = st.t ?? 0;
    for (const h of arms) {
      const k = Math.min(1, Math.max(0, (t - h.userData.rel) / h.userData.dur));
      const e = k * k * (3 - 2 * k);
      // they swing back about 85° along the tower's face
      h.rotation.y = h.userData.in + Math.sign(h.position.z || 1) * e * 1.48;
    }
    for (const m of masts) {
      const k = Math.min(1, Math.max(0, (t - 0.63) / 1.2));
      m.userData.arm.rotation.z = k * 1.2;
    }
  }
  return {root, groundY: grade, deckY: 0, padTop, trench: new V3(1, 0, 0), update, P};
}
