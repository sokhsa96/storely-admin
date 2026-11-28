import { ChevronRightIcon } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { createDataTableColumnHelper } from '@/components/shared/data-table-utils'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { useDirection } from '@/hooks/use-direction'
import { formatCurrency, formatDateTime, formatNumber, formatOrderNumber } from '@/lib/format'

import type { OrderListItem } from '../api'

const column = createDataTableColumnHelper<OrderListItem>()

/**
 * Columns for the orders table. Only `created_at` and `total` are accessors,
 * so they're the only sortable ones (PRD: sort by date or total).
 */
export function useOrderColumns() {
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
          id: 'customer',
          header: () => t('orders.columns.customer'),
          cell: ({ row }) => (
            <div className="min-w-40">
              <p className="font-medium">{row.original.customer.full_name}</p>
              <p className="text-xs text-muted-foreground">
                <bdi>{row.original.customer.email}</bdi>
              </p>
            </div>
          ),
        }),
        column.accessor('created_at', {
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
        column.accessor('total', {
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
        column.display({
          id: 'actions',
          header: () => <span className="sr-only">{t('common.actions')}</span>,
          cell: ({ row }) => (
            <Button asChild variant="ghost" size="icon-sm">
              <Link
                to={`/orders/${row.original.id}`}
                aria-label={t('orders.view', {
                  number: formatOrderNumber(row.original.order_number),
                })}
              >
                <ChevronRightIcon className="rtl:rotate-180" aria-hidden="true" />
              </Link>
            </Button>
          ),
        }),
      ]),
    [t, language],
  )
}
