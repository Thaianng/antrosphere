// The Titan IIIE-Centaur TC-7 built from code, in metres, against NASA's launch photos (9141931, 9141932) and the
// station drawing of the TC-6/TC-7 flight data report (heights in flight.js R). Frame: +y up the stack from the Stage I
// nozzle exits, the two solid motors on +x and -x, +z toward the camera; the section cuts the +z half away, through the
// same plane as the Voyager craft riding on top (voyager-shared/craft.js, booms folded, propulsion module on).
// update(s) poses it from the flight state: grain burning back, tanks draining, flames, the pieces leaving; plus the
// display state (section, explode, isolate).
import * as THREE from 'three';
import {buildCraft} from '../voyager-shared/craft.js';
import {plume} from './exhaust.js';
import {EV, R} from './flight.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});
const lathe = (prof, seg = 64) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg);
function mesh(geo, mat, f) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (f) f(m);
  return m;
}
const cyl = (r, y0, y1, mat, seg = 64, open = true) => mesh(new THREE.CylinderGeometry(r, r, y1 - y0, seg, 1, open), mat, (m) => (m.position.y = (y0 + y1) / 2));
/** a cylinder with lengthwise corrugation, like the shroud's aluminium skin */
function ribbed(r, y0, y1, n, depth, mat) {
  const g = new THREE.CylinderGeometry(r, r, y1 - y0, n * 4, 1, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + (depth / r) * (Math.cos(a * n) > 0 ? 1 : -1) * 0.5;
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return mesh(g, mat, (m) => (m.position.y = (y0 + y1) / 2));
}
const ROD = new THREE.CylinderGeometry(1, 1, 1, 8, 1);
const Yax = new V3(0, 1, 0);
function rod(a, b, r, mat) {
  const d = new V3().subVectors(b, a);
  return mesh(ROD, mat, (m) => {
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(Yax, d.clone().normalize());
    m.scale.set(r, d.length(), r);
  });
}

// ------------------------------------------------------------ a canvas decal on a cylinder band
function decal(r, y0, y1, a0, a1, draw, px = 512) {
  const h = y1 - y0;
  const w = r * (a1 - a0);
  const c = document.createElement('canvas');
  c.width = px;
  c.height = Math.max(8, Math.round((px * h) / w));
  const g = c.getContext('2d');
  draw(g, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = std('#ffffff', 0.6, 0.0, {map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  // CylinderGeometry measures theta from +z toward +x
  return mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true, a0, a1 - a0), mat, (m) => {
    m.position.y = (y0 + y1) / 2;
    m.castShadow = false;
  });
}

// ------------------------------------------------------------ nozzle detail
/** a tube-wall normal map: one brazed tube per period, repeated around the bell */
const TUBES = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 4;
  const g = c.getContext('2d');
  for (let x = 0; x < 32; x++) {
    const nx = ((x + 0.5) / 32) * 2 - 1;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx));
    g.fillStyle = `rgb(${Math.round((nx * 0.5 + 0.5) * 255)},128,${Math.round((nz * 0.5 + 0.5) * 255)})`;
    g.fillRect(x, 0, 1, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
})();
const tubeMap = (n) => {
  const t = TUBES.clone();
  t.repeat.set(n, 1);
  t.needsUpdate = true;
  return t;
};
/** a bell from the throat (rt at yt) to the exit (re at ye): steep out of the throat, nearly straight at the lip */
const bell = (rt, re, yt, ye, n = 18, k = 1.75) => Array.from({length: n + 1}, (_, i) => {
  const s = i / n;
  return [rt + (re - rt) * (1 - (1 - s) ** k), yt + (ye - yt) * s];
});
/** chamber -> throat -> bell, as one lathe profile (top first) */
const chamberBell = ({rc, yc, rt, yt, re, ye, k}) => [[rc, yc], [rc, yc - (yc - yt) * 0.45], [rt * 1.15, yt + (yc - yt) * 0.18], ...bell(rt, re, yt, ye, 20, k)];
/** a lathe for a profile written top to bottom (nozzles): reversed so the faces point outward */
const latheDown = (prof, seg) => lathe([...prof].reverse(), seg);
const inset = (prof, d) => prof.map(([r, y]) => [Math.max(0.01, r - d), y]);
const ring = (r, y, t, mat) => mesh(new THREE.TorusGeometry(r, t, 8, 64), mat, (m) => {
  m.rotation.x = Math.PI / 2;
  m.position.y = y;
});

