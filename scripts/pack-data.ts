// Packs data/**/*.json (the data as the scripts here make it) into public/data/**/*.bin, the form the site loads (see
// src/pack.ts), and checks each one unpacks to exactly the JSON. Run by `npm run dev` and `npm run build`.
//   node scripts/pack-data.ts
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import assert from 'node:assert'
import { unpack, type Col } from '../src/pack.ts'

const SRC = 'data', OUT = 'public/data', MIN = 16

function pack(value: unknown) {
  const parts: Buffer[] = []
  let off = 0
  const put = (b: Buffer) => { parts.push(b); off += b.length }
  const column = (xs: number[]): Col => {
    const at = off
    const d = xs.reduce((m, x) => { const s = String(x); return Math.max(m, s.includes('e') ? 99 : (s.split('.')[1]?.length ?? 0)) }, 0)
    const ints = d <= 9 ? xs.map((x) => Math.round(x * 10 ** d)) : []
    const exact = ints.length === xs.length && ints.every((v, i) => Object.is((d ? v / 10 ** d : v), xs[i]) && v >= -(2 ** 31) && v < 2 ** 31)
    if (!exact) { put(Buffer.from(new Float64Array(xs).buffer)); return [at, xs.length, 'f', 0, 0] }
    const diff = ints.map((v, i) => v - (i ? ints[i - 1] : 0))
    const delta = diff.every((v) => v >= -(2 ** 31) && v < 2 ** 31) && diff.reduce((a, v) => a + Math.abs(v), 0) < ints.reduce((a, v) => a + Math.abs(v), 0)
    put(Buffer.from(new Int32Array(delta ? diff : ints).buffer))
    return [at, xs.length, 'i', d, delta ? 1 : 0]
  }
  const nums = (a: unknown[]): a is number[] => a.every((x) => typeof x === 'number')
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) {
      if (v.length >= MIN && nums(v)) return { $: column(v) }
      const k = Array.isArray(v[0]) ? v[0].length : 0
      if (v.length >= 4 && k && v.every((r) => Array.isArray(r) && r.length === k && nums(r)))
        return { $: [v.length, ...Array.from({ length: k }, (_, j) => column(v.map((r) => (r as number[])[j])))] }
      return v.map(walk)
    }
    if (v && typeof v === 'object') {
      assert.ok(!('$' in v), 'a "$" key would be taken for packed numbers')
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]))
    }
    return v
  }
  const head = Buffer.from(JSON.stringify(walk(value))), len = Buffer.alloc(4)
  len.writeUInt32LE(head.length)
  return Buffer.concat([len, head, ...parts])
}

const files = (fs.readdirSync(SRC, { recursive: true }) as string[]).filter((f) => f.endsWith('.json'))
let from = 0, to = 0
for (const f of files) {
  const text = fs.readFileSync(path.join(SRC, f), 'utf8'), value = JSON.parse(text), raw = pack(value)
  // exactly the JSON, but for -0, which JSON itself doesn't keep apart from 0 (a few exoplanet coordinates)
  const want = JSON.parse(text, (_, v) => (Object.is(v, -0) ? 0 : v))
  assert.deepStrictEqual(unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), want, `${f} doesn't unpack to its JSON`)
  const gz = zlib.gzipSync(raw, { level: 9 }), out = path.join(OUT, f.replace(/\.json$/, '.bin'))
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, gz)
  from += zlib.gzipSync(text, { level: 9 }).length; to += gz.length
}
console.log(`${files.length} data files packed and checked (gzip of the JSON ${(from / 1e6).toFixed(2)} MB → ${(to / 1e6).toFixed(2)} MB)`)
