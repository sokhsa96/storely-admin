import { normalizePageSize, parseSort, serializeSort } from '@/components/shared/data-table-utils'
import type { SortingState } from '@tanstack/react-table'

import {
  PRODUCT_SORT_COLUMNS,
  PRODUCT_STATUS_FILTERS,
  PRODUCT_STOCK_FILTERS,
  type ProductSortColumn,
  type ProductStatusFilter,
  type ProductStockFilter,
} from './schema'

/** URL search params for the products list, with their defaults. */
export const PRODUCT_LIST_DEFAULTS = {
  q: '',
  category: '',
  status: '',
  stock: '',
  sort: 'updated_at.desc',
  page: 1,
  size: 10,
}

export type ProductListUrlState = typeof PRODUCT_LIST_DEFAULTS

function oneOf<T extends string>(options: readonly T[], value: string): T | '' {
  return (options as readonly string[]).includes(value) ? (value as T) : ''
}

/** Validates raw URL values (they can be anything a user types). */
export function readProductListState(state: ProductListUrlState) {
  const sorting = parseSort(state.sort)
  const first = sorting[0]
  const column = first && oneOf(PRODUCT_SORT_COLUMNS, first.id)

  return {
    search: state.q,
    categoryId: state.category,
    status: oneOf<ProductStatusFilter>(PRODUCT_STATUS_FILTERS, state.status),
    stock: oneOf<ProductStockFilter>(PRODUCT_STOCK_FILTERS, state.stock),
    sort: column
      ? { column: column as ProductSortColumn, desc: Boolean(first.desc) }
      : { column: 'updated_at' as const, desc: true },
    page: Number.isInteger(state.page) && state.page > 0 ? state.page : 1,
    pageSize: normalizePageSize(state.size),
  }
}

export function toSortingState(sort: { column: ProductSortColumn; desc: boolean }): SortingState {
  return [{ id: sort.column, desc: sort.desc }]
}

export function toSortParam(sorting: SortingState): string {
  return serializeSort(sorting)
}
