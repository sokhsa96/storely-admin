import { screen, waitFor, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import * as ordersApi from '@/features/orders/api'
import { AppError } from '@/lib/errors'
import { queryKeys } from '@/lib/query-keys'
import { mockSignedIn } from '@/test/auth'
import { expectNoAxeViolations } from '@/test/axe'
import { renderWithProviders } from '@/test/utils'
import type { AppRole, OrderStatus } from '@/types'

import { OrderDetailsPage } from './order-details-page'

vi.mock('@/features/orders/api', () => ({
  getPendingOrdersCount: vi.fn(() => Promise.resolve(0)),
  getOrder: vi.fn(),
  updateOrderStatus: vi.fn(),
  deleteOrder: vi.fn(),
}))

function makeOrder(status: OrderStatus): ordersApi.OrderDetail {
  return {
    id: 'o1',
    order_number: 10042,
    status,
    subtotal: 835,
    shipping_fee: 0,
    total: 835,
    shipping_city: 'Riyadh',
    shipping_address: '779 King Abdulaziz Rd',
    notes: null,
    created_at: '2026-11-25T09:00:00Z',
    updated_at: '2026-11-25T09:00:00Z',
    customer: {
      id: 'c1',
      full_name: 'Layan Al-Shehri',
      email: 'layan@example.com',
      phone: '+966530050776',
      city: 'Riyadh',
    },
    items: [
      {
        id: 'i1',
        product_id: 'p1',
        product_name_en: 'Oud Al Layl',
        product_name_ar: 'عود الليل',
        unit_price: 690,
        quantity: 1,
        line_total: 690,
        image_url: null,
      },
      {
        id: 'i2',
        product_id: 'p2',
        product_name_en: 'Citrus Splash',
        product_name_ar: 'رذاذ الحمضيات',
        unit_price: 72.5,
        quantity: 2,
        line_total: 145,
        image_url: null,
      },
    ],
    history: [
      {
        id: 'h1',
        from_status: null,
        to_status: 'pending',
        created_at: '2026-11-25T09:00:00Z',
        actor: null,
      },
    ],
  }
}

function setup(status: OrderStatus, role: AppRole = 'staff', configure?: () => void) {
  const { profile } = mockSignedIn(role)
  vi.mocked(ordersApi.getOrder).mockResolvedValue(makeOrder(status))
  vi.mocked(ordersApi.updateOrderStatus).mockResolvedValue()
  configure?.()
  const utils = renderWithProviders(
    <Routes>
      <Route path="/orders/:id" element={<OrderDetailsPage />} />
      <Route path="/orders" element={<p>Orders list</p>} />
    </Routes>,
    { route: '/orders/o1' },
  )
  const waitForProfile = () =>
    waitFor(() =>
      expect(utils.queryClient.getQueryData(queryKeys.auth.profile(profile.id))).toBeDefined(),
    )
  return { ...utils, waitForProfile }
}

describe('OrderDetailsPage', () => {
  it('shows items, totals, customer, shipping and the timeline', async () => {
    setup('pending')

    expect(await screen.findByRole('heading', { name: 'Order #10042' })).toBeInTheDocument()
    const items = screen.getByRole('table', { name: 'Items' })
    expect(within(items).getByRole('link', { name: 'Oud Al Layl' })).toHaveAttribute(
      'href',
      '/products/p1',
    )
    expect(within(items).getByText(/72\.50/)).toBeInTheDocument()
    expect(screen.getByText('Free')).toBeInTheDocument()
    expect(screen.getByText('Layan Al-Shehri')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /View customer/ })).toHaveAttribute(
      'href',
      '/customers/c1',
    )
    expect(screen.getByText('779 King Abdulaziz Rd')).toBeInTheDocument()
    expect(screen.getByText('Order placed')).toBeInTheDocument()
    expect(screen.getByText(/by the store/)).toBeInTheDocument()
  })

  it('moves the order to the next status', async () => {
    const { user } = setup('processing')

    await user.click(await screen.findByRole('button', { name: 'Mark as shipped' }))

    expect(vi.mocked(ordersApi.updateOrderStatus)).toHaveBeenCalledWith(
      { id: 'o1', from: 'processing', to: 'shipped' },
      expect.anything(),
    )
    expect(await screen.findByText('Order #10042 is now Shipped.')).toBeInTheDocument()
  })

  it('cancels only after confirming, explaining that stock is restored', async () => {
    const { user } = setup('pending')

    await user.click(await screen.findByRole('button', { name: 'Cancel order' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Cancel order #10042?' })
    expect(within(dialog).getByText(/go back into stock/)).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Keep order' }))
    expect(vi.mocked(ordersApi.updateOrderStatus)).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Cancel order' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancel order' }),
    )
    await waitFor(() =>
      expect(vi.mocked(ordersApi.updateOrderStatus)).toHaveBeenCalledWith(
        { id: 'o1', from: 'pending', to: 'cancelled' },
        expect.anything(),
      ),
    )
    expect(await screen.findByText(/was cancelled and its items are back in stock/)).toBeVisible()
  })

  it('offers only valid transitions', async () => {
    setup('shipped')
    expect(await screen.findByRole('button', { name: 'Mark as delivered' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Start processing/ })).not.toBeInTheDocument()
  })

  it('offers no status actions on finished orders', async () => {
    setup('delivered')
    await screen.findByRole('heading', { name: 'Order #10042' })
    expect(screen.queryByRole('button', { name: /^Mark as|Start processing/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancel order' })).toBeNull()
  })

  it('shows the database error when a change is rejected', async () => {
    const { user } = setup('pending')
    vi.mocked(ordersApi.updateOrderStatus).mockRejectedValue(
      new AppError('conflict', 'orders.errors.stale'),
    )

    await user.click(await screen.findByRole('button', { name: 'Start processing' }))
    expect(await screen.findByText(/just updated by someone else/)).toBeInTheDocument()
  })

  it('lets admins delete, but not staff', async () => {
    const staff = setup('delivered', 'staff')
    await staff.waitForProfile()
    await staff.user.click(await screen.findByRole('button', { name: 'More actions' }))
    expect(await screen.findByRole('menuitem', { name: 'Print invoice' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Delete order' })).not.toBeInTheDocument()
    staff.unmount()

    const admin = setup('delivered', 'admin')
    vi.mocked(ordersApi.deleteOrder).mockResolvedValue()
    await admin.waitForProfile()
    await admin.user.click(await screen.findByRole('button', { name: 'More actions' }))
    await admin.user.click(await screen.findByRole('menuitem', { name: 'Delete order' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete order #10042?' })
    await admin.user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(admin.router.state.location.pathname).toBe('/orders'))
    expect(vi.mocked(ordersApi.deleteOrder).mock.calls[0]?.[0]).toBe('o1')
  })

  it('shows "not found" for a missing order', async () => {
    setup('pending', 'staff', () =>
      vi.mocked(ordersApi.getOrder).mockRejectedValue(new AppError('not-found', 'errors.notFound')),
    )

    expect(await screen.findByText('Order not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Orders' })).toHaveAttribute('href', '/orders')
  })

  it('has no detectable accessibility problems', async () => {
    const { container } = setup('pending', 'admin')
    await screen.findByRole('heading', { name: 'Order #10042' })
    await expectNoAxeViolations(container)
  })
})
