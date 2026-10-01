// Explanatory notes (".note") tucked behind a small "?": the button sits in the heading just above the note, or where the
// note was; pressing it opens the note. Notes that say how things stand (what's missing, errors, waiting, what the sky
// can't show) stay in view: SHOW lists them, and `.keep` marks others. Notes drawn later are picked up as they come.
const SHOW = '.keep, .need, .sm-sky, .cp-err, .ai-typing, #tv-vn, #tv-hr, #pf-err, #b-out .note, .ai-out > .note:only-child, .ai-qa .note, .td-ai-out p.note, .jr-out p.note, .td-push .note, .ic-toss .note, .tr-pick .note, label .note, details .note'
const HEADING = /^H[1-4]$/

export function initTuck(L: (en: string, vi: string) => string) {
  let id = 0
  const tuck = (note: HTMLElement) => {
    if (note.dataset.tucked || note.matches(SHOW) || !note.textContent?.trim()) return
    note.dataset.tucked = '1'
    if (!note.id) note.id = `note-${++id}`
    const b = document.createElement('button'), prev = note.previousElementSibling
    b.type = 'button'; b.className = 'qm'; b.textContent = '?'; b.dataset.for = note.id
    b.setAttribute('aria-label', L('About this', 'Ghi chú')); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', note.id)
    note.hidden = true
    b.onclick = () => { note.hidden = !note.hidden; b.setAttribute('aria-expanded', String(!note.hidden)) }
    if (prev && HEADING.test(prev.tagName)) prev.append(b); else note.before(b)
  }
  let queued = false
  const sweep = () => {
    queued = false
    for (const b of document.querySelectorAll<HTMLElement>('.qm')) if (!document.getElementById(b.dataset.for!)) b.remove() // its note was redrawn
    for (const n of document.querySelectorAll<HTMLElement>('.note:not([data-tucked])')) tuck(n)
  }
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(sweep) } }
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true, characterData: true })
  sweep()
}
