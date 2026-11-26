import {
  CircleCheckIcon,
  CircleXIcon,
  ClockIcon,
  LoaderIcon,
  TruckIcon,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { OrderStatus } from '@/types'

const STATUS_STYLES: Record<OrderStatus, { icon: LucideIcon; className: string }> = {
  pending: {
    icon: ClockIcon,
    className: 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300',
  },
  processing: {
    icon: LoaderIcon,
    className: 'bg-sky-100 text-sky-900 dark:bg-sky-500/15 dark:text-sky-300',
  },
  shipped: {
    icon: TruckIcon,
    className: 'bg-violet-100 text-violet-900 dark:bg-violet-500/15 dark:text-violet-300',
  },
  delivered: {
    icon: CircleCheckIcon,
    className: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  cancelled: {
    icon: CircleXIcon,
    className: 'bg-muted text-muted-foreground line-through decoration-1',
  },
}

/** Order status as icon + text, so it never relies on color alone. */
export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const { t } = useTranslation()
  const { icon: Icon, className: statusClassName } = STATUS_STYLES[status]

  return (
    <Badge variant="secondary" className={cn(statusClassName, className)} data-status={status}>
      <Icon aria-hidden="true" />
      {t(`orderStatus.${status}`)}
    </Badge>
  )
}
