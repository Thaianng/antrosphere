import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { AU, UNIT, DEG, J2000, OBLIQ, GAL_TO_EQ, toJD, fromJD, eclToScene, eqToEcl, planetPos, planetElements, smallBodyPos, smallBodyElements, keplerPos, moonGeo, iauQuat, PLANET_EL, sunGalacticVelocityEq } from './astro'
import { BODIES, FEATURES, OBSERVATORIES, type Body } from './bodies'
import { ABOUT } from './about'
import * as G from './galaxy'
import { pillars, PILLARS_RADIUS_LY } from './pillars'
import { createStellarBody, STAR_LOOKS } from './stellar-surface'
import { BLACK_HOLES, NEBULAE, GALAXIES, MILKY_WAY_ABOUT, NOTABLE_SYSTEMS, WHITE_DWARFS, STRUCTURES, STAR_SURFACES, type StarSurface } from './deepsky'
import * as S from './shaders'
import { loadData } from './pack'
import { TileLayer, demNormalMap, globalHeights, shapeGeometry } from './tiles'
import { TILE_SOURCES, TILE_BASE } from './tile-sources'
import { SKY_IMAGES, SkyImage, skyFrame as pictureFrame } from './sky-images'
import { orion, ORION } from './orion'
import { SAT_GROUPS, loadGroup, propagateSat, type Sat, type SatGroup } from './satellites'
import { upcomingEvents, starEvents, type SkyEvent } from './events'
import { tonight, runs, altAz as altAzAt, planetMag as magOf, type Seen, type Src } from './tonight'
import { sunState, futureRate, FUTURE_MAX, NEBULA_GYR, sliderToFuture, futureToSlider } from './sunfuture'
import { makeTDE, St } from './tde'
import { flybyGeo, tableAt, GM } from './flyby'
import { gw150914, C_KMS as C_GW } from './gw'
import { LANG, LOCALE, t, tv, viNum, translateDOM, setLang } from './i18n'
import { initAccount } from './account'
import { FEATURED } from './birth.ts'
import { ABOUT_VI, ABOUT_DIALOG_VI } from './vi'
import { initLandingMotion } from './landing-motion'
import { initAtlasHome } from './atlas-home'
import { startVisit } from './visits'
import { initPlanetExplorer } from './planet-explorer'
import { kelvinToRgb } from './star-color'
import { GRAPHICS_PROFILES, resolveGraphicsQuality, type GraphicsQuality } from './graphics-quality'
import { createCinematicGrade } from './graphics-grade'
import { initCinematicExplorer } from './cinematic-explorer'
import { initInteriorExplorer } from './body-interior-explorer'
import { initSpacecraftExplorer } from './spacecraft-explorer'
import { SPACECRAFT_MISSIONS } from './spacecraft-missions'
import { groundObservatoryForName } from './ground-observatories'
import { prepareSpacecraft, spacecraftEnvironment } from './spacecraft-materials'
import { initAtlasHeader } from './atlas-header'
import { PHYSICAL_BODIES } from './body-physics'
import { PLANET_VISUALS, TEXTURE_CREDIT, TEXTURE_SOURCE, detailTextureProfile, visualSite } from './planet-visuals'
import { createDetailTextureSlot } from './planet-detail-texture'
import { PLANET_RINGS, ringTextureData } from './planet-rings'
import { createMoonGeometry, createShapedMoonGeometry, moonShape, MOON_SHAPE_URL, moonPreviewTexture, moonDetailTexture, MOON_DETAIL_FALLBACKS } from './moon-visuals'
import { createSolarEffects } from './solar-effects'
import { presentationRadius, inertialDays, SCALES, isScaleMode, type Scale, type ScaleMode } from './system-presentation'
import { SCOPES, SEEING, EYEPIECES, optics, usableEyepieces, orientation, cameraFov, createEyepiecePass } from './telescope'
import './style.css'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const atlasHeader = initAtlasHeader()
const V3 = () => new THREE.Vector3()
const R_SUN = 695700
const AU_U = AU / UNIT // scene units per AU

// ───────────── Renderer ─────────────
// Lite mode: weak GPUs and metered 4G/5G. No bloom/MSAA, 1× pixels, 30 fps, no 8K maps, no streamed
// surface tiles or live clouds, fewer satellites. Defaults on when the browser asks to save data or has ≤4 GB RAM.
const nav = navigator as Navigator & { connection?: { saveData?: boolean; type?: string }, deviceMemory?: number }
const QUALITY = (() => {
  let saved: string | null = null, legacyLite: string | null = null
  try { saved = localStorage.getItem('graphics-quality'); legacyLite = localStorage.getItem('lite') } catch {}
  return resolveGraphicsQuality({ saved, legacyLite, saveData: nav.connection?.saveData, memory: nav.deviceMemory })
})()
const GRAPHICS = GRAPHICS_PROFILES[QUALITY], LITE = QUALITY === 'lite'
// On mobile data even full mode skips the 8K maps and live cloud imagery (the 8K cloud map alone is 5.7 MB).
// Browsers without the Network Information API (iOS Safari) count as metered when touch-first.
const METERED = LITE || nav.connection?.type === 'cellular' || (matchMedia('(pointer: coarse)').matches && nav.connection?.type !== 'wifi')
translateDOM(document.body)
// Calendar entry points explicitly open its introduction, including for returning visitors and without WebGL.
{
  const h = location.hostname.replace(/^www\./, ''), lich = h.endsWith('.workers.dev') ? h.replace(/^antrosphere\./, 'antrosphere-lich.') : h.includes('.') && !/^[\d.]+$/.test(h) ? 'calendar.' + h : ''
  const href = h === 'localhost' || h === '127.0.0.1' ? `http://${h}:5301/?intro=1` : lich && lich !== h ? `https://${lich}/?intro=1` : ''
  if (href) for (const id of ['lich-link', 'cal-link', 'land-calendar']) Object.assign($<HTMLAnchorElement>(id), { href, hidden: false })
}
const landingMotion = initLandingMotion($('landing'), { active: () => !$('landing').classList.contains('gone'), lite: LITE })
const visit = startVisit('atlas')
let directAtlas = !!location.hash || new URLSearchParams(location.search).has('t')
try { directAtlas ||= !!sessionStorage.getItem('resume') } catch { /* direct links still work without storage */ }
if (!directAtlas) visit.track('landing', 'view')
const atlasHome = initAtlasHome(visit, {
  go: id => start(id),
  event: e => { start(); showEvent(e) },
  pass: at => { start('sky'); setTime(at); paused = true; renderRate() },
})
const canvas = $<HTMLCanvasElement>('view')
new ResizeObserver(([entry]) => $('ui').style.setProperty('--time-controls-height', `${entry.borderBoxSize[0].blockSize}px`)).observe(document.querySelector('.bc')!)
let renderer: THREE.WebGLRenderer
try {
  renderer = new THREE.WebGLRenderer({ canvas, logarithmicDepthBuffer: true, powerPreference: LITE ? 'low-power' : 'high-performance' })
} catch (e) {
  document.body.classList.add('no-webgl')
  $('load-text').textContent = t('WEBGL 2 IS REQUIRED')
  $('load-status').textContent = t('Try a browser with WebGL 2, or explore the calendar below.')
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-lang]')) b.onclick = () => setLang(b.dataset.lang as 'en' | 'vi')
  throw e
}
const DPR = Math.min(devicePixelRatio, GRAPHICS.maxDpr)
renderer.setPixelRatio(DPR)
G.setNebulaRenderer(renderer)
renderer.setSize(innerWidth, innerHeight, false)
const planetExplorer = initPlanetExplorer({ renderer, language: LANG, steps: GRAPHICS.environmentSteps, pixelBudget: GRAPHICS.environmentPixels, onOpen: () => { spacecraftExplorer.close(); interiorExplorer.close(); stopTour() }, reload: () => { saveResume('planet'); location.reload() } })
const cinematicExplorer = initCinematicExplorer({ renderer, graphics: GRAPHICS, language: LANG, onOpen: () => { spacecraftExplorer.close(); interiorExplorer.close(); planetExplorer.close(); stopTour(); stopScenarios(); openEvents(false); openSettings(false) } })
const interiorExplorer = initInteriorExplorer({ renderer, language: LANG, onOpen: () => { spacecraftExplorer.close(); planetExplorer.close(); cinematicExplorer.close(); stopTour(); stopScenarios(); openEvents(false); openSettings(false) } })
const spacecraftExplorer = initSpacecraftExplorer({ renderer, language: LANG, loadSpacecraft: async url => (await (await gltf()).loadAsync(url)).scene, onOpen: () => { interiorExplorer.close(); cinematicExplorer.close(); planetExplorer.close(); stopTour(); stopScenarios() } })
renderer.toneMapping = THREE.NeutralToneMapping // keeps hue and saturation (ACES bleached deserts and oceans)
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 1e-7, 1e17) // far enough for galaxies billions of ly away
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.dampingFactor = 0.07
controls.rotateSpeed = 0.5
controls.zoomSpeed = 1.1
controls.screenSpacePanning = true
controls.maxDistance = 2e12 // out to ~200,000 light years: the whole Milky Way

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: GRAPHICS.samples }))
composer.setSize(innerWidth, innerHeight)
composer.addPass(new RenderPass(scene, camera))
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), QUALITY === 'cinematic' ? .55 : .45, .4, 1.0)
if (GRAPHICS.bloom) composer.addPass(bloom)
if (QUALITY === 'cinematic') composer.addPass(createCinematicGrade(.24))
const eyepiece = createEyepiecePass() // telescope view under the night sky (off otherwise)
composer.addPass(eyepiece)
composer.addPass(new OutputPass())

addEventListener('resize', () => {
  constPx.value.set(2 / innerWidth, 2 / innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight, false)
  composer.setSize(innerWidth, innerHeight)
})

// ───────────── Loading ─────────────
const manager = new THREE.LoadingManager()
const loader = new THREE.TextureLoader(manager)
const maxAniso = renderer.capabilities.getMaxAnisotropy()
const texCache = new Map<string, THREE.Texture>()
const lazyLoader = new THREE.TextureLoader() // full-resolution maps stream in on demand, outside the loading bar
function setupTex(t: THREE.Texture, color: boolean) {
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.anisotropy = maxAniso
  t.wrapS = THREE.RepeatWrapping
  return t
}
/** Startup textures (counted by the loading bar). */
function tex(name: string, color = true) {
  const key = name + color
  if (!texCache.has(key)) texCache.set(key, setupTex(loader.load('textures/' + name), color))
  return texCache.get(key)!
}
/** 128×64 preview shown until a body is big enough on screen to need its full map. */
const thumb = (file: string) => tex(moonPreviewTexture(file) ?? 'sm/' + file.split('/').pop())
const fullCache = new Map<string, Promise<THREE.Texture>>()
/** On-demand texture; resolves once decoded so the swap never shows a blank frame. */
function full(name: string, color = true) {
  const key = name + color
  if (!fullCache.has(key)) fullCache.set(key, new Promise((ok) => { const t: THREE.Texture = lazyLoader.load('textures/' + name, () => ok(t)); setupTex(t, color) }))
  return fullCache.get(key)!
}
const detailMaps = createDetailTextureSlot<THREE.Texture>(file => new Promise((resolve, reject) => {
  lazyLoader.load('textures/' + file, texture => resolve(setupTex(texture, true)), undefined, reject)
}))
const pixel = (r: number, g: number, b: number) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t }
const BLACK = pixel(0, 0, 0), FLAT_NORMAL = pixel(128, 128, 255)
manager.onProgress = (_u, done, total) => {
  const pct = Math.round((done / total) * 100)
  $('load-text').textContent = t(`Loading ${pct}%`)
  $('load-bar').style.width = pct + '%'
  $('load-progress').setAttribute('aria-valuenow', String(pct))
}
manager.onLoad = () => {
  document.body.classList.add('webgl-ready')
  const b = $<HTMLButtonElement>('start')
  if (!b.disabled) return
  document.querySelectorAll<HTMLButtonElement>('#start, .quick button').forEach((x) => (x.disabled = false))
  atlasHome.ready()
  $('load-text').textContent = t('Start exploring')
  $('load-progress').classList.add('done')
  $('load-status').innerHTML = LANG === 'vi' ? 'Sẵn sàng. Nhấn <kbd>Enter</kbd> hoặc chọn một điểm đến.' : 'Ready. Press <kbd>Enter</kbd> or pick a destination.'
  b.focus({ preventScroll: true })
  // Back from a language / Lite reload: skip the landing and restore the clock and the open panel.
  let resume: { ms: number; paused: boolean; rateIdx: number; panel?: 'settings' | 'planet' | 'atlas'; weatherDays?: number; solarSeconds?: number; scale?: string; galacticJD?: number; view?: AtlasView } | null = null
  try { resume = JSON.parse(sessionStorage.getItem('resume') ?? 'null'); sessionStorage.removeItem('resume') } catch {}
  if (resume) {
    if (resume.paused || resume.rateIdx !== STEPS.length) setTime(resume.ms)
    paused = resume.paused; rateIdx = resume.rateIdx; renderRate()
    if (resume.scale && isScaleMode(resume.scale)) {
      scTarget = SCALES[resume.scale]; Object.assign(sc, scTarget)
      document.querySelector<HTMLInputElement>(`input[name=scale][value=${resume.scale}]`)!.checked = true
    }
    if (Number.isFinite(resume.galacticJD)) { galT0 = resume.galacticJD!; syncGalactic() }
    if (Number.isFinite(resume.weatherDays)) WT.value = resume.weatherDays!
    if (Number.isFinite(resume.solarSeconds)) solarEffects.seek(resume.solarSeconds!)
    start(resume.view?.id ?? hashId())
    const view = resume.view
    if (view && [view.camera, view.target].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) {
      const restore = () => {
        const n = byId.get(view.id)
        if (!n) return
        camera.position.copy(n.vis).addScaledVector(V3().fromArray(view.camera), n.rVis)
        controls.target.copy(n.vis).addScaledVector(V3().fromArray(view.target), n.rVis)
        controls.update()
        moonSystem = view.system && n.kids.some(k => k.b.kind === 'moon') ? n : null
        if (view.detail && [view.detail.latitude, view.detail.longitude].every(Number.isFinite) && PLANET_VISUALS[n.b.id]) inspectPlanet(n, view.detail, false)
        if (typeof view.info === 'boolean' && resume?.panel === 'atlas') $('info').hidden = !view.info
      }
      if (flight) { const done = flight.done; flight.done = () => { done?.(); restore() } }
      else restore()
    }
    if (resume.panel !== 'planet' && resume.panel !== 'atlas') openSettings(true)
  } else if (hashId() || new URLSearchParams(location.search).has('t')) start(hashId())
}

// ───────────── Time ─────────────
const STEPS: [number, string][] = [[1, 'REAL TIME'], [60, '1 MIN / S'], [600, '10 MIN / S'], [3600, '1 HOUR / S'], [21600, '6 HOURS / S'], [86400, '1 DAY / S'], [604800, '1 WEEK / S'], [2629800, '1 MONTH / S'], [31557600, '1 YEAR / S']]
const LADDER = [...STEPS.map(([r, l]) => [-r, '− ' + l] as [number, string]).reverse(), ...STEPS]
let rateIdx = STEPS.length // real time, forward
let paused = false
let simMs = Date.now()
const MIN_MS = Date.UTC(1800, 0, 1), MAX_MS = Date.UTC(2200, 0, 1)
let jd = toJD(simMs)

// ───────────── Scale modes ─────────────
const sc: Scale = { ...SCALES.explore }
let scTarget = SCALES.explore
function stepScale(dt: number) {
  const a = 1 - Math.exp(-dt * 3.5)
  for (const k of ['k', 'body', 'sun', 'moon'] as const) sc[k] = Math.exp(THREE.MathUtils.lerp(Math.log(sc[k]), Math.log(scTarget[k]), a))
  sc.x += (scTarget.x - sc.x) * a
}
const visOf = (phys: THREE.Vector3, out: THREE.Vector3) => {
  const r = phys.length()
  return out.copy(phys).multiplyScalar(r > 0 ? (sc.k * Math.pow(r, sc.x)) / r : 0)
}
const moonScale = () => sc.body * sc.moon

// ───────────── Bodies ─────────────
type Layer = 'core' | 'moons' | 'dwarfs' | 'asteroids' | 'comets' | 'satellites'
interface Comet { coma: THREE.Mesh; ion: THREE.Mesh; dust: THREE.Mesh; activity: number }
interface Node {
  b: Body
  parent?: Node
  kids: Node[]
  phys: THREE.Vector3 // heliocentric, physical scene units (1e6 km)
  rel: THREE.Vector3 // moons & satellites: relative to parent, physical
  vis: THREE.Vector3 // rendered world position
  rVis: number
  rDraw?: number // render-only enlargement; never used by the ephemeris or arrival camera
  group: THREE.Group
  mesh?: THREE.Mesh
  mat?: THREE.ShaderMaterial
  objMats: THREE.ShaderMaterial[] // need camObj/sunObj
  occ: Node[]
  label: HTMLDivElement
  orbit?: THREE.Line
  orbitPhase?: () => number
  layer: Layer
  comet?: Comet
  sat?: Sat
  hiRes?: boolean
  tiles?: TileLayer
  baseGeo?: THREE.BufferGeometry
  groundGeo?: THREE.BufferGeometry // measured shape sunk a little under the tiles: gaps show ~1 km steps, not cliffs
  model?: THREE.Group | null // spacecraft glTF (null while loading)
  shown: boolean
  view?: THREE.Vector3 // preferred arrival direction (from the object towards the camera)
}

// Weather clock: follows sim time but capped at 2 days per real second so jets and storms stay readable.
const WT = { value: 0 }, RT = { value: 0 }
const sphereHi = new THREE.SphereGeometry(1, 160, 80)
const sphereLo = new THREE.SphereGeometry(1, 64, 32)
const nodes: Node[] = []
const byId = new Map<string, Node>()
let planetInspection: { node: Node; latitude: number; longitude: number; light: THREE.Vector3 } | null = null
const labelLayer = $('labels')
// Labels are clickable, but scrolling over one should still zoom the view.
labelLayer.addEventListener('wheel', (e) => { e.preventDefault(); canvas.dispatchEvent(new WheelEvent('wheel', e)) }, { passive: false })

// Tiles with terrain dip below the reference sphere (Hellas, the Moon's South Pole–Aitken basin), so the base
// sphere steps down out of their way while they are drawn.
const DEPTH: Record<string, number> = { earth: 600, moon: 9200, mars: 8300, mercury: 11000, ceres: 26000, vesta: 45000, pluto: 4500 }
const innerSphere: Record<string, THREE.SphereGeometry> = {}
for (const [id, d] of Object.entries(DEPTH)) if (TILE_SOURCES[id]) innerSphere[id] = new THREE.SphereGeometry(1 - d / TILE_SOURCES[id].radiusM - 2e-4, 160, 80)

const ringBounds = (b: Body) => b.rings ?? PLANET_RINGS[b.id]?.bounds
const ringTextures = new Map<string, THREE.Texture>()
function ringMap(b: Body): THREE.Texture {
  if (b.id === 'saturn') return tex('2k_saturn_ring_alpha.png')
  const cached = ringTextures.get(b.id)
  if (cached) return cached
  const data = Uint16Array.from(ringTextureData(b.id), THREE.DataUtils.toHalfFloat)
  const map = new THREE.DataTexture(data, 4096, 1, THREE.RGBAFormat, THREE.HalfFloatType)
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  ringTextures.set(b.id, map)
  return map
}
function planetMaterial(b: Body) {
  const earth = b.tex === 'earth'
  const defines: Record<string, string> = {}
  if (QUALITY === 'cinematic') defines.CINEMATIC = ''
  if (earth) defines.EARTH = ''
  const rings = ringBounds(b)
  if (rings) defines.RINGS = ''
  if (b.weather) defines.FLOW = ''
  const relief = !!TILE_SOURCES[b.id]?.dem && TILE_SOURCES[b.id].dem!.kind !== 'terrarium' // normal map computed from the body's DEM
  if (relief) defines.NORMALMAP = ''
  defines['BODY_' + b.id.toUpperCase()] = ''
  const u: Record<string, THREE.IUniform> = {
    map: { value: earth ? null : thumb(b.tex!) }, // Earth: monthly Blue Marble, set by updateEarthSeason()
    tint: { value: new THREE.Vector3(...(b.tint ?? [1, 1, 1])) },
    sunV: { value: V3() },
    sunAng: { value: 0.0047 },
    airless: { value: b.airless ? 1 : 0 },
    occ: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
    nOcc: { value: 0 },
    wrap: { value: b.atmo && b.kind === 'planet' && b.id !== 'earth' && b.id !== 'mars' ? 0.06 : 0 },
    occRed: { value: b.id === 'moon' ? 1 : 0 }, // Earth's atmosphere reddens the umbra (blood moon)
    sunObj: { value: V3() }, seasonSunObj: { value: V3() }, wT: WT, rt: RT,
    eventCloud: { value: 0 }, eventDust: { value: 0 }, eventVortex: { value: 0 }, eventWind: { value: 0 }, eventFlash: { value: 0 },
  }
  if (b.weather) Object.assign(u, weatherUniforms(b))
  if (relief) u.normalMap = { value: FLAT_NORMAL }
  if (earth) {
    u.map2 = { value: null }
    u.mapMix = { value: 0 }
    u.nightMap = { value: BLACK } // filled in by upgrade()
    u.specMap = { value: BLACK }
    u.normalMap = { value: FLAT_NORMAL }
    u.cloudMap = { value: BLACK }
    u.cloudCurve = { value: new THREE.Vector2(0.08, 0.9) }
    u.cloudFade = { value: 1 }
  }
  if (rings) {
    u.ringMap = { value: ringMap(b) }
    u.ringR = { value: new THREE.Vector2(rings[0] / b.radius, rings[1] / b.radius) }
  }
  return new THREE.ShaderMaterial({ vertexShader: S.planetVert, fragmentShader: S.planetFrag, uniforms: u, defines })
}

function weatherUniforms(b: Body): Record<string, THREE.IUniform> {
  const w = b.weather!
  // Each band turns as a solid block at the angular speed of its centre latitude.
  const bLat = new Float32Array(24), bVel = new Float32Array(24)
  w.bands.forEach(([lat, ms], i) => {
    const mid = (lat + (w.bands[i + 1]?.[0] ?? 90)) / 2
    bLat[i] = lat
    bVel[i] = (ms * 86400) / (2 * Math.PI * b.radius * 1000 * Math.max(Math.cos(mid * DEG), 0.1)) // texture-u per day
  })
  const v = w.vort ?? []
  return {
    bLat: { value: bLat }, bVel: { value: bVel }, nB: { value: w.bands.length }, bW: { value: w.edge }, loopZ: { value: w.loop ? 1 : 0 }, turb: { value: w.turb }, period: { value: w.period }, nVort: { value: v.length },
    vort: { value: [0, 1].map((i) => new THREE.Vector4(...(v[i] ?? [0, 0, 1, 1]).slice(0, 4))) },
    vortSpin: { value: [0, 1].map((i) => v[i]?.[4] ?? 0) },
  }
}

function atmosphere(b: Body) {
  const a = b.atmo!
  // The opaque Venus map represents cloud tops (~65 km), not the surface below the dense air column.
  const baseAltitude = (a.baseAltitude ?? 0) * 1000, Rm = b.radius * 1000 + baseAltitude
  const Ra = (b.radius + a.height) * 1000 / Rm
  const m = new THREE.ShaderMaterial({
    vertexShader: S.atmoVert, fragmentShader: S.atmoFrag, defines: QUALITY === 'cinematic' ? { CINEMATIC: '' } : {}, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      camObj: { value: V3() }, sunObj: { value: V3() }, Ra: { value: Ra }, Rm: { value: Rm }, baseAltitude: { value: baseAltitude }, inside: { value: 0 },
      kR: { value: new THREE.Vector3(...a.rayleigh) }, kM: { value: a.mie }, hR: { value: a.hR }, hM: { value: a.hM }, g: { value: a.g }, iSun: { value: a.sun },
    },
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(Ra, 128, 64), m)
  mesh.renderOrder = 1
  return mesh
}

function makeLabel(n: Node) {
  const el = document.createElement('div')
  el.className = 'label ' + n.b.kind
  el.innerHTML = `<i></i><span>${n.b.name}</span><em></em>`
  el.addEventListener('click', (e) => { e.stopPropagation(); if (sky) select(n); else flyTo(n) }) // under the night sky: just say what it is
  el.addEventListener('mouseenter', () => (el.querySelector('em')!.textContent = `${n.b.desc}\n${liveDistance(n)}`))
  labelLayer.appendChild(el)
  return el
}

/** Show names and descriptions in the UI language; the English name stays searchable. */
function localize(b: Body) {
  if (LANG === 'en') return
  b.en = b.name
  b.name = t(b.name)
  b.desc = t(b.desc)
}
for (const b of BODIES) {
  localize(b)
  const parent = b.parent ? byId.get(b.parent) : undefined
  const n: Node = {
    b, parent, kids: [], phys: V3(), rel: V3(), vis: V3(), rVis: 0, group: new THREE.Group(), objMats: [], occ: [],
    label: null!, shown: true,
    layer: b.kind === 'moon' ? 'moons' : b.kind === 'dwarf' ? 'dwarfs' : b.kind === 'asteroid' ? 'asteroids' : b.kind === 'comet' ? 'comets' : b.kind === 'satellite' && !b.probe ? 'satellites' : 'core',
  }
  n.label = makeLabel(n)
  parent?.kids.push(n)
  scene.add(n.group)
  if (b.kind === 'star') {
    n.mat = new THREE.ShaderMaterial({ vertexShader: S.sunVert, fragmentShader: S.sunFrag, defines: QUALITY === 'cinematic' ? { CINEMATIC: '' } : {}, uniforms: { map: { value: thumb(b.tex!) }, time: { value: 0 }, wT: WT, liveMap: { value: BLACK }, liveOn: { value: 0 }, lx: { value: V3() }, ly: { value: V3() }, lz: { value: V3() }, liveR: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) } } })
    n.mesh = new THREE.Mesh(sphereHi, n.mat)
  } else if (b.kind === 'comet') {
    n.mat = planetMaterial({ ...b, tex: '2k_moon.webp', tint: [0.3, 0.28, 0.27], airless: true })
    n.mesh = new THREE.Mesh(nucleusGeometry(b.id), n.mat)
    n.comet = makeComet(n)
  } else if (b.kind !== 'satellite') {
    n.mat = planetMaterial(b)
    const geometry = b.kind === 'planet' || b.kind === 'dwarf' || (b.kind === 'moon' && QUALITY === 'cinematic') ? sphereHi : sphereLo
    n.mesh = new THREE.Mesh(b.kind === 'moon' ? createMoonGeometry(b.id, b.radius, geometry) : geometry, n.mat)
    // Measured shape replaces the reference ellipsoid once its radius grid arrives; the ellipsoid stays if it never does.
    if (b.kind === 'moon' && Object.hasOwn(MOON_SHAPE_URL, b.id)) {
      const mesh = n.mesh
      fetch(MOON_SHAPE_URL[b.id]).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(buffer => {
        const old = mesh.geometry; mesh.geometry = createShapedMoonGeometry(moonShape(buffer), b.radius, geometry); old.dispose()
      }).catch(() => {})
    }
    if (b.tex === 'earth') {
      const cm = new THREE.ShaderMaterial({
        vertexShader: S.planetVert, fragmentShader: S.planetFrag, defines: { CLOUDS: '', FLOW: '', ...(QUALITY === 'cinematic' ? { CINEMATIC: '' } : {}) }, transparent: true, depthWrite: false,
        uniforms: { ...THREE.UniformsUtils.clone(n.mat.uniforms), map: { value: BLACK }, wT: WT, rt: RT, cloudCurve: n.mat.uniforms.cloudCurve, cloudFade: n.mat.uniforms.cloudFade },
      })
      n.objMats.push(cm) // shares per-frame lighting updates
      n.mesh.add(new THREE.Mesh(new THREE.SphereGeometry(1.0045, 160, 80), cm))
    }
    if (b.atmo) {
      const a = atmosphere(b)
      n.objMats.push(a.material as THREE.ShaderMaterial)
      n.mesh.add(a)
    }
    const rings = ringBounds(b)
    if (rings) {
      const g = new THREE.RingGeometry(rings[0] / b.radius, rings[1] / b.radius, QUALITY === 'cinematic' ? 512 : 256, 1).rotateX(-Math.PI / 2)
      const m = new THREE.ShaderMaterial({
        vertexShader: S.atmoVert, fragmentShader: S.ringFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { ringMap: n.mat.uniforms.ringMap, sunObj: n.mat.uniforms.sunObj, camObj: { value: V3() }, ringR: n.mat.uniforms.ringR },
      })
      n.objMats.push(m)
      const ring = new THREE.Mesh(g, m)
      ring.renderOrder = 2
      n.mesh.add(ring)
    }
  }
  if (n.mesh) {
    n.mesh.userData.node = n
    n.group.add(n.mesh)
  }
  nodes.push(n)
  byId.set(b.id, n)
}

// Eclipse casters: planets ← their largest moons, moons ← their planet.
for (const n of nodes) {
  if (n.b.kind === 'moon' && n.parent) n.occ = [n.parent]
  else n.occ = n.kids.filter((k) => k.b.kind === 'moon').sort((a, b) => b.b.radius - a.b.radius).slice(0, 4)
}
const sun = byId.get('sun')!
const earth = byId.get('earth')!
const solarEffects = createSolarEffects(QUALITY, sun.mat!)
sun.mesh!.add(solarEffects.group)

// Sun glow / corona billboard
const glowMat = new THREE.ShaderMaterial({
  vertexShader: S.glowVert, fragmentShader: S.glowFrag, defines: QUALITY === 'cinematic' ? { CINEMATIC: '' } : {}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uSize: { value: 10 }, time: sun.mat!.uniforms.time, boost: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) }, pole: { value: new THREE.Vector2(0, 1) }, activity: sun.mat!.uniforms.solarActivity },
})
const glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glowMat)
glow.renderOrder = 3
sun.group.add(glow)

// ───────────── Comets ─────────────
/** Ribbon of N segments: vertex pairs (left, right) along the tail, uv.x = 0 at the nucleus, uv.y across. */
function strip(N = 1) {
  const g = new THREE.BufferGeometry(), uv: number[] = [], idx: number[] = []
  for (let i = 0; i <= N; i++) {
    uv.push(i / N, 0, i / N, 1)
    if (i < N) { const a = 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}
function makeComet(n: Node): Comet {
  const add = (frag: string, color: number[], ion: number, geo: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      vertexShader: S.tailVert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { color: { value: new THREE.Vector3(...color) }, strength: { value: 1 }, time: { value: 0 }, ion: { value: ion } },
    }))
    m.frustumCulled = false
    n.group.add(m)
    return m
  }
  return {
    coma: add(S.comaFrag, [0.62, 1.0, 0.82], 0, new THREE.PlaneGeometry(2, 2)), // C₂ gas glows green-cyan
    ion: add(S.ionFrag, [0.3, 0.55, 1.0], 1, strip(48)),
    dust: add(S.dustFrag, [1.0, 0.82, 0.55], 0, strip(48)),
    activity: 0,
  }
}
const _side = V3(), _a = V3(), _b = V3()
/** Camera-facing ribbon from the origin along dir, widening w0 → w1 and bending towards `bend` (parabolic). */
function setTail(m: THREE.Mesh, dir: THREE.Vector3, len: number, w0: number, toCam: THREE.Vector3, w1 = w0, bend?: THREE.Vector3, curve = 0) {
  const p = m.geometry.getAttribute('position') as THREE.BufferAttribute, N = p.count / 2 - 1
  for (let i = 0; i <= N; i++) {
    const s = i / N
    _a.copy(dir).multiplyScalar(len * s)
    _b.copy(dir)
    if (bend) { _a.addScaledVector(bend, len * curve * s * s); _b.addScaledVector(bend, 2 * curve * s) }
    _side.crossVectors(_b, toCam).normalize().multiplyScalar(w0 + (w1 - w0) * Math.pow(s, 0.8))
    p.setXYZ(2 * i, _a.x - _side.x, _a.y - _side.y, _a.z - _side.z)
    p.setXYZ(2 * i + 1, _a.x + _side.x, _a.y + _side.y, _a.z + _side.z)
  }
  p.needsUpdate = true
}
/** Irregular "potato" nucleus: a unit sphere pushed in and out by a few seeded low-frequency waves. */
function nucleusGeometry(id: string) {
  let h = 7
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 9973
  const ph = [1, 2, 3, 4, 5].map((k) => (h * k * 0.618) % 6.283)
  const g = new THREE.SphereGeometry(1, 96, 48), pos = g.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const r = 1 + 0.16 * Math.sin(2.2 * x + ph[0]) * Math.cos(1.8 * y + ph[1]) + 0.1 * Math.sin(3.7 * z + 2 * x + ph[2]) + 0.05 * Math.sin(7 * y + 5 * z + ph[3]) + 0.025 * Math.sin(13 * x + 11 * z + ph[4])
    pos.setXYZ(i, x * r * 1.3, y * r * 0.85, z * r)
  }
  g.computeVertexNormals()
  return g
}

// Enceladus: water-ice geysers from the south-polar "tiger stripes", brightest when back-lit (forward scattering).
const enceladus = byId.get('enceladus')!
const plume = new THREE.Mesh(strip(), new THREE.ShaderMaterial({
  vertexShader: S.tailVert, fragmentShader: S.tailFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { color: { value: new THREE.Vector3(0.75, 0.85, 1.0) }, strength: { value: 0.1 }, time: { value: 0 }, ion: { value: 0 } },
}))
plume.frustumCulled = false
enceladus.group.add(plume)
function updatePlume() {
  if (!enceladus.group.visible) return
  const r = enceladus.rVis
  const dir = vA.set(0, -1, 0).applyQuaternion(enceladus.mesh!.quaternion)
  plume.position.copy(dir).multiplyScalar(r * 0.92)
  setTail(plume, dir, r * 3.2, r * 1.3, vB.copy(camera.position).sub(enceladus.vis).normalize())
  const back = Math.max(0, vC.subVectors(enceladus.vis, camera.position).normalize().dot(vB.subVectors(sun.vis, enceladus.vis).normalize()))
  ;(plume.material as THREE.ShaderMaterial).uniforms.strength.value = 0.06 + 1.1 * Math.pow(back, 6)
}

// ───────────── Orbits ─────────────
const orbitGroup = new THREE.Group()
scene.add(orbitGroup)
function orbitMaterial(color: number[], opacity: number, mapped: boolean) {
  return new THREE.ShaderMaterial({
    vertexShader: S.orbitVert, fragmentShader: S.orbitFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uDist: { value: new THREE.Vector2(1, 1) }, uPhase: { value: 0 }, mapped: { value: mapped ? 1 : 0 }, color: { value: new THREE.Vector3(...color) }, opacity: { value: opacity } },
  })
}
const ORBIT_COLOR: Record<string, number[]> = { planet: [0.45, 0.65, 1], dwarf: [0.6, 0.6, 0.7], asteroid: [1, 0.75, 0.45], comet: [0.4, 0.95, 1], moon: [0.55, 0.7, 0.9], probe: [1, 0.85, 0.35] }
let orbitJd = jd

/** A small body's elements at ms: after a close pass (Apophis 2029), the new orbit. */
const smallEl = (b: Body, ms: number) => (b.flyby && ms > b.flyby.t0 + ((b.flyby.rows.length - 1) * b.flyby.step) / 2 ? b.flyby.after : b.small!)
function elementsOf(b: Body, t: number) {
  return b.el ? planetElements(b.el, t) : smallBodyElements(smallEl(b, fromJD(t)), t)
}
function buildOrbit(n: Node) {
  const [a, e, i, node, w] = elementsOf(n.b, orbitJd)
  const N = e > 0.5 ? 2048 : 1024
  const pos = new Float32Array(N * 3), phase = new Float32Array(N)
  const v = V3()
  for (let k = 0; k < N; k++) {
    const E = (k / N) * 2 * Math.PI - Math.PI
    const M = E - e * Math.sin(E)
    const [x, y, z] = keplerPos(a * AU_U, e, i, node, w, M)
    eclToScene(x, y, z, v).toArray(pos, k * 3)
    phase[k] = M / (2 * Math.PI) + 0.5
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('phase', new THREE.BufferAttribute(phase, 1))
  if (n.orbit) { n.orbit.geometry.dispose(); n.orbit.geometry = g; return }
  n.orbit = new THREE.LineLoop(g, orbitMaterial(ORBIT_COLOR[n.b.kind], n.b.kind === 'planet' ? 0.55 : 0.4, true))
  n.orbit.frustumCulled = false
  n.orbitPhase = () => {
    const M = elementsOf(n.b, jd)[5]
    return (((M / (2 * Math.PI) + 0.5) % 1) + 1) % 1
  }
  orbitGroup.add(n.orbit)
}
const MOON_N = 160
function buildMoonOrbit(n: Node) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOON_N * 3), 3))
  g.setAttribute('phase', new THREE.BufferAttribute(Float32Array.from({ length: MOON_N }, (_, i) => i / (MOON_N - 1)), 1))
  n.orbit = new THREE.Line(g, orbitMaterial(ORBIT_COLOR.moon, 0.5, false))
  n.orbit.frustumCulled = false
  n.orbitPhase = () => 1
  orbitGroup.add(n.orbit)
}
for (const n of nodes) {
  if (n.b.el || n.b.small) buildOrbit(n)
  else if (n.b.kind === 'moon') buildMoonOrbit(n)
}

// Ecliptic grid: rings at round AU distances + 30° spokes.
const gridGroup = new THREE.Group()
{
  const mat = orbitMaterial([0.5, 0.7, 1], 0.12, true)
  for (const r of [1, 2, 5, 10, 20, 30, 40, 50]) {
    const pts: number[] = []
    for (let k = 0; k < 256; k++) { const t = (k / 256) * Math.PI * 2; pts.push(Math.cos(t) * r * AU_U, 0, -Math.sin(t) * r * AU_U) }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)).setAttribute('phase', new THREE.Float32BufferAttribute(new Array(256).fill(0), 1))
    gridGroup.add(new THREE.LineLoop(g, mat))
  }
  const spokes: number[] = []
  for (let k = 0; k < 12; k++) {
    const t = (k / 12) * Math.PI * 2
    for (let s = 0; s < 40; s++) for (const q of [s, s + 1]) { const r = 0.4 * Math.pow(50 / 0.4, q / 40) * AU_U; spokes.push(Math.cos(t) * r, 0, -Math.sin(t) * r) }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(spokes, 3)).setAttribute('phase', new THREE.Float32BufferAttribute(new Array(spokes.length / 3).fill(0), 1))
  gridGroup.add(new THREE.LineSegments(g, mat))
  gridGroup.traverse((o) => (o.frustumCulled = false))
  gridGroup.visible = false
  scene.add(gridGroup)
}

