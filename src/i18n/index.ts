import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import { useUiStore } from '@/stores/ui-store'

import { supportedLanguages } from './languages'
import ar from './locales/ar.json'
import en from './locales/en.json'

export {
  detectLanguage,
  getDirection,
  isLanguage,
  supportedLanguages,
  type Direction,
  type Language,
} from './languages'

export const resources = {
  en: { translation: en },
  ar: { translation: ar },
} as const

// Start in the persisted language. useDocumentPreferences keeps i18n,
// <html lang> and <html dir> in sync whenever the store changes.
void i18n.use(initReactI18next).init({
  resources,
  lng: useUiStore.getState().language,
  fallbackLng: 'en',
  supportedLngs: supportedLanguages,
  interpolation: { escapeValue: false }, // React already escapes output.
})

export { i18n }
