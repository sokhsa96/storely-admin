import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { DateRangePicker } from '@/components/shared/date-range-picker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDebounce } from '@/hooks/use-debounce'

interface OrderFiltersProps {
  search: string
  from: string
  to: string
  onChange: (patch: { q?: string; from?: string; to?: string }) => void
  onClear: () => void
}

export function OrderFilters({ search, from, to, onChange, onClear }: OrderFiltersProps) {
  const { t } = useTranslation()

  // The input updates instantly; the URL (and the query) after 300 ms of no typing.
  const [draft, setDraft] = useState(search)
  const debounced = useDebounce(draft)
  const commitSearch = useEffectEvent((value: string) => {
    if (value.trim() !== search) onChange({ q: value.trim() })
  })
  useEffect(() => commitSearch(debounced), [debounced])

  const hasFilters = Boolean(search || draft || from || to)

  return (
    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
      <div className="relative md:w-80">
        <SearchIcon
          className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t('orders.searchPlaceholder')}
          aria-label={t('orders.searchLabel')}
          className="ps-8"
        />
      </div>

      <DateRangePicker
        from={from}
        to={to}
        onChange={(range) => onChange(range)}
        label={t('orders.filters.date')}
        className="md:w-64"
      />

      {hasFilters && (
        <Button
          variant="ghost"
          onClick={() => {
            setDraft('')
            onClear()
          }}
        >
          <XIcon aria-hidden="true" />
          {t('common.clearFilters')}
        </Button>
      )}
    </div>
  )
}
