import { AppError, toAppError } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { OrderStatus } from '@/types'

import type { OrderSortColumn } from './list-params'
import { parseOrderSearch } from './search'
import { ORDER_STATUSES } from './status'

/** Number of pending orders, for the sidebar badge. `head: true` fetches only the count. */
export async function getPendingOrdersCount(): Promise<number> {
  const { count, error } = await supabase
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending')
  if (error) throw toAppError(error)
  return count ?? 0
}

// -----------------------------------------------------------------------------
// Date filters (search parsing lives in ./search.ts)
// -----------------------------------------------------------------------------

/**
 * The store runs on Riyadh time (`STORE_TIME_ZONE`), which is UTC+3 all year
 * (no daylight saving), so a store day starts at `T00:00:00+03:00`.
 */
const STORE_UTC_OFFSET = '+03:00'

function startOfStoreDay(day: string) {
  return `${day}T00:00:00${STORE_UTC_OFFSET}`
}

function nextDay(day: string) {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + 1)
  return date.toISOString().slice(0, 10)
}

// -----------------------------------------------------------------------------
// List
// -----------------------------------------------------------------------------

/** `!inner` lets customer filters narrow the orders. Every order has a customer, so no rows are lost. */
const LIST_COLUMNS =
  'id, order_number, status, total, created_at, customer:customers!inner(id, full_name, email), items:order_items(quantity)'

export interface OrderListItem {
  id: string
  order_number: number
  status: OrderStatus
  total: number
  created_at: string
  customer: { id: string; full_name: string; email: string }
  /** Total units across all lines. */
  itemCount: number
}

/** Filters shared by the list and the status-tab counts. */
export interface OrderFilters {
  search: string
  /** `yyyy-MM-dd` in store time, inclusive. */
  from: string
  to: string
}

export interface OrderListParams extends OrderFilters {
  status: OrderStatus | ''
  sort: { column: OrderSortColumn; desc: boolean }
  page: number
  pageSize: number
}

export interface OrderListResult {
  rows: OrderListItem[]
  count: number
}

function buildOrdersQuery(filters: OrderFilters, status: OrderStatus | '', head: boolean) {
  let query = supabase.from('orders').select(LIST_COLUMNS, { count: 'exact', head })

  if (status) query = query.eq('status', status)

  const search = parseOrderSearch(filters.search)
  if (search?.kind === 'number') {
    query = query.eq('order_number', search.value)
  } else if (search?.kind === 'email') {
    query = query.ilike('customer.email', `%${search.value}%`)
  } else if (search?.kind === 'text') {
    query = query.or(`full_name.ilike.%${search.value}%,email.ilike.%${search.value}%`, {
      referencedTable: 'customer',
    })
  }

  if (filters.from) query = query.gte('created_at', startOfStoreDay(filters.from))
  if (filters.to) query = query.lt('created_at', startOfStoreDay(nextDay(filters.to)))
  return query
}

export async function listOrders(params: OrderListParams): Promise<OrderListResult> {
  const { status, sort, page, pageSize } = params
  const from = (page - 1) * pageSize

  const { data, count, error } = await buildOrdersQuery(params, status, false)
    .order(sort.column, { ascending: !sort.desc })
    .order('order_number', { ascending: !sort.desc }) // stable order across pages when values tie
    .range(from, from + pageSize - 1)

  if (error) {
    // PGRST103: the page is past the end. Return the real count so the page can jump back.
    if (error.code === 'PGRST103') {
      const { count: total, error: countError } = await buildOrdersQuery(params, status, true)
      if (countError) throw toAppError(countError)
      return { rows: [], count: total ?? 0 }
    }
    throw toAppError(error)
  }

  return {
    rows: data.map(({ items, ...order }) => ({
      ...order,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    })),
    count: count ?? 0,
  }
}

export type OrderStatusCounts = Record<OrderStatus, number> & { all: number }

/**
 * Count per status for the tabs, with the same search and date filters as the
 * list. One `head` request per status (count only, no rows) instead of
 * downloading every matching order to count them in the browser.
 */
export async function getOrderStatusCounts(filters: OrderFilters): Promise<OrderStatusCounts> {
  const results = await Promise.all(
    ORDER_STATUSES.map(async (status) => {
      const { count, error } = await buildOrdersQuery(filters, status, true)
      if (error) throw toAppError(error)
      return [status, count ?? 0] as const
    }),
  )
  const counts = Object.fromEntries(results) as Record<OrderStatus, number>
  return { ...counts, all: results.reduce((sum, [, count]) => sum + count, 0) }
}

// -----------------------------------------------------------------------------
// Details
// -----------------------------------------------------------------------------

const DETAIL_COLUMNS = `
  id, order_number, status, subtotal, shipping_fee, total,
  shipping_city, shipping_address, notes, created_at, updated_at,
  customer:customers(id, full_name, email, phone, city),
  items:order_items(id, product_id, product_name_en, product_name_ar, unit_price, quantity, line_total, product:products(image_url)),
  history:order_status_history(id, from_status, to_status, created_at, actor:profiles(full_name))
`

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function fetchOrder(id: string) {
  // A malformed id in the URL is "not found", not a database error.
  if (!UUID_PATTERN.test(id)) throw new AppError('not-found', 'errors.notFound')

  const { data, error } = await supabase.from('orders').select(DETAIL_COLUMNS).eq('id', id).single()
  if (error) throw toAppError(error)
  return data
}

type OrderRow = Awaited<ReturnType<typeof fetchOrder>>

export type OrderDetail = Omit<OrderRow, 'items' | 'history'> & {
  items: (Omit<OrderRow['items'][number], 'product'> & { image_url: string | null })[]
  /** Newest first. */
  history: OrderRow['history']
}

export type OrderItem = OrderDetail['items'][number]
export type OrderHistoryEntry = OrderDetail['history'][number]

export async function getOrder(id: string): Promise<OrderDetail> {
  const { items, history, ...order } = await fetchOrder(id)
  return {
    ...order,
    // The image is the product's current one: order lines snapshot names and prices, not images.
    items: items.map(({ product, ...item }) => ({
      ...item,
      image_url: product?.image_url ?? null,
    })),
    history: [...history].sort((a, b) => b.created_at.localeCompare(a.created_at)),
  }
}

// -----------------------------------------------------------------------------
// Mutations
// -----------------------------------------------------------------------------

/**
 * Moves an order to `to`. Matching on the current status too means a stale
 * screen (someone else already changed it) updates nothing instead of
 * applying a change the user didn't see. The database trigger still rejects
 * invalid transitions, writes the timeline and restores stock on cancel.
 */
export async function updateOrderStatus({
  id,
  from,
  to,
}: {
  id: string
  from: OrderStatus
  to: OrderStatus
}): Promise<void> {
  const { data, error } = await supabase
    .from('orders')
    .update({ status: to })
    .eq('id', id)
    .eq('status', from)
    .select('id')
  if (error) throw toAppError(error)
  if (data.length === 0) throw new AppError('conflict', 'orders.errors.stale')
}

/** Admin only (RLS). Items and history are removed by `on delete cascade`; stock is not restored. */
export async function deleteOrder(id: string): Promise<void> {
  const { data, error } = await supabase.from('orders').delete().eq('id', id).select('id')
  if (error) throw toAppError(error)
  // RLS hides rows the user can't delete instead of raising an error.
  if (data.length === 0) throw new AppError('permission', 'errors.permission')
}
