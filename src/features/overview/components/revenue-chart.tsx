import { useTranslation } from 'react-i18next'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'

import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { useDirection } from '@/hooks/use-direction'
import { formatCurrency, formatDay, formatDayShort, formatNumber } from '@/lib/format'

import type { SalesDay } from '../api'

/** Recharts clones this element with the hovered day in `payload`. */
function RevenueTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: readonly { payload?: SalesDay }[]
}) {
  const { t } = useTranslation()
  const { language } = useDirection()
  const day = payload?.[0]?.payload
  if (!active || !day) return null
  return (
    <div className="grid min-w-36 gap-1 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
      <p className="font-medium">{formatDay(day.day, language)}</p>
      <p className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">{t('overview.revenue.series')}</span>
        <span className="font-medium tabular-nums">{formatCurrency(day.revenue, language)}</span>
      </p>
      <p className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">{t('overview.kpi.orders')}</span>
        <span className="font-medium tabular-nums">{formatNumber(day.orders, language)}</span>
      </p>
    </div>
  )
}

/**
 * Revenue per day as an area chart (PRD §6.3). Loaded lazily (Recharts is
 * large). The chart itself is hidden from screen readers; a visually hidden
 * table gives them the same numbers.
 */
export function RevenueChart({ data }: { data: readonly SalesDay[] }) {
  const { t } = useTranslation()
  const { language, dir } = useDirection()
  const isRtl = dir === 'rtl'

  const config = {
    revenue: { label: t('overview.revenue.series'), color: 'var(--chart-1)' },
  } satisfies ChartConfig

  return (
    <>
      <div aria-hidden="true">
        <ChartContainer config={config} className="aspect-auto h-64 w-full">
          <AreaChart
            data={[...data]}
            margin={{ top: 8, left: 4, right: 4, bottom: 0 }}
            // The wrapper is aria-hidden (the sr-only table is the accessible version), so the
            // SVG must not be focusable either: a hidden tab stop confuses keyboard users.
            accessibilityLayer={false}
          >
            <defs>
              <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-revenue)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--color-revenue)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="day"
              // Time runs right to left in Arabic.
              reversed={isRtl}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={28}
              tickFormatter={(day: string) => formatDayShort(day, language)}
            />
            <YAxis
              orientation={isRtl ? 'right' : 'left'}
              tickLine={false}
              axisLine={false}
              width={44}
              tickFormatter={(value: number) =>
                formatNumber(value, language, { notation: 'compact', maximumFractionDigits: 1 })
              }
            />
            <ChartTooltip cursor content={<RevenueTooltip />} />
            <Area
              dataKey="revenue"
              type="monotone"
              stroke="var(--color-revenue)"
              strokeWidth={2}
              fill="url(#revenue-fill)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      </div>

      <table className="sr-only">
        <caption>{t('overview.revenue.tableCaption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('overview.revenue.day')}</th>
            <th scope="col">{t('overview.revenue.series')}</th>
            <th scope="col">{t('overview.kpi.orders')}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((day) => (
            <tr key={day.day}>
              <th scope="row">{formatDay(day.day, language)}</th>
              <td>{formatCurrency(day.revenue, language)}</td>
              <td>{formatNumber(day.orders, language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
