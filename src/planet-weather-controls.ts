import type { Text } from './planet-environments'
import { sampleWeather, WEATHER_DURATION, type WeatherEvent, type WeatherPlayback, type WeatherState } from './planet-weather-events'

export type WeatherStore = { read(): WeatherPlayback | null; write(playback: WeatherPlayback): void }
type Context = { root: HTMLElement; choices: readonly WeatherEvent[]; store: WeatherStore; language: 'en' | 'vi'; initialPaused: boolean; signal: AbortSignal }

/** Native controls share one playback state with the orbit renderer; listeners belong to the open dialog. */
export function initWeatherControls({ root, choices, store, language, initialPaused, signal }: Context): {
  render(): WeatherState
  state(): WeatherState
  setPaused(paused: boolean): void
} {
  const say = ([en, vi]: Text): string => language === 'vi' ? vi : en
  if (!choices.length) throw new RangeError('Weather controls require at least one event.')
  if (store.read() === null) store.write({ event: choices[0], seconds: 0, paused: initialPaused })
  const playback = (): WeatherPlayback => {
    const value = store.read()
    if (value === null) throw new Error('The active planet has lost its weather playback state.')
    return value
  }
  const title = document.createElement('h4'), buttons = document.createElement('div')
  title.id = 'planet-weather-title'; title.textContent = say(['Weather events', 'Hiện tượng thời tiết'])
  buttons.className = 'planet-levels'; buttons.setAttribute('role', 'group'); buttons.setAttribute('aria-labelledby', title.id)
  const timelineLabel = document.createElement('label'), timeline = document.createElement('input'), phase = document.createElement('p')
  timelineLabel.htmlFor = 'planet-weather-time'; timelineLabel.textContent = say(['Timeline · 90 illustrative seconds', 'Diễn biến · 90 giây minh họa'])
  timeline.id = 'planet-weather-time'; timeline.type = 'range'; timeline.min = '0'; timeline.max = String(WEATHER_DURATION); timeline.step = '0.1'
  phase.id = 'planet-weather-phase'; phase.setAttribute('aria-live', 'polite'); phase.setAttribute('aria-atomic', 'true')
  const replay = document.createElement('button'), note = document.createElement('p')
  replay.id = 'planet-weather-replay'; replay.type = 'button'; replay.className = 'planet-button'; replay.textContent = say(['Replay event', 'Phát lại sự kiện'])
  note.id = 'planet-weather-note'; note.className = 'planet-reference'
  note.textContent = say(['90 illustrative seconds · local event, not live weather or a global storm.', '90 giây minh họa · sự kiện địa phương, không phải thời tiết trực tiếp hay bão toàn cầu.'])
  timeline.setAttribute('aria-describedby', note.id)
  const labels: Record<WeatherState['phase'], Text> = {
    steady: ['Background conditions', 'Điều kiện nền'], forming: ['Forming', 'Đang hình thành'],
    peak: ['At full strength', 'Giai đoạn mạnh nhất'], fading: ['Fading', 'Đang tan dần'], ended: ['Event ended', 'Sự kiện đã tan'],
  }
  const render = (): WeatherState => {
    const value = playback(), state = sampleWeather(value)
    const time = Math.round(value.seconds * 10) / 10
    if (timeline.value !== String(time) || phase.dataset.phase !== state.phase) {
      timeline.value = String(time)
      timeline.setAttribute('aria-valuetext', `${time} / ${WEATHER_DURATION} s · ${say(labels[state.phase])}`)
    }
    timeline.disabled = value.event.id === 'calm'; replay.disabled = timeline.disabled
    if (phase.dataset.phase !== state.phase) { phase.dataset.phase = state.phase; phase.textContent = say(labels[state.phase]) }
    if (root.dataset.event !== value.event.id) {
      root.dataset.event = value.event.id
      for (const button of buttons.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.id === `planet-weather-${value.event.id}`))
    }
    return state
  }
  for (const event of choices) {
    const button = document.createElement('button')
    button.id = `planet-weather-${event.id}`; button.type = 'button'; button.textContent = say(event.name)
    button.addEventListener('click', () => { store.write({ ...playback(), event, seconds: 0 }); render() }, { signal })
    buttons.append(button)
  }
  timeline.addEventListener('input', () => { const value = { ...playback(), seconds: timeline.valueAsNumber }; sampleWeather(value); store.write(value); render() }, { signal })
  replay.addEventListener('click', () => { store.write({ ...playback(), seconds: 0 }); render() }, { signal })
  root.append(title, buttons, timelineLabel, timeline, phase, replay, note); root.hidden = false
  render()
  return { render, state: () => sampleWeather(playback()), setPaused: paused => store.write({ ...playback(), paused }) }
}
