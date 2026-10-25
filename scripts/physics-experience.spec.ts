import { expect, test, type Page } from '@playwright/test'

type State = {
  interior: null | { id: string; selected: string; frames: number; paused: boolean }
  cinematic: null | { frames: number; seconds: number; paused: boolean; mode: string; projectile: number[]; experiment: null | {
    input: { target: string; massKg: number; speedKmS: number; angleDeg: number; azimuthDeg: number }
    results: { energyJ: number; contactSpeedKmS: number; contactAngleDeg: number; surface: string }
  } }
  gpu: { geometries: number; textures: number }
}
const state = (page: Page): Promise<State> => page.evaluate(() => (window as unknown as { atlas: { state(): State } }).atlas.state())
const captureErrors = (page: Page): string[] => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|Interior|Cinematic/i.test(message.text())) errors.push(message.text()) })
  return errors
}

test('Sun cutaway has inspectable plasma layers and frees the GPU resources', async ({ page }) => {
  const errors = captureErrors(page), fetched: string[] = []
  page.on('request', request => { if (/body-interior-experience.*\.js/.test(request.url())) fetched.push(request.url()) })
  await page.goto('/#sun')
  await expect(page.locator('#info-interior')).toBeVisible()
  expect(fetched).toEqual([])
  await page.locator('#info-interior').click()
  await expect(page.locator('#body-interior')).toBeVisible()
  await expect.poll(async () => (await state(page)).interior?.frames ?? 0).toBeGreaterThan(1)
  await expect(page.locator('#interior-layers button')).toHaveCount(5)
  await page.locator('[data-interior-layer="0"]').click()
  await expect(page.locator('#interior-description')).toContainText('15 triệu')
  expect((await state(page)).interior?.selected).toBe('core')
  await page.locator('[data-interior-layer="-1"]').click()
  await page.screenshot({ path: '/tmp/antrosphere-sun-cutaway-final.png' })
  await page.locator('#interior-pause').click()
  await expect(page.locator('#interior-pause')).toHaveAttribute('aria-pressed', 'true')
  const before = (await state(page)).gpu
  await page.keyboard.press('Escape')
  await expect(page.locator('#body-interior')).toHaveCount(0)
  expect((await state(page)).interior).toBeNull()
  expect(before.geometries - (await state(page)).gpu.geometries).toBeGreaterThan(7)
  await expect(page.locator('#info-interior')).toBeFocused()
  expect(errors).toEqual([])
})

test('ice giant keeps its outer atmosphere and exposes the separate hot-fluid cutaway', async ({ page }) => {
  const errors = captureErrors(page)
  await page.goto('/#uranus')
  await expect(page.locator('#info-environment')).toContainText('khí quyển ngoài')
  await page.locator('#info-environment').click()
  await expect(page.locator('#planet-subtitle')).toContainText('Khí quyển ngoài')
  await page.locator('#planet-exit').click()
  await page.locator('#info-interior').click()
  await expect.poll(async () => (await state(page)).interior?.frames ?? 0).toBeGreaterThan(1)
  await page.locator('[data-interior-layer="1"]').click()
  await expect(page.locator('#interior-layer-name')).toContainText('Chất lưu nóng')
  await expect(page.locator('#interior-description')).toContainText('không phải mặt đất băng')
  await expect(page.locator('#interior-source')).toHaveAttribute('href', 'https://science.nasa.gov/uranus/facts/')
  await page.locator('[data-interior-layer="-1"]').click()
  await page.screenshot({ path: '/tmp/antrosphere-uranus-cutaway-final.png' })
  await page.locator('#interior-exit').click()
  expect(errors).toEqual([])
})

