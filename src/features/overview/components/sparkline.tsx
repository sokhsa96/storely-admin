import { useId } from 'react'

import { cn } from '@/lib/utils'

const WIDTH = 100
const HEIGHT = 32
const PADDING = 2

/**
 * A tiny trend line in plain SVG. Recharts would be overkill for four
 * decorative lines, and plain SVG keeps the KPI cards out of the charts
 * bundle. Decorative only (`aria-hidden`): the card's text carries the
 * numbers. In RTL it's mirrored so time runs right to left, like the
 * revenue chart.
 */
export function Sparkline({
  values,
  className,
}: {
  values: readonly number[]
  className?: string
}) {
  const gradientId = useId()
  if (values.length < 2) return null

  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min || 1
  const step = WIDTH / (values.length - 1)
  const points = values.map((value, index) => {
    const x = index * step
    const y = HEIGHT - PADDING - ((value - min) / span) * (HEIGHT - PADDING * 2)
    return `${x.toFixed(2)},${y.toFixed(2)}`
  })
  const line = points.join(' ')
  const area = `0,${HEIGHT} ${line} ${WIDTH},${HEIGHT}`

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={cn('h-8 w-full text-chart-1 rtl:-scale-x-100', className)}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity={0.25} />
          <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gradientId})`} />
      <polyline
        points={line}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
