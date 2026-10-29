import { test, expect, type Page } from '@playwright/test'
test.use({ serviceWorkers: 'block' })
type MissionState = { id: string; ready: boolean; triangles: number; destination: string; kind: string }
type State = { focus: string; flying: boolean; simMs: number; view: { camera: number[] }; spacecraft: MissionState | null; gpu: { geometries: number; textures: number } }
const state = (page: Page): Promise<State> => page.evaluate(() => (window as unknown as { atlas: { state(): State } }).atlas.state())
async function start(page: Page, quality = 'lite', id = 'sun') {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && /Shader|WebGL|GL_INVALID/.test(m.text())) errors.push(m.text()) })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/services.swpc.noaa.gov/**', r => r.abort())
  await page.route('**/trek.nasa.gov/**', r => r.abort())
  await page.addInitScript(q => { localStorage.setItem('graphics-quality', q); localStorage.setItem('lite', q === 'lite' ? '1' : '0') }, quality)
  await page.goto('/#' + id)
  await expect.poll(async () => (await state(page)).flying).toBe(false)
  await page.evaluate(() => (window as unknown as { atlas: { pause(): void } }).atlas.pause())
  return errors
}
async function choose(page: Page, id: string) {
  if (await page.locator('#mission-picker').inputValue() !== id) await page.locator('#mission-picker').selectOption(id)
  await expect.poll(async () => { const s = (await state(page)).spacecraft; return s?.id === id && s.ready }).toBe(true)
}
test('Spacecraft collection renders every model, preserves atlas state and releases switched resources', async ({ page }) => {
  const errors = await start(page, 'cinematic'), before = await state(page)
  await page.locator('#info-missions').click()
  await expect(page.locator('#mission-destination')).toBeVisible()
  await expect(page.locator('#mission-destination option')).toHaveCount(15)
  const seen = new Set<string>(), screenshots = new Set(['voyager1', 'soho', 'magellan', 'akatsuki', 'venusexpress', 'apollo-lm', 'lro', 'solarorbiter', 'perseverance', 'curiosity', 'juice', 'lucy', 'europaclipper', 'philae', 'huygens', 'venera13', 'pragyan', 'marsexpress', 'psyche', 'spherex', 'roman', 'nustar', 'euclid', 'gaia', 'vlt', 'elt', 'alma', 'fast', 'rubin', 'icecube', 'ligo-hanford'])
  const groups = await page.locator('#mission-destination option').evaluateAll(options => options.map(o => (o as HTMLOptionElement).value))
  for (const destination of groups) {
    await page.locator('#mission-destination').selectOption(destination)
    const ids = await page.locator('#mission-picker option').evaluateAll(options => options.map(o => (o as HTMLOptionElement).value))
    for (const id of ids) {
      if (seen.has(id)) continue
      await choose(page, id); seen.add(id)
      expect((await state(page)).spacecraft!.triangles).toBeGreaterThan(500)
      expect((await state(page)).simMs).toBe(before.simMs)
      if (screenshots.has(id)) await page.screenshot({ path: `/tmp/antrosphere-spacecraft-tested-${id}.png` })
    }
  }
  expect(seen.size).toBe(124)
  await page.locator('#mission-destination').selectOption('venus'); await choose(page, 'magellan')
  const first = (await state(page)).gpu
  await choose(page, 'akatsuki'); await choose(page, 'magellan')
  const second = (await state(page)).gpu
  expect(second.geometries).toBeLessThanOrEqual(first.geometries + 1)
  expect(second.textures).toBeLessThanOrEqual(first.textures + 1)
  await page.keyboard.press('Escape')
  await expect(page.locator('#info-missions')).toBeFocused()
  // Compare resources after the atlas has resumed its own rendering passes.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
  const after = await state(page)
  expect(after.spacecraft).toBeNull(); expect(after.simMs).toBe(before.simMs)
  for (let i = 0; i < 3; i++) expect(after.view.camera[i]).toBeCloseTo(before.view.camera[i], 6)
  expect(after.gpu.geometries).toBeLessThanOrEqual(before.gpu.geometries + 2)
  expect(after.gpu.textures).toBeLessThanOrEqual(before.gpu.textures + 2)
  for (let i = 0; i < 2; i++) {
    await page.locator('#info-missions').click()
    await page.locator('#mission-destination').selectOption('mars'); await choose(page, 'perseverance')
    await page.locator('#mission-exit').click()
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    const released = (await state(page)).gpu
    expect(released.textures).toBeLessThanOrEqual(after.gpu.textures)
    expect(released.geometries).toBeLessThanOrEqual(after.gpu.geometries)
  }
  expect(errors).toEqual([])
})
test('Spacecraft collection supports a Lite phone, model retry, navigation and keyboard controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const large: string[] = []
  page.on('request', r => { if (/8k_.*\.webp/.test(r.url())) large.push(r.url()) })
  const errors = await start(page)
  await page.route('**/models/magellan.glb', r => r.abort())
  await page.locator('#info-missions').click()
  await page.locator('#mission-destination').selectOption('venus')
  await page.locator('#mission-picker').selectOption('magellan')
  await expect(page.locator('#mission-retry')).toBeVisible()
  await page.unroute('**/models/magellan.glb'); await page.locator('#mission-retry').click(); await choose(page, 'magellan')
  await page.locator('#mission-next').click(); await choose(page, 'venusexpress')
  await expect(page.locator('#mission-credit')).toContainText('minh họa')
  await page.locator('#mission-prev').click(); await choose(page, 'magellan')
  await page.locator('#mission-look').focus(); await page.keyboard.press('ArrowRight')
  await page.locator('#mission-reset').click()
  for (const [width, height] of [[390, 844], [320, 600], [768, 1024], [667, 375]]) {
    await page.setViewportSize({ width, height })
    for (const id of ['mission-exit', 'mission-reset', 'mission-destination', 'mission-picker', 'mission-next']) await expect(page.locator('#' + id)).toBeInViewport()
    expect(await page.locator('#spacecraft-missions').evaluate(el => el.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: `/tmp/antrosphere-spacecraft-phone-${width}.png` })
  }
  await page.locator('#mission-exit').click()
  await expect(page.locator('#info-missions')).toBeFocused()
  expect(large).toEqual([]); expect(errors).toEqual([])
})


