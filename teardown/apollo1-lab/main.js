// Lab: the Apollo 1 builder on a turntable (not shipped); the film's t picks the view.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildApollo1} from '../../scripts/crafts/apollo1.mjs';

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
  const A = buildApollo1();
  const B = buildApollo1({stack: false});
  B.root.position.x = 20;
  B.groups.les.visible = false;
  const clip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 20);
  B.root.traverse((o) => { if (o.material && !o.material.isShaderMaterial && !/couch|Couch|Torso|Helmet|Visor|Thigh|Shin|Arm|ECU|console|bay|Velcro|net/.test(o.name)) { o.material = o.material.clone(); o.material.clippingPlanes = [clip]; } });
  const Cc = buildApollo1({stack: false});
  Cc.root.position.set(-20, 0, 0);
  Cc.groups.les.visible = false;
  Cc.setHatch(1, 1, 0);
  const D = buildApollo1({stack: false});
  D.root.position.set(-40, 0, 0);
  D.groups.les.visible = false;
  D.setUnified(true, 1);
  scene.add(A.root, B.root, Cc.root, D.root);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.floor(t / 2);
      const views = [
        [0, -25, 0, 0.7, 120, 8], [0, 2, 0, 0.7, 30, 12], [0, 1.5, 0, 0.6, 9, 14], [20, 1.2, 0, 1.57, 7, 20],
        [20, 1.2, 0, 1.2, 5, 45], [-20, 1.4, 0, 0.3, 6, 15], [-40, 1.4, 0, 0.5, 6, 15], [20, 1.0, 0, 1.9, 4, 30],
      ];
      const [tx, ty, tz, az, d, el] = views[k];
      cam.position.set(tx + d * Math.cos(el * 0.01745) * Math.sin(az), ty + d * Math.sin(el * 0.01745), tz + d * Math.cos(el * 0.01745) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      r.render(scene, cam);
      return {};
    },
  };
});
