// The atlas's server side: static files as before, plus a small API under /api for Google sign-in and synced settings.
// Sessions are random tokens kept only as SHA-256 hashes in D1; the cookie is scoped to the root domain so the sky
// calendar at calendar.<domain> shares the sign-in. Google's id_token comes straight from its token endpoint over TLS with our
// client secret, so its claims are trusted without checking the signature (as Google's OpenID docs allow).

interface Stmt { bind(...v: unknown[]): Stmt; first<T = Record<string, unknown>>(): Promise<T | null>; all<T = Record<string, unknown>>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
export interface Env {
  DB: { prepare(sql: string): Stmt; batch(s: Stmt[]): Promise<unknown> }
  ASSETS: { fetch(r: Request): Promise<Response> }
  GOOGLE_CLIENT_ID: string
  GOOGLE_CLIENT_SECRET: string
  /** The language model for birth-chart readings (OpenAI-style chat completions); unset = the feature is off. Secrets. */
  LLM_URL?: string
  LLM_TOKEN?: string
  LLM_MODEL?: string
}
type User = { id: number; email: string; name: string; picture: string }

const DAY = 86400
const SESSION_DAYS = 30
const MAX_SETTINGS = 32 * 1024
const MAX_BIRTHDAYS = 50
type Birthday = { id: number; name: string; date: string; time: string | null; place: string | null; lat: number | null; lon: number | null }
/** A birthday from the client: a name, a real date (1800–2199), an optional HH:MM and an optional birthplace with its coordinates; null if anything is off. */
export function cleanBirthday(b: unknown): Omit<Birthday, 'id'> | null {
  const { name, date, time, place, lat, lon } = (b ?? {}) as Record<string, unknown>
  if (typeof name !== 'string' || !name.trim() || name.length > 60 || typeof date !== 'string' || !/^(18|19|20|21)\d\d-\d\d-\d\d$/.test(date)) return null
  const d = new Date(date + 'T00:00:00Z')
  if (isNaN(+d) || d.toISOString().slice(0, 10) !== date) return null // 2026-02-30 and the like
  if (time != null && time !== '' && (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) return null
  const where = place != null && place !== ''
  if (where && (typeof place !== 'string' || place.length > 100 || typeof lat !== 'number' || typeof lon !== 'number' || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180))) return null
  return { name: name.trim(), date, time: time ? (time as string) : null, place: where ? (place as string).trim() : null, lat: where ? (lat as number) : null, lon: where ? (lon as number) : null }
}

const MAX_STAR_MAPS = 50
const READINGS_PER_DAY = 5
const CHART_IDS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'node', 'chiron']
const CHART_NAMES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'North Node', 'Chiron']
const ASPECT_NAMES = ['conjunction', 'sextile', 'square', 'trine', 'opposition']
type ChartIn = { lang: 'vi' | 'en'; bodies: [string, number, number, boolean][]; asc: number; mc: number; aspects: [string, string, number, number][] }
const deg = (x: unknown) => typeof x === 'number' && x >= 0 && x < 360

/** A birth chart as the page sends it for an AI reading: positions only (no name, date or place), checked field by field
 *  so the prompt is built from numbers we trust and the model can't be used for anything else. */
