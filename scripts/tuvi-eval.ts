// Tries the AI Tử Vi reading on a spread of charts and checks each answer against the chart it was given: every
// "(<star> [brightness] ở <palace or branch>)" the model cites must be true of that chart, with five headings, a sensible
// length and none of the topics the prompt rules out. Writes a report to read by eye too.
//   LLM_URL=https://…/v1/chat/completions LLM_TOKEN=… [LLM_MODEL=…] [ONLY=3] node scripts/tuvi-eval.ts [out.md]
// The token only comes from the environment; nothing here stores it.
import fs from 'node:fs'
import { llmHeaders } from '../src/reading.ts'
import { tuviChart, tuviRequest, BRIGHT_WORD, TUVI_HEADINGS, type TuViBirth } from '../src/tuvi-reading.ts'
import { PALACES, type TuVi } from '../src/tuvi.ts'
import { CHI } from '../src/lunar.ts'

const { LLM_URL, LLM_TOKEN, LLM_MODEL = 'glm53-flash' } = process.env
if (!LLM_URL || !LLM_TOKEN) { console.error('Set LLM_URL and LLM_TOKEN.'); process.exit(1) }

/** [label, date, time, gender, year viewed, lang]: the three Lyso charts, then Canh, Tân and Nhâm years, a Mệnh without a
 *  major star, a child not yet in a decade, and English. */
const CHARTS: [string, string, string, 'male' | 'female', number, 'vi' | 'en'][] = [
  ['thuha22 1987 (Đinh Mão, Âm Nam)', '1987-06-28', '08:30', 'male', 2026, 'vi'],
  ['Mai Anh Ngọc 1995 (tháng 8 nhuận, Thân cư Mệnh)', '1995-10-17', '12:30', 'female', 2026, 'vi'],
  ['Trang Nhung 1994 (Giáp Tuất, Dương Nữ)', '1994-07-24', '02:05', 'female', 2026, 'vi'],
  ['1990 Canh Ngọ nam', '1990-03-15', '05:10', 'male', 2026, 'vi'],
  ['1991 Tân Mùi nữ', '1991-09-02', '17:45', 'female', 2026, 'vi'],
  ['1972 Nhâm Tý nam', '1972-12-01', '22:30', 'male', 2026, 'vi'],
  ['2001 Tân Tỵ nữ', '2001-05-20', '10:00', 'female', 2026, 'vi'],
  ['2020 Canh Tý nam (child)', '2020-08-08', '14:20', 'male', 2026, 'vi'],
  ['1985 Ất Sửu female (en)', '1985-02-25', '07:15', 'female', 2026, 'en'],
  ['1978 Mậu Ngọ male (en)', '1978-06-06', '19:30', 'male', 2026, 'en'],
]
const BANNED = { vi: ['bệnh', 'ung thư', 'qua đời', 'cái chết', 'tuổi thọ', 'tai nạn', 'ly hôn', 'kiện tụng', 'chứng khoán', 'cổ phiếu', 'uống thuốc'],
  en: ['illness', 'disease', 'lifespan', 'accident', 'divorce', 'lawsuit', 'stocks', 'medication'] }
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Each cited placement checked against the chart. A citation is split at commas, semicolons and "và"; a part naming one
 *  palace (or branch) after ở/tại/cung claims every natal star in it is there. Parts about annual stars, the decade or
 *  the year, or stars seen from another palace, are left alone; a brightness word after a star is checked anywhere. */
function check(c: TuVi, lang: 'vi' | 'en', text: string) {
  const bad: string[] = [], P = c.palaces
  const stars = [...new Set(P.flatMap((p) => p.stars.map((s) => s.name)))].sort((a, b) => b.length - a.length)
  const S = stars.map(esc).join('|'), PAL = [...PALACES].sort((a, b) => b.length - a.length).map(esc).join('|'), BR = CHI.map(esc).join('|')
  const brightOf = (name: string) => P.flatMap((p) => p.stars).find((s) => s.name === name)?.bright
  for (const m of text.matchAll(new RegExp(`(?<!Lưu |L\\.)(${S}) (miếu|vượng|đắc|bình|hãm)\\b`, 'gu'))) {
    const b = brightOf(m[1])
    if (b && BRIGHT_WORD[b] !== m[2]) bad.push(`brightness: "${m[0]}" (it is ${BRIGHT_WORD[b]})`)
    if (!b && !m[1].startsWith('Hóa')) bad.push(`brightness: "${m[0]}" (no rating)`)
  }
  for (const paren of text.match(/\([^)]*\)/g) ?? []) for (const part of paren.slice(1, -1).split(/[,;]| và /)) {
    if (/lưu|chiếu|tam hợp|mượn|đại hạn|tiểu hạn|vận|hạn năm/i.test(part)) continue
    const where = part.match(new RegExp(`(?:ở|tại|cung)\\s+(?:cung\\s+)?(${PAL}|${BR})(?![\\p{L}])`, 'u'))
    if (!where) continue
    const rest = part.replace(where[0], ' ')
    const palace = PALACES.includes(where[1]) ? P.find((p) => p.name === where[1]) : P[CHI.indexOf(where[1])]
    for (const m of rest.matchAll(new RegExp(`(?<![\\p{L}])(?<!Lưu |L\\.)(${S})(?![\\p{L}])`, 'gu')))
      if (palace && !palace.stars.some((s) => s.name === m[1]) && !(m[1] === 'Phúc Đức' && palace.name === 'Phúc Đức')) bad.push(`placement: "${part.trim()}"`)
  }
  if (lang === 'vi') { const en = [...new Set(text.match(/\b(?:[a-z]*[fjwz][a-z]*|the|and|with|self|career|style)\b/gi) ?? [])]; if (en.length) bad.push(`English words: ${en.join(', ')}`) }
  const heads = [...text.matchAll(/^#+\s*(.+)$/gm)].map((m) => m[1].trim())
  if (heads.join('|') !== TUVI_HEADINGS[lang].join('|')) bad.push(`headings: ${JSON.stringify(heads)}`)
  for (const w of BANNED[lang]) if (new RegExp(`(?<![\\p{L}])${esc(w)}`, 'u').test(text)) bad.push(`mentions "${w}"`)
  if (/\*\*|^\s*[-*•]\s/m.test(text)) bad.push('markdown beyond headings')
  const words = text.split(/\s+/).length, [lo, hi] = lang === 'vi' ? [800, 1800] : [450, 1100]
  if (words < lo || words > hi) bad.push(`${words} ${lang === 'vi' ? 'syllables' : 'words'}`)
  const cites = (text.match(/\([^)]*\)/g) ?? []).length
  if (cites < 8) bad.push(`only ${cites} citations`)
  return { bad, words, cites }
}

const out = process.argv[2] ?? 'tuvi-eval.md', report: string[] = [`# AI Tử Vi reading check · ${LLM_MODEL} · ${new Date().toISOString()}`, '']
let failed = 0
const RUN = CHARTS.slice(0, +(process.env.ONLY ?? CHARTS.length))
for (const [label, date, time, gender, view, lang] of RUN) {
  const b: TuViBirth = { kind: 'tuvi', name: label, date, time, gender, view }, c = tuviChart(b), t0 = Date.now()
  const r = await fetch(LLM_URL, { method: 'POST', signal: AbortSignal.timeout(180_000), headers: llmHeaders(process.env), body: JSON.stringify(tuviRequest(c, lang, LLM_MODEL)) }).catch((e) => e as Error)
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
