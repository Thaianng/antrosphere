import { test, expect, type Page } from '@playwright/test'
test.use({ serviceWorkers: 'block' })
type State = { focus: string; flying: boolean; simMs: number; view: { camera: number[] }; surface: { width: number; detail: { file: string; loaded: boolean; failed: boolean } | null }; mercuryMission: { id: string; ready: boolean; triangles: number } | null; gpu: { geometries: number; textures: number } }
const state = (p: Page): Promise<State> => p.evaluate(() => (window as unknown as { atlas: { state(): State } }).atlas.state())
const start = async (page: Page, quality: string) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && /Shader|WebGL|GL_INVALID/.test(m.text())) errors.push(m.text()) })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/services.swpc.noaa.gov/**', route => route.abort())
  await page.route('**/trek.nasa.gov/**', route => route.abort())
  await page.addInitScript(quality => { localStorage.setItem('graphics-quality', quality); localStorage.setItem('lite', quality === 'lite' ? '1' : '0') }, quality)
  await page.goto('/#mercury')
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await expect.poll(async () => (await state(page)).flying).toBe(false)
  await page.evaluate(() => (window as unknown as { atlas: { pause(): void } }).atlas.pause())
  return errors
}
test('Mercury mission gallery preserves the atlas date and camera while rendering all three spacecraft', async ({ page }) => {
  const errors = await start(page, 'cinematic')
  await expect.poll(async () => (await state(page)).surface.width).toBe(8192)
  const before = await state(page)
  let messengerGPU: State['gpu'] | null = null
  await expect(page.locator('#info-missions')).toBeVisible({ timeout: 2000 })
  await page.locator('#info-missions').click()
  await expect(page.locator('#mercury-missions')).toBeVisible()
  for (const id of ['mariner10', 'messenger', 'bepicolombo', 'messenger']) {
    await page.locator(`[data-mercury-mission="${id}"]`).click()
    await expect.poll(async () => (await state(page)).mercuryMission?.ready).toBe(true)
    const snapshot = await state(page)
    expect(snapshot.mercuryMission?.id).toBe(id)
    expect(snapshot.mercuryMission!.triangles).toBeGreaterThan(1000)
    expect(snapshot.mercuryMission!.triangles).toBeLessThan(150000)
    expect(snapshot.simMs).toBe(before.simMs)
    await page.screenshot({ path: `/tmp/antrosphere-mission-${id}.png` })
    if (id === 'messenger') {
      const gpu = (await state(page)).gpu
      if (messengerGPU) {
        expect(gpu.geometries).toBeLessThanOrEqual(messengerGPU.geometries + 1)
        expect(gpu.textures).toBeLessThanOrEqual(messengerGPU.textures + 1)
      }
      messengerGPU = gpu
    }
  }
  await page.locator('#mission-look').focus(); await page.keyboard.press('ArrowRight')
  await page.locator('#mission-reset').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('#mercury-missions')).toHaveCount(0)
  await expect(page.locator('#info-missions')).toBeFocused()
  const after = await state(page)
  expect(after.focus).toBe('mercury'); expect(after.simMs).toBe(before.simMs)
  for (let i = 0; i < 3; i++) expect(after.view.camera[i]).toBeCloseTo(before.view.camera[i], 6)
  expect(after.mercuryMission).toBeNull()
  expect(after.gpu.geometries).toBeLessThanOrEqual(before.gpu.geometries + 2)
  expect(errors).toEqual([])
})
test('Mercury mission gallery remains usable on a Lite phone and handles unavailable models', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: 'reduce' })
  const large: string[] = []
  page.on('request', r => { if (/8k_.*\.webp/.test(r.url())) large.push(r.url()) })
  const errors = await start(page, 'lite')
  await page.route('**/models/bepicolombo.glb', r => r.abort())
  await page.locator('#info-missions').click()
  await expect(page.locator('#mission-exit')).toBeInViewport()
  await page.locator('[data-mercury-mission="bepicolombo"]').click()
  await expect(page.locator('#mission-retry')).toBeVisible()
  await expect(page.locator('#mission-status')).toContainText('mô hình')
  await page.unroute('**/models/bepicolombo.glb'); await page.locator('#mission-retry').click()
  await expect.poll(async () => (await state(page)).mercuryMission?.ready).toBe(true)
  await page.screenshot({ path: '/tmp/antrosphere-mission-phone.png' })
  for (const selector of ['#mission-exit', '#mission-reset', '[data-mercury-mission="mariner10"]']) await expect(page.locator(selector)).toBeInViewport()
  for (const [width, height] of [[320, 600], [768, 1024], [667, 375]]) {
    await page.setViewportSize({ width, height })
    await expect(page.locator('#mission-exit')).toBeInViewport()
    await expect(page.locator('#mission-reset')).toBeInViewport()
    await expect(page.locator('[data-mercury-mission="bepicolombo"]')).toBeInViewport()
    expect(await page.locator('#mercury-missions').evaluate(el => el.scrollWidth <= innerWidth)).toBe(true)
    if (height < 500) {
      const nav = await page.locator('#mission-nav').boundingBox(), report = await page.locator('.mission-report').boundingBox()
      expect(nav!.x + nav!.width).toBeLessThan(report!.x)
    }
    await page.screenshot({ path: `/tmp/antrosphere-mission-screen-${width}.png` })
  }
  expect(await page.locator('#mercury-missions').evaluate(el => el.scrollWidth <= innerWidth)).toBe(true)
  await page.locator('#mission-exit').click()
  await expect(page.locator('#info-missions')).toBeFocused()
  expect(large).toEqual([]); expect(errors).toEqual([])
})

