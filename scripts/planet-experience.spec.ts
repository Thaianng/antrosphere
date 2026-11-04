import { expect, test } from '@playwright/test'
import type { WeatherState } from '../src/planet-weather-events'

declare global {
  interface Window {
    atlas: {
      go(id: string): void
      state(): { flying: boolean; weather: WeatherState | null; environment: { id: string; level: string; frames: number; world: number; seed: number; hypothesis: boolean } | null; gpu: { geometries: number; textures: number } }
    }
  }
}

test('weather events can be selected, scrubbed, paused and carried back to orbit', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|environment/i.test(message.text())) errors.push(message.text()) })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#earth')
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  for (const [planet, event] of [['earth', 'thunderstorm'], ['mars', 'dust-storm'], ['jupiter', 'thunderstorm']] as const) {
    await page.evaluate(id => window.atlas.go(id), planet)
    await expect.poll(() => page.evaluate(() => window.atlas.state().flying)).toBe(false)
    await page.locator('#info-environment').click()
    await expect(page.locator('#planet-weather')).toBeVisible({ timeout: 5000 })
    await page.locator(`#planet-weather-${event}`).click()
    await expect(page.locator(`#planet-weather-${event}`)).toHaveAttribute('aria-pressed', 'true')
    const timeline = page.locator('#planet-weather-time')
    await timeline.evaluate(input => {
      if (!(input instanceof HTMLInputElement)) throw new TypeError('Weather time must be a range input.')
      input.value = '45'; input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await expect(page.locator('#planet-weather-phase')).toHaveAttribute('data-phase', 'peak')
    await expect(page.locator('#planet-pause')).toHaveAttribute('aria-pressed', 'true')
    const frame = await page.evaluate(() => window.atlas.state().environment!.frames)
    await expect.poll(() => page.evaluate(() => window.atlas.state().environment!.frames), { timeout: 90_000 }).toBeGreaterThan(frame + 26)
    await page.screenshot({ path: `/tmp/atlas-weather-${planet}.png` })
    const peak = await page.screenshot({ clip: { x: 0, y: 230, width: 540, height: 230 } })
    if (planet !== 'mars') {
      await timeline.evaluate(input => {
        if (!(input instanceof HTMLInputElement)) throw new TypeError('Weather time must be a range input.')
        input.value = '46'; input.dispatchEvent(new Event('input', { bubbles: true }))
      })
      const flashFrame = await page.evaluate(() => window.atlas.state().environment!.frames)
      await expect.poll(() => page.evaluate(() => window.atlas.state().environment!.frames), { timeout: 90_000 }).toBeGreaterThan(flashFrame + 26)
      await page.screenshot({ path: `/tmp/atlas-weather-${planet}-lightning.png` })
      expect(peak.equals(await page.screenshot({ clip: { x: 0, y: 230, width: 540, height: 230 } }))).toBe(false)
      await timeline.evaluate(input => {
        if (!(input instanceof HTMLInputElement)) throw new TypeError('Weather time must be a range input.')
        input.value = '45'; input.dispatchEvent(new Event('input', { bubbles: true }))
      })
    }
    await page.locator('#planet-exit').click()
    const orbitWeather = await page.evaluate(() => window.atlas.state().weather)
    expect(orbitWeather).toMatchObject({ event, seconds: 45, paused: true, intensity: 1 })
    await expect(page.locator('#environment-status')).toBeVisible()
    await page.locator('#info-environment').click()
    await expect(page.locator(`#planet-weather-${event}`)).toHaveAttribute('aria-pressed', 'true')
    await expect(timeline).toHaveValue('45')
    await timeline.focus(); await page.keyboard.press('End')
    await expect(page.locator('#planet-weather-phase')).toHaveAttribute('data-phase', 'ended')
    const ending = await page.evaluate(() => window.atlas.state().environment!.frames)
    await expect.poll(() => page.evaluate(() => window.atlas.state().environment!.frames), { timeout: 90_000 }).toBeGreaterThan(ending + 26)
    const calm = await page.screenshot({ clip: { x: 0, y: 230, width: 540, height: 230 } })
    expect(peak.equals(calm)).toBe(false)
    await page.locator('#planet-weather-replay').click()
    await expect(timeline).toHaveValue('0')
    await expect(page.locator('#planet-weather-phase')).toHaveAttribute('data-phase', 'forming')
    await page.locator('#planet-pause').click()
    await expect.poll(() => timeline.inputValue()).not.toBe('0')
    const playing = await page.evaluate(() => window.atlas.state().weather!.seconds)
    await page.locator('#planet-exit').click()
    await expect.poll(() => page.evaluate(() => window.atlas.state().weather!.seconds)).toBeGreaterThan(playing)
    await page.locator('#info-environment').click()
    await expect(page.locator('#planet-pause')).toHaveAttribute('aria-pressed', 'false')
    await page.locator('#planet-pause').click()
    const paused = await timeline.inputValue(), afterPause = await page.evaluate(() => window.atlas.state().environment!.frames)
    await expect.poll(() => page.evaluate(() => window.atlas.state().environment!.frames)).toBeGreaterThan(afterPause + 3)
    await expect(timeline).toHaveValue(paused)
    await page.keyboard.press('Escape')
  }
  await page.evaluate(() => window.atlas.go('mercury'))
  await page.locator('#info-environment').click()
  await expect(page.locator('#planet-weather')).toBeHidden()
  await page.keyboard.press('Escape')
  expect(errors).toEqual([])
})

