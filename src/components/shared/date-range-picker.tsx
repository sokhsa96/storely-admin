import { format } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import { useState } from 'react'
import type { DateRange } from 'react-day-picker'
import { ar, enUS } from 'react-day-picker/locale'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useDirection } from '@/hooks/use-direction'
import { useIsMobile } from '@/hooks/use-mobile'
import { formatDay, formatDayRange } from '@/lib/format'
import { cn } from '@/lib/utils'

const CALENDAR_LOCALES = { en: enUS, ar } as const

/** `yyyy-MM-dd` ↔ the local-midnight Date the calendar works with. */
function dayToDate(day: string): Date | undefined {
  if (!day) return undefined
  const [year, month, date] = day.split('-').map(Number)
  return year && month && date ? new Date(year, month - 1, date) : undefined
}

function dateToDay(date: Date | undefined): string {
  return date ? format(date, 'yyyy-MM-dd') : ''
}

export interface DayRange {
  /** `yyyy-MM-dd`, or '' for open-ended. */
  from: string
  to: string
}

interface DateRangePickerProps extends DayRange {
  onChange: (range: DayRange) => void
  /** Accessible name and placeholder, e.g. "Order date". */
  label: string
  className?: string
}

/**
 * A button that opens a range calendar. Picks are a draft until "Apply", so
 * the list doesn't refetch after the first click of a range; Escape or
 * clicking outside discards the draft.
 */
export function DateRangePicker({ from, to, onChange, label, className }: DateRangePickerProps) {
  const { t } = useTranslation()
  const { language, dir } = useDirection()
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<DateRange | undefined>()

  const hasValue = Boolean(from || to)
  const valueLabel =
    from && to
      ? formatDayRange(from, to, language)
      : from
        ? t('dateRange.since', { date: formatDay(from, language) })
        : to
          ? t('dateRange.until', { date: formatDay(to, language) })
          : null

  const onOpenChange = (next: boolean) => {
    // Start each opening from the applied value (an event handler, not an effect).
    if (next) setDraft({ from: dayToDate(from), to: dayToDate(to) })
    setOpen(next)
  }

  const apply = (range: DateRange | undefined) => {
    // A single click selects one day: treat it as a one-day range.
    const start = dateToDay(range?.from)
    onChange({ from: start, to: dateToDay(range?.to) || start })
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'justify-start font-normal',
            !hasValue && 'text-muted-foreground',
            className,
          )}
          aria-label={valueLabel ? `${label}: ${valueLabel}` : label}
        >
          <CalendarIcon aria-hidden="true" />
          <span className="truncate">{valueLabel ?? label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          dir={dir}
          locale={CALENDAR_LOCALES[language]}
          numberOfMonths={isMobile ? 1 : 2}
          defaultMonth={draft?.from ?? new Date()}
          selected={draft}
          onSelect={setDraft}
          disabled={{ after: new Date() }}
        />
        <div className="flex items-center justify-end gap-2 border-t p-2">
          {hasValue && (
            <Button variant="ghost" size="sm" className="me-auto" onClick={() => apply(undefined)}>
              {t('dateRange.clear')}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
            {t('common.cancel')}
          </Button>
          <Button size="sm" disabled={!draft?.from} onClick={() => apply(draft)}>
            {t('dateRange.apply')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