// ───────────── Sky: Milky Way + real stars ─────────────
let skyMat: THREE.ShaderMaterial
{
  const sceneToEcl = new THREE.Matrix3().set(1, 0, 0, 0, 0, -1, 0, 1, 0)
  const c = Math.cos(OBLIQ), s = Math.sin(OBLIQ)
  const eclToEq = new THREE.Matrix3().set(1, 0, 0, 0, c, -s, 0, s, c)
  const eqToGal = new THREE.Matrix3().set(...(GAL_TO_EQ as [number, number, number, number, number, number, number, number, number])).transpose()
  const toGal = eqToGal.multiply(eclToEq).multiply(sceneToEcl)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), skyMat = new THREE.ShaderMaterial({
    vertexShader: S.skyVert, fragmentShader: S.skyFrag, side: THREE.BackSide, depthTest: false, depthWrite: false,
    uniforms: { map: { value: tex('4k_stars_milky_way.webp') }, toGal: { value: toGal }, gain: { value: 1.1 } }, // 8K swapped in after start
  }))
  sky.renderOrder = -10
  sky.frustumCulled = false
  scene.add(sky)
}
const skyStarFade = { value: 1 } // fixed star dome hands over to the 3D catalogue as you leave the Sun
manager.itemStart('stars')
loadData('stars').then((d: number[]) => {
  const n = d.length / 4
  const pos = new Float32Array(n * 3), mag = new Float32Array(n), col = new Float32Array(n * 3)
  const v = V3()
  for (let i = 0; i < n; i++) {
    const ra = d[i * 4] * DEG, dec = d[i * 4 + 1] * DEG
    const [x, y, z] = eqToEcl(Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec))
    eclToScene(x, y, z, v).toArray(pos, i * 3)
    mag[i] = d[i * 4 + 2]
    col.set(kelvinToRgb(d[i * 4 + 3]).map((c) => c * c), i * 3) // sRGB-ish → linear
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('mag', new THREE.BufferAttribute(mag, 1))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({
    vertexShader: S.starVert, fragmentShader: S.starFrag, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, // opaque pass → drawn before planets
    uniforms: { scale: { value: DPR }, limit: { value: 6.5 }, fade: skyStarFade },
  }))
  pts.renderOrder = -9
  pts.frustumCulled = false
  scene.add(pts)
}).finally(() => manager.itemEnd('stars'))

// ───────────── Asteroid belt, Jupiter trojans, Kuiper belt ─────────────
const belt = (() => {
  const rnd = Math.random, gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
  const el1: number[] = [], el2: number[] = [], br: number[] = []
  const push = (a: number, e: number, i: number, node: number, w: number, M: number) => {
    el1.push(a * AU_U, Math.min(Math.abs(e), 0.4), Math.abs(i)); el2.push(node, w, M); br.push(0.35 + 0.65 * rnd() ** 2)
  }
  const gaps = [2.502, 2.825, 2.958, 3.279] // Kirkwood gaps (3:1, 5:2, 7:3, 2:1)
  for (let k = 0; k < 40000;) {
    const a = 2.1 + 1.25 * (0.5 + 0.22 * gauss())
    if (a < 2.06 || a > 3.4 || gaps.some((g) => Math.abs(a - g) < 0.018)) continue
    push(a, gauss() * 0.08, gauss() * 9 * DEG, rnd() * 2 * Math.PI, rnd() * 2 * Math.PI, rnd() * 2 * Math.PI); k++
  }
  const Lj = 34.4 * DEG // Jupiter mean longitude at J2000; Trojans at L4/L5 (±60°)
  for (let k = 0; k < 5000; k++) {
    const node = rnd() * 2 * Math.PI, w = rnd() * 2 * Math.PI
    const lam = Lj + (k % 2 ? 60 : -60) * DEG + gauss() * 14 * DEG
    push(5.2 + gauss() * 0.06, gauss() * 0.06, gauss() * 12 * DEG, node, w, lam - node - w)
  }
  for (let k = 0; k < 14000; k++) {
    const plutino = k % 3 === 0
    push(plutino ? 39.4 + gauss() * 0.2 : 42 + rnd() * 6, plutino ? 0.1 + gauss() * 0.08 : gauss() * 0.06, gauss() * (plutino ? 12 : 5) * DEG, rnd() * 2 * Math.PI, rnd() * 2 * Math.PI, rnd() * 2 * Math.PI)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(br.length * 3), 3))
  g.setAttribute('el1', new THREE.Float32BufferAttribute(el1, 3))
  g.setAttribute('el2', new THREE.Float32BufferAttribute(el2, 3))
  g.setAttribute('bright', new THREE.Float32BufferAttribute(br, 1))
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    vertexShader: S.beltVert, fragmentShader: S.beltFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uDist: { value: new THREE.Vector2(1, 1) }, days: { value: 0 }, px: { value: DPR * 1.1 }, color: { value: new THREE.Vector3(0.8, 0.72, 0.62) }, opacity: { value: 0.3 } },
  }))
  p.frustumCulled = false
  p.visible = false
  scene.add(p)
  return p
})()

// ───────────── Artificial satellites ─────────────
const satRoot = new THREE.Group()
scene.add(satRoot)
const sats: Sat[] = []
let satShown: Sat[] = []
const loadedGroups = new Set<string>()
let satPoints: THREE.Points | null = null
let satCursor = 0
function rebuildSatPoints() {
  satShown = sats.filter((s) => s.group.on)
  if (satPoints) { satRoot.remove(satPoints); satPoints.geometry.dispose() }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(satShown.length * 3), 3))
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(satShown.flatMap((s) => s.group.color)), 3))
  satPoints = new THREE.Points(g, new THREE.ShaderMaterial({
    vertexShader: S.pointsVert, fragmentShader: S.pointsFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { px: { value: DPR * 3 }, opacity: { value: 0.7 } },
  }))
  satPoints.frustumCulled = false
  satRoot.add(satPoints)
  satCursor = 0
  for (const n of nodes) if (n.b.norad) n.sat = sats.find((s) => s.rec.satnum.trim() === String(n.b.norad))
}
let satLoading = Promise.resolve()
function ensureSatGroups() {
  return (satLoading = satLoading.then(async () => {
    const todo = SAT_GROUPS.filter((g) => g.on && !loadedGroups.has(g.id))
    todo.forEach((g) => loadedGroups.add(g.id))
    for (const l of await Promise.all(todo.map(loadGroup))) sats.push(...l)
    rebuildSatPoints()
  }))
}
const satDate = new Date()
const SAT_BUDGET = LITE ? 500 : 3000 // ponytail: round-robin SGP4 on the main thread; move to a Worker if all ~11k Starlinks must update every frame
function updateSats() {
  if (!satPoints) return
  satDate.setTime(simMs)
  const pos = satPoints.geometry.getAttribute('position') as THREE.BufferAttribute
  const n = satShown.length
  const count = Math.min(n, SAT_BUDGET)
  for (let k = 0; k < count; k++) {
    const i = (satCursor + k) % n
    const s = satShown[i]
    if (propagateSat(s, satDate)) {
      const [x, y, z] = eqToEcl(s.pos[0] / UNIT, s.pos[1] / UNIT, s.pos[2] / UNIT)
      pos.setXYZ(i, x, z, -y)
    } else pos.setXYZ(i, 0, 0, 0)
  }
  satCursor = n ? (satCursor + count) % n : 0
  pos.needsUpdate = true
  for (const nd of nodes) if (nd.sat) propagateSat(nd.sat, satDate)
}

const mBasis = new THREE.Matrix4()

// ───────────── Spacecraft models (NASA 3D Resources) ─────────────
// Only glTF models use three's lights; planets have their own shaders.
const sunLight = new THREE.DirectionalLight(0xfff3e6, 3.2)
const earthShine = new THREE.AmbientLight(0x9db6e0, 0.08)
scene.add(sunLight, sunLight.target, earthShine)
// Loaders are fetched only when a spacecraft is first shown (keeps them out of the startup bundle).
let gltfLoader: Promise<import('three/addons/loaders/GLTFLoader.js').GLTFLoader> | null = null
const gltf = () => (gltfLoader ??= Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/loaders/DRACOLoader.js')])
  .then(([{ GLTFLoader }, { DRACOLoader }]) => new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('draco/')))) // NASA models are Draco-compressed
async function loadModel(n: Node) {
  n.model = null
  ;(await gltf()).load(n.b.model!.url, ({ scene: root }) => {
    if (n.b.model!.rot) root.rotation.set(...n.b.model!.rot)
    const box = new THREE.Box3().setFromObject(root)
    const size = box.getSize(V3())
    root.position.sub(box.getCenter(V3()))
    scene.environment ??= spacecraftEnvironment(renderer)
    scene.environmentIntensity = .22
    prepareSpacecraft(root, n.b.id)
    const wrap = new THREE.Group()
    wrap.add(root)
    wrap.userData.fit = n.b.model!.size / 1000 / UNIT / Math.max(size.x, size.y, size.z) // scene units per model unit
    n.group.add(wrap)
    n.model = wrap
  })
}
const _r = V3(), _v = V3(), _x = V3()
/** Flies the model in its real attitude (LVLH): model +Y along the velocity, −Z to zenith, X across the orbit.
 *  Matches NASA's ISS model: truss on X, Russian segment trailing along −Y, truss mounted on the zenith side. */
function updateSpacecraft(n: Node) {
  if (n.model === undefined) loadModel(n)
  if (!n.model) return
  _r.copy(n.rel).normalize()
  const [x, y, z] = eqToEcl(...n.sat!.v)
  _v.set(x, z, -y).addScaledVector(_r, -_v.dot(_r)).normalize()
  _r.negate() // model +Z points to nadir
  _x.crossVectors(_v, _r)
  n.model.quaternion.setFromRotationMatrix(mBasis.makeBasis(_x, _v, _r))
  n.model.scale.setScalar(n.model.userData.fit * sc.body)
}

// ───────────── Layers ─────────────
const layers: Record<string, boolean> = {}
for (const el of document.querySelectorAll<HTMLInputElement>('[data-layer]')) {
  layers[el.dataset.layer!] = el.checked
  el.addEventListener('change', () => { setLayer(el.dataset.layer!, el.checked); saveLayer(el.dataset.layer!, el.checked) })
}
/** Layers switched by hand are remembered (and synced when signed in); ones the night sky or a tour flips are not. */
function saveLayer(name: string, on: boolean) {
  try { localStorage.setItem('layers', JSON.stringify({ ...JSON.parse(localStorage.getItem('layers') ?? '{}'), [name]: on })) } catch {}
}
function setLayer(name: string, on: boolean) {
  layers[name] = on
  for (const box of document.querySelectorAll<HTMLInputElement>(`[data-layer="${name}"]`)) box.checked = on
  if (name === 'satellites') { $('sat-groups').hidden = !on; if (on) ensureSatGroups() }
}
/** Standing on Earth under the real sky (planetarium view); null otherwise. */
let sky: {
  lat: number; lon: number; name: string; az: number; alt: number; fov: number
  up: THREE.Vector3; north: THREE.Vector3; east: THREE.Vector3; saved: { scale: Scale; layers: Record<string, boolean> }
} | null = null
/** What was last picked under the night sky (the camera stays on the ground, so it isn't the focus). */
let skyPick: Node | null = null
const layerOn = (n: Node) => n.layer === 'core' || (layers[n.layer] ?? true) && (n.parent?.layer !== 'dwarfs' || layers.dwarfs)
{
  const box = $('sat-groups')
  for (const g of SAT_GROUPS) {
    const b = document.createElement('button')
    b.textContent = t(g.label)
    b.style.color = `rgb(${g.color.map((c) => Math.round(c * 255)).join(',')})`
    b.classList.toggle('on', g.on)
    b.onclick = () => { g.on = !g.on; b.classList.toggle('on', g.on); g.on && !loadedGroups.has(g.id) ? ensureSatGroups() : rebuildSatPoints() }
    box.appendChild(b)
  }
}
// Probe paths: off until picked, one chip per probe
const pathsOn = new Set<string>()
for (const n of nodes.filter((n) => n.b.probe)) {
  const b = document.createElement('button')
  b.textContent = n.b.name
  b.onclick = () => { if (!pathsOn.delete(n.b.id)) pathsOn.add(n.b.id); b.classList.toggle('on', pathsOn.has(n.b.id)) }
  $('probe-paths').appendChild(b)
}
function setScale(mode: string) {
  if (!isScaleMode(mode)) throw new RangeError(`Unknown scale: ${mode}`)
  scTarget = SCALES[mode]
  document.querySelector<HTMLInputElement>(`input[name=scale][value=${mode}]`)!.checked = true
  // Changing the distance transform also changes the extent of an overview.
  if (focus === sun && camera.position.distanceTo(sun.vis) > sun.rVis * 50) overview(undefined, false)
}
for (const el of document.querySelectorAll<HTMLInputElement>('input[name=scale]')) el.addEventListener('change', () => setScale(el.value))

// ───────────── Galactic frame ─────────────
const GAL_V = (() => {
  const [x, y, z] = eqToEcl(...sunGalacticVelocityEq())
  return eclToScene(x, y, z).multiplyScalar(86400 / UNIT) // scene units per day
})()
let galT0: number | null = null // JD when the mode was switched on; offsets are measured from here (no jump)
const galOffset = V3()
// Floating origin: when the camera strays far from (0,0,0) the whole world is shifted back under it. Light years out,
// raw coordinates reach 1e10+ scene units, where even doubles only resolve ~1e-6 (a black hole's horizon is ~1e-5).
const origin = V3()
function rebase() {
  if (camera.position.lengthSq() < 1e10) return
  const d = V3().copy(camera.position).negate()
  origin.add(d); camera.position.add(d); controls.target.add(d); lastFocusVis.add(d); flight?.from.add(d)
}
const TRAIL_N = 600
const trailGroup = new THREE.Group()
trailGroup.visible = false
scene.add(trailGroup)
const trails = nodes.filter((n) => n === sun || (n.b.el && n.b.kind === 'planet')).map((n) => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 3), 3))
  g.setAttribute('phase', new THREE.BufferAttribute(Float32Array.from({ length: TRAIL_N }, (_, i) => i / (TRAIL_N - 1)), 1))
  const line = new THREE.Line(g, orbitMaterial(n === sun ? [1, 0.8, 0.5] : [0.55, 0.8, 1], 0.9, false))
  line.frustumCulled = false
  trailGroup.add(line)
  // One orbit of history, capped at 2 years (a Jupiter helix would be ~580 AU long).
  const days = n === sun ? 730 : Math.min(365.25 * Math.pow(n.b.el![0][0], 1.5), 730)
  return { n, line, days }
})
const _p = V3()
function updateTrails() {
  trailGroup.visible = galT0 !== null
  if (!trailGroup.visible) return
  trailGroup.position.copy(sun.vis) // vertices stay small near the present → no float32 jitter up close
  for (const { n, line, days } of trails) {
    const pos = line.geometry.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < TRAIL_N; i++) {
      const t = jd - days * (1 - i / (TRAIL_N - 1))
      if (n === sun) _p.set(0, 0, 0)
      else { const [x, y, z] = planetPos(n.b.el!, t); visOf(eclToScene(x * AU_U, y * AU_U, z * AU_U, _p), _p) }
      _p.addScaledVector(GAL_V, t - jd)
      pos.setXYZ(i, _p.x, _p.y, _p.z)
    }
    pos.needsUpdate = true
  }
}
function setGalactic(on: boolean) {
  galT0 = on ? jd : null
  syncGalactic()
  if (!on) return
  if (scTarget !== SCALES.real) {
    scTarget = SCALES.explore
    document.querySelector<HTMLInputElement>('input[name=scale][value=explore]')!.checked = true
  }
  if (paused || Math.abs(LADDER[rateIdx][0]) < 604800) { rateIdx = LADDER.findIndex(([r]) => r === 604800); paused = false; renderRate() }
  // Look perpendicular to the Sun's path so the (very stretched) helices read as waves.
  if (focus === sun) {
    const side = V3().crossVectors(GAL_V, UP).normalize()
    const up = V3().crossVectors(side, GAL_V).normalize()
    flyTo(sun, 6000, side.addScaledVector(up, 0.35).normalize())
  }
}
function syncGalactic() {
  $<HTMLInputElement>('galactic').checked = galT0 !== null
  $('gal-note').hidden = galT0 === null
}
$<HTMLInputElement>('galactic').addEventListener('change', (e) => setGalactic((e.target as HTMLInputElement).checked))

// ───────────── Beyond the Solar System: Milky Way, stars, exoplanets, black holes ─────────────
// Everything out here hangs off deepRoot (kept on the Sun) at true distances. Matrices are built in doubles on the
// CPU, so a planet 1,000 light years away still renders without jitter.
const LY_KM = 9.4607e12, LYU = LY_KM / UNIT // scene units per light year
G.UNIT_LY.value = LYU
const eqToScene = (x: number, y: number, z: number, out = V3()) => { const [a, b, c] = eqToEcl(x, y, z); return eclToScene(a, b, c, out) }
const raDecToScene = (ra: number, dec: number, ly: number, out = V3()) => {
  const r = ra * DEG, d = dec * DEG
  return eqToScene(Math.cos(d) * Math.cos(r), Math.cos(d) * Math.sin(r), Math.sin(d), out).multiplyScalar(ly * LYU)
}
/** Galactic (x → centre, y → rotation, z → north pole) → scene axes. */
const GAL_TO_SCENE = (() => {
  const c = Math.cos(OBLIQ), s = Math.sin(OBLIQ)
  const g2q = new THREE.Matrix3().set(...(GAL_TO_EQ as [number, number, number, number, number, number, number, number, number]))
  const q2e = new THREE.Matrix3().set(1, 0, 0, 0, c, s, 0, -s, c)
  const e2s = new THREE.Matrix3().set(1, 0, 0, 0, 0, 1, 0, -1, 0)
  return e2s.multiply(q2e).multiply(g2q)
})()
const galDir = (x: number, y: number, z: number) => V3().set(x, y, z).applyMatrix3(GAL_TO_SCENE).normalize()
const fmtLy = (ly: number) => (ly >= 1e9 ? `${(ly / 1e9).toFixed(1)} billion ly` : ly >= 1e6 ? `${(ly / 1e6).toFixed(2)} million ly` : ly >= 100 ? `${Math.round(ly).toLocaleString('en')} ly` : `${ly.toFixed(ly < 10 ? 2 : 1)} ly`)
const smooth = THREE.MathUtils.smoothstep
const Y_UP = new THREE.Vector3(0, 1, 0), Z_AXIS = new THREE.Vector3(0, 0, 1)
// deepRoot holds the Milky Way and turns with it about the centre in cosmic time; extRoot holds other galaxies.
const deepRoot = new THREE.Group(), extRoot = new THREE.Group()
deepRoot.matrixAutoUpdate = extRoot.matrixAutoUpdate = false
scene.add(deepRoot, extRoot)
const deepNodes: Node[] = []
const deepMeshes: THREE.Object3D[] = [] // raycast targets
const builders = new Map<Node, () => void>() // 3D bodies are built the first time you fly to them
const isDeep = (n: Node) => n.group.parent === deepRoot || n.group.parent === extRoot
const C_KMS = 299792.458
/** Deep nodes that move in cosmic time: position at t = 0 and velocity in scene units per year. */
const drift = new Map<Node, { p0: THREE.Vector3; v: THREE.Vector3 }>()
const buildDeep = (n: Node): void => { if (n.parent) buildDeep(n.parent); const f = builders.get(n); if (f) { builders.delete(n); f() } } // an exoplanet's mesh is built with its system
const KIND_LABEL: Partial<Record<Body['kind'], string>> = { dwarf: 'Dwarf planet', stellar: 'Star', system: 'Planetary system', exoplanet: 'Exoplanet', blackhole: 'Black hole', nebula: 'Nebula', galaxy: 'Galaxy' }
const kindLabel = (n: Node) => t(n.b.kind === 'nebula' || n.b.kind === 'cluster' || n.b.kind === 'satellite' ? n.b.facts[0][1] : KIND_LABEL[n.b.kind] ?? n.b.kind)

function deepNode(b: Body, phys: THREE.Vector3, rVis: number, parent?: Node, root = deepRoot): Node {
  localize(b)
  const n: Node = { b, parent, kids: [], phys, rel: V3(), vis: V3(), rVis, group: new THREE.Group(), objMats: [], occ: [], label: null!, shown: true, layer: 'core', hiRes: true }
  n.label = makeLabel(n)
  parent?.kids.push(n)
  n.group.position.copy(phys)
  root.add(n.group)
  deepNodes.push(n)
  byId.set(b.id, n)
  return n
}
const SUN_R = 695700
/** Star radius from absolute magnitude and temperature (Stefan–Boltzmann). */
const starRadiusKm = (absMag: number, K: number) => SUN_R * Math.sqrt(Math.pow(10, -0.4 * (absMag - 4.83))) * Math.pow(5772 / K, 2)
function addStarBody(n: Node, K: number, radiusKm: number, at = V3(), look?: StarSurface) {
  // an imaged fast rotator: its pole tipped `incl` from our line of sight (the direction of the tip is not modelled)
  const los = n.phys.clone().normalize(), axis = look?.incl !== undefined ? los.clone().applyAxisAngle(V3().crossVectors(los, Y_UP).normalize(), look.incl * DEG) : undefined
  const r = (radiusKm / UNIT) * SCALES.explore.sun, hi = QUALITY === 'cinematic' ? STAR_LOOKS[n.b.name.toLowerCase().replace(/\s+/g, '')] : undefined
  if (hi) { // cinematic: Planck colour, convection cells by star type, extended atmosphere
    const b = createStellarBody({ ...hi, flat: look?.flat }) // literature temperature, not the B−V estimate
    b.root.scale.setScalar(r); b.root.position.copy(at); b.autoUpdate(G.TIME)
    if (axis) b.root.quaternion.setFromUnitVectors(Y_UP, axis)
    b.surface.userData.node = n; n.group.add(b.root); deepMeshes.push(b.surface)
    return { group: b.root, surf: b.surface }
  }
  const s = G.starBody(kelvinToRgb(K), r, look && { ...look, axis })
  s.group.position.copy(at)
  s.surf.userData.node = n
  n.group.add(s.group)
  deepMeshes.push(s.surf)
  return s
}

// The Milky Way: an illustrative particle model built on measured structure (bar, four arms, the Sun between
// the Sagittarius and Perseus arms 26,670 ly from the centre, 65 ly above the plane).
const GC_LY = 26670
const gcPos = V3().set(GC_LY, 0, -65).applyMatrix3(GAL_TO_SCENE).multiplyScalar(LYU)
function placeGalaxy(g: THREE.Group, pos: THREE.Vector3, basis: THREE.Matrix3, root = deepRoot) {
  g.matrixAutoUpdate = false
  g.matrix.setFromMatrix3(basis).scale(V3().setScalar(LYU)).setPosition(pos)
  root.add(g)
  return g
}
const galMats: THREE.ShaderMaterial[] = []
const collectMats = (g: THREE.Object3D) => g.traverse((o) => { if (o instanceof THREE.Points) galMats.push(o.material as THREE.ShaderMaterial) })
const milkyGroup = placeGalaxy(G.spiralGalaxy({
  seed: 7, n: 170000, scale: 11000, pitch: 12, anchor: 21000, bulge: 3200, maxR: 55000, bar: [13500, -27 * DEG],
  arms: [[0, 0.6], [Math.PI / 2, 1], [Math.PI, 0.6], [(3 * Math.PI) / 2, 1], [-1.125, 0.12]], // Sagittarius, Scutum–Centaurus, Norma, Perseus, Orion Spur
}), gcPos, GAL_TO_SCENE)
const milkyMats: THREE.ShaderMaterial[] = []
milkyGroup.traverse((o) => { if (o instanceof THREE.Points) milkyMats.push(o.material as THREE.ShaderMaterial) })
const milkyWay = deepNode({
  id: 'milkyway', name: 'Milky Way', kind: 'galaxy', radius: 5e4 * LY_KM, desc: 'Our home galaxy · barred spiral',
  facts: [['Type', 'Barred spiral (SBbc)'], ['Diameter', '~100,000 ly'], ['Stars', '100–400 billion'], ['Sun from centre', '26,670 ly'], ['Galactic year', '~230 million yr'], ['Age', '~13.6 billion yr']],
}, gcPos.clone(), 5e4 * LYU)
milkyWay.view = galDir(-0.55, -0.3, 1)
ABOUT.milkyway = MILKY_WAY_ABOUT

// Other galaxies
const bhs: { n: Node; bh: ReturnType<typeof G.blackHole>; spin?: THREE.Quaternion }[] = []
const extGals: { grp: THREE.Group; n: Node }[] = []
for (const g of GALAXIES) {
  const pos = raDecToScene(g.ra, g.dec, g.ly)
  let basis = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().lookAt(V3(), pos, Y_UP)) // face-on to us
  let grp: THREE.Group
  if (g.incl !== undefined) {
    // Disk tilted by its inclination around the major axis (position angle, measured from north through east).
    const los = pos.clone().normalize(), north = eqToScene(0, 0, 1).projectOnPlane(los).normalize(), east = V3().crossVectors(north, los)
    const major = north.clone().multiplyScalar(Math.cos(g.pa! * DEG)).addScaledVector(east, Math.sin(g.pa! * DEG))
    const minor = V3().crossVectors(los, major)
    const normal = los.clone().multiplyScalar(Math.cos(g.incl * DEG)).addScaledVector(minor, Math.sin(g.incl * DEG)).normalize()
    const y = V3().crossVectors(normal, major).normalize()
    basis = new THREE.Matrix3().set(major.x, y.x, normal.x, major.y, y.y, normal.y, major.z, y.z, normal.z)
    const k = { seed: 31, n: 90000, pitch: 10, bulge: 0.086, arms: [[0, 1], [Math.PI, 1], [Math.PI / 2, 0.35], [(3 * Math.PI) / 2, 0.35]] as [number, number][], ...g.spiral }
    grp = G.spiralGalaxy({ ...k, scale: g.size * 0.243, anchor: g.size * 0.43, bulge: g.size * k.bulge, maxR: g.size * 1.21 }) // Andromeda's proportions
  } else grp = G.irregularGalaxy(g.id.length * 97, g.size > 10000 ? 14000 : 7000, g.size)
  placeGalaxy(grp, pos, basis, extRoot)
  collectMats(grp)
  const n = deepNode({ id: g.id, name: g.name, kind: 'galaxy', radius: g.size * LY_KM, desc: g.desc, facts: [['Distance', fmtLy(g.ly)], ['Diameter', `~${(Math.round((g.size * 2) / 1000) * 1000).toLocaleString('en')} ly`]] }, pos.clone(), g.size * LYU, undefined, extRoot)
  extGals.push({ grp, n })
  // Andromeda is falling toward us at ~110 km/s; they merge in ~4.5 billion years.
  if (g.id === 'm31') drift.set(n, { p0: pos.clone(), v: pos.clone().normalize().multiplyScalar((-110 / C_KMS) * LYU) })
  n.view = pos.clone().normalize().negate() // look at it from our side
  ABOUT[g.id] = g.about
}

// Black holes: ray-traced, built when you first fly there.
for (const d of BLACK_HOLES) {
  const pos = d.id === 'sgra' ? gcPos.clone() : raDecToScene(d.ra, d.dec, d.ly)
  const rsKm = 2.953 * d.mass
  const n = deepNode({
    id: d.id, name: d.name, kind: 'blackhole', radius: rsKm, desc: d.desc,
    facts: [['Mass', d.mass >= 1e9 ? `${(d.mass / 1e9).toFixed(1)} billion M☉` : d.mass >= 1e6 ? `${(d.mass / 1e6).toFixed(1)} million M☉` : `${d.mass} M☉`], ['Event horizon', rsKm > 1e9 ? `${(rsKm / 1e9).toFixed(1)} billion km across` : rsKm > 1e6 ? `${(rsKm / 1e6).toFixed(1)} million km across` : `${Math.round(rsKm * 2)} km across`], ['Distance', fmtLy(d.ly)], ['State', d.disk >= 0.9 ? 'Feeding (bright accretion disk)' : d.disk > 0 ? 'Feeding faintly' : d.host ? 'Dormant again (feeding only during the flare)' : 'Dormant']],
  }, pos, rsKm / UNIT, undefined, d.host ? extRoot : deepRoot)
  // Arrive from the Sun's side and see the disk almost edge-on, where lensing lifts its far side over the shadow.
  n.view = pos.clone().normalize().negate()
  ABOUT[d.id] = d.about
  builders.set(n, () => {
    const bh = G.blackHole(n.rVis, d.disk)
    // disk normal ≈ screen-up on arrival, tipped 10° toward us: the classic lensed-disk view
    const side = V3().crossVectors(n.view!, Y_UP).normalize(), up = V3().crossVectors(side, n.view!).normalize()
    bh.orient.setFromUnitVectors(Y_UP, n.view!.clone().multiplyScalar(Math.cos(80 * DEG)).addScaledVector(up, Math.sin(80 * DEG)).normalize())
    n.group.add(bh.mesh)
    bh.mesh.userData.node = n
    if (d.companion) addStarBody(n, d.companion.K, d.companion.R * SUN_R, side.clone().multiplyScalar(d.companion.au * AU_U))
    bhs.push({ n, bh })
  })
}

// Nebulae and clusters
const nebs: { n: Node; d: (typeof NEBULAE)[number]; seed: number; neb: ReturnType<typeof G.nebula> | null }[] = []
NEBULAE.forEach((d, i) => {
  const pos = raDecToScene(d.ra, d.dec, d.ly)
  const n = deepNode({ id: d.id, name: d.name, kind: 'nebula', radius: d.size * LY_KM, desc: d.desc, facts: [['Type', d.kind], ['Distance', fmtLy(d.ly)], ['Size', `~${d.size} ly across`]] }, pos, (d.id === 'm16' ? PILLARS_RADIUS_LY : d.size / 2) * LYU)
  n.view = pos.clone().normalize().negate() // as we see it from Earth
  nebs.push({ n, d, seed: i * 3.7 + 1, neb: null }) // the 3D cloud is generated the first time it comes into view
  ABOUT[d.id] = d.about
})
// The real Hubble/Webb pictures, hung where they were taken, when self-hosted packs are configured.
let skyShown = 0 // the strongest picture on screen last frame: the particle Milky Way steps back for it
const skyImgs = TILE_BASE ? Object.entries(SKY_IMAGES).flatMap(([id, names]) => names.map((name) => ({ n: byId.get(id)!, name, img: null as SkyImage | null, asked: false }))) : []

// T Coronae Borealis, the recurrent nova: a red giant (~75 R☉) and the white dwarf it feeds, 0.54 AU apart, ~3,000 ly away.
const tcrb = deepNode({
  id: 'tcrb', name: 'T Coronae Borealis', kind: 'stellar', radius: 75 * SUN_R, desc: 'Recurrent nova · erupts about every 80 years',
  facts: [['Type', 'Red giant + white dwarf'], ['Distance', '~3,000 ly'], ['Orbital period', '228 d'], ['Eruptions', '1866, 1946'], ['Peak', 'magnitude ~2']],
}, raDecToScene(239.8757, 25.9202, 3000), 0.6 * AU_U)
tcrb.view = tcrb.phys.clone().normalize().negate()
{
  const side = V3().crossVectors(tcrb.view, Y_UP).normalize()
  addStarBody(tcrb, 3600, (75 * SUN_R) / SCALES.explore.sun, side.clone().multiplyScalar(-0.1 * AU_U)) // true size, not the ×5 of other stars
  addStarBody(tcrb, 30000, 0.05 * SUN_R, side.clone().multiplyScalar(0.44 * AU_U))
}
ABOUT.tcrb = {
  text: 'A red giant and a white dwarf locked in a 228-day orbit. The white dwarf pulls hydrogen off its companion; about every 80 years the layer it has gathered ignites in a thermonuclear blast, and a star normally too faint to see jumps to about magnitude 2 for a few days.',
  traits: ['Erupted in 1866 and 1946', 'A pre-eruption dip, as seen before 1946, began in 2023', 'One of only ~10 known recurrent novae in our galaxy'],
}

// White dwarfs at their true size (about Earth's), with the bright companion where there is one.
const wdNodes = WHITE_DWARFS.map((d) => {
  const km = d.R * SUN_R
  const n = deepNode({
    id: d.id, name: d.name, kind: 'stellar', radius: km, desc: d.desc,
    facts: [['Type', 'White dwarf'], ['Mass', `${d.M} M☉`], ['Diameter', `${(Math.round((km * 2) / 100) * 100).toLocaleString('en')} km`], ['Surface temp.', `${d.T.toLocaleString('en')} K`], ['Distance', fmtLy(d.ly)], ...(d.companion ? [['Companion', d.companion.name] as [string, string]] : [])],
  }, raDecToScene(d.ra, d.dec, d.ly), km / UNIT)
  n.view = n.phys.clone().normalize().negate()
  addStarBody(n, d.T, km / SCALES.explore.sun)
  if (d.companion) addStarBody(n, d.companion.T, (d.companion.R * SUN_R) / SCALES.explore.sun, V3().crossVectors(n.view, Y_UP).normalize().multiplyScalar(d.companion.au * AU_U))
  ABOUT[d.id] = d.about
  return n
})

// Eta Carinae: ~100 M☉ and unstable, one of the likeliest nearby stars to end as a black hole (the what-if collapse).
const etacar = deepNode({
  id: 'etacar', name: 'Eta Carinae', kind: 'stellar', radius: 100 * SUN_R, desc: 'Hypergiant binary · ~100 solar masses',
  facts: [['Type', 'Luminous blue variable + companion'], ['Mass', '~100 M☉'], ['Distance', '~7,500 ly'], ['Great Eruption', '1837–1858']],
}, raDecToScene(161.2648, -59.6844, 7500), (100 * SUN_R) / UNIT)
etacar.view = etacar.phys.clone().normalize().negate()
const etacarStar = addStarBody(etacar, 25000, (100 * SUN_R) / SCALES.explore.sun)
ABOUT.etacar = {
  text: 'A pair of huge stars wrapped in the Homunculus, a double cloud of gas thrown off in the Great Eruption of the 1840s, when it briefly became the second-brightest star in the sky. The main star, about 100 times the mass of the Sun, is expected to explode or collapse within the next million years.',
  traits: ['Briefly outshone all stars but Sirius in 1843', 'Loses about a Sun’s worth of mass every thousand years', 'Inside the Carina Nebula'],
}

// Real stars in 3D (HYG v4.1): every star to magnitude 7.5 plus all within 25 parsecs; ~400 carry proper names.
let starCloud: THREE.Points | null = null
const namedAbs = new Map<Node, number>()
namedAbs.set(tcrb, 0) // labelled like a bright named star
namedAbs.set(etacar, -8)
const loadStars3D = () => loadData('stars3d').then((d: { s: number[]; n: [number, string][] }) => {
  const kms = (x: number, y: number, z: number, out = V3()) => eqToScene(x, y, z, out).multiplyScalar(LYU / C_KMS)
  starCloud = G.starField(d.s, (x, y, z, out) => eqToScene(x, y, z, out).multiplyScalar(LYU), kms, kelvinToRgb, DPR)
  deepRoot.add(starCloud)
  const key = (s: string) => s.replace(/’/g, "'").toLowerCase()
  const have = new Set(deepNodes.map((n) => key(n.b.en ?? n.b.name))) // stars that already have their own node (e.g. Van Maanen's Star)
  for (const [i, name] of d.n) {
    if (have.has(key(name))) continue
    const [x, y, z, M, bv, vx, vy, vz] = d.s.slice(i * 8, i * 8 + 8)
    const ly = Math.hypot(x, y, z), K = Math.round(G.bvToK(bv)), R = starRadiusKm(M, K)
    const L = Math.pow(10, -0.4 * (M - 4.83))
    const n = deepNode({
      id: 'star:' + name.toLowerCase(), name, kind: 'stellar', radius: R, desc: `Star · ${fmtLy(ly)}`,
      facts: [['Distance', fmtLy(ly)], ['Temperature', `~${K.toLocaleString('en')} K`], ['Luminosity', `${L < 10 ? L.toFixed(2) : Math.round(L).toLocaleString('en')} × Sun`], ['Radius (est.)', `${(R / SUN_R).toFixed(R < SUN_R * 10 ? 2 : 0)} × Sun`], ['Absolute mag.', M.toFixed(2)]],
    }, eqToScene(x, y, z).multiplyScalar(LYU), (R / UNIT) * SCALES.explore.sun)
    namedAbs.set(n, M)
    drift.set(n, { p0: n.phys.clone(), v: kms(vx, vy, vz) })
    const look = STAR_SURFACES[name.toLowerCase()]
    if (look) n.b.facts.push(['Surface imaged', look.by])
    builders.set(n, () => addStarBody(n, K, R, V3(), look))
  }
  if (document.activeElement === search) renderResults()
}).catch(() => {})

// Clusters, superclusters and a void: labels on the 2MASS galaxies below (nothing drawn but the galaxies themselves).
const structNodes = STRUCTURES.map((s) => {
  const pos = raDecToScene(s.ra, s.dec, s.ly)
  const n = deepNode({ id: s.id, name: s.name, kind: 'cluster', radius: s.R * LY_KM, desc: s.desc, facts: [['Type', s.type], ['Distance', fmtLy(s.ly)], ['Size', `~${fmtLy(2 * s.R)} across`]] }, pos, s.R * LYU, undefined, extRoot)
  n.view = pos.clone().normalize().negate().applyAxisAngle(Y_UP, 0.5).normalize() // from our side, a little off the line of sight
  ABOUT[s.id] = s.about
  return n
})

// Galaxies beyond the Local Group: the 2MASS Redshift Survey, ~43,000 real galaxies out to ~1.4 billion ly (scripts/galaxies_data.py).
// Stored as [x, y, z (million ly), absolute K mag, B−V]; drawn by the star shader, with K-band magnitudes.
let galField: THREE.Points | null = null, galLoading = false
function loadGalaxies() {
  galLoading = true
  loadData('galaxies').then((d: number[]) => {
    const n = d.length / 5, flat = new Array<number>(n * 8).fill(0)
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) flat[i * 8 + k] = d[i * 5 + k] * 1e6; flat[i * 8 + 3] = d[i * 5 + 3]; flat[i * 8 + 4] = d[i * 5 + 4] }
    galField = G.starField(flat, (x, y, z, out) => eqToScene(x, y, z, out).multiplyScalar(LYU), (_x, _y, _z, out) => out.set(0, 0, 0), kelvinToRgb, DPR)
    const u = (galField.material as THREE.ShaderMaterial).uniforms
    u.near.value = 30000 // within ~100,000 ly the galaxy itself (if drawn) takes over
    extRoot.add(galField)
  }).catch(() => (galLoading = false))
}

