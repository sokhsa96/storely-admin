import { useTranslation } from 'react-i18next'
import { NavLink, useLocation } from 'react-router'

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { usePendingOrdersCount } from '@/features/orders/queries'
import { useDirection } from '@/hooks/use-direction'
import { usePermissions } from '@/hooks/use-permissions'
import { formatNumber } from '@/lib/format'

import { Logo } from './logo'
import { NAV_ITEMS } from './nav-items'

function isActivePath(pathname: string, to: string, end?: boolean) {
  return end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`)
}

/**
 * Main navigation. Sits on the right in Arabic and the left in English,
 * collapses to icons on desktop and becomes a drawer on mobile.
 */
export function AppSidebar() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { language, isRtl } = useDirection()
  const { can } = usePermissions()
  const { isMobile, setOpenMobile } = useSidebar()
  const pendingOrders = usePendingOrdersCount()
  const pendingCount = pendingOrders.data ?? 0

  const items = NAV_ITEMS.filter((item) => !item.permission || can(item.permission))

  return (
    <Sidebar side={isRtl ? 'right' : 'left'} collapsible="icon" mobileTitle={t('nav.label')}>
      {/* One nav landmark around the home link and the menu, so nothing in the sidebar sits outside a landmark. */}
      <nav aria-label={t('nav.label')} className="flex min-h-0 flex-1 flex-col">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild>
                <NavLink to="/" onClick={() => isMobile && setOpenMobile(false)}>
                  <Logo />
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map(({ to, label, icon: Icon, end }) => {
                  const isActive = isActivePath(pathname, to, end)
                  const showBadge = to === '/orders' && pendingCount > 0

                  return (
                    <SidebarMenuItem key={to}>
                      <SidebarMenuButton asChild isActive={isActive} tooltip={t(label)}>
                        <NavLink to={to} end={end} onClick={() => isMobile && setOpenMobile(false)}>
                          <Icon aria-hidden="true" />
                          <span>{t(label)}</span>
                          {showBadge && (
                            <span className="sr-only">
                              {', '}
                              {t('nav.pendingOrders', { count: pendingCount })}
                            </span>
                          )}
                        </NavLink>
                      </SidebarMenuButton>
                      {showBadge && (
                        <SidebarMenuBadge aria-hidden="true">
                          {formatNumber(pendingCount, language)}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </nav>

      <SidebarRail aria-label={t('header.toggleSidebar')} title={t('header.toggleSidebar')} />
    </Sidebar>
  )
}