test('loads only on demand, visits all planets, and disposes each experience', async ({ page }) => {
  const fetched: string[] = [], errors: string[] = []
  page.on('request', r => { if (/planet-(experience|scene|environments)[.-]/.test(r.url())) fetched.push(r.url()) })
  page.on('pageerror', e => { errors.push(e.message); console.error('Browser exception', e.message) })
  page.on('console', m => { if (m.type() === 'error' && /Shader|WebGL|environment/i.test(m.text())) { errors.push(m.text()); console.error('Browser rendering error', m.text()) } })
  await page.goto('/#venus')
  await expect(page.locator('#info')).toBeVisible()
  await expect(page.locator('#start')).toBeEnabled()
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  expect(fetched).toEqual([])
  for (const id of ['venus', 'mercury', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'ceres']) {
    await page.evaluate(planet => window.atlas.go(planet), id)
    await expect(page.locator('#info-environment')).toHaveAttribute('data-planet', id)
    await page.locator('#info-environment').click()
    await expect(page.locator('#planet-experience')).toBeVisible()
    await expect.poll(() => page.evaluate(() => window.atlas.state().environment?.frames ?? 0), { timeout: 30_000 }).toBeGreaterThan(1)
    expect(await page.evaluate(() => window.atlas.state().environment?.id)).toBe(id)
    await expect(page.locator('#planet-pressure')).not.toBeEmpty()
    await expect(page.locator('#planet-evidence')).toBeHidden()
    await expect(page.locator('#planet-sources a').first()).toHaveAttribute('href', /^https:\/\/(science|nssdc\.gsfc)\.nasa\.gov\//)
    if (['mercury', 'mars', 'jupiter'].includes(id)) {
      await page.locator('#planet-pause').click()
      const still = await page.evaluate(() => window.atlas.state().environment!.frames)
      await expect.poll(() => page.evaluate(() => window.atlas.state().environment!.frames), { timeout: 90_000 }).toBeGreaterThan(still + 26)
    }
    if (id === 'jupiter') await page.screenshot({ path: '/tmp/atlas-environment-jupiter-upper.png' })
    const levels = page.locator('#planet-levels button')
    if (await levels.count() > 1) {
      await levels.last().click()
      await expect(levels.last()).toHaveAttribute('aria-pressed', 'true')
      await expect.poll(() => page.evaluate(() => window.atlas.state().environment?.level)).toBe(id === 'venus' ? 'clouds' : 'onebar')
    }
    if (['mercury', 'mars', 'jupiter'].includes(id)) await page.screenshot({ path: `/tmp/atlas-environment-${id}.png` })
    const released = await page.locator('#planet-exit').evaluate(button => {
      if (!(button instanceof HTMLButtonElement)) throw new TypeError('The environment exit must be a button.')
      const before = window.atlas.state().gpu
      button.click()
      return { before, after: window.atlas.state().gpu }
    })
    expect(released.before.geometries - released.after.geometries).toBe(['earth', 'mars'].includes(id) ? 2 : 1)
    expect(released.before.textures - released.after.textures).toBe(3)
    await expect(page.locator('#planet-experience')).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => window.atlas.state().environment)).toBeNull()
    await expect(page.locator('#info-environment')).toBeFocused()
  }
  expect(fetched.some(url => /planet-experience.*\.js/.test(url))).toBe(true)
  expect(errors).toEqual([])
  await page.evaluate(() => window.atlas.go('moon'))
  await expect(page.locator('#info-environment')).toBeHidden()
})

