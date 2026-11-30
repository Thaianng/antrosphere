// Lab: the N1-L3 builder on a turntable (not shipped). ?v= picks nothing; the film's t picks the view.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildN1} from '../../scripts/crafts/n1.mjs';

runSim({duration: 16, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.NeutralToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfe3e6');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 2000);
  scene.add(new THREE.HemisphereLight('#f4f8ff', '#9aa2a8', 1.3));
  const sun = new THREE.DirectionalLight('#fff3e2', 2.6);
  sun.position.set(40, 80, 60);
  scene.add(sun);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#cfd6dc');
  scene.environment = pm.fromScene(env).texture;
  const A = buildN1();
  const B = buildN1();
  B.root.position.x = 26;
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  B.root.traverse((o) => { if (o.material && !o.material.isShaderMaterial) { o.material = o.material.clone(); o.material.clippingPlanes = [clip]; } });
  B.groups.fairing.visible = false;
  scene.add(A.root, B.root);
  // the LK alone, legs out
  const C = buildN1();
  for (const k in C.groups) C.groups[k].visible = k === 'lk';
  C.setLegs(1);
  C.root.position.set(-14, -70, 0);
  scene.add(C.root);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.floor(t / 2);
      // [tx, ty, tz, az(rad), d, el(deg)]
      const views = [
        [13, 52, 0, 0.5, 260, 4], [26, 52, 0, 0.15, 200, 3], [26, 18, 0, 0.2, 70, 6], [26, 76, 0, 0.25, 48, 4],
        [0, 2, 0, 0.6, 46, -45], [-14, 8.8, 0, 2.4, 12, 22], [-14, 8.8, 0, 0.6, 13, 10], [26, 78, 0, 0.3, 22, 6],
      ];
      const [tx, ty, tz, az, d, el] = views[k];
      cam.position.set(tx + d * Math.cos(el * 0.01745) * Math.sin(az), ty + d * Math.sin(el * 0.01745), tz + d * Math.cos(el * 0.01745) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      r.render(scene, cam);
      return {};
    },
  };
});
