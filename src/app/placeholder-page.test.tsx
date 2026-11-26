import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { i18n } from '@/i18n'
import { renderWithProviders } from '@/test/utils'

import { PlaceholderPage } from './placeholder-page'

describe('PlaceholderPage', () => {
  afterEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('shows the app name as the page heading in English', () => {
    renderWithProviders(<PlaceholderPage />)

    expect(screen.getByRole('heading', { level: 1, name: 'Storely Admin' })).toBeInTheDocument()
  })

  it('shows the Arabic app name when the language is Arabic', async () => {
    await i18n.changeLanguage('ar')
    renderWithProviders(<PlaceholderPage />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'ستورلي - لوحة التحكم' }),
    ).toBeInTheDocument()
  })
})
