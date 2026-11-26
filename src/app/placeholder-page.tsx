import { useTranslation } from 'react-i18next'

import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** Temporary landing page for Phase 0. Replaced by the router and app shell in Phase 2. */
export function PlaceholderPage() {
  const { t } = useTranslation()

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            <h1 className="text-2xl font-semibold text-primary">{t('app.name')}</h1>
          </CardTitle>
          <CardDescription>
            <p>{t('app.tagline')}</p>
            <p className="mt-2">{t('app.comingSoon')}</p>
          </CardDescription>
        </CardHeader>
      </Card>
    </main>
  )
}