// Exoplanets: all confirmed planets from the NASA Exoplanet Archive, grouped by host star.
type Planet = [string, number | null, number | null, number | null, number | null, number | null, number, string, number | null, number | null]
type Host = [string, number, number, number, number | null, number | null, string, Planet[], [number, number, number] | null]
let hosts: Host[] = []
let hostPos = new Float32Array(0), hostVel = new Float32Array(0)
let hostMarks: THREE.Points | null = null
const sysNodes = new Map<number, Node>()
const orbits = new Map<Node, { sys: Node; a: number; P: number; ph: number; u: THREE.Vector3; v: THREE.Vector3 }>()
const planetRadius = (p: Planet) => p[3] ?? (p[4] ? (p[4] < 2 ? Math.pow(p[4], 0.28) : p[4] < 130 ? 0.8 * Math.pow(p[4], 0.59) : 12) : 1)
// a hot gas giant far from its star is still glowing from its formation (like HR 8799's planets), not a hot Jupiter
const planetKind = (R: number, T: number | null, a: number) => (R > 6 ? (T && T > 1000 ? (a < 0.1 ? 'hot Jupiter' : 'young gas giant') : 'gas giant') : R > 2.2 ? (T && T > 800 ? 'warm Neptune' : 'Neptune-like world') : R > 1.25 ? 'super-Earth' : 'rocky, roughly Earth-sized world')
function systemNode(i: number) {
  const cached = sysNodes.get(i)
  if (cached) return cached
  const [host, ra, dec, ly, teff, srad, spec, pl] = hosts[i]
  const K = teff ?? 5200, Rkm = (srad ?? 1) * SUN_R, Mstar = Math.pow(srad ?? 1, 1.25)
  const aOf = (p: Planet) => p[1] ?? (p[2] ? Math.cbrt(Math.pow(p[2] / 365.25, 2) * Mstar) : 1)
  const as = pl.map(aOf), aMin = Math.min(...as), aMax = Math.max(...as)
  const first = pl.reduce((a, p) => (p[6] < a[6] ? p : a))
  const sys = deepNode({
    id: 'sys:' + host, name: host, kind: 'system', radius: Rkm, desc: `${pl.length} known planet${pl.length > 1 ? 's' : ''} · ${fmtLy(ly)}`,
    facts: [['Star type', spec || '—'], ['Temperature', teff ? `${Math.round(teff).toLocaleString('en')} K` : 'unknown'], ['Star radius', srad ? `${srad} × Sun` : 'unknown'], ['Planets', String(pl.length)], ['First found', `${first[6]} · ${first[7]}`]],
  }, raDecToScene(ra, dec, ly), aMax * AU_U)
  drift.set(sys, { p0: sys.phys.clone(), v: V3().fromArray(hostVel, i * 3) })
  ABOUT[sys.b.id] = NOTABLE_SYSTEMS[host] ?? (LANG === 'vi' ? {
    text: `${host} là một ngôi sao ${spec ? spec + ' ' : ''}cách Mặt Trời ${tv(fmtLy(ly))}, có ${pl.length} hành tinh đã xác nhận. Hành tinh đầu tiên được phát hiện năm ${first[6]} bằng phương pháp ${tv(first[7]).toLowerCase()}.`,
    traits: pl.map((p, k) => `${p[0]}: ${t(planetKind(planetRadius(p), p[5], as[k]))}, ${p[2] ? `một năm dài ${p[2] < 2 ? p[2].toFixed(2) : Math.round(p[2]).toLocaleString('en')} ngày` : 'chưa rõ chu kỳ'}`),
  } : {
    text: `${host} is a ${spec ? spec + ' ' : ''}star ${fmtLy(ly)} from the Sun with ${pl.length} confirmed planet${pl.length > 1 ? 's' : ''}. The first was found in ${first[6]} by the ${first[7].toLowerCase()} method.`,
    traits: pl.map((p, k) => `${p[0]}: ${planetKind(planetRadius(p), p[5], as[k])}, ${p[2] ? `year of ${p[2] < 2 ? p[2].toFixed(2) : Math.round(p[2]).toLocaleString('en')} days` : 'period unknown'}`),
  })
  // Transiting systems are edge-on to us by definition; show others tilted so the orbits read.
  const los = sys.phys.clone().normalize(), u = V3().crossVectors(los, Y_UP).normalize()
  const transit = pl.some((p) => p[7] === 'Transit')
  const v = los.clone().applyAxisAngle(u, transit ? 0 : 60 * DEG)
  const starR = Math.min((Rkm / UNIT) * SCALES.explore.sun, aMin * AU_U * 0.45)
  pl.forEach((p, k) => {
    const R = planetRadius(p), a = as[k]
    const n = deepNode({
      id: 'pl:' + p[0], name: p[0], kind: 'exoplanet', radius: R * 6371, desc: `${planetKind(R, p[5], a)} · found ${p[6]}`,
      exoplanet: { radiusEarth: p[3], massEarth: p[4], equilibriumKelvin: p[5], semiMajorAu: p[1], starKelvin: teff, starRadiusSolar: srad },
      facts: [['Radius', `${R.toFixed(2)} × Earth${p[3] ? '' : ' (est.)'}`], ['Mass', p[4] ? `${p[4] < 100 ? p[4].toFixed(2) : Math.round(p[4]).toLocaleString('en')} × Earth` : 'unknown'], ['Orbit', `${a.toFixed(a < 0.1 ? 4 : 2)} AU`], ['Year', p[2] ? `${p[2] < 2 ? p[2].toFixed(3) : p[2].toLocaleString('en', { maximumFractionDigits: 1 })} days` : 'unknown'], ['Catalogue T', p[5] ? `~${Math.round(p[5])} K (${Math.round(p[5] - 273)} °C)` : 'unknown'], ['Discovered', `${p[6]} · ${p[7]}`], ...(p[8] ? [['Eccentricity', p[8].toFixed(2)] as [string, string]] : [])],
    }, sys.phys.clone(), Math.min((R * 6371 / UNIT) * SCALES.explore.body, a * AU_U * 0.3), sys)
    orbits.set(n, { sys, a: a * AU_U, P: p[2] ?? 365.25 * Math.sqrt(Math.pow(a, 3) / Mstar), ph: (k * 2.399) % (2 * Math.PI), u, v })
  })
  builders.set(sys, () => {
    addStarBody(sys, K, (starR * UNIT) / SCALES.explore.sun)
    const light = new THREE.PointLight(0xffffff, 2.5, 0, 0)
    sys.group.add(light)
    for (const n of sys.kids) {
      const o = orbits.get(n)!
      const [R, T] = [n.b.radius / 6371, hosts[i][7].find((p) => p[0] === n.b.name)![5]]
      const mesh = new THREE.Mesh(sphereHi, G.planetMaterial(R, T, [...n.b.name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7) >>> 0))
      mesh.scale.setScalar(n.rVis)
      mesh.userData.node = n
      n.group.add(mesh)
      deepMeshes.push(mesh)
      const ring = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 129 }, (_, j) => { const t = (j / 128) * Math.PI * 2; return o.u.clone().multiplyScalar(Math.cos(t) * o.a).addScaledVector(o.v, Math.sin(t) * o.a) }))
      sys.group.add(new THREE.Line(ring, new THREE.LineBasicMaterial({ color: 0x66ddcc, transparent: true, opacity: 0.35, depthWrite: false })))
    }
  })
  sysNodes.set(i, sys)
  return sys
}
const loadExoplanets = () => loadData('exoplanets').then((d: Host[]) => {
  hosts = d
  hostPos = new Float32Array(d.length * 3)
  hostVel = new Float32Array(d.length * 3)
  d.forEach((h, i) => {
    raDecToScene(h[1], h[2], h[3]).toArray(hostPos, i * 3)
    if (h[8]) eqToScene(...h[8]).multiplyScalar(LYU / C_KMS).toArray(hostVel, i * 3)
  })
  hostMarks = G.hostMarkers(hostPos, hostVel, DPR)
  deepRoot.add(hostMarks)
  d.forEach((h, i) => { if (NOTABLE_SYSTEMS[h[0]]) systemNode(i) })
  if (document.activeElement === search) renderResults()
}).catch(() => {})
/** The star and exoplanet catalogues (~0.8 MB) load only once you head out of the Solar System or open search. */
let deepData = false
function loadDeepData() {
  if (deepData) return
  deepData = true
  loadStars3D()
  loadExoplanets()
}
const _hv = V3()
/** Nearest exoplanet host marker under the cursor (markers are points, so pick in screen space). */
function pickHost(x: number, y: number) {
  if (!hostMarks || !layers.exoplanets || (hostMarks.material as THREE.ShaderMaterial).uniforms.fade.value < 0.2) return -1
  let best = -1, bd = 12 * 12
  for (let i = 0; i < hosts.length; i++) {
    proj.fromArray(hostPos, i * 3).addScaledVector(_hv.fromArray(hostVel, i * 3), cosmicYr).applyMatrix4(deepRoot.matrix).project(camera)
    if (proj.z > 1) continue
    const dx = ((proj.x + 1) / 2) * innerWidth - x, dy = ((1 - proj.y) / 2) * innerHeight - y, d2 = dx * dx + dy * dy
    if (d2 < bd) { bd = d2; best = i }
  }
  return best
}

// ── Cosmic time ── Outside the Solar System the clock runs in thousands to millions of years: stars drift at
// their measured space velocities, the Milky Way turns (Sun at 230 km/s, one lap in ~220 Myr) and Andromeda closes in.
// Rotation is rigid, a simplification: the real disk shears, and nearby stars' straight-line drift only holds for a few Myr.
const COSMIC_STEPS: [number, string][] = [[1e3, '1,000 YR / S'], [1e4, '10,000 YR / S'], [1e5, '100,000 YR / S'], [1e6, '1 MYR / S'], [1e7, '10 MYR / S'], [5e7, '50 MYR / S'], [2e8, '200 MYR / S']]
const COSMIC = [...COSMIC_STEPS.map(([r, l]) => [-r, '− ' + l] as [number, string]).reverse(), ...COSMIC_STEPS]
const COSMIC_MAX = 1e9
let cosmicYr = 0, cIdx = COSMIC_STEPS.length + 3, cPaused = true
// The Sun's future: its own clock (0 … +10^15 years) on the same time controls; the galaxy stays put meanwhile.
let future = false, futureYr = 0, sunNow: ReturnType<typeof sunState> | null = null
const cosmicMode = () => future || isDeep(flight?.node ?? focus)
const OMEGA = 230 / C_KMS / GC_LY // rad per year
const GAL_N = galDir(0, 0, 1), cosmicShift = V3(), galRot = new THREE.Matrix4(), _base = V3(), _m4 = new THREE.Matrix4()
function updateCosmic(dt: number) {
  if (future) {
    if (!cPaused) futureYr += dt * futureRate(futureYr / 1e9, COSMIC[cIdx][0])
    if (futureYr <= 0 || futureYr >= FUTURE_MAX) { futureYr = THREE.MathUtils.clamp(futureYr, 0, FUTURE_MAX); if (!cPaused) { cPaused = true; renderRate() } }
    sunNow = sunState(futureYr / 1e9)
  } else sunNow = null
  if (future) { /* galaxy clock untouched */ }
  else if (!cosmicMode()) { cosmicYr = Math.abs(cosmicYr) < 1 ? 0 : cosmicYr * Math.exp(-dt * 4); cPaused = true } // home again: glide back to now
  else if (!cPaused) {
    cosmicYr += dt * COSMIC[cIdx][0]
    if (Math.abs(cosmicYr) >= COSMIC_MAX) { cosmicYr = Math.sign(cosmicYr) * COSMIC_MAX; cPaused = true; renderRate() }
  }
  G.COSMIC_YR.value = cosmicYr
  galRot.makeRotationAxis(GAL_N, -OMEGA * cosmicYr) // clockwise seen from the north galactic pole
  cosmicShift.copy(gcPos).sub(vA.copy(gcPos).applyMatrix4(galRot)) // where the Sun has been carried to
}

const _res = new THREE.Vector2()
function updateDeep() {
  if (!deepData && (camera.position.distanceTo(sun.vis) > 0.002 * LYU || isDeep(flight?.node ?? focus))) loadDeepData()
  _base.copy(sun.vis).sub(cosmicShift)
  deepRoot.matrix.makeTranslation(_base.x + gcPos.x, _base.y + gcPos.y, _base.z + gcPos.z).multiply(galRot).multiply(_m4.makeTranslation(-gcPos.x, -gcPos.y, -gcPos.z))
  extRoot.matrix.makeTranslation(_base.x, _base.y, _base.z)
  deepRoot.matrixWorldNeedsUpdate = extRoot.matrixWorldNeedsUpdate = true
  for (const [n, d] of drift) { n.phys.copy(d.p0).addScaledVector(d.v, cosmicYr); n.group.position.copy(n.phys) }
  for (const { grp, n } of extGals) grp.matrix.setPosition(n.phys)
  for (const [n, o] of orbits) {
    const th = (2 * Math.PI * (jd - J2000)) / o.P + o.ph
    n.rel.copy(o.u).multiplyScalar(Math.cos(th) * o.a).addScaledVector(o.v, Math.sin(th) * o.a)
    n.phys.copy(o.sys.phys).add(n.rel)
    n.group.position.copy(n.phys)
  }
  for (const n of deepNodes) n.vis.copy(n.phys).applyMatrix4(n.group.parent!.matrix)
  // Cross-fades: the photographed sky and fixed star dome near home, the 3D catalogue a little way out,
  // and the particle galaxy once you're far enough out to see its shape.
  const dSun = camera.position.distanceTo(sun.vis) / LYU
  const out3D = smooth(dSun, 0.02, 0.3), galA = smooth(dSun, 150, 3000)
  if (dSun > 50000 && !galLoading) loadGalaxies()
  if (galField) {
    const u = (galField.material as THREE.ShaderMaterial).uniforms
    u.fade.value = smooth(dSun, 5e4, 1.5e5) // out past the Milky Way
    u.limit.value = 10.5 + 3 * smooth(dSun, 2e8, 1.2e9) // K magnitude at full brightness: a longer exposure far out, where every galaxy is faint
  }
  skyStarFade.value = 1 - out3D
  const drifted = 1 - smooth(Math.abs(cosmicYr), 5e6, 2e7) // straight-line drift stops being meaningful after a few Myr
  if (starCloud) (starCloud.material as THREE.ShaderMaterial).uniforms.fade.value = out3D * (1 - smooth(dSun, 20000, 60000)) * drifted
  skyMat.uniforms.gain.value = 1.1 * (1 - galA)
  // deep inside the galaxy every sight line crosses thousands of star clouds: dim them, as dust does
  const inside = THREE.MathUtils.lerp(0.1, 1, smooth(camera.position.distanceTo(milkyWay.vis) / LYU, 8000, 70000))
  // close-ups of something inside the galaxy (a nebula, a black hole) shouldn't drown in the bulge behind it
  const closeUp = THREE.MathUtils.lerp(0.3, 1, smooth(camera.position.distanceTo(controls.target) / LYU, 2000, 20000))
  for (const m of milkyMats) { m.uniforms.opacity.value = 0.55 * galA * inside * closeUp * (1 - 0.85 * skyShown); m.uniforms.fadeNear.value = 1000; m.uniforms.fadeFar.value = 5000 }
  for (const m of galMats) m.uniforms.opacity.value = 0.55 * closeUp * closeUp * (replay ? 0.3 : 1) // no dust model here: dim harder around a black hole's close-up; and let a replayed outburst stand out from its galaxy
  // host markers: for browsing the neighbourhood, not while you're looking at one system
  const zoomOut = smooth(camera.position.distanceTo(controls.target) / LYU, 0.05, 2) * (focus.b.kind === 'nebula' || focus.b.kind === 'blackhole' ? 0.15 : 1)
  if (hostMarks) (hostMarks.material as THREE.ShaderMaterial).uniforms.fade.value = layers.exoplanets ? smooth(dSun, 0.05, 1) * (1 - smooth(dSun, 6000, 20000)) * zoomOut * drifted * (future ? 0 : 1) : 0
  const pictured = new Map<Node, number>()
  skyShown = 0
  for (const e of skyImgs) {
    if (!e.asked && dSun > 0.3) {
      e.asked = true
      SkyImage.load(TILE_BASE!, e.name, e.n.phys, e.n.phys.length() / LYU, LYU, e.n.b.id === 'm42' ? [0.975, 0.995] : undefined).then((img) => { e.img = img; e.n.group.add(img.group) }).catch((err) => console.warn('sky image', err))
    }
    if (!e.img) continue
    const w = e.img.meta.fov[0] * DEG * (e.n.phys.length() / LYU), d = camera.position.distanceTo(e.n.vis) / LYU
    e.img.opacity = smooth(dSun, 0.3, 30) * (1 - smooth(d, w * 40, w * 150))
    e.img.update(camera, G.PX_PER_RAD.value)
    const cover = Math.min(1, w / (2 * e.n.rVis / LYU)) // a close-up of part of a nebula leaves the rest of the 3D cloud
    pictured.set(e.n, Math.max(pictured.get(e.n) ?? 0, e.img.shown * cover))
    skyShown = Math.max(skyShown, e.img.shown)
  }
  for (const e of nebs) {
    const d = camera.position.distanceTo(e.n.vis) / LYU, s = smooth(dSun, 0.3, 30) * (1 - smooth(d, e.d.size * 150, e.d.size * 600))
    if (s > 0 && !e.neb) {
      if (e.d.id === 'm16') {
        if (d > 140 && focus !== e.n && flight?.node !== e.n) continue
        const model = pillars(LITE ? 96 : 192)
        e.neb = model
        if (focus === e.n || flight?.node === e.n) toast(LANG === 'vi' ? 'Đang tải Các Trụ Cột Sáng Tạo…' : 'Loading the Pillars of Creation…')
        model.object.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(e.n.view!, V3(), Y_UP))
        model.ready.catch(error => {
          toast(LANG === 'vi' ? 'Không tải được mô hình M16. Hãy tải lại trang để thử lại.' : 'M16 geometry failed to load. Reload the page to retry.')
          throw error
        })
      } else if (e.d.id === 'm42') { // the Hubble mosaic built into an orbitable volume (src/orion.ts)
        const model = orion()
        e.neb = model
        model.object.matrixAutoUpdate = false
        model.object.matrix.copy(pictureFrame(ORION.ra, ORION.dec, 0, ORION.fov, ORION.fov, e.n.phys.length() / LYU, LYU, e.n.phys))
        model.ready.catch(error => { console.warn('M42 volume', error); e.neb = null })
      } else e.neb = G.nebula(e.d.size, e.d.a, e.d.b, e.seed, e.d.id === 'm1' ? 'plerion' : e.d.kind === 'Supernova remnant' && e.d.id !== 'sn1987a' ? 'snr' : e.d.ring ? 'ring' : e.d.kind === 'Star cluster' ? 'cluster' : e.d.kind === 'Globular cluster' ? 'globular' : e.d.kind === 'Star cloud' ? 'starcloud' : 'cloud', e.n.phys.clone().normalize().negate().toArray())
      if (e.neb.object.matrixAutoUpdate) e.neb.object.scale.setScalar(LYU)
      if (e.d.ring) e.neb.object.quaternion.setFromUnitVectors(Z_AXIS, e.n.phys.clone().normalize().negate()) // we look down the ring's axis
      e.n.group.add(e.neb.object)
    }
    if (!e.neb) continue
    e.neb.strength.value = s * (1 - (pictured.get(e.n) ?? 0)) * (replay?.n === e.n ? smooth(replay.t / REPLAY_S, 0.75, 1) : 1) // the remnant forms after the blast
    e.neb.object.visible = s > 0
    if (s > 0) e.neb.update(camera)
  }
  G.PX_PER_RAD.value = renderer.getDrawingBufferSize(_res).y / 2 / Math.tan((camera.fov * DEG) / 2)
  G.TIME.value = realT
  for (const e of bhs) {
    const { n, bh } = e
    // a hole's spin axis stays fixed in space, like a gyroscope, while the galaxy carries it round in cosmic time
    const pq = n.group.getWorldQuaternion(qTmp)
    e.spin ??= pq.clone().multiply(bh.orient)
    bh.orient.copy(pq.invert().multiply(e.spin))
    bh.mesh.visible = camera.position.distanceTo(n.vis) < n.rVis * 2e5 && !(bh === col?.bh && cosmicYr < -1) // what-if hole: not there yet in the past
    if (bh.mesh.visible) bh.update(camera, _res)
  }
}
/** Which far-away labels to show, so the sky doesn't drown in names. */
function deepLabelVisible(n: Node) {
  if (sky) { // from the ground: the brightest named stars
    const M = namedAbs.get(n), d = camera.position.distanceTo(n.vis) / LYU
    return n.b.kind === 'stellar' && M !== undefined && M + 5 * Math.log10(d / 3.26156) - 5 < 2.1
  }
  if (n === focus || n === flight?.node) return n !== milkyWay
  const dSun = camera.position.distanceTo(sun.vis) / LYU, d = camera.position.distanceTo(n.vis) / LYU
  if (dSun < 0.05 && n.b.kind !== 'exoplanet') return false // at home the Solar System has the stage
  switch (n.b.kind) {
    case 'galaxy': return n !== milkyWay && dSun > 5000
    case 'cluster': return dSun > 5e5 // out past the Local Group
    case 'blackhole': case 'nebula': return d < 40000
    case 'stellar': { if (Math.abs(cosmicYr) > 5e6) return false; const M = namedAbs.get(n)!, m = M + 5 * Math.log10(d / 3.26156) - 5; return d < 3000 && (m < 1.8 || d < 12) }
    case 'system': return d < (NOTABLE_SYSTEMS[n.b.name] ? 400 : 60)
    case 'exoplanet': return camera.position.distanceTo(n.parent!.vis) < n.parent!.rVis * 60
  }
  return true
}

// ───────────── Simulation update ─────────────
const qPole = new THREE.Quaternion(), qTmp = new THREE.Quaternion()
const vA = V3(), vB = V3(), vC = V3(), UP = new THREE.Vector3(0, 1, 0), XAX = new THREE.Vector3(1, 0, 0)

/** Moon position relative to its parent (physical scene units) at a given JD. */
function moonRel(n: Node, t: number, out: THREE.Vector3) {
  if (n.b.id === 'moon') { const [x, y, z] = moonGeo(t); return eclToScene(x / UNIT, y / UNIT, z / UNIT, out) }
  const m = n.b.moon!
  const th = (m.L0 + (360 * (t - J2000)) / m.P) * DEG
  out.set(Math.cos(th), 0, -Math.sin(th)).multiplyScalar(m.a / UNIT)
  if (m.inc) out.applyAxisAngle(XAX, m.inc * DEG)
  const p = n.parent!.b.pole
  return p ? out.applyQuaternion(iauQuat(p[0], p[1], 0, qPole)) : out
}

const _fly = V3(), _flyP = V3()
// Telescopes around L2: daily Horizons positions (scripts/l2_data.py), straight lines between days
type Eph = { t0: number; step: number; rows: [number, number, number][] }
let ephs: Record<string, Eph> = {}
loadData('l2').then((d) => (ephs = d)).catch(() => {})
function ephAt(e: Eph | undefined, ms: number, out: THREE.Vector3) {
  const x = e ? (ms - e.t0) / e.step : -1, i = Math.floor(x)
  if (!e || x < 0 || i >= e.rows.length - 1) return false // before launch, or past the table
  const a = e.rows[i], b = e.rows[i + 1], s = x - i
  eclToScene((a[0] + (b[0] - a[0]) * s) / UNIT, (a[1] + (b[1] - a[1]) * s) / UNIT, (a[2] + (b[2] - a[2]) * s) / UNIT, out)
  return true
}
const ephOk = new Set<Node>()
// Deep-space probes (scripts/probes_data.py): segments of Horizons rows, around the Sun or centred on a planet near a flyby
// or while in orbit; the last one is the whole flight around the Sun
type ProbeSeg = { c: string; t0: number; step: number; rows: number[][]; last?: number }
const probes: Record<string, ProbeSeg[]> = {}
for (const n of nodes) if (n.b.probe) loadData(`probes/${n.b.probe}`).then((d) => { probes[n.b.probe!] = d; buildTrail(n) }).catch(() => {})
const segEnd = (s: ProbeSeg) => s.last ?? s.t0 + (s.rows.length - 1) * s.step
/** The probe's flight so far as an orbit line, fading back towards launch. */
function buildTrail(n: Node) {
  const s = probes[n.b.probe!].at(-1)!
  const pos = new Float32Array(s.rows.length * 3), phase = Float32Array.from(s.rows, (_, i) => i / s.rows.length)
  s.rows.forEach((r, i) => eclToScene(r[0] / UNIT, r[1] / UNIT, r[2] / UNIT, vA).toArray(pos, i * 3))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('phase', new THREE.BufferAttribute(phase, 1))
  n.orbit = new THREE.Line(g, orbitMaterial(ORBIT_COLOR.probe, 0.4, true))
  n.orbit.frustumCulled = false
  n.orbitPhase = () => {
    const k = THREE.MathUtils.clamp((simMs - s.t0) / s.step, 0, s.rows.length - 1)
    g.setDrawRange(0, Math.ceil(k) + 1) // only the path flown so far
    return k / s.rows.length
  }
  orbitGroup.add(n.orbit)
}
/** Heliocentric position (km): the finest Sun-centred segment covering ms. */
function probeHelio(n: Node, ms: number) {
  for (const s of probes[n.b.probe!] ?? []) if (s.c === 'sun') { const p = tableAt(s, GM.sun, ms); if (p) return p }
  return null
}
const BLEND = 2 * 864e5 // eased from the heliocentric path into a planet-centred one over two days (at most)
/** Near a planet: position relative to it (km) from the finest segment, how much to trust it over the heliocentric
 *  path (1 wherever any segment around that planet covers, not blended where the flight itself ends), and the planet. */
function probeFly(n: Node, ms: number) {
  const segs = probes[n.b.probe!] ?? [], end = segs.length ? segEnd(segs.at(-1)!) : 0
  let best: { p: number[]; w: number; c: Node } | null = null
  for (const s of segs) {
    if (s.c === 'sun' || (best && best.c.b.id !== s.c)) continue
    const p = tableAt(s, GM[s.c], ms)
    if (!p) continue
    const bl = Math.min(BLEND, (segEnd(s) - s.t0) / 4) // short windows ease in faster
    const w = Math.min(1, (ms - s.t0) / bl, segEnd(s) >= end - segs.at(-1)!.step ? 1 : (segEnd(s) - ms) / bl)
    if (!best) best = { p, w, c: byId.get(s.c)! }
    else best.w = Math.max(best.w, w)
  }
  return best
}
function updateBodies() {
  const d = jd - J2000
  for (const n of nodes) {
    const b = n.b
    if (b.kind === 'star') n.phys.set(0, 0, 0)
    else if (b.el) { const [x, y, z] = planetPos(b.el, jd); eclToScene(x * AU_U, y * AU_U, z * AU_U, n.phys) }
    else if (b.small) { const [x, y, z] = smallBodyPos(smallEl(b, simMs), jd); eclToScene(x * AU_U, y * AU_U, z * AU_U, n.phys) }
    else if (b.kind === 'moon') moonRel(n, jd, n.rel)
    else if (n.sat) { const [x, y, z] = eqToEcl(n.sat.pos[0] / UNIT, n.sat.pos[1] / UNIT, n.sat.pos[2] / UNIT); n.rel.set(x, z, -y) }
    else if (b.eph) { if (ephAt(ephs[b.eph], simMs, n.rel)) ephOk.add(n); else ephOk.delete(n) }
    else if (b.probe) {
      const p = probeHelio(n, simMs)
      if (p) { eclToScene(p[0] / UNIT, p[1] / UNIT, p[2] / UNIT, n.phys); ephOk.add(n) } else ephOk.delete(n) // before launch or past the table
    }

    if (n.parent) {
      n.phys.copy(n.parent.phys).add(n.rel)
      n.vis.copy(n.rel).multiplyScalar(moonScale()).add(n.parent.vis)
    } else visOf(n.phys, n.vis).add(galOffset)
    const fly = b.flyby ? flybyGeo(b.flyby, simMs) : b.probe ? probeFly(n, simMs) : null
    if (fly) {
      const c: Node = 'c' in fly ? (fly.c as Node) : earth
      // the close pass: from Horizons, and placed like a moon so it clears the (enlarged) globe; eased in from the orbit
      const rel = eclToScene(fly.p[0] / UNIT, fly.p[1] / UNIT, fly.p[2] / UNIT, _fly)
      n.phys.lerp(_flyP.copy(c.phys).add(rel), fly.w)
      n.vis.lerp(_flyP.copy(rel).multiplyScalar(moonScale()).add(c.vis), fly.w)
    }
    n.rVis = (b.radius / UNIT) * (b.kind === 'star' ? sunScale(sc.sun) : sc.body)
    n.group.position.copy(n.vis)
    n.shown = layerOn(n) && (!n.b.norad || !!n.sat) && (!(n.b.eph || n.b.probe) || ephOk.has(n)) && !swallowed(n)
    n.group.visible = n.shown

    if (n.sat && n.b.model) updateSpacecraft(n)
    else if ((n.b.eph || n.b.probe) && n.b.model && n.shown) { // no orbital velocity to fly along: telescopes at L2 face the Sun (JWST's sunshield always does), probes point their dish home (Parker and Solar Orbiter point their heat shields at the Sun)
      if (n.model === undefined && (n === focus || flight?.node === n || camera.position.distanceTo(n.vis) < n.rVis * 3000)) loadModel(n) // only once it's close enough to see
      if (n.model) { n.model.lookAt(n.b.probe && !['parker', 'solarorbiter'].includes(n.b.id) ? earth.vis : sun.vis); n.model.scale.setScalar(n.model.userData.fit * sc.body) }
    }
    const mesh = n.mesh
    if (!mesh) continue
    mesh.scale.set(n.rVis, n.rVis * (1 - (b.flat ?? 0)), n.rVis)
    if (b.id === 'earth') {
      const gmst = 280.46061837 + 360.98564736629 * d
      iauQuat(0, 90, gmst - 90, mesh.quaternion)
    } else if (b.kind === 'moon' && n.parent) {
      // Tidally locked: prime meridian faces the planet, pole along the planet's pole.
      vA.copy(n.parent.vis).sub(n.vis).normalize()
      const pp = n.parent.b.pole
      vB.copy(UP)
      if (pp) vB.applyQuaternion(iauQuat(pp[0], pp[1], 0, qTmp))
      vC.crossVectors(vA, vB).normalize()
      vB.crossVectors(vC, vA)
      mesh.quaternion.setFromRotationMatrix(mBasis.makeBasis(vA, vB, vC))
    } else if (b.pole) iauQuat(b.pole[0], b.pole[1], b.pole[2] + b.pole[3] * d, mesh.quaternion)
    else mesh.rotation.y = d * 2.5
  }
}

const tailLength = (c: Comet) => 22 * Math.pow(c.activity, 0.8)
function updateComets(realT: number) {
  for (const n of nodes) {
    const c = n.comet
    if (!c || !n.shown) continue
    const r = n.phys.length() / AU_U
    c.activity = THREE.MathUtils.clamp(1.3 / (r * r) - 0.1, 0, 4)
    const on = c.activity > 0.001
    c.coma.visible = c.ion.visible = c.dust.visible = on
    if (!on) continue
    const [x, y, z] = smallBodyPos(n.b.small!, jd + 1)
    const vel = eclToScene(x * AU_U, y * AU_U, z * AU_U, vB).sub(n.phys).normalize()
    const anti = vA.copy(n.phys).normalize()
    const toCam = vC.copy(camera.position).sub(n.vis).normalize()
    const L = tailLength(c)
    // Ion tail: straight out from the Sun. Dust tail: lags behind the orbit and curves away from the ion tail.
    setTail(c.ion, anti, L, L * 0.006, toCam, L * 0.06)
    const lag = vel.clone().addScaledVector(anti, -vel.dot(anti)).normalize().negate()
    setTail(c.dust, anti.clone().addScaledVector(lag, 0.2).normalize(), L * 0.75, L * 0.01, toCam, L * 0.13, lag, 0.28)
    const coma = Math.max(0.25 * c.activity, n.rVis * 40)
    c.coma.scale.setScalar(coma)
    c.coma.quaternion.copy(camera.quaternion)
    const s = Math.min(1, Math.sqrt(c.activity)) * 1.2
    for (const m of [c.coma, c.ion, c.dust]) { const u = (m.material as THREE.ShaderMaterial).uniforms; u.strength.value = s; u.time.value = realT }
  }
}

function updateOrbits() {
  const show = layers.orbits
  orbitGroup.visible = show
  if (!show) return
  const ms = moonScale()
  const close = (focus !== sun && !flight && camera.position.distanceTo(focus.vis) < focus.rVis * 40) || galT0 !== null ? 0.3 : 1
  for (const n of nodes) {
    const o = n.orbit
    if (!o) continue
    const m = o.material as THREE.ShaderMaterial
    m.uniforms.uDist.value.set(sc.k, sc.x)
    m.uniforms.opacity.value = (n.b.kind === 'planet' ? 0.55 : 0.4) * (n === focus || n.parent === focus ? 1.25 : close)
    if (n.b.kind === 'moon') {
      // Show a moon's recent path only when its planet system is in view.
      const p = n.parent!
      const near = camera.position.distanceTo(p.vis) < Math.max(n.rel.length() * ms * 8, p.rVis * 60) || focus === p || focus === n
      o.visible = n.shown && near
      if (!o.visible) continue
      o.position.copy(p.vis).sub(galOffset) // orbitGroup already carries galOffset
      const P = n.b.id === 'moon' ? 27.32 : Math.abs(n.b.moon!.P)
      const pos = o.geometry.getAttribute('position') as THREE.BufferAttribute
      for (let i = 0; i < MOON_N; i++) {
        moonRel(n, jd - P * 0.97 * (1 - i / (MOON_N - 1)), vA).multiplyScalar(ms)
        pos.setXYZ(i, vA.x, vA.y, vA.z)
      }
      pos.needsUpdate = true
    } else {
      o.visible = !moonSystem && n.shown && (!n.b.probe || pathsOn.has(n.b.id))
      m.uniforms.uPhase.value = n.orbitPhase!()
    }
  }
  if (Math.abs(jd - orbitJd) > 3650) { orbitJd = jd; for (const n of nodes) if (n.b.el || n.b.small) buildOrbit(n) }
}

// Resolve small natural bodies without moving their centres, changing physical radii or allocating proxy meshes.
function updateBodyPresentation() {
  const f = innerHeight / (2 * Math.tan(camera.fov * DEG / 2))
  const enabled = !sky && !future && scTarget !== SCALES.real && camera.position.distanceTo(sun.vis) < 3e5
  for (const n of nodes) {
    if (!n.mesh) continue
    if (n.b.kind === 'moon' && n.parent) {
      const local = !!sky || focus === n || focus === n.parent || flight?.node === n || flight?.node === n.parent || camera.position.distanceTo(n.parent.vis) < n.parent.rVis * 60
      n.group.visible = n.shown && local
      if (n.orbit) n.orbit.visible &&= n.group.visible
    }
    const pixels = enabled ? n === sun ? 18 : n.b.kind === 'planet' ? 10 + 5 * Math.sqrt(n.b.radius / 71492) : n.b.kind === 'dwarf' ? 9 : n.b.kind === 'moon' ? 6 : 0 : 0
    const depth = -vA.copy(n.vis).applyMatrix4(camera.matrixWorldInverse).z
    const cap = n.parent ? n.vis.distanceTo(n.parent.vis) * .12 : Infinity
    n.rDraw = presentationRadius(n.rVis, depth, f, pixels, cap)
    n.mesh.scale.set(n.rDraw, n.rDraw * (1 - (n.b.flat ?? 0)), n.rDraw)
  }
}

// Per-frame shader inputs: Sun in view space, eclipse casters, object-space camera/Sun.
const inv = new THREE.Matrix4()
function updateUniforms(realT: number, dt: number) {
  const view = camera.matrixWorldInverse
  const dist = camera.position.distanceTo(sun.vis)
  const solarPixels = innerHeight / (2 * Math.tan(camera.fov * DEG / 2)) * sun.rVis / Math.sqrt(Math.max(dist * dist - sun.rVis * sun.rVis, sun.rVis * sun.rVis * .002))
  solarEffects.update(solarPixels, sunNow?.R ?? 1, dt, !paused && !reduceMotion.matches, camera.position)
  const sunV = vA.copy(sun.vis).applyMatrix4(view)
  for (const n of nodes) {
    if (!n.mat || !n.group.visible) continue
    const u = n.mat.uniforms
    if (n.b.kind === 'star') { if (n !== sun) u.time.value = reduceMotion.matches ? 0 : realT; continue }
    const weather = planetExplorer.weather(n.b.id)
    if (u.eventCloud && weather) {
      u.eventCloud.value = weather.clouds; u.eventDust.value = weather.dust; u.eventVortex.value = weather.vortex
      u.eventWind.value = weather.wind; u.eventFlash.value = weather.flash
    }
    u.sunV.value.copy(sunV)
    u.sunAng.value = Math.asin(Math.min(1, R_SUN / Math.max(n.phys.length() * UNIT, R_SUN * 1.01)))
    let k = 0
    // Enlarged overview globes are illustrative and must not manufacture eclipses.
    for (const o of n.occ) if (o.group.visible && k < 4 && (n.rDraw ?? n.rVis) <= n.rVis * 1.001 && (o.rDraw ?? o.rVis) <= o.rVis * 1.001) u.occ.value[k++].set(o.vis.x, o.vis.y, o.vis.z, 1).applyMatrix4(view).setW(o.rVis)
    u.nOcc.value = k
    if (n.mesh) {
      n.mesh.updateMatrixWorld()
      inv.copy(n.mesh.matrixWorld).invert()
      const sunObj = vB.copy(sun.vis).applyMatrix4(inv).normalize()
      const camObj = vC.copy(camera.position).applyMatrix4(inv)
      u.seasonSunObj.value.copy(sunObj)
      if (planetInspection?.node === n) {
        sunObj.copy(planetInspection.light)
        u.sunV.value.copy(sunObj).applyQuaternion(n.mesh.quaternion).multiplyScalar(n.rVis * 100).add(n.vis).applyMatrix4(view)
        u.nOcc.value = 0
      }
      u.sunObj.value.copy(sunObj)
      for (const m of n.objMats) {
        const mu = m.uniforms
        if (mu.eventCloud) for (const field of ['eventCloud', 'eventDust', 'eventVortex', 'eventWind', 'eventFlash']) mu[field].value = u[field].value
        if (mu.sunObj) mu.sunObj.value.copy(sunObj)
        if (mu.camObj) mu.camObj.value.copy(camObj)
        if (mu.inside) { // camera inside the air: march from the camera, draw the shell's inner faces
          const inside = camObj.length() < mu.Ra.value
          mu.inside.value = inside ? 1 : 0
          m.side = inside ? THREE.BackSide : THREE.FrontSide
        }
        if (mu.sunV) { // clouds share the surface lighting inputs
          mu.sunV.value.copy(u.sunV.value); mu.sunAng.value = u.sunAng.value; mu.nOcc.value = u.nOcc.value
          if (mu.seasonSunObj) mu.seasonSunObj.value.copy(u.seasonSunObj.value)
          for (let i = 0; i < 4; i++) mu.occ.value[i].copy(u.occ.value[i])
        }
      }
    }
  }
  // Sun glow: at least a few degrees wide so the Sun reads as a blazing star from Neptune.
  const drawnSun = sun.rDraw ?? sun.rVis
  const half = Math.max(drawnSun * 16, dist * 0.06)
  glow.scale.set(half, half, 1)
  glow.quaternion.copy(camera.quaternion)
  glowMat.uniforms.uSize.value = half / drawnSun
  const solarPole = vB.set(0, 1, 0).applyQuaternion(sun.mesh!.quaternion).transformDirection(view)
  glowMat.uniforms.pole.value.set(solarPole.x, solarPole.y)

  const bm = belt.material as THREE.ShaderMaterial
  bm.uniforms.uDist.value.set(sc.k, sc.x)
  bm.uniforms.days.value = jd - J2000
  gridGroup.children.forEach((c) => ((c as THREE.Line).material as THREE.ShaderMaterial).uniforms.uDist.value.set(sc.k, sc.x))

  for (const g of [belt, gridGroup, orbitGroup]) g.position.copy(galOffset)
  satRoot.position.copy(earth.vis)
  satRoot.scale.setScalar(moonScale())

  // Spacecraft lighting: sunlight along Sun→Earth, cut off inside Earth's shadow (≈35 min of every ISS orbit).
  sunLight.position.copy(sun.vis)
  sunLight.intensity = 3.2 * sunGlow()
  sunLight.target.position.copy(earth.vis)
  const craft = focus.model ? focus : nodes.find((m) => m.model)
  if (craft) {
    const L = vA.subVectors(sun.vis, earth.vis).normalize(), d = vB.subVectors(craft.vis, earth.vis)
    const along = d.dot(L)
    const perp = d.addScaledVector(L, -along).length()
    sunLight.intensity *= along > 0 ? 1 : THREE.MathUtils.smoothstep(perp, earth.rVis * 0.99, earth.rVis * 1.02)
  }
}

