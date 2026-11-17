// The AI birth-chart reading, shared by the calendar page, the Worker and the checks: what the page sends (positions
// only: no name, date or place), the Worker's checks on it, and the facts and prompt built from it. Whatever a language
// model tends to get wrong (houses, aspects, rulers, dignities, element counts, stelliums) is worked out here, so the
// model only has to write.
import { aspects, chart, type Chart } from './natal.ts'
import { SIGNS } from './birth.ts'
import { READING_VOICE } from './reading-voice.ts'

export const IDS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'node', 'chiron']
export const NAME: Record<string, [string, string]> = {
  sun: ['Sun', 'Mặt Trời'], moon: ['Moon', 'Mặt Trăng'], mercury: ['Mercury', 'Sao Thủy'], venus: ['Venus', 'Sao Kim'], mars: ['Mars', 'Sao Hỏa'], jupiter: ['Jupiter', 'Sao Mộc'],
  saturn: ['Saturn', 'Sao Thổ'], uranus: ['Uranus', 'Thiên Vương'], neptune: ['Neptune', 'Hải Vương'], pluto: ['Pluto', 'Diêm Vương'], node: ['North node', 'Bắc Giao'], chiron: ['Chiron', 'Chiron'],
  asc: ['Ascendant', 'Cung Mọc'], mc: ['Midheaven', 'Thiên Đỉnh'],
}
export const ASPECT_NAME: [string, string][] = [['conjunct', 'hợp'], ['sextile', 'lục hợp'], ['square', 'vuông góc'], ['trine', 'tam hợp'], ['opposite', 'đối đỉnh']]
/** Modern rulers of Aries…Pisces. */
const RULER = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'pluto', 'jupiter', 'saturn', 'uranus', 'neptune']
const HOME: Record<string, number[]> = { sun: [4], moon: [3], mercury: [2, 5], venus: [1, 6], mars: [0, 7], jupiter: [8, 11], saturn: [9, 10], uranus: [10], neptune: [11], pluto: [7] }
const EXALT: Record<string, number> = { sun: 0, moon: 1, mercury: 5, venus: 11, mars: 9, jupiter: 3, saturn: 6 }
const PLANETS = IDS.slice(0, 10)

export type ChartIn = { lang: 'vi' | 'en'; bodies: [string, number, boolean][]; asc: number; mc: number; cusps: number[] }
const sign = (l: number) => Math.floor(l / 30)

export const houseOf = (cusps: number[], l: number) => {
  for (let i = 0; i < 12; i++) { const a = cusps[i], b = cusps[(i + 1) % 12]; if ((l - a + 360) % 360 < (b - a + 360) % 360) return i + 1 }
  return 1
}
export const chartPayload = (c: Chart, lang: 'vi' | 'en'): ChartIn => ({ lang, bodies: c.bodies.map((b) => [b.id, b.lon, b.retro]), asc: c.asc, mc: c.mc, cusps: c.cusps })

/** A birth as saved with a reading; the Worker works the chart out from it (nothing the page computes is trusted). */
export type Birth = { name: string; date: string; time: string; tz: number; place: string; lat: number; lon: number }
export const birthChart = (b: Pick<Birth, 'date' | 'time' | 'tz' | 'lat' | 'lon'>) => {
  const [y, m, d] = b.date.split('-').map(Number), [hh, mm] = b.time.split(':').map(Number)
  return chart(Date.UTC(y, m - 1, d, hh, mm) - b.tz * 60e3, b.lat, b.lon)
}

