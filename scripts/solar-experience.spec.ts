import { test, expect, type Page } from '@playwright/test'

test.use({ serviceWorkers: 'block' })
type State = { focus: string; flying: boolean; quality: string; simMs: number; solar: { visible: boolean; loops: number; vertices: number; activity: number; projectedRadius: number }; gpu: { geometries: number; textures: number } }
const state = (page: Page): Promise<State> => page.evaluate(() => (window as unknown as { atlas: { state(): State } }).atlas.state())
const ready = async (page: Page): Promise<void> => { await expect.poll(async () => (await state(page)).flying).toBe(false) }
const setup = async (page: Page, quality: string): Promise<string[]> => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|GL_INVALID/.test(message.text())) errors.push(message.text()) })
  await page.route('**/services.swpc.noaa.gov/**', route => route.abort())
  await page.addInitScript(quality => { localStorage.setItem('graphics-quality', quality); localStorage.setItem('lite', quality === 'lite' ? '1' : '0') }, quality)
  await page.goto('/#sun'); await ready(page)
  return errors
}

test('solar cinematic renders resolved surface and exterior plasma through orbit and close-up', async ({ page }) => {
  const errors = await setup(page, 'cinematic')
  await page.locator('#info-close').click(); await page.keyboard.press('h')
  const before = await state(page)
  expect(before.solar).toMatchObject({ visible: true, loops: 40, activity: 1 })
  expect(before.solar.vertices).toBeLessThan(30000)
  const capture = await page.screenshot({ path: '/tmp/antrosphere-solar-cinematic.png' })
  expect(errors).toEqual([])
  const pixels = await page.evaluate(async ({ imageData, radius }) => {
    const image = new Image(); image.src = imageData; await image.decode()
    const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height
    const context = canvas.getContext('2d')!; context.drawImage(image, 0, 0)
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data
    let count = 0, sum = 0, squares = 0, white = 0, plasma = 0
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      const r = Math.hypot(x - canvas.width / 2, y - canvas.height / 2) / radius, i = (y * canvas.width + x) * 4
      const red = data[i], green = data[i + 1], blue = data[i + 2]
      if (r < .8) { const light = red * .2126 + green * .7152 + blue * .0722; count++; sum += light; squares += light * light; if (red > 250 && green > 245 && blue > 225) white++ }
      if (r > 1.02 && r < 1.38 && red > 135 && green < red * .75 && blue < red * .45) plasma++
    }
    return { contrast: Math.sqrt(squares / count - (sum / count) ** 2), clipped: white / count, plasma }
  }, { imageData: `data:image/png;base64,${capture.toString('base64')}`, radius: before.solar.projectedRadius })
  expect(pixels.contrast).toBeGreaterThan(9)
  expect(pixels.clipped).toBeLessThan(.18)
  expect(pixels.plasma).toBeGreaterThan(80)
  console.info('Solar rendered pixels:', pixels)
  await page.keyboard.press('h')
  await page.mouse.move(460, 340); await page.mouse.down(); await page.mouse.move(570, 395, { steps: 8 }); await page.mouse.up()
  await page.locator('#zoom-in').click()
  await expect.poll(async () => (await state(page)).solar.projectedRadius).toBeGreaterThan(before.solar.projectedRadius * 1.2)
  await page.screenshot({ path: '/tmp/antrosphere-solar-close.png' })
  expect((await state(page)).solar.vertices).toBe(before.solar.vertices)
  await page.locator('#zoom-out').click(); await page.locator('#zoom-out').click()
  await expect.poll(async () => (await state(page)).solar.projectedRadius).toBeLessThan(before.solar.projectedRadius)
  await page.screenshot({ path: '/tmp/antrosphere-solar-far.png' })
  // Continue into the Solar System overview; slider zero reaches the galactic atlas, outside this view.
  await page.locator('#zoom').evaluate((input: HTMLInputElement) => { input.value = String(Math.max(0, Number(input.value) - 120)); input.dispatchEvent(new Event('input', { bubbles: true })) })
  await expect.poll(async () => (await state(page)).solar.projectedRadius).toBeLessThan(2)
  expect((await state(page)).solar.visible).toBe(false)
  await page.screenshot({ path: '/tmp/antrosphere-solar-distant.png' })
  const geometryCount = (await state(page)).gpu.geometries
  await page.evaluate(async () => { for (let frame = 0; frame < 15; frame++) await new Promise(requestAnimationFrame) })
  expect((await state(page)).gpu.geometries).toBe(geometryCount)
  expect(errors).toEqual([])
})

test('solar Lite keeps bounded geometry, phone controls, interior and compact-remnant fading', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = await setup(page, 'lite')
  expect((await state(page)).solar.loops).toBe(2)
  expect((await state(page)).solar.vertices).toBeLessThan(1000)
  await page.locator('#info-close').click(); await page.screenshot({ path: '/tmp/antrosphere-solar-phone.png' })
  await expect(page.locator('#btn-cinematic')).toBeInViewport()
  await page.evaluate(() => (window as unknown as { atlas: { go(id: string): void } }).atlas.go('sun')); await ready(page)
  await page.locator('#info-interior').click(); await expect(page.locator('#body-interior')).toBeVisible()
  await page.keyboard.press('Escape'); await expect(page.locator('#body-interior')).toHaveCount(0)
  await page.locator('#sun-future').click()
  await page.locator('#t-line').evaluate((input: HTMLInputElement) => { input.value = input.max; input.dispatchEvent(new Event('input', { bubbles: true })) })
  await expect.poll(async () => (await state(page)).solar.activity).toBe(0)
  expect((await state(page)).solar.visible).toBe(false)
  expect(errors).toEqual([])
})
