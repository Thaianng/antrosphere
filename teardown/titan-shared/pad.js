// Launch Complex 41, Cape Canaveral, as it stood at T-0 for Titan IIIE-Centaur TC-7 (20 Aug 1977), built from code in metres
// from PAD-FACTS.md (NASA TM X-71692 Sec. IX and fig. VI-1-12, Martin Marietta's dimensioned Titan III pad plan, the 1977
// launch photos). Values marked ~ in P are the estimates PAD-FACTS flags UNCERTAIN.
//
// Frame (the pad frame): origin on the vehicle axis at the top of the launch mount heads, where the solid motors' aft skirts
// stand; +y up, +x north (the two solid motors sit north and south of the core), +z east. At T-0 the pad holds:
//  - the rail transporter the stack stands on (it is also the thrust mount), over the flame bucket, with its two umbilical
//    masts (a scorched pylon, a cream lattice above) and the hoses to the Centaur and the shroud, which fall away at liftoff;
//  - the fixed Umbilical Tower 24 ft west of the axis: a closed box of grey corrugated siding, 14 levels, a stair tower on
//    its far face, the LH2 vent stack on the roof. No swing arms;
//  - the flame trench running east, the two standard-gauge tracks running south to the assembly buildings, the Mobile
//    Service Tower parked up the line to the north, lightning towers, lamp poles, the cryogenic dewars, the AGE building.
// buildPad() -> {root, groundY, trench, update(state)}. Nothing here depends on the rocket: reusable on its own.
import * as THREE from 'three';

const V3 = THREE.Vector3;

export const P = {
  standH: 2.0, // ~ launch mount heads above the transporter deck
  deckH: 5.0, // ~ transporter deck above grade (4-6 m)
  transporter: {L: 16.5, W: 13.7, T: 2.4, holes: [[3.25, 0, 2.2], [-3.25, 0, 2.2], [0, 0, 2.0]]}, // ~ plan scaled; [x, z, r]
  ut: {x: 0, z: -11.1, L: 13.4, W: 7.6, H: 51.8, levels: 14}, // 25 x 44 x 170 ft, east face 24 ft west of the axis
  masts: {x: 3.3, z: -5.3, size: 2.0, pylon: 33, top: 46}, // heights above the launch mount (~ from the photos)
  trench: {W: 9, D: 5.5, L: 70}, // ~ exhausts east
  apron: {L: 120, W: 150},
  rails: {gauge: 1.435, apart: 7.6, to: -460}, // two tracks, south to the SMAB / VIB
  mst: {x: 150, L: 23, W: 36, H: 63}, // ~ U-shaped, open to the south, parked north
  lightning: [[50, 44, 66], [-62, 18, 66], [44, -50, 66], [-50, -46, 66]], // ~ four towers (kept off the press-site sightline)
  lamps: [[30, 30], [-30, 32], [34, -34], [-32, -30], [0, 52]],
  lh2: {x: 46, z: -58, r: 1.9, L: 11.5}, // 28,000 gal horizontal dewar, burn stack beside it
  lox: {x: -44, z: -52, r: 1.55, L: 7.5}, // 13,000 gal
  age: {x: -30, z: -62, L: 30, W: 14, H: 7.5}, // the AGE building with its sign
};

const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});
function mesh(geo, mat, f) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (f) f(m);
  return m;
}
/** a box standing on y (its base), centred on x, z */
const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, (m) => m.position.set(x, y + h / 2, z));
const ROD = new THREE.CylinderGeometry(1, 1, 1, 6, 1);
const Yax = new V3(0, 1, 0);
/** many thin members as one instanced mesh: [[a, b, r], ...] */
function members(list, mat) {
  const im = new THREE.InstancedMesh(ROD, mat, Math.max(1, list.length));
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const d = new V3();
  const c = new V3();
  list.forEach(([a, b, r], i) => {
    d.subVectors(b, a);
    c.addVectors(a, b).multiplyScalar(0.5);
    q.setFromUnitVectors(Yax, d.clone().normalize());
    m4.compose(c, q, new V3(r, d.length(), r));
    im.setMatrixAt(i, m4);
  });
  im.castShadow = true;
  im.receiveShadow = true;
  return im;
}
/** a rectangular lattice tower (w along x, d along z): legs, girts every bay, X bracing on each face */
function lattice(w, d, h, bay, r, x0 = 0, z0 = 0, y0 = 0, taper = 1) {
  const out = [];
  const n = Math.max(1, Math.round(h / bay));
  const corner = (k, y) => {
    const s = 1 - (1 - taper) * ((y - y0) / h);
    const cx = [-1, 1, 1, -1][k] * (w / 2) * s;
    const cz = [-1, -1, 1, 1][k] * (d / 2) * s;
    return new V3(x0 + cx, y, z0 + cz);
  };
  for (let i = 0; i < n; i++) {
    const ya = y0 + (i * h) / n;
    const yb = y0 + ((i + 1) * h) / n;
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      out.push([corner(k, ya), corner(k, yb), r * 1.6]);
      out.push([corner(k, yb), corner(k2, yb), r]);
      out.push([corner(k, ya), corner(k2, yb), r * 0.7]);
      out.push([corner(k2, ya), corner(k, yb), r * 0.7]);
    }
  }
  return out;
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const seeded = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

