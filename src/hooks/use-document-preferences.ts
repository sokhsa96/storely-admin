import { useEffect } from 'react'

import { i18n } from '@/i18n'
import { getDirection } from '@/i18n/languages'
import { useUiStore, type Theme } from '@/stores/ui-store'

function prefersDark() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function applyTheme(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && prefersDark())
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
}

/**
 * Keeps the document in sync with UI preferences:
 * language → i18n + <html lang/dir>; theme → `.dark` class (and follows the
 * OS setting live when the theme is "system"). Mounted once in the providers.
 */
export function useDocumentPreferences() {
  const language = useUiStore((state) => state.language)
  const theme = useUiStore((state) => state.theme)

  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = getDirection(language)
    if (i18n.language !== language) void i18n.changeLanguage(language)
  }, [language])

  useEffect(() => {
    applyTheme(theme)
    if (theme !== 'system') return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme('system')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [theme])
}
