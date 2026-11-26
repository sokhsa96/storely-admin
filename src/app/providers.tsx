import { QueryClientProvider } from '@tanstack/react-query'
import { Direction } from 'radix-ui'
import { useState, type ReactNode } from 'react'

import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/features/auth/auth-provider'
import { useDirection } from '@/hooks/use-direction'
import { useDocumentPreferences } from '@/hooks/use-document-preferences'
import { createQueryClient } from '@/lib/query-client'

/**
 * App-wide providers. Radix's DirectionProvider makes menus, selects and
 * tooltips position and navigate correctly in RTL.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient)
  const { dir } = useDirection()
  useDocumentPreferences()

  return (
    <QueryClientProvider client={queryClient}>
      <Direction.Provider dir={dir}>
        <TooltipProvider delayDuration={300}>
          <AuthProvider>
            {children}
            <Toaster position="bottom-center" />
          </AuthProvider>
        </TooltipProvider>
      </Direction.Provider>
    </QueryClientProvider>
  )
}
