import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { ShaderChunk } from 'three'

// CPU-only GLSL checks. Example:
// node scripts/planet-material-detail.check.ts /path/to/glslangValidator /path/to/shaders.initial.ts [candidate.ts]
const validator = process.argv[2] ?? 'glslangValidator'
const source = readFileSync(process.argv[4] ?? new URL('../src/shaders.ts', import.meta.url), 'utf8')
const baseline = process.argv[3] ? readFileSync(process.argv[3], 'utf8') : null

function template(text: string, name: string): string {
  const match = text.match(new RegExp(`(?:export )?const ${name} = /\\* glsl \\*/ \x60([\\s\\S]*?)\x60`))
  assert(match, `Missing shader template ${name}`)
  return match[1].replace(/\$\{(\w+)\}/g, (_, dependency: string) => template(text, dependency))
}

function includes(shader: string): string {
  return shader.replace(/#include <(\w+)>/g, (_, name: string) => {
    const chunk = ShaderChunk[name as keyof typeof ShaderChunk]
    assert.equal(typeof chunk, 'string', `Missing Three.js shader chunk ${name}`)
    return includes(chunk)
  })
}

function fragment(text: string, name: string, defines: string[]): string {
  return `#version 300 es
precision highp float;
precision highp int;
#define HIGH_PRECISION
#define varying in
#define texture2D texture
// glslang reserves this name for an extension builtin; Three's common chunk
// uses it as a plain helper. Renaming it here leaves its implementation intact.
#define average three_average
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
${defines.map(name => `#define ${name}`).join('\n')}
${includes(template(text, name))}`
}

function run(shader: string, preprocess = false): string {
  const result = spawnSync(validator, [...(preprocess ? ['-E'] : []), '--stdin', '-S', 'frag'], { input: shader, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 })
  if (result.error) throw result.error
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
  return result.stdout
}

const canonical = (shader: string) => shader.replace(/\s+/g, ' ').trim()

// The visible-light palette is intentional in every quality tier. Removing only
// its helper and assignment must leave the old lite/balanced material path exact.
const withoutIceGiantPalette = (shader: string) => shader
  .replace(/float iceGiantDetail\(vec3 enhanced, float mapMean\)\s*\{[^}]*\}/g, '')
  .replace(/albedo\s*=\s*vec3\([^)]*\)\s*\*\s*iceGiantDetail\(albedo,\s*[\d.]+\);/g, '')

function iceGiantPalette(shader: string, body: string) {
  const helper = shader.match(/float iceGiantDetail\(vec3 enhanced, float mapMean\)\s*\{([^}]*)\}/)
  const assignment = shader.match(/albedo\s*=\s*vec3\(([^)]*)\)\s*\*\s*iceGiantDetail\(albedo,\s*([\d.]+)\);/)
  assert(helper && assignment, `${body}: visible-light palette must apply in lite/balanced and cinematic`)
  // Execute the actual scalar GLSL arithmetic, not a second copy of the curve.
  const detail = new Function('enhanced', 'mapMean', 'dot', 'vec3', helper[1].replace(/\bfloat\s+/g, 'let '))
  const pale = assignment[1].split(',').map(Number), mapMean = Number(assignment[2])
  const dot = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + v * b[i], 0)
  const sample = (rgb: number[]) => pale.map(v => v * detail(rgb, mapMean, dot, (...v: number[]) => v))
  let previous = 0
  for (const y of [0, .02, .05, .1, .25, .55, 1, 2, 10]) {
    const rgb = sample([y, y, y]), brightness = dot(rgb, [.2126, .7152, .0722])
    assert(rgb.every(v => Number.isFinite(v) && v > 0 && v < 1), `${body}: bounded linear palette without channel clipping`)
    assert(brightness > previous, `${body}: preserve dark/bright feature ordering through the palette`)
    previous = brightness
  }
  const atMean = sample([mapMean, mapMean, mapMean])
  assert(atMean[0] / atMean[2] > .6 && atMean[1] / atMean[2] > .9, `${body}: pale greenish blue, not saturated cobalt/cyan`)
  const dark = sample([mapMean / 2, mapMean / 2, mapMean / 2])
  assert(dark[0] / atMean[0] > .7 && dark[0] / atMean[0] < .9, `${body}: retain visible but restrained mapped contrast`)
  return { pale, program: canonical(helper[0] + assignment[0]) }
}

const bodies: Record<string, string[]> = {
  mercury: ['NORMALMAP'], moon: ['NORMALMAP'], mars: ['NORMALMAP'], ceres: ['NORMALMAP'], vesta: ['NORMALMAP'],
  venus: ['FLOW'], earth: ['EARTH', 'FLOW'], jupiter: ['FLOW'], saturn: ['FLOW', 'RINGS'], uranus: ['FLOW'], neptune: ['FLOW'],
  io: [], europa: [], ganymede: [], callisto: [], enceladus: [], mimas: [], tethys: [], dione: [], rhea: [], iapetus: [],
  titan: [], triton: [], pluto: [], charon: [], miranda: [], ariel: [], umbriel: [], titania: [], oberon: [], phobos: [], deimos: [],
}
let count = 0
const materials = new Map<string, string>()
const palettes = new Map<string, ReturnType<typeof iceGiantPalette>>()
for (const [body, features] of Object.entries(bodies)) for (const cinematic of [false, true]) for (const tiled of [false, true]) {
  if (tiled && !['mercury', 'moon', 'mars', 'earth', 'ceres', 'vesta'].includes(body)) continue
  const defines = [`BODY_${body.toUpperCase()}`, ...features, 'USE_LOGARITHMIC_DEPTH_BUFFER', ...(cinematic ? ['CINEMATIC'] : []), ...(tiled ? ['TILE'] : [])]
  const shader = fragment(source, 'planetFrag', defines)
  run(shader)
  const expanded = canonical(run(shader, true))
  if (cinematic && !tiled) materials.set(body, expanded)
  if (body === 'uranus' || body === 'neptune') {
    const palette = iceGiantPalette(expanded, body), previous = palettes.get(body)
    if (previous) assert.equal(palette.program, previous.program, `${body}: palette must agree across quality tiers`)
    palettes.set(body, palette)
  } else assert(!expanded.includes('iceGiantDetail'), `${body}: ice-giant palette leaked into another material`)
  if (baseline) {
    const before = canonical(run(fragment(baseline, 'planetFrag', defines), true))
    if (!cinematic) assert.equal(canonical(withoutIceGiantPalette(expanded)), canonical(withoutIceGiantPalette(before)), `${body}: lite/balanced material path changed beyond the intentional ice-giant palette`)
    assert((expanded.match(/\btexture(?:Grad|Lod)?\s*\(/g)?.length ?? 0) <= (before.match(/\btexture(?:Grad|Lod)?\s*\(/g)?.length ?? 0), `${body}: extra texture lookups require an explicit cost review`)
    assert.deepEqual(expanded.match(/\buniform\s+[^;]+;/g), before.match(/\buniform\s+[^;]+;/g), `${body}: unexpected main.ts uniform integration`)
  }
  count++
}
for (const cinematic of [false, true]) {
  const cloudDefines = ['CLOUDS', 'FLOW', 'USE_LOGARITHMIC_DEPTH_BUFFER', ...(cinematic ? ['CINEMATIC'] : [])]
  run(fragment(source, 'planetFrag', cloudDefines))
  if (baseline && !cinematic) assert.equal(canonical(run(fragment(source, 'planetFrag', cloudDefines), true)), canonical(run(fragment(baseline, 'planetFrag', cloudDefines), true)), 'Lite/balanced cloud shader changed')
  for (const name of ['atmoFrag', 'ringFrag']) run(fragment(source, name, ['USE_LOGARITHMIC_DEPTH_BUFFER', ...(cinematic ? ['CINEMATIC'] : [])]))
  count += 3
}

// A surface material must be selected by the existing BODY defines: none of these
// moons has an independent weather/DEM branch that could make this pass by accident.
assert.equal(new Set(['io', 'europa', 'callisto', 'triton'].map(id => materials.get(id))).size, 4, 'Volcanic deposits, fresh ice, dirty cratered ice and volatile frost need distinct material responses')
const uranus = palettes.get('uranus')!.pale, neptune = palettes.get('neptune')!.pale
assert(neptune[2] - neptune[1] > uranus[2] - uranus[1], 'Neptune should be slightly bluer than Uranus')
assert(Math.max(...neptune.map((v, i) => Math.abs(v - uranus[i]))) < .06, 'The ice giants should have similar pale palettes')

if (baseline) {
  for (const [start, end] of [['', 'export const planetFrag'], ['export const sunVert', '']] as const) {
    const section = (text: string) => text.slice(start ? text.indexOf(start) : 0, end ? text.indexOf(end) : undefined)
    assert.equal(section(source), section(baseline), 'Shared noise, Sun vertex, Sun/corona and unrelated shaders must remain byte-for-byte unchanged')
  }
}
console.log(`PASS: ${count} CPU-compiled GLSL ES 3 planet/cloud/atmosphere/ring variants, distinct moon materials, bounded ice-giant palettes in every tier${baseline ? ', unchanged lite/balanced material paths except that palette, preserved Sun/shared code' : ''}.`)
