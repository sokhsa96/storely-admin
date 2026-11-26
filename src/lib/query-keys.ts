/**
 * Query key factory. Every query key in the app comes from here, so
 * invalidation is predictable: `queryKeys.orders.all` invalidates every
 * orders list, detail and count at once.
 */
export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    profile: (userId: string) => [...queryKeys.auth.all, 'profile', userId] as const,
  },
  orders: {
    all: ['orders'] as const,
    pendingCount: () => [...queryKeys.orders.all, 'pending-count'] as const,
  },
} as const
