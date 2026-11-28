import { ShoppingCartIcon } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { DataTable } from '@/components/shared/data-table'
import { createDataTableColumnHelper } from '@/components/shared/data-table-utils'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useDirection } from '@/hooks/use-direction'
import { useUrlState } from '@/hooks/use-url-state'
import { formatCurrency, formatDateTime, formatNumber, formatOrderNumber } from '@/lib/format'

import type { CustomerOrder } from '../api'
import { CUSTOMER_ORDERS_DEFAULTS, readCustomerOrdersState } from '../list-params'
import { useCustomerOrders } from '../queries'

const column = createDataTableColumnHelper<CustomerOrder>()
const getRowId = (order: CustomerOrder) => order.id

function useColumns() {
  const { t } = useTranslation()
  const { language } = useDirection()

  return useMemo(
    () =>
      column.columns([
        column.display({
          id: 'number',
          header: () => t('orders.columns.number'),
          cell: ({ row }) => (
            <Link
              to={`/orders/${row.original.id}`}
              className="font-medium whitespace-nowrap tabular-nums hover:underline focus-visible:underline"
            >
              <bdi>{formatOrderNumber(row.original.order_number)}</bdi>
            </Link>
          ),
        }),
        column.display({
          id: 'date',
          header: () => t('orders.columns.date'),
          cell: ({ row }) => (
            <span className="whitespace-nowrap text-muted-foreground">
              {formatDateTime(row.original.created_at, language)}
            </span>
          ),
        }),
        column.display({
          id: 'items',
          header: () => t('orders.columns.items'),
          cell: ({ row }) => (
            <span className="tabular-nums">{formatNumber(row.original.itemCount, language)}</span>
          ),
        }),
        column.display({
          id: 'total',
          header: () => t('orders.columns.total'),
          cell: ({ row }) => (
            <span className="whitespace-nowrap tabular-nums">
              {formatCurrency(row.original.total, language)}
            </span>
          ),
        }),
        column.display({
          id: 'status',
          header: () => t('orders.columns.status'),
          cell: ({ row }) => <StatusBadge status={row.original.status} />,
        }),
      ]),
    [t, language],
  )
}

/** The customer's orders, newest first. Page and size live in the URL like every list. */
export function CustomerOrdersCard({ customerId }: { customerId: string }) {
  const { t } = useTranslation()
  const [urlState, setUrlState] = useUrlState(CUSTOMER_ORDERS_DEFAULTS)
  const params = readCustomerOrdersState(urlState)
  const orders = useCustomerOrders(customerId, params)
  const columns = useColumns()

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('customers.orders.title')}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <DataTable
          label={t('customers.orders.title')}
          columns={columns}
          data={orders.data?.rows}
          rowCount={orders.data?.count ?? 0}
          getRowId={getRowId}
          pagination={{ pageIndex: params.page - 1, pageSize: params.pageSize }}
          onPaginationChange={({ pageIndex, pageSize }) =>
            setUrlState({ page: pageIndex + 1, size: pageSize })
          }
          isLoading={orders.isPending}
          isFetching={orders.isFetching}
          error={orders.error}
          onRetry={() => void orders.refetch()}
          emptyState={
            <EmptyState
              icon={ShoppingCartIcon}
              title={t('customers.orders.empty.title')}
              description={t('customers.orders.empty.description')}
              className="border-0"
            />
          }
        />
      </CardContent>
    </Card>
  )
}
