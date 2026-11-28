import { STORE_TIME_ZONE } from './format'

/**
 * Calendar days in the store's time zone. Days are `yyyy-MM-dd` strings so
 * they never shift with the viewer's own time zone.
 *
 * The store runs on Riyadh time (`STORE_TIME_ZONE`), which is UTC+3 all year
 * (no daylight saving), so a store day starts at `T00:00:00+03:00`.
 */
export const STORE_UTC_OFFSET = '+03:00'

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** A real calendar day as `yyyy-MM-dd`, or '' (rejects e.g. `2026-02-31`). */
export function readDay(value: string): string {
  if (!DAY_PATTERN.test(value)) return ''
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : ''
}

/** The instant a store day starts, as an ISO timestamp with the store offset. */
export function startOfStoreDay(day: string): string {
  return `${day}T00:00:00${STORE_UTC_OFFSET}`
}

/** `day` plus `amount` days (negative to go back). */
export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

/** Whole days from `from` to `to`, counting both ends (`2026-11-01`..`2026-11-01` is 1). */
export function daysBetween(from: string, to: string): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)
  return Math.round(ms / 86_400_000) + 1
}

/** Today's date in the store, e.g. it's already tomorrow in Riyadh at 22:00 UTC. */
export function storeToday(now: Date = new Date()): string {
  // en-CA formats as yyyy-MM-dd.
  return new Intl.DateTimeFormat('en-CA', { timeZone: STORE_TIME_ZONE }).format(now)
}

/** A day range (inclusive) as the half-open timestamp bounds the database expects. */
export function toStoreBounds(from: string, to: string): { from: string; to: string } {
  return { from: startOfStoreDay(from), to: startOfStoreDay(addDays(to, 1)) }
}
