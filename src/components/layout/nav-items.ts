import {
  LayoutDashboardIcon,
  PackageIcon,
  SettingsIcon,
  ShapesIcon,
  ShoppingCartIcon,
  UsersIcon,
  UsersRoundIcon,
  type LucideIcon,
} from 'lucide-react'

import type { Permission } from '@/hooks/use-permissions'

export interface NavItem {
  to: string
  /** i18n key */
  label: string
  icon: LucideIcon
  /** Hidden unless the user has this permission. */
  permission?: Permission
  /** Exact match only (so "/" isn't active on every page). */
  end?: boolean
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'nav.overview', icon: LayoutDashboardIcon, end: true },
  { to: '/products', label: 'nav.products', icon: PackageIcon },
  { to: '/categories', label: 'nav.categories', icon: ShapesIcon },
  { to: '/orders', label: 'nav.orders', icon: ShoppingCartIcon },
  { to: '/customers', label: 'nav.customers', icon: UsersIcon },
  { to: '/team', label: 'nav.team', icon: UsersRoundIcon, permission: 'team.view' },
  { to: '/settings', label: 'nav.settings', icon: SettingsIcon },
]
