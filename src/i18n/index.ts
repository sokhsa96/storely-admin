import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import ar from './locales/ar.json'
import en from './locales/en.json'

export const supportedLanguages = ['en', 'ar'] as const
export type Language = (typeof supportedLanguages)[number]

export const resources = {
  en: { translation: en },
  ar: { translation: ar },
} as const

// Minimal setup for Phase 0. Language persistence and <html dir/lang> switching come in Phase 2.
void i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React already escapes output.
})

export { i18n }
