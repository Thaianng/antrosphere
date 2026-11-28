// Lab: the Mercury capsule turning, for checking the builder (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildMercury, MC} from '../../scripts/crafts/mercury.mjs';
import {buildMercuryRedstone} from '../../scripts/crafts/mercury-redstone.mjs';

runSim({duration: 8, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.NeutralToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9db7d2');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 200);
  scene.add(new THREE.HemisphereLight('#cfe0f0', '#6a5c44', 1.2));
  const sun = new THREE.DirectionalLight('#fff3e2', 3);
  sun.position.set(5, 8, 6);
  scene.add(sun);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#8fb0d6');
  scene.environment = pm.fromScene(env).texture;
  const flight = new URLSearchParams(location.search).get('f') || 'MR3';
  const A = buildMercury({flight});
  const B = buildMercury({flight: 'MA6'});
  B.root.position.x = 3.2;
  const RS = buildMercuryRedstone();
  RS.root.position.x = -6;
  scene.add(A.root, B.root, RS.root);
  const RC = buildMercuryRedstone();
  RC.root.position.x = -10;
  scene.add(RC.root);
  RC.root.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)]; } });
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  for (const m of [A.groups.cone, A.groups.cyl, A.groups.shield, A.groups.canister])
    m.traverse((o) => {
      if (o.material) {
        o.material = o.material.clone();
        o.material.clippingPlanes = [clip];
        o.material.clipShadows = true;
      }
    });
  return {
    resize() {
      r.setSize(1600, 900, false);
    },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.floor(t / 2);
      const views = [[1.6, 1.4, 0.3, 6.5, 6], [1.6, 1.4, 3.1, 6.5, -30], [-8, 12.5, 0.25, 62, 4], [-8, 2, 0.5, 14, -8]];
      const [tx, ty, az, d, el] = views[k];
      cam.position.set(tx + d * Math.cos(el * 0.0174) * Math.sin(az), ty + d * Math.sin(el * 0.0174), d * Math.cos(el * 0.0174) * Math.cos(az));
      cam.lookAt(tx, ty, 0);
      r.render(scene, cam);
      return {};
    },
  };
});