test('laboratory inputs change the physical encounter and launch a seekable flight', async ({ page }) => {
  const errors = captureErrors(page)
  await page.goto('/#earth')
  await expect(page.locator('#info-live')).toContainText('kg')
  await expect(page.locator('#info-live')).toContainText('km/s')
  await page.locator('#info-impact').click()
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(1)
  expect((await state(page)).cinematic?.mode).toBe('lab')
  const first = (await state(page)).cinematic!.experiment!
  expect(first.input.target).toBe('earth')
  await page.locator('#impact-speed').fill('40')
  await expect.poll(async () => (await state(page)).cinematic?.experiment?.input.speedKmS).toBe(40)
  expect((await state(page)).cinematic!.experiment!.results.energyJ).toBeGreaterThan(first.results.energyJ * 2)
  await page.locator('#impact-mass').fill('2e13')
  await expect.poll(async () => (await state(page)).cinematic?.experiment?.input.massKg).toBe(2e13)
  await page.locator('#impact-angle').focus(); await page.keyboard.press('End')
  expect((await state(page)).cinematic!.experiment!.results.contactAngleDeg).toBe(90)
  const position = (await state(page)).cinematic!.projectile
  await page.locator('#impact-angle').focus(); await page.keyboard.press('Home')
  await expect.poll(async () => (await state(page)).cinematic!.projectile.join(',')).not.toBe(position.join(','))
  await page.locator('#impact-azimuth').focus(); await page.keyboard.press('End')
  expect((await state(page)).cinematic!.experiment!.input.azimuthDeg).toBe(180)
  await page.locator('#impact-launch').click()
  await expect.poll(async () => (await state(page)).cinematic?.seconds ?? 0).toBeGreaterThan(0)
  await page.locator('#cinematic-play').click()
  await page.locator('#cinematic-time').focus(); await page.keyboard.press('End')
  await expect(page.locator('#cinematic-clock')).toHaveText('01:00 / 01:00')
  await page.locator('#impact-target').selectOption('jupiter')
  await expect.poll(async () => (await state(page)).cinematic?.experiment?.input.target).toBe('jupiter')
  expect((await state(page)).cinematic!.experiment!.results.surface).toBe('fluid')
  await expect(page.locator('#impact-scale')).toContainText('không có hố trên mặt đất rắn')
  await page.locator('#impact-target').selectOption('earth')
  await page.locator('#impact-angle').focus(); await page.keyboard.press('End')
  await page.locator('#impact-focus').click(); await page.locator('[data-impact-time="18"]').click()
  await page.screenshot({ path: '/tmp/antrosphere-physical-impact-final.png' })
  await page.locator('#impact-mass').fill('0')
  await expect(page.locator('#impact-validation')).toBeVisible()
  await expect(page.locator('#impact-launch')).toBeDisabled()
  await page.locator('#impact-mass').fill('1e13')
  await expect(page.locator('#impact-validation')).toBeHidden()
  await expect(page.locator('#impact-launch')).toBeEnabled()
  await page.keyboard.press('Escape')
  expect((await state(page)).cinematic).toBeNull()
  expect(errors).toEqual([])
})

test('phone cutaway and lab controls remain accessible at 320px', async ({ page }) => {
  const errors = captureErrors(page)
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/#sun')
  await page.locator('#info-interior').click()
  await expect(page.locator('#body-interior')).toBeVisible()
  await expect(page.locator('#interior-exit')).toBeInViewport()
  await page.screenshot({ path: '/tmp/antrosphere-interior-phone.png' })
  await page.locator('#interior-exit').click()
  await page.goto('/#earth')
  await page.locator('#info-impact').click()
  await expect(page.locator('#impact-lab-root')).toBeVisible()
  const box = await page.locator('#impact-lab-root').boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(320)
  await page.locator('#impact-speed').fill('30')
  await page.locator('#impact-launch').click()
  await expect(page.locator('#impact-lab-panel')).not.toHaveAttribute('open')
  await page.locator('#cinematic-play').click()
  await page.screenshot({ path: '/tmp/antrosphere-impact-lab-phone.png' })
  await expect(page.locator('#cinematic-exit')).toBeInViewport()
  await page.keyboard.press('Escape')
  expect(errors).toEqual([])
})
