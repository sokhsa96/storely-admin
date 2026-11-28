import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import * as authApi from '@/features/auth/api'
import { AppError } from '@/lib/errors'
import { expectNoAxeViolations } from '@/test/axe'
import { renderWithProviders } from '@/test/utils'

import { LoginForm } from './login-form'

describe('LoginForm', () => {
  it('shows translated validation errors and does not submit', async () => {
    const { user } = renderWithProviders(<LoginForm />)

    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Enter your email.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(authApi.signIn).not.toHaveBeenCalled()
  })

  it('rejects an invalid email', async () => {
    const { user } = renderWithProviders(<LoginForm />)

    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.type(screen.getByLabelText('Password'), 'secret')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
    expect(authApi.signIn).not.toHaveBeenCalled()
  })

  it('submits the trimmed credentials', async () => {
    vi.mocked(authApi.signIn).mockReturnValue(new Promise(() => {}))
    const { user } = renderWithProviders(<LoginForm />)

    await user.type(screen.getByLabelText('Email'), '  admin@storely.demo ')
    await user.type(screen.getByLabelText('Password'), 'Demo@12345')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(vi.mocked(authApi.signIn).mock.calls[0]?.[0]).toEqual({
      email: 'admin@storely.demo',
      password: 'Demo@12345',
    })
    expect(await screen.findByRole('button', { name: 'Signing in…' })).toBeDisabled()
  })

  it('shows a friendly message when the credentials are wrong', async () => {
    vi.mocked(authApi.signIn).mockRejectedValue(new AppError('auth', 'errors.invalidCredentials'))
    const { user } = renderWithProviders(<LoginForm />)

    await user.type(screen.getByLabelText('Email'), 'admin@storely.demo')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The email or password is incorrect.',
    )
  })

  it('fills a demo account with one click', async () => {
    const { user } = renderWithProviders(<LoginForm />)

    await user.click(screen.getByRole('button', { name: 'Fill the Staff account' }))

    expect(screen.getByLabelText('Email')).toHaveValue('staff@storely.demo')
    expect(screen.getByLabelText('Password')).toHaveValue('Demo@12345')
  })

  it('toggles password visibility', async () => {
    const { user } = renderWithProviders(<LoginForm />)
    const password = screen.getByLabelText('Password')

    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('has no detectable accessibility problems, also with errors shown', async () => {
    const { user, container } = renderWithProviders(<LoginForm />)
    await expectNoAxeViolations(container)
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    await screen.findByText('Enter your email.')
    await expectNoAxeViolations(container)
  })
})
