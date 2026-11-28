import { LogOutIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSignOut } from '@/features/auth/queries'
import { toAppError } from '@/lib/errors'
import type { Profile } from '@/types'

/** Email and role are read-only here: email comes from Auth, roles are changed on the Team page. */
export function AccountCard({ profile }: { profile: Profile }) {
  const { t } = useTranslation()
  const signOut = useSignOut()

  // Signing out unmounts this page (RequireAuth redirects to /login), so
  // mutateAsync + then instead of mutate callbacks, which skip after unmount.
  const handleSignOut = () => {
    signOut
      .mutateAsync()
      .then(() => toast.success(t('auth.loggedOut')))
      .catch((error: unknown) => toast.error(t(toAppError(error).messageKey)))
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('settings.account.title')}</h2>
        </CardTitle>
        <CardDescription>{t('settings.account.description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">{t('settings.account.email')}</dt>
            <dd className="text-sm break-all">
              <bdi dir="ltr">{profile.email}</bdi>
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">{t('settings.account.role')}</dt>
            <dd>
              <Badge variant={profile.role === 'admin' ? 'default' : 'secondary'}>
                {t(`roles.${profile.role}`)}
              </Badge>
            </dd>
          </div>
        </dl>
        <Button variant="outline" onClick={handleSignOut} disabled={signOut.isPending}>
          <LogOutIcon className="rtl:rotate-180" aria-hidden="true" />
          {t('header.logout')}
        </Button>
      </CardContent>
    </Card>
  )
}
