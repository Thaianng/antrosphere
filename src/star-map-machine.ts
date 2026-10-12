import { altAz } from './tonight.ts'

export type SkyPosition = { altitude: number; azimuth: number; point: [number, number]; above: boolean }

/** The poster's north-up, east-left stereographic projection, including its ground-view Moon correction. */
export function skyPosition(body: string, lat: number, lon: number, moment: number, radius: number): SkyPosition {
  const [alt, azimuth] = altAz(body, lat, lon, moment)
  const altitude = body === 'moon' ? alt - .95 * Math.cos(alt * Math.PI / 180) : alt
  const r = radius * Math.tan((90 - altitude) * Math.PI / 360), a = azimuth * Math.PI / 180
  return { altitude, azimuth, point: [-r * Math.sin(a), -r * Math.cos(a)], above: altitude >= 0 }
}

/** Day-long traces are split at the horizon; no segment connects through the unseen half of the sky. */
export function skyTrack(body: string, lat: number, lon: number, moment: number, radius: number): [number, number][][] {
  const tracks: [number, number][][] = []
  let current: [number, number][] = []
  for (let minute = -720; minute <= 720; minute += 10) {
    const position = skyPosition(body, lat, lon, moment + minute * 60e3, radius)
    if (position.above) current.push(position.point)
    else if (current.length) { tracks.push(current); current = [] }
  }
  if (current.length) tracks.push(current)
  return tracks
}
