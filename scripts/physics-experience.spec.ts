import { expect, test, type Page } from '@playwright/test'

type State = {
  interior: null | { id: string; selected: string; frames: number; paused: boolean }
  cinematic: null | { frames: number; renderedSeconds: number; seconds: number; paused: boolean; mode: string; camera: number[]; projectile: number[];
    target: { radius: number; visible: boolean }; morphology: { id: string; profile: string; aspectRatio: number }; feedback: { visible: boolean; strength: number; radius: number; depthTest: boolean }; marker: { supportVertex: number[]; position: number[]; radius: number; visible: boolean }; targetScreen: { x: number; y: number; radius: number };
    effects: { rockEjecta: boolean; physicalScale: boolean };
    contact: { physicalSeconds: number; speedKmS: number; massKg: number; massFraction: number; depositedEnergyJ: number; targetEnergyJ: number; outcome: { regime: string; family: string; transientCraterKm: number | null }; age: number; breakup: number; growth: number; scarGrowth: number; heat: number; surface: string };
    site: { point: number[]; normal: number[]; latitude: number; longitude: number }; experiment: null | {
    input: { target: string; kind: string; massKg: number; densityKgM3: number; speedKmS: number; angleDeg: number; azimuthDeg: number; latitudeDeg: number; longitudeDeg: number }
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
const seek = async (page: Page, seconds: number): Promise<void> => {
  await page.locator('#cinematic-time').evaluate((input: HTMLInputElement, time) => { input.value = String(time); input.dispatchEvent(new Event('input', { bubbles: true })) }, seconds)
  await expect.poll(async () => (await state(page)).cinematic?.renderedSeconds).toBe(seconds)
  expect((await state(page)).cinematic!.seconds).toBe(seconds)
}

const setup = async (page: Page, options: { site?: boolean; material?: boolean } = {}): Promise<void> => {
  const panel = page.locator('#impact-lab-panel')
  if (await panel.getAttribute('open') === null) await panel.locator(':scope > summary').click()
  await page.locator('#impact-setup-tab').click()
  for (const [id, open] of [['impact-site-options', options.site], ['impact-material-options', options.material]] as const) {
    const detail = page.locator(`#${id}`)
    if (open && await detail.getAttribute('open') === null) await detail.locator(':scope > summary').click()
  }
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
  await setup(page, { site: true }); await page.locator('#impact-azimuth').focus(); await page.keyboard.press('End')
  expect((await state(page)).cinematic!.experiment!.input.azimuthDeg).toBe(180)
  await page.locator('#impact-launch').click()
  await expect.poll(async () => (await state(page)).cinematic?.seconds ?? 0).toBeGreaterThan(0)
  await page.locator('#cinematic-play').click()
  await page.locator('#cinematic-time').focus(); await page.keyboard.press('End')
  await expect(page.locator('#cinematic-clock')).toHaveText('01:00 / 01:00')
  await setup(page); await page.locator('#impact-target').selectOption('jupiter')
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

test('famous projectiles fill reference properties, preserve the flight and detach on manual edits', async ({ page }) => {
  const errors = captureErrors(page)
  await page.goto('/#earth')
  await page.locator('#info-impact').click()
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(1)
  await expect(page.locator('#impact-projectile')).toBeVisible({ timeout: 3000 })
  await expect(page.locator('#impact-projectile option')).toHaveCount(11)
  await page.locator('#impact-speed').fill('37')
  await page.locator('#impact-angle').focus(); await page.keyboard.press('End')
  await page.locator('#impact-projectile').selectOption('67p')
  let input = (await state(page)).cinematic!.experiment!.input
  expect(input).toMatchObject({ kind: 'comet', massKg: 9.982e12, densityKgM3: 533, target: 'earth', speedKmS: 37, angleDeg: 90 })
  await expect(page.locator('#impact-projectile-source')).toHaveAttribute('href', /esa.int/)
  await page.locator('#impact-projectile').selectOption('apophis')
  await expect(page.locator('#impact-projectile-note')).toContainText('giả định mật độ')
  await expect(page.locator('#impact-projectile-source')).toHaveAttribute('href', /apophis-facts/)
  await page.locator('#impact-projectile').selectOption('tunguska')
  await expect(page.locator('#impact-projectile-note')).toContainText('50–80 m')
  await page.locator('#impact-projectile').selectOption('meteor-crater')
  expect((await state(page)).cinematic!.experiment!.input).toMatchObject({ kind: 'iron', densityKgM3: 7800 })
  await setup(page, { material: true }); await page.locator('#impact-density').fill('7000')
  await expect(page.locator('#impact-projectile')).toHaveValue('custom')
  await expect(page.locator('#impact-projectile-source')).toBeHidden()
  expect((await state(page)).cinematic!.experiment!.input.densityKgM3).toBe(7000)
  await page.locator('#impact-projectile').selectOption('bennu')
  await page.locator('#impact-target').selectOption('neptune')
  await expect(page.locator('#impact-projectile')).toHaveValue('bennu')
  input = (await state(page)).cinematic!.experiment!.input
  expect(input).toMatchObject({ target: 'neptune', massKg: 7.329e10, densityKgM3: 1190, speedKmS: 37, angleDeg: 90 })
  await page.screenshot({ path: '/tmp/antrosphere-famous-projectiles.png' })
  await page.locator('#impact-launch').click()
  await expect.poll(async () => (await state(page)).cinematic?.seconds ?? 0).toBeGreaterThan(0)
  await page.locator('#cinematic-play').click()
  await page.keyboard.press('Escape')
  expect(errors).toEqual([])
})

test('laboratory bodies keep their size and geometry; fragments occlude naturally and the crater persists', async ({ page }) => {
  const errors = captureErrors(page)
  await page.goto('/#moon'); await page.locator('#info-impact').click()
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(1)
  await page.locator('#impact-projectile').selectOption('67p')
  await page.locator('#impact-inspect').click()
  await page.screenshot({ path: '/tmp/antrosphere-nucleus-67p.png' })
  expect((await state(page)).cinematic!.morphology.id).toBe('67p')
  expect((await state(page)).cinematic!.morphology.profile).toBe('bilobed')
  expect((await state(page)).cinematic!.morphology.aspectRatio).toBeGreaterThan(1.5)
  await page.locator('#impact-focus').click()
  await seek(page, 15.9)
  const before = (await state(page)).cinematic!.marker
  await seek(page, 16)
  const atContact = (await state(page)).cinematic!, touching = atContact.marker
  const supportPoint = touching.position.map((value, i) => value + touching.supportVertex[i] * touching.radius)
  for (const axis of [0, 1, 2]) expect(supportPoint[axis]).toBeCloseTo(atContact.site.point[axis], 7)
  expect(atContact.feedback.visible).toBe(true); expect(atContact.feedback.strength).toBeGreaterThan(.8)
  expect(atContact.feedback.depthTest).toBe(true)
  expect(Math.hypot(...touching.position.map((x, i) => x - before.position[i]))).toBeLessThan(.15)
  await seek(page, 17)
  const during = (await state(page)).cinematic!
  expect(during.marker.radius).toBe(before.radius)
  expect(during.marker.visible).toBe(true)
  expect(during.feedback.visible).toBe(true); expect(during.feedback.strength).toBeGreaterThan(.4)
  expect(during.contact.breakup).toBeGreaterThan(0); expect(during.contact.breakup).toBeLessThan(1)
  await page.screenshot({ path: '/tmp/antrosphere-lab-contact-breakup.png' })
  await seek(page, 60)
  const late = (await state(page)).cinematic!
  expect(late.marker.visible).toBe(true)
  expect(late.marker.radius).toBe(before.radius)
  expect(late.target).toEqual({ radius: 2.8, visible: true })
  expect(late.targetScreen.radius).toBeCloseTo(during.targetScreen.radius, 8)
  expect(late.contact.scarGrowth).toBeGreaterThan(.99); expect(late.contact.surface).toBe('rock')
  expect(late.contact.heat).toBeLessThan(during.contact.heat)
  await page.screenshot({ path: '/tmp/antrosphere-lab-cooled-crater.png' })
  await seek(page, 17)
  expect((await state(page)).cinematic!.marker).toEqual(during.marker)
  await seek(page, 0)
  expect((await state(page)).cinematic!.contact.scarGrowth).toBe(0)
  await setup(page); await page.locator('#impact-target').selectOption('jupiter')
  await page.locator('#impact-focus').click(); await seek(page, 60)
  expect((await state(page)).cinematic!.contact.surface).toBe('atmosphere')
  await expect(page.locator('#impact-regime')).toContainText('vệt mây tối')
  await page.screenshot({ path: '/tmp/antrosphere-lab-atmospheric-scar.png' })
  await page.locator('#impact-target').selectOption('uranus')
  await page.locator('#impact-focus').click(); await seek(page, 60)
  await expect(page.locator('#impact-site-state')).toContainText('Băng khổng lồ')
  await page.screenshot({ path: '/tmp/antrosphere-lab-ice-giant-aftermath.png' })
  for (const id of ['bennu', 'itokawa', 'halley']) {
    await page.locator('#impact-projectile').selectOption(id)
    await page.locator('#impact-inspect').click(); await seek(page, 0)
    expect((await state(page)).cinematic!.morphology.id).toBe(id)
    await page.screenshot({ path: `/tmp/antrosphere-nucleus-${id}.png` })
  }
  await page.keyboard.press('Escape'); expect(errors).toEqual([])
})

test('clicking a planet chooses the site, orbit drags keep it, and oceans have water effects', async ({ page }) => {
  const errors = captureErrors(page)
  await page.goto('/#earth'); await page.locator('#info-impact').click()
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(1)
  await setup(page, { site: true }); await page.locator('#impact-latitude').fill('0'); await page.locator('#impact-longitude').fill('-140')
  await expect.poll(async () => (await state(page)).cinematic!.contact.surface).toBe('water')
  await expect(page.locator('#impact-site-state')).toContainText('Đại dương')
  await page.locator('#impact-focus').click(); await seek(page, 22)
  await page.screenshot({ path: '/tmp/antrosphere-lab-ocean-impact.png' })
  await page.locator('#impact-overview').click(); await seek(page, 0)
  const initial = (await state(page)).cinematic!, p = initial.targetScreen
  await page.mouse.click(p.x + p.radius * .15, p.y - p.radius * .15)
  await expect.poll(async () => (await state(page)).cinematic!.site.longitude).not.toBe(-140)
  const picked = (await state(page)).cinematic!
  expect(picked.site.normal).not.toEqual(initial.site.normal)
  expect(picked.camera).toEqual(initial.camera)
  await expect(page.locator('#impact-latitude')).toHaveValue(picked.site.latitude.toFixed(3))
  const q = picked.targetScreen
  await page.mouse.move(q.x, q.y); await page.mouse.down(); await page.mouse.move(q.x + 70, q.y + 15, { steps: 5 }); await page.mouse.up()
  expect((await state(page)).cinematic!.site).toEqual(picked.site)
  expect((await state(page)).cinematic!.camera).not.toEqual(picked.camera)
  await page.locator('#impact-latitude').fill('40'); await page.locator('#impact-longitude').fill('-100')
  await expect.poll(async () => (await state(page)).cinematic!.contact.surface).toBe('rock')
  await page.locator('#impact-latitude').fill('91')
  await expect(page.locator('#impact-launch')).toBeDisabled()
  await page.keyboard.press('Escape'); expect(errors).toEqual([])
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
  await page.locator('#impact-projectile').selectOption('chelyabinsk')
  expect((await state(page)).cinematic!.experiment!.input.massKg).toBe(1.2e7)
  await page.locator('#impact-speed').fill('30')
  await page.locator('#impact-launch').click()
  await expect(page.locator('#impact-lab-panel')).not.toHaveAttribute('open')
  await page.locator('#cinematic-play').click()
  await page.screenshot({ path: '/tmp/antrosphere-impact-lab-phone.png' })
  await page.locator('#impact-overview').click()
  const before = (await state(page)).cinematic!, point = before.targetScreen
  const touch = await page.context().newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: point.x, y: point.y }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(async () => (await state(page)).cinematic!.site.normal.join(',')).not.toBe(before.site.normal.join(','))
  const tapped = (await state(page)).cinematic!.site
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: point.x - 15, y: point.y }, { x: point.x + 15, y: point.y }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x - 25, y: point.y }, { x: point.x + 25, y: point.y }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  expect((await state(page)).cinematic!.site).toEqual(tapped)
  const camera = (await state(page)).cinematic!.camera
  await page.setViewportSize({ width: 320, height: 670 })
  await page.waitForFunction(() => innerHeight === 670)
  const resizedCamera = (await state(page)).cinematic!.camera
  for (const axis of [0, 1, 2]) expect(resizedCamera[axis]).toBeCloseTo(camera[axis], 10)
  await expect(page.locator('#cinematic-exit')).toBeInViewport()
  await page.keyboard.press('Escape')
  expect(errors).toEqual([])
})


test('airbursts have no ground scar and global collisions are explicitly beyond the aftermath model', async ({ page }) => {
  const errors = captureErrors(page)
  await page.goto('/#earth'); await page.locator('#info-impact').click()
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(1)
  await page.locator('#impact-projectile').selectOption('chelyabinsk')
  await expect(page.locator('#impact-regime')).toContainText('Nổ trong khí quyển')
  await page.locator('#impact-focus').click(); await seek(page, 24)
  const burst = (await state(page)).cinematic!
  expect(burst.contact.outcome.regime).toBe('airburst')
  expect(burst.contact.outcome.transientCraterKm).toBeNull()
  expect(burst.contact.scarGrowth).toBe(0)
  await page.screenshot({ path: '/tmp/antrosphere-lab-airburst.png' })
  await seek(page, 60)
  expect((await state(page)).cinematic!.target).toEqual(burst.target)
  await setup(page, { material: true }); await page.locator('#impact-target').selectOption('ceres')
  await page.locator('#impact-mass').fill('1e18'); await page.locator('#impact-speed').fill('120')
  await expect(page.locator('#impact-regime')).toContainText('Vượt phạm vi')
  await seek(page, 60)
  const beyond = (await state(page)).cinematic!
  expect(beyond.contact.outcome.regime).toBe('outside-model')
  expect(beyond.contact.scarGrowth).toBe(0)
  await expect(page.locator('#cinematic-phase')).toHaveText('Chưa tính hậu quả va chạm toàn cầu')
  await page.keyboard.press('Escape'); expect(errors).toEqual([])
})

const warmPixels = async (page: Page, screenshot: Buffer): Promise<number> => page.evaluate(async encoded => {
  const image = new Image(); image.src = `data:image/png;base64,${encoded}`; await image.decode()
  const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height
  const context = canvas.getContext('2d')!; context.drawImage(image, 0, 0)
  const pixels = context.getImageData(0, 0, image.width, image.height).data
  let count = 0
  for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 210 && pixels[i + 1] > 75 && pixels[i + 2] < 150 && pixels[i] > pixels[i + 1] * 1.15) count++
  return count
}, screenshot.toString('base64'))

