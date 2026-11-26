import {
  EyeOffIcon,
  EyeIcon,
  ImageIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { createDataTableColumnHelper } from '@/components/shared/data-table-utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useDirection } from '@/hooks/use-direction'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import { localizedName } from '@/lib/localize'

import type { ProductListItem } from '../api'
import { StockBadge } from './stock-badge'

const column = createDataTableColumnHelper<ProductListItem>()

interface ProductColumnOptions {
  canDelete: boolean
  onToggleActive: (product: ProductListItem) => void
  onDelete: (product: ProductListItem) => void
}

/** Column definitions for the products table. Memoized: TanStack Table needs stable columns. */
export function useProductColumns({ canDelete, onToggleActive, onDelete }: ProductColumnOptions) {
  const { t } = useTranslation()
  const { language } = useDirection()

  return useMemo(
    () =>
      column.columns([
        column.display({
          id: 'image',
          header: () => <span className="sr-only">{t('products.columns.image')}</span>,
          cell: ({ row }) =>
            row.original.image_url ? (
              <img
                src={row.original.image_url}
                alt=""
                loading="lazy"
                className="size-10 rounded-md border object-cover"
              />
            ) : (
              <div className="flex size-10 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                <ImageIcon className="size-4" aria-hidden="true" />
                <span className="sr-only">{t('products.image.none')}</span>
              </div>
            ),
        }),
        column.accessor((row) => localizedName(row, language), {
          id: 'name',
          header: () => t('products.columns.name'),
          cell: ({ row }) => (
            <div className="min-w-40">
              <Link
                to={`/products/${row.original.id}`}
                className="font-medium hover:underline focus-visible:underline"
              >
                {localizedName(row.original, language)}
              </Link>
              <p className="text-xs text-muted-foreground" dir="ltr">
                <bdi>{row.original.sku}</bdi>
              </p>
            </div>
          ),
        }),
        column.display({
          id: 'category',
          header: () => t('products.columns.category'),
          cell: ({ row }) =>
            row.original.category ? localizedName(row.original.category, language) : '—',
        }),
        column.accessor('price', {
          header: () => t('products.columns.price'),
          cell: ({ row }) => {
            const { price, compare_at_price: compareAt } = row.original
            const onSale = compareAt !== null && compareAt > price
            return (
              <div className="flex flex-col tabular-nums">
                <span>
                  {onSale && <span className="sr-only">{t('products.salePrice')}: </span>}
                  {formatCurrency(price, language)}
                </span>
                {onSale && (
                  <s className="text-xs text-muted-foreground">
                    <span className="sr-only">{t('products.originalPrice')}: </span>
                    {formatCurrency(compareAt, language)}
                  </s>
                )}
              </div>
            )
          },
        }),
        column.accessor('stock', {
          header: () => t('products.columns.stock'),
          cell: ({ row }) => (
            <div className="flex flex-col items-start gap-1">
              <span className="tabular-nums">{formatNumber(row.original.stock, language)}</span>
              <StockBadge level={row.original.stock_level} />
            </div>
          ),
        }),
        column.display({
          id: 'status',
          header: () => t('products.columns.status'),
          cell: ({ row }) =>
            row.original.is_active ? (
              <Badge variant="default">{t('products.status.active')}</Badge>
            ) : (
              <Badge variant="outline">{t('products.status.inactive')}</Badge>
            ),
        }),
        column.accessor('updated_at', {
          header: () => t('products.columns.updated'),
          cell: ({ row }) => (
            <span className="whitespace-nowrap text-muted-foreground">
              {formatDate(row.original.updated_at, language)}
            </span>
          ),
        }),
        column.display({
          id: 'actions',
          header: () => <span className="sr-only">{t('common.actions')}</span>,
          cell: ({ row }) => {
            const product = row.original
            const name = localizedName(product, language)
            return (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('common.rowActions', { name })}
                  >
                    <MoreHorizontalIcon aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link to={`/products/${product.id}`}>
                      <PencilIcon aria-hidden="true" />
                      {t('common.edit')}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onToggleActive(product)}>
                    {product.is_active ? (
                      <EyeOffIcon aria-hidden="true" />
                    ) : (
                      <EyeIcon aria-hidden="true" />
                    )}
                    {t(product.is_active ? 'common.deactivate' : 'common.activate')}
                  </DropdownMenuItem>
                  {canDelete && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onSelect={() => onDelete(product)}>
                        <Trash2Icon aria-hidden="true" />
                        {t('common.delete')}
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )
          },
        }),
      ]),
    [t, language, canDelete, onToggleActive, onDelete],
  )
}
