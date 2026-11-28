import { useTranslation } from 'react-i18next'

import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'

import { Breadcrumbs } from './breadcrumbs'
import { LanguageToggle } from './language-toggle'
import { ThemeToggle } from './theme-toggle'
import { UserMenu } from './user-menu'

export function AppHeader() {
  const { t } = useTranslation()

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-backdrop-filter:bg-background/80 print:hidden">
      <SidebarTrigger className="-ms-1" aria-label={t('header.toggleSidebar')} />
      <Separator orientation="vertical" className="me-2 data-[orientation=vertical]:h-4" />
      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>
      <div className="flex items-center gap-1">
        <LanguageToggle />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  )
}
