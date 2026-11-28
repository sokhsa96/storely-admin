import { screen } from '@testing-library/react'
import { Link } from 'react-router'

import { renderWithProviders } from '@/test/utils'

import { useFocusOnNavigate } from './use-focus-on-navigate'

function Shell() {
  const ref = useFocusOnNavigate<HTMLElement>()
  return (
    <>
      <nav>
        <Link to="/orders">Orders</Link>
        <Link to="/orders?status=pending">Pending</Link>
      </nav>
      <main ref={ref} tabIndex={-1}>
        content
      </main>
    </>
  )
}

describe('useFocusOnNavigate', () => {
  it('does not move focus on the first render', () => {
    renderWithProviders(<Shell />, { route: '/' })
    expect(screen.getByRole('main')).not.toHaveFocus()
  })

  it('focuses the element when the path changes', async () => {
    const { user } = renderWithProviders(<Shell />, { route: '/' })
    await user.click(screen.getByRole('link', { name: 'Orders' }))
    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('leaves focus alone when only the query string changes', async () => {
    const { user } = renderWithProviders(<Shell />, { route: '/orders' })
    const pending = screen.getByRole('link', { name: 'Pending' })
    await user.click(pending)
    expect(pending).toHaveFocus()
  })
})
