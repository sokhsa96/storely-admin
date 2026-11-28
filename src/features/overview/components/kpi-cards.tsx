import {
  MinusIcon,
  RotateCwIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useDirection } from '@/hooks/use-direction'
import { toAppError } from '@/lib/errors'
import { formatCurrency, formatNumber, formatPercentChange } from '@/lib/format'
import { cn } from '@/lib/utils'

import { dailyAverage, percentChange, trendOf, type Trend } from '../kpi'
import type { DayRange } from '../range'
import { useDashboardStats, useNewCustomersByDay, useSalesByDay } from '../queries'
import { Sparkline } from './sparkline'

const TREND_STYLES: Record<Trend, { icon: LucideIcon; className: string }> = {
  up: { icon: TrendingUpIcon, className: 'text-emerald-700 dark:text-emerald-400' },
  down: { icon: TrendingDownIcon, className: 'text-red-700 dark:text-red-400' },
  flat: { icon: MinusIcon, className: 'text-muted-foreground' },
}

/** % change with an icon and words, so it never relies on color alone. */
function ChangeIndicator({ change }: { change: number | null }) {
  const { t } = useTranslation()
  const { language } = useDirection()

  if (change === null) {
    return <p className="text-xs text-muted-foreground">{t('overview.kpi.noPrevious')}</p>
  }

  const trend = trendOf(change)
  const { icon: Icon, className } = TREND_STYLES[trend]

  return (
    <p className="flex items-center gap-1 text-xs">
      <span className={cn('inline-flex items-center gap-1 font-medium', className)}>
        <Icon className="size-3.5" aria-hidden="true" />
        <span className="sr-only">{t(`overview.kpi.trend.${trend}`)}</span>
        <bdi>{formatPercentChange(trend === 'flat' ? 0 : change, language)}</bdi>
      </span>
      <span className="text-muted-foreground">{t('overview.kpi.vsPrevious')}</span>
    </p>
  )
}

interface KpiCardProps {
  label: string
  value: string | undefined
  change: number | null
  series: readonly number[] | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
}

function KpiCard({ label, value, change, series, isPending, error, onRetry }: KpiCardProps) {
  const { t } = useTranslation()

  return (
    <Card className="gap-3" aria-busy={isPending}>
      <CardContent className="space-y-2">
        <h2 className="text-sm text-muted-foreground">{label}</h2>
        {isPending ? (
          <div aria-hidden="true" className="space-y-2">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-4 w-40" />
          </div>
        ) : error ? (
          <div role="alert" className="flex items-center justify-between gap-2 py-1">
            <p className="text-sm text-destructive">{t(toAppError(error).messageKey)}</p>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={onRetry}
              aria-label={t('common.retry')}
            >
              <RotateCwIcon aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <>
            <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
            <ChangeIndicator change={change} />
          </>
        )}
        {series ? <Sparkline values={series} /> : <Skeleton className="h-8 w-full" />}
      </CardContent>
    </Card>
  )
}

/**
 * Revenue, orders, average order value and new customers for the range, each
 * with % change vs the previous period of equal length and a daily sparkline.
 * Stats and series are separate requests: the values can show before the
 * sparklines arrive.
 */
export function KpiCards({ range }: { range: DayRange }) {
  const { t } = useTranslation()
  const { language } = useDirection()
  const stats = useDashboardStats(range)
  const sales = useSalesByDay(range)
  const newCustomers = useNewCustomersByDay(range)

  const s = stats.data
  const common = {
    isPending: stats.isPending,
    error: stats.error,
    onRetry: () => void stats.refetch(),
  }
  // A failed series just leaves its sparkline out; the numbers matter more.
  const series = <T,>(rows: readonly T[] | undefined, pick: (row: T) => number, failed: boolean) =>
    failed ? [] : rows?.map(pick)

  return (
    <section aria-label={t('overview.kpi.label')}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          {...common}
          label={t('overview.kpi.revenue')}
          value={s && formatCurrency(s.revenue, language)}
          change={s ? percentChange(s.revenue, s.prev_revenue) : null}
          series={series(sales.data, (day) => day.revenue, sales.isError)}
        />
        <KpiCard
          {...common}
          label={t('overview.kpi.orders')}
          value={s && formatNumber(s.order_count, language)}
          change={s ? percentChange(s.order_count, s.prev_order_count) : null}
          series={series(sales.data, (day) => day.orders, sales.isError)}
        />
        <KpiCard
          {...common}
          label={t('overview.kpi.avgOrder')}
          value={s && formatCurrency(s.avg_order_value, language)}
          change={s ? percentChange(s.avg_order_value, s.prev_avg_order_value) : null}
          series={series(sales.data, (day) => dailyAverage(day.revenue, day.orders), sales.isError)}
        />
        <KpiCard
          {...common}
          label={t('overview.kpi.newCustomers')}
          value={s && formatNumber(s.new_customers, language)}
          change={s ? percentChange(s.new_customers, s.prev_new_customers) : null}
          series={series(newCustomers.data, (day) => day.customers, newCustomers.isError)}
        />
      </div>
    </section>
  )
}
