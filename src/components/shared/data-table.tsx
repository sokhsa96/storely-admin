import {
  useTable,
  type PaginationState,
  type RowData,
  type RowSelectionState,
  type SortingState,
  type TableOptions,
  type Updater,
} from '@tanstack/react-table'
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from 'lucide-react'
import { useId, useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDirection } from '@/hooks/use-direction'
import { formatNumber } from '@/lib/format'

import {
  createDataTableColumnHelper,
  dataTableFeatures,
  PAGE_SIZE_OPTIONS,
  type DataTableFeatures,
} from './data-table-utils'
import { EmptyState } from './empty-state'
import { ErrorState } from './error-state'

const NO_ROWS: never[] = []
const NO_SELECTION: RowSelectionState = {}

function resolve<T>(updater: Updater<T>, previous: T): T {
  return typeof updater === 'function' ? (updater as (old: T) => T)(previous) : updater
}

interface DataTableProps<TData extends RowData> {
  columns: TableOptions<DataTableFeatures, TData>['columns']
  data: readonly TData[] | undefined
  /** Total rows on the server (from `{ count: 'exact' }`). */
  rowCount: number
  pagination: PaginationState
  onPaginationChange: (pagination: PaginationState) => void
  sorting?: SortingState
  onSortingChange?: (sorting: SortingState) => void
  getRowId?: (row: TData) => string
  isLoading?: boolean
  /** True while refetching with old data still on screen. */
  isFetching?: boolean
  error?: unknown
  onRetry?: () => void
  /** Shown when there are no rows. Defaults to a generic "No results". */
  emptyState?: ReactNode
  /** Accessible name for the table, e.g. "Products". */
  label: string
  /** Pass both to add a checkbox column (selection is keyed by `getRowId`). */
  rowSelection?: RowSelectionState
  onRowSelectionChange?: (selection: RowSelectionState) => void
  /** Accessible name for a row's checkbox, e.g. the product name. */
  getRowLabel?: (row: TData) => string
  /**
   * Column that stays visible while the table scrolls sideways on small
   * screens (PRD §7.4). Defaults to the first column after the checkbox.
   */
  stickyColumnId?: string
}

/*
 * Sticky cells need an opaque background, or scrolled content shows through.
 * The row's own hover/selected tints are translucent, so they're mixed onto
 * the card colour here to look the same as the rest of the row.
 */
const STICKY_CELL =
  'sticky start-0 z-10 bg-card [tr:hover>&]:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-card))] [tr[data-state=selected]>&]:bg-muted'

/**
 * Server-driven table: the parent owns page and sort (usually in the URL via
 * `useUrlState`) and fetches the matching rows. Handles loading, empty and
 * error states and renders accessible sort buttons and pagination.
 */
