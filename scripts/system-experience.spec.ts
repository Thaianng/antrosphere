import { test, expect, type Page } from '@playwright/test'

test.use({ serviceWorkers: 'block' })
type BodyView = { id: string; radius: number; drawn: number; pixels: number; screen: number[]; position: number[]; physical: number[]; visible: boolean }
type State = { focus: string; flying: boolean; simMs: number; system: { galactic: boolean; paused: boolean; rate: number; scale: string; trails: boolean; bodies: BodyView[] } }
const state = (page: Page): Promise<State> => page.evaluate(() => (window as unknown as { atlas: { state(): State } }).atlas.state())
const ready = async (page: Page) => { await expect(page.locator('body')).not.toHaveClass(/intro/); await expect.poll(async () => (await state(page)).flying).toBe(false) }
const setup = async (page: Page, id = 'sun') => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  page.on('console', e => { if (e.type() === 'error' && /Shader|WebGL|GL_INVALID/.test(e.text())) errors.push(e.text()) })
  await page.goto('/#' + id); await ready(page)
  return errors
}

test('system globes replace tiny planet markers and preserve physical coordinates in real scale', async ({ page }) => {
  const errors = await setup(page)
  await page.screenshot({ path: '/tmp/antrosphere-system-before.png' })
  await page.locator('#system-overview').click(); await ready(page)
  await page.locator('#t-pause').click()
  const shown = await state(page), planets = ['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']
  for (const id of planets) {
    const body = shown.system.bodies.find(b => b.id === id)!
    expect(body.visible).toBe(true); expect(body.pixels).toBeGreaterThanOrEqual(10.5)
    expect(body.drawn).toBeGreaterThanOrEqual(body.radius)
  }
  await page.screenshot({ path: '/tmp/antrosphere-system-globes.png' })
  await page.locator('#btn-settings').click(); await page.locator('label:has(input[name="scale"][value="real"])').click()
  await expect.poll(async () => (await state(page)).system.scale).toBe('real')
  await expect.poll(async () => (await state(page)).system.bodies.find(b => b.id === 'earth')!.radius).toBeLessThan(.007)
  const real = await state(page)
  for (const b of real.system.bodies) { expect(b.drawn).toBeCloseTo(b.radius, 8); expect(b.physical).toEqual(shown.system.bodies.find(n => n.id === b.id)!.physical) }
  expect(real.simMs).toBe(shown.simMs); expect(errors).toEqual([])
})

test('system motion presets expose advancing orbits, Galactic translation and pause', async ({ page }) => {
  const errors = await setup(page)
  await page.locator('#system-motion').selectOption('orbits'); await ready(page)
  const before = await state(page)
  expect(before.system.rate).toBe(604800)
  await expect.poll(async () => (await state(page)).simMs).toBeGreaterThan(before.simMs + 86400000)
  expect((await state(page)).system.bodies.find(b => b.id === 'earth')!.physical).not.toEqual(before.system.bodies.find(b => b.id === 'earth')!.physical)
  await page.locator('#system-motion').selectOption('galactic'); await ready(page)
  const moving = await state(page), sun = moving.system.bodies.find(b => b.id === 'sun')!
  expect(moving.system.galactic).toBe(true); expect(moving.system.trails).toBe(true)
  await expect.poll(async () => (await state(page)).system.bodies.find(b => b.id === 'sun')!.position).not.toEqual(sun.position)
  await expect.poll(async () => Math.hypot(...(await state(page)).system.bodies.find(b => b.id === 'sun')!.screen.map((v, i) => v - sun.screen[i]))).toBeGreaterThan(.001)
  await page.locator('#t-pause').click()
  const paused = await state(page); await page.screenshot({ path: '/tmp/antrosphere-system-galactic.png' })
  expect((await state(page)).simMs).toBe(paused.simMs)
  await Promise.all([page.waitForEvent('domcontentloaded'), page.locator('#btn-cinematic').click()]); await ready(page)
  const restored = await state(page)
  expect(restored.simMs).toBe(paused.simMs)
  expect(restored.system).toMatchObject({ galactic: true, paused: true, scale: 'explore', rate: 604800 })
  expect(restored.system.bodies.find(b => b.id === 'sun')!.position).toEqual(paused.system.bodies.find(b => b.id === 'sun')!.position)
  await page.evaluate(() => (window as unknown as { atlas: { time(iso: string): void } }).atlas.time('2030-01-01T00:00:00Z'))
  await expect.poll(async () => (await state(page)).system.bodies.find(b => b.id === 'sun')!.position).not.toEqual(restored.system.bodies.find(b => b.id === 'sun')!.position)
  await expect.poll(async () => (await state(page)).system.bodies.find(b => b.id === 'sun')!.visible).toBe(true)
  await page.locator('#system-motion').selectOption('live'); await ready(page)
  await expect.poll(async () => (await state(page)).system).toMatchObject({ galactic: false, rate: 1, paused: false, trails: false })
  expect(errors).toEqual([])
})

