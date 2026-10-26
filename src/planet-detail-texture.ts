type MapSlot<T> = { value: T }

/** Keep one focused high-resolution map; stale downloads never overwrite the current body. */
export function createDetailTextureSlot<T extends { dispose(): void }>(load: (file: string) => Promise<T>) {
  let current: { id: string; file: string; slot: MapSlot<T>; base: T; texture: T | null; failed: boolean } | null = null
  const clear = (): void => {
    if (current?.texture) { if (current.slot.value === current.texture) current.slot.value = current.base; current.texture.dispose() }
    current = null
  }
  return {
    setBase(id: string, slot: MapSlot<T>, texture: T): void {
      if (current?.id === id) { current.base = texture; if (!current.texture) slot.value = texture }
      else slot.value = texture
    },
    focus(request: { id: string; file: string; slot: MapSlot<T> } | null): void {
      if (request?.id === current?.id && request?.file === current?.file) return
      clear()
      if (!request) return
      const entry = { ...request, base: request.slot.value, texture: null as T | null, failed: false }
      current = entry
      load(request.file).then(texture => {
        if (entry !== current) { texture.dispose(); return }
        entry.texture = texture; entry.slot.value = texture
      }).catch(() => { if (entry === current) entry.failed = true })
    },
    state: () => current ? { id: current.id, loaded: !!current.texture, failed: current.failed } : null,
    dispose: clear,
  }
}
