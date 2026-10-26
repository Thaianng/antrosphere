/** Native popover owns dismissal, focus order and Escape; keep existing feature handlers intact. */
export function initAtlasHeader() {
  const trigger = document.getElementById('btn-tools') as HTMLButtonElement
  const tools = document.getElementById('atlas-tools-popover')!
  const search = document.getElementById('search') as HTMLInputElement
  let labelBounds: number[][] = []
  const isOpen = (): boolean => tools.matches(':popover-open')
  const position = (): void => {
    const anchor = trigger.getBoundingClientRect(), width = Math.min(304, innerWidth - 24)
    const left = Math.max(12, Math.min(anchor.right - width, innerWidth - width - 12)), top = anchor.bottom + 8
    tools.style.left = `${left}px`; tools.style.top = `${top}px`
    tools.style.maxHeight = `${Math.max(0, innerHeight - top - 12)}px`
  }
  const close = (): void => { if (isOpen()) tools.hidePopover() }
  tools.addEventListener('beforetoggle', event => { if ((event as ToggleEvent).newState === 'open') position() })
  tools.addEventListener('toggle', () => trigger.setAttribute('aria-expanded', String(isOpen())))
  // Focus the visible opener before actions run, so dialogs and async scenes return there on close.
  tools.addEventListener('click', event => {
    if (!(event.target instanceof Element) || !event.target.closest('button, a')) return
    close(); trigger.focus({ preventScroll: true })
  }, { capture: true })
  tools.addEventListener('keydown', event => {
    if (event.key === 'Escape' || event.key === ' ') event.stopPropagation()
    else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) close()
  })
  search.addEventListener('focus', close)
  const header = trigger.closest('.atlas-header')!
  const observer = new ResizeObserver(() => {
    labelBounds = ['.tl', '.tr'].map(selector => {
      const box = header.querySelector(selector)!.getBoundingClientRect()
      return [box.left - 4, box.top - 4, box.right + 4, box.bottom + 4]
    })
    document.getElementById('ui')!.style.setProperty('--atlas-header-bottom', `${header.getBoundingClientRect().bottom + 12}px`)
    if (isOpen()) position()
  })
  for (const target of [header, header.querySelector('.tl')!, header.querySelector('.tr')!]) observer.observe(target)
  addEventListener('resize', () => { if (isOpen()) position() })
  return { isOpen, labelBounds: () => labelBounds }
}
