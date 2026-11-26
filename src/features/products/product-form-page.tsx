import { PackageXIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'

import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useCategories } from '@/features/categories/queries'
import { toAppError } from '@/lib/errors'

import { ProductForm } from './components/product-form'
import { useProduct } from './queries'

function FormSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-3" aria-hidden="true" data-testid="form-skeleton">
      <div className="space-y-6 lg:col-span-2">
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
      <Skeleton className="h-96 w-full" />
    </div>
  )
}

/** `/products/new` and `/products/:id`. */
export function ProductFormPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = Boolean(id)

  const product = useProduct(id)
  const categories = useCategories()

  const title = t(isEdit ? 'products.editTitle' : 'products.newTitle')
  const header = (
    <PageHeader
      title={title}
      description={t(isEdit ? 'products.editDescription' : 'products.newDescription')}
    />
  )

  if ((isEdit && product.isPending) || categories.isPending) {
    return (
      <>
        {header}
        <span className="sr-only" role="status">
          {t('common.loading')}
        </span>
        <FormSkeleton />
      </>
    )
  }

  if (isEdit && product.isError && toAppError(product.error).kind === 'not-found') {
    return (
      <EmptyState
        icon={PackageXIcon}
        title={t('products.notFound.title')}
        description={t('products.notFound.description')}
        action={
          <Button asChild variant="outline">
            <Link to="/products">{t('common.backTo', { page: t('nav.products') })}</Link>
          </Button>
        }
      />
    )
  }

  const error = (isEdit && product.error) || categories.error
  if (error) {
    return (
      <>
        {header}
        <ErrorState
          error={error}
          onRetry={() => {
            if (product.isError) void product.refetch()
            if (categories.isError) void categories.refetch()
          }}
        />
      </>
    )
  }

  return (
    <>
      {header}
      <ProductForm
        // Remount when switching products so the form starts from the right values.
        key={product.data?.id ?? 'new'}
        product={isEdit ? product.data : undefined}
        categories={categories.data ?? []}
        onSaved={() => {
          if (!isEdit) void navigate('/products')
        }}
      />
    </>
  )
}