test('system satellite views keep moons as globes and time controls usable on phones', async ({ page }) => {
  const errors = await setup(page, 'jupiter')
  await page.locator('#info-system').click(); await ready(page)
  await page.evaluate(() => (window as unknown as { atlas: { pause(): void } }).atlas.pause())
  const view = await state(page)
  for (const id of ['io','europa','ganymede','callisto']) expect(view.system.bodies.find(b => b.id === id)!.pixels).toBeGreaterThan(5)
  await page.screenshot({ path: '/tmp/antrosphere-system-jupiter.png' })
  for (const [width,height] of [[320,720],[390,844],[768,1024],[1440,900]]) {
    await page.setViewportSize({ width,height })
    if (width === 390) {
      await page.evaluate(() => (window as unknown as { atlas: { go(id: string): void } }).atlas.go('jupiter')); await ready(page)
      await page.locator('#info-system').click(); await ready(page)
      for (const id of ['io','europa','ganymede','callisto']) expect((await state(page)).system.bodies.find(b => b.id === id)!.visible).toBe(true)
    }
    for (const id of ['system-overview','system-motion','system-scale','t-pause']) await expect(page.locator('#' + id)).toBeInViewport({ ratio: 1 })
    expect(await page.locator('.bc').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1)
    if (width === 390) await page.screenshot({ path: '/tmp/antrosphere-system-phone.png' })
  }
  await page.locator('#crumbs button').filter({ hasText: 'Hệ Mặt Trời' }).click(); await ready(page)
  expect((await state(page)).focus).toBe('sun')
  await page.locator('#system-overview').focus(); await page.keyboard.press('Space'); await ready(page)
  expect((await state(page)).focus).toBe('sun'); expect((await state(page)).system.paused).toBe(true)
  expect(errors).toEqual([])
})

test('visible scale selector preserves physical separations and restores real radii without minimum-pixel enlargement', async ({ page }) => {
  const errors = await setup(page, 'earth')
  await page.evaluate(() => (window as unknown as { atlas: { pause(): void } }).atlas.pause())
  const before = await state(page)
  await page.locator('#system-scale').selectOption('real')
  const radius = (s: State) => s.system.bodies.find(b => b.id === 'earth')!.radius
  await expect.poll(async () => Math.abs(radius(await state(page)) / .0063781 - 1)).toBeLessThan(.00001)
  const real = await state(page)
  const earth = real.system.bodies.find(b => b.id === 'earth')!, moon = real.system.bodies.find(b => b.id === 'moon')!
  const distance = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]))
  expect(distance(earth.position, moon.position)).toBeCloseTo(distance(earth.physical, moon.physical), 5)
  for (const b of real.system.bodies) {
    expect(b.physical).toEqual(before.system.bodies.find(n => n.id === b.id)!.physical)
    expect(b.drawn).toBe(b.radius)
  }
  expect(real.simMs).toBe(before.simMs)
  await expect(page.locator('#system-view-note')).toContainText('xấp xỉ')
  await page.locator('#system-scale').selectOption('explore')
  await expect.poll(async () => Math.abs(radius(await state(page)) / (.0063781 * 40) - 1)).toBeLessThan(.00001)
  const explore = await state(page)
  const e = explore.system.bodies.find(b => b.id === 'earth')!, m = explore.system.bodies.find(b => b.id === 'moon')!
  expect(distance(e.position, m.position) / distance(e.physical, m.physical)).toBeCloseTo(40, 3)
  expect(errors).toEqual([])
})
