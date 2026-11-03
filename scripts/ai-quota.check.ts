import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import worker, { type Env } from '../worker/index.ts'
import { sqliteBinding } from './sqlite-binding.ts'

const midnight = Date.parse('2026-11-03T17:00:00Z')
mock.timers.enable({ apis: ['Date'], now: midnight - 1000 })
const db = new DatabaseSync(':memory:')
const migrations = readdirSync(new URL('../migrations/', import.meta.url)).filter(file => file.endsWith('.sql')).sort()
for (const file of migrations.filter(file => file !== '0014_ai_usage.sql')) db.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'))
db.exec("INSERT INTO users (id, google_sub, created) VALUES (99, 'existing-account', 0)")
db.prepare("INSERT INTO ai_readings (id, user_id, birth, lang, status, created) VALUES (17, 99, '{}', 'vi', 'done', ?)").run(Date.now())
db.prepare("INSERT INTO ai_questions (id, reading_id, user_id, question, status, created) VALUES (31, 17, 99, 'An existing question', 'done', ?)").run(Date.now())
db.exec(readFileSync(new URL('../migrations/0014_ai_usage.sql', import.meta.url), 'utf8'))
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ai_usage WHERE user_id = 99').get()!.n, 2, 'Migration must retain usage from existing readings and questions.')
db.exec("UPDATE ai_questions SET status = 'failed' WHERE id = 31")
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM ai_usage WHERE user_id = 99 AND status != 'failed'").get()!.n, 1)
db.exec('DELETE FROM users WHERE id = 99')
const jobs: Parameters<NonNullable<Env['READINGS']>['send']>[0][] = []
const env: Env = {
  DB: sqliteBinding(db),
  ASSETS: { fetch: async () => { throw new Error('Quota checks must only request API routes.') } },
  GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', LLM_URL: 'https://model.example', LLM_TOKEN: 'fixture',
  READINGS: { send: async job => { jobs.push(job) } },
}
db.exec("INSERT INTO users (id, google_sub, name, created) VALUES (1, 'quota-a', 'An', 0), (2, 'quota-b', 'Binh', 0)")
for (const id of [1, 2]) {
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`quota-${id}`)))].map(x => x.toString(16).padStart(2, '0')).join('')
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(hash, id, Date.now() + 3 * 864e5)
}
for (const day of ['2026-01-01', '2026-01-02', '2026-01-03']) db.prepare('INSERT INTO journal (user_id, day, text, updated) VALUES (1, ?, ?, 0)').run(day, 'A day to remember.')

const request = (path: string, method: string, body: object | null, user: number): Promise<Response> => worker.fetch(new Request(`https://calendar.antrosphere.space/api/${path}`, {
  method, headers: { Cookie: `sid=quota-${user}`, Origin: 'https://calendar.antrosphere.space', 'Content-Type': 'application/json' }, body: body === null ? null : JSON.stringify(body),
}), env)
type Reading = { id: number; asksLeft: number; asksPerDay: number }
const create = async (path: string, body: object): Promise<Reading> => {
  const response = await request(path, 'POST', body, 1)
  assert.equal(response.status, 200, `${path}: ${await response.clone().text()}`)
  assert.equal(response.headers.get('X-AI-Consumed'), '1', 'A newly accepted AI request must identify its quota charge.')
  const { reading } = await response.json() as { reading: Reading }
  db.prepare("UPDATE ai_readings SET status = 'done', text = 'Saved reading' WHERE id = ?").run(reading.id)
  return reading
}
const tarot = { kind: 'tarot', lang: 'vi', spread: 'three', cards: [[0, false], [1, false], [2, false]], question: '' }
const numbers = { kind: 'numerology', lang: 'vi', name: 'Nguyen An', date: '1990-01-01', question: '' }
const initialQuota = await request('ai-quota', 'GET', null, 1)
assert.equal(initialQuota.status, 200)
assert.equal(initialQuota.headers.get('Cache-Control'), 'no-store')
assert.deepEqual(await initialQuota.json(), { left: 3, limit: 3, resetAfterMs: 1000 })
const first = await create('readings', tarot)
assert.equal(first.asksLeft, 2, 'A reading must consume one call from the account pool.')
const followup = await request(`readings/${first.id}/questions`, 'POST', { question: 'Tôi nên hiểu điều này thế nào?' }, 1)
assert.equal(followup.status, 200)
assert.equal(followup.headers.get('X-AI-Consumed'), '1')
assert.equal(((await followup.json()) as { reading: Reading }).reading.asksLeft, 1)
db.exec("UPDATE ai_questions SET status = 'done', answer = 'Saved answer'")
const daily = await create('daily', { date: '1990-01-01', lang: 'vi' })
assert.equal(daily.asksLeft, 0)
assert.equal(daily.asksPerDay, 3)
assert.equal(jobs.length, 3)
assert.deepEqual(await (await request('ai-quota', 'GET', null, 1)).json(), { left: 0, limit: 3, resetAfterMs: 1000 })

