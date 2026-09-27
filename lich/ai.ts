// AI readings, for any chart on the page (the birth chart, the Tử Vi chart): ask for one, follow it through the server's
// queue (oldest first), show it as a lead and cards with its sources set quieter, and list the ones kept in the account.
type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Birth = Record<string, any> & { name: string; date: string; time: string }
/** Icons for the AI reading's five parts: overview, personality, feelings, work, growth (for Tử Vi: overview, character, family, career, the years ahead). */
export const AI_ICONS = ['<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>', '<path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-4 3-6 7-6 0 4-3 6-7 6z"/>']
export type Reading = { id: number; birth: Birth; lang: string; status: string; text?: string | null; position?: number; created: number }

export interface AiOptions {
  ctx: Ctx
  /** the element ids: the output, the call to action (intro + button), the button, the saved list */
  out: string; cta: string; btn: string; saved: string
  /** this panel's readings ('natal' readings were saved before kinds existed, so have none) */
  kind: 'natal' | 'tuvi'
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
}

export function aiReadings(o: AiOptions) {
  const { L, VI } = o.ctx
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const out = $(o.out), btn = $<HTMLButtonElement>(o.btn)
  const api = (path: string, method = 'GET', body?: unknown) => fetch(`/api/${path}`, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }).catch(() => null)
  const mine = (b: Birth) => (b.kind ?? 'natal') === o.kind
  let shown = '', watching = 0
  const say = (t: string) => { const p = document.createElement('p'); p.className = 'note'; p.textContent = t; out.replaceChildren(p); out.hidden = false }
  /** Show a reading, whatever its state; while it waits, look again every few seconds. */
  const show = (r: Reading) => {
    shown = o.key(r.birth); watching = r.id
    if (r.status === 'queued' || r.status === 'running') {
      say(r.status === 'running' ? L('Writing your reading… (usually 10–20 seconds)', 'Đang viết lời luận giải… (thường mất 10–20 giây)')
        : L(`In the queue: ${r.position === 1 ? 'you are next' : `number ${r.position}`}. You can leave this page; the reading will be kept in your account.`, `Đang xếp hàng: ${r.position === 1 ? 'bạn là người tiếp theo' : `bạn đứng thứ ${r.position}`}. Bạn có thể rời trang, lời giải sẽ được lưu vào tài khoản.`))
      setTimeout(async () => { if (watching !== r.id) return; const d = await (await api(`readings/${r.id}`))?.json().catch(() => null); if (d?.reading && watching === r.id) { show(d.reading); if (d.reading.status === 'done') list() } }, 3000)
      return
    }
    if (r.status === 'failed' || !r.text) return say(L("The model couldn't write this reading; try again later.", 'Mô hình chưa viết được lời giải này, bạn thử lại sau nhé.'))
    // the five parts: the overview as a lead, the other four as cards; the sources in brackets set quieter
    const parts: { title: string; paras: string[] }[] = []
    for (const l of r.text.split('\n').map((x) => x.replace(/\*\*/g, '').trim()).filter(Boolean)) {
      if (l.startsWith('#')) parts.push({ title: l.replace(/^#+\s*/, ''), paras: [] })
      else (parts.at(-1) ?? parts[parts.push({ title: '', paras: [] }) - 1]).paras.push(l)
    }
    const para = (t: string) => {
      const el = document.createElement('p')
      t.split(/(\([^)]*\))/).forEach((bit, i) => { if (!bit) return; if (i % 2) { const c = document.createElement('span'); c.className = 'cite'; c.textContent = bit; el.append(c) } else el.append(bit) })
      return el
    }
    const part = ({ title, paras }: { title: string; paras: string[] }, i: number) => {
      const sec = document.createElement('section'), h = document.createElement('h4')
      sec.className = i ? 'ai-sec' : 'ai-lead'
      if (title) { h.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${o.icons[i] ?? ''}</svg>`; h.append(title); sec.append(h) }
      sec.append(...paras.map(para))
      return sec
    }
    const head = document.createElement('header'), h = document.createElement('h3'), meta = document.createElement('p'), grid = document.createElement('div')
    head.className = 'ai-head'; h.textContent = L('AI reading', 'Luận giải AI'); meta.textContent = o.label(r.birth); head.append(h, meta)
    grid.className = 'ai-grid'; grid.append(...parts.slice(1).map((x, i) => part(x, i + 1)))
    out.replaceChildren(head, ...(parts[0] ? [part(parts[0], 0)] : []), grid)
    const note = document.createElement('p'); note.className = 'note'
    note.textContent = L(...o.note)
    out.append(note); out.hidden = false; $(o.cta).hidden = true
  }
  btn.onclick = async () => {
    const b = o.request()
    if (!b) return
    btn.disabled = true
    const r = await api('readings', 'POST', { lang: VI ? 'vi' : 'en', ...b })
    btn.disabled = false
    const d = await r?.json().catch(() => null) as { reading?: Reading; limit?: number; error?: string } | null
    if (r?.ok && d?.reading) { show(d.reading); list(); return }
    $(o.cta).hidden = false
    say(r?.status === 401 ? L('Sign in to get an AI reading.', 'Đăng nhập để dùng luận giải AI.')
      : r?.status === 429 ? L(`You've used today's ${d?.limit} readings; come back tomorrow.`, `Bạn đã dùng hết ${d?.limit} lượt hôm nay, mai quay lại nhé.`)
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
