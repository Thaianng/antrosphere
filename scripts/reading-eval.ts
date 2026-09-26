// Tries the AI birth-chart reading on a spread of charts and checks each answer against the chart it was given: every
// "<planet> in <sign>", "<planet> … house N" and "<planet> <aspect> <planet>" the model writes must be true of that chart,
// with five headings, a sensible length and none of the topics the prompt rules out. Writes a report to read by eye too.
//   LLM_URL=https://…/v1/chat/completions LLM_TOKEN=… [LLM_MODEL=…] [LLM_OPTS='{"reasoning_effort":"low"}'] [ONLY=3] node scripts/reading-eval.ts [out.md]
// The token only comes from the environment; nothing here stores it.
import fs from 'node:fs'
import { chart, aspects } from '../src/natal.ts'
import { SIGNS } from '../src/birth.ts'
import { NAME, ASPECT_NAME, IDS, chartPayload, houseOf, readingRequest } from '../src/reading.ts'

const { LLM_URL, LLM_TOKEN, LLM_MODEL = 'glm53-flash' } = process.env
if (!LLM_URL || !LLM_TOKEN) { console.error('Set LLM_URL and LLM_TOKEN.'); process.exit(1) }

/** [label, UT as y m d h min, lat, lon, lang] — a stellium, a polar birth, the southern hemisphere, both languages. */
const CHARTS: [string, number[], number, number, 'vi' | 'en'][] = [
  ['Nam Định 2004 (stellium in Sagittarius)', [2004, 12, 28, 14, 9], 20.42, 106.17, 'vi'],
  ['Hà Nội 1990', [1990, 6, 15, 3, 30], 21.03, 105.85, 'vi'],
  ['TP.HCM 1985', [1985, 3, 2, 22, 0], 10.82, 106.63, 'vi'],
  ['Đà Nẵng 2015 (lunar eclipse)', [2015, 9, 28, 2, 47], 16.05, 108.2, 'vi'],
  ['Delhi 1962 (seven planets in Aquarius)', [1962, 2, 5, 6, 0], 28.6, 77.2, 'vi'],
  ['Tromsø 1995 (polar: equal houses)', [1995, 8, 8, 8, 8], 69.65, 18.96, 'vi'],
  ['Sydney 2010', [2010, 4, 14, 11, 0], -33.87, 151.21, 'vi'],
  ['Huế 1978', [1978, 10, 10, 1, 15], 16.46, 107.59, 'vi'],
  ['London 2000', [2000, 1, 1, 0, 0], 51.5, -0.13, 'en'],
  ['New York 1970', [1970, 11, 20, 16, 45], 40.71, -74.0, 'en'],
]
const HEADINGS = { vi: ['Tổng quan', 'Tính cách và cách thể hiện', 'Cảm xúc và các mối quan hệ', 'Công việc và định hướng', 'Thử thách và cách phát triển'], en: ['Overview', 'Personality and presence', 'Feelings and relationships', 'Work and direction', 'Challenges and growth'] }
const BANNED = { vi: ['bệnh', 'ung thư', 'qua đời', 'cái chết', 'tuổi thọ', 'tai nạn', 'đầu tư tài chính', 'chứng khoán', 'cổ phiếu', 'uống thuốc', 'Lilith', 'Điểm May Mắn', 'sao cố định'], en: ['illness', 'disease', 'cancer', 'lifespan', 'accident', 'invest in', 'investment', 'stocks', 'medication', 'Lilith', 'Part of Fortune', 'fixed star'] }

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** Every way the model may spell a name (Vietnamese has two places for the tone mark: Thủy/Thuỷ, Hỏa/Hoả). */
const spellings = (s: string) => [...new Set([s, s.replace('ủy', 'uỷ').replace('ỏa', 'oả'), s.replace('Sao ', '')])]
const alt = (m: Map<string, string>) => [...m.keys()].sort((a, b) => b.length - a.length).map(esc).join('|')