// ------------------------------------------------------------ the build
export function buildRocket() {
  const M = {
    white: std('#efeeea', 0.58),
    band: std('#1c1e21', 0.6),
    skin: std('#b8b1a2', 0.46, 0.6, {envMapIntensity: 0.6, side: THREE.DoubleSide}), // Titan core: bare aluminium, tan in the photos
    skinIn: std('#8e8a82', 0.6, 0.3, {side: THREE.DoubleSide}),
    srmCase: std('#efeeea', 0.58, 0.0, {side: THREE.DoubleSide}),
    css: std('#c4c8cc', 0.4, 0.78, {envMapIntensity: 0.6, side: THREE.DoubleSide}),
    cssWhite: std('#f1f1ee', 0.55, 0.0, {side: THREE.DoubleSide}),
    orange: std('#d8542a', 0.6),
    ablative: std('#2a2826', 0.85),
    lr87: std('#5d564d', 0.5, 0.6),
    rl10: std('#99a0a8', 0.35, 0.85, {envMapIntensity: 0.6}),
    steel: std('#a9adb2', 0.4, 0.8, {envMapIntensity: 0.55}),
    shield: std('#d3cbb4', 0.32, 0.82, {envMapIntensity: 0.6, side: THREE.DoubleSide}), // Centaur radiation shield, aluminized
    pvf: std('#f3f3f0', 0.6, 0.0, {side: THREE.DoubleSide}),
    dark: std('#3a3d42', 0.55, 0.3),
    grain: std('#6b665e', 0.85, 0.0, {side: THREE.DoubleSide}),
    bore: std('#c9773f', 0.8, 0.0, {emissive: new THREE.Color('#e8641e'), emissiveIntensity: 0, side: THREE.DoubleSide}),
    n2o4: std('#a5481f', 0.3, 0.0, {transparent: true, opacity: 0.9, side: THREE.DoubleSide}),
    a50: std('#e3d79f', 0.3, 0.0, {transparent: true, opacity: 0.85, side: THREE.DoubleSide}),
    lox: std('#86b4e0', 0.25, 0.0, {transparent: true, opacity: 0.88, side: THREE.DoubleSide}),
    lh2: std('#d9ecf7', 0.25, 0.0, {transparent: true, opacity: 0.6, side: THREE.DoubleSide}),
    // nozzle insides: soot, the throat glowing while it burns (userData.glow names the engine)
    sootSrm: std('#1c1a19', 0.92, 0.0, {side: THREE.BackSide, emissive: new THREE.Color('#ff6a1e'), emissiveIntensity: 0, userData: {glow: 'srm'}}),
    sootS1: std('#25211e', 0.9, 0.0, {side: THREE.BackSide, emissive: new THREE.Color('#ff7a30'), emissiveIntensity: 0, userData: {glow: 's1'}}),
    sootS2: std('#25211e', 0.9, 0.0, {side: THREE.BackSide, emissive: new THREE.Color('#ff7a30'), emissiveIntensity: 0, userData: {glow: 's2'}}),
    sootCen: std('#30333a', 0.8, 0.2, {side: THREE.BackSide, emissive: new THREE.Color('#9fb4ff'), emissiveIntensity: 0, userData: {glow: 'cen'}}),
    lr87Bell: std('#6a6257', 0.48, 0.65, {envMapIntensity: 0.6, normalMap: tubeMap(150), normalScale: new THREE.Vector2(0.45, 0.45)}),
    rl10Bell: std('#a3a8ae', 0.36, 0.85, {envMapIntensity: 0.65, normalMap: tubeMap(180), normalScale: new THREE.Vector2(0.6, 0.6)}),
    cork: std('#b08d62', 0.95), // the exit closures: cork over a thin shell
    lr91Ext: std('#3b3835', 0.62, 0.35, {envMapIntensity: 0.5}), // radiation-cooled extension, dark
    ablShell: std('#3a3734', 0.72, 0.25, {envMapIntensity: 0.5}), // the SRM nozzle's steel shell over the ablative
    cutGrain: std('#7a7369', 0.85, 0.0, {side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1}),
  };
  const root = new THREE.Group();
  const parts = {};
  const anchors = {};
  const anchor = (k, parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchors[k] = o;
  };
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const group = (k, parent = root) => {
    const g = new THREE.Group();
    g.name = k;
    parent.add(g);
    if (k) parts[k] = g;
    return g;
  };
  const rc = R.core / 2;

  // ============================================================ SOLID ROCKET MOTORS (UA1205), two
  const srm = group('srm');
  const srms = [];
  const grains = [];
  for (const side of [1, -1]) {
    const g = new THREE.Group();
    g.position.x = side * R.srmX;
    srm.add(g);
    srms.push(g);
    const r = R.srmD / 2;
    // aft skirt, case, forward closure, nose fairing (a cone with a rounded tip, ~1.45 diameters)
    g.add(cyl(r, R.srmAftSkirt[0], R.srmFwd[1], M.srmCase, 72));
    g.add(mesh(lathe([[r, R.srmFwd[1]], [r * 0.985, R.srmFwd[1] + 0.9], [r * 0.82, R.srmFwd[1] + 2.2], [r * 0.5, R.srmTop - 0.75], [r * 0.24, R.srmTop - 0.18], [0.0005, R.srmTop]], 72), M.srmCase));
    g.add(mesh(lathe([[r * 0.94, R.srmAftSkirt[0]], [r, R.srmAftSkirt[0] + 0.05]], 72), M.srmCase));
    // black rings at the segment joints and the closures
    const joints = [R.srmAft[1], ...[1, 2, 3, 4].map((i) => R.srmAft[1] + i * R.srmSeg), R.srmFwd[0]];
    for (const y of joints) g.add(cyl(r + 0.012, y - 0.06, y + 0.06, M.band, 72, false));
    // the nozzle: ablative exit cone canted 6° outward
    const nz = new THREE.Group();
    nz.position.y = R.srmAftSkirt[0] + 0.25;
    nz.rotation.z = side * R.srmNozzle.cant * D2R;
    // an ablative cone in a steel shell: the shell's flange at the motor, two stiffening bands, a rolled lip at the exit;
    // inside, black char, the throat glowing while the motor burns
    const cone = Array.from({length: 13}, (_, i) => {
      const u = i / 12;
      return [0.48 + (1.25 - 0.48) * u ** 0.86, -2.3 * u];
    });
    nz.add(mesh(latheDown([[0.42, 0.25], [0.5, 0.12], ...cone], 72), M.ablShell));
    nz.add(mesh(latheDown(inset([[0.36, 0.25], [0.4, 0.05], ...cone], 0.07), 72), M.sootSrm));
    nz.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.22, 48), M.steel, (m) => (m.position.y = 0.36)));
    nz.add(ring(0.6, 0.25, 0.045, M.dark));
    for (const y of [-0.85, -1.65]) nz.add(ring(0.48 + (1.25 - 0.48) * (-y / 2.3) ** 0.86 + 0.012, y, 0.028, M.dark));
    nz.add(ring(1.25, -2.3, 0.05, M.steel));
    g.add(nz);
    // the TVC tank (N2O4 for liquid injection) strapped along the aft segments, toward -z
    const tvc = cyl(R.srmTVC.d / 2, R.srmTVC.from, R.srmTVC.to, M.srmCase, 32, false);
    tvc.position.set(0, tvc.position.y, -(r + R.srmTVC.d / 2 - 0.08));
    g.add(tvc);
    g.add(mesh(new THREE.SphereGeometry(R.srmTVC.d / 2, 24, 12), M.srmCase, (m) => m.position.set(0, R.srmTVC.to, tvc.position.z)));
    // the orange panel with the motor number, low on the core side
    g.add(decal(r + 0.006, 2.5, 4.5, side > 0 ? -2.1 : 1.6, side > 0 ? -1.6 : 2.1, (c, w, h) => {
      c.fillStyle = '#d8542a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff';
      c.font = `700 ${h * 0.5}px Inter, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(side > 0 ? 'I' : 'II', w / 2, h * 0.5);
    }, 256));
    // three black ports near the nose
    for (let i = 0; i < 3; i++) g.add(mesh(new THREE.CircleGeometry(0.07, 16), M.band, (m) => m.position.set(0, R.srmTop - 2.4 - i * 0.28, r * 0.62 + 0.02 + i * 0.05)));
    // staging rockets: four at the nose skirt, four aft
    for (const y of [R.srmFwd[1] + 0.4, R.srmAftSkirt[0] + 0.7])
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        g.add(mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.5, 12), M.dark, (m) => {
          m.position.set(Math.cos(a) * (r + 0.02), y, Math.sin(a) * (r + 0.02));
          m.rotation.z = Math.PI / 2 - 0.4;
        }));
      }
    // attach struts to the core: aft (thrust) and forward
    for (const y of [3.0, 19.6]) {
      g.add(rod(new V3(-side * r, y, 0.5), new V3(-side * (R.srmX - rc), y, 0.4), 0.06, M.steel));
      g.add(rod(new V3(-side * r, y, -0.5), new V3(-side * (R.srmX - rc), y, -0.4), 0.06, M.steel));
    }
    // the grain: five cast segments around a bore that grows as it burns; cut faces for the section
    const gr = new THREE.Group();
    g.add(gr);
    const y0 = R.srmAft[0] + 0.4;
    const y1 = R.srmFwd[1] - 0.3;
    const bore = mesh(new THREE.CylinderGeometry(1, 1, y1 - y0, 48, 1, true), M.bore, (m) => (m.position.y = (y0 + y1) / 2));
    gr.add(bore);
    const outer = cyl(r - 0.05, y0, y1, M.grain, 72);
    gr.add(outer);
    const faces = [1, -1].map((s) => mesh(new THREE.PlaneGeometry(1, y1 - y0), M.cutGrain, (m) => (m.position.y = (y0 + y1) / 2)));
    faces.forEach((f) => gr.add(f));
    grains.push({gr, bore, faces, rc: r - 0.05});
    anchor(side > 0 ? 'srm' : 'srm2', g, side * r, 15, 0);
  }
  anchor('srmNozzle', srms[0], 0.9, -0.4, 0);
  anchor('srmGrain', srms[0], 0, 11, 0);
  // exhaust
  // aluminized solid propellant: a near-opaque white-gold core, an orange burning sheath, faint diamonds
  const srmFlames = srms.map((g, i) => {
    const p = plume({r0: 1.22, r1: 4.4, len: 44, core: '#fff6e0', mid: '#ffd36e', edge: '#ffa046', diam: 0.3, dense: 2.6, sheath: 1.0, flow: 70, seed: 1 + i, hot: 3.2, warm: 1.45, flat: 0.82, coreW: 1.35});
    p.position.set(0, R.srmAftSkirt[0] + 0.25 - 2.3, 0);
    p.rotation.z = (i ? -1 : 1) * R.srmNozzle.cant * D2R;
    g.add(p);
    return p;
  });

  // ============================================================ TITAN STAGE I (LR87-AJ-11)
  const s1 = group('s1');
  s1.add(cyl(rc, R.s1Eng[1] - 0.6, R.s1Inter[1], M.skin, 72));
  // tanks inside: domes, the common splice, propellant
  const tankDome = (y, up, mat) => mesh(lathe(Array.from({length: 9}, (_, i) => {
    const a = (i / 8) * (Math.PI / 2);
    return [Math.cos(a) * (rc - 0.03), y + (up ? 1 : -1) * Math.sin(a) * 0.75];
  }).reverse().map(([r, yy]) => [r, yy]), 48), mat);
  s1.add(tankDome(R.s1Fuel[0] + 0.75, false, M.skinIn), tankDome(R.s1Fuel[1] - 0.05, true, M.skinIn), tankDome(R.s1Ox[0] + 0.05, false, M.skinIn), tankDome(R.s1Ox[1] - 0.75, true, M.skinIn));
  const liquid = (y0, y1, mat, parent) => {
    const m = mesh(new THREE.CylinderGeometry(rc - 0.06, rc - 0.06, 1, 48, 1, false), mat, (o) => (o.castShadow = false));
    m.userData.span = [y0, y1];
    parent.add(m);
    return m;
  };
  const s1Fuel = liquid(R.s1Fuel[0] + 0.3, R.s1Fuel[1] - 0.4, M.a50, s1);
  const s1Ox = liquid(R.s1Ox[0] + 0.3, R.s1Ox[1] - 0.6, M.n2o4, s1);
  // the oxidizer feed line runs down the outside of the fuel tank
  s1.add(cyl(0.12, R.s1Eng[1], R.s1Ox[0] + 0.4, M.steel, 16, false).translateX(rc + 0.1).translateZ(-0.4));
  // interstage with blast ports
  s1.add(cyl(rc + 0.005, R.s1Inter[0], R.s1Inter[1], M.skin, 72));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    s1.add(mesh(new THREE.PlaneGeometry(0.45, 0.9), M.band, (m) => {
      m.position.set(Math.sin(a) * (rc + 0.012), R.s1Inter[0] + 1.2, Math.cos(a) * (rc + 0.012));
      m.rotation.y = a;
    }));
  }
  // engine compartment: skirt, heat shield, two chambers
  s1.add(mesh(new THREE.CylinderGeometry(rc, rc, 0.08, 72), M.dark, (m) => (m.position.y = R.s1Eng[1] - 0.6)));
  // at T-0 the chambers wear cork-faced closures over their exits (blown off when Stage I lights, T+111 s)
  const closures = [];
  const lr87 = (x) => {
    const e = new THREE.Group();
    e.position.x = x;
    const cap = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 40), M.cork);
    cap.position.y = -0.03;
    e.add(cap);
    closures.push(cap);
    // tube-wall chamber and bell (15:1), a lip ring, the turbine exhaust duct down the side
    const prof = chamberBell({rc: 0.3, yc: 2.45, rt: 0.19, yt: 1.95, re: 0.57, ye: 0.0, k: 1.7});
    e.add(mesh(latheDown(prof, 64), M.lr87Bell));
    e.add(mesh(latheDown(inset(prof, 0.03), 64), M.sootS1));
    e.add(ring(0.575, 0.0, 0.03, M.lr87));
    e.add(ring(0.42, 0.75, 0.022, M.lr87));
    e.add(cyl(0.3, 2.45, 2.75, M.lr87, 24, false));
    e.add(ring(0.31, 2.45, 0.035, M.steel));
    e.add(rod(new V3(0.32, 2.45, -0.2), new V3(0.66, 0.6, -0.36), 0.075, M.lr87));
    e.add(mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.22, 16), M.dark, (m) => m.position.set(0.68, 0.5, -0.37)));
    e.add(mesh(new THREE.BoxGeometry(0.42, 0.5, 0.42), M.dark, (m) => m.position.set(0, 2.55, 0.42)));
    e.add(cyl(0.08, 2.6, R.s1Eng[1] - 0.6, M.steel, 12, false));
    return e;
  };
  s1.add(lr87(0.62), lr87(-0.62));
  // markings: the row of black squares, UNITED STATES down the side, the vehicle number
  s1.add(decal(rc + 0.004, 4.0, 18.8, -0.42, 0.42, (c, w, h) => {
    c.fillStyle = '#16181b';
    const sq = w * 0.16;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) c.fillRect(w * 0.18 + i * sq * 2.2, h * 0.07 + j * sq, sq, sq);
    c.fillRect(w * 0.18, h * 0.07 + sq * 2, sq * 3.2, sq * 0.9);
    c.font = `700 ${w * 0.11}px Inter, sans-serif`;
    c.textAlign = 'center';
    const txt = 'UNITED STATES';
    let k = 0;
    for (const ch of txt) {
      c.fillText(ch, w * 0.5, h * 0.22 + k * w * 0.13);
      k++;
    }
    c.font = `700 ${w * 0.1}px Inter, sans-serif`;
    c.fillText('7', w * 0.7, h * 0.03);
  }, 256));
  anchor('s1', s1, 0, 15, rc);
  anchor('s1Eng', s1, 0.62, 1.2, 0.5);
  anchor('s1Ox', s1, 0, 15.5, 0);
  anchor('s1Fuel', s1, 0, 7.0, 0);
  // Aerozine-50 / N2O4 high up: translucent, salmon-orange, open
  const s1Flames = [0.62, -0.62].map((x, i) => {
    const p = plume({r0: 0.56, r1: 2.6, len: 22, core: '#ffeedd', mid: '#ff9c55', edge: '#d8492e', diam: 0.55, dense: 0.75, hot: 2.6, warm: 1.2, sheath: 0.55, flow: 45, seed: 4 + i});
    p.position.set(x, 0, 0);
    s1.add(p);
    return p;
  });

  // ============================================================ TITAN STAGE II (LR91-AJ-11) + the Centaur interstage adapter
  const s2 = group('s2');
  s2.add(cyl(rc, R.s2Aft[0], R.s2Fwd[1], M.skin, 72));
  s2.add(tankDome(R.s2Fuel[0] + 0.6, false, M.skinIn), tankDome(R.s2Ox[0] + 0.05, false, M.skinIn), tankDome(R.s2Ox[1] - 0.7, true, M.skinIn));
  const s2Fuel = liquid(R.s2Fuel[0] + 0.1, R.s2Fuel[1] - 0.1, M.a50, s2);
  const s2Ox = liquid(R.s2Ox[0] + 0.15, R.s2Ox[1] - 0.5, M.n2o4, s2);
  // LR91: a short tube-wall bell, then the long dark radiation-cooled extension (joint ring between)
  {
    const yt = R.s2Nozzle.top - 0.3;
    const prof = bell(0.22, 0.8, yt, R.s2Nozzle.bottom, 22, 1.8);
    const j = 8;
    s2.add(mesh(latheDown([[0.27, R.s2Nozzle.top], [0.25, yt + 0.12], ...prof.slice(0, j + 1)], 64), M.lr87Bell));
    s2.add(mesh(latheDown(prof.slice(j), 64), M.lr91Ext));
    s2.add(mesh(latheDown(inset([[0.25, R.s2Nozzle.top], ...prof], 0.03), 64), M.sootS2));
    s2.add(ring(prof[j][0] + 0.01, prof[j][1], 0.03, M.steel));
    s2.add(ring(0.8, R.s2Nozzle.bottom, 0.025, M.lr87));
  }
  s2.add(cyl(0.3, R.s2Nozzle.top, R.s2Aft[1] + 0.2, M.lr87, 24, false));
  s2.add(decal(rc + 0.004, 24.0, 25.4, -0.25, 0.25, (c, w, h) => {
    c.fillStyle = '#16181b';
    c.font = `700 ${h * 0.6}px Inter, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('7', w * 0.5, h * 0.5);
  }, 128));
  // retro rockets recessed in the aft skirt
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    s2.add(mesh(new THREE.CircleGeometry(0.1, 14), M.band, (m) => {
      m.position.set(Math.sin(a) * (rc + 0.006), 25.9, Math.cos(a) * (rc + 0.006));
      m.rotation.y = a;
    }));
  }
  // ISA: the white corrugated band under the shroud's boattail; it stays with the Titan
  s2.add(ribbed(rc, R.isa[0], R.cssBoattail[0] + 0.02, 60, 0.03, M.cssWhite));
  s2.add(cyl(rc, R.cssBoattail[0], R.isa[1], M.skin, 72));
  anchor('s2', s2, 0, 26.5, rc);
  anchor('s2Eng', s2, 0.7, 20.6, 0);
  anchor('s2Ox', s2, 0, 27.2, 0);
  const s2Flame = plume({r0: 0.78, r1: 3.2, len: 20, core: '#ffe7cf', mid: '#ff9f68', edge: '#d65a3c', diam: 0.35, dense: 0.8, sheath: 0.35, flow: 40, seed: 7});
  s2Flame.position.y = R.s2Nozzle.bottom;
  s2.add(s2Flame);

  // ============================================================ CENTAUR D-1T
  const cen = group('centaur');
  cen.add(cyl(rc - 0.02, R.cLox[0] + 0.2, R.cLh2[1], M.shield, 72));
  // aft bulkhead: white PVF shield, an ellipsoid dome down into the ISA
  cen.add(mesh(lathe(Array.from({length: 10}, (_, i) => {
    const a = (i / 9) * (Math.PI / 2);
    return [Math.sin(a) * (rc - 0.02), R.cLox[0] + 0.2 - Math.cos(a) * 1.0];
  }), 64), M.pvf));
  // intermediate bulkhead (LOX below, LH2 above), the forward dome
  cen.add(mesh(lathe(Array.from({length: 10}, (_, i) => {
    const a = (i / 9) * (Math.PI / 2);
    return [Math.sin(a) * (rc - 0.04), R.cLox[1] + 0.2 - Math.cos(a) * 0.9];
  }), 48), M.steel));
  cen.add(mesh(lathe(Array.from({length: 10}, (_, i) => {
    const a = (i / 9) * (Math.PI / 2);
    return [Math.cos(a) * (rc - 0.02), R.cLh2[1] + Math.sin(a) * 0.55];
  }), 64), M.shield));
  const cLox = liquid(R.cLox[0] + 0.25, R.cLox[1], M.lox, cen);
  const cLh2 = liquid(R.cLox[1] + 0.25, R.cLh2[1] - 0.05, M.lh2, cen);
  // equipment module + stub adapter up to the Voyager adapter
  cen.add(mesh(lathe([[rc - 0.02, R.cTop[0] + 0.35], [1.35, R.cTop[0] + 0.8], [0.95, R.cTop[1]]], 48), M.dark));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cen.add(mesh(new THREE.BoxGeometry(0.36, 0.22, 0.26), M.steel, (m) => {
      m.position.set(Math.sin(a) * 1.18, R.cTop[0] + 0.72, Math.cos(a) * 1.18);
      m.rotation.y = a;
    }));
  }
  // two RL10A-3-3 under the aft bulkhead, on a thrust barrel
  cen.add(cyl(0.64, R.rl10.top, R.cLox[0] - 0.55, M.dark, 32, false));
  const rl10s = [R.rl10.x, -R.rl10.x].map((x) => {
    const e = new THREE.Group();
    e.position.set(x, R.rl10.top - R.rl10.len, 0);
    // the injector and turbopump on top, then the brazed tube bundle bell (one piece, 180 tubes), a hatband ring
    const prof = chamberBell({rc: 0.15, yc: R.rl10.len - 0.42, rt: 0.08, yt: R.rl10.len - 0.72, re: 0.5, ye: 0.0, k: 1.85});
    e.add(mesh(latheDown([[0.12, R.rl10.len], [0.16, R.rl10.len - 0.3], ...prof], 64), M.rl10Bell));
    e.add(mesh(latheDown(inset(prof, 0.02), 64), M.sootCen));
    e.add(ring(0.5, 0.0, 0.02, M.rl10));
    e.add(ring(0.38, 0.42, 0.018, M.rl10));
    e.add(mesh(new THREE.BoxGeometry(0.26, 0.24, 0.2), M.dark, (m) => m.position.set(0.17, R.rl10.len - 0.3, 0)));
    cen.add(e);
    return e;
  });
  void rl10s;
  // four H2O2 attitude clusters on the aft bulkhead
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    cen.add(mesh(new THREE.BoxGeometry(0.2, 0.16, 0.2), M.dark, (m) => m.position.set(Math.sin(a) * 1.3, R.cLox[0] - 0.05, Math.cos(a) * 1.3)));
  }
  anchor('centaur', cen, 0, 35.6, rc);
  anchor('cLox', cen, 0, 32.9, 0);
  anchor('cLh2', cen, 0, 35.8, 0);
  anchor('rl10', cen, 0.6, 30.6, 0.3);
  // hydrogen in vacuum: a faint blue-violet bloom, almost nothing
  const cenFlames = [R.rl10.x, -R.rl10.x].map((x, i) => {
    const p = plume({r0: 0.49, r1: 3.0, len: 12, core: '#eef2ff', mid: '#aebfff', edge: '#7584e6', diam: 0.0, dense: 0.45, sheath: 0.15, flow: 30, seed: 9 + i});
    p.position.set(x, R.rl10.top - R.rl10.len, 0);
    cen.add(p);
    return p;
  });

  // ============================================================ CENTAUR STANDARD SHROUD: two clamshell halves + the boattail
  const css = group('css');
  const rs = R.cssD / 2;
  // the boattail cone stays on the ISA (FACTS A6), so it rides with the Titan's second stage
  s2.add(mesh(lathe([[rc, R.cssBoattail[0]], [rs, R.cssBoattail[1]]], 72), M.css));
  const halves = [1, -1].map((side) => {
    const h = new THREE.Group();
    css.add(h);
    // a hinge at the base on the outside edge: the half rotates outward about it
    const hinge = new THREE.Group();
    hinge.position.set(side * rs, R.cssSkirt[0], 0);
    h.add(hinge);
    const body = new THREE.Group();
    body.position.set(-side * rs, -R.cssSkirt[0], 0);
    hinge.add(body);
    // half a cylinder: theta range covers x side>0 -> [0, PI] measured from +z toward +x
    const a0 = side > 0 ? 0 : Math.PI;
    const half = (r0, y0, y1, mat, ribs = 0) => {
      const g = new THREE.CylinderGeometry(r0, r0, y1 - y0, 96, 1, true, a0, Math.PI);
      if (ribs) {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i);
          const z = p.getZ(i);
          const a = Math.atan2(z, x);
          const k = 1 + (Math.cos(a * ribs) > 0 ? 0.004 : -0.004);
          p.setX(i, x * k);
          p.setZ(i, z * k);
        }
        g.computeVertexNormals();
      }
      return mesh(g, mat, (m) => (m.position.y = (y0 + y1) / 2));
    };
    body.add(half(rs, R.cssSkirt[0], R.cssTank[0] + 1.1, M.cssWhite, 90));
    body.add(half(rs, R.cssTank[0] + 1.1, R.cssPayload[1], M.css, 90));
    // the biconic nose: 15° then steeper to a 0.61 m spherical tip
    const nose = new THREE.LatheGeometry(
      [[rs, R.cssNose[0]], [rs * 0.985, R.cssNose[0] + 0.25], [1.42, R.cssNose[0] + 3.0], [0.75, R.cssNose[1] - 0.45], [0.42, R.cssNose[1] - 0.12], [0.0005, R.cssNose[1]]].map(([r, y]) => new THREE.Vector2(r, y)),
      64,
      a0 + Math.PI / 2,
      Math.PI,
    );
    // LatheGeometry measures phi from +x... rotate so it matches the cylinder halves
    body.add(mesh(nose, M.cssWhite, (m) => (m.rotation.y = -Math.PI / 2)));
    // rings at the field joints
    for (const y of [R.cssTank[0], R.cssEquip[0], R.cssPayload[0], R.cssNose[0]]) body.add(half(rs + 0.012, y - 0.04, y + 0.04, M.band));
    // access doors and antenna patches, the number 7
    body.add(decal(rs + 0.008, 37.0, 42.8, a0 + 0.3, a0 + Math.PI - 0.3, (c, w, h) => {
      const sq = (x, y, s, col) => {
        c.fillStyle = col;
        c.fillRect(x * w, y * h, s * w, s * w);
      };
      if (side > 0) {
        sq(0.62, 0.32, 0.045, '#2b2e33');
        sq(0.7, 0.32, 0.045, '#2b2e33');
        sq(0.55, 0.52, 0.035, '#b9862f');
        sq(0.74, 0.55, 0.035, '#b9862f');
        c.fillStyle = '#16181b';
        c.font = `700 ${w * 0.04}px Inter, sans-serif`;
        c.fillText('7', w * 0.6, h * 0.86);
      } else {
        sq(0.3, 0.4, 0.045, '#2b2e33');
        sq(0.42, 0.6, 0.035, '#b9862f');
      }
    }, 1024));
    return {hinge, side};
  });
  anchor('css', css, rs, 41, 0.6);
  anchor('cssNose', css, 0, 46.3, 1.0);

  // ============================================================ VOYAGER on its adapter
  const voy = group('voyager');
  voy.add(mesh(lathe([[0.8, R.adapter[0]], [0.5, R.adapter[1]]], 48), M.steel));
  const craft = buildCraft();
  craft.root.position.y = R.adapter[1] + 2.235 + 0.05;
  voy.add(craft.root);
  anchor('voyager', voy, 0, craft.root.position.y + 0.9, 1.0);
  anchor('pm', voy, 0, craft.root.position.y - 1.6, 0.5);
  anchors.mag = craft.anchors.mag; // the 13 m Astromast, named once it is out
  // the adapter stays on the Centaur
  const voyAdapter = voy.children[0];
  voy.remove(voyAdapter);
  cen.add(voyAdapter);

  // ------------------------------------------------------------ materials for the ghosting and the section
  const clipMats = [];
  for (const [k, g] of Object.entries(parts)) {
    const set = new Map();
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      if (k === 'voyager' && o !== voy.children[0] && craft.root.getObjectById(o.id)) return; // the craft ghosts itself
      const own = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
        if (!set.has(m)) {
          const c = m.clone();
          c.userData.base = {opacity: m.opacity, transparent: m.transparent};
          set.set(m, c);
          clipMats.push(c);
        }
        return set.get(m);
      });
      o.material = Array.isArray(o.material) ? own : own[0];
    });
    g.userData.mats = [...set.values()];
  }

  // explode directions (metres at explode = 1)
  // everything moves up (the stack stands on its pad): the same gaps as before, Stage I stays on the launch stand
  const EXPLODE = {srm: new V3(0, 0, 0), s1: new V3(0, 0, 0), s2: new V3(0, 4, 0), centaur: new V3(0, 9, 0), css: new V3(0, 6, 0), voyager: new V3(0, 15, 0)};

  // ------------------------------------------------------------ pose
  const setLiquid = (m, k) => {
    const [y0, y1] = m.userData.span;
    const h = Math.max(0.001, (y1 - y0) * Math.min(1, Math.max(0, k)));
    m.visible = k > 0.002;
    m.scale.y = h;
    m.position.y = y0 + h / 2;
  };
  /**
   * s: flight state from flight.js stateAt plus the display: section, explode, focus, focusK, widen (plume spread)
   */
  function update(s) {
    const ex = s.explode ?? 0;
    const sec = s.section ?? 0;
    const sk = s.sepK;
    // --- solid motors: grain burning back from a 1.1 m bore, the case glowing inside while it burns
    const rIn = (k) => Math.sqrt(grains[0].rc ** 2 - Math.max(0, k) * (grains[0].rc ** 2 - 0.55 ** 2));
    const rin = rIn(s.left.srm);
    for (const g of grains) {
      g.bore.scale.set(rin, 1, rin);
      g.faces.forEach((f, i) => {
        const w = g.rc - rin;
        f.scale.x = Math.max(0.001, w);
        f.position.x = (i ? -1 : 1) * (rin + w / 2);
        f.visible = sec > 0.6 && s.left.srm > 0.002;
      });
      g.gr.visible = s.left.srm > 0.002 || sec > 0;
    }
    M.bore.emissiveIntensity = 0.0;
    for (const g of grains) g.bore.material.emissiveIntensity = 0.45 * s.burn.srm;
    // the motors leave: out, down, tumbling outward; the staging rockets push them clear
    srms.forEach((g, i) => {
      const side = i ? -1 : 1;
      const k = sk.srm;
      g.position.set(side * (R.srmX + 26 * k + 2.2 * ex), -70 * k * k, 0);
      g.rotation.z = -side * 32 * D2R * k;
      g.visible = k < 0.999;
    });
    const clock = s.clock ?? s.t;
    srmFlames.forEach((p) => p.userData.set(s.burn.srm, s.widen ?? 1, clock));
    const glow = {srm: s.burn.srm, s1: s.burn.s1, s2: s.burn.s2, cen: s.burn.cen};
    for (const m of clipMats) if (m.userData.glow) m.emissiveIntensity = (m.userData.glow === 'cen' ? 0.25 : 0.45) * glow[m.userData.glow];
    // --- tanks draining
    setLiquid(s1Fuel, s.left.s1);
    setLiquid(s1Ox, s.left.s1);
    setLiquid(s2Fuel, s.left.s2);
    setLiquid(s2Ox, s.left.s2);
    setLiquid(cLox, s.left.cen);
    setLiquid(cLh2, s.left.cen);
    // --- stage I falls away (the second stage lit inside the interstage first)
    parts.s1.position.set(0, EXPLODE.s1.y * ex - 30 * sk.s1 - 60 * sk.s1 * sk.s1, 0);
    parts.s1.rotation.z = 0.25 * sk.s1;
    parts.s1.visible = sk.s1 < 0.999;
    s1Flames.forEach((p) => p.userData.set(s.burn.s1, s.widen ?? 1, clock));
    closures.forEach((c, i) => {
      const k = Math.max(0, s.t - EV.s1Ign);
      c.visible = k < 3;
      c.position.set((i ? -1 : 1) * 3 * k, -0.03 - 40 * k * k - 12 * k, 0);
      c.rotation.z = (i ? -1 : 1) * 2.4 * k;
    });
    // --- stage II and the ISA, after Titan/Centaur separation
    parts.s2.position.set(0, EXPLODE.s2.y * ex - 40 * sk.titan * sk.titan, 0);
    parts.s2.visible = sk.titan < 0.999;
    s2Flame.userData.set(s.burn.s2, s.widen ?? 1, clock);
    // --- the shroud: halves swing out on their base hinges to ~60°, then fly off
    const kc = sk.css;
    for (const h of halves) {
      const open = Math.min(1, kc / 0.35);
      h.hinge.rotation.z = -h.side * 62 * D2R * open * open;
      h.hinge.parent.position.set(h.side * (14 * Math.max(0, kc - 0.35)) + h.side * 2.5 * ex, -18 * Math.max(0, kc - 0.35) ** 2 + 9.5 * ex, 0);
    }
    parts.css.visible = kc < 0.999;
    // --- Centaur: backs away after spacecraft separation
    parts.centaur.position.set(0, EXPLODE.centaur.y * ex - 9 * sk.sc, 0);
    parts.centaur.visible = sk.sc < 0.999;
    cenFlames.forEach((p) => p.userData.set(s.burn.cen, 1, clock));
    // --- Voyager
    parts.voyager.position.set(0, EXPLODE.voyager.y * ex, 0);
    const cs = {
      deploy: s.deploy,
      scan: [180, -20],
      hours: s.t / 3600,
      burn: s.burn.pm,
      puff: () => 0,
      section: sec,
      explode: 0,
      focus: s.focus && s.focus !== 'voyager' ? '_' : null,
      focusK: s.focus && s.focus !== 'voyager' ? s.focusK : 0,
      wave: 0,
    };
    craft.update(cs);
    // --- section: the +z half cut away through the axis
    section.constant = sec > 0.001 ? 30 - sec * 30 : 1e6;
    for (const m of clipMats) {
      if (m.isShaderMaterial) m.clipping = true;
      m.clippingPlanes = sec > 0.001 ? [section] : [];
    }
    // --- isolate: everything but the focused part fades to a ghost
    const fk = s.focusK ?? 0;
    for (const [k, g] of Object.entries(parts)) {
      const ghost = s.focus && s.focus !== k ? fk : 0;
      for (const m of g.userData.mats) {
        const b = m.userData.base;
        if (ghost > 0.001) {
          m.transparent = true;
          m.opacity = b.opacity * (1 - 0.9 * ghost);
          m.depthWrite = ghost < 0.5;
        } else {
          m.transparent = b.transparent;
          m.opacity = b.opacity;
          m.depthWrite = !b.transparent;
        }
      }
      g.traverse((o) => {
        if (o.isMesh) o.castShadow = !(s.focus && s.focus !== k && fk > 0.5);
      });
    }
  }

  return {root, parts, anchors, update, section, materials: M, craft, EXPLODE};
}
