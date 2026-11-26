import { describe, expect, it, vi } from 'vitest'

import { sanitizeSearch } from './api'
import { PRODUCT_LIST_DEFAULTS, readProductListState } from './list-params'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))

describe('readProductListState', () => {
  it('uses defaults for an empty URL', () => {
    expect(readProductListState(PRODUCT_LIST_DEFAULTS)).toEqual({
      search: '',
      categoryId: '',
      status: '',
      stock: '',
      sort: { column: 'updated_at', desc: true },
      page: 1,
      pageSize: 10,
    })
  })

  it('ignores values a user could type into the URL', () => {
    const state = readProductListState({
      ...PRODUCT_LIST_DEFAULTS,
      status: 'deleted',
      stock: 'lots',
      sort: 'password.asc',
      page: -3,
      size: 5000,
    })
    expect(state).toMatchObject({
      status: '',
      stock: '',
      sort: { column: 'updated_at', desc: true },
      page: 1,
      pageSize: 10,
    })
  })

  it('keeps valid filters and sort', () => {
    expect(
      readProductListState({
        ...PRODUCT_LIST_DEFAULTS,
        stock: 'low',
        sort: 'price.asc',
        page: 3,
        size: 50,
      }),
    ).toMatchObject({ stock: 'low', sort: { column: 'price', desc: false }, page: 3, pageSize: 50 })
  })
})

describe('sanitizeSearch', () => {
  it('strips characters that would change a PostgREST or() filter', () => {
    expect(sanitizeSearch('oud),is_active.eq.false')).toBe('oud is active eq false')
    expect(sanitizeSearch('100%_')).toBe('100')
    expect(sanitizeSearch('  STR-OUD  ')).toBe('STR-OUD')
    expect(sanitizeSearch('عود ملكي')).toBe('عود ملكي')
  })
})