export function cleanChart(c: unknown): ChartIn | null {
  const o = c as ChartIn
  if (!o || (o.lang !== 'vi' && o.lang !== 'en') || !deg(o.asc) || !deg(o.mc) || !Array.isArray(o.bodies) || !Array.isArray(o.aspects)) return null
  if (o.bodies.length !== CHART_IDS.length || o.aspects.length > 60) return null
  const ok = o.bodies.every((b, i) => Array.isArray(b) && b[0] === CHART_IDS[i] && deg(b[1]) && Number.isInteger(b[2]) && b[2] >= 1 && b[2] <= 12 && typeof b[3] === 'boolean')
    && o.aspects.every((a) => Array.isArray(a) && [...CHART_IDS, 'asc', 'mc'].includes(a[0]) && [...CHART_IDS, 'asc', 'mc'].includes(a[1]) && Number.isInteger(a[2]) && a[2] >= 0 && a[2] <= 4 && typeof a[3] === 'number' && Math.abs(a[3]) <= 10)
  return ok ? { lang: o.lang, bodies: o.bodies.map((b) => [b[0], b[1], b[2], b[3]]), asc: o.asc, mc: o.mc, aspects: o.aspects.map((a) => [a[0], a[1], a[2], a[3]]) } : null
}
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']
const at = (l: number) => `${Math.floor(l % 30)}° ${SIGNS[Math.floor(l / 30)]}`
const nameOf = (id: string) => id === 'asc' ? 'Ascendant' : id === 'mc' ? 'Midheaven' : CHART_NAMES[CHART_IDS.indexOf(id)]
export function readingPrompt(c: ChartIn) {
  const facts = [
    `Ascendant: ${at(c.asc)}`, `Midheaven: ${at(c.mc)}`,
    ...c.bodies.map(([id, l, h, r]) => `${nameOf(id)}: ${at(l)}, house ${h}${r ? ', retrograde' : ''}`),
    'Aspects:', ...c.aspects.map(([a, b, k, orb]) => `${nameOf(a)} ${ASPECT_NAMES[k]} ${nameOf(b)} (orb ${Math.abs(orb).toFixed(1)}°)`),
  ].join('\n')
  const system = c.lang === 'vi'
    ? 'Bạn là một nhà chiêm tinh viết cho Atlas Calendar. Chỉ dựa vào lá số dưới đây (hoàng đạo nhiệt đới, nhà Placidus), viết một bài luận giải tính cách bằng tiếng Việt, khoảng 600–800 từ, giọng ấm áp và cụ thể, kết nối các yếu tố với nhau thay vì liệt kê từng cái. Chia 5 phần, mỗi tiêu đề một dòng bắt đầu bằng "## ": Tổng quan; Tính cách và cách thể hiện; Cảm xúc và các mối quan hệ; Công việc và định hướng; Thử thách và cách phát triển. Không dùng markdown nào khác (không in đậm, không gạch đầu dòng). Không đoán sự kiện cụ thể, bệnh tật hay tuổi thọ, không khuyên về y tế, pháp lý hay tài chính. Không cần nhắc rằng chiêm tinh không phải khoa học: trang đã ghi chú.'
    : 'You are an astrologer writing for Atlas Calendar. Using only the chart below (tropical zodiac, Placidus houses), write a personality reading in English of about 600–800 words, warm and specific, weaving the placements together rather than listing them. Five parts, each heading on its own line starting with "## ": Overview; Personality and presence; Feelings and relationships; Work and direction; Challenges and growth. No other markdown (no bold, no bullet points). Do not predict specific events, illness or lifespan, and give no medical, legal or financial advice. No need to say astrology is not science: the page already does.'
  return [{ role: 'system', content: system }, { role: 'user', content: facts }]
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

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url)
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req)
    try { return await api(req, env, url) } catch (e) { console.error(e); return json({ error: 'server' }, 500) }
  },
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

  if (path === '/api/auth/login' && method === 'GET') return login(req, env, url)
  if (path === '/api/auth/callback' && method === 'GET') return callback(req, env, url)
  if (path === '/api/auth/logout' && method === 'POST') {
    const t = cookie(req, 'sid')
    if (t) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(t)).run()
    return json({ ok: true }, 200, { 'Set-Cookie': sidCookie(url.hostname, '', 0) })
  }

  const user = await currentUser(req, env)
  if (path === '/api/me' && method === 'GET') return json({ user: user && { name: user.name, email: user.email, picture: user.picture } })
  if (!user) return json({ error: 'signed out' }, 401)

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
  // birthdays saved on the sky calendar
  if (path === '/api/birthdays' && method === 'GET') return json({ birthdays: await birthdays(env, user.id) })
  if (path === '/api/birthdays' && method === 'POST') {
    const b = cleanBirthday(await req.json().catch(() => null))
    if (!b) return json({ error: 'bad birthday' }, 400)
    const n = await env.DB.prepare('SELECT count(*) AS n FROM birthdays WHERE user_id = ?').bind(user.id).first<{ n: number }>()
    if (n!.n >= MAX_BIRTHDAYS) return json({ error: 'too many' }, 409)
    const row = await env.DB.prepare('INSERT INTO birthdays (user_id, name, date, time, place, lat, lon, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id').bind(user.id, b.name, b.date, b.time, b.place, b.lat, b.lon, Date.now()).first<{ id: number }>()
    return json({ birthday: { id: row!.id, ...b } })
  }
  const bm = path.match(/^\/api\/birthdays\/(\d+)$/)
  if (bm && method === 'PUT') {
    const b = cleanBirthday(await req.json().catch(() => null))
    if (!b) return json({ error: 'bad birthday' }, 400)
    await env.DB.prepare('UPDATE birthdays SET name = ?, date = ?, time = ?, place = ?, lat = ?, lon = ? WHERE id = ? AND user_id = ?').bind(b.name, b.date, b.time, b.place, b.lat, b.lon, +bm[1], user.id).run()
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
  if (path === '/api/reading' && method === 'POST') {
    if (!env.LLM_URL || !env.LLM_TOKEN) return json({ error: 'off' }, 503)
    const c = cleanChart(await req.json().catch(() => null))
    if (!c) return json({ error: 'bad chart' }, 400)
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM ai_readings WHERE user_id = ? AND at > ?').bind(user.id, Date.now() - DAY * 1000).first<{ n: number }>()
    if (n!.n >= READINGS_PER_DAY) return json({ error: 'limit', limit: READINGS_PER_DAY }, 429)
    const r = await fetch(env.LLM_URL, {
      method: 'POST', signal: AbortSignal.timeout(100_000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.LLM_TOKEN}` },
      body: JSON.stringify({ model: env.LLM_MODEL || 'glm53-flash', messages: readingPrompt(c), max_tokens: 4000, temperature: 0.8 }),
    }).catch((e) => { console.error('llm', e); return null })
    if (!r?.ok) { console.error('llm', r?.status, await r?.text().catch(() => '')); return json({ error: 'model' }, 502) }
    const text = ((await r.json() as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content ?? '').replace(/<think>[\s\S]*?<\/think>/g, '').trim()
    if (!text) return json({ error: 'model' }, 502)
    await env.DB.prepare('INSERT INTO ai_readings (user_id, at) VALUES (?, ?)').bind(user.id, Date.now()).run()
    return json({ text, left: READINGS_PER_DAY - n!.n - 1 })
  }
  if (path === '/api/export' && method === 'GET') {
    const s = await env.DB.prepare('SELECT data, updated FROM settings WHERE user_id = ?').bind(user.id).first<{ data: string; updated: number }>()
    const out = { account: { name: user.name, email: user.email }, settings: s && { ...JSON.parse(s.data), updated: new Date(s.updated).toISOString() }, birthdays: (await birthdays(env, user.id)).map(({ id: _, ...b }) => b), starMaps: (await starMaps(env, user.id)).map(({ id: _, ...m }) => m) }
    return new Response(JSON.stringify(out, null, 2), { headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="atlas-of-space-data.json"', 'Cache-Control': 'no-store' } })
  }
  if (path === '/api/me' && method === 'DELETE') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM settings WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM birthdays WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM star_maps WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM ai_readings WHERE user_id = ?').bind(user.id),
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
  (await env.DB.prepare('SELECT id, name, date, time, place, lat, lon FROM birthdays WHERE user_id = ? ORDER BY date').bind(uid).all<Birthday>()).results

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
