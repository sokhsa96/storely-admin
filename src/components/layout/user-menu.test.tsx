import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import * as authApi from '@/features/auth/api'
import { mockSignedIn } from '@/test/auth'
import { renderWithProviders } from '@/test/utils'

import { UserMenu } from './user-menu'

describe('UserMenu', () => {
  it('shows who is signed in and their role', async () => {
    mockSignedIn('staff')
    const { user } = renderWithProviders(<UserMenu />)

    await user.click(await screen.findByRole('button', { name: 'Account menu' }))

    expect(screen.getByText('Noura Al-Harbi')).toBeInTheDocument()
    expect(screen.getByText('staff@storely.demo')).toBeInTheDocument()
    expect(screen.getByText('Staff')).toBeInTheDocument()
  })

  it('signs out when Log out is chosen', async () => {
    mockSignedIn('admin')
    const { user } = renderWithProviders(<UserMenu />)

    await user.click(await screen.findByRole('button', { name: 'Account menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'Log out' }))

    // The redirect itself is RequireAuth's job (covered in require-role.test.tsx).
    expect(authApi.signOut).toHaveBeenCalledOnce()
  })
})
