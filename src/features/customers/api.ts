import { AppError, toAppError } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { OrderStatus } from '@/types'
import type { Database } from '@/types/database'

import type { CustomerSortColumn } from './list-params'
import type { CustomerFormValues } from './schema'
import { buildCustomerSearchFilter } from './search'

/*
 * Lists and details read the `customer_stats` view (see the customer_stats
 * migration): customers plus orders count, total spent, average order value
 * and first / last order date, aggregated in the database so sorting and
 * paging by them happen on the server.
 */

type StatsRow = Database['public']['Views']['customer_stats']['Row']

/**
 * Postgres marks every view column as nullable, even ones that can't be null
 * (the id is the customers primary key; counts are coalesced to 0). This maps
 * a row to the real, non-null shape.
 */
function fromStatsRow<T extends Partial<StatsRow>>(row: T) {
  return {
    ...row,
    id: row.id ?? '',
    full_name: row.full_name ?? '',
    email: row.email ?? '',
    phone: row.phone ?? null,
    city: row.city ?? null,
    orders_count: row.orders_count ?? 0,
    total_spent: row.total_spent ?? 0,
    last_order_at: row.last_order_at ?? null,
  }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function assertUuid(id: string) {
  // A malformed id in the URL is "not found", not a database error.
  if (!UUID_PATTERN.test(id)) throw new AppError('not-found', 'errors.notFound')
}

// -----------------------------------------------------------------------------
// List
// -----------------------------------------------------------------------------

const LIST_COLUMNS = 'id, full_name, email, phone, city, orders_count, total_spent, last_order_at'

export interface CustomerListItem {
  id: string
  full_name: string
  email: string
  phone: string | null
  city: string | null
  orders_count: number
  /** Excludes cancelled orders. */
  total_spent: number
  last_order_at: string | null
}

export interface CustomerListParams {
  search: string
  city: string
  sort: { column: CustomerSortColumn; desc: boolean }
  page: number
  pageSize: number
}

export interface CustomerListResult {
  rows: CustomerListItem[]
  count: number
}

function buildCustomersQuery(params: Pick<CustomerListParams, 'search' | 'city'>, head: boolean) {
  let query = supabase.from('customer_stats').select(LIST_COLUMNS, { count: 'exact', head })
  const search = buildCustomerSearchFilter(params.search)
  if (search) query = query.or(search)
  if (params.city) query = query.eq('city', params.city)
  return query
}

export async function listCustomers(params: CustomerListParams): Promise<CustomerListResult> {
  const { sort, page, pageSize } = params
  const from = (page - 1) * pageSize

  const { data, count, error } = await buildCustomersQuery(params, false)
    // Customers who never ordered have no last order date: keep them at the end either way.
    .order(sort.column, { ascending: !sort.desc, nullsFirst: false })
    // Stable order across pages when values tie (many customers share a count).
    .order('full_name', { ascending: true })
    .order('id', { ascending: true })
    .range(from, from + pageSize - 1)

  if (error) {
    // PGRST103: the page is past the end. Return the real count so the page can jump back.
    if (error.code === 'PGRST103') {
      const { count: total, error: countError } = await buildCustomersQuery(params, true)
      if (countError) throw toAppError(countError)
      return { rows: [], count: total ?? 0 }
    }
    throw toAppError(error)
  }

  return { rows: data.map(fromStatsRow), count: count ?? 0 }
}

/** Distinct customer cities for the filter, alphabetical. */
export async function listCustomerCities(): Promise<string[]> {
  const { data, error } = await supabase
    .from('customer_cities')
    .select('city')
    .order('city', { ascending: true })
  if (error) throw toAppError(error)
  return data.flatMap(({ city }) => (city ? [city] : []))
}

// -----------------------------------------------------------------------------
// Details
// -----------------------------------------------------------------------------

export interface CustomerDetail extends CustomerListItem {
  created_at: string
  /** Total spent / non-cancelled orders; 0 when there are none. */
  avg_order_value: number
  first_order_at: string | null
}

export async function getCustomer(id: string): Promise<CustomerDetail> {
  assertUuid(id)
  const { data, error } = await supabase
    .from('customer_stats')
    .select(`${LIST_COLUMNS}, created_at, avg_order_value, first_order_at`)
    .eq('id', id)
    // A view has no primary key, so `.single()` can't tell "missing" from "many": maybeSingle + null check.
    .maybeSingle()
  if (error) throw toAppError(error)
  if (!data) throw new AppError('not-found', 'errors.notFound')

  return {
    ...fromStatsRow(data),
    created_at: data.created_at ?? '',
    avg_order_value: data.avg_order_value ?? 0,
    first_order_at: data.first_order_at ?? null,
  }
}

export interface CustomerOrder {
  id: string
  order_number: number
  status: OrderStatus
  total: number
  created_at: string
  itemCount: number
}

export interface CustomerOrdersParams {
  page: number
  pageSize: number
}

/** The customer's orders, newest first, one page at a time. */
export async function listCustomerOrders(
  customerId: string,
  { page, pageSize }: CustomerOrdersParams,
): Promise<{ rows: CustomerOrder[]; count: number }> {
  assertUuid(customerId)
  const from = (page - 1) * pageSize
  const { data, count, error } = await supabase
    .from('orders')
    .select('id, order_number, status, total, created_at, items:order_items(quantity)', {
      count: 'exact',
    })
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
    .order('order_number', { ascending: false })
    .range(from, from + pageSize - 1)

  if (error) {
    if (error.code === 'PGRST103') return { rows: [], count: 0 }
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

// -----------------------------------------------------------------------------
// Mutations
// -----------------------------------------------------------------------------

export async function updateCustomer({
  id,
  values,
}: {
  id: string
  values: CustomerFormValues
}): Promise<void> {
  const { data, error } = await supabase.from('customers').update(values).eq('id', id).select('id')
  if (error) throw toAppError(error)
  // RLS hides rows the user can't update instead of raising an error.
  if (data.length === 0) throw new AppError('permission', 'errors.permission')
}

/**
 * Admin only (RLS). Customers with orders can't be deleted: orders reference
 * them with `on delete restrict`, which surfaces as an "in use" error.
 */
export async function deleteCustomer(id: string): Promise<void> {
  const { data, error } = await supabase.from('customers').delete().eq('id', id).select('id')
  if (error) throw toAppError(error)
  if (data.length === 0) throw new AppError('permission', 'errors.permission')
}
