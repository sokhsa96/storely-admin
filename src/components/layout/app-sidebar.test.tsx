import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SidebarProvider } from '@/components/ui/sidebar'
import * as ordersApi from '@/features/orders/api'
import { queryKeys } from '@/lib/query-keys'
import { mockSignedIn } from '@/test/auth'
import { renderWithProviders } from '@/test/utils'

import { AppSidebar } from './app-sidebar'

function renderSidebar(route = '/') {
  return renderWithProviders(
    <SidebarProvider>
      <AppSidebar />
    </SidebarProvider>,
    { route },
  )
}

describe('AppSidebar', () => {
  it('shows the Team link to admins only', async () => {
    mockSignedIn('admin')
    renderSidebar()
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(await within(nav).findByRole('link', { name: 'Team' })).toBeInTheDocument()
  })

  it('hides the Team link from staff', async () => {
    const { profile } = mockSignedIn('staff')
    const { queryClient } = renderSidebar()
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    // Wait for the profile so the check can't pass just because the role hasn't loaded.
    await waitFor(() =>
      expect(queryClient.getQueryData(queryKeys.auth.profile(profile.id))).toEqual(profile),
    )
    expect(within(nav).queryByRole('link', { name: 'Team' })).not.toBeInTheDocument()
  })

  it('marks the current page and announces pending orders', async () => {
    mockSignedIn('staff')
    vi.mocked(ordersApi.getPendingOrdersCount).mockResolvedValue(3)
    renderSidebar('/orders')
    const orders = await screen.findByRole('link', { name: 'Orders, 3 pending orders' })
    expect(orders).toHaveAttribute('aria-current', 'page')
  })
})
