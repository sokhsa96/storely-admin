import { describe, expect, it } from 'vitest'

import { addDays, daysBetween, readDay, storeToday, toStoreBounds } from './store-time'

describe('store time', () => {
  it('accepts only real calendar days', () => {
    expect(readDay('2026-11-26')).toBe('2026-11-26')
    expect(readDay('2026-02-31')).toBe('')
    expect(readDay('26/11/2026')).toBe('')
    expect(readDay('')).toBe('')
  })

  it('adds days across month and year ends', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
  })

  it('counts days inclusively', () => {
    expect(daysBetween('2026-11-01', '2026-11-01')).toBe(1)
    expect(daysBetween('2026-10-30', '2026-11-28')).toBe(30)
  })

  it("uses the store's date, not the viewer's", () => {
    // 22:30 UTC on Nov 27 is already Nov 28 in Riyadh (UTC+3).
    expect(storeToday(new Date('2026-11-27T22:30:00Z'))).toBe('2026-11-28')
    expect(storeToday(new Date('2026-11-27T20:59:00Z'))).toBe('2026-11-27')
  })

  it('turns an inclusive day range into half-open store timestamps', () => {
    expect(toStoreBounds('2026-11-01', '2026-11-10')).toEqual({
      from: '2026-11-01T00:00:00+03:00',
      to: '2026-11-11T00:00:00+03:00',
    })
  })
})
