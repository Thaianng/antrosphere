import { test, expect, type Page } from '@playwright/test'

// Controlled image failures must bypass service-worker cache responses.
test.use({ serviceWorkers: 'block' })

const read = (page: Page) => page.evaluate(() => (window as unknown as { atlas: { state(): {
  focus: string; flying: boolean; simMs: number; weatherDays: number; quality: string; view: { camera: number[] };
  surface: { width: number; height: number; terrainTiles: number; detail: { id: string; loaded: boolean; failed: boolean } | null; inspection: { id: string; latitude: number; longitude: number } | null }
} } }).atlas.state())
const ready = async (page: Page): Promise<void> => {
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await expect.poll(async () => (await read(page)).flying).toBe(false)
}
const failures = (page: Page): string[] => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|GL_INVALID/.test(message.text())) errors.push(message.text()) })
  return errors
}
const quality = (page: Page, value: string) => page.addInitScript(value => { if (!sessionStorage.getItem('visual-quality-initialized')) { localStorage.setItem('graphics-quality', value); localStorage.setItem('lite', value === 'lite' ? '1' : '0'); sessionStorage.setItem('visual-quality-initialized', '1') } }, value)

test('cinematic detail maps and inspection views reveal all eight planets and the Moon without moving the date', async ({ page }) => {
  test.setTimeout(360000)
  const errors = failures(page), requested: string[] = []
  page.on('request', request => { if (/(?:[48]k_(jupiter|mercury|mars|saturn|venus_atmosphere)|luna-[48]k)\.webp/.test(request.url())) requested.push(request.url()) })
  await quality(page, 'cinematic'); await page.goto('/#jupiter'); await ready(page)
  for (const [id, label, width] of [
    ['jupiter', 'Vết Đỏ Lớn', 4096], ['neptune', 'thời Voyager', 2048], ['saturn', 'lục giác', 4096], ['uranus', 'vùng cực', 2048],
    ['mercury', 'Caloris', 8192], ['venus', 'dải mây', 4096], ['mars', 'Olympus', 8192], ['earth', 'lục địa', 2048], ['moon', 'cao nguyên', 4096],
  ] as const) {
    if ((await read(page)).focus !== id) { await page.evaluate(id => (window as unknown as { atlas: { go(id: string): void } }).atlas.go(id), id); await ready(page) }
    await page.evaluate(() => (window as unknown as { atlas: { pause(): void } }).atlas.pause())
    const before = await read(page)
    await expect(page.locator('#info-detail-view')).toContainText(label)
    await page.locator('#info-detail-view').click(); await ready(page)
    await expect(page.locator('#planet-detail-card')).toBeVisible()
    const frame = await read(page)
    expect(frame.surface.inspection?.id).toBe(id)
    expect(frame.simMs).toBe(before.simMs)
    expect(frame.weatherDays).toBe(before.weatherDays)
    await expect.poll(async () => (await read(page)).surface.width).toBeGreaterThanOrEqual(width)
    if (['jupiter', 'neptune'].includes(id)) expect(frame.surface.inspection!.latitude).toBeLessThan(0)
    if (width >= 4096) expect((await read(page)).surface.detail?.id).toBe(id)
    else expect((await read(page)).surface.detail).toBeNull()
    await page.screenshot({ path: `/tmp/antrosphere-detail-${id}.png` })
    await page.locator('#planet-detail-close').click()
    await expect(page.locator('#info-detail-view')).toBeFocused()
  }
  expect(new Set(requested.map(url => url.split('/').pop())).size).toBe(6)
  expect(errors).toEqual([])
})

