import { type AiQuota } from '../src/ai-quota.ts'
type Context = { L: (en: string, vi: string) => string }

/** A POST never retries: a second request could spend a second AI call. The server identifies actual charges. */
export async function postAi(path: string, body: string): Promise<Response> {
  const response = await fetch(`/api/${path}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body })
  dispatchEvent(new CustomEvent<boolean>('ai-quota-change', { detail: response.headers.get('X-AI-Consumed') === '1' }))
  return response
}

async function readQuota(): Promise<AiQuota> {
  const response = await quotaResponse()
  if (!response.ok) throw new Error(`GET /api/ai-quota failed: HTTP ${response.status}; ${await response.text()}`)
  const quota = await response.json() as Partial<AiQuota> | null
  if (!quota || !Number.isInteger(quota.left) || !Number.isInteger(quota.limit) || quota.left! < 0 || quota.limit! < 1 || quota.left! > quota.limit! || !Number.isInteger(quota.resetAfterMs) || quota.resetAfterMs! <= 0 || quota.resetAfterMs! > 864e5) throw new TypeError(`GET /api/ai-quota returned an invalid quota: ${JSON.stringify(quota)}`)
  return { left: quota.left!, limit: quota.limit!, resetAfterMs: quota.resetAfterMs! }
}

async function quotaResponse(): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch('/api/ai-quota', { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(5000) })
      if (response.status >= 500) throw new Error(`GET /api/ai-quota failed: HTTP ${response.status}; ${await response.text()}`)
      return response
    } catch (error) {
      if (attempt === 3) throw error
      console.warn('AI quota request will retry', { attempt, error })
    }
  }
}

/** Queue polling calls this when an AI job fails and the reserved call is refunded. */
export function refreshAiQuota(): void {
  dispatchEvent(new CustomEvent<boolean>('ai-quota-change', { detail: false }))
}

/** The header is the only quota display. Its DOM holds the current snapshot; every refresh reads the account pool. */
export function initAiQuota({ L }: Context): { load(): Promise<void> } {
  const root = document.getElementById('ai-energy')!, dots = document.getElementById('ai-energy-dots')!, count = document.getElementById('ai-energy-count')!
  const announcement = document.getElementById('ai-energy-announcement')!
  let resetTimer = 0
  const note = L('Free AI calls shared across every feature, including follow-up questions. Resets at 00:00 Vietnam time (UTC+7); unused calls do not carry over. Failed jobs are refunded.', 'Lượt AI miễn phí dùng chung mọi chức năng, kể cả hỏi thêm. Cấp lại lúc 00:00 giờ Việt Nam; lượt chưa dùng không cộng dồn. Tác vụ lỗi được hoàn lượt.')
  const paint = ({ left, limit }: Pick<AiQuota, 'left' | 'limit'>): void => {
    root.dataset.left = String(left); root.dataset.limit = String(limit); root.dataset.state = left ? 'ready' : 'empty'
    count.textContent = `${left}/${limit}`
    root.title = note
    announcement.textContent = L(`AI energy: ${left} of ${limit} calls left.`, `Năng lượng AI: còn ${left}/${limit} lượt.`)
    root.setAttribute('aria-description', note)
    if (dots.children.length !== limit) dots.replaceChildren(...Array.from({ length: limit }, (_, i) => {
      const dot = document.createElement('i'); dot.dataset.energyDot = String(i); return dot
    }))
    Array.from(dots.children).forEach((dot, i) => dot.classList.toggle('on', i < left))
  }
  const spend = (): void => {
    if (!root.dataset.left || !root.dataset.limit) return // The first account snapshot is still loading.
    const left = Number(root.dataset.left), limit = Number(root.dataset.limit), dot = dots.children[left - 1]
    if (!left) return
    paint({ left: left - 1, limit })
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    dot.classList.add('spending')
    dot.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(2.4)', opacity: 1, offset: .24 }, { transform: 'translateY(-14px) scale(.2)', opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.2,.7,.2,1)' }).onfinish = () => dot.classList.remove('spending')
    const flash = document.createElement('span'), debit = document.createElement('span')
    root.querySelector('.ai-energy-debit')?.remove()
    flash.className = 'ai-energy-flash'; debit.className = 'ai-energy-debit'; debit.id = 'ai-energy-debit'; debit.textContent = '−1'
    flash.setAttribute('aria-hidden', 'true'); debit.setAttribute('aria-hidden', 'true')
    root.append(flash, debit)
    flash.animate([{ opacity: .8, transform: 'scale(.95)' }, { opacity: 0, transform: 'scale(1.08)' }], { duration: 800 }).onfinish = () => flash.remove()
    debit.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'translateY(6px)', offset: .2 }, { opacity: 0, transform: 'translateY(22px)' }], { duration: 1150, easing: 'ease-out' }).onfinish = () => debit.remove()
  }
  const load = async (): Promise<void> => {
    const request = crypto.randomUUID()
    root.dataset.request = request; root.hidden = false; root.setAttribute('aria-busy', 'true')
    try {
      const quota = await readQuota()
      if (root.dataset.request === request) { // An older refresh must not overwrite a newer account snapshot.
        paint(quota)
        window.clearTimeout(resetTimer)
        resetTimer = window.setTimeout(refresh, quota.resetAfterMs + 100)
      }
    } catch (error) {
      if (root.dataset.request === request) {
        root.dataset.state = 'error'; count.textContent = '!'
        const message = L('Could not load AI energy. Refocus this page to retry.', 'Chưa tải được lượt AI. Quay lại trang này để thử lại.')
        root.title = message; announcement.textContent = message
      }
      throw error
    } finally {
      if (root.dataset.request === request) root.setAttribute('aria-busy', 'false')
    }
  }
  const refresh = (): void => { if (!root.hidden) load().catch(error => console.error('AI quota refresh failed', { error })) }
  addEventListener('ai-quota-change', event => { if ((event as CustomEvent<boolean>).detail) spend(); refresh() })
  addEventListener('focus', refresh)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
  new ResizeObserver(entries => document.documentElement.style.setProperty('--calendar-header-height', `${entries[0].borderBoxSize[0].blockSize + 16}px`)).observe(document.querySelector('.top')!)
  return { load }
}
