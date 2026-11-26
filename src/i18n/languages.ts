export const supportedLanguages = ['en', 'ar'] as const
export type Language = (typeof supportedLanguages)[number]
export type Direction = 'ltr' | 'rtl'

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (supportedLanguages as readonly string[]).includes(value)
}

export function getDirection(language: Language): Direction {
  return language === 'ar' ? 'rtl' : 'ltr'
}

/** First visit: follow the browser if it prefers Arabic, otherwise English. */
export function detectLanguage(): Language {
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('ar')) {
    return 'ar'
  }
  return 'en'
}
