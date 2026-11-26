import { MoreHorizontalIcon, PencilIcon, PlusIcon, ShapesIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { usePermissions } from '@/hooks/use-permissions'
import { toAppError } from '@/lib/errors'
import { formatNumber } from '@/lib/format'
import { localizedName } from '@/lib/localize'

import type { Category, CategoryWithCount } from './api'
import { CategoryFormDialog } from './components/category-form-dialog'
import { useCategories, useDeleteCategory } from './queries'

type DialogState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; category: Category }

export function CategoriesPage() {
  const { t } = useTranslation()
  const { language } = useDirection()
  const { can } = usePermissions()
  const canManage = can('categories.manage')

  const categories = useCategories()
  const deleteCategory = useDeleteCategory()
  const [dialog, setDialog] = useState<DialogState>({ mode: 'closed' })
  // The target stays set while the dialog animates closed, so its title doesn't flicker.
  const [toDelete, setToDelete] = useState<CategoryWithCount | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const requestDelete = (category: CategoryWithCount) => {
    // Checked here for a friendly message; the database enforces it too.
    if (category.productCount > 0) {
      toast.error(
        t('categories.deleteBlocked', {
          name: localizedName(category, language),
          count: category.productCount,
          formattedCount: formatNumber(category.productCount, language),
        }),
      )
      return
    }
    setToDelete(category)
    setDeleteOpen(true)
  }

  const confirmDelete = () => {
    if (!toDelete) return
    deleteCategory.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success(t('categories.deleted'))
        setDeleteOpen(false)
      },
      onError: (error) => {
        toast.error(t(toAppError(error).messageKey))
        setDeleteOpen(false)
      },
    })
  }

  const columnCount = canManage ? 5 : 4

  return (
    <>
      <PageHeader
        title={t('nav.categories')}
        description={t(canManage ? 'pages.categories.description' : 'categories.readOnly')}
        actions={
          canManage && (
            <Button onClick={() => setDialog({ mode: 'create' })}>
              <PlusIcon aria-hidden="true" />
              {t('categories.add')}
            </Button>
          )
        }
      />

      {categories.isError ? (
        <ErrorState error={categories.error} onRetry={() => void categories.refetch()} />
      ) : categories.data?.length === 0 ? (
        <EmptyState
          icon={ShapesIcon}
          title={t('categories.empty.title')}
          description={t('categories.empty.description')}
          action={
            canManage && (
              <Button onClick={() => setDialog({ mode: 'create' })}>
                <PlusIcon aria-hidden="true" />
                {t('categories.add')}
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card" aria-busy={categories.isPending}>
          <Table aria-label={t('nav.categories')}>
            <TableHeader>
              <TableRow>
                <TableHead>{t('categories.nameEn')}</TableHead>
                <TableHead>{t('categories.nameAr')}</TableHead>
                <TableHead>{t('categories.slug')}</TableHead>
                <TableHead className="text-end">{t('categories.productCount')}</TableHead>
                {canManage && (
                  <TableHead className="w-12">
                    <span className="sr-only">{t('common.actions')}</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.isPending
                ? Array.from({ length: 5 }, (_, row) => (
                    <TableRow key={row} data-testid="skeleton-row">
                      {Array.from({ length: columnCount }, (_, cell) => (
                        <TableCell key={cell}>
                          <Skeleton className="h-5 w-full max-w-32" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : categories.data.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell className="font-medium" lang="en" dir="ltr">
                        {category.name_en}
                      </TableCell>
                      <TableCell lang="ar" dir="rtl">
                        {category.name_ar}
                      </TableCell>
                      <TableCell>
                        <code className="rounded bg-muted px-1.5 py-0.5 text-xs" dir="ltr">
                          {category.slug}
                        </code>
                      </TableCell>
                      <TableCell className="text-end tabular-nums">
                        {formatNumber(category.productCount, language)}
                      </TableCell>
                      {canManage && (
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={t('common.rowActions', {
                                  name: localizedName(category, language),
                                })}
                              >
                                <MoreHorizontalIcon aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onSelect={() => setDialog({ mode: 'edit', category })}
                              >
                                <PencilIcon aria-hidden="true" />
                                {t('common.edit')}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                variant="destructive"
                                onSelect={() => requestDelete(category)}
                              >
                                <Trash2Icon aria-hidden="true" />
                                {t('common.delete')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </div>
      )}

      {canManage && (
        <CategoryFormDialog
          open={dialog.mode !== 'closed'}
          onOpenChange={(open) => {
            if (!open) setDialog({ mode: 'closed' })
          }}
          category={dialog.mode === 'edit' ? dialog.category : undefined}
        />
      )}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t('categories.deleteTitle', {
          name: toDelete ? localizedName(toDelete, language) : '',
        })}
        description={t('categories.deleteDescription')}
        confirmLabel={t('common.delete')}
        destructive
        isPending={deleteCategory.isPending}
        onConfirm={confirmDelete}
      />
    </>
  )
}
