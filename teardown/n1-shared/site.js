// Site 110 at Baikonur (one of its two pads; they are twins ~500 m apart), built from code in metres: the steppe, the
// concrete apron, the launch table (a ring 12 m outside, 9 m inside, 24 hold points under the base reference ring),
// the flame pit with three exhaust channels at 120 deg, the 145 m rotating service tower parked on its circular rail
// (outer diameter 60 m) on the far side, two 185 m lightning masts, the rails of the transporter-erector (two tracks
// 18 m apart), floodlight towers for the night launches. Numbers: FACTS.md §4 ([E] where FACTS says so: the tower's
// footprint, the channel lengths, the masts' positions). Frame (the pad frame): origin on the vehicle axis at the deck,
// +y up, +x down range (azimuth 62.8 deg), the channels at 0, 120 and 240 deg from +x round to +z.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const SITE = {
  table: {rOut: 6, rIn: 4.5, hold: 24, rHold: 7.6},
  pit: {r: 10.5, depth: 22, channel: {w: 16, len: 190, az: [180, 300, 60]}}, // channels point away from the tower [E]
  tower: {r: 30, az: 0, w: 22, d: 16, H: 145}, // parked on the rail behind the rocket, seen from the camera side [E]
  masts: [[150, 120], [150, -60]], // [r, az] [E]
  rails: {gap: 18, az: 180}, // the erector's tracks run out from the pad [S 18 m] (direction E)
  apron: 130,
};
const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});
function mesh(geo, mat, f) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (f) f(m);
  return m;
}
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
const polar = (r, az) => new V3(Math.cos(az * D2R) * r, 0, Math.sin(az * D2R) * r);

