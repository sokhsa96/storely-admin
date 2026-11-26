import { describe, expect, it } from 'vitest'

import ar from './locales/ar.json'
import en from './locales/en.json'

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/

function keys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix]
  return Object.entries(value).flatMap(([key, child]) =>
    keys(child, prefix ? `${prefix}.${key}` : key),
  )
}

/** Plural variants differ by language (Arabic has six), so compare base keys. */
const baseKeys = (value: unknown) =>
  new Set(keys(value).map((key) => key.replace(PLURAL_SUFFIX, '')))

describe('translations', () => {
  it('have the same keys in English and Arabic', () => {
    const english = baseKeys(en)
    const arabic = baseKeys(ar)
    expect([...english].filter((key) => !arabic.has(key))).toEqual([])
    expect([...arabic].filter((key) => !english.has(key))).toEqual([])
  })
})
