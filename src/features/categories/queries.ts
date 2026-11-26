import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/lib/query-keys'

import { createCategory, deleteCategory, listCategories, updateCategory } from './api'
import type { CategoryFormValues } from './schema'

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories.list(),
    queryFn: listCategories,
    staleTime: 5 * 60_000,
  })
}

/** Category changes also affect product lists (category names, filters). */
function useInvalidateCategories() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
    ])
}

export function useSaveCategory() {
  const invalidate = useInvalidateCategories()
  return useMutation({
    mutationFn: ({ id, values }: { id?: string; values: CategoryFormValues }) =>
      id ? updateCategory(id, values) : createCategory(values),
    onSuccess: invalidate,
  })
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCategories()
  return useMutation({ mutationFn: deleteCategory, onSuccess: invalidate })
}
