import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import * as overviewApi from '@/features/overview/api'
import { addDays, storeToday } from '@/lib/store-time'
import { mockSignedIn } from '@/test/auth'
import { expectNoAxeViolations } from '@/test/axe'
import { renderWithProviders } from '@/test/utils'

import { OverviewPage } from './overview-page'

vi.mock('@/features/overview/api', () => ({
  getDashboardStats: vi.fn(),
  getSalesByDay: vi.fn(),
  getNewCustomersByDay: vi.fn(),
  getOrdersByStatus: vi.fn(),
  getTopProducts: vi.fn(),
  getRecentOrders: vi.fn(),
  getLowStockProducts: vi.fn(),
}))

const STATS: overviewApi.DashboardStats = {
  revenue: 102137,
  order_count: 108,
  new_customers: 13,
  avg_order_value: 945.71,
  prev_revenue: 102404,
  prev_order_count: 112,
  prev_new_customers: 0,
  prev_avg_order_value: 914.32,
}

const SALES: overviewApi.SalesDay[] = [
  { day: '2026-11-01', revenue: 1200, orders: 2 },
  { day: '2026-11-02', revenue: 0, orders: 0 },
  { day: '2026-11-03', revenue: 2450.5, orders: 3 },
]

function setup(route = '/', configure?: () => void) {
  mockSignedIn('staff')
  const api = vi.mocked(overviewApi)
  api.getDashboardStats.mockResolvedValue(STATS)
  api.getSalesByDay.mockResolvedValue(SALES)
  api.getNewCustomersByDay.mockResolvedValue(SALES.map(({ day }) => ({ day, customers: 1 })))
  api.getOrdersByStatus.mockResolvedValue([
    { status: 'pending', count: 2 },
    { status: 'processing', count: 6 },
    { status: 'shipped', count: 18 },
    { status: 'delivered', count: 82 },
    { status: 'cancelled', count: 10 },
  ])
  api.getTopProducts.mockResolvedValue([
    {
      product_id: 'p1',
      name_en: 'Cambodian Oud Intense',
      name_ar: 'عود كمبودي مركز',
      image_url: null,
      units_sold: 7,
      revenue: 6860,
    },
  ])
  api.getRecentOrders.mockResolvedValue([
    {
      id: 'o1',
      order_number: 10409,
      status: 'processing',
      total: 265,
      created_at: '2026-11-26T09:00:00Z',
      customer: { full_name: 'Fahad Al-Otaibi' },
    },
  ])
  api.getLowStockProducts.mockResolvedValue({
    rows: [
      {
        id: 'p9',
        name_en: 'Silk Musk',
        name_ar: 'مسك الحرير',
        image_url: null,
        stock: 0,
        low_stock_threshold: 5,
      },
    ],
    count: 1,
  })
  configure?.()
  return renderWithProviders(<OverviewPage />, { route })
}

/** The KPI card (an `h2` plus its value) for a label, inside the "Key figures" section. */
async function kpi(label: string) {
  const section = await screen.findByRole('region', { name: 'Key figures' })
  const heading = within(section).getByRole('heading', { name: label, level: 2 })
  const card = heading.closest('[data-slot="card"]')
  if (!(card instanceof HTMLElement)) throw new Error(`card for ${label} missing`)
  return card
}

