import { useTranslation } from 'react-i18next'

import { PageHeader } from '@/components/shared/page-header'
import { useDirection } from '@/hooks/use-direction'
import { useUrlState } from '@/hooks/use-url-state'
import { formatDayRange } from '@/lib/format'

import { OrdersByStatusCard, RevenueCard } from './components/chart-widgets'
import { KpiCards } from './components/kpi-cards'
import { LowStockCard, RecentOrdersCard, TopProductsCard } from './components/list-widgets'
import { RangePicker } from './components/range-picker'
import { OVERVIEW_DEFAULTS, resolveRange } from './range'

export function OverviewPage() {
  const { t } = useTranslation()
  const { language } = useDirection()
  const [urlState, setUrlState] = useUrlState(OVERVIEW_DEFAULTS)
  const resolved = resolveRange(urlState)
  // Query keys use just the days, so "30d" and the same custom dates share a cache entry.
  const range = { from: resolved.from, to: resolved.to }

  return (
    <>
      <PageHeader
        title={t('nav.overview')}
        description={t('pages.overview.description')}
        actions={<RangePicker range={resolved} onChange={setUrlState} />}
      />

      <p className="-mt-2 mb-4 text-sm text-muted-foreground" aria-live="polite">
        {t('overview.range.summary', {
          range: formatDayRange(resolved.from, resolved.to, language),
          count: resolved.days,
        })}
      </p>

      <div className="space-y-6">
        <KpiCards range={range} />

        <div className="grid gap-6 xl:grid-cols-3">
          <RevenueCard range={range} className="xl:col-span-2" />
          <OrdersByStatusCard range={range} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
          <TopProductsCard range={range} />
          <RecentOrdersCard />
          <LowStockCard />
        </div>
      </div>
    </>
  )
}