test('first-contact pulse is visible from the front and limb, and occluded on the far hemisphere', async ({ page }) => {
  const errors = captureErrors(page)
  await page.goto('/#earth'); await page.locator('#info-impact').click()
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(1)
  await page.locator('#impact-focus').click()
  for (const view of ['front', 'limb']) {
    if (view === 'limb') {
      await page.locator('#cinematic-look').focus()
      for (let i = 0; i < 14; i++) await page.keyboard.press('ArrowRight')
    }
    await page.locator('#cinematic-clean').click()
    await seek(page, 15.9)
    const before = await warmPixels(page, await page.screenshot())
    await seek(page, 16.4)
    const after = await warmPixels(page, await page.screenshot({ path: `/tmp/antrosphere-contact-${view}.png` }))
    expect(after - before, `${view}: contact must be visible in rendered pixels, not just in scene state`).toBeGreaterThan(500)
    await seek(page, 18)
    expect((await state(page)).cinematic!.feedback.strength).toBeGreaterThan(.3)
    await page.locator('#cinematic-clean').click()
  }
  await page.locator('#impact-focus').click()
  await setup(page, { site: true })
  await page.locator('#impact-latitude').fill('-40'); await page.locator('#impact-longitude').fill('80')
  await page.locator('#cinematic-clean').click()
  await seek(page, 15.9); const before = await warmPixels(page, await page.screenshot())
  await seek(page, 16.4); const after = await warmPixels(page, await page.screenshot({ path: '/tmp/antrosphere-contact-far-side.png' }))
  expect(Math.abs(after - before), 'Do not fake an impact through the opaque planet').toBeLessThan(100)
  await page.keyboard.press('Escape'); expect(errors).toEqual([])
})

