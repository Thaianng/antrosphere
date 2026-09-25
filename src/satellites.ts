import type { SatRec } from 'satellite.js'

// SGP4 is only downloaded once the Satellites layer is switched on.
let sgp4: typeof import('satellite.js') | null = null

export interface SatGroup { id: string; label: string; color: [number, number, number]; on: boolean }
export const SAT_GROUPS: SatGroup[] = [
  { id: 'stations', label: 'Stations', color: [1, 0.85, 0.45], on: true },
  { id: 'gps-ops', label: 'GPS', color: [0.45, 1, 0.6], on: true },
  { id: 'galileo', label: 'Galileo', color: [0.35, 0.85, 1], on: true },
  { id: 'weather', label: 'Weather', color: [0.5, 0.65, 1], on: true },
  { id: 'science', label: 'Science', color: [0.85, 0.55, 1], on: true },
  { id: 'geo', label: 'GEO comms', color: [1, 0.55, 0.35], on: true },
  { id: 'starlink', label: 'Starlink', color: [0.75, 0.78, 0.85], on: false },
]

export interface Sat { name: string; norad: number; rec: SatRec; group: SatGroup; pos: [number, number, number]; v: [number, number, number]; vel: number }

const TTL = 2 * 3600e3 // CelesTrak asks clients not to refetch more often than every 2 h

async function fetchTle(id: string, query = `GROUP=${id}`) {
  const key = 'tle:' + id
  try {
    const c = JSON.parse(localStorage.getItem(key) || 'null')
    if (c && Date.now() - c.t < TTL) return c.text as string
  } catch { /* storage unavailable */ }
  try {
    const r = await fetch(`https://celestrak.org/NORAD/elements/gp.php?${query}&FORMAT=tle`)
    const text = await r.text()
    if (!r.ok || !text.includes('\n1 ')) throw new Error('bad tle')
    try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), text })) } catch { /* quota */ }
    return text
  } catch {
    return (await fetch(`data/tle/${id}.txt`)).text() // bundled snapshot
  }
}

export async function loadGroup(g: SatGroup): Promise<Sat[]> {
  sgp4 ??= await import('satellite.js')
  const { twoline2satrec } = sgp4
  // TESS's 13.7-day orbit to the Moon's distance isn't in CelesTrak's science group: fetched on its own
  const text = await fetchTle(g.id) + (g.id === 'science' ? '\n' + await fetchTle('tess', 'CATNR=43435').catch(() => '') : '')
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  const out: Sat[] = []
  for (let i = 0; i + 2 < lines.length; i += 3) {
    try {
      const rec = twoline2satrec(lines[i + 1], lines[i + 2])
      out.push({ name: lines[i].trim(), norad: +rec.satnum, rec, group: g, pos: [0, 0, 0], v: [0, 0, 0], vel: 0 })
    } catch { /* skip malformed */ }
  }
  return out
}

/** Propagates one satellite; writes TEME position (km) and speed (km/s). Returns false if decayed. */
export function propagateSat(s: Sat, date: Date) {
  const pv = sgp4!.propagate(s.rec, date)
  if (!pv) return false
  const p = pv.position, v = pv.velocity
  s.pos[0] = p.x; s.pos[1] = p.y; s.pos[2] = p.z
  s.v[0] = v.x; s.v[1] = v.y; s.v[2] = v.z
  s.vel = Math.hypot(v.x, v.y, v.z)
  return true
}
