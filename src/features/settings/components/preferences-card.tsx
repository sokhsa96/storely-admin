import { MonitorIcon, MoonIcon, SunIcon, type LucideIcon } from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Language } from '@/i18n/languages'
import { cn } from '@/lib/utils'
import { useUiStore, type Theme } from '@/stores/ui-store'

interface Option<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
  lang?: string
}

/**
 * A segmented control built on native radio inputs: arrow keys, focus and
 * screen-reader announcements all work without extra code.
 */
function SegmentedRadio<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string
  value: T
  options: readonly Option<T>[]
  onChange: (value: T) => void
}) {
  const name = useId()

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
        {options.map((option) => {
          const Icon = option.icon
          const checked = option.value === value
          return (
            <label
              key={option.value}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50',
                checked && 'bg-background font-medium text-foreground shadow-sm',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {Icon && <Icon className="size-4" aria-hidden="true" />}
              <span lang={option.lang}>{option.label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Language and theme, stored on this device (Zustand + localStorage), not in the profile. */
export function PreferencesCard() {
  const { t } = useTranslation()
  const language = useUiStore((state) => state.language)
  const setLanguage = useUiStore((state) => state.setLanguage)
  const theme = useUiStore((state) => state.theme)
  const setTheme = useUiStore((state) => state.setTheme)

  // Each language is written in its own script, so it's recognizable whichever is active.
  const languages: Option<Language>[] = [
    { value: 'ar', label: 'العربية', lang: 'ar' },
    { value: 'en', label: 'English', lang: 'en' },
  ]
  const themes: Option<Theme>[] = [
    { value: 'light', label: t('header.themeLight'), icon: SunIcon },
    { value: 'dark', label: t('header.themeDark'), icon: MoonIcon },
    { value: 'system', label: t('header.themeSystem'), icon: MonitorIcon },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('settings.preferences.title')}</h2>
        </CardTitle>
        <CardDescription>{t('settings.preferences.description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <SegmentedRadio
          legend={t('settings.preferences.language')}
          value={language}
          options={languages}
          onChange={setLanguage}
        />
        <SegmentedRadio
          legend={t('settings.preferences.theme')}
          value={theme}
          options={themes}
          onChange={setTheme}
        />
      </CardContent>
    </Card>
  )
}