// Seasonal Earth: NASA Blue Marble Next Generation, one cloud-free mosaic per month (snow, ice and
// vegetation change), cross-faded by date. 2K at start, full 5400 px once the camera gets close.
let earthTier = 0 // 0 = 256 px preview, 1 = 2K (Earth on screen), 2 = 5400 px (close up)
const monthTex = new Map<string, THREE.Texture | null>() // null while loading
const hdOK = renderer.capabilities.maxTextureSize >= 5400
function earthMonth(m: number) {
  const id = String(m + 1).padStart(2, '0')
  const keys = [earthTier >= 2 && hdOK ? id : '', earthTier >= 1 ? id + '_2k' : '', id + '_sm'].filter(Boolean)
  for (const key of keys) {
    if (monthTex.has(key)) continue
    monthTex.set(key, null)
    const t: THREE.Texture = (key.endsWith('_sm') ? loader : lazyLoader).load(`textures/earth/${key}.webp`, () => monthTex.set(key, t))
    setupTex(t, true)
  }
  for (const key of keys) if (monthTex.get(key)) return monthTex.get(key)!
  return null
}
function updateEarthSeason() {
  const d = new Date(simMs)
  const days = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  const p = d.getUTCMonth() + (d.getUTCDate() - 1 + d.getUTCHours() / 24) / days - 0.5 // mosaics are mid-month
  const a = (Math.floor(p) + 12) % 12, f = p - Math.floor(p)
  const ta = earthMonth(a), tb = earthMonth((a + 1) % 12), u = earth.mat!.uniforms
  if (ta && tb) { u.map.value = ta; u.map2.value = tb; u.mapMix.value = f }
  else if (ta || tb) { u.map.value = u.map2.value = ta ?? tb; u.mapMix.value = 0 }
}
updateEarthSeason()

function setEarthClouds(t: THREE.Texture) {
  staticClouds = t // applied by updateClouds() unless live clouds are in use
}
function maybeLoadEarthHD() {
  if (METERED || earthTier >= 2 || camera.position.distanceTo(earth.vis) > earth.rVis * 14) return
  earthTier = 2
  full('8k_earth_nightmap.webp').then((t) => (earth.mat!.uniforms.nightMap.value = t))
  full('8k_earth_clouds.webp', false).then(setEarthClouds)
}

// Progressive textures: every body starts with a 128×64 preview; its full map loads the first time
// it covers more than a few pixels on screen (or is flown to). Keeps the first load around 2 MB.
function upgrade(n: Node) {
  if (n.hiRes || !n.mat) return
  n.hiRes = true
  if (n === earth) {
    earthTier = Math.max(earthTier, 1)
    const u = earth.mat!.uniforms
    full('2k_earth_nightmap.webp').then((t) => { if (earthTier < 2) u.nightMap.value = t })
    full('earth_specular.webp', false).then((t) => (u.specMap.value = t))
    full('earth_normal.webp', false).then((t) => (u.normalMap.value = t))
    full('2k_earth_clouds.webp', false).then((t) => { if (earthTier < 2) setEarthClouds(t) })
    loadLiveClouds()
    return
  }
  if (n === sun) loadLiveSun()
  const src = TILE_SOURCES[n.b.id]
  if (src?.dem && src.dem.kind !== 'terrarium') globalHeights(src.dem).then((g) => {
    // Relief shading at planet scale (Vesta/Ceres already carry their big relief in the mesh shape).
    n.mat!.uniforms.normalMap.value = demNormalMap(g, src.radiusM, src.shape ? 0.7 : n.b.id === 'moon' ? 4 : 2.5)
    if (src.shape) { // small worlds aren't spheres: give Vesta and Ceres their measured shape
      const geo = shapeGeometry(g, src.radiusM)
      if (n.mesh!.geometry === n.baseGeo) n.mesh!.geometry = geo
      n.baseGeo = geo
    }
    n.groundGeo = shapeGeometry(g, src.radiusM, src.radiusM * 0.004)
  }).catch(() => {})
  const file = n.b.kind === 'comet' ? '2k_moon.webp' : n.b.tex
  if (file) full(file).then(texture => detailMaps.setBase(n.b.id, n.mat!.uniforms.map, texture))
}

// ───────────── Surface detail: streamed tiles ─────────────
for (const [id, src] of Object.entries(TILE_SOURCES)) {
  const n = byId.get(id)!
  n.tiles = new TileLayer(src, n.mat!)
  n.baseGeo = n.mesh!.geometry
  n.mesh!.add(n.tiles.group)
}
const _camObj = V3(), _inv = new THREE.Matrix4()
function updateTiles(dt: number) {
  if (LITE) return
  const pxPerRad = innerHeight / 2 / Math.tan((camera.fov * DEG) / 2)
  let credit = ''
  for (const n of nodes) {
    if (!n.tiles) continue
    const distance = camera.position.distanceTo(n.vis) / n.rVis
    // Landmark overviews use one coherent atlas map. Different terrain mosaics begin only on close approach.
    const atlasOverview = planetInspection?.node === n && distance > 1.12
    const near = n.group.visible && distance < 4 && !atlasOverview && !(sky && n === earth)
    if (!near) { n.tiles.hide(); if (innerSphere[n.b.id]) n.mesh!.geometry = n.baseGeo!; continue }
    _camObj.copy(camera.position).applyMatrix4(_inv.copy(n.mesh!.matrixWorld).invert())
    n.tiles.baseWidth = (n.mat!.uniforms.map?.value?.image as { width?: number } | undefined)?.width ?? 0
    n.tiles.update(_camObj, camera, n.mesh!, pxPerRad, dt)
    const inner = innerSphere[n.b.id]
    if (inner) n.mesh!.geometry = n.tiles.drawnCount ? n.groundGeo ?? inner : n.baseGeo!
    credit = TILE_SOURCES[n.b.id].credit
  }
  for (const e of skyImgs) if (!credit && e.img && e.img.shown > 0.3) credit = `${e.img.meta.title} · ${e.img.meta.credit} (CC BY 4.0)`
  const el = $('tile-credit')
  if (el.textContent !== credit) el.textContent = credit
}

// ───────────── Real time: clouds and the Sun's face ─────────────
// Clouds: infrared composite from EUMETSAT/NOAA geostationary satellites, refreshed every 3 h
// (clouds.matteason.co.uk). Used while the simulated time is within 12 h of now.
let liveClouds: THREE.Texture | null = null
let staticClouds: THREE.Texture | null = null
let liveCloudsAt = 0
function loadLiveClouds() {
  if (METERED) return
  new THREE.TextureLoader().load(`https://clouds.matteason.co.uk/images/2048x1024/clouds.jpg?t=${Math.floor(Date.now() / 3 / 3600e3)}`, (t) => {
    liveClouds?.dispose()
    liveClouds = setupTex(t, false)
    liveCloudsAt = Date.now()
  }, undefined, () => {}) // offline: keep the climatological cloud map
}
function updateClouds() {
  const u = earth.mat!.uniforms
  const alt = camera.position.distanceTo(earth.vis) / earth.rVis - 1
  u.cloudFade.value = THREE.MathUtils.smoothstep(alt, 0.008, 0.05) // gone below ~50 km
  const want = liveClouds && Math.abs(simMs - Date.now()) < 12 * 3600e3 ? liveClouds : staticClouds
  if (!want || u.cloudMap.value === want) return
  u.cloudMap.value = earth.objMats[0].uniforms.map.value = want
  u.cloudCurve.value.set(...(want === liveClouds ? [0.36, 0.82] : [0.08, 0.9]))
}
setInterval(() => { if (liveClouds) loadLiveClouds() }, 3 * 3600e3)

