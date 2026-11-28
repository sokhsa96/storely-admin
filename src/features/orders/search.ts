export type OrderSearch =
  | { kind: 'number'; value: number }
  | { kind: 'email'; value: string }
  | { kind: 'text'; value: string }

/**
 * Decides what a search box value means:
 *   "10023" / "#10023" → order number (exact match)
 *   contains "@"      → customer email (contains)
 *   anything else     → customer name or email (contains)
 * Characters that have meaning in PostgREST filters or LIKE patterns are
 * removed or escaped, so a search can't change the query's structure.
 */
export function parseOrderSearch(raw: string): OrderSearch | null {
  const trimmed = raw.trim()
  const number = /^#?\s*(\d{1,15})$/.exec(trimmed)
  if (number?.[1]) return { kind: 'number', value: Number(number[1]) }

  if (trimmed.includes('@')) {
    // Sent as its own `ilike` param (not inside `or()`), so dots are safe; escape LIKE wildcards.
    const value = trimmed.replace(/\*/g, '').replace(/[\\%_]/g, '\\$&')
    return value ? { kind: 'email', value } : null
  }

  const value = trimmed
    .replace(/[%_,()"'\\*:.#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return value ? { kind: 'text', value } : null
}
