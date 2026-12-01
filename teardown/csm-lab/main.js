// Lab: the Apollo 11 CSM-107 Columbia builder (Block II) and the DSKY prop as exported: whole views like AS11-44-6581,
// close-ups of the hatch, probe, ring, RCS quad, radiators, HGA, SPS, the cabin cutaway, the DSKY with the 1202 alarm,
// and docked with LM-5 Eagle; low sun against black (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildApolloCSM, buildApolloCSMDockedLM} from '../../scripts/crafts/apollo-csm.mjs';
import {buildDSKY} from '../../scripts/crafts/dsky.mjs';

// [label, scene, local target (CSM frame: +y forward, +z hatch), az (deg, 0 = from world +z), dist, elev (deg)]
const VIEWS = [
  ['whole, hatch side', 'csm', [0, -1.8, 0], 15, 19, 10],
  ['whole, from ahead (AS11-44-6581)', 'csm', [0, -1.6, 0], 55, 18, 18],
  ['whole, HGA side', 'csm', [0, -2.6, 0], -140, 19, 22],
  ['CM: tape, windows, RCS', 'csm', [0, 1.5, 0.9], 30, 5.2, 18],
  ['crew hatch, closed', 'csm', [0, 1.42, 1.3], 8, 2.4, 22],
  ['crew hatch, open', 'open', [0, 1.42, 1.3], 25, 3.0, 22],
  ['docking probe (extended) and ring', 'csm', [0, 3.3, 0], 70, 2.3, 25],
  ['ring, probe removed', 'open', [0, 3.1, 0], 75, 2.0, 45],
  ['forward heat shield off', 'fhs', [0, 2.7, 0], 65, 3.6, 30],
  ['RCS quad', 'csm', [0.25, -1.0, 1.95], 12, 1.9, 15],
  ['ECS radiator, scimitar', 'csm', [1.9, -2.2, -0.3], 10, 5.0, -55],
  ['fairing, EPS radiators, umbilical', 'csm', [0, 0.25, -1.95], 165, 3.2, 12],
  ['high-gain antenna', 'csm', [-1.75, -4.1, -3.0], 200, 4.2, 30],
  ['SPS nozzle', 'csm', [0, -5.4, 0], -110, 7.5, 15],
  ['cutaway: cabin and console', 'cut', [0, 1.2, 0.1], 10, 4.6, 35],
  ['cutaway: SM sectors', 'cut', [0, -2.0, 0], 30, 9, 25],
  ['DSKY: 1202', 'dsky', [0, 0, 0.17], 0, 0.42, 4],
  ['DSKY: three-quarter', 'dsky', [0, 0, 0.12], 35, 0.5, 18],
  ['docked with Eagle (translunar)', 'docked', [0, 4.0, 0], 30, 24, 12],
  ['docked: ring to tunnel', 'docked', [0, 3.3, 0], 15, 4.5, 20],
];

runSim({duration: VIEWS.length, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070a');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 2000);
  const hemi = new THREE.HemisphereLight('#9fb6d6', '#28313c', 0.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff6ea', 3.2);
  scene.add(sun, sun.target);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#0a0c10');
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), new THREE.MeshBasicMaterial({color: '#6f93c4', side: THREE.BackSide})));
  env.add(new THREE.Mesh(new THREE.SphereGeometry(49, 32, 16, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.18), new THREE.MeshBasicMaterial({color: '#e6ecf2', side: THREE.BackSide})));
  const sunGlow = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 8), new THREE.MeshBasicMaterial({color: '#ffffff'}));
  sunGlow.position.set(30, 25, 20);
  env.add(sunGlow);
  scene.environment = pm.fromScene(env).texture;
  scene.environmentIntensity = 1.0;

  // the CSM lies horizontal: its +y (forward) along world +x, its +z (hatch) toward world +z
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1));
  const holder = (o, flat = false) => {
    const h = new THREE.Group();
    if (!flat) h.quaternion.setFromRotationMatrix(basis);
    h.add(o); scene.add(h); h.updateMatrixWorld(true); return h;
  };
  const csm = buildApolloCSM({probe: 1, hga: 1, hgaYaw: 20, hgaPitch: -30});
  const open = buildApolloCSM({hatch: 1, probe: false});
  const fhs = buildApolloCSM({probe: false});
  fhs.setForwardShield(0.35);
  const cut = buildApolloCSM({});
  const docked = buildApolloCSMDockedLM({lmGear: 'stowed'});
  const dsky = buildDSKY({alarm: '1202'});
  const H = {csm: holder(csm.root), open: holder(open.root), fhs: holder(fhs.root), cut: holder(cut.root), docked: holder(docked.root), dsky: holder(dsky.root, true)};
  cut.root.traverse((o) => {
    if (o.isMesh && /heat shield|Cabin wall|sill|window|Crew hatch|Hatch|CM RCS|SM skin|fairing|radiator|beam cap|quad|R-4D|scimitar|light|beacon|Spotlight|Umbilical|Fairing lip|SM forward bulkhead/i.test(o.name) && !/console|DSKY/i.test(o.name)) o.visible = false;
  });
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.min(VIEWS.length - 1, Math.floor(t));
      const [, which, tl, az, d, el] = VIEWS[k];
      for (const [n, h] of Object.entries(H)) h.visible = n === which;
      const tw = new THREE.Vector3(...tl).applyMatrix4(H[which].matrixWorld);
      const a = az * Math.PI / 180, e = el * Math.PI / 180;
      cam.position.set(tw.x + d * Math.cos(e) * Math.sin(a), tw.y + d * Math.sin(e), tw.z + d * Math.cos(e) * Math.cos(a));
      cam.near = Math.max(0.005, d / 200);
      cam.updateProjectionMatrix();
      cam.lookAt(tw);
      sun.position.copy(tw).add(new THREE.Vector3(Math.sin(a + 0.9) * 30, 22, Math.cos(a + 0.9) * 30));
      sun.target.position.copy(tw);
      sun.intensity = which === 'dsky' ? 1.2 : 3.2;
      r.render(scene, cam);
      return {};
    },
  };
});
