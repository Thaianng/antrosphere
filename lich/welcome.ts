import { toLunar } from '../src/lunar.ts'
import { initLandingMotion } from '../src/landing-motion.ts'
import { assembleCalendar } from './welcome-transition.ts'
import { readAccount, readHome, type Account, type HomeContext } from '../src/home-context.ts'
import { upcomingBirthdays, vietnamDay, toolLink, toolNames, type Tool } from '../src/home.ts'
import { getLocal, setLocal, type startVisit } from '../src/visits.ts'
import { cardOfDay, drawnName } from '../src/tarot.ts'
import { tetDay, tetYear } from '../src/tet.ts'
import { MIN_ENTRIES } from '../src/journal.ts'
import './welcome.css'

type WelcomeContext = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string; atlas: string; visit: ReturnType<typeof startVisit> }
const VISITED = 'calendar-welcomed-v1'

/** A contextual home on fresh root visits; explicit preferences and addresses for tools keep their direct routes. */
export function initWelcome({ VI, L, LOCALE, atlas, visit }: WelcomeContext, onEnter: () => void | Promise<void>) {
  const $ = (id: string) => document.getElementById(id)!
  const welcome = $('welcome')
  let entered = false, currentHome: HomeContext | null = null, currentUser: Account | null = null
  const visible = document.documentElement.classList.contains('calendar-welcome')
  if (visible) visit.track('landing', 'view')
  const motion = document.documentElement.classList.contains('calendar-welcome') ? initLandingMotion(welcome, {
    active: () => document.documentElement.classList.contains('calendar-welcome') && !welcome.classList.contains('welcome-assembling'),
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
  const renderDate = () => {
  const now = new Date(Date.now() + 7 * 3600e3)
  const y = now.getUTCFullYear(), m = now.getUTCMonth(), d = now.getUTCDate()
  const first = new Date(Date.UTC(y, m, 1)), lead = (first.getUTCDay() + 6) % 7
  $('welcome-month').textContent = first.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const grid = $('welcome-grid')
  grid.replaceChildren()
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
  }
  renderDate()

  const skyCard = document.querySelector<HTMLAnchorElement>('.welcome-sky-card')!
  const journalCard = document.querySelector<HTMLAnchorElement>('.welcome-journal-card')!
  const actions = $('welcome-actions'), preference = $('welcome-preference'), direct = $('welcome-direct') as HTMLInputElement
  direct.checked = getLocal('calendar-direct-v1') === '1'
  $('welcome-direct-label').textContent = L('Open the calendar directly next time', 'Lần sau vào thẳng lịch')
  direct.onchange = () => setLocal('calendar-direct-v1', direct.checked ? '1' : '0')
  actions.setAttribute('aria-label', L('Quick access', 'Lối vào nhanh'))
  const personalize = () => {
    if (entered) return
    const returning = visit.returning || !!currentUser, today = vietnamDay(), day = +today.slice(8)
    preference.hidden = !returning
    welcome.dataset.audience = returning ? 'returning' : 'new'
    if (returning) {
      const name = currentUser?.name.trim().split(/\s+/)[VI ? currentUser.name.trim().split(/\s+/).length - 1 : 0]?.slice(0, 28)
      $('welcome-title-first').textContent = name ? L(`Welcome back, ${name}.`, `Chào ${name}.`) : L('Welcome back.', 'Chào bạn trở lại.')
      $('welcome-title-second').textContent = L('A new day. Your own rhythm.', 'Một ngày mới. Nhịp của riêng bạn.')
      $('welcome-lead').textContent = L('Today’s calendar, the people you care about, and a little room to reflect. Pick up where you left off.', 'Lịch hôm nay, những người bạn quan tâm và một khoảng lặng cho mình. Tiếp tục từ điều bạn đang khám phá.')
      $('welcome-cta-label').textContent = L('Open today’s calendar', 'Vào lịch hôm nay')
      $('welcome-note').textContent = L('Your familiar tools are just a click away.', 'Những điều quen thuộc, chỉ cách một lần bấm.')
    }
    skyCard.href = '/cua-toi#natal'; skyCard.dataset.usageTarget = 'natal'
    $('welcome-sky-label').textContent = L('02 / YOUR BIRTH SKY', '02 / BẦU TRỜI NGÀY SINH')
    $('welcome-sky-title').textContent = L('The moment your story began.', 'Khoảnh khắc bạn đến với thế giới.')
    const upcoming = upcomingBirthdays(currentHome?.birthdays ?? [], today)[0]
    const reading = currentHome?.reading, resume = reading && toolLink(reading.kind, reading.id)
    if (upcoming && upcoming.days <= 30) {
      $('welcome-sky-label').textContent = L('02 / DAYS THAT MATTER', '02 / NHỮNG NGÀY ĐÁNG NHỚ')
      $('welcome-sky-title').textContent = `${L('Birthday', 'Sinh nhật')} ${upcoming.person.name.slice(0, 40)} · ${upcoming.days === 0 ? L('today', 'hôm nay') : L(`in ${upcoming.days} days`, `còn ${upcoming.days} ngày`)}`
      skyCard.href = `/?view=calendar&date=${upcoming.day}`; skyCard.dataset.usageTarget = 'birthdays'
    } else if (resume && reading) {
      const tool = reading.kind === 'numerology' ? 'num' : reading.kind as Tool
      $('welcome-sky-label').textContent = L('02 / PICK UP WHERE YOU LEFT OFF', '02 / TIẾP TỤC KHÁM PHÁ')
      $('welcome-sky-title').textContent = `${L(...toolNames[tool])} · ${reading.status === 'done' ? L('open your saved reading', 'mở lời giải đã lưu') : L('your reading is in progress', 'lời giải đang được viết')}`
      skyCard.href = resume; skyCard.dataset.usageTarget = tool
    }
    journalCard.href = '/cua-toi#journal-today'; journalCard.dataset.usageTarget = 'journal'
    $('welcome-journal-label').textContent = L('03 / YOUR JOURNAL', '03 / NHẬT KÝ CỦA BẠN')
    $('welcome-journal-title').textContent = currentHome?.journal.today ? L('Today is saved. Come back to your words.', 'Hôm nay đã được ghi lại. Đọc lại vài dòng của bạn.') : L('A moment to check in with yourself.', 'Một phút để lắng nghe mình.')
    const lookback = currentHome?.journal.months.find(m => m.count >= MIN_ENTRIES && (m.month !== today.slice(0, 7) ? day <= 7 : day >= 25))
    if (lookback) {
      $('welcome-journal-label').textContent = L('03 / A MONTH TO LOOK BACK ON', '03 / NHÌN LẠI MỘT THÁNG')
      $('welcome-journal-title').textContent = L(`${lookback.count} entries. Take a look at ${+lookback.month.slice(5)}/${lookback.month.slice(0, 4)}.`, `${lookback.count} trang nhật ký. Nhìn lại tháng ${+lookback.month.slice(5)}/${lookback.month.slice(0, 4)} nhé.`)
      journalCard.href = `/cua-toi?month=${lookback.month}#journal-lookback`; journalCard.dataset.usageTarget = 'lookback'
    }
    actions.replaceChildren(); actions.hidden = !returning
    const action = (text: string, href: string, target: string) => {
      const a = document.createElement('a'); a.textContent = text; a.href = href; a.dataset.usageTarget = target; actions.append(a)
    }
    if (returning) {
      action(L('Your day →', 'Hôm nay của bạn →'), '/cua-toi#me-today', 'today')
      const last = getLocal('tool'), lastLink = last && toolLink(last)
      if (resume && reading) action(L('Open saved reading →', 'Mở lời giải đã lưu →'), resume, reading.kind === 'numerology' ? 'num' : reading.kind)
      else if (lastLink && last) action(L(`Continue ${toolNames[last as Tool][0]} →`, `Tiếp tục ${toolNames[last as Tool][1]} →`), lastLink, last)
      const now = new Date(today + 'T00:00:00Z'), tet = tetDay(tetYear(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate()))
      const untilTet = Math.round((Date.UTC(tet[0], tet[1] - 1, tet[2]) - +now) / 864e5)
      if (untilTet >= 0 && untilTet <= 45) action(L(`Tết · ${untilTet} days away →`, `Tết · còn ${untilTet} ngày →`), '/?view=calendar#tet', 'calendar')
      else if (lookback) action(L('Look back on your month →', 'Nhìn lại tháng →'), journalCard.href, 'lookback')
    }
    if (currentUser) {
      const birth = currentHome?.birthdays.find(p => p.self)?.date ?? getLocal('me-birth') ?? ''
      $('welcome-note').textContent = L(`Today’s card: ${drawnName(cardOfDay(`${+today.slice(0, 4)}-${+today.slice(5, 7)}-${+today.slice(8)}`, birth), 'en')}.`, `Lá bài hôm nay: ${drawnName(cardOfDay(`${+today.slice(0, 4)}-${+today.slice(5, 7)}-${+today.slice(8)}`, birth), 'vi')}.`)
    }
  }
  personalize()
  if (visible) void readAccount().then(async ({ user }) => {
    if (entered) return
    currentUser = user; personalize()
    currentHome = await readHome(); personalize()
  })
  let shownDay = vietnamDay()
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !entered && shownDay !== vietnamDay()) {
      shownDay = vietnamDay(); renderDate(); currentHome = null; personalize()
      void readHome(true).then(home => { currentHome = home; personalize() })
    }
  })

  const remember = () => { try { localStorage.setItem(VISITED, '1') } catch { /* entering still works without storage */ } }
  const enter = () => {
    if (entered) return
    entered = true
    remember()
    visit.track('landing', 'enter', 'calendar'); visit.track('calendar', 'view')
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
    assembleCalendar(welcome, finish)
  }
  document.querySelectorAll<HTMLButtonElement>('[data-welcome-enter]').forEach(button => { button.onclick = enter })
  welcome.addEventListener('click', e => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[data-usage-target]')
    if (link) { remember(); visit.track('landing', 'feature', link.dataset.usageTarget as Parameters<typeof visit.track>[2]) }
  })
  if (!document.documentElement.classList.contains('calendar-welcome')) {
    entered = true
    void onEnter()
  }
}
