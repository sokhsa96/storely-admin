import { toAppError } from '@/lib/errors'
import { toStoreBounds } from '@/lib/store-time'
import { supabase } from '@/lib/supabase'
import type { OrderStatus } from '@/types'

import type { DayRange } from './range'

/*
 * Overview data. The numbers come from the analytics SQL functions (see the
 * analytics and new_customers_by_day migrations): they run as the signed-in
 * user (RLS applies), exclude cancelled orders from revenue, and bucket days
 * in store time. Each widget has its own request, so one slow or failing
 * widget doesn't hold up the others.
 */

function rpcArgs(range: DayRange) {
  const bounds = toStoreBounds(range.from, range.to)
  return { p_from: bounds.from, p_to: bounds.to }
}

// -----------------------------------------------------------------------------
// KPIs
// -----------------------------------------------------------------------------

export interface DashboardStats {
  revenue: number
  order_count: number
  new_customers: number
  avg_order_value: number
  /** The same values for the previous period of equal length. */
  prev_revenue: number
  prev_order_count: number
  prev_new_customers: number
  prev_avg_order_value: number
}

const EMPTY_STATS: DashboardStats = {
  revenue: 0,
  order_count: 0,
  new_customers: 0,
  avg_order_value: 0,
  prev_revenue: 0,
  prev_order_count: 0,
  prev_new_customers: 0,
  prev_avg_order_value: 0,
}

export async function getDashboardStats(range: DayRange): Promise<DashboardStats> {
  const { data, error } = await supabase.rpc('get_dashboard_stats', rpcArgs(range))
  if (error) throw toAppError(error)
  // The function always returns one row; the fallback only keeps the types honest.
  return data[0] ?? EMPTY_STATS
}

// -----------------------------------------------------------------------------
// Daily series (revenue chart and sparklines)
// -----------------------------------------------------------------------------

export interface SalesDay {
  /** `yyyy-MM-dd` in store time. */
  day: string
  revenue: number
  orders: number
}

export async function getSalesByDay(range: DayRange): Promise<SalesDay[]> {
  const { data, error } = await supabase.rpc('get_sales_by_day', rpcArgs(range))
  if (error) throw toAppError(error)
  return data
}

export interface NewCustomersDay {
  day: string
  customers: number
}

export async function getNewCustomersByDay(range: DayRange): Promise<NewCustomersDay[]> {
  const { data, error } = await supabase.rpc('get_new_customers_by_day', rpcArgs(range))
  if (error) throw toAppError(error)
  return data
}

// -----------------------------------------------------------------------------
// Orders by status and top products
// -----------------------------------------------------------------------------

export interface StatusCount {
  status: OrderStatus
  count: number
}

/** Every status, including zero counts, in workflow order. */
export async function getOrdersByStatus(range: DayRange): Promise<StatusCount[]> {
  const { data, error } = await supabase.rpc('get_orders_by_status', rpcArgs(range))
  if (error) throw toAppError(error)
  return data
}

export interface TopProduct {
  product_id: string
  name_en: string
  name_ar: string
  image_url: string | null
  units_sold: number
  revenue: number
}

export async function getTopProducts(range: DayRange, limit = 5): Promise<TopProduct[]> {
  const { data, error } = await supabase.rpc('get_top_products', {
    ...rpcArgs(range),
    p_limit: limit,
  })
  if (error) throw toAppError(error)
  return data
}

// -----------------------------------------------------------------------------
// Recent orders and low stock (not tied to the date range)
// -----------------------------------------------------------------------------

export interface RecentOrder {
  id: string
  order_number: number
  status: OrderStatus
  total: number
  created_at: string
  customer: { full_name: string }
}

export async function getRecentOrders(limit = 6): Promise<RecentOrder[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('id, order_number, status, total, created_at, customer:customers!inner(full_name)')
    .order('created_at', { ascending: false })
    .order('order_number', { ascending: false })
    .limit(limit)
  if (error) throw toAppError(error)
  return data
}

export interface LowStockProduct {
  id: string
  name_en: string
  name_ar: string
  image_url: string | null
  stock: number
  low_stock_threshold: number
}

/**
 * Active products at or below their low-stock threshold (out of stock
 * included), emptiest first. Inactive products aren't sold, so they don't
 * need restocking alerts.
 */
export async function getLowStockProducts(
  limit = 6,
): Promise<{ rows: LowStockProduct[]; count: number }> {
  const { data, count, error } = await supabase
    .from('products')
    .select('id, name_en, name_ar, image_url, stock, low_stock_threshold', { count: 'exact' })
    .eq('is_active', true)
    .in('stock_level', ['low', 'out'])
    .order('stock', { ascending: true })
    .order('name_en', { ascending: true })
    .limit(limit)
  if (error) throw toAppError(error)
  return { rows: data, count: count ?? 0 }
}
