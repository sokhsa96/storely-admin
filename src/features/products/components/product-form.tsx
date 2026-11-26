import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircleIcon, Loader2Icon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { FormField } from '@/components/shared/form-field'
import { UnsavedChangesDialog } from '@/components/shared/unsaved-changes-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import type { Category } from '@/features/categories/api'
import { useDirection } from '@/hooks/use-direction'
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard'
import { toAppError } from '@/lib/errors'
import { localizedName, sortByLocalizedName } from '@/lib/localize'

import type { Product } from '../api'
import { useSaveProduct } from '../queries'
import {
  EMPTY_PRODUCT_FORM,
  productSchema,
  productToFormInput,
  type ProductFormInput,
  type ProductFormValues,
} from '../schema'
import { ProductImageField } from './product-image-field'

interface ProductFormProps {
  /** Omit to create a new product. */
  product?: Product
  categories: readonly Category[]
  onSaved: (product: Product) => void
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-base font-semibold">{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <FieldGroup>{children}</FieldGroup>
      </CardContent>
    </Card>
  )
}

/**
 * Create / edit form. Owns the save mutation so it can map a duplicate SKU
 * to a field error and keep the unsaved-changes guard in sync.
 */
export function ProductForm({ product, categories, onSaved }: ProductFormProps) {
  const { t } = useTranslation()
  const { language } = useDirection()
  const save = useSaveProduct()

  const form = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: product ? productToFormInput(product) : EMPTY_PRODUCT_FORM,
  })
  const { errors, isDirty, isSubmitting } = form.formState
  const { blocker, allowNavigation } = useUnsavedChangesGuard(isDirty && !isSubmitting)

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({
        id: product?.id,
        values,
        previousImageUrl: product?.image_url ?? null,
      })
      form.reset(productToFormInput(saved))
      // Creating leaves the page right away, before the reset re-renders.
      if (!product) allowNavigation()
      toast.success(t(product ? 'products.updated' : 'products.created'))
      onSaved(saved)
    } catch (error) {
      const appError = toAppError(error)
      if (appError.messageKey === 'products.validation.skuTaken') {
        form.setError('sku', { message: appError.messageKey }, { shouldFocus: true })
      }
    }
  })

  const saveError = save.error ? toAppError(save.error) : null
  const showSaveError = saveError && saveError.messageKey !== 'products.validation.skuTaken'
  const isSaving = isSubmitting || save.isPending

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className="space-y-6">
      {showSaveError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{t(saveError.messageKey)}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title={t('products.sections.details')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={t('products.fields.nameEn')}
                error={errors.name_en?.message}
                required
              >
                {(control) => (
                  <Input {...control} dir="ltr" lang="en" {...form.register('name_en')} />
                )}
              </FormField>
              <FormField
                label={t('products.fields.nameAr')}
                error={errors.name_ar?.message}
                required
              >
                {(control) => (
                  <Input {...control} dir="rtl" lang="ar" {...form.register('name_ar')} />
                )}
              </FormField>
            </div>
            <FormField
              label={t('products.fields.sku')}
              error={errors.sku?.message}
              description={t('products.fields.skuHint')}
              required
            >
              {(control) => (
                <Input
                  {...control}
                  dir="ltr"
                  autoComplete="off"
                  spellCheck={false}
                  className="uppercase"
                  {...form.register('sku')}
                />
              )}
            </FormField>
            <FormField
              label={t('products.fields.descriptionEn')}
              error={errors.description_en?.message}
            >
              {(control) => (
                <Textarea
                  {...control}
                  dir="ltr"
                  lang="en"
                  rows={4}
                  {...form.register('description_en')}
                />
              )}
            </FormField>
            <FormField
              label={t('products.fields.descriptionAr')}
              error={errors.description_ar?.message}
            >
              {(control) => (
                <Textarea
                  {...control}
                  dir="rtl"
                  lang="ar"
                  rows={4}
                  {...form.register('description_ar')}
                />
              )}
            </FormField>
          </Section>

          <Section title={t('products.sections.pricing')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('products.fields.price')} error={errors.price?.message} required>
                {(control) => (
                  <Input {...control} inputMode="decimal" dir="ltr" {...form.register('price')} />
                )}
              </FormField>
              <FormField
                label={t('products.fields.compareAtPrice')}
                error={errors.compare_at_price?.message}
                description={t('products.fields.compareAtHint')}
              >
                {(control) => (
                  <Input
                    {...control}
                    inputMode="decimal"
                    dir="ltr"
                    {...form.register('compare_at_price')}
                  />
                )}
              </FormField>
            </div>
          </Section>

          <Section title={t('products.sections.inventory')}>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label={t('products.fields.stock')} error={errors.stock?.message} required>
                {(control) => (
                  <Input {...control} inputMode="numeric" dir="ltr" {...form.register('stock')} />
                )}
              </FormField>
              <FormField
                label={t('products.fields.lowStockThreshold')}
                error={errors.low_stock_threshold?.message}
                description={t('products.fields.lowStockHint')}
                required
              >
                {(control) => (
                  <Input
                    {...control}
                    inputMode="numeric"
                    dir="ltr"
                    {...form.register('low_stock_threshold')}
                  />
                )}
              </FormField>
              <FormField label={t('products.fields.sizeMl')} error={errors.size_ml?.message}>
                {(control) => (
                  <Input {...control} inputMode="numeric" dir="ltr" {...form.register('size_ml')} />
                )}
              </FormField>
            </div>
          </Section>
        </div>

        <div className="space-y-6">
          <Section title={t('products.sections.image')}>
            <Controller
              control={form.control}
              name="image"
              render={({ field, fieldState }) => (
                <ProductImageField
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message ?? errors.image?.file?.message}
                  isUploading={isSaving && Boolean(field.value.file)}
                  disabled={isSaving}
                />
              )}
            />
          </Section>

          <Section title={t('products.sections.organization')}>
            <Controller
              control={form.control}
              name="category_id"
              render={({ field }) => (
                <FormField
                  label={t('products.fields.category')}
                  error={errors.category_id?.message}
                  required
                >
                  {(control) => (
                    <Select value={field.value} onValueChange={field.onChange} name={field.name}>
                      <SelectTrigger
                        {...control}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        className="w-full"
                      >
                        <SelectValue placeholder={t('products.fields.categoryPlaceholder')} />
                      </SelectTrigger>
                      <SelectContent>
                        {sortByLocalizedName(categories, language).map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {localizedName(category, language)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </FormField>
              )}
            />
            <Controller
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <label htmlFor="product-is-active" className="text-sm font-medium">
                      {t('products.fields.isActive')}
                    </label>
                    <p id="product-is-active-hint" className="text-sm text-muted-foreground">
                      {t('products.fields.isActiveHint')}
                    </p>
                  </div>
                  <Switch
                    id="product-is-active"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    onBlur={field.onBlur}
                    aria-describedby="product-is-active-hint"
                  />
                </div>
              )}
            />
          </Section>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" asChild>
          <Link to="/products">{t('common.cancel')}</Link>
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2Icon className="animate-spin" aria-hidden="true" />}
          {t(isSaving ? 'common.saving' : 'common.save')}
        </Button>
      </div>

      <UnsavedChangesDialog blocker={blocker} />
    </form>
  )
}
