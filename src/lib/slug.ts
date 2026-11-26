/**
 * "Oud & Amber Oils" → "oud-amber-oils". Matches the database check
 * `^[a-z0-9]+(-[a-z0-9]+)*$`. Non-Latin text (e.g. Arabic) is dropped, so
 * slugs are generated from the English name.
 */
export function slugify(value: string, maxLength = 60): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, maxLength)
    .replace(/^-+|-+$/g, '')
}

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
