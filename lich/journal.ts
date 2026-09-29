// The reflection journal (signed in): an entry for today in "Your day" and for the chosen day in the Day tab, the days
// with an entry marked in the month, and a look back at a month written by the language model. Entries are kept by
// month once fetched; a box keeps what's being typed until it's shown another day, and saves when it loses focus.
type Ctx = { VI: boolean; L: (en: string, vi: string) => string; api: (path: string, method?: string, body?: unknown) => Promise<Response>; login: () => void }
type R = { id: number; status: string; text?: string | null; position?: number }

const MAX = 2000, MIN = 3
const vnDay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }

export function initJournal({ VI, L, api, login }: Ctx, onChange: () => void) {
  const months = new Map<string, Map<string, string>>(), pending = new Map<string, Promise<Map<string, string> | null>>()
  let signedIn: boolean | null = null // unknown until the first answer
  /** A month's entries (day → text), fetched once; null when signed out or offline. */
  const month = (m: string) => {
    if (months.has(m)) return Promise.resolve(months.get(m)!)
    if (!pending.has(m)) pending.set(m, api(`journal?month=${m}`).then(async (r) => {
      signedIn = r.status !== 401
      if (!r.ok) return null
      const e = new Map((await r.json() as { entries: { day: string; text: string }[] }).entries.map((x) => [x.day, x.text]))
      months.set(m, e); onChange(); return e
    }).catch(() => null).finally(() => pending.delete(m)))
    return pending.get(m)!
  }

  /** An entry box: `show(day)` points it at a day (nothing happens if it's already there, so typing is kept). The one in
   *  "Your day" (today) carries a prompt and asks to sign in; the Day tab's stays hidden when signed out. */
  const box = (today: boolean) => {
    const root = el('div', 'jr'), head = el('h3', 'jr-h'), ask = el('p', 'jr-ask'), ta = el('textarea'), foot = el('div', 'jr-foot'), save = el('button', 'pill jr-save'), state = el('small', 'jr-state')
    ta.maxLength = MAX; ta.rows = 4; ta.placeholder = L('A few lines on your day: what happened, how you felt, what you are grateful for…', 'Vài dòng về ngày của bạn: chuyện gì đã xảy ra, bạn thấy thế nào, điều bạn biết ơn…')
    save.type = 'button'; save.textContent = L('Save', 'Lưu')
    foot.append(save, state); root.append(head, ask, ta, foot); root.hidden = true
    let day = '', kept = ''
    const dirty = () => ta.value.trim() !== kept
    const put = async () => {
      if (!day || !dirty()) return
      const d = day, text = ta.value.trim()
      save.disabled = true; state.textContent = L('Saving…', 'Đang lưu…')
      const r = await api(`journal/${d}`, 'PUT', { text }).catch(() => null)
      save.disabled = false
      if (r?.status === 401) { signedIn = false; return show(d, true) }
      if (!r?.ok) { state.textContent = L("Couldn't save; try again.", 'Chưa lưu được, bạn thử lại nhé.'); return }
      const m = months.get(d.slice(0, 7)); if (text) m?.set(d, text); else m?.delete(d)
      if (d === day) { kept = text; state.textContent = text ? L('Saved', 'Đã lưu') : L('Cleared', 'Đã xoá') }
      onChange(); dispatchEvent(new CustomEvent('journal', { detail: d }))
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
        ta.hidden = true; save.textContent = L('Sign in to keep a journal', 'Đăng nhập để viết nhật ký'); save.onclick = login; state.textContent = ''
        return
      }
      ta.hidden = false; save.textContent = L('Save', 'Lưu'); save.onclick = put
      root.hidden = !m || d > vnDay()
      kept = ta.value = m?.get(d) ?? ''; state.textContent = ''
    }
    // the other box saved this day: show its text
    addEventListener('journal', (e) => { const d = (e as CustomEvent<string>).detail; if (d === day && !dirty()) { kept = ta.value = months.get(d.slice(0, 7))?.get(d) ?? '' } })
    return { root, show }
  }

  /** The look back at a month: this month or last, the one kept shown, a button to ask for it. */
  const lookBack = () => {
    const root = el('div', 'jr-back'), head = el('h3', 'jr-h', L('Look back on a month', 'Nhìn lại một tháng')), row = el('div', 'jr-back-row'), pick = el('select'), btn = el('button', 'pill jr-ai', L('Look back with AI', 'AI nhìn lại tháng này')), out = el('div', 'jr-out')
    const now = vnDay(), [y, m] = now.split('-').map(Number), prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
    for (const [v, t] of [[now.slice(0, 7), L('This month', 'Tháng này')], [prev, L('Last month', 'Tháng trước')]]) pick.add(new Option(`${t} (${+v.slice(5)}/${v.slice(0, 4)})`, v))
    pick.setAttribute('aria-label', L('Month', 'Tháng'))
    row.append(pick, btn); root.append(head, el('p', 'note', L(`Written by a language model from that month's entries (at least ${MIN}); they are sent to it only when you ask. It can be wrong; it is not advice.`, `Mô hình ngôn ngữ đọc các trang nhật ký của tháng (cần ít nhất ${MIN} trang) và viết lời nhìn lại; nhật ký chỉ được gửi đi khi bạn bấm. Có thể sai, không phải lời khuyên chuyên môn.`)), row, out)
    let watching = 0
    const say = (t: string) => out.replaceChildren(el('p', 'note', t))
    const render = (r: R | null) => {
      watching = r && (r.status === 'queued' || r.status === 'running') ? r.id : 0
      btn.textContent = r?.status === 'done' ? L('Write it again', 'Viết lại') : L('Look back with AI', 'AI nhìn lại tháng này')
      if (!r) return out.replaceChildren()
      if (r.status === 'failed') return say(L("The model couldn't write it; try again.", 'Mô hình chưa viết được, bạn thử lại nhé.'))
      if (r.status !== 'done' || !r.text) {
        say(r.status === 'running' ? L('Reading your month…', 'AI đang đọc tháng của bạn…') : L(`In the queue (${r.position ?? '…'})…`, `Đang xếp hàng (thứ ${r.position ?? '…'})…`))
        const id = r.id
        setTimeout(async () => { if (watching !== id) return; const d = await (await api(`readings/${id}`).catch(() => null))?.json().catch(() => null); if (watching === id && d?.reading) render(d.reading) }, 3000)
        return
      }
      out.replaceChildren(...r.text.split('\n').map((x) => x.replace(/\*\*/g, '').trim()).filter(Boolean).map((x) => /^#+\s/.test(x) ? el('h4', '', x.replace(/^#+\s*/, '')) : el('p', '', x)))
    }
    root.hidden = true // until it's known that someone is signed in
    const load = async () => {
      watching = 0; out.replaceChildren()
      const r = await api(`journal/summary?month=${pick.value}`).catch(() => null)
      root.hidden = !r?.ok
      if (r?.ok) render((await r.json() as { reading: R | null }).reading)
    }
    pick.onchange = load
    btn.onclick = async () => {
      btn.disabled = true
      const r = await api('journal/summary', 'POST', { month: pick.value, lang: VI ? 'vi' : 'en' }).catch(() => null)
      btn.disabled = false
      if (!r) return say(L('No connection; try again.', 'Mất kết nối, bạn thử lại nhé.'))
      if (r.status === 401) return login()
      if (r.status === 409) return say(L(`Write at least ${MIN} entries in that month first.`, `Cần ít nhất ${MIN} trang nhật ký trong tháng đó.`))
      if (!r.ok) return say(L('AI readings are unavailable right now.', 'Luận giải AI đang tạm dừng.'))
      render((await r.json() as { reading: R }).reading)
    }
    return { root, load }
  }

  return {
    box, lookBack,
    /** The days of a month (1–31) with an entry; fetches the month (and redraws through onChange) the first time. */
    days(y: number, m: number) {
      const k = `${y}-${String(m).padStart(2, '0')}`, e = months.get(k)
      if (!e) { if (signedIn !== false) month(k); return new Set<number>() }
      return new Set([...e.keys()].map((d) => +d.slice(8)))
    },
    get signedIn() { return signedIn },
  }
}
