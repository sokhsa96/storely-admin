import { useTranslation } from 'react-i18next'

import { StatusBadge } from '@/components/shared/status-badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useDirection } from '@/hooks/use-direction'
import { formatDateTime, formatRelativeTime } from '@/lib/format'

import type { OrderHistoryEntry } from '../api'

/** Status history, newest first: what changed, who changed it, and when. */
export function OrderTimeline({ history }: { history: readonly OrderHistoryEntry[] }) {
  const { t } = useTranslation()
  const { language } = useDirection()

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('orders.timeline.title')}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="relative space-y-6 border-s ps-6">
          {history.map((entry) => {
            const exact = formatDateTime(entry.created_at, language)
            return (
              <li key={entry.id} className="relative">
                <span
                  className="absolute -start-[calc(1.5rem+0.375rem+0.5px)] top-1 size-3 rounded-full border-2 border-background bg-primary"
                  aria-hidden="true"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">
                    {entry.from_status === null
                      ? t('orders.timeline.placed')
                      : t('orders.timeline.changed')}
                  </p>
                  <StatusBadge status={entry.to_status} />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {entry.actor
                    ? t('orders.timeline.by', { name: entry.actor.full_name })
                    : t('orders.timeline.bySystem')}
                  {' · '}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      {/* A button so keyboard users can focus it and see the exact time too. */}
                      <button
                        type="button"
                        className="rounded-sm underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <time dateTime={entry.created_at}>
                          {formatRelativeTime(entry.created_at, language)}
                        </time>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>{exact}</TooltipContent>
                  </Tooltip>
                </p>
              </li>
            )
          })}
        </ol>
      </CardContent>
    </Card>
  )
}
