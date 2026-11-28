import { ShieldIcon, ShieldOffIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { toAppError } from '@/lib/errors'

import type { TeamMember } from '../api'
import { useUpdateMemberRole } from '../queries'

interface RoleActionProps {
  member: TeamMember
  isSelf: boolean
  /** The only admin can't be demoted (the database blocks it too). */
  isLastAdmin: boolean
}

/** "Make admin" / "Make staff", confirmed in a dialog. */
export function RoleAction({ member, isSelf, isLastAdmin }: RoleActionProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const update = useUpdateMemberRole()
  const [open, setOpen] = useState(false)
  // Frozen when the dialog opens: the refetched role lands during the close
  // animation, and the dialog text shouldn't flip to the opposite action.
  const [dialogRole, setDialogRole] = useState<TeamMember['role']>('admin')

  const nextRole = member.role === 'admin' ? 'staff' : 'admin'
  const name = member.full_name || member.email
  const Icon = nextRole === 'admin' ? ShieldIcon : ShieldOffIcon
  const label = t(`team.makeRole.${nextRole}`)
  const accessibleLabel = t(`team.makeRoleFor.${nextRole}`, { name })

  if (isLastAdmin) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {/*
            aria-disabled instead of disabled: a disabled button can't be
            focused or hovered, so nobody could read why it's off.
          */}
          <Button
            variant="outline"
            size="sm"
            aria-disabled="true"
            aria-label={accessibleLabel}
            className="cursor-not-allowed opacity-50"
            onClick={(event) => event.preventDefault()}
          >
            <Icon aria-hidden="true" />
            {label}
          </Button>
        </TooltipTrigger>
        <TooltipContent className="max-w-60">{t('team.lastAdmin')}</TooltipContent>
      </Tooltip>
    )
  }

  const confirm = () => {
    const role = dialogRole
    update.mutate(
      { id: member.id, role },
      {
        onSuccess: () => {
          setOpen(false)
          toast.success(t(`team.changed.${role}`, { name }))
          // Without the admin role this page shows "forbidden": go somewhere useful instead.
          if (isSelf && role === 'staff') void navigate('/', { replace: true })
        },
        onError: (error) => {
          setOpen(false)
          toast.error(t(toAppError(error).messageKey))
        },
      },
    )
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setDialogRole(nextRole)
          setOpen(true)
        }}
        aria-label={accessibleLabel}
      >
        <Icon aria-hidden="true" />
        {label}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        destructive={dialogRole === 'staff'}
        title={t(`team.confirm.${dialogRole}.title`, { name })}
        description={
          isSelf && dialogRole === 'staff'
            ? t('team.confirm.staff.self')
            : t(`team.confirm.${dialogRole}.description`)
        }
        confirmLabel={t(`team.makeRole.${dialogRole}`)}
        isPending={update.isPending}
        onConfirm={confirm}
      />
    </>
  )
}
