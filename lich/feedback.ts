// "How was this part?" under a part of a Tử Vi reading: three kinds (not a scale), one chosen at a time and changeable, all
// optional. Only a count goes to the server (/api/feedback); a change takes back the earlier choice, once the server said
// it counted it. A failure to send never stands in the way of reading.
type L = (en: string, vi: string) => string
const KINDS: [string, string, string][] = [['useful', 'Useful', 'Hữu ích'], ['unclear', 'Hard to follow', 'Khó hiểu'], ['wrong', 'Not me', 'Chưa đúng']]
/** What this page view has counted, by what was rated: the kind and the day the server counted it on. */
const counted = new Map<string, { kind: string; day: string }>()

/** The three buttons for one part: `version` of the text, its `source` ('t3' the written overview, 'ai' the AI reading),
 *  the `part` as the server knows it, and `scope` to tell apart the same part of two readings in one visit. */
export function feedback(L: L, version: string, source: 't3' | 'ai', part: string, scope = '') {
  const key = `${scope} ${version} ${source} ${part}`, box = document.createElement('div'), lab = document.createElement('span')
  box.className = 'fb'; box.setAttribute('role', 'group')
  lab.className = 'sr'; lab.textContent = L('How was this part?', 'Phần này thế nào?'); lab.id = `fb-${Math.random().toString(36).slice(2)}`
  box.setAttribute('aria-labelledby', lab.id); box.append(lab)
  const btns = KINDS.map(([kind, en, vi]) => {
    const b = document.createElement('button')
    b.type = 'button'; b.className = 'chip'; b.textContent = L(en, vi); b.dataset.kind = kind
    b.setAttribute('aria-pressed', String(counted.get(key)?.kind === kind))
    b.onclick = async () => {
      const prev = counted.get(key)
      if (b.getAttribute('aria-pressed') === 'true' || btns.some((x) => x.disabled)) return
      for (const x of btns) { x.setAttribute('aria-pressed', String(x === b)); x.disabled = true }
      const r = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version, source, part, kind, ...(prev && { prev }) }) }).catch(() => null)
      const d = r?.ok ? await r.json().catch(() => null) as { day?: string } | null : null
      if (d?.day) counted.set(key, { kind, day: d.day }) // not counted: the next change takes nothing back
      for (const x of btns) x.disabled = false
    }
    return b
  })
  box.append(...btns)
  return box
}
