import { useQuery } from '@tanstack/react-query'

import { queryKeys } from '@/lib/query-keys'

import { getPendingOrdersCount } from './api'

export function usePendingOrdersCount() {
  return useQuery({
    queryKey: queryKeys.orders.pendingCount(),
    queryFn: getPendingOrdersCount,
    refetchInterval: 60_000,
  })
}
