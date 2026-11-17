// The reflection journal: one short entry a day, and on request a look back at a month written by the language model
// (the entries are read from the database when the queue gets to it, so the reading row holds only the month).
import { MAX_TOKENS } from './reading.ts'
import { READING_VOICE } from './reading-voice.ts'

type Lang = 'vi' | 'en'
export const MAX_ENTRY = 2000
/** Fewest entries in a month before it can be looked back on. */
export const MIN_ENTRIES = 3
/** Today's date in Vietnam, 'YYYY-MM-DD'. */
export const vnDay = (now = new Date()) => new Date(+now + 7 * 3600e3).toISOString().slice(0, 10)

/** A day that can be written for: a real date from 1900 up to today in Vietnam. */
export function cleanDay(day: unknown, now = new Date()) {
  if (typeof day !== 'string' || !/^(19|20)\d\d-\d\d-\d\d$/.test(day) || isNaN(Date.parse(day)) || new Date(day + 'T00:00:00Z').toISOString().slice(0, 10) !== day) return null
  return day <= vnDay(now) ? day : null
}
/** A month, 'YYYY-MM', not after this one. */
export function cleanMonth(month: unknown, now = new Date()) {
  if (typeof month !== 'string' || !/^(19|20)\d\d-(0[1-9]|1[0-2])$/.test(month)) return null
  return month <= vnDay(now).slice(0, 7) ? month : null
}
/** The text of an entry: trimmed, at most MAX_ENTRY characters, '' to delete it; null if it isn't text. */
export const cleanText = (t: unknown) => (typeof t === 'string' ? t.replace(/\r\n?/g, '\n').trim().slice(0, MAX_ENTRY) : null)

export type Entry = { day: string; text: string; mood?: number | null }
/** A mood, 1–5, or null for none; undefined if it isn't one. */
export const cleanMood = (m: unknown) => (m === null || m === undefined ? null : Number.isInteger(m) && (m as number) >= 1 && (m as number) <= 5 ? m as number : undefined)
export function journalFacts(month: string, entries: Entry[], lang: Lang) {
  const [y, m] = month.split('-').map(Number), L = (en: string, vi: string) => (lang === 'vi' ? vi : en)
  const wd = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: 'UTC' })
  return [`${L('Journal for', 'Nhật ký tháng')} ${m}/${y} · ${entries.length} ${L('entries', 'trang')}`, '', ...entries.map((e) => `### ${wd(e.day)}${e.mood ? ` (${L('mood', 'tâm trạng')} ${e.mood}/5)` : ''}\n${e.text}`)].join('\n')
}
const SYSTEM = {
  vi: `Bạn giúp một người nhìn lại một tháng qua nhật ký họ tự viết trên Atlas Calendar. Bạn nhận các trang nhật ký của tháng, mỗi trang có thứ ngày. Hãy viết một lời nhìn lại ấm áp, cụ thể, như một người bạn đọc kỹ và hiểu họ.

Cách viết:
1. Khoảng 250–350 từ tiếng Việt, xưng "bạn", dùng đúng bốn tiêu đề markdown cấp 2 theo thứ tự: "## Tháng này của bạn", "## Điều bạn đã làm được", "## Điều đáng để ý", "## Cho tháng tới".
2. "Tháng này của bạn": những chủ đề, cảm xúc lặp lại và cách chúng thay đổi qua các tuần; nhắc ngày cụ thể khi có ích.
3. "Điều bạn đã làm được": ghi nhận những gì họ đã cố gắng, dù nhỏ, dựa trên điều họ viết.
4. "Điều đáng để ý": một hai khuôn mẫu (ví dụ điều gì hay làm họ mệt hay vui) nói nhẹ nhàng, như một quan sát chứ không phải phán xét.
5. "Cho tháng tới": một gợi ý nhỏ làm được và một câu hỏi để họ tự suy ngẫm.
6. Chỉ dựa trên điều họ viết: không bịa sự việc, không đoán về người khác trong nhật ký; trích lại lời họ rất ít và ngắn.
7. Không chẩn đoán tâm lý hay bệnh. Nếu nhật ký cho thấy họ đang rất khó khăn, tuyệt vọng hay nghĩ đến việc làm hại bản thân, hãy nói điều đó một cách ân cần ngay đầu bài và khuyên họ tìm đến người thân tin cậy hoặc chuyên gia, đường dây hỗ trợ tâm lý.
8. Không nói về tử vi, tarot hay vận mệnh; đây là lời nhìn lại, không phải tiên đoán.`,
  en: `You help someone look back on a month through the journal they keep on Atlas Calendar. You are given the month's entries, each with its date. Write a warm, specific look back, like a friend who read them closely and understands.

How to write:
1. About 250–350 words of English, addressing them as "you", with exactly four level-2 markdown headings in this order: "## Your month", "## What you did", "## Worth noticing", "## For next month".
2. "Your month": the themes and feelings that come back, and how they change over the weeks; name days when it helps.
3. "What you did": credit what they tried, however small, from what they wrote.
4. "Worth noticing": one or two patterns (what tends to tire or lift them), gently, as an observation, not a judgement.
5. "For next month": one small thing they could do and one question to reflect on.
6. Only from what they wrote: no invented events, no guesses about other people in it; quote them rarely and briefly.
7. No psychological or medical diagnosis. If the entries show they are struggling badly, hopeless or thinking of harming themselves, say so with care at the very start and encourage them to reach out to someone they trust or a professional or a support line.
8. No astrology, tarot or fate; this is a look back, not a prediction.`,
}
export const journalRequest = (month: string, entries: Entry[], lang: Lang, model: string) => ({
  model, messages: [{ role: 'system', content: `${SYSTEM[lang]}\n\n${READING_VOICE[lang]}` }, { role: 'user', content: journalFacts(month, entries, lang) }], max_tokens: MAX_TOKENS, reasoning_effort: 'low',
})
