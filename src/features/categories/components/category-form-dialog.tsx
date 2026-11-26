import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircleIcon, Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { FormField } from '@/components/shared/form-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toAppError } from '@/lib/errors'
import { slugify } from '@/lib/slug'

import type { Category } from '../api'
import { useSaveCategory } from '../queries'
import { categorySchema, type CategoryFormValues } from '../schema'

interface CategoryFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Omit to create. */
  category?: Category
}

export function CategoryFormDialog({ open, onOpenChange, category }: CategoryFormDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t(category ? 'categories.edit' : 'categories.newTitle')}</DialogTitle>
          <DialogDescription>{t('categories.dialogDescription')}</DialogDescription>
        </DialogHeader>
        {/* Content unmounts on close, so the form always starts fresh. */}
        <CategoryForm category={category} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function CategoryForm({ category, onDone }: { category?: Category; onDone: () => void }) {
  const { t } = useTranslation()
  const save = useSaveCategory()
  // New categories get a slug from the English name until the slug is edited by hand.
  const [slugEdited, setSlugEdited] = useState(Boolean(category))

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name_en: category?.name_en ?? '',
      name_ar: category?.name_ar ?? '',
      slug: category?.slug ?? '',
    },
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: category?.id, values })
      toast.success(t(category ? 'categories.updated' : 'categories.created'))
      onDone()
    } catch (error) {
      // `slug` is the only unique column on categories.
      if (toAppError(error).kind === 'conflict') {
        form.setError('slug', { message: 'categories.validation.slugTaken' }, { shouldFocus: true })
      }
    }
  })

  const saveError = save.error ? toAppError(save.error) : null
  const isSaving = isSubmitting || save.isPending

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate>
      <FieldGroup>
        {saveError && saveError.kind !== 'conflict' && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{t(saveError.messageKey)}</span>
          </div>
        )}
        <FormField label={t('categories.nameEn')} error={errors.name_en?.message} required>
          {(control) => (
            <Input
              {...control}
              dir="ltr"
              lang="en"
              {...form.register('name_en', {
                onChange: (event: { target: { value: string } }) => {
                  if (!slugEdited) form.setValue('slug', slugify(event.target.value))
                },
              })}
            />
          )}
        </FormField>
        <FormField label={t('categories.nameAr')} error={errors.name_ar?.message} required>
          {(control) => <Input {...control} dir="rtl" lang="ar" {...form.register('name_ar')} />}
        </FormField>
        <FormField
          label={t('categories.slug')}
          error={errors.slug?.message}
          description={t('categories.slugHint')}
          required
        >
          {(control) => (
            <Input
              {...control}
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              {...form.register('slug', { onChange: () => setSlugEdited(true) })}
            />
          )}
        </FormField>
      </FieldGroup>
      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone} disabled={isSaving}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2Icon className="animate-spin" aria-hidden="true" />}
          {t(isSaving ? 'common.saving' : 'common.save')}
        </Button>
      </DialogFooter>
    </form>
  )
}
