import { phaseDisc } from './anatomy/calendar-art.ts'
import moonTexture from '../public/textures/2k_moon.webp'

/** Reuse the calendar instrument's phase geometry over the Moon's surface texture. */
export function lunarDisc(lit: number, waxing: boolean, id: string): string {
  return `<svg class="lunar-disc" viewBox="-12 -12 24 24" aria-hidden="true"><defs><clipPath id="${id}"><path d="${phaseDisc(lit, waxing)}"/></clipPath><clipPath id="${id}-rim"><circle r="11"/></clipPath><radialGradient id="${id}-shade"><stop offset="65%" stop-opacity="0"/><stop offset="100%" stop-opacity=".35"/></radialGradient></defs><g clip-path="url(#${id}-rim)"><image class="lunar-earthshine" href="${moonTexture}" x="-11" y="-11" width="22" height="22" preserveAspectRatio="xMidYMid slice"/><image href="${moonTexture}" x="-11" y="-11" width="22" height="22" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/><circle r="11" fill="url(#${id}-shade)"/></g><circle class="lunar-rim" r="11"/></svg>`
}
