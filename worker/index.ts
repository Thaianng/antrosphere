// The atlas's server side: static files as before, plus a small API under /api for Google sign-in and synced settings.
// Sessions are random tokens kept only as SHA-256 hashes in D1; the cookie is scoped to the root domain so the sky
// calendar at calendar.<domain> shares the sign-in. Google's id_token comes straight from its token endpoint over TLS with our
// client secret, so its claims are trusted without checking the signature (as Google's OpenID docs allow).

import { readingRequest, birthChart, chartPayload, geminiHeaders, GEMINI_MODEL, GEMINI_URL, type Birth } from '../src/reading.ts'
import { tuviRequest, tuviChart, cleanChoices, TUVI_HEADINGS, type TuViBirth } from '../src/tuvi-reading.ts'
import { HOUR_RANGES, fromRange } from '../src/tuvi.ts'
import { askRequest, cleanQuestion } from '../src/ask.ts'
import { cleanTarot, tarotRequest, type TarotBirth } from '../src/tarot.ts'
import { cleanIChing, ichingRequest, type IChingBirth } from '../src/iching.ts'
import { cleanCouple, coupleRequest, type CoupleBirth } from '../src/couple.ts'
import { cleanNumerology, numerologyRequest, type NumerologyBirth } from '../src/numerology.ts'
import { dailyNote, cleanDaily, dailyRequest } from '../src/daily.ts'
import { cleanYear, yearRequest, type YearBirth } from '../src/year.ts'
import { cleanBaziReading, baziRequest, type BaziBirth } from '../src/bazi-reading.ts'
import { cleanDay, cleanMonth, cleanText, cleanMood, journalRequest, vnDay, MIN_ENTRIES, type Entry } from '../src/journal.ts'
import { pushEndpoint, sendPush } from './push.ts'
import { cleanUsage } from '../src/usage-schema.ts'
import { AI_CALLS_PER_DAY, aiQuotaWindow, type AiQuota } from '../src/ai-quota.ts'

interface Stmt { bind(...v: unknown[]): Stmt; first<T = Record<string, unknown>>(): Promise<T | null>; all<T = Record<string, unknown>>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
export interface Env {
  DB: { prepare(sql: string): Stmt; batch(s: Stmt[]): Promise<{ results: unknown[] }[]> }
  ASSETS: { fetch(r: Request): Promise<Response> }
  GOOGLE_CLIENT_ID: string
  GOOGLE_CLIENT_SECRET: string
  /** Google AI Studio API key for Gemini readings; unset = the feature is off. Worker secret. */
  GEMINI_API_KEY?: string
  /** The queue the readings and their follow-up questions wait in (Cloudflare Queues; this Worker is its consumer, one at a time). */
  READINGS?: { send(body: Job): Promise<void> }
  /** Web push for the calendar's morning note (scripts/vapid-keys.mjs makes them): the public key and its private scalar,
   *  both secrets of the calendar Worker; unset = the feature is off. VAPID_SUBJECT: who the push services can contact. */
  VAPID_PUBLIC?: string
  VAPID_PRIVATE?: string
  VAPID_SUBJECT?: string
}
/** A reading (`id`) or a follow-up question (`q`). */
type Job = { id: number } | { q: number }
type QueueMessage = { body: Job; attempts: number; ack(): void; retry(o?: { delaySeconds?: number }): void }
type User = { id: number; email: string; name: string; picture: string }

const DAY = 86400
const SESSION_DAYS = 30
const MAX_SETTINGS = 32 * 1024
const MAX_BIRTHDAYS = 50
type Birthday = { id: number; name: string; date: string; time: string | null; place: string | null; lat: number | null; lon: number | null; gender: 'male' | 'female' | null; self: boolean }
/** A birthday from the client: a name, a real date (1800–2199), an optional HH:MM, an optional birthplace with its coordinates,
 *  an optional gender, and whether it's the account's own (the profile); null if anything is off. */
export function cleanBirthday(b: unknown): Omit<Birthday, 'id'> | null {
  const { name, date, time, place, lat, lon, gender = null, self = false } = (b ?? {}) as Record<string, unknown>
  if ((gender !== null && gender !== 'male' && gender !== 'female') || typeof self !== 'boolean') return null
  if (typeof name !== 'string' || !name.trim() || name.length > 60 || typeof date !== 'string' || !/^(18|19|20|21)\d\d-\d\d-\d\d$/.test(date)) return null
  const d = new Date(date + 'T00:00:00Z')
  if (isNaN(+d) || d.toISOString().slice(0, 10) !== date) return null // 2026-02-30 and the like
  if (time != null && time !== '' && (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) return null
  const where = place != null && place !== ''
  if (where && (typeof place !== 'string' || place.length > 100 || typeof lat !== 'number' || typeof lon !== 'number' || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180))) return null
  return { name: name.trim(), date, time: time ? (time as string) : null, place: where ? (place as string).trim() : null, lat: where ? (lat as number) : null, lon: where ? (lon as number) : null, gender, self }
}

const MAX_STAR_MAPS = 50
const MAX_PUSH = 5 // devices a person can get the morning note on
const MAX_READINGS = 100
/** A request for an AI reading and its language. A birth chart's: a name, date, time, time zone and place with coordinates;
 *  a Tử Vi chart's (kind 'tuvi'): a name, date, time (Vietnam time), gender and the year to read; a tarot draw's (kind
 *  'tarot'): the spread, its cards and the question; an I Ching cast's (kind 'iching'): the method, six lines and the question; a pair's (kind 'couple'): two people and the question; numerology's (kind 'numerology'): a name, a birth date and the question; a BaZi chart's (kind 'bazi'): the chart's input, a name and the year to read. */
export function cleanReading(r: unknown): { lang: 'vi' | 'en'; birth: Birth | TuViBirth | TarotBirth | IChingBirth | CoupleBirth | NumerologyBirth | YearBirth | BaziBirth } | null {
  const o = (r ?? {}) as Record<string, unknown>
  if (o.lang !== 'vi' && o.lang !== 'en') return null
  if (o.kind === 'tarot') { const t = cleanTarot(o); return t && { lang: o.lang, birth: t } }
  if (o.kind === 'iching') { const t = cleanIChing(o); return t && { lang: o.lang, birth: t } }
  if (o.kind === 'couple') { const t = cleanCouple(o); return t && { lang: o.lang, birth: t } }
  if (o.kind === 'numerology') { const t = cleanNumerology(o); return t && { lang: o.lang, birth: t } }
  if (o.kind === 'year') { const t = cleanYear(o); return t && { lang: o.lang, birth: t } }
  if (o.kind === 'bazi') { const t = cleanBaziReading(o); return t && { lang: o.lang, birth: t } }
  const b = cleanBirthday(o)
  if (o.kind === 'tuvi') {
    if (!b || !b.time || (o.gender !== 'male' && o.gender !== 'female') || !Number.isInteger(o.view) || (o.view as number) < 1900 || (o.view as number) > 2199) return null
    if (+b.date.slice(0, 4) < 1900 || +b.date.slice(0, 4) > 2099) return null // the range the chart is checked for
    const opts = cleanChoices(o.opts)
    let date = b.date, time = b.time, at: TuViBirth['at']
    if (o.at != null) { // a range of hours: the chart's time is worked out here again, and only a range that is one chart is taken
      const a = o.at as Record<string, unknown>, r = HOUR_RANGES.find(([f]) => f === a.from)
      if (typeof a.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(a.date) || !r || !Number.isInteger(a.tz) || (a.tz as number) < -720 || (a.tz as number) > 840) return null
      const f = fromRange(a.date, r[0], r[1], a.tz as number, opts ?? {})
      if (!f.ok || +f.date.slice(0, 4) < 1900 || +f.date.slice(0, 4) > 2099) return null
      date = f.date; time = f.time; at = { date: a.date, from: r[0], tz: a.tz as number }
    }
    return { lang: o.lang, birth: { kind: 'tuvi', name: b.name, date, time, gender: o.gender, view: o.view as number, ...(opts && { opts }), ...(at && { at }) } }
  }
  if (!Number.isInteger(o.tz) || (o.tz as number) < -720 || (o.tz as number) > 840) return null
  if (!b || !b.time || b.place == null || b.lat == null || b.lon == null) return null
  return { lang: o.lang, birth: { name: b.name, date: b.date, time: b.time, tz: o.tz as number, place: b.place, lat: b.lat, lon: b.lon } }
}
const FEEDBACK = ['useful', 'unclear', 'wrong'], BASIC_PARTS = ['menh', 'than', 'menhcuc']
/** Feedback on a part: the basic overview's ('t3', its parts) or the AI reading's ('ai', its parts' Vietnamese headings), one
 *  of three kinds, and maybe the kind it replaces with the day that one was counted (within the last week). */
// ponytail: anyone can add to the counts; a per-IP limit if they ever get spammed
export function cleanFeedback(b: unknown) {
  const o = (b ?? {}) as Record<string, unknown>, p = (o.prev ?? null) as Record<string, unknown> | null
  if (typeof o.version !== 'string' || !/^[a-z0-9.-]{1,16}$/.test(o.version) || !FEEDBACK.includes(o.kind as string)) return null
  if (!(o.source === 't3' ? BASIC_PARTS : o.source === 'ai' ? TUVI_HEADINGS.vi : []).includes(o.part as string)) return null
  if (p && (!FEEDBACK.includes(p.kind as string) || p.kind === o.kind || typeof p.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.day) || Date.now() - Date.parse(p.day) > 8 * DAY * 1000)) return null
  return { version: o.version, source: o.source as string, part: o.part as string, kind: o.kind as string, prev: p && { day: p.day as string, kind: p.kind as string } }
}
const THEMES = ['navy', 'paper', 'ink']
type StarMap = { title: string; date: string; time: string; tz: number; place: string; lat: number; lon: number; theme: string; names: boolean }
/** A star map's parameters from the client (the picture is redrawn from them); null if anything is off. */
export function cleanStarMap(m: unknown): StarMap | null {
  const { title = '', date, time, tz, place = '', lat, lon, theme, names } = (m ?? {}) as Record<string, unknown>
  const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && v >= lo && v <= hi
  if (typeof title !== 'string' || title.length > 80 || typeof place !== 'string' || place.length > 100) return null
  if (!cleanBirthday({ name: '-', date, time }) || typeof time !== 'string' || !time) return null // same date/time rules as birthdays, time required
  if (!Number.isInteger(tz) || !num(tz, -720, 840) || !num(lat, -90, 90) || !num(lon, -180, 180) || !THEMES.includes(theme as string) || typeof names !== 'boolean') return null
  return { title: title.trim(), date: date as string, time, tz: tz as number, place: place.trim(), lat: lat as number, lon: lon as number, theme: theme as string, names }
}

