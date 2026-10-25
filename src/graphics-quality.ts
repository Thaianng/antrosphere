export type GraphicsQuality = 'lite' | 'balanced' | 'cinematic'
export type GraphicsProfile = Readonly<{
  maxDpr: number; samples: number; bloom: boolean; environmentSteps: number
  environmentPixels: number; impactPixels: number; debrisCount: number
}>

export const GRAPHICS_PROFILES: Readonly<Record<GraphicsQuality, GraphicsProfile>> = {
  lite: { maxDpr: 1, samples: 0, bloom: false, environmentSteps: 28, environmentPixels: 200000, impactPixels: 380000, debrisCount: 160 },
  balanced: { maxDpr: 2, samples: 4, bloom: true, environmentSteps: 56, environmentPixels: 480000, impactPixels: 1100000, debrisCount: 340 },
  cinematic: { maxDpr: 2, samples: 4, bloom: true, environmentSteps: 80, environmentPixels: 1500000, impactPixels: 2200000, debrisCount: 640 },
}

/** Explicit choices win over device heuristics; old Lite preferences retain their meaning. */
export function resolveGraphicsQuality({ saved, legacyLite, saveData, memory }: {
  saved?: string | null; legacyLite?: string | null; saveData?: boolean; memory?: number
}): GraphicsQuality {
  if (saved === 'lite' || saved === 'balanced' || saved === 'cinematic') return saved
  if (legacyLite === '1' || legacyLite === '0') return legacyLite === '1' ? 'lite' : 'balanced'
  return saveData || (memory ?? 8) <= 4 ? 'lite' : 'balanced'
}
