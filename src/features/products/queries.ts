import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/lib/query-keys'

import {
  deleteProducts,
  getProduct,
  listProducts,
  saveProduct,
  setProductsActive,
  type ProductListParams,
} from './api'

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: queryKeys.products.list(params),
    queryFn: () => listProducts(params),
    // Keep the current page on screen while the next one loads (no flashing skeleton).
    placeholderData: keepPreviousData,
  })
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.products.detail(id ?? ''),
    queryFn: () => getProduct(id ?? ''),
    enabled: Boolean(id),
  })
}

/** Product changes affect lists, details, and category product counts. */
function useInvalidateProducts() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.all }),
    ])
}

export function useSaveProduct() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateProducts()
  return useMutation({
    mutationFn: saveProduct,
    onSuccess: async (product) => {
      queryClient.setQueryData(queryKeys.products.detail(product.id), product)
      await invalidate()
    },
  })
}

export function useSetProductsActive() {
  const invalidate = useInvalidateProducts()
  return useMutation({
    mutationFn: ({ ids, isActive }: { ids: string[]; isActive: boolean }) =>
      setProductsActive(ids, isActive),
    onSuccess: invalidate,
  })
}

export function useDeleteProducts() {
  const invalidate = useInvalidateProducts()
  return useMutation({ mutationFn: deleteProducts, onSuccess: invalidate })
}