export function DataTable<TData extends RowData>({
  columns,
  data,
  rowCount,
  pagination,
  onPaginationChange,
  sorting = NO_ROWS,
  onSortingChange,
  getRowId,
  isLoading = false,
  isFetching = false,
  error,
  onRetry,
  emptyState,
  label,
  rowSelection = NO_SELECTION,
  onRowSelectionChange,
  getRowLabel,
  stickyColumnId,
}: DataTableProps<TData>) {
  const { t } = useTranslation()
  const { language } = useDirection()
  const selectable = Boolean(onRowSelectionChange)

  const allColumns = useMemo(() => {
    if (!selectable) return columns
    const helper = createDataTableColumnHelper<TData>()
    const selectColumn = helper.display({
      id: 'select',
      enableSorting: false,
      header: ({ table: current }) => (
        <Checkbox
          aria-label={t('table.selectAll')}
          checked={
            current.getIsAllPageRowsSelected()
              ? true
              : current.getIsSomePageRowsSelected()
                ? 'indeterminate'
                : false
          }
          onCheckedChange={(value) => current.toggleAllPageRowsSelected(value === true)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={
            getRowLabel
              ? t('table.selectRowNamed', { name: getRowLabel(row.original) })
              : t('table.selectRow')
          }
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(value === true)}
        />
      ),
    })
    return [selectColumn, ...columns]
  }, [columns, selectable, getRowLabel, t])

  const table = useTable({
    features: dataTableFeatures,
    columns: allColumns,
    data: data ?? NO_ROWS,
    getRowId: getRowId ? (row) => getRowId(row) : undefined,
    rowCount,
    state: { pagination, sorting, rowSelection },
    onRowSelectionChange: (updater) => onRowSelectionChange?.(resolve(updater, rowSelection)),
    enableRowSelection: selectable,
    onPaginationChange: (updater) => onPaginationChange(resolve(updater, pagination)),
    onSortingChange: (updater) => onSortingChange?.(resolve(updater, sorting)),
    manualPagination: true,
    manualSorting: true,
    enableSorting: Boolean(onSortingChange),
    enableSortingRemoval: true,
  })

  const headerGroups = table.getHeaderGroups()
  const rows = table.getRowModel().rows
  const columnCount = table.getAllLeafColumns().length
  const pageCount = Math.max(table.getPageCount(), 1)
  const stickyId =
    stickyColumnId ?? table.getAllLeafColumns().find((column) => column.id !== 'select')?.id
  const stickyClass = (columnId: string) => (columnId === stickyId ? STICKY_CELL : undefined)

  if (error && !data) {
    return <ErrorState error={error} onRetry={onRetry} />
  }

  return (
    <div className="space-y-3">
      <div
        className="overflow-hidden rounded-lg border bg-card"
        aria-busy={isLoading || isFetching}
      >
        <Table aria-label={label}>
          <TableHeader>
            {headerGroups.map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  const sorted = header.column.getIsSorted()
                  const SortIcon =
                    sorted === 'asc'
                      ? ArrowUpIcon
                      : sorted === 'desc'
                        ? ArrowDownIcon
                        : ArrowUpDownIcon

                  return (
                    <TableHead
                      key={header.id}
                      className={stickyClass(header.column.id)}
                      aria-sort={
                        sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : undefined
                      }
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="-ms-2 h-8"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <table.FlexRender header={header} />
                          <SortIcon
                            className={sorted ? undefined : 'text-muted-foreground'}
                            aria-hidden="true"
                          />
                        </Button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: pagination.pageSize }, (_, rowIndex) => (
                <TableRow key={`skeleton-${rowIndex}`} data-testid="skeleton-row">
                  {Array.from({ length: columnCount }, (_, cellIndex) => (
                    <TableCell key={cellIndex}>
                      <Skeleton className="h-5 w-full max-w-40" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columnCount} className="p-4">
                  {emptyState ?? <EmptyState title={t('table.noResults')} className="border-0" />}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() ? 'selected' : undefined}>
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id} className={stickyClass(cell.column.id)}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {error !== undefined && error !== null && data && (
        <ErrorState error={error} onRetry={onRetry} className="p-4" />
      )}

      <DataTablePagination
        page={pagination.pageIndex + 1}
        pageCount={pageCount}
        pageSize={pagination.pageSize}
        rowCount={rowCount}
        language={language}
        disabled={isLoading}
        onPageChange={(page) => table.setPageIndex(page - 1)}
        onPageSizeChange={(pageSize) => onPaginationChange({ pageIndex: 0, pageSize })}
      />
    </div>
  )
}

interface DataTablePaginationProps {
  page: number
  pageCount: number
  pageSize: number
  rowCount: number
  language: ReturnType<typeof useDirection>['language']
  disabled: boolean
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

function DataTablePagination({
  page,
  pageCount,
  pageSize,
  rowCount,
  language,
  disabled,
  onPageChange,
  onPageSizeChange,
}: DataTablePaginationProps) {
  const { t } = useTranslation()
  const pageSizeLabelId = useId()
  const canPrevious = !disabled && page > 1
  const canNext = !disabled && page < pageCount
  // Chevrons point "backwards"/"forwards" in reading direction, so flip them in RTL.
  const iconClass = 'rtl:rotate-180'

  return (
    <div className="flex flex-col-reverse items-center justify-between gap-3 text-sm sm:flex-row">
      <p className="text-muted-foreground" aria-live="polite">
        {t('table.totalRows', {
          count: rowCount,
          formattedCount: formatNumber(rowCount, language),
        })}
      </p>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span id={pageSizeLabelId} className="text-muted-foreground">
            {t('table.rowsPerPage')}
          </span>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => onPageSizeChange(Number(value))}
            disabled={disabled}
          >
            <SelectTrigger size="sm" className="w-18" aria-labelledby={pageSizeLabelId}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {formatNumber(option, language)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <span className="tabular-nums">
          {t('table.pageOf', {
            page: formatNumber(page, language),
            pageCount: formatNumber(pageCount, language),
          })}
        </span>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t('table.firstPage')}
            disabled={!canPrevious}
            onClick={() => onPageChange(1)}
          >
            <ChevronsLeftIcon className={iconClass} aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t('table.previousPage')}
            disabled={!canPrevious}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeftIcon className={iconClass} aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t('table.nextPage')}
            disabled={!canNext}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRightIcon className={iconClass} aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t('table.lastPage')}
            disabled={!canNext}
            onClick={() => onPageChange(pageCount)}
          >
            <ChevronsRightIcon className={iconClass} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  )
}
