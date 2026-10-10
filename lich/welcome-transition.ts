const EASE = 'cubic-bezier(.19, 1, .22, 1)'

type CardOrigin = {
  clone: HTMLElement
  rect: DOMRect
  width: number
  height: number
  transform: string
  angle: number
}

/** Carry the landing cards into the real layout, then hand control back to the calendar. */
export function assembleCalendar(welcome: HTMLElement, finish: () => void) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  if (reduced.matches || typeof Element.prototype.animate !== 'function') { finish(); return }

  const app = document.getElementById('calendar-app')!
  const html = document.documentElement
  const origins = new Map<string, CardOrigin>()
  const layer = document.createElement('div')
  layer.className = 'calendar-flight-layer'
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true

  for (const selector of ['.welcome-calendar-card', '.welcome-sky-card', '.welcome-journal-card', '.welcome-moon']) {
    const element = welcome.querySelector<HTMLElement>(selector)!
    const rect = element.getBoundingClientRect(), style = getComputedStyle(element)
    const clone = element.cloneNode(true) as HTMLElement
    for (const node of [clone, ...clone.querySelectorAll<HTMLElement>('*')]) {
      node.removeAttribute('id')
      node.removeAttribute('data-motion-card')
      node.removeAttribute('data-motion-press')
      node.classList.remove('motion-visible', 'motion-pending')
    }
    clone.querySelectorAll('.landing-ripple').forEach(ripple => ripple.remove())
    const width = element.offsetWidth, height = element.offsetHeight
    // The measured center already includes CSS positioning translations (the Moon uses translateX(-50%)).
    const pose = new DOMMatrix(style.transform === 'none' ? undefined : style.transform)
    pose.m41 = pose.m42 = pose.m43 = 0
    const transform = pose.toString()
    clone.classList.add('calendar-flight')
    Object.assign(clone.style, {
      left: `${rect.left + (rect.width - width) / 2}px`, top: `${rect.top + (rect.height - height) / 2}px`,
      width: `${width}px`, height: `${height}px`, transform,
      translate: 'none', scale: style.scale, opacity: style.opacity,
    })
    clone.style.setProperty('--surface-active', '0')
    layer.append(clone)
    origins.set(selector, { clone, rect, width, height, transform, angle: parseFloat(style.getPropertyValue('--card-angle')) || 0 })
  }

  const originalStyle = welcome.style.cssText
  const originalInert = app.inert
  const animations: Animation[] = []
  const listeners = new AbortController()
  let finished = false
  const complete = () => {
    if (finished) return
    finished = true
    clearTimeout(deadline)
    listeners.abort()
    for (const animation of animations) animation.cancel()
    layer.remove()
    welcome.classList.remove('welcome-assembling')
    welcome.style.cssText = originalStyle
    html.classList.remove('calendar-entering')
    html.style.removeProperty('--entry-scrollbar')
    app.inert = originalInert
    finish()
  }
  // A background tab, interrupted animation or viewport change must never leave an inert calendar behind.
  const deadline = setTimeout(complete, 1800)
  window.addEventListener('resize', complete, { signal: listeners.signal })
  window.addEventListener('pagehide', complete, { signal: listeners.signal })
  document.addEventListener('visibilitychange', () => { if (document.hidden) complete() }, { signal: listeners.signal })
  document.addEventListener('keydown', event => { if (event.key === 'Escape') complete() }, { signal: listeners.signal })
  reduced.addEventListener('change', () => { if (reduced.matches) complete() }, { signal: listeners.signal })

  const animate = (element: Element, frames: Keyframe[], duration: number, delay = 0, easing = EASE) => {
    const animation = element.animate(frames, { duration, delay, easing, fill: 'both' })
    animations.push(animation)
  }
  const reveal = (element: Element, delay: number, distance = 16) => animate(element, [
    { opacity: 0, transform: `translateY(${distance}px)` }, { opacity: 1, transform: 'none' },
  ], 380, delay)

  try {
    // Pin the old viewport before revealing and measuring the new one. All reads happen before the first animated paint.
    const old = welcome.getBoundingClientRect()
    Object.assign(welcome.style, { top: `${old.top}px`, left: `${old.left}px`, width: `${old.width}px`, height: `${old.height}px` })
    welcome.inert = true
    welcome.classList.add('welcome-assembling')
    document.body.append(layer)
    app.inert = true
    html.classList.remove('calendar-welcome')
    window.scrollTo(0, 0)
    html.style.setProperty('--entry-scrollbar', `${innerWidth - html.clientWidth}px`)
    html.classList.add('calendar-entering')

    const phone = matchMedia('(max-width: 860px)').matches
    const duration = phone ? 780 : 920
    const panels: [string, string][] = [
      ['.cal', '.welcome-calendar-card'], ['.side', '.welcome-sky-card'], ['.tet', '.welcome-journal-card'],
    ]
    const destinations = panels.map(([selector, origin]) => {
      const element = app.querySelector<HTMLElement>(selector)!
      return { element, rect: element.getBoundingClientRect(), source: origins.get(origin)! }
    }).filter(({ rect }) => rect.width > 0 && rect.height > 0)
    const moon = origins.get('.welcome-moon')!
    const brandMoon = app.querySelector<HTMLElement>('.brand .moon')!
    const moonTarget = brandMoon.getBoundingClientRect()

    animate(welcome, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-18px)' }], 480)

    for (const [index, { element, rect, source }] of destinations.entries()) {
      const delay = index * 75
      const dx = source.rect.left + source.rect.width / 2 - rect.left - rect.width / 2
      const dy = source.rect.top + source.rect.height / 2 - rect.top - rect.height / 2
      const start = `translate(${dx}px, ${dy}px) rotate(${source.angle}deg) scale(${source.width / rect.width}, ${source.height / rect.height})`
      animate(element, [
        { transform: start, opacity: 0, borderRadius: '15px' },
        { opacity: 1, offset: .18 },
        { transform: 'none', opacity: 1, borderRadius: getComputedStyle(element).borderRadius },
      ], duration, delay)
      animate(source.clone, [
        { transform: source.transform },
        { transform: `translate(${-dx}px, ${-dy}px) rotate(0deg) scale(${Math.min(1.4, rect.width / source.width)})` },
      ], duration, delay)
      // Keep the recognizable preview visible during its flight; fade it as the real contents arrive.
      animate(source.clone, [{ opacity: 1 }, { opacity: 0 }], 260, 160 + delay, 'ease-out')
      for (const child of element.children) reveal(child, 370 + delay, 12)
    }

    // Deal the month a row at a time, rather than making 42 independent trips across the screen.
    for (const [index, cell] of app.querySelectorAll('#grid .cell').entries()) {
      animate(cell, [
        { opacity: 0, transform: 'perspective(500px) translateY(12px) rotateX(-12deg)' },
        { opacity: 1, transform: 'none' },
      ], 360, 440 + Math.floor(index / 7) * 28)
    }

    const moonDx = moonTarget.left + moonTarget.width / 2 - moon.rect.left - moon.rect.width / 2
    const moonDy = moonTarget.top + moonTarget.height / 2 - moon.rect.top - moon.rect.height / 2
    animate(moon.clone, [
      { transform: moon.transform, opacity: 1 },
      { opacity: .8, offset: .7 },
      { transform: `translate(${moonDx}px, ${moonDy}px) rotate(0deg) scale(${moonTarget.width / moon.width})`, opacity: 0 },
    ], 800)
    reveal(app.querySelector('.top')!, 470, -8)
    reveal(brandMoon, 580, 0)
    for (const element of app.querySelectorAll('footer, .dock')) reveal(element, 650, 12)
    void Promise.allSettled(animations.map(animation => animation.finished)).then(complete)
  } catch {
    complete()
  }
}