/** a ground texture: steppe in late autumn (dry grass, salt pans), drawn once */
function steppeTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#a39577';
  g.fillRect(0, 0, 512, 512);
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const k = rnd();
    g.fillStyle = k < 0.5 ? `rgba(120,108,80,${0.12 + 0.2 * rnd()})` : k < 0.85 ? `rgba(190,178,148,${0.1 + 0.2 * rnd()})` : `rgba(92,90,70,${0.15 + 0.2 * rnd()})`;
    g.fillRect(x, y, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  for (let i = 0; i < 14; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const gr = g.createRadialGradient(x, y, 0, x, y, 20 + rnd() * 50);
    gr.addColorStop(0, 'rgba(214,206,186,.35)');
    gr.addColorStop(1, 'rgba(214,206,186,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function concreteTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#b9b6ae';
  g.fillRect(0, 0, 256, 256);
  let s = 5;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? '90,88,84' : '220,218,212'},${0.05 + 0.1 * rnd()})`;
    g.fillRect(rnd() * 256, rnd() * 256, 2, 2);
  }
  g.strokeStyle = 'rgba(70,68,64,.35)';
  g.lineWidth = 1.5;
  for (let i = 0; i <= 4; i++) {
    g.beginPath();
    g.moveTo(i * 64, 0);
    g.lineTo(i * 64, 256);
    g.moveTo(0, i * 64);
    g.lineTo(256, i * 64);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function buildSite() {
  const M = {
    steppe: std('#ffffff', 0.95, 0, {map: steppeTex()}),
    concrete: std('#ffffff', 0.9, 0, {map: concreteTex()}),
    soot: std('#3c3a37', 0.95),
    steel: std('#8b8f93', 0.5, 0.6),
    tower: std('#c9c6bd', 0.6, 0.35),
    towerDark: std('#6f716f', 0.6, 0.4),
    red: std('#b23b2c', 0.6, 0.2),
    rail: std('#5b5d5f', 0.4, 0.8),
    lamp: std('#fff6dc', 0.4, 0, {emissive: new THREE.Color('#fff2cc'), emissiveIntensity: 0}),
  };
  M.steppe.map.repeat.set(160, 160);
  M.concrete.map.repeat.set(18, 18);
  const root = new THREE.Group();
  root.name = 'Site 110';
  const anchors = {};
  const anchor = (k, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    root.add(o);
    anchors[k] = o;
  };
  // ---- ground: the steppe out to the horizon haze, the apron
  root.add(mesh(new THREE.CircleGeometry(9000, 96).rotateX(-Math.PI / 2), M.steppe, (m) => (m.position.y = -0.3)));
  const apron = new THREE.Shape();
  apron.absarc(0, 0, SITE.apron, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, SITE.pit.r, 0, Math.PI * 2, true);
  apron.holes.push(hole);
  root.add(mesh(new THREE.ShapeGeometry(apron, 96).rotateX(-Math.PI / 2), M.concrete, (m) => (m.position.y = -0.02)));
  // ---- the pit and the three channels (open cuts sloping down out of the pit)
  const P = SITE.pit;
  root.add(mesh(new THREE.CylinderGeometry(P.r, P.r, P.depth, 64, 1, true), M.soot, (m) => {
    m.position.y = -P.depth / 2;
    m.material = M.soot.clone();
    m.material.side = THREE.BackSide;
  }));
  root.add(mesh(new THREE.CircleGeometry(P.r, 48).rotateX(-Math.PI / 2), M.soot, (m) => (m.position.y = -P.depth)));
  const dirs = [];
  for (const az of P.channel.az) {
    const dir = polar(1, az);
    dirs.push(dir);
    const g = new THREE.Group();
    g.rotation.y = -az * D2R;
    root.add(g);
    // floor ramping up from the pit bottom to grade; walls on both sides (dark soot near the pit)
    const L = P.channel.len;
    const floor = mesh(new THREE.PlaneGeometry(L, P.channel.w), M.soot, (m) => {
      m.rotation.x = -Math.PI / 2;
      m.rotation.order = 'YXZ';
    });
    const slope = Math.atan2(P.depth, L);
    floor.rotation.set(-Math.PI / 2, slope, 0, 'XYZ');
    floor.position.set(P.r + L / 2, -P.depth / 2, 0);
    g.add(floor);
    for (const s of [-1, 1]) {
      const wall = mesh(new THREE.PlaneGeometry(L, P.depth), M.concrete.clone(), (m) => (m.material.side = THREE.DoubleSide));
      wall.position.set(P.r + L / 2, -P.depth / 2, (s * P.channel.w) / 2);
      g.add(wall);
    }
  }
  // ---- the launch table: the ring, 24 hold points under the base reference ring [S]
  const T = SITE.table;
  root.add(mesh(new THREE.RingGeometry(T.rIn, T.rOut, 64).rotateX(-Math.PI / 2), M.steel, (m) => (m.position.y = -1.2)));
  root.add(mesh(new THREE.CylinderGeometry(T.rOut, T.rOut, 1.2, 64, 1, true), M.steel, (m) => (m.position.y = -1.8)));
  for (let k = 0; k < T.hold; k++) {
    const a = (k / T.hold) * 360 + 7.5;
    const p0 = polar(T.rOut - 0.3, a).setY(-1.2);
    const p1 = polar(T.rHold, a).setY(-0.15);
    root.add(rod(p0, p1, 0.22, M.steel));
    root.add(mesh(new THREE.BoxGeometry(0.7, 0.4, 0.5), M.steel, (m) => {
      m.position.copy(p1);
      m.rotation.y = -a * D2R;
    }));
  }
  // four table legs down into the pit
  for (const a of [45, 135, 225, 315]) root.add(rod(polar(T.rOut - 0.5, a).setY(-1.6), polar(P.r - 0.6, a).setY(-P.depth + 2), 0.6, M.towerDark));
  anchor('table', ...polar(T.rHold, 100).setY(-0.3).toArray());
  anchor('pit', ...polar(P.r * 0.6, 300).setY(-8).toArray());
  // ---- the rotating service tower, parked on the rail: a lattice box 145 m [S], its footprint E
  const Tw = SITE.tower;
  const tw = new THREE.Group();
  tw.position.copy(polar(Tw.r + Tw.d / 2, Tw.az));
  tw.rotation.y = -Tw.az * D2R;
  root.add(tw);
  {
    const geos = [];
    const legs = [[-Tw.d / 2, -Tw.w / 2], [Tw.d / 2, -Tw.w / 2], [Tw.d / 2, Tw.w / 2], [-Tw.d / 2, Tw.w / 2]];
    const step = 6;
    const rodGeo = (a, b, r) => {
      const d = new V3().subVectors(b, a);
      const g = new THREE.CylinderGeometry(r, r, d.length(), 5, 1, true);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Yax, d.clone().normalize()));
      g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray());
      return g;
    };
    for (const [x, z] of legs) geos.push(rodGeo(new V3(x, 0, z), new V3(x * 0.8, Tw.H, z * 0.8), 0.55));
    for (let y = 0; y < Tw.H - 1; y += step) {
      const k0 = 1 - 0.2 * (y / Tw.H);
      const k1 = 1 - 0.2 * ((y + step) / Tw.H);
      for (let i = 0; i < 4; i++) {
        const [ax, az] = legs[i];
        const [bx, bz] = legs[(i + 1) % 4];
        geos.push(rodGeo(new V3(ax * k0, y, az * k0), new V3(bx * k0, y, bz * k0), 0.22));
        geos.push(rodGeo(new V3(ax * k0, y, az * k0), new V3(bx * k1, y + step, bz * k1), 0.15));
      }
    }
    const merged = mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)));
    tw.add(mesh(merged, M.tower));
    // working platforms facing the rocket, a crane head, red/white warning bands on top
    for (let y = 20; y < Tw.H - 10; y += 15) tw.add(mesh(new THREE.BoxGeometry(Tw.d * 0.9, 1.2, Tw.w * 0.85), M.towerDark, (m) => m.position.set(0, y, 0)));
    tw.add(mesh(new THREE.BoxGeometry(Tw.d * 1.3, 6, 6), M.red, (m) => m.position.set(-Tw.d * 0.3, Tw.H + 3, 0)));
    // the rail bogies
    for (const s of [-1, 1]) tw.add(mesh(new THREE.BoxGeometry(Tw.d + 4, 3, 4), M.towerDark, (m) => m.position.set(0, 1.5, (s * Tw.w) / 2)));
  }
  // the circular rail
  for (const r of [Tw.r - 2, Tw.r + Tw.d + 2]) root.add(mesh(new THREE.TorusGeometry(r, 0.25, 6, 160).rotateX(Math.PI / 2), M.rail, (m) => (m.position.y = 0.05)));
  anchor('tower', ...polar(Tw.r, Tw.az).setY(90).toArray());
  // ---- lightning masts 185 m [S], red/white bands
  for (const [r, az] of SITE.masts) {
    const p = polar(r, az);
    const g = new THREE.Group();
    g.position.copy(p);
    root.add(g);
    const H = 185;
    for (let i = 0; i < 9; i++) {
      const y0 = (i * H) / 9;
      const rr = 2.2 - (1.7 * i) / 9;
      g.add(mesh(new THREE.CylinderGeometry(rr - 0.19, rr, H / 9, 8, 1, true), i % 2 ? M.red : M.tower, (m) => (m.position.y = y0 + H / 18)));
    }
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.3, 12, 6), M.steel, (m) => (m.position.y = H + 6)));
    if (!anchors.mast) anchor('mast', p.x, 160, p.z);
  }
  // ---- the erector's two tracks (18 m apart) running out from the pad
  {
    const g = new THREE.Group();
    g.rotation.y = -SITE.rails.az * D2R;
    root.add(g);
    for (const s of [-1, 1]) for (const d of [-0.76, 0.76]) g.add(mesh(new THREE.BoxGeometry(900, 0.18, 0.12), M.rail, (m) => m.position.set(SITE.apron + 450 - 70, 0.09, s * 9 + d)));
  }
  // ---- floodlight masts (night launches)
  const lamps = [];
  for (const az of [30, 150, 270]) {
    const p = polar(95, az);
    root.add(rod(p.clone(), p.clone().setY(40), 0.5, M.towerDark));
    const lamp = mesh(new THREE.BoxGeometry(5, 3, 1), M.lamp, (m) => {
      m.position.copy(p).setY(41);
      m.lookAt(0, 30, 0);
    });
    root.add(lamp);
    const L = new THREE.SpotLight('#ffe9c4', 0, 260, 0.5, 0.6, 1.3);
    L.position.copy(lamp.position);
    L.target.position.set(0, 35, 0);
    root.add(L, L.target);
    lamps.push(L);
  }
  const update = (night) => {
    M.lamp.emissiveIntensity = night > 0.2 ? 3 : 0;
    for (const L of lamps) {
      L.intensity = night * 90000;
      L.visible = night > 0.05;
    }
  };
  return {root, anchors, update, dirs, M, SITE};
}
