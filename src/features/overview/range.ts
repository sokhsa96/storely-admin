import { addDays, daysBetween, readDay, storeToday } from '@/lib/store-time'

export const RANGE_PRESETS = ['7d', '30d', '90d', 'month'] as const
export type RangePreset = (typeof RANGE_PRESETS)[number]
export type RangeKind = RangePreset | 'custom'

/** URL search params for the overview, with their defaults (PRD §6.3: last 30 days). */
export const OVERVIEW_DEFAULTS = { range: '30d', from: '', to: '' }

export type OverviewUrlState = typeof OVERVIEW_DEFAULTS

/** An inclusive range of store days (`yyyy-MM-dd`). */
export interface DayRange {
  from: string
  to: string
}

export interface ResolvedRange extends DayRange {
  kind: RangeKind
  /** Length in days, counting both ends. */
  days: number
}

const LAST_N_DAYS: Record<Exclude<RangePreset, 'month'>, number> = { '7d': 7, '30d': 30, '90d': 90 }

function isPreset(value: string): value is RangePreset {
  return (RANGE_PRESETS as readonly string[]).includes(value)
}

function presetRange(preset: RangePreset, today: string): DayRange {
  if (preset === 'month') return { from: `${today.slice(0, 8)}01`, to: today }
  // "Last 7 days" includes today, so it starts 6 days back.
  return { from: addDays(today, 1 - LAST_N_DAYS[preset]), to: today }
}

/**
 * Turns the URL state into concrete days, in store time. Unknown presets and
 * broken custom ranges fall back to the default instead of showing an error.
 * Custom ranges are capped at today: the future has no orders yet.
 */
export function resolveRange(state: OverviewUrlState, today: string = storeToday()): ResolvedRange {
  if (state.range === 'custom') {
    let from = readDay(state.from)
    let to = readDay(state.to)
    if (from && to) {
      // A reversed range from a hand-edited URL is almost certainly meant the other way round.
      if (from > to) [from, to] = [to, from]
      if (to > today) to = today
      if (from <= to) return { kind: 'custom', from, to, days: daysBetween(from, to) }
    }
  }

  const kind = isPreset(state.range) ? state.range : '30d'
  const range = presetRange(kind, today)
  return { kind, ...range, days: daysBetween(range.from, range.to) }
}
