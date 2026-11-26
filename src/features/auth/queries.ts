import { useMutation, useQuery } from '@tanstack/react-query'

import { queryKeys } from '@/lib/query-keys'

import { getProfile, signIn, signOut } from './api'
import { useAuth } from './auth-provider'

/** The signed-in user's profile (name, role…). Disabled while signed out. */
export function useCurrentProfile() {
  const { session } = useAuth()
  const userId = session?.user.id

  return useQuery({
    queryKey: queryKeys.auth.profile(userId ?? 'anonymous'),
    queryFn: () => getProfile(userId ?? ''),
    enabled: Boolean(userId),
    staleTime: 5 * 60_000,
  })
}

export function useSignIn() {
  return useMutation({ mutationFn: signIn })
}

export function useSignOut() {
  return useMutation({ mutationFn: signOut })
}
