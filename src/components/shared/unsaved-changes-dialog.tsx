import { useTranslation } from 'react-i18next'
import type { Blocker } from 'react-router'

import { ConfirmDialog } from './confirm-dialog'

/** "Discard changes?" dialog driven by a React Router blocker. */
export function UnsavedChangesDialog({ blocker }: { blocker: Blocker }) {
  const { t } = useTranslation()

  return (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      onOpenChange={(open) => {
        if (!open) blocker.reset?.()
      }}
      title={t('unsavedChanges.title')}
      description={t('unsavedChanges.description')}
      confirmLabel={t('unsavedChanges.discard')}
      destructive
      onConfirm={() => blocker.proceed?.()}
    />
  )
}