test('lab setup, results, camera actions and the retained illustrated scene form one keyboard-accessible workflow', async ({ page }) => {
  const errors = captureErrors(page)
  await page.goto('/#uranus')
  await expect(page.locator('#info-explore')).toBeVisible()
  await expect(page.locator('#info-explore #info-environment')).toBeVisible()
  await expect(page.locator('#info-explore #info-interior')).toBeVisible()
  await expect(page.locator('#info-explore #info-impact')).toBeVisible()
  await page.locator('#info-impact').click()
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(1)
  await expect(page.locator('.impact-step legend')).toHaveText(['01 Chọn đích', '02 Chọn vật thể', '03 Đặt đường bay'])
  const launch = page.locator('#impact-launch')
  await expect(launch).toBeInViewport()
  await page.locator('#impact-setup-tab').focus(); await page.keyboard.press('ArrowRight')
  await expect(page.locator('#impact-results-tab')).toBeFocused()
  await expect(page.locator('#impact-result-panel')).toBeVisible()
  await expect(page.locator('#impact-setup')).toBeHidden()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#impact-setup-tab')).toBeFocused()
  await page.locator('#impact-projectile').selectOption('67p'); await page.locator('#impact-speed').fill('33')
  const scenario = (await state(page)).cinematic!.experiment!.input
  await page.locator('#impact-angle').scrollIntoViewIfNeeded(); await expect(launch).toBeInViewport()
  await launch.click()
  await expect(page.locator('#impact-results-tab')).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('#impact-regime')).toBeVisible()
  await page.locator('#cinematic-play').click()
  await page.locator('#cinematic-film-mode').click()
  expect((await state(page)).cinematic!.mode).toBe('cinematic')
  await expect(page.locator('[data-impact-palette="ocean"]')).toBeVisible()
  await page.locator('#cinematic-lab-mode').click()
  expect((await state(page)).cinematic!.experiment!.input).toEqual(scenario)
  await setup(page, { material: true })
  await page.locator('#impact-mass').fill('0')
  await expect(launch).toBeDisabled(); await expect(page.locator('#impact-validation')).toBeVisible()
  await expect(page.locator('#impact-mass')).toHaveAttribute('aria-invalid', 'true')
  await page.locator('#impact-mass').fill('1e13'); await expect(launch).toBeEnabled()
  await expect(page.locator('#impact-mass')).not.toHaveAttribute('aria-invalid')
  for (const [width, height] of [[320, 600], [768, 1024], [1024, 900], [1440, 900], [740, 390]]) {
    await page.setViewportSize({ width, height })
    await expect(launch).toBeInViewport()
    const box = await page.locator('#impact-lab-root').boundingBox()
    expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(width)
    const modes = await page.locator('.cinematic-modes').boundingBox()
    const overlaps = box!.x < modes!.x + modes!.width && box!.x + box!.width > modes!.x && box!.y < modes!.y + modes!.height && box!.y + box!.height > modes!.y
    expect(overlaps, 'The setup sheet must not cover mode navigation on short phones or landscape screens').toBe(false)
  }
  await page.keyboard.press('Escape'); expect(errors).toEqual([])
})

