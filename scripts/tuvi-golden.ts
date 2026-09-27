// Writes src/tuvi.golden.json: the charts of lyso-golden-test-suite (13 of Lyso's charts, each compared with its image
// palace by palace, star, brightness, annual star, tiểu hạn year, Tràng Sinh stage and lưu month) as this engine sets them
// up, so src/tuvi.check.ts notices any change. Run again only after checking a change against the images.
//   node scripts/tuvi-golden.ts
import fs from 'node:fs'
import { tuvi, type Gender } from '../src/tuvi.ts'
import { CHI } from '../src/lunar.ts'

/** [suite id, date, hour, gender, the year Lyso views] as each image's centre gives them */
export const GOLDEN: [string, string, number, Gender, number][] = [
  ['G01', '1994-04-14', 9, 'male', 2021], ['T01', '1991-11-26', 2, 'male', 2022], ['B01', '1996-11-18', 22, 'female', 2019],
  ['D01', '1987-10-23', 1, 'female', 1987], ['K01', '1979-07-11', 6, 'male', 2026], ['M05', '2008-09-22', 14, 'female', 2026],
  ['N01', '1992-04-21', 9, 'male', 2026], ['Q01', '1993-02-01', 6, 'female', 2022], ['E01_TY', '1985-02-17', 0, 'female', 2026],
  ['E01_SUU', '1985-02-17', 1, 'female', 2026], ['E02_A', '2000-06-27', 0, 'female', 2025], ['E02_B', '2000-06-27', 23, 'female', 2025],
  ['L02', '1995-11-16', 12, 'female', 2026],
  ['CA01', '1984-02-11', 22, 'female', 2026], ['CA02', '1985-01-21', 22, 'female', 2026], ['CA03', '1988-02-22', 22, 'female', 2026],
  ['CA04', '1990-01-30', 22, 'female', 2026], ['CA05', '1984-02-09', 22, 'female', 2026], ['CA06', '1987-03-14', 22, 'female', 2026],
  ['CA07', '1989-04-20', 22, 'male', 2026],
]
export const snapshot = (c: ReturnType<typeof tuvi>) => ({
  head: `${c.lunar.day}/${c.lunar.month}${c.lunar.leap ? 'n' : ''}/${c.lunar.year} ${CHI[c.hour]} · ${c.napAm} · ${c.cucName} · Thân ${CHI[c.than]} · Tuần ${c.tuan.map((b) => CHI[b])} · Triệt ${c.triet.map((b) => CHI[b])}`,
  palaces: Object.fromEntries(c.palaces.map((p) => [CHI[p.branch], `${p.name} ${p.decade} ${p.stage} năm ${CHI[p.year]} th${p.month} | ${p.stars.map((s) => s.name + (s.bright ? ' ' + s.bright : '')).sort().join(', ')} | ${[...p.annual].sort().join(', ')}`])),
})
if (import.meta.url === `file://${process.argv[1]}`) {
  const out = Object.fromEntries(GOLDEN.map(([id, date, h, g, view]) => { const [y, m, d] = date.split('-').map(Number); return [id, snapshot(tuvi(y, m, d, h, g, { view }))] }))
  fs.writeFileSync(new URL('../src/tuvi.golden.json', import.meta.url), JSON.stringify(out, null, 1) + '\n')
  console.log(`${GOLDEN.length} charts written`)
}
