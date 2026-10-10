// AI readings, for any chart on the page (the birth chart, the Tử Vi chart): ask for one, follow it through the server's
// queue (oldest first), show it as a lead and cards with its sources set quieter, and list the ones kept in the account.
// Under a finished reading, up to five follow-up questions on it (src/ask.ts), answered through the same queue.
type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Birth = Record<string, any> & { name: string; date: string; time: string }
/** Icons for the AI reading's five parts: overview, personality, feelings, work, growth (for Tử Vi: overview, character, family, career, the years ahead). */
export const AI_ICONS = ['<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>', '<path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-4 3-6 7-6 0 4-3 6-7 6z"/>']
type Question = { id: number; question: string; section?: string | null; status: string; answer?: string | null; position?: number }
export type Reading = { id: number; birth: Birth; lang: string; status: string; text?: string | null; position?: number; created: number; questions?: Question[]; asksLeft?: number; asksPerDay?: number }
const MAX_QUESTION = 500 // as src/ask.ts (not imported: it would pull the chart code into the page twice)
const ICON_CHAT = '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/>'
const ICON_AI = '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>'

export interface AiOptions {
  ctx: Ctx
  /** the element ids: the output, the call to action (intro + button), the button, the saved list */
  out: string; cta: string; btn: string; saved: string
  /** this panel's readings ('natal' readings were saved before kinds existed, so have none) */
  kind: 'natal' | 'tuvi' | 'tarot' | 'iching' | 'couple' | 'numerology' | 'year'
  /** the request body for the chart on screen (without lang), or null when it's incomplete */
  request(): Birth | null
  /** what makes two births the same chart */
  key(b: Birth): string
  /** "name · when · where" for the list and the reading's header */
  label(b: Birth): string
  /** put a saved reading's birth back into the form (after the reading is shown) */
  open(b: Birth): void
  icons: string[]
  note: [string, string]
  /** example questions, offered under a reading */
  examples: [string, string][]
  /** the reading's parts by language, in order (Tử Vi): each card gets "Ask about this part" and, with `rate`, the feedback buttons */
  parts?: { vi: string[]; en: string[] }
  rate?(reading: Reading, i: number): HTMLElement
  /** to sign in again, the form kept (Tử Vi) */
  login?(): void
}

