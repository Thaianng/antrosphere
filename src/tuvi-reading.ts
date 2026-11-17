// The AI reading of a Tử Vi chart: the facts the model is given (everything already placed and looked up, so it only has
// to write) and its instructions. Shared by the Worker (which recomputes the chart from the birth), the checks and
// scripts/tuvi-eval.ts. Like the birth-chart reading, every claim has to cite the star and palace it rests on.
import { tuvi, MAJOR, CHOICES, type TuVi, type Gender, type TuViChoices } from './tuvi.ts'
import { CHI } from './lunar.ts'
import { patterns } from './tuvi-patterns.ts'
import { MAX_TOKENS } from './reading.ts'
import { READING_VOICE } from './reading-voice.ts'

/** `opts`: where the books disagree, only those set away from the default; `at`: a birth known only to a range of hours,
 *  as given (the date and the range's first hour where it happened, its time zone); `date` and `time` are then the range's
 *  start in Vietnam time, which sets up the same chart as any time in it. */
export type TuViBirth = { kind: 'tuvi'; name: string; date: string; time: string; gender: Gender; view: number; opts?: TuViChoices; at?: { date: string; from: number; tz: number } }
export const tuviChart = (b: Pick<TuViBirth, 'date' | 'time' | 'gender' | 'view' | 'opts'>) => {
  const [y, m, d] = b.date.split('-').map(Number), [hh] = b.time.split(':').map(Number)
  return tuvi(y, m, d, hh, b.gender, { ...b.opts, view: b.view })
}
/** The options kept from untrusted input: known keys with known values, defaults dropped. */
export function cleanChoices(o: unknown): TuViChoices | undefined {
  const r: Record<string, string> = {}
  for (const [k, vs] of Object.entries(CHOICES) as [string, readonly string[]][]) {
    const v = (o as Record<string, unknown> | null)?.[k]
    if (typeof v === 'string' && vs.includes(v) && v !== vs[0]) r[k] = v
  }
  return Object.keys(r).length ? r as TuViChoices : undefined
}

export const BRIGHT_WORD: Record<string, string> = { M: 'miếu', V: 'vượng', Đ: 'đắc', B: 'bình', H: 'hãm' }
const SAT = ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp']
/** Palaces left out of the reading: Tật Ách is about illness, which the reading doesn't touch. */
const SKIP = ['Tật Ách']

/** One palace as a line of facts: its major stars (or none), minor stars when `full`, Tuần/Triệt and the Tràng Sinh stage. */
export function palaceLine(c: TuVi, b: number, full = true) {
  const P = c.palaces
  const star = (s: { name: string; bright?: string }) => s.bright ? `${s.name} (${BRIGHT_WORD[s.bright]})` : s.name
  const majors = P[b].stars.filter((s) => MAJOR.includes(s.name)), minors = P[b].stars.filter((s) => !MAJOR.includes(s.name))
  const voids = [c.tuan.includes(b) && 'Tuần', c.triet.includes(b) && 'Triệt'].filter(Boolean) as string[]
  const bits = [`chính tinh: ${majors.length ? majors.map(star).join(', ') : 'vô chính diệu'}`]
  if (full && minors.length) bits.push(`phụ tinh: ${minors.map(star).join(', ')}`)
  if (voids.length) bits.push(`bị ${voids.join(' và ')}`)
  bits.push(`vòng Tràng Sinh: ${P[b].stage}`)
  return `${P[b].name} (${CHI[b]}): ${bits.join('; ')}`
}