/** The chart as numbered facts, in the reading's language. */
export function facts(c: ChartIn) {
  const k = c.lang === 'vi' ? 1 : 0, L = (en: string, vi: string) => (k ? vi : en), nm = (id: string) => NAME[id][k], sg = (i: number) => SIGNS[i][k]
  const ch: Chart = { jd: 0, bodies: c.bodies.map(([id, lon, retro]) => ({ id: id as Chart['bodies'][0]['id'], lon, retro })), asc: c.asc, mc: c.mc, cusps: c.cusps }
  const lon = (id: string) => ch.bodies.find((b) => b.id === id)!.lon, house = (id: string) => houseOf(c.cusps, lon(id))
  const at = (l: number) => `${Math.floor(l % 30)}° ${sg(sign(l))}`
  const equal = c.cusps.every((x, i) => Math.abs(((x - c.asc - 30 * i + 540) % 360) - 180) < 0.01)
  const dignity = (id: string) => {
    const s = sign(lon(id))
    return HOME[id]?.includes(s) ? L('in its own sign (strong)', 'làm chủ cung này (mạnh)') : EXALT[id] === s ? L('exalted (strong)', 'được tôn vinh ở cung này (mạnh)')
      : HOME[id]?.some((h) => (h + 6) % 12 === s) ? L('in detriment (uneasy)', 'ở cung đối diện cung mình làm chủ (khó phát huy)') : EXALT[id] !== undefined && (EXALT[id] + 6) % 12 === s ? L('in fall (weak)', 'ở cung suy (yếu)') : ''
  }
  const ruler = RULER[sign(c.asc)]
  const out = [
    L(`Tropical zodiac, ${equal ? 'equal houses (born beyond the polar circle, where Placidus has no answer)' : 'Placidus houses'}.`, `Hoàng đạo nhiệt đới, ${equal ? 'nhà đều (sinh ở vùng cực, nơi hệ Placidus không tính được)' : 'nhà Placidus'}.`),
    `${nm('asc')}: ${at(c.asc)}. ${nm('mc')}: ${at(c.mc)}.`,
    L(`Chart ruler: ${nm(ruler)} (ruler of ${sg(sign(c.asc))}), in ${sg(sign(lon(ruler)))}, house ${house(ruler)}.`, `Chủ tinh lá số: ${nm(ruler)} (chủ cung ${sg(sign(c.asc))}), ở ${sg(sign(lon(ruler)))}, nhà ${house(ruler)}.`),
    '', L('Placements:', 'Vị trí:'),
    ...IDS.map((id) => {
      const b = ch.bodies.find((x) => x.id === id)!, d = PLANETS.includes(id) ? dignity(id) : ''
      return `- ${nm(id)}: ${at(b.lon)}, ${L('house', 'nhà')} ${house(id)}${b.retro && id !== 'node' ? L(', retrograde', ', nghịch hành') : ''}${d ? ', ' + d : ''}`
    }),
    '', L('Houses (sign on the cusp; where its ruler is):', 'Các nhà (cung trên đỉnh nhà; chủ nhà nằm ở đâu):'),
    ...c.cusps.map((x, i) => `- ${L('House', 'Nhà')} ${i + 1}: ${sg(sign(x))}; ${L('ruler', 'chủ nhà')} ${nm(RULER[sign(x)])} ${L('in house', 'ở nhà')} ${house(RULER[sign(x)])}`),
  ]
  const group = (f: (id: string) => number, n: number) => { const g: string[][] = Array.from({ length: n }, () => []); for (const id of PLANETS) g[f(id)].push(nm(id)); return g }
  const count = (g: string[][], names: string[]) => g.map((ids, i) => `${names[i]} ${ids.length}${ids.length ? ` (${ids.join(', ')})` : ''}`).join('; ')
  const el = group((id) => sign(lon(id)) % 4, 4), mo = group((id) => sign(lon(id)) % 3, 3)
  out.push('', L('Balance of the ten planets:', 'Cân bằng của 10 hành tinh:'),
    `- ${L('Elements', 'Nguyên tố')}: ${count(el, k ? ['Lửa', 'Đất', 'Khí', 'Nước'] : ['Fire', 'Earth', 'Air', 'Water'])}`,
    `- ${L('Modes', 'Tính chất')}: ${count(mo, k ? ['Tiên phong', 'Kiên định', 'Linh hoạt'] : ['Cardinal', 'Fixed', 'Mutable'])}`)
  const bySign = group((id) => sign(lon(id)), 12), byHouse = group((id) => house(id) - 1, 12)
  // each member with its house (or sign), so a sign stellium isn't taken for a house one
  const who = (ids: string[], f: (id: string) => string) => ids.map((n) => `${n} ${f(PLANETS.find((id) => nm(id) === n)!)}`).join(', ')
  const stel = [...bySign.flatMap((g, i) => g.length >= 3 ? [L(`${g.length} planets in ${sg(i)} (${who(g, (id) => `house ${house(id)}`)})`, `${g.length} hành tinh ở ${sg(i)} (${who(g, (id) => `nhà ${house(id)}`)})`)] : []),
    ...byHouse.flatMap((g, i) => g.length >= 3 ? [L(`${g.length} planets in house ${i + 1} (${who(g, (id) => sg(sign(lon(id))))})`, `${g.length} hành tinh ở nhà ${i + 1} (${who(g, (id) => sg(sign(lon(id))))})`)] : [])]
  out.push(`- ${L('Stelliums (3+ planets together)', 'Cụm hành tinh (từ 3 hành tinh)')}: ${stel.length ? stel.join('; ') : L('none', 'không có')}`)
  const angles: [string, string, number][] = [['AC', L('the Ascendant (the eastern horizon, cusp of house 1)', 'Cung Mọc (chân trời phía đông, đỉnh nhà 1)'), c.asc], ['IC', L('the IC (the bottom of the chart, cusp of house 4)', 'IC (đáy lá số, đỉnh nhà 4)'), c.mc + 180],
    ['DC', L('the DC (the western horizon, cusp of house 7)', 'DC (chân trời phía tây, đỉnh nhà 7)'), c.asc + 180], ['MC', L('the Midheaven (the top of the chart, cusp of house 10)', 'Thiên Đỉnh (đỉnh lá số, đỉnh nhà 10)'), c.mc]]
  const near = PLANETS.flatMap((id) => angles.flatMap(([, a, x]) => { const d = Math.abs(((lon(id) - x + 540) % 360) - 180); return d <= 8 ? [`${nm(id)} ${L('on', 'gần')} ${a}, ${d.toFixed(1)}°`] : [] }))
  out.push(`- ${L('Planets on an angle (within 8°)', 'Hành tinh gần góc (trong 8°)')}: ${near.length ? near.join('; ') : L('none', 'không có')}`)
  const asp = aspects(ch).sort((a, b) => Math.abs(a.orb) - Math.abs(b.orb))
  out.push('', L('Aspects (tightest first; "tight" = orb under 3°):', 'Góc chiếu (chặt nhất trước; "chặt" = sai số dưới 3°):'),
    ...asp.map((a) => `- ${nm(a.a)} ${ASPECT_NAME[a.kind][k]} ${nm(a.b)} (${Math.abs(a.orb).toFixed(1)}°${Math.abs(a.orb) < 3 ? L(', tight', ', chặt') : ''})`))
  return out.join('\n')
}

