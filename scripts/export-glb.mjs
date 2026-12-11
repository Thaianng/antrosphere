// Export every craft builder in scripts/crafts/ to a GLB (for Unreal and other tools): metres, +Y up (glTF), one node
// per part named as the builder names it, canvas textures embedded as PNG (Unreal cannot read WebP).
//   node scripts/export-glb.mjs            all builders  -> out/glb/<name>.glb (gitignored)
//   node scripts/export-glb.mjs soyuz7kt venera-5vk     only those (names as listed below, or a substring)
// The builders run in headless Chromium (playwright from the teardown skill) so their canvas textures exist; what glTF
// cannot carry is dropped or replaced: ShaderMaterials become a plain MeshStandardMaterial (their colour uniform if any),
// sprites, points and lights are removed, invisible nodes are left out (onlyVisible).
// Before writing, organiseForExport() (scripts/crafts/finish.mjs) shapes the tree for filming in Unreal:
//  - groups flagged with pivot()/markPivot() become nodes "pivot_<name>" whose origin is the hinge / separation plane
//    (hatches, arrays, petals, chutes, stages: rotate or move that node);
//  - propellant meshes (material named LOX, kerosene, N2O4, UDMH, hydrazine, LH2, alcohol, ...) and anything flagged
//    with markCutaway() go under "_cutaway_<parent>" groups inside their own stage: hide every node starting with
//    "_cutaway" to film the outside;
//  - unnamed materials get "<mesh> (material)", emissiveIntensity < 1 is baked into the emissive colour (glTF has no
//    intensity below 1, so a lamp switched off would glow at full strength in Unreal).
// It then prints, per craft, pivots and cutaway counts and every primitive whose material samples a UV set the mesh
// lacks (MAP WITHOUT UV; should never appear: finish() gives every mesh uv and uv1). VERBOSE=1 lists the pivots.
// Textures: colour/normal/roughness on uv1 (TEXCOORD_1) are in real metres (see finish.mjs); texCoord is written per map.
// Cassini and Huygens are not here: they come from the Antrosphere GLB export (scripts/planetary-spacecraft-*).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = process.env.TEARDOWN_SKILL || path.join(os.homedir(), '.claude/skills/teardown');
const req = createRequire(path.join(SKILL, 'node_modules', 'x.js'));
const esbuild = req('esbuild');
const {chromium} = req('playwright');
const OUT = path.join(REPO, 'out', 'glb');

