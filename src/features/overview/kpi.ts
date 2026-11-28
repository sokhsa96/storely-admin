/**
 * Change versus the previous period as a ratio (0.125 = +12.5%), or null when
 * the previous period was 0: "up from nothing" has no meaningful percentage.
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null
  return (current - previous) / previous
}

export type Trend = 'up' | 'down' | 'flat'

/** Changes that round to 0.0% read as flat. */
export function trendOf(change: number): Trend {
  if (Math.abs(change) < 0.0005) return 'flat'
  return change > 0 ? 'up' : 'down'
}

/** Average order value per day for the sparkline; days without orders count as 0. */
export function dailyAverage(revenue: number, orders: number): number {
  return orders > 0 ? revenue / orders : 0
}
