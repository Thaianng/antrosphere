import { expect, test, type Page } from '@playwright/test'

type AtlasState = {
  quality: string; flying: boolean; gpu: { geometries: number; textures: number }
  cinematic: null | { frames: number; seconds: number; paused: boolean; phase: string; camera: number[]; palette: string }
}
const state = (page: Page): Promise<AtlasState> => page.evaluate(() => (window as unknown as { atlas: { state(): AtlasState } }).atlas.state())
const errors = (page: Page): string[] => {
  const found: string[] = []
  page.on('pageerror', error => found.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|Cinematic/i.test(message.text())) found.push(message.text()) })
  return found
}
const ready = async (page: Page): Promise<void> => {
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await expect.poll(async () => (await state(page)).flying).toBe(false)
}

test('impact loads on request, supports seeking and orbit, and releases its resources', async ({ page }) => {
  const failures = errors(page), requests: string[] = []
  page.on('request', request => { if (/cinematic-experience.*\.js/.test(request.url())) requests.push(request.url()) })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#earth'); await ready(page)
  expect(requests).toEqual([])
  await page.locator('#btn-cinematic').click()
  await expect(page.locator('#cinematic-experience')).toBeVisible()
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(2)
  expect(requests.length).toBeGreaterThan(0)
  expect((await state(page)).cinematic).toMatchObject({ seconds: 24, paused: true, phase: 'ejection' })
  await page.screenshot({ path: '/tmp/antrosphere-cinematic-desktop.png' })
  const timeline = page.locator('#cinematic-time')
  await timeline.focus(); await page.keyboard.press('Home')
  await expect.poll(async () => (await state(page)).cinematic?.seconds).toBe(0)
  await expect(page.locator('[data-impact-time="0"]')).toHaveAttribute('aria-current', 'step')
  await timeline.focus(); await page.keyboard.press('End')
  await expect(page.locator('#cinematic-clock')).toHaveText('01:00 / 01:00')
  expect((await state(page)).cinematic?.phase).toBe('aftermath')
  await page.locator('[data-impact-time="18"]').click()
  expect((await state(page)).cinematic?.phase).toBe('contact')
  await page.locator('[data-impact-time="26"]').click()
  for (const palette of ['ocean', 'ice', 'molten']) {
    await page.locator(`[data-impact-palette=${palette}]`).click()
    expect((await state(page)).cinematic?.palette).toBe(palette)
    await expect(page.locator(`[data-impact-palette=${palette}]`)).toHaveAttribute('aria-pressed', 'true')
  }
  const camera = (await state(page)).cinematic!.camera
  await page.locator('#cinematic-look').focus(); await page.keyboard.press('ArrowLeft')
  expect((await state(page)).cinematic!.camera).not.toEqual(camera)
  await page.locator('#cinematic-reset').click()
  await page.locator('#cinematic-replay').click()
  expect((await state(page)).cinematic).toMatchObject({ seconds: 0, paused: true })
  await page.locator('#cinematic-play').click()
  await expect.poll(async () => (await state(page)).cinematic?.seconds ?? 0).toBeGreaterThan(0)
  await page.locator('#cinematic-play').click()
  const paused = (await state(page)).cinematic!.seconds, frames = (await state(page)).cinematic!.frames
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(frames + 2)
  expect((await state(page)).cinematic!.seconds).toBe(paused)
  const before = (await state(page)).gpu
  await page.keyboard.press('Escape')
  await expect(page.locator('#cinematic-experience')).toHaveCount(0)
  expect((await state(page)).cinematic).toBeNull()
  expect(before.geometries - (await state(page)).gpu.geometries).toBeGreaterThanOrEqual(7)
  expect(before.textures - (await state(page)).gpu.textures).toBeGreaterThanOrEqual(12)
  await expect(page.locator('#btn-cinematic')).toBeFocused()
  await page.locator('#btn-cinematic').click()
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(1)
  await page.locator('#cinematic-exit').click()
  expect((await state(page)).cinematic).toBeNull()
  await page.locator('#info-environment').click()
  await expect(page.locator('#planet-experience')).toBeVisible()
  await page.evaluate(() => (window as unknown as { atlas: { go(id: string): void } }).atlas.go('impact'))
  await expect(page.locator('#cinematic-experience')).toBeVisible()
  await expect(page.locator('#planet-experience')).toHaveCount(0)
  await page.locator('#cinematic-exit').click()
  expect(failures).toEqual([])
})