// The Sun: latest SDO/HMI white-light image (512 px, ~30 KB, every ~15 min) from NOAA SWPC, mapped onto the
// hemisphere that faced Earth when it was taken; it rotates away with the Sun and fades after ~10 days.
let liveSunJD = 0
let liveSunDate = ''
async function loadLiveSun() {
  try {
    const S = 'https://services.swpc.noaa.gov'
    const list: { url: string }[] = await (await fetch(`${S}/products/animations/sdo-hmii.json`)).json()
    for (const { url } of list.slice(-4).reverse()) { // the newest entry is sometimes listed before it is published
      const m = url.match(/(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})_/)
      if (!m) continue
      const t = await new THREE.TextureLoader().loadAsync(S + url).catch(() => null)
      if (!t) continue
      const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`
      const jdImg = toJD(Date.parse(iso))
      // Observer frame at image time, in the Sun's body-fixed frame. Image: solar north up, west to the right.
      const e = planetPos(earth.b.el!, jdImg)
      const toEarth = eclToScene(e[0], e[1], e[2]).normalize()
      const p = sun.b.pole!
      const lz = toEarth.applyQuaternion(iauQuat(p[0], p[1], p[2] + p[3] * (jdImg - J2000)).invert())
      const ly = V3().set(0, 1, 0).addScaledVector(lz, -lz.y).normalize()
      const u = sun.mat!.uniforms
      u.liveMap.value = t
      u.lx.value.crossVectors(ly, lz); u.ly.value.copy(ly); u.lz.value.copy(lz)
      u.liveR.value = ((229.5 / 256) * 1.0035) / Math.hypot(...e) // disk radius measured on these frames at 1.0035 AU
      liveSunJD = jdImg
      liveSunDate = iso.slice(0, 16).replace('T', ' ') + ' UTC'
      return
    }
  } catch { /* offline: procedural sunspots only */ }
}

// ───────────── Camera: focus & fly-to ─────────────
let focus: Node = sun
let moonSystem: Node | null = null
let lastFocusVis = V3(), lastFocusR = 0
const lastFocusQ = new THREE.Quaternion()
let lastQNode: Node | null = null
interface Flight { node: Node; t: number; dur: number; from: THREE.Vector3; d0: number; d1: number; q: THREE.Quaternion; dir0: THREE.Vector3; hop: number; done?: () => void; local?: THREE.Vector3 }
let flight: Flight | null = null
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function viewDistance(n: Node) {
  if (n === sun) return n.rVis * 5.5
  if (n.b.id === 'm16') return n.rVis * 7.8
  if (n.b.kind === 'star' || n.b.kind === 'stellar') return n.rVis * 7
  if (n.b.kind === 'galaxy') return n.rVis * (n === milkyWay ? 2.3 : 3)
  if (n.b.kind === 'cluster') return n.rVis * 3
  if (n.b.kind === 'nebula') return n.rVis * 3.5
  if (n.b.kind === 'system') return n.rVis * 2.6
  if (n.b.kind === 'blackhole') return n.rVis * 18
  if (n.b.kind === 'satellite') return n.b.model ? n.rVis * 4.5 : (1500 / UNIT) * moonScale()
  if (n.b.kind === 'comet') return n.comet!.activity > 0.05 ? tailLength(n.comet!) * 1.6 : Math.max(n.rVis * 400, 0.02)
  return n.rVis * (n.b.rings ? 7 : 4.2)
}
/** local: arrival direction fixed to the body's surface (tracked while the planet spins during the flight). */
function flyTo(n: Node, dist?: number, dir?: THREE.Vector3, done?: () => void, local?: THREE.Vector3) {
  moonSystem = null
  planetInspection = null; $('planet-detail-card').hidden = true; document.body.classList.remove('planet-inspecting')
  if (sky) exitSky()
  // The address bar tracks the destination, so a reload or a shared link comes back here.
  if ($('landing').classList.contains('gone')) history.replaceState(null, '', n === sun ? location.pathname + location.search : '#' + encodeURIComponent(n.b.id))
  if ($('landing').classList.contains('gone')) atlasHome.remember(n.b.id, tv(n.b.name))
  if (n.layer !== 'core' && !layers[n.layer]) setLayer(n.layer, true)
  if (future && isDeep(n)) exitFuture()
  if (n.b.norad && !n.sat) {
    ensureSatGroups().then(() => { if (!n.sat) return; updateSats(); updateBodies(); flyTo(n, dist, dir, done) })
    return
  }
  fovGoal = n.b.id === 'm16' ? 18 : FOV
  const off = V3().subVectors(camera.position, controls.target)
  const d0 = off.length(), dir0 = off.normalize()
  const d1 = dist ?? viewDistance(n)
  let dir1 = dir ?? n.view
  if (!dir1) {
    // Arrive at a three-quarter lit angle: mostly day side, terminator in view.
    const toSun = V3().subVectors(sun.vis, n.vis).normalize()
    if (n === sun || toSun.lengthSq() === 0) dir1 = dir0.clone()
    else {
      const side = V3().crossVectors(UP, toSun).normalize()
      dir1 = toSun.multiplyScalar(0.72).addScaledVector(side, 0.6).addScaledVector(UP, 0.28).normalize()
      if (n.b.probe) { // side on, with the Sun, or the planet it's passing, in the frame behind it
        const c = probeFly(n, simMs)?.c
        dir1 = c ? V3().subVectors(n.vis, c.vis).normalize().multiplyScalar(0.5).addScaledVector(side, 0.8).addScaledVector(UP, 0.2).normalize()
          : V3().subVectors(sun.vis, n.vis).normalize().multiplyScalar(0.25).addScaledVector(side, 0.95).addScaledVector(UP, 0.2).normalize()
      }
      if (n.parent === earth && n.b.kind === 'satellite') dir1 = V3().subVectors(n.vis, earth.vis).normalize().multiplyScalar(0.45).addScaledVector(side, 0.8).addScaledVector(UP, 0.2).normalize()
    }
  }
  const travel = controls.target.distanceTo(n.vis)
  const hop = Math.max(0, Math.log(travel / Math.max(d0, d1))) * 0.55
  flight = {
    node: n, t: 0, dur: THREE.MathUtils.clamp(1.6 + 0.45 * Math.log10(1 + travel / Math.min(d0, d1)), 1.8, 5.5),
    from: controls.target.clone(), d0, d1, dir0, q: new THREE.Quaternion().setFromUnitVectors(dir0, dir1), hop, done, local,
  }
  leaveGround()
  zoomGoal = null
  upgrade(n)
  buildDeep(n)
  select(n)
}
const qI = new THREE.Quaternion()
// Normal view is 45°; an event can narrow it like a telescope once the camera arrives (reset by the next flight).
const FOV = camera.fov
let fovGoal = FOV
let galCameraJD = jd
function updateCamera(dt: number) {
  const galDays = jd - galCameraJD
  galCameraJD = jd
  if (sky) return updateSky()
  if (camera.fov !== fovGoal) {
    camera.fov = Math.abs(camera.fov - fovGoal) < 0.01 ? fovGoal : camera.fov + (fovGoal - camera.fov) * Math.min(1, dt * 2.5)
    camera.updateProjectionMatrix()
  }
  if (flight) {
    const f = flight
    f.t = Math.min(1, f.t + dt / f.dur)
    const e = ease(f.t)
    if (f.local && f.node.mesh) f.q.setFromUnitVectors(f.dir0, vB.copy(f.local).applyQuaternion(f.node.mesh.quaternion))
    controls.target.lerpVectors(f.from, f.node.vis, e)
    const dist = Math.exp(THREE.MathUtils.lerp(Math.log(f.d0), Math.log(f.d1), e) + f.hop * Math.sin(Math.PI * e))
    const dir = vA.copy(f.dir0).applyQuaternion(qTmp.copy(qI).slerp(f.q, e))
    camera.position.copy(controls.target).addScaledVector(dir, dist)
    if (f.t >= 1) { flight = null; focus = f.node; f.done?.() }
  } else {
    // Follow the focused body (camera and pivot relative to its centre); keep framing when the scale mode changes.
    // Not when the Sun itself grows or shrinks in its future: the camera would be flung out and then sucked into the white dwarf.
    const rel = vA.subVectors(camera.position, lastFocusVis), piv = vC.subVectors(controls.target, lastFocusVis)
    if (lastFocusR > 0 && focus.rVis > 0 && !(sunNow && focus === sun)) { rel.multiplyScalar(focus.rVis / lastFocusR); piv.multiplyScalar(focus.rVis / lastFocusR) }
    // Close to the ground, ride along with the planet's spin so the place under you stays put.
    if (focus.mesh && lastQNode !== focus) { lastFocusQ.copy(focus.mesh.quaternion); lastQNode = focus }
    if (focus.mesh && rel.length() < focus.rVis * 1.3) {
      qTmp.copy(focus.mesh.quaternion).multiply(lastFocusQ.invert())
      rel.applyQuaternion(qTmp); piv.applyQuaternion(qTmp)
    }
    if (focus.mesh) lastFocusQ.copy(focus.mesh.quaternion)
    controls.target.copy(focus.vis).add(piv)
    camera.position.copy(focus.vis).add(rel)
    // Let the system advance across a local Galactic frame, then follow gently near the view's edge.
    // A close-up or another selected body still follows its target normally.
    if (galT0 !== null && focus === sun && rel.length() > 200) {
      const span = rel.length() * .3, lag = controls.target.distanceTo(sun.vis)
      const fixed = 1 - THREE.MathUtils.smoothstep(lag, span * .65, span)
      vB.copy(GAL_V).multiplyScalar(inertialDays(galDays, GAL_V.length(), span) * fixed)
      camera.position.sub(vB); controls.target.sub(vB)
    }
  }
  updateGroundMode()
  lastFocusVis.copy(focus.vis)
  lastFocusR = focus.rVis
  const a = focus.b.atmo ? focus.b.atmo.height / focus.b.radius : 0
  const k = focus.b.kind
  controls.minDistance = flight ? 1e-9 : k === 'satellite' ? focus.rVis * 1.3 : k === 'comet' ? focus.rVis * 3
    : k === 'galaxy' || k === 'nebula' || k === 'system' ? focus.rVis * 0.02 : k === 'blackhole' ? focus.rVis * 2.2
    : focus.tiles ? focus.rVis * (1 + focus.tiles.minAltitude(innerWidth)) : focus.rVis * (1 + a) * 1.06
  // Near the ground, turn the globe by what's under the cursor rather than by a fixed angle.
  const alt = camera.position.distanceTo(focus.vis) / Math.max(focus.rVis, 1e-12) - 1
  controls.rotateSpeed = ground ? 0.4 : 0.5 * THREE.MathUtils.clamp(alt * 1.4, 0.0005, 1)
  controls.zoomSpeed = camera.position.distanceTo(controls.target) > 1e6 ? 3.5 : 1.1 // light years take fewer wheel turns
  if (ground) controls.minDistance = focus.rVis * focus.tiles!.minAltitude(innerWidth) * 0.6
  controls.maxDistance = Math.max(2e12, (flight?.node ?? focus).b.kind === 'cluster' ? (flight?.node ?? focus).rVis * 8 : 0) // superclusters are framed from tens of millions of ly out
  applyZoomGoal(dt)
  controls.update()
  if (ground) { // never below the highest peak around: keep a floor above the reference sphere
    const floor = focus.rVis * (1 + Math.max(focus.tiles!.minAltitude(innerWidth) * 0.4, (TILE_SOURCES[focus.b.id].peak * 1.1) / TILE_SOURCES[focus.b.id].radiusM))
    const r = vA.subVectors(camera.position, focus.vis)
    if (r.length() < floor) camera.position.copy(focus.vis).addScaledVector(r.normalize(), floor)
  }
  // Near plane tracks the zoom so a 100 m station can be framed without clipping (log depth handles the range).
  const near = THREE.MathUtils.clamp(camera.position.distanceTo(controls.target) * 1e-3, 1e-11, 1e-7)
  if (Math.abs(near - camera.near) > near * 0.2) { camera.near = near; camera.updateProjectionMatrix() }
  camera.updateMatrixWorld()
}
// Ground mode: close to a body with terrain, the camera orbits a point on the surface instead of the centre,
// so you can tilt towards the horizon and see mountains and crater walls in 3D (Google-Earth style).
let ground = false
let pendingTilt = 0 // degrees from straight down, applied once ground mode engages after a fly-to
let manualTilt = false // the user has tilted by hand: stop auto-tilting until ground mode is left
let groundHintShown = false
const WORLD_UP = new THREE.Vector3(0, 1, 0)
function setUp(up: THREE.Vector3) {
  camera.up.copy(up)
  const c = controls as unknown as { _quat: THREE.Quaternion; _quatInverse: THREE.Quaternion } // OrbitControls caches camera.up
  c._quat.setFromUnitVectors(up, WORLD_UP)
  c._quatInverse.copy(c._quat).invert()
}
function leaveGround() {
  if (!ground) return
  ground = false
  // Straighten up over the spot being looked at, so re-entering ground mode lands on the same place.
  const d = camera.position.distanceTo(focus.vis)
  camera.position.copy(focus.vis).addScaledVector(V3().subVectors(controls.target, focus.vis).normalize(), d)
  controls.target.copy(focus.vis)
  setUp(WORLD_UP)
  controls.maxPolarAngle = Math.PI
  controls.screenSpacePanning = true
}
function updateGroundMode() {
  if (sky) return
  const terrain = !flight && focus.tiles?.hasTerrain
  const alt = camera.position.distanceTo(focus.vis) / Math.max(focus.rVis, 1e-12) - 1
  const enter = focus.tiles ? Math.max(0.12, focus.tiles.minAltitude(innerWidth) * 2.5) : 0.12
  if (!ground && terrain && alt < enter) {
    ground = true
    manualTilt = false
    if (!groundHintShown) { groundHintShown = true; toast('Terrain mode · drag to tilt and turn · right-drag to move · zoom in for more relief') }
    const up = V3().subVectors(camera.position, focus.vis).normalize()
    controls.target.copy(focus.vis).addScaledVector(up, focus.rVis)
    controls.maxPolarAngle = Math.PI * 0.47 // stop just above the horizon
    controls.screenSpacePanning = false // pan along the ground
  }
  if (ground && (!terrain || camera.position.distanceTo(controls.target) > focus.rVis * enter * 1.7)) leaveGround()
  if (!ground) { if (!flight && !terrain) pendingTilt = 0; return }
  // Keep the pivot on the ground and "up" pointing away from the centre as you pan around the globe.
  const up = V3().subVectors(controls.target, focus.vis).normalize()
  controls.target.copy(focus.vis).addScaledVector(up, focus.rVis)
  setUp(up)
  if (pendingTilt) {
    // Lean over with the Sun to one side, so slopes and crater walls throw long shadows.
    const toSun = V3().subVectors(sun.vis, controls.target).normalize()
    const side = V3().crossVectors(up, toSun).normalize()
    const d = camera.position.distanceTo(controls.target), a = pendingTilt * DEG
    camera.position.copy(controls.target).addScaledVector(up, d * Math.cos(a)).addScaledVector(side, d * Math.sin(a))
    pendingTilt = 0
    manualTilt = true
  }
  if (!manualTilt) {
    // Google-Earth style: the lower you go, the more the view leans towards the horizon, so relief shows.
    const off = V3().subVectors(camera.position, controls.target), d = off.length()
    const dMin = focus.rVis * focus.tiles!.minAltitude(innerWidth) * 0.6, dMax = focus.rVis * enter
    const t = THREE.MathUtils.clamp(Math.log(d / dMax) / Math.log(dMin / dMax), 0, 1)
    const pitch = 75 * DEG * Math.pow(t, 1.2) // at the lowest zoom the horizon and sky come into view
    const horiz = off.addScaledVector(up, -off.dot(up))
    if (horiz.length() < d * 1e-4) horiz.crossVectors(up, V3().subVectors(sun.vis, controls.target)) // Sun to the side
    horiz.normalize()
    camera.position.copy(controls.target).addScaledVector(up, d * Math.cos(pitch)).addScaledVector(horiz, d * Math.sin(pitch))
  }
}
// Dragging with the left button (or one finger) while near the ground = the user is tilting by hand.
canvas.addEventListener('pointermove', (e) => { if (ground && e.buttons & 1 && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) manualTilt = true })

// ───────────── Zoom slider ─────────────
// Logarithmic, measured as distance to the surface (orbit view) or to the ground pivot (terrain mode),
// so the scale stays continuous when the camera switches between the two.
const zoomEl = $<HTMLInputElement>('zoom')
let zoomGoal: number | null = null
let zoomDragging = false
function zoomRange() {
  const lift = ground ? 0 : focus.rVis
  const min = Math.max(controls.minDistance - lift, 1e-9)
  const max = Math.min(controls.maxDistance, focus === sun ? 1.5e12 : focus.rVis * 3000) - lift
  return { lift, min, max }
}
function zoomValue() {
  const { lift, min, max } = zoomRange(), m = Math.max(camera.position.distanceTo(controls.target) - lift, min)
  return THREE.MathUtils.clamp((Math.log(max / m) / Math.log(max / min)) * 1000, 0, 1000)
}
function setZoomValue(v: number) {
  const { min, max } = zoomRange()
  zoomGoal = Math.exp(Math.log(max) + (Math.log(min) - Math.log(max)) * (THREE.MathUtils.clamp(v, 0, 1000) / 1000))
}
function applyZoomGoal(dt: number) {
  if (zoomGoal === null || flight) return
  const { lift, min, max } = zoomRange()
  const goal = THREE.MathUtils.clamp(zoomGoal, min, max) + lift
  const off = vA.subVectors(camera.position, controls.target), d = off.length()
  const nd = Math.exp(THREE.MathUtils.lerp(Math.log(d), Math.log(goal), 1 - Math.exp(-dt * 7)))
  camera.position.copy(controls.target).addScaledVector(off, nd / d)
  if (Math.abs(Math.log(nd / goal)) < 0.003 && !zoomDragging) zoomGoal = null
}
const zoomStep = (k: number) => setZoomValue(zoomValue() + k)
zoomEl.addEventListener('input', () => setZoomValue(+zoomEl.value))
zoomEl.addEventListener('pointerdown', () => (zoomDragging = true))
addEventListener('pointerup', () => (zoomDragging = false))
$('zoom-in').onclick = () => zoomStep(90)
$('zoom-out').onclick = () => zoomStep(-90)
function updateZoomUI() { if (!zoomDragging && document.activeElement !== zoomEl) zoomEl.value = String(Math.round(zoomValue())) }

controls.addEventListener('start', () => {
  zoomGoal = null
  if (flight) { focus = flight.node; flight = null }
  stopTour()
})

// Click to focus (ignore drags).
const ray = new THREE.Raycaster()
let downAt = [0, 0]
canvas.addEventListener('pointerdown', (e) => (downAt = [e.clientX, e.clientY]))
canvas.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera)
  const hit = ray.intersectObjects([...nodes.filter((n) => n.mesh && n.group.visible).map((n) => n.mesh!), ...deepMeshes], false)[0]
  if (sky) { if (hit) select(hit.object.userData.node); return }
  if (!hit) { const h = pickHost(e.clientX, e.clientY); if (h >= 0) flyTo(systemNode(h)); return }
  const n: Node = hit.object.userData.node
  // Clicking the body you're already on just reopens its card; re-flying would reset the zoom.
  if (n === (flight?.node ?? focus)) select(n)
  else flyTo(n)
})

// ───────────── Labels ─────────────
const proj = V3()
function updateLabels() {
  const H = innerHeight, W = innerWidth
  const f = H / 2 / Math.tan((camera.fov * DEG) / 2)
  const screen = new Map<Node, [number, number, number, number]>()
  const discs: Node[] = [] // bodies big enough on screen to hide what's behind them
  const all = nodes.concat(deepNodes)
  const home = camera.position.distanceTo(sun.vis) < 3e5 // beyond that the planets' names would pile up on the Sun
  for (const n of all) {
    proj.copy(n.vis).applyMatrix4(camera.matrixWorldInverse)
    if (proj.z >= 0) { screen.set(n, [0, 0, -1, 0]); continue }
    const depth = -proj.z
    proj.applyMatrix4(camera.projectionMatrix)
    const r = ((n.rDraw ?? n.rVis) / depth) * f
    screen.set(n, [((proj.x + 1) / 2) * W, ((1 - proj.y) / 2) * H, r, depth])
    if (r > 3 && n.mesh && n.shown && n.group.visible) discs.push(n)
    if (r > 4 && n.rVis / depth * f > 4 && n.shown && !n.hiRes) upgrade(n)
  }
  const placed: Node[] = []
  for (const n of all) {
    const [x, y, r, z] = screen.get(n)!
    let show = layers.labels && n.shown && n.group.visible && r >= 0 && x > -50 && x < W + 50 && y > -50 && y < H + 50 && r < 90
    if (show) show = isDeep(n) ? deepLabelVisible(n) : home || n === sun || n === focus
    if (show && sky) show = skyLabel(n)
    // Hidden behind a nearer planet's disc (labels are DOM, so the depth buffer can't do this for us).
    if (show) show = !discs.some((o) => { if (o === n) return false; const [ox, oy, or, oz] = screen.get(o)!; return oz < z && Math.hypot(x - ox, y - oy) < or })
    if (show && n.parent && n.parent.b.kind !== 'system') { // (a system's radius is its orbits, not a disc)
      const [px, py, pr] = screen.get(n.parent)!
      show = Math.hypot(x - px, y - py) > Math.max(28, pr + 16)
    }
    if (show && n.b.kind === 'comet' && n.comet!.activity < 0.001) show = n === focus || camera.position.distanceTo(n.vis) < 200
    const el = n.label
    if (!show) { if (el.style.display !== 'none') el.style.display = 'none'; continue }
    if (el.style.display === 'none') el.style.display = ''
    el.classList.toggle('big', r > 5)
    el.style.transform = `translate(${x.toFixed(1)}px, ${(y - (r > 5 ? r : 0)).toFixed(1)}px)`
    placed.push(n)
  }
  // Declutter: the most important names claim their space first; a name that would overlap keeps only its dot.
  const rank = (n: Node) => (n === focus ? 0 : n === sun ? 1 : n.b.kind === 'planet' ? 2 : n.b.kind === 'dwarf' || n.b.kind === 'galaxy' ? 3 : n.b.kind === 'moon' ? 4 : 5)
  placed.sort((a, b) => rank(a) - rank(b) || screen.get(b)![2] - screen.get(a)![2])
  const boxes = atlasHeader.labelBounds().slice()
  for (const n of placed) {
    const [x, y0, r] = screen.get(n)!, y = y0 - (r > 5 ? r : 0), el = n.label
    let w = labelW.get(el)
    if (!w) { el.classList.remove('notext'); w = el.querySelector('span')!.clientWidth; if (w) labelW.set(el, w) }
    const box = [x - w / 2 - 4, y - 24, x + w / 2 + 4, y - 6]
    const free = !boxes.some((o) => box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1])
    el.classList.toggle('notext', !free)
    if (free) boxes.push(box)
  }
}
const labelW = new WeakMap<HTMLElement, number>()

// City names near Earth (Natural Earth populated places). The lower the camera, the smaller the towns shown.
type City = [string, number, number, number, number] // name, lat, lon, population, capital
let cities: City[] | null = null
let citiesLoading = false
function loadCities() {
  if (citiesLoading) return
  citiesLoading = true
  loadData('cities').then((d) => { cities = d; if (document.activeElement === search) renderResults() })
}
/** Fly above a place on a body (altitude in body radii); tilt > 0 then leans towards the horizon to show relief. */
function flyToPlace(n: Node, lat: number, lon: number, alt: number, tilt = 0) {
  const la = lat * DEG, lo = lon * DEG
  const local = V3().set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo))
  flyTo(n, n.rVis * (1 + alt), local.clone().applyQuaternion(n.mesh!.quaternion), () => (pendingTilt = tilt), local)
}
/** Source-map inspection pauses weather, preserves the date and uses explicitly labelled view lighting. */
function inspectPlanet(n: Node, restored?: { latitude: number; longitude: number }, travel = true) {
  const visual = PLANET_VISUALS[n.b.id]
  if (!visual || !n.mesh) return
  n.mesh.updateMatrixWorld()
  const actualSun = sun.vis.clone().applyMatrix4(new THREE.Matrix4().copy(n.mesh.matrixWorld).invert()).normalize()
  const site = restored ?? visualSite(n.b.id, n.b, WT.value, actualSun.y)
  paused = true; renderRate(); stopTour(); stopScenarios()
  if (travel) flyToPlace(n, site.latitude, site.longitude, visual.altitude)
  const latitude = site.latitude * DEG, longitude = site.longitude * DEG
  const normal = V3().set(Math.cos(latitude) * Math.cos(longitude), Math.sin(latitude), -Math.cos(latitude) * Math.sin(longitude))
  const north = V3().set(0, 1, 0).addScaledVector(normal, -normal.y).normalize()
  // Lower inspection illumination emphasizes Mercury's crater relief; the physical Sun stays unchanged.
  const illumination = n.b.id === 'mercury' ? .6 : .8
  planetInspection = { node: n, ...site, light: normal.multiplyScalar(illumination).addScaledVector(north, Math.sqrt(1 - illumination * illumination)).normalize() }
  $('planet-detail-title').textContent = visual.label[LANG === 'vi' ? 1 : 0]
  $('planet-detail-note').textContent = visual.note[LANG === 'vi' ? 1 : 0]
  $<HTMLAnchorElement>('planet-detail-source').href = visual.source
  const mapCredit = $<HTMLAnchorElement>('planet-map-source')
  mapCredit.href = n.b.id === 'earth' ? visual.source : n.b.id === 'moon' ? 'https://svs.gsfc.nasa.gov/4720/' : TEXTURE_SOURCE
  mapCredit.textContent = n.b.id === 'earth' ? 'NASA · Blue Marble' : n.b.id === 'moon' ? 'NASA/GSFC/ASU · LRO; base: ' + TEXTURE_CREDIT : TEXTURE_CREDIT
  if (n.b.kind === 'moon' && n.b.id !== 'moon') {
    mapCredit.href = 'textures/MOON-SOURCES.md'
    mapCredit.textContent = LANG === 'vi' ? 'Ảnh ghép bề mặt · xem nguồn và độ phủ' : 'Surface mosaic · sources and coverage'
  }
  $<HTMLDetailsElement>('planet-detail-notes').open = innerWidth > 820
  document.body.classList.add('planet-inspecting')
  $('planet-detail-card').hidden = false; $('info').hidden = true
  if (travel) $('planet-detail-close').focus({ preventScroll: true })
}
const detailPhone = matchMedia('(max-width: 820px)')
detailPhone.addEventListener('change', () => { if (planetInspection) $<HTMLDetailsElement>('planet-detail-notes').open = !detailPhone.matches })
$('planet-detail-close').onclick = () => {
  const node = planetInspection?.node
  planetInspection = null; $('planet-detail-card').hidden = true; document.body.classList.remove('planet-inspecting')
  if (node) { select(node); $('info-detail-view').focus({ preventScroll: true }) }
}
const flyToCity = ([, lat, lon]: City) => flyToPlace(earth, lat, lon, 0.006)
const SYNODIC_DAYS: Record<string, number> = { earth: 1, mars: 1.0275, moon: 29.53, mercury: 175.94, ceres: 0.378, vesta: 0.2226 }
function flyToFeature([name, id, lat, lon]: (typeof FEATURES)[number]) {
  const n = byId.get(id)!
  // Terrain reads best in low morning sun. If it is night (or noon-flat) there, move the clock to local morning.
  const la = lat * DEG, lo = lon * DEG
  const up = V3().set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)).applyQuaternion(n.mesh!.quaternion)
  const pole = V3().set(0, 1, 0).applyQuaternion(n.mesh!.quaternion), toSun = V3().subVectors(sun.vis, n.vis).normalize()
  const elev = (deg: number) => Math.asin(up.clone().applyAxisAngle(pole, deg * DEG).dot(toSun)) / DEG
  if (elev(0) < 12 || elev(0) > 55) {
    let deg = 1
    while (deg < 360 && !(elev(deg) >= 25 && elev(deg - 1) < 25)) deg++
    setTime(simMs + (deg / 360) * SYNODIC_DAYS[id] * 864e5)
    toast(`Time moved to local morning at ${name} so the terrain is lit`)
  }
  flyToPlace(n, lat, lon, id === 'earth' ? 0.005 : n.tiles!.minAltitude(innerWidth) * 1.4, 62)
  const obs = OBSERVATORIES.find((o) => o[0] === name)
  if (obs) {
    toast(`${t(name)} · ${t(obs[4])}`)
    const facility = groundObservatoryForName(name)
    if (facility) spacecraftExplorer.select(facility.id)
  }
}
let toastTimer = 0
function toast(msg: string) {
  const el = $('toast')
  el.textContent = t(msg)
  el.hidden = false
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (el.hidden = true), 5000)
}
const cityEls: HTMLDivElement[] = []
const _c = V3(), _n = V3(), _toCam = V3()
function updateCityLabels() {
  const alt = camera.position.distanceTo(earth.vis) / earth.rVis - 1
  const on = layers.labels && earth.shown && alt < 1.2 && !flight && !sky
  if (on) loadCities()
  let used = 0
  if (on) {
    const minPop = 1e7 * Math.pow(Math.max(alt, 1e-4), 1.5)
    const obs: [string, number, number, number, number][] = alt < 0.3 ? OBSERVATORIES.map(([name, , lat, lon]) => [name, lat, lon, Infinity, 2]) : []
    const W = innerWidth, H = innerHeight, placed: number[][] = []
    const m = earth.mesh!.matrixWorld
    for (const [name, lat, lon, pop, cap] of [...obs, ...(cities ?? [])]) {
      if (pop < minPop && !(cap && pop * 4 >= minPop)) continue
      if (used >= 60) break
      const la = lat * DEG, lo = lon * DEG
      _n.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo))
      _c.copy(_n).multiplyScalar(1.00022).applyMatrix4(m)
      _n.transformDirection(m)
      if (_toCam.subVectors(camera.position, _c).dot(_n) <= 0) continue // far side of the globe
      proj.copy(_c).project(camera)
      if (proj.z > 1 || Math.abs(proj.x) > 1.05 || Math.abs(proj.y) > 1.05) continue
      const x = ((proj.x + 1) / 2) * W, y = ((1 - proj.y) / 2) * H
      if (placed.some(([px, py]) => Math.abs(px - x) < 90 && Math.abs(py - y) < 18)) continue // declutter, biggest first
      placed.push([x, y])
      let el = cityEls[used]
      if (!el) { el = document.createElement('div'); el.className = 'label city'; el.innerHTML = '<i></i><span></span>'; labelLayer.appendChild(el); cityEls.push(el) }
      const span = el.lastChild as HTMLElement
      if (span.textContent !== name) span.textContent = name
      el.classList.toggle('cap', cap === 1)
      el.classList.toggle('obs', cap === 2) // an observatory
      el.style.display = ''
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
      used++
    }
  }
  for (let i = used; i < cityEls.length; i++) if (cityEls[i].style.display !== 'none') cityEls[i].style.display = 'none'
}

// ───────────── Info panel ─────────────
const fmtKm = (km: number) => (km > 0.1 * LY_KM ? fmtLy(km / LY_KM) : km > 0.05 * AU ? `${(km / AU).toFixed(km > 10 * AU ? 2 : 3)} AU` : `${Math.round(km).toLocaleString('en')} km`)
function liveDistance(n: Node) {
  const vi = LANG === 'vi'
  if (n.b.kind === 'satellite' && n.sat) return `${vi ? 'độ cao' : 'altitude'} ${Math.round(n.rel.length() * UNIT - 6371).toLocaleString('en')} km`
  if (n.b.kind === 'moon') return vi ? `cách ${n.parent!.b.name} ${fmtKm(n.rel.length() * UNIT)}` : `${fmtKm(n.rel.length() * UNIT)} from ${n.parent!.b.name}`
  return n === sun ? '' : vi ? `cách Mặt Trời ${tv(fmtKm(n.phys.length() * UNIT))}` : `${fmtKm(n.phys.length() * UNIT)} from the Sun`
}
function select(n: Node) {
  planetExplorer.select(n.b)
  interiorExplorer.select(n.b.id)
  spacecraftExplorer.select(n.b.id)
  if (sky) { skyPick = n; if (scope) { scope.track = true; scopeUI() } }
  $('info').hidden = !$('events').hidden || !$('settings').hidden // an open side panel keeps the slot
  $('info-kind').textContent = kindLabel(n)
  $('info-name').textContent = n.b.name
  $('info-desc').textContent = n.b.desc
  const fb = $('sun-future')
  fb.hidden = n !== sun
  fb.lastChild!.textContent = t(future ? 'Back to now' : "See the Sun's future")
  const physical = PHYSICAL_BODIES[n.b.id]
  const facts = n.b.facts.map(([key, value]): [string, string] => [key, physical && key === 'Mass' ? `${physical.massKg.toExponential(5)} kg` : physical && key === 'Radius' ? `${physical.radiusKm.toLocaleString('en')} km` : value])
  if (physical) {
    if (physical.orbitalKmS !== null) facts.push([physical.orbitalAround === 'earth' ? 'Mean orbital speed (Earth frame)' : 'Mean orbital speed (Sun frame)', `${physical.orbitalKmS} km/s`])
    facts.push(['Sidereal rotation period', `${physical.rotationHours.toFixed(3)} h`])
  }
  $('info-facts').innerHTML = facts.map(([k, v]) => `<dt>${t(k)}</dt><dd>${tv(v)}</dd>`).join('')
  const sourceLink = $<HTMLAnchorElement>('info-physics-source')
  sourceLink.hidden = !physical
  if (physical) sourceLink.href = physical.source
  const visual = PLANET_VISUALS[n.b.id], detailButton = $<HTMLButtonElement>('info-detail-view')
  detailButton.hidden = !visual
  if (visual) { detailButton.textContent = visual.label[LANG === 'vi' ? 1 : 0]; detailButton.onclick = () => inspectPlanet(n) }
  const impactButton = $<HTMLButtonElement>('info-impact')
  impactButton.hidden = !physical; impactButton.dataset.target = physical ? n.b.id : ''
  impactButton.onclick = () => { if (physical) void cinematicExplorer.openLab(n.b.id) }
  const systemButton = $<HTMLButtonElement>('info-system')
  const moons = n.kids.filter(k => k.b.kind === 'moon')
  systemButton.hidden = moons.length === 0
  systemButton.onclick = () => {
    setLayer('moons', true)
    if (scTarget !== SCALES.real) {
      scTarget = SCALES.explore
      document.querySelector<HTMLInputElement>('input[name=scale][value=explore]')!.checked = true
    }
    const span = Math.max(n.b.radius / UNIT * scTarget.body * 12, ...moons.map(k => k.rel.length() * scTarget.body * scTarget.moon))
    flyTo(n, systemFitDistance(span), V3().set(.25, .65, 1).normalize())
    moonSystem = n
    $('info').hidden = true
  }
  $('info-explore').hidden = ![fb, impactButton, detailButton, systemButton, $('info-environment'), $('info-tides'), $('info-interior'), $('info-missions')].some(button => !button.hidden)
  const about = (LANG === 'vi' && ABOUT_VI[n.b.id]) || ABOUT[n.b.id]
  $('info-about-sec').hidden = !about
  if (about) {
    $('info-about').textContent = about.text
    $('info-traits').replaceChildren(...about.traits.map((t) => Object.assign(document.createElement('li'), { textContent: t })))
  }
  $('info').querySelector('.info-body')!.scrollTop = 0
  renderCrumbs(n)
  updateLive()
}
function updateLive() {
  const n = flight?.node ?? (sky && skyPick) ?? focus
  if ($('info').hidden) return
  const rows: [string, string][] = []
  const physical = PHYSICAL_BODIES[n.b.id]
  const km = n.phys.length() * UNIT
  if (n.b.kind === 'satellite' && n.sat) {
    rows.push(['Altitude', `${Math.round(n.rel.length() * UNIT - 6371).toLocaleString('en')} km`], ['Speed', `${n.sat.vel.toFixed(2)} km/s`])
  } else if (n !== sun) {
    rows.push(['Distance from Sun', fmtKm(km)])
    if (n.b.el) {
      const a = planetPos(n.b.el, jd - .001), b = planetPos(n.b.el, jd + .001)
      rows.push(['Orbital speed (Sun frame)', `${(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * AU / (.002 * 86400)).toFixed(2)} km/s`])
    }
    if (n.parent) rows.push([`Distance from ${n.parent.b.name}`, fmtKm(n.rel.length() * UNIT)])
  }
  if (n !== earth && n.parent !== earth && !swallowed(earth)) {
    const e = vA.subVectors(n.phys, earth.phys).length() * UNIT
    rows.push(['Distance from Earth', fmtKm(e)], ['Light time', lightTime(e)])
  }
  if (physical) rows.push(['Mass', `${physical.massKg.toExponential(4)} kg`])
  const caster = eclipsedBy(n)
  if (caster) rows.push(['Sunlight', `Eclipsed by ${caster.b.name}`])
  if (n === earth) rows.push(['Clouds', earth.mat!.uniforms.cloudMap.value === liveClouds && liveClouds ? `Live satellite · ${Math.round((Date.now() - liveCloudsAt) / 60000)} min ago` : 'Typical (not live)'])
  if (n === sun && sunNow) {
    const gone = ['mercury', 'venus', 'earth', 'mars'].map((id) => byId.get(id)!).filter(swallowed).map((p) => p.b.name)
    rows.push(['Stage', sunNow.stage], ['Radius', `${sunNow.R < 10 ? sunNow.R.toFixed(sunNow.R < 0.1 ? 4 : 2) : Math.round(sunNow.R)} × today`], ['Luminosity', `${sunNow.L < 0.01 ? sci(sunNow.L) : sunNow.L < 10 ? sunNow.L.toFixed(2) : Math.round(sunNow.L).toLocaleString('en')} × today`], ['Surface temp.', `${Math.round(sunNow.T).toLocaleString('en')} K`])
    if (gone.length) rows.push(['Swallowed', gone.join(', ')])
  }
  else if (n === sun && liveSunDate) rows.push(['Sunspots', sun.mat!.uniforms.liveOn.value > 0.5 ? `SDO image ${liveSunDate}` : 'Simulated (date far from SDO image)'])
  if (n.comet) rows.push(['Activity', n.comet.activity > 0.05 ? 'Active — tail visible' : 'Dormant (far from Sun)'])
  if (sky && n !== earth) { const [a, z] = altAz(vA.subVectors(n.vis, camera.position).normalize()); rows.unshift(['In your sky', a > 0 ? `${dirName(z)} · ${Math.round(a)}°` : 'Below the horizon']) }
  $('info-live').innerHTML = rows.map(([k, v]) => `<dt>${t(k)}</dt><dd>${tv(v)}</dd>`).join('')
  $('info-live').parentElement!.hidden = !rows.length
}
/** The body whose umbra currently covers n's centre, if any. */
function eclipsedBy(n: Node) {
  const L = vB.subVectors(sun.vis, n.vis).normalize()
  return n.occ.find((o) => {
    const d = vC.subVectors(o.vis, n.vis)
    const along = d.dot(L)
    return along > 0 && d.addScaledVector(L, -along).length() < o.rVis
  })
}
const lightTime = (km: number) => {
  const s = km / 299792.458, y = s / 31557600
  return s < 120 ? `${s.toFixed(1)} s` : s < 7200 ? `${(s / 60).toFixed(1)} min` : s < 172800 ? `${(s / 3600).toFixed(2)} h` : y < 0.3 ? `${(s / 86400).toFixed(1)} days` : y < 1e6 ? `${y.toLocaleString('en', { maximumFractionDigits: y < 10 ? 2 : 0 })} years` : `${(y / 1e6).toFixed(2)} million years`
}
$('info-close').onclick = () => ($('info').hidden = true)

function renderCrumbs(n: Node) {
  const chain: Node[] = []
  for (let p: Node | undefined = n; p && p !== sun; p = p.parent) chain.unshift(p)
  const c = $('crumbs')
  c.innerHTML = ''
  const add = (label: string, go: () => void, last: boolean) => {
    if (c.childNodes.length) { const separator = document.createElement('span'); separator.textContent = '/'; separator.setAttribute('aria-hidden', 'true'); c.append(separator) }
    if (last) { const b = document.createElement('b'); b.textContent = label; b.setAttribute('aria-current', 'location'); c.append(b) } else { const b = document.createElement('button'); b.textContent = label; b.onclick = go; c.append(b) }
  }
  const deep = isDeep(n)
  add(milkyWay.b.name, () => flyTo(milkyWay), n === milkyWay)
  if (!deep) add(t('Solar System'), () => overview(), chain.length === 0)
  if (n !== milkyWay) chain.forEach((p, i) => add(p.b.name, () => flyTo(p), i === chain.length - 1))
}
function systemFitDistance(radius: number) {
  const halfFov = Math.atan(Math.tan(FOV * DEG / 2) * Math.min(1, camera.aspect))
  return radius * 1.15 / Math.sin(halfFov)
}
function overview(direction = V3().set(.25, 1.4, 1).normalize(), diagram = true) {
  if (diagram && scTarget !== SCALES.real) {
    scTarget = SCALES.diagram
    document.querySelector<HTMLInputElement>('input[name=scale][value=diagram]')!.checked = true
  }
  const radius = Math.max(...nodes.filter(n => n.b.kind === 'planet').map(n => scTarget.k * Math.pow(n.phys.length(), scTarget.x)))
  flyTo(sun, systemFitDistance(radius), direction)
  $('info').hidden = true
}

// ───────────── Search ─────────────
const search = $<HTMLInputElement>('search'), results = $<HTMLUListElement>('results')
let hits: (() => void)[] = []
let active = 0
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
const named = (n: Node, q: string) => norm(n.b.name).includes(q) || norm(n.b.desc).includes(q) || (!!n.b.en && norm(n.b.en).includes(q))
// Filter chips over the browse list (empty search)
type Cat = 'all' | 'planets' | 'moons' | 'small' | 'bh' | 'exo' | 'stars' | 'deep' | 'craft' | 'ground'
const CATS: [Cat, string][] = [['all', 'All'], ['planets', 'Planets'], ['moons', 'Moons'], ['small', 'Asteroids & comets'], ['bh', 'Black holes'], ['exo', 'Exoplanets'],
  ['stars', 'Star list'], ['deep', 'Galaxies & nebulae'], ['craft', 'Spacecraft'], ['ground', 'On Earth']]
let listCat: Cat = 'all'
function renderResults() {
  const q = norm(search.value.trim())
  results.innerHTML = ''
  hits = []
  const row = (n: Node, sub = false, note?: string) => {
    const li = document.createElement('li')
    if (sub) li.className = 'sub'
    li.innerHTML = `<span></span><small>${note ?? (n.b.kind === 'moon' || n.b.kind === 'exoplanet' ? n.parent!.b.name : kindLabel(n))}</small>`
    li.firstElementChild!.textContent = n.b.name
    const go = () => (sky && n !== earth ? lookInSky(n) : flyTo(n))
    li.onmousedown = (e) => { e.preventDefault(); pick(go) }
    hits.push(go)
    results.appendChild(li)
  }
  const cityRow = (c: City) => {
    const li = document.createElement('li')
    li.innerHTML = `<span></span><small>${t('city')} · ${c[3] >= 1e6 ? (c[3] / 1e6).toFixed(1) + ' M' : Math.round(c[3] / 1e3) + ' k'}</small>`
    li.firstElementChild!.textContent = c[0]
    li.onmousedown = (e) => { e.preventDefault(); pick(() => flyToCity(c)) }
    hits.push(() => flyToCity(c))
    results.appendChild(li)
  }
  const head = (s: string) => { const li = document.createElement('li'); li.className = 'hd'; li.textContent = t(s); results.appendChild(li) }
  const on = (c: Cat) => listCat === 'all' || listCat === c
  if (q) {
    nodes.filter((n) => named(n, q)).slice(0, 14).forEach((n) => row(n))
    const qs = q.replace(/[\s-]/g, '') // "Hà Nội" → "hanoi"
    ;[...OBSERVATORIES, ...FEATURES].filter(([name, , , , desc]) => norm(name).replace(/[\s-]/g, '').includes(qs) || norm(desc).includes(q)).slice(0, 6).forEach((f) => {
      const li = document.createElement('li')
      li.innerHTML = `<span></span><small>${byId.get(f[1])!.b.name} · ${t(OBSERVATORIES.includes(f) ? 'observatory' : 'terrain')}</small>`
      li.firstElementChild!.textContent = f[0]
      li.onmousedown = (e) => { e.preventDefault(); pick(() => flyToFeature(f)) }
      hits.push(() => flyToFeature(f))
      results.appendChild(li)
    })
    SPACECRAFT_MISSIONS.filter(m => !byId.has(m.id) && [m.name, ...(m.aliases ?? [])].some(name => norm(name).replace(/[\s-]/g, '').includes(qs))).slice(0, 8).forEach(m => {
      const li = document.createElement('li'); li.dataset.collectionId = m.id
      const label = document.createElement('span'), note = document.createElement('small')
      label.textContent = m.name; note.textContent = LANG === 'vi' ? 'Mô hình 3D' : '3D model'
      li.append(label, note)
      const go = () => { void spacecraftExplorer.open(m.id, m.destinations[0], search) }
      li.onmousedown = event => { event.preventDefault(); pick(go) }; hits.push(go); results.appendChild(li)
    })
    if (cities && qs.length >= 2) cities.filter((c) => norm(c[0]).replace(/[\s-]/g, '').startsWith(qs)).slice(0, 8).forEach(cityRow)
    // Beyond the Solar System: named stars, black holes, nebulae, galaxies, then any exoplanet host or planet.
    deepNodes.filter((n) => n.b.kind !== 'exoplanet' && n.b.kind !== 'system' && named(n, q)).slice(0, 8).forEach((n) => row(n))
    if (qs.length >= 2) {
      let k = 0
      for (let i = 0; i < hosts.length && k < 8; i++) {
        const h = hosts[i], planet = h[7].find((p) => norm(p[0]).replace(/[\s-]/g, '').includes(qs))
        if (!norm(h[0]).replace(/[\s-]/g, '').includes(qs) && !planet) continue
        k++
        const li = document.createElement('li')
        li.innerHTML = `<span></span><small>${tv(`${h[7].length} planet${h[7].length > 1 ? 's' : ''} · ${fmtLy(h[3])}`)}</small>`
        li.firstElementChild!.textContent = planet && !norm(h[0]).replace(/[\s-]/g, '').includes(qs) ? planet[0] : h[0]
        const go = () => { const sys = systemNode(i); flyTo(planet ? byId.get('pl:' + planet[0])! : sys) }
        li.onmousedown = (e) => { e.preventDefault(); pick(go) }
        hits.push(go)
        results.appendChild(li)
      }
    }
  }
  else {
    const chips = document.createElement('li')
    chips.className = 'chips'
    for (const [c, label] of CATS) {
      const b = document.createElement('button')
      b.textContent = t(label)
      b.classList.toggle('on', c === listCat)
      b.onmousedown = (e) => { e.preventDefault(); listCat = c; renderResults() } // (keeps the search focused, so the list stays open)
      chips.appendChild(b)
    }
    results.appendChild(chips)
    const planets = nodes.filter((n) => n.b.kind === 'star' || n.b.kind === 'planet' || n.b.kind === 'dwarf')
    if (listCat === 'all') { head('SOLAR SYSTEM'); for (const n of planets) { row(n); n.kids.filter((k) => k.b.kind === 'moon').forEach((k) => row(k, true)) } }
    if (listCat === 'planets') { head('SOLAR SYSTEM'); planets.forEach((n) => row(n)) }
    if (listCat === 'moons') for (const n of planets) { const m = n.kids.filter((k) => k.b.kind === 'moon'); if (m.length) { head(n.b.name.toUpperCase()); m.forEach((k) => row(k)) } }
    if (on('small')) {
      head('ASTEROIDS'); nodes.filter((n) => n.b.kind === 'asteroid').forEach((n) => row(n))
      head('COMETS'); nodes.filter((n) => n.b.kind === 'comet').forEach((n) => row(n))
    }
    if (on('craft')) {
      head('SPACE PROBES'); nodes.filter((n) => n.b.probe && n.b.facts[0][1] !== 'Space telescope').forEach((n) => row(n))
      head('SPACE STATIONS'); nodes.filter((n) => n.b.kind === 'satellite' && !n.b.probe && n.b.facts[0]?.[1] !== 'Space telescope' && n.b.id !== 'hst').forEach((n) => row(n))
      head('SPACE TELESCOPES'); nodes.filter((n) => n.b.facts[0]?.[1] === 'Space telescope' || n.b.id === 'hst').forEach((n) => row(n))
    }
    if (listCat === 'all') { head('MILKY WAY'); [milkyWay, ...deepNodes.filter((n) => n.b.kind === 'blackhole' && n.group.parent === deepRoot)].forEach((n) => row(n)) }
    if (listCat === 'bh') {
      head('BLACK HOLES')
      for (const d of BLACK_HOLES) { const n = byId.get(d.id); if (n) row(n, false, d.host ? byId.get(d.host)?.b.name : milkyWay.b.name) }
    }
    if (on('exo')) { head('EXOPLANET SYSTEMS'); deepNodes.filter((n) => n.b.kind === 'system' && NOTABLE_SYSTEMS[n.b.name]).forEach((n) => row(n)) }
    if (on('stars')) {
      head('BRIGHT STARS'); ['sirius', 'canopus', 'rigil kentaurus', 'arcturus', 'vega', 'betelgeuse', 'rigel', 'polaris', 'deneb', 'antares'].map((id) => byId.get('star:' + id)).filter((n) => n).forEach((n) => row(n!))
      head('WHITE DWARFS'); wdNodes.forEach((n) => row(n))
    }
    if (on('deep')) {
      head('NEBULAE & CLUSTERS'); deepNodes.filter((n) => n.b.kind === 'nebula').forEach((n) => row(n))
      head('GALAXIES'); deepNodes.filter((n) => n.b.kind === 'galaxy' && n !== milkyWay).forEach((n) => { row(n); const h = BLACK_HOLES.find((d) => d.host === n.b.id); if (h) row(byId.get(h.id)!, true) })
      head('LARGE-SCALE STRUCTURE'); structNodes.forEach((n) => row(n))
    }
  }
  if (!q && on('ground')) {
    head('OBSERVATORIES ON EARTH')
    for (const f of OBSERVATORIES) {
      const li = document.createElement('li')
      li.innerHTML = `<span></span><small>${t('observatory')}</small>`
      li.firstElementChild!.textContent = f[0]
      li.onmousedown = (e) => { e.preventDefault(); pick(() => flyToFeature(f)) }
      hits.push(() => flyToFeature(f))
      results.appendChild(li)
    }
    head('TERRAIN (3D)')
    for (const f of FEATURES) {
      const li = document.createElement('li')
      li.innerHTML = `<span></span><small>${byId.get(f[1])!.b.name}</small>`
      li.firstElementChild!.textContent = f[0]
      li.onmousedown = (e) => { e.preventDefault(); pick(() => flyToFeature(f)) }
      hits.push(() => flyToFeature(f))
      results.appendChild(li)
    }
  }
  active = 0
  highlight()
  results.hidden = false
}
function highlight() { [...results.querySelectorAll('li:not(.hd):not(.chips)')].forEach((li, i) => li.classList.toggle('on', i === active && !!search.value)) }
function pick(go: () => void) { search.value = ''; results.hidden = true; search.blur(); go() }
search.addEventListener('focus', () => { loadCities(); loadDeepData(); renderResults() })
search.addEventListener('input', renderResults)
search.addEventListener('blur', () => (results.hidden = true))
search.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { active = Math.min(active + 1, hits.length - 1); highlight(); e.preventDefault() }
  else if (e.key === 'ArrowUp') { active = Math.max(active - 1, 0); highlight(); e.preventDefault() }
  else if (e.key === 'Enter' && hits[active]) pick(hits[active])
  else if (e.key === 'Escape') search.blur()
})

// The simulations (what-ifs and replays); declared up here because the time bar hands itself over to them
let replay: { n: Node; curve: [number, number][]; t: number; shown: number; then?: () => void } | null = null
// Simulations run on their own clock, which the time bar drives while one is running
let scenPaused = false, scenSpeed = 1
const SPEEDS = [0.25, 0.5, 1, 2, 4]
const scenDt = (dt: number) => (scenPaused ? 0 : dt * scenSpeed)
type TdeSim = ReturnType<typeof makeTDE>
// tt: story time in seconds (what the time bar shows); snaps: the state every story second, to scrub back to
let tde: { rest: number; n: Node; sim: TdeSim; pts: THREE.Points; grp: THREE.Group; disk: { value: number }; ema: number; peak: number; spread: number; r50: number; done: boolean; budget?: ReturnType<TdeSim['budget']>
  tt: number; dur: number; snap?: boolean; snaps: { tt: number; k: ReturnType<TdeSim['snapshot']>; ema: number; peak: number }[] } | null = null
// GW150914: see the merger section below
let gw: { n: Node; b: ReturnType<typeof gw150914>; t: number; dur: number; grp: THREE.Group; holes: ReturnType<typeof G.blackHole>[]; mat: THREE.ShaderMaterial; sheet: THREE.Mesh; audio: AudioContext | null; played: boolean } | null = null
let col: { t: number; pts: THREE.Points; grp: THREE.Group; v: Float32Array; dir: Float32Array; bh: ReturnType<typeof G.blackHole> | null; r0: number; rs: number; snr: ReturnType<typeof G.nebula> | null; lastYr: number } | null = null

// ───────────── Time controls ─────────────
const dateBtn = $<HTMLButtonElement>('t-date'), line = $<HTMLInputElement>('t-line')
const pad = (x: number) => String(x).padStart(2, '0')
const fmtDate = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` }
const YEAR_MS = 365.25 * 864e5
function renderRate() {
  const clk = scenClock(), cos = cosmicMode(), p = clk ? scenPaused : cos ? cPaused : paused
  $('t-rate').textContent = p ? t('PAUSED') : clk ? `${t('SIMULATION')} ×${vnum(scenSpeed, 2)}` : t(cos ? COSMIC[cIdx][1] : LADDER[rateIdx][1])
  $('t-pause').querySelector('use')!.setAttribute('href', p ? '#i-play' : '#i-pause')
  $('t-pause').setAttribute('aria-label', t(p ? 'Play' : 'Pause'))
}
const setTime = (ms: number) => (simMs = THREE.MathUtils.clamp(ms, MIN_MS, MAX_MS))
const systemMotion = $<HTMLSelectElement>('system-motion')
const systemScale = $<HTMLSelectElement>('system-scale')
systemScale.onchange = () => setScale(systemScale.value)
$('system-overview').onclick = () => overview()
systemMotion.onchange = () => {
  const mode = systemMotion.value
  setGalactic(mode === 'galactic')
  rateIdx = LADDER.findIndex(([r]) => r === (mode === 'live' ? 1 : 604800))
  paused = false
  if (mode !== 'live') {
    const side = V3().crossVectors(GAL_V, UP).normalize()
    overview(mode === 'galactic' ? side.addScaledVector(UP, .35).normalize() : undefined, mode !== 'galactic')
  }
  renderRate()
}
const stepRate = (d: number) => {
  if (scenClock()) { scenSpeed = SPEEDS[THREE.MathUtils.clamp(SPEEDS.indexOf(scenSpeed) + d, 0, SPEEDS.length - 1)]; scenPaused = false }
  else if (cosmicMode()) { cIdx = THREE.MathUtils.clamp(cIdx + d, 0, COSMIC.length - 1); cPaused = false }
  else { rateIdx = THREE.MathUtils.clamp(rateIdx + d, 0, LADDER.length - 1); paused = false }
  renderRate()
}
const togglePause = () => { if (scenClock()) scenPaused = !scenPaused; else if (cosmicMode()) cPaused = !cPaused; else paused = !paused; renderRate() }
$('t-slower').onclick = () => stepRate(-1)
$('t-faster').onclick = () => stepRate(1)
$('t-pause').onclick = togglePause
$('t-now').onclick = () => {
  if (scenClock()) return
  if (future) exitFuture()
  if (cosmicMode()) cosmicYr = 0
  else { setTime(Date.now()); rateIdx = STEPS.length; paused = false }
  renderRate()
}
// Calendar popover: picking a day/time jumps the sim clock there, keeping the other part
const cal = $('cal'), calGrid = $('cal-grid'), calTime = $<HTMLInputElement>('cal-time'), calYear = $<HTMLInputElement>('cal-year')
let calView = new Date()
function renderCal() {
  const y = calView.getFullYear(), m = calView.getMonth(), sel = new Date(simMs), today = new Date()
  $('cal-title').textContent = calView.toLocaleString(LOCALE, { month: 'long' })
  if (document.activeElement !== calYear) calYear.value = String(y)
  if (document.activeElement !== calTime) calTime.value = `${pad(sel.getHours())}:${pad(sel.getMinutes())}:${pad(sel.getSeconds())}`
  calGrid.replaceChildren()
  const start = new Date(y, m, 1 - ((new Date(y, m, 1).getDay() + 6) % 7))
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), b = document.createElement('button')
    b.textContent = String(d.getDate())
    b.setAttribute('aria-label', d.toDateString())
    const same = (o: Date) => o.toDateString() === d.toDateString()
    b.classList.toggle('out', d.getMonth() !== m)
    b.classList.toggle('today', same(today))
    if (same(sel)) b.setAttribute('aria-current', 'date')
    b.onclick = () => { const t = new Date(simMs); t.setFullYear(d.getFullYear(), d.getMonth(), d.getDate()); setTime(t.getTime()); calView = d; renderCal(); updateTimeUI() }
    calGrid.appendChild(b)
  }
}
function openCal(open: boolean) {
  cal.hidden = !open
  dateBtn.setAttribute('aria-expanded', String(open))
  if (open) { calView = new Date(simMs); renderCal() }
}
dateBtn.onclick = () => openCal(!!cal.hidden)
for (const b of cal.querySelectorAll<HTMLButtonElement>('[data-nav]')) b.onclick = () => { calView = new Date(calView.getFullYear(), calView.getMonth() + +b.dataset.nav!, 1); renderCal() }
calYear.addEventListener('change', () => { const y = +calYear.value; if (y >= 1800 && y < 2200) { calView = new Date(y, calView.getMonth(), 1); renderCal() } })
calTime.addEventListener('change', () => { const [h, mi, se = 0] = calTime.value.split(':').map(Number); if (isNaN(h)) return; const t = new Date(simMs); t.setHours(h, mi, se); setTime(t.getTime()) })
addEventListener('pointerdown', (e) => { if (!cal.hidden && !(e.target as Element).closest('.datepick')) openCal(false) })
cal.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); openCal(false); dateBtn.focus() } })
// In cosmic time the slider spans ±1 billion years on a cubic scale, fine near now and coarse at the ends.
line.addEventListener('input', () => { const clk = scenClock(); if (clk) clk.seek(+line.value); else if (future) futureYr = sliderToFuture(+line.value); else if (cosmicMode()) cosmicYr = COSMIC_MAX * Math.pow(+line.value, 3); else setTime((+line.value - 1970) * YEAR_MS) })
const fmtCosmic = (y: number) => (Math.abs(y) < 1 ? 'NOW' : `${y > 0 ? '+' : '−'}${Math.abs(y) >= 1e12 ? `${(Math.abs(y) / 1e12).toLocaleString('en', { maximumFractionDigits: 1 })} Tyr` : Math.abs(y) >= 1e9 ? `${(Math.abs(y) / 1e9).toFixed(Math.abs(y) < 1e11 ? 3 : 1)} Gyr` : Math.abs(y) < 1e6 ? `${Math.round(Math.abs(y)).toLocaleString('en')} yr` : `${(Math.abs(y) / 1e6).toLocaleString('en', { maximumFractionDigits: Math.abs(y) < 1e7 ? 2 : 1 })} Myr`}`)
let uiTick = 0, wasCosmic = '', cosmicHinted = false
function updateTimeUI() {
  const clk = scenClock(), cos = cosmicMode(), mode = clk ? 'sim' : future ? 'future' : cos ? 'cosmic' : 'time'
  $('system-controls').hidden = !!sky || !!clk || cos
  const motion = galT0 !== null ? 'galactic' : LADDER[rateIdx][0] === 1 ? 'live' : LADDER[rateIdx][0] === 604800 ? 'orbits' : 'custom'
  if (document.activeElement !== systemMotion) systemMotion.value = motion
  if (document.activeElement !== systemScale) systemScale.value = scKey()
  $('system-view-note').textContent = t(galT0 !== null ? 'Local Galactic frame · short-term motion approximation' : scTarget === SCALES.real ? 'True body sizes and distances · orbital positions are approximate' : scTarget === SCALES.diagram ? 'Diagram · enlarged bodies and compressed planetary distances' : 'Explore · bodies ×40, Sun ×5 · moon orbits ×40 · tiny globes enlarged further')
  if (clk) {
    // a simulation owns the bar: it scrubs the simulation, and real / cosmic time wait until it's over
    if (mode !== wasCosmic) {
      wasCosmic = mode
      line.min = '0'; line.step = '0.01'
      document.querySelectorAll('.years span').forEach((el, i) => (el.textContent = [t('Start'), '', t('End')][i]))
      dateBtn.disabled = true; $<HTMLButtonElement>('t-now').disabled = true
      openCal(false)
      renderRate()
    }
    line.max = String(clk.dur)
    $('t-date-text').textContent = clk.label
    if (document.activeElement !== line) line.value = String(clk.t)
    return
  }
  if (mode !== wasCosmic) {
    wasCosmic = mode
    $<HTMLButtonElement>('t-now').disabled = false
    Object.assign(line, future ? { min: '0', max: '1', step: '0.0001' } : cos ? { min: '-1', max: '1', step: '0.0005' } : { min: '1950', max: '2100', step: '0.001' })
    document.querySelectorAll('.years span').forEach((el, i) => (el.textContent = tv((future ? [t('Now'), '+6.7 Gyr', '+10¹⁵ yr'] : cos ? ['−1 Gyr', t('Now'), '+1 Gyr'] : ['1950', '2025', '2100'])[i])))
    dateBtn.disabled = cos
    document.body.classList.toggle('cosmic', cos)
    if (cos) openCal(false)
    renderRate()
    if (cos && !future && !cosmicHinted) { cosmicHinted = true; toast('Cosmic time: ▶ to watch stars drift and the galaxy turn') }
  }
  $('t-date-text').textContent = cos ? tv(t(fmtCosmic(future ? futureYr : cosmicYr))) : fmtDate(simMs)
  if (document.activeElement !== line) line.value = String(future ? futureToSlider(futureYr) : cos ? Math.cbrt(cosmicYr / COSMIC_MAX) : 1970 + simMs / YEAR_MS)
}
renderRate()

// ───────────── The Sun's future ─────────────
/** The Sun's drawn size: today's exploration enlargement plus its real growth, so a red giant is true to size. */
const sunScale = (k: number) => (!sunNow ? k : sunNow.R < 1 ? k * sunNow.R : k + sunNow.R - 1)
/** Anything that has been inside the Sun at its biggest so far is gone for good. */
const swallowed = (n: Node) => !!sunNow && n !== sun && !isDeep(n) && n.phys.length() * UNIT < sunNow.maxR * SUN_R
const scKey = () => document.querySelector<HTMLInputElement>('input[name=scale]:checked')!.value as ScaleMode
function enterFuture(yr: number) {
  if (!future) { future = true; paused = true; cIdx = COSMIC.length - 2; toast("The Sun's future: drag the timeline or press ▶ · Now returns") }
  futureYr = yr; cPaused = true; sunNow = sunState(yr / 1e9) // now, so the flight is framed on the future Sun's size
  renderRate()
  if (focus === sun) select(sun)
}
function exitFuture() {
  future = false; futureYr = 0; sunNow = null; cPaused = true; paused = false
  renderRate()
  if (focus === sun) select(sun)
}
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
/** 1.2 × 10⁻⁸ */
const sci = (x: number) => { const e = Math.floor(Math.log10(x)); return `${(x / 10 ** e).toFixed(1)} × 10${e < 0 ? '⁻' : ''}${[...String(Math.abs(e))].map((d) => SUP[+d]).join('')}` }
const SUN_K = kelvinToRgb(5772)
/** A white dwarf cooling below ~3,000 K fades from sight; below ~500 K it is a black dwarf. */
const BLACK_DWARF = new THREE.Color(0.05, 0.055, 0.07) // false colour: a real black dwarf gives off no visible light at all
const sunGlow = () => (sunNow ? THREE.MathUtils.smoothstep(sunNow.T, 500, 3000) : 1)
let pn: ReturnType<typeof G.nebula> | null = null, lastStage = '', pnOut = false
function updateFuture() {
  const tint = (sun.mat!.uniforms.tint.value as THREE.Color)
  if (sunNow) { const k = kelvinToRgb(sunNow.T).map((c, i) => Math.min(1.4, (c / SUN_K[i]) ** 1.6)); const dim = THREE.MathUtils.clamp((sunNow.T / 5772) ** 1.5, 0.45, 1.2) * sunGlow(); tint.setRGB(k[0] * dim, k[1] * dim, k[2] * dim).lerp(BLACK_DWARF, 1 - sunGlow()) } else tint.setRGB(1, 1, 1) // ^1.6: a red giant should read red, not beige
  glowMat.uniforms.tint.value.copy(tint)
  glowMat.uniforms.boost.value = sunNow ? THREE.MathUtils.clamp(Math.pow(sunNow.L, 0.12), 0.35, 2) * sunGlow() : 1
  if (sunNow && sunNow.stage !== lastStage && lastStage && !cPaused) toast(sunNow.stage)
  // following a planet the Sun has just engulfed: nothing left to look at, so go back to the Sun
  if (!flight && swallowed(focus)) {
    toast(LANG === 'vi' ? `${focus.b.name} đã bị Mặt Trời nuốt chửng` : `${focus.b.name} has been swallowed by the Sun`)
    flyTo(sun, Math.max(sunScale(SCALES[scKey()].sun) * sun.b.radius / UNIT * 4, 3 * AU_U), V3().set(0.25, 0.5, 1).normalize())
  }
  // the nebula is 1.3 ly across: step outside it once rather than sit in a green fog
  const inPN = sunNow?.stage === 'Planetary nebula'
  if (inPN && !pnOut && !cPaused && focus === sun && !flight) { pnOut = true; if (camera.position.distanceTo(sun.vis) < 0.3 * LYU) flyTo(sun, 90000 * AU_U, V3().set(0.25, 0.5, 1).normalize()) }
  if (!inPN) pnOut = false
  lastStage = sunNow?.stage ?? ''
  // The shed envelope: a glowing shell ~1.3 ly across that grows and fades (the Sun's own "Ring Nebula").
  const g = futureYr / 1e9, [a, b] = NEBULA_GYR, s = sunNow ? smooth(g, a, a + 0.0005) * (1 - smooth(g, a + 0.008, b)) : 0
  if (s > 0 && !pn) { pn = G.nebula(1.3, [0.4, 0.9, 0.8], [1, 0.4, 0.3], 5.5, 'ring'); scene.add(pn.object) }
  if (!pn) return
  pn.object.visible = s > 0
  if (s <= 0) return
  pn.object.position.copy(sun.vis)
  pn.object.scale.setScalar(LYU * (0.35 + 0.65 * smooth(g, a, b)))
  pn.strength.value = s
  pn.update(camera)
}
$('sun-future').onclick = () => (future ? exitFuture() : (enterFuture(0), flyTo(sun, 2 * AU_U, V3().set(0.25, 0.5, 1).normalize())))

