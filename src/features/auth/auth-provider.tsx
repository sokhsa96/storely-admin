import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import { getSession, onAuthStateChange } from './api'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

interface AuthContextValue {
  status: AuthStatus
  session: Session | null
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * Holds the Supabase session (client auth state, not server data) and keeps it
 * current through onAuthStateChange. When the user signs out, the query cache
 * is cleared so no data from the previous user stays in memory.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthContextValue>({ status: 'loading', session: null })

  useEffect(() => {
    let active = true

    getSession()
      .then((session) => {
        if (active) setState({ status: session ? 'authenticated' : 'unauthenticated', session })
      })
      .catch(() => {
        if (active) setState({ status: 'unauthenticated', session: null })
      })

    const unsubscribe = onAuthStateChange((session) => {
      if (!active) return
      setState({ status: session ? 'authenticated' : 'unauthenticated', session })
      if (!session) queryClient.clear()
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [queryClient])

  return <AuthContext value={state}>{children}</AuthContext>
}

// eslint-disable-next-line react-refresh/only-export-components -- hook belongs with its provider
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
