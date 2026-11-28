import { describe, expect, it } from 'vitest'

import { dailyAverage, percentChange, trendOf } from './kpi'

describe('kpi helpers', () => {
  it('computes the change vs the previous period', () => {
    expect(percentChange(110, 100)).toBeCloseTo(0.1)
    expect(percentChange(102137, 102404)).toBeCloseTo(-0.0026, 4)
    expect(percentChange(5, 0)).toBeNull()
  })

  it('treats changes that round to 0.0% as flat', () => {
    expect(trendOf(0.12)).toBe('up')
    expect(trendOf(-0.003)).toBe('down')
    expect(trendOf(0.0001)).toBe('flat')
  })

  it('averages per day without dividing by zero', () => {
    expect(dailyAverage(900, 3)).toBe(300)
    expect(dailyAverage(0, 0)).toBe(0)
  })
})
