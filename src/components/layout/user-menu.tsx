import { LogOutIcon, SettingsIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { UserAvatar } from '@/components/shared/user-avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useCurrentProfile, useSignOut } from '@/features/auth/queries'
import { toAppError } from '@/lib/errors'

export function UserMenu() {
  const { t } = useTranslation()
  const { data: profile } = useCurrentProfile()
  const signOut = useSignOut()

  if (!profile) return null

  // Signing out unmounts this menu right away: RequireAuth sees the session
  // disappear and redirects to /login. So no navigate() here, and mutateAsync
  // instead of mutate(…, { onSuccess }), whose callbacks are skipped after unmount.
  const handleSignOut = () => {
    signOut
      .mutateAsync()
      .then(() => toast.success(t('auth.loggedOut')))
      .catch((error: unknown) => toast.error(t(toAppError(error).messageKey)))
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/*
          sr-only text instead of aria-label: the (hidden) initials are the
          visible content, and an aria-label would override it (WCAG 2.5.3).
        */}
        <Button variant="ghost" size="icon" className="rounded-full">
          <UserAvatar user={profile} />
          <span className="sr-only">{t('header.userMenu')}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="space-y-1 font-normal">
          <p className="truncate text-sm font-medium text-foreground">
            {profile.full_name || profile.email}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {/* LTR for the address itself, but aligned with the name in RTL. */}
            <bdi dir="ltr">{profile.email}</bdi>
          </p>
          <Badge variant={profile.role === 'admin' ? 'default' : 'secondary'}>
            {t(`roles.${profile.role}`)}
          </Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/settings">
            <SettingsIcon aria-hidden="true" />
            {t('header.settings')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleSignOut} disabled={signOut.isPending}>
          <LogOutIcon aria-hidden="true" />
          {t('header.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
