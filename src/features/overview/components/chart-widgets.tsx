import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/shared/empty-state'
import { Skeleton } from '@/components/ui/skeleton'

import type { DayRange } from '../range'
import { useOrdersByStatus, useSalesByDay } from '../queries'
import { WidgetCard } from './widget-card'

// Recharts is the heaviest dependency: load it after the KPIs and lists (PRD §7.5).
const RevenueChart = lazy(() =>
  import('./revenue-chart').then((module) => ({ default: module.RevenueChart })),
)
const OrdersByStatusChart = lazy(() =>
  import('./orders-by-status-chart').then((module) => ({ default: module.OrdersByStatusChart })),
)

const revenueSkeleton = <Skeleton className="h-64 w-full" />
const statusSkeleton = (
  <div className="flex flex-col items-center gap-6">
    <Skeleton className="size-44 rounded-full" />
    <div className="w-full space-y-2">
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} className="h-4 w-full" />
      ))}
    </div>
  </div>
)

export function RevenueCard({ range, className }: { range: DayRange; className?: string }) {
  const { t } = useTranslation()
  const query = useSalesByDay(range)

  return (
    <WidgetCard
      title={t('overview.revenue.title')}
      description={t('overview.revenue.description')}
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      skeleton={revenueSkeleton}
      className={className}
    >
      {() => (
        <Suspense fallback={revenueSkeleton}>
          <RevenueChart data={query.data ?? []} />
        </Suspense>
      )}
    </WidgetCard>
  )
}

export function OrdersByStatusCard({ range }: { range: DayRange }) {
  const { t } = useTranslation()
  const query = useOrdersByStatus(range)
  const total = query.data?.reduce((sum, item) => sum + item.count, 0) ?? 0

  return (
    <WidgetCard
      title={t('overview.status.title')}
      description={t('overview.status.description')}
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      skeleton={statusSkeleton}
    >
      {() =>
        total > 0 ? (
          <Suspense fallback={statusSkeleton}>
            <OrdersByStatusChart data={query.data ?? []} />
          </Suspense>
        ) : (
          <EmptyState title={t('overview.status.empty')} className="border-0 p-4" />
        )
      }
    </WidgetCard>
  )
}
