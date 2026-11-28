import { useTranslation } from 'react-i18next'
import { Cell, Pie, PieChart } from 'recharts'

import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { useDirection } from '@/hooks/use-direction'
import { formatNumber } from '@/lib/format'

import type { StatusCount } from '../api'

/** `--status-*` theme tokens (index.css): badge hues, adjusted per theme. */
const statusColor = (status: StatusCount['status']) => `var(--status-${status})`

/** Recharts clones this element with the hovered slice in `payload`. */
function StatusTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: readonly { payload?: StatusCount }[]
}) {
  const { t } = useTranslation()
  const { language } = useDirection()
  const item = payload?.[0]?.payload
  if (!active || !item) return null
  return (
    <div className="rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
      <span className="text-muted-foreground">{t(`orderStatus.${item.status}`)}</span>{' '}
      <span className="font-medium tabular-nums">{formatNumber(item.count, language)}</span>
    </div>
  )
}

/**
 * Donut of orders by current status (PRD §6.3). The legend beside it lists
 * every status with its count and share in text, so it works without color
 * and doubles as the accessible version (the chart itself is hidden from
 * screen readers).
 */
export function OrdersByStatusChart({ data }: { data: readonly StatusCount[] }) {
  const { t } = useTranslation()
  const { language } = useDirection()
  const total = data.reduce((sum, item) => sum + item.count, 0)
  const slices = data.filter((item) => item.count > 0)

  const config = Object.fromEntries(
    data.map(({ status }) => [
      status,
      { label: t(`orderStatus.${status}`), color: statusColor(status) },
    ]),
  ) satisfies ChartConfig

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row xl:flex-col 2xl:flex-row">
      <div aria-hidden="true" className="relative w-full max-w-52 shrink-0">
        {/* The total sits in the donut's hole: plain HTML is simpler than an SVG label. */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums">
            {formatNumber(total, language)}
          </span>
          <span className="text-xs text-muted-foreground">{t('overview.status.ordersLabel')}</span>
        </div>
        <ChartContainer config={config} className="aspect-square w-full">
          {/* Not focusable: see the note in revenue-chart.tsx. */}
          <PieChart accessibilityLayer={false}>
            <ChartTooltip content={<StatusTooltip />} />
            <Pie
              data={slices}
              dataKey="count"
              nameKey="status"
              innerRadius="62%"
              outerRadius="95%"
              paddingAngle={slices.length > 1 ? 2 : 0}
              strokeWidth={0}
              isAnimationActive={false}
              rootTabIndex={-1}
            >
              {slices.map((item) => (
                <Cell key={item.status} fill={statusColor(item.status)} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
      </div>

      <ul className="w-full space-y-2 text-sm" aria-label={t('overview.status.title')}>
        {data.map((item) => (
          <li key={item.status} className="flex items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: statusColor(item.status) }}
              aria-hidden="true"
            />
            <span className="flex-1 truncate">{t(`orderStatus.${item.status}`)}</span>
            <span className="font-medium tabular-nums">{formatNumber(item.count, language)}</span>
            <span className="w-12 text-end text-xs text-muted-foreground tabular-nums">
              {formatNumber(total ? item.count / total : 0, language, {
                style: 'percent',
                maximumFractionDigits: 0,
              })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
