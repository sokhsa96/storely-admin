import { describe, expect, it, vi } from 'vitest'

import {
  formatCurrency,
  formatDate,
  formatDay,
  formatDayRange,
  formatDayShort,
  formatNumber,
  formatPercentChange,
  formatRelativeTime,
} from './format'

describe('format', () => {
  it('formats SAR money in both languages with Latin digits', () => {
    expect(formatCurrency(1234.5, 'en')).toMatch(/SAR\s?1,234\.50/)
    const arabic = formatCurrency(1234.5, 'ar')
    expect(arabic).toContain('1,234.50')
    expect(arabic).not.toMatch(/[٠-٩]/)
  })

  it('formats numbers and signed percent changes', () => {
    expect(formatNumber(12500, 'en')).toBe('12,500')
    expect(formatNumber(12500, 'ar')).not.toMatch(/[٠-٩]/)
    expect(formatPercentChange(0.125, 'en')).toBe('+12.5%')
    expect(formatPercentChange(-0.03, 'en')).toBe('-3%')
    expect(formatPercentChange(0, 'en')).toBe('0%')
  })

  it('shows dates in store time (Asia/Riyadh)', () => {
    // 22:30 UTC is already the next day in Riyadh (UTC+3).
    expect(formatDate('2026-11-25T22:30:00Z', 'en')).toBe('Nov 26, 2026')
    expect(formatDate('2026-11-25T22:30:00Z', 'ar')).toContain('26')
  })

  it('formats calendar days without shifting them across time zones', () => {
    expect(formatDay('2026-11-01', 'en')).toBe('Nov 1, 2026')
    expect(formatDayShort('2026-11-01', 'en')).toBe('Nov 1')
    // Intl puts thin spaces around the dash.
    expect(formatDayRange('2026-11-01', '2026-11-26', 'en')).toMatch(/^Nov 1\s–\s26, 2026$/)
    expect(formatDayRange('2026-10-30', '2026-11-02', 'ar')).not.toMatch(/[٠-٩]/)
  })

  it('formats relative time per language', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-26T12:00:00Z'))
    expect(formatRelativeTime('2026-11-26T09:00:00Z', 'en')).toBe('about 3 hours ago')
    expect(formatRelativeTime('2026-11-26T09:00:00Z', 'ar')).toMatch(/ساعات/)
    vi.useRealTimers()
  })
})