// ───────────── Exploding stars ─────────────
// A replay runs a recorded light curve (days → magnitude seen from Earth) in REPLAY_S seconds, early days stretched.
const REPLAY_S = 14
const flashMat = new THREE.ShaderMaterial({
  vertexShader: S.glowVert, fragmentShader: S.flashFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { tint: { value: new THREE.Color(0.85, 0.9, 1) }, a: { value: 0 } },
})
const flash = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), flashMat)
flash.renderOrder = 4
flash.visible = false
scene.add(flash)
function updateReplay(dt: number) {
  if (!replay) return // the collapse what-if drives the flash itself
  flash.visible = true
  const r = replay, c = r.curve
  r.t += scenDt(dt)
  if (r.t >= REPLAY_S) { replay = null; flash.visible = false; r.then?.(); return }
  const day = c[c.length - 1][0] * (r.t / REPLAY_S) ** 2
  let i = 0
  while (i < c.length - 2 && c[i + 1][0] <= day) i++
  const mag = THREE.MathUtils.lerp(c[i][1], c[i + 1][1], THREE.MathUtils.clamp((day - c[i][0]) / (c[i + 1][0] - c[i][0]), 0, 1))
  const quiet = c[0][1], peak = Math.min(...c.map((p) => p[1])), s = THREE.MathUtils.clamp((quiet - mag) / (quiet - peak), 0, 1)
  // drawn 1 unit in front of the camera, same apparent size: billions of units away the perspective interpolation breaks up
  flash.position.subVectors(r.n.vis, camera.position).normalize().add(camera.position)
  flash.quaternion.copy(camera.quaternion)
  flash.scale.setScalar(0.03 + 0.3 * s)
  flashMat.uniforms.a.value = s
  const d = Math.round(day), m = mag.toFixed(1).replace('-', '−')
  if (d !== r.shown) { r.shown = d; toast(LANG === 'vi' ? `Ngày ${d} · cấp sao ${m.replace('.', ',')} nhìn từ Trái Đất` : `Day ${d} · magnitude ${m} seen from Earth`) }
}

/** Fly to a star (named stars arrive with the deep-sky data) and replay its outburst; `then` runs when it's over. */
function replayAt(id: string, curve: [number, number][], then?: () => void, tries = 40) {
  const n = byId.get(id)
  if (!n) { loadDeepData(); if (tries) setTimeout(() => replayAt(id, curve, then, tries - 1), 300); return }
  flyTo(n, undefined, n.view, () => (replay = { n, curve, t: 0, shown: -1, then }))
}

// ───────────── What-if scenarios ─────────────
// Simulations, not events (the calendar says so): a star torn apart by Sgr A*, and Eta Carinae collapsing into a black hole.
function particles(N: number) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  pts.frustumCulled = false
  pts.renderOrder = 5 // over the black hole's ray-traced quad (hidden behind its shadow on the CPU, below)
  return pts
}
const HEAT = Array.from({ length: 64 }, (_, i) => kelvinToRgb(2500 + i * 600)) // 2,500 … 40,000 K
const heat = (K: number) => HEAT[THREE.MathUtils.clamp(Math.round((K - 2500) / 600), 0, 63)]
/** Ease the camera toward a distance from what it's looking at (the user can still turn it). */
function easeDistance(want: number, dt: number) {
  if (flight) return
  const off = V3().subVectors(camera.position, controls.target), d = off.length()
  off.setLength(d * Math.pow(want / d, Math.min(1, dt * 0.8)))
  camera.position.copy(controls.target).add(off)
}
let hudAt = 0
const hud = (en: string, vi: string) => { if (realT - hudAt > 0.4) { hudAt = realT; toast(LANG === 'vi' ? vi : en) } }
const vnum = (x: number, d = 0) => { const s = x.toLocaleString('en', { maximumFractionDigits: d }); return LANG === 'vi' ? viNum(s) : s }

// Tidal disruption at Sgr A*: physics in tde.ts (units of rs), drawn in the lensed disk's plane.
const TDE_N = LITE ? 2500 : 6000
/** Story time: ~4 min of the star's time per second on the way in, then exponentially faster: two years of fallback in ~27 s. */
function tdeAdvance(h: number) {
  const T = tde!, s = T.sim.s
  if (T.tt >= T.snaps.length) T.snaps.push({ tt: T.tt, k: T.sim.snapshot(), ema: T.ema, peak: T.peak })
  const dT = (s.released < 0 ? 220 : 150 + 0.3 * (s.tau - s.released)) * h
  T.sim.step(dT)
  T.tt += h
  // accretion-powered glow follows the fallback rate (the famous t^−5/3), shown on the lensed disk
  T.ema += (s.conv / dT - T.ema) * Math.min(1, h * 1.5)
  T.peak = Math.max(T.peak, T.ema)
}
function tdeSeek(x: number) {
  const T = tde!, target = THREE.MathUtils.clamp(x, 0, T.dur)
  if (target < T.tt) {
    let i = T.snaps.length - 1
    while (i > 0 && T.snaps[i].tt > target) i--
    const k = T.snaps[i]
    T.sim.restore(k.k); T.tt = k.tt; T.ema = k.ema; T.peak = k.peak
  }
  while (T.tt < target - 1e-6) tdeAdvance(Math.min(1 / 30, target - T.tt))
  T.done = false
  T.snap = true // reframe at once rather than drift from wherever the camera was
}
function startTDE(id = 'sgra') {
  const n = byId.get(id)!, d = BLACK_HOLES.find((b) => b.id === id)!
  buildDeep(n)
  const bh = bhs.find((b) => b.n === n)!.bh
  const normal = Y_UP.clone().applyQuaternion(bh.orient)
  // nearly face-on to the orbit, so the whole plunge and the stream are in view
  flyTo(n, 600 * n.rVis, n.view!.clone().multiplyScalar(0.35).addScaledVector(normal, 0.94).normalize(), () => {
    $('info').hidden = true // the running captions tell the story; the panel would cover the stream
    const grp = new THREE.Group(), pts = particles(TDE_N)
    grp.quaternion.copy(bh.orient)
    grp.scale.setScalar(n.rVis)
    grp.add(pts)
    n.group.add(grp)
    const disk = (bh.mesh.material as THREE.ShaderMaterial).uniforms.disk
    disk.value = Math.min(d.disk, 0.12) // barely feeding, if at all, before the star arrives
    // how long the plunge takes (it depends on the hole's mass), then 2 years of fallback: ln(1 + 1.5e6/500)/0.3 s
    const probe = makeTDE(1, 7, d.mass)
    while (probe.s.released < 0) probe.step(20)
    const sim = makeTDE(TDE_N, 7, d.mass)
    tde = { rest: d.disk, n, sim, pts, grp, disk, ema: 0, peak: 1e-12, spread: 0, r50: 0, done: false, tt: 0, dur: probe.s.released / 220 + Math.log(3001) / 0.3, snaps: [] }
  })
  const who = t(d.name)
  toast(d.host
    ? LANG === 'vi' ? `Mô phỏng lại: ngôi sao bị ${who.replace('Hố đen', 'hố đen')} xé (giả định giống Mặt Trời)` : `Re-enactment: the star torn apart by the ${who} (assumed Sun-like)`
    : LANG === 'vi' ? 'Mô phỏng: một ngôi sao như Mặt Trời lạc quá gần Sagittarius A*' : 'Simulation: a Sun-like star strays too close to Sagittarius A*')
}
function stopTDE() {
  if (!tde) return
  tde.grp.removeFromParent()
  tde.pts.geometry.dispose(); (tde.pts.material as THREE.Material).dispose()
  tde.disk.value = tde.rest // back to how it feeds today
  tde = null
}
const _cam = V3(), _q2 = V3()
function updateTDE(dt: number) {
  if (!tde) return
  if ((flight?.node ?? focus) !== tde.n) return stopTDE()
  const { sim, pts } = tde, s = sim.s
  tde.grp.quaternion.copy(bhs.find((b) => b.n === tde!.n)!.bh.orient) // the gas orbits in the disk's plane
  for (let left = Math.min(scenDt(dt), tde.dur - tde.tt); left > 1e-9; left -= 1 / 30) tdeAdvance(Math.min(left, 1 / 30))
  if (tde.tt >= tde.dur - 1e-6 && !tde.done) { tde.done = true; tde.budget = sim.budget() }
  const since = s.released < 0 ? 0 : s.tau - s.released
  const flare = tde.ema / tde.peak
  tde.disk.value = 0.12 + 2.5 * flare
  // draw: gas colour from its temperature; hide what's behind the hole's shadow (the ray-traced quad draws first)
  const P = pts.geometry.attributes.position.array as Float32Array, C = pts.geometry.attributes.color.array as Float32Array
  tde.grp.worldToLocal(_cam.copy(camera.position))
  const D = _cam.length(), cosShadow = Math.cos(Math.asin(Math.min(1, 2.6 / D)))
  // stream gas far from the hole has cooled and gone dark within months; only what falls back close in lights up again
  const cool = 1 - 0.85 * smooth(since, 1e5, 6e5)
  const radii: number[] = []
  for (let i = 0; i < sim.N; i++) {
    const o = i * 3, x = sim.pos[o], y = sim.pos[o + 1], z = sim.pos[o + 2], stt = sim.st[i]
    P[o] = x; P[o + 1] = y; P[o + 2] = z
    let k = 0, K = 5800
    if (stt === St.Star) k = 5 / sim.N // thousands of points on one spot: together, one star
    else if (stt === St.Free) { const r = Math.hypot(x, y, z); K = 3200 + 26000 * Math.min(1, 9 / r) ** 1.5; k = 0.9 * Math.max(cool, Math.min(1, 30 / r)); if (i % 7 === 0) radii.push(r) }
    else if (stt === St.Disk) { const r = Math.hypot(x, y, z); K = 12000 + 90000 / r; k = 1.1 }
    if (k > 0) {
      _q2.set(x - _cam.x, y - _cam.y, z - _cam.z)
      const q = _q2.length()
      if (q > D && -(_q2.x * _cam.x + _q2.y * _cam.y + _q2.z * _cam.z) / (q * D) > cosShadow) k = 0
    }
    const c = heat(K)
    C[o] = c[0] * k; C[o + 1] = c[1] * k; C[o + 2] = c[2] * k
  }
  pts.geometry.attributes.position.needsUpdate = pts.geometry.attributes.color.needsUpdate = true
  if (radii.length) { radii.sort((a, b) => a - b); tde.r50 = radii[radii.length >> 1]; tde.spread = radii[Math.floor(radii.length * 0.9)] }
  // camera: follow the star in, pull back as the stream unrolls, come back in for the disk
  const want = s.released < 0 ? Math.max(60, 4 * sim.comR()) : since < 2.5e5 ? THREE.MathUtils.clamp(2.6 * tde.spread, 60, 5000) : 90
  easeDistance(want * tde.n.rVis, tde.snap ? 1.25 : dt)
  tde.snap = false
  const days = (since * sim.tauS) / 86400, au = (r: number) => (r * sim.rsKm) / AU
  if (s.released < 0) hud(`The star plunges toward the hole · ${vnum(au(sim.comR()), 1)} AU away`, `Ngôi sao lao về phía hố đen · còn cách ${vnum(au(sim.comR()), 1)} AU`)
  else if (since < 2500) hud('Past the tidal radius: tides stretch the star into a long stream ("spaghettification")', 'Vượt bán kính thủy triều: lực triều kéo ngôi sao thành một dòng khí dài ("spaghetti hóa")')
  else if (s.firstReturn < 0) hud(`Day ${vnum(days)} · the stream spans ${vnum(au(tde.spread))} AU · about half escapes, half is bound`, `Ngày ${vnum(days)} · dòng khí dài ${vnum(au(tde.spread))} AU · khoảng một nửa thoát ra, một nửa bị giữ lại`)
  else if (!tde.done) hud(`Day ${vnum(days)} · returning gas collides and forms an accretion disk · ${Math.round(flare * 100)}% of peak brightness`, `Ngày ${vnum(days)} · khí quay về va vào nhau, tạo đĩa bồi tụ · độ sáng ${Math.round(flare * 100)}% so với đỉnh`)
  else {
    const b = tde.budget!, pc = (x: number) => Math.round(x * 100), y = vnum(days / 365.25, 1)
    hud(`After ${y} years the flare has faded (as t^−5/3). The star is not all gone: ${pc(b.swallowed)}% swallowed, ${pc(b.away)}% flung out for good, ${pc(b.back)}% still falling back, a trickle for decades · simulation over`,
      `Sau ${y} năm, vụ bùng sáng đã mờ (theo t^−5/3). Ngôi sao không bị nuốt hết: ${pc(b.swallowed)}% đã bị nuốt, ${pc(b.away)}% văng ra vĩnh viễn, ${pc(b.back)}% vẫn đang rơi về, nhỏ giọt thêm hàng chục năm · kết thúc mô phỏng`)
  }
}

// Eta Carinae collapses: iron core gives way, the shock breaks out a day later and blows the star apart; a black hole stays.
const COL_N = LITE ? 2000 : 5000
function startCollapse() {
  const R = etacar.rVis
  flyTo(etacar, 14 * R, etacar.view, () => {
    $('info').hidden = true
    const grp = new THREE.Group(), pts = particles(COL_N)
    grp.add(pts)
    etacar.group.add(grp)
    const v = new Float32Array(COL_N), dir = new Float32Array(COL_N * 3)
    for (let i = 0; i < COL_N; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, w = Math.sqrt(1 - u * u)
      dir.set([w * Math.cos(a), u, w * Math.sin(a)], i * 3)
      const clump = 0.5 + 0.5 * Math.sin(a * 5 + u * 7) * Math.cos(a * 3 - u * 4) // lumpy ejecta, as in real remnants
      v[i] = 3000 + 6000 * Math.random() ** 1.5 * (0.6 + 0.4 * clump) // km/s
    }
    col = { t: 0, pts, grp, v, dir, bh: null, r0: R, rs: (2.953 * 30) / UNIT, snr: null, lastYr: 0 }
  })
  toast(LANG === 'vi' ? 'Mô phỏng: nếu Eta Carinae sụp đổ ngay bây giờ' : 'Simulation: if Eta Carinae collapsed right now')
}
function stopCollapse() {
  if (!col) return
  col.grp.removeFromParent()
  col.pts.geometry.dispose(); (col.pts.material as THREE.Material).dispose()
  col.snr?.object.removeFromParent()
  if (col.bh) { col.bh.mesh.removeFromParent(); const i = bhs.findIndex((b) => b.bh === col!.bh); if (i >= 0) bhs.splice(i, 1) }
  etacarStar.group.visible = true
  etacar.rVis = col.r0
  col = null
}
/** Radius (ly) of the blast wave `yr` years after the explosion: coasting at ~5,000 km/s, then slowed as it sweeps up gas (Sedov, R ∝ t^0.4). */
const remnantLy = (yr: number) => (yr < 300 ? 0.0167 * yr : 5 * (yr / 300) ** 0.4)
const SNR_END = 1e5 // years: by then the shell has merged into the surrounding gas
/** After the what-if, the timeline tells the rest: the star before now, the remnant growing and fading, then the bare black hole. */
function remnantTimeline(c: NonNullable<typeof col>, before: boolean) {
  const y = cosmicYr, R = remnantLy(Math.max(0, y)), s = before ? 0 : smooth(y, 0, 30) * (1 - smooth(y, 0.6 * SNR_END, SNR_END))
  if (s > 0 && !c.snr) {
    c.snr = G.nebula(1, [1, 0.55, 0.35], [0.45, 0.7, 1], 3.3, 'snr')
    c.snr.object.quaternion.setFromUnitVectors(Z_AXIS, etacar.view!) // looking down the shell, like the real remnants
    etacar.group.add(c.snr.object)
  }
  if (c.snr) {
    c.snr.object.visible = s > 0
    if (s > 0) { c.snr.object.scale.setScalar(2 * R * LYU); c.snr.strength.value = s; c.snr.update(camera) }
  }
  // framing: the follow camera scales with rVis, so this zooms out with the shell and back in to the hole as it fades
  // (pulling back slower than the shell grows, so you see it spread: R^0.6 of the way)
  const shell = Math.log(Math.max(c.rs * 2, (R ** 0.6 * remnantLy(SNR_END) ** 0.4 * LYU) / 3)), k = smooth(y, 0.8 * SNR_END, SNR_END)
  etacar.rVis = before ? c.r0 : Math.exp(THREE.MathUtils.lerp(shell, Math.log(c.rs * 2), k))
  if (y !== c.lastYr) {
    const yrs = vnum(Math.round(y))
    if (before) hud('Eta Carinae before the collapse', 'Eta Carinae trước khi sụp đổ')
    else if (s > 0.05) hud(`Supernova remnant · ${yrs} years on · ${vnum(2 * R, R < 5 ? 1 : 0)} ly across`, `Tàn dư siêu tân tinh · ${yrs} năm sau · rộng ${vnum(2 * R, R < 5 ? 1 : 0)} năm ánh sáng`)
    else if (y > SNR_END) hud('The remnant has faded; the black hole remains, alone and nearly invisible (unless its companion star survived to feed it)', 'Tàn dư đã tan biến; chỉ còn lại hố đen, đơn độc và gần như vô hình (trừ khi sao bạn đồng hành còn sống sót để nuôi nó)')
  }
  c.lastYr = y
}
const SN_CURVE: [number, number][] = [[0, 0], [1, 1], [15, 0.8], [100, 0.55], [130, 0.15]] // relative glow after breakout
function updateCollapse(dt: number) {
  if (!col) return
  if ((flight?.node ?? focus) !== etacar) return stopCollapse()
  col.t += scenDt(dt)
  const s1 = col.t - 3, days = s1 < 0 ? 0 : 0.5 * (Math.exp(0.3 * s1) - 1)
  const before = !!col.bh && cosmicYr < -1 // after the simulation the timeline works: the past has the star, now and later the hole
  etacarStar.group.visible = s1 < 0.3 || before
  if (col.bh) {
    remnantTimeline(col, before)
    // fed only by gas falling back, which dies off as t^−5/3 (we arrive ~1 year after the blast): dark within a few years
    ;(col.bh.mesh.material as THREE.ShaderMaterial).uniforms.disk.value = 0.5 * (1 + Math.max(0, cosmicYr)) ** (-5 / 3)
  }
  const P = col.pts.geometry.attributes.position.array as Float32Array, C = col.pts.geometry.attributes.color.array as Float32Array
  const K = 4000 + 24000 * Math.exp(-days / 15), c = heat(K)
  for (let i = 0; i < COL_N; i++) {
    const r = s1 < 0 ? 0 : col.r0 + (col.v[i] * days * 86400) / UNIT, o = i * 3
    P[o] = col.dir[o] * r; P[o + 1] = col.dir[o + 1] * r; P[o + 2] = col.dir[o + 2] * r
    const k = s1 < 0 ? 0 : 0.35 + 0.65 * Math.exp(-days / 60)
    C[o] = c[0] * k; C[o + 1] = c[1] * k; C[o + 2] = c[2] * k
  }
  col.pts.geometry.attributes.position.needsUpdate = col.pts.geometry.attributes.color.needsUpdate = true
  // the flash itself (the replay sprite), bright at breakout and then on the supernova's own light curve
  if (s1 >= 0 && days < 130) {
    let i = 0
    while (i < SN_CURVE.length - 2 && SN_CURVE[i + 1][0] <= days) i++
    const [d0, a0] = SN_CURVE[i], [d1, a1] = SN_CURVE[i + 1], a = THREE.MathUtils.lerp(a0, a1, THREE.MathUtils.clamp((days - d0) / (d1 - d0), 0, 1))
    flash.visible = true
    flash.position.copy(etacar.vis)
    flash.quaternion.copy(camera.quaternion)
    flash.scale.setScalar(camera.position.distanceTo(etacar.vis) * (0.03 + 0.3 * a))
    flashMat.uniforms.a.value = a
  } else if (!replay) flash.visible = false
  if (s1 < 22) {
    const shell = col.r0 + (7000 * days * 86400) / UNIT
    easeDistance(Math.max(14 * col.r0, 3 * shell), dt)
    if (s1 < 0) hud('The iron core (~2 M☉) caves in in under a second and becomes a black hole, hidden inside the star. A burst of neutrinos escapes; the surface does not know yet.', 'Lõi sắt (~2 M☉) sụp đổ trong chưa tới một giây và trở thành hố đen, nằm khuất trong lòng ngôi sao. Một chớp neutrino thoát ra; bề mặt sao chưa hề hay biết.')
    else if (days < 2) hud('Shock breakout: the blast reaches the surface and the star tears open', 'Sóng xung kích xuyên ra bề mặt: ngôi sao bị xé toạc')
    else hud(`Day ${vnum(days)} · debris flying out at 3,000–9,000 km/s, now ${vnum((7000 * days * 86400) / AU)} AU from the centre`, `Ngày ${vnum(days)} · mảnh vỡ bay ra với tốc độ 3.000–9.000 km/s, đã cách tâm ${vnum((7000 * days * 86400) / AU)} AU`)
  } else if (!col.bh) {
    // what is left at the centre: a newborn black hole of ~30 M☉ (event horizon ~180 km), fed a little by fallback gas
    const rs = col.rs
    col.bh = G.blackHole(rs, 0.5)
    col.bh.orient.setFromUnitVectors(Y_UP, etacar.view!.clone().multiplyScalar(Math.cos(80 * DEG)).addScaledVector(V3().crossVectors(V3().crossVectors(etacar.view!, Y_UP).normalize(), etacar.view!).normalize(), Math.sin(80 * DEG)).normalize())
    etacar.group.add(col.bh.mesh)
    bhs.push({ n: etacar, bh: col.bh })
    col.pts.visible = false
    etacar.rVis = rs * 2
    flyTo(etacar, rs * 18, etacar.view, () => { $('info').hidden = true; cIdx = COSMIC_STEPS.length; renderRate(); setTimeout(() => col && toast(LANG === 'vi' ? 'Bấm ▶ để xem tàn dư siêu tân tinh lan rộng, hoặc kéo thời gian về trước để thấy lại ngôi sao' : 'Press ▶ to watch the supernova remnant spread, or drag the timeline back to see the star'), 5000) })
    toast(LANG === 'vi' ? 'Mảnh vỡ đã tản ra, lộ ra hố đen ~30 M☉ (rộng ~180 km). Khí rơi ngược vào còn nuôi đĩa bồi tụ, nhưng tắt dần trong vài năm' : 'The debris has cleared, revealing the ~30 M☉ black hole (~180 km across). Gas falling back still feeds a disk, fading within a few years')
  }
}
// ───────────── GW150914: two black holes merge ─────────────
// The inspiral and ringdown (gw.ts) slowed 50×; the ripples they send out travel at c across a sheet in the orbital plane;
// and at the merger, the real chirp.
const GW_SLOW = 50, GW_PLANE = 20000 // km: a few wavelengths of the waves at merger
const GW_L = 2 * 62 * 1.476625 // km: the final hole's Schwarzschild radius
const gwNode = deepNode({
  id: 'gw150914', name: 'GW150914', kind: 'blackhole', radius: GW_L, desc: 'Black-hole merger · the first gravitational waves detected (2015)',
  facts: [['Masses', '36 + 29 → 62 M☉'], ['Radiated', '3 M☉ as gravitational waves'], ['Distance', '~1.3 billion ly'], ['Detected', '14 Sep 2015 · LIGO']],
}, raDecToScene(120, -70, 1.3e9), GW_L / UNIT, undefined, extRoot) // position only roughly known: an arc across the southern sky
gwNode.view = gwNode.phys.clone().normalize() // from beyond, looking back toward home: the surveyed galaxies all lie that way
ABOUT.gw150914 = {
  text: 'Two black holes of 36 and 29 solar masses, 1.3 billion light years away, spiralled together and merged into one of 62. The missing 3 solar masses left as gravitational waves in a fifth of a second. On 14 September 2015 the ripple passed through Earth, and both LIGO detectors, 3,000 km apart, felt it 7 ms apart: the first direct detection of gravitational waves.',
  traits: ['Nobel Prize in Physics 2017', 'Peak power ~50 times the light of all stars in the observable universe', 'Stretched LIGO’s 4 km arms by a thousandth of a proton’s width', 'No light: it was heard, not seen'],
}
function startMerger() {
  const n = gwNode, b = gw150914()
  let audio: AudioContext | null = null
  try { audio = new AudioContext() } catch { /* no sound, still the pictures */ }
  const side = V3().crossVectors(n.view!, Y_UP).normalize(), up = V3().crossVectors(side, n.view!).normalize()
  flyTo(n, (GW_PLANE * 0.18) / UNIT, n.view!.clone().multiplyScalar(0.77).addScaledVector(up, 0.64).normalize(), () => {
    $('info').hidden = true
    const grp = new THREE.Group()
    grp.quaternion.setFromUnitVectors(Z_AXIS, up) // the sheet (and the orbit) in the plane facing `up`; we look down at 40°
    const mat = new THREE.ShaderMaterial({
      vertexShader: S.gwVert, fragmentShader: S.gwFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { ph: { value: new Float32Array(64) }, amp: { value: new Float32Array(64) }, lift: { value: 0.08 }, fade: { value: 0 } },
    })
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 300, 300), mat)
    sheet.scale.setScalar(GW_PLANE / UNIT)
    sheet.frustumCulled = false
    grp.add(sheet)
    const holes = [b.rs1, b.rs2, b.rsf].map((rs) => { const h = G.blackHole(rs / UNIT, 0); grp.add(h.mesh); return h })
    n.group.add(grp)
    gw = { n, b, t: 0, dur: (b.tMerge + 0.03) * GW_SLOW + 8, grp, holes, mat, sheet, audio, played: false }
  })
  toast(LANG === 'vi' ? 'GW150914: hai hố đen 36 và 29 M☉ xoáy vào nhau (chậm lại 50 lần) · bật loa để nghe' : 'GW150914: black holes of 36 and 29 M☉ spiral together (slowed 50×) · turn the sound on')
}
function stopMerger() {
  if (!gw) return
  gw.grp.removeFromParent()
  gw.sheet.geometry.dispose(); gw.mat.dispose()
  for (const h of gw.holes) { h.mesh.geometry.dispose(); (h.mesh.material as THREE.Material).dispose() }
  gw.audio?.close()
  gw = null
}
/** The real chirp, 0.3 s from 30 Hz to the ringdown, pitched up 3× (most speakers can't play 30–250 Hz). */
function playChirp(ctx: AudioContext, b: ReturnType<typeof gw150914>) {
  ctx.resume()
  const sr = ctx.sampleRate, buf = ctx.createBuffer(1, Math.ceil((b.tMerge + 0.03) * sr), sr), x = buf.getChannelData(0)
  for (let i = 0; i < x.length; i++) { const s = b.at(i / sr); x[i] = 0.5 * s.amp * Math.cos(3 * s.phase) * Math.min(1, i / (0.05 * sr)) }
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.connect(ctx.destination)
  src.start()
}
function updateMerger(dt: number) {
  if (!gw) return
  if ((flight?.node ?? focus) !== gw.n) return stopMerger()
  const g = gw, b = g.b
  g.t = Math.min(g.dur, g.t + scenDt(dt))
  const tr = g.t / GW_SLOW, now = b.at(tr)
  // the holes circle their centre of mass, the lighter one farther out; after the merger, one hole
  const [h1, h2, hf] = g.holes, phi = now.phase / 2
  h1.mesh.visible = h2.mesh.visible = !now.merged
  hf.mesh.visible = now.merged
  if (!now.merged) {
    const r1 = (now.sep * b.m2) / b.M / UNIT, r2 = (now.sep * b.m1) / b.M / UNIT
    h1.mesh.position.set(Math.cos(phi) * r1, Math.sin(phi) * r1, 0)
    h2.mesh.position.set(-Math.cos(phi) * r2, -Math.sin(phi) * r2, 0)
  }
  for (const h of g.holes) if (h.mesh.visible) h.update(camera, _res)
  // stay close enough to see the holes as they draw in, then pull back to watch the last ripple leave
  easeDistance((tr < b.tMerge ? Math.max(3.5 * now.sep, 1200) : 9000) / UNIT, dt)
  // the ripples: phase and strength at the retarded time, one sample per 1/63 of the sheet's radius
  const ph = g.mat.uniforms.ph.value as Float32Array, amp = g.mat.uniforms.amp.value as Float32Array
  for (let k = 0; k < 64; k++) { const s = b.at(tr - ((k / 63) * GW_PLANE) / C_GW); ph[k] = s.phase; amp[k] = s.amp }
  g.mat.uniforms.fade.value = Math.min(1, g.t / 1.5)
  if (!g.played && now.merged && !scenPaused && g.audio) { g.played = true; playChirp(g.audio, b) }
  if (!now.merged) hud(`${vnum(now.sep)} km apart, ${vnum(now.f / 2)} orbits a second · waves at ${vnum(now.f)} Hz · slowed ${GW_SLOW}×`, `Cách nhau ${vnum(now.sep)} km, ${vnum(now.f / 2)} vòng mỗi giây · sóng ${vnum(now.f)} Hz · chậm lại ${GW_SLOW} lần`)
  else if (tr < b.tMerge + 0.03) hud('Merger! 3 Suns’ worth of mass leaves as gravitational waves · listen: the real chirp, pitched up 3×', 'Hợp nhất! Khối lượng bằng 3 Mặt Trời biến thành sóng hấp dẫn · nghe: tiếng "chirp" thật, nâng cao độ 3 lần')
  else hud('The ripple sets out. 1.3 billion years later, on 14 Sep 2015, it stretched LIGO’s 4 km arms by a thousandth of a proton', 'Gợn sóng lên đường. 1,3 tỷ năm sau, ngày 14/9/2015, nó làm hai cánh tay dài 4 km của LIGO co giãn một phần nghìn đường kính proton')
}

function stopScenarios() { stopTDE(); stopCollapse(); stopMerger(); replay = null; flash.visible = false; scenPaused = false; scenSpeed = 1 }
const COL_END = 25 // s: the debris has cleared and the black hole is revealed (s1 = 22); the cosmic timeline takes over

/** The running simulation, if any: it takes over the time bar (scrub, pause, speed) until it's done. */
function scenClock(): { t: number; dur: number; label: string; seek: (x: number) => void } | null {
  const vi = LANG === 'vi', day = (d: number) => (vi ? `Ngày ${vnum(d)}` : `Day ${vnum(d)}`)
  if (gw) {
    const g = gw, tr = g.t / GW_SLOW
    return { t: g.t, dur: g.dur, label: tr < g.b.tMerge ? `−${vnum((g.b.tMerge - tr) * 1000)} ms` : vi ? 'Hợp nhất' : 'Merged', seek: (x) => { g.t = x; g.played = x / GW_SLOW > g.b.tMerge } }
  }
  if (tde) {
    const s = tde.sim.s
    return { t: tde.tt, dur: tde.dur, label: s.released < 0 ? (vi ? 'Lao vào' : 'Plunging in') : day(((s.tau - s.released) * tde.sim.tauS) / 86400), seek: tdeSeek }
  }
  if (col && !col.bh) {
    const s1 = col.t - 3
    return { t: col.t, dur: COL_END, label: s1 < 0 ? (vi ? 'Lõi sụp đổ' : 'Core collapse') : day(0.5 * (Math.exp(0.3 * s1) - 1)), seek: (x) => (col!.t = Math.min(x, COL_END)) }
  }
  if (replay) {
    const c = replay.curve
    return { t: replay.t, dur: REPLAY_S, label: day(c[c.length - 1][0] * (replay.t / REPLAY_S) ** 2), seek: (x) => { replay!.t = x; replay!.shown = -1 } }
  }
  return null
}

// ───────────── The night sky from where you stand ─────────────
// A planetarium view: the camera stands on the real, turning Earth (real scale, so the Sun and Moon have their true size),
// the ground hides everything below the horizon, the air scatters daylight, and stars come out as the Sun sets.
type Place = { lat: number; lon: number; name: string }
let skyPlace: Place | null = null
try { skyPlace = JSON.parse(localStorage.getItem('skyPlace') ?? 'null') } catch {}
const skyDir = (az: number, alt: number, out: THREE.Vector3) =>
  out.copy(sky!.north).multiplyScalar(Math.cos(alt) * Math.cos(az)).addScaledVector(sky!.east, Math.cos(alt) * Math.sin(az)).addScaledVector(sky!.up, Math.sin(alt))
/** Altitude and azimuth (degrees, azimuth from north through east) of a direction. */
function altAz(d: THREE.Vector3): [number, number] {
  const { up, north, east } = sky!
  return [Math.asin(THREE.MathUtils.clamp(d.dot(up), -1, 1)) / DEG, ((Math.atan2(d.dot(east), d.dot(north)) / DEG) + 360) % 360]
}
const _sd = V3()
const skyLabel = (n: Node) => n !== earth && _sd.subVectors(n.vis, camera.position).dot(sky!.up) > 0 &&
  (n === sun || n.b.id === 'moon' || n.b.kind === 'planet' || n.b.kind === 'satellite' || n.b.kind === 'comet' || (isDeep(n) && skyNight > 0.3)) // star names once stars are out

// Ground: everything below the horizon, drawn last so it hides what has set.
const groundMat = new THREE.ShaderMaterial({
  vertexShader: S.skyVert, transparent: true, depthTest: false, depthWrite: false, side: THREE.BackSide,
  uniforms: { up: { value: V3() }, day: { value: 0 } },
  fragmentShader: /* glsl */ `uniform vec3 up; uniform float day; varying vec3 vDir;
void main(){ float h = dot(normalize(vDir), up); float a = smoothstep(0.004, -0.004, h); if (a <= 0.0) discard;
  vec3 c = mix(vec3(0.010, 0.012, 0.018), vec3(0.09, 0.10, 0.08), day) * (1.0 + 1.5 * exp(h * 30.0)); // hazier toward the horizon
  gl_FragColor = vec4(c, a); }`,
})
const groundMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), groundMat)
groundMesh.renderOrder = 50
groundMesh.frustumCulled = false
groundMesh.visible = false
scene.add(groundMesh)

// Planets as the bright points they are to the eye (at real scale their discs are far below a pixel).
const SKY_PLANETS: [string, [number, number, number]][] = [ // id, colour
  ['mercury', [0.9, 0.85, 0.8]], ['venus', [1, 0.97, 0.88]], ['mars', [1, 0.6, 0.4]], ['jupiter', [1, 0.93, 0.82]],
  ['saturn', [1, 0.9, 0.7]], ['uranus', [0.75, 0.95, 1]], ['neptune', [0.6, 0.75, 1]],
  ['iss', [1, 1, 1]], // (the last point: the ISS, placed from its look angles, not the scene)
]
const skyPlanetFade = { value: 1 }
const skyPlanets = (() => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SKY_PLANETS.length * 3), 3))
  g.setAttribute('mag', new THREE.BufferAttribute(new Float32Array(SKY_PLANETS.length), 1))
  g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(SKY_PLANETS.flatMap(([, c]) => c)), 3))
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    vertexShader: S.starVert, fragmentShader: S.starFrag, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { scale: { value: DPR }, limit: { value: 6.5 }, fade: skyPlanetFade },
  }))
  p.renderOrder = -8
  p.frustumCulled = false
  p.visible = false
  scene.add(p)
  return p
})()
const planetMag = (n: Node) => magOf(n.b.id, toJD(simMs))
// Bright moons for the telescope: sub-pixel discs that rasterise to nothing, drawn as points at their mean opposition
// magnitude (drawn before the planets, so one passing behind its planet's disc is hidden by it).
const SCOPE_MOONS: [string, number][] = [['io', 5.0], ['europa', 5.3], ['ganymede', 4.6], ['callisto', 5.7], ['titan', 8.4], ['rhea', 9.7], ['tethys', 10.2], ['dione', 10.4], ['iapetus', 11.0], ['enceladus', 11.7], ['titania', 13.9], ['oberon', 14.1], ['triton', 13.5], ['phobos', 11.3], ['deimos', 12.4]]
const scopeMoons = (() => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SCOPE_MOONS.length * 3), 3))
  g.setAttribute('mag', new THREE.BufferAttribute(Float32Array.from(SCOPE_MOONS.map(([, m]) => m)), 1))
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SCOPE_MOONS.length * 3).fill(1), 3))
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `attribute float mag; attribute vec3 color; uniform float scale; uniform float limit; varying vec3 vCol; varying float vA;
void main(){ vec3 d = (viewMatrix * vec4(position, 0.0)).xyz; gl_Position = projectionMatrix * vec4(d, 1.0); gl_Position.z = gl_Position.w * 0.999998;
  float m = limit - mag; gl_PointSize = scale * clamp(1.4 + 0.32 * m, 1.3, 4.0); vA = clamp(0.12 + 0.11 * m, 0.0, 1.0); vCol = color; }`,
    fragmentShader: S.starFrag, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { scale: { value: DPR }, limit: { value: 12 }, fade: { value: 1 } },
  }))
  p.renderOrder = -8
  p.frustumCulled = false
  p.visible = false
  scene.add(p)
  return p
})()

// Compass points on the horizon.
const COMPASS = LANG === 'vi' ? ['B', 'ĐB', 'Đ', 'ĐN', 'N', 'TN', 'T', 'TB'] : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
const compassEls = COMPASS.map((c, i) => {
  const el = document.createElement('div')
  el.className = 'label compass' + (i % 2 ? ' minor' : '')
  el.innerHTML = `<span>${c}</span>`
  el.style.display = 'none'
  labelLayer.appendChild(el)
  return el
})
const dirName = (az: number) => COMPASS[Math.round(az / 45) % 8]
const issEl = document.createElement('div')
issEl.className = 'label satellite'
issEl.innerHTML = '<i></i><span>ISS</span>'
issEl.style.display = 'none'
labelLayer.appendChild(issEl)

