import { describe, expect, it } from 'vitest'

import { parseOrderSearch } from './search'

describe('parseOrderSearch', () => {
  it('treats digits, with or without #, as an order number', () => {
    expect(parseOrderSearch('10023')).toEqual({ kind: 'number', value: 10023 })
    expect(parseOrderSearch(' #10023 ')).toEqual({ kind: 'number', value: 10023 })
  })

  it('searches emails as typed, escaping LIKE wildcards', () => {
    expect(parseOrderSearch('reem.alanazi@example.com')).toEqual({
      kind: 'email',
      value: 'reem.alanazi@example.com',
    })
    expect(parseOrderSearch('a_b%c*@x.com')).toEqual({ kind: 'email', value: 'a\\_b\\%c@x.com' })
  })

  it('strips characters that would change a PostgREST or() filter', () => {
    expect(parseOrderSearch('reem,status.eq.cancelled')).toEqual({
      kind: 'text',
      value: 'reem status eq cancelled',
    })
    expect(parseOrderSearch('ليان الشهري')).toEqual({ kind: 'text', value: 'ليان الشهري' })
  })

  it('returns null for empty or punctuation-only input', () => {
    expect(parseOrderSearch('')).toBeNull()
    expect(parseOrderSearch('  (,)  ')).toBeNull()
    expect(parseOrderSearch('#')).toBeNull()
  })
})
