import type { Session } from '@supabase/supabase-js'
import { vi } from 'vitest'

import * as authApi from '@/features/auth/api'
import type { AppRole, Profile } from '@/types'

export const TEST_PROFILES: Record<AppRole, Profile> = {
  admin: {
    id: 'user-admin',
    email: 'admin@storely.demo',
    full_name: 'Sohaib Khaled',
    avatar_url: null,
    role: 'admin',
  },
  staff: {
    id: 'user-staff',
    email: 'staff@storely.demo',
    full_name: 'Noura Al-Harbi',
    avatar_url: null,
    role: 'staff',
  },
}

/** Makes the mocked auth api report a signed-in user with `role`. */
export function mockSignedIn(role: AppRole) {
  const profile = TEST_PROFILES[role]
  // Only the fields our code reads; the rest of Session is irrelevant here.
  const session = { user: { id: profile.id, email: profile.email } } as Session

  vi.mocked(authApi.getSession).mockResolvedValue(session)
  vi.mocked(authApi.getProfile).mockResolvedValue(profile)
  return { session, profile }
}
