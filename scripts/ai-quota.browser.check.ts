import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { chromium, expect, type BrowserContext, type Page } from '@playwright/test'
import { preview } from 'vite'
import worker, { type Env } from '../worker/index.ts'
import { sqliteBinding } from './sqlite-binding.ts'
import { vietnamDay } from '../src/home.ts'

const midnight = Date.parse('2026-11-03T17:00:00Z')
mock.timers.enable({ apis: ['Date'], now: midnight - 1000 })
const db = new DatabaseSync(':memory:')
for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter(file => file.endsWith('.sql')).sort()) db.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'))
for (const user of [1, 2]) {
  db.prepare('INSERT INTO users (id, google_sub, name, created) VALUES (?, ?, ?, 0)').run(user, `browser-${user}`, 'Nguyen An')
  db.prepare("INSERT INTO birthdays (user_id, name, date, self, created) VALUES (?, 'Nguyen An', '1990-01-01', 1, 0)").run(user)
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`browser-${user}`)))].map(value => value.toString(16).padStart(2, '0')).join('')
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(hash, user, Date.now() + 864e5)
}
const month = vietnamDay().slice(0, 7)
for (const day of ['01', '02', '03']) db.prepare('INSERT INTO journal (user_id, day, text, updated) VALUES (1, ?, ?, 0)').run(`${month}-${day}`, 'A day in the real SQLite journal.')
const assets = await preview({ configFile: 'vite.lich.config.ts', preview: { host: '127.0.0.1', port: 0, strictPort: true } })
const assetAddress = assets.httpServer.address()
if (!assetAddress || typeof assetAddress === 'string') throw new Error('The calendar preview did not bind a TCP port.')
const assetOrigin = `http://127.0.0.1:${assetAddress.port}`
const env: Env = {
  DB: sqliteBinding(db), GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', LLM_URL: 'https://model.example', LLM_TOKEN: 'browser-fixture',
  ASSETS: { fetch: request => fetch(new URL(new URL(request.url).pathname + new URL(request.url).search, assetOrigin)) },
  // Only the model boundary is replaced: authentication, routes, quota SQL and all UI requests are real.
  READINGS: { send: async job => {
    if ('id' in job) db.prepare("UPDATE ai_readings SET status = 'done', text = '# Overview\nA completed reading for the browser integration.', done = ? WHERE id = ?").run(Date.now(), job.id)
    else db.prepare("UPDATE ai_questions SET status = 'done', answer = 'A completed follow-up.', done = ? WHERE id = ?").run(Date.now(), job.q)
  } },
}
const server = createServer(async (incoming, outgoing) => {
  try {
    const headers = new Headers()
    for (const [name, value] of Object.entries(incoming.headers)) if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(',') : value)
    const chunks: Buffer[] = []
    for await (const chunk of incoming) {
      if (!Buffer.isBuffer(chunk)) throw new TypeError('The local HTTP request body must contain Buffer chunks.')
      chunks.push(chunk)
    }
    const body = Buffer.concat(chunks)
    const response = await worker.fetch(new Request(`http://${incoming.headers.host}${incoming.url}`, { method: incoming.method, headers, body: body.length ? body : undefined }), env)
    outgoing.writeHead(response.status, Object.fromEntries([...response.headers].filter(([name]) => !['content-encoding', 'content-length', 'transfer-encoding'].includes(name))))
    outgoing.end(Buffer.from(await response.arrayBuffer()))
  } catch (error) {
    console.error('Calendar integration HTTP request failed', { url: incoming.url, error })
    outgoing.writeHead(500); outgoing.end(String(error))
  }
})
server.listen(0, '127.0.0.1'); await once(server, 'listening')
const address = server.address()
if (!address || typeof address === 'string') throw new Error('The calendar API did not bind a TCP port.')
const origin = `http://127.0.0.1:${address.port}`
const browser = await chromium.launch({ channel: 'chromium', headless: true })
const errors: string[] = []
const account = async (context: BrowserContext, user: number): Promise<Page> => {
  await context.addCookies([{ name: 'sid', value: `browser-${user}`, url: origin }])
  await context.addInitScript(() => localStorage.setItem('lang', 'vi'))
  const page = await context.newPage()
  await page.clock.setFixedTime(Date.now())
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(`${origin}/cua-toi#num`)
  await expect(page.locator('#ai-energy')).toHaveAttribute('data-left', '3')
  await expect(page.locator('#b-list')).toBeVisible()
  return page
}
const close = (server: { close(callback: (error?: Error) => void): void }): Promise<void> => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await account(context, 1)
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(page.locator('#ai-energy')).toBeInViewport()
    const layout = await page.locator('.top').evaluate(header => {
      const boxes = Array.from(header.children).filter(element => element.getClientRects().length).map(element => element.getBoundingClientRect())
      return { overflow: document.documentElement.scrollWidth > innerWidth, overlap: boxes.some((box, i) => boxes.slice(i + 1).some(other => box.left < other.right - 1 && box.right > other.left + 1 && box.top < other.bottom - 1 && box.bottom > other.top + 1)) }
    })
    assert.deepEqual(layout, { overflow: false, overlap: false }, `Header must fit at ${width}px.`)
    await page.locator('.top').screenshot({ path: `/tmp/antrosphere-calendar-energy-${width}.png` })
  }
  await page.locator('#nu-name').fill('Nguyen An'); await page.locator('#nu-date').fill('1990-01-01'); await page.locator('#nu-go').click()
  await page.locator('#nu-ai').click()
  await expect(page.locator('#ai-energy')).toHaveAttribute('data-left', '2')
  await expect(page.locator('#ai-energy-dots [data-energy-dot].on')).toHaveCount(2)
  await expect(page.locator('#ai-energy-announcement')).toContainText('2/3')
  await expect(page.locator('#ai-energy-debit')).toBeVisible()
  await expect(page.locator('#ai-energy')).toBeInViewport()
  await page.screenshot({ path: '/tmp/antrosphere-calendar-energy-spent.png' })
  await page.locator('#numerology-ai-question').fill('Can you explain this?'); await page.locator('#numerology-ai-send').click()
  await expect(page.locator('#ai-energy')).toHaveAttribute('data-left', '1')
  await page.locator('#td-ai').click()
  await expect(page.locator('#ai-energy')).toHaveAttribute('data-state', 'empty')
  await expect(page.locator('#ai-energy-dots [data-energy-dot].on')).toHaveCount(0)
  await page.waitForFunction(() => !document.getElementById('ai-energy-debit'))
  await page.locator('#nu-date').fill('1992-01-01'); await page.locator('#nu-go').click()
  const rejected = page.waitForResponse(response => response.url().endsWith('/api/readings') && response.request().method() === 'POST')
  await page.locator('#nu-ai').click(); assert.equal((await rejected).status(), 429)
  await expect(page.locator('#ai-energy-debit')).toHaveCount(0)
  await page.reload(); await expect(page.locator('#ai-energy')).toHaveAttribute('data-left', '0')
  await page.goto(`${origin}/kham-pha#tarot`); await expect(page.locator('#ai-energy')).toHaveAttribute('data-left', '0')
  mock.timers.setTime(midnight)
  await page.clock.setFixedTime(midnight)
  await expect(page.locator('#ai-energy')).toHaveAttribute('data-left', '3', { timeout: 10000 })
  await expect(page.locator('#ai-energy-dots [data-energy-dot].on')).toHaveCount(3)
  await page.goto(`${origin}/cua-toi#num`)
  await expect(page.locator('#ai-energy')).toHaveAttribute('data-left', '3')
  await page.locator('#journal-ai').click()
  await expect(page.locator('#ai-energy')).toHaveAttribute('data-left', '2')
  await page.locator('#nu-date').fill('1991-01-01'); await page.locator('#nu-go').click(); await page.locator('#nu-ai').click()
  await expect(page.locator('#ai-energy')).toHaveAttribute('data-left', '1')
  await context.close()

  const reduced = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } })
  const still = await account(reduced, 2)
  await still.locator('#nu-go').click(); await still.locator('#nu-ai').click()
  await expect(still.locator('#ai-energy')).toHaveAttribute('data-left', '2')
  await expect(still.locator('#ai-energy-debit')).toHaveCount(0)
  assert.equal(await still.locator('#ai-energy').evaluate(element => element.getAnimations({ subtree: true }).length), 0)
  await reduced.close()

  const guest = await browser.newContext()
  const signedOut = await guest.newPage(); await signedOut.goto(`${origin}/cua-toi#num`)
  await expect(signedOut.locator('#acct button.login')).toBeVisible()
  await expect(signedOut.locator('#ai-energy')).toBeHidden()
  await guest.close()
  assert.deepEqual(errors, [])
  console.log('PASS: real Worker + SQLite browser flows; header at 320/768/1024/1440px; three free calls, consumption, follow-ups, daily, journal, exhaustion, reload/navigation, automatic Vietnam midnight refill, reduced motion and signed-out state.')
} finally {
  await browser.close(); await Promise.all([close(server), close(assets.httpServer)]); db.close()
  mock.timers.reset()
}
