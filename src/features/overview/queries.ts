import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { queryKeys } from '@/lib/query-keys'

import {
  getDashboardStats,
  getLowStockProducts,
  getNewCustomersByDay,
  getOrdersByStatus,
  getRecentOrders,
  getSalesByDay,
  getTopProducts,
} from './api'
import type { DayRange } from './range'

/*
 * One hook per widget, so each loads and fails on its own. Range-based hooks
 * keep the previous range's data on screen while the new one loads, which
 * avoids every widget flashing back to a skeleton on each range change.
 */

export function useDashboardStats(range: DayRange) {
  return useQuery({
    queryKey: queryKeys.overview.stats(range),
    queryFn: () => getDashboardStats(range),
    placeholderData: keepPreviousData,
  })
}

/** Shared by the revenue chart and the revenue / orders / AOV sparklines (one request). */
export function useSalesByDay(range: DayRange) {
  return useQuery({
    queryKey: queryKeys.overview.sales(range),
    queryFn: () => getSalesByDay(range),
    placeholderData: keepPreviousData,
  })
}

export function useNewCustomersByDay(range: DayRange) {
  return useQuery({
    queryKey: queryKeys.overview.newCustomers(range),
    queryFn: () => getNewCustomersByDay(range),
    placeholderData: keepPreviousData,
  })
}

export function useOrdersByStatus(range: DayRange) {
  return useQuery({
    queryKey: queryKeys.overview.byStatus(range),
    queryFn: () => getOrdersByStatus(range),
    placeholderData: keepPreviousData,
  })
}

export function useTopProducts(range: DayRange) {
  return useQuery({
    queryKey: queryKeys.overview.topProducts(range),
    queryFn: () => getTopProducts(range),
    placeholderData: keepPreviousData,
  })
}

export function useRecentOrders() {
  return useQuery({ queryKey: queryKeys.orders.recent(), queryFn: () => getRecentOrders() })
}

export function useLowStockProducts() {
  return useQuery({ queryKey: queryKeys.products.lowStock(), queryFn: () => getLowStockProducts() })
}
