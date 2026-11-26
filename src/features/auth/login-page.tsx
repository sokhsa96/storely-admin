import { useTranslation } from 'react-i18next'
import { Navigate, useSearchParams } from 'react-router'

import { LanguageToggle } from '@/components/layout/language-toggle'
import { Logo } from '@/components/layout/logo'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { FullPageLoader } from '@/components/shared/full-page-loader'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

import { useAuth } from './auth-provider'
import { LoginForm } from './components/login-form'
import { getSafeRedirect } from './redirect'

export function LoginPage() {
  const { t } = useTranslation()
  const { status } = useAuth()
  const [searchParams] = useSearchParams()
  const redirectTo = getSafeRedirect(searchParams.get('redirect'))

  if (status === 'loading') return <FullPageLoader label={t('auth.loadingSession')} />
  if (status === 'authenticated') return <Navigate to={redirectTo} replace />

  return (
    <div className="flex min-h-svh flex-col bg-muted/40">
      <header className="flex items-center justify-between gap-2 p-4">
        <Logo />
        <div className="flex items-center gap-1">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      <main id="main-content" className="flex flex-1 items-center justify-center px-4 pb-12">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>
              <h1 className="text-xl font-semibold">{t('auth.title')}</h1>
            </CardTitle>
            <CardDescription>{t('auth.subtitle')}</CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
