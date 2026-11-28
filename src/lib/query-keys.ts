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
  categories: {
    all: ['categories'] as const,
    list: () => [...queryKeys.categories.all, 'list'] as const,
  },
  products: {
    all: ['products'] as const,
    lists: () => [...queryKeys.products.all, 'list'] as const,
    list: (params: object) => [...queryKeys.products.lists(), params] as const,
    detail: (id: string) => [...queryKeys.products.all, 'detail', id] as const,
  },
  orders: {
    all: ['orders'] as const,
    lists: () => [...queryKeys.orders.all, 'list'] as const,
    list: (params: object) => [...queryKeys.orders.lists(), params] as const,
    statusCounts: (filters: object) => [...queryKeys.orders.all, 'status-counts', filters] as const,
    detail: (id: string) => [...queryKeys.orders.all, 'detail', id] as const,
    pendingCount: () => [...queryKeys.orders.all, 'pending-count'] as const,
  },
} as const