/** The chart as numbered facts, in Vietnamese (the names are Vietnamese in either language). */
export function tuviFacts(c: TuVi) {
  const P = c.palaces, at = (b: number) => `${P[b].name} (${CHI[b]})`
  const where = (name: string) => P.findIndex((p) => p.stars.some((s) => s.name === name))
  const palace = (b: number, full = true) => palaceLine(c, b, full)
  const star = (s: { name: string; bright?: string }) => s.bright ? `${s.name} (${BRIGHT_WORD[s.bright]})` : s.name
  const majors = (b: number) => P[b].stars.filter((s) => MAJOR.includes(s.name))
  const main = (b: number) => majors(b).length ? majors(b).map(star).join(', ') : 'vô chính diệu'
  const m = c.menh, opp = (m + 6) % 12, yin = c.yearStem % 2 ? 'Âm' : 'Dương'
  const age = c.view - c.lunar.year + 1, dec = P.find((p) => age >= p.decade && age < p.decade + 10)
  const tieu = P.find((p) => p.year === (c.view + 8) % 12)!
  const pats = patterns(c), TONE = { good: 'sách xếp là cách tốt', bad: 'sách xếp là cách xấu', mixed: 'tốt xấu tùy độ sáng và sao đi kèm' }
  const lines = [
    'Lá số Tử Vi đã an sao sẵn. Độ sáng của sao: miếu (mạnh nhất), vượng, đắc, bình, hãm (yếu nhất).',
    '',
    '1. Tổng quát',
    `- Tuổi ${['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'][c.yearStem]} ${CHI[c.yearBranch]}, ${yin} ${c.gender === 'male' ? 'Nam' : 'Nữ'}; ${c.amDuong}.`,
    `- Bản mệnh: ${c.napAm} (hành ${c.napAm.split(' ').pop()}); Cục: ${c.cucName}; ${c.menhCuc}.`,
    `- Mệnh chủ: ${c.menhChu}; Thân chủ: ${c.thanChu}.`,
    `- Cung Mệnh ở ${CHI[m]}; cung Thân ${c.than === m ? 'cùng ở cung Mệnh (Thân cư Mệnh)' : `ở cung ${at(c.than)} (Thân cư ${P[c.than].name})`}.`,
    '',
    '2. Cung Mệnh',
    `- ${palace(m)}`,
    ...(majors(m).length ? [] : [`- Mệnh vô chính diệu: mượn chính tinh của cung xung chiếu ${at(opp)}: ${main(opp)}.`]),
    '',
    '3. Tam phương tứ chính của Mệnh (các cung chiếu về Mệnh)',
    ...[(m + 4) % 12, (m + 8) % 12, opp].map((b) => `- ${palace(b, false)}`),
    '',
    '4. Cách cục của Mệnh (chỉ những cách có trong lá số này)',
    ...(pats.length ? pats.map((p) => `- ${p.name}: ${p.vi} (${TONE[p.tone]})`) : ['- Không có cách cục nào trong danh sách được xét.']),
    '',
    '5. Cung Thân',
    `- ${c.than === m ? 'Thân cư Mệnh: xem cung Mệnh ở trên.' : palace(c.than)}`,
    '',
    '6. Tứ Hóa gốc',
    ...['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'].map((h) => { const b = where(h); return `- ${h} ở ${at(b)}, cùng cung với ${main(b)}` }),
    '',
    '7. Lục sát tinh',
    ...SAT.map((s) => { const b = where(s); return `- ${star(P[b].stars.find((x) => x.name === s)!)} ở ${at(b)}` }),
    '',
    '8. Mười hai cung',
    ...P.map((_, i) => (m + i) % 12).filter((b) => !SKIP.includes(P[b].name)).map((b) => `- ${palace(b)}`),
    '',
    `9. Vận hạn năm xem ${c.view} (${age} tuổi âm)`,
    dec ? `- Đại hạn hiện tại (từ ${dec.decade} đến ${dec.decade + 9} tuổi): ${palace(dec.branch, false)}` : `- Chưa vào đại hạn đầu tiên (bắt đầu từ ${c.cuc} tuổi).`,
    `- Tiểu hạn năm ${c.view}: ${palace(tieu.branch, false)}`,
    `- Sao lưu năm ${c.view}: ${P.flatMap((p) => p.annual.filter((s) => ['Thái Tuế', 'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ', 'Lộc Tồn', 'Kình Dương', 'Đà La'].includes(s)).map((s) => `Lưu ${s} ở ${at(p.branch)}`)).join('; ')}.`,
  ]
  return lines.join('\n')
}

