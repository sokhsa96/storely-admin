import { describe, expect, it } from 'vitest'

import { normalizePageSize, parseSort, serializeSort } from './data-table-utils'

describe('data table utils', () => {
  it('round-trips the sort param', () => {
    expect(parseSort('price.desc')).toEqual([{ id: 'price', desc: true }])
    expect(serializeSort([{ id: 'name', desc: false }])).toBe('name.asc')
    expect(serializeSort([])).toBe('')
  })

  it('rejects malformed sort and page size values', () => {
    expect(parseSort('price')).toEqual([])
    expect(parseSort('price.sideways')).toEqual([])
    expect(normalizePageSize(20)).toBe(20)
    expect(normalizePageSize(1000)).toBe(10)
  })
})