for (const [path, body] of [
  ['readings', tarot], ['daily', { date: '1991-01-01', lang: 'vi' }],
  ['journal/summary', { month: '2026-02', lang: 'vi' }], [`readings/${first.id}/questions`, { question: 'Còn điều gì khác?' }],
] as [string, object][]) {
  if (path === 'journal/summary') for (const day of ['2026-02-01', '2026-02-02', '2026-02-03']) db.prepare('INSERT INTO journal (user_id, day, text, updated) VALUES (1, ?, ?, 0)').run(day, 'Another day.')
  const response = await request(path, 'POST', body, 1)
  assert.equal(response.status, 429, `${path} must share the exhausted pool: ${await response.clone().text()}`)
  assert.deepEqual(await response.json(), { error: 'limit', limit: 3 })
}
assert.equal(jobs.length, 3, 'Rejected requests must not enter the queue.')
assert.equal((await request('daily', 'POST', { date: '1990-01-01' }, 1)).status, 200, 'Reopening a cached daily reading is free.')
assert.equal((await request('daily', 'POST', { date: '1990-01-01' }, 1)).headers.get('X-AI-Consumed'), null)
assert.equal((await request(`readings/${first.id}`, 'GET', null, 1)).status, 200)
assert.equal((await request('readings', 'POST', tarot, 2)).status, 200, 'Accounts must have independent pools.')
db.exec("UPDATE ai_readings SET status = 'done', text = 'Other account reading' WHERE user_id = 2")
const other = db.prepare('SELECT id FROM ai_readings WHERE user_id = 2').get()!.id
assert.equal((await request(`readings/${other}/questions`, 'POST', { question: 'Can you explain this?' }, 2)).status, 200)
db.exec("UPDATE ai_questions SET status = 'failed' WHERE user_id = 2")
const refunded = await (await request(`readings/${other}`, 'GET', null, 2)).json() as { reading: Reading }
assert.equal(refunded.reading.asksLeft, 2, 'A failed follow-up must refund the same account pool.')
assert.equal((await request(`readings/${first.id}`, 'DELETE', null, 1)).status, 200)
assert.equal((await request('readings', 'POST', tarot, 1)).status, 429, 'Deleting a reading or its questions must not restore quota.')

db.prepare("UPDATE ai_readings SET status = 'failed' WHERE id = ?").run(daily.id)
const concurrent = await Promise.all([
  request('daily', 'POST', { date: '1992-01-01' }, 1),
  request('daily', 'POST', { date: '1993-01-01' }, 1),
])
assert.deepEqual(concurrent.map(response => response.status).sort(), [200, 429], 'A failed job restores one slot; concurrent requests cannot spend it twice.')
const restored = await concurrent.find(response => response.status === 200)!.json() as { reading: Reading }
db.prepare("UPDATE ai_readings SET status = 'failed' WHERE id = ?").run(restored.reading.id)
const summary = await create('journal/summary', { month: '2026-01', lang: 'vi' })
assert.equal(summary.asksLeft, 0)
const cached = await request('journal/summary', 'POST', { month: '2026-01' }, 1)
assert.equal(cached.status, 200, 'Reopening a cached summary is free.')
assert.equal(cached.headers.get('X-AI-Consumed'), null)
db.prepare("UPDATE ai_readings SET status = 'failed' WHERE id = ?").run(summary.id)
const afterFailure = await create('readings', numbers)
assert.equal(afterFailure.asksLeft, 0)
const question = await request(`readings/${afterFailure.id}/questions`, 'POST', { question: 'Tôi muốn biết thêm?' }, 1)
assert.equal(question.status, 429)

mock.timers.setTime(midnight - 1)
assert.deepEqual(await (await request('ai-quota', 'GET', null, 1)).json(), { left: 0, limit: 3, resetAfterMs: 1 }, 'The pool stays exhausted until Vietnam midnight.')
mock.timers.setTime(midnight)
assert.deepEqual(await (await request('ai-quota', 'GET', null, 1)).json(), { left: 3, limit: 3, resetAfterMs: 864e5 }, 'All three free calls return exactly at 00:00 in Vietnam.')
const renewed = await create('daily', { date: '1994-01-01' })
assert.equal(renewed.asksLeft, 2, 'A request exactly at midnight belongs to the new day.')
db.prepare("UPDATE ai_readings SET status = 'failed' WHERE id = ?").run(afterFailure.id)
assert.deepEqual(await (await request('ai-quota', 'GET', null, 1)).json(), { left: 2, limit: 3, resetAfterMs: 864e5 }, 'A late refund for yesterday must not add calls to today.')
mock.timers.setTime(midnight + 864e5)
assert.deepEqual(await (await request('ai-quota', 'GET', null, 1)).json(), { left: 3, limit: 3, resetAfterMs: 864e5 }, 'Unused free calls do not accumulate.')
assert.equal((await request('me', 'DELETE', null, 1)).status, 200)
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ai_usage WHERE user_id = 1').get()!.n, 0)
db.close()
mock.timers.reset()
console.log('PASS: three shared calls per Vietnam day; readings, follow-ups, daily and journal; cache hits, isolation, deletion, failures, concurrent requests, exact midnight reset, late refunds, no carryover and account cleanup.')
