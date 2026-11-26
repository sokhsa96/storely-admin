import { SparklesIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

import { DEMO_ACCOUNTS } from '../schema'

interface DemoAccountsProps {
  onFill: (email: string, password: string) => void
}

/** "Try the demo" box with one-click Fill buttons for the two demo users (PRD §2.2). */
export function DemoAccounts({ onFill }: DemoAccountsProps) {
  const { t } = useTranslation()

  return (
    <section
      aria-labelledby="demo-accounts-title"
      className="space-y-3 rounded-lg border border-dashed border-primary/40 bg-accent/40 p-4"
    >
      <div className="space-y-1">
        <h2 id="demo-accounts-title" className="flex items-center gap-2 text-sm font-semibold">
          <SparklesIcon className="size-4 text-primary" aria-hidden="true" />
          {t('auth.demoTitle')}
        </h2>
        <p className="text-xs text-muted-foreground">{t('auth.demoDescription')}</p>
      </div>

      <ul className="space-y-2">
        {DEMO_ACCOUNTS.map((account) => (
          <li
            key={account.email}
            className="flex items-center justify-between gap-3 rounded-md bg-background p-2 ps-3"
          >
            <div className="min-w-0 space-y-0.5">
              <Badge variant={account.role === 'admin' ? 'default' : 'secondary'}>
                {t(`roles.${account.role}`)}
              </Badge>
              <p className="truncate text-sm" dir="ltr">
                {account.email}
              </p>
              <p className="text-xs text-muted-foreground" dir="ltr">
                {account.password}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onFill(account.email, account.password)}
              aria-label={t('auth.fillAccount', { role: t(`roles.${account.role}`) })}
            >
              {t('auth.fill')}
            </Button>
          </li>
        ))}
      </ul>

      <p className="text-xs text-muted-foreground">{t('auth.demoReset')}</p>
    </section>
  )
}
