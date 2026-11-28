import type { SortingState } from '@tanstack/react-table'

import { normalizePageSize, parseSort, serializeSort } from '@/components/shared/data-table-utils'

export const CUSTOMER_SORT_COLUMNS = ['total_spent', 'orders_count', 'last_order_at'] as const
export type CustomerSortColumn = (typeof CUSTOMER_SORT_COLUMNS)[number]

/** Best customers first: the most useful default for a store owner. */
const DEFAULT_SORT = { column: 'total_spent', desc: true } as const

/** URL search params for the customers list, with their defaults. */
export const CUSTOMER_LIST_DEFAULTS = {
  q: '',
  city: '',
  sort: 'total_spent.desc',
  page: 1,
  size: 10,
}

export type CustomerListUrlState = typeof CUSTOMER_LIST_DEFAULTS

/** Validates raw URL values (they can be anything a user types). */
export function readCustomerListState(state: CustomerListUrlState) {
  const first = parseSort(state.sort)[0]
  const column = CUSTOMER_SORT_COLUMNS.find((option) => option === first?.id)

  return {
    search: state.q,
    // Cities are free text in the database, so any value is a valid filter.
    city: state.city.trim(),
    sort: column ? { column, desc: Boolean(first?.desc) } : { ...DEFAULT_SORT },
    page: Number.isInteger(state.page) && state.page > 0 ? state.page : 1,
    pageSize: normalizePageSize(state.size),
  }
}

export type CustomerListState = ReturnType<typeof readCustomerListState>

export function toSortingState(sort: { column: CustomerSortColumn; desc: boolean }): SortingState {
  return [{ id: sort.column, desc: sort.desc }]
}

export function toSortParam(sorting: SortingState): string {
  return serializeSort(sorting)
}

/** URL params for the order history table on the details page. */
export const CUSTOMER_ORDERS_DEFAULTS = { page: 1, size: 10 }

export function readCustomerOrdersState(state: typeof CUSTOMER_ORDERS_DEFAULTS) {
  return {
    page: Number.isInteger(state.page) && state.page > 0 ? state.page : 1,
    pageSize: normalizePageSize(state.size),
  }
}