/** The calendar's other two areas (wrangler.lich.jsonc sends these here): the same page as /, with its own title,
 *  description and address, so a search engine keeps each area as a page of its own. */
const AREAS: Record<string, [string, string]> = {
  '/cua-toi': ['Của tôi · Tử Vi, vận hạn năm, chiêm tinh và thần số học · Atlas Calendar', 'Lá số Tử Vi, vận hạn năm theo tuổi, bản đồ sao ngày sinh, thần số học và nhật ký: mọi thứ về bạn, tính từ ngày giờ sinh, kèm luận giải AI.'],
  '/kham-pha': ['Khám phá · Tarot, Kinh Dịch, hợp đôi và bản đồ sao · Atlas Calendar', 'Rút bài Tarot, gieo quẻ Kinh Dịch, xem hợp đôi theo can chi và chiêm tinh, và làm bản đồ sao của một đêm đáng nhớ để in hoặc tặng.'],
}
async function areaPage(req: Request, env: Env, url: URL, [title, desc]: [string, string]) {
  const r = await env.ASSETS.fetch(new Request(new URL('/', url), req))
  if (!r.ok) return r
  let html = await r.text()
  if (!html.includes('id="areas"')) return new Response('Not found', { status: 404 }) // the atlas shares this code: not its page
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${desc}`).replace(/(<link rel="canonical" href=")[^"]*/, `$1${url.origin}${url.pathname.replace(/\/$/, '')}`)
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' } })
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url)
    const page = AREAS[url.pathname.replace(/\/$/, '')]
    if (page) return areaPage(req, env, url, page)
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req)
    try { return await api(req, env, url) } catch (e) { console.error(e); return json({ error: 'server' }, 500) }
  },
  /** Every morning at 7:00 in Vietnam (the cron in wrangler.lich.jsonc): an empty push to each subscription; the service
   *  worker then fetches the note. Gone subscriptions are dropped. */
  async scheduled(_: unknown, env: Env) {
    // Keep only 120 days of observations; old cohorts need not be identifiable indefinitely.
    const cutoff = vnDay(new Date(Date.now() - 119 * 864e5))
    await env.DB.batch([
      env.DB.prepare('DELETE FROM usage_days WHERE day < ?').bind(cutoff),
      env.DB.prepare('DELETE FROM usage_visitors WHERE NOT EXISTS (SELECT 1 FROM usage_days WHERE visitor_id = usage_visitors.id AND site = usage_visitors.site)'),
    ]).catch(() => {}) // existing push remains available before the additive migration has been applied
    await env.DB.prepare('DELETE FROM ai_usage WHERE created < ?').bind(aiQuotaWindow(Date.now()).start).run()
    if (!env.VAPID_PUBLIC || !env.VAPID_PRIVATE) return
    const subs = (await env.DB.prepare('SELECT endpoint FROM push_subs').all<{ endpoint: string }>()).results
    // ponytail: one at a time from one cron run; batch them through the queue if the list grows past a few thousand
    for (const { endpoint } of subs) {
      const status = await sendPush(endpoint, env.VAPID_PUBLIC, env.VAPID_PRIVATE, env.VAPID_SUBJECT || 'https://calendar.antrosphere.space').catch(() => 0)
      if (status === 404 || status === 410) await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(endpoint).run()
    }
  },
  /** The readings queue, one message (one reading or question) at a time: ask the model, keep the text; try a request three times. */
  async queue(batch: { messages: QueueMessage[] }, env: Env) {
    for (const m of batch.messages) {
      if ('q' in m.body) { await answer(env, m, m.body.q); continue }
      const r = await env.DB.prepare('SELECT user_id, birth, lang, status FROM ai_readings WHERE id = ?').bind(m.body.id).first<{ user_id: number; birth: string; lang: 'vi' | 'en'; status: string }>()
      if (!r || r.status === 'done' || r.status === 'failed') { m.ack(); continue } // deleted meanwhile, or a duplicate delivery
      await env.DB.prepare("UPDATE ai_readings SET status = 'running' WHERE id = ?").bind(m.body.id).run()
      const b = JSON.parse(r.birth), model = GEMINI_MODEL
      const body = b.kind === 'journal' ? journalRequest(b.month, await entries(env, r.user_id, b.month), r.lang, model) : b.kind === 'tarot' ? tarotRequest(b, r.lang, model) : b.kind === 'iching' ? ichingRequest(b, r.lang, model) : b.kind === 'couple' ? coupleRequest(b, r.lang, model) : b.kind === 'numerology' ? numerologyRequest(b, r.lang, model) : b.kind === 'daily' ? dailyRequest(b, r.lang, model) : b.kind === 'year' ? yearRequest(b, r.lang, model) : b.kind === 'bazi' ? baziRequest(b, r.lang, model) : b.kind === 'tuvi' ? tuviRequest(tuviChart(b), r.lang, model) : readingRequest(chartPayload(birthChart(b), r.lang), model)
      const text = await ask(env, body).catch(llmFailed(m))
      if (text) { await env.DB.prepare("UPDATE ai_readings SET status = 'done', text = ?, done = ? WHERE id = ?").bind(text, Date.now(), m.body.id).run(); m.ack() }
      else if (m.attempts < 3) { await env.DB.prepare("UPDATE ai_readings SET status = 'queued' WHERE id = ?").bind(m.body.id).run(); m.retry({ delaySeconds: 15 }) }
      else { await env.DB.prepare("UPDATE ai_readings SET status = 'failed', done = ? WHERE id = ?").bind(Date.now(), m.body.id).run(); m.ack() }
    }
  },
}

const llmFailed = (m: QueueMessage) => (error: Error) => { console[m.attempts < 3 ? 'warn' : 'error']('Gemini request failed', { attempt: m.attempts, model: GEMINI_MODEL, error }); return '' }
/** A follow-up question: the model gets the chart, its reading and the questions answered before this one. */
async function answer(env: Env, m: QueueMessage, id: number) {
  const q = await env.DB.prepare('SELECT q.reading_id, q.question, q.section, q.status, r.birth, r.lang, r.text FROM ai_questions q JOIN ai_readings r ON r.id = q.reading_id WHERE q.id = ?')
    .bind(id).first<{ reading_id: number; question: string; section: string | null; status: string; birth: string; lang: 'vi' | 'en'; text: string }>()
  if (!q || q.status === 'done' || q.status === 'failed') { m.ack(); return }
  await env.DB.prepare("UPDATE ai_questions SET status = 'running' WHERE id = ?").bind(id).run()
  const { results } = await env.DB.prepare("SELECT question, answer FROM ai_questions WHERE reading_id = ? AND id < ? AND status = 'done' ORDER BY id").bind(q.reading_id, id).all<{ question: string; answer: string }>()
  const body = askRequest(JSON.parse(q.birth), q.lang, q.text, results.map((r) => [r.question, r.answer]), q.section ? (q.lang === 'vi' ? `(Câu hỏi về phần “${q.section}” của bài luận giải.) ${q.question}` : `(A question about the part “${q.section}” of the reading.) ${q.question}`) : q.question, GEMINI_MODEL)
  const text = await ask(env, body).catch(llmFailed(m))
  if (text) { await env.DB.prepare("UPDATE ai_questions SET status = 'done', answer = ?, done = ? WHERE id = ?").bind(text, Date.now(), id).run(); m.ack() }
  else if (m.attempts < 3) { await env.DB.prepare("UPDATE ai_questions SET status = 'queued' WHERE id = ?").bind(id).run(); m.retry({ delaySeconds: 15 }) }
  else { await env.DB.prepare("UPDATE ai_questions SET status = 'failed', done = ? WHERE id = ?").bind(Date.now(), id).run(); m.ack() }
}

const MAX_DRAWS = 200
/** An account's latest tarot draws, newest first. */
const draws = async (env: Env, uid: number, limit: number) => (await env.DB.prepare('SELECT id, spread, question, cards, created FROM tarot_draws WHERE user_id = ? ORDER BY id DESC LIMIT ?').bind(uid, limit)
  .all<{ id: number; spread: string; question: string; cards: string; created: number }>()).results.map((d) => ({ ...d, cards: JSON.parse(d.cards) }))
/** A month's journal entries, oldest first. */
const entries = async (env: Env, uid: number, month: string) => (await env.DB.prepare("SELECT day, text, mood FROM journal WHERE user_id = ? AND day LIKE ? AND text != '' ORDER BY day").bind(uid, `${month}-%`).all<Entry>()).results
type Row = { id: number; birth: string; lang: string; status: string; text: string | null; created: number }
type QRow = { id: number; question: string; section: string | null; status: string; answer: string | null; created: number }
/** How many readings and questions, everyone's, wait ahead of something sent at `created` (the queue is oldest first). */
const ahead = async (env: Env, created: number) => (await env.DB.prepare(
  "SELECT (SELECT COUNT(*) FROM ai_readings WHERE status IN ('queued', 'running') AND created < ?1) + (SELECT COUNT(*) FROM ai_questions WHERE status IN ('queued', 'running') AND created < ?1) AS n")
  .bind(created).first<{ n: number }>())!.n
const AI_USAGE_COUNT = "SELECT COUNT(*) AS n FROM ai_usage WHERE user_id = ? AND created >= ? AND created < ? AND status != 'failed'"
/** All features share three free calls per Vietnam day; queued calls reserve a slot and failed calls release it. */
async function readAiQuota(env: Env, uid: number, now: number): Promise<AiQuota> {
  const day = aiQuotaWindow(now), used = await env.DB.prepare(AI_USAGE_COUNT).bind(uid, day.start, day.end).first<{ n: number }>()
  return { left: Math.max(0, AI_CALLS_PER_DAY - used!.n), limit: AI_CALLS_PER_DAY, resetAfterMs: day.end - now }
}
/** Checking the quota and inserting are one write, so concurrent requests cannot spend the same remaining slot. */
async function createReading(env: Env, uid: number, birth: string, lang: 'vi' | 'en', created: number): Promise<{ id: number } | null> {
  const day = aiQuotaWindow(created)
  return env.DB.prepare(`INSERT INTO ai_readings (user_id, birth, lang, created) SELECT ?, ?, ?, ? WHERE (${AI_USAGE_COUNT}) < ? RETURNING id`)
    .bind(uid, birth, lang, created, uid, day.start, day.end, AI_CALLS_PER_DAY).first<{ id: number }>()
}
/** One reading and its follow-up questions, each with its place in the queue while it waits (1 = next), and how many more
 *  AI calls the account can make across all features. */
async function reading(env: Env, uid: number, id: number) {
  const r = await env.DB.prepare('SELECT id, birth, lang, status, text, created FROM ai_readings WHERE id = ? AND user_id = ?').bind(id, uid).first<Row>()
  if (!r) return null
  const birth = JSON.parse(r.birth)
  const { results } = await env.DB.prepare('SELECT id, question, section, status, answer, created FROM ai_questions WHERE reading_id = ? ORDER BY id').bind(id).all<QRow>()
  const quota = await readAiQuota(env, uid, Date.now())
  const place = async (x: { status: string; created: number }) => x.status === 'queued' ? await ahead(env, x.created) + 1 : 0
  return { ...r, birth, position: await place(r), questions: await Promise.all(results.map(async (q) => ({ ...q, position: await place(q) }))),
    asksLeft: quota.left, asksPerDay: quota.limit }
}
async function ask(env: Env, body: ReturnType<typeof readingRequest>): Promise<string> {
  const r = await fetch(GEMINI_URL, { method: 'POST', signal: AbortSignal.timeout(600_000), headers: geminiHeaders(env.GEMINI_API_KEY), body: JSON.stringify(body) })
  const response = await r.text()
  if (!r.ok) throw new Error(`Gemini POST ${GEMINI_URL} failed: HTTP ${r.status}; model=${body.model}; response=${response}`)
  const data = JSON.parse(response) as { choices?: { finish_reason?: string; message?: { content?: string | null } }[] } | null
  const choice = Array.isArray(data?.choices) ? data.choices[0] : undefined
  if (choice?.finish_reason !== 'stop' || typeof choice.message?.content !== 'string' || !choice.message.content.trim()) throw new TypeError(`Gemini POST ${GEMINI_URL} returned an incomplete text completion: HTTP ${r.status}; model=${body.model}; response=${response}`)
  return choice.message.content.trim()
}

/** The registrable domain the cookie is shared across: calendar.x.com / www.x.com → x.com; none on workers.dev or localhost. */
export function cookieDomain(host: string) {
  if (host.endsWith('.workers.dev') || !host.includes('.') || /^[\d.]+$/.test(host)) return ''
  return host.replace(/^(calendar|lich|www)\./, '') // lich.: the calendar's old address
}
/** Only send people back to our own sites. */
export function safeReturn(ret: string | null, self: URL) {
  try {
    const u = new URL(ret ?? '/', self.origin), root = cookieDomain(self.hostname)
    const ours = u.host === self.host || (!!root && (u.hostname === root || u.hostname.endsWith('.' + root)))
    return ours ? u.toString() : `${self.origin}/`
  } catch { return `${self.origin}/` }
}

async function api(req: Request, env: Env, url: URL): Promise<Response> {
  const path = url.pathname, method = req.method
  // state-changing calls must come from our own pages (the cookie is SameSite=Lax too)
  if (method !== 'GET' && !fromUs(req, url.hostname)) return json({ error: 'origin' }, 403)

  if (path === '/api/usage' && method === 'POST') {
    if (req.headers.get('DNT') === '1' || req.headers.get('Sec-GPC') === '1') return new Response(null, { status: 204 })
    const body = await req.text()
    if (body.length > 8192) return json({ error: 'too large' }, 413)
    const usage = cleanUsage(await Promise.resolve().then(() => JSON.parse(body)).catch(() => null))
    if (!usage) return json({ error: 'bad usage' }, 400)
    const id = await sha256(usage.id), day = vnDay()
    await env.DB.batch([
      env.DB.prepare('INSERT OR IGNORE INTO usage_visitors (id, site, first_day) VALUES (?, ?, ?)').bind(id, usage.site, day),
      ...usage.events.map(e => env.DB.prepare('INSERT OR IGNORE INTO usage_days (visitor_id, site, day, page, event, target) VALUES (?, ?, ?, ?, ?, ?)').bind(id, usage.site, day, e.page, e.event, e.target)),
    ])
    return new Response(null, { status: 204 })
  }

  if (path === '/api/auth/login' && method === 'GET') return login(req, env, url)
  if (path === '/api/auth/callback' && method === 'GET') return callback(req, env, url)
  if (path === '/api/auth/logout' && method === 'POST') {
    const t = cookie(req, 'sid')
    if (t) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(t)).run()
    return json({ ok: true }, 200, { 'Set-Cookie': sidCookie(url.hostname, '', 0) })
  }

  // what a reader says about one part of a Tử Vi reading, signed in or not: a count by day, the text's version, its source,
  // the part and the kind, nothing about who. A change of mind takes back the earlier one (its day), one this browser saw counted.
  if (path === '/api/feedback' && method === 'POST') {
    const f = cleanFeedback(await req.json().catch(() => null))
    if (!f) return json({ error: 'bad feedback' }, 400)
    const day = vnDay(), key = [f.version, f.source, f.part]
    await env.DB.batch([
      env.DB.prepare('INSERT INTO feedback (day, version, source, part, kind, n) VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT (day, version, source, part, kind) DO UPDATE SET n = n + 1').bind(day, ...key, f.kind),
      ...(f.prev ? [env.DB.prepare('UPDATE feedback SET n = n - 1 WHERE day = ? AND version = ? AND source = ? AND part = ? AND kind = ? AND n > 0').bind(f.prev.day, ...key, f.prev.kind)] : []),
    ])
    return json({ day })
  }
  const user = await currentUser(req, env)
  if (path === '/api/me' && method === 'GET') return json({ user: user && { name: user.name, email: user.email, picture: user.picture } })
  if (!user) return json({ error: 'signed out' }, 401)
  if (path === '/api/ai-quota' && method === 'GET') return json(await readAiQuota(env, user.id, Date.now()))

  // Landing metadata only; no journal text or AI generation, and no profile setup side effects.
  if (path === '/api/home' && method === 'GET') {
    const today = vnDay(), month = today.slice(0, 7), at = new Date(today + 'T00:00:00Z')
    at.setUTCDate(1); at.setUTCMonth(at.getUTCMonth() - 1)
    const previous = at.toISOString().slice(0, 7)
    const [people, entries, wrote, reading] = await Promise.all([
      birthdays(env, user.id),
      env.DB.prepare("SELECT substr(day, 1, 7) AS month, count(*) AS count FROM journal WHERE user_id = ? AND day >= ? AND day <= ? AND length(trim(text)) > 0 GROUP BY month").bind(user.id, previous + '-01', today).all<{ month: string; count: number }>(),
      env.DB.prepare('SELECT day FROM journal WHERE user_id = ? AND day = ?').bind(user.id, today).first(),
      env.DB.prepare("SELECT id, COALESCE(json_extract(birth, '$.kind'), 'natal') AS kind, status, created FROM ai_readings WHERE user_id = ? AND status IN ('queued', 'running', 'done') AND COALESCE(json_extract(birth, '$.kind'), 'natal') IN ('natal', 'tuvi', 'year', 'numerology', 'tarot', 'iching', 'couple') ORDER BY id DESC LIMIT 1").bind(user.id).first(),
    ])
    return json({ birthdays: people, journal: { today: !!wrote, months: entries.results }, reading }, 200, { 'Cache-Control': 'no-store' })
  }

  if (path === '/api/settings' && method === 'GET') {
    const row = await env.DB.prepare('SELECT data FROM settings WHERE user_id = ?').bind(user.id).first<{ data: string }>()
    return json({ data: row ? JSON.parse(row.data) : null })
  }
  if (path === '/api/settings' && method === 'PUT') {
    const body = await req.text()
    if (body.length > MAX_SETTINGS) return json({ error: 'too large' }, 413)
    const data = (JSON.parse(body) as { data?: unknown }).data
    if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ error: 'bad data' }, 400)
    await env.DB.prepare('INSERT INTO settings (user_id, data, updated) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated = excluded.updated')
      .bind(user.id, JSON.stringify(data), Date.now()).run()
    return json({ ok: true })
  }
  // the morning note by web push: the public key, subscribing and unsubscribing, and the note itself (for the service worker)
  if (path === '/api/push/key' && method === 'GET') return env.VAPID_PUBLIC ? json({ key: env.VAPID_PUBLIC }) : json({ error: 'off' }, 503)
  if (path === '/api/push' && (method === 'POST' || method === 'DELETE')) {
    const b = (await req.json().catch(() => null)) as { endpoint?: unknown; lang?: unknown } | null, endpoint = pushEndpoint(b?.endpoint)
    if (!endpoint) return json({ error: 'bad endpoint' }, 400)
    if (method === 'DELETE') { await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ? AND user_id = ?').bind(endpoint, user.id).run(); return json({ ok: true }) }
    const n = await env.DB.prepare('SELECT count(*) AS n FROM push_subs WHERE user_id = ? AND endpoint != ?').bind(user.id, endpoint).first<{ n: number }>()
    if (n!.n >= MAX_PUSH) return json({ error: 'too many' }, 409)
    await env.DB.prepare('INSERT INTO push_subs (endpoint, user_id, lang, created) VALUES (?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, lang = excluded.lang')
      .bind(endpoint, user.id, b?.lang === 'en' ? 'en' : 'vi', Date.now()).run()
    return json({ ok: true })
  }
  if (path === '/api/push/today' && method === 'GET') {
    const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'vi'
    const wrote = await env.DB.prepare('SELECT 1 FROM journal WHERE user_id = ? AND day = ?').bind(user.id, vnDay(new Date(Date.now() - DAY * 1000))).first()
    return json(dailyNote(await birthdays(env, user.id), lang, new Date(), !wrote), 200, { 'Cache-Control': 'no-store' })
  }
  // birthdays saved on the sky calendar
  if (path === '/api/birthdays' && method === 'GET') return json({ birthdays: await birthdays(env, user.id) })
  if (path === '/api/birthdays' && method === 'POST') {
    const b = cleanBirthday(await req.json().catch(() => null))
    if (!b) return json({ error: 'bad birthday' }, 400)
    const n = await env.DB.prepare('SELECT count(*) AS n FROM birthdays WHERE user_id = ?').bind(user.id).first<{ n: number }>()
    if (n!.n >= MAX_BIRTHDAYS) return json({ error: 'too many' }, 409)
    const [, ins] = await env.DB.batch([unself(env, user.id, b.self),
      env.DB.prepare('INSERT INTO birthdays (user_id, name, date, time, place, lat, lon, gender, self, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id').bind(user.id, b.name, b.date, b.time, b.place, b.lat, b.lon, b.gender, +b.self, Date.now())])
    return json({ birthday: { id: (ins.results[0] as { id: number }).id, ...b } })
  }
  const bm = path.match(/^\/api\/birthdays\/(\d+)$/)
  if (bm && method === 'PUT') {
    const b = cleanBirthday(await req.json().catch(() => null))
    if (!b) return json({ error: 'bad birthday' }, 400)
    await env.DB.batch([unself(env, user.id, b.self),
      env.DB.prepare('UPDATE birthdays SET name = ?, date = ?, time = ?, place = ?, lat = ?, lon = ?, gender = ?, self = ? WHERE id = ? AND user_id = ?').bind(b.name, b.date, b.time, b.place, b.lat, b.lon, b.gender, +b.self, +bm[1], user.id)])
    return json({ birthday: { id: +bm[1], ...b } })
  }
  if (bm && method === 'DELETE') {
    await env.DB.prepare('DELETE FROM birthdays WHERE id = ? AND user_id = ?').bind(+bm[1], user.id).run()
    return json({ ok: true })
  }
  // star maps: only their parameters
  if (path === '/api/starmaps' && method === 'GET') return json({ starmaps: await starMaps(env, user.id) })
  if (path === '/api/starmaps' && method === 'POST') {
    const m = cleanStarMap(await req.json().catch(() => null))
    if (!m) return json({ error: 'bad star map' }, 400)
    const n = await env.DB.prepare('SELECT count(*) AS n FROM star_maps WHERE user_id = ?').bind(user.id).first<{ n: number }>()
    if (n!.n >= MAX_STAR_MAPS) return json({ error: 'too many' }, 409)
    const row = await env.DB.prepare('INSERT INTO star_maps (user_id, data, created) VALUES (?, ?, ?) RETURNING id').bind(user.id, JSON.stringify(m), Date.now()).first<{ id: number }>()
    return json({ starmap: { id: row!.id, ...m } })
  }
  const sm = path.match(/^\/api\/starmaps\/(\d+)$/)
  if (sm && method === 'PUT') {
    const m = cleanStarMap(await req.json().catch(() => null))
    if (!m) return json({ error: 'bad star map' }, 400)
    await env.DB.prepare('UPDATE star_maps SET data = ? WHERE id = ? AND user_id = ?').bind(JSON.stringify(m), +sm[1], user.id).run()
    return json({ starmap: { id: +sm[1], ...m } })
  }
  if (sm && method === 'DELETE') {
    await env.DB.prepare('DELETE FROM star_maps WHERE id = ? AND user_id = ?').bind(+sm[1], user.id).run()
    return json({ ok: true })
  }
  if (path === '/api/readings' && method === 'GET') {
    const { results } = await env.DB.prepare('SELECT id, birth, lang, status, created FROM ai_readings WHERE user_id = ? ORDER BY id DESC').bind(user.id).all<Row>()
    return json({ readings: results.map(({ birth, ...r }) => ({ ...r, birth: JSON.parse(birth) })) })
  }
  if (path === '/api/readings' && method === 'POST') {
    if (!env.READINGS || !env.GEMINI_API_KEY) return json({ error: 'off' }, 503)
    const r = cleanReading(await req.json().catch(() => null))
    if (!r) return json({ error: 'bad reading' }, 400)
    const n = await env.DB.prepare("SELECT COUNT(*) AS total, COALESCE(SUM(status IN ('queued', 'running')), 0) AS open FROM ai_readings WHERE user_id = ? AND COALESCE(json_extract(birth, '$.kind'), '') NOT IN ('daily', 'journal')")
      .bind(user.id).first<{ total: number; open: number }>()
    if (n!.open) return json({ error: 'busy' }, 409) // one in the queue at a time
    if (n!.total >= MAX_READINGS) return json({ error: 'too many', limit: MAX_READINGS }, 409)
    const row = await createReading(env, user.id, JSON.stringify(r.birth), r.lang, Date.now())
    if (!row) return json({ error: 'limit', limit: AI_CALLS_PER_DAY }, 429)
    await env.READINGS.send({ id: row.id })
    const result = await reading(env, user.id, row.id)
    return json({ reading: result, left: result!.asksLeft }, 200, { 'X-AI-Consumed': '1' })
  }
  // Today's short AI reading shares the account quota; reopening it is free, and the last week is kept.
  if (path === '/api/daily' && (method === 'GET' || method === 'POST')) {
    const raw = (method === 'GET' ? { date: url.searchParams.get('date') ?? '' } : (await req.json().catch(() => null)) ?? {}) as Record<string, unknown>, b = cleanDaily(raw)
    if (!b) return json({ error: 'bad date' }, 400)
    const had = await env.DB.prepare("SELECT id FROM ai_readings WHERE user_id = ? AND json_extract(birth, '$.kind') = 'daily' AND json_extract(birth, '$.day') = ? AND json_extract(birth, '$.date') = ? AND status != 'failed' ORDER BY id DESC LIMIT 1")
      .bind(user.id, b.day, b.date).first<{ id: number }>()
    if (had || method === 'GET') return json({ reading: had ? await reading(env, user.id, had.id) : null })
    if (!env.READINGS || !env.GEMINI_API_KEY) return json({ error: 'off' }, 503)
    await env.DB.prepare("DELETE FROM ai_readings WHERE user_id = ? AND json_extract(birth, '$.kind') = 'daily' AND created < ?").bind(user.id, Date.now() - 7 * DAY * 1000).run()
    const row = await createReading(env, user.id, JSON.stringify(b), raw.lang === 'en' ? 'en' : 'vi', Date.now())
    if (!row) return json({ error: 'limit', limit: AI_CALLS_PER_DAY }, 429)
    await env.READINGS.send({ id: row.id })
    return json({ reading: await reading(env, user.id, row.id) }, 200, { 'X-AI-Consumed': '1' })
  }
  // tarot spreads drawn while signed in: the latest 50 to look back on, one kept per draw (the latest MAX_DRAWS), one deleted
  if (path === '/api/tarot' && method === 'GET') return json({ draws: await draws(env, user.id, 50) })
  if (path === '/api/tarot' && method === 'POST') {
    const t = cleanTarot((await req.json().catch(() => null)) ?? {})
    if (!t) return json({ error: 'bad draw' }, 400)
    const row = await env.DB.prepare('INSERT INTO tarot_draws (user_id, spread, question, cards, created) VALUES (?, ?, ?, ?, ?) RETURNING id').bind(user.id, t.spread, t.question, JSON.stringify(t.cards), Date.now()).first<{ id: number }>()
    await env.DB.prepare('DELETE FROM tarot_draws WHERE user_id = ? AND id NOT IN (SELECT id FROM tarot_draws WHERE user_id = ? ORDER BY id DESC LIMIT ?)').bind(user.id, user.id, MAX_DRAWS).run()
    return json({ id: row!.id })
  }
  const tm = path.match(/^\/api\/tarot\/(\d+)$/)
  if (tm && method === 'DELETE') { await env.DB.prepare('DELETE FROM tarot_draws WHERE id = ? AND user_id = ?').bind(+tm[1], user.id).run(); return json({ ok: true }) }
  // the journal: a month's entries; one entry a day, written or cleared; and a look back at a month by the model (at
  // least MIN_ENTRIES entries; shares the account quota; asked again at most once a day, replacing the last)
  if (path === '/api/journal' && method === 'GET') {
    const month = cleanMonth(url.searchParams.get('month'))
    return month ? json({ entries: (await env.DB.prepare('SELECT day, text, mood FROM journal WHERE user_id = ? AND day LIKE ? ORDER BY day').bind(user.id, `${month}-%`).all<Entry>()).results }) : json({ error: 'bad month' }, 400)
  }
  // every mood set, for "Test it yourself" (worked out on the page)
  if (path === '/api/journal/moods' && method === 'GET') return json({ moods: (await env.DB.prepare('SELECT day, mood FROM journal WHERE user_id = ? AND mood IS NOT NULL ORDER BY day DESC LIMIT 3000').bind(user.id).all<{ day: string; mood: number }>()).results })
  const jm = path.match(/^\/api\/journal\/(\d{4}-\d\d-\d\d)$/)
  if (jm && method === 'PUT') {
    const body = (await req.json().catch(() => null)) as { text?: unknown; mood?: unknown } | null, day = cleanDay(jm[1]), text = cleanText(body?.text), mood = cleanMood(body?.mood)
    if (!day || text === null || mood === undefined) return json({ error: 'bad entry' }, 400)
    if (!text && mood === null) await env.DB.prepare('DELETE FROM journal WHERE user_id = ? AND day = ?').bind(user.id, day).run()
    else await env.DB.prepare('INSERT INTO journal (user_id, day, text, mood, updated) VALUES (?, ?, ?, ?, ?) ON CONFLICT (user_id, day) DO UPDATE SET text = excluded.text, mood = excluded.mood, updated = excluded.updated').bind(user.id, day, text, mood, Date.now()).run()
    return json({ entry: text || mood !== null ? { day, text, mood } : null })
  }
  if (path === '/api/journal/summary' && (method === 'GET' || method === 'POST')) {
    const raw = (method === 'GET' ? { month: url.searchParams.get('month') } : (await req.json().catch(() => null)) ?? {}) as Record<string, unknown>, month = cleanMonth(raw.month)
    if (!month) return json({ error: 'bad month' }, 400)
    const had = await env.DB.prepare("SELECT id, created FROM ai_readings WHERE user_id = ? AND json_extract(birth, '$.kind') = 'journal' AND json_extract(birth, '$.month') = ? AND status != 'failed' ORDER BY id DESC LIMIT 1")
      .bind(user.id, month).first<{ id: number; created: number }>()
    if (method === 'GET' || (had && had.created > Date.now() - DAY * 1000)) return json({ reading: had ? await reading(env, user.id, had.id) : null })
    if (!env.READINGS || !env.GEMINI_API_KEY) return json({ error: 'off' }, 503)
    const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM journal WHERE user_id = ? AND day LIKE ? AND text != ''").bind(user.id, `${month}-%`).first<{ n: number }>())!.n
    if (n < MIN_ENTRIES) return json({ error: 'few', need: MIN_ENTRIES }, 409)
    const [y, mo] = month.split('-').map(Number), lang = raw.lang === 'en' ? 'en' : 'vi'
    const row = await createReading(env, user.id, JSON.stringify({ kind: 'journal', name: lang === 'vi' ? `Nhật ký tháng ${mo}/${y}` : `Journal, ${mo}/${y}`, month, date: '', time: '' }), lang, Date.now())
    if (!row) return json({ error: 'limit', limit: AI_CALLS_PER_DAY }, 429)
    if (had) await env.DB.prepare('DELETE FROM ai_readings WHERE id = ? AND user_id = ?').bind(had.id, user.id).run()
    await env.READINGS.send({ id: row.id })
    return json({ reading: await reading(env, user.id, row.id) }, 200, { 'X-AI-Consumed': '1' })
  }
  const rm = path.match(/^\/api\/readings\/(\d+)$/)
  if (rm && method === 'GET') {
    const r = await reading(env, user.id, +rm[1])
    return r ? json({ reading: r }) : json({ error: 'not found' }, 404)
  }
  if (rm && method === 'DELETE') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM ai_questions WHERE reading_id = ? AND user_id = ?').bind(+rm[1], user.id),
      env.DB.prepare('DELETE FROM ai_readings WHERE id = ? AND user_id = ?').bind(+rm[1], user.id),
    ])
    return json({ ok: true })
  }
  const qm = path.match(/^\/api\/readings\/(\d+)\/questions$/)
  if (qm && method === 'POST') {
    if (!env.READINGS || !env.GEMINI_API_KEY) return json({ error: 'off' }, 503)
    const body = (await req.json().catch(() => null)) as { question?: unknown; section?: unknown } | null, text = cleanQuestion(body?.question)
    if (!text) return json({ error: 'bad question' }, 400)
    // asked from one part of a Tử Vi reading ("Hỏi về phần này"): that part's heading, as the reading has them
    const section = typeof body?.section === 'string' && [...TUVI_HEADINGS.vi, ...TUVI_HEADINGS.en].includes(body.section) ? body.section : null
    const r = await env.DB.prepare("SELECT status, COALESCE(json_extract(birth, '$.kind'), 'natal') AS kind FROM ai_readings WHERE id = ? AND user_id = ?").bind(+qm[1], user.id).first<{ status: string; kind: string }>()
    if (!r || r.kind === 'daily' || r.kind === 'journal') return json({ error: 'not found' }, 404) // today's short reading and a month's look back take no questions
    if (r.status !== 'done') return json({ error: 'not ready' }, 409)
    const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM ai_questions WHERE user_id = ? AND status IN ('queued', 'running')").bind(user.id).first<{ n: number }>()
    if (open!.n) return json({ error: 'busy' }, 409) // one question in the queue at a time
    const created = Date.now()
    const day = aiQuotaWindow(created)
    const row = await env.DB.prepare(`INSERT INTO ai_questions (reading_id, user_id, question, section, created) SELECT ?, ?, ?, ?, ? WHERE (${AI_USAGE_COUNT}) < ? RETURNING id`)
      .bind(+qm[1], user.id, text, r.kind === 'tuvi' ? section : null, created, user.id, day.start, day.end, AI_CALLS_PER_DAY).first<{ id: number }>()
    if (!row) return json({ error: 'limit', limit: AI_CALLS_PER_DAY }, 429)
    await env.READINGS.send({ q: row.id })
    return json({ reading: await reading(env, user.id, +qm[1]) }, 200, { 'X-AI-Consumed': '1' })
  }
  if (path === '/api/export' && method === 'GET') {
    const s = await env.DB.prepare('SELECT data, updated FROM settings WHERE user_id = ?').bind(user.id).first<{ data: string; updated: number }>()
    const out = { account: { name: user.name, email: user.email }, settings: s && { ...JSON.parse(s.data), updated: new Date(s.updated).toISOString() }, birthdays: (await birthdays(env, user.id)).map(({ id: _, ...b }) => b), starMaps: (await starMaps(env, user.id)).map(({ id: _, ...m }) => m),
      tarotDraws: (await draws(env, user.id, MAX_DRAWS)).map(({ id: _, created, ...d }) => ({ ...d, created: new Date(created).toISOString() })),
      journal: (await env.DB.prepare('SELECT day, text, mood, updated FROM journal WHERE user_id = ? ORDER BY day').bind(user.id).all<Entry & { updated: number }>()).results.map((e) => ({ ...e, updated: new Date(e.updated).toISOString() })),
      aiReadings: await Promise.all((await env.DB.prepare('SELECT id, birth, lang, status, text, created FROM ai_readings WHERE user_id = ? ORDER BY id').bind(user.id).all<Row>()).results.map(async ({ id, ...r }) => ({ ...r, birth: JSON.parse(r.birth), created: new Date(r.created).toISOString(),
        questions: (await env.DB.prepare('SELECT question, status, answer, created FROM ai_questions WHERE reading_id = ? ORDER BY id').bind(id).all<QRow>()).results.map((q) => ({ ...q, created: new Date(q.created).toISOString() })) }))) }
    return new Response(JSON.stringify(out, null, 2), { headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="atlas-of-space-data.json"', 'Cache-Control': 'no-store' } })
  }
  if (path === '/api/me' && method === 'DELETE') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM settings WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM push_subs WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM journal WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM tarot_draws WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM birthdays WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM star_maps WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM ai_questions WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM ai_readings WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM ai_usage WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
    ])
    return json({ ok: true }, 200, { 'Set-Cookie': sidCookie(url.hostname, '', 0) })
  }
  return json({ error: 'not found' }, 404)
}

// ───────────── Google sign-in (authorization code + PKCE) ─────────────
/** One redirect URI per site: the root domain's (so calendar.<domain> signs in through it), or this host on workers.dev. */
const callbackUrl = (host: string) => `https://${cookieDomain(host) || host}/api/auth/callback`.replace('https://localhost', 'http://localhost')

async function login(_req: Request, env: Env, url: URL) {
  const host = url.host, root = cookieDomain(url.hostname)
  if (root && url.hostname !== root) return Response.redirect(`https://${root}/api/auth/login${url.search}`, 302) // sign in on the root domain
  const state = rand(16), verifier = rand(32), ret = safeReturn(url.searchParams.get('return'), url)
  const q = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: callbackUrl(host), response_type: 'code', scope: 'openid email profile',
    state, code_challenge: b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))), code_challenge_method: 'S256', prompt: 'select_account',
  })
  return new Response(null, { status: 302, headers: {
    Location: `https://accounts.google.com/o/oauth2/v2/auth?${q}`,
    'Set-Cookie': `oa=${state}.${verifier}.${b64url(new TextEncoder().encode(ret))}; Path=/api/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
  } })
}

async function callback(req: Request, env: Env, url: URL) {
  const [state, verifier, ret64] = (cookie(req, 'oa') ?? '').split('.')
  const back = (to: string) => new Response(null, { status: 302, headers: [['Location', to], ['Set-Cookie', 'oa=; Path=/api/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=0']] })
  const ret = ret64 ? new TextDecoder().decode(unb64url(ret64)) : '/'
  if (!state || state !== url.searchParams.get('state') || !url.searchParams.get('code')) return back(safeReturn(ret, url)) // cancelled, expired or forged
  const tok = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code: url.searchParams.get('code')!, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: callbackUrl(url.host), grant_type: 'authorization_code', code_verifier: verifier }),
  })
  if (!tok.ok) { console.error('google token', tok.status, await tok.text()); return back(safeReturn(ret, url)) }
  const claims = idClaims((await tok.json() as { id_token: string }).id_token, env.GOOGLE_CLIENT_ID)
  if (!claims) return back(safeReturn(ret, url))
  const now = Date.now()
  const u = await env.DB.prepare(`INSERT INTO users (google_sub, email, name, picture, created) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(google_sub) DO UPDATE SET email = excluded.email, name = excluded.name, picture = excluded.picture RETURNING id`)
    .bind(claims.sub, claims.email, claims.name ?? '', claims.picture ?? '', now).first<{ id: number }>()
  const token = rand(32)
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now), // tidy up while we're here
    env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)').bind(await sha256(token), u!.id, now + SESSION_DAYS * DAY * 1000),
  ])
  const r = back(safeReturn(ret, url))
  r.headers.append('Set-Cookie', sidCookie(url.hostname, token, SESSION_DAYS * DAY))
  return r
}

/** Claims of an id_token fetched directly from Google: right audience and issuer, unexpired, verified email. */
export function idClaims(idToken: string, clientId: string) {
  try {
    const c = JSON.parse(new TextDecoder().decode(unb64url(idToken.split('.')[1]))) as { sub: string; aud: string; iss: string; exp: number; email: string; email_verified: boolean; name?: string; picture?: string }
    const ok = c.aud === clientId && (c.iss === 'https://accounts.google.com' || c.iss === 'accounts.google.com') && c.exp * 1000 > Date.now() && c.email_verified && !!c.sub
    return ok ? c : null
  } catch { return null }
}

const birthdays = async (env: Env, uid: number) =>
  (await env.DB.prepare('SELECT id, name, date, time, place, lat, lon, gender, self FROM birthdays WHERE user_id = ? ORDER BY self DESC, date').bind(uid).all<Birthday>()).results.map((b) => ({ ...b, self: !!b.self }))
/** Saving someone as the account's own profile takes the mark off whoever had it (a no-op otherwise). */
const unself = (env: Env, uid: number, self: boolean) => env.DB.prepare('UPDATE birthdays SET self = 0 WHERE user_id = ? AND self = 1 AND ?').bind(uid, +self)

const starMaps = async (env: Env, uid: number) =>
  (await env.DB.prepare('SELECT id, data FROM star_maps WHERE user_id = ? ORDER BY created').bind(uid).all<{ id: number; data: string }>()).results.map((r) => ({ id: r.id, ...(JSON.parse(r.data) as StarMap) }))

async function currentUser(req: Request, env: Env) {
  const t = cookie(req, 'sid')
  if (!t) return null
  return env.DB.prepare('SELECT u.id, u.email, u.name, u.picture FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires > ?')
    .bind(await sha256(t), Date.now()).first<User>()
}

// ───────────── helpers ─────────────
function fromUs(req: Request, host: string) {
  const o = req.headers.get('Origin')
  if (!o) return false
  const h = new URL(o).hostname, root = cookieDomain(host)
  return h === host || (!!root && (h === root || h.endsWith('.' + root)))
}
function sidCookie(host: string, value: string, maxAge: number) {
  const d = cookieDomain(host)
  return `sid=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}${d ? `; Domain=${d}` : ''}`
}
function cookie(req: Request, name: string) {
  for (const part of (req.headers.get('Cookie') ?? '').split(';')) { const [k, ...v] = part.trim().split('='); if (k === name) return v.join('=') }
  return null
}
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } })
const rand = (n: number) => b64url(crypto.getRandomValues(new Uint8Array(n)))
function b64url(b: Uint8Array) { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
function unb64url(s: string) { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)) }
async function sha256(s: string) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, '0')).join('') }
