import { createBrowserRouter } from 'react-router'

import { FullPageLoader } from '@/components/shared/full-page-loader'
import { RequireAuth } from '@/features/auth/require-auth'
import { RequireRole } from '@/features/auth/require-role'

import { RouteErrorPage } from './error-boundary'
import { NotFoundPage } from './pages/not-found-page'

/** Route metadata read by the breadcrumbs and the document title. */
export interface RouteHandle {
  /** i18n key, e.g. `nav.products`. */
  crumb?: string
}

/**
 * Every page is lazy-loaded so each route ships in its own chunk.
 * `lazy` resolves to `{ Component }`, React Router's route-module shape.
 */
export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    // Shown while the first lazy route loads.
    hydrateFallbackElement: <FullPageLoader />,
    children: [
      {
        path: '/login',
        lazy: async () => ({ Component: (await import('@/features/auth/login-page')).LoginPage }),
      },
      {
        element: <RequireAuth />,
        children: [
          {
            path: '/',
            lazy: async () => ({
              Component: (await import('@/components/layout/app-shell')).AppShell,
            }),
            children: [
              {
                index: true,
                handle: { crumb: 'nav.overview' } satisfies RouteHandle,
                lazy: async () => ({
                  Component: (await import('@/features/overview/overview-page')).OverviewPage,
                }),
              },
              {
                path: 'products',
                handle: { crumb: 'nav.products' } satisfies RouteHandle,
                children: [
                  {
                    index: true,
                    lazy: async () => ({
                      Component: (await import('@/features/products/products-page')).ProductsPage,
                    }),
                  },
                  {
                    path: 'new',
                    handle: { crumb: 'products.newTitle' } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (await import('@/features/products/product-form-page'))
                        .ProductFormPage,
                    }),
                  },
                  {
                    path: ':id',
                    handle: { crumb: 'products.editTitle' } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (await import('@/features/products/product-form-page'))
                        .ProductFormPage,
                    }),
                  },
                ],
              },
              {
                path: 'categories',
                handle: { crumb: 'nav.categories' } satisfies RouteHandle,
                lazy: async () => ({
                  Component: (await import('@/features/categories/categories-page')).CategoriesPage,
                }),
              },
              {
                path: 'orders',
                handle: { crumb: 'nav.orders' } satisfies RouteHandle,
                children: [
                  {
                    index: true,
                    lazy: async () => ({
                      Component: (await import('@/features/orders/orders-page')).OrdersPage,
                    }),
                  },
                  {
                    path: ':id',
                    handle: { crumb: 'orders.details.crumb' } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (await import('@/features/orders/order-details-page'))
                        .OrderDetailsPage,
                    }),
                  },
                ],
              },
              {
                path: 'customers',
                handle: { crumb: 'nav.customers' } satisfies RouteHandle,
                children: [
                  {
                    index: true,
                    lazy: async () => ({
                      Component: (await import('@/features/customers/customers-page'))
                        .CustomersPage,
                    }),
                  },
                  {
                    path: ':id',
                    handle: { crumb: 'customers.details.crumb' } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (await import('@/features/customers/customer-details-page'))
                        .CustomerDetailsPage,
                    }),
                  },
                ],
              },
              {
                path: 'team',
                handle: { crumb: 'nav.team' } satisfies RouteHandle,
                element: <RequireRole role="admin" />,
                children: [
                  {
                    index: true,
                    lazy: async () => ({
                      Component: (await import('@/features/team/team-page')).TeamPage,
                    }),
                  },
                ],
              },
              {
                path: 'settings',
                handle: { crumb: 'nav.settings' } satisfies RouteHandle,
                lazy: async () => ({
                  Component: (await import('@/features/settings/settings-page')).SettingsPage,
                }),
              },
              {
                path: '*',
                // Static: the error boundary already bundles it, so lazy-loading gains nothing.
                Component: NotFoundPage,
              },
            ],
          },
        ],
      },
    ],
  },
])
