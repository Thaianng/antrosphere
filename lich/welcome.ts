import { toLunar } from '../src/lunar.ts'
import { initLandingMotion } from '../src/landing-motion.ts'
import './welcome.css'

type WelcomeContext = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string; atlas: string }
const VISITED = 'calendar-welcomed-v1'

/** A first-visit introduction; saved visits and addresses for tools keep their direct routes. */
export function initWelcome({ VI, L, LOCALE, atlas }: WelcomeContext, onEnter: () => void | Promise<void>) {
  const $ = (id: string) => document.getElementById(id)!
  const welcome = $('welcome')
  const motion = document.documentElement.classList.contains('calendar-welcome') ? initLandingMotion(welcome, {
    active: () => document.documentElement.classList.contains('calendar-welcome') && !welcome.classList.contains('welcome-leaving'),
    reveal: '.welcome-header, .welcome-copy > :not([data-motion-title]), .welcome-preview, .welcome-footer',
  }) : null
  const copy: [string, string, string][] = [
    ['welcome-eyebrow', 'A DAILY RHYTHM. A PERSONAL SKY.', 'MỘT NHỊP SỐNG. MỘT KHOẢNG TRỜI.'],
    ['welcome-title-first', 'A vast sky.', 'Bầu trời rộng lớn.'],
    ['welcome-title-second', 'A little space of your own.', 'Một góc trời của riêng bạn.'],
    ['welcome-lead', 'Follow the lunar calendar, discover the sky at your birth, and keep the days that matter close.', 'Xem lịch âm, khám phá bầu trời ngày sinh và ghi lại những ngày đáng nhớ.'],
    ['welcome-cta-label', 'Discover your day', 'Khám phá ngày của bạn'],
    ['welcome-skip-label', 'Calendar', 'Vào lịch'],
    ['welcome-note', 'Start exploring. No account needed.', 'Bắt đầu khám phá, chưa cần tài khoản.'],
    ['welcome-moon-label', 'ONE MOON. YOUR OWN STORY.', 'CÙNG MỘT MẶT TRĂNG. MỘT CÂU CHUYỆN RIÊNG.'],
    ['welcome-today-label', '01 / YOUR CALENDAR', '01 / LỊCH HÔM NAY'],
    ['welcome-sky-label', '02 / YOUR BIRTH SKY', '02 / BẦU TRỜI NGÀY SINH'],
    ['welcome-sky-title', 'The moment your story began.', 'Khoảnh khắc bạn đến với thế giới.'],
    ['welcome-journal-label', '03 / YOUR JOURNAL', '03 / NHẬT KÝ CỦA BẠN'],
    ['welcome-journal-title', 'A moment to check in with yourself.', 'Một phút để lắng nghe mình.'],
    ['welcome-footer-note', 'From the rhythm of the Moon to the days of your life.', 'Từ nhịp Mặt Trăng đến những ngày của bạn.'],
    ['welcome-revisit', 'Introduction', 'Giới thiệu'],
  ]
  for (const [id, en, vi] of copy) $(id).textContent = L(en, vi)
  const atlasLink = $('welcome-atlas') as HTMLAnchorElement
  atlasLink.href = atlas
  atlasLink.replaceChildren(document.createTextNode(L('Explore the universe ', 'Khám phá vũ trụ ')))
  const arrow = document.createElement('span')
  arrow.setAttribute('aria-hidden', 'true')
  arrow.textContent = '↗'
  atlasLink.append(arrow)
  const lang = $('welcome-lang')
  lang.textContent = VI ? 'EN' : 'VI'
  lang.setAttribute('aria-label', L('Switch to Vietnamese', 'Chuyển sang tiếng Anh'))
  lang.onclick = () => {
    try { localStorage.setItem('lang', VI ? 'en' : 'vi') } catch { /* storage can be disabled */ }
    location.reload()
  }
  document.querySelector('.welcome-nav')!.setAttribute('aria-label', L('Navigation', 'Điều hướng'))
  document.querySelector('.welcome-skip')!.setAttribute('aria-label', L('Open calendar', 'Vào lịch'))

  // Use the same Vietnamese civil day and lunar calculations as the calendar itself.
  const now = new Date(Date.now() + 7 * 3600e3)
  const y = now.getUTCFullYear(), m = now.getUTCMonth(), d = now.getUTCDate()
  const first = new Date(Date.UTC(y, m, 1)), lead = (first.getUTCDay() + 6) % 7
  $('welcome-month').textContent = first.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const grid = $('welcome-grid')
  const weekdays = VI ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  for (const day of weekdays) {
    const cell = document.createElement('span')
    cell.className = 'welcome-weekday'
    cell.textContent = day
    grid.append(cell)
  }
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  for (let i = 0; i < Math.ceil((lead + days) / 7) * 7; i++) {
    const cell = document.createElement('span'), day = i - lead + 1
    if (day > 0 && day <= days) cell.textContent = String(day)
    if (day === d) cell.className = 'is-today'
    grid.append(cell)
  }
  const lunar = toLunar(d, m + 1, y)
  $('welcome-lunar').textContent = L(`Today · Lunar ${lunar.day}/${lunar.month}${lunar.leap ? ' (leap)' : ''}`, `Hôm nay · ${lunar.day}/${lunar.month} âm lịch${lunar.leap ? ' (nhuận)' : ''}`)

  let entered = false
  const remember = () => { try { localStorage.setItem(VISITED, '1') } catch { /* entering still works without storage */ } }
  const enter = () => {
    if (entered) return
    entered = true
    remember()
    const finish = () => {
      document.documentElement.classList.remove('calendar-welcome')
      motion?.destroy()
      const url = new URL(location.href)
      if (url.searchParams.has('intro')) { url.searchParams.delete('intro'); history.replaceState(null, '', url) }
      window.scrollTo(0, 0)
      const title = $('m-title')
      title.tabIndex = -1
      title.focus({ preventScroll: true })
      void onEnter()
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish()
    else {
      welcome.inert = true
      welcome.classList.add('welcome-leaving')
      setTimeout(finish, 340)
    }
  }
  document.querySelectorAll<HTMLButtonElement>('[data-welcome-enter]').forEach(button => { button.onclick = enter })
  document.querySelectorAll<HTMLAnchorElement>('.welcome-preview[href]').forEach(link => { link.addEventListener('click', remember) })
  if (!document.documentElement.classList.contains('calendar-welcome')) {
    entered = true
    void onEnter()
  }
}
