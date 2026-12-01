// Lab: the Luna 16 builder (Ye-8-5) as exported: landed, in cruise, drilling, the core going into the capsule, the
// return rocket lifting off, and a cutaway; low sun against black, regolith ground (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildLuna16} from '../../scripts/crafts/luna16.mjs';

// [label, scene, target (+y up, drill on -z), az (deg, 0 = from +z), dist, elev (deg)]
const VIEWS = [
  ['landed, whole (museum view)', 'landed', [0, 1.9, 0], 35, 9.5, 12],
  ['landed, from the drill side', 'landed', [0, 1.9, -0.5], 160, 8.5, 10],
  ['KT stage: spheres, frames, engine', 'landed', [0, 0.9, 0], 70, 4.2, 8],
  ['KTDU-417 and sensors from below', 'landed', [0, 0.5, 0], 30, 3.0, -25],
  ['leg and footpad', 'landed', [1.1, 0.4, 1.1], 60, 2.0, 10],
  ['return rocket', 'landed', [0, 2.5, 0], 80, 3.2, 12],
  ['capsule, stowed drill at the hatch', 'landed', [0, 3.3, -0.3], 140, 1.6, 15],
  ['telephotometers and drill turntable', 'landed', [0, 1.6, -1.0], 170, 1.6, 20],
  ['drilling (0.35 m into the regolith)', 'drill', [0, 1.0, -1.2], 120, 4.5, 8],
  ['drill head at the ground', 'drill', [0, 0.25, -1.75], 150, 1.4, 12],
  ['core into the capsule (hatch open)', 'transfer', [0, 3.3, -0.3], 150, 1.3, 10],
  ['cruise: side packages', 'cruise', [0, 1.6, 0], 60, 7.5, 18],
  ['liftoff: return rocket leaves', 'liftoff', [0, 2.6, 0], 40, 9, 8],
  ['cutaway: propellants, capsule inside', 'cut', [0, 2.2, 0], 50, 7, 10],
];

runSim({duration: VIEWS.length, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#040508');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 2000);
  scene.add(new THREE.HemisphereLight('#8a96a8', '#3a3834', 0.35));
  const sun = new THREE.DirectionalLight('#fff6ea', 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 80});
  scene.add(sun, sun.target);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#0b0c0e');
  const gnd = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), new THREE.MeshBasicMaterial({color: '#5a5650', side: THREE.BackSide}));
  env.add(gnd);
  scene.environment = pm.fromScene(env).texture;
  scene.environmentIntensity = 0.8;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#6b665f', roughness: 1}));
  ground.receiveShadow = true;
  scene.add(ground);

  const mk = (opts) => { const o = buildLuna16(opts); o.root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); scene.add(o.root); return o; };
  const S = {
    landed: mk({}),
    drill: mk({state: 'drilling'}),
    transfer: mk({state: 'transfer'}),
    cruise: mk({state: 'cruise'}),
    liftoff: mk({state: 'liftoff', ascent: 1.6}),
    cut: mk({}),
  };
  S.cut.root.traverse((o) => { if (o.isMesh && /tank \(|Central tank \(|Peripheral tank \(|heat shield|equator weld/i.test(o.name)) o.visible = false; });
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.min(VIEWS.length - 1, Math.floor(t));
      const [, which, tl, az, d, el] = VIEWS[k];
      for (const [n, o] of Object.entries(S)) o.root.visible = n === which;
      ground.visible = which !== 'cruise';
      const tw = new THREE.Vector3(...tl);
      const a = az * Math.PI / 180, e = el * Math.PI / 180;
      cam.position.set(tw.x + d * Math.cos(e) * Math.sin(a), tw.y + d * Math.sin(e), tw.z + d * Math.cos(e) * Math.cos(a));
      cam.lookAt(tw);
      sun.position.copy(tw).add(new THREE.Vector3(Math.sin(a + 0.8) * 20, 14, Math.cos(a + 0.8) * 20));
      sun.target.position.copy(tw);
      r.render(scene, cam);
      return {};
    },
  };
});