// ISS passes over the chosen place (SGP4 from CelesTrak's latest elements, cached 2 h; a bundled snapshot offline).
let passes: typeof import('./passes') | null = null, issRec: import('satellite.js').SatRec | null = null
async function loadIss() {
  if (issRec) return
  const [p, list] = await Promise.all([import('./passes'), loadGroup(SAT_GROUPS.find((g) => g.id === 'stations')!)])
  passes = p
  issRec = list.find((s) => s.norad === 25544)?.rec ?? null
}
async function renderPasses() {
  const list = $('iss-list'), vi = LANG === 'vi', s = sky!
  list.innerHTML = `<li class="note">${vi ? 'Đang tính…' : 'Working it out…'}</li>`
  await loadIss()
  if (!issRec || !passes || !sky) { list.innerHTML = `<li class="note">${vi ? 'Không tải được quỹ đạo ISS.' : 'Couldn’t load the ISS orbit.'}</li>`; return }
  const all = passes.findPasses(issRec, s.lat, s.lon, simMs - 5 * 60e3, 10).filter((p) => p.maxEl >= 10)
  const seen = all.filter((p) => p.visible)
  const when = (t: number) => new Date(t).toLocaleString(LOCALE, { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })
  list.replaceChildren()
  const note = (txt: string) => list.append(Object.assign(document.createElement('li'), { className: 'note', textContent: txt }))
  note(seen.length
    ? vi ? `${seen.length} lần thấy được bằng mắt trong 10 ngày tới (giờ trên máy bạn):` : `${seen.length} naked-eye passes in the next 10 days (your device's time):`
    : vi ? 'Không có lần nào thấy được trong 10 ngày tới: ISS chỉ sáng khi trời đã tối mà nó vẫn còn nắng. Các lần bay qua khác:' : 'No visible passes in the next 10 days: the ISS only shines when your sky is dark but it is still in sunlight. Other passes:')
  for (const p of (seen.length ? seen : all).slice(0, 8)) {
    const v = p.visible, li = document.createElement('li'), b = document.createElement('button')
    const from = v ? v.from : p.rise, to = v ? v.to : p.set
    b.className = 'ev-go'
    b.textContent = vi ? 'Xem' : 'Show'
    b.onclick = () => showPass(p)
    li.innerHTML = `<div><b></b><small></small></div><span class="pass-acts"></span>`
    li.querySelector('b')!.textContent = when(from)
    li.querySelector('small')!.textContent = `${Math.max(1, Math.round((to - from) / 60e3))} ${vi ? 'phút' : 'min'} · ${vi ? 'cao nhất' : 'max'} ${Math.round(v ? v.maxEl : p.maxEl)}° · ${dirName(v ? v.fromAz : p.riseAz)} → ${dirName(v ? v.toAz : p.setAz)}`
      + (v ? '' : ` · ${vi ? 'không thấy được' : 'not visible'}`)
    const acts = li.querySelector('.pass-acts')!
    if (v) { // reminders only make sense for passes you can see
      const bell = document.createElement('button'), cal = document.createElement('button')
      bell.className = 'pass-ic'; cal.className = 'pass-ic'
      bell.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/></svg>'
      cal.innerHTML = '<svg aria-hidden="true"><use href="#i-cal"/></svg>'
      const on = () => reminders.some((r) => r.t === v.from)
      const mark = () => { bell.classList.toggle('on', on()); bell.setAttribute('aria-pressed', String(on())); bell.title = bell.ariaLabel = vi ? (on() ? 'Bỏ nhắc' : 'Nhắc tôi 5 phút trước') : on() ? 'Cancel reminder' : 'Remind me 5 minutes before' }
      mark()
      bell.onclick = () => toggleReminder(p, s.name).then(mark)
      cal.title = cal.ariaLabel = vi ? 'Thêm vào lịch (.ics)' : 'Add to calendar (.ics)'
      cal.onclick = () => downloadIcs(p, s.name)
      if (v.from > Date.now()) acts.append(bell) // no point reminding about a pass in (simulated) past
      acts.append(cal)
    }
    acts.append(b)
    list.append(li)
  }
}
// Reminders: a notification 5 min before, while the page is open (kept across reloads), or a calendar file that works
// with the page closed. ponytail: no Web Push server, so no alerts with the tab closed; the .ics covers that.
type Reminder = { t: number; title: string; body: string }
let reminders: Reminder[] = []
try { reminders = (JSON.parse(localStorage.getItem('issReminders') ?? '[]') as Reminder[]).filter((r) => r.t > Date.now()) } catch {}
const reminderTimers = new Map<number, number>()
function armReminder(r: Reminder) {
  const wait = r.t - 5 * 60e3 - Date.now()
  if (wait < -5 * 60e3) return // already over
  reminderTimers.set(r.t, window.setTimeout(() => {
    if ('Notification' in window && Notification.permission === 'granted') new Notification(r.title, { body: r.body, icon: 'favicon.svg', tag: 'iss-' + r.t })
    else toast(r.title + ' · ' + r.body)
    reminders = reminders.filter((x) => x !== r); saveReminders()
  }, Math.max(0, wait)))
}
const saveReminders = () => { try { localStorage.setItem('issReminders', JSON.stringify(reminders)) } catch {} }
reminders.forEach(armReminder)
function passText(p: import('./passes').Pass, place: string) {
  const v = p.visible!, vi = LANG === 'vi', hm = new Date(v.from).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })
  return {
    title: vi ? `ISS bay qua ${place} lúc ${hm}` : `ISS over ${place} at ${hm}`,
    body: vi ? `Xuất hiện ở hướng ${dirName(v.fromAz)}, cao nhất ${Math.round(v.maxEl)}°, biến mất ở hướng ${dirName(v.toAz)}. Trông như một ngôi sao rất sáng di chuyển đều, không nhấp nháy.`
      : `Appears in the ${dirName(v.fromAz)}, up to ${Math.round(v.maxEl)}°, vanishes in the ${dirName(v.toAz)}. Looks like a very bright star moving steadily, without blinking.`,
  }
}
async function toggleReminder(p: import('./passes').Pass, place: string) {
  const t = p.visible!.from, have = reminders.find((r) => r.t === t)
  if (have) {
    clearTimeout(reminderTimers.get(t)); reminderTimers.delete(t)
    reminders = reminders.filter((r) => r !== have); saveReminders()
    return
  }
  if (!('Notification' in window)) return toast(LANG === 'vi' ? 'Trình duyệt này không hỗ trợ thông báo; hãy dùng nút thêm vào lịch.' : 'This browser can’t show notifications; use Add to calendar instead.')
  if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted')
    return toast(LANG === 'vi' ? 'Bạn chưa cho phép thông báo; hãy dùng nút thêm vào lịch.' : 'Notifications are blocked; use Add to calendar instead.')
  const r = { t, ...passText(p, place) }
  reminders.push(r); saveReminders(); armReminder(r)
  toast(LANG === 'vi' ? 'Sẽ nhắc bạn 5 phút trước (khi trang còn mở)' : 'You’ll get a reminder 5 minutes before (while this page is open)')
}
function downloadIcs(p: import('./passes').Pass, place: string) {
  const v = p.visible!, { title, body } = passText(p, place)
  const ts = (t: number) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const esc = (x: string) => x.replace(/[\;,]/g, (c) => '\\' + c)
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Atlas of Space//ISS passes//EN', 'BEGIN:VEVENT', `UID:iss-${Math.round(v.from)}@atlas-of-space`, `DTSTAMP:${ts(Date.now())}`,
    `DTSTART:${ts(v.from - 60e3)}`, `DTEND:${ts(v.to + 60e3)}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(body)}`, `LOCATION:${esc(place)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT10M', `DESCRIPTION:${esc(title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: `iss-${new Date(v.from).toISOString().slice(0, 10)}.ics` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

function showPass(p: import('./passes').Pass) {
  const v = p.visible, from = v ? v.from : p.rise
  setTime(from - 45e3)
  rateIdx = LADDER.findIndex((r) => r[0] === 1); paused = false; renderRate()
  // look at the middle of the part you can see (the whole pass if none), wide enough to follow it across
  const a0 = (v ? v.fromAz : p.riseAz) * DEG, a1 = (v ? v.toAz : p.setAz) * DEG, mid = Math.atan2(Math.sin(a0) + Math.sin(a1), Math.cos(a0) + Math.cos(a1)) / DEG
  Object.assign(sky!, { az: v ? mid : p.maxAz, alt: Math.min(v ? v.maxEl : p.maxEl, 55) * 0.6, fov: 100 })
  $('iss-list').hidden = true
  $('sky-iss').setAttribute('aria-expanded', 'false')
  toast(LANG === 'vi' ? `ISS xuất hiện ở hướng ${dirName(v ? v.fromAz : p.riseAz)} sau 45 giây, bay về hướng ${dirName(v ? v.toAz : p.setAz)}` : `The ISS appears in the ${dirName(v ? v.fromAz : p.riseAz)} in 45 s, heading ${dirName(v ? v.toAz : p.setAz)}`)
}
$('sky-iss').onclick = () => {
  const list = $('iss-list'), open = list.hidden
  list.hidden = !open
  $('sky-iss').setAttribute('aria-expanded', String(open))
  if (open) renderPasses()
  $('tonight-list').hidden = true; $('sky-tonight').setAttribute('aria-expanded', 'false')
}

// Tonight from the chosen place: the dark hours, the Moon, the planets and the best deep-sky objects, each with when it
// stands highest; "Show" sets the clock there and turns you to face it.
function renderTonight() {
  const list = $('tonight-list'), vi = LANG === 'vi', s = sky!, r = tonight(s.lat, s.lon, simMs)
  const hm = (t: number) => new Date(t).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })
  const note = (txt: string, cls = 'note') => list.append(Object.assign(document.createElement('li'), { className: cls, textContent: txt }))
  list.replaceChildren()
  if (!r.night) return note(vi ? 'Mặt Trời không lặn trong 24 giờ tới (ngày địa cực): không có đêm.' : 'The Sun doesn’t set in the next 24 hours (midnight sun): no night.')
  const already = r.night[0] - simMs < 60e3 // started after sunset: say so rather than calling now "sunset"
  note(`${already ? (vi ? 'Đang là đêm' : 'Night now') : `${vi ? 'Mặt Trời lặn' : 'Sunset'} ${hm(r.night[0])}`} · ${vi ? 'Mặt Trời mọc' : 'sunrise'} ${hm(r.night[1])} · ` +
    (r.dark ? `${vi ? 'tối hẳn' : 'fully dark'} ${hm(r.dark[0])}–${hm(r.dark[1])}` : vi ? 'trời không tối hẳn (Mặt Trời không xuống quá 18°)' : 'never fully dark (Sun stays above −18°)'))
  const row = (id: string, sub: string, x: Seen, fov: number) => {
    const n = byId.get(id), li = document.createElement('li'), b = document.createElement('button')
    li.innerHTML = '<div><b></b><small></small></div>'
    li.querySelector('b')!.textContent = n?.b.name ?? id
    li.querySelector('small')!.textContent = `${sub}${hm(x.from)}–${hm(x.to)} · ${vi ? 'cao nhất' : 'highest'} ${Math.round(x.alt)}° ${dirName(x.az)} ${vi ? 'lúc' : 'at'} ${hm(x.best)}`
    b.className = 'ev-go'
    b.textContent = vi ? 'Xem' : 'Show'
    b.onclick = () => {
      setTime(x.best)
      Object.assign(s, { az: x.az, alt: Math.min(x.alt, 70), fov })
      const m = byId.get(id)
      if (m) select(m)
    }
    li.append(b)
    list.append(li)
  }
  if (r.moon) row('moon', `${Math.round(r.moon.lit * 100)}% ${vi ? 'được chiếu sáng' : 'lit'} · `, r.moon, 30)
  else note(vi ? 'Mặt Trăng không lên trong đêm nay.' : 'The Moon stays down tonight.')
  if (r.planets.length) note(vi ? 'Hành tinh thấy bằng mắt thường' : 'Planets to the naked eye', 'note sec')
  for (const p of r.planets) row(p.id, `${vi ? 'cấp sao' : 'mag'} ${p.mag.toFixed(1)} · `, p, 40)
  if (r.deep.length) note(vi ? 'Vật thể sâu (cao trên 15°, lúc trời tối)' : 'Deep sky (above 15°, once dark)', 'note sec')
  for (const d of r.deep) row(d.id, `${d.mag < 5 ? (vi ? 'mắt thường' : 'naked eye') : d.mag < 7 ? (vi ? 'ống nhòm' : 'binoculars') : vi ? 'kính thiên văn' : 'telescope'} · `, d, 25)
}
$('sky-tonight').onclick = () => {
  const list = $('tonight-list'), open = list.hidden
  list.hidden = !open
  $('sky-tonight').setAttribute('aria-expanded', String(open))
  if (open) { loadDeepData(); renderTonight() }
  $('iss-list').hidden = true; $('sky-iss').setAttribute('aria-expanded', 'false')
}

/** Under the night sky, searching for something turns you to face it, or tells you when it rises. */
function lookInSky(n: Node) {
  const s = sky!, vi = LANG === 'vi', d = vA.subVectors(n.vis, camera.position).normalize(), [alt, az] = altAz(d)
  select(n)
  if (alt > -0.5) {
    Object.assign(s, { az, alt: Math.min(alt, 70), fov: Math.min(s.fov, 60) })
    return toast(`${n.b.name} · ${dirName(az)} · ${Math.round(alt)}°`)
  }
  // below the horizon: the Sun, Moon and planets by id, anything else by its (fixed) direction
  let src: Src = n.b.id
  if (n !== sun && !(n.b.id in PLANET_EL) && n.b.id !== 'moon') {
    const e = [d.x, -d.z, d.y], c = Math.cos(OBLIQ), sn = Math.sin(OBLIQ) // scene → ecliptic → equatorial J2000
    src = [Math.atan2(e[1] * c - e[2] * sn, e[0]) / DEG, Math.asin(THREE.MathUtils.clamp(e[1] * sn + e[2] * c, -1, 1)) / DEG]
  }
  const rise = runs((t) => altAzAt(src, s.lat, s.lon, t)[0] + 0.57, simMs, simMs + 24 * 3600e3)[0]
  if (!rise) return toast(vi ? `${n.b.name} ở dưới đường chân trời và không mọc trong 24 giờ tới ở nơi bạn đứng` : `${n.b.name} is below the horizon and doesn’t rise in the next 24 hours from here`)
  const raz = altAzAt(src, s.lat, s.lon, rise[0])[1], hm = new Date(rise[0]).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })
  Object.assign(s, { az: raz, alt: 10 })
  toast(vi ? `${n.b.name} đang ở dưới đường chân trời · mọc lúc ${hm} ở hướng ${dirName(raz)}` : `${n.b.name} is below the horizon · rises at ${hm} in the ${dirName(raz)}`)
}


function skyFrame() {
  const s = sky!, q = earth.mesh!.quaternion, la = s.lat * DEG, lo = s.lon * DEG
  s.up.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)).applyQuaternion(q)
  const pole = V3().set(0, 1, 0).applyQuaternion(q)
  s.north.copy(pole).addScaledVector(s.up, -pole.dot(s.up)).normalize()
  s.east.crossVectors(s.north, s.up)
}
let skyHudAt = 0, skyNight = 1
function updateSky() {
  const s = sky!
  skyFrame()
  camera.position.copy(earth.vis).addScaledVector(s.up, earth.rVis * 1.0002)
  if (scope) updateScope(s)
  scopeMoons.visible = !!scope
  if (scope) {
    const P = scopeMoons.geometry.attributes.position.array as Float32Array, C = scopeMoons.geometry.attributes.color.array as Float32Array
    SCOPE_MOONS.forEach(([id], i) => {
      const n = byId.get(id)
      if (!n) { C.fill(0, i * 3, i * 3 + 3); return }
      vC.subVectors(n.vis, camera.position).normalize().toArray(P, i * 3)
      C.fill(1, i * 3, i * 3 + 3)
    })
    scopeMoons.geometry.attributes.position.needsUpdate = scopeMoons.geometry.attributes.color.needsUpdate = true
    ;(scopeMoons.material as THREE.ShaderMaterial).uniforms.limit.value = 2.7 + 5 * Math.log10(scope.s.D) // telescopic limiting magnitude
  }
  controls.target.copy(camera.position).add(skyDir(s.az * DEG, s.alt * DEG, vA))
  setUp(s.up)
  camera.lookAt(controls.target)
  if (camera.fov !== s.fov) { camera.fov = s.fov; camera.updateProjectionMatrix() }
  // daylight: stars come out through twilight, the Milky Way only once it's properly dark
  const [sunAlt] = altAz(vB.subVectors(sun.vis, camera.position).normalize())
  const night = (skyNight = smooth(-sunAlt, 1, 12))
  skyStarFade.value *= night
  skyMat.uniforms.gain.value *= smooth(-sunAlt, 10, 18)
  skyPlanetFade.value = 0.25 + 0.75 * night
  constFade.value = 0.35 + 0.65 * night
  groundMat.uniforms.up.value.copy(s.up)
  altazGrid.matrix.makeBasis(s.east, s.up, s.north)
  altazGrid.visible = !!layers.altaz; eqGrid.visible = !!layers.eqgrid
  groundMat.uniforms.day.value = smooth(sunAlt, -8, 6)
  // planets
  const P = skyPlanets.geometry.attributes.position.array as Float32Array, M = skyPlanets.geometry.attributes.mag.array as Float32Array
  SKY_PLANETS.forEach(([id], i) => {
    if (id === 'iss') return
    const n = byId.get(id)!
    const dist = vC.subVectors(n.vis, camera.position).length()
    vC.divideScalar(dist).toArray(P, i * 3)
    M[i] = planetMag(n)
    // once the real disc is resolved (through a telescope), the point gives way to it
    const discPx = (n.rVis / dist) * innerHeight / (2 * Math.tan(camera.fov * DEG / 2)), k = 1 - THREE.MathUtils.smoothstep(discPx, 1.2, 3.5)
    const Cc = skyPlanets.geometry.attributes.color.array as Float32Array, base = SKY_PLANETS[i][1]
    Cc[i * 3] = base[0] * k; Cc[i * 3 + 1] = base[1] * k; Cc[i * 3 + 2] = base[2] * k
  })
  // the ISS: bright (magnitude ~ −1.8 at 1,000 km) only while sunlit above a dark sky
  const iss = issRec && passes ? passes.lookAt(issRec, s.lat, s.lon, simMs) : null, k = SKY_PLANETS.length - 1
  const issOn = !!iss && iss.el > 0 && iss.lit && sunAlt < -4
  const C = skyPlanets.geometry.attributes.color.array as Float32Array
  C.fill(issOn ? 1 : 0, k * 3, k * 3 + 3)
  if (iss) { skyDir(iss.az * DEG, iss.el * DEG, vC).toArray(P, k * 3); M[k] = -1.8 + 5 * Math.log10(Math.max(iss.range, 400) / 1000) }
  skyPlanets.geometry.attributes.position.needsUpdate = skyPlanets.geometry.attributes.mag.needsUpdate = skyPlanets.geometry.attributes.color.needsUpdate = true
  proj.copy(camera.position).add(vC).project(camera)
  const issLabelOn = issOn && proj.z < 1 && Math.abs(proj.x) < 1.05 && Math.abs(proj.y) < 1.05
  issEl.style.display = issLabelOn ? '' : 'none'
  if (issLabelOn) issEl.style.transform = `translate(${(((proj.x + 1) / 2) * innerWidth).toFixed(1)}px, ${(((1 - proj.y) / 2) * innerHeight).toFixed(1)}px)`
  // compass
  const W = innerWidth, Hh = innerHeight
  compassEls.forEach((el, i) => {
    proj.copy(camera.position).add(skyDir(i * 45 * DEG, 1.5 * DEG, vC)).project(camera)
    const on = proj.z < 1 && Math.abs(proj.x) < 1.05 && Math.abs(proj.y) < 1.05
    el.style.display = on ? '' : 'none'
    if (on) el.style.transform = `translate(${(((proj.x + 1) / 2) * W).toFixed(1)}px, ${(((1 - proj.y) / 2) * Hh).toFixed(1)}px)`
  })
  if (realT - skyHudAt > 0.5) { skyHudAt = realT; skyHud(sunAlt) }
}
function skyHud(sunAlt: number) {
  const vi = LANG === 'vi'
  const state = sunAlt > 0 ? (vi ? 'Ban ngày' : 'Daytime') : sunAlt > -12 ? (vi ? 'Chạng vạng' : 'Twilight') : vi ? 'Ban đêm' : 'Night'
  const up: [number, string][] = []
  const moon = byId.get('moon')!
  const [ma, mz] = altAz(vA.subVectors(moon.vis, camera.position).normalize())
  if (ma > 0) {
    const lit = (1 - Math.cos(moon.rel.angleTo(vB.copy(earth.phys).negate()))) / 2
    up.push([-12, `${moon.b.name} ${dirName(mz)} ${Math.max(1, Math.round(ma))}° (${Math.round(lit * 100)}%)`])
  }
  SKY_PLANETS.slice(0, 5).forEach(([id]) => { // the five you can see by eye
    const n = byId.get(id)!, [a, z] = altAz(vA.subVectors(n.vis, camera.position).normalize())
    if (a > 0) up.push([planetMag(n), `${n.b.name} ${dirName(z)} ${Math.max(1, Math.round(a))}°`])
  })
  up.sort((a, b) => a[0] - b[0])
  $('sky-now').textContent = `${state} · ` + (up.length ? (vi ? 'Đang ở trên trời: ' : 'Up now: ') + up.map((u) => u[1]).join(', ') : vi ? 'Không có hành tinh nào trên đường chân trời' : 'No planets above the horizon')
}

// ───────────── Telescope ─────────────
// Look through a real instrument: the eyepiece sets the true field, the aperture the finest detail, the air the blur and
// shimmer. With something picked, the mount tracks it (a motor drive); dragging nudges the view and lets it drift again.
const ALBEDO: Record<string, number> = { mercury: 0.14, venus: 0.69, mars: 0.17, jupiter: 0.54, saturn: 0.5, uranus: 0.49, neptune: 0.44 } // geometric albedo
type ScopeState = { s: (typeof SCOPES)[number]; e: number; seeing: number; track: boolean }
let scope: ScopeState | null = null
let wheelAt = 0, scopeFovBefore = 70
const _buf = new THREE.Vector2()
function scopePrefs(): { id?: string; f?: number; seeing?: string } { try { return JSON.parse(localStorage.getItem('scope') ?? '{}') ?? {} } catch { return {} } }
function setScope(on: boolean, opt: { scope?: string; eyepiece?: number; seeing?: string; track?: boolean } = {}) {
  if (on && !sky) return
  if (on) {
    const pref = scopePrefs(), was = scope
    const s = SCOPES.find((x) => x.id === (opt.scope ?? was?.s.id ?? pref.id)) ?? SCOPES[3], eps = usableEyepieces(s)
    const wantF = opt.eyepiece ?? (was && was.s === s ? eps[was.e]?.f : pref.f)
    let e = eps.findIndex((x) => x.f === wantF)
    if (e < 0) e = Math.min(2, eps.length - 1)
    const sv = SEEING.findIndex((x) => x.id === (opt.seeing ?? (was ? SEEING[was.seeing].id : pref.seeing)))
    if (!was) scopeFovBefore = sky!.fov
    scope = { s, e, seeing: sv < 0 ? 1 : sv, track: opt.track ?? (was ? was.track : !!skyPick) }
    try { localStorage.setItem('scope', JSON.stringify({ id: s.id, f: eps[e].f, seeing: SEEING[scope.seeing].id })) } catch {}
  } else {
    if (scope && sky) sky.fov = scopeFovBefore
    scope = null
  }
  eyepiece.enabled = !!scope
  eyepiece.uniforms.on.value = scope ? 1 : 0
  document.body.classList.toggle('scope', !!scope)
  scopeUI()
}
function stepEyepiece(d: number) {
  if (!scope) return
  const eps = usableEyepieces(scope.s), e = THREE.MathUtils.clamp(scope.e + d, 0, eps.length - 1)
  if (e === scope.e) return
  setScope(true, { eyepiece: eps[e].f })
  toast(scopeLine())
}
function scopeLine() {
  const sc = scope!, ep = usableEyepieces(sc.s)[sc.e], o = optics(sc.s, ep), vi = LANG === 'vi'
  const num = (x: number, d: number) => x.toLocaleString(LOCALE, { maximumFractionDigits: d, minimumFractionDigits: d })
  const fieldTxt = o.field >= 1 ? `${num(o.field, 1)}°` : `${Math.round(o.field * 60)}′`
  return `×${Math.round(o.mag)}${sc.s.fixedMag ? '' : ` (${num(ep.f, ep.f < 10 ? 1 : 0)} mm)`} · ${vi ? 'trường nhìn' : 'field'} ${fieldTxt} · ${vi ? 'đồng tử ra' : 'exit pupil'} ${num(o.exitPupil, 1)} mm · ${vi ? 'phân giải' : 'resolves'} ${num(o.dawes, 1)}″`
}
function scopeUI() {
  const b = $('sky-scope'), panel = $('scope-panel'), vi = LANG === 'vi'
  b.setAttribute('aria-pressed', String(!!scope))
  panel.hidden = !scope
  if (!scope) return
  const sc = scope, inst = $('scope-inst') as HTMLSelectElement, ep = $('scope-ep') as HTMLSelectElement, see = $('scope-seeing') as HTMLSelectElement
  const opt = (sel: HTMLSelectElement, items: [string, string][], v: string) => {
    if (sel.options.length !== items.length || [...sel.options].some((o, i) => o.value !== items[i][0])) sel.replaceChildren(...items.map(([val, txt]) => Object.assign(document.createElement('option'), { value: val, textContent: txt })))
    sel.value = v
  }
  opt(inst, SCOPES.map((x) => [x.id, x.name[vi ? 1 : 0]]), sc.s.id)
  const eps = usableEyepieces(sc.s)
  opt(ep, eps.map((x) => [String(x.f), sc.s.fixedMag ? `×${sc.s.fixedMag}` : `${x.f} mm · ×${Math.round(sc.s.F / x.f)}`]), String(eps[sc.e].f))
  ep.disabled = !!sc.s.fixedMag
  opt(see, SEEING.map((x) => [x.id, x.name[vi ? 1 : 0]]), SEEING[sc.seeing].id)
  const tr = $('scope-track') as HTMLInputElement
  tr.checked = sc.track; tr.disabled = !skyPick
  const o = optics(sc.s, eps[sc.e]), read = $('scope-read')
  read.textContent = scopeLine() + (skyPick ? ` · ${skyPick.b.name}` : '')
  if (o.mag > o.maxUseful) read.append(Object.assign(document.createElement('span'), { className: 'warn', textContent: vi ? ' · vượt độ phóng đại hữu ích (×' + o.maxUseful + ')' : ` · beyond useful power (×${o.maxUseful})` }))
}
$('sky-scope').onclick = () => setScope(!scope)
$('scope-inst').onchange = (e) => setScope(true, { scope: (e.target as HTMLSelectElement).value })
$('scope-ep').onchange = (e) => setScope(true, { eyepiece: +(e.target as HTMLSelectElement).value })
$('scope-seeing').onchange = (e) => setScope(true, { seeing: (e.target as HTMLSelectElement).value })
$('scope-track').onchange = (e) => { if (scope) { scope.track = (e.target as HTMLInputElement).checked; scopeUI() } }
/** Each frame under the scope: follow the target, set the true field, and degrade the image as the optics and air would. */
function updateScope(s: NonNullable<typeof sky>) {
  const sc = scope!, ep = usableEyepieces(sc.s)[sc.e], o = optics(sc.s, ep)
  if (sc.track && skyPick) {
    const [alt, az] = altAz(vA.subVectors(skyPick.vis, camera.position).normalize())
    if (alt > -2) { s.az = az; s.alt = Math.min(alt, 89.5) }
  }
  s.fov = cameraFov(o.field, innerWidth, innerHeight)
  renderer.getDrawingBufferSize(_buf)
  const ppa = (0.9 * Math.min(_buf.x, _buf.y)) / (o.field * 3600) // pixels per arcsecond inside the field stop
  const seeSigma = SEEING[sc.seeing].fwhm / 2.355, share = THREE.MathUtils.clamp(sc.s.D / 250, 0.3, 0.9) // small apertures see the image dance, large ones see it blur
  const u = eyepiece.uniforms
  u.res.value.copy(_buf)
  u.time.value = realT
  u.sigma.value = THREE.MathUtils.clamp(Math.hypot(o.airySigma, seeSigma * share) * ppa, 0.45, 14)
  u.wobble.value = Math.min(seeSigma * (1.2 - share) * ppa, 18)
  u.flip.value = orientation(sc.s.kind)
  u.fringe.value = sc.s.kind === 'refractor' ? Math.min(0.35 * ppa, 2.5) : 0
  // The renderer lights every world alike; in the eyepiece surface brightness goes as albedo / (distance from the Sun)².
  // Relative to Jupiter, compressed the way the eye adapts (Venus dazzles, Saturn is mellower).
  const alb = skyPick ? ALBEDO[skyPick.b.id] : undefined, rAU = skyPick ? (skyPick.parent?.phys ?? skyPick.phys).length() * UNIT / 1.495978707e8 : 0
  const surf = alb && rAU > 0.05 ? THREE.MathUtils.clamp(Math.pow((alb / 0.54) * (5.2 / rAU) ** 2, 0.3), 0.55, 3.2) : 1
  u.gain.value = THREE.MathUtils.clamp(0.55 + 0.25 * o.exitPupil, 0.6, 1.4) * surf // high power spreads the light: a dimmer image
}

function enterSky() {
  atlasHome.remember('sky', skyPlace!.name)
  visit.track('atlas', 'feature', 'sky')
  const p = skyPlace!
  stopTour(); stopScenarios(); openEvents(false); openSettings(false)
  if (future) exitFuture()
  // fly down to the spot first, then step out onto the ground
  const la = p.lat * DEG, lo = p.lon * DEG, local = V3().set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo))
  flyTo(earth, earth.rVis * 0.8, local.clone().applyQuaternion(earth.mesh!.quaternion), () => startSky(p), local)
}
function startSky(p: Place) { // start facing the equator, horizon in view
  leaveGround()
  sky = { ...p, az: p.lat >= 0 ? 180 : 0, alt: 20, fov: 70, up: V3(), north: V3(), east: V3(), saved: { scale: scTarget, layers: { ...layers } } }
  scTarget = SCALES.real
  document.querySelector<HTMLInputElement>('input[name=scale][value=real]')!.checked = true
  for (const l of ['orbits', 'asteroids', 'grid', 'exoplanets']) setLayer(l, false) // they'd streak across the sky
  setLayer('constellations', true)
  controls.enabled = false
  earth.mat!.visible = false // the ground and the air take over
  earth.mesh!.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.defines?.CLOUDS !== undefined) o.visible = false })
  groundMesh.visible = skyPlanets.visible = true
  loadDeepData() // named stars
  loadIss()
  $('info').hidden = true
  $('skybar').hidden = false
  $('sky-place').querySelector('span')!.textContent = p.name
  document.body.classList.add('sky')
  skyButton(true)
  toast(LANG === 'vi' ? 'Kéo để nhìn quanh · cuộn để phóng to · bấm vào thiên thể để xem thông tin · Esc để về Hệ Mặt Trời' : 'Drag to look around · scroll to zoom · click anything to see what it is · Esc for the Solar System')
}
/** Under the sky the toolbar's Night sky button becomes the way back. */
function skyButton(on: boolean) {
  const b = $('btn-sky'), vi = LANG === 'vi'
  b.querySelector('use')!.setAttribute('href', on ? '#i-orbit' : '#i-sky')
  b.querySelector('span')!.textContent = on ? (vi ? 'Hệ Mặt Trời' : 'Solar System') : vi ? 'Bầu trời đêm' : 'Night sky'
  b.title = on ? (vi ? 'Về Hệ Mặt Trời (N)' : 'Back to the Solar System (N)') : vi ? 'Bầu trời nơi bạn đứng (N)' : 'The sky from where you are (N)'
  b.setAttribute('aria-label', on ? (vi ? 'Về Hệ Mặt Trời' : 'Back to the Solar System') : vi ? 'Bầu trời đêm' : 'Night sky')
}
function exitSky() {
  if (!sky) return
  const s = sky
  if (scope) setScope(false)
  sky = skyPick = null
  scTarget = s.saved.scale
  Object.assign(sc, scTarget) // snap back: a fly-out sized at real scale would end inside the re-enlarged Earth
  document.querySelector<HTMLInputElement>(`input[name=scale][value=${(Object.keys(SCALES) as ScaleMode[]).find((k) => SCALES[k] === s.saved.scale)}]`)!.checked = true
  for (const l of ['orbits', 'asteroids', 'grid', 'exoplanets', 'constellations']) setLayer(l, !!s.saved.layers[l])
  controls.enabled = true
  earth.mat!.visible = true
  earth.mesh!.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.defines?.CLOUDS !== undefined) o.visible = true })
  groundMesh.visible = skyPlanets.visible = altazGrid.visible = eqGrid.visible = scopeMoons.visible = false
  skyStarFade.value = 1
  compassEls.forEach((el) => (el.style.display = 'none'))
  issEl.style.display = 'none'
  $('iss-list').hidden = $('tonight-list').hidden = true
  $('skybar').hidden = true
  document.body.classList.remove('sky')
  skyButton(false)
  camera.fov = fovGoal = FOV
  camera.updateProjectionMatrix()
  setUp(WORLD_UP)
  focus = earth
  controls.target.copy(earth.vis)
  lastFocusVis.copy(earth.vis)
  lastFocusR = earth.rVis
  flyTo(earth, (earth.b.radius / UNIT) * sc.body * 4, s.up.clone())
}

// Pointer: drag the sky, wheel or pinch to zoom.
{
  const pts = new Map<number, [number, number]>()
  let pinch = 0
  canvas.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0 })
  addEventListener('pointerup', (e) => pts.delete(e.pointerId))
  addEventListener('pointercancel', (e) => pts.delete(e.pointerId))
  canvas.addEventListener('pointermove', (e) => {
    const last = pts.get(e.pointerId)
    if (!sky || !last) return
    pts.set(e.pointerId, [e.clientX, e.clientY])
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (pinch && scope) { if (Math.abs(Math.log(d / pinch)) > 0.25) { stepEyepiece(d > pinch ? 1 : -1); pinch = d } return }
      if (pinch) sky.fov = THREE.MathUtils.clamp((sky.fov * pinch) / d, 5, 100)
      pinch = d
      return
    }
    const k = sky.fov / innerHeight, fl = scope ? orientation(scope.s.kind) : 0 // drag moves the image the way it looks in the eyepiece
    const dx = (e.clientX - last[0]) * (fl === 0 ? 1 : -1), dy = (e.clientY - last[1]) * (fl === 1 ? -1 : 1)
    if (scope && (dx || dy)) scope.track = false, scopeUI()
    sky.az = (sky.az - dx * k + 360) % 360
    sky.alt = THREE.MathUtils.clamp(sky.alt + dy * k, -10, 89.5)
  })
  canvas.addEventListener('wheel', (e) => { if (sky && scope) { e.preventDefault(); if (performance.now() - wheelAt > 250 && Math.abs(e.deltaY) > 2) { wheelAt = performance.now(); stepEyepiece(e.deltaY < 0 ? 1 : -1) } return }
    if (sky) { e.preventDefault(); sky.fov = THREE.MathUtils.clamp(sky.fov * Math.exp(e.deltaY * 0.001), 5, 100) } }, { passive: false })
}

// Where you are: the browser's location (with permission) or a city from the list.
function openSkyLoc(open: boolean) {
  $('skyloc').hidden = !open
  if (!open) return
  loadCities()
  $('sky-err').hidden = true
  ;($('sky-city') as HTMLInputElement).value = ''
  $('sky-cities').replaceChildren()
  $('sky-gps').focus()
}
function setSkyPlace(p: Place) {
  skyPlace = p
  try { localStorage.setItem('skyPlace', JSON.stringify(p)) } catch {}
  openSkyLoc(false)
  if (sky) { Object.assign(sky, { lat: p.lat, lon: p.lon, name: p.name }); $('sky-place').querySelector('span')!.textContent = p.name; if (!$('iss-list').hidden) renderPasses(); if (!$('tonight-list').hidden) renderTonight() }
  else enterSky()
}
function nearestCity(lat: number, lon: number) {
  let best = '', bd = Infinity
  for (const [name, la, lo, pop] of cities ?? []) {
    if (pop < 5e4) continue
    const d = (la - lat) ** 2 + ((lo - lon) * Math.cos(lat * DEG)) ** 2
    if (d < bd) { bd = d; best = name }
  }
  return bd < 1 ? best : `${lat.toFixed(2)}°, ${lon.toFixed(2)}°` // within ~100 km, else just the coordinates
}
$('sky-gps').onclick = () => {
  const err = (m: string) => { const el = $('sky-err'); el.textContent = m; el.hidden = false }
  if (!navigator.geolocation) return err(LANG === 'vi' ? 'Trình duyệt không hỗ trợ định vị. Hãy chọn một thành phố.' : 'This browser can’t share its location. Pick a city instead.')
  err(LANG === 'vi' ? 'Đang lấy vị trí…' : 'Finding you…')
  navigator.geolocation.getCurrentPosition(
    (g) => setSkyPlace({ lat: g.coords.latitude, lon: g.coords.longitude, name: nearestCity(g.coords.latitude, g.coords.longitude) }),
    (e) => err(e.code === e.PERMISSION_DENIED
      ? LANG === 'vi' ? 'Bạn đã chặn quyền vị trí. Hãy chọn một thành phố bên dưới.' : 'Location permission was denied. Pick a city below.'
      : LANG === 'vi' ? 'Không lấy được vị trí. Hãy chọn một thành phố bên dưới.' : 'Couldn’t get your location. Pick a city below.'),
    { timeout: 15000, maximumAge: 600000 },
  )
}
$('sky-city').addEventListener('input', () => {
  const q = norm(($('sky-city') as HTMLInputElement).value.trim()), list = $('sky-cities')
  list.replaceChildren()
  if (!q || !cities) return
  for (const [name, lat, lon] of cities.filter((c) => norm(c[0]).startsWith(q)).sort((a, b) => b[3] - a[3]).slice(0, 6)) {
    const li = document.createElement('li'), b = document.createElement('button')
    b.innerHTML = `<span></span><small>${lat.toFixed(1)}°, ${lon.toFixed(1)}°</small>`
    b.firstElementChild!.textContent = name
    b.onclick = () => setSkyPlace({ lat, lon, name })
    li.append(b)
    list.append(li)
  }
})
$('skyloc-close').onclick = () => openSkyLoc(false)
$('sky-place').onclick = () => openSkyLoc(true)
$('sky-exit').onclick = $('sky-back').onclick = () => exitSky()
$('btn-sky').onclick = () => (sky ? exitSky() : skyPlace ? enterSky() : openSkyLoc(true))

