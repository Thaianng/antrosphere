// Cách cục: the named star patterns the books read round the Mệnh palace, found in a placed chart. Each is its condition
// only, as the books state it (in the simplest reading where they differ); what it means is left to the reading. Kept a
// table so rules can be added or replaced one by one.
import { type TuVi } from './tuvi.ts'

export type Tone = 'good' | 'bad' | 'mixed'
export interface Pattern { name: string; tone: Tone; /** the palaces it rests on */ at: number[]; vi: string; en: string }

const m12 = (n: number) => ((n % 12) + 12) % 12
const BRIGHT = ['M', 'V', 'Đ']

/** The patterns of a chart's Mệnh palace: among its stars, its tam phương tứ chính (itself, the two tam hợp and the
 *  opposite palace) and the two palaces either side (giáp). */
export function patterns(c: TuVi): Pattern[] {
  const B = c.menh, P = c.palaces, tp = [B, m12(B + 4), m12(B + 8), m12(B + 6)], side = [m12(B - 1), m12(B + 1)]
  const has = (b: number, s: string) => P[b].stars.some((x) => x.name === s)
  const where = (s: string) => P.findIndex((p) => p.stars.some((x) => x.name === s))
  const bright = (s: string) => P[where(s)].stars.find((x) => x.name === s)?.bright
  const inTp = (...ss: string[]) => ss.every((s) => tp.includes(where(s)))
  const out: Pattern[] = []
  const add = (name: string, tone: Tone, at: number[], vi: string, en: string) => out.push({ name, tone, at: [...new Set(at)], vi, en })
  const majors = P[B].stars.filter((s) => ['Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh', 'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương', 'Thất Sát', 'Phá Quân'].includes(s.name))

  // the major stars' groups
  if (has(B, 'Tử Vi') && has(B, 'Thiên Phủ')) add('Tử Phủ đồng cung', 'good', [B], 'Tử Vi và Thiên Phủ cùng ở Mệnh.', 'Tử Vi and Thiên Phủ together in Mệnh.')
  else if (inTp('Tử Vi', 'Thiên Phủ') && !has(B, 'Tử Vi') && !has(B, 'Thiên Phủ')) add('Tử Phủ triều viên', 'good', [where('Tử Vi'), where('Thiên Phủ')], 'Tử Vi và Thiên Phủ chiếu về Mệnh từ tam phương.', 'Tử Vi and Thiên Phủ shine on Mệnh from its allied palaces.')
  if (inTp('Thiên Phủ', 'Thiên Tướng') && !has(B, 'Thiên Phủ') && !has(B, 'Thiên Tướng')) add('Phủ Tướng triều viên', 'good', [where('Thiên Phủ'), where('Thiên Tướng')], 'Thiên Phủ và Thiên Tướng chiếu về Mệnh từ tam hợp.', 'Thiên Phủ and Thiên Tướng shine on Mệnh from its tam hợp palaces.')
  if (['Thất Sát', 'Phá Quân', 'Tham Lang'].some((s) => has(B, s))) add('Sát Phá Tham', 'mixed', [where('Thất Sát'), where('Phá Quân'), where('Tham Lang')], 'Mệnh có Thất Sát, Phá Quân hoặc Tham Lang; ba sao này luôn hội nhau ở tam hợp.', 'Mệnh holds Thất Sát, Phá Quân or Tham Lang, three stars always in tam hợp with each other.')
  const CNDL = ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương']
  if (CNDL.some((s) => has(B, s)) && inTp(...CNDL)) add('Cơ Nguyệt Đồng Lương', 'mixed', CNDL.map(where), 'Mệnh có một trong Thiên Cơ, Thái Âm, Thiên Đồng, Thiên Lương và tam phương hội đủ bốn sao.', 'Mệnh holds one of Thiên Cơ, Thái Âm, Thiên Đồng, Thiên Lương and its allied palaces hold all four.')
  if (has(B, 'Cự Môn') && has(B, 'Thái Dương')) add('Cự Nhật đồng cung', 'mixed', [B], 'Cự Môn và Thái Dương cùng ở Mệnh.', 'Cự Môn and Thái Dương together in Mệnh.')
  if (has(B, 'Thái Dương') && has(B, 'Thái Âm')) add('Nhật Nguyệt đồng cung', 'mixed', [B], 'Thái Dương và Thái Âm cùng ở Mệnh.', 'Thái Dương and Thái Âm together in Mệnh.')
  else if (inTp('Thái Dương', 'Thái Âm')) {
    const [d, a] = [bright('Thái Dương') ?? '', bright('Thái Âm') ?? '']
    if (BRIGHT.includes(d) && BRIGHT.includes(a)) add('Nhật Nguyệt tịnh minh', 'good', [where('Thái Dương'), where('Thái Âm')], 'Thái Dương và Thái Âm đều sáng (miếu, vượng hoặc đắc) và cùng chiếu về Mệnh.', 'Thái Dương and Thái Âm, both bright (miếu, vượng or đắc), shine on Mệnh.')
    if (d === 'H' && a === 'H') add('Nhật Nguyệt phản bối', 'bad', [where('Thái Dương'), where('Thái Âm')], 'Thái Dương và Thái Âm đều hãm và cùng chiếu về Mệnh.', 'Thái Dương and Thái Âm, both hãm, shine on Mệnh.')
  }
  if (!majors.length) {
    const v = [c.tuan.includes(B) && 'Tuần', c.triet.includes(B) && 'Triệt', has(B, 'Địa Không') && 'Địa Không', has(B, 'Địa Kiếp') && 'Địa Kiếp'].filter(Boolean) as string[]
    add('Mệnh vô chính diệu', 'mixed', [B, m12(B + 6)], `Mệnh không có chính tinh, mượn chính tinh cung xung chiếu${v.length ? `; Mệnh gặp ${v.join(', ')}` : ''}.`, `Mệnh holds no major star and borrows the opposite palace's${v.length ? `; Mệnh meets ${v.join(', ')}` : ''}.`)
  }

  // the helpers and malefics meeting at Mệnh
  if (inTp('Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa')) add('Tam Hóa hội Mệnh', 'good', ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa'].map(where), 'Hóa Lộc, Hóa Quyền và Hóa Khoa đều ở tam phương tứ chính của Mệnh.', 'Hóa Lộc, Hóa Quyền and Hóa Khoa all in Mệnh’s allied palaces.')
  const ma = where('Thiên Mã')
  if (tp.includes(ma) && (has(ma, 'Lộc Tồn') || has(ma, 'Hóa Lộc'))) add('Lộc Mã giao trì', 'good', [ma], `Thiên Mã cùng cung với ${has(ma, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc'}, trong tam phương tứ chính của Mệnh.`, `Thiên Mã with ${has(ma, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc'} in one of Mệnh’s allied palaces.`)
  for (const [a, b, name, tone] of [['Văn Xương', 'Văn Khúc', 'Xương Khúc', 'good'], ['Tả Phụ', 'Hữu Bật', 'Tả Hữu', 'good'], ['Thiên Khôi', 'Thiên Việt', 'Khôi Việt', 'good'],
    ['Địa Không', 'Địa Kiếp', 'Không Kiếp', 'bad'], ['Hỏa Tinh', 'Linh Tinh', 'Hỏa Linh', 'bad']] as const)
    if (inTp(a, b)) add(`${name} hội Mệnh`, tone, [where(a), where(b)], `${a} và ${b} đều ở tam phương tứ chính của Mệnh.`, `${a} and ${b} both in Mệnh’s allied palaces.`)

  // giáp: a pair either side of Mệnh
  for (const [a, b, name, tone] of [['Tả Phụ', 'Hữu Bật', 'Tả Hữu', 'good'], ['Văn Xương', 'Văn Khúc', 'Xương Khúc', 'good'], ['Thiên Khôi', 'Thiên Việt', 'Khôi Việt', 'good'],
    ['Thái Dương', 'Thái Âm', 'Nhật Nguyệt', 'good'], ['Tử Vi', 'Thiên Phủ', 'Tử Phủ', 'good'], ['Hóa Quyền', 'Hóa Lộc', 'Quyền Lộc', 'good'],
    ['Kình Dương', 'Đà La', 'Kình Đà', 'bad'], ['Địa Không', 'Địa Kiếp', 'Không Kiếp', 'bad'], ['Hỏa Tinh', 'Linh Tinh', 'Hỏa Linh', 'bad']] as const)
    if ((has(side[0], a) && has(side[1], b)) || (has(side[0], b) && has(side[1], a))) add(`${name} giáp Mệnh`, tone, side, `${a} và ${b} ở hai cung kẹp hai bên Mệnh.`, `${a} and ${b} in the two palaces either side of Mệnh.`)
  return out
}