export function buildPad() {
  const root = new THREE.Group();
  root.name = 'pad';
  const groundY = -(P.standH + P.deckH);
  const M = {
    concrete: std('#cbc8c1', 0.92),
    concreteDark: std('#a7a39b', 0.95),
    scorched: std('#6c665e', 0.95),
    steel: std('#8d9298', 0.55, 0.55, {envMapIntensity: 0.5}),
    steelDark: std('#5d6268', 0.62, 0.45),
    lattice: std('#4d5156', 0.65, 0.4), // the UT's exposed steel, dark grey
    pylon: std('#cfc6b2', 0.9), // flame-protection coating, beige
    cream: std('#e8dfb8', 0.7, 0.1), // the masts' upper lattice
    rail: std('#6b625a', 0.6, 0.6),
    tie: std('#8a8178', 0.95),
    mst: std('#d9d9d5', 0.75, 0.15),
    hose: std('#2c2d30', 0.7, 0.1),
    white: std('#eeeeeb', 0.6, 0.05),
    glass: std('#f6f3e6', 0.3, 0.0, {emissive: new THREE.Color('#fff4d6'), emissiveIntensity: 0.25}),
    stand: std('#55595f', 0.6, 0.5, {side: THREE.DoubleSide}),
    hole: std('#2a2724', 0.95, 0, {side: THREE.BackSide}),
  };

  // ---------------------------------------------------------------- the ground: Cape scrub (olive palmetto, pale sand
  // tracks) out to the haze, the beach and the Atlantic ~1.1 km east; a finer layer of the same near the pad
  const scrub = (g, w, h, scale, seed, roads) => {
    g.fillStyle = '#8f9270';
    g.fillRect(0, 0, w, h);
    const r = seeded(seed);
    // broad tone variation, then clumps of palmetto, then sandy openings
    for (let i = 0; i < 260; i++) {
      const x = r() * w;
      const y = r() * h;
      const rad = (40 + r() * 160) * scale;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const c = r() < 0.5 ? '108,116,80' : '160,156,118';
      gr.addColorStop(0, `rgba(${c},0.35)`);
      gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 26000 * scale; i++) {
      const x = r() * w;
      const y = r() * h;
      const k = r();
      g.fillStyle = k < 0.6 ? `rgba(${70 + r() * 25},${82 + r() * 22},${52 + r() * 15},${0.25 + r() * 0.3})` : `rgba(${176 + r() * 30},${170 + r() * 25},${136 + r() * 20},${0.18 + r() * 0.2})`;
      g.beginPath();
      g.arc(x, y, (0.8 + r() * 2.6) * Math.max(1, scale * 1.4), 0, Math.PI * 2);
      g.fill();
    }
    if (roads) roads(g, w, h);
  };
  {
    const R0 = 3600;
    const px = 2048;
    const m2p = px / (2 * R0); // pixels per metre; texture u = +x (north), v = +z (east)
    const tex = canvasTex(px, px, (g, w, h) => scrub(g, w, h, 0.35, 7, (g2) => {
      const P2 = (x, z) => [w / 2 + x * m2p, h / 2 + z * m2p];
      g2.strokeStyle = 'rgba(206,202,190,0.95)';
      g2.lineCap = 'round';
      // the crawlerway-style rail corridor south, the perimeter road, the service road north to the MST
      g2.lineWidth = 22 * m2p;
      g2.beginPath();
      g2.moveTo(...P2(0, 0));
      g2.lineTo(...P2(-R0, 0));
      g2.stroke();
      g2.lineWidth = 9 * m2p;
      g2.beginPath();
      g2.moveTo(...P2(260, 0));
      g2.lineTo(...P2(0, 0));
      g2.stroke();
      g2.beginPath();
      g2.arc(w / 2, h / 2, 120 * m2p, 0, Math.PI * 2);
      g2.stroke();
      g2.beginPath();
      g2.moveTo(...P2(-120, -40));
      g2.lineTo(...P2(-900, -700));
      g2.stroke();
      // the beach and the sea to the east (v grows east)
      const sea = h / 2 + 1150 * m2p;
      g2.fillStyle = '#ddd2b0';
      g2.fillRect(0, sea - 70 * m2p, w, 70 * m2p);
      g2.fillStyle = '#7c9aac';
      g2.fillRect(0, sea, w, h - sea);
    }));
    // the canvas draws x across and z down; the plane after rotation maps u -> +x, v -> +z
    root.add(mesh(new THREE.PlaneGeometry(2 * R0, 2 * R0), std('#ffffff', 0.97, 0, {map: tex}), (m) => {
      m.rotation.x = -Math.PI / 2;
      m.position.y = groundY - 0.08;
      m.castShadow = false;
    }));
    // a glint on the water: a separate low-roughness sheet over the sea part
    root.add(mesh(new THREE.PlaneGeometry(2 * R0, R0 - 1150), std('#6f8fa3', 0.32, 0.1, {envMapIntensity: 0.6}), (m) => {
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, groundY - 0.05, 1150 + (R0 - 1150) / 2);
      m.castShadow = false;
    }));
    const near = canvasTex(2048, 2048, (g, w, h) => scrub(g, w, h, 1.6, 13));
    const nearR = 420;
    const nm = std('#ffffff', 0.97, 0, {map: near, transparent: true, alphaMap: canvasTex(256, 256, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w / 2);
      gr.addColorStop(0, '#fff');
      gr.addColorStop(1, '#000');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }, false), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1});
    root.add(mesh(new THREE.CircleGeometry(nearR, 96), nm, (m) => {
      m.rotation.x = -Math.PI / 2;
      m.position.y = groundY - 0.07;
      m.castShadow = false;
    }));
  }
  // the apron: slab joints, the scorch fan at the trench mouth to the east
  {
    const {L, W} = P.apron;
    const tex = canvasTex(1024, 1280, (g, w, h) => {
      g.fillStyle = '#cbc8c1';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(80,76,70,0.22)';
      g.lineWidth = 2;
      for (let i = 1; i < 12; i++) {
        g.beginPath();
        g.moveTo((i * w) / 12, 0);
        g.lineTo((i * w) / 12, h);
        g.stroke();
      }
      for (let i = 1; i < 15; i++) {
        g.beginPath();
        g.moveTo(0, (i * h) / 15);
        g.lineTo(w, (i * h) / 15);
        g.stroke();
      }
      // texture v runs +z (east) downward after the rotation below
      const cy = h / 2 + ((P.trench.L - 4) / W) * h;
      const gr = g.createRadialGradient(w / 2, cy, 0, w / 2, cy, w * 0.32);
      gr.addColorStop(0, 'rgba(62,56,50,0.6)');
      gr.addColorStop(1, 'rgba(62,56,50,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      const r = seeded(3);
      for (let i = 0; i < 500; i++) {
        g.fillStyle = `rgba(60,55,50,${0.02 + r() * 0.04})`;
        g.fillRect(r() * w, r() * h, 4 + r() * 30, 2 + r() * 8);
      }
    });
    root.add(mesh(new THREE.PlaneGeometry(L, W), std('#ffffff', 0.92, 0, {map: tex}), (m) => {
      m.rotation.x = -Math.PI / 2;
      m.position.y = groundY + 0.01;
      m.castShadow = false;
    }));
  }
  // ---------------------------------------------------------------- the flame bucket and the trench to the east
  {
    const {W, D, L} = P.trench;
    const y0 = groundY + 0.02;
    // dark opening on the apron, side walls, floor
    root.add(mesh(new THREE.PlaneGeometry(W, L), M.scorched, (m) => {
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, y0 - D, L / 2 - 4);
    }));
    for (const s of [-1, 1]) root.add(box(0.7, D, L, M.concreteDark, s * (W / 2 + 0.35), y0 - D, L / 2 - 4));
    root.add(box(W + 1.4, D, 0.7, M.concreteDark, 0, y0 - D, -4.35));
    // the deflector under the vehicle: a curved ramp turning the jet east
    const sh = new THREE.Shape();
    sh.moveTo(-4, 0);
    sh.lineTo(-4, D - 0.4);
    sh.quadraticCurveTo(-3.2, 0.9, 7, 0);
    sh.lineTo(-4, 0);
    const ramp = new THREE.ExtrudeGeometry(sh, {depth: W, bevelEnabled: false, curveSegments: 18});
    ramp.translate(0, 0, -W / 2);
    ramp.rotateY(-Math.PI / 2); // shape x -> +z (east)
    root.add(mesh(ramp, M.scorched, (m) => (m.position.y = y0 - D)));
    // lips on the apron
    for (const s of [-1, 1]) root.add(box(0.5, 0.35, L, M.concreteDark, s * (W / 2 + 0.95), y0, L / 2 - 4));
  }
  // ---------------------------------------------------------------- the rails: two tracks running south
  {
    const {gauge, apart, to} = P.rails;
    const len = Math.abs(to) + 30;
    for (const s of [-1, 1]) for (const k of [-1, 1]) root.add(box(len, 0.18, 0.12, M.rail, to / 2 + 15, groundY, s * apart / 2 + (k * gauge) / 2));
    const m4 = new THREE.Matrix4();
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.12, 2.6), M.tie, 2 * Math.ceil(len / 0.65) + 2);
    let n = 0;
    for (const s of [-1, 1])
      for (let x = 30; x > to; x -= 0.65) {
        m4.makeTranslation(x, groundY + 0.04, s * apart / 2);
        im.setMatrixAt(n++, m4);
      }
    im.count = n;
    im.receiveShadow = true;
    root.add(im);
  }
  // ---------------------------------------------------------------- the transporter: deck with the three exhaust openings,
  // trucks on the rails, the launch mount heads under the solid motors
  {
    const {L, W, T, holes} = P.transporter;
    const deckTop = -P.standH;
    const sh = new THREE.Shape();
    sh.moveTo(-L / 2, -W / 2);
    sh.lineTo(L / 2, -W / 2);
    sh.lineTo(L / 2, W / 2);
    sh.lineTo(-L / 2, W / 2);
    sh.lineTo(-L / 2, -W / 2);
    for (const [x, z, r] of holes) {
      const hp = new THREE.Path();
      hp.absarc(x, z, r, 0, Math.PI * 2, true);
      sh.holes.push(hp);
    }
    const g = new THREE.ExtrudeGeometry(sh, {depth: T, bevelEnabled: false, curveSegments: 40});
    g.rotateX(Math.PI / 2); // shape (x, y) -> (x, z), extruded down
    root.add(mesh(g, M.steel, (m) => (m.position.y = deckTop)));
    for (const [x, z, r] of holes) root.add(mesh(new THREE.CylinderGeometry(r, r, T, 40, 1, true), M.hole, (m) => m.position.set(x, deckTop - T / 2, z)));
    // girder sides and the four trucks on the rails
    const below = deckTop - T - groundY;
    const panel = canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = '#7b8086';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i <= 16; i++) {
        g.fillStyle = 'rgba(30,32,36,0.45)';
        g.fillRect((i * w) / 16 - 2, 0, 4, h);
        g.fillStyle = 'rgba(255,255,255,0.18)';
        g.fillRect((i * w) / 16 + 2, 0, 2, h);
      }
      g.fillStyle = 'rgba(30,32,36,0.35)';
      g.fillRect(0, 0, w, 6);
      g.fillRect(0, h - 10, w, 10);
      g.fillStyle = 'rgba(70,60,50,0.25)';
      g.fillRect(0, h * 0.6, w, h * 0.4);
    });
    const pm = std('#ffffff', 0.62, 0.45, {map: panel, envMapIntensity: 0.5});
    for (const s of [-1, 1]) root.add(box(L, below - 1.0, 0.6, pm, 0, groundY + 1.0, s * (W / 2 - 0.5)));
    for (const s of [-1, 1]) root.add(box(0.6, below - 1.0, W - 1.6, pm, s * (L / 2 - 0.5), groundY + 1.0, 0));
    for (const x of [-L / 2 + 2.2, L / 2 - 2.2])
      for (const s of [-1, 1]) {
        root.add(box(3.6, 1.1, 2.4, M.steelDark, x, groundY, s * P.rails.apart / 2));
        for (const dx of [-1.1, 1.1]) for (const k of [-1, 1]) root.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 20), M.rail, (m) => {
          m.rotation.x = Math.PI / 2;
          m.position.set(x + dx, groundY + 0.42, s * P.rails.apart / 2 + (k * P.rails.gauge) / 2);
        }));
      }
    // launch mount heads: a ring under each aft skirt
    for (const [x] of holes.slice(0, 2)) root.add(mesh(new THREE.CylinderGeometry(1.55, 1.75, P.standH, 40, 1, true), M.stand, (m) => m.position.set(x, -P.standH / 2, 0)));
    // the transporter's own deck clutter: rails, a cable trough toward the masts
    root.add(box(L - 1, 0.5, 0.8, M.steelDark, 0, deckTop, -W / 2 + 1.2));
    for (const s of [-1, 1]) root.add(members([[new V3(-L / 2 + 0.3, deckTop + 1.1, s * (W / 2 - 0.2)), new V3(L / 2 - 0.3, deckTop + 1.1, s * (W / 2 - 0.2)), 0.04]], M.steel));
  }
  // ---------------------------------------------------------------- the two umbilical masts on the transporter
  const hoses = [];
  {
    const {x, z, size, pylon, top} = P.masts;
    const base = -P.standH;
    for (const s of [-1, 1]) {
      // the pylon: tapered, coated, scorched low down
      const pt = canvasTex(64, 512, (g, w, h) => {
        g.fillStyle = '#d2c9b4';
        g.fillRect(0, 0, w, h);
        const r = seeded(s > 0 ? 11 : 17);
        // scorch only low down, soft
        const gr = g.createLinearGradient(0, h, 0, h * 0.55);
        gr.addColorStop(0, 'rgba(96,84,70,0.25)');
        gr.addColorStop(1, 'rgba(96,84,70,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 40; i++) {
          const y = h * (0.7 + 0.3 * r());
          g.fillStyle = `rgba(${100 + r() * 30},${86 + r() * 20},${70 + r() * 15},${0.05 + r() * 0.1})`;
          g.beginPath();
          g.ellipse(r() * w, y, 4 + r() * 14, 6 + r() * 30, 0, 0, Math.PI * 2);
          g.fill();
        }
      });
      const geo = new THREE.CylinderGeometry(size * 0.38 * Math.SQRT2, size * 0.62 * Math.SQRT2, pylon + P.standH, 4, 1);
      geo.rotateY(Math.PI / 4);
      root.add(mesh(geo, std('#ffffff', 0.9, 0, {map: pt}), (m) => m.position.set(s * x, base + (pylon + P.standH) / 2 - P.standH, z)));
      // the cream lattice above, up to the shroud's upper cylinder, with the retract booms
      root.add(members(lattice(size * 0.8, size * 0.8, top - pylon, 1.8, 0.05, s * x, z, pylon - 0.2), M.cream));
      root.add(box(size * 1.1, 0.25, size * 1.1, M.cream, s * x, top - 0.2, z));
      for (const y of [pylon + 3.5, pylon + 9.5]) root.add(members([[new V3(s * x, y, z), new V3(s * x * 0.55, y + 0.4, z + 2.4), 0.07]], M.cream));
      // hoses in catenaries from the mast to the vehicle: Centaur aft, Centaur fwd, shroud
      for (const [y, reach] of [[31.5, 1.6], [36.0, 1.6], [41.5, 2.2]]) hoses.push({a: new V3(s * x * 0.85, y + 0.6, z + size / 2), b: new V3(s * 0.9, y, -reach), drop: 0});
    }
    // the UT's own lines to the Centaur (LO2 / LH2 fill): they let go at T-1/2 s, so at T-0 they already hang back
    hoses.push({a: new V3(-1.2, 31.0, P.ut.z + P.ut.W / 2), b: new V3(-0.5, 32.5, -1.5), drop: -0.5});
    hoses.push({a: new V3(1.2, 33.5, P.ut.z + P.ut.W / 2), b: new V3(0.5, 35.0, -1.5), drop: -1.6});
  }
  const hoseMeshes = hoses.map((h) => {
    const m = mesh(new THREE.BufferGeometry(), M.hose);
    root.add(m);
    return m;
  });
  const hoseGeo = (h, k) => {
    // k 0: hanging from mast to vehicle; 1: swung back against the mast
    const end = h.b.clone().lerp(new V3(h.a.x, h.a.y - 6, h.a.z + 0.3), k);
    const mid = h.a.clone().add(end).multiplyScalar(0.5);
    mid.y -= 1.6 + 2.5 * k;
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(h.a, mid, end), 16, 0.09, 6, false);
  };
  // ---------------------------------------------------------------- the Umbilical Tower
  {
    const {x, z, L, W, H, levels} = P.ut;
    const y0 = groundY;
    // corrugated grey siding, streaked and sooty low down, the 14 level numbers
    const side = canvasTex(512, 1024, (g, w, h) => {
      g.fillStyle = '#9da29d';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 4) {
        g.fillStyle = i % 8 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
        g.fillRect(i, 0, 2, h);
      }
      const r = seeded(29);
      for (let i = 0; i < 160; i++) {
        g.fillStyle = `rgba(60,58,52,${0.03 + r() * 0.06})`;
        g.fillRect(r() * w, r() * h, 1 + r() * 3, 30 + r() * 200);
      }
      const gr = g.createLinearGradient(0, h, 0, h * 0.6);
      gr.addColorStop(0, 'rgba(50,46,40,0.45)');
      gr.addColorStop(1, 'rgba(50,46,40,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      // the level seams: a faint lap joint and a row of fasteners, not a stripe
      for (let l = 1; l <= levels; l++) {
        const y = h - (l / (levels + 1)) * h;
        g.fillStyle = 'rgba(0,0,0,0.10)';
        g.fillRect(0, y, w, 1.5);
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(0, y + 1.5, w, 1);
      }
    });
    const mat = std('#ffffff', 0.78, 0.25, {map: side, envMapIntensity: 0.5});
    root.add(box(L, H, W, mat, x, y0, z));
    // a dark band of flame shields on the face toward the vehicle, where the retractable platforms fold in
    // the retractable platforms, folded flat against the face toward the vehicle
    for (let l = 4; l <= levels; l += 2) root.add(box(L * 0.42, 0.22, 0.45, M.steel, x, y0 + (l / (levels + 1)) * H, z + W / 2 + 0.22));
    // roof: penthouse, the LH2 vent stack, antenna masts
    root.add(box(L / 3, 3.6, W * 0.6, mat, x - L / 4, y0 + H, z));
    root.add(mesh(new THREE.CylinderGeometry(0.35, 0.35, 9, 12), M.steel, (m) => m.position.set(x + L / 3, y0 + H + 4.5, z + 1.5)));
    for (const [dx, hh] of [[-L / 2.5, 8], [L / 6, 5.5]]) root.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, hh, 6), M.steel, (m) => m.position.set(x + dx, y0 + H + hh / 2 + 3.6, z - 1.5)));
    // the stair tower on the far (west) face, with landings
    const sw = L / 3;
    root.add(members(lattice(sw, 3.2, H - 3, 3.7, 0.09, x + L / 6, z - W / 2 - 1.6, y0), M.lattice));
    for (let l = 1; l <= 6; l++) root.add(box(sw + 1.2, 0.25, 3.6, M.lattice, x + L / 6, y0 + l * 7.2, z - W / 2 - 1.6));
    // risers up the east face
    for (const dx of [-L / 2 + 0.6, -L / 2 + 1.1, L / 2 - 0.8]) root.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, H, 8), M.steel, (m) => m.position.set(x + dx, y0 + H / 2, z + W / 2 + 0.15)));
  }
  // ---------------------------------------------------------------- the Mobile Service Tower, parked north, open to the south
  {
    const {x, L, W, H} = P.mst;
    const g = new THREE.Group();
    // two legs of the U (along x) and the closed north end
    for (const s of [-1, 1]) {
      g.add(members(lattice(L, 7, H, 6, 0.32, 0, s * (W / 2 - 3.5), 0), M.steelDark));
      for (let y = 8; y < H - 4; y += 11) g.add(box(L - 0.6, 8, 6.4, M.mst, 0, y, s * (W / 2 - 3.5)));
    }
    g.add(members(lattice(6, W - 14, H, 6, 0.3, L / 2 - 3, 0, 0), M.steelDark));
    for (let y = 8; y < H - 4; y += 11) g.add(box(5.4, 8, W - 14.6, M.mst, L / 2 - 3, y, 0));
    g.add(box(L + 1, 3, W + 1, M.mst, 0, H, 0));
    g.add(members(lattice(8, 8, 10, 3.3, 0.16, 2, 0, H + 3), M.steelDark)); // the hammerhead crane's mast
    g.add(box(22, 1.4, 1.6, M.steelDark, -4, H + 13, 0));
    // trucks on the two tracks
    for (const s of [-1, 1]) for (const dx of [-L / 2 + 2, L / 2 - 2]) g.add(box(3.4, 1.4, 2.6, M.steelDark, dx, 0, s * P.rails.apart / 2));
    g.position.set(x, groundY, 0);
    root.add(g);
  }
  // ---------------------------------------------------------------- lightning towers, lamp poles
  for (const [x, z, h] of P.lightning) {
    root.add(members(lattice(2.4, 2.4, h, 3.2, 0.07, x, z, groundY, 0.35), M.steel));
    root.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 10, 6), M.steel, (m) => m.position.set(x, groundY + h + 5, z)));
  }
  for (const [x, z] of P.lamps) {
    root.add(mesh(new THREE.CylinderGeometry(0.14, 0.2, 18, 8), M.steel, (m) => m.position.set(x, groundY + 9, z)));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      root.add(mesh(new THREE.SphereGeometry(0.42, 14, 10), M.glass, (m) => m.position.set(x + Math.cos(a) * 0.8, groundY + 18.2, z + Math.sin(a) * 0.8)));
    }
  }
  // ---------------------------------------------------------------- the cryogenic dewars, the AGE building
  for (const [t, col] of [[P.lh2, '#efefec'], [P.lox, '#e7e9ea']]) {
    const g = new THREE.Group();
    const m = std(col, 0.5, 0.15);
    g.add(mesh(new THREE.CylinderGeometry(t.r, t.r, t.L, 32), m, (o) => (o.rotation.z = Math.PI / 2)));
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(t.r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, (o) => {
      o.rotation.z = (-s * Math.PI) / 2;
      o.position.x = (s * t.L) / 2;
      o.scale.y = 0.45;
    }));
    for (const s of [-1, 1]) g.add(box(0.8, t.r + 0.6, t.r * 1.6, M.concreteDark, (s * t.L) / 3, -t.r - 0.6, 0));
    g.position.set(t.x, groundY + t.r + 0.6, t.z);
    root.add(g);
  }
  root.add(mesh(new THREE.CylinderGeometry(0.4, 0.5, 14, 12), M.steelDark, (m) => m.position.set(P.lh2.x + P.lh2.L / 2 + 6, groundY + 7, P.lh2.z))); // the LH2 burn stack
  {
    const {x, z, L, W, H} = P.age;
    const sign = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#e4e2da';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1f2a44';
      g.font = `800 ${h * 0.3}px Inter, Arial, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('TITAN / CENTAUR', w * 0.42, h * 0.33);
      g.fillText('COMPLEX 41', w * 0.42, h * 0.7);
      // the launch tally: small rocket silhouettes
      for (let i = 0; i < 7; i++) {
        const cx = w * 0.82 + (i % 4) * 34;
        const cy = h * (i < 4 ? 0.3 : 0.68);
        g.beginPath();
        g.moveTo(cx, cy - 26);
        g.lineTo(cx + 7, cy - 12);
        g.lineTo(cx + 7, cy + 22);
        g.lineTo(cx - 7, cy + 22);
        g.lineTo(cx - 7, cy - 12);
        g.closePath();
        g.fill();
      }
    });
    const mats = [M.concrete, M.concrete, M.concrete, M.concrete, std('#ffffff', 0.8, 0, {map: sign}), M.concrete];
    root.add(mesh(new THREE.BoxGeometry(L, H, W), mats, (m) => m.position.set(x, groundY + H / 2, z)));
  }

  /** the umbilicals let go: the fill lines at T-1/2 s, the rest at T-0, swinging back to their masts over ~1.5 s */
  let lastK = [];
  function update(s) {
    const t = s.t ?? 0;
    hoses.forEach((h, i) => {
      const k = Math.min(1, Math.max(0, (t - h.drop) / 1.5));
      const e = 1 - (1 - k) ** 3;
      const q = Math.round(e * 40) / 40;
      if (lastK[i] === q) return;
      lastK[i] = q;
      hoseMeshes[i].geometry.dispose();
      hoseMeshes[i].geometry = hoseGeo(h, q);
    });
  }
  update({t: -10});
  return {root, groundY, trench: new V3(0, 0, 1), update};
}
