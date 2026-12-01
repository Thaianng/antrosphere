// Lab: the Space Shuttle orbiter builder (Atlantis, STS-71) as exported: bay open with the ODS and Spacelab, doors
// closed, speed brake open, in a low sun against black like the Mir-crew photos (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildShuttle} from '../../scripts/crafts/shuttle.mjs';

// orbiter frame: +z forward (nose at z = 0), +y up out of the bay, +x port
// [label, scene, target, az (deg, 0 = from ahead, 90 = from port), dist, elev (deg), fov]
const VIEWS = [
  ['top, bay open (STS-71 from Mir)', 'open', [0, 0, -17.5], 0, 60, 89, 40],
  ['side profile, port (orthographic-ish)', 'closed', [0, 3.2, -18.6], 90, 260, 0, 9.5],
  ['belly tiles', 'closed', [0, -2, -17.5], 0, 60, -89, 40],
  ['nose and windshield', 'closed', [0, 0.6, -4.2], 38, 15, 14, 35],
  ['cockpit windows', 'closed', [0, 2.2, -5.0], 15, 6, 22, 35],
  ['OMS pods and SSMEs from behind', 'brake', [0, 1.2, -33], 150, 19, 14, 35],
  ['ODS and APAS-89', 'open', [0, 1.0, -10.2], 55, 8.5, 32, 35],
  ['bay, radiators, Spacelab', 'open', [0, 1.0, -18], 35, 26, 38, 40],
  ['3/4 doors closed', 'closed', [0, 1.2, -18], -35, 55, 22, 35],
  ['belly tile close-up', 'closed', [1.2, -2.8, -14], 60, 3.5, -35, 35],
  ['wing: USA and flag', 'closed', [7.0, -0.8, -25.5], 120, 12, 55, 35],
  ['speed brake open, body flap', 'brake', [0, 4, -34], -120, 20, 10, 35],
];

runSim({duration: VIEWS.length, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: true});
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070a');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 4000);
  scene.add(new THREE.HemisphereLight('#9fb6d6', '#28313c', 0.5));
  const sun = new THREE.DirectionalLight('#fff6ea', 3.2);
  scene.add(sun, sun.target);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#0a0c10');
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), new THREE.MeshBasicMaterial({color: '#8fb0d8', side: THREE.BackSide})));
  env.add(new THREE.Mesh(new THREE.SphereGeometry(49, 32, 16, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.2), new THREE.MeshBasicMaterial({color: '#dfe6ee', side: THREE.BackSide})));
  scene.environment = pm.fromScene(env).texture;
  scene.environmentIntensity = 1.0;

  const S = {
    open: buildShuttle(),
    closed: buildShuttle({doors: 0, radiators: 0}),
    brake: buildShuttle({doors: 0, radiators: 0, speedbrake: 1, bodyFlap: 15, elevons: 10}),
  };
  for (const s of Object.values(S)) scene.add(s.root);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.min(VIEWS.length - 1, Math.floor(t));
      const [, which, tl, az, d, el, fov] = VIEWS[k];
      for (const [n, s] of Object.entries(S)) s.root.visible = n === which;
      const tw = new THREE.Vector3(...tl);
      const a = az * Math.PI / 180, e = el * Math.PI / 180;
      cam.fov = fov; cam.near = Math.max(0.05, d - 60); cam.far = d + 200; cam.updateProjectionMatrix();
      cam.position.set(tw.x + d * Math.cos(e) * Math.sin(a), tw.y + d * Math.sin(e), tw.z + d * Math.cos(e) * Math.cos(a));
      cam.up.set(0, 1, 0);
      if (Math.abs(el) > 80) cam.up.set(0, 0, 1);
      cam.lookAt(tw);
      sun.position.copy(tw).add(new THREE.Vector3(Math.sin(a + 0.9) * 30, 22, Math.cos(a + 0.9) * 30));
      sun.target.position.copy(tw);
      r.render(scene, cam);
      return {};
    },
  };
});
