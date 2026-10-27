import { test, expect, type Page } from '@playwright/test'
import { Vector3 } from 'three'
import { iauQuat, J2000, toJD } from '../src/astro'
import { solarLoops, solarLoopPoint, solarSpotRadius } from '../src/solar-detail'

test.use({ serviceWorkers: 'block' })
type Region = { generation: number; age: number; opacity: number; growth: number; centre: number[] }
type State = { focus: string; flying: boolean; quality: string; simMs: number; view: { camera: number[]; target: number[] }; surface: { width: number }; solar: { visible: boolean; loops: number; vertices: number; activity: number; projectedRadius: number; seconds: number; regions: Region[] }; gpu: { geometries: number; textures: number } }
const state = (page: Page): Promise<State> => page.evaluate(() => (window as unknown as { atlas: { state(): State } }).atlas.state())
const ready = async (page: Page): Promise<void> => { await expect(page.locator('body')).not.toHaveClass(/intro/); await expect.poll(async () => (await state(page)).flying).toBe(false) }
const setup = async (page: Page, quality: string): Promise<string[]> => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|GL_INVALID/.test(message.text())) errors.push(message.text()) })
  await page.route('**/services.swpc.noaa.gov/**', route => route.abort())
  await page.addInitScript(quality => { if (!sessionStorage.getItem('solar-quality-initialized')) { localStorage.setItem('graphics-quality', quality); localStorage.setItem('lite', quality === 'lite' ? '1' : '0'); sessionStorage.setItem('solar-quality-initialized', '1') } }, quality)
  await page.goto('/#sun'); await ready(page)
  return errors
}

const renderedSolar = async (page: Page, path: string) => {
  const radius = (await state(page)).solar.projectedRadius, capture = await page.screenshot({ path })
  return page.evaluate(async ({ imageData, radius }) => {
    const image = new Image(); image.src = imageData; await image.decode()
    const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height
    const context = canvas.getContext('2d')!; context.drawImage(image, 0, 0)
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data
    let count = 0, sum = 0, squares = 0, white = 0, plasma = 0
    const sectors = Array<number>(36).fill(0), inner: number[] = []
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      const r = Math.hypot(x - canvas.width / 2, y - canvas.height / 2) / radius, i = (y * canvas.width + x) * 4
      const red = data[i], green = data[i + 1], blue = data[i + 2]
      if (r < .8) { const light = red * .2126 + green * .7152 + blue * .0722; inner.push(light); count++; sum += light; squares += light * light; if (red > 250 && green > 245 && blue > 225) white++ }
      if (r > 1.04 && r < 1.4 && red > 135 && green < red * .75 && blue < red * .45) {
        plasma++
        const angle = Math.atan2(y - canvas.height / 2, x - canvas.width / 2) + Math.PI
        sectors[Math.min(35, Math.floor(angle / (Math.PI * 2) * 36))]++
      }
    }
    inner.sort((a, b) => a - b)
    const median = inner[Math.floor(inner.length / 2)], shadow = inner[Math.floor(inner.length * .001)]
    return { contrast: Math.sqrt(squares / count - (sum / count) ** 2), clipped: white / count, plasma, sectors, spotContrast: (median - shadow) / median, darkFeatures: inner.filter(light => light < median * .72).length }
  }, { imageData: `data:image/png;base64,${capture.toString('base64')}`, radius })
}
const frames = (page: Page, count = 2) => page.evaluate(async count => { for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame) }, count)
const preview = async (page: Page, seconds: number): Promise<void> => {
  await page.evaluate(seconds => (window as unknown as { atlas: { solarTime(seconds: number): void } }).atlas.solarTime(seconds), seconds)
  await frames(page)
}

