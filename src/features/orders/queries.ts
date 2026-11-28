import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/lib/query-keys'

import {
  deleteOrder,
  getOrder,
  getOrderStatusCounts,
  getPendingOrdersCount,
  listOrders,
  updateOrderStatus,
  type OrderFilters,
  type OrderListParams,
} from './api'

export function usePendingOrdersCount() {
  return useQuery({
    queryKey: queryKeys.orders.pendingCount(),
    queryFn: getPendingOrdersCount,
    refetchInterval: 60_000,
  })
}

export function useOrders(params: OrderListParams) {
  return useQuery({
    queryKey: queryKeys.orders.list(params),
    queryFn: () => listOrders(params),
    // Keep the current page on screen while the next one loads.
    placeholderData: keepPreviousData,
  })
}

export function useOrderStatusCounts(filters: OrderFilters) {
  return useQuery({
    queryKey: queryKeys.orders.statusCounts(filters),
    queryFn: () => getOrderStatusCounts(filters),
    placeholderData: keepPreviousData,
  })
}

export function useOrder(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.orders.detail(id ?? ''),
    queryFn: () => getOrder(id ?? ''),
    enabled: Boolean(id),
  })
}

/**
 * A status change touches every orders query (lists, tab counts, the sidebar
 * badge), customer totals (cancelled orders don't count) and, on cancel,
 * product stock.
 */
function useInvalidateOrders() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.customers.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.overview.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
    ])
}

export function useUpdateOrderStatus() {
  const invalidate = useInvalidateOrders()
  return useMutation({
    mutationFn: updateOrderStatus,
    // Refetch on failure too: a "stale" error means the order changed elsewhere.
    onSettled: invalidate,
  })
}

export function useDeleteOrder() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateOrders()
  return useMutation({
    mutationFn: deleteOrder,
    onSuccess: async (_, id) => {
      // Drop the detail first so the page doesn't refetch a row that no longer exists.
      queryClient.removeQueries({ queryKey: queryKeys.orders.detail(id) })
      await invalidate()
    },
  })
}
