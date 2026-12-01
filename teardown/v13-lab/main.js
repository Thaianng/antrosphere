// Lab: the Venera 13 builder on a turntable (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildVenera13} from '../../scripts/crafts/venera13.mjs';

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
  const A = buildVenera13();
  A.groups.entryTop.visible = A.groups.entryBot.visible = A.groups.bus.visible = false;
  const B = buildVenera13();
  B.root.position.x = 20;
  const C = buildVenera13();
  C.root.position.x = -20;
  C.groups.entryTop.visible = C.groups.entryBot.visible = C.groups.bus.visible = false;
  C.setCaps(1); C.setDrill(1); C.setArm(1);
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  C.root.traverse((o) => { if (o.material && !o.material.isShaderMaterial && /Sphere skin|Insulation|hull|lining|Entry/.test(o.name)) { o.material = o.material.clone(); o.material.clippingPlanes = [clip]; } });
  B.root.traverse((o) => { if (o.material && /Entry sphere|Split/.test(o.name)) { o.material = o.material.clone(); o.material.clippingPlanes = [clip]; } });
  scene.add(A.root, B.root, C.root);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.floor(t / 2);
      const views = [
        [0, 1.0, 0, 0.7, 6, 18], [0, 1.0, 0, 2.4, 5, 8], [0, 0.4, 0, 0.3, 3, 20], [20, 0, 0, 0.6, 12, 15],
        [20, 1, 0, 0.1, 6, 10], [-20, 1.0, 0, 0.2, 4, 15], [-20, 0.5, 0, 1.4, 4, 25], [0, 1.6, 0, 0.6, 4, 50],
      ];
      const [tx, ty, tz, az, d, el] = views[k];
      cam.position.set(tx + d * Math.cos(el * 0.01745) * Math.sin(az), ty + d * Math.sin(el * 0.01745), tz + d * Math.cos(el * 0.01745) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      r.render(scene, cam);
      return {};
    },
  };
});
