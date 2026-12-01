// Lab: the Viking Orbiter builder (VO-75) alone, as the cruise stack with the lander capsule, stowed for launch, cutaway,
// and close-ups of every part, in a hard sun against black like the JPL photos (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildVikingOrbiter, buildVikingStack} from '../../scripts/crafts/viking-orbiter.mjs';

// [label, scene, target (model frame: +y = Sun side), az (deg, 0 = from +z), dist, elev (deg)]
const VIEWS = [
  ['orbiter, whole (from the Sun side)', 'vo', [0, 0.2, 0], 35, 15, 30],
  ['orbiter, whole (lander side)', 'vo', [0, 0, 0], 210, 14, -30],
  ['cruise stack with the capsule', 'stack', [0, -0.8, 0], 25, 15, 12],
  ['stowed for launch', 'stowed', [0, 0.2, 0], 30, 9, 15],
  ['bus bays 14-16, 1: louvres, plates, corner shields', 'vo', [1.25, -0.23, -0.35], 100, 2.6, 8],
  ['propulsion module, SECs, engine', 'vo', [0, 1.2, 0], 15, 3.6, 20],
  ['engine on its gimbal', 'vo', [0, 1.75, 0], 60, 1.2, 15],
  ['HGA on its az/el gimbal', 'vo', [1.25, -0.4, 1.25], 15, 3.0, 25],
  ['scan platform (VIS, IRTM, MAWD)', 'vo', [-1.45, -1.05, 1.45], -10, 2.2, -5],
  ['solar wing front, mid hinge', 'vo', [3.3, 0, 0], 40, 2.6, 40],
  ['wing back, relay helix (+z)', 'vo', [0, -0.3, 4.0], 60, 2.4, -35],
  ['wing tip jets (+x, yaw/roll)', 'vo', [4.95, 0, -0.1], 50, 0.8, 20],
  ['LGA post and Canopus tracker', 'vo', [-0.9, 1.0, -0.4], -60, 3.2, 20],
  ['capsule base cover, bioshield base, VLCA', 'stack', [0, -2.1, 0], 200, 6.5, -15],
  ['cutaway: tanks and propellants', 'cut', [0, 0.6, 0], 25, 4.2, 15],
];

runSim({duration: VIEWS.length, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070a');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 2000);
  scene.add(new THREE.HemisphereLight('#b8c0cc', '#2a2622', 0.4));
  const sun = new THREE.DirectionalLight('#fff6ea', 3.2);
  scene.add(sun, sun.target);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#0a0c10');
  const mars = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4), new THREE.MeshBasicMaterial({color: '#4a3a32', side: THREE.BackSide}));
  env.add(mars);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(48, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.15), new THREE.MeshBasicMaterial({color: '#ffffff', side: THREE.BackSide}));
  env.add(glow);
  scene.environment = pm.fromScene(env).texture;
  scene.environmentIntensity = 1.0;

  const vo = buildVikingOrbiter();
  const stack = buildVikingStack();
  const stowed = buildVikingStack({wings: 0, hga: 'stowed'});
  const cut = buildVikingOrbiter({fill: 0.6});
  const H = {vo: vo.root, stack: stack.root, stowed: stowed.root, cut: cut.root};
  for (const o of Object.values(H)) scene.add(o);
  cut.root.traverse((o) => { if (o.isMesh && /enclosure|closure|SEC |Solar energy|Pressurant|tank wall/i.test(o.name)) o.visible = false; });
  cut.root.traverse((o) => { if (o.name === 'Solar energy controller') o.visible = false; });
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.min(VIEWS.length - 1, Math.floor(t));
      const [, which, tl, az, d, el] = VIEWS[k];
      for (const [n, o] of Object.entries(H)) o.visible = n === which;
      const tw = new THREE.Vector3(...tl);
      const a = az * Math.PI / 180, e = el * Math.PI / 180;
      cam.position.set(tw.x + d * Math.cos(e) * Math.sin(a), tw.y + d * Math.sin(e), tw.z + d * Math.cos(e) * Math.cos(a));
      cam.lookAt(tw);
      sun.position.copy(tw).add(new THREE.Vector3(Math.sin(a + 0.8) * 20, 30, Math.cos(a + 0.8) * 20));
      sun.target.position.copy(tw);
      r.render(scene, cam);
      return {};
    },
  };
});