test('opens every exoplanet scene family, including an uncached system and missing data', async ({ page }) => {
  const fetched: string[] = [], errors: string[] = []
  page.on('request', request => { if (/planet-(experience|environments|scene)[.-]/.test(request.url())) fetched.push(request.url()) })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|environment/i.test(message.text())) errors.push(message.text()) })
  // TOI-431 is not a prebuilt notable system: a direct URL must create it from the full catalogue.
  await page.goto(`/#${encodeURIComponent('pl:TOI-431 b')}`)
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await expect(page.locator('#info-environment')).toHaveAttribute('data-planet', 'pl:TOI-431 b')
  expect(fetched).toEqual([])
  const cases = [
    ['TOI-431 b', 8], ['51 Peg b', 4], ['WASP-39 b', 5], ['K2-18 b', 6],
    ['HD 189733 b', 7], ["Teegarden's Star d", 9], ['LHS 3844 b', 10],
    ['HD 40307 b', 11], ['GJ 667 C f', 11], ['SWEEPS-11 b', 11],
  ] as const
  for (const [name, world] of cases) {
    const id = `pl:${name}`
    await page.evaluate(planet => window.atlas.go(planet), id)
    await expect(page.locator('#info-environment')).toHaveAttribute('data-planet', id)
    await page.locator('#info-environment').click()
    await expect(page.locator('#planet-experience')).toBeVisible()
    await expect.poll(() => page.evaluate(() => window.atlas.state().environment?.frames ?? 0)).toBeGreaterThan(1)
    expect(await page.evaluate(() => window.atlas.state().environment?.world)).toBe(world)
    expect(await page.evaluate(() => window.atlas.state().environment?.hypothesis)).toBe(true)
    await expect(page.locator('#planet-evidence')).toBeVisible()
    await expect(page.locator('#planet-pressure')).toHaveAttribute('data-bound', 'unknown')
    await expect(page.locator('#planet-catalogue')).toBeVisible()
    await expect(page.locator('#planet-sources a').first()).toHaveAttribute('href', `https://exoplanetarchive.ipac.caltech.edu/overview/${encodeURIComponent(name)}`)
    if (name === 'K2-18 b') {
      await page.setViewportSize({ width: 667, height: 375 })
      const evidence = await page.locator('#planet-evidence').boundingBox(), report = await page.locator('#planet-report').boundingBox()
      if (!evidence || !report) throw new Error('The hypothesis notice and open field notes must have visible bounds.')
      expect(evidence.x + evidence.width).toBeLessThanOrEqual(report.x)
      await page.screenshot({ path: '/tmp/atlas-exoplanet-landscape.png' })
      await page.setViewportSize({ width: 960, height: 640 })
    }
    if (['GJ 667 C f', 'SWEEPS-11 b'].includes(name)) await expect(page.locator('#planet-temperature')).toHaveAttribute('data-bound', 'unknown')
    if (['TOI-431 b', 'HD 40307 b', 'HD 189733 b'].includes(name)) {
      await page.locator('#planet-info-toggle').click()
      await page.locator('#planet-pause').click()
      const still = await page.evaluate(() => window.atlas.state().environment!.frames)
      await expect.poll(() => page.evaluate(() => window.atlas.state().environment!.frames), { timeout: 90_000 }).toBeGreaterThan(still + 26)
      await page.screenshot({ path: `/tmp/atlas-exoplanet-${world}.png` })
    }
    await page.locator('#planet-exit').click()
    await expect(page.locator('#planet-experience')).toHaveCount(0)
    expect(await page.evaluate(() => window.atlas.state().environment)).toBeNull()
  }
  expect(errors).toEqual([])
})

