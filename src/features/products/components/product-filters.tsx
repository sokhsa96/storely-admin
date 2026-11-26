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
import type { Category } from '@/features/categories/api'
import { useDebounce } from '@/hooks/use-debounce'
import { useDirection } from '@/hooks/use-direction'
import { localizedName, sortByLocalizedName } from '@/lib/localize'

import { PRODUCT_STATUS_FILTERS, PRODUCT_STOCK_FILTERS } from '../schema'

/** Radix Select can't use '' as a value, so "all" stands for "no filter". */
const ALL = 'all'

interface ProductFiltersProps {
  search: string
  categoryId: string
  status: string
  stock: string
  categories: readonly Category[]
  onChange: (patch: { q?: string; category?: string; status?: string; stock?: string }) => void
  onClear: () => void
}

export function ProductFilters({
  search,
  categoryId,
  status,
  stock,
  categories,
  onChange,
  onClear,
}: ProductFiltersProps) {
  const { t } = useTranslation()
  const { language } = useDirection()

  // The input updates instantly; the URL (and the query) after 300 ms of no typing.
  const [draft, setDraft] = useState(search)
  const debounced = useDebounce(draft)
  const commitSearch = useEffectEvent((value: string) => {
    if (value.trim() !== search) onChange({ q: value.trim() })
  })
  useEffect(() => commitSearch(debounced), [debounced])

  const hasFilters = Boolean(search || draft || categoryId || status || stock)

  return (
    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
      <div className="relative md:w-72">
        <SearchIcon
          className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t('products.searchPlaceholder')}
          aria-label={t('products.searchLabel')}
          className="ps-8"
        />
      </div>

      <Select
        value={categoryId || ALL}
        onValueChange={(value) => onChange({ category: value === ALL ? '' : value })}
      >
        <SelectTrigger className="md:w-48" aria-label={t('products.filters.category')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t('products.filters.allCategories')}</SelectItem>
          {sortByLocalizedName(categories, language).map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {localizedName(category, language)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={status || ALL}
        onValueChange={(value) => onChange({ status: value === ALL ? '' : value })}
      >
        <SelectTrigger className="md:w-40" aria-label={t('products.filters.status')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t('products.filters.allStatuses')}</SelectItem>
          {PRODUCT_STATUS_FILTERS.map((value) => (
            <SelectItem key={value} value={value}>
              {t(`products.status.${value}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={stock || ALL}
        onValueChange={(value) => onChange({ stock: value === ALL ? '' : value })}
      >
        <SelectTrigger className="md:w-44" aria-label={t('products.filters.stock')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t('products.filters.allStock')}</SelectItem>
          {PRODUCT_STOCK_FILTERS.map((value) => (
            <SelectItem key={value} value={value}>
              {t(`products.stockLevel.${value}`)}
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
