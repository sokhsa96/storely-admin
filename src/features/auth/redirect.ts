function hasControlCharacters(value: string) {
  for (let index = 0; index < value.length; index++) {
    if (value.charCodeAt(index) < 0x20) return true
  }
  return false
}

/**
 * Returns the `?redirect=` target only if it is an internal path, so the login
 * page can't be used as an open redirect (e.g. `?redirect=https://evil.com`
 * or `?redirect=//evil.com`).
 */
export function getSafeRedirect(value: string | null | undefined, fallback = '/'): string {
  if (!value) return fallback
  if (!value.startsWith('/')) return fallback
  if (value.startsWith('//') || value.startsWith('/\\')) return fallback
  if (hasControlCharacters(value)) return fallback
  if (value === '/login' || value.startsWith('/login?')) return fallback
  return value
}

export function buildLoginPath(currentPath: string): string {
  if (!currentPath || currentPath === '/') return '/login'
  return `/login?redirect=${encodeURIComponent(currentPath)}`
}
