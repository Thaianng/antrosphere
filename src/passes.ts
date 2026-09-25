// When a satellite (the ISS) crosses the sky above a place, and whether you can see it: it has to be up, lit by the Sun,
// and your sky dark enough (Sun more than 6° below the horizon). The same rules Heavens-Above and NASA's Spot the Station use.
import { propagate, gstime, eciToEcf, ecfToLookAngles, sunPos, shadowFraction, jday, type SatRec } from 'satellite.js'

export interface Pass {
  rise: number; set: number; riseAz: number; setAz: number // ms, degrees
  max: number; maxEl: number; maxAz: number
  visible: { from: number; to: number; fromAz: number; fromEl: number; toAz: number; toEl: number; maxEl: number } | null
}
const DEG = Math.PI / 180

/** Look angles of the satellite (elevation, azimuth in degrees), whether it is sunlit, and the Sun's elevation, at time t. */
export function lookAt(rec: SatRec, lat: number, lon: number, t: number) {
  const d = new Date(t), g = gstime(d), obs = { latitude: lat * DEG, longitude: lon * DEG, height: 0 }
  const pv = propagate(rec, d)
  if (!pv) return null
  const la = ecfToLookAngles(obs, eciToEcf(pv.position, g))
  const s = sunPos(jday(d)).rsun, AU = 149597870.7
  const sl = ecfToLookAngles(obs, eciToEcf({ x: s.x * AU, y: s.y * AU, z: s.z * AU }, g))
  return { el: la.elevation / DEG, az: ((la.azimuth / DEG) + 360) % 360, range: la.rangeSat, lit: shadowFraction(s, pv.position) < 0.5, sunEl: sl.elevation / DEG }
}

/** Passes over (lat, lon) from `start` for `days`; each rise and set found to about a second. */
export function findPasses(rec: SatRec, lat: number, lon: number, start: number, days = 5): Pass[] {
  const out: Pass[] = [], STEP = 30e3, end = start + days * 864e5
  const el = (t: number) => lookAt(rec, lat, lon, t)?.el ?? -90
  const edge = (a: number, b: number) => { // the horizon crossing between a and b
    const up = el(a) < 0
    for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if ((el(m) < 0) === up) a = m; else b = m }
    return (a + b) / 2
  }
  let prev = el(start), t = start
  while (t < end) {
    const t2 = t + STEP, e2 = el(t2)
    if (prev < 0 && e2 >= 0) {
      const rise = edge(t, t2)
      let s = t2, e = e2, p: Pass = { rise, set: 0, riseAz: lookAt(rec, lat, lon, rise)!.az, setAz: 0, max: t2, maxEl: e2, maxAz: 0, visible: null }
      while (e >= 0 && s < end + 3600e3) { // walk the pass
        const l = lookAt(rec, lat, lon, s)!
        if (l.el > p.maxEl) { p.maxEl = l.el; p.max = s }
        if (l.el >= 10 && l.lit && l.sunEl < -6) {
          const v = (p.visible ??= { from: s, to: s, fromAz: l.az, fromEl: l.el, toAz: l.az, toEl: l.el, maxEl: l.el })
          v.to = s; v.toAz = l.az; v.toEl = l.el; v.maxEl = Math.max(v.maxEl, l.el)
        }
        s += 10e3
        e = el(s)
      }
      p.set = edge(s - 10e3, s)
      p.setAz = lookAt(rec, lat, lon, p.set)!.az
      p.maxAz = lookAt(rec, lat, lon, p.max)!.az
      out.push(p)
      t = s
      prev = e
      continue
    }
    prev = e2
    t = t2
  }
  return out
}