test('solar close-up resolves evolving quiet granules and a dark umbra with radial penumbral fibres', async ({ browser, baseURL }) => {
  const errors: string[] = [], ms = Date.parse('2026-10-26T12:00:00Z'), distance = 1.08
  const orientation = iauQuat(286.13, 63.87, 84.176 + 14.1844 * (toJD(ms) - J2000))
  const views = [new Vector3(0, .8, .6), new Vector3().fromArray(solarLoopPoint(solarLoops('cinematic')[0], 0)).normalize()]
  const captures: Buffer[] = []
  let geometryCount = 0
  for (const [i, normal] of views.entries()) {
    const camera = normal.clone().applyQuaternion(orientation).multiplyScalar(distance).toArray()
    const context = await browser.newContext({ baseURL, viewport: { width: 960, height: 720 }, serviceWorkers: 'block', reducedMotion: 'reduce' })
    try {
      const page = await context.newPage()
      page.on('pageerror', error => errors.push(error.message))
      page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|GL_INVALID/.test(message.text())) errors.push(message.text()) })
      await page.route('**/services.swpc.noaa.gov/**', route => route.abort())
      await page.addInitScript(({ camera, ms }) => {
        localStorage.setItem('graphics-quality', 'cinematic'); localStorage.setItem('lite', '0')
        sessionStorage.setItem('resume', JSON.stringify({ ms, paused: true, rateIdx: 9, panel: 'atlas', solarSeconds: 8, view: { id: 'sun', camera, target: [0, 0, 0], info: false } }))
      }, { camera, ms })
      await page.goto('/#sun'); await ready(page)
      await expect.poll(async () => (await state(page)).surface.width).toBeGreaterThan(512)
      await page.evaluate(() => { for (const layer of ['orbits', 'labels', 'grid', 'asteroids', 'comets', 'satellites']) (window as unknown as { atlas: { layer(name: string, on: boolean): void } }).atlas.layer(layer, false) })
      await page.keyboard.press('h'); await frames(page, 8)
      if (i === 0) {
        geometryCount = (await state(page)).gpu.geometries
        captures.push(await page.screenshot({ path: '/tmp/antrosphere-solar-convection-a.png' }))
        await preview(page, 16)
        captures.push(await page.screenshot({ path: '/tmp/antrosphere-solar-convection-b.png' }))
        await preview(page, 8)
        captures.push(await page.screenshot({ path: '/tmp/antrosphere-solar-convection-replay.png' }))
        expect((await state(page)).gpu.geometries).toBe(geometryCount)
      } else captures.push(await page.screenshot({ path: '/tmp/antrosphere-solar-penumbra.png' }))
    } finally { await context.close() }
  }
  const page = await browser.newPage()
  try {
    const metrics = await page.evaluate(async ({ pictures, spotRadius }) => {
      const images = await Promise.all(pictures.map(async src => { const image = new Image(); image.src = src; await image.decode(); return image }))
      const W = images[0].width, H = images[0].height
      const light = images.map(image => {
        const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H
        const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0)
        const data = ctx.getImageData(0, 0, W, H).data
        return Array.from({ length: W * H }, (_, i) => .2126 * data[i * 4] + .7152 * data[i * 4 + 1] + .0722 * data[i * 4 + 2])
      })
      let change = 0, replay = 0, count = 0, fine = 0, mean = 0
      for (let y = H / 2 - 140; y < H / 2 + 140; y++) for (let x = W / 2 - 140; x < W / 2 + 140; x++) {
        const j = y * W + x
        change += Math.abs(light[0][j] - light[1][j]); replay += Math.abs(light[0][j] - light[2][j]); mean += light[0][j]
        fine += Math.abs(light[0][j] - (light[0][j - 2] + light[0][j + 2] + light[0][j - 2 * W] + light[0][j + 2 * W]) / 4); count++
      }
      const radius = spotRadius * H / (2 * Math.tan(Math.PI / 8) * .08)
      const sample = (x: number, y: number) => light[3][Math.round(y) * W + Math.round(x)]
      let core = 0, coreN = 0, quiet = 0, quietN = 0, across = 0, along = 0, fibresN = 0
      for (let y = 6; y < H - 6; y++) for (let x = 6; x < W - 6; x++) {
        const dx = x - W / 2, dy = y - H / 2, r = Math.hypot(dx, dy), v = sample(x, y)
        if (r < radius * .2) { core += v; coreN++ }
        if (r > radius * 1.2 && r < radius * 1.4) { quiet += v; quietN++ }
        if (r > radius * .57 && r < radius * .8) {
          const a = dx / r * 3, b = dy / r * 3
          across += Math.abs(2 * v - sample(x - b, y + a) - sample(x + b, y - a))
          along += Math.abs(2 * v - sample(x + a, y + b) - sample(x - a, y - b)); fibresN++
        }
      }
      return { change: change / count, replay: replay / count, fine: fine / count, mean: mean / count,
        umbraContrast: 1 - (core / coreN) / (quiet / quietN), fibreAcross: across / fibresN, fibreAlong: along / fibresN }
    }, { pictures: captures.map(capture => `data:image/png;base64,${capture.toString('base64')}`), spotRadius: solarSpotRadius(0, 0, 0) })
    console.info('Solar close surface:', metrics)
    expect(metrics.mean).toBeGreaterThan(90)
    expect(metrics.fine).toBeGreaterThan(.7)
    expect(metrics.change).toBeGreaterThan(.8)
    expect(metrics.replay).toBeLessThan(.02)
    expect(metrics.umbraContrast).toBeGreaterThan(.35)
    expect(metrics.fibreAcross).toBeGreaterThan(metrics.fibreAlong * 1.15)
    expect(errors).toEqual([])
  } finally { await page.close() }
})

