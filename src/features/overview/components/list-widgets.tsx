import { ArrowRightIcon, PackageCheckIcon, ShoppingCartIcon, TrophyIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { StockBadge } from '@/features/products/components/stock-badge'
import { useDirection } from '@/hooks/use-direction'
import { formatCurrency, formatNumber, formatOrderNumber, formatRelativeTime } from '@/lib/format'

import type { DayRange } from '../range'
import { useLowStockProducts, useRecentOrders, useTopProducts } from '../queries'
import { ProductThumb } from './product-thumb'
import { WidgetCard } from './widget-card'

function ListSkeleton({ rows }: { rows: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** "View all" link; the aria-label names what "all" is and starts with the visible text. */
function ViewAll({ to, ariaLabel }: { to: string; ariaLabel: string }) {
  const { t } = useTranslation()
  return (
    <Button asChild variant="ghost" size="sm">
      <Link to={to} aria-label={ariaLabel}>
        {t('overview.viewAll')}
        <ArrowRightIcon className="rtl:rotate-180" aria-hidden="true" />
      </Link>
    </Button>
  )
}

function Row({ children }: { children: ReactNode }) {
  return <li className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">{children}</li>
}

// -----------------------------------------------------------------------------
// Top products
// -----------------------------------------------------------------------------

export function TopProductsCard({ range }: { range: DayRange }) {
  const { t } = useTranslation()
  const { language } = useDirection()
  const query = useTopProducts(range)

  return (
    <WidgetCard
      title={t('overview.topProducts.title')}
      description={t('overview.topProducts.description')}
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      skeleton={<ListSkeleton rows={5} />}
    >
      {() =>
        query.data?.length ? (
          <ol className="divide-y">
            {query.data.map((product, index) => (
              <Row key={product.product_id}>
                <span className="w-4 shrink-0 text-center text-xs text-muted-foreground tabular-nums">
                  {formatNumber(index + 1, language)}
                </span>
                <ProductThumb src={product.image_url} />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/products/${product.product_id}`}
                    className="block truncate text-sm font-medium hover:underline focus-visible:underline"
                  >
                    {language === 'ar' ? product.name_ar : product.name_en}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {t('overview.topProducts.units', { count: product.units_sold })}
                  </p>
                </div>
                <span className="text-sm font-medium whitespace-nowrap tabular-nums">
                  {formatCurrency(product.revenue, language)}
                </span>
              </Row>
            ))}
          </ol>
        ) : (
          <EmptyState
            icon={TrophyIcon}
            title={t('overview.topProducts.empty')}
            className="border-0 p-4"
          />
        )
      }
    </WidgetCard>
  )
}

// -----------------------------------------------------------------------------
// Recent orders
// -----------------------------------------------------------------------------

export function RecentOrdersCard() {
  const { t } = useTranslation()
  const { language } = useDirection()
  const query = useRecentOrders()

  return (
    <WidgetCard
      title={t('overview.recentOrders.title')}
      description={t('overview.recentOrders.description')}
      action={<ViewAll to="/orders" ariaLabel={t('overview.recentOrders.viewAll')} />}
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      skeleton={<ListSkeleton rows={6} />}
    >
      {() =>
        query.data?.length ? (
          <ul className="divide-y">
            {query.data.map((order) => (
              <Row key={order.id}>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm">
                    <Link
                      to={`/orders/${order.id}`}
                      className="font-medium tabular-nums hover:underline focus-visible:underline"
                    >
                      <bdi>{formatOrderNumber(order.order_number)}</bdi>
                    </Link>
                    <span className="truncate text-muted-foreground">
                      {order.customer.full_name}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <time dateTime={order.created_at}>
                      {formatRelativeTime(order.created_at, language)}
                    </time>
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-sm font-medium whitespace-nowrap tabular-nums">
                    {formatCurrency(order.total, language)}
                  </span>
                  <StatusBadge status={order.status} />
                </div>
              </Row>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={ShoppingCartIcon}
            title={t('overview.recentOrders.empty')}
            className="border-0 p-4"
          />
        )
      }
    </WidgetCard>
  )
}

// -----------------------------------------------------------------------------
// Low stock
// -----------------------------------------------------------------------------

export function LowStockCard() {
  const { t } = useTranslation()
  const { language } = useDirection()
  const query = useLowStockProducts()
  const count = query.data?.count ?? 0

  return (
    <WidgetCard
      title={t('overview.lowStock.title')}
      description={
        query.data ? t('overview.lowStock.description', { count }) : t('overview.lowStock.hint')
      }
      action={
        count > 0 ? (
          // Lowest stock first shows low and out-of-stock products together.
          <ViewAll to="/products?sort=stock.asc" ariaLabel={t('overview.lowStock.viewAll')} />
        ) : undefined
      }
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      skeleton={<ListSkeleton rows={5} />}
    >
      {() =>
        query.data?.rows.length ? (
          <ul className="divide-y">
            {query.data.rows.map((product) => (
              <Row key={product.id}>
                <ProductThumb src={product.image_url} />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/products/${product.id}`}
                    className="block truncate text-sm font-medium hover:underline focus-visible:underline"
                  >
                    {language === 'ar' ? product.name_ar : product.name_en}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {t('overview.lowStock.left', {
                      count: product.stock,
                      threshold: formatNumber(product.low_stock_threshold, language),
                    })}
                  </p>
                </div>
                <StockBadge level={product.stock === 0 ? 'out' : 'low'} />
              </Row>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={PackageCheckIcon}
            title={t('overview.lowStock.empty')}
            className="border-0 p-4"
          />
        )
      }
    </WidgetCard>
  )
}
