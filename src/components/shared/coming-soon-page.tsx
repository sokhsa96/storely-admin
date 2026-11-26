import { ConstructionIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from './empty-state'
import { PageHeader } from './page-header'

interface ComingSoonPageProps {
  titleKey: string
  descriptionKey: string
  phase: number
}

/** Temporary page body for features built in later phases. */
export function ComingSoonPage({ titleKey, descriptionKey, phase }: ComingSoonPageProps) {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader title={t(titleKey)} description={t(descriptionKey)} />
      <EmptyState
        icon={ConstructionIcon}
        title={t('states.emptyTitle')}
        description={t('common.comingInPhase', { phase })}
      />
    </>
  )
}
