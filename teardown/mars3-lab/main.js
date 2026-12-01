// Lab: the Mars 2/3 builders (M-71) as exported: the stack in cruise, the orbiter alone, the descent vehicle, the
// aeroshell separating, the station landed with petals open and PrOP-M out, cutaways; low sun against black (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildMars3, buildMars3Orbiter, buildMars3Lander, MARS3_MAT} from '../../scripts/crafts/mars3.mjs';

// [label, scene, target, az (deg, 0 = from +z), dist, elev (deg)]
const VIEWS = [
  ['stack, whole (dish side)', 'stack', [0, 2.0, 0], 25, 13, 12],
  ['stack, from the radiator side', 'stack', [0, 2.0, 0], 200, 13, 18],
  ['stack from below: engine, module, cover', 'stack', [0, 0.6, 0], 60, 6, -30],
  ['orbiter: tank, wings, dish', 'orbiter', [0, 1.4, 0], 40, 8, 10],
  ['dish feed and ribs', 'orbiter', [0, 1.8, 1.3], 150, 4.0, 10],
  ['instrument module equipment', 'orbiter', [0, 0.85, 0], 120, 4.0, 8],
  ['lander: cone, joint frame, chute module', 'lander', [0, 1.3, 0], 30, 6.5, 12],
  ['lander from below: heat shield, transfer motor', 'lander', [0, 0.6, 0], 60, 5, -35],
  ['aeroshell separating', 'sep', [0, 0.6, 0], 40, 8, 10],
  ['landed station', 'landed', [0, 0.45, -0.2], 30, 4.2, 22],
  ['landed: petals, antennas, cameras', 'landed', [0, 0.7, 0], 150, 2.6, 30],
  ['landed: PrOP-M and manipulator', 'landed', [0, 0.2, -1.1], 110, 1.6, 25],
  ['station closed (cover off)', 'closed', [0, 1.15, 0], 40, 3.0, 25],
  ['cutaway: propellants, chute packs', 'cut', [0, 2.3, 0], 210, 9, 10],
];

runSim({duration: VIEWS.length, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070a');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 2000);
  scene.add(new THREE.HemisphereLight('#a6b2c4', '#34302c', 0.45));
  const sun = new THREE.DirectionalLight('#fff3e4', 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 80});
  scene.add(sun, sun.target);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#0b0c10');
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), new THREE.MeshBasicMaterial({color: '#8a8580', side: THREE.BackSide})));
  scene.environment = pm.fromScene(env).texture;
  scene.environmentIntensity = 0.9;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#8a5a3e', roughness: 1}));
  ground.receiveShadow = true;
  scene.add(ground);

  const shadow = (o) => { o.root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); scene.add(o.root); return o; };
  const M = MARS3_MAT();
  const S = {
    stack: shadow(buildMars3({mat: M})),
    orbiter: shadow(buildMars3Orbiter({mat: M})),
    lander: shadow(buildMars3Lander({mat: M})),
    sep: shadow(buildMars3Lander({mat: M, state: 'separated', drop: 1.4})),
    landed: shadow(buildMars3Lander({mat: M, state: 'landed'})),
    closed: shadow(buildMars3Lander({mat: M})),
    cut: shadow(buildMars3({mat: M})),
  };
  S.sep.root.position.y = 1.8;
  S.lander.root.position.y = 0.2;
  // closed: the station alone (cone, joint frame, cover and chute module hidden)
  S.closed.groups.aeroshell.visible = false;
  S.closed.groups.jointFrame.visible = false;
  S.closed.pivots.upperCover.visible = false;
  S.closed.pivots.parachute.visible = false;
  S.cut.root.traverse((o) => { if (o.isMesh && /Propellant tank|Upper cover outer|Parachute container|container lid|heat shield|inner skin/i.test(o.name)) o.visible = false; });
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.min(VIEWS.length - 1, Math.floor(t));
      const [, which, tl, az, d, el] = VIEWS[k];
      for (const [n, o] of Object.entries(S)) o.root.visible = n === which;
      ground.visible = which === 'landed';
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
