import assert from 'node:assert/strict'
import { advanceWeather, sampleWeather, WEATHER_DURATION, WEATHER_EVENTS, type WeatherPlayback } from '../src/planet-weather-events.ts'

for (const [planet, events] of WEATHER_EVENTS) for (const event of events) {
  const start: WeatherPlayback = { event, seconds: 0, paused: false }
  const peak = sampleWeather({ ...start, seconds: WEATHER_DURATION / 2 })
  const ended = sampleWeather(advanceWeather(start, WEATHER_DURATION + 1))
  assert.equal(ended.seconds, event.id === 'calm' ? 0 : WEATHER_DURATION)
  assert.equal(ended.intensity, 0)
  assert.equal(ended.rain + ended.dust + ended.vortex + ended.flash + ended.clouds, 0, `${planet}/${event.id}: the event must clear`)
  assert.equal(peak.phase, event.id === 'calm' ? 'steady' : 'peak')
  assert.deepEqual(advanceWeather({ ...start, paused: true }, 10), { ...start, paused: true })
  assert.equal(start.seconds, 0, 'Advancing must not mutate the stored state')
  for (let seconds = 0; seconds <= WEATHER_DURATION; seconds += 0.1) {
    const state = sampleWeather({ ...start, seconds })
    for (const field of ['clouds', 'rain', 'dust', 'vortex', 'intensity', 'flash', 'wind'] as const) assert.ok(state[field] >= 0 && state[field] <= 1, `${planet}/${event.id}: invalid ${field} at ${seconds}`)
  }
  assert.throws(() => advanceWeather(start, -1), RangeError)
  assert.throws(() => sampleWeather({ ...start, seconds: Number.NaN }), RangeError)
}
console.log('PASS: planetary weather life cycles, clear endings, bounded effects, pause, immutability and invalid time.')
