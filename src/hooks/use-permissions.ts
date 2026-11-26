import { useCurrentProfile } from '@/features/auth/queries'
import type { AppRole } from '@/types'

/**
 * Mirrors the permission matrix (PRD §2.1) so the UI can hide actions a user
 * can't perform. The database (RLS) is the real enforcement; this is UX only.
 */
const PERMISSIONS = {
  'products.delete': ['admin'],
  'categories.manage': ['admin'],
  'orders.delete': ['admin'],
  'customers.delete': ['admin'],
  'team.view': ['admin'],
  'team.changeRole': ['admin'],
} as const satisfies Record<string, readonly AppRole[]>

export type Permission = keyof typeof PERMISSIONS

export function hasPermission(role: AppRole | undefined, permission: Permission): boolean {
  if (!role) return false
  return (PERMISSIONS[permission] as readonly AppRole[]).includes(role)
}

export function usePermissions() {
  const { data: profile } = useCurrentProfile()
  const role = profile?.role

  return {
    role,
    isAdmin: role === 'admin',
    can: (permission: Permission) => hasPermission(role, permission),
  }
}