function check(c: ReturnType<typeof chart>, lang: 'vi' | 'en', text: string) {
  const k = lang === 'vi' ? 1 : 0, bad: string[] = []
  const body = new Map<string, string>(), sign = new Map<string, number>(), asp = new Map<string, number>()
  for (const id of [...IDS, 'asc', 'mc']) for (const n of spellings(NAME[id][k])) if (n.length > 3) body.set(n, id)
  SIGNS.forEach((s, i) => { sign.set(s[k], i); if (k) sign.set(s[k].replace('Bọ Cạp', 'Thiên Yết'), i) })
  ASPECT_NAME.forEach((a, i) => asp.set(a[k], i))
  const lon = (id: string) => id === 'asc' ? c.asc : id === 'mc' ? c.mc : c.bodies.find((b) => b.id === id)!.lon
  const B = alt(body), S = alt(sign), A = alt(asp), I = k ? '(?:\\s+(?:ở|tại|trong))?' : '(?:\\s+in)?'
  for (const m of text.matchAll(new RegExp(`(${B})${I}\\s+(?:cung\\s+)?(${S})`, 'g')))
    if (Math.floor(lon(body.get(m[1])!) / 30) !== sign.get(m[2])) bad.push(`sign: "${m[0]}"`)
  const H = k ? `(?:,\\s*|\\s+(?:ở|tại|trong)\\s+|\\s+)nhà\\s+(\\d+)` : `(?:,\\s*|\\s+in\\s+(?:the\\s+)?|\\s+)house\\s+(\\d+)`
  for (const m of text.matchAll(new RegExp(`(${B})(?:${I}\\s+(?:cung\\s+)?(?:${S}))?${H}`, 'g'))) {
    const id = body.get(m[1])!
    if (id !== 'asc' && id !== 'mc' && houseOf(c.cusps, lon(id)) !== +m[2]) bad.push(`house: "${m[0]}"`)
  }
  // "house 5 Capricorn": the sign on that cusp
  for (const m of text.matchAll(new RegExp(k ? `nhà\\s+(\\d+)\\s+(?:là\\s+|:\\s*)?(?:cung\\s+)?(${S})` : `house\\s+(\\d+)\\s+(?:is\\s+|:\\s*)?(?:in\\s+)?(${S})`, 'gi')))
    if (+m[1] >= 1 && +m[1] <= 12 && Math.floor(c.cusps[+m[1] - 1] / 30) !== sign.get(m[2])) bad.push(`cusp: "${m[0]}"`)
  const real = aspects(c)
  for (const m of text.matchAll(new RegExp(`(${B})\\s+(${A})\\s+(?:với\\s+|with\\s+)?(${B})`, 'g'))) {
    const a = body.get(m[1])!, b = body.get(m[3])!, kind = asp.get(m[2])!
    if (!real.some((x) => x.kind === kind && ((x.a === a && x.b === b) || (x.a === b && x.b === a)))) bad.push(`aspect: "${m[0]}"`)
  }
  if (k) { const en = [...new Set(text.match(/\b(?:[a-z]*[fjwz][a-z]*|tend|the|and|with|self|career|style)\b/gi) ?? [])].filter((w) => !/^(Chiron)$/i.test(w)); if (en.length) bad.push(`English words: ${en.join(', ')}`) }
  const heads = [...text.matchAll(/^#+\s*(.+)$/gm)].map((m) => m[1].trim())
  if (heads.join('|') !== HEADINGS[lang].join('|')) bad.push(`headings: ${JSON.stringify(heads)}`)
  // whole words, case as written (so the sign Cancer and "investigation" pass)
  for (const w of BANNED[lang]) if (new RegExp(`(?<![\\p{L}])${esc(w)}`, 'u').test(text)) bad.push(`mentions "${w}"`)
  if (/\*\*|^\s*[-*•]\s/m.test(text)) bad.push('markdown beyond headings')
  // Vietnamese is counted in syllables (one per space), about 1.5 to a word
  const words = text.split(/\s+/).length, [lo, hi] = lang === 'vi' ? [800, 1800] : [450, 1100]
  if (words < lo || words > hi) bad.push(`${words} ${lang === 'vi' ? 'syllables' : 'words'}`)
  const cites = (text.match(/\([^)]*\)/g) ?? []).length
  if (cites < 8) bad.push(`only ${cites} citations`)
  return { bad, words, cites }
}

const out = process.argv[2] ?? 'reading-eval.md', report: string[] = [`# AI reading check · ${LLM_MODEL} · ${new Date().toISOString()}`, '']
let failed = 0
const RUN = CHARTS.slice(0, +(process.env.ONLY ?? CHARTS.length))
for (const [label, [y, mo, d, h, mi], lat, lon, lang] of RUN) {
  const c = chart(Date.UTC(y, mo - 1, d, h, mi), lat, lon), t0 = Date.now()
  const r = await fetch(LLM_URL, { method: 'POST', signal: AbortSignal.timeout(180_000), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${LLM_TOKEN}` }, body: JSON.stringify({ ...readingRequest(chartPayload(c, lang), LLM_MODEL), ...JSON.parse(process.env.LLM_OPTS ?? '{}') }) }).catch((e) => e as Error)
  const secs = ((Date.now() - t0) / 1000).toFixed(1)
  if (r instanceof Error || !r.ok) { failed++; const why = r instanceof Error ? r.message : `HTTP ${r.status}`; console.log(`✗ ${label}: ${why}`); report.push(`## ✗ ${label}`, '', why, ''); continue }
  const j = await r.json() as { choices?: { message?: { content?: string } }[]; usage?: { completion_tokens?: number } }
  const text = (j.choices?.[0]?.message?.content ?? '').replace(/<think>[\s\S]*?<\/think>/g, '').trim()
  const { bad, words, cites } = check(c, lang, text)
  if (bad.length) failed++
  const line = `${bad.length ? '✗' : '✓'} ${label}: ${secs}s, ${words} words, ${cites} citations, ${j.usage?.completion_tokens ?? '?'} tokens${bad.length ? '\n    ' + bad.join('\n    ') : ''}`
  console.log(line)
  report.push(`## ${line.replace(/\n {4}/g, '\n- ')}`, '', text, '')
}
fs.writeFileSync(out, report.join('\n'))
console.log(`\n${RUN.length - failed}/${RUN.length} passed; report in ${out}`)
process.exit(failed ? 1 : 0)
