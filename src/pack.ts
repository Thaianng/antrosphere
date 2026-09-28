// The data files as the site serves them (public/data/*.bin, made from data/*.json by scripts/pack-data.ts): gzip of a
// JSON header (the structure, with each long list of numbers replaced by {$: …}) and the numbers themselves as 32-bit
// integers scaled by their decimals (or 64-bit floats where that isn't exact), optionally as differences. Smaller than
// the JSON and not readable at a glance; the numbers come back exactly as written.

/** A list of numbers in the blob: [byte offset, count, 'i' (int32 over 10^decimals) or 'f' (float64), decimals, delta]. */
export type Col = [number, number, 'i' | 'f', number, 0 | 1]
/** {$: col} a flat list; {$: [rows, col, col, …]} a list of equal-length rows, one col per position in the row. */
export type Slot = { $: Col | [number, ...Col[]] }

function column(buf: ArrayBuffer, [off, n, kind, d, delta]: Col) {
  const bytes = buf.slice(off, off + n * (kind === 'i' ? 4 : 8))
  if (kind === 'f') return [...new Float64Array(bytes)]
  const v = new Int32Array(bytes), out = new Array<number>(n), s = 10 ** d
  let acc = 0
  for (let i = 0; i < n; i++) { acc = delta ? acc + v[i] : v[i]; out[i] = d ? acc / s : acc }
  return out
}
/** The value packed in an (ungzipped) .bin. */
export function unpack(buf: ArrayBuffer): unknown {
  const len = new DataView(buf).getUint32(0, true), head = new TextDecoder().decode(new Uint8Array(buf, 4, len)), blob = buf.slice(4 + len)
  return JSON.parse(head, (_, v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v) || !('$' in v)) return v
    const s = (v as Slot).$
    if (typeof s[0] === 'number' && typeof s[1] === 'number') return column(blob, s as Col) // flat
    const [rows, ...cols] = s as [number, ...Col[]], cs = cols.map((c) => column(blob, c))
    return Array.from({ length: rows }, (_, i) => cs.map((c) => c[i]))
  })
}
/** Fetch a .bin and unpack it (typed by the caller, as r.json() was). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function loadPacked<T = any>(url: string): Promise<T> {
  const r = await fetch(url)
  if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`)
  return unpack(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) as T
}
/** data/<name>.bin, from the site's own public/data. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const loadData = <T = any>(name: string) => loadPacked<T>(`data/${name}.bin`)
