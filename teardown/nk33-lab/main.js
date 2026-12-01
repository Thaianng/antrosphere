// Lab: the NK-33 / AJ26-62 builders (scripts/crafts/nk33.mjs) as exported, the stored NK-33 under its tarpaulin, and the
// N1 checks (Block A's 30 NK-15 from below, L3 inside the fairing) — stills for review, not shipped.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildNK33, buildAJ26, buildNK33Covered, NK33} from '../../scripts/crafts/nk33.mjs';
import {buildN1} from '../../scripts/crafts/n1.mjs';

const X = NK33.tpX;
// [label, scene, target, az (deg, 0 = from +z, 90 = from +x), dist, elev (deg), setup?]
const VIEWS = [
  ['NK-33, three-quarter (TPA side)', 'nk33', [0, 1.9, 0], 55, 9.5, 8],
  ['NK-33, the other side', 'nk33', [0, 1.9, 0], 235, 9.5, 8],
  ['NK-33 turbopump and plumbing', 'nk33', [X, 2.5, 0], 75, 2.2, 8],
  ['NK-33 preburner, turbine, hot-gas duct, truss', 'nk33', [0.3, 3.0, 0], 20, 1.7, 22],
  ['NK-33 nozzle from below', 'nk33', [0, 0.4, 0], 30, 3.4, -58],
  ['NK-33 up the throat (injector face)', 'nk33', [0, 1.8, 0], 0, 2.6, -86],
  ['NK-33 nozzle band and return lines', 'nk33', [0, 0.7, -0.75], 195, 1.6, 6],
  ['AJ26-62, three-quarter', 'aj26', [0, 1.9, 0], 55, 9.5, 8],
  ['AJ26 gimbal block and actuators', 'aj26', [-0.2, 3.0, -0.2], 225, 2.0, 18],
  ['AJ26 gimballed +6 deg pitch', 'aj26g', [0, 1.9, 0], 0, 9.5, 5],
  ['AJ26 TPA side (EM actuators, solenoid valves)', 'aj26', [X, 2.5, 0], 110, 2.2, 10],
  ['NK-33 under tarpaulin', 'covered', [0, 2.1, 0], 30, 10, 12],
  ['storage row', 'row', [2.6, 2.0, -1.4], 25, 17, 16],
  ['N1 Block A base from below', 'n1', [0, 0, 0], 20, 30, -62],
  ['N1 outer ring engines, close', 'n1', [0, 0.6, 6.9], 15, 7, -30],
  ['N1 aft bay opened: NK-15 turbopumps', 'n1open', [0, 1.6, 6.9], 10, 9, 8],
  ['N1 L3 in the fairing (half 1 off)', 'n1cut', [0, 80, 0], 90, 30, 3],
  ['N1 LK in the adapter, legs folded (adapter off)', 'n1cut2', [0, 79.2, 0], 90, 13, 5],
];

runSim({duration: VIEWS.length, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b0c0e');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 3000);
  scene.add(new THREE.HemisphereLight('#c9d3de', '#3a342c', 0.55));
  const sun = new THREE.DirectionalLight('#fff3e2', 3.0);
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#9fb6d6', 0.8);
  scene.add(fill);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#1a1c20');
  const box = new THREE.Mesh(new THREE.BoxGeometry(40, 20, 40), new THREE.MeshBasicMaterial({color: '#30343a', side: THREE.BackSide}));
  env.add(box);
  for (const [x, z] of [[-8, 0], [8, 4], [0, -9]]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(6, 2), new THREE.MeshBasicMaterial({color: '#f4efe6', side: THREE.DoubleSide})); l.position.set(x, 9, z); l.rotation.x = Math.PI / 2; env.add(l); }
  scene.environment = pm.fromScene(env).texture;
  const floorMat = new THREE.MeshStandardMaterial({color: '#4a4844', roughness: 0.9});
  const holder = (o, floor) => {
    const h = new THREE.Group(); h.add(o); scene.add(h);
    if (floor) { const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat); f.rotation.x = -Math.PI / 2; f.position.y = floor; h.add(f); }
    return h;
  };
  const nk = buildNK33();
  const aj = buildAJ26();
  const ajg = buildAJ26(); ajg.setGimbal(6, 0);
  const cov = buildNK33Covered();
  const H = {nk33: holder(nk.root), aj26: holder(aj.root), aj26g: holder(ajg.root), covered: holder(cov.root, 0)};
  const row = new THREE.Group();
  for (let i = 0; i < 6; i++) { const c = buildNK33Covered({seed: i + 2, engine: i === 0}); c.root.position.set((i % 3) * 2.6, 0, Math.floor(i / 3) * -2.8); row.add(c.root); }
  H.row = holder(row, 0);
  const n1 = buildN1();
  H.n1 = holder(n1.root);
  const n1c = buildN1();
  n1c.root.getObjectByName('L3 fairing half 1').visible = false;
  H.n1cut = holder(n1c.root);
  const n1d = buildN1();
  n1d.root.getObjectByName('L3 fairing half 1').visible = false;
  n1d.root.traverse((o) => { if (o.isMesh && /Internal adapter segment|Blok D radiator|Blok G skirt/.test(o.name)) o.visible = false; });
  H.n1cut2 = holder(n1d.root);
  const n1e = buildN1();
  n1e.root.traverse((o) => { if (o.isMesh && /skirt|Base heat shield|Block A shell|grime|Grid fin|line fairing|Roll engine/i.test(o.name)) o.visible = false; });
  H.n1open = holder(n1e.root);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.min(VIEWS.length - 1, Math.floor(t));
      const [, which, tl, az, d, el] = VIEWS[k];
      for (const [n, h] of Object.entries(H)) h.visible = n === which;
      const tw = new THREE.Vector3(...tl);
      const a = az * Math.PI / 180, e = el * Math.PI / 180;
      cam.position.set(tw.x + d * Math.cos(e) * Math.sin(a), tw.y + d * Math.sin(e), tw.z + d * Math.cos(e) * Math.cos(a));
      cam.near = d > 20 ? 0.5 : 0.02; cam.updateProjectionMatrix();
      cam.lookAt(tw);
      const big = which.startsWith('n1') ? 60 : 12;
      sun.position.copy(tw).add(new THREE.Vector3(Math.sin(a + 0.8) * big, big * 0.8, Math.cos(a + 0.8) * big));
      sun.target.position.copy(tw);
      fill.position.copy(tw).add(new THREE.Vector3(-Math.sin(a + 0.8) * big, el < 0 ? -big : big * 0.2, -Math.cos(a + 0.8) * big));
      r.render(scene, cam);
      return {};
    },
  };
});
