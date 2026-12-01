// Lab: the BepiColombo builder on a turntable (not shipped); the film's t picks the view.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildBepi} from '../../scripts/crafts/bepicolombo.mjs';

runSim({duration: 16, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.NeutralToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfe3e6');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 2000);
  scene.add(new THREE.HemisphereLight('#f4f8ff', '#9aa2a8', 1.3));
  const sun = new THREE.DirectionalLight('#fff3e2', 2.6);
  sun.position.set(30, 40, 60);
  scene.add(sun);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#cfd6dc');
  scene.environment = pm.fromScene(env).texture;
  const A = buildBepi();
  const B = buildBepi();
  B.root.position.x = 40;
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  B.root.traverse((o) => { if (o.material && !o.material.isShaderMaterial) { o.material = o.material.clone(); o.material.clippingPlanes = [clip]; } });
  B.setMioDeploy(0, 0);
  const C = buildBepi();
  C.root.position.set(-40, 0, 0);
  C.groups.mtm.visible = false; C.groups.mosif.visible = false; C.groups.mpo.visible = false;
  C.setMioDeploy(0.3, 1);
  scene.add(A.root, B.root, C.root);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.floor(t / 2);
      const views = [
        [0, 0.5, 0, 0.7, 42, 18], [0, 1, 0, 0.7, 14, 14], [0, 1, 0, 3.6, 14, 10], [0, -1.5, 0, 0.5, 9, -35],
        [40, 1, 0, 0.0, 12, 8], [40, 2.6, 0, 0.3, 6, 25], [-40, 2.5, 0, 0.6, 9, 30], [0, 3.2, 0, 0.6, 5, 40],
      ];
      const [tx, ty, tz, az, d, el] = views[k];
      cam.position.set(tx + d * Math.cos(el * 0.01745) * Math.sin(az), ty + d * Math.sin(el * 0.01745), tz + d * Math.cos(el * 0.01745) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      r.render(scene, cam);
      return {};
    },
  };
});
