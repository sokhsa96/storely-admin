import { LanguagesIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { useUiStore } from '@/stores/ui-store'

/**
 * Switches between Arabic and English. The visible label is the *other*
 * language written in its own script ("العربية" / "English").
 */
export function LanguageToggle() {
  const { t } = useTranslation()
  const language = useUiStore((state) => state.language)
  const setLanguage = useUiStore((state) => state.setLanguage)
  const next = language === 'ar' ? 'en' : 'ar'

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setLanguage(next)}
      aria-label={t('header.switchLanguage')}
    >
      <LanguagesIcon aria-hidden="true" />
      <span lang={next}>{next === 'ar' ? 'العربية' : 'English'}</span>
    </Button>
  )
}