test('coupled entry drives live speed, ablation, energy transfer and gas-only aftermath', async ({ page }) => {
  const errors = captureErrors(page)
  await page.goto('/#jupiter'); await page.locator('#info-impact').click()
  await expect.poll(async () => (await state(page)).cinematic?.frames ?? 0).toBeGreaterThan(1)
  await expect(page.locator('#impact-scale-toggle')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#impact-focus').click()
  await seek(page, 8)
  const entry = (await state(page)).cinematic!.contact
  await seek(page, 16)
  const peak = (await state(page)).cinematic!.contact
  expect(peak.speedKmS).toBeLessThan(entry.speedKmS)
  expect(peak.massKg).toBeLessThan(entry.massKg)
  expect(peak.depositedEnergyJ).toBeGreaterThan(0)
  expect(peak.physicalSeconds).toBe(0)
  await expect(page.locator('#impact-live-speed')).toContainText('km/s')
  await expect(page.locator('#impact-live-mass')).toContainText('%')
  await seek(page, 26)
  const later = (await state(page)).cinematic!
  expect(later.effects).toEqual({ rockEjecta: false, physicalScale: true })
  expect(later.contact.physicalSeconds).toBeGreaterThan(0)
  expect(later.contact.targetEnergyJ).toBe(0)
  await page.screenshot({ path: '/tmp/antrosphere-continuous-gas.png' })
  await seek(page, 16)
  expect((await state(page)).cinematic!.contact).toEqual(peak)
  await page.locator('#impact-scale-toggle').click()
  expect((await state(page)).cinematic!.effects.physicalScale).toBe(false)
  const enlarged = (await state(page)).cinematic!.contact
  for (const key of ['speedKmS', 'massKg', 'depositedEnergyJ', 'physicalSeconds'] as const) expect(enlarged[key]).toBe(peak[key])
  await page.locator('#impact-scale-toggle').click()
  for (const target of ['saturn', 'uranus', 'neptune']) {
    await setup(page); await page.locator('#impact-target').selectOption(target)
    await seek(page, 26)
    const frame = (await state(page)).cinematic!
    expect(frame.effects.rockEjecta).toBe(false)
    expect(frame.contact.outcome.regime).toBe('atmospheric-entry')
    expect(frame.contact.outcome.transientCraterKm).toBeNull()
  }
  await setup(page); await page.locator('#impact-target').selectOption('moon')
  await page.locator('#impact-focus').click(); await seek(page, 16)
  const first = (await state(page)).cinematic!.contact
  await seek(page, 18)
  const contact = (await state(page)).cinematic!
  expect(contact.contact.speedKmS).toBeLessThan(first.speedKmS)
  expect(contact.contact.massKg).toBe(first.massKg)
  expect(contact.contact.targetEnergyJ).toBeGreaterThan(0)
  expect(contact.effects.rockEjecta).toBe(true)
  await page.screenshot({ path: '/tmp/antrosphere-continuous-rock.png' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#impact-launch').click(); await page.locator('#cinematic-play').click(); await seek(page, 26)
  await expect(page.locator('#impact-telemetry')).toBeInViewport()
  await expect(page.locator('#impact-scale-toggle')).toBeInViewport()
  await page.screenshot({ path: '/tmp/antrosphere-continuous-mobile.png' })
  await page.keyboard.press('Escape'); expect(errors).toEqual([])
})
