import { useTranslation } from 'react-i18next'

import { useDirection } from '@/hooks/use-direction'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'

import type { CustomerDetail } from '../api'

type CustomerStatsProps = Pick<
  CustomerDetail,
  'orders_count' | 'total_spent' | 'avg_order_value' | 'first_order_at' | 'last_order_at'
>

/** Five headline numbers. A `dl` so each value is read with its label. */
export function CustomerStats(stats: CustomerStatsProps) {
  const { t } = useTranslation()
  const { language } = useDirection()
  const date = (value: string | null) => (value ? formatDate(value, language) : '—')

  const items = [
    { label: t('customers.stats.orders'), value: formatNumber(stats.orders_count, language) },
    { label: t('customers.stats.totalSpent'), value: formatCurrency(stats.total_spent, language) },
    {
      label: t('customers.stats.avgOrder'),
      value: formatCurrency(stats.avg_order_value, language),
    },
    { label: t('customers.stats.firstOrder'), value: date(stats.first_order_at) },
    { label: t('customers.stats.lastOrder'), value: date(stats.last_order_at) },
  ]

  return (
    <div className="space-y-2">
      {/* Each group is a direct `div` child of the `dl`, as HTML allows. */}
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {items.map((item) => (
          <div
            key={item.label}
            className="space-y-1 rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10"
          >
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">{t('customers.stats.cancelledNote')}</p>
    </div>
  )
}
