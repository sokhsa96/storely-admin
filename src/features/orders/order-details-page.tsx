import { PackageXIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'

import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useDirection } from '@/hooks/use-direction'
import { toAppError } from '@/lib/errors'
import { formatDateTime, formatOrderNumber } from '@/lib/format'

import { OrderActions } from './components/order-actions'
import { CustomerCard, ShippingCard } from './components/order-info-cards'
import { OrderItemsCard } from './components/order-items-card'
import { OrderTimeline } from './components/order-timeline'
import { useOrder } from './queries'

function DetailsSkeleton() {
  return (
    <div aria-hidden="true" data-testid="order-skeleton" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-36" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-60 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      </div>
    </div>
  )
}

export function OrderDetailsPage() {
  const { t } = useTranslation()
  const { language } = useDirection()
  const { id } = useParams()
  const order = useOrder(id)

  if (order.isPending) {
    return (
      <>
        <span className="sr-only" role="status">
          {t('common.loading')}
        </span>
        <DetailsSkeleton />
      </>
    )
  }

  if (order.isError) {
    if (toAppError(order.error).kind === 'not-found') {
      return (
        <EmptyState
          icon={PackageXIcon}
          title={t('orders.notFound.title')}
          description={t('orders.notFound.description')}
          action={
            <Button asChild variant="outline">
              <Link to="/orders">{t('common.backTo', { page: t('nav.orders') })}</Link>
            </Button>
          }
        />
      )
    }
    return <ErrorState error={order.error} onRetry={() => void order.refetch()} />
  }

  const data = order.data
  const number = formatOrderNumber(data.order_number)

  return (
    <>
      {/* Print only: a simple invoice heading in place of the app chrome. */}
      <p className="mb-4 hidden text-lg font-semibold print:block">{t('app.name')}</p>

      <PageHeader
        title={t('orders.details.title', { number })}
        description={t('orders.details.placedOn', {
          date: formatDateTime(data.created_at, language),
        })}
        meta={<StatusBadge status={data.status} />}
        actions={<OrderActions order={data} />}
      />

      <div className="grid gap-6 lg:grid-cols-3 print:block print:space-y-6">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <OrderItemsCard order={data} />
          <div className="print:hidden">
            <OrderTimeline history={data.history} />
          </div>
        </div>
        <div className="space-y-6">
          <CustomerCard customer={data.customer} />
          <ShippingCard order={data} />
        </div>
      </div>
    </>
  )
}
