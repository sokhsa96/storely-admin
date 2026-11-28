import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDirection } from '@/hooks/use-direction'
import { formatNumber } from '@/lib/format'

import type { OrderStatusCounts } from '../api'
import type { OrderStatusFilter } from '../list-params'
import { isOrderStatus, ORDER_STATUSES } from '../status'

const ALL = 'all'
const TABS = [ALL, ...ORDER_STATUSES] as const

interface OrderStatusTabsProps {
  value: OrderStatusFilter
  onValueChange: (status: OrderStatusFilter) => void
  /** Undefined while loading: the tabs render without numbers. */
  counts: OrderStatusCounts | undefined
  /** The table: the panel for whichever tab is active. */
  children: ReactNode
}

/**
 * Status tabs with counts. Every tab shows the same table with a different
 * status filter, so there's a single panel (for the active tab) rather than
 * one per status.
 */
export function OrderStatusTabs({ value, onValueChange, counts, children }: OrderStatusTabsProps) {
  const { t } = useTranslation()
  const { language, dir } = useDirection()
  const current = value || ALL

  return (
    <Tabs
      value={current}
      onValueChange={(next) => onValueChange(isOrderStatus(next) ? next : '')}
      dir={dir}
      className="gap-4"
    >
      {/* Six tabs don't fit a phone: scroll them sideways instead of wrapping. */}
      <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <TabsList>
          {TABS.map((tab) => (
            <TabsTrigger key={tab} value={tab} className="gap-1.5 px-3">
              {tab === ALL ? t('common.all') : t(`orderStatus.${tab}`)}
              {counts && (
                <span className="rounded-full bg-foreground/8 px-1.5 text-xs tabular-nums">
                  {formatNumber(counts[tab], language)}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value={current}>{children}</TabsContent>
    </Tabs>
  )
}
