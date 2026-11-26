import { RotateCwIcon, ServerCrashIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

/** Friendly fallback for unexpected render errors. Works outside the router too. */
export function CrashPage() {
  const { t } = useTranslation()

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-8 text-center">
      <ServerCrashIcon className="size-12 text-muted-foreground" aria-hidden="true" />
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{t('pages.crash.title')}</h1>
        <p className="max-w-md text-muted-foreground">{t('pages.crash.description')}</p>
      </div>
      <Button onClick={() => window.location.reload()}>
        <RotateCwIcon aria-hidden="true" />
        {t('pages.crash.reload')}
      </Button>
    </main>
  )
}