// Constellations: stick figures and names (d3-celestial, after Stellarium), on the sky dome.
let constData: [string, string, number, number, number, number[][]][] | null = null, constLoading = false
const constFade = { value: 1 }, constMain = { value: 0 }, constPx = { value: new THREE.Vector2(2 / innerWidth, 2 / innerHeight) } // one pixel in clip space
const constEls: HTMLDivElement[] = []
/** Label order: the featured constellations first, so they win when names would overlap. */
let constOrder: number[] = []
const raDec = (ra: number, dec: number, out: THREE.Vector3) => {
  const r = ra * DEG, d = dec * DEG, [x, y, z] = eqToEcl(Math.cos(d) * Math.cos(r), Math.cos(d) * Math.sin(r), Math.sin(d))
  return eclToScene(x, y, z, out)
}
function buildConstellations(d: NonNullable<typeof constData>) {
  constData = d
  const pos: number[] = [], hi: number[] = [], main: number[] = [], v = V3()
  for (const [en, , , , , lines] of d) for (const l of lines) for (let i = 0; i + 3 < l.length; i += 2) {
    const f = +FEATURED.includes(en), at = pos.length
    raDec(l[i], l[i + 1], v).toArray(pos, pos.length)
    raDec(l[i + 2], l[i + 3], v).toArray(pos, pos.length)
    hi.push(f, f)
    if (f) main.push(...pos.slice(at))
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('hi', new THREE.Float32BufferAttribute(hi, 1))
  const lines = new THREE.LineSegments(g, new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: constFade, m: constMain },
    vertexShader: /* glsl */ `attribute float hi; varying float vHi;
void main(){ vHi = hi; vec3 d = (viewMatrix * vec4(position, 0.0)).xyz; gl_Position = projectionMatrix * vec4(d, 1.0); gl_Position.z = gl_Position.w * 0.999999; }`,
    // "main constellations": the featured figures brighter, the rest dimmer
    fragmentShader: /* glsl */ `uniform float a, m; varying float vHi; void main(){ vec3 c = mix(vec3(0.16, 0.28, 0.48), mix(vec3(0.07, 0.12, 0.21), vec3(0.62, 0.8, 1.0), vHi), m); gl_FragColor = vec4(c * a, 1.0); }`,
  }))
  lines.renderOrder = -8.5
  lines.frustumCulled = false
  lines.name = 'constellations'
  lines.add(bright(main, constMain))
  scene.add(lines)
  for (const [en, vi, rank] of d) {
    const el = document.createElement('div')
    el.className = 'label constellation' + (rank > 1 ? ' minor' : '') + (FEATURED.includes(en) ? ' featured' : '')
    el.innerHTML = '<span></span>'
    el.firstElementChild!.textContent = LANG === 'vi' ? vi : en
    el.style.display = 'none'
    const i = constEls.length
    el.onclick = (e) => { e.stopPropagation(); focusConstellation(constSel === i ? -1 : i) }
    labelLayer.appendChild(el)
    constEls.push(el)
  }
  constOrder = d.map((_, i) => i).sort((i, j) => +FEATURED.includes(d[j][0]) - +FEATURED.includes(d[i][0]))
}
/** A figure drawn to stand out, as on a star chart: WebGL lines are one pixel wide, so they are drawn three times a pixel
 *  apart, and every star of the figure glows (a white core in a blue halo, shared vertices once). `m` fades it in and out. */
function bright(pos: number[], m: { value: number }) {
  const grp = new THREE.Group(), g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  for (const off of [[0, 0], [1, 0], [0, 1]]) {
    const thick = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: constFade, m, px: constPx, off: { value: new THREE.Vector2(off[0], off[1]) } },
      vertexShader: /* glsl */ `uniform vec2 px, off;
void main(){ vec3 d = (viewMatrix * vec4(position, 0.0)).xyz; gl_Position = projectionMatrix * vec4(d, 1.0); gl_Position.xy += off * px * gl_Position.w; gl_Position.z = gl_Position.w * 0.999999; }`,
      fragmentShader: /* glsl */ `uniform float a, m; void main(){ gl_FragColor = vec4(vec3(0.45, 0.62, 0.9) * a * m, 1.0); }`,
    }))
    thick.renderOrder = -8.5
    thick.frustumCulled = false
    grp.add(thick)
  }
  const seen = new Set<string>(), dots: number[] = []
  for (let i = 0; i < pos.length; i += 3) { const k = pos.slice(i, i + 3).map((x) => x.toFixed(4)).join(); if (!seen.has(k)) { seen.add(k); dots.push(...pos.slice(i, i + 3)) } }
  const gd = new THREE.BufferGeometry()
  gd.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3))
  const glow = new THREE.Points(gd, new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: constFade, m, dpr: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */ `uniform float dpr;
void main(){ vec3 d = (viewMatrix * vec4(position, 0.0)).xyz; gl_Position = projectionMatrix * vec4(d, 1.0); gl_Position.z = gl_Position.w * 0.999999; gl_PointSize = 30.0 * dpr; }`,
    fragmentShader: /* glsl */ `uniform float a, m; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
  float core = smoothstep(0.2, 0.0, r), halo = pow(1.0 - r, 2.5) * 0.8; gl_FragColor = vec4((vec3(1.0) * core + vec3(0.55, 0.72, 1.0) * halo) * a * m, 1.0); }`,
  }))
  glow.renderOrder = -8.4
  glow.frustumCulled = false
  grp.add(glow)
  return grp
}
/** Click a constellation's name: that figure alone lights up (again to let go). */
let constSel = -1
const constOn = { value: 1 }
function focusConstellation(i: number) {
  const lines = scene.getObjectByName('constellations')!, old = lines.getObjectByName('constfocus')
  if (old) { lines.remove(old); old.traverse((o) => { if (o instanceof THREE.Points || o instanceof THREE.LineSegments) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } }) }
  constEls[constSel]?.classList.remove('picked')
  constSel = i
  if (i < 0) return
  const pos: number[] = [], v = V3()
  for (const l of constData![i][5]) for (let j = 0; j + 3 < l.length; j += 2) { raDec(l[j], l[j + 1], v).toArray(pos, pos.length); raDec(l[j + 2], l[j + 3], v).toArray(pos, pos.length) }
  const f = bright(pos, constOn)
  f.name = 'constfocus'
  lines.add(f)
  constEls[i].classList.add('picked')
}
function updateConstellations() {
  const on = !!layers.constellations && camera.position.distanceTo(sun.vis) < 0.02 * LYU // the figures only hold from near the Sun
  if (on && !constData && !constLoading) { constLoading = true; loadData('constellations').then(buildConstellations) }
  const lines = scene.getObjectByName('constellations')
  if (lines) lines.visible = on
  if (!sky) constFade.value = 1
  const main = !!sky && !!layers.constmain // only under the night sky
  constMain.value = main && constSel < 0 ? 1 : 0 // a picked figure alone stands out
  const W = innerWidth, H = innerHeight, placed: number[][] = []
  if (constData) for (const i of constOrder) {
    const [, , rank, ra, dec] = constData[i], el = constEls[i], featured = el.classList.contains('featured')
    el.classList.toggle('main', main && featured)
    raDec(ra, dec, vC)
    let show = on && layers.labels && (i === constSel || (main ? featured || camera.fov < 40 : rank < 3 || camera.fov < 40)) && (!sky || vC.dot(sky.up) > 0.02)
    if (show) { proj.copy(camera.position).add(vC).project(camera); show = proj.z < 1 && Math.abs(proj.x) < 1 && Math.abs(proj.y) < 1 }
    const x = ((proj.x + 1) / 2) * W, y = ((1 - proj.y) / 2) * H
    if (show) show = !placed.some(([px, py]) => Math.abs(px - x) < 70 && Math.abs(py - y) < 14)
    el.style.display = show ? '' : 'none'
    if (show) { placed.push([x, y]); el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` }
  }
}

// Coordinate grids under the night sky: altitude/azimuth (turns with you and the Earth; the meridian brighter) and
// right ascension/declination (fixed to the stars; the celestial equator brighter, the ecliptic in amber).
const gridMat = (fade: { value: number }) => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: fade },
  vertexShader: /* glsl */ `attribute vec3 col; varying vec3 vC;
void main(){ vC = col; vec3 d = (viewMatrix * vec4(mat3(modelMatrix) * position, 0.0)).xyz; gl_Position = projectionMatrix * vec4(d, 1.0); gl_Position.z = gl_Position.w * 0.999999; }`,
  fragmentShader: /* glsl */ `uniform float a; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * a, 1.0); }`,
})
function gridLines(f: (lat: number, lon: number, out: THREE.Vector3) => THREE.Vector3, lats: number[], lons: number[], col: (kind: 'lat' | 'lon', v: number) => number[], extra: [number[], number[]] = [[], []]) {
  const pos: number[] = [...extra[0]], cols: number[] = [...extra[1]], v = V3()
  const seg = (a: THREE.Vector3, b: THREE.Vector3, c: number[]) => { a.toArray(pos, pos.length); b.toArray(pos, pos.length); cols.push(...c, ...c) }
  for (const la of lats) for (let lo = 0; lo < 360; lo += 2) seg(f(la, lo, v).clone(), f(la, lo + 2, v), col('lat', la))
  for (const lo of lons) for (let la = -88; la < 88; la += 2) seg(f(la, lo, v).clone(), f(la + 2, lo, v), col('lon', lo))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('col', new THREE.Float32BufferAttribute(cols, 3))
  return g
}
const every = (step: number, from: number, to: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step)
const altazGrid = new THREE.LineSegments(
  gridLines((a, z, o) => o.set(Math.cos(a * DEG) * Math.sin(z * DEG), Math.sin(a * DEG), Math.cos(a * DEG) * Math.cos(z * DEG)), every(15, 15, 75), every(30, 0, 330),
    (k, v) => (k === 'lon' && v % 180 === 0 ? [0.2, 0.42, 0.3] : [0.08, 0.2, 0.14])), gridMat(constFade))
altazGrid.matrixAutoUpdate = false
const eqGrid = (() => {
  const ecl: number[] = [], ec: number[] = [], v = V3()
  for (let l = 0; l < 360; l += 2) { eclToScene(Math.cos(l * DEG), Math.sin(l * DEG), 0, v).toArray(ecl, ecl.length); eclToScene(Math.cos((l + 2) * DEG), Math.sin((l + 2) * DEG), 0, v).toArray(ecl, ecl.length); ec.push(0.45, 0.32, 0.1, 0.45, 0.32, 0.1) }
  return new THREE.LineSegments(gridLines((dec, ra, o) => raDec(ra, dec, o), every(15, -75, 75), every(15, 0, 345),
    (k, v) => (k === 'lat' && v === 0 ? [0.4, 0.2, 0.55] : [0.17, 0.09, 0.24]), [ecl, ec]), gridMat(constFade))
})()
for (const g of [altazGrid, eqGrid]) { g.frustumCulled = false; g.renderOrder = -8.4; g.visible = false; scene.add(g) }

// ───────────── Sky events ─────────────
// A calendar of what's coming (computed on first open). "Show in 3D" sets the clock to the moment and flies there:
// for a solar eclipse, above the point of greatest eclipse with the Moon's shadow on Earth.
const eventsEl = $('events'), evBtn = $('btn-events')
let skyEvents: SkyEvent[] | null = null, evFilter = 'all'
const EV_ICON: Record<SkyEvent['kind'], string> = { solar: 'i-eclipse', lunar: 'i-moon', meteor: 'i-comet', planet: 'i-orbit', moon: 'i-moon', nova: 'i-star', bh: 'i-bh', sun: 'i-now', whatif: 'i-bolt' }
const STAR_EVENTS = starEvents()
const evMs = (e: SkyEvent) => Math.round(fromJD(e.jd) / 60000) * 60000
function evWhen(e: SkyEvent) {
  const d = new Date(evMs(e))
  return e.kind === 'meteor' ? `${t('Peak night')} ${d.toLocaleDateString(LOCALE, { month: 'short', day: 'numeric' })}` : d.toLocaleString(LOCALE, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
function evIn(e: SkyEvent) {
  const days = (evMs(e) - Date.now()) / 864e5
  if (LANG === 'vi') return days < 1 ? 'hôm nay' : days < 1.5 ? 'ngày mai' : days < 45 ? `còn ${Math.round(days)} ngày` : days < 540 ? `còn ${Math.round(days / 30.44)} tháng` : `còn ${(days / 365.25).toFixed(1).replace('.', ',')} năm`
  return days < 1 ? 'today' : days < 1.5 ? 'tomorrow' : days < 45 ? `in ${Math.round(days)} days` : days < 540 ? `in ${Math.round(days / 30.44)} months` : `in ${(days / 365.25).toFixed(1)} years`
}
function renderEvents() {
  // "All" is what's coming (T CrB may go any night); exploding stars and the Sun's future have their own tabs.
  const pool = evFilter === 'nova' || evFilter === 'bh' || evFilter === 'sun' || evFilter === 'whatif' ? STAR_EVENTS : evFilter === 'all' ? [STAR_EVENTS[0], ...skyEvents!] : skyEvents!
  const list = $('ev-list'), shown = pool.filter((e) => evFilter === 'all' || e.kind === evFilter || (evFilter === 'eclipse' && (e.kind === 'solar' || e.kind === 'lunar')))
  let month = ''
  list.replaceChildren()
  for (const e of shown) {
    const m = e.group ?? new Date(evMs(e)).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })
    if (m !== month) { month = m; list.append(Object.assign(document.createElement('li'), { className: 'ev-month', textContent: m })) }
    const li = document.createElement('li')
    li.className = 'ev'
    li.dataset.k = e.kind
    li.innerHTML = `<button class="ev-row" aria-expanded="false"><span class="ev-ic"><svg aria-hidden="true"><use href="#${EV_ICON[e.kind]}"/></svg></span><span class="ev-t"></span><span class="ev-d"></span></button>
      <div class="ev-more" hidden><div class="ev-where"><svg aria-hidden="true"><use href="#i-pin"/></svg><span></span></div><p></p><button class="ev-go"><svg aria-hidden="true" style="width:12px;height:12px"><use href="#i-play"/></svg>${t('Show in 3D')}</button></div>`
    li.querySelector('.ev-t')!.textContent = e.title
    if (e.when) li.querySelector('.ev-d')!.textContent = e.when
    else li.querySelector('.ev-d')!.innerHTML = `${evWhen(e)} · <b>${evIn(e)}</b>`
    li.querySelector('.ev-where span')!.textContent = e.where
    li.querySelector('.ev-more p')!.textContent = e.note
    const row = li.querySelector<HTMLButtonElement>('.ev-row')!, more = li.querySelector<HTMLElement>('.ev-more')!
    row.onclick = () => { const open = more.hidden !== false; more.hidden = !open; li.classList.toggle('open', open); row.setAttribute('aria-expanded', String(open)) }
    li.querySelector<HTMLButtonElement>('.ev-go')!.onclick = () => showEvent(e)
    list.append(li)
  }
  if (!shown.length) list.append(Object.assign(document.createElement('li'), { className: 'ev-empty', textContent: t('Nothing in this category soon.') }))
}
function openEvents(open: boolean) {
  if (!open) panelFocus(eventsEl, evBtn, false) // before hiding: a hidden panel drops focus at once
  eventsEl.hidden = !open
  eventsEl.classList.remove('sheet-min')
  evBtn.setAttribute('aria-expanded', String(open))
  if (!open) return
  panelFocus(eventsEl, evBtn, true)
  visit.track('atlas', 'feature', 'events')
  $('info').hidden = true
  openSettings(false)
  skyEvents ??= upcomingEvents(toJD(Date.now()))
  renderEvents()
}
function showEvent(e: SkyEvent) {
  visit.track('atlas', 'complete', 'events')
  stopTour()
  openEvents(false) // get the list out of the way; the Events button brings it back
  stopScenarios()
  if (e.scenario === 'tde') return startTDE()
  if (e.scenario === 'collapse') return startCollapse()
  if (e.scenario === 'merger') return startMerger()
  // a real tidal disruption: its light curve first, then the simulation at the galaxy's own black hole
  if (e.curve) return replayAt(e.focus, e.curve, e.kind === 'bh' ? () => startTDE(BLACK_HOLES.find((d) => d.host === e.focus)!.id) : undefined)
  if (e.kind === 'sun') { enterFuture(e.future!); flyTo(sun, Math.max(sunScale(SCALES[scKey()].sun) * sun.b.radius / UNIT * 5, e.span! * AU_U), V3().set(0.25, 0.5, 1).normalize()); toast(e.title); return }
  setTime(evMs(e)); rateIdx = STEPS.length; paused = true; renderRate()
  jd = toJD(simMs); updateBodies() // place everything at the event before choosing the camera
  const n = byId.get(e.focus)!
  if (e.lat !== undefined) flyToPlace(n, e.lat, e.lon!, 2.4) // the shadow sits under the camera
  // Moon and planets as seen from Earth: full at opposition, half-lit at greatest elongation, the partner right behind at a conjunction.
  else if (e.with) {
    // A conjunction is about two planets side by side in our sky: stand next to Earth and zoom in like a telescope.
    const toA = V3().subVectors(n.vis, earth.vis), toB = V3().subVectors(byId.get(e.with)!.vis, earth.vis)
    const sep = toA.angleTo(toB) / DEG
    flyTo(n, toA.length() - 4 * earth.rVis, toA.clone().normalize().negate(), () => (fovGoal = THREE.MathUtils.clamp(sep * 5, 1.5, 8)))
  }
  // a close pass: from behind the asteroid and a little aside, with Earth filling the background
  else if (n.b.flyby) { const out = V3().subVectors(n.vis, earth.vis).normalize(); flyTo(n, undefined, out.addScaledVector(V3().crossVectors(out, UP).normalize(), 0.45).normalize()) }
  else if (n !== earth) flyTo(n, undefined, V3().subVectors(earth.vis, n.vis).normalize())
  else flyTo(n)
  toast(`${e.title} · ${evWhen(e)}`)
}
evBtn.onclick = () => openEvents(eventsEl.hidden !== false)
$('events-close').onclick = () => openEvents(false)
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-ev]')) b.onclick = () => {
  evFilter = b.dataset.ev!
  for (const o of document.querySelectorAll('[data-ev]')) o.setAttribute('aria-pressed', String(o === b))
  renderEvents()
}

// ───────────── Tour, keys, misc UI ─────────────
const TOUR = ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'io', 'saturn', 'titan', 'uranus', 'neptune']
let touring = false, tourTimer = 0
function tourStep(i: number) {
  if (!touring) return
  const n = byId.get(TOUR[i % TOUR.length])!
  controls.autoRotate = false
  flyTo(n, undefined, undefined, () => {
    if (!touring) return
    controls.autoRotate = true
    controls.autoRotateSpeed = 0.35
    tourTimer = window.setTimeout(() => tourStep(i + 1), 6500)
  })
}
function startTour() { touring = true; document.body.classList.add('cine'); tourStep(0) }
function stopTour() {
  if (!touring) return
  touring = false
  clearTimeout(tourTimer)
  controls.autoRotate = false
  document.body.classList.remove('cine')
}
$('btn-tour').onclick = startTour
$('btn-about').onclick = () => $<HTMLDialogElement>('about').showModal()
if (LANG === 'vi') $('about').innerHTML = ABOUT_DIALOG_VI

// Side panels (events, settings) share the info card's slot: one at a time.
const settingsEl = $('settings'), setBtn = $('btn-settings')
function openSettings(open: boolean) {
  if (!open) panelFocus(settingsEl, setBtn, false)
  settingsEl.hidden = !open
  settingsEl.classList.remove('sheet-min')
  setBtn.setAttribute('aria-expanded', String(open))
  if (open) { openEvents(false); $('info').hidden = true }
  if (open) panelFocus(settingsEl, setBtn, true)
}
/** Keyboard users land inside a panel when it opens and back on its button when it closes. */
function panelFocus(panel: HTMLElement, btn: HTMLElement, open: boolean) {
  if (open) { panel.tabIndex = -1; panel.focus({ preventScroll: true }) }
  else if (panel.contains(document.activeElement)) (btn.getClientRects().length ? btn : $('btn-tools')).focus({ preventScroll: true })
}
setBtn.onclick = () => openSettings(settingsEl.hidden !== false)
$('settings-close').onclick = () => openSettings(false)
const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
$('btn-full').onclick = toggleFull
addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement && e.target.type !== 'checkbox' && e.target.type !== 'radio' && e.target.type !== 'range') return
  if (e.target instanceof HTMLSelectElement) return
  if (document.body.classList.contains('intro')) return
  if (e.target instanceof Element && e.target.closest('dialog')) return
  if (e.key === 'Escape' && !cal.hidden) { openCal(false); dateBtn.focus(); return }
  if (e.key === 'Escape' && atlasHeader.isOpen()) return
  if (e.key === 'Escape' && planetInspection && eventsEl.hidden && settingsEl.hidden) { $('planet-detail-close').click(); return }
  if (e.key === ' ' && e.target instanceof Element && e.target.closest('.atlas-header, #planet-detail-card, #info-detail-view, #info-system, .system-controls, .bc button') && !document.body.matches('.cine, .hide-ui')) return
  if (e.key === '/') { search.focus(); e.preventDefault() }
  else if (e.key === ' ') { togglePause(); e.preventDefault() }
  else if (e.key === ',') $('t-slower').click()
  else if (e.key === '.') $('t-faster').click()
  else if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('hide-ui')
  else if (e.key === 't' || e.key === 'T') (touring ? stopTour() : startTour())
  else if (e.key === 's' || e.key === 'S') openSettings(settingsEl.hidden !== false)
  else if (e.key === 'e' || e.key === 'E') openEvents(eventsEl.hidden !== false)
  else if (e.key === 'f' || e.key === 'F') toggleFull()
  else if (e.key === '+' || e.key === '=') zoomStep(90)
  else if (e.key === '-' || e.key === '_') zoomStep(-90)
  else if (e.key === 'Escape' && (!eventsEl.hidden || !settingsEl.hidden)) { openEvents(false); openSettings(false) }
  else if (sky && scope && (e.key === ']' || e.key === '[')) stepEyepiece(e.key === ']' ? 1 : -1)
  else if (sky && (e.key === 'k' || e.key === 'K')) setScope(!scope)
  else if (e.key === 'n' || e.key === 'N') $('btn-sky').click()
  else if (e.key === 'Escape' && !$('skyloc').hidden) openSkyLoc(false)
  else if (e.key === 'Escape' && sky) exitSky()
  else if (e.key === 'Escape') { if (touring) stopTour(); else if (focus.parent) flyTo(focus.parent); else if (isDeep(focus) && focus !== milkyWay) flyTo(milkyWay); else overview() }
})

if (matchMedia('(max-width: 820px)').matches) document.querySelectorAll('details.panel').forEach((d) => d.removeAttribute('open'))

// ───────────── Landing & main loop ─────────────
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
document.body.classList.add('intro')
// Open beside Saturn: the same planet, textures and camera continue into the atlas.
const introPlanet = byId.get('saturn')!
updateBodies()
focus = introPlanet
lastFocusVis.copy(introPlanet.vis)
lastFocusR = introPlanet.rVis
const introSun = V3().subVectors(sun.vis, introPlanet.vis).normalize()
const introPole = V3().copy(UP).applyQuaternion(introPlanet.mesh!.quaternion)
// Look from the sunlit pole's side so the rings stay open at every season.
if (introPole.dot(introSun) < 0) introPole.negate()
const introSide = V3().crossVectors(introPole, introSun).normalize()
const introDirection = introSun.projectOnPlane(introPole).normalize().multiplyScalar(0.78).addScaledVector(introSide, 0.25).addScaledVector(introPole, 0.62).normalize()
const fitIntro = () => camera.position.copy(introPlanet.vis).addScaledVector(introDirection, introPlanet.rVis * (innerWidth <= 820 ? 12.8 : 6.1))
fitIntro()
controls.target.copy(introPlanet.vis)
upgrade(introPlanet)
controls.autoRotate = !reduceMotion.matches
controls.autoRotateSpeed = 0.14
controls.enabled = false
// The copy sits on the left (bottom on phones), so render the scene off-centre until the user starts.
const phone = () => innerWidth <= 820
let introShift = 1
function applyIntroShift(dt: number) {
  if (!document.body.classList.contains('intro') && introShift > 0) introShift = Math.max(0, introShift - dt / 1.6)
  const e = ease(introShift)
  if (e <= 0) { if (camera.view?.enabled) camera.clearViewOffset(); return }
  camera.setViewOffset(innerWidth, innerHeight,
    (phone() ? 0 : -innerWidth * (0.2 + landingMotion.pointer.x * 0.018)) * e,
    (phone() ? innerHeight * 0.3 : -innerHeight * landingMotion.pointer.y * 0.018) * e,
    innerWidth, innerHeight)
}
let started = false
reduceMotion.addEventListener('change', () => { if (!started) controls.autoRotate = !reduceMotion.matches })
addEventListener('resize', () => { if (!started) fitIntro() })
function start(go?: string) {
  if (started || $<HTMLButtonElement>('start').disabled) return
  started = true
  if (!directAtlas) visit.track('landing', 'enter', go === 'sky' ? 'sky' : go === 'tour' ? 'tour' : 'other')
  visit.track('atlas', 'view')
  if (!METERED) full('8k_stars_milky_way.webp').then((t) => (skyMat.uniforms.map.value = t))
  $('landing').classList.add('gone')
  controls.autoRotate = false
  controls.enabled = true
  const at = Date.parse(new URLSearchParams(location.search).get('t') ?? '') // ?t=ISO (links from the sky calendar site): open paused at that moment
  if (!isNaN(at)) { setTime(at); paused = true; renderRate(); history.replaceState(null, '', location.pathname + location.hash) } // once: a reload keeps the resume state instead
  if (go === 'impact') { flyTo(earth); void cinematicExplorer.open() }
  else if (go === 'tour') startTour()
  else if (go === 'sky') { if (!isNaN(at)) setLayer('constmain', true); if (skyPlace) enterSky(); else openSkyLoc(true) } // from a birthday: the main figures stand out
  else if (go) goTo(go)
  else { flyTo(introPlanet, viewDistance(introPlanet) * 0.9, introDirection); $('info').hidden = true }
  setTimeout(() => {
    landingMotion.destroy()
    atlasHome.destroy()
    document.body.classList.remove('intro')
    $('ui').inert = false
    $('labels').inert = false
    if ($('landing').contains(document.activeElement)) $('btn-tools').focus({ preventScroll: true })
  }, 1200)
}
const hashId = () => decodeURIComponent(location.hash.slice(1)) || undefined
addEventListener('hashchange', () => {
  const id = hashId()
  if (!id || $<HTMLButtonElement>('start').disabled) return
  if (!started) start(id)
  else if (id === 'sky') { if (skyPlace) enterSky(); else openSkyLoc(true) }
  else goTo(id)
})
/** Fly to a body by id; stars and exoplanets appear once the deep-sky data has loaded. */
function goTo(id: string, tries = 40) {
  if (id.startsWith('pl:') && !byId.has(id)) {
    const host = hosts.findIndex(h => h[7].some(p => `pl:${p[0]}` === id))
    if (host !== -1) systemNode(host)
  }
  const n = byId.get(id)
  if (n) return flyTo(n)
  if (id === 'impact') { void cinematicExplorer.open(); return }
  loadDeepData()
  if (tries) setTimeout(() => goTo(id, tries - 1), 250)
}
$('start').onclick = () => start(hashId())
try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem('layers') ?? '{}') as Record<string, boolean>)) if (k in layers) setLayer(k, v) } catch {}
initAccount()
type AtlasView = { id: string; camera: number[]; target: number[]; info: boolean; system?: boolean; detail?: { latitude: number; longitude: number } }
const atlasView = (): AtlasView => ({ id: focus.b.id, camera: camera.position.clone().sub(focus.vis).divideScalar(focus.rVis).toArray(), target: controls.target.clone().sub(focus.vis).divideScalar(focus.rVis).toArray(), info: !$('info').hidden, system: moonSystem === focus || undefined, detail: planetInspection?.node === focus ? { latitude: planetInspection.latitude, longitude: planetInspection.longitude } : undefined })
/** Quality changes keep the free camera, destination and simulation clock across reload. */
function saveResume(panel: 'settings' | 'planet' | 'atlas') {
  if (started) try { sessionStorage.setItem('resume', JSON.stringify({ ms: simMs, paused, rateIdx, weatherDays: WT.value, solarSeconds: solarEffects.time(), scale: scKey(), galacticJD: galT0 ?? undefined, panel, view: !flight && !sky ? atlasView() : undefined })) } catch {}
}
const setQuality = (quality: GraphicsQuality, panel: 'settings' | 'atlas' = 'settings') => {
  saveResume(panel)
  try { localStorage.setItem('graphics-quality', quality); localStorage.setItem('lite', quality === 'lite' ? '1' : '0') } catch {}
  location.reload()
}
$('btn-cinematic').setAttribute('aria-pressed', String(QUALITY === 'cinematic'))
$('btn-cinematic').onclick = () => setQuality(QUALITY === 'cinematic' ? 'balanced' : 'cinematic', 'atlas')
const setLite = (on: boolean) => setQuality(on ? 'lite' : 'balanced')
const changeLang = (l: 'en' | 'vi') => { saveResume('settings'); setLang(l) }
for (const box of [$<HTMLInputElement>('set-lite'), $<HTMLInputElement>('land-lite')]) { box.checked = LITE; box.onchange = () => setLite(box.checked) }
for (const select of document.querySelectorAll<HTMLSelectElement>('[data-graphics-quality]')) {
  select.value = QUALITY
  select.onchange = () => { if (select.value === 'lite' || select.value === 'balanced' || select.value === 'cinematic') setQuality(select.value) }
}
for (const r of document.querySelectorAll<HTMLInputElement>('input[name=lang]')) { r.checked = r.value === LANG; r.onchange = () => changeLang(r.value as 'en' | 'vi') }
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-lang]')) { b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)); b.onclick = () => changeLang(b.dataset.lang as 'en' | 'vi') }

// Phones: side panels are bottom sheets. Tap the header or swipe down to fold, swipe up to unfold.
for (const panel of [$('info'), $('events'), $('settings')]) {
  const hd = panel.querySelector<HTMLElement>('.info-hd')!
  let y0 = NaN
  hd.addEventListener('pointerdown', (e) => { if (phone() && !(e.target as Element).closest('button')) y0 = e.clientY })
  hd.addEventListener('pointerup', (e) => {
    if (isNaN(y0)) return
    const dy = e.clientY - y0
    y0 = NaN
    panel.classList.toggle('sheet-min', Math.abs(dy) < 10 ? !panel.classList.contains('sheet-min') : dy > 0)
  })
}
document.querySelectorAll<HTMLButtonElement>('.quick button').forEach((b) => (b.onclick = () => start(b.dataset.go)))
addEventListener('keydown', (e) => { if (e.key === 'Enter' && !started && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLAnchorElement)) start(hashId()) })

const PHASES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent']
function updateLandingFacts() {
  $('landing-clock').textContent = new Date(simMs).toISOString().slice(0, 19).replace('T', ' ') + ' UTC'
  $('f-sun').textContent = tv(`${((earth.phys.length() * UNIT) / AU).toFixed(4)} AU`)
  const moonRel = byId.get('moon')!.rel, toSun = vA.copy(earth.phys).negate()
  const lon = (v: THREE.Vector3) => Math.atan2(-v.z, v.x) / DEG
  const age = (((lon(moonRel) - lon(toSun)) % 360) + 360) % 360 // 0 = new, 180 = full
  const lit = (1 - Math.cos(moonRel.angleTo(toSun))) / 2
  $('f-moon').textContent = `${t(PHASES[Math.round(age / 45) % 8])} · ${Math.round(lit * 100)}%`
  const a = planetPos(earth.b.el!, jd - 0.01), b = planetPos(earth.b.el!, jd + 0.01)
  $('f-speed').textContent = tv(`${((Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * AU) / (0.02 * 86400)).toFixed(2)} km/s`)
}

const timer = new THREE.Timer()
let realT = 0, lastFrame = 0
let capturing = false // video capture steps frames itself (atlas.capture)
renderer.setAnimationLoop((now) => {
  if (capturing) return
  if (LITE && now - lastFrame < 1000 / 30 - 2) return
  lastFrame = now
  timer.update()
  frame(Math.min(timer.getDelta(), 0.1))
})
/** settle: re-render the same instant (no clock or camera motion) while streamed detail arrives. */
function frame(dt: number, settle = false) {
  if (spacecraftExplorer.render(dt)) { detailMaps.focus(null); return }
  if (interiorExplorer.render(dt)) { detailMaps.focus(null); return }
  if (cinematicExplorer.render(dt)) { detailMaps.focus(null); return }
  if (planetExplorer.render(dt)) { detailMaps.focus(null); return }
  realT += dt
  RT.value = realT
  if (!paused) WT.value += (dt * THREE.MathUtils.clamp(LADDER[rateIdx][0], -172800, 172800)) / 86400
  if (!paused) setTime(simMs + dt * 1000 * LADDER[rateIdx][0])
  jd = toJD(simMs)
  stepScale(dt)
  if (layers.satellites) updateSats()
  updateCosmic(dt)
  rebase()
  galOffset.copy(GAL_V).multiplyScalar(galT0 === null ? 0 : jd - galT0).add(cosmicShift).add(origin)
  updateBodies()
  updateDeep()
  updateFuture()
  updateTDE(dt)
  updateCollapse(dt)
  updateMerger(dt)
  if (!settle) updateCamera(dt)
  updateReplay(dt) // after the camera: the flash is placed just in front of it
  updateComets(realT)
  updatePlume()
  updateOrbits()
  updateBodyPresentation()
  if (!started) orbitGroup.visible = false
  updateTrails()
  belt.visible = layers.asteroids
  gridGroup.visible = layers.grid
  satRoot.visible = layers.satellites && camera.position.distanceTo(earth.vis) < earth.rVis * 400
  scene.updateMatrixWorld()
  updateUniforms(realT, dt)
  updateLabels()
  updateCityLabels()
  updateConstellations()
  const detailProfile = detailTextureProfile(focus.b.id, QUALITY, !!nav.connection?.saveData, renderer.capabilities.maxTextureSize)
  const detailFile = detailProfile?.file ?? moonDetailTexture(focus.b.id, QUALITY, !!nav.connection?.saveData, renderer.capabilities.maxTextureSize)
  detailMaps.focus(detailFile && focus.mat && camera.position.distanceTo(focus.vis) < focus.rVis * 8 ? { id: focus.b.id, file: detailFile, fallbacks: detailProfile?.fallbacks ?? MOON_DETAIL_FALLBACKS[detailFile], slot: focus.mat.uniforms.map } : null)
  maybeLoadEarthHD()
  updateEarthSeason()
  updateTiles(dt)
  updateClouds()
  sun.mat!.uniforms.liveOn.value = liveSunJD && !sunNow ? 1 - THREE.MathUtils.smoothstep(Math.abs(jd - liveSunJD), 7, 14) : 0
  if (introShift > 0) applyIntroShift(dt)
  updateZoomUI()
  if ((uiTick += dt) > 0.12) { uiTick = 0; updateTimeUI(); updateLive(); if (!started) updateLandingFacts() }
  composer.render()
}

// Deterministic capture for video: fixed time steps, and each frame waits until its surface detail has streamed in.
const captureSettled = () => nodes.every((n) => !n.tiles || n.tiles.settled) && !(detailMaps.state() && !detailMaps.state()!.loaded && !detailMaps.state()!.failed)
const capture = {
  start(pixelRatio = 2) { capturing = true; TileLayer.instant = true; renderer.setPixelRatio(pixelRatio); composer.setPixelRatio(pixelRatio) },
  /** Advance by dt seconds of real time, then hold until tiles and detail maps are in (or timeout ms). Resolves to a PNG data URL. */
  async step(dt: number, timeout = 60000) {
    frame(dt)
    for (const end = performance.now() + timeout; !captureSettled() && performance.now() < end;) {
      await new Promise((ok) => setTimeout(ok, 50))
      frame(0, true)
    }
    frame(0, true)
    return canvas.toDataURL('image/png') // same task as the render: no preserveDrawingBuffer needed
  },
  stop() { capturing = false; TileLayer.instant = false; renderer.setPixelRatio(DPR); composer.setPixelRatio(DPR) },
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {})

// Console / automation hook, e.g. atlas.go('saturn')
function systemPresentationState() {
  const f = innerHeight / (2 * Math.tan(camera.fov * DEG / 2))
  return { galactic: galT0 !== null, trails: trailGroup.visible, paused, rate: LADDER[rateIdx][0], scale: scKey(), factors: { ...sc }, targetFactors: { ...scTarget }, bodies: nodes.filter(n => ['star', 'planet', 'dwarf', 'moon'].includes(n.b.kind)).map(n => {
    const p = n.vis.clone().applyMatrix4(camera.matrixWorldInverse), depth = -p.z
    p.applyMatrix4(camera.projectionMatrix)
    return { id: n.b.id, physicalRadiusKm: n.b.radius, radius: n.rVis, drawn: n.rDraw ?? n.rVis, pixels: (n.rDraw ?? n.rVis) / depth * f, screen: [p.x, p.y], position: n.vis.toArray(), physical: n.phys.toArray(), visible: n.shown && n.group.visible && depth > 0 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1 }
  }) }
}
Object.assign(window, { atlas: { capture, go: (id: string) => goTo(id), sky: (p: Place) => { skyPlace = p; startSky(p) }, look: (id: string) => { const n = byId.get(id); if (n && sky) lookInSky(n) }, telescope: (o: Parameters<typeof setScope>[1] & { on?: boolean } = {}) => setScope(o.on ?? true, o), time: (iso: string) => setTime(Date.parse(iso)), layer: setLayer, scale: setScale, inspect: () => inspectPlanet(focus), pause: (p = true) => { paused = p; renderRate() }, cosmic: (yr: number) => (cosmicYr = yr), solarTime: (seconds: number) => solarEffects.seek(seconds), state: () => ({ focus: focus.b.id, flying: !!flight, dist: camera.position.distanceTo(controls.target), view: atlasView(), simMs, quality: QUALITY, weatherDays: WT.value, system: systemPresentationState(), solar: solarEffects.state(), surface: { visible: focus.shown, vertices: focus.mesh?.geometry.getAttribute('position')?.count ?? 0, ringsKm: ringBounds(focus.b) ?? null, model: focus.b.model ? { file: focus.b.model.url, loaded: !!focus.model } : null, terrainTiles: focus.tiles?.drawnCount ?? 0, detail: detailMaps.state(), width: focus.mat?.uniforms.map.value?.image?.width ?? 0, height: focus.mat?.uniforms.map.value?.image?.height ?? 0, inspection: planetInspection ? { id: planetInspection.node.b.id, latitude: planetInspection.latitude, longitude: planetInspection.longitude } : null }, spacecraft: spacecraftExplorer.state(), mercuryMission: spacecraftExplorer.state(), interior: interiorExplorer.state(), cinematic: cinematicExplorer.state(), environment: planetExplorer.state(), weather: planetExplorer.weather(focus.b.id), gpu: { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures } }) } })
