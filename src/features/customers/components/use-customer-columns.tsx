import { ChevronRightIcon } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { createDataTableColumnHelper } from '@/components/shared/data-table-utils'
import { Button } from '@/components/ui/button'
import { useDirection } from '@/hooks/use-direction'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'

import type { CustomerListItem } from '../api'

const column = createDataTableColumnHelper<CustomerListItem>()

/**
 * Columns for the customers table. Orders count, total spent and last order
 * are accessors, so they're the sortable ones (PRD §6.7).
 */
export function useCustomerColumns() {
  const { t } = useTranslation()
  const { language } = useDirection()

  return useMemo(
    () =>
      column.columns([
        column.display({
          id: 'name',
          header: () => t('customers.columns.name'),
          cell: ({ row }) => (
            <div className="min-w-44">
              <Link
                to={`/customers/${row.original.id}`}
                className="font-medium hover:underline focus-visible:underline"
              >
                {row.original.full_name}
              </Link>
              <p className="text-xs text-muted-foreground">
                <bdi>{row.original.email}</bdi>
              </p>
            </div>
          ),
        }),
        column.display({
          id: 'phone',
          header: () => t('customers.columns.phone'),
          cell: ({ row }) =>
            row.original.phone ? (
              // Phone numbers read left to right in Arabic too.
              <span dir="ltr" className="whitespace-nowrap tabular-nums">
                {row.original.phone}
              </span>
            ) : (
              <span className="text-muted-foreground">—</span>
            ),
        }),
        column.display({
          id: 'city',
          header: () => t('customers.columns.city'),
          cell: ({ row }) => row.original.city ?? <span className="text-muted-foreground">—</span>,
        }),
        column.accessor('orders_count', {
          header: () => t('customers.columns.orders'),
          cell: ({ row }) => (
            <span className="tabular-nums">
              {formatNumber(row.original.orders_count, language)}
            </span>
          ),
        }),
        column.accessor('total_spent', {
          header: () => t('customers.columns.totalSpent'),
          cell: ({ row }) => (
            <span className="whitespace-nowrap tabular-nums">
              {formatCurrency(row.original.total_spent, language)}
            </span>
          ),
        }),
        column.accessor('last_order_at', {
          header: () => t('customers.columns.lastOrder'),
          cell: ({ row }) =>
            row.original.last_order_at ? (
              <span className="whitespace-nowrap text-muted-foreground">
                {formatDate(row.original.last_order_at, language)}
              </span>
            ) : (
              <span className="text-muted-foreground">{t('customers.noOrdersYet')}</span>
            ),
        }),
        column.display({
          id: 'actions',
          header: () => <span className="sr-only">{t('common.actions')}</span>,
          cell: ({ row }) => (
            <Button asChild variant="ghost" size="icon-sm">
              <Link
                to={`/customers/${row.original.id}`}
                aria-label={t('customers.view', { name: row.original.full_name })}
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
