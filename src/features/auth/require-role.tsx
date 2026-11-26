import type { ReactNode } from 'react'
import { Outlet } from 'react-router'

import { ForbiddenPage } from '@/app/pages/forbidden-page'
import type { AppRole } from '@/types'

import { useCurrentProfile } from './queries'

interface RequireRoleProps {
  role: AppRole
  children?: ReactNode
}

/** Shows the 403 page when the signed-in user doesn't have `role`. Used inside RequireAuth. */
export function RequireRole({ role, children }: RequireRoleProps) {
  const { data: profile } = useCurrentProfile()

  if (profile?.role !== role) return <ForbiddenPage />

  return children ?? <Outlet />
}