test('Planetary spacecraft retain the selected planet and distinguish rovers, landers and ice-giant flybys', async ({ page }) => {
  const errors = await start(page, 'lite', 'neptune')
  await page.locator('#info-missions').click()
  await expect(page.locator('#mission-destination')).toHaveValue('neptune')
  await choose(page, 'voyager2')
  await expect(page.locator('#mission-destination-note')).toContainText('Voyager 2')
  await expect(page.locator('#mission-picker option')).toHaveCount(1)
  await page.locator('#mission-destination').selectOption('mars')
  await page.locator('#mission-type').selectOption('rover')
  const rovers = await page.locator('#mission-picker option').evaluateAll(items => items.map(o => (o as HTMLOptionElement).value))
  expect(rovers.sort()).toEqual(['curiosity', 'opportunity', 'perseverance', 'spirit', 'zhurong'])
  await choose(page, 'perseverance')
  await page.locator('#mission-destination').selectOption('jupiter')
  await page.locator('#mission-type').selectOption('orbiter')
  const orbiters = await page.locator('#mission-picker option').evaluateAll(items => items.map(o => (o as HTMLOptionElement).value))
  expect(orbiters.sort()).toEqual(['galileo', 'juno'])
  await page.locator('#mission-destination').selectOption('saturn')
  await expect(page.locator('#mission-type')).toHaveValue('all')
  await page.locator('#mission-type').selectOption('lander')
  await choose(page, 'huygens')
  await expect(page.locator('#mission-picker option')).toHaveCount(1)
  await page.locator('#mission-destination').selectOption('uranus')
  await choose(page, 'voyager2')
  await expect(page.locator('#mission-destination-note')).toContainText('1986')
  await page.screenshot({ path: '/tmp/antrosphere-spacecraft-uranus.png' })
  await page.locator('#mission-exit').click()
  await expect(page.locator('#info-missions')).toBeFocused()
  expect(errors).toEqual([])
})
