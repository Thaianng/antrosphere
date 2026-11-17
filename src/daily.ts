// The morning note sent as a push notification (and read by the service worker when the push arrives): today's solar and
// lunar date, whether the day is hoàng đạo and its Trực, how it meets the person's year, the saved birthdays that fall on
// it (solar or lunar), and their card of the day, the same one "Your day" shows.
import { toLunar, yearName, CHI } from './lunar.ts'
import { almanac, SPIRITS, TRUC, birthBranch, meet, hourSpan } from './almanac.ts'
import { lifePath, personalYear, personalMonth, reduce } from './numerology.ts'
import { MAX_TOKENS } from './reading.ts'
import { READING_VOICE } from './reading-voice.ts'
import { DECK, cardOfDay, drawnName } from './tarot.ts'

type Lang = 'vi' | 'en'
type Person = { name: string; date: string; self?: boolean }

/** `nudge`: yesterday has no journal page, so the note asks for a few lines. */
export function dailyNote(people: Person[], lang: Lang, now = new Date(), nudge = false) {
  const L = (en: string, vi: string) => (lang === 'vi' ? vi : en)
  const v = new Date(+now + 7 * 3600e3), y = v.getUTCFullYear(), m = v.getUTCMonth() + 1, d = v.getUTCDate()
  const l = toLunar(d, m, y), a = almanac(y, m, d), me = people.find((p) => p.self)
  const lunar = `${l.day}/${l.month}${l.leap ? L(' leap', ' nhuận') : ''}`
  const special = l.day === 1 ? L(' · first of the lunar month', ' · mùng 1') : l.day === 15 ? L(' · full moon day', ' · ngày rằm') : ''
  const body: string[] = [`${a.good ? L('Auspicious day', 'Ngày Hoàng đạo') : L('Inauspicious day', 'Ngày Hắc đạo')} (${SPIRITS[a.spirit].name[lang === 'vi' ? 0 : 1]}), ${L('Trực', 'Trực')} ${TRUC[a.truc].name[0]}.`]
  if (me) {
    const rel = meet(birthBranch(me.date), a.dayBranch)
    body.push({ clash: L('It clashes with your year: go gently today.', 'Ngày xung tuổi bạn: nên nhẹ nhàng, tránh việc lớn.'), trine: L('In harmony with your year.', 'Ngày tam hợp với tuổi bạn.'), pair: L('It pairs with your year.', 'Ngày lục hợp với tuổi bạn.'), same: '', none: '' }[rel])
  }
  // birthdays today, solar or lunar (a lunar one only when the lunar month isn't a leap month)
  const bdays = people.flatMap((p) => {
    const [py, pm, pd] = p.date.split('-').map(Number), pl = toLunar(pd, pm, py), who = p.self ? L('your', 'của bạn') : p.name, out: string[] = []
    if (m === pm && d === pd && y > py) out.push(p.self ? L('Happy birthday!', 'Chúc mừng sinh nhật bạn!') : L(`${p.name}'s birthday`, `Sinh nhật ${p.name}`))
    if (!l.leap && l.day === pl.day && l.month === pl.month && l.year > pl.year) out.push(L(`${p.self ? 'Your' : `${p.name}'s`} lunar birthday`, `Sinh nhật âm lịch ${who}`))
    return out
  })
  body.push(...bdays)
  const [id, rev] = cardOfDay(`${y}-${m}-${d}`, me?.date ?? '')
  body.push(`${L('Card of the day', 'Lá bài hôm nay')}: ${drawnName([id, rev], lang)}. ${(rev ? DECK[id].rev : DECK[id].up)[lang === 'vi' ? 1 : 0]}`)
  if (nudge) body.push(L('No journal page yesterday: a few lines tonight?', 'Hôm qua bạn chưa viết nhật ký, tối nay ghi vài dòng nhé?'))
  return {
    title: `${L('Today', 'Hôm nay')} ${d}/${m} · ${lunar} ${L('lunar', 'âm lịch')}, ${L('year', 'năm')} ${yearName(l.year)}${special}`,
    body: body.filter(Boolean).join('\n'),
    url: '/cua-toi#me-today',
  }
}

/** The AI reading for today in "Your day": one a day per person, short, from the day's almanac, their age, their card of
 *  the day and their personal numbers. `day` is the Vietnamese date it is for (the server's), `date` the birth date or ''. */
export type DailyBirth = { kind: 'daily'; name: string; date: string; time: string; day: string }
export function cleanDaily(o: Record<string, unknown>, now = new Date()): DailyBirth | null {
  const date = o.date ?? ''
  if (typeof date !== 'string' || (date && !/^(19|20)\d\d-\d\d-\d\d$/.test(date))) return null
  if (date && (isNaN(Date.parse(date)) || new Date(date + 'T00:00:00Z').toISOString().slice(0, 10) !== date)) return null
  return { kind: 'daily', name: 'Hôm nay', date, time: '', day: new Date(+now + 7 * 3600e3).toISOString().slice(0, 10) }
}
export function dailyFacts(b: Pick<DailyBirth, 'date' | 'day'>, lang: Lang) {
  const L = (en: string, vi: string) => (lang === 'vi' ? vi : en), k = lang === 'vi' ? 0 : 1
  const [y, m, d] = b.day.split('-').map(Number), l = toLunar(d, m, y), a = almanac(y, m, d), t = TRUC[a.truc]
  const [id, rev] = cardOfDay(`${y}-${m}-${d}`, b.date)
  const lines = [
    `${L('Today', 'Hôm nay')}: ${b.day} (${L('lunar', 'âm lịch')} ${l.day}/${l.month}${l.leap ? L(' leap', ' nhuận') : ''}, ${L('year', 'năm')} ${yearName(l.year)})`,
    `- ${a.good ? L('Auspicious day', 'Ngày Hoàng đạo') : L('Inauspicious day', 'Ngày Hắc đạo')} (${SPIRITS[a.spirit].name[k]}); ${L('Trực', 'Trực')} ${t.name[0]}: ${t.note[k]}`,
    `- ${L('Good hours', 'Giờ hoàng đạo')}: ${a.goodHours.map((h) => `${CHI[h]} ${hourSpan(h)}`).join(', ')}`,
    ...(a.tamNuong || a.nguyetKy ? [`- ${[a.tamNuong && 'Tam Nương', a.nguyetKy && 'Nguyệt Kỵ'].filter(Boolean).join(', ')} (${L('folk days to avoid starting big things', 'ngày kiêng khởi sự việc lớn theo dân gian')})`] : []),
    `- ${L('Card of the day', 'Lá bài hôm nay')}: ${drawnName([id, rev], lang)}; ${L('general meaning', 'nghĩa chung')}: ${(rev ? DECK[id].rev : DECK[id].up)[k ? 0 : 1]}`,
  ]
  if (b.date) {
    const rel = meet(birthBranch(b.date), a.dayBranch), [by, bm, bd] = b.date.split('-').map(Number), pd = reduce(personalMonth(b.date, y, m) + reduce(d, []), [])
    lines.push(`- ${L('Born', 'Sinh')} ${b.date}, ${L('year of', 'tuổi')} ${yearName(toLunar(bd, bm, by).year)}; ${L('the day and their year', 'ngày với tuổi')}: ${{ clash: L('clash (lục xung)', 'xung (lục xung)'), trine: L('three harmony (tam hợp)', 'tam hợp'), pair: L('six harmony (lục hợp)', 'lục hợp'), same: L('the same branch', 'cùng chi'), none: L('neither', 'không xung không hợp') }[rel]}`,
      `- ${L('Numerology', 'Thần số học')}: ${L('life path', 'số chủ đạo')} ${lifePath(b.date)}, ${L('personal year', 'năm cá nhân')} ${personalYear(b.date, y)}, ${L('personal month', 'tháng cá nhân')} ${personalMonth(b.date, y, m)}, ${L('personal day', 'ngày cá nhân')} ${pd}`)
  } else lines.push(L('- No birth date given: read the day and the card only.', '- Không có ngày sinh: chỉ đọc ngày và lá bài.'))
  return lines.join('\n')
}
const DAILY_SYSTEM = {
  vi: `Bạn viết lời đọc ngắn cho "Hôm nay của bạn" trên Atlas Calendar: một người mở lịch buổi sáng và muốn biết hôm nay nên sống thế nào. Bạn nhận dữ kiện đã tính sẵn: ngày âm, hoàng đạo hay hắc đạo, Trực, giờ tốt, lá bài hôm nay, và nếu có thì tuổi của họ với ngày này và các chỉ số thần số học.

Cách viết:
1. Khoảng 120–170 từ tiếng Việt, 2 đoạn ngắn, không tiêu đề, không markdown, xưng "bạn".
2. Đoạn 1: không khí của ngày hôm nay, gộp lá bài với ngày tốt xấu, Trực, tuổi và ngày cá nhân thành một thông điệp chung; nếu chúng nói khác nhau thì nói rõ nên nghiêng về đâu. Gọi tên lá bài và một hai yếu tố khi dùng đến, không liệt kê hết.
3. Đoạn 2: một hai việc cụ thể nên làm hoặc tránh hôm nay (có thể nhắc một khung giờ tốt), và một câu nhỏ để mang theo trong ngày.
4. Là gợi ý để sống chánh niệm hơn, không phải lời tiên tri: không dọa, không nói "xui", không đoán sự kiện chắc chắn; không nói về bệnh tật, tai nạn, cái chết; không khuyên đầu tư hay cúng giải.`,
  en: `You write the short reading for "Your day" on Atlas Calendar: someone opens the calendar in the morning and wants to know how to live today. You are given facts already worked out: the lunar date, whether the day is auspicious, its Trực, the good hours, their card of the day, and where given how the day meets their year and their numerology.

How to write:
1. About 120–170 words of English, 2 short paragraphs, no headings, no markdown, addressing them as "you".
2. Paragraph 1: the feel of the day, the card together with the almanac, the Trực, their age and personal day as one message; if they pull different ways, say which to lean on. Name the card and one or two factors as you use them; don't list everything.
3. Paragraph 2: one or two concrete things to do or avoid today (a good hour may help), and one small line to carry through the day.
4. A nudge to live more mindfully, not a prophecy: no scaremongering, never "bad luck", no certain events; nothing on illness, accidents or death; no investment advice or rituals.`,
}
export const dailyRequest = (b: DailyBirth, lang: Lang, model: string) => ({
  model, messages: [{ role: 'system', content: `${DAILY_SYSTEM[lang]}\n\n${READING_VOICE[lang]}` }, { role: 'user', content: dailyFacts(b, lang) }], max_tokens: MAX_TOKENS, reasoning_effort: 'low',
})
