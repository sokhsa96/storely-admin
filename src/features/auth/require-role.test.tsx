import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'

import { mockSignedIn } from '@/test/auth'
import { renderWithProviders } from '@/test/utils'

import { RequireAuth } from './require-auth'
import { RequireRole } from './require-role'

function renderTeamRoute() {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<p>Login page</p>} />
      <Route element={<RequireAuth />}>
        <Route
          path="/team"
          element={
            <RequireRole role="admin">
              <p>Team members</p>
            </RequireRole>
          }
        />
      </Route>
    </Routes>,
    { route: '/team' },
  )
}

describe('route guards', () => {
  it('sends signed-out users to the login page', async () => {
    renderTeamRoute()
    expect(await screen.findByText('Login page')).toBeInTheDocument()
  })

  it('lets admins open admin-only pages', async () => {
    mockSignedIn('admin')
    renderTeamRoute()
    expect(await screen.findByText('Team members')).toBeInTheDocument()
  })

  it('shows 403 to staff on admin-only pages', async () => {
    mockSignedIn('staff')
    renderTeamRoute()
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument()
    expect(screen.queryByText('Team members')).not.toBeInTheDocument()
  })
})
