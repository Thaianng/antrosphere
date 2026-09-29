// The morning note sent as a push notification (and read by the service worker when the push arrives): today's solar and
// lunar date, whether the day is hoàng đạo and its Trực, how it meets the person's year, the saved birthdays that fall on
// it (solar or lunar), and their card of the day, the same one "Your day" shows.
import { toLunar, yearName } from './lunar.ts'
import { almanac, SPIRITS, TRUC, birthBranch, meet } from './almanac.ts'
import { DECK, cardOfDay, drawnName } from './tarot.ts'

type Lang = 'vi' | 'en'
type Person = { name: string; date: string; self?: boolean }

export function dailyNote(people: Person[], lang: Lang, now = new Date()) {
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
  return {
    title: `${L('Today', 'Hôm nay')} ${d}/${m} · ${lunar} ${L('lunar', 'âm lịch')}, ${L('year', 'năm')} ${yearName(l.year)}${special}`,
    body: body.filter(Boolean).join('\n'),
    url: '/#me-today',
  }
}