test('the Moon plays its origin from the baked impact and disposes cleanly', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|moon/i.test(message.text())) errors.push(message.text()) })
  await page.goto('/#moon')
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await expect.poll(() => page.evaluate(() => window.atlas.state().flying)).toBe(false)
  await page.locator('#info-tides').click()
  await expect(page.locator('#origin-slider')).toBeVisible({ timeout: 60_000 })
  await expect.poll(() => page.evaluate(() => window.atlas.state().environment?.frames ?? 0)).toBeGreaterThan(2)
  await page.locator('#origin-slider').fill('0.025')
  await expect(page.locator('#origin-time')).toContainText(/1[.,]5/)
  await page.waitForTimeout(1500)
  await page.screenshot({ path: testInfo.outputPath('moon-origin.png') })
  await page.locator('#origin-slider').fill('0.7')
  await expect(page.locator('#origin-largest')).toContainText(/0[.,]89/) // the disk has become one large body
  await page.waitForTimeout(800)
  await page.screenshot({ path: testInfo.outputPath('moon-origin-disk.png') })
  await page.locator('#origin-slider').fill('1')
  await expect(page.locator('#origin-time')).toHaveText(/Today|Hôm nay/)
  await page.waitForTimeout(800)
  await page.screenshot({ path: testInfo.outputPath('moon-origin-today.png') })
  await page.locator('#planet-exit').click()
  await expect(page.locator('#planet-experience')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('the Moon opens a walkable surface with a lunar-day clock and disposes cleanly', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|moon/i.test(message.text())) errors.push(message.text()) })
  await page.goto('/#moon')
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await expect.poll(() => page.evaluate(() => window.atlas.state().flying)).toBe(false)
  await page.locator('#info-environment').click()
  await expect(page.locator('#moon-time')).toBeVisible({ timeout: 60_000 })
  await expect.poll(() => page.evaluate(() => window.atlas.state().environment?.frames ?? 0)).toBeGreaterThan(2)
  for (const [day, sun] of [['7.38', /^(8[0-9]|90)°$/], ['22.1', /^-/]] as const) {
    await page.locator(`[data-day="${day}"]`).click()
    await expect(page.locator('#moon-sun')).toHaveText(sun)
  }
  await page.waitForTimeout(1500)
  await page.screenshot({ path: '/tmp/antrosphere-moon-surface.png' })
  await page.locator('#planet-exit').click()
  await expect(page.locator('#planet-experience')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Mars opens Jezero crater beside Perseverance with a sol clock and disposes cleanly', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|mars|draco/i.test(message.text())) errors.push(message.text()) })
  await page.goto('/#mars')
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await expect.poll(() => page.evaluate(() => window.atlas.state().flying)).toBe(false)
  await expect(page.locator('#info-tides')).toHaveText(/Perseverance/)
  await page.locator('#info-tides').click()
  await expect(page.locator('#moon-time')).toBeVisible({ timeout: 90_000 })
  await expect.poll(() => page.evaluate(() => window.atlas.state().environment?.frames ?? 0)).toBeGreaterThan(2)
  // Noon at 18°N on an equinox path: the Sun stands ~72° high.
  await page.locator('[data-day="0.25"]').click()
  await expect(page.locator('#moon-sun')).toHaveText(/^7[0-4]°$/)
  await page.waitForTimeout(1500)
  await page.screenshot({ path: '/tmp/antrosphere-mars-surface.png', timeout: 120_000 }) // the rover is slow on the software renderer
  await page.locator('#planet-exit').click()
  await expect(page.locator('#planet-experience')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Earth tides switch the Moon and Sun parts and dispose cleanly', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && /Shader|WebGL|tide/i.test(message.text())) errors.push(message.text()) })
  await page.goto('/#earth')
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await expect.poll(() => page.evaluate(() => window.atlas.state().flying)).toBe(false)
  await page.locator('#info-tides').click()
  await expect(page.locator('#tide-angle')).toBeVisible({ timeout: 60_000 })
  await expect.poll(() => page.evaluate(() => window.atlas.state().environment?.frames ?? 0)).toBeGreaterThan(2)
  await page.locator('#tide-moon').click()
  await expect(page.locator('#tide-moon')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('#tide-note')).toContainText(/Sun only|Chỉ còn Mặt Trời/)
  await page.waitForTimeout(1500)
  await page.screenshot({ path: '/tmp/antrosphere-tides.png' })
  await page.locator('#planet-exit').click()
  await expect(page.locator('#planet-experience')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a failed download is visible and leaves the Atlas running', async ({ page, context }) => {
  await page.goto('/#venus')
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await context.setOffline(true)
  await page.locator('#info-environment').click()
  await expect(page.locator('#environment-status')).toHaveAttribute('role', 'alert')
  await expect(page.locator('#environment-status')).toBeVisible()
  await expect(page.locator('#planet-experience')).toHaveCount(0)
  expect(await page.evaluate(() => window.atlas.state().environment)).toBeNull()
  await context.setOffline(false)
  await page.locator('#info-environment').click()
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await page.locator('#info-environment').click()
  await expect(page.locator('#planet-experience')).toBeVisible()
  await expect(page.locator('#planet-experience')).toHaveCSS('position', 'fixed')
  await page.keyboard.press('Escape')
  await expect(page.locator('#planet-experience')).toHaveCount(0)
})

test('an environment stays open after stopping the guided tour', async ({ page }) => {
  await page.goto('/#venus')
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await page.locator('#btn-tools').click(); await page.locator('#btn-tour').click()
  await expect(page.locator('#info-environment')).toHaveAttribute('data-planet', 'mercury')
  await expect.poll(() => page.evaluate(() => window.atlas.state().flying)).toBe(false)
  await expect(page.locator('body')).toHaveClass(/cine/)
  // Cinema mode hides the HUD; exercise the native launcher directly to test its independent timer boundary.
  await page.locator('#info-environment').evaluate(button => {
    if (!(button instanceof HTMLButtonElement)) throw new TypeError('The environment launcher must be a button.')
    button.click()
  })
  await expect(page.locator('#planet-experience')).toBeVisible()
  await expect(page.locator('body')).not.toHaveClass(/cine/)
  // A real 6.5-second tour deadline must elapse to catch the independently scheduled next stop.
  const afterDeadline = await page.evaluate(async () => {
    await new Promise<void>(resolve => window.setTimeout(resolve, 7000))
    return window.atlas.state().environment?.id
  })
  expect(afterDeadline).toBe('mercury')
  await page.keyboard.press('Escape')
  await expect(page.locator('#planet-experience')).toHaveCount(0)
})

test.describe('Vietnamese phone', () => {
test.use({ locale: 'vi-VN', storageState: { cookies: [], origins: [] } })
test('weather controls fit a small phone and remain keyboard accessible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#earth')
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await page.locator('#info-environment').click()
  await expect(page.locator('#planet-report')).toBeHidden()
  await page.locator('#planet-info-toggle').click()
  await page.locator('#planet-weather-rain').focus(); await page.keyboard.press('Enter')
  await expect(page.locator('#planet-weather-rain')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#planet-weather-time').focus(); await page.keyboard.press('End')
  await expect(page.locator('#planet-weather-phase')).toHaveAttribute('data-phase', 'ended')
  await page.locator('#planet-weather-replay').focus(); await page.keyboard.press('Enter')
  await expect(page.locator('#planet-weather-time')).toHaveValue('0')
  const dimensions = await page.locator('#planet-report').evaluate(element => ({ scroll: element.scrollWidth, client: element.clientWidth }))
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client)
  const report = await page.locator('#planet-report').boundingBox(), controls = await page.locator('#planet-controls-hint').boundingBox()
  if (!report || !controls) throw new Error('The field notes and scene controls must both be visible on the phone.')
  expect(report.y + report.height).toBeLessThanOrEqual(controls.y - 8)
  await page.screenshot({ path: '/tmp/atlas-weather-mobile-vi.png' })
  await page.keyboard.press('Escape')
  await expect(page.locator('#info-environment')).toBeFocused()
})
test('works with reduced motion and keyboard controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#saturn')
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await page.locator('#info-environment').click()
  await expect(page.locator('#planet-experience')).toBeVisible()
  await expect(page.locator('#planet-title')).toHaveText('Sao Thổ')
  await expect(page.locator('#planet-pause')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#planet-report')).toBeHidden()
  await page.locator('#planet-info-toggle').click()
  await expect(page.locator('#planet-report')).toBeVisible()
  await page.locator('#planet-info-toggle').click()
  await page.locator('#planet-look').focus()
  await page.keyboard.press('ArrowRight')
  const settled = await page.evaluate(() => window.atlas.state().environment!.frames)
  await expect.poll(() => page.evaluate(() => window.atlas.state().environment!.frames), { timeout: 90_000 }).toBeGreaterThan(settled + 26)
  await page.screenshot({ path: '/tmp/atlas-environment-mobile.png' })
  const width = await page.locator('#planet-experience').evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth }))
  expect(width.scroll).toBeLessThanOrEqual(width.client)
  await page.locator('#planet-pause').click()
  await expect(page.locator('#planet-pause')).toHaveAttribute('aria-pressed', 'false')
  await page.locator('#planet-exit').click()
  await expect(page.locator('#planet-experience')).toHaveCount(0)
  await page.evaluate(() => window.atlas.go('pl:HD 40307 b'))
  await expect(page.locator('#info-environment')).toHaveAttribute('data-planet', 'pl:HD 40307 b')
  await page.locator('#info-environment').click()
  await expect(page.locator('#planet-evidence')).toBeVisible()
  await expect(page.locator('#planet-report')).toBeHidden()
  await page.locator('#planet-info-toggle').click()
  await expect(page.locator('#planet-pressure')).toHaveAttribute('data-bound', 'unknown')
  await expect(page.locator('#planet-catalogue')).toBeVisible()
  const exoplanetWidth = await page.locator('#planet-experience').evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth }))
  expect(exoplanetWidth.scroll).toBeLessThanOrEqual(exoplanetWidth.client)
  await page.screenshot({ path: '/tmp/atlas-exoplanet-mobile-vi.png' })
  await page.keyboard.press('Escape')
  await expect(page.locator('#planet-experience')).toHaveCount(0)
})
})

