import { describe, expect, it } from 'vitest'

import { SLUG_PATTERN, slugify } from './slug'

describe('slugify', () => {
  it.each([
    ['Oud', 'oud'],
    ['Gift Sets', 'gift-sets'],
    ['Rare Woods & Résines', 'rare-woods-resines'],
    ['  --Fresh!! Citrus--  ', 'fresh-citrus'],
    ['عود', ''],
  ])('%j → %j', (input, expected) => {
    expect(slugify(input)).toBe(expected)
  })

  it('always produces a value the database accepts (or nothing)', () => {
    const slug = slugify('A'.repeat(80) + ' b')
    expect(slug.length).toBeLessThanOrEqual(60)
    expect(SLUG_PATTERN.test(slug)).toBe(true)
  })
})
