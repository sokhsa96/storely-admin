import { describe, expect, it } from 'vitest'

import { buildCustomerSearchFilter } from './search'

describe('buildCustomerSearchFilter', () => {
  it('returns null for empty input', () => {
    expect(buildCustomerSearchFilter('   ')).toBeNull()
  })

  it('matches name or email for text', () => {
    expect(buildCustomerSearchFilter('  Sara  Al ')).toBe(
      'full_name.ilike."%Sara Al%",email.ilike."%Sara Al%"',
    )
  })

  it('drops quotes, backslashes and wildcards', () => {
    expect(buildCustomerSearchFilter('a"b\\c%d*e')).toBe(
      'full_name.ilike."%a b c d e%",email.ilike."%a b c d e%"',
    )
  })

  it('keeps PostgREST reserved characters inside the quoted value', () => {
    expect(buildCustomerSearchFilter('sara@x.com')).toContain('email.ilike."%sara@x.com%"')
  })

  it('also matches the phone by digits, without the local leading 0', () => {
    expect(buildCustomerSearchFilter('053 005')).toBe(
      'full_name.ilike."%053 005%",email.ilike."%053 005%",phone.ilike."%53005%"',
    )
    expect(buildCustomerSearchFilter('+966530')).toContain('phone.ilike."%966530%"')
  })

  it('skips the phone clause for text or very short numbers', () => {
    expect(buildCustomerSearchFilter('Sara 2')).not.toContain('phone')
    expect(buildCustomerSearchFilter('05')).not.toContain('phone')
  })
})
