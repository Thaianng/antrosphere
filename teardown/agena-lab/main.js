// Lab: the Agena D Target Vehicle builder (GATV-5003) as exported, free, docked with Gemini 8, cutaway and under its
// ascent shroud, in a low sun against black like the Gemini 8 photos (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildAgena} from '../../scripts/crafts/agena.mjs';

// [label, scene, local target (agena frame: +y forward, -z top), az (deg, 0 = from the +x side), dist, elev (deg)]
const VIEWS = [
  ['whole, side (S66-25782)', 'free', [0, 4.0, 0], 20, 12.5, 8],
  ['whole, from ahead', 'free', [0, 4.0, 0], 55, 12, 20],
  ['TDA, cone and status panel', 'free', [0, 7.5, -0.3], 65, 3.4, 35],
  ['status panel, crew view', 'free', [0, 7.36, -0.72], 90, 0.95, 35],
  ['forward section skin', 'free', [0, 6.0, -0.4], 20, 2.8, 30],
  ['tank skin and fairing', 'free', [0, 4.0, -0.5], -10, 2.4, 30],
  ['aft rack, SPS, N2 spheres (P10)', 'free', [0, 1.4, 0], -35, 4.5, 18],
  ['engine from behind', 'free', [0, 0.5, 0], -125, 3.8, 20],
  ['docked with Gemini 8', 'docked', [0, 9.0, 0], 25, 16, 15],
  ['docked: cone, notch, index bar', 'docked', [0, 7.75, -0.7], 70, 2.4, 45],
  ['cutaway: tank and propellants', 'cut', [0, 4.2, 0], 10, 10, 10],
  ['ascent shroud', 'ascent', [0, 5.5, 0], 20, 8.5, 12],
];

runSim({duration: VIEWS.length, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070a');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 2000);
  scene.add(new THREE.HemisphereLight('#9fb6d6', '#28313c', 0.5)); // earthshine from below-ish
  const sun = new THREE.DirectionalLight('#fff6ea', 3.2);
  scene.add(sun, sun.target);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#0a0c10');
  const earth = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), new THREE.MeshBasicMaterial({color: '#8fb0d8', side: THREE.BackSide}));
  env.add(earth);
  const cloud = new THREE.Mesh(new THREE.SphereGeometry(49, 32, 16, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.2), new THREE.MeshBasicMaterial({color: '#dfe6ee', side: THREE.BackSide}));
  env.add(cloud);
  scene.environment = pm.fromScene(env).texture;
  scene.environmentIntensity = 1.0;

  // the vehicle lies horizontal: its +y (forward) along world +x, its -z (top) up
  const holder = (o) => {
    const h = new THREE.Group();
    h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0)));
    h.add(o); scene.add(h); h.updateMatrixWorld(true); return h;
  };
  const free = buildAgena();
  const docked = buildAgena({docked: true});
  const cut = buildAgena({fill: 0.25});
  const ascent = buildAgena({shroud: true, lights: false});
  const H = {free: holder(free.root), docked: holder(docked.root), cut: holder(cut.root), ascent: holder(ascent.root)};
  // cutaway: hide the outer skins (and the fairings), keep everything inside
  cut.root.traverse((o) => { if (o.isMesh && /skin|fairing|lip band|outer|inner wall|inner frame|adapter inside/i.test(o.name)) o.visible = false; });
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
      cam.lookAt(tw);
      sun.position.copy(tw).add(new THREE.Vector3(Math.sin(a + 0.9) * 30, 22, Math.cos(a + 0.9) * 30));
      sun.target.position.copy(tw);
      r.render(scene, cam);
      return {};
    },
  };
});
