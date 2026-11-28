import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import * as categoriesApi from '@/features/categories/api'
import * as productsApi from '@/features/products/api'
import { queryKeys } from '@/lib/query-keys'
import { mockSignedIn } from '@/test/auth'
import { expectNoAxeViolations } from '@/test/axe'
import { renderWithProviders } from '@/test/utils'

import { ProductsPage } from './products-page'

vi.mock('@/features/products/api', () => ({
  listProducts: vi.fn(),
  setProductsActive: vi.fn(),
  deleteProducts: vi.fn(),
}))
vi.mock('@/features/categories/api', () => ({ listCategories: vi.fn() }))

const ROW: productsApi.ProductListItem = {
  id: 'p1',
  sku: 'STR-OUD-001',
  name_en: 'Royal Oud',
  name_ar: 'عود ملكي',
  price: 450,
  compare_at_price: 520,
  stock: 3,
  low_stock_threshold: 5,
  stock_level: 'low',
  is_active: true,
  image_url: null,
  updated_at: '2026-11-20T10:00:00Z',
  category: { id: 'c1', name_en: 'Oud', name_ar: 'عود' },
}

function setup(role: 'admin' | 'staff', route = '/products') {
  const { profile } = mockSignedIn(role)
  vi.mocked(categoriesApi.listCategories).mockResolvedValue([])
  vi.mocked(productsApi.listProducts).mockResolvedValue({ rows: [ROW], count: 1 })
  const utils = renderWithProviders(<ProductsPage />, { route })
  // In the app, RequireAuth renders pages only after the profile (role) has
  // loaded. Tests that depend on the role wait for the same thing.
  const waitForProfile = () =>
    waitFor(() =>
      expect(utils.queryClient.getQueryData(queryKeys.auth.profile(profile.id))).toBeDefined(),
    )
  return { ...utils, waitForProfile }
}

describe('ProductsPage', () => {
  it('lists products with price, sale price and stock level', async () => {
    setup('staff')

    const row = (await screen.findByRole('link', { name: 'Royal Oud' })).closest('tr')
    if (!row) throw new Error('row missing')
    expect(within(row).getByText('STR-OUD-001')).toBeInTheDocument()
    expect(within(row).getByText('Low stock')).toBeInTheDocument()
    expect(within(row).getByText(/Original price/)).toBeInTheDocument()
    expect(screen.getByText('1 result')).toBeInTheDocument()
  })

  it('reads filters from the URL and writes the debounced search back', async () => {
    const { user, router } = setup('staff', '/products?stock=low&sort=price.asc')
    await screen.findByRole('link', { name: 'Royal Oud' })

    expect(vi.mocked(productsApi.listProducts).mock.calls[0]?.[0]).toMatchObject({
      stock: 'low',
      sort: { column: 'price', desc: false },
    })

    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'oud')
    await waitFor(() => expect(router.state.location.search).toContain('q=oud'))
    expect(router.state.location.search).toContain('stock=low')
    await waitFor(() =>
      expect(vi.mocked(productsApi.listProducts)).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'oud', page: 1 }),
      ),
    )
  })

  it('hides Delete from staff', async () => {
    const { user, waitForProfile } = setup('staff')
    await screen.findByRole('link', { name: 'Royal Oud' })
    await waitForProfile()

    await user.click(screen.getByRole('button', { name: 'Actions for Royal Oud' }))
    expect(screen.getByRole('menuitem', { name: 'Deactivate' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).not.toBeInTheDocument()
  })

  it('lets admins bulk-delete selected products after confirming', async () => {
    vi.mocked(productsApi.deleteProducts).mockResolvedValue()
    const { user, waitForProfile } = setup('admin')

    await screen.findByRole('link', { name: 'Royal Oud' })
    await waitForProfile()
    await user.click(screen.getByRole('checkbox', { name: 'Select Royal Oud' }))
    const bar = screen.getByRole('region', { name: '1 selected' })
    await user.click(within(bar).getByRole('button', { name: 'Delete' }))

    const dialog = await screen.findByRole('alertdialog', { name: 'Delete “Royal Oud”?' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    expect(await screen.findByText('Product deleted.')).toBeInTheDocument()
    expect(vi.mocked(productsApi.deleteProducts).mock.calls[0]?.[0]).toEqual(['p1'])
  })

  it('shows a filtered empty state with Clear filters', async () => {
    mockSignedIn('staff')
    vi.mocked(categoriesApi.listCategories).mockResolvedValue([])
    vi.mocked(productsApi.listProducts).mockResolvedValue({ rows: [], count: 0 })
    const { user, router } = renderWithProviders(<ProductsPage />, {
      route: '/products?status=inactive',
    })

    expect(await screen.findByText('No products match your filters')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Clear filters' }).at(-1) as HTMLElement)
    await waitFor(() => expect(router.state.location.search).toBe(''))
  })

  it('has no detectable accessibility problems', async () => {
    const { container } = setup('admin')
    await screen.findByRole('link', { name: 'Royal Oud' })
    await expectNoAxeViolations(container)
  })
})
