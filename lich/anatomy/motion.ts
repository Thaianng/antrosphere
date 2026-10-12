type MachineMotion = { animate(element: SVGElement, frames: Keyframe[], duration: number): Promise<boolean>; stop(): void }

/** One-shot motion finishes offscreen or under reduced motion; superseded transitions always settle their promises. */
export function initMachineMotion(root: HTMLElement): MachineMotion {
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let animations: Animation[] = []
  const visible = (): boolean => { const r = root.getBoundingClientRect(); return root.checkVisibility() && r.height > 0 && r.bottom > 0 && r.top < innerHeight }
  const finish = (): void => { for (const animation of [...animations]) animation.finish() }
  new IntersectionObserver(entries => { if (!entries.at(-1)!.isIntersecting) finish() }).observe(root)
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish() })
  still.addEventListener('change', () => { if (still.matches) finish() })
  return {
    stop(): void { for (const animation of [...animations]) animation.cancel(); animations = [] },
    animate(element, frames, duration): Promise<boolean> {
      if (still.matches || document.hidden || !visible()) return Promise.resolve(true)
      return new Promise(resolve => {
        const animation = element.animate(frames, { duration, easing: 'cubic-bezier(.32,.72,0,1)' })
        animations = [...animations, animation]
        const settle = (finished: boolean): void => { animations = animations.filter(a => a !== animation); resolve(finished) }
        animation.onfinish = (): void => settle(true)
        animation.oncancel = (): void => settle(false)
      })
    },
  }
}
