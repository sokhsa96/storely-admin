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
    /** Overview widget; under `products` so product changes refresh it. */
    lowStock: () => [...queryKeys.products.all, 'low-stock'] as const,
  },
  orders: {
    all: ['orders'] as const,
    lists: () => [...queryKeys.orders.all, 'list'] as const,
    list: (params: object) => [...queryKeys.orders.lists(), params] as const,
    statusCounts: (filters: object) => [...queryKeys.orders.all, 'status-counts', filters] as const,
    detail: (id: string) => [...queryKeys.orders.all, 'detail', id] as const,
    pendingCount: () => [...queryKeys.orders.all, 'pending-count'] as const,
    /** Overview widget; under `orders` so order changes refresh it. */
    recent: () => [...queryKeys.orders.all, 'recent'] as const,
  },
  team: {
    all: ['team'] as const,
    list: () => [...queryKeys.team.all, 'list'] as const,
  },
  /** Range-based analytics. Order changes invalidate these too. */
  overview: {
    all: ['overview'] as const,
    stats: (range: object) => [...queryKeys.overview.all, 'stats', range] as const,
    sales: (range: object) => [...queryKeys.overview.all, 'sales', range] as const,
    newCustomers: (range: object) => [...queryKeys.overview.all, 'new-customers', range] as const,
    byStatus: (range: object) => [...queryKeys.overview.all, 'by-status', range] as const,
    topProducts: (range: object) => [...queryKeys.overview.all, 'top-products', range] as const,
  },
  customers: {
    all: ['customers'] as const,
    lists: () => [...queryKeys.customers.all, 'list'] as const,
    list: (params: object) => [...queryKeys.customers.lists(), params] as const,
    cities: () => [...queryKeys.customers.all, 'cities'] as const,
    detail: (id: string) => [...queryKeys.customers.all, 'detail', id] as const,
    orders: (id: string, params: object) =>
      [...queryKeys.customers.all, 'orders', id, params] as const,
  },
} as const
