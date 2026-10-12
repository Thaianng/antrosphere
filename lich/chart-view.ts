type Context = { L: (en: string, vi: string) => string }
type OpenChart = { content: HTMLElement; placeholder: Comment; trigger: HTMLButtonElement }

/** Move the live chart into a native reading dialog and restore it on close. */
export function initChartView({ L }: Context): void {
  const dialog = document.getElementById('chart-view') as HTMLDialogElement
  const viewport = document.getElementById('chart-view-content') as HTMLDivElement
  const title = document.getElementById('chart-view-title') as HTMLHeadingElement
  const close = document.getElementById('chart-view-close') as HTMLButtonElement
  let active: OpenChart | null = null
  close.textContent = L('Close', 'Đóng')
  close.onclick = () => dialog.close()
  document.getElementById('chart-view-hint')!.textContent = L('Scroll to explore the full chart. Press Escape or Close to return.', 'Cuộn để xem toàn bộ lá số. Bấm Đóng hoặc phím Esc để quay lại.')
  for (const trigger of document.querySelectorAll<HTMLButtonElement>('[data-chart-view]')) {
    trigger.textContent = L('View larger', 'Xem lớn')
    trigger.onclick = () => {
      const id = trigger.dataset.chartView!, content = document.getElementById(id)
      if (!content) throw new Error(`Cannot open chart: element #${id} is missing.`)
      const placeholder = document.createComment('Inline chart position')
      content.before(placeholder)
      active = { content, placeholder, trigger }
      viewport.replaceChildren(content)
      title.textContent = trigger.dataset.chartTitle!
      dialog.showModal()
    }
  }
  dialog.addEventListener('close', () => {
    if (!active) return
    const { content, placeholder, trigger } = active
    placeholder.replaceWith(content)
    active = null
    trigger.focus({ preventScroll: true })
  })
}
