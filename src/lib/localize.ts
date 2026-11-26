import type { Language } from '@/i18n/languages'

/** Picks the column for the current language from rows with `name_en` / `name_ar`. */
export function localizedName(
  row: { name_en: string; name_ar: string },
  language: Language,
): string {
  return language === 'ar' ? row.name_ar : row.name_en
}

/** Sorts rows by their name in the current language (Arabic order in Arabic). */
export function sortByLocalizedName<T extends { name_en: string; name_ar: string }>(
  rows: readonly T[],
  language: Language,
): T[] {
  const collator = new Intl.Collator(language)
  return [...rows].sort((a, b) =>
    collator.compare(localizedName(a, language), localizedName(b, language)),
  )
}