test('solar limb glow stays outside the resolved photosphere instead of drawing long surface stripes', async ({ browser, baseURL }) => {
  const captures: Buffer[] = [], views: State['view'][] = [], errors: string[] = []
  for (const withoutShell of [false, true]) {
    const context = await browser.newContext({ baseURL, viewport: { width: 960, height: 720 }, serviceWorkers: 'block', reducedMotion: 'reduce' })
    try {
      const page = await context.newPage()
      page.on('pageerror', error => errors.push(error.message))
      page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|GL_INVALID/.test(message.text())) errors.push(message.text()) })
      await page.route('**/services.swpc.noaa.gov/**', route => route.abort())
      await page.addInitScript(withoutShell => {
        localStorage.setItem('graphics-quality', 'cinematic'); localStorage.setItem('lite', '0')
        const d = 1.12
        sessionStorage.setItem('resume', JSON.stringify({ ms: Date.parse('2026-10-26T12:00:00Z'), paused: true, rateIdx: 9, panel: 'atlas', solarSeconds: 8,
          view: { id: 'sun', camera: [0, 0, d], target: [-d / Math.sqrt(d * d - 1), 0, 0], info: false } }))
        // A controlled render disables only the shell, keeping the actual surface and plasma shaders intact.
        if (withoutShell) {
          const original = WebGL2RenderingContext.prototype.shaderSource
          WebGL2RenderingContext.prototype.shaderSource = function(shader, source) {
            if (source.includes('#define CHROMOSPHERE')) source = source.replace('#ifdef CHROMOSPHERE', '#ifdef CHROMOSPHERE\n discard;')
            original.call(this, shader, source)
          }
        }
      }, withoutShell)
      await page.goto('/#sun'); await ready(page)
      await expect(page.locator('body')).not.toHaveClass(/intro/)
      await page.evaluate(() => { for (const layer of ['orbits', 'labels', 'grid', 'asteroids', 'comets', 'satellites']) (window as unknown as { atlas: { layer(name: string, on: boolean): void } }).atlas.layer(layer, false) })
      await page.keyboard.press('h'); await expect(page.locator('#ui')).toHaveCSS('opacity', '0'); await frames(page, 8)
      views.push((await state(page)).view)
      captures.push(await page.screenshot({ path: `/tmp/antrosphere-solar-limb-${withoutShell ? 'control' : 'glow'}.png` }))
    } finally { await context.close() }
  }
  for (const axis of [0, 1, 2]) expect(views[0].camera[axis]).toBeCloseTo(views[1].camera[axis], 8)
  const context = await browser.newContext(), page = await context.newPage()
  try {
    const difference = await page.evaluate(async ({ pictures, view }) => {
      const images = await Promise.all(pictures.map(async data => { const image = new Image(); image.src = data; await image.decode(); return image }))
      const [W, H] = [images[0].width, images[0].height]
      const pixels = images.map(image => { const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0); return ctx.getImageData(0, 0, W, H).data })
      const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
      const norm = (v: number[]) => { const length = Math.hypot(...v); return v.map(x => x / length) }
      const C = view.camera, F = norm(view.target.map((v, i) => v - C[i])), R = norm(cross(F, [0, 1, 0])), U = cross(R, F), tan = Math.tan(Math.PI / 8)
      let sum = 0, count = 0, rimSum = 0, rimCount = 0
      for (let y = Math.floor(H * .2); y < H * .8; y++) for (let x = 0; x < W; x++) {
        const a = ((x + .5) / W * 2 - 1) * tan * W / H, b = (1 - (y + .5) / H * 2) * tan
        const D = norm(F.map((v, i) => v + R[i] * a + U[i] * b)), impact = Math.hypot(...cross(C, D))
        if (D.reduce((s, v, i) => s + v * C[i], 0) >= 0) continue
        const inner = impact > .9 && impact < .98, rim = impact > 1.003 && impact < 1.012
        if (!inner && !rim) continue
        const j = (y * W + x) * 4
        let delta = 0
        for (let k = 0; k < 3; k++) delta += Math.abs(pixels[0][j + k] - pixels[1][j + k])
        if (inner) { sum += delta; count++ } else { rimSum += delta; rimCount++ }
      }
      return { count, mean: sum / (count * 3), rimCount, rimMean: rimSum / (rimCount * 3) }
    }, { pictures: captures.map(capture => `data:image/png;base64,${capture.toString('base64')}`), view: views[0] })
    console.info('Solar shell contribution inside photosphere:', difference)
    expect(difference.count).toBeGreaterThan(10000)
    expect(difference.mean).toBeLessThan(1)
    expect(difference.rimCount).toBeGreaterThan(2000)
    expect(difference.rimMean).toBeGreaterThan(3)
    expect(errors).toEqual([])
  } finally { await context.close() }
})

