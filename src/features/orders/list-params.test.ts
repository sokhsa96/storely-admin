import { describe, expect, it } from 'vitest'

import { ORDER_LIST_DEFAULTS, readDay, readOrderListState } from './list-params'

describe('readOrderListState', () => {
  it('uses newest first by default', () => {
    expect(readOrderListState(ORDER_LIST_DEFAULTS)).toMatchObject({
      status: '',
      sort: { column: 'created_at', desc: true },
      page: 1,
      pageSize: 10,
    })
  })

  it('ignores unknown statuses, sort columns and page sizes from the URL', () => {
    const state = readOrderListState({
      ...ORDER_LIST_DEFAULTS,
      status: 'refunded',
      sort: 'customer.asc',
      size: 37,
      page: -2,
    })
    expect(state).toMatchObject({
      status: '',
      sort: { column: 'created_at', desc: true },
      pageSize: 10,
      page: 1,
    })
  })

  it('accepts total sorting and swaps a reversed date range', () => {
    const state = readOrderListState({
      ...ORDER_LIST_DEFAULTS,
      status: 'shipped',
      sort: 'total.asc',
      from: '2026-11-20',
      to: '2026-11-01',
    })
    expect(state).toMatchObject({
      status: 'shipped',
      sort: { column: 'total', desc: false },
      from: '2026-11-01',
      to: '2026-11-20',
    })
  })
})

describe('readDay', () => {
  it('keeps real calendar days only', () => {
    expect(readDay('2026-11-26')).toBe('2026-11-26')
    expect(readDay('2026-02-31')).toBe('')
    expect(readDay('26/11/2026')).toBe('')
    expect(readDay('')).toBe('')
  })
})
