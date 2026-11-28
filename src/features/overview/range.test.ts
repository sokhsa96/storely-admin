import { describe, expect, it } from 'vitest'

import { OVERVIEW_DEFAULTS, resolveRange } from './range'

const TODAY = '2026-11-28'
const resolve = (state: Partial<typeof OVERVIEW_DEFAULTS>) =>
  resolveRange({ ...OVERVIEW_DEFAULTS, ...state }, TODAY)

describe('resolveRange', () => {
  it('defaults to the last 30 days, including today', () => {
    expect(resolve({})).toEqual({ kind: '30d', from: '2026-10-30', to: TODAY, days: 30 })
  })

  it('resolves the presets', () => {
    expect(resolve({ range: '7d' })).toMatchObject({ from: '2026-11-22', days: 7 })
    expect(resolve({ range: '90d' })).toMatchObject({ from: '2026-08-31', days: 90 })
    expect(resolve({ range: 'month' })).toMatchObject({ from: '2026-11-01', to: TODAY, days: 28 })
  })

  it('accepts a custom range, swapping reversed dates and capping at today', () => {
    expect(resolve({ range: 'custom', from: '2026-11-10', to: '2026-11-01' })).toEqual({
      kind: 'custom',
      from: '2026-11-01',
      to: '2026-11-10',
      days: 10,
    })
    expect(resolve({ range: 'custom', from: '2026-11-20', to: '2026-12-31' })).toMatchObject({
      to: TODAY,
      days: 9,
    })
  })

  it('falls back to the default for unknown or broken values', () => {
    expect(resolve({ range: 'year' }).kind).toBe('30d')
    expect(resolve({ range: 'custom', from: '2026-02-31', to: '2026-03-01' }).kind).toBe('30d')
    // Entirely in the future: nothing to show.
    expect(resolve({ range: 'custom', from: '2027-01-01', to: '2027-01-05' }).kind).toBe('30d')
  })
})
