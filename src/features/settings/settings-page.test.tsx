import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import * as authApi from '@/features/auth/api'
import * as settingsApi from '@/features/settings/api'
import { mockSignedIn } from '@/test/auth'
import { expectNoAxeViolations } from '@/test/axe'
import { renderWithProviders } from '@/test/utils'
import { useUiStore } from '@/stores/ui-store'

import { SettingsPage } from './settings-page'

vi.mock('@/features/settings/api', () => ({
  updateOwnName: vi.fn(),
  changeAvatar: vi.fn(),
  removeAvatar: vi.fn(),
}))

function setup() {
  const { profile } = mockSignedIn('staff')
  vi.mocked(settingsApi.updateOwnName).mockResolvedValue()
  vi.mocked(settingsApi.changeAvatar).mockResolvedValue('https://example.com/a.png')
  return { ...renderWithProviders(<SettingsPage />, { route: '/settings' }), profile }
}

afterEach(() => {
  useUiStore.setState({ theme: 'system', language: 'en' })
})

describe('SettingsPage', () => {
  it('shows read-only account details', async () => {
    setup()

    expect(await screen.findByText('staff@storely.demo')).toBeInTheDocument()
    expect(screen.getByText('Staff')).toBeInTheDocument()
    // Email isn't an editable field here.
    expect(screen.queryByRole('textbox', { name: /email/i })).not.toBeInTheDocument()
  })

  it('saves your name, with validation', async () => {
    const { user } = setup()

    const name = await screen.findByRole('textbox', { name: /Full name/ })
    expect(name).toHaveValue('Noura Al-Harbi')
    const save = screen.getByRole('button', { name: 'Save' })
    expect(save).toBeDisabled()

    await user.clear(name)
    await user.click(save)
    expect(await screen.findByText('This field is required.')).toBeInTheDocument()
    expect(vi.mocked(settingsApi.updateOwnName)).not.toHaveBeenCalled()

    await user.type(name, '  Noura Al-Otaibi ')
    await user.click(save)
    await waitFor(() =>
      expect(vi.mocked(settingsApi.updateOwnName).mock.calls[0]?.[0]).toEqual({
        id: 'user-staff',
        full_name: 'Noura Al-Otaibi',
      }),
    )
    expect(await screen.findByText('Profile saved.')).toBeInTheDocument()
  })

  it('uploads a valid photo and rejects other files before uploading', async () => {
    setup()
    // applyAccept: false, or user-event would drop the GIF because of the input's `accept`.
    const user = userEvent.setup({ applyAccept: false })
    const input = await screen.findByTestId('avatar-input')

    await user.upload(input, new File(['x'], 'a.gif', { type: 'image/gif' }))
    expect(await screen.findByText('Use a JPG, PNG or WebP image.')).toBeInTheDocument()
    expect(vi.mocked(settingsApi.changeAvatar)).not.toHaveBeenCalled()

    const photo = new File(['x'], 'me.png', { type: 'image/png' })
    await user.upload(input, photo)
    await waitFor(() =>
      expect(vi.mocked(settingsApi.changeAvatar).mock.calls[0]?.[0]).toEqual({
        userId: 'user-staff',
        file: photo,
        previousUrl: null,
      }),
    )
    expect(await screen.findByText('Photo updated.')).toBeInTheDocument()
  })

  it('changes theme and language preferences', async () => {
    const { user } = setup()

    await user.click(await screen.findByRole('radio', { name: 'Dark' }))
    expect(useUiStore.getState().theme).toBe('dark')
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked()

    await user.click(screen.getByRole('radio', { name: 'العربية' }))
    expect(useUiStore.getState().language).toBe('ar')
  })

  it('logs out', async () => {
    const { user } = setup()

    await user.click(await screen.findByRole('button', { name: 'Log out' }))
    await waitFor(() => expect(vi.mocked(authApi.signOut)).toHaveBeenCalled())
  })

  it('has no detectable accessibility problems', async () => {
    const { container } = setup()
    await screen.findByText('staff@storely.demo')
    await expectNoAxeViolations(container)
  })
})
