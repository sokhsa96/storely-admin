import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import * as ordersApi from '@/features/orders/api'
import { mockSignedIn } from '@/test/auth'
import { renderWithProviders } from '@/test/utils'

import { OrdersPage } from './orders-page'

vi.mock('@/features/orders/api', () => ({
  getPendingOrdersCount: vi.fn(() => Promise.resolve(0)),
  listOrders: vi.fn(),
  getOrderStatusCounts: vi.fn(),
}))

const ROW: ordersApi.OrderListItem = {
  id: 'o1',
  order_number: 10042,
  status: 'shipped',
  total: 1370,
  created_at: '2026-11-25T09:00:00Z',
  customer: { id: 'c1', full_name: 'Reem Al-Anazi', email: 'reem@example.com' },
  itemCount: 3,
}

const COUNTS: ordersApi.OrderStatusCounts = {
  all: 12,
  pending: 2,
  processing: 3,
  shipped: 4,
  delivered: 2,
  cancelled: 1,
}

function setup(route = '/orders', configure?: () => void) {
  mockSignedIn('staff')
  vi.mocked(ordersApi.listOrders).mockResolvedValue({ rows: [ROW], count: 1 })
  vi.mocked(ordersApi.getOrderStatusCounts).mockResolvedValue(COUNTS)
  configure?.()
  return renderWithProviders(<OrdersPage />, { route })
}

describe('OrdersPage', () => {
  it('lists orders with customer, items, total and status', async () => {
    setup()

    const link = await screen.findByRole('link', { name: '#10042' })
    expect(link).toHaveAttribute('href', '/orders/o1')
    const row = link.closest('tr')
    if (!row) throw new Error('row missing')
    expect(within(row).getByText('Reem Al-Anazi')).toBeInTheDocument()
    expect(within(row).getByText('3')).toBeInTheDocument()
    expect(within(row).getByText(/1,370\.00/)).toBeInTheDocument()
    expect(within(row).getByText('Shipped')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'View order #10042' })).toBeInTheDocument()
  })

  it('shows a count on every status tab and filters by the chosen tab', async () => {
    const { user, router } = setup()

    expect(await screen.findByRole('tab', { name: /^All\s*12$/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await user.click(screen.getByRole('tab', { name: /^Processing\s*3$/ }))

    await waitFor(() => expect(router.state.location.search).toBe('?status=processing'))
    await waitFor(() =>
      expect(vi.mocked(ordersApi.listOrders)).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'processing', page: 1 }),
      ),
    )
    // Tab counts follow search and dates, not the selected tab.
    expect(vi.mocked(ordersApi.getOrderStatusCounts)).toHaveBeenLastCalledWith({
      search: '',
      from: '',
      to: '',
    })
  })

  it('reads filters from the URL and writes the debounced search back', async () => {
    const { user, router } = setup('/orders?from=2026-11-01&to=2026-11-20&sort=total.desc')
    await screen.findByRole('link', { name: '#10042' })

    expect(vi.mocked(ordersApi.listOrders).mock.calls[0]?.[0]).toMatchObject({
      from: '2026-11-01',
      to: '2026-11-20',
      sort: { column: 'total', desc: true },
    })
    expect(screen.getByRole('button', { name: /^Order date: Nov 1/ })).toBeInTheDocument()

    await user.type(screen.getByRole('searchbox', { name: 'Search orders' }), 'reem')
    await waitFor(() => expect(router.state.location.search).toContain('q=reem'))
    expect(router.state.location.search).toContain('from=2026-11-01')
  })

  it('offers to clear filters when nothing matches', async () => {
    const { user, router } = setup('/orders?q=nobody&status=pending', () =>
      vi.mocked(ordersApi.listOrders).mockResolvedValue({ rows: [], count: 0 }),
    )

    expect(await screen.findByText('No matching orders')).toBeInTheDocument()
    const clear = screen.getAllByRole('button', { name: 'Clear filters' }).at(-1)
    if (!clear) throw new Error('clear button missing')
    await user.click(clear)
    await waitFor(() => expect(router.state.location.search).toBe(''))
  })

  it('shows an error with a retry button', async () => {
    const { user } = setup('/orders', () =>
      vi.mocked(ordersApi.listOrders).mockRejectedValue(new Error('boom')),
    )

    const retry = await screen.findByRole('button', { name: 'Try again' })
    vi.mocked(ordersApi.listOrders).mockResolvedValue({ rows: [ROW], count: 1 })
    await user.click(retry)
    expect(await screen.findByRole('link', { name: '#10042' })).toBeInTheDocument()
  })
})
