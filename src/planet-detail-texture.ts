type MapSlot<T> = { value: T }
type DetailRequest<T> = { id: string; file: string; slot: MapSlot<T>; fallbacks?: readonly string[] }

/** Keep one focused high-resolution map; stale downloads never overwrite the current body. */
export function createDetailTextureSlot<T extends { dispose(): void }>(load: (file: string) => Promise<T>) {
  let current: { id: string; file: string; slot: MapSlot<T>; fallbacks: readonly string[]; base: T; texture: T | null; loadedFile: string | null; failed: boolean } | null = null
  const clear = (): void => {
    if (current?.texture) { if (current.slot.value === current.texture) current.slot.value = current.base; current.texture.dispose() }
    current = null
  }
  return {
    setBase(id: string, slot: MapSlot<T>, texture: T): void {
      if (current?.id === id && current.slot === slot) { current.base = texture; if (!current.texture) slot.value = texture }
      else slot.value = texture
    },
    focus(request: DetailRequest<T> | null): void {
      const active = current, fallbacks = request?.fallbacks ?? []
      if (request && active && request.id === active.id && request.file === active.file && request.slot === active.slot && fallbacks.length === active.fallbacks.length && fallbacks.every((file, i) => file === active.fallbacks[i])) return
      clear()
      if (!request) return
      const entry = { ...request, fallbacks: [...fallbacks], base: request.slot.value, texture: null as T | null, loadedFile: null as string | null, failed: false }
      current = entry
      // Each tier is tried once. Repeated animation frames neither retry nor retain a second map.
      void (async () => {
        for (const file of [entry.file, ...entry.fallbacks]) {
          try {
            const texture = await load(file)
            if (entry !== current) { texture.dispose(); return }
            entry.texture = texture; entry.loadedFile = file; entry.slot.value = texture
            return
          } catch {
            if (entry !== current) return
          }
        }
        entry.failed = true
      })()
    },
    state: () => current ? { id: current.id, file: current.loadedFile ?? current.file, loaded: !!current.texture, failed: current.failed } : null,
    dispose: clear,
  }
}
