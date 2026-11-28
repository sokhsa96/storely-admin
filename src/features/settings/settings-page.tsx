import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/shared/error-state'
import { PageHeader } from '@/components/shared/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { useCurrentProfile } from '@/features/auth/queries'

import { AccountCard } from './components/account-card'
import { PreferencesCard } from './components/preferences-card'
import { ProfileCard } from './components/profile-card'

export function SettingsPage() {
  const { t } = useTranslation()
  const profile = useCurrentProfile()

  return (
    <>
      <PageHeader title={t('nav.settings')} description={t('pages.settings.description')} />

      <div className="max-w-3xl space-y-6">
        {profile.isPending ? (
          <>
            <span className="sr-only" role="status">
              {t('common.loading')}
            </span>
            <Skeleton aria-hidden="true" className="h-72 w-full" />
          </>
        ) : profile.isError ? (
          <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
        ) : (
          <ProfileCard profile={profile.data} />
        )}

        {/* Device preferences work even if the profile fails to load. */}
        <PreferencesCard />

        {profile.data && <AccountCard profile={profile.data} />}
      </div>
    </>
  )
}
