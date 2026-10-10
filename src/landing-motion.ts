import './landing-motion.css'

type MotionOptions = { active: () => boolean; lite?: boolean; reveal?: string }

/** Small, shared landing effects. Pointer work runs only while it is settling; nothing captures clicks or touch scrolling. */
export function initLandingMotion(root: HTMLElement, { active, lite = false, reveal }: MotionOptions) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const fine = matchMedia('(hover: hover) and (pointer: fine)')
  const pointer = { x: 0, y: 0 }, target = { x: 0, y: 0 }
  const listeners = new AbortController()
  let frame = 0, disposed = false, playing = false
  root.classList.add('landing-motion')

  const atmosphere = document.createElement('div')
  atmosphere.className = 'landing-atmosphere'
  atmosphere.setAttribute('aria-hidden', 'true')
  for (const className of ['landing-nebula', 'landing-nebula landing-nebula-second', 'landing-glow']) {
    const layer = document.createElement('div')
    layer.className = className
    atmosphere.append(layer)
  }
  const count = lite || matchMedia('(max-width: 820px)').matches ? 20 : 38
  for (let i = 0; i < count; i++) {
    const star = document.createElement('i')
    star.className = 'landing-star'
    star.style.cssText = `left:${(i * 37 + 11) % 100}%;top:${(i * 61 + 7) % 98}%;--star-size:${i % 5 === 0 ? 3 : 2}px;--star-duration:${3 + i % 6}s;--star-delay:-${i % 9}s`
    atmosphere.append(star)
  }
  for (let i = 0; i < (lite ? 1 : 3); i++) {
    const meteor = document.createElement('i')
    meteor.className = `landing-meteor${i === 0 ? ' landing-meteor-primary' : ''}`
    meteor.style.cssText = `left:${68 + i * 11}%;top:${13 + i * 17}%;--meteor-duration:${11 + i * 4}s;--meteor-delay:-${9 + i * 3}s`
    atmosphere.append(meteor)
  }
  root.prepend(atmosphere)

  const reveals = reveal ? [...root.querySelectorAll<HTMLElement>(reveal)] : []
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.replace('motion-pending', 'motion-visible')
      observer.unobserve(entry.target)
    }
  }, { threshold: 0.08 })
  for (const [i, element] of reveals.entries()) {
    element.style.setProperty('--reveal-delay', `${Math.min(i, 6) * 0.07}s`)
    element.classList.add('motion-pending')
    observer.observe(element)
  }

  const cards = [...root.querySelectorAll<HTMLElement>('[data-motion-card]')]
  const presses = [...root.querySelectorAll<HTMLElement>('[data-motion-press]')]
  const resetPointer = () => {
    pointer.x = pointer.y = target.x = target.y = 0
    cancelAnimationFrame(frame)
    frame = 0
    root.style.setProperty('--parallax-x', '0px')
    root.style.setProperty('--parallax-y', '0px')
    root.style.setProperty('--glow-opacity', '0')
    for (const card of cards) {
      card.style.setProperty('--tilt-x', '0deg')
      card.style.setProperty('--tilt-y', '0deg')
    }
  }
  const sync = () => {
    playing = !disposed && active() && !document.hidden
    root.dataset.motionActive = String(playing)
    if (!playing || reduced.matches || !fine.matches) resetPointer()
  }
  const settle = () => {
    frame = 0
    if (!playing || reduced.matches || !fine.matches) return
    pointer.x += (target.x - pointer.x) * 0.12
    pointer.y += (target.y - pointer.y) * 0.12
    root.style.setProperty('--parallax-x', `${pointer.x * 12}px`)
    root.style.setProperty('--parallax-y', `${pointer.y * 9}px`)
    root.style.setProperty('--light-x', `${(pointer.x + 1) * root.clientWidth / 2}px`)
    root.style.setProperty('--light-y', `${(pointer.y + 1) * root.clientHeight / 2}px`)
    if (Math.abs(target.x - pointer.x) + Math.abs(target.y - pointer.y) > 0.002) frame = requestAnimationFrame(settle)
  }
  root.addEventListener('pointermove', event => {
    if (!playing || reduced.matches || !fine.matches || event.pointerType === 'touch') return
    const rect = root.getBoundingClientRect()
    target.x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1))
    target.y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1))
    root.style.setProperty('--glow-opacity', '1')
    if (!frame) frame = requestAnimationFrame(settle)
  }, { passive: true, signal: listeners.signal })
  root.addEventListener('pointerleave', () => {
    target.x = target.y = 0
    root.style.setProperty('--glow-opacity', '0')
    if (playing && !reduced.matches && fine.matches && !frame) frame = requestAnimationFrame(settle)
  }, { signal: listeners.signal })
  for (const card of cards) {
    card.addEventListener('pointermove', event => {
      if (!playing || reduced.matches || !fine.matches || event.pointerType === 'touch') return
      const rect = card.getBoundingClientRect()
      const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1))
      const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1))
      card.style.setProperty('--tilt-x', `${-y * 5}deg`)
      card.style.setProperty('--tilt-y', `${x * 6}deg`)
    }, { passive: true, signal: listeners.signal })
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tilt-x', '0deg')
      card.style.setProperty('--tilt-y', '0deg')
    }, { signal: listeners.signal })
  }
  const timers = new Set<ReturnType<typeof setTimeout>>()
  for (const button of presses) button.addEventListener('pointerdown', event => {
    if (!playing || reduced.matches || event.button !== 0 || button.matches(':disabled')) return
    const rect = button.getBoundingClientRect(), size = Math.hypot(rect.width, rect.height) * 2
    const ripple = document.createElement('i')
    ripple.className = 'landing-ripple'
    ripple.setAttribute('aria-hidden', 'true')
    ripple.style.cssText = `left:${event.clientX - rect.left}px;top:${event.clientY - rect.top}px;width:${size}px;height:${size}px`
    button.append(ripple)
    const timer = setTimeout(() => { ripple.remove(); timers.delete(timer) }, 700)
    timers.add(timer)
  }, { passive: true, signal: listeners.signal })

  const visibility = new MutationObserver(sync)
  visibility.observe(root, { attributes: true, attributeFilter: ['class'] })
  visibility.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  document.addEventListener('visibilitychange', sync, { signal: listeners.signal })
  reduced.addEventListener('change', sync, { signal: listeners.signal })
  fine.addEventListener('change', sync, { signal: listeners.signal })
  const destroy = () => {
    if (disposed) return
    disposed = true
    sync()
    listeners.abort()
    observer.disconnect()
    visibility.disconnect()
    for (const timer of timers) clearTimeout(timer)
    root.querySelectorAll('.landing-ripple').forEach(ripple => ripple.remove())
    atmosphere.remove()
  }
  window.addEventListener('pagehide', event => { if (!event.persisted) destroy() }, { signal: listeners.signal })
  sync()
  return { pointer, destroy }
}
