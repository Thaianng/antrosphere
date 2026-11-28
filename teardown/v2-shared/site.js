// The V-2's field launch site: a clearing in a pine wood (the operational batteries fired from forest roads and
// clearings, 1944-45), the Brennstand firing table and its "lemon squeezer" blast deflector, an umbilical mast.
// Ground frame: y = 0 is the ground, the table top (where the fins stand) at y = TABLE_H. buildSite() -> {root, update}.
import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

export const TABLE_H = 1.1; // the table top above the ground [E: FACTS.md]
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

export function buildSite() {
  const root = new THREE.Group();
  root.name = 'launch site';
  const M = {
    table: std('#6f6a4c', 0.62, 0.45), // Dunkelgelb under field dirt
    tableDark: std('#47452f', 0.7, 0.4),
    deflector: std('#5c5850', 0.55, 0.55, {side: THREE.DoubleSide}),
    trunk: std('#6b4a36', 0.92), // Scots pine bark (orange only high up, grey-brown below)
    crown: std('#2f4128', 0.92),
    crown2: std('#3a4a2c', 0.92),
    mast: std('#5d5a48', 0.6, 0.4),
    cable: std('#1d1d1c', 0.7),
  };

  // ---------------------------------------------------------------- ground: forest floor and sandy tracks far out, a
  // trampled sand-and-gravel clearing with a road near the table
  {
    const far = canvasTex(2048, 2048, (g, w, h) => {
      g.fillStyle = '#6f6a4a';
      g.fillRect(0, 0, w, h);
      const r = seeded(5);
      for (let i = 0; i < 900; i++) {
        const x = r() * w;
        const y = r() * h;
        const rad = 20 + r() * 120;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        const c = r() < 0.55 ? '62,74,44' : r() < 0.5 ? '128,118,84' : '96,90,62';
        gr.addColorStop(0, `rgba(${c},.45)`);
        gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      // the forest road the battery came in on
      g.strokeStyle = 'rgba(176,164,128,.9)';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(w / 2, h / 2);
      g.bezierCurveTo(w / 2 - 40, h / 2 + 300, w / 2 + 120, h / 2 + 600, w / 2 + 60, h);
      g.stroke();
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std('#ffffff', 0.97, 0, {map: far}));
    m.rotation.x = -Math.PI / 2;
    m.position.y = -0.02;
    m.receiveShadow = true;
    root.add(m);
    const near = canvasTex(2048, 2048, (g, w, h) => {
      g.fillStyle = '#8f8463';
      g.fillRect(0, 0, w, h);
      const r = seeded(17);
      for (let i = 0; i < 26000; i++) {
        const x = r() * w;
        const y = r() * h;
        const v = r();
        g.fillStyle = v < 0.4 ? 'rgba(70,64,46,.35)' : v < 0.75 ? 'rgba(178,168,136,.35)' : 'rgba(96,104,66,.4)';
        g.fillRect(x, y, 1 + r() * 4, 1 + r() * 4);
      }
      // tyre ruts of the Meillerwagen and the trucks
      g.strokeStyle = 'rgba(60,54,40,.35)';
      for (const dx of [-60, -22, 22, 60]) {
        g.lineWidth = 14;
        g.beginPath();
        g.moveTo(w / 2 + dx, h / 2 + 120);
        g.bezierCurveTo(w / 2 + dx, h * 0.75, w / 2 + dx * 1.3 + 40, h * 0.9, w / 2 + dx + 70, h);
        g.stroke();
      }
      // the scorched ring under the table
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, 210);
      gr.addColorStop(0, 'rgba(40,36,30,.75)');
      gr.addColorStop(0.6, 'rgba(60,54,44,.35)');
      gr.addColorStop(1, 'rgba(60,54,44,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });
    const alpha = canvasTex(256, 256, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w / 2);
      gr.addColorStop(0, '#fff');
      gr.addColorStop(1, '#000');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }, false);
    const n = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), std('#ffffff', 0.98, 0, {map: near, alphaMap: alpha, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
    n.rotation.x = -Math.PI / 2;
    n.receiveShadow = true;
    root.add(n);
  }

  // ---------------------------------------------------------------- pines: instanced, a ragged edge 28-45 m out, dense beyond
  {
    const r = seeded(29);
    const trunkG = new THREE.CylinderGeometry(0.12, 0.2, 1, 6).translate(0, 0.5, 0);
    // a Scots pine's crown: a loose cluster of lumpy blobs on the top third of a bare trunk
    const crownG = (() => {
      const parts = [];
      const rr = seeded(41);
      for (let i = 0; i < 7; i++) {
        const g = new THREE.IcosahedronGeometry(0.55 + rr() * 0.3, 2);
        const p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          // the jitter hashes the position, so the duplicated corners of a face stay together
          const hsh = Math.sin(p.getX(k) * 12.99 + p.getY(k) * 78.23 + p.getZ(k) * 37.72 + i * 3.1) * 43758.5;
          const s2 = 0.8 + (hsh - Math.floor(hsh)) * 0.4;
          p.setXYZ(k, p.getX(k) * s2, p.getY(k) * s2 * 0.62, p.getZ(k) * s2);
        }
        const a = rr() * 6.28;
        const d = i ? 0.35 + rr() * 0.45 : 0;
        g.translate(Math.cos(a) * d, 0.5 + rr() * 0.9 + (i ? 0 : 0.6), Math.sin(a) * d);
        parts.push(g.toNonIndexed());
      }
      const geo = new THREE.BufferGeometry();
      const pos = [];
      for (const q of parts) pos.push(...q.attributes.position.array);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      // soft normals: blobs of needles, not faceted rocks
      const sm = mergeVertices(geo, 1e-4);
      sm.computeVertexNormals();
      return sm;
    })();
    const N = 4200;
    const trunks = new THREE.InstancedMesh(trunkG, M.trunk, N);
    const crowns = new THREE.InstancedMesh(crownG, M.crown, N);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const col = new THREE.Color();
    let n = 0;
    for (let i = 0; i < N * 3 && n < N; i++) {
      const a = r() * Math.PI * 2;
      const d = 62 + Math.pow(r(), 1.5) * 900;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      // keep the road (south, +z) and a firing lane open
      if (z > 0 && Math.abs(x - 0.06 * z) < 9 + 0.02 * z) continue;
      if (d < 80 && r() < 0.45) continue;
      // mostly tall Scots pines (14-24 m, bare trunks), some young ones crowned low to break up the trunk line
      const young = r() < 0.35;
      const H = young ? 5 + r() * 6 : 14 + r() * 10;
      const trunkH = H * (young ? 0.2 + r() * 0.15 : 0.55 + r() * 0.1);
      q.setFromAxisAngle(Y, r() * 6.28);
      m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, trunkH, 1));
      trunks.setMatrixAt(n, m);
      const cw = 2.2 + r() * 1.6;
      m.compose(new THREE.Vector3(x, trunkH - 0.8, z), q, new THREE.Vector3(cw, (H - trunkH + 1.2) / 1.7, cw));
      crowns.setMatrixAt(n, m);
      col.setHSL(0.25 + r() * 0.06, 0.22 + r() * 0.12, 0.2 + r() * 0.07);
      crowns.setColorAt(n, col);
      n++;
    }
    trunks.count = n;
    crowns.count = n;
    for (const im of [trunks, crowns]) {
      im.castShadow = true;
      im.receiveShadow = true;
      root.add(im);
    }
  }

  // ---------------------------------------------------------------- the Brennstand: a ring on four screw-jack legs, a
  // support pad under each fin, the conical deflector under the nozzle
  const table = new THREE.Group();
  table.name = 'Brennstand';
  root.add(table);
  {
    const H = TABLE_H;
    const R = 1.48;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.075, 8, 96).rotateX(Math.PI / 2), M.table);
    ring.position.y = H - 0.08;
    table.add(ring);
    // four legs splayed out to the ground, screw jacks and foot plates
    for (let i = 0; i < 4; i++) {
      const a = (i * 90 + 45) * (Math.PI / 180);
      const top = [Math.cos(a) * R, H - 0.1, Math.sin(a) * R];
      const foot = [Math.cos(a) * 2.05, 0.08, Math.sin(a) * 2.05];
      beam(table, top, foot, 0.075, M.table, 8);
      const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 10), M.tableDark);
      jack.position.set(foot[0], 0.2, foot[2]);
      table.add(jack);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.05, 20), M.tableDark);
      plate.position.set(foot[0], 0.025, foot[2]);
      table.add(plate);
      // cross braces between the legs
      const b = ((i + 1) * 90 + 45) * (Math.PI / 180);
      beam(table, [Math.cos(a) * 1.85, 0.35, Math.sin(a) * 1.85], [Math.cos(b) * 1.85, 0.35, Math.sin(b) * 1.85], 0.035, M.table);
    }
    // the fin support pads (the rocket stands on its four fins)
    for (let i = 0; i < 4; i++) {
      const a = i * 90 * (Math.PI / 180);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.2), M.tableDark);
      pad.position.set(Math.cos(a) * R, H - 0.06, -Math.sin(a) * R);
      pad.rotation.y = a;
      table.add(pad);
    }
    // the deflector: a cone with a concave flank (the "lemon squeezer"), ribs, on a base plate
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      pts.push(new THREE.Vector2(1.15 * (1 - u) ** 1.6 + 0.02, 0.06 + 0.72 * u));
    }
    const cone = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), M.deflector);
    table.add(cone);
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 22.5) * (Math.PI / 180);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.04), M.deflector);
      rib.position.set(Math.cos(a) * 0.55, 0.3, -Math.sin(a) * 0.55);
      rib.rotation.set(0, a, -0.62);
      table.add(rib);
    }
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.35, 0.06, 48), M.tableDark);
    base.position.y = 0.03;
    table.add(base);
  }
  // the umbilical mast and its cable to the tail (it pulls away at liftoff)
  const cable = new THREE.Group();
  {
    beam(root, [-4.2, 0, 1.2], [-4.2, 6.5, 1.2], 0.07, M.mast);
    beam(root, [-4.2, 6.2, 1.2], [-3.0, 6.2, 0.85], 0.04, M.mast);
    for (const [a, b] of [[[-4.2, 0, 1.2], [-5.4, 0, 2.2]], [[-4.2, 0, 1.2], [-3.4, 0, 2.4]], [[-4.2, 0, 1.2], [-5.0, 0, 0.0]]]) beam(root, [a[0], 5.6, a[2]], b, 0.012, M.cable, 4);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-3.0, 6.2, 0.85), new THREE.Vector3(-2.0, 4.2, 0.6), new THREE.Vector3(-1.0, TABLE_H + 2.3, 0.35), new THREE.Vector3(-0.66, TABLE_H + 2.1, 0.2)]);
    const c = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.035, 6), M.cable);
    cable.add(c);
    root.add(cable);
  }
  root.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const update = (f) => {
    // the plug pulls out at liftoff and the cable swings back to the mast
    const k = THREE.MathUtils.smoothstep(f.tl ?? -9, 0, 0.8);
    cable.rotation.z = -0.5 * k;
    cable.position.set(-4.2 * k * 0.2, 0, 0);
  };
  return {root, update, M};
}
