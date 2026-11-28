import { Suspense, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router'

import { FullPageLoader } from '@/components/shared/full-page-loader'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { useFocusOnNavigate } from '@/hooks/use-focus-on-navigate'
import { useUiStore } from '@/stores/ui-store'

import { AppHeader } from './app-header'
import { AppSidebar } from './app-sidebar'
import { useBreadcrumbs } from './use-breadcrumbs'

/** Keeps the browser tab title in sync with the current page and language. */
function useDocumentTitle() {
  const { t } = useTranslation()
  const crumbs = useBreadcrumbs()
  const current = crumbs.at(-1)?.label

  useEffect(() => {
    document.title = current ? `${t(current)} · ${t('app.name')}` : t('app.name')
  }, [current, t])
}

/** Layout for every signed-in page: skip link, sidebar, header and the page outlet. */
export function AppShell() {
  const { t } = useTranslation()
  const sidebarOpen = useUiStore((state) => state.sidebarOpen)
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen)
  useDocumentTitle()
  const mainRef = useFocusOnNavigate<HTMLElement>()

  return (
    <SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen}>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {t('header.skipToContent')}
      </a>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <AppHeader />
        <main
          ref={mainRef}
          id="main-content"
          tabIndex={-1}
          className="flex min-w-0 flex-1 flex-col p-4 outline-none md:p-6"
        >
          <Suspense fallback={<FullPageLoader className="min-h-0 flex-1" />}>
            <Outlet />
          </Suspense>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
