import {
  createColumnHelper,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  type RowData,
  type SortingState,
} from '@tanstack/react-table'

/**
 * Features every DataTable uses. Defined once at module scope because
 * TanStack Table v9 expects a stable `features` object.
 */
export const dataTableFeatures = tableFeatures({
  rowPaginationFeature,
  rowSortingFeature,
  rowSelectionFeature,
})

export type DataTableFeatures = typeof dataTableFeatures

/** Column helper bound to the DataTable features, e.g. `const col = createDataTableColumnHelper<Product>()`. */
export function createDataTableColumnHelper<TData extends RowData>() {
  return createColumnHelper<DataTableFeatures, TData>()
}

export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
export const DEFAULT_PAGE_SIZE = 10

/** Clamp an untrusted page size (e.g. from the URL) to an allowed option. */
export function normalizePageSize(value: number): number {
  return (PAGE_SIZE_OPTIONS as readonly number[]).includes(value) ? value : DEFAULT_PAGE_SIZE
}

/** URL `sort` param ↔ table sorting state. Format: `column.asc` or `column.desc`. */
export function parseSort(value: string): SortingState {
  const [id, direction] = value.split('.')
  if (!id || (direction !== 'asc' && direction !== 'desc')) return []
  return [{ id, desc: direction === 'desc' }]
}

export function serializeSort(sorting: SortingState): string {
  const first = sorting[0]
  return first ? `${first.id}.${first.desc ? 'desc' : 'asc'}` : ''
}
