import { QueryClient } from '@tanstack/react-query'

import { AppError } from './errors'

/** Errors that won't succeed on retry: permissions, validation, not found, conflicts. */
function isPermanentError(error: unknown) {
  return error instanceof AppError && error.kind !== 'network' && error.kind !== 'unknown'
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        retry: (failureCount, error) => !isPermanentError(error) && failureCount < 2,
      },
      mutations: {
        retry: false,
      },
    },
  })
}