test('solar cinematic renders resolved surface and exterior plasma through orbit and close-up', async ({ page }) => {
  const errors = await setup(page, 'cinematic')
  await page.locator('#info-close').click(); await page.keyboard.press('h')
  await expect(page.locator('#ui')).toHaveCSS('opacity', '0')
  const before = await state(page)
  expect(before.solar).toMatchObject({ visible: true, loops: 40, activity: 1 })
  expect(before.solar.vertices).toBeLessThan(30000)
  const pixels = await renderedSolar(page, '/tmp/antrosphere-solar-cinematic.png')
  expect(errors).toEqual([])
  // Quiet whole-disk granules are unresolved. Preserve sunspot contrast instead of forcing coarse grain.
  expect(pixels.spotContrast).toBeGreaterThan(.28)
  expect(pixels.darkFeatures).toBeGreaterThan(16)
  expect(pixels.clipped).toBeLessThan(.18)
  expect(pixels.plasma).toBeGreaterThan(80)
  console.info('Solar rendered pixels:', { contrast: pixels.contrast, clipped: pixels.clipped, plasma: pixels.plasma })
  await page.keyboard.press('h')
  await page.mouse.move(460, 340); await page.mouse.down(); await page.mouse.move(570, 395, { steps: 8 }); await page.mouse.up()
  await page.locator('#zoom-in').click()
  await expect.poll(async () => (await state(page)).solar.projectedRadius).toBeGreaterThan(before.solar.projectedRadius * 1.2)
  await page.screenshot({ path: '/tmp/antrosphere-solar-close.png' })
  expect((await state(page)).solar.vertices).toBe(before.solar.vertices)
  await page.locator('#zoom-in').click()
  await expect.poll(async () => (await state(page)).solar.projectedRadius).toBeGreaterThan(1200)
  await page.screenshot({ path: '/tmp/antrosphere-solar-granules.png' })
  const closeRadius = (await state(page)).solar.projectedRadius
  await page.locator('#zoom-out').click()
  await expect.poll(async () => (await state(page)).solar.projectedRadius).toBeLessThan(closeRadius * .8)
  await page.locator('#zoom').evaluate((input: HTMLInputElement) => { input.value = String(Math.max(0, Number(input.value) - 180)); input.dispatchEvent(new Event('input', { bubbles: true })) })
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

test('solar plasma grows, respawns elsewhere without geometry churn, pauses and restores across quality reload', async ({ page }) => {
  const errors = await setup(page, 'cinematic')
  await page.locator('#info-close').click()
  await page.evaluate(() => (window as unknown as { atlas: { pause(): void } }).atlas.pause())
  await preview(page, 8)
  const before = await state(page), first = await renderedSolar(page, '/tmp/antrosphere-plasma-life-a.png')
  await preview(page, 80)
  const after = await state(page), second = await renderedSolar(page, '/tmp/antrosphere-plasma-life-b.png')
  expect(after.simMs).toBe(before.simMs)
  expect(after.solar.vertices).toBe(before.solar.vertices)
  expect(after.solar.regions.some((r, i) => r.generation !== before.solar.regions[i].generation && r.centre.some((c, k) => Math.abs(c - before.solar.regions[i].centre[k]) > .1))).toBe(true)
  expect(second.sectors.some((count, i) => count > 15 && first.sectors[i] === 0), 'New arches must occupy a newly rendered exterior sector, not only change a timestamp').toBe(true)
  await frames(page, 15)
  expect((await state(page)).solar.seconds).toBe(after.solar.seconds)
  expect((await state(page)).solar.regions).toEqual(after.solar.regions)
  expect((await state(page)).solar.projectedRadius).toBeCloseTo(after.solar.projectedRadius, 8)
  expect((await state(page)).gpu.geometries).toBe(after.gpu.geometries)
  await page.evaluate(() => (window as unknown as { atlas: { pause(value: boolean): void } }).atlas.pause(false))
  await expect.poll(async () => (await state(page)).solar.seconds).toBeGreaterThan(80)
  await page.emulateMedia({ reducedMotion: 'reduce' }); await frames(page)
  const reduced = await state(page); await frames(page, 12)
  expect((await state(page)).solar.seconds).toBe(reduced.solar.seconds)
  expect((await state(page)).solar.regions).toEqual(reduced.solar.regions)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(async () => (await state(page)).solar.seconds).toBeGreaterThan(reduced.solar.seconds)
  await page.evaluate(() => (window as unknown as { atlas: { pause(): void } }).atlas.pause())
  await preview(page, 80)
  const saved = await state(page)
  await Promise.all([page.waitForEvent('domcontentloaded'), page.locator('#btn-cinematic').click()])
  await ready(page)
  expect((await state(page)).quality).toBe('balanced')
  expect((await state(page)).solar.seconds).toBe(80)
  expect((await state(page)).solar.regions).toEqual(saved.solar.regions.slice(0, 5))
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
