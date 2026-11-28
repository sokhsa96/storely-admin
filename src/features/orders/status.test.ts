import { describe, expect, it } from 'vitest'

import type { OrderStatus } from '@/types'

import { canCancel, canTransition, getNextStatus, isOrderStatus, ORDER_STATUSES } from './status'

describe('order status helpers', () => {
  it('walks the happy path one step at a time', () => {
    expect(getNextStatus('pending')).toBe('processing')
    expect(getNextStatus('processing')).toBe('shipped')
    expect(getNextStatus('shipped')).toBe('delivered')
    expect(getNextStatus('delivered')).toBeNull()
    expect(getNextStatus('cancelled')).toBeNull()
  })

  it('only allows cancelling before shipping', () => {
    expect(canCancel('pending')).toBe(true)
    expect(canCancel('processing')).toBe(true)
    expect(canCancel('shipped')).toBe(false)
    expect(canCancel('delivered')).toBe(false)
    expect(canCancel('cancelled')).toBe(false)
  })

  it('matches the database transition table exactly', () => {
    // Same pairs as public.can_transition() in the order_logic migration.
    const allowed = new Set([
      'pending>processing',
      'processing>shipped',
      'shipped>delivered',
      'pending>cancelled',
      'processing>cancelled',
    ])

    for (const from of ORDER_STATUSES) {
      for (const to of ORDER_STATUSES) {
        expect(canTransition(from, to), `${from} → ${to}`).toBe(allowed.has(`${from}>${to}`))
      }
    }
  })

  it('never offers skipping a step or going backwards', () => {
    const cases: [OrderStatus, OrderStatus][] = [
      ['pending', 'shipped'],
      ['pending', 'delivered'],
      ['shipped', 'processing'],
      ['delivered', 'pending'],
      ['cancelled', 'pending'],
    ]
    for (const [from, to] of cases) expect(canTransition(from, to)).toBe(false)
  })

  it('recognizes valid status strings', () => {
    expect(isOrderStatus('shipped')).toBe(true)
    expect(isOrderStatus('refunded')).toBe(false)
    expect(isOrderStatus('')).toBe(false)
  })
})
