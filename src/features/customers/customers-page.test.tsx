import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import * as customersApi from '@/features/customers/api'
import { mockSignedIn } from '@/test/auth'
import { renderWithProviders } from '@/test/utils'

import { CustomersPage } from './customers-page'

vi.mock('@/features/orders/api', () => ({
  getPendingOrdersCount: vi.fn(() => Promise.resolve(0)),
}))

vi.mock('@/features/customers/api', () => ({
  listCustomers: vi.fn(),
  listCustomerCities: vi.fn(),
}))

const ROW: customersApi.CustomerListItem = {
  id: 'c1',
  full_name: 'Reem Al-Anazi',
  email: 'reem@example.com',
  phone: '+966530050776',
  city: 'Jeddah',
  orders_count: 7,
  total_spent: 4210.5,
  last_order_at: '2026-11-25T09:00:00Z',
}

function setup(route = '/customers', configure?: () => void) {
  mockSignedIn('staff')
  vi.mocked(customersApi.listCustomers).mockResolvedValue({ rows: [ROW], count: 1 })
  vi.mocked(customersApi.listCustomerCities).mockResolvedValue(['Dammam', 'Jeddah', 'Riyadh'])
  configure?.()
  return renderWithProviders(<CustomersPage />, { route })
}

describe('CustomersPage', () => {
  it('lists customers with contact details, orders and total spent', async () => {
    setup()

    const link = await screen.findByRole('link', { name: 'Reem Al-Anazi' })
    expect(link).toHaveAttribute('href', '/customers/c1')
    const row = link.closest('tr')
    if (!row) throw new Error('row missing')
    expect(within(row).getByText('reem@example.com')).toBeInTheDocument()
    expect(within(row).getByText('+966530050776')).toBeInTheDocument()
    expect(within(row).getByText('Jeddah')).toBeInTheDocument()
    expect(within(row).getByText('7')).toBeInTheDocument()
    expect(within(row).getByText(/4,210\.50/)).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'View Reem Al-Anazi' })).toBeInTheDocument()
  })

  it('sorts by total spent by default and on the server when a header is clicked', async () => {
    const { user, router } = setup()
    await screen.findByRole('link', { name: 'Reem Al-Anazi' })
    expect(vi.mocked(customersApi.listCustomers).mock.calls[0]?.[0]).toMatchObject({
      sort: { column: 'total_spent', desc: true },
    })

    await user.click(screen.getByRole('button', { name: /Orders/ }))
    await waitFor(() => expect(router.state.location.search).toContain('sort=orders_count'))
    await waitFor(() =>
      expect(vi.mocked(customersApi.listCustomers)).toHaveBeenLastCalledWith(
        expect.objectContaining({ sort: expect.objectContaining({ column: 'orders_count' }) }),
      ),
    )
  })

  it('filters by city and writes the debounced search to the URL', async () => {
    const { user, router } = setup('/customers?city=Jeddah')
    await screen.findByRole('link', { name: 'Reem Al-Anazi' })
    expect(vi.mocked(customersApi.listCustomers).mock.calls[0]?.[0]).toMatchObject({
      city: 'Jeddah',
    })
    expect(screen.getByRole('combobox', { name: 'City' })).toHaveTextContent('Jeddah')

    await user.type(screen.getByRole('searchbox', { name: 'Search customers' }), '0530')
    await waitFor(() => expect(router.state.location.search).toContain('q=0530'))
    expect(router.state.location.search).toContain('city=Jeddah')
  })

  it('offers to clear filters when nothing matches', async () => {
    const { user, router } = setup('/customers?q=nobody', () =>
      vi.mocked(customersApi.listCustomers).mockResolvedValue({ rows: [], count: 0 }),
    )

    expect(await screen.findByText('No matching customers')).toBeInTheDocument()
    const clear = screen.getAllByRole('button', { name: 'Clear filters' }).at(-1)
    if (!clear) throw new Error('clear button missing')
    await user.click(clear)
    await waitFor(() => expect(router.state.location.search).toBe(''))
  })

  it('shows an error with a retry button', async () => {
    const { user } = setup('/customers', () =>
      vi.mocked(customersApi.listCustomers).mockRejectedValue(new Error('boom')),
    )

    const retry = await screen.findByRole('button', { name: 'Try again' })
    vi.mocked(customersApi.listCustomers).mockResolvedValue({ rows: [ROW], count: 1 })
    await user.click(retry)
    expect(await screen.findByRole('link', { name: 'Reem Al-Anazi' })).toBeInTheDocument()
  })
})
