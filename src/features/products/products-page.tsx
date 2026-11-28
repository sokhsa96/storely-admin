import type { RowSelectionState } from '@tanstack/react-table'
import {
  EyeIcon,
  EyeOffIcon,
  PackageIcon,
  PlusIcon,
  SearchXIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { DataTable } from '@/components/shared/data-table'
import { EmptyState } from '@/components/shared/empty-state'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { useCategories } from '@/features/categories/queries'
import { useDirection } from '@/hooks/use-direction'
import { usePermissions } from '@/hooks/use-permissions'
import { useUrlState } from '@/hooks/use-url-state'
import { toAppError } from '@/lib/errors'
import { formatNumber } from '@/lib/format'
import { localizedName } from '@/lib/localize'

import type { ProductListItem } from './api'
import { ProductFilters } from './components/product-filters'
import { useProductColumns } from './components/use-product-columns'
import {
  PRODUCT_LIST_DEFAULTS,
  readProductListState,
  toSortingState,
  toSortParam,
} from './list-params'
import { useDeleteProducts, useProducts, useSetProductsActive } from './queries'

const getRowId = (product: ProductListItem) => product.id

export function ProductsPage() {
  const { t } = useTranslation()
  const { language } = useDirection()
  const { can } = usePermissions()
  const canDelete = can('products.delete')

  const [urlState, setUrlState] = useUrlState(PRODUCT_LIST_DEFAULTS)
  const params = readProductListState(urlState)
  const queryParams = { ...params, language }
  const products = useProducts(queryParams)
  const categories = useCategories()
  // `mutate` is stable across renders (the mutation object is not), which keeps the columns stable.
  const { mutate: mutateActive, isPending: isSettingActive } = useSetProductsActive()
  const deleteProducts = useDeleteProducts()

  // Selection belongs to one page of one query: when the query changes, it's
  // treated as empty (without an effect that resets state).
  const selectionScope = JSON.stringify(queryParams)
  const [selection, setSelection] = useState<{ scope: string; rows: RowSelectionState }>({
    scope: selectionScope,
    rows: {},
  })
  const rowSelection = selection.scope === selectionScope ? selection.rows : {}
  const selectedIds = Object.keys(rowSelection)
  const clearSelection = () => setSelection({ scope: selectionScope, rows: {} })

  // `items` stays set while the dialog animates closed, so its title doesn't flicker.
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; items: ProductListItem[] }>({
    open: false,
    items: [],
  })
  const toDelete = deleteDialog.items
  const openDelete = useCallback(
    (items: ProductListItem[]) => setDeleteDialog({ open: true, items }),
    [setDeleteDialog],
  )
  const closeDelete = () => setDeleteDialog((current) => ({ ...current, open: false }))

  const count = products.data?.count ?? 0
  const pageCount = Math.max(Math.ceil(count / params.pageSize), 1)

  // After deletes (or a stale shared link) the page can be past the end: go to the last page.
  useEffect(() => {
    if (products.data && params.page > pageCount) setUrlState({ page: pageCount })
  }, [products.data, params.page, pageCount, setUrlState])

  const fmt = (value: number) => formatNumber(value, language)

  const toggleActive = useCallback(
    (ids: string[], isActive: boolean) => {
      mutateActive(
        { ids, isActive },
        {
          onSuccess: () => {
            toast.success(
              t(isActive ? 'products.activated' : 'products.deactivated', {
                count: ids.length,
                formattedCount: formatNumber(ids.length, language),
              }),
            )
            setSelection((current) => ({ ...current, rows: {} }))
          },
          onError: (error) => toast.error(t(toAppError(error).messageKey)),
        },
      )
    },
    [mutateActive, setSelection, t, language],
  )

  const onToggleActive = useCallback(
    (product: ProductListItem) => toggleActive([product.id], !product.is_active),
    [toggleActive],
  )
  const onDelete = useCallback((product: ProductListItem) => openDelete([product]), [openDelete])

  const columns = useProductColumns({ canDelete, onToggleActive, onDelete })

  const confirmDelete = () => {
    const ids = toDelete.map((product) => product.id)
    deleteProducts.mutate(ids, {
      onSuccess: () => {
        toast.success(t('products.deleted', { count: ids.length, formattedCount: fmt(ids.length) }))
        closeDelete()
        clearSelection()
      },
      onError: (error) => {
        toast.error(t(toAppError(error).messageKey))
        closeDelete()
      },
    })
  }

  const hasFilters = Boolean(params.search || params.categoryId || params.status || params.stock)
  const clearFilters = () => setUrlState({ q: '', category: '', status: '', stock: '' })
  // The search box keeps its own draft text. Clearing from outside it (the
  // empty state's button) remounts it so the draft resets too.
  const [filtersKey, setFiltersKey] = useState(0)
  const clearFiltersFromOutside = () => {
    clearFilters()
    setFiltersKey((key) => key + 1)
  }

  const emptyState = hasFilters ? (
    <EmptyState
      icon={SearchXIcon}
      title={t('products.noMatches.title')}
      description={t('products.noMatches.description')}
      className="border-0"
      action={
        <Button variant="outline" onClick={clearFiltersFromOutside}>
          <XIcon aria-hidden="true" />
          {t('common.clearFilters')}
        </Button>
      }
    />
  ) : (
    <EmptyState
      icon={PackageIcon}
      title={t('products.empty.title')}
      description={t('products.empty.description')}
      className="border-0"
      action={
        <Button asChild>
          <Link to="/products/new">
            <PlusIcon aria-hidden="true" />
            {t('products.addFirst')}
          </Link>
        </Button>
      }
    />
  )

  const selectedProducts = (products.data?.rows ?? []).filter((product) => rowSelection[product.id])

  return (
    <>
      <PageHeader
        title={t('nav.products')}
        description={t('pages.products.description')}
        actions={
          <Button asChild>
            <Link to="/products/new">
              <PlusIcon aria-hidden="true" />
              {t('products.add')}
            </Link>
          </Button>
        }
      />

      <div className="space-y-4">
        <ProductFilters
          key={filtersKey}
          search={params.search}
          categoryId={params.categoryId}
          status={params.status}
          stock={params.stock}
          categories={categories.data ?? []}
          onChange={setUrlState}
          onClear={clearFilters}
        />

        {selectedIds.length > 0 && (
          <div
            role="region"
            aria-label={t('common.selected', {
              count: selectedIds.length,
              formattedCount: fmt(selectedIds.length),
            })}
            className="flex flex-wrap items-center gap-2 rounded-lg border bg-accent/50 p-2 ps-4"
          >
            <span className="me-auto text-sm font-medium" aria-live="polite">
              {t('common.selected', {
                count: selectedIds.length,
                formattedCount: fmt(selectedIds.length),
              })}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={isSettingActive}
              onClick={() => toggleActive(selectedIds, true)}
            >
              <EyeIcon aria-hidden="true" />
              {t('common.activate')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={isSettingActive}
              onClick={() => toggleActive(selectedIds, false)}
            >
              <EyeOffIcon aria-hidden="true" />
              {t('common.deactivate')}
            </Button>
            {canDelete && (
              <Button size="sm" variant="destructive" onClick={() => openDelete(selectedProducts)}>
                <Trash2Icon aria-hidden="true" />
                {t('common.delete')}
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={clearSelection}>
              {t('common.clearSelection')}
            </Button>
          </div>
        )}

        <DataTable
          label={t('nav.products')}
          columns={columns}
          data={products.data?.rows}
          rowCount={count}
          getRowId={getRowId}
          getRowLabel={(product) => localizedName(product, language)}
          stickyColumnId="name"
          pagination={{ pageIndex: params.page - 1, pageSize: params.pageSize }}
          onPaginationChange={({ pageIndex, pageSize }) =>
            setUrlState({ page: pageIndex + 1, size: pageSize })
          }
          sorting={toSortingState(params.sort)}
          onSortingChange={(sorting) => setUrlState({ sort: toSortParam(sorting) })}
          rowSelection={rowSelection}
          onRowSelectionChange={(rows) => setSelection({ scope: selectionScope, rows })}
          isLoading={products.isPending}
          isFetching={products.isFetching}
          error={products.error}
          onRetry={() => void products.refetch()}
          emptyState={emptyState}
        />
      </div>

      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => {
          if (!open) closeDelete()
        }}
        title={
          toDelete.length === 1 && toDelete[0]
            ? t('products.deleteTitle', { name: localizedName(toDelete[0], language) })
            : t('products.bulkDeleteTitle', {
                count: toDelete.length,
                formattedCount: fmt(toDelete.length),
              })
        }
        description={t('products.deleteDescription')}
        confirmLabel={t('common.delete')}
        destructive
        isPending={deleteProducts.isPending}
        onConfirm={confirmDelete}
      />
    </>
  )
}
