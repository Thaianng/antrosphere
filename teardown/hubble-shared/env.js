// The reflection environment for Hubble in low orbit (470 km): an equirectangular map drawn on a canvas. The lower half
// is the Earth (it fills 2 x 68.7 deg = 137 deg of sky below the horizontal at 470 km [D: asin(6371 / 6841)]) with ocean,
// cloud fields and the blue limb; the upper half black space with the Sun. Polished aluminium and gold read only by
// what they reflect, so this map is what makes them look like the photos (the Earth under the telescope).
import * as THREE from 'three';

const rngOf = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** value noise on a wrapped grid */
function noise(W, H, cells, seed) {
  const r = rngOf(seed);
  const g = Array.from({length: cells * cells}, () => r());
  const at = (i, j) => g[((j % cells) + cells) % cells * cells + ((i % cells) + cells) % cells];
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = (x / W) * cells, fy = (y / H) * cells;
    const i = Math.floor(fx), j = Math.floor(fy), u = sm(fx - i), v = sm(fy - j);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
}

/** sunDir: world direction to the Sun (V3); returns a canvas texture (equirect, sRGB) */
export function orbitEnvTexture({W = 1024, sunDir = new THREE.Vector3(0.6, 0.55, 0.58), earthDim = 1} = {}) {
  const H = W / 2;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  const n1 = noise(W, H, 24, 3), n2 = noise(W, H, 64, 9), n3 = noise(W, H, 160, 21);
  const horizon = (90 + 21.3) / 180; // the limb 21.3 deg below the horizontal [D: 90 - 68.7]
  const s = sunDir.clone().normalize();
  for (let y = 0; y < H; y++) {
    const lat = Math.PI / 2 - (y / H) * Math.PI; // +90 top
    for (let x = 0; x < W; x++) {
      const lon = (x / W) * 2 * Math.PI - Math.PI;
      const d = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
      let R = 0, G = 0, B = 0;
      const v = y / H;
      if (v > horizon) {
        // the Earth: ocean blue, clouds (fbm with a threshold), lit by the Sun (the Sun's elevation sets the day side)
        const cl = Math.max(0, (0.55 * n1(x, y) + 0.3 * n2(x, y) + 0.15 * n3(x, y) - 0.5) * 3.2);
        const lit = Math.max(0.25, Math.min(1, s.y * 1.2 + 0.55)) * earthDim;
        const toLimb = Math.min(1, (v - horizon) * 14);
        R = (18 + 210 * Math.min(1, cl)) * lit;
        G = (52 + 190 * Math.min(1, cl)) * lit;
        B = (110 + 140 * Math.min(1, cl)) * lit;
        // the limb: brighter, bluer haze
        const haze = 1 - toLimb;
        R = R * toLimb + 120 * haze * lit; G = G * toLimb + 170 * haze * lit; B = B * toLimb + 235 * haze * lit;
      } else {
        // space; a thin atmosphere glow just above the limb
        const a = Math.max(0, 1 - (horizon - v) * 60);
        R = 40 * a; G = 90 * a; B = 170 * a;
      }
      // the Sun: a small bright disc and a soft glow
      const cs = d.dot(s);
      if (cs > 0.9995) { R = G = B = 255; }
      else if (cs > 0.99) { const k = (cs - 0.99) / 0.0095; R += 255 * k; G += 245 * k; B += 225 * k; }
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