// name -> [module in scripts/crafts, export, args]
const LIST = {
  'apollo-lm': ['apollo-lm.mjs', 'buildLM'],
  apollo1: ['apollo1.mjs', 'buildApollo1'],
  'apollo1-csm': ['apollo1.mjs', 'buildApollo1CSM'],
  'atlas-mercury': ['atlas-mercury.mjs', 'buildAtlasMercury'],
  bepicolombo: ['bepicolombo.mjs', 'buildBepi'],
  magellan: ['magellan.mjs', 'buildMagellan'],
  'mercury-redstone': ['mercury-redstone.mjs', 'buildMercuryRedstone'],
  mercury: ['mercury.mjs', 'buildMercury'],
  messenger: ['messenger.mjs', 'buildMessenger'],
  n1: ['n1.mjs', 'buildN1'],
  r7: ['r7.mjs', 'buildR7'],
  salyut6: ['salyut6.mjs', 'buildSalyut6'],
  'saturn-v': ['saturn-v.mjs', 'buildSaturnV'],
  'solar-orbiter': ['solar-orbiter.mjs', 'buildSolo'],
  soyuz7kt: ['soyuz7kt.mjs', 'buildSoyuz7KT'],
  sputnik: ['sputnik.mjs', 'buildSputnik'],
  gemini: ['titan-gemini.mjs', 'buildGemini'],
  'titan-gemini': ['titan-gemini.mjs', 'buildTitanGemini'],
  v2: ['v2.mjs', 'buildV2'],
  venera13: ['venera13.mjs', 'buildVenera13'],
  venera7: ['venera7.mjs', 'buildVenera7'],
  'vostok-k': ['vostok-k.mjs', 'buildVostokK'],
  vostok: ['vostok.mjs', 'buildVostok'],
  voskhod2: ['voskhod2.mjs', 'buildVoskhod2'],
  'voskhod2-stowed': ['voskhod2.mjs', 'buildVoskhod2Stowed'],
  'starlink-v15': ['starlink.mjs', 'buildStarlink'],
  'starlink-v2mini': ['starlink.mjs', 'buildStarlinkV2Mini'],
  agena: ['agena.mjs', 'buildAgena'],
  luna16: ['luna16.mjs', 'buildLuna16'],
  mars3: ['mars3.mjs', 'buildMars3'],
  'mars3-orbiter': ['mars3.mjs', 'buildMars3Orbiter'],
  'mars3-lander': ['mars3.mjs', 'buildMars3Lander'],
  'mars3-station': ['mars3.mjs', 'buildMars3Station'],
  'viking-orbiter': ['viking-orbiter.mjs', 'buildVikingOrbiter'],
  'viking-stack': ['viking-orbiter.mjs', 'buildVikingStack'],
  'viking-lander': ['viking-lander.mjs', 'buildVikingLander'],
  mariner4: ['mariner4.mjs', 'buildMariner4'],
  nk33: ['nk33.mjs', 'buildNK33'],
  aj26: ['nk33.mjs', 'buildAJ26'],
  'nk33-covered': ['nk33.mjs', 'buildNK33Covered'],
  'engine-warehouse': ['engine-warehouse.mjs', 'buildEngineWarehouse'],
  'site110-launch': ['site110.mjs', 'buildSite110Launch'],
  'site110-service': ['site110.mjs', 'buildSite110Service'],
  'site110-night': ['site110.mjs', 'buildSite110Night'],
  'site110-wrecked': ['site110.mjs', 'buildSite110Wrecked'],
  'site110L': ['site110.mjs', 'buildSite110L'],
  soyuz7ktm: ['soyuz7ktm.mjs', 'buildSoyuz7KTM'],
  'astp-dm': ['astp-dm.mjs', 'buildAstpDM'],
  'sokol-seated': ['sokol.mjs', 'buildSokolSeated'],
  'sokol-kv2-seated': ['sokol.mjs', 'buildSokolKV2Seated'],
  mir: ['mir.mjs', 'buildMir'],
  'mir-1995': ['mir.mjs', 'buildMir1995'],
  'apollo-csm': ['apollo-csm.mjs', 'buildApolloCSM'],
  dsky: ['dsky.mjs', 'buildDSKY1202'],
  shuttle: ['shuttle.mjs', 'buildShuttle'],
  'iss-station': ['iss-station.mjs', 'buildISSStation'],
};
const VENERA = ['3MV', 'V-67', 'V-69', 'V-70', 'V-72', '4V-1', '4V-1b', '4V-1M', '5VK', 'balloon', '4V-2'];
for (const k of VENERA) LIST[`venera-${k.toLowerCase()}`] = ['venera-landers.mjs', 'BUILDERS', k];

const want = process.argv.slice(2);
const names = Object.keys(LIST).filter((n) => !want.length || want.some((w) => n === w || n.includes(w)));
if (!names.length) {
  console.error(`no builder matches ${want.join(' ')}; known: ${Object.keys(LIST).join(', ')}`);
  process.exit(1);
}

