import { CircleXIcon, Loader2Icon, MoreHorizontalIcon, PrinterIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { usePermissions } from '@/hooks/use-permissions'
import { toAppError } from '@/lib/errors'
import { formatOrderNumber } from '@/lib/format'
import type { OrderStatus } from '@/types'

import type { OrderDetail } from '../api'
import { useDeleteOrder, useUpdateOrderStatus } from '../queries'
import { canCancel, getNextStatus } from '../status'

type DialogState = 'cancel' | 'delete' | null

/**
 * Header actions: the next valid status, cancel, print and (admins) delete.
 * Only transitions the status helper allows are offered; the database
 * enforces the same rules.
 */
export function OrderActions({
  order,
}: {
  order: Pick<OrderDetail, 'id' | 'order_number' | 'status'>
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { can } = usePermissions()
  const updateStatus = useUpdateOrderStatus()
  const deleteOrder = useDeleteOrder()
  const [dialog, setDialog] = useState<DialogState>(null)
  // Kept separately so the dialog's content doesn't change while it animates closed.
  const [lastDialog, setLastDialog] = useState<Exclude<DialogState, null>>('cancel')

  const number = formatOrderNumber(order.order_number)
  const next = getNextStatus(order.status)
  const cancellable = canCancel(order.status)
  const pendingTarget = updateStatus.isPending ? updateStatus.variables.to : null

  const openDialog = (kind: Exclude<DialogState, null>) => {
    setLastDialog(kind)
    setDialog(kind)
  }

  const changeStatus = (to: OrderStatus) => {
    updateStatus.mutate(
      { id: order.id, from: order.status, to },
      {
        onSuccess: () => {
          toast.success(
            to === 'cancelled'
              ? t('orders.cancelled', { number })
              : t('orders.statusChanged', { number, status: t(`orderStatus.${to}`) }),
          )
        },
        onError: (error) => toast.error(t(toAppError(error).messageKey)),
        onSettled: () => setDialog(null),
      },
    )
  }

  const confirmDelete = () => {
    deleteOrder.mutate(order.id, {
      onSuccess: () => {
        toast.success(t('orders.deleted', { number }))
        void navigate('/orders', { replace: true })
      },
      onError: (error) => {
        toast.error(t(toAppError(error).messageKey))
        setDialog(null)
      },
    })
  }

  return (
    <>
      {cancellable && (
        <Button
          variant="outline"
          className="text-destructive hover:text-destructive"
          disabled={updateStatus.isPending}
          onClick={() => openDialog('cancel')}
        >
          <CircleXIcon aria-hidden="true" />
          {t('orders.actions.cancel')}
        </Button>
      )}

      {next && (
        <Button disabled={updateStatus.isPending} onClick={() => changeStatus(next)}>
          {pendingTarget === next && <Loader2Icon className="animate-spin" aria-hidden="true" />}
          {t(`orders.actions.advance.${next}`)}
        </Button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label={t('orders.actions.more')}>
            <MoreHorizontalIcon aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => window.print()}>
            <PrinterIcon aria-hidden="true" />
            {t('orders.actions.print')}
          </DropdownMenuItem>
          {can('orders.delete') && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => openDialog('delete')}>
                <Trash2Icon aria-hidden="true" />
                {t('orders.actions.delete')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
        destructive
        {...(lastDialog === 'cancel'
          ? {
              title: t('orders.cancelDialog.title', { number }),
              description: t('orders.cancelDialog.description'),
              confirmLabel: t('orders.actions.cancel'),
              cancelLabel: t('orders.cancelDialog.keep'),
              isPending: updateStatus.isPending,
              onConfirm: () => changeStatus('cancelled'),
            }
          : {
              title: t('orders.deleteDialog.title', { number }),
              description: t('orders.deleteDialog.description'),
              confirmLabel: t('common.delete'),
              isPending: deleteOrder.isPending,
              onConfirm: confirmDelete,
            })}
      />
    </>
  )
}
