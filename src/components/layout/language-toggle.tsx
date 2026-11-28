import { LanguagesIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { useUiStore } from '@/stores/ui-store'

/**
 * Switches between Arabic and English. The visible label is the *other*
 * language written in its own script ("العربية" / "English"). The hidden
 * prefix completes the accessible name without replacing the visible text,
 * so voice-control users can say what they see (WCAG 2.5.3).
 */
export function LanguageToggle() {
  const { t } = useTranslation()
  const language = useUiStore((state) => state.language)
  const setLanguage = useUiStore((state) => state.setLanguage)
  const next = language === 'ar' ? 'en' : 'ar'

  return (
    <Button variant="ghost" size="sm" onClick={() => setLanguage(next)}>
      <LanguagesIcon aria-hidden="true" />
      <span className="sr-only">{t('header.switchLanguageTo')} </span>
      <span lang={next}>{next === 'ar' ? 'العربية' : 'English'}</span>
    </Button>
  )
}
