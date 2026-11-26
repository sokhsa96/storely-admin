import { ShieldXIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'

export function ForbiddenPage() {
  const { t } = useTranslation()

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <ShieldXIcon className="size-12 text-muted-foreground" aria-hidden="true" />
      <div className="space-y-2">
        <p className="text-sm font-semibold text-primary">403</p>
        <h1 className="text-2xl font-semibold">{t('pages.forbidden.title')}</h1>
        <p className="max-w-md text-muted-foreground">{t('pages.forbidden.description')}</p>
      </div>
      <Button asChild>
        <Link to="/">{t('common.goHome')}</Link>
      </Button>
    </section>
  )
}
