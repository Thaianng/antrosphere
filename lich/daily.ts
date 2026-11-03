// "Reading by AI for today" in "Your day": a short reading of the day, the card and the person's age and numbers, one a
// day for each birth date and kept for the day (src/daily.ts writes the prompt; the server's queue writes the text). It
// shares the account's quota with every other AI feature.
import { AI_CALLS_PER_DAY } from '../src/ai-quota.ts'
import { postAi, refreshAiQuota } from './ai-quota.ts'
type Ctx = { VI: boolean; L: (en: string, vi: string) => string }
type R = { id: number; status: string; text?: string | null; position?: number }

export function dailyAi({ VI, L }: Ctx) {
  const box = document.createElement('div'), out = document.createElement('div'), btn = document.createElement('button')
  box.className = 'td-ai'; out.className = 'td-ai-out'; out.setAttribute('aria-live', 'polite')
  btn.type = 'button'; btn.className = 'pill td-ai-btn'; btn.textContent = L('Reading by AI for today', 'AI đọc cho hôm nay')
  btn.id = 'td-ai'
  btn.title = L(`Uses one of your account’s ${AI_CALLS_PER_DAY} free AI calls today. Resets at 00:00 Vietnam time.`, `Dùng một trong ${AI_CALLS_PER_DAY} lượt AI miễn phí hôm nay. Cấp lại lúc 00:00 giờ Việt Nam.`)
  box.append(out, btn)
  const api = (path: string, method = 'GET', body?: unknown) => fetch(`/api/${path}`, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }).catch(() => null)
  let key = '', birth = '', watching = 0
  const say = (t: string, cls = 'note') => { const p = document.createElement('p'); p.className = cls; p.textContent = t; out.replaceChildren(p) }
  const show = (r: R | null) => {
    watching = r && (r.status === 'queued' || r.status === 'running') ? r.id : 0
    btn.hidden = !!r && r.status !== 'failed'
    if (!r) return out.replaceChildren()
    if (r.status === 'done' && r.text) {
      out.replaceChildren(...r.text.split('\n').map((l) => l.replace(/[*#]/g, '').trim()).filter(Boolean).map((t) => Object.assign(document.createElement('p'), { textContent: t })))
      out.append(Object.assign(document.createElement('small'), { className: 'note', textContent: L('Written by a language model, so it can be wrong; for reflection, not prediction.', 'Do mô hình ngôn ngữ viết nên có thể sai; để suy ngẫm, không phải tiên đoán.') }))
      return
    }
    if (r.status === 'failed') { refreshAiQuota(); return say(L("The model couldn't write it; try again.", 'Mô hình chưa viết được, bạn thử lại nhé.')) }
    say(r.status === 'running' ? L('Writing your day…', 'AI đang viết cho hôm nay của bạn…') : L(`In the queue (${r.position ?? '…'}); it'll be here in a moment.`, `Đang xếp hàng (thứ ${r.position ?? '…'}), chờ một chút nhé.`))
    const id = r.id
    setTimeout(async () => { if (watching !== id) return; const d = await (await api(`readings/${id}`))?.json().catch(() => null); if (watching === id && d?.reading) show(d.reading) }, 3000)
  }
  btn.onclick = async () => {
    btn.disabled = true
    const res = await postAi('daily', JSON.stringify({ date: birth, lang: VI ? 'vi' : 'en' })).catch(() => null)
    btn.disabled = false
    if (!res) return say(L('No connection; try again.', 'Mất kết nối, bạn thử lại nhé.'))
    if (res.status === 401) return say(L('Sign in to get a reading of your day.', 'Hãy đăng nhập để AI đọc cho bạn.'))
    if (res.status === 429) {
      const { limit } = await res.json() as { limit: number }
      return say(L(`You've used all ${limit} free AI calls today; they reset at 00:00 Vietnam time. Saved readings remain available.`, `Bạn đã dùng hết ${limit} lượt AI miễn phí hôm nay; cấp lại lúc 00:00 giờ Việt Nam. Bài đã lưu vẫn mở được.`))
    }
    if (!res.ok) return say(L('AI readings are unavailable right now.', 'Luận giải AI đang tạm dừng.'))
    show((await res.json() as { reading: R }).reading)
  }
  return {
    box,
    /** Called on each render of "Your day": a new day or birth date clears the reading and looks for a kept one. */
    async sync(day: string, date: string) {
      if (`${day}|${date}` === key) return
      key = `${day}|${date}`; birth = date; watching = 0; show(null)
      const res = await api(`daily?date=${encodeURIComponent(date)}`)
      if (res?.ok && key === `${day}|${date}`) show((await res.json() as { reading: R | null }).reading)
    },
  }
}
