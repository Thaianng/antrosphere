import type { Text } from './planet-environments'

export type WeatherEvent = {
  id: 'calm' | 'rain' | 'thunderstorm' | 'dust-devil' | 'dust-storm' | 'vortex'
  name: Text
  clouds: number
  rain: number
  lightning: number
  dust: number
  vortex: number
  wind: number
}
export type WeatherPlayback = { event: WeatherEvent; seconds: number; paused: boolean }
export type WeatherState = {
  event: WeatherEvent['id']; seconds: number; paused: boolean
  phase: 'steady' | 'forming' | 'peak' | 'fading' | 'ended'
  intensity: number; clouds: number; rain: number; dust: number; vortex: number; wind: number; flash: number
}

/** Ninety illustrative seconds show an event's life cycle, not the duration of real planetary weather. */
export const WEATHER_DURATION = 90
export const WEATHER_EVENTS: ReadonlyMap<string, readonly WeatherEvent[]> = new Map([
  ['earth', [
    { id: 'calm', name: ['Fair weather', 'Trời quang'], clouds: 0, rain: 0, lightning: 0, dust: 0, vortex: 0, wind: 0 },
    { id: 'rain', name: ['Rain shower', 'Mưa rào'], clouds: 0.65, rain: 0.65, lightning: 0, dust: 0, vortex: 0, wind: 0.45 },
    { id: 'thunderstorm', name: ['Thunderstorm', 'Giông bão'], clouds: 1, rain: 1, lightning: 1, dust: 0, vortex: 0, wind: 1 },
  ]],
  ['mars', [
    { id: 'calm', name: ['Clear desert', 'Hoang mạc quang'], clouds: 0, rain: 0, lightning: 0, dust: 0, vortex: 0, wind: 0 },
    { id: 'dust-devil', name: ['Dust devil', 'Lốc bụi'], clouds: 0, rain: 0, lightning: 0, dust: 0.25, vortex: 1, wind: 0.4 },
    { id: 'dust-storm', name: ['Regional dust storm', 'Bão bụi khu vực'], clouds: 0, rain: 0, lightning: 0, dust: 1, vortex: 0.35, wind: 1 },
  ]],
  ['jupiter', [
    { id: 'calm', name: ['Cloud belts', 'Dải mây'], clouds: 0, rain: 0, lightning: 0, dust: 0, vortex: 0, wind: 0.2 },
    { id: 'vortex', name: ['Cloud vortex', 'Xoáy mây'], clouds: 0.55, rain: 0, lightning: 0, dust: 0, vortex: 1, wind: 0.8 },
    { id: 'thunderstorm', name: ['Convective storm', 'Bão đối lưu'], clouds: 1, rain: 0, lightning: 1, dust: 0, vortex: 0.65, wind: 1 },
  ]],
])

function ramp(start: number, end: number, value: number): number {
  const x = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return x * x * (3 - 2 * x)
}

/** Pure sampling keeps orbit and local effects on the same clock, including paused or scrubbed frames. */
export function sampleWeather(playback: WeatherPlayback): WeatherState {
  const { event, seconds, paused } = playback
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > WEATHER_DURATION) throw new RangeError(`Weather time ${seconds} is outside 0–${WEATHER_DURATION} seconds.`)
  const t = seconds / WEATHER_DURATION, active = event.id !== 'calm'
  const intensity = active ? ramp(0, 0.25, t) * (1 - ramp(0.68, 1, t)) : 0
  const rain = event.rain * ramp(0.12, 0.34, t) * (1 - ramp(0.66, 0.94, t))
  const strike = seconds % 9
  const flash = event.lightning * intensity * (Math.max(0, 1 - Math.abs(strike - 1) / 0.12) + 0.55 * Math.max(0, 1 - Math.abs(strike - 1.35) / 0.1))
  return {
    event: event.id, seconds, paused, intensity, rain, flash,
    phase: !active ? 'steady' : t >= 1 ? 'ended' : t < 0.25 ? 'forming' : t < 0.68 ? 'peak' : 'fading',
    clouds: event.clouds * ramp(0, 0.16, t) * (1 - ramp(0.8, 1, t)),
    dust: event.dust * intensity, vortex: event.vortex * intensity, wind: event.wind * (active ? intensity : 1),
  }
}

export function advanceWeather(playback: WeatherPlayback, dt: number): WeatherPlayback {
  if (!Number.isFinite(dt) || dt < 0) throw new RangeError(`Weather frame duration must be finite and non-negative; received ${dt}.`)
  return playback.paused || playback.event.id === 'calm' ? playback : { ...playback, seconds: Math.min(WEATHER_DURATION, playback.seconds + dt) }
}