test('phone entry, controls and clean view fit 320px and support touch orbit', async ({ page }) => {
  const failures = errors(page)
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/')
  await expect(page.locator('.land-opts [data-graphics-quality]')).toBeVisible()
  await expect(page.locator('[data-go=impact]')).toBeEnabled()
  await page.locator('[data-go=impact]').click()
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(1)
  for (const selector of ['#cinematic-exit', '#cinematic-play', '#cinematic-time', '#cinematic-reset', '[data-impact-palette=molten]', '[data-impact-palette=ice]']) {
    const box = await page.locator(selector).boundingBox()
    expect(box).not.toBeNull(); expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(320)
    expect(box!.y + box!.height).toBeLessThanOrEqual(720)
  }
  const before = (await state(page)).cinematic!.camera
  await page.screenshot({ path: '/tmp/antrosphere-cinematic-phone-initial.png' })
  const touch = await page.context().newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 140, y: 320 }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 350 }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  expect((await state(page)).cinematic!.camera).not.toEqual(before)
  const beforePinch = (await state(page)).cinematic!.camera
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 130, y: 320 }, { x: 190, y: 320 }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 110, y: 320 }, { x: 210, y: 320 }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  expect((await state(page)).cinematic!.camera).not.toEqual(beforePinch)
  await page.screenshot({ path: '/tmp/antrosphere-cinematic-phone.png' })
  await page.locator('#cinematic-clean').click()
  await expect(page.locator('#cinematic-chrome')).toBeHidden()
  await expect(page.locator('#cinematic-exit')).toBeVisible()
  await page.locator('#cinematic-clean').click()
  await page.setViewportSize({ width: 768, height: 1024 })
  await expect(page.locator('#cinematic-exit')).toBeInViewport()
  await page.setViewportSize({ width: 667, height: 375 })
  await expect(page.locator('#cinematic-time')).toBeInViewport()
  await page.screenshot({ path: '/tmp/antrosphere-cinematic-landscape.png' })
  await page.locator('#cinematic-exit').click()
  await expect(page.locator('#cinematic-experience')).toHaveCount(0)
  expect(failures).toEqual([])
})

test('Cinematic quality is persisted and renders Atlas surfaces without shader errors', async ({ page }) => {
  const failures = errors(page)
  await page.goto('/'); await expect(page.locator('#start')).toBeEnabled()
  await page.locator('.land-opts [data-graphics-quality]').selectOption('cinematic')
  await expect(page.locator('#start')).toBeEnabled()
  await page.locator('[data-go=earth]').click(); await ready(page)
  expect((await state(page)).quality).toBe('cinematic')
  await page.locator('#btn-settings').click()
  await expect(page.locator('#settings [data-graphics-quality]')).toHaveValue('cinematic')
  await page.locator('#settings-close').click()
  if (await page.locator('#info').isVisible()) await page.locator('#info-close').click()
  await page.screenshot({ path: '/tmp/antrosphere-earth-cinematic.png' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.locator('#btn-cinematic')).toBeInViewport()
  for (const id of ['moon', 'saturn']) {
    await page.evaluate(body => (window as unknown as { atlas: { go(id: string): void } }).atlas.go(body), id)
    await ready(page)
    await page.locator('#info-close').click()
    await page.screenshot({ path: `/tmp/antrosphere-${id}-cinematic.png` })
  }
  expect(failures).toEqual([])
})