// the page's entry: every module the chosen builders need, and window.exportGlb(name)
const mods = [...new Set(names.map((n) => LIST[n][0]))];
const entry = `
import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {organiseForExport} from './crafts/finish.mjs';
${mods.map((m, i) => `import * as M${i} from './crafts/${m}';`).join('\n')}
const MODS = {${mods.map((m, i) => `'${m}': M${i}`).join(', ')}};
const LIST = ${JSON.stringify(Object.fromEntries(names.map((n) => [n, LIST[n]])))};
function clean(root) {
  const drop = [];
  const stats = {shader: 0, dropped: 0};
  root.traverse((o) => {
    if (o.isLight || o.isSprite || o.isPoints || o.isCamera) drop.push(o);
    else if (o.isMesh) {
      const fix = (m) => {
        if (!m || !(m.isShaderMaterial || m.isRawShaderMaterial)) return m;
        stats.shader++;
        const c = m.uniforms?.uColor?.value ?? m.uniforms?.color?.value ?? m.uniforms?.diffuse?.value;
        return new THREE.MeshStandardMaterial({name: m.name || 'shader (replaced)', color: c?.isColor ? c : new THREE.Color(0.8, 0.8, 0.8), transparent: m.transparent, opacity: 1, side: m.side});
      };
      o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
    }
  });
  for (const o of drop) o.parent?.remove(o);
  stats.dropped = drop.length;
  return stats;
}
window.exportGlb = async (name) => {
  const [mod, fn, arg] = LIST[name];
  const M = MODS[mod];
  const out = arg !== undefined ? M[fn][arg]() : M[fn]();
  const root = out.root ?? out;
  root.name = name;
  root.updateMatrixWorld(true);
  const stats = clean(root);
  const org = organiseForExport(root);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  let meshes = 0;
  const mats = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    meshes++;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
  });
  const scene = new THREE.Scene();
  scene.add(root);
  const buf = await new GLTFExporter().parseAsync(scene, {binary: true, onlyVisible: true, embedImages: true, maxTextureSize: 4096});
  const u8 = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  const size = box.getSize(new THREE.Vector3());
  // what Unreal sees: every primitive whose material samples a UV set the mesh lacks
  const jlen = new DataView(buf).getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + jlen)));
  const noUv = [];
  for (const m of json.meshes || []) for (const p of m.primitives) {
    const mat = json.materials?.[p.material];
    if (!mat) continue;
    const texs = [mat.pbrMetallicRoughness?.baseColorTexture, mat.pbrMetallicRoughness?.metallicRoughnessTexture, mat.normalTexture, mat.emissiveTexture, mat.occlusionTexture].filter(Boolean);
    for (const t of texs) if (!p.attributes['TEXCOORD_' + (t.texCoord || 0)]) noUv.push((m.name || '?') + ' [' + mat.name + '] needs TEXCOORD_' + (t.texCoord || 0));
  }
  return {b64: btoa(s), meshes, materials: mats.size, size: [size.x, size.y, size.z], ...stats, org, noUv: [...new Set([...org.noUv, ...noUv])]};
};
`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'glb-'));
const ENTRY = path.join(REPO, 'scripts', `.export-glb-entry-${process.pid}.mjs`); // per process: several exports may run at once
fs.writeFileSync(ENTRY, entry);
let js;
try {
  js = (await esbuild.build({entryPoints: [ENTRY], bundle: true, write: false, format: 'iife', logLevel: 'error'})).outputFiles[0].text;
} finally {
  fs.rmSync(ENTRY, {force: true});
}
fs.writeFileSync(path.join(tmp, 'page.html'), `<!doctype html><meta charset="utf-8"><body><script>${js.replace(/<\/script/g, '<\\/script')}</script>`);

const browser = await chromium.launch({executablePath: process.env.CHROMIUM || undefined});
const page = await browser.newPage();
const warn = new Set();
page.on('console', (m) => m.type() !== 'log' && warn.add(m.text().slice(0, 160)));
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.goto(`file://${path.join(tmp, 'page.html').replace(/\\/g, '/')}`);
fs.mkdirSync(OUT, {recursive: true});
let failed = 0;
for (const n of names) {
  try {
    const r = await page.evaluate((x) => window.exportGlb(x), n);
    const file = path.join(OUT, `${n}.glb`);
    fs.writeFileSync(file, Buffer.from(r.b64, 'base64'));
    const kb = (fs.statSync(file).size / 1024).toFixed(0);
    console.log(`${n.padEnd(18)} ${kb.padStart(6)} KB  ${String(r.meshes).padStart(4)} meshes ${String(r.materials).padStart(3)} mats  box ${r.size.map((v) => v.toFixed(2)).join(' x ')} m${r.shader ? `  ${r.shader} shader mats replaced` : ''}${r.dropped ? `  ${r.dropped} lights/sprites/points dropped` : ''}  ${r.org.pivots.length} pivots, ${r.org.cutaway} cutaway meshes`);
    if (r.org.named.length) console.log(`  named unnamed materials: ${r.org.named.join('; ')}`);
    if (r.org.emissive.length) console.log(`  emissiveIntensity baked: ${r.org.emissive.join('; ')}`);
    if (r.noUv.length) console.log(`  MAP WITHOUT UV (${r.noUv.length}):` + r.noUv.slice(0, 12).map((x) => '\n    ' + x).join(''));
    if (process.env.VERBOSE && r.org.pivots.length) console.log(`  pivots: ${r.org.pivots.join(', ')}`);
  } catch (e) {
    failed++;
    console.error(`${n}: FAILED ${e.message.split('\n')[0]}`);
  }
}
await browser.close();
fs.rmSync(tmp, {recursive: true, force: true});
if (warn.size) console.log(`browser warnings:\n  ${[...warn].join('\n  ')}`);
console.log(`-> ${OUT}`);
process.exit(failed ? 1 : 0);