const SYSTEM = {
  vi: `Bạn là nhà chiêm tinh viết cho Atlas Calendar. Bạn nhận dữ liệu một lá số đã được tính sẵn. Hãy viết bài luận giải tính cách bằng tiếng Việt, khoảng 600–800 từ.

Quy tắc:
1. Chỉ dùng dữ liệu đã cho. Không tự tính lại, không nhắc vị trí, góc chiếu hay yếu tố nào không có trong dữ liệu (như Lilith, Điểm May Mắn, sao cố định, cung Mặt Trăng khác).
2. Mỗi nhận định kèm căn cứ trong ngoặc đơn, viết đúng tên như trong dữ liệu, ví dụ: (Mặt Trăng ở Cự Giải, nhà 11) hoặc (Sao Thủy hợp Sao Kim).
3. Ưu tiên theo thứ tự: Mặt Trời, Mặt Trăng, Cung Mọc, chủ tinh lá số, cụm hành tinh, hành tinh gần góc, góc chiếu chặt, cân bằng nguyên tố. Không cần nhắc hết mọi góc chiếu.
4. Khi các yếu tố trái ngược nhau, hãy mô tả sự giằng co đó thay vì chỉ chọn một bên.
5. Kết nối các yếu tố thành chân dung một con người, không liệt kê từng vị trí. Xưng "bạn". Giọng ấm áp, cụ thể, có cả điểm mạnh và điều cần lưu ý; tránh khen chung chung.
6. Không đoán sự kiện cụ thể, bệnh tật hay tuổi thọ; không khuyên về y tế, pháp lý hay tài chính.
7. Viết hoàn toàn bằng tiếng Việt, không chen từ tiếng Anh. Chỉ khẳng định cung trên đỉnh một nhà đúng như mục "Các nhà" (cung của hành tinh trong nhà có thể khác cung trên đỉnh nhà).

Định dạng: đúng 5 phần, mỗi tiêu đề trên một dòng riêng bắt đầu bằng "## ", theo thứ tự: Tổng quan; Tính cách và cách thể hiện; Cảm xúc và các mối quan hệ; Công việc và định hướng; Thử thách và cách phát triển. Không dùng markdown nào khác (không in đậm, không gạch đầu dòng). Không cần nói chiêm tinh không phải khoa học: trang đã ghi chú điều đó.`,
  en: `You are an astrologer writing for Atlas Calendar. You are given a birth chart that has already been worked out. Write a personality reading in English of about 600–800 words.

Rules:
1. Use only the data given. Don't recompute anything, and don't mention placements, aspects or points that aren't in the data (such as Lilith, the Part of Fortune or fixed stars).
2. Back every statement with its source in parentheses, named exactly as in the data, e.g. (Moon in Cancer, house 11) or (Mercury conjunct Venus).
3. Priorities, in order: Sun, Moon, Ascendant, chart ruler, stelliums, planets on an angle, tight aspects, element balance. No need to cover every aspect.
4. Where placements pull in different directions, describe the tension rather than picking a side.
5. Weave the placements into a portrait of one person rather than listing them. Address the reader as "you". Warm and specific, with strengths and things to watch; avoid generic praise.
6. Don't predict specific events, illness or lifespan; give no medical, legal or financial advice.
7. Only state the sign on a house cusp as listed under "Houses" (a planet in a house can be in a different sign from its cusp).

Format: exactly five parts, each heading on its own line starting with "## ", in this order: Overview; Personality and presence; Feelings and relationships; Work and direction; Challenges and growth. No other markdown (no bold, no bullet points). No need to say astrology is not science: the page already does.`,
}
export const readingPrompt = (c: ChartIn) => [{ role: 'system', content: `${SYSTEM[c.lang]}\n\n${READING_VOICE[c.lang]}` }, { role: 'user', content: facts(c) }]
/** Gemini's thinking tokens count against max_tokens. Shared by readings and follow-up questions (src/ask.ts). */
export const MAX_TOKENS = 64000
export const GEMINI_MODEL = 'gemini-3.8-flash'
/** https://ai.google.dev/gemini-api/docs/openai */
export const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
/** The chat-completions body, shared by the Worker and scripts/reading-eval.ts. */
export const readingRequest = (c: ChartIn, model: string) => ({ model, messages: readingPrompt(c), max_tokens: MAX_TOKENS, reasoning_effort: 'low' })
/** The Gemini API key stays on the server, in the GEMINI_API_KEY secret. */
export function geminiHeaders(apiKey: string | undefined): Record<string, string> {
  if (!apiKey?.trim()) throw new Error('GEMINI_API_KEY is missing. Set the Google AI Studio API key as a Worker secret.')
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }
}
