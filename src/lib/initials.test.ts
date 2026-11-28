import { describe, expect, it } from 'vitest'

import { getInitials } from './initials'

describe('getInitials', () => {
  it('uses the first two words of the name, or the email', () => {
    expect(getInitials('Noura Al-Harbi', 'staff@storely.demo')).toBe('NA')
    expect(getInitials('Reem', 'reem@example.com')).toBe('RE')
    expect(getInitials('  ', 'staff@storely.demo')).toBe('ST')
  })
})
