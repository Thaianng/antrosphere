import { LANG, LOCALE } from './i18n.ts'
import { readAccount } from './home-context.ts'
import { getLocal, setLocal, type startVisit } from './visits.ts'
import { tonight } from './tonight.ts'
import { upcomingEvents, type SkyEvent } from './events.ts'
import { toJD, fromJD } from './astro.ts'
import { vietnamDay } from './home.ts'
import './atlas-home.css'

type Actions = { go(id: string): void; event(event: SkyEvent): void; pass(at: number): void }
type Place = { lat: number; lon: number; name: string }
type Destination = { id: string; name: string }
const L = (en: string, vi: string) => LANG === 'vi' ? vi : en
const read = <T>(key: string): T | null => { try { return JSON.parse(getLocal(key) ?? 'null') as T | null } catch { return null } }
const planetNames: Record<string, [string, string]> = { mercury: ['Mercury', 'Sao Thủy'], venus: ['Venus', 'Sao Kim'], mars: ['Mars', 'Sao Hỏa'], jupiter: ['Jupiter', 'Sao Mộc'], saturn: ['Saturn', 'Sao Thổ'] }

/** Live context beside the intro. No geolocation prompt or satellite downloads on arrival. */
export function initAtlasHome(visit: ReturnType<typeof startVisit>, actions: Actions) {
  const landing = document.getElementById('landing')!, nav = document.getElementById('land-home')!
  let ready = false, destroyed = false, upcoming: SkyEvent | undefined, userName = '', eventDay = vietnamDay()
  const current = () => !destroyed && !landing.classList.contains('gone')
  const render = () => {
    if (!current()) return
    nav.replaceChildren()
    const card = (label: string, title: string, detail: string, target: 'sky' | 'events' | 'iss' | 'resume', go: () => void) => {
      const button = document.createElement('button'); button.type = 'button'; button.disabled = !ready
      button.className = 'land-home-card'; button.dataset.homeAction = target
      const kicker = document.createElement('span'), heading = document.createElement('strong'), note = document.createElement('small'), arrow = document.createElement('span')
      kicker.className = 'land-home-kicker'; kicker.textContent = label; heading.textContent = title; note.textContent = detail
      arrow.className = 'land-home-arrow'; arrow.textContent = '↗'; arrow.setAttribute('aria-hidden', 'true')
      button.append(kicker, heading, note, arrow)
      button.onclick = () => { visit.track('landing', 'feature', target); go() }
      nav.append(button)
    }
    const stored = read<Place>('skyPlace')
    const place = stored && typeof stored.name === 'string' && Number.isFinite(stored.lat) && Math.abs(stored.lat) <= 90 && Number.isFinite(stored.lon) && Math.abs(stored.lon) <= 180 ? stored : null
    if (place) {
      const sky = tonight(place.lat, place.lon, Date.now()), planets = sky.planets.slice(0, 2).map(p => L(...planetNames[p.id]))
      const detail = planets.length ? L(`${planets.join(' · ')} above your horizon tonight.`, `${planets.join(' · ')} trên bầu trời đêm tại đây.`)
        : sky.moon ? L(`Moon · ${Math.round(sky.moon.lit * 100)}% illuminated.`, `Mặt Trăng · ${Math.round(sky.moon.lit * 100)}% được chiếu sáng.`)
        : sky.night ? L('Find the stars above your local horizon.', 'Tìm những vì sao trên đường chân trời của bạn.') : L('The Sun does not set here in the next 36 hours.', 'Mặt Trời chưa lặn tại đây trong 36 giờ tới.')
      card(L('YOUR NIGHT SKY', 'BẦU TRỜI CỦA BẠN'), L(`Tonight in ${place.name.slice(0, 48)}`, `Đêm nay ở ${place.name.slice(0, 48)}`), detail, 'sky', () => actions.go('sky'))
    } else card(L('YOUR NIGHT SKY', 'BẦU TRỜI CỦA BẠN'), L('What’s above you tonight?', 'Tối nay, trên bầu trời có gì?'), L('Choose a place to find the Moon, planets and stars.', 'Chọn nơi quan sát để tìm Mặt Trăng, hành tinh và các vì sao.'), 'sky', () => actions.go('sky'))
    if (upcoming) {
      const event = upcoming, date = new Date(fromJD(event.jd)).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' })
      card(L('COMING UP', 'SẮP DIỄN RA'), event.title, `${date} · ${L('See this moment in 3D', 'Xem khoảnh khắc này trong 3D')}`, 'events', () => actions.event(event))
    }
    const reminders = read<{ t: number; title: string }[]>('issReminders')
    const pass = Array.isArray(reminders) ? reminders.filter(r => r && Number.isFinite(r.t) && r.t > Date.now() && typeof r.title === 'string').sort((a, b) => a.t - b.t)[0] : null
    const last = read<Destination>('atlas-last-destination')
    if (pass) card(L('YOUR ISS REMINDER', 'LƯỢT ISS BẠN ĐÃ LƯU'), pass.title.slice(0, 90), new Date(pass.t).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), 'iss', () => actions.pass(pass.t))
    else if (last && typeof last.name === 'string' && typeof last.id === 'string' && /^[\w-]{1,80}$/.test(last.id)) {
      card(L('CONTINUE EXPLORING', 'TIẾP TỤC KHÁM PHÁ'), last.name.slice(0, 65), L('Return to your last destination.', 'Trở lại điểm đến bạn vừa khám phá.'), 'resume', () => actions.go(last.id))
    }
    nav.setAttribute('aria-label', L('Your sky and recent discoveries', 'Bầu trời và khám phá gần đây'))
    landing.dataset.audience = visit.returning || userName ? 'returning' : 'new'
    if (visit.returning || userName) {
      const eyebrow = document.querySelector('#landing .eyebrow')!, dot = eyebrow.querySelector('.live-dot')!
      eyebrow.replaceChildren(dot, document.createTextNode(userName ? L(`Welcome back, ${userName}`, `Chào ${userName}`) : L('A new night. A new discovery.', 'Một đêm mới. Một khám phá mới.')))
    }
  }
  render()
  const timer = window.setTimeout(() => { if (current()) { upcoming = upcomingEvents(toJD(Date.now())).find(e => e.jd >= toJD(Date.now())); render() } }, 350)
  void readAccount().then(({ user }) => {
    if (!current() || !user) return
    const words = user.name.trim().split(/\s+/); userName = words[LANG === 'vi' ? words.length - 1 : 0].slice(0, 28); render()
  })
  const refresh = () => {
    if (document.hidden || !current()) return
    if (eventDay !== vietnamDay() || (upcoming && fromJD(upcoming.jd) <= Date.now())) {
      eventDay = vietnamDay(); upcoming = upcomingEvents(toJD(Date.now())).find(e => e.jd >= toJD(Date.now()))
    }
    render()
  }
  document.addEventListener('visibilitychange', refresh); addEventListener('storage', refresh)
  return {
    ready() { ready = true; if (current()) for (const b of nav.querySelectorAll<HTMLButtonElement>('button')) b.disabled = false },
    remember(id: string, name: string) { if (/^[\w-]{1,80}$/.test(id)) setLocal('atlas-last-destination', JSON.stringify({ id, name: name.slice(0, 90) })) },
    destroy() { destroyed = true; clearTimeout(timer); document.removeEventListener('visibilitychange', refresh); removeEventListener('storage', refresh) },
  }
}
