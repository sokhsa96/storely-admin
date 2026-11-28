import { describe, expect, it } from 'vitest'

import { CUSTOMER_LIST_DEFAULTS, readCustomerListState } from './list-params'

describe('readCustomerListState', () => {
  it('defaults to the best customers first', () => {
    expect(readCustomerListState(CUSTOMER_LIST_DEFAULTS)).toEqual({
      search: '',
      city: '',
      sort: { column: 'total_spent', desc: true },
      page: 1,
      pageSize: 10,
    })
  })

  it('accepts the sortable columns', () => {
    const state = readCustomerListState({ ...CUSTOMER_LIST_DEFAULTS, sort: 'last_order_at.asc' })
    expect(state.sort).toEqual({ column: 'last_order_at', desc: false })
  })

  it('falls back on unknown sort columns, bad pages and sizes', () => {
    const state = readCustomerListState({
      ...CUSTOMER_LIST_DEFAULTS,
      sort: 'email.desc',
      page: -2,
      size: 7,
      city: '  Jeddah ',
    })
    expect(state.sort).toEqual({ column: 'total_spent', desc: true })
    expect(state.page).toBe(1)
    expect(state.pageSize).toBe(10)
    expect(state.city).toBe('Jeddah')
  })
})
