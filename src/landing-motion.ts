import './landing-motion.css'

type MotionOptions = { active: () => boolean; lite?: boolean; reveal?: string }

/** Small, shared landing effects. Pointer work runs only while it is settling; nothing captures clicks or touch scrolling. */
export function initLandingMotion(root: HTMLElement, { active, lite = false, reveal }: MotionOptions) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const fine = matchMedia('(hover: hover) and (pointer: fine)')
  const pointer = { x: 0, y: 0 }, target = { x: 0, y: 0 }
  const listeners = new AbortController()
  let frame = 0, lastFrameTime = 0, disposed = false, playing = false
  root.classList.add('landing-motion')

  const atmosphere = document.createElement('div')
  atmosphere.className = 'landing-atmosphere'
  atmosphere.setAttribute('aria-hidden', 'true')
  for (const className of ['landing-nebula', 'landing-nebula landing-nebula-second', 'landing-aurora', 'landing-glow']) {
    const layer = document.createElement('div')
    layer.className = className
    atmosphere.append(layer)
  }
  const count = lite || matchMedia('(max-width: 820px)').matches ? 20 : 38
  for (let i = 0; i < count; i++) {
    const star = document.createElement('i')
    star.className = 'landing-star'
    star.style.cssText = `left:${(i * 37 + 11) % 100}%;top:${(i * 61 + 7) % 98}%;--star-depth:${i % 3 === 0 ? -1.5 : .5};--star-size:${i % 5 === 0 ? 3 : 2}px;--star-duration:${5 + i % 6}s;--star-delay:-${i % 9}s`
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

  const surfaces = [...root.querySelectorAll<HTMLElement>('[data-motion-card], [data-motion-magnet]')].map(element => ({
    element, card: element.hasAttribute('data-motion-card'), x: 0, y: 0, targetX: 0, targetY: 0,
  }))
  const presses = [...root.querySelectorAll<HTMLElement>('[data-motion-press]')]
  const paintSurface = (surface: typeof surfaces[number]) => {
    const { element, x, y, card } = surface
    if (card) {
      element.style.setProperty('--tilt-x', `${-y * 3}deg`)
      element.style.setProperty('--tilt-y', `${x * 4}deg`)
      element.style.setProperty('--surface-x', `${(x + 1) * 50}%`)
      element.style.setProperty('--surface-y', `${(y + 1) * 50}%`)
    } else {
      element.style.setProperty('--magnet-x', `${x * 5}px`)
      element.style.setProperty('--magnet-y', `${y * 3}px`)
    }
  }
  const resetPointer = () => {
    pointer.x = pointer.y = target.x = target.y = 0
    cancelAnimationFrame(frame)
    frame = 0
    lastFrameTime = 0
    root.style.setProperty('--parallax-x', '0px')
    root.style.setProperty('--parallax-y', '0px')
    root.style.setProperty('--glow-opacity', '0')
    for (const surface of surfaces) {
      surface.x = surface.y = surface.targetX = surface.targetY = 0
      surface.element.style.setProperty('--surface-active', '0')
      paintSurface(surface)
    }
  }
  const sync = () => {
    playing = !disposed && active() && !document.hidden
    root.dataset.motionActive = String(playing)
    if (!playing || reduced.matches || !fine.matches) resetPointer()
  }
  const settle = (time: number) => {
    frame = 0
    if (!playing || reduced.matches || !fine.matches) return
    // Keep the same glide duration across high refresh displays and busy 3D frames.
    const elapsed = lastFrameTime ? Math.min(time - lastFrameTime, 100) : 1000 / 60
    lastFrameTime = time
    const follow = 1 - Math.exp(-elapsed / 130), surfaceFollow = 1 - Math.exp(-elapsed / 95)
    pointer.x += (target.x - pointer.x) * follow
    pointer.y += (target.y - pointer.y) * follow
    root.style.setProperty('--parallax-x', `${pointer.x * 12}px`)
    root.style.setProperty('--parallax-y', `${pointer.y * 9}px`)
    root.style.setProperty('--light-x', `${(pointer.x + 1) * root.clientWidth / 2}px`)
    root.style.setProperty('--light-y', `${(pointer.y + 1) * root.clientHeight / 2}px`)
    let settling = Math.abs(target.x - pointer.x) + Math.abs(target.y - pointer.y) > 0.002
    for (const surface of surfaces) {
      surface.x += (surface.targetX - surface.x) * surfaceFollow
      surface.y += (surface.targetY - surface.y) * surfaceFollow
      // Land exactly at rest so a tiny fractional translation cannot soften button text.
      if (Math.abs(surface.targetX - surface.x) < 0.002) surface.x = surface.targetX
      if (Math.abs(surface.targetY - surface.y) < 0.002) surface.y = surface.targetY
      paintSurface(surface)
      settling ||= Math.abs(surface.targetX - surface.x) + Math.abs(surface.targetY - surface.y) > 0.002
    }
    if (settling) frame = requestAnimationFrame(settle)
    else lastFrameTime = 0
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
  for (const surface of surfaces) {
    const { element } = surface
    element.addEventListener('pointermove', event => {
      if (!playing || reduced.matches || !fine.matches || event.pointerType === 'touch' || element.matches(':disabled')) return
      const rect = element.getBoundingClientRect()
      surface.targetX = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1))
      surface.targetY = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1))
      element.style.setProperty('--surface-active', '1')
      if (!frame) frame = requestAnimationFrame(settle)
    }, { passive: true, signal: listeners.signal })
    element.addEventListener('pointerleave', () => {
      surface.targetX = surface.targetY = 0
      element.style.setProperty('--surface-active', '0')
      if (playing && !reduced.matches && fine.matches && !frame) frame = requestAnimationFrame(settle)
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
