import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/lib/query-keys'

import {
  deleteCustomer,
  getCustomer,
  listCustomerCities,
  listCustomerOrders,
  listCustomers,
  updateCustomer,
  type CustomerListParams,
  type CustomerOrdersParams,
} from './api'

export function useCustomers(params: CustomerListParams) {
  return useQuery({
    queryKey: queryKeys.customers.list(params),
    queryFn: () => listCustomers(params),
    // Keep the current page on screen while the next one loads.
    placeholderData: keepPreviousData,
  })
}

export function useCustomerCities() {
  return useQuery({
    queryKey: queryKeys.customers.cities(),
    queryFn: listCustomerCities,
    staleTime: 5 * 60_000,
  })
}

export function useCustomer(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.customers.detail(id ?? ''),
    queryFn: () => getCustomer(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useCustomerOrders(id: string | undefined, params: CustomerOrdersParams) {
  return useQuery({
    queryKey: queryKeys.customers.orders(id ?? '', params),
    queryFn: () => listCustomerOrders(id ?? '', params),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
  })
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateCustomer,
    // Orders show the customer's name too.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.customers.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.orders.all }),
      ]),
  })
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteCustomer,
    onSuccess: async (_, id) => {
      // Drop the detail first so the page doesn't refetch a row that no longer exists.
      queryClient.removeQueries({ queryKey: queryKeys.customers.detail(id) })
      await queryClient.invalidateQueries({ queryKey: queryKeys.customers.all })
    },
  })
}