test('inspection survives quality changes, falls back offline and stays accessible on phones', async ({ page }) => {
  const errors = failures(page)
  await quality(page, 'cinematic')
  let attempts = 0
  await page.route('**/textures/4k_jupiter.webp', route => { attempts++; return route.abort() })
  await page.goto('/#jupiter'); await ready(page)
  await expect.poll(async () => (await read(page)).surface.detail?.failed).toBe(true)
  await page.locator('#info-detail-view').click(); await ready(page)
  await expect.poll(async () => (await read(page)).surface.width).toBe(2048)
  const before = await read(page)
  await Promise.all([page.waitForEvent('domcontentloaded'), page.locator('#btn-cinematic').click()])
  await ready(page)
  await expect.poll(async () => (await read(page)).quality).toBe('balanced')
  await expect(page.locator('#planet-detail-card')).toBeVisible()
  const after = await read(page)
  expect(after.simMs).toBe(before.simMs); expect(after.weatherDays).toBe(before.weatherDays)
  expect(after.surface.inspection).toEqual(before.surface.inspection)
  for (const axis of [0,1,2]) expect(after.view.camera[axis]).toBeCloseTo(before.view.camera[axis], 3)
  expect(attempts).toBe(1)
  for (const [width, height] of [[320,600],[390,844],[768,1024],[667,375]]) {
    await page.setViewportSize({ width, height })
    await expect(page.locator('#planet-detail-close')).toBeInViewport({ ratio: 1 })
    const card = await page.locator('#planet-detail-card').boundingBox()
    expect(card!.x).toBeGreaterThanOrEqual(0); expect(card!.x + card!.width).toBeLessThanOrEqual(width)
    expect(card!.y + card!.height).toBeLessThan(height > 500 ? height * .48 : height)
    expect(await page.locator('#planet-detail-card').evaluate(card => card.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)))).toBe(false)
    await page.screenshot({ path: `/tmp/antrosphere-detail-phone-${width}.png` })
  }
  await page.locator('#planet-detail-notes > summary').focus(); await page.keyboard.press('Space')
  await expect(page.locator('#planet-detail-notes')).toHaveAttribute('open', '')
  await page.keyboard.press('Space'); await expect(page.locator('#planet-detail-notes')).not.toHaveAttribute('open')
  expect((await read(page)).weatherDays).toBe(before.weatherDays)
  await page.locator('#planet-detail-close').focus(); await page.keyboard.press('Space')
  await expect(page.locator('#planet-detail-card')).toBeHidden()
  await expect(page.locator('#info-detail-view')).toBeFocused()
  await page.keyboard.press('Space'); await ready(page)
  await expect(page.locator('#planet-detail-card')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#planet-detail-card')).toBeHidden()
  await expect(page.locator('#info-detail-view')).toBeFocused()
  expect(errors).toEqual([])
})

test('Lite keeps correct storm navigation without requesting high-resolution maps', async ({ page }) => {
  const errors = failures(page), hd: string[] = []
  page.on('request', request => { if (/(?:[48]k_(jupiter|mercury|mars|saturn|venus_atmosphere)|luna-[48]k)\.webp/.test(request.url())) hd.push(request.url()) })
  await quality(page, 'lite'); await page.goto('/#jupiter'); await ready(page)
  await page.locator('#info-detail-view').click(); await ready(page)
  expect((await read(page)).surface.inspection!.latitude).toBeLessThan(0)
  await expect.poll(async () => (await read(page)).surface.width).toBe(2048)
  expect(hd).toEqual([]); expect(errors).toEqual([])
})

test('Venus cloud markings survive the atmosphere in rendered pixels', async ({ page }) => {
  const errors = failures(page)
  await quality(page, 'cinematic'); await page.goto('/#venus'); await ready(page)
  await page.locator('#info-detail-view').click(); await ready(page)
  await expect.poll(async () => (await read(page)).surface.width).toBe(4096)
  const capture = await page.screenshot({ path: '/tmp/antrosphere-venus-clouds.png' })
  const contrast = await page.evaluate(async data => {
    const image = new Image(); image.src = data; await image.decode()
    const canvas = document.createElement('canvas'); canvas.width = 200; canvas.height = 160
    const context = canvas.getContext('2d')!; context.drawImage(image, 380, 280, 200, 160, 0, 0, 200, 160)
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
    let difference = 0, samples = 0
    for (let y = 8; y < canvas.height - 8; y++) for (let x = 8; x < canvas.width - 8; x++) {
      const i = (y * canvas.width + x) * 4
      difference += Math.abs(pixels[i] - pixels[i + 32]) + Math.abs(pixels[i] - pixels[i + canvas.width * 32]); samples += 2
    }
    return difference / samples
  }, `data:image/png;base64,${capture.toString('base64')}`)
  // A smooth yellow veil measured ~0.2; local cloud contrast must remain visible above that gradient.
  expect(contrast).toBeGreaterThan(.6)
  expect(errors).toEqual([])
})

