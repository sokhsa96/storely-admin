import type { ReactNode } from 'react'

import { ErrorState } from '@/components/shared/error-state'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface WidgetCardProps {
  title: string
  description?: string
  /** Top-end slot, e.g. a "View all" link. */
  action?: ReactNode
  isPending: boolean
  error: unknown
  onRetry: () => void
  /** Placeholder shaped like the content. */
  skeleton: ReactNode
  /** A function so it only runs once data exists. */
  children: () => ReactNode
  className?: string
}

/**
 * A dashboard card with its own loading (skeleton), error (with retry) and
 * content states, so every widget loads and fails independently (PRD §6.3).
 */
export function WidgetCard({
  title,
  description,
  action,
  isPending,
  error,
  onRetry,
  skeleton,
  children,
  className,
}: WidgetCardProps) {
  return (
    <Card className={cn('min-w-0', className)} aria-busy={isPending}>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className="flex-1">
        {isPending ? (
          <div aria-hidden="true">{skeleton}</div>
        ) : error ? (
          <ErrorState error={error} onRetry={onRetry} className="border-0 p-4" />
        ) : (
          children()
        )}
      </CardContent>
    </Card>
  )
}
