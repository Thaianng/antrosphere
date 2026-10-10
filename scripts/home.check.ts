import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import worker, { type Env } from '../worker/index.ts'
import { vietnamDay, calendarDate, upcomingBirthdays, toolLink } from '../src/home.ts'
import { cleanUsage } from '../src/usage-schema.ts'
import type { Birthday } from '../src/home-context.ts'

assert.equal(vietnamDay(Date.parse('2026-10-09T17:00:00Z')), '2026-10-10')
assert.equal(calendarDate('2026-02-30'), null)
assert.deepEqual(calendarDate('2028-02-29'), { y: 2028, m: 2, d: 29 })
const birthday = (id: number, date: string) => ({ id, date, name: 'Fixture', self: false } as Birthday)
assert.deepEqual(upcomingBirthdays([birthday(1, '2000-02-29')], '2027-02-28').map(x => [x.day, x.days]), [['2027-02-28', 0]])
assert.equal(upcomingBirthdays([birthday(1, '2000-12-31')], '2026-12-31')[0].days, 0)
assert.equal(upcomingBirthdays([birthday(1, '2000-01-01')], '2026-12-31')[0].days, 1)
assert.equal(upcomingBirthdays([birthday(1, '2000-02-30'), birthday(2, '2099-01-01')], '2026-10-10').length, 0)
assert.equal(toolLink('numerology', 17), '/cua-toi?reading=17#num')
assert.equal(toolLink('tarot', 3), '/kham-pha?reading=3#tarot')
assert.equal(toolLink('evil'), null)

const db = new DatabaseSync(':memory:')
for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter(x => x.endsWith('.sql')).sort()) db.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'))
const statement = (sql: string, args: unknown[] = []) => ({
  bind: (...values: unknown[]) => statement(sql, values),
  async first() { return db.prepare(sql).get(...args as (string | number | null)[]) ?? null },
  async all() { return { results: db.prepare(sql).all(...args as (string | number | null)[]) } },
  async run() { return db.prepare(sql).run(...args as (string | number | null)[]) },
})
const env = { DB: { prepare: statement, batch: async (statements: ReturnType<typeof statement>[]) => Promise.all(statements.map(s => s.run())) }, ASSETS: { fetch: async () => new Response('fixture') } } as unknown as Env
db.exec("INSERT INTO users (id, google_sub, name, created) VALUES (1, 'fixture-a', 'An', 0), (2, 'fixture-b', 'Someone else', 0)")
const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fixture-session')))].map(x => x.toString(16).padStart(2, '0')).join('')
db.prepare('INSERT INTO sessions VALUES (?, 1, ?)').run(hash, Date.now() + 864e5)
db.exec("INSERT INTO birthdays (user_id, name, date, created) VALUES (1, 'Mẹ', '1970-01-01', 0), (2, 'Private', '1980-01-01', 0)")
const today = vietnamDay()
db.prepare('INSERT INTO journal (user_id, day, text, mood, updated) VALUES (1, ?, ?, 4, 0)').run(today, 'PRIVATE JOURNAL TEXT')
db.prepare('INSERT INTO ai_readings (user_id, birth, lang, status, text, created) VALUES (1, ?, ?, ?, ?, ?)').run('{"kind":"tarot"}', 'vi', 'done', 'PRIVATE READING TEXT', Date.now())
db.prepare('INSERT INTO ai_readings (user_id, birth, lang, status, text, created) VALUES (2, ?, ?, ?, ?, ?)').run('{"kind":"tuvi"}', 'vi', 'done', 'OTHER ACCOUNT', Date.now())
const homeRequest = new Request('https://calendar.antrosphere.space/api/home', { headers: { Cookie: 'sid=fixture-session' } })
const homeResponse = await worker.fetch(homeRequest, env), home = await homeResponse.json() as Record<string, any>
assert.equal(homeResponse.status, 200)
assert.equal(homeResponse.headers.get('Cache-Control'), 'no-store')
assert.deepEqual(home.birthdays.map((p: Birthday) => p.name), ['Mẹ'])
assert.equal(home.journal.today, true)
assert.equal(home.journal.months[0].count, 1)
assert.equal(home.reading.kind, 'tarot')
assert.ok(!JSON.stringify(home).includes('PRIVATE'))
assert.equal((await worker.fetch(new Request('https://calendar.antrosphere.space/api/home'), env)).status, 401)

