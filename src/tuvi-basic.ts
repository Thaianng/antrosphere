// The basic overview of a Tử Vi chart, readable before signing in: up to three short points from texts written ahead (no
// AI), picked by what the chart has: the major star(s) in Mệnh and how bright, the palace Thân sits in, and Mệnh's element
// against Cục's. A point whose text isn't written yet is left out, never pieced together from others.
import { MAJOR, type TuVi, type Brightness } from './tuvi.ts'
import { CHI } from './lunar.ts'
import texts from './tuvi-basic.json' with { type: 'json' }

/** The texts' version, kept with the readers' feedback so a change of wording can be told apart. */
export const BASIC_VERSION = 't3-v1'
const GROUP: Record<Brightness, string> = { M: 'sáng', V: 'sáng', Đ: 'trung bình', B: 'trung bình', H: 'hãm' }
const BRIGHT: Record<Brightness, string> = { M: 'Miếu', V: 'Vượng', Đ: 'Đắc', B: 'Bình', H: 'Hãm' }

/** The texts (src/tuvi-basic.json, written by reviewer 2), by key: '<star> · sáng|trung bình|hãm' for one major star in Mệnh;
 *  '<star> + <star>' (in MAJOR's order) for two, none written yet; 'Vô chính diệu'; 'Thân · <palace>'; and Mệnh against Cục
 *  as the chart names it ('Cục sinh Mệnh', …). {hanh_menh} and {hanh_cuc} are filled in. */
export const TEXTS: Record<string, string> = texts
export type Part = 'menh' | 'than' | 'menhcuc'
export type Point = { part: Part; title: string; text: string; why: string }

/** The chart's basic overview: a heading line and the points whose texts exist (none, one, two or three). */
export function basic(c: TuVi, texts = TEXTS): { head: string; points: Point[] } {
  const hanhMenh = c.napAm.split(' ').pop()!, hanhCuc = c.cucName.split(' ')[0]
  const fill = (t: string) => t.replaceAll('{hanh_menh}', hanhMenh).replaceAll('{hanh_cuc}', hanhCuc)
  const majors = (b: number) => c.palaces[b].stars.filter((s) => MAJOR.includes(s.name)).sort((x, y) => MAJOR.indexOf(x.name) - MAJOR.indexOf(y.name))
  const named = (b: number) => majors(b).map((s) => `${s.name}${s.bright ? ` (${BRIGHT[s.bright]})` : ''}`).join(' và ')
  const points: Point[] = []
  const add = (part: Part, title: string, key: string | null, why: string) => { const t = key && texts[key]; if (t) points.push({ part, title, text: fill(t), why }) }

  const m = majors(c.menh), opp = (c.menh + 6) % 12
  add('menh', 'Mệnh', m.length === 0 ? 'Vô chính diệu' : m.length === 1 ? (m[0].bright ? `${m[0].name} · ${GROUP[m[0].bright]}` : null) : m.map((s) => s.name).join(' + '),
    m.length ? `${named(c.menh)} ở cung Mệnh (${CHI[c.menh]}).`
      : `Mệnh vô chính diệu ở cung ${CHI[c.menh]}; cung đối diện (${CHI[opp]}) ${majors(opp).length ? `có ${named(opp)}` : 'cũng không có chính tinh'}.`)
  const than = c.palaces[c.than].name
  add('than', 'Cung Thân', `Thân · ${than}`, `Thân cư ${than}.`)
  add('menhcuc', 'Mệnh và Cục', c.menhCuc, `Bản mệnh ${c.napAm}, ${c.cucName}: ${c.menhCuc}.`)
  return { head: `Mệnh ở cung ${CHI[c.menh]} · ${c.napAm} · ${c.cucName}`, points }
}