export const TUVI_HEADINGS = {
  vi: ['Tổng quan', 'Tính cách và con người', 'Tình cảm và gia đạo', 'Công danh và tài lộc', 'Đại vận và năm xem'],
  en: ['Overview', 'Character', 'Love and family', 'Career and wealth', 'The decade and the year ahead'],
}
const SYSTEM = {
  vi: `Bạn là người luận giải Tử Vi viết cho Atlas Calendar. Bạn nhận một lá số Tử Vi đã được an sao sẵn. Hãy viết bài luận giải bằng tiếng Việt, khoảng 600–800 từ.

Quy tắc:
1. Chỉ dùng dữ liệu đã cho. Không tự an sao lại, không nhắc sao, cung hay cách cục nào không có trong dữ liệu.
2. Mỗi nhận định kèm căn cứ trong ngoặc đơn, viết đúng tên sao và tên cung như trong dữ liệu, ví dụ: (Thiên Tướng hãm ở Mệnh) hoặc (Hóa Kỵ ở Tử Tức). Chỉ nói một sao ở cung nào đúng như dữ liệu, và dùng đúng độ sáng đã ghi.
3. Ưu tiên theo thứ tự: cung Mệnh và tam phương tứ chính, các cách cục đã liệt kê, cung Thân, Tứ Hóa, lục sát tinh, rồi các cung khác. Sao miếu, vượng phát huy mặt tốt; sao hãm dễ lộ mặt xấu. Không cần nhắc hết mọi sao.
4. Khi các yếu tố trái ngược nhau, hãy mô tả sự giằng co đó thay vì chỉ chọn một bên.
5. Kết nối thành chân dung một con người, không liệt kê từng sao. Xưng "bạn". Giọng ấm áp, cụ thể, có cả điểm mạnh và điều cần lưu ý; tránh khen chung chung và tránh dọa.
6. Không đoán sự kiện cụ thể (cưới xin, ly hôn, tai nạn, kiện tụng, mất người thân), không nói về bệnh tật hay tuổi thọ, không cho rằng số phận đã định sẵn; phần vận hạn chỉ nói xu hướng và điều nên để ý. Không khuyên về y tế, pháp lý hay tài chính.
7. Viết hoàn toàn bằng tiếng Việt, không chen từ tiếng Anh.

Định dạng: đúng 5 phần, mỗi tiêu đề trên một dòng riêng bắt đầu bằng "## ", theo thứ tự: ${TUVI_HEADINGS.vi.join('; ')}. Không dùng markdown nào khác (không in đậm, không gạch đầu dòng). Không cần nói Tử Vi không phải khoa học: trang đã ghi chú điều đó.`,
  en: `You write Tử Vi (Vietnamese Purple Star astrology) readings for Atlas Calendar. You are given a chart whose stars have already been placed; its data is in Vietnamese. Write the reading in English, about 600–800 words.

Rules:
1. Use only the data given. Don't place stars yourself, and don't mention stars, palaces or patterns that aren't in the data.
2. Back every statement with its source in parentheses, with the star and palace names exactly as in the data (Vietnamese), e.g. (Thiên Tướng hãm ở Mệnh) or (Hóa Kỵ ở Tử Tức). Only say a star is in a palace if the data says so, with the brightness it gives. The first time you name a palace, add its meaning in English (Mệnh: self; Phụ Mẫu: parents; Phúc Đức: fortune and inner life; Điền Trạch: home and property; Quan Lộc: career; Nô Bộc: friends and colleagues; Thiên Di: the outside world; Tài Bạch: money; Tử Tức: children; Phu Thê: marriage; Huynh Đệ: siblings). Brightness: miếu strongest, then vượng, đắc, bình, hãm weakest.
3. Priorities, in order: the Mệnh palace and its three allied palaces, the patterns (cách cục) listed, the Thân palace, the four transformations (Tứ Hóa), the six malefic stars, then the other palaces. Bright stars show their good side; stars in hãm show their bad side. No need to cover every star.
4. Where the chart pulls in different directions, describe the tension rather than picking a side.
5. Weave it into a portrait of one person rather than a list. Address the reader as "you". Warm and specific, with strengths and things to watch; no generic praise, no scaremongering.
6. Don't predict specific events (marriage, divorce, accidents, lawsuits, bereavement), illness or lifespan, and don't present fate as fixed; for the decade and the year give tendencies and things to watch. No medical, legal or financial advice.

Format: exactly five parts, each heading on its own line starting with "## ", in this order: ${TUVI_HEADINGS.en.join('; ')}. No other markdown (no bold, no bullet points). No need to say Tử Vi is not science: the page already does.`,
}
export const tuviPrompt = (c: TuVi, lang: 'vi' | 'en') => [{ role: 'system', content: `${SYSTEM[lang]}\n\n${READING_VOICE[lang]}` }, { role: 'user', content: tuviFacts(c) }]
/** The chat-completions body (see readingRequest in reading.ts for why so many tokens). */
export const tuviRequest = (c: TuVi, lang: 'vi' | 'en', model: string) => ({ model, messages: tuviPrompt(c, lang), max_tokens: MAX_TOKENS, reasoning_effort: 'low' })