const usage = { id: '12345678-1234-4234-8234-123456789abc', site: 'calendar', events: [{ page: 'landing', event: 'view', target: 'none' }] }
const usageRequest = (body: unknown, origin = 'https://calendar.antrosphere.space', extra: Record<string, string> = {}) => new Request('https://calendar.antrosphere.space/api/usage', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...extra }, body: typeof body === 'string' ? body : JSON.stringify(body) })
assert.equal((await worker.fetch(usageRequest(usage), env)).status, 204)
assert.equal((await worker.fetch(usageRequest(usage), env)).status, 204)
assert.equal(db.prepare('SELECT count(*) AS n FROM usage_days').get()!.n, 1)
assert.notEqual(db.prepare('SELECT id FROM usage_visitors').get()!.id, usage.id)
assert.equal((await worker.fetch(usageRequest(usage, 'https://elsewhere.example'), env)).status, 403)
assert.equal((await worker.fetch(usageRequest('{'), env)).status, 400)
assert.equal((await worker.fetch(usageRequest('x'.repeat(8193)), env)).status, 413)
assert.equal(cleanUsage({ ...usage, events: [{ page: 'landing', event: 'feature', target: 'PRIVATE TEXT' }] }), null)
assert.equal(cleanUsage({ ...usage, site: 'atlas', events: [{ page: 'personal', event: 'view', target: 'none' }] }), null)
assert.equal((await worker.fetch(usageRequest({ ...usage, id: '87654321-1234-4234-8234-123456789abc' }, undefined, { 'Sec-GPC': '1' }), env)).status, 204)
assert.equal(db.prepare('SELECT count(*) AS n FROM usage_visitors').get()!.n, 1)

// Report SQL: an immature cohort must not lower D7/D30 retention; returning browsers count once despite multiple actions.
const first = new Date(Date.now() - 8 * 864e5), day0 = vietnamDay(+first), day7 = vietnamDay(+first + 7 * 864e5)
db.prepare('INSERT INTO usage_visitors VALUES (?, ?, ?)').run('cohort-fixture', 'calendar', day0)
db.prepare('INSERT INTO usage_days VALUES (?, ?, ?, ?, ?, ?)').run('cohort-fixture', 'calendar', day7, 'personal', 'view', 'none')
const report = readFileSync(new URL('./usage-report.sql', import.meta.url), 'utf8').replace(/--[^\n]*/g, '').split(';').filter(s => s.trim())
for (const sql of report) db.prepare(sql).all()
const retention = db.prepare(report.at(-1)!).all()
assert.equal(retention.find(r => r.return_day === 7)!.mature_browsers, 1)
assert.equal(retention.find(r => r.return_day === 7)!.return_percent, 100)
assert.ok(!retention.some(r => r.return_day === 30))
db.prepare('INSERT INTO usage_visitors VALUES (?, ?, ?)').run('expired-fixture', 'atlas', vietnamDay(Date.now() - 121 * 864e5))
db.prepare('INSERT INTO usage_days VALUES (?, ?, ?, ?, ?, ?)').run('expired-fixture', 'atlas', vietnamDay(Date.now() - 120 * 864e5), 'atlas', 'view', 'none')
await worker.scheduled({}, env)
assert.equal(db.prepare("SELECT id FROM usage_visitors WHERE id = 'expired-fixture'").get(), undefined)
assert.equal(db.prepare("SELECT count(*) AS n FROM usage_days WHERE day = ?").get(today)!.n, 1)
console.log('PASS: civil dates and birthday rollover; account isolation and metadata-only home; bounded usage, privacy and deduplication; mature retention cohorts and 120-day cleanup.')
db.close()