describe('OverviewPage', () => {
  it('loads the last 30 days by default', async () => {
    setup()
    const today = storeToday()
    await waitFor(() =>
      expect(vi.mocked(overviewApi.getDashboardStats)).toHaveBeenCalledWith({
        from: addDays(today, -29),
        to: today,
      }),
    )
    expect(screen.getByRole('combobox', { name: 'Date range' })).toHaveTextContent('Last 30 days')
    expect(screen.getByText(/compared with the previous 30 days/)).toBeInTheDocument()
  })

  it('shows each KPI with its change in words and an icon, not color alone', async () => {
    setup()

    const revenue = await kpi('Revenue')
    expect(await within(revenue).findByText(/102,137\.00/)).toBeInTheDocument()
    expect(within(revenue).getByText('Down')).toHaveClass('sr-only')
    expect(within(revenue).getByText('-0.3%')).toBeInTheDocument()

    const avg = await kpi('Average order value')
    expect(within(avg).getByText('Up')).toBeInTheDocument()
    expect(within(avg).getByText('+3.4%')).toBeInTheDocument()

    // The previous period had no new customers: no percentage to show.
    const customers = await kpi('New customers')
    expect(within(customers).getByText('No data for the previous period')).toBeInTheDocument()
  })

  it('switches presets through the URL', async () => {
    const { user, router } = setup()
    await kpi('Revenue')

    await user.click(screen.getByRole('combobox', { name: 'Date range' }))
    await user.click(await screen.findByRole('option', { name: 'Last 7 days' }))

    await waitFor(() => expect(router.state.location.search).toBe('?range=7d'))
    const today = storeToday()
    await waitFor(() =>
      expect(vi.mocked(overviewApi.getTopProducts)).toHaveBeenLastCalledWith({
        from: addDays(today, -6),
        to: today,
      }),
    )
  })

  it('reads a custom range from the URL', async () => {
    setup('/?range=custom&from=2026-11-01&to=2026-11-10')
    await waitFor(() =>
      expect(vi.mocked(overviewApi.getSalesByDay)).toHaveBeenCalledWith({
        from: '2026-11-01',
        to: '2026-11-10',
      }),
    )
    expect(screen.getByRole('combobox', { name: 'Date range' })).toHaveTextContent('Custom range')
    expect(screen.getByText(/compared with the previous 10 days/)).toBeInTheDocument()
  })

  it('gives charts an accessible text version', async () => {
    setup()

    const table = await screen.findByRole('table', { name: 'Revenue and orders per day' })
    expect(within(table).getAllByRole('row')).toHaveLength(SALES.length + 1)
    expect(within(table).getByText(/2,450\.50/)).toBeInTheDocument()

    const legend = await screen.findByRole('list', { name: 'Orders by status' })
    const delivered = within(legend).getByText('Delivered').closest('li')
    expect(delivered).toHaveTextContent(/82\s*69%/)
  })

  it('lists top products, recent orders and low stock with links', async () => {
    setup()

    expect(await screen.findByRole('link', { name: 'Cambodian Oud Intense' })).toHaveAttribute(
      'href',
      '/products/p1',
    )
    expect(screen.getByText('7 units sold')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: '#10409' })).toHaveAttribute(
      'href',
      '/orders/o1',
    )
    expect(screen.getByRole('link', { name: 'View all orders' })).toHaveAttribute('href', '/orders')
    expect(await screen.findByRole('link', { name: 'Silk Musk' })).toHaveAttribute(
      'href',
      '/products/p9',
    )
    expect(screen.getByText('Out of stock')).toBeInTheDocument()
    expect(screen.getByText('1 active product needs restocking.')).toBeInTheDocument()
  })

  it('lets one widget fail and retry while the others still load', async () => {
    const { user } = setup('/', () =>
      vi.mocked(overviewApi.getTopProducts).mockRejectedValue(new Error('boom')),
    )

    const topProducts = (await screen.findByRole('heading', { name: 'Top products' })).closest(
      '[data-slot="card"]',
    )
    if (!(topProducts instanceof HTMLElement)) throw new Error('card missing')
    const retry = await within(topProducts).findByRole('button', { name: 'Try again' })
    expect(await screen.findByRole('link', { name: '#10409' })).toBeInTheDocument()

    vi.mocked(overviewApi.getTopProducts).mockResolvedValue([])
    await user.click(retry)
    expect(await within(topProducts).findByText('No sales in this period.')).toBeInTheDocument()
  })

  it('has no detectable accessibility problems', async () => {
    const { container } = setup()
    await screen.findByRole('region', { name: 'Key figures' })
    await screen.findByRole('link', { name: 'Cambodian Oud Intense' })
    await screen.findByRole('link', { name: 'Silk Musk' })
    await expectNoAxeViolations(container)
  })
})
