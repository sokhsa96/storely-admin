import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { usePermissions } from '@/hooks/use-permissions'
import { toAppError } from '@/lib/errors'

import type { CustomerDetail } from '../api'
import { useDeleteCustomer } from '../queries'
import { CustomerFormDialog } from './customer-form-dialog'

/** Edit (everyone) and delete (admins, and only customers without orders). */
export function CustomerActions({ customer }: { customer: CustomerDetail }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { can } = usePermissions()
  const deleteCustomer = useDeleteCustomer()
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  // Orders reference customers with `on delete restrict`: deleting would fail anyway.
  const hasOrders = customer.orders_count > 0

  const onDelete = () => {
    deleteCustomer.mutate(customer.id, {
      onSuccess: () => {
        setConfirmingDelete(false)
        toast.success(t('customers.deleted', { name: customer.full_name }))
        void navigate('/customers', { replace: true })
      },
      onError: (error) => {
        setConfirmingDelete(false)
        toast.error(t(toAppError(error).messageKey))
      },
    })
  }

  return (
    <>
      <Button variant="outline" onClick={() => setEditing(true)}>
        <PencilIcon aria-hidden="true" />
        {t('customers.edit.button')}
      </Button>

      {can('customers.delete') &&
        (hasOrders ? (
          <Tooltip>
            <TooltipTrigger asChild>
              {/*
                aria-disabled instead of disabled: a disabled button can't be
                focused or hovered, so nobody could read why it's off.
              */}
              <Button
                variant="outline"
                aria-disabled="true"
                className="cursor-not-allowed opacity-50"
                onClick={(event) => event.preventDefault()}
              >
                <Trash2Icon aria-hidden="true" />
                {t('common.delete')}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t('customers.deleteBlocked')}</TooltipContent>
          </Tooltip>
        ) : (
          <Button variant="outline" onClick={() => setConfirmingDelete(true)}>
            <Trash2Icon aria-hidden="true" />
            {t('common.delete')}
          </Button>
        ))}

      <CustomerFormDialog open={editing} onOpenChange={setEditing} customer={customer} />

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        destructive
        title={t('customers.deleteDialog.title', { name: customer.full_name })}
        description={t('customers.deleteDialog.description')}
        confirmLabel={t('common.delete')}
        isPending={deleteCustomer.isPending}
        onConfirm={onDelete}
      />
    </>
  )
}
