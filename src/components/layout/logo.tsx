import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

/** Brand mark: an amber "S" tile and the store name. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { t } = useTranslation()

  return (
    <span className={cn('flex items-center gap-2 font-semibold', className)}>
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
      >
        S
      </span>
      {!compact && <span className="truncate">{t('app.shortName')}</span>}
    </span>
  )
}