export function aiReadings(o: AiOptions) {
  const { L, VI } = o.ctx
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const out = $(o.out), btn = $<HTMLButtonElement>(o.btn)
  const api = (path: string, method = 'GET', body?: unknown) => fetch(`/api/${path}`, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }).catch(() => null)
  const mine = (b: Birth) => (b.kind ?? 'natal') === o.kind
  let shown = '', watching = 0, openedFromLink = false
  const say = (t: string) => { const p = document.createElement('p'); p.className = 'note'; p.textContent = t; out.replaceChildren(p); out.hidden = false }
  const action = (text: string, go: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill alt'; b.textContent = text; b.onclick = go; return b }
  const retry = () => action(L('Try again', 'Thử lại'), () => btn.click())
  /** "Ask about this part": the question box, marked with the part (set when the box is drawn) */
  let askAbout = (_: string) => {}
  /** Show a reading, whatever its state; while it waits, look again every few seconds. */
  const show = (r: Reading) => {
    shown = o.key(r.birth); watching = r.id
    if (r.status === 'queued' || r.status === 'running') {
      say(r.status === 'running' ? L('Writing your reading… (usually 10–20 seconds)', 'Đang viết lời luận giải… (thường mất 10–20 giây)')
        : L(`In the queue: ${r.position === 1 ? 'you are next' : `number ${r.position}`}. You can leave this page; the reading will be kept in your account.`, `Đang xếp hàng: ${r.position === 1 ? 'bạn là người tiếp theo' : `bạn đứng thứ ${r.position}`}. Bạn có thể rời trang, lời giải sẽ được lưu vào tài khoản.`))
      setTimeout(async () => { if (watching !== r.id) return; const d = await (await api(`readings/${r.id}`))?.json().catch(() => null); if (d?.reading && watching === r.id) { show(d.reading); if (d.reading.status === 'done') list() } }, 3000)
      return
    }
    if (r.status === 'failed' || !r.text) { say(L("The model couldn't finish this reading (a fault on our side). It doesn't count against today's readings.", 'Chưa viết xong do lỗi hệ thống. Lượt này không bị tính.')); out.append(retry()); return }
    dispatchEvent(new CustomEvent('usage-complete', { detail: o.kind === 'numerology' ? 'num' : o.kind }))
    // the five parts: the overview as a lead, the other four as cards; the sources in brackets set quieter
    const parts: { title: string; paras: string[] }[] = []
    for (const l of r.text.split('\n').map((x) => x.replace(/\*\*/g, '').trim()).filter(Boolean)) {
      if (l.startsWith('#')) parts.push({ title: l.replace(/^#+\s*/, ''), paras: [] })
      else (parts.at(-1) ?? parts[parts.push({ title: '', paras: [] }) - 1]).paras.push(l)
    }
    const names = o.parts?.[r.lang === 'en' ? 'en' : 'vi'], canAsk = (r.asksLeft ?? 0) > 0
    const part = ({ title, paras }: { title: string; paras: string[] }, i: number) => {
      const sec = document.createElement('section'), h = document.createElement('h4')
      sec.className = i ? 'ai-sec' : 'ai-lead'
      if (title) { h.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${o.icons[i] ?? ''}</svg>`; h.append(title); sec.append(h) }
      sec.append(...paras.map(para))
      if (names?.[i] && parts.length === names.length) { // only when the reading has its parts as asked for, so i is the part
        const foot = document.createElement('div')
        foot.className = 'ai-part-foot'
        if (o.rate) foot.append(o.rate(r, i))
        if (canAsk) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip ask'; b.textContent = L('Ask', 'Hỏi thêm'); b.onclick = () => askAbout(names[i]); foot.append(b) }
        sec.append(foot)
      }
      return sec
    }
    const head = document.createElement('header'), h = document.createElement('h3'), meta = document.createElement('p'), grid = document.createElement('div')
    head.className = 'ai-head'; h.textContent = L('AI reading', 'Luận giải AI'); meta.textContent = o.label(r.birth); head.append(h, meta)
    grid.className = 'ai-grid'; grid.append(...parts.slice(1).map((x, i) => part(x, i + 1)))
    out.replaceChildren(head, ...(parts[0] ? [part(parts[0], 0)] : []), grid)
    const note = document.createElement('p'); note.className = 'note'
    note.textContent = L(...o.note)
    out.append(chat(r), note); out.hidden = false; $(o.cta).hidden = true
  }
  /** A paragraph with its sources in brackets set quieter. */
  const para = (t: string) => {
    const el = document.createElement('p')
    t.split(/(\([^)]*\))/).forEach((bit, i) => { if (!bit) return; if (i % 2) { const c = document.createElement('span'); c.className = 'cite'; c.textContent = bit; el.append(c) } else el.append(bit) })
    return el
  }
  /** The questions asked on a finished reading as a conversation (the question on the right, the AI's answer on the left, or
   *  its place in the queue), then the box to ask the next one; while one waits, look again every few seconds and redraw
   *  just this part. */
  const chat = (r: Reading): HTMLElement => {
    const qs = r.questions ?? [], left = r.asksLeft ?? 0, per = r.asksPerDay ?? 5, waiting = qs.some((q) => q.status === 'queued' || q.status === 'running')
    const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
    const box = el('section', 'ai-chat'), head = el('header', 'ai-chat-head'), h = el('h3')
    h.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON_CHAT}</svg>`
    const tarot = o.kind === 'tarot', iching = o.kind === 'iching', pair = o.kind === 'couple', num = o.kind === 'numerology'
    h.append(num ? L('Ask about your numbers', 'Hỏi thêm về các chỉ số của bạn') : pair ? L('Ask about the two of you', 'Hỏi thêm về hai bạn') : tarot ? L('Ask about this spread', 'Hỏi thêm về trải bài này') : iching ? L('Ask about this hexagram', 'Hỏi thêm về quẻ này') : L('Ask about this chart', 'Hỏi thêm về lá số này'))
    // today's questions left, as dots and in words
    const quota = el('p', 'ai-quota'), dots = el('span', 'dots')
    dots.setAttribute('aria-hidden', 'true')
    dots.append(...Array.from({ length: per }, (_, i) => el('i', i < left ? 'on' : '')))
    quota.append(dots, L(`${left}/${per} left today`, `Hôm nay còn ${left}/${per} câu`))
    head.append(h, quota)
    const intro = el('p', 'note', num
      ? L('The AI answers from your numbers and the reading above, and remembers what you asked before. Each kind of reading has its own questions a day.', 'AI trả lời dựa trên các chỉ số và bài luận ở trên, nhớ cả những câu bạn đã hỏi. Mỗi loại có lượt hỏi riêng mỗi ngày.')
      : pair
      ? L('The AI answers from the two birth dates and the reading above, and remembers what you asked before. Each kind of reading has its own questions a day.', 'AI trả lời dựa trên ngày sinh hai người và bài luận ở trên, nhớ cả những câu bạn đã hỏi. Mỗi loại có lượt hỏi riêng mỗi ngày.')
      : iching
      ? L('The AI answers from the hexagram cast and the reading above, and remembers what you asked before. Each kind of reading has its own questions a day.', 'AI trả lời dựa trên quẻ đã lập và bài luận ở trên, nhớ cả những câu bạn đã hỏi. Mỗi loại (lá số, tarot, Kinh Dịch) có lượt hỏi riêng mỗi ngày.')
      : tarot
      ? L('The AI answers from the cards drawn and the reading above, and remembers what you asked before. Tarot, birth charts and Tử Vi each have their own questions a day.', 'AI trả lời dựa trên các lá đã rút và bài luận giải ở trên, nhớ cả những câu bạn đã hỏi. Tarot, chiêm tinh và Tử Vi có lượt hỏi riêng mỗi ngày.')
      : L('The AI answers from this chart and the reading above, and remembers what you asked before. Birth charts, Tử Vi and tarot each have their own questions a day.', 'AI trả lời dựa trên lá số và bài luận giải ở trên, nhớ cả những câu bạn đã hỏi. Chiêm tinh, Tử Vi và tarot có lượt hỏi riêng mỗi ngày.'))
    box.append(head, intro)
    if (qs.length) {
      const thread = el('div', 'ai-thread')
      thread.setAttribute('role', 'log'); thread.setAttribute('aria-live', 'polite')
      for (const q of qs) {
        const a = el('article', 'ai-qa'), ans = el('div', 'ai-a'), who = el('span', 'ai-who')
        const qh = el('h4', 'ai-q')
        if (q.section) qh.append(el('span', 'ai-part', q.section))
        qh.append(q.question)
        a.append(qh)
        who.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON_AI}</svg>`
        who.append('Atlas AI')
        ans.append(who)
        if (q.status === 'done' && q.answer) ans.append(...q.answer.split('\n').map((x) => x.replace(/\*\*/g, '').replace(/^#+\s*/, '').trim()).filter(Boolean).map(para))
        else if (q.status === 'failed') { ans.classList.add('failed'); ans.append(el('p', 'note', L("The model couldn't answer this one; it doesn't count, ask again.", 'Mô hình chưa trả lời được câu này (không tính lượt), bạn hỏi lại nhé.'))) }
        else {
          ans.setAttribute('aria-busy', 'true')
          const t = el('p', 'note ai-typing')
          t.append(el('span', 'bounce'), q.status === 'running' ? L('Writing the answer…', 'Đang viết câu trả lời…')
            : L(`In the queue: ${q.position === 1 ? 'you are next' : `number ${q.position}`}.`, `Đang xếp hàng: ${q.position === 1 ? 'bạn là người tiếp theo' : `bạn đứng thứ ${q.position}`}.`))
          t.firstElementChild!.append(el('i'), el('i'), el('i'))
          ans.append(t)
        }
        a.append(ans)
        thread.append(a)
      }
      box.append(thread)
    }
    const redraw = (d: Reading) => { const n = chat(d); box.replaceWith(n); return n }
    if (waiting) setTimeout(async () => {
      if (watching !== r.id || !box.isConnected) return
      const d = await (await api(`readings/${r.id}`))?.json().catch(() => null)
      if (d?.reading && watching === r.id && box.isConnected) redraw(d.reading)
    }, 3000)
    const status = el('p', 'ai-left')
    status.setAttribute('aria-live', 'polite')
    const used = L(`You've asked today's ${per} questions; come back tomorrow.`, `Bạn đã hỏi đủ ${per} câu hôm nay, mai quay lại nhé.`)
    if (!left && !waiting) { status.textContent = used; status.classList.add('done'); box.append(status); return box }
    if (!qs.length) {
      const ex = el('div', 'ai-ex')
      ex.append(...o.examples.map((x) => { const b = el('button', 'chip', L(...x)); b.type = 'button'; b.onclick = () => { ta.value = b.textContent ?? ''; fit(); ta.focus() }; return b }))
      box.append(ex)
    }
    const form = el('form', 'ai-ask'), field = el('div', 'ai-field'), ta = el('textarea'), send = el('button', 'ai-send'), foot = el('div', 'ai-foot'), count = el('span', 'ai-count')
    // the part asked about, if the question started from one; × to ask about the whole reading instead
    let about: string | null = null
    const tag = el('p', 'ai-about'), drop = el('button', 'x', '×')
    drop.type = 'button'; drop.setAttribute('aria-label', L('Ask about the whole reading', 'Hỏi về cả bài'))
    tag.hidden = true
    drop.onclick = () => { about = null; tag.hidden = true; ta.focus() }
    askAbout = (s) => { about = s; tag.replaceChildren(L(`About “${s}”:`, `Về phần “${s}”:`), drop); tag.hidden = false; form.scrollIntoView({ behavior: 'smooth', block: 'center' }); ta.focus({ preventScroll: true }) }
    ta.maxLength = MAX_QUESTION; ta.rows = 1; ta.required = true; ta.enterKeyHint = 'send'
    ta.placeholder = waiting ? L('Waiting for the answer…', 'Đang đợi câu trả lời…') : num ? L('Ask anything about your numbers…', 'Hỏi bất cứ điều gì về các chỉ số của bạn…') : pair ? L('Ask anything about the two of you…', 'Hỏi bất cứ điều gì về hai bạn…') : tarot ? L('Ask anything about these cards…', 'Hỏi bất cứ điều gì về các lá bài này…') : iching ? L('Ask anything about this hexagram…', 'Hỏi bất cứ điều gì về quẻ này…') : L('Ask anything about this chart…', 'Hỏi bất cứ điều gì về lá số này…')
    ta.setAttribute('aria-label', L('Your question', 'Câu hỏi của bạn'))
    send.type = 'submit'; send.setAttribute('aria-label', L('Send', 'Gửi'))
    send.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>'
    const fit = () => { ta.style.height = 'auto'; ta.style.height = `${Math.min(ta.scrollHeight, 180)}px`; count.textContent = `${ta.value.length}/${MAX_QUESTION}`; count.classList.toggle('near', ta.value.length > MAX_QUESTION - 50); send.disabled = waiting || !ta.value.trim() }
    ta.oninput = fit
    ta.disabled = waiting
    // Enter sends, Shift+Enter makes a new line; not while an input method is composing (Vietnamese typing)
    ta.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit() } }
    form.onsubmit = async (e) => {
      e.preventDefault()
      const question = ta.value.trim()
      if (!question) return
      ta.disabled = send.disabled = true; form.classList.add('sending')
      const res = await api(`readings/${r.id}/questions`, 'POST', { question, ...(about && { section: about }) })
      const d = await res?.json().catch(() => null) as { reading?: Reading; limit?: number; error?: string } | null
      if (res?.ok && d?.reading) { redraw(d.reading).querySelector('.ai-qa:last-child')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return }
      ta.disabled = false; form.classList.remove('sending'); fit()
      status.classList.add('err')
      status.textContent = res?.status === 401 ? L('Sign in to ask.', 'Đăng nhập để hỏi nhé.')
        : res?.status === 429 ? used
        : d?.error === 'busy' ? L('Another of your questions is still in the queue; wait for it to finish.', 'Một câu hỏi khác của bạn vẫn đang xếp hàng, đợi nó xong đã nhé.')
        : res?.status === 503 ? L('AI readings are not switched on yet.', 'Luận giải AI chưa được bật.')
        : L("Couldn't send the question; try again later.", 'Chưa gửi được câu hỏi, bạn thử lại sau nhé.')
    }
    field.append(ta, send)
    form.append(tag)
    foot.append(el('span', 'ai-hint', waiting ? L('One question at a time: wait for this answer.', 'Mỗi lần một câu: đợi câu trả lời này đã nhé.') : L('Enter to send · Shift+Enter for a new line', 'Enter để gửi · Shift+Enter để xuống dòng')), count)
    form.append(field, foot)
    box.append(form, status)
    fit()
    return box
  }
  btn.onclick = async () => {
    const b = o.request()
    if (!b) return
    if (btn.disabled) return
    btn.disabled = true
    const r = await api('readings', 'POST', { lang: VI ? 'vi' : 'en', ...b })
    const d = await r?.json().catch(() => null) as { reading?: Reading; limit?: number; error?: string } | null
    // no answer (the connection dropped) or one already waiting: it may be on its way, so look before asking again
    const open = !r || d?.error === 'busy' ? (await (await api('readings'))?.json().catch(() => null) as { readings?: Reading[] } | null)?.readings
      ?.find((x) => (x.status === 'queued' || x.status === 'running') && mine(x.birth) && o.key(x.birth) === o.key(b)) : undefined
    btn.disabled = false
    if (r?.ok && d?.reading) { show(d.reading); list(); return }
    if (open) { show(open); list(); return }
    $(o.cta).hidden = false
    if (r?.status === 401) { say(L('Your session has ended: sign in again. What you entered is kept.', 'Phiên đăng nhập đã hết, bạn đăng nhập lại nhé. Thông tin vừa nhập được giữ.')); if (o.login) out.append(action(L('Sign in', 'Đăng nhập'), o.login)); return }
    if (!r) { say(L("Couldn't reach the server; check the connection.", 'Chưa kết nối được tới máy chủ, bạn kiểm tra mạng nhé.')); out.append(retry()); return }
    say(r?.status === 401 ? L('Sign in to get an AI reading.', 'Đăng nhập để dùng luận giải AI.')
      : r?.status === 429 ? L(`You've used today's ${d?.limit} readings; come back tomorrow. Saved readings still open.`, `Hôm nay đã dùng hết ${d?.limit} lượt. Bài đã lưu vẫn mở được.`)
      : d?.error === 'busy' ? L('One of your readings is still in the queue; wait for it to finish.', 'Một lời giải của bạn vẫn đang xếp hàng, đợi nó xong đã nhé.')
      : d?.error === 'too many' ? L(`You have ${d.limit} saved readings; delete some first.`, `Bạn đã lưu ${d.limit} lời giải, hãy xoá bớt trước.`)
      : r?.status === 503 ? L('AI readings are not switched on yet.', 'Luận giải AI chưa được bật.')
      : L("Couldn't send the request; try again later.", 'Chưa gửi được yêu cầu, bạn thử lại sau nhé.'))
  }
  /** The readings of this kind saved in the account: open one (its chart comes back into the form) or delete it. */
  const list = async () => {
    const d = await (await api('readings'))?.json().catch(() => null) as { readings?: Reading[] } | null
    const box = $(o.saved), rs = (d?.readings ?? []).filter((r) => mine(r.birth))
    box.hidden = !rs.length
    const h = document.createElement('h3'); h.textContent = L('Saved AI readings', 'Các lời giải AI đã lưu')
    const ul = document.createElement('ul'); ul.className = 'b-list'
    box.replaceChildren(h, ul)
    ul.append(...rs.map((r) => {
      const li = document.createElement('li'), open = document.createElement('button'), del = document.createElement('button')
      const state = r.status === 'done' ? '' : r.status === 'failed' ? L(' · failed', ' · lỗi') : L(' · waiting', ' · đang chờ')
      open.textContent = o.label(r.birth) + state
      open.onclick = async () => {
        const full = await (await api(`readings/${r.id}`))?.json().catch(() => null)
        if (full?.reading) { show(full.reading); o.open(r.birth) }
      }
      del.className = 'x'; del.textContent = '×'; del.setAttribute('aria-label', L('Delete', 'Xoá'))
      del.onclick = async () => { if (watching === r.id) { watching = 0; out.hidden = true }; await api(`readings/${r.id}`, 'DELETE'); list() }
      li.append(open, del)
      return li
    }))
    const asked = new URLSearchParams(location.search).get('reading')
    const selected = asked && rs.find(r => String(r.id) === asked)
    if (selected && !openedFromLink) {
      openedFromLink = true
      const full = await (await api(`readings/${selected.id}`))?.json().catch(() => null)
      if (full?.reading) {
        o.open(selected.birth); show(full.reading)
        requestAnimationFrame(() => out.scrollIntoView({ block: 'start' }))
        dispatchEvent(new CustomEvent('usage-complete', { detail: o.kind === 'numerology' ? 'num' : o.kind }))
      }
    }
  }
  list()
  return {
    /** The chart on screen changed: a reading of another chart is put away. */
    sync(b: Birth | null) {
      if (b && o.key(b) !== shown) { watching = 0; shown = ''; out.hidden = true; out.replaceChildren(); $(o.cta).hidden = false }
    },
    /** Is a finished reading on screen (for the PDF)? */
    shown: () => !out.hidden && !!out.querySelector('.ai-lead, .ai-sec'),
  }
}
