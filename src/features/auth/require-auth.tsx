import { useTranslation } from 'react-i18next'
import { Navigate, Outlet, useLocation } from 'react-router'

import { ErrorState } from '@/components/shared/error-state'
import { FullPageLoader } from '@/components/shared/full-page-loader'

import { useAuth } from './auth-provider'
import { useCurrentProfile } from './queries'
import { buildLoginPath } from './redirect'

/**
 * Protects every route except /login. Signed-out users go to
 * /login?redirect=<where they were>. The profile (role) is loaded before
 * rendering so the shell can show or hide admin-only links without flicker.
 */
export function RequireAuth() {
  const { t } = useTranslation()
  const { status } = useAuth()
  const location = useLocation()
  const profile = useCurrentProfile()

  if (status === 'loading') return <FullPageLoader label={t('auth.loadingSession')} />

  if (status === 'unauthenticated') {
    return <Navigate to={buildLoginPath(location.pathname + location.search)} replace />
  }

  if (profile.isPending) return <FullPageLoader label={t('auth.loadingSession')} />

  if (profile.isError) {
    return (
      <div className="flex min-h-svh items-center justify-center p-4">
        <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
      </div>
    )
  }

  return <Outlet />
}
