import { describe, expect, it } from 'vitest'

import { AppError, toAppError } from './errors'

describe('toAppError', () => {
  it.each([
    [
      { code: '42501', message: 'permission denied for table products' },
      'permission',
      'errors.permission',
    ],
    [{ code: '23505', message: 'duplicate key' }, 'conflict', 'errors.conflict'],
    [{ code: '23503', message: 'violates foreign key' }, 'in-use', 'errors.inUse'],
    [{ code: '23514', message: 'check constraint' }, 'validation', 'errors.validation'],
    [{ code: 'PGRST116', message: 'no rows' }, 'not-found', 'errors.notFound'],
    [{ code: 'P0001', message: 'insufficient_stock' }, 'validation', 'errors.insufficientStock'],
    [{ code: 'P0001', message: 'last_admin' }, 'validation', 'errors.lastAdmin'],
    [{ code: 'P0001', message: 'role_change_forbidden' }, 'permission', 'errors.permission'],
    [
      { code: 'invalid_credentials', message: 'Invalid login credentials' },
      'auth',
      'errors.invalidCredentials',
    ],
  ])('maps %o to %s', (input, kind, messageKey) => {
    const error = toAppError(input)
    expect(error).toBeInstanceOf(AppError)
    expect(error.kind).toBe(kind)
    expect(error.messageKey).toBe(messageKey)
  })

  it('treats failed fetches as network errors', () => {
    expect(toAppError(new TypeError('Failed to fetch')).kind).toBe('network')
  })

  it('never leaks unknown messages', () => {
    const error = toAppError(new Error('relation "secret_table" does not exist'))
    expect(error.kind).toBe('unknown')
    expect(error.messageKey).toBe('errors.unknown')
  })

  it('returns AppErrors unchanged', () => {
    const original = new AppError('conflict', 'errors.conflict')
    expect(toAppError(original)).toBe(original)
  })
})
