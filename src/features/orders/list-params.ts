import type { SortingState } from '@tanstack/react-table'

import { normalizePageSize, parseSort, serializeSort } from '@/components/shared/data-table-utils'
import type { OrderStatus } from '@/types'

import { isOrderStatus } from './status'

export const ORDER_SORT_COLUMNS = ['created_at', 'total'] as const
export type OrderSortColumn = (typeof ORDER_SORT_COLUMNS)[number]

/** URL search params for the orders list, with their defaults. */
export const ORDER_LIST_DEFAULTS = {
  q: '',
  status: '',
  from: '',
  to: '',
  sort: 'created_at.desc',
  page: 1,
  size: 10,
}

export type OrderListUrlState = typeof ORDER_LIST_DEFAULTS

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** A real calendar day as `yyyy-MM-dd`, or '' (rejects e.g. `2026-02-31`). */
export function readDay(value: string): string {
  if (!DAY_PATTERN.test(value)) return ''
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : ''
}

/** Validates raw URL values (they can be anything a user types). */
export function readOrderListState(state: OrderListUrlState) {
  const first = parseSort(state.sort)[0]
  const column = ORDER_SORT_COLUMNS.find((option) => option === first?.id)
  let from = readDay(state.from)
  let to = readDay(state.to)
  // A reversed range from a hand-edited URL is almost certainly meant the other way round.
  if (from && to && from > to) [from, to] = [to, from]

  return {
    search: state.q,
    status: isOrderStatus(state.status) ? state.status : ('' as const),
    from,
    to,
    sort: column
      ? { column, desc: Boolean(first?.desc) }
      : { column: 'created_at' as const, desc: true },
    page: Number.isInteger(state.page) && state.page > 0 ? state.page : 1,
    pageSize: normalizePageSize(state.size),
  }
}

export type OrderListState = ReturnType<typeof readOrderListState>
export type OrderStatusFilter = OrderStatus | ''

export function toSortingState(sort: { column: OrderSortColumn; desc: boolean }): SortingState {
  return [{ id: sort.column, desc: sort.desc }]
}

export function toSortParam(sorting: SortingState): string {
  return serializeSort(sorting)
}
