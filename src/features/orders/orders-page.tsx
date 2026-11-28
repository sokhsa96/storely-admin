import { SearchXIcon, ShoppingCartIcon, XIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { DataTable } from '@/components/shared/data-table'
import { EmptyState } from '@/components/shared/empty-state'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { useUrlState } from '@/hooks/use-url-state'

import type { OrderListItem } from './api'
import { OrderFilters } from './components/order-filters'
import { OrderStatusTabs } from './components/order-status-tabs'
import { useOrderColumns } from './components/use-order-columns'
import { ORDER_LIST_DEFAULTS, readOrderListState, toSortingState, toSortParam } from './list-params'
import { useOrders, useOrderStatusCounts } from './queries'

const getRowId = (order: OrderListItem) => order.id

export function OrdersPage() {
  const { t } = useTranslation()
  const [urlState, setUrlState] = useUrlState(ORDER_LIST_DEFAULTS)
  const params = readOrderListState(urlState)
  const orders = useOrders(params)
  // The tab counts follow the search and date filters, not the selected tab.
  const counts = useOrderStatusCounts({ search: params.search, from: params.from, to: params.to })
  const columns = useOrderColumns()

  const count = orders.data?.count ?? 0
  const pageCount = Math.max(Math.ceil(count / params.pageSize), 1)

  // A stale shared link (or a status change elsewhere) can leave the page past the end.
  useEffect(() => {
    if (orders.data && params.page > pageCount) setUrlState({ page: pageCount })
  }, [orders.data, params.page, pageCount, setUrlState])

  const hasFilters = Boolean(params.search || params.from || params.to || params.status)
  const clearFilters = () => setUrlState({ q: '', from: '', to: '' })
  // The search box keeps its own draft text. Clearing from outside it (the
  // empty state's button) remounts it so the draft resets too.
  const [filtersKey, setFiltersKey] = useState(0)
  const clearAllFromOutside = () => {
    setUrlState({ q: '', from: '', to: '', status: '' })
    setFiltersKey((key) => key + 1)
  }

  const emptyState = hasFilters ? (
    <EmptyState
      icon={SearchXIcon}
      title={t('orders.noMatches.title')}
      description={t('orders.noMatches.description')}
      className="border-0"
      action={
        <Button variant="outline" onClick={clearAllFromOutside}>
          <XIcon aria-hidden="true" />
          {t('common.clearFilters')}
        </Button>
      }
    />
  ) : (
    <EmptyState
      icon={ShoppingCartIcon}
      title={t('orders.empty.title')}
      description={t('orders.empty.description')}
      className="border-0"
    />
  )

  return (
    <>
      <PageHeader title={t('nav.orders')} description={t('pages.orders.description')} />

      <div className="space-y-4">
        <OrderFilters
          key={filtersKey}
          search={params.search}
          from={params.from}
          to={params.to}
          onChange={setUrlState}
          onClear={clearFilters}
        />

        <OrderStatusTabs
          value={params.status}
          onValueChange={(status) => setUrlState({ status })}
          counts={counts.data}
        >
          <DataTable
            label={t('nav.orders')}
            columns={columns}
            data={orders.data?.rows}
            rowCount={count}
            getRowId={getRowId}
            pagination={{ pageIndex: params.page - 1, pageSize: params.pageSize }}
            onPaginationChange={({ pageIndex, pageSize }) =>
              setUrlState({ page: pageIndex + 1, size: pageSize })
            }
            sorting={toSortingState(params.sort)}
            onSortingChange={(sorting) => setUrlState({ sort: toSortParam(sorting) })}
            isLoading={orders.isPending}
            isFetching={orders.isFetching}
            error={orders.error}
            onRetry={() => void orders.refetch()}
            emptyState={emptyState}
          />
        </OrderStatusTabs>
      </div>
    </>
  )
}
