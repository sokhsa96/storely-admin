import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, type RenderOptions } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement, ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/features/auth/auth-provider'

import { i18n } from '@/i18n'

interface ProviderOptions extends Omit<RenderOptions, 'wrapper'> {
  /** Initial URL for the in-memory router, e.g. `/products?page=2`. */
  route?: string
  queryClient?: QueryClient
}

/** A fresh client per test, with retries off so error states show immediately. */
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  })
}

/**
 * Renders `ui` inside the providers the app uses: TanStack Query, i18n,
 * tooltips, toasts, auth (backed by the mocked auth api) and an in-memory *data*
 * router (so `useBlocker` works). `ui` is mounted on a catch-all route, so it
 * can contain its own `<Routes>`. Use the returned `router` to check the URL.
 */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', queryClient = createTestQueryClient(), ...options }: ProviderOptions = {},
) {
  const router = createMemoryRouter([{ path: '*', element: ui }], { initialEntries: [route] })

  function Providers({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <I18nextProvider i18n={i18n}>
          <TooltipProvider>
            <AuthProvider>{children}</AuthProvider>
            <Toaster />
          </TooltipProvider>
        </I18nextProvider>
      </QueryClientProvider>
    )
  }

  return {
    user: userEvent.setup(),
    queryClient,
    router,
    ...render(<RouterProvider router={router} />, { wrapper: Providers, ...options }),
  }
}
