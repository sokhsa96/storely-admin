/**
 * Normalizes Supabase / Postgres / network errors into one AppError type with
 * an i18n key, so the UI never shows raw database messages.
 */

export type AppErrorKind =
  'permission' | 'conflict' | 'in-use' | 'not-found' | 'validation' | 'auth' | 'network' | 'unknown'

export class AppError extends Error {
  readonly kind: AppErrorKind
  /** i18n key under `errors.*`, e.g. `errors.permission`. */
  readonly messageKey: string
  /** Postgres / PostgREST code when available (e.g. `23505`). */
  readonly code: string | undefined

  constructor(
    kind: AppErrorKind,
    messageKey: string,
    options: { code?: string; cause?: unknown } = {},
  ) {
    super(messageKey, { cause: options.cause })
    this.name = 'AppError'
    this.kind = kind
    this.messageKey = messageKey
    this.code = options.code
  }
}

/** Error keys raised by our own database functions and triggers (see migrations). */
const DATABASE_MESSAGE_KEYS: Record<string, string> = {
  invalid_status_transition: 'errors.invalidStatusTransition',
  insufficient_stock: 'errors.insufficientStock',
  product_inactive: 'errors.productInactive',
  last_admin: 'errors.lastAdmin',
  role_change_forbidden: 'errors.permission',
}

function readString(value: unknown, key: string): string | undefined {
  if (typeof value === 'object' && value !== null && key in value) {
    const field = (value as Record<string, unknown>)[key]
    return typeof field === 'string' ? field : undefined
  }
  return undefined
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error

  const code = readString(error, 'code')
  const message = readString(error, 'message') ?? ''

  const databaseKey = DATABASE_MESSAGE_KEYS[message]
  if (databaseKey) {
    const kind: AppErrorKind = message === 'role_change_forbidden' ? 'permission' : 'validation'
    return new AppError(kind, databaseKey, { code, cause: error })
  }

  switch (code) {
    case '42501': // insufficient_privilege (RLS / grants)
      return new AppError('permission', 'errors.permission', { code, cause: error })
    case '23505': // unique_violation
      return new AppError('conflict', 'errors.conflict', { code, cause: error })
    case '23503': // foreign_key_violation
      return new AppError('in-use', 'errors.inUse', { code, cause: error })
    case '23514': // check_violation
    case '22023': // invalid_parameter_value
      return new AppError('validation', 'errors.validation', { code, cause: error })
    case 'PGRST116': // .single() found no row
      return new AppError('not-found', 'errors.notFound', { code, cause: error })
    case 'invalid_credentials':
      return new AppError('auth', 'errors.invalidCredentials', { code, cause: error })
  }

  if (readString(error, 'name') === 'AuthApiError' && /invalid login credentials/i.test(message)) {
    return new AppError('auth', 'errors.invalidCredentials', { code, cause: error })
  }

  if (
    (error instanceof TypeError && /fetch/i.test(message)) ||
    readString(error, 'name') === 'AuthRetryableFetchError'
  ) {
    return new AppError('network', 'errors.network', { code, cause: error })
  }

  return new AppError('unknown', 'errors.unknown', { code, cause: error })
}