test('Mercury resolves a genuine 8K surface and keeps the inspection date unchanged', async ({ page }) => {
  const errors = await start(page, 'cinematic'), before = await state(page)
  await expect.poll(async () => (await state(page)).surface.width).toBe(8192)
  await page.locator('#info-detail-view').click()
  await expect.poll(async () => (await state(page)).flying).toBe(false)
  expect((await state(page)).simMs).toBe(before.simMs)
  await page.keyboard.press('h'); await expect(page.locator('#ui')).toHaveCSS('opacity', '0')
  await page.screenshot({ path: '/tmp/antrosphere-mercury-after.png' })
  expect((await state(page)).surface.detail?.file).toBe('8k_mercury.webp')
  expect(errors).toEqual([])
})

test('Mercury falls back from 8K to 4K once when the larger map is unavailable', async ({ page }) => {
  let attempts = 0
  await page.route('**/textures/8k_mercury.webp', route => { attempts++; return route.abort() })
  const errors = await start(page, 'cinematic')
  await expect.poll(async () => (await state(page)).surface.width).toBe(4096)
  expect((await state(page)).surface.detail?.file).toBe('4k_mercury.webp')
  for (let i = 0; i < 8; i++) await page.evaluate(() => new Promise(requestAnimationFrame))
  expect(attempts).toBe(1)
  expect(errors).toEqual([])
})

test('Mercury closes during slow spacecraft loads without leaving extra decoder pools', async ({ page }) => {
  const errors = await start(page, 'lite'), before = await state(page), workers = page.workers().length
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route('**/models/messenger.glb', async route => { await gate; await route.continue() })
  try {
    for (let i = 0; i < 2; i++) {
      await page.locator('#info-missions').click()
      await expect(page.locator('#mercury-missions')).toBeVisible()
      await expect(page.locator('#mission-look')).toHaveAttribute('aria-busy', 'true')
      await page.locator('#mission-exit').click()
      await expect(page.locator('#mercury-missions')).toHaveCount(0)
    }
  } finally { release() }
  await expect.poll(() => page.workers().length).toBeGreaterThan(workers)
  await page.evaluate(async () => { for (let i = 0; i < 12; i++) await new Promise(requestAnimationFrame) })
  expect(page.workers().length).toBeLessThanOrEqual(workers + 4)
  expect((await state(page)).mercuryMission).toBeNull()
  expect((await state(page)).gpu.geometries).toBeLessThanOrEqual(before.gpu.geometries + 2)
  expect(errors).toEqual([])
})
