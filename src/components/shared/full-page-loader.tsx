import { Loader2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

/** Centered spinner. Fills the viewport by default; pass `className` to fit a smaller area. */
export function FullPageLoader({ label, className }: { label?: string; className?: string }) {
  const { t } = useTranslation()
  const text = label ?? t('common.loading')

  return (
    <div
      className={cn('flex min-h-svh items-center justify-center', className)}
      role="status"
      aria-live="polite"
    >
      <Loader2Icon className="size-6 animate-spin text-muted-foreground" aria-hidden="true" />
      <span className="sr-only">{text}</span>
    </div>
  )
}
