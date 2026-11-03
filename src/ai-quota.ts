import { vietnamDay } from './home.ts'

export const AI_CALLS_PER_DAY = 3
export type AiQuota = { left: number; limit: number; resetAfterMs: number }

/** Vietnamese civil days are UTC+7 throughout the year; the end belongs to the following day. */
export function aiQuotaWindow(ms: number): { start: number; end: number } {
  const start = Date.parse(`${vietnamDay(ms)}T00:00:00+07:00`)
  return { start, end: start + 864e5 }
}
