import { describe, expect, it } from 'vitest'

import { customerSchema } from './schema'

describe('customerSchema', () => {
  it('trims values and turns empty optional fields into null', () => {
    expect(customerSchema.parse({ full_name: '  Reem  ', phone: ' ', city: '' })).toEqual({
      full_name: 'Reem',
      phone: null,
      city: null,
    })
  })

  it('accepts common phone formats', () => {
    for (const phone of ['+966530050776', '+966 53 005 0776', '053-005-0776']) {
      expect(customerSchema.safeParse({ full_name: 'A', phone, city: '' }).success).toBe(true)
    }
  })

  it('rejects a missing name and an invalid phone with i18n keys', () => {
    const result = customerSchema.safeParse({ full_name: ' ', phone: 'call me', city: '' })
    expect(result.success).toBe(false)
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'validation.required',
      'validation.phone',
    ])
  })
})
