import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useDebounce } from '@/hooks/use-debounce'

/** Radix Select can't use '' as a value, so "all" stands for "no filter". */
const ALL = 'all'

interface CustomerFiltersProps {
  search: string
  city: string
  cities: readonly string[]
  onChange: (patch: { q?: string; city?: string }) => void
  onClear: () => void
}

export function CustomerFilters({ search, city, cities, onChange, onClear }: CustomerFiltersProps) {
  const { t } = useTranslation()

  // The input updates instantly; the URL (and the query) after 300 ms of no typing.
  const [draft, setDraft] = useState(search)
  const debounced = useDebounce(draft)
  const commitSearch = useEffectEvent((value: string) => {
    if (value.trim() !== search) onChange({ q: value.trim() })
  })
  useEffect(() => commitSearch(debounced), [debounced])

  const hasFilters = Boolean(search || draft || city)
  // A city from a shared link may no longer exist; keep it selectable so the trigger shows it.
  const options = city && !cities.includes(city) ? [city, ...cities] : cities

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
          placeholder={t('customers.searchPlaceholder')}
          aria-label={t('customers.searchLabel')}
          className="ps-8"
        />
      </div>

      <Select
        value={city || ALL}
        onValueChange={(value) => onChange({ city: value === ALL ? '' : value })}
      >
        <SelectTrigger className="md:w-48" aria-label={t('customers.filters.city')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t('customers.filters.allCities')}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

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
