import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import * as categoriesApi from '@/features/categories/api'
import { mockSignedIn } from '@/test/auth'
import { renderWithProviders } from '@/test/utils'

import { CategoriesPage } from './categories-page'

vi.mock('@/features/categories/api', () => ({
  listCategories: vi.fn(),
  deleteCategory: vi.fn(),
}))

const CATEGORIES = [
  { id: 'c1', name_en: 'Oud', name_ar: 'عود', slug: 'oud', productCount: 8 },
  { id: 'c2', name_en: 'Rare Woods', name_ar: 'أخشاب نادرة', slug: 'rare-woods', productCount: 0 },
]

describe('CategoriesPage', () => {
  it('is read-only for staff', async () => {
    mockSignedIn('staff')
    vi.mocked(categoriesApi.listCategories).mockResolvedValue(CATEGORIES)
    renderWithProviders(<CategoriesPage />)

    expect(await screen.findByRole('cell', { name: 'Oud' })).toBeInTheDocument()
    expect(screen.getByText('Only admins can add, edit or delete categories.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add category' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Actions for/ })).not.toBeInTheDocument()
  })

  it('blocks deleting a category that still has products', async () => {
    mockSignedIn('admin')
    vi.mocked(categoriesApi.listCategories).mockResolvedValue(CATEGORIES)
    const { user } = renderWithProviders(<CategoriesPage />)

    await user.click(await screen.findByRole('button', { name: 'Actions for Oud' }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))

    expect(
      await screen.findByText('“Oud” has 8 products. Move or delete them first.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(categoriesApi.deleteCategory).not.toHaveBeenCalled()
  })

  it('deletes an empty category after confirmation', async () => {
    mockSignedIn('admin')
    vi.mocked(categoriesApi.listCategories).mockResolvedValue(CATEGORIES)
    vi.mocked(categoriesApi.deleteCategory).mockResolvedValue()
    const { user } = renderWithProviders(<CategoriesPage />)

    await user.click(await screen.findByRole('button', { name: 'Actions for Rare Woods' }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete “Rare Woods”?' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    expect(await screen.findByText('Category deleted.')).toBeInTheDocument()
    expect(vi.mocked(categoriesApi.deleteCategory).mock.calls[0]?.[0]).toBe('c2')
  })

  it('shows an error with retry when loading fails', async () => {
    mockSignedIn('staff')
    vi.mocked(categoriesApi.listCategories).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    vi.mocked(categoriesApi.listCategories).mockResolvedValueOnce(CATEGORIES)
    const { user } = renderWithProviders(<CategoriesPage />)

    expect(await screen.findByText(/couldn't reach the server/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('cell', { name: 'Oud' })).toBeInTheDocument()
  })
})