test('rocky landmark overviews keep a coherent atlas map and stream terrain on closer approach', async ({ page }) => {
  const errors = failures(page)
  await quality(page, 'cinematic'); await page.goto('/#mercury'); await ready(page)
  for (const id of ['mercury', 'earth', 'mars']) {
    if ((await read(page)).focus !== id) { await page.evaluate(id => (window as unknown as { atlas: { go(id: string): void } }).atlas.go(id), id); await ready(page) }
    await page.locator('#info-detail-view').click(); await ready(page)
    expect((await read(page)).surface.terrainTiles).toBe(0)
    await page.screenshot({ path: `/tmp/antrosphere-detail-${id}.png` })
    if (id !== 'mars') await page.locator('#planet-detail-close').click()
  }
  const terrainRequests: string[] = []
  page.on('request', request => { if (/Mars_Viking_MDIM21/.test(request.url())) terrainRequests.push(request.url()) })
  await page.locator('#zoom').evaluate((input: HTMLInputElement) => { input.value = String(Math.min(1000, Number(input.value) + 300)); input.dispatchEvent(new Event('input', { bubbles: true })) })
  await expect.poll(async () => Math.hypot(...(await read(page)).view.camera) - 1).toBeLessThan(.12)
  await expect.poll(() => terrainRequests.length).toBeGreaterThan(0)
  expect(errors).toEqual([])
})

test('focused 8K maps fall back once and keep base imagery when every detail tier is offline', async ({ page }) => {
  const errors = failures(page), attempts = new Map<string, number>()
  await quality(page, 'cinematic')
  await page.route(/\/textures\/(?:8k_mercury|8k_mars|4k_mars)\.webp$/, route => {
    const name = new URL(route.request().url()).pathname.split('/').pop()!
    attempts.set(name, (attempts.get(name) ?? 0) + 1)
    return route.abort()
  })
  await page.goto('/#mercury'); await ready(page)
  await expect.poll(async () => (await read(page)).surface.width).toBe(4096)
  expect((await read(page)).surface.detail?.loaded).toBe(true)
  await page.evaluate(() => (window as unknown as { atlas: { go(id: string): void } }).atlas.go('mars')); await ready(page)
  await expect.poll(async () => (await read(page)).surface.detail?.failed).toBe(true)
  await expect.poll(async () => (await read(page)).surface.width).toBe(2048)
  // Wait for rendering progress, then ensure per-frame requests did not restart failed downloads.
  await page.evaluate(() => new Promise<void>(resolve => { let frames = 0; const step = () => ++frames < 25 ? requestAnimationFrame(step) : resolve(); requestAnimationFrame(step) }))
  expect(Object.fromEntries(attempts)).toEqual({ '8k_mercury.webp': 1, '8k_mars.webp': 1, '4k_mars.webp': 1 })
  expect(errors).toEqual([])
})

test('partial moon mosaics expose an illuminated inspection of imaged terrain without changing the date', async ({ page }) => {
  const errors = failures(page)
  await quality(page, 'cinematic'); await page.goto('/#ariel'); await ready(page)
  await page.evaluate(() => (window as unknown as { atlas: { pause(): void } }).atlas.pause())
  const before = (await read(page)).simMs
  for (const id of ['ariel', 'miranda', 'umbriel', 'titania', 'oberon', 'triton', 'charon']) {
    await page.evaluate(id => (window as unknown as { atlas: { go(id: string): void } }).atlas.go(id), id); await ready(page)
    await expect(page.locator('#info-detail-view')).toContainText('đã được chụp')
    await page.locator('#info-detail-view').click(); await ready(page)
    const frame = await read(page)
    expect(frame.surface.inspection?.id).toBe(id)
    expect(frame.simMs).toBe(before)
    await expect.poll(async () => (await read(page)).surface.width).toBeGreaterThanOrEqual(1440)
    await expect(page.locator('#planet-map-source')).toHaveAttribute('href', 'textures/MOON-SOURCES.md')
    await expect(page.locator('#planet-detail-note')).toContainText('thiếu dữ liệu ảnh')
    expect(frame.surface.detail).toBeNull()
    await page.locator('#planet-detail-close').click()
  }
  expect(errors).toEqual([])
})
