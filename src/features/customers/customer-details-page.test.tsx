import { screen, waitFor, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import * as customersApi from '@/features/customers/api'
import { AppError } from '@/lib/errors'
import { queryKeys } from '@/lib/query-keys'
import { mockSignedIn } from '@/test/auth'
import { renderWithProviders } from '@/test/utils'
import type { AppRole } from '@/types'

import { CustomerDetailsPage } from './customer-details-page'

vi.mock('@/features/orders/api', () => ({
  getPendingOrdersCount: vi.fn(() => Promise.resolve(0)),
}))

vi.mock('@/features/customers/api', () => ({
  getCustomer: vi.fn(),
  listCustomerOrders: vi.fn(),
  listCustomerCities: vi.fn(() => Promise.resolve(['Jeddah', 'Riyadh'])),
  updateCustomer: vi.fn(),
  deleteCustomer: vi.fn(),
}))

const CUSTOMER: customersApi.CustomerDetail = {
  id: 'c1',
  full_name: 'Layan Al-Shehri',
  email: 'layan@example.com',
  phone: '+966530050776',
  city: 'Riyadh',
  created_at: '2026-06-01T09:00:00Z',
  orders_count: 3,
  total_spent: 1670,
  avg_order_value: 835,
  first_order_at: '2026-06-02T09:00:00Z',
  last_order_at: '2026-11-25T09:00:00Z',
}

const ORDER: customersApi.CustomerOrder = {
  id: 'o1',
  order_number: 10042,
  status: 'delivered',
  total: 835,
  created_at: '2026-11-25T09:00:00Z',
  itemCount: 2,
}

function setup(
  role: AppRole = 'staff',
  customer: Partial<customersApi.CustomerDetail> = {},
  configure?: () => void,
) {
  const { profile } = mockSignedIn(role)
  vi.mocked(customersApi.getCustomer).mockResolvedValue({ ...CUSTOMER, ...customer })
  vi.mocked(customersApi.listCustomerOrders).mockResolvedValue({ rows: [ORDER], count: 1 })
  vi.mocked(customersApi.updateCustomer).mockResolvedValue()
  vi.mocked(customersApi.deleteCustomer).mockResolvedValue()
  configure?.()
  const utils = renderWithProviders(
    <Routes>
      <Route path="/customers/:id" element={<CustomerDetailsPage />} />
      <Route path="/customers" element={<p>Customers list</p>} />
    </Routes>,
    { route: '/customers/c1' },
  )
  const waitForProfile = () =>
    waitFor(() =>
      expect(utils.queryClient.getQueryData(queryKeys.auth.profile(profile.id))).toBeDefined(),
    )
  return { ...utils, waitForProfile }
}

describe('CustomerDetailsPage', () => {
  it('shows stats, contact details and the order history', async () => {
    setup()

    expect(await screen.findByRole('heading', { name: 'Layan Al-Shehri' })).toBeInTheDocument()
    const stat = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling
    expect(stat('Total orders')).toHaveTextContent('3')
    expect(stat('Total spent')).toHaveTextContent(/1,670\.00/)
    expect(stat('Average order')).toHaveTextContent(/835\.00/)
    expect(screen.getByRole('link', { name: 'layan@example.com' })).toHaveAttribute(
      'href',
      'mailto:layan@example.com',
    )

    const history = await screen.findByRole('table', { name: 'Order history' })
    expect(within(history).getByRole('link', { name: '#10042' })).toHaveAttribute(
      'href',
      '/orders/o1',
    )
    expect(within(history).getByText('Delivered')).toBeInTheDocument()
    expect(vi.mocked(customersApi.listCustomerOrders)).toHaveBeenCalledWith('c1', {
      page: 1,
      pageSize: 10,
    })
  })

  it('edits the profile with validation', async () => {
    const { user } = setup()

    await user.click(await screen.findByRole('button', { name: 'Edit profile' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit customer' })
    expect(within(dialog).getByLabelText('Email')).toBeDisabled()

    const phone = within(dialog).getByLabelText('Phone')
    await user.clear(phone)
    await user.type(phone, 'call me')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(await within(dialog).findByText(/Enter a valid phone number/)).toBeInTheDocument()
    expect(vi.mocked(customersApi.updateCustomer)).not.toHaveBeenCalled()

    await user.clear(phone)
    await user.type(phone, '+966 55 111 2222')
    const city = within(dialog).getByLabelText('City')
    await user.clear(city)
    await user.type(city, 'Jeddah')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(vi.mocked(customersApi.updateCustomer).mock.calls[0]?.[0]).toEqual({
        id: 'c1',
        values: { full_name: 'Layan Al-Shehri', phone: '+966 55 111 2222', city: 'Jeddah' },
      }),
    )
    expect(await screen.findByText('Customer updated.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('hides delete from staff', async () => {
    const { waitForProfile } = setup('staff', { orders_count: 0 })
    await waitForProfile()
    await screen.findByRole('heading', { name: 'Layan Al-Shehri' })
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  })

  it('blocks deleting a customer who has orders', async () => {
    const { user, waitForProfile } = setup('admin')
    await waitForProfile()

    const remove = await screen.findByRole('button', { name: 'Delete' })
    expect(remove).toHaveAttribute('aria-disabled', 'true')
    await user.click(remove)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('lets admins delete a customer without orders', async () => {
    const { user, router, waitForProfile } = setup('admin', {
      orders_count: 0,
      first_order_at: null,
      last_order_at: null,
    })
    await waitForProfile()

    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete Layan Al-Shehri?' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/customers'))
    expect(vi.mocked(customersApi.deleteCustomer).mock.calls[0]?.[0]).toBe('c1')
  })

  it('shows "not found" for a missing customer', async () => {
    setup('staff', {}, () =>
      vi
        .mocked(customersApi.getCustomer)
        .mockRejectedValue(new AppError('not-found', 'errors.notFound')),
    )

    expect(await screen.findByText('Customer not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Customers' })).toHaveAttribute(
      'href',
      '/customers',
    )
  })
})