test.describe('Native graphics quality', () => {
  test.use({ viewport: { width: 1200, height: 750 }, storageState: { cookies: [], origins: [] } })
  test('waves move, pause to a stable image, and survive a viewport resize', async ({ page }) => {
    await page.goto('/#earth')
    await expect(page.locator('body')).not.toHaveClass(/intro/)
    await page.locator('#info-environment').click()
    await expect(page.locator('#planet-experience')).toBeVisible()
    await page.locator('#planet-info-toggle').click()
    await page.locator('#planet-pause').click()
    const first = await page.evaluate(() => window.atlas.state().environment!.frames)
    await expect.poll(() => page.evaluate(() => window.atlas.state().environment!.frames), { timeout: 90_000 }).toBeGreaterThan(first + 26)
    const stillA = await page.screenshot({ path: '/tmp/atlas-water-0.png' })
    const frame = await page.evaluate(() => window.atlas.state().environment!.frames)
    await expect.poll(() => page.evaluate(() => window.atlas.state().environment!.frames)).toBeGreaterThan(frame + 3)
    const stillB = await page.screenshot()
    expect(stillA.equals(stillB)).toBe(true)
    await page.locator('#planet-pause').click()
    const moving = await page.evaluate(() => window.atlas.state().environment!.frames)
    await expect.poll(() => page.evaluate(() => window.atlas.state().environment!.frames), { timeout: 60_000 }).toBeGreaterThan(moving + 8)
    await page.locator('#planet-pause').click()
    const second = await page.evaluate(() => window.atlas.state().environment!.frames)
    await expect.poll(() => page.evaluate(() => window.atlas.state().environment!.frames), { timeout: 90_000 }).toBeGreaterThan(second + 26)
    const moved = await page.screenshot({ path: '/tmp/atlas-water-1.png' })
    expect(stillA.equals(moved)).toBe(false)
    // Same aspect ratio and capped RT dimensions: the canvas still needs its cached image redrawn.
    await page.setViewportSize({ width: 1120, height: 700 })
    await page.screenshot({ path: '/tmp/atlas-water-paused-resize.png' })
    await page.keyboard.press('Escape')
    await expect(page.locator('#planet-experience')).toHaveCount(0)
  })
})
