// The reflection environment for Webb in deep space: an equirectangular map drawn on a canvas - black sky, faint stars,
// the Sun below the sunshield, and one broad soft glow on the cold side. That glow is an illustration (MINH HỌA): the
// real cold side faces dark sky and its gold reads only by starlight; the page labels this. Without it, polished gold
// reflects black and looks like black plastic.
import * as THREE from 'three';

const rngOf = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** sunDir: world direction to the Sun; glowDir: the illustrative soft light; returns an equirect sRGB canvas texture */
export function spaceEnvTexture({W = 1024, sunDir = new THREE.Vector3(0, -1, 0), glowDir = new THREE.Vector3(0.35, 0.55, 0.76), glowK = 1} = {}) {
  const H = W / 2;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  const s = sunDir.clone().normalize();
  // soft panels in front of the mirror: [direction, sharpness, brightness]
  const PANELS = [[[0.5, 0.35, 0.8], 34, 255], [[-0.55, 0.12, 0.83], 26, 210], [[0.05, -0.45, 0.9], 22, 120], [[-0.2, 0.72, 0.66], 30, 190], [[0.85, -0.1, 0.5], 18, 90]].map(([v, n, k]) => [new THREE.Vector3(...v).normalize(), n, k]);
  void glowDir;
  const r = rngOf(77);
  const d = new THREE.Vector3();
  for (let y = 0; y < H; y++) {
    const lat = Math.PI / 2 - (y / H) * Math.PI;
    for (let x = 0; x < W; x++) {
      // three.js's equirect convention: u = atan2(z, x) / 2π + 0.5, the top row = +y
      const phi = (x / W - 0.5) * 2 * Math.PI;
      d.set(Math.cos(lat) * Math.cos(phi), Math.sin(lat), Math.cos(lat) * Math.sin(phi));
      let R = 2, G = 3, B = 6;
      // the illustrative light on the cold side: a broad soft dome in front of the mirror (+z), an upper wash, and two
      // soft panels so the 18 segments show a highlight sweeping across them
      const front = Math.pow(Math.max(0, (d.z + 0.2) / 1.2), 3);
      let pan = 0;
      for (const [P, n, k] of PANELS) pan += Math.pow(Math.max(0, d.dot(P)), n) * k;
      const lobe = (55 * front + 105 * Math.max(0, d.y) + pan) * glowK;
      R += lobe * 0.97; G += lobe * 0.98; B += lobe;
      // the Sun: a disc and a glow
      const cs = d.dot(s);
      if (cs > 0.9993) { R = G = B = 255; }
      else if (cs > 0.985) { const k = Math.pow((cs - 0.985) / 0.0143, 2); R += 255 * k; G += 246 * k; B += 228 * k; }
      if (r() > 0.9985) { const v = 90 + r() * 140; R += v; G += v; B += v * 1.05; }
      const i = (y * W + x) * 4;
      img.data[i] = Math.min(255, R); img.data[i + 1] = Math.min(255, G); img.data[i + 2] = Math.min(255, B); img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
