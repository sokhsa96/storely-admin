import { CircleAlertIcon, CircleCheckIcon, CircleXIcon, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

import type { StockLevel } from '../schema'

const STYLES: Record<StockLevel, { icon: LucideIcon; className: string }> = {
  in: {
    icon: CircleCheckIcon,
    className: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  low: {
    icon: CircleAlertIcon,
    className: 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300',
  },
  out: {
    icon: CircleXIcon,
    className: 'bg-red-100 text-red-900 dark:bg-red-500/15 dark:text-red-300',
  },
}

/** Stock level as icon + text (never color alone). */
export function StockBadge({ level }: { level: StockLevel }) {
  const { t } = useTranslation()
  const { icon: Icon, className } = STYLES[level]
  return (
    <Badge variant="secondary" className={cn(className)} data-level={level}>
      <Icon aria-hidden="true" />
      {t(`products.stockLevel.${level}`)}
    </Badge>
  )
}
