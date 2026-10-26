import { expect, test, type Page } from '@playwright/test'

const ready = async (page: Page): Promise<void> => {
  await expect(page.locator('body')).not.toHaveClass(/intro/)
  await page.waitForFunction(() => !(window as unknown as { atlas: { state(): { flying: boolean } } }).atlas.state().flying)
  await page.evaluate(() => document.fonts.ready)
}
const focus = (page: Page) => page.evaluate(() => (window as unknown as { atlas: { state(): { focus: string } } }).atlas.state().focus)

for (const language of ['en', 'vi']) test(`header preserves long celestial names and readable tools at every width (${language})`, async ({ page }) => {
  await page.addInitScript(lang => localStorage.setItem('lang', lang), language)
  await page.goto('/#moon'); await ready(page)
  await expect(page.locator('#crumbs b')).toContainText(language === 'vi' ? 'Mặt Trăng' : 'Moon')
  const name = language === 'vi' ? '67P/Churyumov–Gerasimenko · nhân sao chổi và bề mặt quan sát' : '67P/Churyumov–Gerasimenko · observed nucleus and surface'
  // A layout fixture exercises names longer than the current Moon breadcrumb, without loading deep-sky data.
  await page.locator('#crumbs b').evaluate((element, value) => { element.textContent = value }, name)
  for (const [width, height] of [[320,720],[390,844],[768,1024],[1024,768],[1440,900],[2048,900]]) {
    await page.setViewportSize({ width, height })
    const context = await page.locator('.tl').boundingBox(), tools = await page.locator('.tr').boundingBox()
    const overlap = context!.x < tools!.x + tools!.width && context!.x + context!.width > tools!.x && context!.y < tools!.y + tools!.height && context!.y + context!.height > tools!.y
    expect(overlap, 'Identity and current-name context must have space separate from the toolbar').toBe(false)
    await expect(page.locator('#crumbs b')).toHaveText(name)
    expect(await page.locator('#crumbs').evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    expect(await page.locator('#crumbs b').evaluate(element => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(1)
    for (const id of ['search','btn-tools','btn-cinematic','btn-settings']) {
      await expect(page.locator(`#${id}`)).toBeInViewport()
      const box = await page.locator(`#${id}`).boundingBox()
      expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(width)
    }
    await page.locator('#btn-tools').click()
    for (const id of ['btn-sky','btn-events','btn-tour','btn-impact','btn-full','btn-about']) {
      await expect(page.locator(`#${id}`)).toBeVisible()
      await expect(page.locator(`#${id} span`)).toBeVisible()
      const box = await page.locator(`#${id}`).boundingBox()
      expect(box!.width).toBeGreaterThan(150); expect(box!.height).toBeGreaterThanOrEqual(44)
    }
    if (width === 1440) await page.screenshot({ path: `/tmp/antrosphere-header-menu-${language}.png` })
    const menu = await page.locator('#atlas-tools-popover').boundingBox()
    expect(menu!.x).toBeGreaterThanOrEqual(0); expect(menu!.x + menu!.width).toBeLessThanOrEqual(width)
    expect(menu!.y + menu!.height).toBeLessThanOrEqual(height)
    await page.keyboard.press('Escape')
    await expect(page.locator('#atlas-tools-popover')).toBeHidden()
    await expect(page.locator('#btn-tools')).toBeFocused()
    expect(await focus(page)).toBe('moon')
    await expect.poll(() => page.evaluate(() => {
      const blocked = [...document.querySelectorAll('.atlas-header > .tl, .atlas-header > .tr')].map(element => element.getBoundingClientRect())
      return [...document.querySelectorAll('#labels .label:not(.notext) > span')].filter(element => {
        const box = element.getBoundingClientRect()
        return box.width > 0 && box.height > 0 && blocked.some(area => box.left < area.right && box.right > area.left && box.top < area.bottom && box.bottom > area.top)
      }).length
    })).toBe(0)
    if ([320,1024,1440,2048].includes(width)) await page.screenshot({ path: `/tmp/antrosphere-header-${language}-${width}.png` })
  }
})

test('native exploration menu supports keyboard actions, search and return focus without moving the scene', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message))
  await page.goto('/#earth'); await ready(page)
  await page.locator('#btn-tools').focus(); await page.keyboard.press('Enter')
  await expect(page.locator('#btn-sky')).toBeFocused()
  await page.keyboard.press('Tab'); await expect(page.locator('#btn-events')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.locator('#atlas-tools-popover')).toBeHidden()
  await expect(page.locator('#events')).toBeVisible()
  await page.locator('#events-close').click(); await expect(page.locator('#btn-tools')).toBeFocused()
  await page.locator('#btn-tools').click(); await page.locator('#btn-about').click()
  await expect(page.locator('#about')).toBeVisible()
  await page.keyboard.press('Escape'); await expect(page.locator('#btn-tools')).toBeFocused()
  expect(await focus(page)).toBe('earth')
  await page.locator('#btn-tools').click(); await page.locator('.brand').click()
  await expect(page.locator('#atlas-tools-popover')).toBeHidden()
  await page.locator('#search').fill('Mars')
  await expect(page.locator('#results')).toBeVisible()
  const result = await page.locator('#results').boundingBox()
  expect(result!.x).toBeGreaterThanOrEqual(0)
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter')
  await expect.poll(() => focus(page)).toBe('mars')
  await ready(page)
  await page.locator('#btn-settings').click(); await expect(page.locator('#settings')).toBeVisible()
  await page.locator('#settings-close').click(); await expect(page.locator('#btn-settings')).toBeFocused()
  await page.locator('#btn-tools').click(); await page.locator('#btn-tour').click()
  await expect(page.locator('body')).toHaveClass(/cine/)
  await page.keyboard.press('Space'); await expect(page.locator('#atlas-tools-popover')).toBeHidden()
  await page.keyboard.press('Escape'); await expect(page.locator('body')).not.toHaveClass(/cine/)
  await page.evaluate(() => (window as unknown as { atlas: { go(id: string): void } }).atlas.go('earth'))
  await ready(page); await page.setViewportSize({ width: 1440, height: 900 })
  await page.locator('#info-close').click()
  await page.screenshot({ path: '/tmp/antrosphere-header-updated.png', clip: { x: 0, y: 0, width: 1440, height: 160 } })
  await page.locator('#btn-tools').click()
  await page.screenshot({ path: '/tmp/antrosphere-header-menu-updated.png', clip: { x: 0, y: 0, width: 1440, height: 520 } })
  await page.keyboard.press('Escape')
  expect(errors).toEqual([])
})
