import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { i18n } from '@/i18n'
import { renderWithProviders } from '@/test/utils'
import type { OrderStatus } from '@/types'

import { StatusBadge } from './status-badge'

describe('StatusBadge', () => {
  it.each<[OrderStatus, string]>([
    ['pending', 'Pending'],
    ['processing', 'Processing'],
    ['shipped', 'Shipped'],
    ['delivered', 'Delivered'],
    ['cancelled', 'Cancelled'],
  ])('shows a text label for %s, not just a color', (status, label) => {
    renderWithProviders(<StatusBadge status={status} />)
    expect(screen.getByText(label)).toBeInTheDocument()
  })

  it('is translated in Arabic', async () => {
    await i18n.changeLanguage('ar')
    renderWithProviders(<StatusBadge status="shipped" />)
    expect(screen.getByText('تم الشحن')).toBeInTheDocument()
  })
})
