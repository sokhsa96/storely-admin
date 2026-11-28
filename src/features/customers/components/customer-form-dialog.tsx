import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircleIcon, Loader2Icon } from 'lucide-react'
import { useId } from 'react'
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

import type { CustomerDetail } from '../api'
import { useCustomerCities, useUpdateCustomer } from '../queries'
import { customerSchema, type CustomerFormInput, type CustomerFormValues } from '../schema'

type EditableCustomer = Pick<CustomerDetail, 'id' | 'full_name' | 'email' | 'phone' | 'city'>

interface CustomerFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  customer: EditableCustomer
}

export function CustomerFormDialog({ open, onOpenChange, customer }: CustomerFormDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('customers.edit.title')}</DialogTitle>
          <DialogDescription>{t('customers.edit.description')}</DialogDescription>
        </DialogHeader>
        {/* Content unmounts on close, so the form always starts from the saved values. */}
        <CustomerForm customer={customer} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function CustomerForm({ customer, onDone }: { customer: EditableCustomer; onDone: () => void }) {
  const { t } = useTranslation()
  const save = useUpdateCustomer()
  const cities = useCustomerCities()
  const citiesListId = useId()

  const form = useForm<CustomerFormInput, unknown, CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      full_name: customer.full_name,
      phone: customer.phone ?? '',
      city: customer.city ?? '',
    },
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: customer.id, values })
      toast.success(t('customers.edit.saved'))
      onDone()
    } catch {
      // Shown in the alert below.
    }
  })

  const saveError = save.error ? toAppError(save.error) : null
  const isSaving = isSubmitting || save.isPending

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate>
      <FieldGroup>
        {saveError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{t(saveError.messageKey)}</span>
          </div>
        )}
        <FormField label={t('customers.fields.name')} error={errors.full_name?.message} required>
          {(control) => <Input {...control} autoComplete="off" {...form.register('full_name')} />}
        </FormField>
        <FormField label={t('customers.fields.email')} description={t('customers.edit.emailHint')}>
          {(control) => <Input {...control} value={customer.email} dir="ltr" readOnly disabled />}
        </FormField>
        <FormField label={t('customers.fields.phone')} error={errors.phone?.message}>
          {(control) => (
            <Input
              {...control}
              type="tel"
              dir="ltr"
              inputMode="tel"
              autoComplete="off"
              placeholder="+966 5x xxx xxxx"
              {...form.register('phone')}
            />
          )}
        </FormField>
        <FormField label={t('customers.fields.city')} error={errors.city?.message}>
          {(control) => (
            <>
              {/* Free text with suggestions: existing cities, or a new one. */}
              <Input
                {...control}
                list={citiesListId}
                autoComplete="off"
                {...form.register('city')}
              />
              <datalist id={citiesListId}>
                {cities.data?.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </>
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
