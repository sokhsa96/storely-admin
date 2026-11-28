import { screen, waitFor, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import * as teamApi from '@/features/team/api'
import { AppError } from '@/lib/errors'
import { mockSignedIn, TEST_PROFILES } from '@/test/auth'
import { expectNoAxeViolations } from '@/test/axe'
import { renderWithProviders } from '@/test/utils'

import { TeamPage } from './team-page'

vi.mock('@/features/team/api', () => ({
  listTeam: vi.fn(),
  updateMemberRole: vi.fn(),
}))

const ME: teamApi.TeamMember = {
  ...TEST_PROFILES.admin,
  created_at: '2026-11-01T09:00:00Z',
}
const STAFF: teamApi.TeamMember = {
  ...TEST_PROFILES.staff,
  created_at: '2026-11-05T09:00:00Z',
}
const OTHER_ADMIN: teamApi.TeamMember = {
  id: 'user-admin-2',
  email: 'owner@storely.demo',
  full_name: 'Huda Al-Qahtani',
  avatar_url: null,
  role: 'admin',
  created_at: '2026-11-02T09:00:00Z',
}

function setup(members: teamApi.TeamMember[], configure?: () => void) {
  mockSignedIn('admin')
  vi.mocked(teamApi.listTeam).mockResolvedValue(members)
  vi.mocked(teamApi.updateMemberRole).mockResolvedValue()
  configure?.()
  return renderWithProviders(
    <Routes>
      <Route path="/team" element={<TeamPage />} />
      <Route path="/" element={<p>Overview page</p>} />
    </Routes>,
    { route: '/team' },
  )
}

async function rowFor(name: string) {
  const row = (await screen.findByText(name)).closest('tr')
  if (!row) throw new Error(`row for ${name} missing`)
  return row
}

describe('TeamPage', () => {
  it('lists members with their role and explains how to add people', async () => {
    setup([ME, STAFF])

    const me = await rowFor('Sohaib Khaled')
    // "You" appears once the signed-in profile has loaded.
    expect(await within(me).findByText('You')).toBeInTheDocument()
    expect(within(me).getByText('Admin')).toBeInTheDocument()
    expect(within(await rowFor('Noura Al-Harbi')).getByText('Staff')).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent(/Supabase dashboard/)
  })

  it('blocks demoting the last admin, with an explanation', async () => {
    const { user } = setup([ME, STAFF])

    const demote = within(await rowFor('Sohaib Khaled')).getByRole('button', {
      name: 'Make staff: Sohaib Khaled',
    })
    expect(demote).toHaveAttribute('aria-disabled', 'true')
    await user.click(demote)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

    await user.hover(demote)
    expect((await screen.findAllByText(/must keep at least one admin/)).length).toBeGreaterThan(0)
  })

  it('promotes a staff member after confirming', async () => {
    const { user } = setup([ME, STAFF])

    await user.click(
      within(await rowFor('Noura Al-Harbi')).getByRole('button', {
        name: 'Make admin: Noura Al-Harbi',
      }),
    )
    const dialog = await screen.findByRole('alertdialog', { name: 'Make Noura Al-Harbi an admin?' })
    await user.click(within(dialog).getByRole('button', { name: 'Make admin' }))

    await waitFor(() =>
      expect(vi.mocked(teamApi.updateMemberRole).mock.calls[0]?.[0]).toEqual({
        id: 'user-staff',
        role: 'admin',
      }),
    )
    expect(await screen.findByText('Noura Al-Harbi is now an admin.')).toBeInTheDocument()
  })

  it('warns before you demote yourself, then leaves the page', async () => {
    const { user, router } = setup([ME, OTHER_ADMIN, STAFF])

    await user.click(
      within(await rowFor('Sohaib Khaled')).getByRole('button', {
        name: 'Make staff: Sohaib Khaled',
      }),
    )
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent(/lose admin rights right away/)
    await user.click(within(dialog).getByRole('button', { name: 'Make staff' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(vi.mocked(teamApi.updateMemberRole).mock.calls[0]?.[0]).toEqual({
      id: 'user-admin',
      role: 'staff',
    })
  })

  it('shows the database reason when a change is rejected', async () => {
    const { user } = setup([ME, OTHER_ADMIN], () =>
      vi
        .mocked(teamApi.updateMemberRole)
        .mockRejectedValue(new AppError('validation', 'errors.lastAdmin')),
    )

    await user.click(
      within(await rowFor('Huda Al-Qahtani')).getByRole('button', {
        name: 'Make staff: Huda Al-Qahtani',
      }),
    )
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Make staff' }),
    )
    expect(await screen.findByText('The store must keep at least one admin.')).toBeInTheDocument()
  })

  it('shows an error with a retry button', async () => {
    const { user } = setup([], () =>
      vi.mocked(teamApi.listTeam).mockRejectedValue(new Error('boom')),
    )

    const retry = await screen.findByRole('button', { name: 'Try again' })
    vi.mocked(teamApi.listTeam).mockResolvedValue([ME])
    await user.click(retry)
    expect(await screen.findByText('Sohaib Khaled')).toBeInTheDocument()
  })

  it('has no detectable accessibility problems', async () => {
    const { container } = setup([ME, STAFF])
    await rowFor('Noura Al-Harbi')
    await expectNoAxeViolations(container)
  })
})
