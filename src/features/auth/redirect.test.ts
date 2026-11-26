import { describe, expect, it } from 'vitest'

import { buildLoginPath, getSafeRedirect } from './redirect'

describe('getSafeRedirect', () => {
  it('keeps internal paths', () => {
    expect(getSafeRedirect('/orders?status=pending')).toBe('/orders?status=pending')
  })

  it.each([
    null,
    '',
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
    'javascript:alert(1)',
    '/login',
    '/login?redirect=/x',
    '/orders\n',
  ])('falls back to / for %j', (value) => {
    expect(getSafeRedirect(value)).toBe('/')
  })
})

describe('buildLoginPath', () => {
  it('encodes the current path', () => {
    expect(buildLoginPath('/orders?page=2')).toBe('/login?redirect=%2Forders%3Fpage%3D2')
    expect(buildLoginPath('/')).toBe('/login')
  })
})
