// The reflection journal (signed in): an entry for today in "Your day" and for the chosen day in the Day tab, the days
// with an entry marked in the month, and a look back at a month written by the language model. Entries are kept by
// month once fetched; a box keeps what's being typed until it's shown another day, and saves when it loses focus.
type Ctx = { VI: boolean; L: (en: string, vi: string) => string; api: (path: string, method?: string, body?: unknown) => Promise<Response>; login: () => void }
type R = { id: number; status: string; text?: string | null; position?: number }
type E = { text: string; mood: number | null }
import { AI_CALLS_PER_DAY } from '../src/ai-quota.ts'
import { moodTests, MIN_PER_GROUP, type Test } from '../src/mood.ts'
import { postAi, refreshAiQuota } from './ai-quota.ts'

const MAX = 2000, MIN = 3
const vnDay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }

export function initJournal({ VI, L, api, login }: Ctx, onChange: () => void) {
  const months = new Map<string, Map<string, E>>(), pending = new Map<string, Promise<Map<string, E> | null>>()
  let signedIn: boolean | null = null // unknown until the first answer
  /** A month's entries (day → text), fetched once; null when signed out or offline. */
  const month = (m: string) => {
    if (months.has(m)) return Promise.resolve(months.get(m)!)
    if (!pending.has(m)) pending.set(m, api(`journal?month=${m}`).then(async (r) => {
      signedIn = r.status !== 401
      if (!r.ok) return null
      const e = new Map((await r.json() as { entries: { day: string; text: string; mood: number | null }[] }).entries.map((x) => [x.day, { text: x.text, mood: x.mood ?? null }]))
      months.set(m, e); onChange(); return e
    }).catch(() => null).finally(() => pending.delete(m)))
    return pending.get(m)!
  }

  /** An entry box: `show(day)` points it at a day (nothing happens if it's already there, so typing is kept). The one in
   *  "Your day" (today) carries a prompt and asks to sign in; the Day tab's stays hidden when signed out. */
  const box = (today: boolean) => {
    const MOODS: [string, string][] = [['Very bad', 'Rất tệ'], ['Bad', 'Tệ'], ['So-so', 'Bình thường'], ['Good', 'Tốt'], ['Very good', 'Rất tốt']]
    // five stars in one row; the chosen word beside them, so the stars are never the only label
    const moodRow = el('div', 'jr-mood'), stars = el('div', 'jr-stars'), moodWord = el('b', 'jr-mood-w')
    const moodBtns = MOODS.map(([en, vi], i) => { const b = el('button', '', '★'); b.type = 'button'; b.dataset.m = String(i + 1); b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', `${i + 1}/5 · ${L(en, vi)}`); return b })
    stars.setAttribute('role', 'group'); stars.setAttribute('aria-label', L('How did the day feel?', 'Ngày này bạn thấy thế nào?'))
    stars.append(...moodBtns)
    moodRow.append(el('span', '', L('How did the day feel?', 'Ngày này bạn thấy thế nào?')), stars, moodWord)
    let mood: number | null = null, keptMood: number | null = null
    const paint = () => {
      moodBtns.forEach((b) => { b.setAttribute('aria-pressed', String(+b.dataset.m! === mood)); b.classList.toggle('on', mood !== null && +b.dataset.m! <= mood) })
      moodWord.textContent = mood ? L(...MOODS[mood - 1]) : L('tap a star', 'chạm vào sao')
    }
    for (const b of moodBtns) b.onclick = () => { mood = mood === +b.dataset.m! ? null : +b.dataset.m!; paint(); put() }
    const root = el('div', 'jr'), head = el('h3', 'jr-h'), ask = el('p', 'jr-ask'), ta = el('textarea'), foot = el('div', 'jr-foot'), save = el('button', 'pill jr-save'), state = el('small', 'jr-state')
    if (today) root.id = 'journal-today'
    ta.maxLength = MAX; ta.rows = 4; ta.placeholder = L('A few lines on your day: what happened, how you felt, what you are grateful for…', 'Vài dòng về ngày của bạn: chuyện gì đã xảy ra, bạn thấy thế nào, điều bạn biết ơn…')
    save.type = 'button'; save.textContent = L('Save', 'Lưu')
    foot.append(save, state); root.append(head, moodRow, ask, ta, foot); root.hidden = true
    let day = '', kept = ''
    const dirty = () => ta.value.trim() !== kept || mood !== keptMood
    const put = async () => {
      if (!day || !dirty()) return
      const d = day, text = ta.value.trim()
      save.disabled = true; state.textContent = L('Saving…', 'Đang lưu…')
      const md = mood, r = await api(`journal/${d}`, 'PUT', { text, mood: md }).catch(() => null)
      save.disabled = false
      if (r?.status === 401) { signedIn = false; return show(d, true) }
      if (!r?.ok) { state.textContent = L("Couldn't save; try again.", 'Chưa lưu được, bạn thử lại nhé.'); return }
      const m = months.get(d.slice(0, 7)); if (text || md !== null) m?.set(d, { text, mood: md }); else m?.delete(d)
      if (d === day) { kept = text; keptMood = md; state.textContent = text || md !== null ? L('Saved', 'Đã lưu') : L('Cleared', 'Đã xoá') }
      onChange(); dispatchEvent(new CustomEvent('journal', { detail: d }))
      if (text || md !== null) dispatchEvent(new CustomEvent('usage-complete', { detail: 'journal' }))
    }
    save.onclick = put
    ta.onblur = put
    ta.oninput = () => { state.textContent = dirty() ? L('Not saved yet', 'Chưa lưu') : '' }
    const show = async (d: string, force = false, prompt = '') => {
      if (today) ask.textContent = prompt
      ask.hidden = !prompt
      if (d === day && !force) return
      if (day && dirty()) await put() // leaving a day: keep what was typed
      day = d
      root.hidden = d > vnDay()
      head.textContent = d === vnDay() ? L("Today's journal", 'Nhật ký hôm nay') : L('Journal for this day', 'Nhật ký ngày này')
      const m = await month(d.slice(0, 7))
      if (d !== day) return
      if (signedIn === false) {
        root.hidden = !today
        ta.hidden = moodRow.hidden = true; save.textContent = L('Sign in to keep a journal', 'Đăng nhập để viết nhật ký'); save.onclick = login; state.textContent = ''
        return
      }
      ta.hidden = moodRow.hidden = false; save.textContent = L('Save', 'Lưu'); save.onclick = put
      root.hidden = !m || d > vnDay()
      kept = ta.value = m?.get(d)?.text ?? ''; keptMood = mood = m?.get(d)?.mood ?? null; paint(); state.textContent = ''
      if (today) dispatchEvent(new Event('home-anchor-ready'))
    }
    // the other box saved this day: show its text
    addEventListener('journal', (e) => { const d = (e as CustomEvent<string>).detail; if (d === day && !dirty()) { const e = months.get(d.slice(0, 7))?.get(d); kept = ta.value = e?.text ?? ''; keptMood = mood = e?.mood ?? null; paint() } })
    return { root, show }
  }

  /** The look back at a month: this month or last, the one kept shown, a button to ask for it. */
  const lookBack = () => {
    const root = el('div', 'jr-back'), head = el('h3', 'jr-h', L('Look back on a month', 'Nhìn lại một tháng')), row = el('div', 'jr-back-row'), pick = el('select'), btn = el('button', 'pill jr-ai', L('Look back with AI', 'AI nhìn lại tháng này')), out = el('div', 'jr-out')
    const now = vnDay(), [y, m] = now.split('-').map(Number), prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
    root.id = 'journal-lookback'
    btn.id = 'journal-ai'
    btn.title = L(`Uses one of your account’s ${AI_CALLS_PER_DAY} free AI calls today. Resets at 00:00 Vietnam time.`, `Dùng một trong ${AI_CALLS_PER_DAY} lượt AI miễn phí hôm nay. Cấp lại lúc 00:00 giờ Việt Nam.`)
    for (const [v, t] of [[now.slice(0, 7), L('This month', 'Tháng này')], [prev, L('Last month', 'Tháng trước')]]) pick.add(new Option(`${t} (${+v.slice(5)}/${v.slice(0, 4)})`, v))
    const askedMonth = new URLSearchParams(location.search).get('month')
    if (askedMonth === now.slice(0, 7) || askedMonth === prev) pick.value = askedMonth
    pick.setAttribute('aria-label', L('Month', 'Tháng'))
    row.append(pick, btn); root.append(head, el('p', 'note', L(`Written by a language model from that month's entries (at least ${MIN}); they are sent to it only when you ask. It can be wrong; it is not advice.`, `Mô hình ngôn ngữ đọc các trang nhật ký của tháng (cần ít nhất ${MIN} trang) và viết lời nhìn lại; nhật ký chỉ được gửi đi khi bạn bấm. Có thể sai, không phải lời khuyên chuyên môn.`)), row, out)
    let watching = 0
    const say = (t: string) => out.replaceChildren(el('p', 'note', t))
    const render = (r: R | null) => {
      watching = r && (r.status === 'queued' || r.status === 'running') ? r.id : 0
      btn.textContent = r?.status === 'done' ? L('Write it again', 'Viết lại') : L('Look back with AI', 'AI nhìn lại tháng này')
      if (!r) return out.replaceChildren()
      if (r.status === 'failed') { refreshAiQuota(); return say(L("The model couldn't write it; try again.", 'Mô hình chưa viết được, bạn thử lại nhé.')) }
      if (r.status !== 'done' || !r.text) {
        say(r.status === 'running' ? L('Reading your month…', 'AI đang đọc tháng của bạn…') : L(`In the queue (${r.position ?? '…'})…`, `Đang xếp hàng (thứ ${r.position ?? '…'})…`))
        const id = r.id
        setTimeout(async () => { if (watching !== id) return; const d = await (await api(`readings/${id}`).catch(() => null))?.json().catch(() => null); if (watching === id && d?.reading) render(d.reading) }, 3000)
        return
      }
      out.replaceChildren(...r.text.split('\n').map((x) => x.replace(/\*\*/g, '').trim()).filter(Boolean).map((x) => /^#+\s/.test(x) ? el('h4', '', x.replace(/^#+\s*/, '')) : el('p', '', x)))
      dispatchEvent(new CustomEvent('usage-complete', { detail: 'lookback' }))
    }
    root.hidden = true // until it's known that someone is signed in
    const load = async () => {
      watching = 0; out.replaceChildren()
      const r = await api(`journal/summary?month=${pick.value}`).catch(() => null)
      root.hidden = !r?.ok
      if (r?.ok) render((await r.json() as { reading: R | null }).reading)
      dispatchEvent(new Event('home-anchor-ready'))
    }
    pick.onchange = load
    btn.onclick = async () => {
      btn.disabled = true
      const r = await postAi('journal/summary', JSON.stringify({ month: pick.value, lang: VI ? 'vi' : 'en' })).catch(() => null)
      btn.disabled = false
      if (!r) return say(L('No connection; try again.', 'Mất kết nối, bạn thử lại nhé.'))
      if (r.status === 401) return login()
      if (r.status === 429) {
        const { limit } = await r.json() as { limit: number }
        return say(L(`You've used all ${limit} free AI calls today; they reset at 00:00 Vietnam time. Saved readings remain available.`, `Bạn đã dùng hết ${limit} lượt AI miễn phí hôm nay; cấp lại lúc 00:00 giờ Việt Nam. Bài đã lưu vẫn mở được.`))
      }
      if (r.status === 409) return say(L(`Write at least ${MIN} entries in that month first.`, `Cần ít nhất ${MIN} trang nhật ký trong tháng đó.`))
      if (!r.ok) return say(L('AI readings are unavailable right now.', 'Luận giải AI đang tạm dừng.'))
      render((await r.json() as { reading: R }).reading)
    }
    return { root, load }
  }

  /** "Test it yourself": the moods set against the almanac, the Moon and the card of the day (src/mood.ts), with the
   *  weekend as the control. Folded until opened; worked out again when a mood is saved. */
  const selfTest = () => {
    const root = el('details', 'jr-test'), sum = el('summary', '', L('Test it yourself: does the almanac match your days?', 'Tự kiểm chứng: lịch có đúng với ngày của bạn không?')), body = el('div')
    root.append(sum, body); root.hidden = true
    const TEXT: Record<Test['verdict'], [string, string]> = {
      few: ['Not enough days yet', 'Chưa đủ ngày để so'], none: ['No real difference: within what chance alone gives', 'Không khác biệt thật: chênh lệch nằm trong mức ngẫu nhiên'],
      maybe: ['A hint of a difference, but it could be chance (with several comparisons, one often is)', 'Có dấu hiệu khác, nhưng có thể do ngẫu nhiên (so nhiều thứ thì hay có một cái như vậy)'], clear: ['A real difference in your days', 'Khác biệt rõ trong các ngày của bạn'],
    }
    const track = el('div', 'jr-track'), dots = el('div', 'jr-dots'), prev = el('button', 'jr-nav', '‹'), next = el('button', 'jr-nav', '›'), count = el('span', 'jr-count')
    prev.type = next.type = 'button'; prev.setAttribute('aria-label', L('Previous comparison', 'Phép so trước')); next.setAttribute('aria-label', L('Next comparison', 'Phép so sau'))
    track.tabIndex = 0; track.setAttribute('aria-label', L('Comparisons, swipe sideways', 'Các phép so, vuốt ngang để xem'))
    const nav = el('div', 'jr-navrow'); nav.append(prev, dots, count, next)
    const at = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth))
    const go = (i: number) => track.scrollTo({ left: i * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    const mark = () => { const i = at(), n = track.children.length; count.textContent = `${i + 1}/${n}`; [...dots.children].forEach((d, j) => d.classList.toggle('on', j === i)); prev.disabled = i === 0; next.disabled = i >= n - 1 }
    prev.onclick = () => go(at() - 1); next.onclick = () => go(at() + 1)
    track.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true })
    const bar = (g: Test['a']) => { const w = el('div', 'jr-bar'), f = el('i'); f.style.width = `${g.n ? ((g.mean - 1) / 4) * 100 : 0}%`; w.append(el('span', '', `${g.label[VI ? 0 : 1]} · ${g.n} ${L('days', 'ngày')}`), f, el('b', '', g.n ? g.mean.toFixed(2) : '–')); return w }
    const run = async () => {
      const r = await api('journal/moods').catch(() => null)
      root.hidden = !r?.ok
      if (!r?.ok) return
      const rows = (await r.json() as { moods: { day: string; mood: number }[] }).moods
      let birth = ''
      try { birth = localStorage.getItem('me-birth') ?? '' } catch { /* none */ }
      const tests = moodTests(rows, birth)
      const how = el('details', 'jr-how')
      how.append(el('summary', '', L('How to read this', 'Cách đọc')), el('p', 'note', L(`Each comparison needs at least ${MIN_PER_GROUP} rated days on both sides. Weekends against weekdays is the control: if it shows a difference and the almanac doesn't, you have your answer. Knowing a day is "bad" can itself sour it, so rate the day before looking.`,
        `Mỗi phép so cần ít nhất ${MIN_PER_GROUP} ngày đã chấm ở cả hai phía. Cuối tuần so với ngày thường là phép đối chứng: nếu nó thấy khác mà lịch thì không, bạn đã có câu trả lời. Biết trước một ngày "xấu" có thể tự làm mình buồn hơn, nên hãy chấm trước khi xem lịch.`)))
      track.replaceChildren(...tests.map((t) => {
          const c = el('div', `jr-t ${t.verdict}${t.control ? ' control' : ''}`)
          c.append(el('h4', '', t.name[VI ? 0 : 1]), bar(t.a), bar(t.b), el('p', '', `${TEXT[t.verdict][VI ? 1 : 0]}${t.p !== null ? ` (${L('difference', 'chênh')} ${t.diff >= 0 ? '+' : ''}${t.diff.toFixed(2)}, p = ${t.p < 0.001 ? '< 0.001' : t.p.toFixed(3)})` : ''}`))
          return c
        }))
      dots.replaceChildren(...tests.map((_, i) => { const d = el('button'); d.type = 'button'; d.setAttribute('aria-label', `${i + 1}/${tests.length}`); d.onclick = () => go(i); return d }))
      body.replaceChildren(el('p', 'note', L(`Your own rated days (${rows.length} so far) set against what the almanac says. Swipe for each comparison.`, `Các ngày bạn đã chấm (${rows.length} ngày) đặt cạnh điều lịch nói. Vuốt ngang để xem từng phép so.`)), track, nav, how)
      mark()
    }
    root.addEventListener('toggle', () => { if (root.open) run() })
    addEventListener('journal', () => { if (root.open) run() })
    api('journal/moods').then((r) => { root.hidden = !r?.ok }).catch(() => {})
    return { root }
  }

  return {
    box, lookBack, selfTest,
    /** The days of a month (1–31) with an entry; fetches the month (and redraws through onChange) the first time. */
    days(y: number, m: number) {
      const k = `${y}-${String(m).padStart(2, '0')}`, e = months.get(k)
      if (!e) { if (signedIn !== false) month(k); return new Set<number>() }
      return new Set([...e.keys()].map((d) => +d.slice(8)))
    },
    get signedIn() { return signedIn },
  }
}
