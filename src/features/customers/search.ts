/**
 * Turns the search box text into the PostgREST `or` filter for the customers
 * list: name, email or phone contains the text.
 *
 * Values are double-quoted so PostgREST's reserved characters (`, . : ( )`)
 * are safe inside them; `"` and `\` (quote and escape) and the `%` / `*`
 * wildcards are dropped instead.
 *
 * Phones are stored as `+9665…`, but people type them as `05…`, often with
 * spaces. So the phone clause matches digits only, without a leading 0.
 */
export function buildCustomerSearchFilter(raw: string): string | null {
  const text = raw
    .replace(/["\\%*]/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
  if (!text) return null

  const clauses = [`full_name.ilike."%${text}%"`, `email.ilike."%${text}%"`]

  // Only when the text looks like a phone number, so "Sara 2" doesn't match phones containing 2.
  if (/^[\d\s+()-]+$/.test(text)) {
    const digits = text.replace(/\D/g, '').replace(/^0+/, '')
    if (digits.length >= 3) clauses.push(`phone.ilike."%${digits}%"`)
  }

  return clauses.join(',')
}
